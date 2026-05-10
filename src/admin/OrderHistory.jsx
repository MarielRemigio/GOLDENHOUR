import React, { useState, useEffect, useCallback } from "react";

const API = "http://localhost:5000/api";

const fmt = (n) =>
  parseFloat(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 });

const fmtDate = (d) =>
  new Date(d).toLocaleString("en-PH", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

// ── Receipt Component (copied exactly from OrderTaking) ───────────────────────
function Receipt({ order, onClose, receiptRef }) {
  const { items: cart, total: subtotal, paymentMethod, cashReceived, refNo, change, date } = order;
  const dateStr = new Date(date).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return (
    <div style={{
      fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
      background: "#faf8f3",
      color: "#1a1a1a",
      padding: "28px 24px",
      maxWidth: 340,
      margin: "0 auto",
      position: "relative",
    }}>
      <div className="printable-receipt" ref={receiptRef}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 4 }}>
          <div style={{
            fontFamily: "'Courier Prime', 'Courier New', monospace",
            fontWeight: 700,
            fontSize: 17,
            letterSpacing: "2px",
            textTransform: "uppercase",
            marginBottom: 2,
          }}>
            GOLDEN HOUR CAFE + STUDIO
          </div>
          {/* Sun icon */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}>
            <div style={{
              width: 36, height: 36,
              borderRadius: "50%",
              background: "#2e2017",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="6" fill="#F0D49A" />
                <g stroke="#F0D49A" strokeWidth="1.5" strokeLinecap="round" opacity="0.7">
                  <line x1="14" y1="2"  x2="14" y2="5"  />
                  <line x1="14" y1="23" x2="14" y2="26" />
                  <line x1="2"  y1="14" x2="5"  y2="14" />
                  <line x1="23" y1="14" x2="26" y2="14" />
                  <line x1="5.5" y1="5.5" x2="7.5" y2="7.5" />
                  <line x1="20.5" y1="20.5" x2="22.5" y2="22.5" />
                  <line x1="5.5" y1="22.5" x2="7.5" y2="20.5" />
                  <line x1="20.5" y1="7.5" x2="22.5" y2="5.5" />
                </g>
              </svg>
            </div>
          </div>
          <div style={{ fontSize: 12, letterSpacing: "1px" }}>Official Receipt</div>
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "12px 0 10px" }} />

        {/* Payment info */}
        <div style={{ fontSize: 11.5, lineHeight: 1.9 }}>
          <div>
            <span>Payment Method: {paymentMethod}</span>
            {paymentMethod === "GCash" && refNo && (
              <span style={{ float: "right" }}>Reference No.: {refNo}</span>
            )}
            {paymentMethod === "Cash" && (
              <span style={{ float: "right" }}>Cash Order</span>
            )}
          </div>
          <div style={{ clear: "both" }} />
          <div style={{ textAlign: "center" }}>Date: {dateStr}</div>
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "10px 0" }} />

        {/* Items */}
        <div style={{ fontSize: 12, marginBottom: 4 }}>
          <div style={{ marginBottom: 8, fontSize: 11.5 }}>Items Ordered:</div>
          {cart.map(item => (
            <div key={item.name + item.qty} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 600 }}>{item.name}</span>
                <span>₱{parseFloat(item.price * item.qty).toFixed(2)}</span>
              </div>
              <div style={{ fontSize: 11, color: "#444", paddingLeft: 4 }}>
                Qty: {item.qty}
              </div>
            </div>
          ))}
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "10px 0" }} />

        {/* Totals */}
        <div style={{ fontSize: 12.5 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span>Subtotal: ₱{parseFloat(subtotal).toFixed(2)}</span>
          </div>
          <div style={{
            display: "flex", justifyContent: "space-between",
            fontWeight: 700, fontSize: 14,
          }}>
            <span>Total: ₱{parseFloat(subtotal).toFixed(2)}</span>
          </div>
          {paymentMethod === "Cash" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 12 }}>
                <span>Cash Received:</span>
                <span>₱{parseFloat(cashReceived).toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                <span>Change:</span>
                <span>₱{parseFloat(change).toFixed(2)}</span>
              </div>
            </>
          )}
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "12px 0" }} />

        {/* Payment status */}
        <div style={{ textAlign: "center", fontSize: 12, lineHeight: 1.9 }}>
          <div style={{ fontWeight: 600 }}>
            Payment Status: PAID via {paymentMethod}
          </div>
          <div style={{ borderTop: "1px dashed #bbb", margin: "8px 0" }} />
          <div>Thank you for visiting</div>
          <div style={{ fontWeight: 600 }}>Golden Hour Cafe + Studio</div>
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "12px 0" }} />

        {/* WiFi notice */}
        <div style={{ fontSize: 11, textAlign: "center", marginBottom: 10 }}>
          <span style={{ fontWeight: 700 }}>Free Wi-Fi Available</span>
          {" – Scan the QR Code at the Counter"}
        </div>

        {/* Dashed line */}
        <div style={{ borderTop: "1.5px dashed #999", margin: "10px 0 12px" }} />

        {/* Follow us */}
        <div style={{ fontSize: 11 }}>
          <div style={{ fontWeight: 700, marginBottom: 6, letterSpacing: "0.5px" }}>FOLLOW US:</div>
          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            {/* Instagram */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" strokeWidth="1.8">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="1" fill="#1a1a1a" stroke="none"/>
              </svg>
              <span>Golden Hour Cafe · Studio</span>
            </div>
            {/* Facebook */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#1a1a1a">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
              </svg>
              <span>Golden Hour Cafe · Studio</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons — hidden on print */}
      <div className="receipt-actions no-print" style={{
        display: "flex", gap: 10, justifyContent: "center", marginTop: 24,
      }}>
        <button
          onClick={() => {
            const content = receiptRef.current;
            if (!content) { window.print(); return; }
            const printWindow = window.open("", "_blank", "width=420,height=700");
            printWindow.document.write(`
              <!DOCTYPE html>
              <html>
                <head>
                  <title>Receipt – Golden Hour Cafe + Studio</title>
                  <style>
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    html, body {
                      font-family: 'Courier Prime', 'Courier New', Courier, monospace;
                      background: #fff;
                      color: #1a1a1a;
                      width: 80mm;
                      max-width: 80mm;
                    }
                    body { padding: 8mm 6mm; }
                    @page { size: 80mm auto; margin: 0; }
                    @media print {
                      html, body { width: 80mm; max-width: 80mm; }
                    }
                  </style>
                </head>
                <body>${content.innerHTML}</body>
              </html>
            `);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => { printWindow.print(); printWindow.close(); }, 400);
          }}
          style={{
            background: "#f0e8d8",
            border: "1px solid #c8b89a",
            padding: "9px 20px",
            borderRadius: 20,
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 500,
            fontSize: 13,
            color: "#3b2310",
            cursor: "pointer",
          }}
        >🖨 Print</button>
        <button
          onClick={onClose}
          style={{
            background: "#2e2017",
            color: "#F0D49A",
            border: "none",
            padding: "9px 20px",
            borderRadius: 20,
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 500,
            fontSize: 13,
            cursor: "pointer",
          }}
        >✕ Close</button>
      </div>
    </div>
  );
}

export default function OrderHistory() {
  const [orders,      setOrders]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);
  const [search,      setSearch]      = useState("");
  const [filterPay,   setFilterPay]   = useState("All");
  const [expanded,    setExpanded]    = useState(null);
  const [dateFrom,    setDateFrom]    = useState("");
  const [dateTo,      setDateTo]      = useState("");
  const [showReceipt, setShowReceipt] = useState(null);
  const receiptRef    = React.useRef(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API}/orders`);
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  // ── View Receipt ──
  const viewReceipt = useCallback((order) => {
    setShowReceipt(order);
  }, []);

  const closeReceipt = () => {
    setShowReceipt(null);
  };

  // ── Filter ──
  const filtered = orders.filter(o => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (o.items || []).some(i => i.name.toLowerCase().includes(q)) ||
      (o.refNo || "").toLowerCase().includes(q) ||
      (o.paymentMethod || "").toLowerCase().includes(q);

    const matchPay =
      filterPay === "All" || o.paymentMethod === filterPay;

    const oDate = new Date(o.date);
    const matchFrom = !dateFrom || oDate >= new Date(dateFrom);
    const matchTo   = !dateTo   || oDate <= new Date(dateTo + "T23:59:59");

    return matchSearch && matchPay && matchFrom && matchTo;
  });

  const totalRevenue = filtered.reduce((s, o) => s + (o.total || 0), 0);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", padding: "0 0 40px 0" }}>

      {/* ── Header ── */}
      <div style={{
        background: " #2e2017",
        padding: "24px 32px",
        borderRadius: 1,
        marginBottom: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 12,
      }}>
        <div>
          <h1 style={{ color: "#F0D49A", fontFamily: "'Playfair Display', serif", fontSize: 24, margin: 0 }}>
            Order History
          </h1>
          <p style={{ color: "rgba(240,212,154,0.6)", fontSize: 13, margin: "4px 0 0" }}>
            All completed cafe orders from the database
          </p>
        </div>
        <button
          onClick={loadOrders}
          style={{
            background: "rgba(240,212,154,0.15)",
            border: "1px solid rgba(240,212,154,0.3)",
            color: "#F0D49A",
            padding: "8px 18px",
            borderRadius: 20,
            cursor: "pointer",
            fontSize: 13,
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* ── Summary strip ── */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        {[
          { label: "Total Orders",   value: filtered.length },
          { label: "Total Revenue",  value: `₱${fmt(totalRevenue)}` },
          { label: "Est. Profit",    value: `₱${fmt(totalRevenue * 0.4)}` },
        ].map(card => (
          <div key={card.label} style={{
            flex: "1 1 160px",
            background: "#fff",
            borderRadius: 12,
            padding: "16px 20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
            border: "1px solid #e8ddd0",
          }}>
            <div style={{ fontSize: 11, color: "#a08060", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>
              {card.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#3b2310", marginTop: 4 }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters (unchanged) ── */}
      <div style={{
        background: "#fff",
        borderRadius: 12,
        padding: "16px 20px",
        marginBottom: 20,
        display: "flex",
        gap: 12,
        flexWrap: "wrap",
        alignItems: "center",
        boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        border: "1px solid #e8ddd0",
      }}>
        <input
          type="text"
          placeholder="🔍 Search product, ref#, payment…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            flex: "1 1 200px",
            padding: "9px 14px",
            borderRadius: 8,
            border: "1px solid #d6c9b8",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 13,
            outline: "none",
          }}
        />
        <select
          value={filterPay}
          onChange={e => setFilterPay(e.target.value)}
          style={{
            padding: "9px 14px",
            borderRadius: 8,
            border: "1px solid #d6c9b8",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 13,
            background: "#fff",
            cursor: "pointer",
          }}
        >
          <option value="All">All Payments</option>
          <option value="Cash">Cash</option>
          <option value="GCash">GCash</option>
        </select>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 12, color: "#7a6050" }}>From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d6c9b8", fontFamily: "'DM Sans', sans-serif", fontSize: 13 }} />
          <label style={{ fontSize: 12, color: "#7a6050" }}>To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d6c9b8", fontFamily: "'DM Sans', sans-serif", fontSize: 13 }} />
          {(dateFrom || dateTo || search || filterPay !== "All") && (
            <button onClick={() => { setSearch(""); setFilterPay("All"); setDateFrom(""); setDateTo(""); }} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #d6c9b8", background: "#fdf6ec", cursor: "pointer", fontSize: 12, color: "#7a6050", fontFamily: "'DM Sans', sans-serif" }}>✕ Clear</button>
          )}
        </div>
      </div>

      {/* ── Table (unchanged layout, just added receipt button) ── */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "#a08060" }}>Loading orders…</div>
      ) : error ? (
        <div style={{ textAlign: "center", padding: 60, color: "crimson" }}>⚠️ {error} — make sure the server is running.</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "#a08060", background: "#fff", borderRadius: 12, border: "1px solid #e8ddd0" }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🧾</div>
          <div style={{ fontWeight: 600 }}>No orders found</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>{orders.length === 0 ? "Complete an order first to see history here." : "Try adjusting your filters."}</div>
        </div>
      ) : (
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #e8ddd0", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 110px 120px 110px 80px 110px", padding: "12px 20px", background: "#f7f0e6", borderBottom: "1px solid #e8ddd0", fontSize: 11, fontWeight: 700, color: "#7a6050", letterSpacing: "0.8px", textTransform: "uppercase" }}>
            <span>#</span><span>Items</span><span>Payment</span><span>Total</span><span>Cash / Ref</span><span></span><span>Date</span>
          </div>
          {filtered.map((order, idx) => {
            const isOpen = expanded === order._id;
            return (
              <div key={order._id} style={{ borderBottom: "1px solid #f0e8dc" }}>
                <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 110px 120px 110px 80px 110px", padding: "14px 20px", alignItems: "center", background: isOpen ? "#fdf6ec" : idx % 2 === 0 ? "#fff" : "#fdf9f5" }}>
                  <span style={{ color: "#a08060", fontSize: 13 }}>{idx + 1}</span>
                  <span onClick={() => setExpanded(isOpen ? null : order._id)} style={{ fontSize: 13, color: "#3b2310", fontWeight: 500, cursor: "pointer" }}>
                    {(order.items || []).map(i => `${i.name} ×${i.qty}`).join(", ") || "—"}
                  </span>
                  <span style={{ background: order.paymentMethod === "GCash" ? "#e8f4ff" : "#f0f7ee", color: order.paymentMethod === "GCash" ? "#1a6fbf" : "#2d7a3a",marginRight:"40px", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,textAlign:"center" }}>
                    {order.paymentMethod || "—"}
                  </span>
                  <span style={{ fontWeight: 700, color: "#3b2310", fontSize: 14 }}>₱{fmt(order.total)}</span>
                  <span style={{ fontSize: 12, color: "#7a6050" }}>{order.paymentMethod === "Cash" ? `₱${fmt(order.cashReceived)}` : order.refNo || "—"}</span>
                  <button onClick={() => viewReceipt(order)} style={{ background: "#F0D49A", color: "#3b2310", border: "none", padding: "6px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", boxShadow: "0 1px 3px rgba(240,212,154,0.3)",marginRight:"20px" }}>Receipt</button>
                  <span style={{ fontSize: 12, color: "#7a6050" }}>{fmtDate(order.date)}</span>
                </div>
                {isOpen && (
                  <div style={{ padding: "16px 28px 20px", background: "#fdf6ec", borderTop: "1px solid #f0e8dc" }}>
                    {/* Expanded details unchanged */}
                    <div style={{ display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "#a08060", marginBottom: 10 }}>Order Detail</div>
                    <div style={{ background: "#fff", borderRadius: 8, border: "1px solid #e8ddd0", overflow: "hidden", marginBottom: 12 }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead><tr style={{ background: "#f7f0e6" }}><th style={{ padding: "8px 14px", textAlign: "left", color: "#7a6050", fontWeight: 600, fontSize: 11 }}>ITEM</th><th style={{ padding: "8px 14px", textAlign: "right", color: "#7a6050", fontWeight: 600, fontSize: 11 }}>QTY</th><th style={{ padding: "8px 14px", textAlign: "right", color: "#7a6050", fontWeight: 600, fontSize: 11 }}>PRICE</th><th style={{ padding: "8px 14px", textAlign: "right", color: "#7a6050", fontWeight: 600, fontSize: 11 }}>SUBTOTAL</th></tr></thead>
                        <tbody>{(order.items || []).map((item, i) => (<tr key={i} style={{ borderTop: "1px solid #f0e8dc" }}><td style={{ padding: "8px 14px", color: "#3b2310", fontWeight: 500 }}>{item.name}</td><td style={{ padding: "8px 14px", textAlign: "right", color: "#5a4030" }}>×{item.qty}</td><td style={{ padding: "8px 14px", textAlign: "right", color: "#5a4030" }}>₱{fmt(item.price)}</td><td style={{ padding: "8px 14px", textAlign: "right", fontWeight: 600, color: "#3b2310" }}>₱{fmt(item.price * item.qty)}</td></tr>))}</tbody>
                      </table>
                    </div>
                    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 13, color: "#5a4030" }}>
                      <div><strong>Total:</strong> ₱{fmt(order.total)}</div>
                      <div><strong>Payment:</strong> {order.paymentMethod}</div>
                      {order.paymentMethod === "Cash" && (<><div><strong>Cash Received:</strong> ₱{fmt(order.cashReceived)}</div><div><strong>Change:</strong> ₱{fmt(order.change)}</div></>)}
                      {order.paymentMethod === "GCash" && order.refNo && <div><strong>Ref #:</strong> {order.refNo}</div>}
                      <div><strong>Order ID:</strong> <span style={{ fontFamily: "monospace", fontSize: 11 }}>{order._id}</span></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Receipt Modal (Exact same layout as OrderTaking) ── */}
      {showReceipt && (
        <>
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }} onClick={closeReceipt} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", background: "#faf8f3", width: "90vw", maxWidth: 400, maxHeight: "90vh", borderRadius: 12, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", zIndex: 10000, overflow: "hidden" }}>
            <Receipt order={showReceipt} onClose={closeReceipt} receiptRef={receiptRef} />
          </div>
        </>
      )}
    </div>
  );
}