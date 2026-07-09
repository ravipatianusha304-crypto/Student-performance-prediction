"""
Student Performance Prediction ML Model

Based on the UCI Student Performance dataset methodology (see notebook).
Trains a Decision Tree classifier on synthetically generated data that mimics
realistic student patterns. Predicts pass/fail probability with risk category.
"""
from __future__ import annotations

import numpy as np
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score


# Feature schema - fields the model uses
FEATURE_NAMES = [
    "age",
    "study_time",       # 1-4 (hours per week: <2, 2-5, 5-10, >10)
    "failures",         # 0-3 past class failures
    "absences",         # 0-75 total absences
    "G1",               # first period grade 0-20
    "G2",               # second period grade 0-20
    "assignment_score", # 0-100 average assignment %
    "attendance_pct",   # 0-100 attendance %
    "family_support",   # 0/1 - has family support
    "school_support",   # 0/1 - has school support
    "internet",         # 0/1
    "higher_edu_goal",  # 0/1 - wants higher education
    "health",           # 1-5 self-rated health
]

# Nice human-readable labels
FEATURE_LABELS = {
    "age": "Age",
    "study_time": "Study time (weekly)",
    "failures": "Past class failures",
    "absences": "Total absences",
    "G1": "First period grade",
    "G2": "Second period grade",
    "assignment_score": "Assignment score",
    "attendance_pct": "Attendance %",
    "family_support": "Family support",
    "school_support": "School support",
    "internet": "Internet access",
    "higher_edu_goal": "Higher education goal",
    "health": "Health status",
}


def _generate_training_data(n: int = 1500, seed: int = 42):
    """Generate a realistic synthetic dataset that mirrors UCI Student Performance patterns."""
    rng = np.random.default_rng(seed)

    age = rng.integers(15, 23, n)
    study_time = rng.integers(1, 5, n)
    failures = rng.choice([0, 0, 0, 1, 2, 3], size=n)  # skewed to 0
    absences = np.clip(rng.normal(6, 8, n).astype(int), 0, 75)
    family_support = rng.integers(0, 2, n)
    school_support = rng.integers(0, 2, n)
    internet = (rng.random(n) < 0.85).astype(int)
    higher_edu_goal = (rng.random(n) < 0.9).astype(int)
    health = rng.integers(1, 6, n)

    # Base ability (latent) drives grades
    base = (
        study_time * 1.3
        - failures * 2.5
        - absences * 0.12
        + family_support * 0.8
        + school_support * 0.6
        + higher_edu_goal * 1.2
        + rng.normal(0, 2.0, n)
    )
    G1 = np.clip(10 + base + rng.normal(0, 1.5, n), 0, 20).round().astype(int)
    G2 = np.clip(G1 + rng.normal(0, 1.2, n), 0, 20).round().astype(int)

    attendance_pct = np.clip(100 - absences * 1.4 + rng.normal(0, 5, n), 0, 100).round().astype(int)
    assignment_score = np.clip(
        (G1 + G2) * 2.3 + study_time * 3 - failures * 4 + rng.normal(0, 6, n), 0, 100
    ).round().astype(int)

    # Final grade G3 heavily correlated with G1, G2 (as in UCI)
    G3 = np.clip(
        0.55 * G2 + 0.3 * G1 + 0.05 * assignment_score / 5
        - failures * 0.8 - absences * 0.05 + rng.normal(0, 1.0, n),
        0, 20,
    ).round().astype(int)

    y = (G3 >= 10).astype(int)

    X = np.column_stack([
        age, study_time, failures, absences, G1, G2,
        assignment_score, attendance_pct, family_support,
        school_support, internet, higher_edu_goal, health,
    ])
    return X, y


