import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./studiodashboard.css";
import {
  FaEye, FaHome, FaClipboardList, FaChartLine,
  FaBoxes, FaHistory, FaPrint, FaSignOutAlt
} from "react-icons/fa";
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";
import Customersitesetting from "./Customersitesetting";
import DataAnalytics from "./DataAnalytics";
import CustomerSitePage from "./CustomerSitePage";

const BUNDLE_DETAILS = {
  "Bundle A": {
    label: "Bundle A",
    features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"]
  },
  "Bundle B": {
    label: "Bundle B",
    features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"]
  },
  "bundleA": {
    label: "Bundle A",
    features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"]
  },
  "bundleB": {
    label: "Bundle B",
    features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"]
  },
  "bundleC": {
    label: "Bundle C",
    features: ["40-min photo session", "10 photo prints", "Unlimited digital copies"]
  }
};

// Removes ghost/duplicate records
const cleanBookings = (data) => {
  const seen = new Set();
  return data.filter((b) => {
    if (!b.customerName || !b.customerName.trim()) return false;
    if (!b.email       || !b.email.trim())        return false;
    if (!b.date        || !b.date.trim())          return false;
    if (!b.time        || !b.time.trim())          return false;

    const key = `${b.date}__${b.time}__${b.email.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export default function StudioDashboard() {
  const navigate = useNavigate();

  // ✅ FIXED: Same pattern as AdminDashboard — simple state values only
  const [pageMode, setPageMode] = useState("SCHEDULES");
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [bookings, setBookings]             = useState([]);
  const [loading, setLoading]               = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const receiptRef = useRef(null);

  // Fetch bookings once on mount
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const res  = await fetch("http://localhost:5000/api/all-bookings");
        const data = await res.json();
        if (Array.isArray(data)) setBookings(cleanBookings(data));
      } catch (err) {
        console.error("Error fetching bookings:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  // Schedules = not completed / cancelled
  const scheduleBookings = bookings.filter(
    (b) => b.paymentStatus !== "Completed" && b.paymentStatus !== "Cancelled"
  );

  // History = completed or cancelled
  const historyBookings = bookings.filter(
    (b) => b.paymentStatus === "Completed" || b.paymentStatus === "Cancelled"
  );

  const handlePrintReceipt = () => window.print();

  return (
    <div className="studio-layout">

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
      <aside className="studio-sidebar">
        <div className="studio-sidebar-header">
          <div className="dark-circle">
            <img src={logo} alt="Logo" className="logo-img-sidebar" />
          </div>
          <p className="sidebar-brand">Golden Hour Cafe • Studio</p>
        </div>

        {/* ✅ FIXED: Same nav pattern as AdminDashboard — simple state values */}
        <nav className="studio-nav">
          <div
            className="studio-nav-item"
            onClick={() => navigate("/admin/admindashboard")}
          >
            <FaHome /> Home
          </div>

          <div
            className={`studio-nav-item ${pageMode === "SCHEDULES" ? "active" : ""}`}
            onClick={() => setPageMode("SCHEDULES")}
          >
            <FaClipboardList /> Schedules
          </div>

          <div
            className={`studio-nav-item ${pageMode === "ANALYTICS" ? "active" : ""}`}
            onClick={() => setPageMode("ANALYTICS")}
          >
            <FaChartLine /> Data Analytics
          </div>

          <div
            className={`studio-nav-item ${pageMode === "SETTINGS" ? "active" : ""}`}
            onClick={() => setPageMode("SETTINGS")}
          >
            <FaBoxes /> Customer Site Setting
          </div>

          <div
            className={`studio-nav-item ${pageMode === "HISTORY" ? "active" : ""}`}
            onClick={() => setPageMode("HISTORY")}
          >
            <FaHistory /> History
          </div>

          <div
            className="studio-nav-item"
            onClick={() => setShowLogoutModal(true)}
          >
            <FaSignOutAlt /> Log Out
          </div>
        </nav>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="studio-main">

        {/* ===== SCHEDULES ===== */}
        {pageMode === "SCHEDULES" && (
          <div className="view-container">
            <div className="header-strip">
              <h1>SCHEDULE</h1>
            </div>
            <div className="table-wrapper">
              {loading ? (
                <p className="tab-loading">Loading schedules...</p>
              ) : scheduleBookings.length === 0 ? (
                <p className="tab-empty">No upcoming bookings.</p>
              ) : (
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>DATE</th>
                      <th>TIME</th>
                      <th>BUNDLE</th>
                      <th>CUSTOMER</th>
                      <th>STATUS</th>
                      <th>INFO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleBookings.map((b) => (
                      <tr key={b._id}>
                        <td>{b.date}</td>
                        <td>{b.time}</td>
                        <td>{b.bundle}</td>
                        <td>{b.customerName}</td>
                        <td>
                          <span className={`status-badge status-${(b.paymentStatus || "pending").toLowerCase()}`}>
                            {b.paymentStatus || "Pending"}
                          </span>
                        </td>
                        <td>
                          <button className="view-btn" onClick={() => setSelectedBooking(b)}>
                            <FaEye /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
        
        {/* ===== ANALYTICS ===== */}
        {pageMode === "ANALYTICS" && (
          <DataAnalytics/>
        )}

        {/* ===== SETTINGS ===== */}
        {pageMode === "SETTINGS" && (
          <CustomerSitePage/>
        )}

        {/* ===== HISTORY ===== */}
        {pageMode === "HISTORY" && (
          <div className="view-container">
            <div className="header-strip">
              <h1>HISTORY</h1>
            </div>
            <div className="table-wrapper">
              {loading ? (
                <p className="tab-loading">Loading history...</p>
              ) : historyBookings.length === 0 ? (
                <p className="tab-empty">No completed or cancelled bookings yet.</p>
              ) : (
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>DATE</th>
                      <th>TIME</th>
                      <th>BUNDLE</th>
                      <th>CUSTOMER</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                      <th>INFO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyBookings.map((b) => (
                      <tr key={b._id}>
                        <td>{b.date}</td>
                        <td>{b.time}</td>
                        <td>{b.bundle}</td>
                        <td>{b.customerName}</td>
                        <td>₱{Number(b.amount).toLocaleString()}</td>
                        <td>
                          <span className={`status-badge status-${(b.paymentStatus || "completed").toLowerCase()}`}>
                            {b.paymentStatus}
                          </span>
                        </td>
                        <td>
                          <button className="view-btn" onClick={() => setSelectedBooking(b)}>
                            <FaEye /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── RECEIPT MODAL ── */}
      {selectedBooking && (
        <div className="receipt-overlay-fullscreen" onClick={() => setSelectedBooking(null)}>
          <div className="receipt-paper-box" onClick={(e) => e.stopPropagation()}>
            <div className="printable-receipt" ref={receiptRef}>

              <h1 className="receipt-name-block">
                {selectedBooking.customerName?.split(" ").map((name, i) => (
                  <React.Fragment key={i}>{name}<br /></React.Fragment>
                ))}
              </h1>

              <div className="receipt-header-grid">
                <div className="header-grid-left">
                  <p>Email: {selectedBooking.email}</p>
                  <p>Transaction Date: {new Date().toLocaleDateString()}</p>
                </div>
                <div className="header-grid-right">
                  <p className="meta-schedule-heading">Scheduled Session Date and Time</p>
                  <p>Date: {selectedBooking.date}</p>
                  <p>Time: {selectedBooking.time}</p>
                </div>
              </div>

              <div className="receipt-body-content">
                <p className="studio-loc-line">
                  <b>Studio Location:</b><br />
                  XQ94+RXV, MacArthur Hwy, Apalit, Pampanga
                </p>

                <table className="receipt-item-table">
                  <thead>
                    <tr>
                      <th>Bundle</th>
                      <th>Description</th>
                      <th className="text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><b>{selectedBooking.bundle}</b></td>
                      <td>
                        <ul className="receipt-list">
                          {(BUNDLE_DETAILS[selectedBooking.bundle]?.features || []).map((feature, i) => (
                            <li key={i}>{feature}</li>
                          ))}
                          <li>3-5 pax</li>
                        </ul>
                      </td>
                      <td className="text-right">₱{selectedBooking.amount}.00</td>
                    </tr>
                  </tbody>
                </table>

                <div className="receipt-grand-total">
                  <span>Total:</span>
                  <span>₱{selectedBooking.amount}.00</span>
                </div>
              </div>
            </div>

            <div className="receipt-modal-controls no-print">
              <button className="btn-print" onClick={handlePrintReceipt}>
                <FaPrint /> Print / Download
              </button>
              <button className="btn-close-red" onClick={() => setSelectedBooking(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}