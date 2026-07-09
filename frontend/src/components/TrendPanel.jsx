import React, { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TrendingDown, TrendingUp, Minus, Plus, Trash2, Calendar as CalIcon } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const DirectionIcon = ({ direction }) => {
  if (direction === "up") return <TrendingUp className="h-4 w-4 text-[#2F5638]" />;
  if (direction === "down") return <TrendingDown className="h-4 w-4 text-[#B4442A]" />;
  return <Minus className="h-4 w-4 text-[#8A5A3F]" />;
};

const DIR_TEXT = {
  up: { label: "Improving", color: "#2F5638", bg: "bg-[#E7F0E8]" },
  down: { label: "Declining", color: "#B4442A", bg: "bg-[#FDECE7]" },
  flat: { label: "Stable", color: "#8A5A3F", bg: "bg-[#F7EDE4]" },
};

const TrendChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-[#E5E3DB] bg-white px-3 py-2 shadow-sm text-xs">
      <div className="font-medium text-[#1A1A1A]">Week of {formatDate(p.week_of)}</div>
      <div className="text-[#595959] mt-1">Grade: <span className="text-[#1A1A1A] font-medium">{p.grade}/20</span></div>
      {p.attendance_pct != null && (
        <div className="text-[#595959]">Attendance: <span className="text-[#1A1A1A] font-medium">{p.attendance_pct}%</span></div>
      )}
      {p.notes && <div className="text-[#8A8A8A] italic mt-1 max-w-[200px]">{p.notes}</div>}
    </div>
  );
};

