"""
Project Brief Generator Service.

Builds a comprehensive structured project brief strictly from the client's
original request and NLP/ML analysis without inventing unstated requirements.
"""

from __future__ import annotations

from typing import Any


def build_structured_brief(project: Any, analysis: Any) -> dict[str, Any]:
    confirmed = analysis.confirmed_requirements or []
    unclear = analysis.unclear_requirements or []
    missing = analysis.missing_information or []
    conflicts = getattr(analysis, "potential_conflicts", None) or []
    questions = analysis.clarification_questions or []
    tech_recs = getattr(analysis, "technical_recommendations", None) or []
    risks = getattr(analysis, "risk_assessment", None) or []

    timeline_items = [
        item for item in confirmed if (item.get("category") or "").lower() == "timeline"
    ]
    if timeline_items:
        timeline_text = "; ".join(
            f"{item.get('evidence_phrase')} ({item.get('original_sentence')})"
            for item in timeline_items
        )
    else:
        timeline_text = (
            "Not specified in the client's original request. "
            "Requires confirmation before committing to delivery milestones."
        )

    functional_reqs = [
        f"{item.get('title')} — Evidence: \"{item.get('evidence_phrase')}\""
        for item in confirmed
        if (item.get("category") or "").lower() in {"functional", "user", "integration"}
    ]
    non_functional_reqs = [
        f"[{item.get('category', 'Non-Functional')}] {item.get('title')} — Evidence: \"{item.get('evidence_phrase')}\""
        for item in confirmed
        if (item.get("category") or "").lower() in {"platform", "security", "performance", "budget", "timeline"}
    ]
    design_reqs = [
        f"{item.get('title')} — Evidence: \"{item.get('evidence_phrase')}\""
        for item in confirmed
        if (item.get("category") or "").lower() == "design"
    ]
    if not design_reqs:
        design_reqs = ["No concrete design constraints confirmed yet (see Unclear Requirements for subjective visual terms)."]

    confirmed_lines = [
        f"[{item.get('category', 'General')}] {item.get('title')} — Evidence: \"{item.get('evidence_phrase')}\""
        for item in confirmed
    ]
    unclear_lines = [
        f"\"{item.get('vague_phrase')}\" — {item.get('why_unclear')}"
        for item in unclear
    ]
    missing_lines = [
        f"{item.get('field_name')} (To confirm — not assumed mandatory): {item.get('importance')}"
        for item in missing
    ]
    conflict_lines = [
        f"{c.get('title')}: \"{c.get('evidence_a')}\" vs. \"{c.get('evidence_b')}\" — {c.get('suggested_resolution')}"
        for c in conflicts
    ]
    tech_lines = [
        f"[Suggested — {r.get('area')}] {r.get('recommendation')}"
        for r in tech_recs
    ]
    risk_lines = [
        f"[{r.get('level')} Risk] {r.get('risk')}: {r.get('detail')}"
        for r in risks
    ] + conflict_lines

    question_lines = [
        f"[{item.get('priority', 'Medium')}] {item.get('question')}"
        for item in questions
    ]

    description_note = (
        f" Additional context: {project.project_description}"
        if project.project_description
        else ""
    )

    project_overview = (
        f"Project '{project.project_name}' is categorized as a {project.project_type}.{description_note} "
        f"This brief synthesizes the client's original request while separating explicitly confirmed "
        f"requirements from ambiguous statements, potential conflicts, and unconfirmed scope areas."
    )

    project_objective = (
        f"Deliver a {project.project_type} aligned with the client's stated intent: "
        f"\"{project.original_request.strip()[:400]}"
        f"{'...' if len(project.original_request.strip()) > 400 else ''}\""
    )

    project_scope = (
        f"Confirmed Scope Items: {len(confirmed)} explicitly supported requirement(s). "
        f"Items Requiring Clarification: {len(unclear)} vague/incomplete statement(s). "
        f"Potential Conflicts: {len(conflicts)} flagged tension(s). "
        f"Unconfirmed Domain Areas: {len(missing)} checklist item(s) not yet mentioned by the client."
    )

    next_steps = [
        "1. Share the Suggested Clarification Questions with the client prior to estimation.",
        "2. Resolve all Unclear Requirements and Potential Conflicts into measurable acceptance criteria.",
        "3. Confirm which Missing Information items are in-scope for Phase 1 vs. out-of-scope.",
        "4. Finalize timeline, budget, and sign off on this Project Brief before development begins.",
    ]

    return {
        "project_overview": project_overview,
        "project_objective": project_objective,
        "project_scope": project_scope,
        "functional_requirements": functional_reqs or ["No explicit functional requirements confirmed yet."],
        "non_functional_requirements": non_functional_reqs or ["No explicit non-functional constraints confirmed yet."],
        "design_requirements": design_reqs,
        "technical_considerations": tech_lines or ["Establish baseline architecture after clarifying open scope."],
        "confirmed_requirements": confirmed_lines,
        "unclear_requirements": unclear_lines,
        "missing_information": missing_lines,
        "risks_and_dependencies": risk_lines or ["No critical risks flagged beyond standard discovery."],
        "suggested_clarification_questions": question_lines,
        "timeline": timeline_text,
        "next_steps": next_steps,
    }
