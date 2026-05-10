import React, { useState } from "react";
import "./admindashboard.css";
import { useNavigate } from "react-router-dom";
import { FaHome, FaUser, FaCog, FaSignOutAlt, FaCoffee, FaCamera } from "react-icons/fa";

// Imports
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";
import bg2 from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/bg1.jpg";

// COMPONENTS
import UserManagement from "./UserManagement";
import AccountSettings from "./AccountSettings";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("menu");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  return (
    <div className="admin-layout">
      {/* LOGOUT MODAL */}
      {showLogoutModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to logout?</p>
            <div style={{ display: "flex", gap: "10px", marginTop: "20px", justifyContent: "center" }}>
              <button className="modal-btn" onClick={() => { localStorage.clear(); window.location.replace("/login"); }}>YES</button>
              <button className="modal-btn" onClick={() => setShowLogoutModal(false)}>CANCEL</button>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="sidebar-header" onClick={() => setActiveTab("menu")}>
       
          <div className="dark-circle">
            <img src={logo} alt="Logo" className="logo-img-sidebar" />
          </div>
          <p className="sidebar-brand">Golden Hour Cafe • Studio</p>
        </div>

        <nav className="sidebar-nav">
          <div className={`nav-item ${activeTab === "menu" ? "active" : ""}`} onClick={() => setActiveTab("menu")}>
            <FaHome /> Home
          </div>
          <div className={`nav-item ${activeTab === "users" ? "active" : ""}`} onClick={() => setActiveTab("users")}>
            <FaUser /> Users
          </div>
          <div className={`nav-item ${activeTab === "settings" ? "active" : ""}`} onClick={() => setActiveTab("settings")}>
            <FaCog /> Account Setting
          </div>
          <div className="nav-item logout" onClick={() => setShowLogoutModal(true)}>
            <FaSignOutAlt /> Log Out
          </div>
        </nav>
      </aside>

      {/* MAIN VIEW - Background set to bg2 only */}
      <main 
        className="admin-main-view" 
        style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${bg2})` }}
      >
        {activeTab === "menu" && (
          <div className="welcome-section content-fade-in">
            <div className="selection-grid">
  <button 
    className="selection-card" 
    onClick={() => navigate("/admin/cafedashboard")} // FIXED: Matches the path in App.js
  >
    <FaCoffee className="card-icon" /> 
    <span className="card-label">CAFE</span>
  </button>

  <button 
    className="selection-card" 
    onClick={() => navigate("/admin/studiodashboard")}
  >
    <FaCamera className="card-icon" /> 
    <span className="card-label">STUDIO</span>
  </button>
</div>
          </div>
        )}

        {activeTab === "users" && <UserManagement />}
        {activeTab === "settings" && <AccountSettings />}
      </main>
    </div>
  );
}