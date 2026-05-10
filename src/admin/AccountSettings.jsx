import React, { useState, useEffect } from "react";
import "./accountsettings.css";

export default function AdminSettings() {
  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  // Modal state — supports info, success, error, and confirm types
  const [modal, setModal] = useState({
    show: false,
    message: "",
    type: "info",       // "info" | "success" | "error" | "confirm"
    onConfirm: null,    // callback for confirm dialogs
  });

  const [user, setUser] = useState({
    fullName: "",
    email: "",
    password: ""
  });

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser({
        fullName: storedUser.fullName || "",
        email: storedUser.email || "",
        password: ""
      });
    }
  }, []);

  // ── Helpers ──────────────────────────────────────────────

  const closeModal = () =>
    setModal({ show: false, message: "", type: "info", onConfirm: null });

  const triggerPopUp = (message, type = "info") =>
    setModal({ show: true, message, type, onConfirm: null });

  const triggerConfirm = (message, onConfirm) =>
    setModal({ show: true, message, type: "confirm", onConfirm });

  // ── Validation ───────────────────────────────────────────

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validatePassword = (password) =>
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const validateFullName = (name) =>
    name.trim().length >= 2 && name.trim().length <= 50;

  const validateForm = () => {
    const errors = {};

    if (!validateFullName(user.fullName))
      errors.fullName = "Full name must be 2–50 characters long";

    if (!user.email || !validateEmail(user.email))
      errors.email = "Please enter a valid email address";

    if (!user.password) {
      errors.password = "Password is required";
    } else if (!validatePassword(user.password)) {
      errors.password =
        "Password must be 8+ chars with uppercase, lowercase, number, and special character";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (user.password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Handlers ─────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Prevent numbers in Full Name
    const sanitizedValue =
      name === "fullName" ? value.replace(/[0-9]/g, "") : value;

    setUser({ ...user, [name]: sanitizedValue });

    if (validationErrors[name]) {
      setValidationErrors({ ...validationErrors, [name]: "" });
    }
  };

  const handleCancelEdit = () => {
    triggerConfirm(
      "Are you sure you want to cancel? Changes will be lost.",
      () => {
        setIsEditing(false);
        setConfirmPassword("");
        setValidationErrors({});
        const storedUser = JSON.parse(localStorage.getItem("user"));
        if (storedUser) {
          setUser({
            fullName: storedUser.fullName || "",
            email: storedUser.email || "",
            password: ""
          });
        }
      }
    );
  };

  const handleUpdate = () => {
    if (!validateForm()) {
      triggerPopUp("Please fix the errors below and try again.", "error");
      return;
    }

    triggerConfirm(
      "Are you sure you want to update your account? This cannot be undone.",
      () => {
        try {
          localStorage.setItem("user", JSON.stringify({ ...user }));
          triggerPopUp("Account Updated Successfully!", "success");
          setIsEditing(false);
          setConfirmPassword("");
          setValidationErrors({});
        } catch {
          triggerPopUp("Failed to update account. Please try again.", "error");
        }
      }
    );
  };

  // ── Sub-components ───────────────────────────────────────

  const PasswordToggleIcon = () => (
    <span
      className="password-icon"
      onClick={() => setShowPassword((prev) => !prev)}
      style={{ cursor: "pointer" }}
    >
      {showPassword ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </span>
  );

  const ModalIcon = ({ type }) => {
    if (type === "success")
      return (
        <div className="modal-icon modal-icon-success">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
      );
    if (type === "error")
      return (
        <div className="modal-icon modal-icon-error">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </div>
      );
    if (type === "confirm")
      return (
        <div className="modal-icon modal-icon-confirm">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
      );
    return (
      <div className="modal-icon modal-icon-info">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      </div>
    );
  };

  // ── Render ───────────────────────────────────────────────

  return (
    <div className="account-container">

      {/* ── Styled Modal ── */}
      {modal.show && (
        <div className="custom-modal-overlay" onClick={closeModal}>
          <div className="custom-modal-box" onClick={(e) => e.stopPropagation()}>
            <ModalIcon type={modal.type} />
            <p className={`modal-message modal-${modal.type}`}>
              {modal.message}
            </p>

            {modal.type === "confirm" ? (
              <div className="modal-btn-group">
                <button
                  className="modal-btn modal-btn-confirm"
                  onClick={() => {
                    closeModal();
                    modal.onConfirm?.();
                  }}
                >
                  YES
                </button>
                <button className="modal-btn modal-btn-cancel" onClick={closeModal}>
                  NO
                </button>
              </div>
            ) : (
              <button className="modal-btn modal-btn-ok" onClick={closeModal}>
                OK
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Account Card ── */}
      <div className="account-card">
        <h2 className="account-title-inside">
          {isEditing ? "EDIT ACCOUNT" : "ACCOUNT"}
        </h2>

        <div className="input-group">
          <div className="input-field-wrapper">
            <input
              type="text"
              name="fullName"
              value={user.fullName}
              onChange={handleChange}
              disabled={!isEditing}
              placeholder="Full Name"
              className={validationErrors.fullName ? "input-error" : ""}
            />
            {validationErrors.fullName && (
              <span className="error-message">{validationErrors.fullName}</span>
            )}
          </div>

          <div className="input-field-wrapper">
            <input
              type="email"
              name="email"
              value={user.email}
              onChange={handleChange}
              disabled={!isEditing}
              placeholder="Email"
              className={validationErrors.email ? "input-error" : ""}
            />
            {validationErrors.email && (
              <span className="error-message">{validationErrors.email}</span>
            )}
          </div>

          <div className="input-field-wrapper password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={user.password}
              onChange={handleChange}
              disabled={!isEditing}
              placeholder="Password"
              className={validationErrors.password ? "input-error" : ""}
              autoComplete="new-password"
            />
            {isEditing && <PasswordToggleIcon />}
            {validationErrors.password && (
              <span className="error-message">{validationErrors.password}</span>
            )}
          </div>

          {isEditing && (
            <div className="input-field-wrapper password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={validationErrors.confirmPassword ? "input-error" : ""}
                autoComplete="new-password"
              />
              <PasswordToggleIcon />
              {validationErrors.confirmPassword && (
                <span className="error-message">{validationErrors.confirmPassword}</span>
              )}
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="button-group">
            <button className="action-btn btn-primary" onClick={handleUpdate}>
              UPDATE ACCOUNT
            </button>
            <button className="action-btn btn-secondary" onClick={handleCancelEdit}>
              CANCEL
            </button>
          </div>
        ) : (
          <button className="action-btn btn-primary" onClick={() => setIsEditing(true)}>
            EDIT ACCOUNT
          </button>
        )}
      </div>

      {isEditing && (
        <div className="password-requirements">
          <small>
            Password must be 8+ characters with: uppercase, lowercase, number, special character
          </small>
        </div>
      )}
    </div>
  );
}