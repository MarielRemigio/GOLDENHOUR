import React, { useState, useEffect } from "react";
import "./analytics.css";

const API = "http://localhost:5000/api";

// ── Format a number to max 2 decimal places, trimming trailing zeros ──────────
const fmt = (val) => parseFloat(parseFloat(val || 0).toFixed(2));

export default function DataAnalytics() {
  const [topSelling,     setTopSelling]     = useState([]);
  const [inventoryLevel, setInventoryLevel] = useState([]);
  const [salesSummary,   setSalesSummary]   = useState({ orders: 0, revenue: 0, profit: 0 });
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const [ordersRes, inventoryRes] = await Promise.all([
          fetch(`${API}/orders`),
          fetch(`${API}/inventory`),
        ]);

        if (!ordersRes.ok)    throw new Error("Failed to fetch orders");
        if (!inventoryRes.ok) throw new Error("Failed to fetch inventory");

        const orders    = await ordersRes.json();
        const inventory = await inventoryRes.json();

        // ── TOP SELLING ───────────────────────────────────────────────────────
        const salesMap = {};
        orders.forEach(order => {
          (order.items || []).forEach(item => {
            if (!salesMap[item.name]) {
              salesMap[item.name] = { name: item.name, sold: 0, price: fmt(item.price) };
            }
            salesMap[item.name].sold += item.qty;
          });
        });

        const sortedTopSelling = Object.values(salesMap)
          .sort((a, b) => b.sold - a.sold)
          .slice(0, 10)
          .map((item, index) => ({
            id:      index + 1,
            name:    item.name,
            price:   fmt(item.price),
            sold:    item.sold,
            revenue: fmt(item.sold * item.price),
          }));

        setTopSelling(sortedTopSelling);

        // ── INVENTORY TABLE ───────────────────────────────────────────────────
        const formattedInventory = inventory.slice(0, 15).map((item, index) => ({
          id:     index + 1,
          name:   item.name,
          stock:  fmt(item.stock),
          unit:   item.unit,
          status: item.status,
        }));

        setInventoryLevel(formattedInventory);

        // ── SUMMARY CARDS ─────────────────────────────────────────────────────
        const totalRev = orders.reduce((sum, o) => sum + fmt(o.total), 0);
        setSalesSummary({
          orders:  orders.length,
          revenue: fmt(totalRev).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
          profit:  fmt(totalRev * 0.4).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return (
      <div className="studio-main" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--text-muted, #888)" }}>Loading analytics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="studio-main" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "crimson" }}>⚠️ {error} — make sure the server is running.</p>
      </div>
    );
  }

  return (
    <div className="studio-main">
      <div className="header-strip">
        <h1>DATA ANALYTICS</h1>
      </div>

      <div className="analytics-body">

        {/* ── SUMMARY CARDS ── */}
        <div className="summary-cards-container">
          <div className="summary-stat-card">
            <span className="card-label">REVENUE</span>
            <span className="card-value">₱{salesSummary.revenue}</span>
          </div>
          <div className="summary-stat-card">
            <span className="card-label">ORDERS</span>
            <span className="card-value">{salesSummary.orders}</span>
          </div>
          <div className="summary-stat-card">
            <span className="card-label">EST. NET PROFIT</span>
            <span className="card-value profit-text">₱{salesSummary.profit}</span>
          </div>
        </div>

        {/* ── TOP SELLING TABLE ── */}
        <div className="table-card">
          <div className="table-card-header">
            <h3>TOP SELLING PRODUCTS</h3>
          </div>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>#</th>
                <th>PRODUCT</th>
                <th>PRICE</th>
                <th>SOLD</th>
                <th>REVENUE</th>
              </tr>
            </thead>
            <tbody>
              {topSelling.length === 0 ? (
                <tr><td colSpan="5" className="no-data">No sales data yet.</td></tr>
              ) : (
                topSelling.map(item => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.name}</td>
                    <td>₱{item.price.toFixed(2)}</td>
                    <td className="sold-count">{item.sold}</td>
                    <td>₱{item.revenue.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── INVENTORY TABLE ── */}
        <div className="table-card">
          <div className="table-card-header">
            <h3>INVENTORY STATUS</h3>
          </div>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>#</th>
                <th>ITEM</th>
                <th>STOCK</th>
                <th>UNIT</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {inventoryLevel.length === 0 ? (
                <tr><td colSpan="5" className="no-data">No inventory data.</td></tr>
              ) : (
                inventoryLevel.map(item => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.name}</td>
                    <td>{item.stock.toFixed(2)}</td>
                    <td>{item.unit}</td>
                    <td>
                      <span className={`status-badge ${item.status === "Low Stock" ? "low" : "high"}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}