import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { toast } from "sonner";
import StudentForm from "@/components/StudentForm";
import { Card, CardContent } from "@/components/ui/card";
import { emptyStudent } from "@/lib/constants";

export default function AddStudentPage() {
  const [value, setValue] = useState(emptyStudent);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const submit = async (payload) => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/students", payload);
      toast.success(`Student added — ${data.prediction.risk_level.replace("_", " ")}`);
      navigate(`/students/${data.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not save student");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 sm:p-8 max-w-5xl">
      <Card className="rounded-lg border border-[#E5E3DB] bg-white shadow-none">
        <CardContent className="p-6 sm:p-8">
          <StudentForm
            value={value}
            onChange={setValue}
            onSubmit={submit}
            submitting={submitting}
            submitLabel="Save & Predict"
          />
        </CardContent>
      </Card>
    </div>
  );
}
