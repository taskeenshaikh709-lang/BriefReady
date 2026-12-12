"""
ReportLab PDF Export Service for BriefReady Project Briefs.
"""

from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


NAVY = colors.HexColor("#0F172A")
TEAL = colors.HexColor("#0D9488")
SLATE = colors.HexColor("#475569")
LIGHT_BG = colors.HexColor("#F8FAFC")
BORDER = colors.HexColor("#CBD5E1")


def _safe_text(value: Any) -> str:
    return escape(str(value or "")).replace("\n", "<br/>")


def generate_brief_pdf(project: Any, brief_content: dict[str, Any]) -> BytesIO:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0.7 * inch,
        leftMargin=0.7 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title=f"BriefReady - {project.project_name}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "BriefTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=NAVY,
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "BriefSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=TEAL,
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "BriefSection",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=NAVY,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BriefBody",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=SLATE,
        spaceAfter=6,
    )
    bullet_style = ParagraphStyle(
        "BriefBullet",
        parent=body_style,
        leftIndent=14,
        spaceAfter=4,
    )

    story = [
        Paragraph("BriefReady — Project Brief", title_style),
        Paragraph(
            "From vague requests to clear project briefs • Prepared by BriefReady (Team INNOVENTURES)",
            subtitle_style,
        ),
    ]

    meta_table = Table(
        [
            ["Project Name", _safe_text(project.project_name)],
            ["Project Type", _safe_text(project.project_type)],
            [
                "Generated On",
                datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            ],
        ],
        colWidths=[1.6 * inch, 4.9 * inch],
    )
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), LIGHT_BG),
                ("TEXTCOLOR", (0, 0), (0, -1), NAVY),
                ("TEXTCOLOR", (1, 0), (1, -1), SLATE),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9.5),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 10))

    text_sections = [
        ("1. Project Overview", brief_content.get("project_overview", "")),
        ("2. Project Objective", brief_content.get("project_objective", "")),
        ("3. Project Scope", brief_content.get("project_scope", "")),
    ]
    for heading, content in text_sections:
        story.append(Paragraph(heading, section_style))
        story.append(Paragraph(_safe_text(content or "Not specified."), body_style))

    list_sections = [
        ("4. Confirmed Requirements", brief_content.get("confirmed_requirements", [])),
        ("5. Unclear Requirements", brief_content.get("unclear_requirements", [])),
        ("6. Missing Information (To Confirm)", brief_content.get("missing_information", [])),
        (
            "7. Suggested Clarification Questions",
            brief_content.get("suggested_clarification_questions", []),
        ),
    ]
    for heading, items in list_sections:
        story.append(Paragraph(heading, section_style))
        if items:
            for item in items:
                story.append(Paragraph(f"• {_safe_text(item)}", bullet_style))
        else:
            story.append(Paragraph("None identified.", body_style))

    story.append(Paragraph("8. Timeline", section_style))
    story.append(
        Paragraph(
            _safe_text(brief_content.get("timeline") or "Not specified in client request."),
            body_style,
        )
    )

    story.append(Paragraph("9. Next Steps", section_style))
    steps = brief_content.get("next_steps", [])
    if steps:
        for step in steps:
            story.append(Paragraph(_safe_text(step), bullet_style))
    else:
        story.append(Paragraph("Review brief and confirm open questions with the client.", body_style))

    doc.build(story)
    buffer.seek(0)
    return buffer
