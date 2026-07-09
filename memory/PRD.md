# PRD — ScholarPulse (Student Performance Prediction)

## Original Problem Statement
Educational institutions often struggle to identify students at risk of poor academic
performance at an early stage. Build a Machine Learning-based Student Performance
Prediction System that analyzes attendance, internal marks, assignment scores, study
hours, and previous academic records to predict future performance and surface early
alerts so teachers can intervene.

Reference: The user provided a Jupyter notebook (UCI Student Performance dataset with
a Decision Tree classifier, ~88.6% accuracy). This app extends that pipeline into a
full-stack teacher dashboard.

## Architecture
- **Backend:** FastAPI + scikit-learn (`RandomForestClassifier`, tree ensemble faithful
  to the notebook family) + MongoDB. All routes under `/api`.
- **Frontend:** React (CRA) + Tailwind + shadcn/ui + Recharts. Fonts: Manrope
  (headings) + IBM Plex Sans (body).
- **AI Recommendations:** Emergent LLM Key using Claude Sonnet 4.6 via
  `emergentintegrations`.

## User Persona
- **Teacher / Academic Advisor** — needs to spot at-risk students early and receive
  concrete interventions per student.

## Core Requirements (static)
- Predict pass/fail with calibrated probability and risk category (high / borderline / on_track).
- Cohort dashboard with KPI cards, risk distribution, grade distribution, absences vs
  pass-prob scatter, and top at-risk list.
- CRUD for students; add/edit form covering academic + engagement + context fields.
- One-off prediction without persistence.
- AI-generated intervention plan per student.
- Model insights page (feature importance, accuracy).

## What's Been Implemented (2026-02-09 → today)
- Backend routes: `/api/`, `/api/model/info`, `/api/predict`, `/api/students` (CRUD),
  `/api/dashboard/stats`, `/api/students/{id}/recommendations`, `/api/seed`.
- ML: `RandomForestClassifier` trained on synthetic UCI-style data at startup
  (~92% test accuracy). Feature importance & contributing-factor signals returned.
- Frontend pages: Dashboard, Students list (search + filter), Student detail
  (with AI recs), Add student, Quick predict, Model insights.
- Design: Organic & Earthy palette, sidebar + top bar shell, Recharts visuals,
  Sonner toasts.
- Seeded 12 demo students with realistic risk spread.

## Prioritized Backlog
- **P0:** none — MVP is functional end-to-end and tested (100% success).
- **P1:**
  - Auth (Emergent Google OAuth) so each teacher only sees their classes.
  - CSV bulk upload with column mapping.
  - Persist model artifact on disk (avoid retraining on every backend start).
- **P2:**
  - Historical trend per student (weekly grade recording).
  - Email/SMS alerts when a student crosses into "high" risk.
  - Cohort comparison (class A vs class B).
  - Export dashboard as PDF report for parent meetings.

## Test Credentials
N/A — no authentication implemented in the MVP.
