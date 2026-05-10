import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./dataanalytics.css";
import { FaHome, FaClipboardList, FaChartLine, FaBoxes, FaHistory } from "react-icons/fa";
import logo from "C:/Users/marielrmg/OneDrive/Desktop/GoldenHour/src/admin/logo.jpg";

export default function DataAnalytics() {
  const navigate = useNavigate();
  const location = useLocation();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRealData = async () => {
      try {
        setLoading(true);
        await fetch("http://localhost:5000/api/auto-complete", { method: "POST" });
        const res = await fetch("http://localhost:5000/api/all-bookings");
        const data = await res.json();
        if (Array.isArray(data)) {
          // Filter ghost rows AND deduplicate by date+time+email (matches StudioDashboard logic)
          const seen = new Set();
          const clean = data.filter((b) => {
            if (!b.customerName?.trim()) return false;
            if (!b.email?.trim())        return false;
            if (!b.date?.trim())         return false;
            if (!b.time?.trim())         return false;

            const key = `${b.date}__${b.time}__${b.email.toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setBookings(clean);
        }
      } catch (err) {
        console.error("Error fetching data for analytics:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRealData();
  }, []);

  /* ================= CALCULATIONS ================= */

  const bundleCounts = bookings.reduce((acc, curr) => {
    if (curr.paymentStatus === "Completed") {
      acc[curr.bundle] = (acc[curr.bundle] || 0) + 1;
    }
    return acc;
  }, {});

  const topBundles = Object.keys(bundleCounts)
    .map((name, index) => ({
      id: index + 1,
      name,
      sold: bundleCounts[name],
    }))
    .sort((a, b) => b.sold - a.sold);

  const timeCounts = bookings.reduce((acc, curr) => {
    if (!curr.time) return acc;
    acc[curr.time] = (acc[curr.time] || 0) + 1;
    return acc;
  }, {});

  const peakTimes = Object.keys(timeCounts)
    .map((slot) => ({ slot, bookings: timeCounts[slot] }))
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 5);

  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === "Completed")
    .reduce((sum, curr) => sum + (Number(curr.amount) || 0), 0);

  const totalOrders = bookings.filter((b) => b.paymentStatus === "Completed").length;
  const estimatedCost = totalOrders * 100;
  const netProfit = totalRevenue - estimatedCost;

  return (
    <div className="studio-layout">

      {/* ── MAIN: flex column, fixed height, inner body scrolls ── */}
      <main className="studio-main">
        <div className="header-strip">
          <h1>DATA ANALYTICS</h1>
        </div>

        {loading ? (
          <div className="analytics-loading">Calculating Real-time Data...</div>
        ) : (
          /* analytics-body gets overflow-y: auto in dataanalytics.css */
          <div className="analytics-body">

            <div className="table-card">
              <div className="table-card-header"><h3>Top Selling Bundle</h3></div>
              <table className="analytics-table">
                <thead><tr><th>ID</th><th>Bundle</th><th>Units Sold</th></tr></thead>
                <tbody>
                  {topBundles.length > 0 ? topBundles.map((b) => (
                    <tr key={b.id}><td>{b.id}</td><td>{b.name}</td><td>{b.sold}</td></tr>
                  )) : (
                    <tr><td colSpan="3" className="no-data">No completed bookings yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-card">
              <div className="table-card-header"><h3>Peak Time</h3></div>
              <table className="analytics-table">
                <thead><tr><th>Rank</th><th>Time Slot</th><th>Total Bookings</th></tr></thead>
                <tbody>
                  {peakTimes.length > 0 ? peakTimes.map((p, i) => (
                    <tr key={i}><td>{i + 1}</td><td>{p.slot}</td><td>{p.bookings}</td></tr>
                  )) : (
                    <tr><td colSpan="3" className="no-data">No booking time data yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-card">
              <div className="table-card-header"><h3>Sales Summary</h3></div>
              <table className="analytics-table">
                <thead><tr><th>Total Orders</th><th>Revenue</th><th>Net Profit</th></tr></thead>
                <tbody>
                  <tr>
                    <td>{totalOrders}</td>
                    <td>₱{totalRevenue.toLocaleString()}</td>
                    <td className="profit-text">₱{netProfit.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}