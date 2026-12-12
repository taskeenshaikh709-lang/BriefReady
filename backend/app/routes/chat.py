"""
Conversational AI Workspace Routes for BriefReady AI.
"""

from __future__ import annotations

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy.exc import SQLAlchemyError

from app.models import Analysis, Conversation, Message, Project, Requirement, db, utc_now
from app.services import generate_agent_reply
from app.utils.auth import require_auth
from app.utils.validators import normalize_project_type

chat_bp = Blueprint("chat", __name__, url_prefix="/api")


def _persist_analysis_for_project(project: Project, analysis_data: dict) -> Analysis:
    analysis = Analysis(
        project_id=project.id,
        summary=analysis_data["summary"],
        confirmed_requirements=analysis_data["confirmed_requirements"],
        unclear_requirements=analysis_data["unclear_requirements"],
        missing_information=analysis_data["missing_information"],
        potential_conflicts=analysis_data.get("potential_conflicts", []),
        vague_terms=analysis_data["vague_terms"],
        clarification_questions=analysis_data["clarification_questions"],
        technical_recommendations=analysis_data.get("technical_recommendations", []),
        risk_assessment=analysis_data.get("risk_assessment", []),
        evidence=analysis_data["evidence"],
        ml_predictions=analysis_data.get("ml_predictions", {}),
        statistics=analysis_data["statistics"],
        analysis_source=analysis_data.get("analysis_source", "local_ml_nlp"),
    )
    db.session.add(analysis)
    db.session.flush()

    for item in analysis_data.get("confirmed_requirements", []):
        db.session.add(
            Requirement(
                project_id=project.id,
                analysis_id=analysis.id,
                category=item.get("category", "General"),
                classification="Confirmed",
                title=(item.get("title") or "Confirmed Requirement")[:255],
                evidence_phrase=item.get("evidence_phrase", ""),
                original_sentence=item.get("original_sentence", ""),
                explanation=item.get("explanation", ""),
                manual_review=bool(item.get("manual_review", False)),
            )
        )
    for item in analysis_data.get("unclear_requirements", []):
        db.session.add(
            Requirement(
                project_id=project.id,
                analysis_id=analysis.id,
                category=item.get("category", "Clarity"),
                classification="Unclear",
                title=(item.get("vague_phrase") or "Unclear Statement")[:255],
                evidence_phrase=item.get("evidence_phrase", ""),
                original_sentence=item.get("original_sentence", ""),
                explanation=item.get("why_unclear", ""),
                manual_review=bool(item.get("manual_review", False)),
            )
        )
    return analysis


@chat_bp.route("/chat", methods=["POST"])
@require_auth
def chat_with_agent():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    message_text = (payload.get("message") or "").strip()
    max_len = current_app.config.get("MAX_REQUEST_TEXT_LENGTH", 20000)
    if not message_text:
        return jsonify({"error": "Message text is required."}), 400
    if len(message_text) > max_len:
        return jsonify({"error": f"Message exceeds maximum length of {max_len} characters."}), 400

    conversation_id = payload.get("conversation_id")
    project_id = payload.get("project_id")
    project_name = (payload.get("project_name") or "").strip()
    project_type = normalize_project_type(payload.get("project_type") or "") or "Custom Software"

    conversation = None
    if conversation_id is not None:
        try:
            conversation = db.session.get(Conversation, int(conversation_id))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid conversation_id."}), 400
        if not conversation or conversation.user_id != g.current_user.id:
            return jsonify({"error": "Conversation not found."}), 404

    project = None
    target_project_id = project_id if project_id is not None else (conversation.project_id if conversation else None)
    if target_project_id is not None:
        try:
            project = db.session.get(Project, int(target_project_id))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid project_id."}), 400
        if not project or project.user_id != g.current_user.id:
            return jsonify({"error": "Project not found."}), 404

    history = []
    if conversation:
        history = [{"role": m.role, "content": m.content} for m in conversation.messages]

    agent_result = generate_agent_reply(
        user_message=message_text,
        project=project,
        project_type=project_type,
        project_name=project_name,
        history=history,
    )

    try:
        # If this turn produced a fresh requirement analysis and no project was linked yet, create one
        if agent_result.get("analysis") is not None:
            if project is None:
                inferred_name = project_name or (message_text[:48].strip() + ("..." if len(message_text) > 48 else ""))
                project = Project(
                    user_id=g.current_user.id,
                    project_name=inferred_name,
                    project_type=project_type,
                    project_description="Created via BriefReady AI Workspace",
                    original_request=message_text,
                )
                db.session.add(project)
                db.session.flush()
            else:
                project.original_request = message_text
                project.updated_at = utc_now()
            _persist_analysis_for_project(project, agent_result["analysis"])

        if conversation is None:
            title = (project.project_name if project else message_text[:60]).strip()
            conversation = Conversation(
                user_id=g.current_user.id,
                project_id=project.id if project else None,
                title=title[:200],
            )
            db.session.add(conversation)
            db.session.flush()
        elif project and not conversation.project_id:
            conversation.project_id = project.id

        user_msg = Message(
            conversation_id=conversation.id,
            role="user",
            content=message_text,
            metadata_json={},
        )
        assistant_msg = Message(
            conversation_id=conversation.id,
            role="assistant",
            content=agent_result["reply"],
            metadata_json={
                "analysis_source": agent_result["analysis_source"],
                "follow_up_suggestions": agent_result["follow_up_suggestions"],
                "is_new_analysis": agent_result["is_new_analysis"],
            },
        )
        db.session.add(user_msg)
        db.session.add(assistant_msg)
        conversation.updated_at = utc_now()
        db.session.commit()

        return jsonify(
            {
                "conversation": conversation.to_dict(include_messages=True),
                "project": project.to_dict(include_details=True) if project else None,
                "assistant_message": assistant_msg.to_dict(),
                "analysis_source": agent_result["analysis_source"],
                "follow_up_suggestions": agent_result["follow_up_suggestions"],
            }
        ), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while saving conversation."}), 500


