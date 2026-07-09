import React, { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import RiskBadge from "@/components/RiskBadge";
import { RISK_STYLES } from "@/lib/constants";
import { Users, AlertTriangle, TrendingUp, GraduationCap, Sparkles, Info } from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  ScatterChart, Scatter, ZAxis,
} from "recharts";
import { useNavigate } from "react-router-dom";

const KPI = ({ label, value, sub, icon: Icon, tone = "neutral", testid }) => {
  const tones = {
    danger: "bg-[#FDECE7] text-[#B4442A] border-[#E06D53]/30",
    warn: "bg-[#F7EDE4] text-[#8A5A3F] border-[#C68767]/30",
    success: "bg-[#E7F0E8] text-[#2F5638] border-[#4A7C59]/30",
    neutral: "bg-[#EEF1F6] text-[#3A4A6B] border-[#4C6085]/25",
  };
  return (
    <Card className="card-lift rounded-lg border border-[#E5E3DB] bg-white shadow-none">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="overline">{label}</div>
            <div
              data-testid={testid}
              className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#1A1A1A]"
            >
              {value}
            </div>
            {sub && <div className="text-xs text-[#595959] mt-1.5">{sub}</div>}
          </div>
          <span className={`h-9 w-9 rounded-lg border flex items-center justify-center ${tones[tone]}`}>
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-[#E5E3DB] bg-white px-3 py-2 shadow-sm text-xs">
      {label && <div className="font-medium text-[#1A1A1A] mb-1">{label}</div>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-[#595959]">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload.color }} />
          <span>{p.name}</span>
          <span className="ml-auto font-medium text-[#1A1A1A]">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/dashboard/stats");
      setStats(data);
    } catch (e) {
      toast.error("Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const seed = async () => {
    setSeeding(true);
    try {
      await api.post("/seed");
      toast.success("Loaded 12 sample students");
      await load();
    } catch {
      toast.error("Seeding failed");
    } finally {
      setSeeding(false);
    }
  };

  if (loading && !stats) {
    return <div className="p-8 text-sm text-[#595959]">Loading…</div>;
  }

  const empty = stats && stats.total_students === 0;

  return (
    <div className="p-5 sm:p-8 space-y-6">
      {empty && (
        <Card className="rounded-lg border border-[#E5E3DB] bg-[#F9F8F6] shadow-none">
          <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
            <div>
              <div className="font-display text-lg font-semibold tracking-tight">
                Welcome — no students yet
              </div>
              <p className="text-sm text-[#595959] mt-1">
                Load a sample cohort to explore the dashboard, or add your own students.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                data-testid="seed-btn"
                onClick={seed}
                disabled={seeding}
                className="bg-[#4C6085] hover:bg-[#3A4A6B] text-white rounded-full h-9 px-5"
              >
                <Sparkles className="h-4 w-4 mr-1.5" />
                {seeding ? "Loading…" : "Load sample data"}
              </Button>
              <Button
                onClick={() => navigate("/add")}
                variant="outline"
                className="rounded-full h-9 px-5 border-[#E5E3DB]"
              >
                Add manually
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI testid="kpi-at-risk" label="At-risk students" value={stats.at_risk_count}
          sub={`out of ${stats.total_students} total`} icon={AlertTriangle} tone="danger" />
        <KPI testid="kpi-total" label="Total students" value={stats.total_students}
          sub="Currently tracked" icon={Users} tone="neutral" />
        <KPI testid="kpi-pass-rate" label="Projected pass rate" value={`${stats.pass_rate}%`}
          sub={`avg final grade ${stats.avg_predicted_g3}/20`} icon={TrendingUp} tone="success" />
        <KPI testid="kpi-attendance" label="Avg attendance" value={`${stats.avg_attendance}%`}
          sub={`G1 avg ${stats.avg_g1} · G2 avg ${stats.avg_g2}`} icon={GraduationCap} tone="warn" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none lg:col-span-1">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="overline">Risk distribution</div>
                <div className="font-display text-lg font-semibold tracking-tight mt-2">
                  Cohort snapshot
                </div>
              </div>
              <Info className="h-4 w-4 text-[#8A8A8A]" />
            </div>
            <div className="h-56 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.risk_distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {stats.risk_distribution.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {stats.risk_distribution.map((r) => (
                <div key={r.name} className="text-center">
                  <div className="text-xs text-[#595959]">{r.name}</div>
                  <div className="font-display text-lg font-semibold" style={{ color: r.color }}>
                    {r.value}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none lg:col-span-2">
          <CardContent className="p-5">
            <div className="overline">Predicted final grade distribution</div>
            <div className="font-display text-lg font-semibold tracking-tight mt-2">
              Grade buckets (0–20 scale)
            </div>
            <div className="h-56 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.grade_buckets} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE3" vertical={false} />
                  <XAxis dataKey="range" stroke="#8A8A8A" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#8A8A8A" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill="#4C6085" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Second charts row + at-risk list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none lg:col-span-2">
          <CardContent className="p-5">
            <div className="overline">Absences vs pass probability</div>
            <div className="font-display text-lg font-semibold tracking-tight mt-2">
              Where do at-risk students cluster?
            </div>
            <div className="h-64 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 16, bottom: 4, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE3" />
                  <XAxis
                    dataKey="absences"
                    name="Absences"
                    stroke="#8A8A8A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: "Absences", position: "insideBottom", offset: -2, fontSize: 11, fill: "#8A8A8A" }}
                  />
                  <YAxis
                    dataKey="pass_prob"
                    name="Pass probability"
                    domain={[0, 1]}
                    stroke="#8A8A8A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  />
                  <ZAxis range={[60, 60]} />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const p = payload[0].payload;
                      return (
                        <div className="rounded-md border border-[#E5E3DB] bg-white px-3 py-2 shadow-sm text-xs">
                          <div className="font-medium">{p.name}</div>
                          <div className="text-[#595959]">Absences: {p.absences}</div>
                          <div className="text-[#595959]">Pass prob: {(p.pass_prob * 100).toFixed(0)}%</div>
                        </div>
                      );
                    }}
                  />
                  {["high", "borderline", "on_track"].map((lvl) => (
                    <Scatter
                      key={lvl}
                      name={RISK_STYLES[lvl].label}
                      data={stats.scatter.filter((s) => s.risk_level === lvl)}
                      fill={RISK_STYLES[lvl].color}
                    />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="overline">Priority intervention</div>
              <span className="text-[10px] uppercase tracking-widest text-[#B4442A]">Top 5</span>
            </div>
            <div className="mt-3 space-y-2">
              {stats.top_at_risk.length === 0 && (
                <div className="text-sm text-[#595959] py-4">No high-risk students right now.</div>
              )}
              {stats.top_at_risk.map((s) => (
                <button
                  key={s.id}
                  data-testid={`top-risk-item-${s.id}`}
                  onClick={() => navigate(`/students/${s.id}`)}
                  className="w-full flex items-center gap-3 rounded-md border border-[#E5E3DB] px-3 py-2.5 text-left hover:bg-[#F9F8F6] transition-colors"
                >
                  <div className="h-8 w-8 rounded-full bg-[#FDECE7] text-[#B4442A] flex items-center justify-center text-xs font-semibold">
                    {s.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{s.name}</div>
                    <div className="text-[11px] text-[#595959]">
                      {s.class || "—"} · G2 {s.G2} · abs {s.absences}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[#B4442A]">
                      {(s.prediction.pass_probability * 100).toFixed(0)}%
                    </div>
                    <div className="text-[10px] uppercase tracking-widest text-[#8A8A8A]">
                      pass prob
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between text-xs text-[#8A8A8A]">
        <div>
          Model accuracy on held-out set: <span className="text-[#1A1A1A] font-medium">{Math.round(stats.model_accuracy * 100)}%</span>
        </div>
        <RiskBadge level="on_track" />
      </div>
    </div>
  );
}
