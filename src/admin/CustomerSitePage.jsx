import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./customerpage.css";
import { FaHome, FaClipboardList, FaChartLine, FaBoxes, FaHistory } from "react-icons/fa";
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";
import TimeAndDate from "./TimeAndDate";

export default function CustomerSitePage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Defaulted to timeDate since others were removed
  const [activeSubTab, setActiveSubTab] = useState("timeDate");

  const isActive = (path) => location.pathname === path;

  return (
    <div className="studio-layout">

      
      {/* ===== MAIN CONTENT ===== */}
      <main className="studio-main">

        {/* Sticky Header */}
        <div className="header-strip">
          <h1>CUSTOMER SITE SETTING</h1>
        </div>

        <div className="customer-body">


          {/* Content Area */}
          <div className="subtab-content">
            {activeSubTab === "timeDate" && <TimeAndDate />}
          </div>

        </div>
      </main>
    </div>
  );
}