import { useState, useEffect, useRef } from "react";
import "./product.css";

const API = "http://localhost:5000/api";

// ── Validation helpers ──────────────────────────────────────────────────────
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMG_MB    = 2;

const BITES_FLAVORS = ["Original", "Spicy", "Cheesy", "BBQ", "Sweet"];

// Disallow special characters that could break display or storage
const INVALID_NAME_CHARS = /[<>\"'`;]/;

function validateProduct(form, selectedIngredients) {
  const errors = {};

  // ── Name ──────────────────────────────────────────────────────────────────
  const trimmedName = form.name.trim();
  if (!trimmedName)
    errors.name = "Product name is required.";
  else if (trimmedName.length < 2)
    errors.name = "Name must be at least 2 characters.";
  else if (trimmedName.length > 80)
    errors.name = "Name must be 80 characters or fewer.";
  else if (INVALID_NAME_CHARS.test(trimmedName))
    errors.name = "Name contains invalid characters (< > \" ' ` ;).";
  else if (/^\d+$/.test(trimmedName))
    errors.name = "Name cannot be numbers only.";

  // ── Price ─────────────────────────────────────────────────────────────────
  const price = parseFloat(form.price);
  if (form.price === "" || form.price === null || form.price === undefined)
    errors.price = "Price is required.";
  else if (isNaN(price))
    errors.price = "Price must be a valid number.";
  else if (price <= 0)
    errors.price = "Price must be greater than zero.";
  else if (price > 99999)
    errors.price = "Price seems too high (max ₱99,999).";
  else if (!/^\d+(\.\d{1,2})?$/.test(String(form.price).trim()))
    errors.price = "Price can have at most 2 decimal places.";

  // ── Category ──────────────────────────────────────────────────────────────
  if (!form.category)
    errors.category = "Category is required.";
  else if (!["DRINKS", "BITES"].includes(form.category))
    errors.category = "Invalid category selected.";

  // ── Sub-category (DRINKS only) ────────────────────────────────────────────
  if (form.category === "DRINKS") {
    if (!form.sub)
      errors.sub = "Sub-category is required for Drinks.";
    else if (!["HOT", "COLD", "Quenchers"].includes(form.sub))
      errors.sub = "Invalid sub-category selected.";
  }

  // ── Flavor (BITES only) ───────────────────────────────────────────────────
  if (form.category === "BITES") {
    if (!form.flavor)
      errors.flavor = "Flavor is required for Bites.";
    else if (!["Original", "Spicy", "Cheesy", "BBQ", "Sweet"].includes(form.flavor))
      errors.flavor = "Invalid flavor selected.";
  }

  // ── Ingredients — at least one required ──────────────────────────────────
  if (selectedIngredients.length === 0)
    errors.ingredients = "At least one ingredient is required.";

  for (const id of selectedIngredients) {
    const raw    = form.ingredientAmounts?.[id] ?? "";
    const amount = parseFloat(raw);
    if (raw === "" || raw === null)
      errors[`ing_${id}`] = "Amount is required.";
    else if (isNaN(amount) || amount <= 0)
      errors[`ing_${id}`] = "Enter a valid amount > 0.";
    else if (amount > 9999)
      errors[`ing_${id}`] = "Amount seems too large (max 9999).";
    else if (!/^\d+(\.\d{1,3})?$/.test(String(raw).trim()))
      errors[`ing_${id}`] = "Amount can have at most 3 decimal places.";
  }

  return errors;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

// ── Reusable Confirm Dialog ──────────────────────────────────────────────────
function ConfirmDialog({ icon, title, message, detail, confirmLabel, confirmStyle, onConfirm, onCancel }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.50)",
      zIndex: 4000,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }}>
      <div style={{
        background: "#fff",
        borderRadius: 16,
        maxWidth: 400,
        width: "100%",
        padding: "28px 24px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        {/* Icon */}
        <div style={{ textAlign: "center", marginBottom: 14 }}>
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

// ── Component ───────────────────────────────────────────────────────────────
export default function ProductList({ navigate }) {
  const [products,        setProducts]        = useState([]);
  const [inventoryItems,  setInventoryItems]  = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [showForm,        setShowForm]        = useState(false);
  const [editProduct,     setEditProduct]     = useState(null);
  const [viewProduct,     setViewProduct]     = useState(null);
  const [confirmDelete,   setConfirmDelete]   = useState(null);
  // confirmAction: { icon, title, message, detail, confirmLabel, confirmStyle, onConfirm }
  const [confirmAction,   setConfirmAction]   = useState(null);
  const [toast,           setToast]           = useState(null);
  const [activeTab,       setActiveTab]       = useState("ALL");
  const [errors,          setErrors]          = useState({});
  const [imgPreview,      setImgPreview]      = useState(null);
  const [selectedIng,     setSelectedIng]     = useState([]);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: "", price: "", category: "DRINKS", sub: "HOT",
    flavor: "Original",
    ingredientAmounts: {},
    imageBase64: "",
  });

  // ── Load data from DB ──────────────────────────────────────────────────────
  const fetchProducts = async () => {
    try {
      const res  = await fetch(`${API}/products`);
      const data = await res.json();
      setProducts(data);
    } catch {
      showToast("Failed to load products.", "error");
    }
  };

  const fetchInventory = async () => {
    try {
      const res  = await fetch(`${API}/inventory`);
      const data = await res.json();
      setInventoryItems(data);
    } catch {
      showToast("Failed to load inventory.", "error");
    }
  };

  useEffect(() => {
    Promise.all([fetchProducts(), fetchInventory()]).finally(() => setLoading(false));
  }, []);

  // ── Mirror to localStorage so OrderTaking pages still work ──────────────────
  useEffect(() => {
    localStorage.setItem("products", JSON.stringify(products));
    window.dispatchEvent(new Event("products-updated"));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("inventory", JSON.stringify(inventoryItems));
    window.dispatchEvent(new Event("inventory-updated"));
  }, [inventoryItems]);

  // ── Toast helper ───────────────────────────────────────────────────────────
  const showToast = (msg, type = "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Image handling ─────────────────────────────────────────────────────────
  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast("Only JPG, PNG, WebP or GIF images allowed.");
      return;
    }
    if (file.size > MAX_IMG_MB * 1024 * 1024) {
      showToast(`Image must be smaller than ${MAX_IMG_MB} MB.`);
      return;
    }

    try {
      const b64 = await fileToBase64(file);
      setImgPreview(b64);
      setForm(f => ({ ...f, imageBase64: b64 }));
    } catch {
      showToast("Could not read image file.");
    }
  };

  // ── Ingredient toggle ──────────────────────────────────────────────────────
  const toggleIngredient = (id) => {
    setSelectedIng(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    setErrors(prev => {
      const next = {...prev};
      delete next[`ing_${id}`];
      delete next.ingredients; // clear the "at least one required" error
      return next;
    });
  };

  // ── Open form ──────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditProduct(null);
    setForm({ name: "", price: "", category: "DRINKS", sub: "HOT", flavor: "Original", ingredientAmounts: {}, imageBase64: "" });
    setImgPreview(null);
    setSelectedIng([]);
    setErrors({});
    setShowForm(true);
  };

  // ✅ FIXED: Proper flavor handling with fallback
  const openEdit = (product) => {
    setEditProduct(product);
    const amounts = {};
    (product.recipe || []).forEach(r => { amounts[r.inventoryId] = String(r.amount); });
    
    setForm({
      name:              product.name || "",
      price:             String(product.price || ""),
      category:          product.category || "DRINKS",
      sub:               product.sub || "HOT",
      flavor:            product.flavor || "Original",  // ✅ Fixed: ensures default fallback
      ingredientAmounts: amounts,
      imageBase64:       product.imageBase64 || "",
    });
    setImgPreview(product.imageBase64 || null);
    setSelectedIng((product.recipe || []).map(r => r.inventoryId));
    setErrors({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditProduct(null);
    setErrors({});
  };

  // ── Save (add or edit) — validate first, then confirm ─────────────────────
  const handleSave = () => {
    const errs = validateProduct(form, selectedIng);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const duplicate = products.find(
      p => p.name.trim().toLowerCase() === form.name.trim().toLowerCase() &&
           p.id !== editProduct?.id
    );
    if (duplicate) { setErrors({ name: "A product with this name already exists." }); return; }

    // Build summary for the confirm dialog
    const summaryLines = [
      `Name: ${form.name.trim()}`,
      `Price: ₱${parseFloat(form.price).toFixed(2)}`,
      `Category: ${form.category}${form.category === "DRINKS" ? ` · ${form.sub}` : ""}`,
      form.category === "BITES" ? `Flavor: ${form.flavor}` : null,
      selectedIng.length > 0
        ? `Ingredients: ${selectedIng.length} item(s)`
        : "No ingredients linked",
    ].filter(Boolean).join("\n");

    setConfirmAction({
      icon:         editProduct ? "✏️" : "➕",
      title:        editProduct ? "Update Product?" : "Add Product?",
      message:      editProduct
        ? `Are you sure you want to update "${editProduct.name}"?`
        : `Are you sure you want to add "${form.name.trim()}" to the product list?`,
      detail:       summaryLines,
      confirmLabel: editProduct ? "Yes, Update" : "Yes, Add",
      confirmStyle: "dark",
      onConfirm:    () => { setConfirmAction(null); executeSave(); },
    });
  };

  const executeSave = async () => {
    const recipe = selectedIng.map(id => {
      const inv = inventoryItems.find(i => i.id === id);
      return { inventoryId: id, name: inv?.name || "", amount: parseFloat(form.ingredientAmounts[id]) };
    });

    const productData = {
      id:          editProduct?.id || Date.now(),
      name:        form.name.trim(),
      price:       parseFloat(form.price),
      category:    form.category,
      sub:         form.category === "DRINKS" ? form.sub : null,
      flavor:      form.category === "BITES" ? (form.flavor || "Original") : null,
      recipe,
      ingredients: recipe.map(r => r.name),
      imageBase64: form.imageBase64,
    };

    try {
      if (editProduct) {
        const res = await fetch(`${API}/products/${productData.id}`, {
          method:  "PUT",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(productData),
        });
        if (!res.ok) throw new Error("Update failed");
        setProducts(prev => prev.map(p => p.id === editProduct.id ? productData : p));
        showToast("Product updated!", "success");
      } else {
        const res = await fetch(`${API}/products`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(productData),
        });
        if (!res.ok) throw new Error("Create failed");
        setProducts(prev => [...prev, productData]);
        showToast("Product added!", "success");
      }
      closeForm();
    } catch (err) {
      showToast("Server error — changes not saved.", "error");
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const askDelete = (product) => {
    setConfirmAction({
      icon:         "🗑️",
      title:        "Delete Product?",
      message:      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
      detail:       `Price: ₱${parseFloat(product.price).toFixed(2)} · Category: ${product.category}`,
      confirmLabel: "Yes, Delete",
      confirmStyle: "danger",
      onConfirm:    () => { setConfirmAction(null); executeDelete(product.id); },
    });
  };

  const executeDelete = async (id) => {
    try {
      const res = await fetch(`${API}/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setProducts(prev => prev.filter(p => p.id !== id));
      showToast("Product deleted.", "success");
    } catch {
      showToast("Server error — product not deleted.", "error");
    }
  };

  // ── Filter tabs ────────────────────────────────────────────────────────────
  const TABS = ["ALL", "DRINKS", "BITES"];
  const filtered = products.filter(p =>
    activeTab === "ALL" ? true : p.category === activeTab
  );

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <p style={{ color: "var(--text-muted)" }}>Loading products…</p>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="main-area">
        <header className="page-header">
          <h1>Products</h1>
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
                <button className="btn-primary" onClick={openAdd}>＋ Add Product</button>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  {filtered.length} product{filtered.length !== 1 ? "s" : ""}
                </span>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Image</th>
                      <th>Product Name</th>
                      <th>Price</th>
                      <th>Category</th>
                      <th>Sub / Flavor</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <div className="empty-state-box">
                            <div className="empty-icon">☕</div>
                            <h3>No products found</h3>
                            <p>Click "+ Add Product" to get started.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filtered.map((product, idx) => (
                        <tr key={product.id}>
                          <td>{idx + 1}</td>
                          <td>
                            {product.imageBase64
                              ? <img src={product.imageBase64} alt={product.name} style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6 }} />
                              : <span style={{ fontSize: 24 }}>☕</span>
                            }
                          </td>
                          <td><strong>{product.name}</strong></td>
                          <td>₱{parseFloat(product.price).toFixed(2)}</td>
                          <td>{product.category}</td>
                          <td>
                            {product.category === "BITES" && product.flavor
                              ? <span className="flavor-badge">🍴 {product.flavor}</span>
                              : product.sub || "—"
                            }
                          </td>
                          <td>
                            <button className="tbl-btn view"   onClick={() => setViewProduct(product)}>👁 View</button>
                            <button className="tbl-btn edit"   onClick={() => openEdit(product)}>Edit</button>
                            <button className="tbl-btn delete" onClick={() => askDelete(product)}>Delete</button>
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
                {editProduct ? "✏ Edit Product" : "➕ Add Product"}
              </div>
              <div className="form-card">
                {/* Row 1: Name, Price, Category, Sub / Flavor */}
                <div className="form-grid-row">
                  <div className="field-group" style={{ flex: 2 }}>
                    <label>Product Name *</label>
                    <input
                      className={`field-input ${errors.name ? "error" : ""}`}
                      value={form.name}
                      maxLength={80}
                      onChange={e => {
                        // Strip special characters live — allow only letters, numbers, spaces, hyphens, apostrophes, periods, commas, parentheses
                        const cleaned = e.target.value.replace(/[^a-zA-Z0-9 \-'.,()\u00C0-\u024F]/g, "");
                        setForm(f => ({...f, name: cleaned}));
                        setErrors(v => ({...v, name: ""}));
                      }}
                      placeholder="e.g. Caramel Latte"
                    />
                    {errors.name && <span className="error-msg">{errors.name}</span>}
                  </div>

                  <div className="field-group">
                    <label>Price (₱) *</label>
                    <input
                      className={`field-input ${errors.price ? "error" : ""}`}
                      type="number" min="0" step="0.01"
                      value={form.price}
                      onChange={e => { setForm(f => ({...f, price: e.target.value})); setErrors(v => ({...v, price: ""})); }}
                      placeholder="0.00"
                    />
                    {errors.price && <span className="error-msg">{errors.price}</span>}
                  </div>

                  <div className="field-group">
                    <label>Category *</label>
                    <select
                      className={`field-input ${errors.category ? "error" : ""}`}
                      value={form.category}
                      onChange={e => {
                        const cat = e.target.value;
                        setForm(f => ({
                          ...f,
                          category: cat,
                          sub:    cat === "DRINKS" ? (f.sub || "HOT") : null,
                          flavor: cat === "BITES"  ? (f.flavor || "Original") : null,
                        }));
                        setErrors(v => ({...v, category: ""}));
                      }}
                    >
                      <option value="DRINKS">Drinks</option>
                      <option value="BITES">Bites</option>
                    </select>
                    {errors.category && <span className="error-msg">{errors.category}</span>}
                  </div>

                  {/* Sub-category for DRINKS */}
                  {form.category === "DRINKS" && (
                    <div className="field-group">
                      <label>Sub-Category *</label>
                      <select
                        className={`field-input ${errors.sub ? "error" : ""}`}
                        value={form.sub}
                        onChange={e => { setForm(f => ({...f, sub: e.target.value})); setErrors(v => ({...v, sub: ""})); }}
                      >
                        <option value="HOT">Hot</option>
                        <option value="COLD">Cold</option>
                        <option value="Quenchers">Quenchers</option>
                      </select>
                      {errors.sub && <span className="error-msg">{errors.sub}</span>}
                    </div>
                  )}

                  {/* ✅ FIXED: Flavor select with error handling */}
                  {form.category === "BITES" && (
                    <div className="field-group">
                      <label>Flavor *</label>
                      <select
                        className={`field-input ${errors.flavor ? "error" : ""}`}
                        value={form.flavor}
                        onChange={e => {
                          setForm(f => ({...f, flavor: e.target.value}));
                          setErrors(v => ({...v, flavor: ""}));
                        }}
                      >
                        {BITES_FLAVORS.map(fl => (
                          <option key={fl} value={fl}>{fl}</option>
                        ))}
                      </select>
                      {errors.flavor && <span className="error-msg">{errors.flavor}</span>}
                    </div>
                  )}
                </div>

                {/* Row 2: Image Upload */}
                <div className="field-group" style={{ marginBottom: 24 }}>
                  <label>Product Image (optional — max {MAX_IMG_MB} MB, JPG/PNG/WebP/GIF)</label>
                  <div
                    className={`image-upload-area ${imgPreview ? "has-image" : ""}`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imgPreview ? (
                      <>
                        <img src={imgPreview} alt="Preview" />
                        <div className="image-overlay"><span>🔄 Change Image</span></div>
                      </>
                    ) : (
                      <div className="upload-placeholder">
                        <span className="upload-icon">🖼</span>
                        <p>Click to upload a product image</p>
                        <span>JPG, PNG, WebP or GIF · max {MAX_IMG_MB} MB</span>
                      </div>
                    )}
                  </div>
                  {imgPreview && (
                    <button
                      className="btn-secondary"
                      style={{ marginTop: 8, alignSelf: "flex-start" }}
                      onClick={e => { e.stopPropagation(); setImgPreview(null); setForm(f => ({...f, imageBase64: ""})); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    >
                      ✕ Remove Image
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    style={{ display: "none" }}
                    onChange={handleImageChange}
                  />
                </div>

                {/* Row 3: Ingredients */}
                <div className="field-group" style={{ marginBottom: 24 }}>
                  <label>Ingredients / Recipe * <span style={{ fontSize: 11, fontWeight: 400, color: "var(--text-muted)" }}>(at least one required)</span></label>
                  {errors.ingredients && (
                    <div style={{
                      display: "flex", alignItems: "center", gap: 6,
                      background: "#fff3f3", border: "1.5px solid #e74c3c",
                      borderRadius: 8, padding: "8px 12px", marginBottom: 8,
                      fontSize: 13, color: "#c0392b", fontWeight: 500,
                    }}>
                      ⚠ {errors.ingredients}
                    </div>
                  )}
                  {inventoryItems.length === 0 ? (
                    <div style={{ padding: "16px", background: "var(--cream)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--text-muted)", border: "1.5px solid var(--border)" }}>
                      No inventory items found. Add items in the Inventory page first.
                    </div>
                  ) : (
                    <div className="ingredients-section">
                      <div className="ingredients-header">
                        Select ingredients and set amounts used per order
                      </div>
                      <div className="ingredients-list">
                        {inventoryItems.map(item => {
                          const checked = selectedIng.includes(item.id);
                          return (
                            <div key={item.id} className={`ing-row ${checked ? "selected" : ""}`}>
                              <div
                                className={`ing-checkbox-custom ${checked ? "checked" : ""}`}
                                onClick={() => toggleIngredient(item.id)}
                              />
                              <span className="ing-name" onClick={() => toggleIngredient(item.id)} style={{ cursor: "pointer" }}>
                                {item.name}
                              </span>
                              <input
                                className="ing-amount-input"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Amt"
                                disabled={!checked}
                                value={form.ingredientAmounts[item.id] || ""}
                                onChange={e => {
                                  const val = e.target.value;
                                  setForm(f => ({ ...f, ingredientAmounts: { ...f.ingredientAmounts, [item.id]: val } }));
                                  setErrors(v => { const n = {...v}; delete n[`ing_${item.id}`]; return n; });
                                }}
                              />
                              <span className="ing-unit">{item.unit}</span>
                              {errors[`ing_${item.id}`] && (
                                <span className="error-msg" style={{ fontSize: 10 }}>{errors[`ing_${item.id}`]}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="form-footer">
                  <button className="btn-secondary" onClick={closeForm}>Cancel</button>
                  <button className="btn-primary btn-success" onClick={handleSave}>
                    {editProduct ? "✓ Update Product" : "✓ Add Product"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VIEW MODAL */}
      {viewProduct && (
        <div className="modal-overlay">
          <div className="modal-card">
            {viewProduct.imageBase64 && (
              <img
                src={viewProduct.imageBase64}
                alt={viewProduct.name}
                style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: "var(--radius-md)", marginBottom: 16 }}
              />
            )}
            <h3>{viewProduct.name}</h3>
            <div className="modal-detail">
              <p><strong>Price:</strong> ₱{parseFloat(viewProduct.price).toFixed(2)}</p>
              <p>
                <strong>Category:</strong> {viewProduct.category}
                {viewProduct.category === "DRINKS" && viewProduct.sub ? ` · ${viewProduct.sub}` : ""}
              </p>
              {viewProduct.category === "BITES" && viewProduct.flavor && (
                <p><strong>Flavor:</strong> 🍴 {viewProduct.flavor}</p>
              )}
              {(viewProduct.recipe || []).length > 0 && (
                <p><strong>Recipe:</strong> {viewProduct.recipe.map(r => `${r.name} (${r.amount}${inventoryItems.find(i => i.id === r.inventoryId)?.unit || ""})`).join(", ")}</p>
              )}
            </div>
            <div className="modal-btns">
              <button className="btn-close" onClick={() => setViewProduct(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM — now handled by unified ConfirmDialog below */}

      {/* UNIFIED CONFIRM DIALOG */}
      {confirmAction && (
        <ConfirmDialog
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