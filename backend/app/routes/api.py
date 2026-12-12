from flask import Blueprint, current_app, g, jsonify, request, send_file
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.ml import get_evaluation_report
from app.models import Analysis, Brief, Project, Requirement, db, utc_now
from app.nlp import analyze_requirements, generate_clarification_questions
from app.services import build_structured_brief, generate_brief_pdf, get_llm_status
from app.utils.auth import require_auth
from app.utils.validators import ALLOWED_PROJECT_TYPES, normalize_project_type, validate_analyze_payload

api_bp = Blueprint("api", __name__, url_prefix="/api")


def _save_requirements(project_id: int, analysis_id: int, nlp_result: dict) -> None:
    for item in nlp_result.get("confirmed_requirements", []):
        db.session.add(
            Requirement(
                project_id=project_id,
                analysis_id=analysis_id,
                category=item.get("category", "General"),
                classification="Confirmed",
                title=(item.get("title") or "Confirmed Requirement")[:255],
                evidence_phrase=item.get("evidence_phrase", ""),
                original_sentence=item.get("original_sentence", ""),
                explanation=item.get("explanation", ""),
                manual_review=bool(item.get("manual_review", False)),
            )
        )
    for item in nlp_result.get("unclear_requirements", []):
        db.session.add(
            Requirement(
                project_id=project_id,
                analysis_id=analysis_id,
                category=item.get("category", "Clarity"),
                classification="Unclear",
                title=(item.get("vague_phrase") or "Unclear Statement")[:255],
                evidence_phrase=item.get("evidence_phrase", ""),
                original_sentence=item.get("original_sentence", ""),
                explanation=item.get("why_unclear", ""),
                manual_review=bool(item.get("manual_review", False)),
            )
        )


@api_bp.route("/health", methods=["GET"])
def health_check():
    db_status = "connected"
    status_code = 200
    try:
        db.session.execute(text("SELECT 1"))
    except SQLAlchemyError:
        db_status = "disconnected"
        status_code = 503
    return jsonify(
        {
            "status": "ok" if status_code == 200 else "degraded",
            "service": "BriefReady API",
            "database": db_status,
            "llm": get_llm_status(),
        }
    ), status_code


@api_bp.route("/project-types", methods=["GET"])
def get_project_types():
    return jsonify({"project_types": sorted(ALLOWED_PROJECT_TYPES)}), 200


@api_bp.route("/ml/metrics", methods=["GET"])
@require_auth
def get_ml_metrics():
    report = get_evaluation_report(current_app.config["ML_MODEL_DIR"])
    return jsonify({"ml_evaluation": report}), 200


@api_bp.route("/analyze", methods=["POST"])
@require_auth
def analyze_project_request():
    payload = request.get_json(silent=True)
    cleaned, error = validate_analyze_payload(
        payload,
        min_len=current_app.config.get("MIN_REQUEST_TEXT_LENGTH", 10),
        max_len=current_app.config.get("MAX_REQUEST_TEXT_LENGTH", 20000),
    )
    if error:
        return jsonify({"error": error}), 400

    try:
        nlp_result = analyze_requirements(
            client_request=cleaned["client_request"],
            project_type=cleaned["project_type"],
            project_name=cleaned["project_name"],
        )
    except Exception:
        return jsonify({"error": "Failed to process client request in NLP engine."}), 500

    try:
        project = None
        is_reanalysis = False
        if cleaned["project_id"] is not None:
            project = db.session.get(Project, cleaned["project_id"])
            if not project or project.user_id != g.current_user.id:
                return jsonify({"error": "Project not found for re-analysis."}), 404
            project.project_name = cleaned["project_name"]
            project.project_type = cleaned["project_type"]
            project.project_description = cleaned["project_description"]
            project.original_request = cleaned["client_request"]
            project.updated_at = utc_now()
            is_reanalysis = True
        else:
            project = Project(
                user_id=g.current_user.id,
                project_name=cleaned["project_name"],
                project_type=cleaned["project_type"],
                project_description=cleaned["project_description"],
                original_request=cleaned["client_request"],
            )
            db.session.add(project)
            db.session.flush()

        analysis = Analysis(
            project_id=project.id,
            summary=nlp_result["summary"],
            confirmed_requirements=nlp_result["confirmed_requirements"],
            unclear_requirements=nlp_result["unclear_requirements"],
            missing_information=nlp_result["missing_information"],
            potential_conflicts=nlp_result.get("potential_conflicts", []),
            vague_terms=nlp_result["vague_terms"],
            clarification_questions=nlp_result["clarification_questions"],
            technical_recommendations=nlp_result.get("technical_recommendations", []),
            risk_assessment=nlp_result.get("risk_assessment", []),
            evidence=nlp_result["evidence"],
            ml_predictions=nlp_result.get("ml_predictions", {}),
            statistics=nlp_result["statistics"],
            analysis_source=nlp_result.get("analysis_source", "local_ml_nlp"),
        )
        db.session.add(analysis)
        db.session.flush()
        _save_requirements(project.id, analysis.id, nlp_result)
        db.session.commit()

        status_code = 200 if is_reanalysis else 201
        return jsonify({"project": project.to_dict(include_details=True)}), status_code
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while saving analysis."}), 500


