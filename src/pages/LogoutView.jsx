import React from "react";
import "./logoutview.css";

const LogoutView = ({ onConfirm, onCancel }) => {
  return (
    <div className="logout-view-wrapper">
      <div className="logout-confirmation-card">
        <div className="logout-icon">↩</div>
        <p className="logout-question">Are you sure you want to log out?</p>
        <p className="logout-subtitle">You will need to sign in again to continue</p>
        <div className="logout-action-btns">
          <button className="btn-yes" onClick={onConfirm}>
            YES
          </button>
          <button className="btn-no" onClick={onCancel}>
            NO
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutView;