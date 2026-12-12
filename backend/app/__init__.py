import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate

from config import Config
from app.models import db
from app.routes import api_bp, auth_bp, chat_bp

migrate = Migrate()


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.instance_path, exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(api_bp)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(413)
    def payload_too_large(_err):
        return jsonify({"error": "Request payload exceeds maximum allowed size."}), 413

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    with app.app_context():
        db.create_all()
        # Ensure legacy SQLite 'users' table gets 'username' if created prior to this upgrade
        try:
            from sqlalchemy import inspect, text

            inspector = inspect(db.engine)
            if "users" in inspector.get_table_names():
                cols = {c["name"] for c in inspector.get_columns("users")}
                if "username" not in cols:
                    db.session.execute(text("ALTER TABLE users ADD COLUMN username VARCHAR(60)"))
                    db.session.execute(text("UPDATE users SET username = 'user_' || id WHERE username IS NULL"))
                    db.session.commit()
        except Exception:
            db.session.rollback()

    return app
