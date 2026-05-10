import React, { useState, useEffect, useCallback, useRef } from "react";
import { FaMinus, FaPlus, FaTrash } from "react-icons/fa";
import "./ordertakings.css";

const API = "http://localhost:5000/api";

// ── Payment validation ─────────────────────────────────────────────────────────
const MAX_CART_ITEMS = 50;        // sanity cap on unique line items
const GCASH_REF_REGEX = /^\d{13}$/; // GCash reference numbers are exactly 13 digits

function validatePayment({ cart, paymentMethod, cashReceived, refNo, subtotal }) {
  if (cart.length === 0)
    return "Your cart is empty. Add items to proceed.";

  if (cart.length > MAX_CART_ITEMS)
    return `Cart exceeds the maximum of ${MAX_CART_ITEMS} item types. Please split the order.`;

  for (const item of cart) {
    if (!item.qty || item.qty < 1)
      return `"${item.name}" has an invalid quantity.`;
    if (item.qty > 999)
      return `"${item.name}" quantity is too high (max 999 per item).`;
    if (isNaN(parseFloat(item.price)) || parseFloat(item.price) <= 0)
      return `"${item.name}" has an invalid price.`;
  }

  if (subtotal <= 0)
    return "Order total must be greater than zero.";

  if (!["Cash", "GCash"].includes(paymentMethod))
    return "Please select a valid payment method.";

  if (paymentMethod === "Cash") {
    const cash = parseFloat(cashReceived);
    if (cashReceived === "" || cashReceived === null || cashReceived === undefined)
      return "Please enter the cash received amount.";
    if (isNaN(cash))
      return "Cash received must be a valid number.";
    if (cash <= 0)
      return "Cash received must be greater than zero.";
    if (cash < subtotal)
      return `Insufficient cash. Need at least ₱${subtotal.toFixed(2)}.`;
    if (cash > 1_000_000)
      return "Cash received amount seems unrealistically large. Please verify.";
  }

  if (paymentMethod === "GCash") {
    const ref = refNo.trim();
    if (!ref)
      return "Please enter the GCash reference number.";
    if (ref.length < 4)
      return "Reference number seems too short (minimum 4 characters).";
    if (ref.length > 30)
      return "Reference number is too long (maximum 30 characters).";
    if (!/^[a-zA-Z0-9\-]+$/.test(ref))
      return "Reference number may only contain letters, numbers, and hyphens.";
  }

  return null;
}

// ── Category config ────────────────────────────────────────────────────────────
const CATEGORIES = ["DRINKS", "BITES"];
const SUB_CATS   = ["HOT", "COLD", "Quenchers"];

// ── Sun logo SVG ──────────────────────────────────────────────────────────────
const SunLogo = () => (
  <div className="gh-sun-mark" aria-hidden="true">
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="7" fill="#F0D49A" />
      <g stroke="#F0D49A" strokeWidth="1.5" strokeLinecap="round" opacity="0.55">
        <line x1="14" y1="1"  x2="14" y2="4"  />
        <line x1="14" y1="24" x2="14" y2="27" />
        <line x1="1"  y1="14" x2="4"  y2="14" />
        <line x1="24" y1="14" x2="27" y2="14" />
        <line x1="4.93"  y1="4.93"  x2="7.05" y2="7.05"  />
        <line x1="20.95" y1="20.95" x2="23.07" y2="23.07" />
        <line x1="4.93"  y1="23.07" x2="7.05"  y2="20.95" />
        <line x1="20.95" y1="7.05"  x2="23.07" y2="4.93"  />
      </g>
    </svg>
  </div>
);

// ── calcStatus helper ─────────────────────────────────────────────────────────
const calcStatus = s => {
  const v = parseFloat(s);
  return isNaN(v) || v <= 1 ? "Low Stock" : v >= 10 ? "High Stock" : "Normal Stock";
};

// ── Receipt Component ─────────────────────────────────────────────────────────
function Receipt({ cart, subtotal, paymentMethod, cashReceived, refNo, change, dateStr, onPrint, onNewOrder, receiptRef }) {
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
          <div key={item.id} style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontWeight: 600 }}>{item.name}</span>
              <span>₱{(item.price * item.qty).toFixed(2)}</span>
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
          <span>Subtotal: ₱{subtotal.toFixed(2)}</span>
        </div>
        <div style={{
          display: "flex", justifyContent: "space-between",
          fontWeight: 700, fontSize: 14,
        }}>
          <span>Total: ₱{subtotal.toFixed(2)}</span>
        </div>
        {paymentMethod === "Cash" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 12 }}>
              <span>Cash Received:</span>
              <span>₱{parseFloat(cashReceived).toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span>Change:</span>
              <span>₱{change.toFixed(2)}</span>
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

      </div>{/* end .printable-receipt */}

      {/* Action buttons — hidden on print */}
      <div className="receipt-actions no-print" style={{
        display: "flex", gap: 10, justifyContent: "center", marginTop: 24,
      }}>
        <button
          onClick={onPrint}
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
          onClick={onNewOrder}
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
        >✅ New Order</button>
      </div>
    </div>
  );
}