export default function TrendPanel({ studentId }) {
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    week_of: new Date().toISOString().slice(0, 10),
    grade: 12,
    attendance_pct: "",
    notes: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/students/${studentId}/trend`);
      setEntries(data.entries);
      setSummary(data.summary);
    } catch {
      toast.error("Failed to load trend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        week_of: form.week_of,
        grade: Number(form.grade),
      };
      if (form.attendance_pct !== "") payload.attendance_pct = Number(form.attendance_pct);
      if (form.notes) payload.notes = form.notes;
      await api.post(`/students/${studentId}/trend`, payload);
      toast.success("Weekly entry added");
      setForm({
        week_of: new Date().toISOString().slice(0, 10),
        grade: 12,
        attendance_pct: "",
        notes: "",
      });
      setShowForm(false);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.detail?.[0]?.msg || "Could not save entry");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this weekly entry?")) return;
    try {
      await api.delete(`/students/${studentId}/trend/${id}`);
      setEntries((e) => e.filter((x) => x.id !== id));
      await load();
    } catch {
      toast.error("Delete failed");
    }
  };

  const chartData = entries.map((e) => ({
    ...e,
    label: formatDate(e.week_of),
  }));

  return (
    <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none" data-testid="trend-panel">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="overline">Historical trend</div>
            <div className="font-display text-lg font-semibold tracking-tight mt-2">
              Weekly grade tracking
            </div>
            <p className="text-xs text-[#595959] mt-1">
              Log grades week-over-week to see whether interventions are working.
            </p>
          </div>
          <Button
            data-testid="toggle-trend-form-btn"
            onClick={() => setShowForm((v) => !v)}
            variant={showForm ? "outline" : "default"}
            className={
              showForm
                ? "rounded-full h-9 px-4 border-[#E5E3DB]"
                : "rounded-full h-9 px-4 bg-[#4C6085] hover:bg-[#3A4A6B] text-white"
            }
          >
            {showForm ? (
              "Cancel"
            ) : (
              <>
                <Plus className="h-4 w-4 mr-1.5" /> Add entry
              </>
            )}
          </Button>
        </div>

        {/* Summary chips */}
        {summary && summary.count > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="rounded-md border border-[#E5E3DB] p-3">
              <div className="overline">Entries</div>
              <div className="font-display text-2xl font-semibold text-[#1A1A1A] mt-1">
                {summary.count}
              </div>
            </div>
            <div className="rounded-md border border-[#E5E3DB] p-3">
              <div className="overline">Average</div>
              <div className="font-display text-2xl font-semibold text-[#1A1A1A] mt-1">
                {summary.average}
                <span className="text-sm text-[#8A8A8A]">/20</span>
              </div>
            </div>
            <div className="rounded-md border border-[#E5E3DB] p-3">
              <div className="overline">Latest</div>
              <div className="font-display text-2xl font-semibold text-[#1A1A1A] mt-1 flex items-center gap-2">
                {summary.latest}
                <span className="text-sm text-[#8A8A8A]">/20</span>
                {summary.delta !== 0 && (
                  <span
                    className={`text-xs font-medium ${
                      summary.delta > 0 ? "text-[#2F5638]" : "text-[#B4442A]"
                    }`}
                  >
                    {summary.delta > 0 ? "+" : ""}
                    {summary.delta}
                  </span>
                )}
              </div>
            </div>
            <div className={`rounded-md border border-[#E5E3DB] p-3 ${DIR_TEXT[summary.direction].bg}`}>
              <div className="overline">Direction</div>
              <div
                className="font-display text-lg font-semibold mt-1 flex items-center gap-1.5"
                style={{ color: DIR_TEXT[summary.direction].color }}
                data-testid="trend-direction"
              >
                <DirectionIcon direction={summary.direction} />
                {DIR_TEXT[summary.direction].label}
              </div>
            </div>
          </div>
        )}

        {/* Add form */}
        {showForm && (
          <form
            onSubmit={submit}
            className="mt-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end rounded-md border border-dashed border-[#4C6085]/40 bg-[#F9F8F6] p-4"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Week starting</Label>
              <Input
                data-testid="trend-week-input"
                type="date"
                value={form.week_of}
                onChange={(e) => setForm({ ...form, week_of: e.target.value })}
                required
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Grade (0–20)</Label>
              <Input
                data-testid="trend-grade-input"
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                required
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Attendance % (optional)</Label>
              <Input
                data-testid="trend-attendance-input"
                type="number"
                min={0}
                max={100}
                value={form.attendance_pct}
                onChange={(e) => setForm({ ...form, attendance_pct: e.target.value })}
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-4">
              <Label className="text-xs font-medium">Notes (optional)</Label>
              <Textarea
                data-testid="trend-notes-input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
                placeholder="e.g. missed the mid-week quiz, but participated actively in lab."
                className="bg-white border-[#E5E3DB] resize-none"
              />
            </div>
            <div className="sm:col-span-4 flex justify-end">
              <Button
                type="submit"
                data-testid="trend-submit-btn"
                disabled={submitting}
                className="rounded-full h-9 px-5 bg-[#4C6085] hover:bg-[#3A4A6B] text-white"
              >
                {submitting ? "Saving…" : "Save entry"}
              </Button>
            </div>
          </form>
        )}

        {/* Chart */}
        <div className="mt-6">
          {loading && <div className="text-sm text-[#595959]">Loading…</div>}
          {!loading && entries.length === 0 && (
            <div className="rounded-md border border-dashed border-[#E5E3DB] p-8 text-center">
              <CalIcon className="h-6 w-6 text-[#8A8A8A] mx-auto" />
              <p className="text-sm text-[#595959] mt-2">
                No weekly entries yet. Add the first one to start tracking progress.
              </p>
            </div>
          )}
          {!loading && entries.length > 0 && (
            <div className="h-64" data-testid="trend-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#8A8A8A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 20]}
                    stroke="#8A8A8A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<TrendChartTooltip />} />
                  <ReferenceLine
                    y={10}
                    stroke="#E06D53"
                    strokeDasharray="4 4"
                    label={{ value: "Pass", position: "right", fontSize: 10, fill: "#B4442A" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="grade"
                    stroke="#4C6085"
                    strokeWidth={2.5}
                    dot={{ fill: "#4C6085", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Entries list */}
        {entries.length > 0 && (
          <div className="mt-4 space-y-1.5">
            {[...entries].reverse().map((e) => (
              <div
                key={e.id}
                data-testid={`trend-entry-${e.id}`}
                className="flex items-center gap-3 rounded-md border border-[#E5E3DB] px-3 py-2 hover:bg-[#F9F8F6] transition-colors"
              >
                <div className="w-24 text-xs text-[#595959]">{formatDate(e.week_of)}</div>
                <div className="text-sm font-medium text-[#1A1A1A] w-16">
                  {e.grade}
                  <span className="text-[#8A8A8A]">/20</span>
                </div>
                {e.attendance_pct != null && (
                  <div className="text-xs text-[#595959] w-24">{e.attendance_pct}% attend.</div>
                )}
                <div className="text-xs text-[#8A8A8A] flex-1 truncate italic">
                  {e.notes || ""}
                </div>
                <Button
                  data-testid={`trend-delete-${e.id}`}
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(e.id)}
                  className="h-7 w-7 text-[#8A8A8A] hover:text-[#B4442A] hover:bg-[#FDECE7]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
