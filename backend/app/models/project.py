from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()


def utc_now():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    username = db.Column(db.String(60), unique=True, nullable=False, index=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    professional_role = db.Column(db.String(80), nullable=True, default="")
    reset_token_hash = db.Column(db.String(128), nullable=True, index=True)
    reset_token_expires_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    projects = db.relationship(
        "Project",
        backref="owner",
        lazy=True,
        cascade="all, delete-orphan",
        order_by="Project.updated_at.desc()",
    )
    conversations = db.relationship(
        "Conversation",
        backref="owner",
        lazy=True,
        cascade="all, delete-orphan",
        order_by="Conversation.updated_at.desc()",
    )

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "username": self.username,
            "email": self.email,
            "professional_role": self.professional_role or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    project_name = db.Column(db.String(150), nullable=False)
    project_type = db.Column(db.String(80), nullable=False, index=True)
    project_description = db.Column(db.Text, nullable=True, default="")
    original_request = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(40), nullable=False, default="Active")
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    analyses = db.relationship(
        "Analysis",
        backref="project",
        lazy=True,
        cascade="all, delete-orphan",
        order_by="Analysis.created_at.desc()",
    )
    briefs = db.relationship(
        "Brief",
        backref="project",
        lazy=True,
        cascade="all, delete-orphan",
        order_by="Brief.updated_at.desc()",
    )
    requirements = db.relationship(
        "Requirement",
        backref="project",
        lazy=True,
        cascade="all, delete-orphan",
    )
    conversations = db.relationship(
        "Conversation",
        backref="project",
        lazy=True,
    )

    @property
    def latest_analysis(self):
        return self.analyses[0] if self.analyses else None

    @property
    def latest_brief(self):
        return self.briefs[0] if self.briefs else None

    def to_dict(self, include_details=False):
        latest = self.latest_analysis
        brief = self.latest_brief
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "project_name": self.project_name,
            "project_type": self.project_type,
            "project_description": self.project_description or "",
            "original_request": self.original_request,
            "status": self.status or "Active",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "analysis_status": "Analyzed" if latest else "Pending",
            "has_brief": brief is not None,
            "counts": {
                "confirmed": len(latest.confirmed_requirements) if latest else 0,
                "unclear": len(latest.unclear_requirements) if latest else 0,
                "missing": len(latest.missing_information) if latest else 0,
                "conflicts": len(latest.potential_conflicts or []) if latest else 0,
                "vague_terms": len(latest.vague_terms) if latest else 0,
                "questions": len(latest.clarification_questions) if latest else 0,
            },
        }
        if include_details:
            data["analysis"] = latest.to_dict() if latest else None
            data["brief"] = brief.to_dict() if brief else None
        return data


class Analysis(db.Model):
    __tablename__ = "analyses"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    summary = db.Column(db.Text, nullable=False)
    confirmed_requirements = db.Column(db.JSON, nullable=False, default=list)
    unclear_requirements = db.Column(db.JSON, nullable=False, default=list)
    missing_information = db.Column(db.JSON, nullable=False, default=list)
    potential_conflicts = db.Column(db.JSON, nullable=False, default=list)
    vague_terms = db.Column(db.JSON, nullable=False, default=list)
    clarification_questions = db.Column(db.JSON, nullable=False, default=list)
    technical_recommendations = db.Column(db.JSON, nullable=False, default=list)
    risk_assessment = db.Column(db.JSON, nullable=False, default=list)
    evidence = db.Column(db.JSON, nullable=False, default=list)
    ml_predictions = db.Column(db.JSON, nullable=False, default=dict)
    statistics = db.Column(db.JSON, nullable=False, default=dict)
    analysis_source = db.Column(db.String(40), nullable=False, default="local_ml_nlp")
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)

    requirements = db.relationship(
        "Requirement",
        backref="analysis",
        lazy=True,
        cascade="all, delete-orphan",
    )

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "summary": self.summary,
            "confirmed_requirements": self.confirmed_requirements or [],
            "unclear_requirements": self.unclear_requirements or [],
            "missing_information": self.missing_information or [],
            "potential_conflicts": self.potential_conflicts or [],
            "vague_terms": self.vague_terms or [],
            "clarification_questions": self.clarification_questions or [],
            "technical_recommendations": self.technical_recommendations or [],
            "risk_assessment": self.risk_assessment or [],
            "evidence": self.evidence or [],
            "ml_predictions": self.ml_predictions or {},
            "statistics": self.statistics or {},
            "analysis_source": self.analysis_source or "local_ml_nlp",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Requirement(db.Model):
    __tablename__ = "requirements"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_id = db.Column(
        db.Integer, db.ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category = db.Column(db.String(60), nullable=False, index=True)
    classification = db.Column(db.String(40), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    evidence_phrase = db.Column(db.Text, nullable=True, default="")
    original_sentence = db.Column(db.Text, nullable=True, default="")
    explanation = db.Column(db.Text, nullable=True, default="")
    manual_review = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "analysis_id": self.analysis_id,
            "category": self.category,
            "classification": self.classification,
            "title": self.title,
            "evidence_phrase": self.evidence_phrase or "",
            "original_sentence": self.original_sentence or "",
            "explanation": self.explanation or "",
            "manual_review": self.manual_review,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Conversation(db.Model):
    __tablename__ = "conversations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True
    )
    title = db.Column(db.String(200), nullable=False, default="New Requirement Analysis")
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    messages = db.relationship(
        "Message",
        backref="conversation",
        lazy=True,
        cascade="all, delete-orphan",
        order_by="Message.created_at.asc(), Message.id.asc()",
    )

    def to_dict(self, include_messages=False):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "project_id": self.project_id,
            "title": self.title,
            "message_count": len(self.messages),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_messages:
            data["messages"] = [m.to_dict() for m in self.messages]
        return data


class Message(db.Model):
    __tablename__ = "messages"

    id = db.Column(db.Integer, primary_key=True)
    conversation_id = db.Column(
        db.Integer, db.ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role = db.Column(db.String(20), nullable=False)  # user | assistant | system
    content = db.Column(db.Text, nullable=False)
    metadata_json = db.Column(db.JSON, nullable=False, default=dict)
    created_at = db.Column(db.DateTime, default=utc_now, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "conversation_id": self.conversation_id,
            "role": self.role,
            "content": self.content,
            "metadata": self.metadata_json or {},
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Brief(db.Model):
    __tablename__ = "briefs"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    brief_content = db.Column(db.JSON, nullable=False, default=dict)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "brief_content": self.brief_content or {},
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
