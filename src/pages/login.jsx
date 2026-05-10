import React, { useState, useEffect, useCallback } from "react";
import "./login.css";
import { useNavigate } from "react-router-dom";
import { FaInstagram, FaFacebookF, FaPhoneAlt, FaEye, FaEyeSlash } from "react-icons/fa";
import { useAuth } from "../App";
import logoImage from "../pages/logo1.png"; // Import the image

function Login() {
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState("");
  const [showSuccess, setShowSuccess]   = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleEmailChange = useCallback((e) => {
    setEmail(e.target.value.trim().toLowerCase());
    setError("");
  }, []);

  const handlePasswordChange = useCallback((e) => {
    setPassword(e.target.value);
    setError("");
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const trimmedEmail    = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setError("Please enter both email and password");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password: trimmedPassword }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        login(data.user);
        setShowSuccess(true);
        setEmail("");
        setPassword("");
      } else {
        setError(data.error || "Invalid credentials. Please check your email and password.");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Network error. Please check if server is running on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  const handleCloseDialog = () => {
    setShowSuccess(false);
    const storedUser = localStorage.getItem("user");
    const userRole   = storedUser ? JSON.parse(storedUser)?.role : "customer";

    switch (userRole) {
      case "admin":  navigate("/admin/admindashboard");  break;
      case "staff":  navigate("/staff/staffdashboard");  break;
      default:       navigate("/dashboard");
    }
  };

  useEffect(() => {
    const emailInput = document.querySelector('input[type="email"]');
    if (emailInput) emailInput.focus();
  }, []);

  return (
    <div className="login-main-container">

      {/* ── Success Modal ── */}
      {showSuccess && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-icon">✔️</div>
            <h3>Login Successful!</h3>
            <p>Welcome back to Golden Hour Cafe.</p>
            <button className="modal-btn" onClick={handleCloseDialog} disabled={loading}>
              CONTINUE
            </button>
          </div>
        </div>
      )}

      {/* ── Body: left branding + right card ── */}
      <div className="login-body">

        {/* Left side — Image logo + welcome text */}
        <div className="left-side">
          <img 
            src={logoImage} 
            alt="Golden Hour Cafe Logo"
            className="brand-logo-img"
          />

          <h1 className="welcomeLOG-text">WELCOME BACK!</h1>
        </div>

        {/* Right side — login card */}
        <div className="login-card-wrapper">
          <div className="login-box">
            <h2 className="login-title">
              LOGIN
              <span className="login-title-logo" />
            </h2>

            <form onSubmit={handleSubmit} className="login-form">

              {/* Error message — inside form, above inputs */}
              {error && <p className="error-msg">{error}</p>}

              {/* Email */}
              <div className="input-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  className={`pill-input${error ? " error-input" : ""}`}
                  placeholder="Enter your email"
                  disabled={loading}
                  required
                />
              </div>

              {/* Password */}
              <div className="input-group">
                <label htmlFor="password">Password</label>
                <div className="password-wrapper-login">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={handlePasswordChange}
                    className={`pill-input${error ? " error-input" : ""}`}
                    placeholder="Enter your password"
                    disabled={loading}
                    required
                  />
                  <span
                    className="eye-toggle-login"
                    onClick={() => !loading && setShowPassword(!showPassword)}
                    style={{ cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.5 : 1 }}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className={`login-btn${loading ? " loading" : ""}`}
                disabled={loading}
              >
                {loading ? "LOGGING IN..." : "LOG IN"}
              </button>
            </form>

            <p className="footer-text">
              Don't have an account?<br />
              <span className="signup-link" onClick={() => navigate("/register")}>
                SIGN UP NOW
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Bottom bar — social links + phone (matches screenshot) ── */}
      <div className="bottom-bar">
        <a href="https://www.instagram.com/goldenhour.cafestudio" target="_blank" rel="noreferrer">
          <div className="icon-circle ig-bg"><FaInstagram /></div>
          <span>Instagram Page</span>
        </a>
        <a href="https://www.facebook.com/share/1HgVC3y7jN/" target="_blank" rel="noreferrer">
          <div className="icon-circle fb-bg"><FaFacebookF /></div>
          <span>Facebook Page</span>
        </a>
        <div className="phone-item">
          <div className="phone-circle"><FaPhoneAlt /></div>
          <span>0976 045 9740</span>
        </div>
      </div>

    </div>
  );
}

export default Login;