class PerformanceModel:
    def __init__(self):
        self.model: RandomForestClassifier | None = None
        self.single_tree: DecisionTreeClassifier | None = None
        self.accuracy: float = 0.0
        self.feature_importances_: dict[str, float] = {}

    def train(self):
        X, y = _generate_training_data()
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        # Random Forest gives well-calibrated probabilities while staying
        # faithful to the notebook's decision-tree family.
        clf = RandomForestClassifier(
            n_estimators=120,
            max_depth=8,
            min_samples_leaf=6,
            random_state=42,
            n_jobs=-1,
        )
        clf.fit(X_train, y_train)
        preds = clf.predict(X_test)
        self.accuracy = float(accuracy_score(y_test, preds))
        self.model = clf
        self.feature_importances_ = {
            name: float(imp) for name, imp in zip(FEATURE_NAMES, clf.feature_importances_)
        }

    def predict(self, features: dict) -> dict:
        """Return prediction with probability, risk level, and contributing factors."""
        assert self.model is not None, "Model not trained"
        vec = np.array([[features[k] for k in FEATURE_NAMES]])
        proba = self.model.predict_proba(vec)[0]
        pass_prob = float(proba[1]) if len(proba) > 1 else float(proba[0])
        # Smooth extreme values slightly so 0/1 aren't shown to users
        pass_prob = 0.02 + 0.96 * pass_prob
        pred = int(pass_prob >= 0.5)

        # Risk category
        if pass_prob < 0.4:
            risk = "high"
        elif pass_prob < 0.7:
            risk = "borderline"
        else:
            risk = "on_track"

        # Contributing factors - simple rule-based signals for interpretability
        signals = self._contributing_signals(features)

        return {
            "predicted_pass": bool(pred),
            "pass_probability": round(pass_prob, 4),
            "risk_level": risk,
            "risk_score": round(1 - pass_prob, 4),
            "predicted_final_grade": self._estimate_g3(features, pass_prob),
            "contributing_factors": signals,
        }

    def _estimate_g3(self, f: dict, pass_prob: float) -> float:
        # Blend simple weighted estimate with prediction confidence
        est = 0.55 * f["G2"] + 0.30 * f["G1"] + 0.10 * (f["assignment_score"] / 5.0)
        est -= f["failures"] * 0.8 + f["absences"] * 0.04
        est = max(0.0, min(20.0, est))
        return round(est, 1)

    def _contributing_signals(self, f: dict) -> list[dict]:
        signals = []

        def add(name, impact, message):
            signals.append({"feature": name, "label": FEATURE_LABELS.get(name, name),
                            "impact": impact, "message": message})

        # Negative signals (risk drivers)
        if f["G1"] < 10:
            add("G1", "negative", f"First period grade {f['G1']}/20 is below passing threshold.")
        if f["G2"] < 10:
            add("G2", "negative", f"Second period grade {f['G2']}/20 is below passing threshold.")
        if f["failures"] >= 1:
            add("failures", "negative", f"{f['failures']} past class failure(s) recorded.")
        if f["absences"] >= 15:
            add("absences", "negative", f"{f['absences']} absences — attendance is a concern.")
        if f["attendance_pct"] < 75:
            add("attendance_pct", "negative", f"Attendance is {f['attendance_pct']}% (below 75%).")
        if f["study_time"] <= 1:
            add("study_time", "negative", "Very low weekly study time.")
        if f["assignment_score"] < 50:
            add("assignment_score", "negative", f"Assignment score {f['assignment_score']}%.")
        if not f["higher_edu_goal"]:
            add("higher_edu_goal", "negative", "No stated goal to pursue higher education.")

        # Positive signals
        if f["G1"] >= 14 and f["G2"] >= 14:
            add("G2", "positive", "Consistent strong grades in G1 and G2.")
        if f["study_time"] >= 3:
            add("study_time", "positive", "Good weekly study time.")
        if f["attendance_pct"] >= 90:
            add("attendance_pct", "positive", "Excellent attendance.")
        if f["family_support"] and f["school_support"]:
            add("family_support", "positive", "Strong family and school support.")

        if not signals:
            add("G2", "positive", "No major risk signals detected.")
        return signals[:6]


# Global singleton, trained on module import
model = PerformanceModel()
model.train()
