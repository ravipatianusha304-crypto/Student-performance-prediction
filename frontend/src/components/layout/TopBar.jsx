import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Menu } from "lucide-react";

const TITLES = {
  "/": ["Overview", "Track cohort performance and surface at-risk students early."],
  "/students": ["Students", "Search, filter and inspect each student's projected outcome."],
  "/add": ["Add student", "Capture academic and personal data to generate a prediction."],
  "/predict": ["Quick predict", "Try a one-off prediction without saving the record."],
  "/model": ["Model insights", "Understand which factors drive the prediction."],
};

export default function TopBar({ onMenu }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const match = Object.entries(TITLES).find(([p]) =>
    p === "/" ? pathname === "/" : pathname.startsWith(p),
  );
  const [title, sub] = match ? match[1] : ["", ""];

  return (
    <header className="sticky top-0 z-20 border-b border-[#E5E3DB] bg-white/80 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            data-testid="mobile-menu-btn"
            onClick={onMenu}
            className="md:hidden h-9 w-9 rounded-lg border border-[#E5E3DB] flex items-center justify-center"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1
              data-testid="page-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight leading-none text-[#1A1A1A]"
            >
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#595959] mt-1.5 truncate">{sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            data-testid="topbar-add-btn"
            onClick={() => navigate("/add")}
            className="bg-[#4C6085] hover:bg-[#3A4A6B] text-white rounded-full h-9 px-4 text-sm"
          >
            <Plus className="h-4 w-4 mr-1.5" /> New student
          </Button>
        </div>
      </div>
    </header>
  );
}
