
import os
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, ".env"))


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-briefready-secret-key-change-in-prod")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", SECRET_KEY)
    JWT_EXPIRATION_HOURS = int(os.environ.get("JWT_EXPIRATION_HOURS", 24))
    JWT_REMEMBER_HOURS = int(os.environ.get("JWT_REMEMBER_HOURS", 168))
    AUTH_COOKIE_NAME = os.environ.get("AUTH_COOKIE_NAME", "briefready_token")
    AUTH_COOKIE_SECURE = os.environ.get("AUTH_COOKIE_SECURE", "false").lower() == "true"
    RESET_TOKEN_EXPIRATION_MINUTES = int(os.environ.get("RESET_TOKEN_EXPIRATION_MINUTES", 30))

    database_url = os.environ.get(
        "DATABASE_URL",
        f"sqlite:///{os.path.join(basedir, 'instance', 'briefready.db')}"
    )

    if database_url.startswith("postgres://"):
        database_url = database_url.replace(
            "postgres://", "postgresql+psycopg2://", 1
        )
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace(
            "postgresql://", "postgresql+psycopg2://", 1
        )

    SQLALCHEMY_DATABASE_URI = database_url
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_CONTENT_LENGTH", 1048576))  # 1 MB

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    MAX_REQUEST_TEXT_LENGTH = 20000
    MIN_REQUEST_TEXT_LENGTH = 10

    OPTIONAL_LLM_PROVIDER = os.environ.get("OPTIONAL_LLM_PROVIDER", "")
    OPTIONAL_LLM_API_KEY = os.environ.get("OPTIONAL_LLM_API_KEY", "")
    OPTIONAL_LLM_MODEL = os.environ.get("OPTIONAL_LLM_MODEL", "")
    OPTIONAL_LLM_TIMEOUT = int(os.environ.get("OPTIONAL_LLM_TIMEOUT", 25))

    SMTP_HOST = os.environ.get("SMTP_HOST", "")
    SMTP_PORT = int(os.environ.get("SMTP_PORT", 587))
    SMTP_USER = os.environ.get("SMTP_USER", "")
    SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
    SMTP_FROM = os.environ.get("SMTP_FROM", "no-reply@briefready.dev")

    ML_MODEL_DIR = os.environ.get(
        "ML_MODEL_DIR", os.path.join(basedir, "app", "ml", "artifacts")
    )

    RATE_LIMIT_WINDOW_SECONDS = int(os.environ.get("RATE_LIMIT_WINDOW_SECONDS", 60))
    RATE_LIMIT_MAX_ATTEMPTS = int(os.environ.get("RATE_LIMIT_MAX_ATTEMPTS", 30))


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    RATE_LIMIT_MAX_ATTEMPTS = 500
