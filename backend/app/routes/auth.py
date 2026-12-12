"""
Unified Authentication Routes for BriefReady.
"""

from __future__ import annotations

import re
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy import or_
from sqlalchemy.exc import SQLAlchemyError

from app.models import User, db, utc_now
from app.utils.auth import (
    clear_auth_cookies,
    create_access_token,
    hash_reset_token,
    is_rate_limited,
    require_auth,
    set_auth_cookies,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_USERNAME_RE = re.compile(r"^[a-zA-Z0-9_-]{3,40}$")


def _client_key(action: str) -> str:
    ip = request.remote_addr or "unknown"
    return f"auth:{action}:{ip}"


def _send_reset_email(to_email: str, full_name: str, reset_token: str) -> bool:
    host = current_app.config.get("SMTP_HOST", "").strip()
    user = current_app.config.get("SMTP_USER", "").strip()
    password = current_app.config.get("SMTP_PASSWORD", "").strip()
    if not host or not user or not password:
        return False

    port = int(current_app.config.get("SMTP_PORT", 587))
    sender = current_app.config.get("SMTP_FROM", "no-reply@briefready.dev")
    msg = EmailMessage()
    msg["Subject"] = "BriefReady Password Reset"
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(
        f"Hello {full_name},\n\n"
        f"Use the following password reset token in BriefReady within "
        f"{current_app.config.get('RESET_TOKEN_EXPIRATION_MINUTES', 30)} minutes:\n\n"
        f"{reset_token}\n\n"
        f"If you did not request this, you can safely ignore this email."
    )
    with smtplib.SMTP(host, port, timeout=10) as server:
        server.starttls()
        server.login(user, password)
        server.send_message(msg)
    return True


@auth_bp.route("/register", methods=["POST"])
def register():
    if is_rate_limited(_client_key("register")):
        return jsonify({"error": "Too many registration attempts. Please try again shortly."}), 429

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    full_name = (payload.get("full_name") or "").strip()
    username = (payload.get("username") or "").strip().lower()
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""
    confirm_password = payload.get("confirm_password") or ""
    professional_role = (payload.get("professional_role") or "").strip()

    if not full_name or len(full_name) < 2 or len(full_name) > 120:
        return jsonify({"error": "Full name must be between 2 and 120 characters."}), 400
    if not username or not _USERNAME_RE.match(username):
        return jsonify(
            {"error": "Username must be 3–40 characters using letters, numbers, underscores, or hyphens."}
        ), 400
    if not email or not _EMAIL_RE.match(email) or len(email) > 255:
        return jsonify({"error": "Please provide a valid email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400
    if len(professional_role) > 80:
        return jsonify({"error": "Professional role must be 80 characters or fewer."}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"error": "This username is already taken. Please choose another."}), 409
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    try:
        user = User(
            full_name=full_name,
            username=username,
            email=email,
            professional_role=professional_role,
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error during registration."}), 500

    token, csrf_token = create_access_token(user.id, remember_me=False)
    resp = jsonify({"user": user.to_dict(), "token": token, "csrf_token": csrf_token})
    set_auth_cookies(resp, token, csrf_token, remember_me=False)
    return resp, 201


@auth_bp.route("/login", methods=["POST"])
def login():
    if is_rate_limited(_client_key("login")):
        return jsonify({"error": "Too many login attempts. Please wait a moment and try again."}), 429

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    identifier = (
        payload.get("identifier")
        or payload.get("username")
        or payload.get("email")
        or ""
    ).strip().lower()
    password = payload.get("password") or ""
    remember_me = bool(payload.get("remember_me", False))

    if not identifier or not password:
        return jsonify({"error": "Username or email and password are required."}), 400

    user = User.query.filter(
        or_(User.email == identifier, User.username == identifier)
    ).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid username/email or password."}), 401

    token, csrf_token = create_access_token(user.id, remember_me=remember_me)
    resp = jsonify({"user": user.to_dict(), "token": token, "csrf_token": csrf_token})
    set_auth_cookies(resp, token, csrf_token, remember_me=remember_me)
    return resp, 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    resp = jsonify({"message": "Logged out successfully."})
    clear_auth_cookies(resp)
    return resp, 200


@auth_bp.route("/me", methods=["GET"])
@require_auth
def get_me():
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.route("/me", methods=["PUT"])
@require_auth
def update_me():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    user = g.current_user
    try:
        if "full_name" in payload:
            full_name = (payload.get("full_name") or "").strip()
            if not full_name or len(full_name) < 2 or len(full_name) > 120:
                return jsonify({"error": "Full name must be between 2 and 120 characters."}), 400
            user.full_name = full_name

        if "username" in payload:
            new_username = (payload.get("username") or "").strip().lower()
            if not new_username or not _USERNAME_RE.match(new_username):
                return jsonify(
                    {"error": "Username must be 3–40 characters using letters, numbers, underscores, or hyphens."}
                ), 400
            existing = User.query.filter(User.username == new_username, User.id != user.id).first()
            if existing:
                return jsonify({"error": "This username is already taken."}), 409
            user.username = new_username

        if "professional_role" in payload:
            role = (payload.get("professional_role") or "").strip()
            if len(role) > 80:
                return jsonify({"error": "Professional role must be 80 characters or fewer."}), 400
            user.professional_role = role

        if "new_password" in payload and payload.get("new_password"):
            current_pw = payload.get("current_password") or ""
            new_pw = payload.get("new_password") or ""
            confirm_pw = payload.get("confirm_password")
            if not user.check_password(current_pw):
                return jsonify({"error": "Current password is incorrect."}), 400
            if len(new_pw) < 8:
                return jsonify({"error": "New password must be at least 8 characters long."}), 400
            if confirm_pw is not None and new_pw != confirm_pw:
                return jsonify({"error": "New passwords do not match."}), 400
            user.set_password(new_pw)

        user.updated_at = utc_now()
        db.session.commit()
        return jsonify({"user": user.to_dict()}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while updating profile."}), 500


@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    if is_rate_limited(_client_key("forgot")):
        return jsonify({"error": "Too many password reset requests. Please try again later."}), 429

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    email = (payload.get("email") or "").strip().lower()
    if not email or not _EMAIL_RE.match(email):
        return jsonify({"error": "Please provide a valid email address."}), 400

    user = User.query.filter_by(email=email).first()
    response_body = {
        "message": "If an account exists for that email, a password reset link/token has been issued.",
        "email_delivery": "configured" if current_app.config.get("SMTP_HOST") else "local_dev_fallback",
    }

    if user:
        raw_token = secrets.token_urlsafe(32)
        user.reset_token_hash = hash_reset_token(raw_token)
        minutes = int(current_app.config.get("RESET_TOKEN_EXPIRATION_MINUTES", 30))
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=minutes)
        try:
            db.session.commit()
            sent = _send_reset_email(user.email, user.full_name, raw_token)
            if not sent and (current_app.testing or current_app.debug or not current_app.config.get("SMTP_HOST")):
                response_body["dev_reset_token"] = raw_token
        except Exception:
            db.session.rollback()
            return jsonify({"error": "Failed to process password reset request."}), 500

    return jsonify(response_body), 200


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    if is_rate_limited(_client_key("reset")):
        return jsonify({"error": "Too many reset attempts. Please try again shortly."}), 429

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    raw_token = (payload.get("token") or "").strip()
    new_password = payload.get("new_password") or ""
    confirm_password = payload.get("confirm_password") or ""

    if not raw_token:
        return jsonify({"error": "Reset token is required."}), 400
    if len(new_password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long."}), 400
    if new_password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    token_hash = hash_reset_token(raw_token)
    user = User.query.filter_by(reset_token_hash=token_hash).first()
    if not user or not user.reset_token_expires_at:
        return jsonify({"error": "Invalid or expired reset token."}), 400

    expires_at = user.reset_token_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > expires_at:
        return jsonify({"error": "Reset token has expired."}), 400

    try:
        user.set_password(new_password)
        user.reset_token_hash = None
        user.reset_token_expires_at = None
        user.updated_at = utc_now()
        db.session.commit()
        return jsonify({"message": "Password has been reset successfully. You can now sign in."}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while resetting password."}), 500
