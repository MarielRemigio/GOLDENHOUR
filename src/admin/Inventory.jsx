import { useState, useEffect } from "react";
import "./inventory.css";

const API = "http://localhost:5000/api";

const ALLOWED_UNITS = ["kg", "g", "liter", "ml", "pcs"];

// ── Validation ───────────────────────────────────────────────────────────────
function validateItem(form, items, editItem) {
  const errors = {};

  // ── Name ──────────────────────────────────────────────────────────────────
  const nameVal = form.name.trim();
  if (!nameVal) {
    errors.name = "Item name is required.";
  } else if (nameVal.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (nameVal.length > 50) {
    errors.name = "Name must not exceed 50 characters.";
  } else if (!/^[a-zA-Z0-9\s\-().,'&]+$/.test(nameVal)) {
    errors.name = "Name contains invalid characters. Only letters, numbers, spaces, and - ( ) . , ' & are allowed.";
  } else if (/^\s|\s$/.test(form.name)) {
    errors.name = "Name must not have leading or trailing spaces.";
  } else {
    // Duplicate check
    const dup = items.find(
      i => i.name.trim().toLowerCase() === nameVal.toLowerCase() && i.id !== editItem?.id
    );
    if (dup) errors.name = "An item with this name already exists.";
  }

  // ── Stock (Measurement) ───────────────────────────────────────────────────
  const stockStr = String(form.stock).trim();
  if (stockStr === "" || stockStr === undefined) {
    errors.stock = "Measurement is required.";
  } else if (/[eE]/.test(stockStr)) {
    errors.stock = "Scientific notation (e.g. 1e5) is not allowed.";
  } else {
    const stock = parseFloat(stockStr);
    if (isNaN(stock)) {
      errors.stock = "Measurement must be a valid number.";
    } else if (stock < 0) {
      errors.stock = "Measurement must be 0 or greater.";
    } else if (stock > 99999) {
      errors.stock = "Measurement value seems too high (max 99,999).";
    } else if (!/^\d+(\.\d{1,2})?$/.test(stockStr)) {
      errors.stock = "Measurement allows up to 2 decimal places only.";
    }
  }

  // ── Unit ──────────────────────────────────────────────────────────────────
  if (!form.unit || !ALLOWED_UNITS.includes(form.unit)) {
    errors.unit = "Please select a valid unit.";
  }

  // ── Quantity ──────────────────────────────────────────────────────────────
  const qtyStr = String(form.quantity).trim();
  if (qtyStr === "" || qtyStr === undefined) {
    errors.quantity = "Quantity is required.";
  } else if (/[eE.]/.test(qtyStr)) {
    errors.quantity = "Quantity must be a whole number (no decimals or scientific notation).";
  } else {
    const qty = parseInt(qtyStr, 10);
    if (isNaN(qty)) {
      errors.quantity = "Quantity must be a valid whole number.";
    } else if (qty < 0) {
      errors.quantity = "Quantity must be 0 or greater.";
    } else if (qty > 99999) {
      errors.quantity = "Quantity seems too high (max 99,999).";
    } else if (String(qty) !== qtyStr) {
      errors.quantity = "Quantity must be a whole number with no decimals.";
    }
  }

  // ── Price ──────────────────────────────────────────────────────────────────
  const priceStr = String(form.price).trim();
  if (priceStr === "" || priceStr === undefined) {
    errors.price = "Price is required.";
  } else if (/[eE]/.test(priceStr)) {
    errors.price = "Scientific notation (e.g. 1e5) is not allowed.";
  } else {
    const price = parseFloat(priceStr);
    if (isNaN(price)) {
      errors.price = "Price must be a valid number.";
    } else if (price < 0) {
      errors.price = "Price must be 0 or greater.";
    } else if (price === 0) {
      errors.price = "Price must be greater than ₱0.00.";
    } else if (price > 9999999) {
      errors.price = "Price seems too high (max ₱9,999,999).";
    } else if (!/^\d+(\.\d{1,2})?$/.test(priceStr)) {
      errors.price = "Price allows up to 2 decimal places only.";
    }
  }

  return errors;
}

// ── Per-field blur validation (real-time on leaving a field) ─────────────────
function validateField(field, value, form, items, editItem) {
  const testForm = { ...form, [field]: value };
  const allErrors = validateItem(testForm, items, editItem);
  return allErrors[field] || "";
}

// ── Status helper ─────────────────────────────────────────────────────────────
function calcStatus(stock) {
  const s = parseFloat(stock);
  if (isNaN(s) || s <= 1) return "Low Stock";
  if (s >= 10)            return "High Stock";
  return "Normal Stock";
}

function statusClass(status) {
  return status === "Low Stock"    ? "low-stock"
       : status === "Normal Stock" ? "normal-stock"
       :                            "high-stock";
}

// ── Block invalid keystrokes for number fields ────────────────────────────────
function blockInvalidNumberKeys(e, allowDecimal = true) {
  // Block: e, E, +
  if (["e", "E", "+"].includes(e.key)) {
    e.preventDefault();
    return;
  }
  // Block minus except at position 0 (we also validate >= 0, so block it entirely)
  if (e.key === "-") {
    e.preventDefault();
    return;
  }
  // Block decimal point if not allowed (quantity field)
  if (!allowDecimal && e.key === ".") {
    e.preventDefault();
  }
}

// ── Component ────────────────────────────────────────────────────────────────
export default function Inventory({ navigate }) {
  const [items,         setItems]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [showForm,      setShowForm]      = useState(false);
  const [editItem,      setEditItem]      = useState(null);
  const [viewItem,      setViewItem]      = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmSave,   setConfirmSave]   = useState(false);
  const [activeTab,     setActiveTab]     = useState("ALL");
  const [errors,        setErrors]        = useState({});
  const [touched,       setTouched]       = useState({});
  const [toast,         setToast]         = useState(null);

  const BLANK = { name: "", stock: "", unit: "kg", quantity: "", price: "" };
  const [form, setForm] = useState(BLANK);

  // ── Load from DB ────────────────────────────────────────────────────────────
  const fetchItems = async () => {
    try {
      const res  = await fetch(`${API}/inventory`);
      const data = await res.json();
      setItems(data.map(i => ({
        ...i,
        stock:    parseFloat(i.stock)    || 0,
        quantity: parseFloat(i.quantity) || 0,
        price:    parseFloat(i.price)    || 0,
      })));
    } catch (err) {
      showToast("Failed to load inventory from server.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  // ── Mirror to localStorage ───────────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem("inventory", JSON.stringify(items));
    window.dispatchEvent(new Event("inventory-updated"));
  }, [items]);

  // ── Toast helper ─────────────────────────────────────────────────────────
  const showToast = (msg, type = "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Open form ────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditItem(null);
    setForm(BLANK);
    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      name:     item.name,
      stock:    String(item.stock),
      unit:     item.unit,
      quantity: String(item.quantity),
      price:    String(item.price),
    });
    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditItem(null);
    setErrors({});
    setTouched({});
  };

  // ── Field change — clear that field's error immediately ──────────────────
  const change = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (touched[field]) {
      // Re-validate live once the user has already blurred
      const errMsg = validateField(field, value, { ...form, [field]: value }, items, editItem);
      setErrors(e => ({ ...e, [field]: errMsg }));
    } else {
      setErrors(e => ({ ...e, [field]: "" }));
    }
  };

  // ── Blur handler — validate on leaving a field ───────────────────────────
  const handleBlur = (field) => {
    setTouched(t => ({ ...t, [field]: true }));
    const errMsg = validateField(field, form[field], form, items, editItem);
    setErrors(e => ({ ...e, [field]: errMsg }));
  };

  // ── Validate → show confirm dialog ──────────────────────────────────────
  const handleSubmit = () => {
    // Mark all fields as touched so all errors show
    setTouched({ name: true, stock: true, unit: true, quantity: true, price: true });
    const errs = validateItem(form, items, editItem);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setConfirmSave(true);
  };

  // ── Confirmed save ───────────────────────────────────────────────────────
  const handleConfirmSave = async () => {
    const finalItem = {
      id:       editItem?.id || Date.now(),
      name:     form.name.trim(),
      stock:    parseFloat(form.stock),
      unit:     form.unit,
      quantity: parseInt(form.quantity, 10),
      price:    parseFloat(parseFloat(form.price).toFixed(2)),
      status:   calcStatus(form.stock),
    };

    try {
      if (editItem) {
        const res = await fetch(`${API}/inventory/${finalItem.id}`, {
          method:  "PUT",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(finalItem),
        });
        if (!res.ok) throw new Error("Update failed");
        setItems(prev => prev.map(i => i.id === editItem.id ? finalItem : i));
      } else {
        const res = await fetch(`${API}/inventory`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(finalItem),
        });
        if (!res.ok) throw new Error("Create failed");
        setItems(prev => [...prev, finalItem]);
      }
      setConfirmSave(false);
      showToast(editItem ? "Item updated!" : "Item added!", "success");
      closeForm();
    } catch (err) {
      setConfirmSave(false);
      showToast("Server error — changes not saved.", "error");
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    try {
      const res = await fetch(`${API}/inventory/${confirmDelete.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setItems(prev => prev.filter(i => i.id !== confirmDelete.id));
      setConfirmDelete(null);
      showToast("Item deleted.", "success");
    } catch (err) {
      setConfirmDelete(null);
      showToast("Server error — item not deleted.", "error");
    }
  };

  // ── Filter ────────────────────────────────────────────────────────────────
  const TABS = ["ALL", "Low Stock", "Normal Stock", "High Stock"];
  const filtered = items.filter(i => activeTab === "ALL" ? true : i.status === activeTab);

  // ── Name character counter color ─────────────────────────────────────────
  const nameLen = form.name.length;
  const nameCountColor = nameLen > 50 ? "var(--red)" : nameLen > 40 ? "#a87700" : "var(--text-muted)";

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <p style={{ color: "var(--text-muted)" }}>Loading inventory…</p>
      </div>
    );
  }

  return (
    <div className="page-wrapper">

      {/* MAIN */}
      <div className="main-area">
        <header className="page-header">
          <h1>Inventory</h1>
          <div className="tab-group">
            {TABS.map(t => (
              <button
                key={t}
                className={`tab-pill ${activeTab === t ? "active" : ""}`}
                onClick={() => setActiveTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </header>

        <div className="content-scroll">
          {!showForm ? (
            <>
              <div className="action-bar">
                <button className="btn-primary" onClick={openAdd}>＋ Add Item</button>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  {filtered.length} item{filtered.length !== 1 ? "s" : ""}
                </span>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Item Name</th>
                      <th>Stock</th>
                      <th>Quantity</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <div className="empty-state-box">
                            <div className="empty-icon">📦</div>
                            <h3>No items found</h3>
                            <p>Click "+ Add Item" to get started.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filtered.map((item, idx) => (
                        <tr key={item.id}>
                          <td>{idx + 1}</td>
                          <td><strong>{item.name}</strong></td>
                          <td>{item.stock.toFixed(2)} {item.unit}</td>
                          <td>{item.quantity}</td>
                          <td>₱{parseFloat(item.price || 0).toFixed(2)}</td>
                          <td>
                            <span className={`status-pill ${statusClass(item.status)}`}>
                              {item.status}
                            </span>
                          </td>
                          <td>
                            <button className="tbl-btn view"   onClick={() => setViewItem(item)}>👁 View</button>
                            <button className="tbl-btn edit"   onClick={() => openEdit(item)}>Edit</button>
                            <button className="tbl-btn delete" onClick={() => setConfirmDelete(item)}>Delete</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            /* ── ADD / EDIT FORM ── */
            <div>
              <div className="form-title">
                {editItem ? "✏ Edit Item" : "➕ Add Item"}
              </div>

              <div className="form-card">
                <div className="form-grid-row">

                  {/* ── Name ── */}
                  <div className="field-group" style={{ flex: 2 }}>
                    <label>
                      Item Name *
                      <span style={{ float: "right", fontWeight: 400, fontSize: "0.78rem", color: nameCountColor }}>
                        {nameLen}/50
                      </span>
                    </label>
                    <input
                      className={`field-input ${errors.name ? "error" : ""}`}
                      value={form.name}
                      maxLength={55} /* soft block; hard limit enforced in validate */
                      onChange={e => change("name", e.target.value)}
                      onBlur={() => handleBlur("name")}
                      placeholder="e.g. Coffee Beans"
                      autoComplete="off"
                    />
                    {errors.name && <span className="error-msg">⚠ {errors.name}</span>}
                  </div>

                  {/* ── Stock (Measurement) ── */}
                  <div className="field-group">
                    <label>Measurement *</label>
                    <input
                      className={`field-input ${errors.stock ? "error" : ""}`}
                      type="number"
                      min="0"
                      max="99999"
                      step="0.01"
                      value={form.stock}
                      onChange={e => change("stock", e.target.value)}
                      onBlur={() => handleBlur("stock")}
                      onKeyDown={e => blockInvalidNumberKeys(e, true)}
                      onPaste={e => {
                        const text = e.clipboardData.getData("text");
                        if (/[eE+\-]/.test(text)) e.preventDefault();
                      }}
                      placeholder="0.00"
                    />
                    {errors.stock && <span className="error-msg">⚠ {errors.stock}</span>}
                  </div>

                  {/* ── Unit ── */}
                  <div className="field-group">
                    <label>Unit *</label>
                    <select
                      className={`field-input ${errors.unit ? "error" : ""}`}
                      value={form.unit}
                      onChange={e => change("unit", e.target.value)}
                      onBlur={() => handleBlur("unit")}
                    >
                      <option value="">— Select unit —</option>
                      <option value="kg">kg</option>
                      <option value="g">grams</option>
                      <option value="liter">Liter</option>
                      <option value="ml">ml</option>
                      <option value="pcs">pcs</option>
                    </select>
                    {errors.unit && <span className="error-msg">⚠ {errors.unit}</span>}
                  </div>

                  {/* ── Quantity ── */}
                  <div className="field-group">
                    <label>Quantity *</label>
                    <input
                      className={`field-input ${errors.quantity ? "error" : ""}`}
                      type="number"
                      min="0"
                      max="99999"
                      step="1"
                      value={form.quantity}
                      onChange={e => change("quantity", e.target.value)}
                      onBlur={() => handleBlur("quantity")}
                      onKeyDown={e => blockInvalidNumberKeys(e, false /* no decimals */)}
                      onPaste={e => {
                        const text = e.clipboardData.getData("text");
                        if (/[eE+\-.]/.test(text)) e.preventDefault();
                      }}
                      placeholder="0"
                    />
                    {errors.quantity && <span className="error-msg">⚠ {errors.quantity}</span>}
                  </div>

                  {/* ── Price ── */}
                  <div className="field-group">
                    <label>Price (₱) *</label>
                    <input
                      className={`field-input ${errors.price ? "error" : ""}`}
                      type="number"
                      min="0.01"
                      max="9999999"
                      step="0.01"
                      value={form.price}
                      onChange={e => change("price", e.target.value)}
                      onBlur={() => handleBlur("price")}
                      onKeyDown={e => blockInvalidNumberKeys(e, true)}
                      onPaste={e => {
                        const text = e.clipboardData.getData("text");
                        if (/[eE+\-]/.test(text)) e.preventDefault();
                      }}
                      placeholder="0.00"
                    />
                    {errors.price && <span className="error-msg">⚠ {errors.price}</span>}
                  </div>
                </div>

                {/* ── Status preview ── */}
                {form.stock !== "" && (
                  <div className="status-preview-box">
                    <span className="label">Computed Status:</span>
                    <span className={`status-pill ${statusClass(calcStatus(form.stock))}`}>
                      {calcStatus(form.stock)}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--text-muted)", marginLeft: "auto" }}>
                      Low ≤ 1 · Normal 1–9 · High ≥ 10
                    </span>
                  </div>
                )}

                {/* ── Error summary (shows only after first submit attempt) ── */}
                {Object.values(errors).some(Boolean) && Object.values(touched).some(Boolean) && (
                  <div style={{
                    background: "rgba(192,57,43,0.07)",
                    border: "1.5px solid rgba(192,57,43,0.25)",
                    borderRadius: "var(--radius-sm)",
                    padding: "10px 14px",
                    marginBottom: 14,
                    fontSize: "0.83rem",
                    color: "var(--red)",
                    fontWeight: 600,
                  }}>
                    ⚠ Please fix the errors above before saving.
                  </div>
                )}

                <div className="form-footer">
                  <button className="btn-secondary" onClick={closeForm}>Cancel</button>
                  <button className="btn-primary btn-success" onClick={handleSubmit}>
                    {editItem ? "✓ Update Item" : "✓ Add Item"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VIEW MODAL */}
      {viewItem && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>{viewItem.name}</h3>
            <div className="modal-detail">
              <p><strong>Stock:</strong> {viewItem.stock} {viewItem.unit}</p>
              <p><strong>Quantity:</strong> {viewItem.quantity}</p>
              <p><strong>Price:</strong> ₱{parseFloat(viewItem.price || 0).toFixed(2)}</p>
              <p>
                <strong>Status:</strong>{" "}
                <span className={`status-pill ${statusClass(viewItem.status)}`}>
                  {viewItem.status}
                </span>
              </p>
            </div>
            <div className="modal-btns">
              <button className="btn-close" onClick={() => setViewItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM SAVE */}
      {confirmSave && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>{editItem ? "Update Item?" : "Add Item?"}</h3>
            <p>
              Are you sure you want to {editItem ? "update" : "add"} <strong>{form.name.trim()}</strong>?
              <br />
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Stock: {form.stock} {form.unit} · Qty: {form.quantity} · Price: ₱{parseFloat(form.price).toFixed(2)}
              </span>
            </p>
            <div className="modal-btns">
              <button className="btn-no"  onClick={() => setConfirmSave(false)}>No</button>
              <button className="btn-yes" style={{ background: "var(--green)" }} onClick={handleConfirmSave}>Yes</button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>Delete Item?</h3>
            <p>Are you sure you want to delete <strong>{confirmDelete.name}</strong>? This cannot be undone.</p>
            <div className="modal-btns">
              <button className="btn-no"  onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn-yes" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="toast-wrap">
          <div className={`toast-box ${toast.type}`}>
            <span>{toast.type === "error" ? "⚠️" : "✅"} {toast.msg}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        </div>
      )}
    </div>
  );
}