@api_bp.route("/analyze/questions", methods=["POST"])
@require_auth
def regenerate_questions():
    payload = request.get_json(silent=True) or {}
    project_id = payload.get("project_id")

    if project_id is not None:
        try:
            project = db.session.get(Project, int(project_id))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid project_id."}), 400
        if not project or project.user_id != g.current_user.id or not project.latest_analysis:
            return jsonify({"error": "Project or analysis not found."}), 404

        analysis = project.latest_analysis
        questions = generate_clarification_questions(
            unclear_requirements=analysis.unclear_requirements or [],
            missing_information=analysis.missing_information or [],
            project_type=project.project_type,
            potential_conflicts=analysis.potential_conflicts or [],
        )
        try:
            analysis.clarification_questions = questions
            db.session.commit()
        except SQLAlchemyError:
            db.session.rollback()
            return jsonify({"error": "Failed to update clarification questions."}), 500

        return jsonify({"clarification_questions": questions}), 200

    client_request = (payload.get("client_request") or "").strip()
    project_type = normalize_project_type(payload.get("project_type") or "")
    if not client_request or not project_type:
        return jsonify({"error": "Provide either project_id or valid client_request and project_type."}), 400

    nlp_result = analyze_requirements(client_request=client_request, project_type=project_type)
    return jsonify({"clarification_questions": nlp_result["clarification_questions"]}), 200


@api_bp.route("/projects", methods=["POST"])
@require_auth
def create_project():
    payload = request.get_json(silent=True)
    cleaned, error = validate_analyze_payload(
        payload,
        min_len=current_app.config.get("MIN_REQUEST_TEXT_LENGTH", 10),
        max_len=current_app.config.get("MAX_REQUEST_TEXT_LENGTH", 20000),
    )
    if error:
        return jsonify({"error": error}), 400
    try:
        project = Project(
            user_id=g.current_user.id,
            project_name=cleaned["project_name"],
            project_type=cleaned["project_type"],
            project_description=cleaned["project_description"],
            original_request=cleaned["client_request"],
        )
        db.session.add(project)
        db.session.commit()
        return jsonify({"project": project.to_dict(include_details=False)}), 201
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while creating project."}), 500


@api_bp.route("/projects", methods=["GET"])
@require_auth
def list_projects():
    search = (request.args.get("search") or "").strip().lower()
    project_type = (request.args.get("project_type") or "").strip()
    sort_by = (request.args.get("sort") or "updated_desc").strip().lower()

    query = Project.query.filter_by(user_id=g.current_user.id)
    if project_type and project_type.lower() != "all":
        normalized = normalize_project_type(project_type)
        if normalized:
            query = query.filter(Project.project_type == normalized)

    if sort_by == "name_asc":
        query = query.order_by(Project.project_name.asc())
    elif sort_by == "created_desc":
        query = query.order_by(Project.created_at.desc())
    else:
        query = query.order_by(Project.updated_at.desc())

    projects = query.all()
    if search:
        projects = [
            p
            for p in projects
            if search in p.project_name.lower()
            or search in p.project_type.lower()
            or search in (p.original_request or "").lower()
        ]

    return jsonify({"projects": [p.to_dict(include_details=False) for p in projects]}), 200


