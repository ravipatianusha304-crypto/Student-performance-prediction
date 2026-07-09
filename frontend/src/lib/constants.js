export const RISK_STYLES = {
  high: {
    label: "At Risk",
    color: "#E06D53",
    bg: "bg-[#FDECE7]",
    text: "text-[#B4442A]",
    ring: "ring-[#E06D53]/30",
    border: "border-[#E06D53]/40",
  },
  borderline: {
    label: "Borderline",
    color: "#C68767",
    bg: "bg-[#F7EDE4]",
    text: "text-[#8A5A3F]",
    ring: "ring-[#C68767]/30",
    border: "border-[#C68767]/40",
  },
  on_track: {
    label: "On Track",
    color: "#4A7C59",
    bg: "bg-[#E7F0E8]",
    text: "text-[#2F5638]",
    ring: "ring-[#4A7C59]/30",
    border: "border-[#4A7C59]/40",
  },
};

export const STUDY_TIME_LABELS = {
  1: "< 2 h / week",
  2: "2 – 5 h / week",
  3: "5 – 10 h / week",
  4: "> 10 h / week",
};

export const emptyStudent = {
  name: "",
  email: "",
  class: "",
  sex: "M",
  age: 17,
  study_time: 2,
  failures: 0,
  absences: 5,
  G1: 12,
  G2: 12,
  assignment_score: 70,
  attendance_pct: 85,
  family_support: 1,
  school_support: 1,
  internet: 1,
  higher_edu_goal: 1,
  health: 4,
};