@chat_bp.route("/conversations", methods=["GET"])
@require_auth
def list_conversations():
    convs = (
        Conversation.query.filter_by(user_id=g.current_user.id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    return jsonify({"conversations": [c.to_dict(include_messages=False) for c in convs]}), 200


@chat_bp.route("/conversations/<int:conv_id>", methods=["GET"])
@require_auth
def get_conversation(conv_id: int):
    conv = db.session.get(Conversation, conv_id)
    if not conv or conv.user_id != g.current_user.id:
        return jsonify({"error": "Conversation not found."}), 404
    data = conv.to_dict(include_messages=True)
    if conv.project_id:
        proj = db.session.get(Project, conv.project_id)
        if proj and proj.user_id == g.current_user.id:
            data["project"] = proj.to_dict(include_details=True)
    return jsonify({"conversation": data}), 200


@chat_bp.route("/conversations/<int:conv_id>", methods=["PUT"])
@require_auth
def rename_conversation(conv_id: int):
    conv = db.session.get(Conversation, conv_id)
    if not conv or conv.user_id != g.current_user.id:
        return jsonify({"error": "Conversation not found."}), 404

    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    if not title or len(title) > 200:
        return jsonify({"error": "Conversation title must be between 1 and 200 characters."}), 400

    try:
        conv.title = title
        conv.updated_at = utc_now()
        db.session.commit()
        return jsonify({"conversation": conv.to_dict(include_messages=False)}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while renaming conversation."}), 500


@chat_bp.route("/conversations/<int:conv_id>", methods=["DELETE"])
@require_auth
def delete_conversation(conv_id: int):
    conv = db.session.get(Conversation, conv_id)
    if not conv or conv.user_id != g.current_user.id:
        return jsonify({"error": "Conversation not found."}), 404
    try:
        db.session.delete(conv)
        db.session.commit()
        return jsonify({"message": "Conversation deleted."}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while deleting conversation."}), 500


@chat_bp.route("/conversations/<int:conv_id>/regenerate", methods=["POST"])
@require_auth
def regenerate_last_response(conv_id: int):
    conv = db.session.get(Conversation, conv_id)
    if not conv or conv.user_id != g.current_user.id:
        return jsonify({"error": "Conversation not found."}), 404

    user_msgs = [m for m in conv.messages if m.role == "user"]
    if not user_msgs:
        return jsonify({"error": "No user message found to regenerate."}), 400

    last_user = user_msgs[-1]
    project = db.session.get(Project, conv.project_id) if conv.project_id else None
    history = [{"role": m.role, "content": m.content} for m in conv.messages if m.id < last_user.id]

    agent_result = generate_agent_reply(
        user_message=last_user.content,
        project=project,
        project_type=project.project_type if project else "Custom Software",
        project_name=project.project_name if project else conv.title,
        history=history,
    )

    try:
        # Replace trailing assistant message if present, else append
        if conv.messages and conv.messages[-1].role == "assistant":
            conv.messages[-1].content = agent_result["reply"]
            conv.messages[-1].metadata_json = {
                "analysis_source": agent_result["analysis_source"],
                "follow_up_suggestions": agent_result["follow_up_suggestions"],
                "regenerated": True,
            }
        else:
            db.session.add(
                Message(
                    conversation_id=conv.id,
                    role="assistant",
                    content=agent_result["reply"],
                    metadata_json={
                        "analysis_source": agent_result["analysis_source"],
                        "follow_up_suggestions": agent_result["follow_up_suggestions"],
                        "regenerated": True,
                    },
                )
            )
        conv.updated_at = utc_now()
        db.session.commit()
        return jsonify({"conversation": conv.to_dict(include_messages=True)}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while regenerating response."}), 500
