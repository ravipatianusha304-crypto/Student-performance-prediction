import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import DashboardPage from "@/pages/DashboardPage";
import StudentListPage from "@/pages/StudentListPage";
import StudentDetailPage from "@/pages/StudentDetailPage";
import AddStudentPage from "@/pages/AddStudentPage";
import PredictPage from "@/pages/PredictPage";
import ModelInsightsPage from "@/pages/ModelInsightsPage";
import "@/App.css";

function Shell() {
  return (
    <div className="min-h-screen flex bg-[#F9F8F6]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/students" element={<StudentListPage />} />
            <Route path="/students/:id" element={<StudentDetailPage />} />
            <Route path="/add" element={<AddStudentPage />} />
            <Route path="/predict" element={<PredictPage />} />
            <Route path="/model" element={<ModelInsightsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#FFFFFF",
            border: "1px solid #E5E3DB",
            color: "#1A1A1A",
            fontFamily: "IBM Plex Sans, sans-serif",
          },
        }}
      />
    </BrowserRouter>
  );
}