@api_bp.route("/projects", methods=["DELETE"])
@require_auth
def clear_all_projects():
    try:
        projects = Project.query.filter_by(user_id=g.current_user.id).all()
        count = len(projects)
        for p in projects:
            db.session.delete(p)
        db.session.commit()
        return jsonify({"message": f"Cleared {count} project(s) from history.", "deleted_count": count}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while clearing projects."}), 500


@api_bp.route("/projects/<int:project_id>", methods=["GET"])
@require_auth
def get_project(project_id: int):
    project = db.session.get(Project, project_id)
    if not project or project.user_id != g.current_user.id:
        return jsonify({"error": "Project not found."}), 404
    return jsonify({"project": project.to_dict(include_details=True)}), 200


@api_bp.route("/projects/<int:project_id>", methods=["PUT"])
@require_auth
def update_project(project_id: int):
    project = db.session.get(Project, project_id)
    if not project or project.user_id != g.current_user.id:
        return jsonify({"error": "Project not found."}), 404

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    try:
        if "project_name" in payload:
            name = (payload.get("project_name") or "").strip()
            if not name or len(name) > 150:
                return jsonify({"error": "Project name must be between 1 and 150 characters."}), 400
            project.project_name = name

        if "project_type" in payload:
            normalized = normalize_project_type(payload.get("project_type") or "")
            if not normalized:
                return jsonify({"error": "Invalid project type."}), 400
            project.project_type = normalized

        if "project_description" in payload:
            project.project_description = (payload.get("project_description") or "").strip()

        if "status" in payload:
            status_val = (payload.get("status") or "").strip()
            if status_val in {"Active", "In Review", "Approved", "Archived"}:
                project.status = status_val

        if "brief_content" in payload:
            brief_content = payload.get("brief_content")
            if not isinstance(brief_content, dict):
                return jsonify({"error": "brief_content must be an object."}), 400
            brief = project.latest_brief
            if brief:
                brief.brief_content = brief_content
                brief.updated_at = utc_now()
            else:
                brief = Brief(project_id=project.id, brief_content=brief_content)
                db.session.add(brief)

        project.updated_at = utc_now()
        db.session.commit()
        return jsonify({"project": project.to_dict(include_details=True)}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while updating project."}), 500


@api_bp.route("/projects/<int:project_id>", methods=["DELETE"])
@require_auth
def delete_project(project_id: int):
    project = db.session.get(Project, project_id)
    if not project or project.user_id != g.current_user.id:
        return jsonify({"error": "Project not found."}), 404

    try:
        db.session.delete(project)
        db.session.commit()
        return jsonify({"message": "Project deleted successfully."}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while deleting project."}), 500


@api_bp.route("/projects/<int:project_id>/generate-brief", methods=["POST"])
@require_auth
def generate_project_brief(project_id: int):
    project = db.session.get(Project, project_id)
    if not project or project.user_id != g.current_user.id:
        return jsonify({"error": "Project not found."}), 404

    analysis = project.latest_analysis
    if not analysis:
        return jsonify({"error": "Run requirement analysis before generating a project brief."}), 400

    try:
        brief_content = build_structured_brief(project, analysis)
        brief = project.latest_brief
        if brief:
            brief.brief_content = brief_content
            brief.updated_at = utc_now()
        else:
            brief = Brief(project_id=project.id, brief_content=brief_content)
            db.session.add(brief)

        project.updated_at = utc_now()
        db.session.commit()
        return jsonify({"brief": brief.to_dict(), "project": project.to_dict(include_details=True)}), 200
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Database error while saving project brief."}), 500


@api_bp.route("/projects/<int:project_id>/export", methods=["GET"])
@require_auth
def export_project_brief_pdf(project_id: int):
    project = db.session.get(Project, project_id)
    if not project or project.user_id != g.current_user.id:
        return jsonify({"error": "Project not found."}), 404

    brief = project.latest_brief
    if not brief:
        analysis = project.latest_analysis
        if not analysis:
            return jsonify({"error": "No brief or analysis found to export."}), 400
        brief_content = build_structured_brief(project, analysis)
    else:
        brief_content = brief.brief_content

    try:
        pdf_buffer = generate_brief_pdf(project, brief_content)
        safe_filename = "".join(
            ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in project.project_name
        ).strip("_") or "project_brief"
        return send_file(
            pdf_buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name=f"BriefReady_{safe_filename}.pdf",
        )
    except Exception:
        return jsonify({"error": "Failed to generate PDF document."}), 500


@api_bp.route("/dashboard/stats", methods=["GET"])
@require_auth
def get_dashboard_stats():
    try:
        projects = (
            Project.query.filter_by(user_id=g.current_user.id)
            .order_by(Project.updated_at.desc())
            .all()
        )
        project_ids = [p.id for p in projects]
        analyses = (
            Analysis.query.filter(Analysis.project_id.in_(project_ids))
            .order_by(Analysis.created_at.desc())
            .all()
            if project_ids
            else []
        )

        confirmed_total = 0
        unclear_total = 0
        missing_total = 0

        for project in projects:
            latest = project.latest_analysis
            if latest:
                confirmed_total += len(latest.confirmed_requirements or [])
                unclear_total += len(latest.unclear_requirements or [])
                missing_total += len(latest.missing_information or [])

        recent_projects = [p.to_dict(include_details=False) for p in projects[:5]]
        recent_activity = []
        for analysis in analyses[:6]:
            proj = db.session.get(Project, analysis.project_id)
            recent_activity.append(
                {
                    "analysis_id": analysis.id,
                    "project_id": analysis.project_id,
                    "project_name": proj.project_name if proj else "Unknown Project",
                    "project_type": proj.project_type if proj else "Unknown",
                    "confirmed_count": len(analysis.confirmed_requirements or []),
                    "unclear_count": len(analysis.unclear_requirements or []),
                    "missing_count": len(analysis.missing_information or []),
                    "created_at": analysis.created_at.isoformat() if analysis.created_at else None,
                }
            )

        classification_overview = [
            {"name": "Confirmed", "count": confirmed_total, "fill": "#10B981"},
            {"name": "Unclear", "count": unclear_total, "fill": "#F59E0B"},
            {"name": "Missing", "count": missing_total, "fill": "#EF4444"},
        ]

        return jsonify(
            {
                "total_projects": len(projects),
                "total_analyses": len(analyses),
                "confirmed_requirements": confirmed_total,
                "unclear_requirements": unclear_total,
                "missing_information": missing_total,
                "recent_projects": recent_projects,
                "recent_activity": recent_activity,
                "classification_overview": classification_overview,
            }
        ), 200
    except SQLAlchemyError:
        return jsonify({"error": "Database error while loading dashboard statistics."}), 500
