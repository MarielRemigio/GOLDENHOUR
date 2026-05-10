import React, { useState, useCallback } from "react";
import "./Register.css";
import { useNavigate, Link } from "react-router-dom";
import { FaInstagram, FaFacebookF, FaPhoneAlt, FaEye, FaEyeSlash } from "react-icons/fa";
import logoImage from "../pages/logo1.png"; // Import the image

function RegisterTemp() {
  const [fullname, setFullname]               = useState("");
  const [email, setEmail]                     = useState("");
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms]     = useState(false);

  const [fullnameError, setFullnameError]                 = useState("");
  const [emailError, setEmailError]                       = useState("");
  const [passwordError, setPasswordError]                 = useState("");
  const [confirmPasswordError, setConfirmPasswordError]   = useState("");
  const [termsError, setTermsError]                       = useState("");
  const [successMessage, setSuccessMessage]               = useState("");

  const [showTerms, setShowTerms]                   = useState(false);
  const [showPassword, setShowPassword]             = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const navigate = useNavigate();

  /* ── Validators ── */
  const validateFullname = useCallback((name) => {
    if (!name.trim()) { setFullnameError("Full name is required"); return false; }
    if (!/^[A-Za-z\s]+$/.test(name)) { setFullnameError("Full name can only contain letters and spaces"); return false; }
    setFullnameError(""); return true;
  }, []);

  const validateEmail = useCallback((val) => {
    if (!val.trim()) { setEmailError("Email is required"); return false; }
    // Updated regex: accepts gmail.com, yahoo.com, and other domains with at least one letter before @
    if (!/^(?![0-9]+@(gmail|yahoo)\.com$)[A-Za-z0-9._%+-]+@(gmail\.com|yahoo\.com)/i.test(val)) {
      setEmailError("Email must contain at least one letter before @ and be a valid Gmail or Yahoo address"); 
      return false;
    }
    setEmailError(""); return true;
  }, []);

  const validatePassword = useCallback((pwd) => {
    if (!pwd)              { setPasswordError("Password is required"); return false; }
    if (pwd.length < 8)    { setPasswordError("Password must be at least 8 characters"); return false; }
    if (!/[A-Z]/.test(pwd)) { setPasswordError("Password needs an uppercase letter"); return false; }
    if (!/[a-z]/.test(pwd)) { setPasswordError("Password needs a lowercase letter"); return false; }
    if (!/[0-9]/.test(pwd)) { setPasswordError("Password needs a number"); return false; }
    if (!/[!@#$%^&*]/.test(pwd)) { setPasswordError("Password needs a special character (!@#$%^&*)"); return false; }
    setPasswordError(""); return true;
  }, []);

  const validateConfirmPassword = useCallback((val) => {
    if (!val)              { setConfirmPasswordError("Please confirm your password"); return false; }
    if (val !== password)  { setConfirmPasswordError("Passwords do not match"); return false; }
    setConfirmPasswordError(""); return true;
  }, [password]);

  /* ── Handlers ── */
  const handleFullnameKeyDown = (e) => {
    if (e.key.length === 1 && !/^[A-Za-z\s]$/.test(e.key)) e.preventDefault();
  };

  const handleFullnameChange = (e) => {
    const val = e.target.value.replace(/[^A-Za-z\s]/g, '');
    setFullname(val);
    validateFullname(val);
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    validateEmail(e.target.value);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    validatePassword(e.target.value);
    if (confirmPassword) validateConfirmPassword(confirmPassword);
  };

  const handleConfirmPasswordChange = (e) => {
    setConfirmPassword(e.target.value);
    validateConfirmPassword(e.target.value);
  };

  const handleTermsChange = (checked) => {
    setAgreedToTerms(checked);
    if (checked) setTermsError("");
  };

  const isFormValid = () =>
    !fullnameError && !emailError && !passwordError && !confirmPasswordError &&
    fullname && email && password && confirmPassword && agreedToTerms;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v1 = validateFullname(fullname);
    const v2 = validateEmail(email);
    const v3 = validatePassword(password);
    const v4 = validateConfirmPassword(confirmPassword);
    if (!agreedToTerms) { setTermsError("Please agree to the Terms and Conditions"); return; }
    if (!v1 || !v2 || !v3 || !v4) return;

    try {
      const response = await fetch("http://localhost:5000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullname, email, password }),
      });
      if (response.ok) {
        setSuccessMessage("Registered Successfully!");
        setTimeout(() => navigate("/"), 2000);
      } else {
        const data = await response.json();
        alert(data.error || "Registration failed");
      }
    } catch {
      alert("Server Error. Please try again later.");
    }
  };

  return (
    <div className="register-viewport">

      {/* ── Terms Modal ── */}
      {showTerms && (
        <div className="modal-overlay" onClick={() => setShowTerms(false)}>
          <div className="terms-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="terms-title">TERMS AND CONDITIONS</h2>
            <div className="terms-content">
              <p><b>Welcome to Golden Hour Cafe + Studio.</b> By registering an account and using our services, you agree to comply with and be bound by the following terms.</p>
              <p><b>1. Account Registration</b><br />
                <b>Eligibility:</b> You must provide accurate and complete information during registration.<br />
                <b>Security:</b> You are responsible for maintaining the confidentiality of your password.<br />
                <b>Communication:</b> By signing up, you agree to receive essential service-related emails.
              </p>
              <p><b>2. Cafe &amp; Studio Services</b><br />
                <b>Purchases:</b> All food and beverage sales are final once prepared.<br />
                <b>Studio Bookings:</b> Cancellations must be made at least 24 hours in advance for a full refund.<br />
                <b>Conduct:</b> We maintain a creative and respectful environment.
              </p>
              <p><b>3. Intellectual Property</b><br />
                Our logo, design, and "Golden Hour" branding are our property. You retain all rights to your creative work produced in our studio.
              </p>
              <p><b>4. Limitation of Liability:</b> Golden Hour Cafe + Studio is not responsible for personal items lost or stolen on our premises.</p>
              <p><b>5. Privacy Policy:</b> Your data is used solely for order fulfillment and account management. We do not sell your personal information.</p>
              <p><b>6. Changes to Terms:</b> We reserve the right to modify these terms at any time. Continued use constitutes acceptance.</p>
            </div>
            <button className="pill-next-btn" onClick={() => setShowTerms(false)}>I UNDERSTAND</button>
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
          <h1 className="welcome-text">WELCOME!</h1>
        </div>

        {/* Right side — register card */}
        <div className="register-card-wrapper">
          <div className="register-card">
            <h2 className="card-title">
              REGISTER
              <span className="card-title-logo" />
            </h2>

            <form onSubmit={handleSubmit}>
              {successMessage && <p className="success-msg">{successMessage}</p>}

              {/* Full Name */}
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={fullname}
                  onChange={handleFullnameChange}
                  onKeyDown={handleFullnameKeyDown}
                  placeholder="Enter your full name"
                  maxLength={50}
                  className={fullnameError ? "input-error" : ""}
                  autoComplete="name"
                />
                {fullnameError && <span className="field-error">{fullnameError}</span>}
              </div>

              {/* Email */}
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  placeholder="example@gmail.com or example@yahoo.com"
                  className={emailError ? "input-error" : ""}
                />
                {emailError && <span className="field-error">{emailError}</span>}
              </div>

              {/* Password */}
              <div className="form-group">
                <label>Password</label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={handlePasswordChange}
                    placeholder="At least 8 characters"
                    className={passwordError ? "input-error" : ""}
                    autoComplete="new-password"
                  />
                  <span className="toggle-eye" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
                {passwordError && <span className="field-error">{passwordError}</span>}
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label>Confirm Password</label>
                <div className="password-input-wrapper">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    placeholder="Confirm password"
                    className={confirmPasswordError ? "input-error" : ""}
                    autoComplete="new-password"
                  />
                  <span className="toggle-eye" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
                {confirmPasswordError && <span className="field-error">{confirmPasswordError}</span>}
              </div>

              {/* Terms */}
              <div className="terms-row">
                <input
                  type="checkbox"
                  id="terms-checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => handleTermsChange(e.target.checked)}
                />
                <label htmlFor="terms-checkbox">I agree to the&nbsp;</label>
                <span className="terms-link-text" onClick={(e) => { e.stopPropagation(); setShowTerms(true); }}>
                  Terms and Conditions
                </span>
                {termsError && <span className="terms-error">{termsError}</span>}
              </div>
              <center>
              <button
                type="submit"
                className="signup-button"
                disabled={!isFormValid()}
              >
                SIGN UP
              </button>
              </center>
            </form>

            <p className="footer-login-link">
              Already have an account? <Link to="/">Login</Link>
            </p>
          </div>
        </div>
      </div>

      {/* ── Bottom Bar ── */}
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

export default RegisterTemp;