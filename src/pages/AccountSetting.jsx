import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { HiArrowUturnLeft } from "react-icons/hi2";
import "./accountsetting.css";

const AccountSetting = ({ userData, isEditing, setIsEditing, onInputChange, onSave, onBack }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");

  const [modal, setModal] = useState({ show: false, message: "", type: "" });

  const triggerModal = (message, type = "error") => {
    setModal({ show: true, message, type });
  };

  const handleActionClick = () => {
    if (!isEditing) {
      setIsEditing(true);
    } else {
      if (!userData.fullname?.trim()) return triggerModal("Full Name is required.");
      if (!userData.email?.trim()) return triggerModal("Email is required.");
      if (!userData.password) return triggerModal("Password is required.");
      if (confirmPassword !== userData.password) return triggerModal("Passwords do not match.");
      triggerModal("Are you sure you want to save these changes?", "confirm");
    }
  };

  const proceedWithSave = async () => {
    setModal({ ...modal, show: false });
    try {
      await onSave();
      setIsEditing(false);
      setConfirmPassword("");
    } catch (error) {
      triggerModal("Failed to save changes. Please try again.");
    }
  };

  return (
    <div className="account-container">
      <div className="account-box">

        <div className="account-heading">
          <span className="account-heading-label">Account Settings</span>
        </div>

        <div className="form-content">

          {/* Full Name */}
          <div className="field-group">
            <label>Full Name</label>
            <input
              type="text"
              name="fullname"
              value={userData.fullname || ""}
              disabled={!isEditing}
              onChange={onInputChange}
              className={`pill-input-field${!isEditing ? " disabled-field" : ""}`}
              placeholder="Enter your full name"
            />
          </div>

          {/* Email */}
          <div className="field-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={userData.email || ""}
              disabled={!isEditing}
              onChange={onInputChange}
              className={`pill-input-field${!isEditing ? " disabled-field" : ""}`}
              placeholder="Enter your email"
            />
          </div>

          {/* Password */}
          <div className="field-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={userData.password || ""}
                disabled={!isEditing}
                onChange={onInputChange}
                className={`pill-input-field${!isEditing ? " disabled-field" : ""}`}
                placeholder="Enter password"
              />
              <span className="eye-trigger" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>

          {/* Confirm Password - only when editing */}
          {isEditing && (
            <div className="field-group field-group--animate">
              <label>Confirm Password</label>
              <div className="password-wrapper">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pill-input-field"
                  placeholder="Re-enter password"
                />
                <span className="eye-trigger" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>
            </div>
          )}

          <div className="btn-row">
            <button
              className={`action-toggle-btn${isEditing ? " action-toggle-btn--save" : ""}`}
              onClick={handleActionClick}
            >
              {isEditing ? "Save Changes" : "Edit"}
            </button>
          </div>

        </div>

        <button className="back-nav-btn" onClick={onBack} title="Go Back">
          <HiArrowUturnLeft />
        </button>

      </div>

      {/* Modal */}
      {modal.show && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal({ show: false })}>
          <div className="modal-content">
            <div className={`modal-icon-circle${modal.type === "confirm" ? " modal-icon-circle--confirm" : " modal-icon-circle--error"}`}>
              {modal.type === "confirm" ? "?" : "!"}
            </div>
            <h3>{modal.type === "confirm" ? "Confirm Changes" : "Notice"}</h3>
            <p>{modal.message}</p>
            <div className="modal-actions">
              {modal.type === "confirm" ? (
                <>
                  <button className="modal-btn confirm" onClick={proceedWithSave}>Yes, Save</button>
                  <button className="modal-btn cancel" onClick={() => setModal({ show: false })}>Cancel</button>
                </>
              ) : (
                <button className="modal-btn confirm" onClick={() => setModal({ show: false })}>Got it</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountSetting;