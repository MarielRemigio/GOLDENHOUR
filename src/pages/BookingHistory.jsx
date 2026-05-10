import React, { useState, useEffect } from "react";
import { FaEye, FaRegEnvelope, FaPrint } from "react-icons/fa";
import { HiArrowUturnLeft } from "react-icons/hi2";
import { MdOutlineMarkEmailRead } from "react-icons/md";
import "./bookinghistory.css";

const BUNDLE_DETAILS = {
  bundleA: {
    label: "Bundle A",
    price: 290,
    features: ["15-min photo session", "2 photo prints", "Unlimited digital copies"],
  },
  bundleB: {
    label: "Bundle B",
    price: 490,
    features: ["25-min photo session", "5 photo prints", "Unlimited digital copies"],
  },
  bundleC: {
    label: "Bundle C",
    price: 850,
    features: ["45-min photo session", "8 photo prints", "Unlimited digital copies"],
  },
};

const resolveBundleKey = (bundle) => {
  if (!bundle) return null;
  if (BUNDLE_DETAILS[bundle]) return bundle;
  const entry = Object.entries(BUNDLE_DETAILS).find(
    ([, v]) => v.label.toLowerCase() === String(bundle).toLowerCase()
  );
  return entry ? entry[0] : null;
};

const checkIfCompleted = (bookingDate, bookingTime) => {
  try {
    const endTimeStr = bookingTime.includes("-")
      ? bookingTime.split("-")[1].trim()
      : bookingTime.trim();
    const timeMatch = endTimeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!timeMatch) return false;
    let hours = parseInt(timeMatch[1], 10);
    const mins = parseInt(timeMatch[2], 10);
    const ampm = timeMatch[3].toUpperCase();
    if (ampm === "PM" && hours !== 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
    const [year, month, day] = bookingDate.split("-").map(Number);
    const sessionEnd = new Date(year, month - 1, day, hours, mins, 0);
    return new Date() > sessionEnd;
  } catch {
    return false;
  }
};

