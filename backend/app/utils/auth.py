"""
Authentication, JWT token management, cookie/CSRF helpers, and rate limiting.
"""

from __future__ import annotations

import hashlib
import secrets
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any

import jwt
from flask import current_app, g, jsonify, request

from app.models import User, db

# Sliding-window in-memory rate limit store: key -> list[timestamps]
_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)


def clear_rate_limits() -> None:
    _RATE_BUCKETS.clear()


def is_rate_limited(bucket_key: str, max_attempts: int | None = None, window_seconds: int | None = None) -> bool:
    window = window_seconds or current_app.config.get("RATE_LIMIT_WINDOW_SECONDS", 60)
    limit = max_attempts or current_app.config.get("RATE_LIMIT_MAX_ATTEMPTS", 30)
    now = time.time()
    entries = [t for t in _RATE_BUCKETS[bucket_key] if now - t < window]
    if len(entries) >= limit:
        _RATE_BUCKETS[bucket_key] = entries
        return True
    entries.append(now)
    _RATE_BUCKETS[bucket_key] = entries
    return False


def create_access_token(user_id: int, remember_me: bool = False) -> tuple[str, str]:
    """Create a signed JWT and a paired CSRF token for cookie-based auth."""
    hours = (
        current_app.config.get("JWT_REMEMBER_HOURS", 168)
        if remember_me
        else current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    )
    now = datetime.now(timezone.utc)
    csrf_token = secrets.token_urlsafe(24)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(hours=hours),
        "csrf": csrf_token,
    }
    token = jwt.encode(
        payload,
        current_app.config["JWT_SECRET_KEY"],
        algorithm="HS256",
    )
    return token, csrf_token


def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        return jwt.decode(
            token,
            current_app.config["JWT_SECRET_KEY"],
            algorithms=["HS256"],
        )
    except jwt.PyJWTError:
        return None


def set_auth_cookies(response, token: str, csrf_token: str, remember_me: bool = False):
    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "briefready_token")
    secure = current_app.config.get("AUTH_COOKIE_SECURE", False)
    hours = (
        current_app.config.get("JWT_REMEMBER_HOURS", 168)
        if remember_me
        else current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    )
    max_age = hours * 3600 if remember_me else None
    response.set_cookie(
        cookie_name,
        token,
        httponly=True,
        secure=secure,
        samesite="Lax",
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        "briefready_csrf",
        csrf_token,
        httponly=False,
        secure=secure,
        samesite="Lax",
        max_age=max_age,
        path="/",
    )
    return response


def clear_auth_cookies(response):
    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "briefready_token")
    response.delete_cookie(cookie_name, path="/")
    response.delete_cookie("briefready_csrf", path="/")
    return response


def hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _extract_request_token() -> tuple[str | None, bool]:
    """Return (token, used_cookie). Bearer header takes precedence over cookie."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return token, False
    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "briefready_token")
    cookie_token = request.cookies.get(cookie_name)
    if cookie_token:
        return cookie_token, True
    return None, False


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token, used_cookie = _extract_request_token()
        if not token:
            return jsonify({"error": "Authentication required."}), 401

        payload = decode_access_token(token)
        if not payload or "sub" not in payload:
            return jsonify({"error": "Invalid or expired authentication token."}), 401

        # CSRF check for cookie-authenticated mutating requests when CSRF header is provided or cookie-only
        if used_cookie and request.method in ("POST", "PUT", "PATCH", "DELETE"):
            csrf_cookie = request.cookies.get("briefready_csrf")
            csrf_header = request.headers.get("X-CSRF-Token")
            if csrf_cookie and csrf_header and not secrets.compare_digest(csrf_cookie, csrf_header):
                return jsonify({"error": "CSRF token mismatch."}), 403

        try:
            user_id = int(payload["sub"])
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid authentication subject."}), 401

        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "Authenticated user no longer exists."}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
