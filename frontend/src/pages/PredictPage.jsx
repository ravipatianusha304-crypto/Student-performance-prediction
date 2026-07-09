import React, { useState } from "react";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import StudentForm from "@/components/StudentForm";
import { Card, CardContent } from "@/components/ui/card";
import { emptyStudent, RISK_STYLES } from "@/lib/constants";
import RiskBadge from "@/components/RiskBadge";
import { Progress } from "@/components/ui/progress";
import { TrendingDown, TrendingUp } from "lucide-react";

export default function PredictPage() {
  const [value, setValue] = useState({ ...emptyStudent, name: "Preview" });
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (payload) => {
    setSubmitting(true);
    try {
      const { name, email, class: cls, sex, ...features } = payload;
      const { data } = await api.post("/predict", features);
      setResult(data);
      toast.success("Prediction generated");
    } catch (e) {
      toast.error("Prediction failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-4 max-w-7xl">
      <div className="lg:col-span-2">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-6 sm:p-8">
            <StudentForm
              value={value}
              onChange={setValue}
              onSubmit={submit}
              submitting={submitting}
              submitLabel="Run prediction"
              includeIdentity={false}
            />
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none sticky top-24">
          <CardContent className="p-6">
            <div className="overline">Result</div>
            {!result && (
              <p className="text-sm text-[#595959] mt-3">
                Fill the form and click <span className="font-medium text-[#1A1A1A]">Run prediction</span> to see
                a projected outcome without saving anything.
              </p>
            )}
            {result && (
              <div className="mt-4 space-y-4" data-testid="predict-result">
                <div className="flex items-center gap-3">
                  <RiskBadge level={result.risk_level} />
                  <span className="text-xs text-[#8A8A8A]">
                    {result.predicted_pass ? "Likely pass" : "Likely fail"}
                  </span>
                </div>
                <div>
                  <div className="text-xs text-[#595959]">Pass probability</div>
                  <div
                    className="font-display text-4xl font-semibold mt-1"
                    style={{ color: RISK_STYLES[result.risk_level].color }}
                  >
                    {(result.pass_probability * 100).toFixed(0)}%
                  </div>
                  <Progress value={result.pass_probability * 100} className="h-1.5 mt-3 bg-[#F2F0EB]" />
                </div>
                <div>
                  <div className="text-xs text-[#595959]">Predicted G3</div>
                  <div className="font-display text-2xl font-semibold text-[#1A1A1A]">
                    {result.predicted_final_grade}/20
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F2F0EB]">
                  <div className="overline">Signals</div>
                  <ul className="mt-2 space-y-1.5">
                    {result.contributing_factors.map((f, i) => {
                      const isNeg = f.impact === "negative";
                      const Icon = isNeg ? TrendingDown : TrendingUp;
                      return (
                        <li key={i} className="flex gap-2 text-xs text-[#595959]">
                          <Icon
                            className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${isNeg ? "text-[#B4442A]" : "text-[#2F5638]"}`}
                          />
                          <span>{f.message}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
