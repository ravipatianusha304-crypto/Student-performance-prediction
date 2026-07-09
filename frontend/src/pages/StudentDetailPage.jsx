import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import RiskBadge from "@/components/RiskBadge";
import { RISK_STYLES } from "@/lib/constants";
import { ArrowLeft, Sparkles, TrendingDown, TrendingUp, Wand2 } from "lucide-react";
import TrendPanel from "@/components/TrendPanel";

const StatRow = ({ label, value }) => (
  <div className="flex justify-between text-sm py-2 border-b border-[#F2F0EB] last:border-0">
    <span className="text-[#595959]">{label}</span>
    <span className="font-medium text-[#1A1A1A]">{value}</span>
  </div>
);

export default function StudentDetailPage() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [genLoading, setGenLoading] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/students/${id}`);
      setStudent(data);
    } catch {
      toast.error("Student not found");
      navigate("/students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const generate = async () => {
    setGenLoading(true);
    try {
      const { data } = await api.post(`/students/${id}/recommendations`);
      setStudent({ ...student, recommendations: data.recommendations });
      toast.success("AI recommendations ready");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to generate recommendations");
    } finally {
      setGenLoading(false);
    }
  };

  if (loading || !student) return <div className="p-8 text-sm text-[#595959]">Loading…</div>;

  const pred = student.prediction;
  const riskColor = RISK_STYLES[pred.risk_level].color;

  return (
    <div className="p-5 sm:p-8 space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[#595959] hover:text-[#1A1A1A]"
        data-testid="back-btn"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </button>

      {/* Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-full bg-[#EEF1F6] text-[#3A4A6B] flex items-center justify-center text-lg font-semibold">
                {student.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 data-testid="student-name" className="font-display text-2xl font-semibold tracking-tight text-[#1A1A1A]">
                    {student.name}
                  </h2>
                  <RiskBadge level={pred.risk_level} />
                </div>
                <div className="text-sm text-[#595959] mt-1">
                  {student.class || "—"} · {student.email || "no email"} · Age {student.age}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-[#F2F0EB]">
              <div>
                <div className="overline">Pass probability</div>
                <div className="font-display text-3xl font-semibold mt-2" style={{ color: riskColor }} data-testid="pass-prob">
                  {(pred.pass_probability * 100).toFixed(0)}%
                </div>
                <Progress
                  value={pred.pass_probability * 100}
                  className="h-1.5 mt-3 bg-[#F2F0EB]"
                />
              </div>
              <div>
                <div className="overline">Predicted G3</div>
                <div className="font-display text-3xl font-semibold text-[#1A1A1A] mt-2" data-testid="pred-g3">
                  {pred.predicted_final_grade}<span className="text-lg text-[#8A8A8A]">/20</span>
                </div>
                <div className="text-xs text-[#595959] mt-2">
                  Passing threshold ≥ 10
                </div>
              </div>
              <div>
                <div className="overline">Outcome</div>
                <div className="font-display text-3xl font-semibold mt-2" style={{ color: riskColor }}>
                  {pred.predicted_pass ? "Pass" : "Fail"}
                </div>
                <div className="text-xs text-[#595959] mt-2">
                  Based on Random Forest classifier
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Recommendations */}
        <Card className="rounded-lg border border-[#E5E3DB] bg-[#F9F8F6] shadow-none">
          <CardContent className="p-6 flex flex-col h-full">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#4C6085]" />
              <div className="overline">AI recommendations</div>
            </div>
            <div className="mt-3 flex-1">
              {student.recommendations ? (
                <div
                  data-testid="recommendations-content"
                  className="text-sm text-[#1A1A1A] whitespace-pre-wrap leading-relaxed"
                >
                  {student.recommendations}
                </div>
              ) : (
                <p className="text-sm text-[#595959]">
                  Generate a personalized intervention plan using Claude Sonnet, informed
                  by this student's risk signals.
                </p>
              )}
            </div>
            <Button
              data-testid="generate-recommendations-btn"
              onClick={generate}
              disabled={genLoading}
              className="mt-4 bg-[#4C6085] hover:bg-[#3A4A6B] text-white rounded-full h-9 px-4"
            >
              <Wand2 className="h-4 w-4 mr-1.5" />
              {genLoading ? "Thinking…" : student.recommendations ? "Regenerate" : "Generate plan"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Contributing factors + academic details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none lg:col-span-2">
          <CardContent className="p-6">
            <div className="overline">Contributing factors</div>
            <div className="font-display text-lg font-semibold tracking-tight mt-2">
              Why this prediction
            </div>
            <div className="mt-4 space-y-2.5">
              {pred.contributing_factors.map((f, i) => {
                const isNeg = f.impact === "negative";
                const Icon = isNeg ? TrendingDown : TrendingUp;
                return (
                  <div
                    key={i}
                    data-testid={`factor-${f.feature}`}
                    className={`flex items-start gap-3 rounded-md border px-3 py-2.5 ${
                      isNeg
                        ? "border-[#E06D53]/25 bg-[#FDECE7]/40"
                        : "border-[#4A7C59]/25 bg-[#E7F0E8]/40"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mt-0.5 ${isNeg ? "text-[#B4442A]" : "text-[#2F5638]"}`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#1A1A1A]">{f.label}</div>
                      <div className="text-xs text-[#595959] mt-0.5">{f.message}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-6">
            <div className="overline">Academic snapshot</div>
            <div className="mt-3">
              <StatRow label="G1 grade" value={`${student.G1}/20`} />
              <StatRow label="G2 grade" value={`${student.G2}/20`} />
              <StatRow label="Assignment score" value={`${student.assignment_score}%`} />
              <StatRow label="Attendance" value={`${student.attendance_pct}%`} />
              <StatRow label="Absences" value={student.absences} />
              <StatRow label="Study time (level)" value={`${student.study_time}/4`} />
              <StatRow label="Past failures" value={student.failures} />
              <StatRow label="Health" value={`${student.health}/5`} />
              <StatRow label="Family support" value={student.family_support ? "Yes" : "No"} />
              <StatRow label="School support" value={student.school_support ? "Yes" : "No"} />
              <StatRow label="Higher edu goal" value={student.higher_edu_goal ? "Yes" : "No"} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Historical trend */}
      <TrendPanel studentId={student.id} />
    </div>
  );
}