// ── Confirm Dialog ─────────────────────────────────────────────────────────────
function ConfirmDialog({ cart, subtotal, paymentMethod, cashReceived, refNo, change, onConfirm, onCancel, processing }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.55)",
      zIndex: 3000,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }}>
      <div style={{
        background: "#fff",
        borderRadius: 16,
        maxWidth: 380,
        width: "100%",
        padding: "28px 24px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        {/* Icon */}
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <div style={{
            width: 56, height: 56,
            borderRadius: "50%",
            background: "#fdf6ec",
            border: "2px solid #e8c97a",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontSize: 26,
          }}>🧾</div>
        </div>

        <div style={{ textAlign: "center", marginBottom: 4 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>Confirm Payment</div>
          <div style={{ fontSize: 13, color: "#7a6050", marginTop: 4 }}>
            Are you sure you want to complete this order?
          </div>
        </div>

        {/* Order summary */}
        <div style={{
          background: "#fdf9f5",
          border: "1px solid #e8ddd0",
          borderRadius: 10,
          padding: "14px 16px",
          margin: "16px 0",
          fontSize: 13,
        }}>
          <div style={{ fontWeight: 600, color: "#3b2310", marginBottom: 8, fontSize: 11, letterSpacing: "1px", textTransform: "uppercase" }}>
            Order Summary
          </div>
          {cart.map(item => (
            <div key={item.id} style={{
              display: "flex", justifyContent: "space-between",
              marginBottom: 4, color: "#5a4030",
            }}>
              <span>{item.name} ×{item.qty}</span>
              <span>₱{(item.price * item.qty).toFixed(2)}</span>
            </div>
          ))}
          <div style={{ borderTop: "1px dashed #d6c9b8", marginTop: 8, paddingTop: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "#1a1a1a", fontSize: 14 }}>
              <span>Total</span>
              <span>₱{subtotal.toFixed(2)}</span>
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#7a6050" }}>
              <span style={{
                background: paymentMethod === "GCash" ? "#e8f4ff" : "#f0f7ee",
                color: paymentMethod === "GCash" ? "#1a6fbf" : "#2d7a3a",
                padding: "2px 10px", borderRadius: 20, fontWeight: 600,
              }}>
                {paymentMethod}
              </span>
              {paymentMethod === "Cash" && cashReceived && (
                <span style={{ marginLeft: 8 }}>
                  · Cash ₱{parseFloat(cashReceived).toFixed(2)} · Change ₱{change.toFixed(2)}
                </span>
              )}
              {paymentMethod === "GCash" && refNo && (
                <span style={{ marginLeft: 8 }}>· Ref# {refNo}</span>
              )}
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={onCancel}
            disabled={processing}
            style={{
              flex: 1,
              padding: "11px 0",
              borderRadius: 10,
              border: "1px solid #d6c9b8",
              background: "#fff",
              color: "#5a4030",
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 500,
              fontSize: 14,
              cursor: "pointer",
            }}
          >Cancel</button>
          <button
            onClick={onConfirm}
            disabled={processing}
            style={{
              flex: 1,
              padding: "11px 0",
              borderRadius: 10,
              border: "none",
              background: processing ? "#9a8060" : "#2e2017",
              color: "#F0D49A",
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 600,
              fontSize: 14,
              cursor: processing ? "not-allowed" : "pointer",
              transition: "background 0.2s",
            }}
          >
            {processing ? "Processing…" : "Yes, Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── General-purpose Action Confirm Dialog ─────────────────────────────────────
function ActionConfirmDialog({ icon, title, message, detail, confirmLabel, confirmStyle, onConfirm, onCancel }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.50)",
      zIndex: 3500,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }}>
      <div style={{
        background: "#fff",
        borderRadius: 16,
        maxWidth: 380,
        width: "100%",
        padding: "28px 24px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        {/* Icon */}
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <div style={{
            width: 56, height: 56,
            borderRadius: "50%",
            background: "#fdf6ec",
            border: "2px solid #e8c97a",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontSize: 26,
          }}>{icon}</div>
        </div>

        {/* Title & message */}
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a", marginBottom: 6 }}>{title}</div>
          <div style={{ fontSize: 13, color: "#7a6050", lineHeight: 1.5 }}>{message}</div>
          {detail && (
            <div style={{
              marginTop: 12, padding: "10px 14px",
              background: "#fdf9f5", border: "1px solid #e8ddd0",
              borderRadius: 8, fontSize: 12, color: "#5a4030", textAlign: "left",
            }}>{detail}</div>
          )}
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={onCancel}
            style={{
              flex: 1, padding: "11px 0", borderRadius: 10,
              border: "1px solid #d6c9b8", background: "#fff",
              color: "#5a4030", fontFamily: "'DM Sans', sans-serif",
              fontWeight: 500, fontSize: 14, cursor: "pointer",
            }}
          >Cancel</button>
          <button
            onClick={onConfirm}
            style={{
              flex: 1, padding: "11px 0", borderRadius: 10,
              border: "none",
              background: confirmStyle === "danger" ? "#c0392b" : "#2e2017",
              color: confirmStyle === "danger" ? "#fff" : "#F0D49A",
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 600, fontSize: 14, cursor: "pointer",
            }}
          >{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────
export default function OrderTakings() {
  // View
  const [view,           setView]           = useState("MENU");
  const [activeCategory, setActiveCategory] = useState("DRINKS");
  const [activeSub,      setActiveSub]      = useState("HOT");

  // Data (loaded from DB)
  const [products,  setProducts]  = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading,   setLoading]   = useState(true);

  // Order
  const [quantities, setQuantities] = useState({});
  const [cart,       setCart]       = useState([]);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [cashReceived,  setCashReceived]  = useState("");
  const [refNo,         setRefNo]         = useState("");
  const [showReceipt,   setShowReceipt]   = useState(false);

  // Confirm dialog
  const [showConfirm,   setShowConfirm]   = useState(false);
  // Generic confirm dialog for remove / new order actions
  const [confirmAction, setConfirmAction] = useState(null);
  // Cart item selection
  const [selectedCartIds, setSelectedCartIds] = useState([]);

  // Receipt ref for printing
  const receiptRef = useRef(null);

  const handlePrintReceipt = () => {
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
            body {
              padding: 8mm 6mm;
            }
            table { width: 100%; border-collapse: collapse; }
            ul { padding-left: 16px; }
            @page {
              size: 80mm auto;
              margin: 0;
            }
            @media print {
              html, body {
                width: 80mm;
                max-width: 80mm;
              }
            }
          </style>
        </head>
        <body>${content.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 400);
  };

  // UI
  const [toast,       setToast]       = useState(null);
  const [processing,  setProcessing]  = useState(false);

  // ── Load from DB ──────────────────────────────────────────────────────────────
  const loadProducts = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/products`);
      if (!res.ok) throw new Error("Failed to load products");
      const data = await res.json();
      setProducts(data);
      localStorage.setItem("products", JSON.stringify(data));
    } catch { /* silent */ }
  }, []);

  const loadInventory = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/inventory`);
      if (!res.ok) throw new Error("Failed to load inventory");
      const data = await res.json();
      setInventory(data);
      localStorage.setItem("inventory", JSON.stringify(data));
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    Promise.all([loadProducts(), loadInventory()]).finally(() => setLoading(false));

    const onInvUpdate = () => loadInventory();
    const onPrdUpdate = () => loadProducts();
    window.addEventListener("inventory-updated", onInvUpdate);
    window.addEventListener("products-updated",  onPrdUpdate);
    return () => {
      window.removeEventListener("inventory-updated", onInvUpdate);
      window.removeEventListener("products-updated",  onPrdUpdate);
    };
  }, [loadProducts, loadInventory]);

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const showToast = (msg, type = "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Derived ───────────────────────────────────────────────────────────────────
  const subtotal  = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const change    = parseFloat(cashReceived || 0) - subtotal;
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);

  const visibleProducts = products.filter(p =>
    activeCategory === "DRINKS"
      ? p.category === "DRINKS" && p.sub === activeSub
      : p.category === "BITES"
  );

  const stockFor     = (inventoryId) => {
    const inv = inventory.find(i => i.id === inventoryId);
    return inv ? parseFloat(inv.stock) : 0;
  };
  const isLowStock   = (product) =>
    (product.recipe || []).some(r => stockFor(r.inventoryId) <= 1);
  const isOutOfStock = (product) =>
    (product.recipe || []).some(r => {
      const inv = inventory.find(i => i.id === r.inventoryId);
      return inv ? parseFloat(inv.stock) < r.amount : false;
    });

  // ── Menu qty stepper ──────────────────────────────────────────────────────────
  const MAX_QTY_PER_ITEM = 99;

  const changeQty = (id, delta) =>
    setQuantities(prev => ({
      ...prev,
      [id]: Math.min(MAX_QTY_PER_ITEM, Math.max(0, (prev[id] || 0) + delta)),
    }));

  // ── Add to cart ───────────────────────────────────────────────────────────────
  const addToCart = (product) => {
    const qty = quantities[product.id] || 0;
    if (qty === 0) { showToast("Select a quantity first."); return; }
    if (qty > MAX_QTY_PER_ITEM) { showToast(`Maximum ${MAX_QTY_PER_ITEM} units per item.`); return; }
    if (!product.name || !product.price || isNaN(parseFloat(product.price))) {
      showToast("This product has invalid data and cannot be added."); return;
    }

    const existingCartItem = cart.find(c => c.id === product.id);
    const newTotalQty = (existingCartItem ? existingCartItem.qty : 0) + qty;
    if (newTotalQty > MAX_QTY_PER_ITEM) {
      showToast(`Cannot exceed ${MAX_QTY_PER_ITEM} of the same item in the cart.`); return;
    }

    const uniqueLineItems = cart.filter(c => c.id !== product.id).length + 1;
    if (!existingCartItem && uniqueLineItems > MAX_CART_ITEMS) {
      showToast(`Cart is full (max ${MAX_CART_ITEMS} different items).`); return;
    }

    for (const r of (product.recipe || [])) {
      const invItem  = inventory.find(i => i.id === r.inventoryId);
      if (!invItem) { showToast(`Ingredient "${r.name}" not found in inventory.`); return; }
      const cartEntry   = cart.find(c => c.id === product.id);
      const alreadyQty  = cartEntry ? cartEntry.qty : 0;
      const totalNeeded = (alreadyQty + qty) * r.amount;
      if (parseFloat(invItem.stock) < totalNeeded) {
        showToast(
          `Not enough ${r.name}. ` +
          `Need ${totalNeeded}${invItem.unit}, have ${invItem.stock}${invItem.unit}.`
        );
        return;
      }
    }

    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      return existing
        ? prev.map(i => i.id === product.id ? { ...i, qty: i.qty + qty } : i)
        : [...prev, { ...product, qty }];
    });
    setQuantities(prev => ({ ...prev, [product.id]: 0 }));
    showToast(`${product.name} ×${qty} added to cart!`, "success");
  };

  // ── Cart qty controls ─────────────────────────────────────────────────────────
  const updateCartQty = (id, delta) => {
    setCart(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const newQty = Math.max(1, item.qty + delta);
        if (delta > 0) {
          if (newQty > MAX_QTY_PER_ITEM) {
            showToast(`Maximum ${MAX_QTY_PER_ITEM} units per item.`);
            return item;
          }
          for (const r of (item.recipe || [])) {
            const inv = inventory.find(i => i.id === r.inventoryId);
            if (inv && parseFloat(inv.stock) < newQty * r.amount) {
              showToast(`Not enough ${r.name} in stock.`);
              return item;
            }
          }
        }
        return { ...item, qty: newQty };
      })
    );
  };

  const removeFromCart = (item) => {
    setConfirmAction({
      icon:         "🗑️",
      title:        "Remove Item?",
      message:      `Remove "${item.name}" from your cart?`,
      detail:       `Qty: ${item.qty} · Subtotal: ₱${(item.price * item.qty).toFixed(2)}`,
      confirmLabel: "Yes, Remove",
      confirmStyle: "danger",
      onConfirm:    () => { setConfirmAction(null); setCart(prev => prev.filter(i => i.id !== item.id)); setSelectedCartIds(prev => prev.filter(id => id !== item.id)); },
    });
  };

  // ── Cart selection helpers ─────────────────────────────────────────────────────
  const toggleSelectCartItem = (id) =>
    setSelectedCartIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );

  const allSelected = cart.length > 0 && selectedCartIds.length === cart.length;

  const toggleSelectAll = () =>
    setSelectedCartIds(allSelected ? [] : cart.map(i => i.id));

  const deleteSelected = () => {
    if (selectedCartIds.length === 0) return;
    const names = cart
      .filter(i => selectedCartIds.includes(i.id))
      .map(i => i.name)
      .join(", ");
    setConfirmAction({
      icon:         "🗑️",
      title:        `Remove ${selectedCartIds.length} Item${selectedCartIds.length > 1 ? "s" : ""}?`,
      message:      `Are you sure you want to remove the selected item${selectedCartIds.length > 1 ? "s" : ""} from your cart?`,
      detail:       names,
      confirmLabel: "Yes, Remove",
      confirmStyle: "danger",
      onConfirm:    () => {
        setCart(prev => prev.filter(i => !selectedCartIds.includes(i.id)));
        setSelectedCartIds([]);
        setConfirmAction(null);
      },
    });
  };
  const handleAttemptPayment = () => {
    const err = validatePayment({ cart, paymentMethod, cashReceived, refNo, subtotal });
    if (err) { showToast(err); return; }
    setShowConfirm(true);
  };

  // ── Confirmed: deduct stock in DB → save order in DB ─────────────────────────
  const handleConfirmPayment = async () => {
    // Final stock check
    for (const cartItem of cart) {
      for (const r of (cartItem.recipe || [])) {
        const inv = inventory.find(i => i.id === r.inventoryId);
        if (!inv) { showToast(`Missing inventory: ${r.name}`); setShowConfirm(false); return; }
        if (parseFloat(inv.stock) < cartItem.qty * r.amount) {
          showToast(`Insufficient stock: ${r.name}`);
          setShowConfirm(false);
          return;
        }
      }
    }

    setProcessing(true);

    // Calculate updated inventory
    const updatedInv = inventory.map(item => {
      let stock = parseFloat(item.stock);
      cart.forEach(ci =>
        (ci.recipe || []).forEach(r => {
          if (r.inventoryId === item.id)
            stock = Math.max(0, stock - ci.qty * r.amount);
        })
      );
      return { ...item, stock, status: calcStatus(stock) };
    });

    try {
      // 1️⃣  Bulk-update inventory in DB
      const invRes = await fetch(`${API}/inventory/bulk-update`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(updatedInv),
      });
      if (!invRes.ok) {
        const invErr = await invRes.json().catch(() => ({}));
        throw new Error(invErr.error || "Inventory update failed");
      }

      // 2️⃣  Save order to DB
      const order = {
        items:        cart.map(i => ({ name: i.name, price: i.price, qty: i.qty })),
        total:        subtotal,
        paymentMethod,
        cashReceived: paymentMethod === "Cash" ? parseFloat(cashReceived) : 0,
        change:       paymentMethod === "Cash" ? change : 0,
        refNo:        paymentMethod === "GCash" ? refNo : "",
      };
      const orderRes = await fetch(`${API}/save-order`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(order),
      });
      if (!orderRes.ok) {
        const orderErr = await orderRes.json().catch(() => ({}));
        throw new Error(orderErr.error || "Order save failed");
      }

      // 3️⃣  Update local state so UI reflects new stock instantly
      setInventory(updatedInv);
      localStorage.setItem("inventory", JSON.stringify(updatedInv));
      window.dispatchEvent(new Event("inventory-updated"));

      setShowConfirm(false);
      setShowReceipt(true);
    } catch (fetchErr) {
      showToast(`Server error — ${fetchErr.message}. Try again.`, "error");
    } finally {
      setProcessing(false);
    }
  };

  // ── New order ─────────────────────────────────────────────────────────────────
  const handleNewOrder = () => {
    setShowReceipt(false);
    setCart([]);
    setQuantities({});
    setCashReceived("");
    setRefNo("");
    setPaymentMethod("Cash");
    setSelectedCartIds([]);
    setView("MENU");
    loadInventory();
  };

  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  if (loading) {
    return (
      <div className="order-taking-page" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--text-muted)" }}>Loading menu…</p>
      </div>
    );
  }

  // ── JSX ────────────────────────────────────────────────────────────────────────
  return (
    <div className="order-taking-page">

      {/* Toast */}
      {toast && (
        <div className="toast-wrap">
          <div className={`toast-box ${toast.type}`}>
            <span>{toast.type === "error" ? "⚠️" : "✅"} {toast.msg}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        </div>
      )}

      {/* ══════════════════════ MENU VIEW ══════════════════════ */}
      {view === "MENU" && (
        <>
          {/* Header */}
          <div className="order-page-header">
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>

              <div className="gh-brand-row">
                <div className="gh-brand-text">
                  <span className="gh-name">Golden Hour</span>
                  <span className="gh-sub">Cafe + Studio</span>
                </div>
              </div>

              {/* Category tabs */}
              <div className="cat-tabs">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    className={`cat-tab ${activeCategory === cat ? "active" : ""}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat === "DRINKS" ? "☕ Drinks" : "🍪 Bites"}
                  </button>
                ))}
              </div>

              {/* Sub-category tabs */}
              {activeCategory === "DRINKS" && (
                <div className="sub-tabs">
                  {SUB_CATS.map(sub => (
                    <button
                      key={sub}
                      className={`sub-tab ${activeSub === sub ? "active" : ""}`}
                      onClick={() => setActiveSub(sub)}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart button */}
            <button className="view-cart-btn" onClick={() => setView("CART")}>
              🛒 View Cart
              {cartCount > 0 && (
                <span className="cart-count-badge">{cartCount}</span>
              )}
            </button>
          </div>

          {/* Product grid */}
          {visibleProducts.length === 0 ? (
            <div className="menu-empty">
              <div className="empty-icon">☕</div>
              <p>No products in this category.</p>
              <p style={{ fontSize: "0.82rem", marginTop: 6, color: "var(--text-muted)" }}>
                Add products in the Products page first.
              </p>
            </div>
          ) : (
            <div className="menu-grid">
              {visibleProducts.map(product => {
                const qty      = quantities[product.id] || 0;
                const lowStock = isLowStock(product);
                const oos      = isOutOfStock(product);

                return (
                  <div
                    key={product.id}
                    className={`product-card${oos ? " out-of-stock" : ""}`}
                  >
                    {/* Image */}
                    <div className="product-img-wrap">
                      {product.imageBase64
                        ? <img src={product.imageBase64} alt={product.name} className="product-img" />
                        : <div className="product-img-placeholder">☕</div>
                      }
                      {oos       && <span className="stock-badge out">Out of Stock</span>}
                      {!oos && lowStock && <span className="stock-badge low">Low Stock</span>}
                    </div>

                    <div className="prod-card-body">
                      <div className="product-name">{product.name}</div>
                      <div className="product-price">₱{parseFloat(product.price).toFixed(2)}</div>

                      {/* Qty stepper */}
                      <div className="qty-stepper">
                        <button
                          className="qty-btn minus"
                          onClick={() => changeQty(product.id, -1)}
                          disabled={oos}
                        ><FaMinus /></button>
                        <span className="qty-val">{qty}</span>
                        <button
                          className="qty-btn plus"
                          onClick={() => changeQty(product.id, 1)}
                          disabled={oos}
                        ><FaPlus /></button>
                      </div>

                      <button
                        className="add-cart-btn"
                        onClick={() => addToCart(product)}
                        disabled={qty === 0 || oos}
                      >
                        {oos
                          ? "Out of Stock"
                          : qty > 0
                            ? `＋ Add ${qty} to Cart`
                            : "＋ Add to Cart"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ══════════════════════ CART VIEW ══════════════════════ */}
      {view === "CART" && (
        <div className="cart-view">
          <div className="cart-topbar">
            <h2>🧾 Order Summary</h2>
            <button
              className="back-menu-btn"
              onClick={() => {
                if (cart.length === 0) { setView("MENU"); return; }
                setConfirmAction({
                  icon:         "↩️",
                  title:        "Go Back to Menu?",
                  message:      "Your current cart items will be kept. You can continue adding more.",
                  confirmLabel: "Yes, Go Back",
                  confirmStyle: "dark",
                  onConfirm:    () => { setConfirmAction(null); setView("MENU"); },
                });
              }}
            >
              ← Back to Menu
            </button>
          </div>

          <div className="cart-body">
            {/* Items */}
            <div className="cart-items-col">
              {cart.length === 0 ? (
                <div className="cart-empty">
                  <div className="empty-icon">🛒</div>
                  <p>Cart is empty.</p>
                  <button
                    className="back-menu-btn"
                    style={{ marginTop: 16 }}
                    onClick={() => setView("MENU")}
                  >← Back to Menu</button>
                </div>
              ) : (
                <>
                  {/* ── Selection toolbar ── */}
                  <div style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "8px 12px",
                    background: selectedCartIds.length > 0 ? "#fff3f3" : "#faf8f3",
                    border: `1.5px solid ${selectedCartIds.length > 0 ? "#e74c3c" : "#e8ddd0"}`,
                    borderRadius: 10, marginBottom: 10,
                    transition: "all 0.2s",
                  }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#3b2310", userSelect: "none" }}>
                      <div
                        onClick={toggleSelectAll}
                        style={{
                          width: 18, height: 18, borderRadius: 4,
                          border: `2px solid ${allSelected ? "#c0392b" : "#b0a090"}`,
                          background: allSelected ? "#c0392b" : "#fff",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          cursor: "pointer", flexShrink: 0, transition: "all 0.15s",
                        }}
                      >
                        {allSelected && <span style={{ color: "#fff", fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✓</span>}
                        {!allSelected && selectedCartIds.length > 0 && (
                          <span style={{ color: "#c0392b", fontSize: 11, fontWeight: 700, lineHeight: 1 }}>–</span>
                        )}
                      </div>
                      {allSelected ? "Deselect All" : selectedCartIds.length > 0 ? `${selectedCartIds.length} selected` : "Select All"}
                    </label>

                    {selectedCartIds.length > 0 && (
                      <button
                        onClick={deleteSelected}
                        style={{
                          display: "flex", alignItems: "center", gap: 5,
                          background: "#c0392b", color: "#fff",
                          border: "none", borderRadius: 8,
                          padding: "5px 12px", fontSize: 12, fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <FaTrash style={{ fontSize: 10 }} />
                        Remove {selectedCartIds.length} item{selectedCartIds.length > 1 ? "s" : ""}
                      </button>
                    )}
                  </div>

                  {/* ── Cart items ── */}
                  {cart.map(item => {
                    const isSelected = selectedCartIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="cart-item"
                        style={{ border: isSelected ? "1.5px solid #e74c3c" : undefined, background: isSelected ? "#fff8f8" : undefined, transition: "all 0.15s" }}
                      >
                        {/* Checkbox */}
                        <div
                          onClick={() => toggleSelectCartItem(item.id)}
                          style={{
                            width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                            border: `2px solid ${isSelected ? "#c0392b" : "#b0a090"}`,
                            background: isSelected ? "#c0392b" : "#fff",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            cursor: "pointer", marginRight: 4, transition: "all 0.15s",
                          }}
                        >
                          {isSelected && <span style={{ color: "#fff", fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✓</span>}
                        </div>

                        {item.imageBase64
                          ? <img src={item.imageBase64} alt={item.name} className="cart-thumb" />
                          : <div className="cart-thumb-placeholder">☕</div>
                        }
                        <div className="cart-item-info">
                          <div className="cart-item-name">{item.name}</div>
                          <div className="cart-item-price">₱{parseFloat(item.price).toFixed(2)} each</div>
                        </div>
                        <div className="cart-qty-controls">
                          <button
                            className="qty-btn minus"
                            style={{ width: 28, height: 28 }}
                            onClick={() => updateCartQty(item.id, -1)}
                          ><FaMinus /></button>
                          <span className="cart-qty-val">{item.qty}</span>
                          <button
                            className="qty-btn plus"
                            style={{ width: 28, height: 28 }}
                            onClick={() => updateCartQty(item.id, 1)}
                          ><FaPlus /></button>
                        </div>
                        <span className="item-subtotal">₱{(item.price * item.qty).toFixed(2)}</span>
                        <button className="remove-btn" onClick={() => removeFromCart(item)}>
                          <FaTrash />
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
            </div>{/* end cart-items-col */}

            {/* Payment panel */}
            <div className="payment-panel">
              <div className="total-box">
                <div className="total-label">Total Amount</div>
                <div className="total-amount">₱{subtotal.toFixed(2)}</div>
              </div>

              <div className="pay-tabs">
                {["Cash", "GCash"].map(m => (
                  <button
                    key={m}
                    className={`pay-tab ${paymentMethod === m ? "active" : ""}`}
                    onClick={() => setPaymentMethod(m)}
                  >
                    {m === "Cash" ? " Cash" : "GCash"}
                  </button>
                ))}
              </div>

              {paymentMethod === "Cash" && (
                <div className="pay-input-wrap">
                  <label>Cash Received *</label>
                  <div className="pay-input-inner">
                    <span className="currency">₱</span>
                    <input
                      type="number" min="0" max="1000000" step="0.01"
                      value={cashReceived}
                      onChange={e => {
                        const val = e.target.value;
                        // Prevent negative sign from being typed
                        if (val.startsWith("-")) return;
                        // Limit to 2 decimal places
                        if (/\.\d{3,}/.test(val)) return;
                        setCashReceived(val);
                      }}
                      onBlur={e => {
                        const v = parseFloat(e.target.value);
                        if (!isNaN(v) && v > 0) setCashReceived(v.toFixed(2));
                        else if (e.target.value !== "") setCashReceived("");
                      }}
                      placeholder="0.00"
                    />
                  </div>
                  {cashReceived && parseFloat(cashReceived) > 0 && (
                    parseFloat(cashReceived) >= subtotal
                      ? <div className="change-box">Change: ₱{change.toFixed(2)}</div>
                      : <div className="insufficient-box">
                          ⚠ Need ₱{(subtotal - parseFloat(cashReceived)).toFixed(2)} more
                        </div>
                  )}
                  {cashReceived && parseFloat(cashReceived) > 1_000_000 && (
                    <div className="insufficient-box">⚠ Amount seems unrealistically large</div>
                  )}
                </div>
              )}

              {paymentMethod === "GCash" && (
                <div className="pay-input-wrap">
                  <label>GCash Reference No. *</label>
                  <div className="pay-input-inner">
                    <input
                      type="text"
                      value={refNo}
                      maxLength={30}
                      onChange={e => setRefNo(e.target.value.replace(/[^a-zA-Z0-9\-]/g, ""))}
                      placeholder="e.g. 1234567890123"
                    />
                  </div>
                  {refNo.trim().length > 0 && refNo.trim().length < 4 && (
                    <div className="insufficient-box">⚠ Reference number too short (min 4 characters)</div>
                  )}
                  {refNo.trim().length >= 4 && (
                    <div className="change-box">✓ Reference number looks good</div>
                  )}
                </div>
              )}

              <button
                className={`confirm-order-btn ${cart.length > 0 ? "active" : "idle"}`}
                onClick={handleAttemptPayment}
                disabled={cart.length === 0 || processing}
              >
                {processing ? "Processing…" : `✓ Complete Order · ₱${subtotal.toFixed(2)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ CONFIRM DIALOG ══════════════════ */}
      {showConfirm && (
        <ConfirmDialog
          cart={cart}
          subtotal={subtotal}
          paymentMethod={paymentMethod}
          cashReceived={cashReceived}
          refNo={refNo}
          change={change}
          onConfirm={handleConfirmPayment}
          onCancel={() => setShowConfirm(false)}
          processing={processing}
        />
      )}

      {/* ══════════════════════ RECEIPT MODAL ══════════════════ */}
      {showReceipt && (
        <div className="modal-overlay" style={{ zIndex: 2000 }}>
          <div
            className="modal-card"
            style={{
              maxWidth: 400,
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#faf8f3",
              borderRadius: 12,
              border: "1px solid #d6c9b8",
              padding: 0,
              boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
            }}
          >
            <Receipt
              cart={cart}
              subtotal={subtotal}
              paymentMethod={paymentMethod}
              cashReceived={cashReceived}
              refNo={refNo}
              change={change}
              dateStr={dateStr}
              onPrint={handlePrintReceipt}
              onNewOrder={handleNewOrder}
              receiptRef={receiptRef}
            />
          </div>
        </div>
      )}

      {/* ══════════════════════ ACTION CONFIRM DIALOG ══════════════════ */}
      {confirmAction && (
        <ActionConfirmDialog
          icon={confirmAction.icon}
          title={confirmAction.title}
          message={confirmAction.message}
          detail={confirmAction.detail}
          confirmLabel={confirmAction.confirmLabel}
          confirmStyle={confirmAction.confirmStyle}
          onConfirm={confirmAction.onConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}

/* ── Inline brand styles (scoped) ──────────────────────────────────────────── */
const brandStyles = `
  .gh-brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-bottom: 8px;
  }
  .gh-sun-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(200, 146, 58, 0.15);
    border: 1px solid rgba(200, 146, 58, 0.3);
    flex-shrink: 0;
  }
  .gh-brand-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    color: #1f190f;
  }
  .gh-name {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: 15px;
    font-weight: 600;
    color: #0f0c06;
    letter-spacing: 0.3px;
    line-height: 1;
  }
  .gh-sub {
    font-family: 'DM Sans', sans-serif;
    font-size: 9px;
    font-weight: 400;
    letter-spacing: 2.5px;
    text-transform: uppercase;
    color: rgb(17, 14, 8);
  }
  @media print {
    /* Hide everything on the page */
    body * { visibility: hidden !important; }
    /* Show only the printable receipt */
    .printable-receipt,
    .printable-receipt * { visibility: visible !important; }
    .printable-receipt {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      background: #fff !important;
      padding: 24px !important;
      box-shadow: none !important;
      border: none !important;
      max-width: 340px !important;
      margin: 0 auto !important;
    }
    /* Hide modal chrome and action buttons */
    .modal-overlay { background: none !important; }
    .modal-card { box-shadow: none !important; border: none !important; max-height: none !important; overflow: visible !important; }
    .receipt-actions,
    .no-print { display: none !important; }
  }
`;

if (typeof document !== "undefined" && !document.getElementById("gh-brand-styles")) {
  const tag = document.createElement("style");
  tag.id = "gh-brand-styles";
  tag.textContent = brandStyles;
  document.head.appendChild(tag);
}