const BookingHistory = ({ email, onBack }) => {
  const [historyData, setHistoryData] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    // ✅ Enhanced email resolution with multiple fallbacks
    const localEmail = localStorage.getItem("email");
    const resolvedEmail = email || localEmail || localStorage.getItem("userEmail");
    
    console.log("🔍 [HISTORY] Resolved email:", resolvedEmail);
    console.log("🔍 [HISTORY] Prop email:", email);
    console.log("🔍 [HISTORY] localStorage email:", localEmail);

    if (!resolvedEmail) {
      setFetchError("No email found. Please log in first.");
      console.error("❌ [HISTORY] No email available");
      return;
    }

    setLoading(true);
    setFetchError("");

    const url = `http://localhost:5000/api/user-bookings/${encodeURIComponent(resolvedEmail)}`;
    console.log("🔍 [HISTORY] Fetching URL:", url);

    fetch(url)
      .then(async (res) => {
        console.log("🔍 [HISTORY] Response status:", res.status);
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error("🔍 [HISTORY] Error response body:", body);
          throw new Error(`${res.status} — ${body.slice(0, 120)}`);
        }
        return res.json();
      })
      .then((data) => {
        console.log("🔍 [HISTORY] Raw API response:", data);
        const list = Array.isArray(data) ? data : (data.bookings ?? []);
        console.log("🔍 [HISTORY] Final bookings list:", list);
        setHistoryData(list);
      })
      .catch((err) => {
        console.error("[BookingHistory] Fetch error:", err.message);
        setFetchError(
          err.message.includes("Failed to fetch")
            ? "❌ Cannot reach server. Check if backend is running on port 5000."
            : `❌ Failed to load: ${err.message}`
        );
      })
      .finally(() => setLoading(false));
  }, [email]);

  const handlePrint = () => window.print();

  return (
    <div className="history-board-container">
      <div className="history-frame">
        <div className="history-title-bar">
          <h2>History</h2>
          {/* Debug info - remove in production */}
          <small style={{ fontSize: '12px', opacity: 0.7 }}>
            Email: {email || localStorage.getItem("email") || "None"}
          </small>
        </div>

        <div className="history-list-content">
          {loading && (
            <center>
              <p className="no-history">🔄 Loading your bookings…</p>
            </center>
          )}

          {!loading && fetchError && (
            <center>
              <div style={{ color: "#c0392b", padding: "20px" }}>
                <p className="no-history">{fetchError}</p>
                <p><small>Check browser console (F12) for details</small></p>
              </div>
            </center>
          )}

          {!loading && !fetchError && historyData.length === 0 && (
            <center>
              <p className="no-history">📭 No booking history found.</p>
              <p><small>This might mean no bookings exist for your email</small></p>
            </center>
          )}

          {!loading && !fetchError && historyData.length > 0 && (
            <>
              <div style={{ padding: "10px", background: "#f0f8ff", borderRadius: "8px", marginBottom: "15px" }}>
                <small>✅ Found {historyData.length} booking(s)</small>
              </div>
              {historyData.map((item, index) => {
                const isAutoCompleted = checkIfCompleted(item.date, item.time);
                const displayStatus = isAutoCompleted
                  ? "Completed"
                  : (item.paymentStatus || "Upcoming");

                return (
                  <div key={item._id || index} className="history-list-item">
                    <div className="status-icon-area">
                      {displayStatus === "Completed" ? (
                        <MdOutlineMarkEmailRead className="icon-completed" />
                      ) : (
                        <FaRegEnvelope className="icon-upcoming" />
                      )}
                    </div>
                    <div className="status-details-area">
                      <span className="status-label">
                        <b>{displayStatus}:</b> {item.date}
                      </span>
                      <span className="time-label">
                        <b>Time:</b> {item.time}
                      </span>
                    </div>
                    <button
                      className="view-action-btn"
                      onClick={() => setSelectedBooking({ ...item, derivedStatus: displayStatus })}
                    >
                      <FaEye /> View
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <button className="back-icon-btn" onClick={onBack} title="Go Back">
          <HiArrowUturnLeft />
        </button>
      </div>

      {/* RECEIPT MODAL */}
      {selectedBooking && (() => {
        const displayName =
          selectedBooking.customerName ||
          selectedBooking.fullname ||
          selectedBooking.accountName ||
          "Guest User";

        const bundleKey = resolveBundleKey(selectedBooking.bundle);
        const bundleInfo = bundleKey ? BUNDLE_DETAILS[bundleKey] : null;

        return (
          <div className="receipt-overlay-fullscreen" onClick={() => setSelectedBooking(null)}>
            <div className="receipt-paper-box" onClick={(e) => e.stopPropagation()}>
              <div className="printable-receipt">
                <h1 className="receipt-name-block">{displayName}</h1>

                <div className="receipt-header-grid">
                  <div className="header-grid-left">
                    <p>Email: {selectedBooking.email || "—"}</p>
                    <p>Transaction Date: {selectedBooking.transactionDate || "—"}</p>
                  </div>
                  <div className="header-grid-right">
                    <p className="meta-schedule-heading">Scheduled Session</p>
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
                        <td><b>{bundleInfo?.label || selectedBooking.bundle || "N/A"}</b></td>
                        <td>
                          {bundleInfo ? (
                            <ul className="receipt-list">
                              {bundleInfo.features.map((f, i) => <li key={i}>{f}</li>)}
                              <li>3-5 pax</li>
                            </ul>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td className="text-right">₱{selectedBooking.amount || 0}.00</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="receipt-grand-total">
                    <span>Total:</span>
                    <span>₱{selectedBooking.amount || 0}.00</span>
                  </div>

                  <div className="receipt-payment-terms">
                    <h3>Payment Terms</h3>
                    <p>Payment Method: {selectedBooking.paymentMethod || selectedBooking.modeOfPayment || "GCash"}</p>
                    <p>Payment Type: {selectedBooking.paymentType || "—"}</p>
                    <p>Reference Number: {selectedBooking.referenceNumber || "—"}</p>
                    <p>GCash Number: {selectedBooking.gcashNumber || "—"}</p>
                    <p>Account Name: {selectedBooking.accountName || "—"}</p>
                    <p>
                      Payment Status:{" "}
                      <b>{selectedBooking.derivedStatus === "Completed" ? "COMPLETED" : "PAID"}</b>
                    </p>
                  </div>
                </div>

                <footer className="receipt-footer-msg">
                  <hr />
                  <center>
                    <p>Thank you for booking with us! Please arrive 10 minutes early.</p>
                    <p className="brand-signature">- Golden Hour Cafe • Studio -</p>
                  </center>
                </footer>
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
        );
      })()}
    </div>
  );
};

export default BookingHistory;