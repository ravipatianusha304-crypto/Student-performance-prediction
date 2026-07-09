import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import RiskBadge from "@/components/RiskBadge";
import { Search, Trash2 } from "lucide-react";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "high", label: "At Risk" },
  { key: "borderline", label: "Borderline" },
  { key: "on_track", label: "On Track" },
];

export default function StudentListPage() {
  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== "all") params.risk = filter;
      if (q) params.q = q;
      const { data } = await api.get("/students", { params });
      setStudents(data);
    } catch {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  const filtered = useMemo(() => {
    if (!q) return students;
    return students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
  }, [students, q]);

  const del = async (id) => {
    if (!confirm("Remove this student?")) return;
    try {
      await api.delete(`/students/${id}`);
      toast.success("Student removed");
      setStudents((s) => s.filter((x) => x.id !== id));
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div className="p-5 sm:p-8 space-y-5">
      <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
        <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8A8A]" />
            <Input
              data-testid="students-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search students by name…"
              className="pl-9 h-10 bg-white border-[#E5E3DB]"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                data-testid={`filter-${f.key}`}
                onClick={() => setFilter(f.key)}
                className={`h-9 px-4 rounded-full text-xs font-medium border transition-colors ${
                  filter === f.key
                    ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                    : "bg-white text-[#595959] border-[#E5E3DB] hover:bg-[#F9F8F6]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9F8F6] hover:bg-[#F9F8F6]">
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Student</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Class</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">G1 / G2</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Absences</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Attendance</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Pred. G3</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Pass Prob</TableHead>
                <TableHead className="text-[10px] uppercase tracking-widest text-[#595959]">Risk</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow><TableCell colSpan={9} className="text-center text-sm text-[#595959] py-8">Loading…</TableCell></TableRow>
              )}
              {!loading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center text-sm text-[#595959] py-10">
                  No students match your filters.
                </TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow
                  key={s.id}
                  data-testid={`student-row-${s.id}`}
                  className="cursor-pointer hover:bg-[#F9F8F6] transition-colors"
                  onClick={() => navigate(`/students/${s.id}`)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#EEF1F6] text-[#3A4A6B] flex items-center justify-center text-xs font-semibold">
                        {s.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#1A1A1A] truncate">{s.name}</div>
                        <div className="text-xs text-[#8A8A8A] truncate">{s.email || "—"}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[#595959]">{s.class || "—"}</TableCell>
                  <TableCell className="text-sm text-[#1A1A1A]">
                    {s.G1}<span className="text-[#8A8A8A]"> / </span>{s.G2}
                  </TableCell>
                  <TableCell className="text-sm text-[#1A1A1A]">{s.absences}</TableCell>
                  <TableCell className="text-sm text-[#1A1A1A]">{s.attendance_pct}%</TableCell>
                  <TableCell className="text-sm font-medium text-[#1A1A1A]">
                    {s.prediction.predicted_final_grade}
                  </TableCell>
                  <TableCell className="text-sm font-medium text-[#1A1A1A]">
                    {(s.prediction.pass_probability * 100).toFixed(0)}%
                  </TableCell>
                  <TableCell><RiskBadge level={s.prediction.risk_level} /></TableCell>
                  <TableCell>
                    <Button
                      data-testid={`delete-student-${s.id}`}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-[#8A8A8A] hover:text-[#B4442A] hover:bg-[#FDECE7]"
                      onClick={(e) => { e.stopPropagation(); del(s.id); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
