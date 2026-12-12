import os
import sys

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from app.ml import predict_sentence_class, train_and_evaluate
from app.models import db
from app.utils.auth import clear_rate_limits
from config import TestConfig


@pytest.fixture
def app_instance(tmp_path):
    class TempTestConfig(TestConfig):
        ML_MODEL_DIR = str(tmp_path / "ml_artifacts")

    clear_rate_limits()
    app = create_app(TempTestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app_instance):
    return app_instance.test_client()


def register_and_get_headers(
    client,
    username="alex_rivera",
    email="alex@briefready.dev",
    name="Alex Rivera",
    password="Password123!",
):
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "username": username,
            "email": email,
            "password": password,
            "confirm_password": password,
            "professional_role": "Software Developer",
        },
    )
    assert resp.status_code == 201
    token = resp.get_json()["token"]
    return {"Authorization": f"Bearer {token}"}, resp.get_json()["user"]


PROJECT_CASES = [
    (
        "UrbanWear Storefront",
        "E-commerce Website",
        (
            "We need a modern and attractive e-commerce website for our clothing brand. "
            "Customers should sign up, browse a product catalog with search and filter by size, "
            "add to cart, and pay via Stripe or Razorpay. Make it very fast and launch within 6 weeks "
            "with a budget of $4,500."
        ),
    ),
    (
        "EduCampus ERP Portal",
        "College Management System",
        (
            "Build a professional college management system web application with a student portal, "
            "faculty dashboard, and admin panel. Faculty need attendance tracking and marks entry, "
            "and students need timetable viewing and PDF export for exam results. Make it very secure "
            "and complete it quickly."
        ),
    ),
    (
        "Aarav Design Studio",
        "Portfolio Website",
        (
            "I want a clean, modern portfolio website with a minimalist layout and dark mode. "
            "It should include a project gallery with case studies, resume download, and a contact form. "
            "Make it attractive and affordable, ready in 2 weeks."
        ),
    ),
    (
        "QuickBite Delivery",
        "Food Delivery Application",
        (
            "We want a food delivery application for iOS and Android with restaurant listing, "
            "menu browsing, cart and checkout, and live GPS tracking for orders. Customers should "
            "get push notifications and pay with UPI or Stripe. Make it seamless, scalable, and "
            "similar to Zomato, delivered in 3 months."
        ),
    ),
]


