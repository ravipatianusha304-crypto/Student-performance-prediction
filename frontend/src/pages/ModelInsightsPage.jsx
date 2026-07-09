import React, { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BarChart2, Cpu, Target } from "lucide-react";

export default function ModelInsightsPage() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    api.get("/model/info").then(({ data }) => setInfo(data));
  }, []);

  if (!info) return <div className="p-8 text-sm text-[#595959]">Loading…</div>;

  const items = Object.entries(info.feature_importances)
    .map(([k, v]) => ({ key: k, label: info.feature_labels[k] || k, value: v }))
    .sort((a, b) => b.value - a.value);

  const max = items[0]?.value || 1;

  return (
    <div className="p-5 sm:p-8 space-y-5 max-w-5xl">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="overline">Algorithm</div>
                <div className="font-display text-lg font-semibold tracking-tight mt-2">
                  Random Forest
                </div>
              </div>
              <Cpu className="h-4 w-4 text-[#4C6085]" />
            </div>
            <p className="text-xs text-[#595959] mt-2">
              Tree ensemble from scikit-learn — a robust extension of the reference notebook's Decision Tree.
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="overline">Test accuracy</div>
                <div className="font-display text-2xl font-semibold text-[#4A7C59] mt-2" data-testid="model-accuracy">
                  {(info.accuracy * 100).toFixed(1)}%
                </div>
              </div>
              <Target className="h-4 w-4 text-[#4A7C59]" />
            </div>
            <p className="text-xs text-[#595959] mt-2">
              Held-out 20% split, stratified by target.
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="overline">Target</div>
                <div className="font-display text-lg font-semibold tracking-tight mt-2">
                  Pass (G3 ≥ 10)
                </div>
              </div>
              <BarChart2 className="h-4 w-4 text-[#C68767]" />
            </div>
            <p className="text-xs text-[#595959] mt-2">
              Binary classification: pass or fail on the 0–20 grade scale.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
        <CardContent className="p-6">
          <div className="overline">Feature importance</div>
          <div className="font-display text-lg font-semibold tracking-tight mt-2">
            What the model weights most
          </div>
          <div className="mt-5 space-y-3">
            {items.map((it) => (
              <div key={it.key}>
                <div className="flex justify-between text-xs">
                  <span className="text-[#1A1A1A]">{it.label}</span>
                  <span className="text-[#595959] font-medium">
                    {(it.value * 100).toFixed(1)}%
                  </span>
                </div>
                <Progress
                  value={(it.value / max) * 100}
                  className="h-1.5 mt-1 bg-[#F2F0EB]"
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
