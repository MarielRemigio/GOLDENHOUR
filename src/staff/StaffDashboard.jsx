import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaUtensils, FaCalendarAlt, FaCog, FaSignOutAlt } from "react-icons/fa";
import "./staffdashboard.css"; 

import OrderTakings from './OrderTakings';
import Schedule from './Schedule';
import AccountSetting from './AccountSetting';

import logo from "../admin/logo.jpg"; 

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Order Takings");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  return (
    <div className="staff-layout">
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
      <aside className="staff-sidebar">
        <div className="sidebar-header" onClick={() => setActiveTab("Order Takings")}>
          <div className="logo-circle">
            <img src={logo} alt="Logo" className="logo-img-sidebar" />
          </div>
          <p className="sidebar-brand">Golden Hour Staff</p>
        </div>

        <nav className="staff-nav">
          <button 
            className={`nav-item ${activeTab === 'Order Takings' ? 'active' : ''}`} 
            onClick={() => setActiveTab('Order Takings')}
          >
            <FaUtensils /> Order Taking
          </button>
          <button 
            className={`nav-item ${activeTab === 'Schedule' ? 'active' : ''}`} 
            onClick={() => setActiveTab('Schedule')}
          >
            <FaCalendarAlt /> Schedules
          </button>
          <button 
            className={`nav-item ${activeTab === 'Account Setting' ? 'active' : ''}`} 
            onClick={() => setActiveTab('Account Setting')}
          >
            <FaCog /> Account Setting
          </button>
          
            <button className="nav-item" onClick={() => setShowLogoutModal(true)}>
              <FaSignOutAlt /> Log Out
            </button>
          
        </nav>
      </aside>

      {/* CONTENT AREA */}
      <main className="staff-content">
        {activeTab === 'Order Takings' && <OrderTakings />}
        {activeTab === 'Schedule' && <Schedule />}
        {activeTab === 'Account Setting' && <AccountSetting />}
      </main>
    </div>
  );
};

export default StaffDashboard;