def test_authentication_and_user_isolation(client):
    # Health check verifies DB connectivity
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.get_json()["database"] == "connected"

    # Protected route rejects unauthenticated access
    assert client.get("/api/projects").status_code == 401
    assert client.get("/api/auth/me").status_code == 401

    # Register User A with unique username & email
    headers_a, user_a = register_and_get_headers(
        client, username="user_alpha", email="usera@test.dev", name="User A"
    )
    assert user_a["email"] == "usera@test.dev"
    assert user_a["username"] == "user_alpha"

    # Duplicate username prevented
    dup_user = client.post(
        "/api/auth/register",
        json={
            "full_name": "Dup User",
            "username": "user_alpha",
            "email": "other@test.dev",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert dup_user.status_code == 409

    # Duplicate email prevented
    dup_resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Dup",
            "username": "another_user",
            "email": "usera@test.dev",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert dup_resp.status_code == 409

    # Invalid login rejected
    bad_login = client.post("/api/auth/login", json={"identifier": "user_alpha", "password": "wrong"})
    assert bad_login.status_code == 401

    # Valid login with username AND with email
    assert client.post("/api/auth/login", json={"identifier": "user_alpha", "password": "Password123!"}).status_code == 200
    assert client.post("/api/auth/login", json={"identifier": "usera@test.dev", "password": "Password123!"}).status_code == 200
    assert client.get("/api/auth/me", headers=headers_a).status_code == 200

    # Profile update
    prof = client.put(
        "/api/auth/me",
        headers=headers_a,
        json={"full_name": "User Alpha Updated", "professional_role": "Product Lead"},
    )
    assert prof.status_code == 200
    assert prof.get_json()["user"]["full_name"] == "User Alpha Updated"

    # User A creates a project & analysis
    p_resp = client.post(
        "/api/analyze",
        headers=headers_a,
        json={
            "project_name": "Private Project A",
            "project_type": "Custom Software",
            "client_request": "Build a secure web app with login and Stripe payments.",
        },
    )
    assert p_resp.status_code == 201
    proj_id = p_resp.get_json()["project"]["id"]

    # Register User B and verify complete isolation
    headers_b, _ = register_and_get_headers(
        client, username="user_beta", email="userb@test.dev", name="User B"
    )
    assert client.get(f"/api/projects/{proj_id}", headers=headers_b).status_code == 404
    assert client.put(f"/api/projects/{proj_id}", headers=headers_b, json={"project_name": "Hacked"}).status_code == 404
    assert client.delete(f"/api/projects/{proj_id}", headers=headers_b).status_code == 404
    assert client.get(f"/api/projects/{proj_id}/export", headers=headers_b).status_code == 404
    assert client.get("/api/projects", headers=headers_b).get_json()["projects"] == []

    # Forgot & Reset password flow
    forgot = client.post("/api/auth/forgot-password", json={"email": "usera@test.dev"})
    assert forgot.status_code == 200
    reset_token = forgot.get_json().get("dev_reset_token")
    assert reset_token

    reset = client.post(
        "/api/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "NewPassword456!",
            "confirm_password": "NewPassword456!",
        },
    )
    assert reset.status_code == 200

    relogin = client.post("/api/auth/login", json={"identifier": "user_alpha", "password": "NewPassword456!"})
    assert relogin.status_code == 200

    # Logout
    assert client.post("/api/auth/logout").status_code == 200


@pytest.mark.parametrize("project_name,project_type,client_request", PROJECT_CASES)
def test_full_workflow_across_project_types(client, project_name, project_type, client_request):
    headers, _ = register_and_get_headers(client)

    resp = client.post(
        "/api/analyze",
        headers=headers,
        json={
            "project_name": project_name,
            "project_type": project_type,
            "client_request": client_request,
        },
    )
    assert resp.status_code == 201
    project = resp.get_json()["project"]
    project_id = project["id"]
    analysis = project["analysis"]

    assert len(analysis["confirmed_requirements"]) >= 2
    assert len(analysis["unclear_requirements"]) >= 1
    assert len(analysis["vague_terms"]) >= 1
    assert len(analysis["clarification_questions"]) >= 1
    assert len(analysis["technical_recommendations"]) >= 1
    assert analysis["analysis_source"] == "local_ml_nlp"

    # Evidence fidelity check
    lowered_req = client_request.lower()
    for item in analysis["confirmed_requirements"]:
        assert item["evidence_phrase"].lower() in lowered_req
    for item in analysis["unclear_requirements"]:
        assert item["evidence_phrase"].lower() in lowered_req

    # Regenerate clarification questions
    q_resp = client.post("/api/analyze/questions", headers=headers, json={"project_id": project_id})
    assert q_resp.status_code == 200
    assert len(q_resp.get_json()["clarification_questions"]) >= 1

    # Generate 14-section brief
    brief_resp = client.post(f"/api/projects/{project_id}/generate-brief", headers=headers)
    assert brief_resp.status_code == 200
    brief_content = brief_resp.get_json()["brief"]["brief_content"]
    for key in (
        "project_overview",
        "functional_requirements",
        "non_functional_requirements",
        "technical_considerations",
        "confirmed_requirements",
        "risks_and_dependencies",
        "next_steps",
    ):
        assert key in brief_content

    # Edit and save brief
    brief_content["project_overview"] = f"Edited overview for {project_name}"
    edit_resp = client.put(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"brief_content": brief_content},
    )
    assert edit_resp.status_code == 200
    assert (
        edit_resp.get_json()["project"]["brief"]["brief_content"]["project_overview"]
        == f"Edited overview for {project_name}"
    )

    # Export brief as PDF
    pdf_resp = client.get(f"/api/projects/{project_id}/export", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.mimetype == "application/pdf"
    assert pdf_resp.data.startswith(b"%PDF-")

    # Dashboard stats
    stats_resp = client.get("/api/dashboard/stats", headers=headers)
    assert stats_resp.status_code == 200
    stats = stats_resp.get_json()
    assert stats["total_projects"] >= 1
    assert stats["total_analyses"] >= 1


def test_conflict_detection_and_conversational_agent(client):
    headers, _ = register_and_get_headers(client, username="agent_user", email="agent@test.dev")

    # Initial chat message with a contradiction (offline vs real-time cloud notifications)
    chat_1 = client.post(
        "/api/chat",
        headers=headers,
        json={
            "project_name": "FieldSync App",
            "project_type": "Mobile Application",
            "message": (
                "Analyse this client request: The mobile application must work completely offline "
                "without internet, and users should receive real-time cloud push notifications."
            ),
        },
    )
    assert chat_1.status_code == 200
    data_1 = chat_1.get_json()
    conv_id = data_1["conversation"]["id"]
    project = data_1["project"]
    assert len(project["analysis"]["potential_conflicts"]) >= 1
    assert "Potential Conflicts" in data_1["assistant_message"]["content"]

    # Multi-turn follow-up in same conversation
    chat_2 = client.post(
        "/api/chat",
        headers=headers,
        json={
            "conversation_id": conv_id,
            "message": "What are the biggest risks here?",
        },
    )
    assert chat_2.status_code == 200
    assert len(chat_2.get_json()["conversation"]["messages"]) == 4
    assert "Risk" in chat_2.get_json()["assistant_message"]["content"]

    # Rename, regenerate, list, and delete conversation
    assert client.put(f"/api/conversations/{conv_id}", headers=headers, json={"title": "FieldSync Review"}).status_code == 200
    assert client.post(f"/api/conversations/{conv_id}/regenerate", headers=headers).status_code == 200
    convs = client.get("/api/conversations", headers=headers).get_json()["conversations"]
    assert any(c["id"] == conv_id and c["title"] == "FieldSync Review" for c in convs)
    assert client.delete(f"/api/conversations/{conv_id}", headers=headers).status_code == 200


def test_ml_pipeline_training_evaluation_and_prediction(tmp_path, client):
    report = train_and_evaluate(tmp_path)
    assert report["dataset_type"] == "prototype_curated_dataset"
    assert report["selected_model"] in {"LogisticRegression", "LinearSVC"}
    assert len(report["models_compared"]) == 2
    for m in report["models_compared"]:
        assert 0.0 <= m["accuracy"] <= 1.0
        assert "confusion_matrix" in m

    pred = predict_sentence_class("Make the app modern and fast.", tmp_path)
    assert pred["predicted_label"] in {"confirmed", "unclear", "missing", "conflict"}
    assert pred["is_prototype_model"] is True

    headers, _ = register_and_get_headers(client, username="ml_user", email="ml@test.dev")
    api_report = client.get("/api/ml/metrics", headers=headers)
    assert api_report.status_code == 200
    assert api_report.get_json()["ml_evaluation"]["selected_model"] in {"LogisticRegression", "LinearSVC"}
