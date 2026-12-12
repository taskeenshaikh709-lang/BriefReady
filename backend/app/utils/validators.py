import re

ALLOWED_PROJECT_TYPES = {
    "E-commerce Website",
    "College Management System",
    "Portfolio Website",
    "Food Delivery Application",
    "SaaS Web Application",
    "Mobile Application",
    "Corporate Website",
    "Custom Software",
}

PROJECT_TYPE_ALIASES = {
    "ecommerce": "E-commerce Website",
    "e-commerce": "E-commerce Website",
    "e-commerce website": "E-commerce Website",
    "college management": "College Management System",
    "college management system": "College Management System",
    "portfolio": "Portfolio Website",
    "portfolio website": "Portfolio Website",
    "food delivery": "Food Delivery Application",
    "food delivery application": "Food Delivery Application",
    "food delivery app": "Food Delivery Application",
    "saas": "SaaS Web Application",
    "saas web application": "SaaS Web Application",
    "mobile app": "Mobile Application",
    "mobile application": "Mobile Application",
    "corporate website": "Corporate Website",
    "custom software": "Custom Software",
}


def normalize_project_type(raw_type: str) -> str | None:
    if not isinstance(raw_type, str):
        return None
    cleaned = re.sub(r"\s+", " ", raw_type.strip())
    if cleaned in ALLOWED_PROJECT_TYPES:
        return cleaned
    return PROJECT_TYPE_ALIASES.get(cleaned.lower())


def validate_analyze_payload(data: dict, min_len: int = 10, max_len: int = 20000):
    if not isinstance(data, dict):
        return None, "Request body must be a valid JSON object."

    project_name = (data.get("project_name") or "").strip()
    if not project_name:
        return None, "Project name is required."
    if len(project_name) > 150:
        return None, "Project name must be 150 characters or fewer."

    raw_type = data.get("project_type") or ""
    project_type = normalize_project_type(raw_type)
    if not project_type:
        allowed = ", ".join(sorted(ALLOWED_PROJECT_TYPES))
        return None, f"Invalid project type. Allowed types: {allowed}"

    client_request = (data.get("client_request") or "").strip()
    if not client_request:
        return None, "Client request text is required."
    if len(client_request) < min_len:
        return None, f"Client request must be at least {min_len} characters long."
    if len(client_request) > max_len:
        return None, f"Client request exceeds maximum length of {max_len} characters."

    project_description = (data.get("project_description") or "").strip()
    if len(project_description) > 2000:
        return None, "Project description must be 2000 characters or fewer."

    project_id = data.get("project_id")
    if project_id is not None:
        try:
            project_id = int(project_id)
        except (TypeError, ValueError):
            return None, "Invalid project_id."

    return {
        "project_name": project_name,
        "project_type": project_type,
        "client_request": client_request,
        "project_description": project_description,
        "project_id": project_id,
    }, None
