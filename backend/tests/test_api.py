"""End-to-end backend API tests for Student Performance Prediction service.

Covers: root, model info, predict, seed, students CRUD, list filters,
dashboard stats, and AI recommendations (Emergent LLM).
"""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://ml-performance-hub-2.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


VALID_FEATURES = {
    "age": 17,
    "study_time": 3,
    "failures": 0,
    "absences": 5,
    "G1": 14,
    "G2": 15,
    "assignment_score": 82,
    "attendance_pct": 93,
    "family_support": 1,
    "school_support": 1,
    "internet": 1,
    "higher_edu_goal": 1,
    "health": 4,
}


@pytest.fixture(scope="session")
def seeded(client):
    """Seed once for the whole test session."""
    r = client.post(f"{API}/seed")
    assert r.status_code == 200, r.text
    return r.json()


# ---------- Root & model info ----------
class TestMeta:
    def test_root(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert data["service"].startswith("Student Performance")
        assert isinstance(data["model_accuracy"], float)
        assert 0.5 <= data["model_accuracy"] <= 1.0
        assert isinstance(data["features"], list)
        assert "G1" in data["features"] and "G2" in data["features"]

    def test_model_info(self, client):
        r = client.get(f"{API}/model/info")
        assert r.status_code == 200
        data = r.json()
        assert "algorithm" in data
        assert "accuracy" in data
        assert isinstance(data["feature_labels"], dict)
        assert isinstance(data["feature_importances"], dict)
        # importances must sum ~ 1
        total = sum(data["feature_importances"].values())
        assert 0.9 < total < 1.1


# ---------- Prediction ----------
class TestPredict:
    def test_predict_valid(self, client):
        r = client.post(f"{API}/predict", json=VALID_FEATURES)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "pass_probability" in data
        assert 0.0 <= data["pass_probability"] <= 1.0
        assert data["risk_level"] in {"high", "borderline", "on_track"}
        assert isinstance(data["predicted_final_grade"], (int, float))
        assert isinstance(data["contributing_factors"], list)
        assert len(data["contributing_factors"]) > 0

    def test_predict_high_risk(self, client):
        low = {**VALID_FEATURES, "G1": 4, "G2": 3, "failures": 3,
               "absences": 30, "attendance_pct": 55, "study_time": 1,
               "assignment_score": 30, "higher_edu_goal": 0}
        r = client.post(f"{API}/predict", json=low)
        assert r.status_code == 200
        data = r.json()
        assert data["risk_level"] == "high"
        assert data["pass_probability"] < 0.5

    def test_predict_invalid(self, client):
        bad = {**VALID_FEATURES, "G1": 99}  # out of range
        r = client.post(f"{API}/predict", json=bad)
        assert r.status_code == 422


# ---------- Seed ----------
class TestSeed:
    def test_seed_creates_12(self, seeded):
        assert seeded["inserted"] == 12
        assert len(seeded["students"]) == 12
        for s in seeded["students"]:
            assert "prediction" in s
            assert s["prediction"]["risk_level"] in {"high", "borderline", "on_track"}
            assert "_id" not in s


# ---------- Students CRUD ----------
class TestStudents:
    def test_list_students(self, client, seeded):
        r = client.get(f"{API}/students")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 12
        for s in data:
            assert "_id" not in s
            assert "prediction" in s

    def test_list_filter_high_risk(self, client, seeded):
        r = client.get(f"{API}/students", params={"risk": "high"})
        assert r.status_code == 200
        data = r.json()
        for s in data:
            assert s["prediction"]["risk_level"] == "high"

    def test_list_search_q(self, client, seeded):
        r = client.get(f"{API}/students", params={"q": "Priya"})
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 1
        assert any("Priya" in s["name"] for s in data)

    def test_create_get_update_delete(self, client):
        payload = {
            "name": "TEST_John Doe",
            "email": "test_john@example.com",
            "class": "10-Z",
            "sex": "M",
            **VALID_FEATURES,
        }
        # CREATE
        r = client.post(f"{API}/students", json=payload)
        assert r.status_code == 200, r.text
        student = r.json()
        sid = student["id"]
        assert student["name"] == "TEST_John Doe"
        assert student["prediction"]["risk_level"] in {"high", "borderline", "on_track"}
        assert student["recommendations"] is None

        # GET
        r = client.get(f"{API}/students/{sid}")
        assert r.status_code == 200
        got = r.json()
        assert got["id"] == sid
        assert got["name"] == "TEST_John Doe"

        # UPDATE — degrade the student
        updated = {**payload, "name": "TEST_John Updated", "G1": 5, "G2": 4,
                   "failures": 3, "absences": 30, "attendance_pct": 50}
        r = client.put(f"{API}/students/{sid}", json=updated)
        assert r.status_code == 200
        u = r.json()
        assert u["name"] == "TEST_John Updated"
        assert u["prediction"]["risk_level"] == "high"

        # GET verify persistence
        r = client.get(f"{API}/students/{sid}")
        assert r.json()["name"] == "TEST_John Updated"

        # DELETE
        r = client.delete(f"{API}/students/{sid}")
        assert r.status_code == 200
        assert r.json().get("ok") is True

        # GET after delete → 404
        r = client.get(f"{API}/students/{sid}")
        assert r.status_code == 404

    def test_get_missing_student(self, client):
        r = client.get(f"{API}/students/nonexistent-id-xxx")
        assert r.status_code == 404


# ---------- Dashboard ----------
class TestDashboard:
    def test_dashboard_stats(self, client, seeded):
        r = client.get(f"{API}/dashboard/stats")
        assert r.status_code == 200
        data = r.json()
        assert data["total_students"] >= 12
        assert "at_risk_count" in data
        assert isinstance(data["risk_distribution"], list) and len(data["risk_distribution"]) == 3
        assert isinstance(data["grade_buckets"], list) and len(data["grade_buckets"]) == 5
        assert isinstance(data["scatter"], list)
        assert isinstance(data["top_at_risk"], list)
        assert len(data["top_at_risk"]) <= 5
        assert "model_accuracy" in data


# ---------- AI Recommendations ----------
class TestRecommendations:
    def test_generate_recommendations(self, client, seeded):
        # Grab an at-risk student
        r = client.get(f"{API}/students", params={"risk": "high"})
        assert r.status_code == 200
        students = r.json()
        if not students:
            students = client.get(f"{API}/students").json()
        assert students, "no students to test"
        target = students[0]
        sid = target["id"]

        r = client.post(f"{API}/students/{sid}/recommendations", timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "recommendations" in data
        assert isinstance(data["recommendations"], str)
        assert len(data["recommendations"].strip()) > 20  # non-empty response

        # Verify stored
        got = client.get(f"{API}/students/{sid}").json()
        assert got["recommendations"] == data["recommendations"]
