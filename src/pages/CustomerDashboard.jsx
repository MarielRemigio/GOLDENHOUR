import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaUser, FaHistory, FaInfoCircle, FaSignOutAlt, FaHome, FaTrashAlt } from "react-icons/fa";
import "./dashboard.css";
import "./accountsetting.css";
import LogoutView from "./LogoutView";
import BookingHistory from "./BookingHistory";
import BookingForm from "./BookingForm";
import AccountSettings from "./AccountSetting";
import AboutUs from "./AboutUs";
import Bundles_2 from "./Bundles";
import logo from "./logo.jpg";
import { useAuth } from "../App";

function CustomerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth(); // ✅ Use auth context user

  // Get email from auth context first, then fallback
  const initialEmail = user?.email || 
                      location.state?.email || 
                      localStorage.getItem("email") || "";
  
  const [originalEmail, setOriginalEmail] = useState(initialEmail);
  const [userData, setUserData] = useState({ 
    fullname: "", 
    email: initialEmail, 
    address: "", 
    password: "" 
  });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [currentView, setCurrentView] = useState("main");

  const displayName = userData.fullname || 
                     (userData.email ? userData.email.split("@")[0] : "User");
  const emailPrefix = userData.email ? userData.email.split("@")[0] : "User";

  // ✅ Improved user data fetch with error handling
  const fetchUserData = useCallback(async (email) => {
    if (!email) {
      console.warn("❌ No email provided for user fetch");
      return;
    }

    try {
      console.log("🔄 Fetching user data for:", email);
      const response = await fetch(`http://localhost:5000/api/user/${encodeURIComponent(email)}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log("✅ User data loaded:", data);
      
      setUserData({
        fullname: data.fullname || "",
        email: data.email || email,
        address: data.address || "",
        password: data.password || ""
      });
    } catch (error) {
      console.error("❌ Error fetching user data:", error);
      
      if (error.message.includes("404")) {
        // User not found - redirect to login
        logout();
        navigate("/login", { replace: true, state: { error: "User not found" } });
      }
    } finally {
      setLoading(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    if (initialEmail) {
      fetchUserData(initialEmail);
    } else {
      console.error("❌ No email found - redirecting to login");
      logout();
      navigate("/login", { replace: true });
    }
  }, [initialEmail, fetchUserData, logout, navigate]);

  // ✅ Improved save with better error handling
  const handleSaveAccountSettings = async () => {
    if (!originalEmail) {
      alert("No account found to update.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/user/update/${encodeURIComponent(originalEmail)}`, 
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        }
      );

      const data = await response.json();
      
      if (response.ok && data.success) {
        alert("✅ Account updated successfully!");
        setIsEditing(false);
        setOriginalEmail(userData.email);
        
        // Update localStorage and auth context
        localStorage.setItem("email", userData.email);
        if (user) {
          localStorage.setItem("user", JSON.stringify({ ...user, email: userData.email }));
        }
      } else {
        alert(`Error: ${data.error || "Failed to update account"}`);
      }
    } catch (error) {
      console.error("❌ Update error:", error);
      alert("Server error. Please try again.");
    }
  };

  // ✅ Improved delete with double confirmation
  const handleDeleteAccount = async () => {
    if (!userData.email) {
      alert("No account found to delete.");
      setShowDeleteConfirm(false);
      return;
    }

    try {
      console.log("🗑️ Deleting account:", userData.email);
      const response = await fetch(
        `http://localhost:5000/api/user/delete/${encodeURIComponent(userData.email)}`, 
        { method: "DELETE" }
      );

      const data = await response.json();
      
      if (response.ok && data.success) {
        console.log("✅ Account deleted successfully");
        alert("✅ Account & bookings deleted permanently!");
        logout();
        navigate("/login", { replace: true });
      } else {
        alert(`❌ Delete failed: ${data.error || "Unknown error"}`);
      }
    } catch (error) {
      console.error("❌ Delete error:", error);
      alert("Server error. Please try again.");
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleLogoutConfirm = () => {
    console.log("👋 Logging out user:", displayName);
    logout();
    navigate("/login", { replace: true });
  };

  // Show loading state
  if (loading) {
    return (
      <div className="dashboard-page loading-screen">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="main-layout">
        <aside className="right-sidebar">
          <div className="dark-circle">
            <img src={logo} alt="Golden Hour Logo" className="logo-img-sidebar" />
          </div>
          <div>
            <p className="sidebar-brand">Golden Hour Cafe • Studio</p>
          </div>
          <nav className="nav-links">
            <button 
              className={currentView === "account" ? "active" : ""} 
              onClick={() => setCurrentView("account")}
              disabled={loading}
            >
              <FaUser /> Account Setting
            </button>
            <button 
              className={currentView === "history" ? "active" : ""} 
              onClick={() => setCurrentView("history")}
              disabled={loading}
            >
              <FaHistory /> History
            </button>
            <button 
              className={currentView === "about" ? "active" : ""} 
              onClick={() => setCurrentView("about")}
              disabled={loading}
            >
              <FaInfoCircle /> About Us
            </button>
            <button
              className={`delete-account-btn ${currentView === "delete" ? "active" : ""}`}
              onClick={() => setShowDeleteConfirm(true)}
              disabled={loading}
            >
              <FaTrashAlt /> Delete Account
            </button>
            <button 
              onClick={() => setShowLogoutConfirm(true)}
              disabled={loading}
            >
              <FaSignOutAlt /> Log Out
            </button>
          </nav>
        </aside>

        <div className="content-area-wrapper">
          <header className="upper-bar">
            <div className="home-icon-container" onClick={() => setCurrentView("main")}>
              <FaHome className="home-icon-btn" />
            </div>
            <div className="user-profile-info">
              <h3>{displayName}</h3>
              <p> {userData.email}</p>
            </div>
          </header>

          <main className="content-area">
            {currentView === "main" && (
              <div className="main-content-stack">
                <div className="centered-buttons-container">
                  <div className="action-buttons">
                    <button className="bp-button" onClick={() => setCurrentView("booking")}>
                      BOOK NOW
                    </button>
                    <button className="bp-button" onClick={() => setCurrentView("bundles")}>
                      BUNDLES
                    </button>
                  </div>
                </div>
                <h2 className="welcome-user-text">
                  WELCOME, {displayName.toUpperCase()}!
                </h2>
              </div>
            )}

            {currentView === "booking" && (
              <BookingForm onBack={() => setCurrentView("main")} />
            )}

            {currentView === "bundles" && (
              <Bundles_2 onBack={() => setCurrentView("main")} />
            )}

            {currentView === "account" && (
              <AccountSettings
                userData={userData}
                isEditing={isEditing}
                setIsEditing={setIsEditing}
                onInputChange={(e) => setUserData({ ...userData, [e.target.name]: e.target.value })}
                onSave={handleSaveAccountSettings}
                onBack={() => setCurrentView("main")}
              />
            )}

            {currentView === "history" && (
              <BookingHistory email={userData.email} onBack={() => setCurrentView("main")} />
            )}

            {currentView === "about" && (
              <AboutUs onBack={() => setCurrentView("main")} />
            )}
          </main>
        </div>
      </div>

      {/* Logout Confirmation */}
      {showLogoutConfirm && (
        <LogoutView
          onConfirm={handleLogoutConfirm}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="modal-overlay">
          <div className="delete-confirm-modal">
            <div className="delete-icon">⚠️</div>
            <h3>Delete Account</h3>
            <p>
              Are you <strong>absolutely sure</strong> you want to permanently delete your account,{" "}
              <strong>{displayName}</strong> (@{emailPrefix})?
            </p>
            <div className="warning-box">
              <p className="warning-text">This action <strong>CANNOT be undone</strong> and will:</p>
              <ul className="delete-warning-list">
                <li>🗑️ Delete your entire account</li>
                <li>📝 Remove all booking history</li>
                <li>🔓 Clear all personal information</li>
              </ul>
            </div>
            <div className="modal-buttons">
              <button className="danger-btn" onClick={handleDeleteAccount}>
                <FaTrashAlt /> Yes, Permanently Delete
              </button>
              <button className="cancel-btn" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboard;