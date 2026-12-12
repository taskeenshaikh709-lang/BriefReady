"""
BriefReady AI Conversational Requirement Engineering Agent.

Provides context-aware, evidence-based requirement analysis and multi-turn
consultation grounded in the local NLP/ML engine, with optional LLM refinement
when explicitly configured.
"""

from __future__ import annotations

import re
from typing import Any

from app.nlp import analyze_requirements
from app.services.optional_llm import call_optional_llm, is_optional_llm_configured


def _looks_like_new_request(user_text: str, has_existing_analysis: bool) -> bool:
    lowered = user_text.strip().lower()
    if not has_existing_analysis:
        return True
    if any(
        lowered.startswith(prefix)
        for prefix in ("analyse this", "analyze this", "client request:", "here is the client", "new request:")
    ):
        return True
    if len(user_text.strip()) >= 140 and not lowered.endswith("?"):
        return True
    return False


def _format_initial_agent_response(
    analysis: dict[str, Any],
    project_name: str,
    project_type: str,
) -> str:
    confirmed = analysis.get("confirmed_requirements", [])
    unclear = analysis.get("unclear_requirements", [])
    missing = analysis.get("missing_information", [])
    conflicts = analysis.get("potential_conflicts", [])
    questions = analysis.get("clarification_questions", [])
    recs = analysis.get("technical_recommendations", [])
    risks = analysis.get("risk_assessment", [])
    stats = analysis.get("statistics", {})

    lines: list[str] = [
        f"### BriefReady AI — Requirement Engineering Analysis",
        f"**Project:** {project_name or 'Untitled Project'} ({project_type}) | **Clarity Score:** {stats.get('clarity_score', 0)}% | **Engine:** Local ML/NLP",
        "",
        analysis.get("summary", ""),
        "",
    ]

    if confirmed:
        lines.append("#### 1. Confirmed Requirements (Evidence-Backed)")
        for item in confirmed[:8]:
            lines.append(
                f"- **[{item.get('category', 'General')}] {item.get('title')}**\n"
                f"  - *What the client said:* \"{item.get('evidence_phrase')}\"\n"
                f"  - *Why it matters:* {item.get('explanation')}"
            )
        lines.append("")

    if unclear:
        lines.append("#### 2. Ambiguous / Unclear Statements")
        for item in unclear[:6]:
            lines.append(
                f"- **\"{item.get('vague_phrase')}\"** (in: *\"{item.get('original_sentence')}\"*)\n"
                f"  - *What remains uncertain:* {item.get('why_unclear')}\n"
                f"  - *What to clarify:* {item.get('suggested_clarification')}"
            )
        lines.append("")

    if conflicts:
        lines.append("#### 3. Potential Conflicts")
        for c in conflicts:
            lines.append(
                f"- **{c.get('title')}**\n"
                f"  - *Evidence:* \"{c.get('evidence_a')}\" vs. \"{c.get('evidence_b')}\"\n"
                f"  - *Resolution:* {c.get('suggested_resolution')}"
            )
        lines.append("")

    if missing:
        lines.append("#### 4. Missing / Unconfirmed Scope Areas")
        for m in missing[:6]:
            lines.append(
                f"- **{m.get('field_name')}** *(Not assumed mandatory)*: {m.get('importance')}"
            )
        lines.append("")

    if recs:
        lines.append("#### 5. Deterministic Technical Considerations")
        for r in recs[:4]:
            lines.append(f"- **{r.get('area')}:** {r.get('recommendation')}")
        lines.append("")

    if risks:
        lines.append("#### 6. Delivery Risks")
        for r in risks[:4]:
            lines.append(f"- **[{r.get('level')}] {r.get('risk')}:** {r.get('detail')}")
        lines.append("")

    if questions:
        lines.append("#### 7. Recommended Clarification Questions")
        for idx, q in enumerate(questions[:6], start=1):
            lines.append(f"{idx}. **[{q.get('priority', 'Medium')}]** {q.get('question')}")

    return "\n".join(lines).strip()


def _answer_followup_locally(
    user_message: str,
    project: Any | None,
    analysis_dict: dict[str, Any],
) -> tuple[str, list[str]]:
    lowered = user_message.lower()
    confirmed = analysis_dict.get("confirmed_requirements", [])
    unclear = analysis_dict.get("unclear_requirements", [])
    missing = analysis_dict.get("missing_information", [])
    conflicts = analysis_dict.get("potential_conflicts", [])
    questions = analysis_dict.get("clarification_questions", [])
    recs = analysis_dict.get("technical_recommendations", [])
    risks = analysis_dict.get("risk_assessment", [])
    proj_name = project.project_name if project else "this project"
    proj_type = project.project_type if project else "Software Project"

    follow_ups = [
        "What are the highest-priority clarification questions to send the client?",
        "What technical architecture and risks should we plan for?",
        "Summarize what is confirmed vs. still unconfirmed.",
    ]

    if any(k in lowered for k in ("risk", "danger", "delay", "creep", "problem")):
        lines = [f"### Risk Assessment for {proj_name} (Local Analysis)"]
        if risks:
            for r in risks:
                lines.append(f"- **[{r['level']}] {r['risk']}:** {r['detail']}")
        else:
            lines.append("- No major structural risks were flagged in the current request, though confirming timeline and budget is still recommended.")
        if conflicts:
            lines.append("\n**Flagged Conflicts:**")
            for c in conflicts:
                lines.append(f"- {c['title']}: {c['suggested_resolution']}")
        return "\n".join(lines), follow_ups

    if any(k in lowered for k in ("question", "ask", "clarif", "email", "client")):
        lines = [f"### Recommended Client Clarification Questions for {proj_name}"]
        if questions:
            for i, q in enumerate(questions, 1):
                lines.append(f"{i}. **[{q.get('priority', 'Medium')}]** {q.get('question')} *(Reason: {q.get('related_to')})*")
        else:
            lines.append("All core scope areas appear clearly specified in the current request.")
        return "\n".join(lines), follow_ups

    if any(k in lowered for k in ("tech", "architect", "stack", "database", "api", "recommend", "security")):
        lines = [f"### Technical & Architecture Considerations for {proj_name} ({proj_type})"]
        for r in recs:
            lines.append(f"- **{r['area']}:** {r['recommendation']} *({r['basis']})*")
        if confirmed:
            lines.append("\n**Confirmed Technical Signals in Client Request:**")
            for c in confirmed[:6]:
                lines.append(f"- [{c.get('category')}] {c.get('title')} — *\"{c.get('evidence_phrase')}\"*")
        return "\n".join(lines), follow_ups

    if any(k in lowered for k in ("unclear", "vague", "ambigu", "conflict", "contradict")):
        lines = [f"### Ambiguities & Potential Conflicts in {proj_name}"]
        if unclear:
            for u in unclear:
                lines.append(
                    f"- **\"{u.get('vague_phrase')}\"** — {u.get('why_unclear')}\n"
                    f"  - *Suggested question:* {u.get('suggested_clarification')}"
                )
        else:
            lines.append("- No vague expressions were flagged.")
        if conflicts:
            lines.append("\n**Potential Conflicts:**")
            for c in conflicts:
                lines.append(f"- **{c['title']}:** {c['explanation']} ({c['suggested_resolution']})")
        return "\n".join(lines), follow_ups

    # Default context-aware summary response
    lines = [
        f"### Context-Aware Summary for {proj_name} ({proj_type})",
        f"- **Confirmed Requirements:** {len(confirmed)} explicit item(s) backed by client quotes.",
        f"- **Unclear Statements:** {len(unclear)} vague/unmeasurable phrase(s) needing acceptance criteria.",
        f"- **Missing Information:** {len(missing)} domain checklist item(s) not yet mentioned (not assumed mandatory).",
        f"- **Potential Conflicts:** {len(conflicts)} flagged constraint tension(s).",
        "",
        "**Recommended Next Action:**",
    ]
    if questions:
        lines.append(f"Start by asking the client: *\"{questions[0]['question']}\"*")
    else:
        lines.append("You have enough confirmed evidence to generate and review the structured Project Brief.")
    return "\n".join(lines), follow_ups


def generate_agent_reply(
    user_message: str,
    project: Any | None = None,
    project_type: str = "Custom Software",
    project_name: str = "",
    history: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """
    Generate a BriefReady AI response for either a new client request or a follow-up question.
    """
    existing_analysis = project.latest_analysis.to_dict() if (project and project.latest_analysis) else None
    is_new_analysis = _looks_like_new_request(user_message, existing_analysis is not None)

    analysis_result: dict[str, Any] | None = None
    source_label = "local_ml_nlp"

    if is_new_analysis:
        # Strip conversational lead-in if present so evidence quotes remain clean
        cleaned_req = re.sub(
            r"^(?:analyse|analyze)\s+this\s+(?:client\s+)?request\s*[:\-]?\s*",
            "",
            user_message.strip(),
            flags=re.IGNORECASE,
        ).strip() or user_message.strip()

        eff_type = project.project_type if project else project_type
        eff_name = project.project_name if project else (project_name or "Workspace Analysis")
        analysis_result = analyze_requirements(
            client_request=cleaned_req,
            project_type=eff_type,
            project_name=eff_name,
        )
        reply_text = _format_initial_agent_response(analysis_result, eff_name, eff_type)
        follow_ups = [
            "What are the biggest risks or potential conflicts here?",
            "Draft the top clarification questions to send to the client.",
            "What technical architecture should I consider?",
        ]
    else:
        reply_text, follow_ups = _answer_followup_locally(user_message, project, existing_analysis)

    # Optional LLM refinement only when explicitly configured
    if is_optional_llm_configured():
        context_snapshot = analysis_result or existing_analysis or {}
        system_prompt = (
            "You are BriefReady AI, a senior software requirement engineering consultant. "
            "Distinguish facts from assumptions. Never invent client requirements. "
            f"Ground your answer strictly in this verified local analysis JSON: "
            f"confirmed={len(context_snapshot.get('confirmed_requirements', []))}, "
            f"unclear={context_snapshot.get('unclear_requirements', [])[:4]}, "
            f"missing={[m.get('field_name') for m in context_snapshot.get('missing_information', [])[:5]]}, "
            f"conflicts={context_snapshot.get('potential_conflicts', [])}."
        )
        llm_messages = [*(history or []), {"role": "user", "content": user_message}]
        llm_resp = call_optional_llm(system_prompt=system_prompt, messages=llm_messages)
        if llm_resp and llm_resp.get("text"):
            reply_text = (
                f"{llm_resp['text']}\n\n"
                f"---\n*Assisted by optional LLM ({llm_resp['provider']}: {llm_resp['model']}) "
                f"grounded on BriefReady Local ML/NLP evidence.*"
            )
            source_label = "hybrid_llm"

    return {
        "reply": reply_text,
        "analysis": analysis_result,
        "analysis_source": source_label,
        "follow_up_suggestions": follow_ups,
        "is_new_analysis": is_new_analysis,
    }
