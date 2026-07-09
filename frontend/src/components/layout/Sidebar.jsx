import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { GraduationCap, LayoutDashboard, Users, UserPlus, LineChart, Sparkles } from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/students", label: "Students", icon: Users, testid: "nav-students" },
  { to: "/add", label: "Add Student", icon: UserPlus, testid: "nav-add" },
  { to: "/predict", label: "Quick Predict", icon: LineChart, testid: "nav-predict" },
  { to: "/model", label: "Model Insights", icon: Sparkles, testid: "nav-model" },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  return (
    <aside className="hidden md:flex md:w-64 shrink-0 flex-col border-r border-[#E5E3DB] bg-white">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-[#E5E3DB]">
        <div className="h-9 w-9 rounded-lg bg-[#4C6085] flex items-center justify-center">
          <GraduationCap className="h-5 w-5 text-white" strokeWidth={1.8} />
        </div>
        <div>
          <div className="font-display font-semibold tracking-tight text-[15px] leading-none text-[#1A1A1A]">
            ScholarPulse
          </div>
          <div className="overline mt-1">Performance AI</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-6 space-y-1">
        {NAV.map(({ to, label, icon: Icon, testid }) => {
          const active = pathname === to || (to !== "/" && pathname.startsWith(to));
          return (
            <NavLink
              key={to}
              to={to}
              data-testid={testid}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-[#F2F0EB] text-[#1A1A1A] font-medium"
                  : "text-[#595959] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-[#4C6085]" : "text-[#8A8A8A] group-hover:text-[#4C6085]"}`}
                strokeWidth={1.8}
              />
              <span>{label}</span>
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#4C6085]" />
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="m-3 rounded-lg border border-[#E5E3DB] bg-[#F9F8F6] p-4">
        <div className="overline">Model</div>
        <div className="mt-2 text-sm font-medium text-[#1A1A1A]">Random Forest</div>
        <div className="text-xs text-[#595959] mt-1">
          Tree ensemble trained on UCI-style student data with 90–93% test accuracy.
        </div>
      </div>
    </aside>
  );
}
