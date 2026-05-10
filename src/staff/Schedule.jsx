import React, { useState, useEffect, useRef } from 'react';
import { FaEye, FaPrint, FaHome, FaClipboardList, FaChartLine, FaBoxes, FaHistory } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import './schedule.css'; // Consistent with your other pages
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";

const BUNDLE_DETAILS = {
  "Bundle A":  { features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"] },
  "Bundle B":  { features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"] },
  "bundleA":   { features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"] },
  "bundleB":   { features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"] },
  "bundleC":   { features: ["40-min photo session", "10 photo prints", "Unlimited digital copies"] },
};

const Schedule = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const receiptRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  // Helper function for date formatting
  const formatDate = (dateString) => {
    if (!dateString || dateString === "N/A") return "N/A";
    const date = new Date(dateString);
    return new Date(date.getTime() + Math.abs(date.getTimezoneOffset() * 60000))
      .toLocaleDateString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).replace(/\//g, '-'); 
  };

  // Fetching Logic
  const fetchBookings = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/bookings'); 
      const data = await response.json();
      // Filter for valid upcoming bookings
      const validBookings = data.filter(b => b.date && b.time && b.date !== "N/A");
      setBookings(validBookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    const interval = setInterval(fetchBookings, 5000); 
    return () => clearInterval(interval);
  }, []);

  const handlePrint = () => window.print();

  return (
    <div className="studio-layout">
     

      {/* ── MAIN CONTENT ── */}
      <main className="studio-main">
        <div className="view-container">
          <div className="header-strip">
            <h1>UPCOMING SCHEDULES</h1>
          </div>
          
          <div className="table-wrapper">
            {loading ? (
              <p className="tab-loading">Loading bookings...</p>
            ) : bookings.length === 0 ? (
              <p className="tab-empty">No upcoming bookings found.</p>
            ) : (
              <table className="studio-table">
                <thead>
                  <tr>
                    <th>DATE</th>
                    <th>TIME</th>
                    <th>BUNDLE</th>
                    <th>CUSTOMER</th>
                    <th>INFO</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b, i) => (
                    <tr key={b._id || i}>
                      <td>{formatDate(b.date)}</td>
                      <td>{b.time}</td>
                      <td>{b.bundle}</td>
                      <td>{b.customerName || b.fullname}</td>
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

      {/* ── RECEIPT/DETAILS MODAL ── */}
      {selectedBooking && (
        <div className="receipt-overlay-fullscreen" onClick={() => setSelectedBooking(null)}>
          <div className="receipt-paper-box" onClick={(e) => e.stopPropagation()}>
            <div className="printable-receipt" ref={receiptRef}>
              <h1 className="receipt-name-block">
                {(selectedBooking.customerName || selectedBooking.fullname)?.split(" ").map((name, i) => (
                  <React.Fragment key={i}>{name}<br /></React.Fragment>
                ))}
              </h1>

              <div className="receipt-header-grid">
                <div className="header-grid-left">
                  <p>Email: {selectedBooking.email}</p>
                  <p>Contact: {selectedBooking.phoneNumber || selectedBooking.number}</p>
                </div>
                <div className="header-grid-right">
                  <p className="meta-schedule-heading">Scheduled Session</p>
                  <p>Date: {formatDate(selectedBooking.date)}</p>
                  <p>Time: {selectedBooking.time}</p>
                </div>
              </div>

              <div className="receipt-body-content">
                <p className="studio-loc-line">
                  <b>Booking Info:</b><br />
                  Theme: {selectedBooking.theme || "N/A"}<br />
                  Status: {selectedBooking.paymentStatus || "Confirmed"}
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
                      <td className="text-right">₱{selectedBooking.amount || "499.00"}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="receipt-grand-total">
                  <span>Total:</span>
                  <span>₱{selectedBooking.amount || "499.00"}</span>
                </div>
              </div>
            </div>

            <div className="receipt-modal-controls no-print">
              <button className="btn-print" onClick={handlePrint}>
                <FaPrint /> Print Receipt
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
};

export default Schedule;