"""
Student Performance Prediction — FastAPI backend.
Provides prediction, student CRUD, dashboard analytics, and AI-generated
intervention recommendations powered by the Emergent LLM Key.
"""
from __future__ import annotations

import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.cors import CORSMiddleware

from ml_model import FEATURE_LABELS, FEATURE_NAMES, model as ml_model

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

mongo_client = AsyncIOMotorClient(MONGO_URL)
db = mongo_client[DB_NAME]

app = FastAPI(title="Student Performance Prediction API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("student-perf")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class StudentFeatures(BaseModel):
    """The core numeric feature vector consumed by the ML model."""
    model_config = ConfigDict(extra="ignore")

    age: int = Field(ge=15, le=25)
    study_time: int = Field(ge=1, le=4, description="1: <2h, 2: 2-5h, 3: 5-10h, 4: >10h weekly")
    failures: int = Field(ge=0, le=5)
    absences: int = Field(ge=0, le=100)
    G1: int = Field(ge=0, le=20, description="First period grade")
    G2: int = Field(ge=0, le=20, description="Second period grade")
    assignment_score: int = Field(ge=0, le=100)
    attendance_pct: int = Field(ge=0, le=100)
    family_support: int = Field(ge=0, le=1)
    school_support: int = Field(ge=0, le=1)
    internet: int = Field(ge=0, le=1)
    higher_edu_goal: int = Field(ge=0, le=1)
    health: int = Field(ge=1, le=5)


class StudentCreate(StudentFeatures):
    name: str
    email: Optional[str] = None
    class_name: Optional[str] = Field(default=None, alias="class")
    sex: Optional[str] = Field(default=None, pattern="^(M|F|Other)$")


class StudentDoc(StudentCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    prediction: dict = Field(default_factory=dict)
    recommendations: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class PredictionRequest(StudentFeatures):
    pass


class GradeEntryCreate(BaseModel):
    week_of: str  # ISO date (yyyy-mm-dd) representing start of week
    grade: float = Field(ge=0, le=20, description="Weekly grade on 0-20 scale")
    attendance_pct: Optional[int] = Field(default=None, ge=0, le=100)
    assignment_score: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = None


class GradeEntry(GradeEntryCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _serialize(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


async def _fetch_student(student_id: str) -> dict:
    doc = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, detail="Student not found")
    return doc


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@api.get("/")
async def root():
    return {
        "service": "Student Performance Prediction API",
        "model_accuracy": ml_model.accuracy,
        "features": FEATURE_NAMES,
    }


@api.get("/model/info")
async def model_info():
    return {
        "accuracy": ml_model.accuracy,
        "features": FEATURE_NAMES,
        "feature_labels": FEATURE_LABELS,
        "feature_importances": ml_model.feature_importances_,
        "algorithm": "RandomForestClassifier (sklearn, decision-tree ensemble)",
        "target": "pass (G3 >= 10)",
    }


@api.post("/predict")
async def predict_only(payload: PredictionRequest):
    """Run a one-off prediction without persisting anything."""
    result = ml_model.predict(payload.model_dump())
    return result


@api.post("/students")
async def create_student(payload: StudentCreate):
    doc = payload.model_dump(by_alias=True)
    # Recompute feature dict (strip metadata for prediction)
    feature_dict = {k: doc[k] for k in FEATURE_NAMES}
    prediction = ml_model.predict(feature_dict)

    student = {
        **doc,
        "id": str(uuid.uuid4()),
        "prediction": prediction,
        "recommendations": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.students.insert_one(student)
    return _serialize(student)


@api.get("/students")
async def list_students(risk: Optional[str] = None, q: Optional[str] = None):
    query: dict = {}
    if risk in {"high", "borderline", "on_track"}:
        query["prediction.risk_level"] = risk
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    cursor = db.students.find(query, {"_id": 0}).sort("created_at", -1)
    docs = await cursor.to_list(1000)
    return docs


@api.get("/students/{student_id}")
async def get_student(student_id: str):
    return await _fetch_student(student_id)


@api.delete("/students/{student_id}")
async def delete_student(student_id: str):
    res = await db.students.delete_one({"id": student_id})
    if res.deleted_count == 0:
        raise HTTPException(404, detail="Student not found")
    return {"ok": True}


@api.put("/students/{student_id}")
async def update_student(student_id: str, payload: StudentCreate):
    existing = await _fetch_student(student_id)
    updated = payload.model_dump(by_alias=True)
    feature_dict = {k: updated[k] for k in FEATURE_NAMES}
    prediction = ml_model.predict(feature_dict)
    updated["prediction"] = prediction
    updated["recommendations"] = None  # reset — needs regen
    updated["id"] = existing["id"]
    updated["created_at"] = existing["created_at"]
    await db.students.update_one({"id": student_id}, {"$set": updated})
    return updated


@api.get("/dashboard/stats")
async def dashboard_stats():
    students = await db.students.find({}, {"_id": 0}).to_list(2000)
    total = len(students)
    high = sum(1 for s in students if s["prediction"]["risk_level"] == "high")
    border = sum(1 for s in students if s["prediction"]["risk_level"] == "borderline")
    on_track = sum(1 for s in students if s["prediction"]["risk_level"] == "on_track")

    avg_g1 = round(sum(s["G1"] for s in students) / total, 2) if total else 0
    avg_g2 = round(sum(s["G2"] for s in students) / total, 2) if total else 0
    avg_attendance = round(sum(s["attendance_pct"] for s in students) / total, 1) if total else 0
    avg_predicted_g3 = round(
        sum(s["prediction"]["predicted_final_grade"] for s in students) / total, 2
    ) if total else 0
    pass_rate = round(
        100 * sum(1 for s in students if s["prediction"]["predicted_pass"]) / total, 1
    ) if total else 0

    # Grade distribution buckets (predicted G3)
    buckets = [0] * 5  # 0-4, 5-8, 9-11, 12-15, 16-20
    for s in students:
        g = s["prediction"]["predicted_final_grade"]
        if g < 5:
            buckets[0] += 1
        elif g < 9:
            buckets[1] += 1
        elif g < 12:
            buckets[2] += 1
        elif g < 16:
            buckets[3] += 1
        else:
            buckets[4] += 1

    # Absences vs risk scatter
    scatter = [
        {
            "name": s["name"],
            "absences": s["absences"],
            "pass_prob": s["prediction"]["pass_probability"],
            "risk_level": s["prediction"]["risk_level"],
        }
        for s in students
    ]

    # Top at-risk students
    at_risk = [s for s in students if s["prediction"]["risk_level"] == "high"]
    at_risk.sort(key=lambda s: s["prediction"]["pass_probability"])
    top_at_risk = at_risk[:5]

    return {
        "total_students": total,
        "at_risk_count": high,
        "borderline_count": border,
        "on_track_count": on_track,
        "avg_g1": avg_g1,
        "avg_g2": avg_g2,
        "avg_attendance": avg_attendance,
        "avg_predicted_g3": avg_predicted_g3,
        "pass_rate": pass_rate,
        "risk_distribution": [
            {"name": "At Risk", "value": high, "color": "#E06D53"},
            {"name": "Borderline", "value": border, "color": "#C68767"},
            {"name": "On Track", "value": on_track, "color": "#4A7C59"},
        ],
        "grade_buckets": [
            {"range": "0-4", "count": buckets[0]},
            {"range": "5-8", "count": buckets[1]},
            {"range": "9-11", "count": buckets[2]},
            {"range": "12-15", "count": buckets[3]},
            {"range": "16-20", "count": buckets[4]},
        ],
        "scatter": scatter,
        "top_at_risk": top_at_risk,
        "model_accuracy": ml_model.accuracy,
    }


# ---------------------------------------------------------------------------
# Grade trend / weekly tracking
# ---------------------------------------------------------------------------

def _summarize_trend(entries: list[dict]) -> dict:
    if not entries:
        return {"count": 0, "average": 0, "latest": 0, "delta": 0, "direction": "flat"}
    sorted_e = sorted(entries, key=lambda e: e["week_of"])
    grades = [e["grade"] for e in sorted_e]
    average = round(sum(grades) / len(grades), 2)
    latest = grades[-1]
    previous = grades[-2] if len(grades) > 1 else latest
    delta = round(latest - previous, 2)
    if len(grades) >= 3:
        # slope between first-third and last-third averages
        third = max(1, len(grades) // 3)
        first_avg = sum(grades[:third]) / third
        last_avg = sum(grades[-third:]) / third
        slope = last_avg - first_avg
    else:
        slope = delta
    if slope > 0.5:
        direction = "up"
    elif slope < -0.5:
        direction = "down"
    else:
        direction = "flat"
    return {
        "count": len(grades),
        "average": average,
        "latest": latest,
        "delta": delta,
        "direction": direction,
        "min": min(grades),
        "max": max(grades),
    }


@api.get("/students/{student_id}/trend")
async def get_trend(student_id: str):
    await _fetch_student(student_id)
    entries = await db.grade_entries.find(
        {"student_id": student_id}, {"_id": 0, "student_id": 0}
    ).sort("week_of", 1).to_list(500)
    return {"entries": entries, "summary": _summarize_trend(entries)}


@api.post("/students/{student_id}/trend")
async def add_trend_entry(student_id: str, payload: GradeEntryCreate):
    await _fetch_student(student_id)
    entry = GradeEntry(**payload.model_dump()).model_dump()
    doc = {**entry, "student_id": student_id}
    await db.grade_entries.insert_one(doc)
    return entry


@api.delete("/students/{student_id}/trend/{entry_id}")
async def delete_trend_entry(student_id: str, entry_id: str):
    res = await db.grade_entries.delete_one(
        {"student_id": student_id, "id": entry_id}
    )
    if res.deleted_count == 0:
        raise HTTPException(404, detail="Entry not found")
    return {"ok": True}


# ---------------------------------------------------------------------------
# AI Recommendations
# ---------------------------------------------------------------------------

@api.post("/students/{student_id}/recommendations")
async def generate_recommendations(student_id: str):
    student = await _fetch_student(student_id)
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, detail="LLM key not configured")

    prediction = student["prediction"]
    signals_text = "\n".join(
        f"- {s['label']}: {s['message']} ({s['impact']})"
        for s in prediction.get("contributing_factors", [])
    )
    prompt = (
        f"You are an experienced academic advisor. Provide a concise, warm, actionable "
        f"intervention plan for a student named {student['name']} (age {student['age']}). "
        f"Their predicted pass probability is {prediction['pass_probability']*100:.0f}% "
        f"(risk level: {prediction['risk_level'].replace('_', ' ')}). "
        f"Predicted final grade: {prediction['predicted_final_grade']}/20.\n\n"
        f"Key signals detected:\n{signals_text}\n\n"
        f"Additional context: G1 grade {student['G1']}/20, G2 grade {student['G2']}/20, "
        f"attendance {student['attendance_pct']}%, weekly study time level {student['study_time']}/4, "
        f"assignment score {student['assignment_score']}%, {student['failures']} past failure(s).\n\n"
        f"Write 4-6 short bullet points (each starting with a strong verb) that a teacher can "
        f"immediately act on. Keep the tone encouraging. Do not include a preamble or closing — "
        f"only the bullet list."
    )

    # Import lazily so backend still boots if package moves
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"student-{student_id}",
        system_message="You are an experienced academic advisor helping teachers craft personalized intervention plans.",
    ).with_model("anthropic", "claude-sonnet-4-6")

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        text = response if isinstance(response, str) else str(response)
    except Exception as exc:
        logger.exception("LLM error")
        raise HTTPException(502, detail=f"LLM error: {exc}") from exc

    await db.students.update_one(
        {"id": student_id}, {"$set": {"recommendations": text}}
    )
    return {"recommendations": text}


# ---------------------------------------------------------------------------
# Seed demo data
# ---------------------------------------------------------------------------

DEMO_STUDENTS = [
    dict(name="Aarav Sharma", email="aarav@school.edu", **{"class": "12-A"}, sex="M",
         age=17, study_time=2, failures=1, absences=12, G1=8, G2=9,
         assignment_score=55, attendance_pct=78, family_support=1, school_support=0,
         internet=1, higher_edu_goal=1, health=4),
    dict(name="Priya Iyer", email="priya@school.edu", **{"class": "12-A"}, sex="F",
         age=17, study_time=4, failures=0, absences=2, G1=17, G2=18,
         assignment_score=92, attendance_pct=97, family_support=1, school_support=1,
         internet=1, higher_edu_goal=1, health=5),
    dict(name="Rohan Kapoor", email="rohan@school.edu", **{"class": "12-B"}, sex="M",
         age=18, study_time=1, failures=2, absences=24, G1=6, G2=5,
         assignment_score=42, attendance_pct=62, family_support=0, school_support=0,
         internet=1, higher_edu_goal=0, health=3),
    dict(name="Sneha Reddy", email="sneha@school.edu", **{"class": "12-B"}, sex="F",
         age=17, study_time=3, failures=0, absences=5, G1=13, G2=14,
         assignment_score=78, attendance_pct=92, family_support=1, school_support=1,
         internet=1, higher_edu_goal=1, health=4),
    dict(name="Ishaan Verma", email="ishaan@school.edu", **{"class": "12-A"}, sex="M",
         age=18, study_time=2, failures=1, absences=15, G1=10, G2=9,
         assignment_score=60, attendance_pct=75, family_support=1, school_support=0,
         internet=1, higher_edu_goal=1, health=3),
    dict(name="Ananya Menon", email="ananya@school.edu", **{"class": "12-C"}, sex="F",
         age=17, study_time=3, failures=0, absences=4, G1=15, G2=15,
         assignment_score=85, attendance_pct=95, family_support=1, school_support=0,
         internet=1, higher_edu_goal=1, health=5),
    dict(name="Kabir Nair", email="kabir@school.edu", **{"class": "12-C"}, sex="M",
         age=19, study_time=1, failures=3, absences=30, G1=4, G2=5,
         assignment_score=35, attendance_pct=55, family_support=0, school_support=1,
         internet=0, higher_edu_goal=0, health=2),
    dict(name="Diya Bhatt", email="diya@school.edu", **{"class": "12-B"}, sex="F",
         age=17, study_time=3, failures=0, absences=8, G1=12, G2=11,
         assignment_score=70, attendance_pct=88, family_support=1, school_support=1,
         internet=1, higher_edu_goal=1, health=4),
    dict(name="Vihaan Joshi", email="vihaan@school.edu", **{"class": "12-A"}, sex="M",
         age=18, study_time=2, failures=0, absences=10, G1=11, G2=10,
         assignment_score=65, attendance_pct=82, family_support=1, school_support=0,
         internet=1, higher_edu_goal=1, health=4),
    dict(name="Meera Pillai", email="meera@school.edu", **{"class": "12-C"}, sex="F",
         age=17, study_time=4, failures=0, absences=1, G1=18, G2=19,
         assignment_score=95, attendance_pct=98, family_support=1, school_support=1,
         internet=1, higher_edu_goal=1, health=5),
    dict(name="Aryan Singh", email="aryan@school.edu", **{"class": "12-B"}, sex="M",
         age=18, study_time=1, failures=2, absences=20, G1=7, G2=6,
         assignment_score=45, attendance_pct=68, family_support=0, school_support=0,
         internet=1, higher_edu_goal=0, health=3),
    dict(name="Neha Rao", email="neha@school.edu", **{"class": "12-A"}, sex="F",
         age=17, study_time=3, failures=1, absences=6, G1=13, G2=12,
         assignment_score=72, attendance_pct=90, family_support=1, school_support=1,
         internet=1, higher_edu_goal=1, health=4),
]


@api.post("/seed")
async def seed_demo_students(reset: bool = False):
    if reset:
        await db.students.delete_many({})
    created = []
    for row in DEMO_STUDENTS:
        feature_dict = {k: row[k] for k in FEATURE_NAMES}
        prediction = ml_model.predict(feature_dict)
        doc = {
            **row,
            "id": str(uuid.uuid4()),
            "prediction": prediction,
            "recommendations": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.students.insert_one(doc)
        created.append(_serialize(doc))
    return {"inserted": len(created), "students": created}


# ---------------------------------------------------------------------------
# Wire router + CORS
# ---------------------------------------------------------------------------

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def _shutdown():
    mongo_client.close()
