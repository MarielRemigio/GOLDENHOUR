import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaClipboardList, FaChartLine, FaBoxes, FaTruck, FaHome, FaHistory, FaSignOutAlt } from "react-icons/fa";
import OrderTaking from "./OrderTaking";
import ProductList from "./ProductList";
import Supplier from "./Supplier";
import Inventory from "./Inventory";
import Analytics from "./Analytics";
import OrderHistory from "./OrderHistory";
import "./cafedashboard.css";
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";

export default function CafeDashboard() {
  const navigate = useNavigate();

  const [pageMode, setPageMode] = useState("ORDERING");
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  return (
    <div className="cafe-layout">

      {/* ── LOGOUT MODAL ── */}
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

      {/* ── SIDEBAR ── */}
      <aside className="cafe-sidebar">
        <div className="cafe-sidebar-header">
          <div className="dark-circle">
            <img src={logo} alt="Logo" className="logo-img-sidebar" />
          </div>
          <p className="sidebar-brand">Golden Hour Cafe • Studio</p>
        </div>

        <nav className="cafe-nav">
          <div className="cafe-nav-item" onClick={() => navigate("/admin/admindashboard")}>
            <FaHome /> Home
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "ORDERING" ? "active" : ""}`}
            onClick={() => setPageMode("ORDERING")}
          >
            <FaClipboardList /> Order Taking
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "ORDER_HISTORY" ? "active" : ""}`}
            onClick={() => setPageMode("ORDER_HISTORY")}
          >
            <FaHistory /> Order History
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "PRODUCTS" ? "active" : ""}`}
            onClick={() => setPageMode("PRODUCTS")}
          >
            <FaBoxes /> Product List
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "ANALYTICS" ? "active" : ""}`}
            onClick={() => setPageMode("ANALYTICS")}
          >
            <FaChartLine /> Analytics
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "INVENTORY" ? "active" : ""}`}
            onClick={() => setPageMode("INVENTORY")}
          >
            <FaBoxes /> Inventory
          </div>

          <div
            className={`cafe-nav-item ${pageMode === "SUPPLIERS" ? "active" : ""}`}
            onClick={() => setPageMode("SUPPLIERS")}
          >
            <FaTruck /> Suppliers
          </div>

          <div
            className="cafe-nav-item"
            onClick={() => setShowLogoutModal(true)}
          >
            <FaSignOutAlt /> Log Out
          </div>
        </nav>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="cafe-main-content">
        {pageMode === "ORDERING"      && <OrderTaking />}
        {pageMode === "ORDER_HISTORY" && <OrderHistory />}
        {pageMode === "PRODUCTS"      && <ProductList />}
        {pageMode === "ANALYTICS"     && <Analytics />}
        {pageMode === "INVENTORY"     && <Inventory />}
        {pageMode === "SUPPLIERS"     && <Supplier />}
      </main>

    </div>
  );
}