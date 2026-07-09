import React from "react";
import { RISK_STYLES } from "@/lib/constants";

export default function RiskBadge({ level, className = "" }) {
  const style = RISK_STYLES[level] || RISK_STYLES.on_track;
  return (
    <span
      data-testid={`risk-badge-${level}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text} ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: style.color }}
      />
      {style.label}
    </span>
  );
}
