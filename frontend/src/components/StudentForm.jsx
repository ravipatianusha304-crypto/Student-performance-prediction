import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { STUDY_TIME_LABELS } from "@/lib/constants";

const num = (v) => (v === "" ? 0 : Number(v));

const NumberField = ({ label, id, value, onChange, min, max, step = 1, help, testid }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-xs font-medium text-[#1A1A1A]">
      {label}
    </Label>
    <Input
      id={id}
      data-testid={testid}
      type="number"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(num(e.target.value))}
      className="h-9 bg-white border-[#E5E3DB] rounded-md"
    />
    {help && <p className="text-[11px] text-[#8A8A8A]">{help}</p>}
  </div>
);

const SelectField = ({ label, value, onChange, options, testid }) => (
  <div className="space-y-1.5">
    <Label className="text-xs font-medium text-[#1A1A1A]">{label}</Label>
    <Select value={String(value)} onValueChange={(v) => onChange(v)}>
      <SelectTrigger data-testid={testid} className="h-9 bg-white border-[#E5E3DB]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={String(o.value)} value={String(o.value)}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

const YES_NO = [
  { value: 1, label: "Yes" },
  { value: 0, label: "No" },
];

export default function StudentForm({ value, onChange, onSubmit, submitting, submitLabel = "Save", includeIdentity = true }) {
  const set = (k, v) => onChange({ ...value, [k]: v });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
      className="space-y-8"
    >
      {includeIdentity && (
        <section className="space-y-4">
          <div className="overline">Identity</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Full name</Label>
              <Input
                data-testid="input-name"
                value={value.name}
                onChange={(e) => set("name", e.target.value)}
                required
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Email</Label>
              <Input
                data-testid="input-email"
                type="email"
                value={value.email || ""}
                onChange={(e) => set("email", e.target.value)}
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Class / Grade</Label>
              <Input
                data-testid="input-class"
                value={value.class || ""}
                onChange={(e) => set("class", e.target.value)}
                placeholder="e.g. 12-A"
                className="h-9 bg-white border-[#E5E3DB]"
              />
            </div>
            <SelectField
              label="Sex"
              value={value.sex || "M"}
              onChange={(v) => set("sex", v)}
              options={[
                { value: "M", label: "Male" },
                { value: "F", label: "Female" },
                { value: "Other", label: "Other" },
              ]}
              testid="select-sex"
            />
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="overline">Academic performance</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <NumberField label="G1 — first period (0–20)" id="G1" testid="input-G1" min={0} max={20}
            value={value.G1} onChange={(v) => set("G1", v)} />
          <NumberField label="G2 — second period (0–20)" id="G2" testid="input-G2" min={0} max={20}
            value={value.G2} onChange={(v) => set("G2", v)} />
          <NumberField label="Assignment score %" id="assignment_score" testid="input-assignment"
            min={0} max={100} value={value.assignment_score}
            onChange={(v) => set("assignment_score", v)} />
          <NumberField label="Past class failures" id="failures" testid="input-failures"
            min={0} max={5} value={value.failures} onChange={(v) => set("failures", v)} />
        </div>
      </section>

      <section className="space-y-4">
        <div className="overline">Engagement</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <NumberField label="Attendance %" id="attendance_pct" testid="input-attendance"
            min={0} max={100} value={value.attendance_pct}
            onChange={(v) => set("attendance_pct", v)} />
          <NumberField label="Absences (days)" id="absences" testid="input-absences"
            min={0} max={100} value={value.absences}
            onChange={(v) => set("absences", v)} />
          <SelectField
            label="Weekly study time"
            testid="select-studytime"
            value={value.study_time}
            onChange={(v) => set("study_time", Number(v))}
            options={[1, 2, 3, 4].map((n) => ({ value: n, label: STUDY_TIME_LABELS[n] }))}
          />
          <NumberField label="Age" id="age" testid="input-age" min={15} max={25}
            value={value.age} onChange={(v) => set("age", v)} />
        </div>
      </section>

      <section className="space-y-4">
        <div className="overline">Context</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <SelectField label="Family support" testid="select-family"
            value={value.family_support}
            onChange={(v) => set("family_support", Number(v))} options={YES_NO} />
          <SelectField label="School support" testid="select-school"
            value={value.school_support}
            onChange={(v) => set("school_support", Number(v))} options={YES_NO} />
          <SelectField label="Internet at home" testid="select-internet"
            value={value.internet}
            onChange={(v) => set("internet", Number(v))} options={YES_NO} />
          <SelectField label="Wants higher education" testid="select-higher"
            value={value.higher_edu_goal}
            onChange={(v) => set("higher_edu_goal", Number(v))} options={YES_NO} />
          <SelectField label="Health status (1–5)" testid="select-health"
            value={value.health}
            onChange={(v) => set("health", Number(v))}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} — ${["Poor","Fair","Okay","Good","Excellent"][n-1]}` }))} />
        </div>
      </section>

      <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E3DB]">
        <Button
          type="submit"
          data-testid="submit-student-btn"
          disabled={submitting}
          className="bg-[#4C6085] hover:bg-[#3A4A6B] text-white rounded-full h-10 px-6"
        >
          {submitting ? "Working…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
