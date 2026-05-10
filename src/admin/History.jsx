import React, { useState, useEffect, useRef } from "react";
import { FaEye, FaPrint, FaHome, FaClipboardList, FaChartLine, FaBoxes, FaHistory } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import "./studiodashboard.css";
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";

const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${localStorage.getItem("token")}`,
});



const BUNDLE_DETAILS = {
  "Bundle A":  { features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"] },
  "Bundle B":  { features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"] },
  "bundleA":   { features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"] },
  "bundleB":   { features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"] },
  "bundleC":   { features: ["40-min photo session", "10 photo prints", "Unlimited digital copies"] },
};

export default function StudioHistory() {
  const navigate = useNavigate();
  const location = useLocation();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const receiptRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  /* ── Fetch completed/cancelled bookings ── */
  const fetchHistory = async () => {
    try {
      setLoading(true);
      await fetch("http://localhost:5000/api/auto-complete", { headers: getAuthHeaders(), method: "POST" });
        const res = await fetch("http://localhost:5000/api/all-bookings", { headers: getAuthHeaders() });
      const data = await res.json();
      if (Array.isArray(data)) {
        const filtered = data.filter(
          (b) =>
            b &&
            b._id &&
            b.date && b.date.trim() &&
            b.time && b.time.trim() &&
            b.customerName && b.customerName.trim() &&
            b.email && b.email.trim() &&
            (b.paymentStatus === "Completed" || b.paymentStatus === "Cancelled")
        );
        // deduplicate
        const seen = new Set();
        const deduped = filtered.filter((b) => {
          const key = `${b.date}__${b.time}__${b.email.toLowerCase()}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setHistory(deduped);
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error(err);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 10000);
    return () => clearInterval(interval);
  }, []);

  const handlePrint = () => window.print();

  return (
    <div className="studio-layout">
      {/* ── SIDEBAR ── */}
      <aside className="studio-sidebar">
        <div className="sidebar-logo-circle">
          <img src={logo} alt="Logo" className="logo-img-sidebar" />
        </div>
        <p className="sidebar-brand">Golden Hour Cafe + Studio</p>
        <nav>
          <div
            className={`studio-nav-item ${isActive("/admin/admindashboard") ? "active" : ""}`}
            onClick={() => navigate("/admin/admindashboard")}
          >
            <FaHome /> Home
          </div>
          <div
            className={`studio-nav-item ${isActive("/admin/studiodashboard") ? "active" : ""}`}
            onClick={() => navigate("/admin/studiodashboard")}
          >
            <FaClipboardList /> Schedules
          </div>
          <div
            className={`studio-nav-item ${isActive("/admin/DataAnalytics") ? "active" : ""}`}
            onClick={() => navigate("/admin/DataAnalytics")}
          >
            <FaChartLine /> Data Analytics
          </div>
          <div
            className={`studio-nav-item ${isActive("/admin/CustomerSitePage") ? "active" : ""}`}
            onClick={() => navigate("/admin/CustomerSitePage")}
          >
            <FaBoxes /> Customer Site Setting
          </div>
          <div
            className={`studio-nav-item ${isActive("/admin/history") ? "active" : ""}`}
            onClick={() => navigate("/admin/history")}
          >
            <FaHistory /> History
          </div>
        </nav>
      </aside>

      {/* ── MAIN ── */}
      <main className="studio-main">
        <div className="view-container">
          <div className="header-strip">
            <h1>HISTORY</h1>
          </div>
          <div className="table-wrapper">
            {loading ? (
              <p className="tab-loading">Loading history...</p>
            ) : history.length === 0 ? (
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
                  {history.map((b) => (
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
                          {(BUNDLE_DETAILS[selectedBooking.bundle]?.features || []).map((f, i) => (
                            <li key={i}>{f}</li>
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
              <button className="btn-print" onClick={handlePrint}>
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