import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import DatePicker from "react-datepicker";
import {
  FaCalendarAlt,
  FaClock,
  FaChevronDown,
  FaAngleLeft,
  FaCheckCircle,
  FaExclamationCircle,
  FaEdit,
  FaBan,
} from "react-icons/fa";
import "react-datepicker/dist/react-datepicker.css";
import "./bookingform.css";
import { loadSettings, onSettingsChange } from "../admin/TimeAndDate";

/* ─────────────────────────────────────────────
   Helper: generate a reference number
───────────────────────────────────────────── */
const generateRefNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BKG-${timestamp}-${random}`;
};

const BUNDLE_PRICES = { bundleA: 290, bundleB: 490, bundleC: 850 };
const BUNDLE_LABELS = {
  bundleA: "Bundle A",
  bundleB: "Bundle B",
  bundleC: "Bundle C",
};

/* ─────────────────────────────────────────────
   Validation helpers
───────────────────────────────────────────── */
const PH_PHONE_REGEX = /^09\d{9}$/;

// Allows letters, single spaces, hyphens, apostrophes, and periods (for names like "St. John", "O'Brien", "Anne-Marie")
const NAME_REGEX = /^[a-zA-ZÀ-ÿ\s'\-.]+$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

const validateFullName = (value) => {
  const trimmed = value.trim();
  if (!trimmed)                         return "Full name is required.";
  if (trimmed.length < 2)               return "Full name must be at least 2 characters.";
  if (trimmed.length > 80)              return "Full name must not exceed 80 characters.";
  if (/\d/.test(trimmed))               return "Full name must not contain numbers.";
  if (!NAME_REGEX.test(trimmed))        return "Full name must not contain special characters (!, @, #, etc.).";
  if (/\s{2,}/.test(trimmed))          return "Full name must not have consecutive spaces.";
  if (/^[^a-zA-ZÀ-ÿ]/.test(trimmed))  return "Full name must start with a letter.";
  if (!/[a-zA-ZÀ-ÿ].*[a-zA-ZÀ-ÿ]/.test(trimmed)) return "Full name must contain at least a first and last name.";
  return "";
};

const validateEmail = (value) => {
  const trimmed = value.trim();
  if (!trimmed)                 return "Email address is required.";
  if (trimmed.length > 254)    return "Email address is too long.";
  if (!EMAIL_REGEX.test(trimmed)) return "Enter a valid email address (e.g. name@email.com).";
  return "";
};

const validatePhone = (value) => {
  const v = value.trim();
  if (!v)                       return "Mobile number is required.";
  if (!/^\d+$/.test(v))        return "Mobile number must contain digits only.";
  if (!v.startsWith("09"))     return "Mobile number must start with 09.";
  if (v.length !== 11)         return "Mobile number must be exactly 11 digits.";
  return "";
};

const validateAccountName = (value) => {
  const trimmed = value.trim();
  if (!trimmed)                         return "GCash account name is required.";
  if (trimmed.length < 2)               return "Account name must be at least 2 characters.";
  if (trimmed.length > 80)              return "Account name must not exceed 80 characters.";
  if (/\d/.test(trimmed))               return "Account name must not contain numbers.";
  if (!NAME_REGEX.test(trimmed))        return "Account name must not contain special characters.";
  if (/\s{2,}/.test(trimmed))          return "Account name must not have consecutive spaces.";
  if (/^[^a-zA-ZÀ-ÿ]/.test(trimmed))  return "Account name must start with a letter.";
  return "";
};

const validateGcashNumber = (value) => {
  const v = value.trim();
  if (!v)                       return "GCash number is required.";
  if (!/^\d+$/.test(v))        return "GCash number must contain digits only.";
  if (!v.startsWith("09"))     return "GCash number must start with 09.";
  if (v.length !== 11)         return "GCash number must be exactly 11 digits.";
  return "";
};

const validateTheme = (value) => {
  if (value.length > 100) return "Theme/concept must not exceed 100 characters.";
  return "";
};

/* ─────────────────────────────────────────────
   Other helpers
───────────────────────────────────────────── */
const calculateEndTime = (startTime) => {
  if (!startTime) return "";
  const [time, modifier] = startTime.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  let newHours = hours + 1;
  let newModifier = modifier;
  if (hours === 11) newModifier = modifier === "AM" ? "PM" : "AM";
  if (newHours > 12) newHours = newHours - 12;
  return `${newHours}:${String(minutes).padStart(2, "0")} ${newModifier}`;
};

const isTimeSlotInPast = (timeSlotLabel, dateStr) => {
  if (!dateStr || !timeSlotLabel) return false;
  const now = new Date();
  const [year, month, day] = dateStr.split("-").map(Number);
  const selectedLocalMidnight = new Date(year, month - 1, day);
  const todayLocalMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (selectedLocalMidnight.getTime() !== todayLocalMidnight.getTime()) return false;
  const timeMatch = timeSlotLabel.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!timeMatch) return false;
  let hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);
  const modifier = timeMatch[3].toUpperCase();
  if (modifier === "PM" && hours !== 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  const slotStartTime = new Date(year, month - 1, day, hours, minutes, 0);
  return slotStartTime < now;
};

/* ─────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────── */
const StepIndicator = ({ step }) => (
  <div className="step-indicator">
    {[1, 2, 3].map((s) => (
      <React.Fragment key={s}>
        <div className={`step-dot ${step >= s ? "active" : ""} ${step === s ? "current" : ""}`}>
          <span>{s}</span>
        </div>
        {s < 3 && <div className={`step-line ${step > s ? "filled" : ""}`} />}
      </React.Fragment>
    ))}
  </div>
);

const StepLabel = ({ step }) => {
  const labels = { 1: "Booking Details", 2: "Payment", 3: "Confirm" };
  return <p className="step-label">{labels[step] || ""}</p>;
};

const Modal = ({ children, zIndex = 1000 }) => (
  <div className="modal-overlay" style={{ zIndex }}>
    <div className="terms-modal-box">{children}</div>
  </div>
);

/* ─────────────────────────────────────────────
   Main Component
───────────────────────────────────────────── */
const BookingForm = ({ onBack }) => {
  const location = useLocation();
  const timeDropdownRef = useRef(null);

  /* ── State ── */
  const [step, setStep] = useState(1);
  const [receipt, setReceipt] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [showTimeDropdown, setShowTimeDropdown] = useState(false);

  // Modals
  const [showTerms, setShowTerms] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirmPayment, setShowConfirmPayment] = useState(false);

  // Edit mode in Step 3
  const [isEditing, setIsEditing] = useState(false);

  /* ── Admin Time & Date Settings ── */
  const [adminSettings, setAdminSettings] = useState(() => loadSettings());
  const [availableTimeSlots, setAvailableTimeSlots] = useState(() => loadSettings().availableTimes);
  const [unavailableDates, setUnavailableDates] = useState(() => loadSettings().unavailableList);
  const [bookingEnabled, setBookingEnabled] = useState(() => loadSettings().enableBooking);

  /* ── Form data ── */
  const [bookingDetails, setBookingDetails] = useState({
    fullname: "",
    email: "",
    number: "",
    theme: "",
    bundle: "",
    date: "",
    timeFrom: "",
    timeTo: "",
    time: "",
    agreedTerms1: false,
  });

  const [paymentDetails, setPaymentDetails] = useState({
    paymentType: "",
    accountName: "",
    gcashNumber: "",
    referenceNumber: "",
    agreedTerms2: false,
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [paymentErrors, setPaymentErrors] = useState({});

  /* ── Init & Effects ── */
  useEffect(() => {
    const loggedInEmail = localStorage.getItem("email");
    if (loggedInEmail)
      setBookingDetails((p) => ({ ...p, email: loggedInEmail }));
  }, []);

  useEffect(() => {
    if (location.state?.selectedBundle) {
      const map = { "Bundle A": "bundleA", "Bundle B": "bundleB", "Bundle C": "bundleC" };
      const val = map[location.state.selectedBundle];
      if (val) setBookingDetails((p) => ({ ...p, bundle: val }));
    }
  }, [location.state]);

  useEffect(() => {
    const apply = (s) => {
      setAdminSettings(s);
      if (Array.isArray(s.availableTimes)) setAvailableTimeSlots(s.availableTimes);
      if (Array.isArray(s.unavailableList)) setUnavailableDates(s.unavailableList);
      if (typeof s.enableBooking === "boolean") setBookingEnabled(s.enableBooking);
    };

    const fetchSettings = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/time-settings");
        const data = await res.json();
        if (data) apply(data);
      } catch {
        apply(loadSettings());
      }
    };
    fetchSettings();

    const unsub = onSettingsChange(apply);
    return unsub;
  }, []);

  useEffect(() => {
    if (!bookingDetails.date) return;
    fetch(`http://localhost:5000/api/booked-slots/${bookingDetails.date}`)
      .then((r) => r.json())
      .then((data) => setBookedSlots(data))
      .catch(() => setBookedSlots([]));
  }, [bookingDetails.date]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(e.target))
        setShowTimeDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── Handlers ── */
  const handleBookingChange = (e) => {
    const { name, value, type, checked } = e.target;
    setBookingDetails((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    // Clear field error on change, and re-validate inline for immediate feedback
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: "" }));
  };

  // Real-time name validation feedback (validates on every keystroke after first blur)
  const handleNameChange = (e) => {
    const { name, value } = e.target;
    // Block numeric input entirely — don't allow numbers to be typed
    if (/\d/.test(value)) {
      setFieldErrors((p) => ({ ...p, [name]: "Full name must not contain numbers." }));
      // Still update state but strip digits
      const stripped = value.replace(/\d/g, "");
      setBookingDetails((p) => ({ ...p, [name]: stripped }));
      return;
    }
    setBookingDetails((p) => ({ ...p, [name]: value }));
    if (fieldErrors[name]) {
      const err = validateFullName(value);
      setFieldErrors((p) => ({ ...p, [name]: err }));
    }
  };

  const handleAccountNameChange = (e) => {
    const { name, value } = e.target;
    if (/\d/.test(value)) {
      setPaymentErrors((p) => ({ ...p, [name]: "Account name must not contain numbers." }));
      const stripped = value.replace(/\d/g, "");
      setPaymentDetails((p) => ({ ...p, [name]: stripped }));
      return;
    }
    setPaymentDetails((p) => ({ ...p, [name]: value }));
    if (paymentErrors[name]) {
      const err = validateAccountName(value);
      setPaymentErrors((p) => ({ ...p, [name]: err }));
    }
  };

  const handlePaymentChange = (e) => {
    const { name, value, type, checked } = e.target;
    setPaymentDetails((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    if (paymentErrors[name]) setPaymentErrors((p) => ({ ...p, [name]: "" }));
  };

  const showError = (msg) => {
    setErrorMessage(msg);
    setShowErrorModal(true);
  };

  const calculateFinalAmount = () => {
    const base = BUNDLE_PRICES[bookingDetails.bundle] || 0;
    return paymentDetails.paymentType === "Downpayment" ? 100 : base;
  };

  const normalizeDateStr = (date) => {
    const iso = date.toISOString().split("T")[0];
    const long = date.toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric",
    });
    return [iso, long];
  };

  const isDateUnavailable = (date) => {
    const [iso, long] = normalizeDateStr(date);
    return unavailableDates.some(
      (u) => (u.date === iso || u.date === long) && u.time === "Whole Day"
    );
  };

  const isDateAllowed = (date) => {
    const day = date.getDay();
    if (adminSettings?.availableDays) {
      const ds = adminSettings.availableDays.toLowerCase();
      const dayMap = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
      const parts = ds.split("-").map((p) => p.trim().slice(0, 3));
      if (parts.length === 2) {
        const start = dayMap[parts[0]];
        const end = dayMap[parts[1]];
        if (start !== undefined && end !== undefined) {
          if (start <= end) {
            if (day < start || day > end) return false;
          } else {
            if (day < start && day > end) return false;
          }
        }
      }
    } else {
      if (date.getDay() === 0) return false;
    }
    if (isDateUnavailable(date)) return false;
    return true;
  };

  const isTimeSlotBlocked = (slotLabel) => {
    if (!bookingDetails.date) return false;
    const selectedLong = new Date(bookingDetails.date + "T00:00:00").toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric",
    });
    return unavailableDates.some((u) => {
      const matches = u.date === bookingDetails.date || u.date === selectedLong;
      if (!matches) return false;
      if (u.time === "Whole Day") return true;
      return u.time === slotLabel;
    });
  };

  /* ── Validation ── */
  const validateStep1 = () => {
    const errs = {};

    const nameErr = validateFullName(bookingDetails.fullname);
    if (nameErr) errs.fullname = nameErr;

    const emailErr = validateEmail(bookingDetails.email);
    if (emailErr) errs.email = emailErr;

    const phoneErr = validatePhone(bookingDetails.number);
    if (phoneErr) errs.number = phoneErr;

    const themeErr = validateTheme(bookingDetails.theme);
    if (themeErr) errs.theme = themeErr;

    if (!bookingDetails.bundle) errs.bundle = "Please select a bundle.";
    if (!bookingDetails.date)   errs.date   = "Please select a date.";
    if (!bookingDetails.time)   errs.time   = "Please select a time slot.";

    if (!bookingDetails.agreedTerms1)
      errs.agreedTerms1 = "You must accept the Terms and Conditions to proceed.";

    return errs;
  };

  const validateStep2 = () => {
    const errs = {};

    if (!paymentDetails.paymentType)
      errs.paymentType = "Please select a payment type.";

    const accountErr = validateAccountName(paymentDetails.accountName);
    if (accountErr) errs.accountName = accountErr;

    const gcashErr = validateGcashNumber(paymentDetails.gcashNumber);
    if (gcashErr) errs.gcashNumber = gcashErr;

    if (!paymentDetails.agreedTerms2)
      errs.agreedTerms2 = "You must agree to the Terms and Conditions to proceed.";

    return errs;
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    const errs = validateStep1();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      // Scroll to the first error
      const firstErrEl = document.querySelector(".field-error");
      if (firstErrEl) firstErrEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setFieldErrors({});
    setStep(2);
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    const errs = validateStep2();
    if (Object.keys(errs).length > 0) {
      setPaymentErrors(errs);
      return;
    }
    setPaymentErrors({});
    setShowConfirmPayment(true);
  };

  const onPaymentConfirm = () => {
    setShowConfirmPayment(false);
    const refNo = generateRefNumber();
    setPaymentDetails((p) => ({ ...p, referenceNumber: refNo }));
    const finalReceiptData = {
      ...bookingDetails,
      ...paymentDetails,
      referenceNumber: refNo,
      amount: calculateFinalAmount(),
      modeOfPayment: paymentDetails.paymentType,
      paymentStatus: "Paid",
    };
    setReceipt(finalReceiptData);
    setStep(3);
  };

  const confirmBooking = async () => {
    if (isEditing) {
      setReceipt((prev) => ({ ...prev, ...bookingDetails }));
      setIsEditing(false);
      return;
    }

    const today = new Date().toISOString().split("T")[0];

    const payload = {
      customerName:    receipt.fullname,
      email:           receipt.email,
      phoneNumber:     receipt.number,
      theme:           receipt.theme || "",
      bundle:          BUNDLE_LABELS[receipt.bundle] || receipt.bundle,
      date:            receipt.date,
      time:            receipt.time,
      paymentMethod:   "GCash",
      accountName:     receipt.accountName,
      gcashNumber:     receipt.gcashNumber,
      paymentType:     receipt.paymentType,
      referenceNumber: receipt.referenceNumber,
      paymentStatus:   "Upcoming",
      transactionDate: today,
      amount:          receipt.amount,
    };

    try {
      const res = await fetch("http://localhost:5000/api/submit-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowSuccessModal(true);
      } else {
        const err = await res.json().catch(() => ({}));
        showError("Booking submission failed: " + (err.error || "Please try again."));
      }
    } catch (error) {
      showError("Connection Error: " + error.message);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
  };

  /* ─────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────── */
  return (
    <div className="booking-main-container">

      {/* ── Error Modal ── */}
      {showErrorModal && (
        <Modal zIndex={3000}>
          <div className="modal-icon error-icon"><FaExclamationCircle /></div>
          <h2 className="terms-title">Notice</h2>
          <p style={{ color: "#3d2b1f", marginBottom: 20 }}>{errorMessage}</p>
          <button className="pill-next-btn" onClick={() => setShowErrorModal(false)}>OK</button>
        </Modal>
      )}

      {/* ── Terms Modal ── */}
      {showTerms && (
        <Modal zIndex={3500}>
          <h2 className="terms-title">TERMS AND CONDITIONS</h2>
          <div className="terms-content">
            <p><b>1. No Cancellation:</b> No cancellation is allowed upon booking.</p>
            <p><b>2. Late Arrivals:</b> The shoot clock starts at the scheduled time. If the Client is late, that time is deducted from the session.</p>
            <p><b>3. Studio Rules &amp; Conduct:</b> The Client is responsible for any damage to the studio, lighting equipment, or props.</p>
            <p><b>4. Safety:</b> The photographer is not liable for injuries sustained due to Client negligence.</p>
            <p><b>5. Booking and Payment:</b> A non-refundable down payment is required to secure your date.</p>
            <p><b>6. Balance:</b> The remaining balance must be paid in full before the shoot begins.</p>
          </div>
          <button className="pill-next-btn" onClick={() => setShowTerms(false)} style={{ marginTop: 20 }}>
            I UNDERSTAND
          </button>
        </Modal>
      )}

      {/* ── Confirm Payment Modal ── */}
      {showConfirmPayment && (
        <Modal zIndex={3000}>
          <h2 className="terms-title">Confirm Payment</h2>
          <div className="confirm-payment-details">
            <p><b>Payment Type:</b> {paymentDetails.paymentType}</p>
            <p><b>Amount:</b> ₱{calculateFinalAmount()}.00</p>
            <p><b>GCash Account:</b> {paymentDetails.accountName}</p>
            <p><b>GCash Number:</b> {paymentDetails.gcashNumber}</p>
          </div>
          <div className="modal-btn-row">
            <button className="pill-next-btn" onClick={onPaymentConfirm}>Confirm</button>
            <button
              className="edit-btn"
              style={{ flex: 1, borderRadius: 50, padding: "12px 20px", fontSize: 15 }}
              onClick={() => setShowConfirmPayment(false)}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* ── Success Modal ── */}
      {showSuccessModal && (
        <Modal zIndex={3000}>
          <div className="modal-icon success-icon"><FaCheckCircle /></div>
          <h2 className="terms-title">Booking Confirmed!</h2>
          <p style={{ color: "#3d2b1f", marginBottom: 8 }}>
            Your booking has been submitted successfully.
          </p>
          <p style={{ color: "#7a6552", fontSize: 14, marginBottom: 20 }}>
            Reference No: <b>{receipt?.referenceNumber}</b>
          </p>
          <button
            className="pill-next-btn"
            onClick={() => {
              setShowSuccessModal(false);
              if (onBack) onBack();
            }}
          >
            Done
          </button>
        </Modal>
      )}

      {/* ── Header ── */}
      <div className="booking-header">
        <StepIndicator step={step} />
        <StepLabel step={step} />
      </div>

      <div className="booking-form-wrapper">

        {/* ══════════════════════════════════════════
            STEP 1 — Booking Details
        ══════════════════════════════════════════ */}
        {step === 1 && (
          <form className="booking-grid-form" onSubmit={handleBookingSubmit} noValidate>

            {!bookingEnabled && (
              <div className="booking-disabled-banner">
                <FaBan style={{ marginRight: 8 }} />
                Online booking is currently disabled by the admin.
              </div>
            )}

            {/* Full Name */}
            <div className="pill-input-group">
              <label>FULL NAME <span className="required-star">*</span></label>
              <input
                type="text"
                name="fullname"
                value={bookingDetails.fullname}
                onChange={handleNameChange}
                onBlur={() => {
                  const err = validateFullName(bookingDetails.fullname);
                  setFieldErrors((p) => ({ ...p, fullname: err }));
                }}
                placeholder="Your full name (e.g. Maria Santos)"
                maxLength={80}
              />
              {fieldErrors.fullname && <span className="field-error">{fieldErrors.fullname}</span>}
            </div>

            {/* Email */}
            <div className="pill-input-group">
              <label>EMAIL ADDRESS <span className="required-star">*</span></label>
              <input
                type="email"
                name="email"
                value={bookingDetails.email}
                onChange={handleBookingChange}
                onBlur={() => {
                  const err = validateEmail(bookingDetails.email);
                  setFieldErrors((p) => ({ ...p, email: err }));
                }}
                placeholder="your@email.com"
                maxLength={254}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            {/* Mobile Number */}
            <div className="pill-input-group">
              <label>MOBILE NUMBER <span className="required-star">*</span></label>
              <input
                type="tel"
                name="number"
                value={bookingDetails.number}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 11) setBookingDetails((p) => ({ ...p, number: val }));
                  if (fieldErrors.number) {
                    const err = validatePhone(val);
                    setFieldErrors((p) => ({ ...p, number: err }));
                  }
                }}
                onBlur={() => {
                  const err = validatePhone(bookingDetails.number);
                  setFieldErrors((p) => ({ ...p, number: err }));
                }}
                placeholder="09XXXXXXXXX"
                maxLength={11}
              />
              {fieldErrors.number && <span className="field-error">{fieldErrors.number}</span>}
            </div>

            {/* Theme */}
            <div className="pill-input-group">
              <label>
                THEME / CONCEPT{" "}
                <span style={{ color: "#999", fontSize: 11 }}>(optional)</span>
              </label>
              <input
                type="text"
                name="theme"
                value={bookingDetails.theme}
                onChange={(e) => {
                  handleBookingChange(e);
                  const err = validateTheme(e.target.value);
                  setFieldErrors((p) => ({ ...p, theme: err }));
                }}
                placeholder="e.g. Fairy lights, Minimalist, Vintage..."
                maxLength={100}
              />
              {fieldErrors.theme && <span className="field-error">{fieldErrors.theme}</span>}
            </div>

            {/* Bundle */}
            <div className="pill-input-group select-wrapper">
              <label>BUNDLE <span className="required-star">*</span></label>
              <select name="bundle" value={bookingDetails.bundle} onChange={handleBookingChange}>
                <option value="">Select Bundle</option>
                <option value="bundleA">Bundle A — ₱290</option>
                <option value="bundleB">Bundle B — ₱490</option>
                <option value="bundleC">Bundle C — ₱850</option>
              </select>
              <FaChevronDown className="select-icon" />
              {fieldErrors.bundle && <span className="field-error">{fieldErrors.bundle}</span>}
            </div>

            {/* Date Picker */}
            <div className="pill-input-group">
              <label><FaCalendarAlt style={{ marginRight: 6 }} />DATE <span className="required-star">*</span></label>
              <DatePicker
                selected={selectedDate}
                onChange={(date) => {
                  setSelectedDate(date);
                  const iso = date.toLocaleDateString("en-CA");
                  setBookingDetails((p) => ({ ...p, date: iso, time: "", timeFrom: "", timeTo: "" }));
                  if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: "" }));
                }}
                minDate={new Date()}
                filterDate={isDateAllowed}
                placeholderText="Select a date"
                dateFormat="MMMM d, yyyy"
                className="datepicker-input"
              />
              {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
            </div>

            {/* Time Slot Dropdown */}
            <div className="pill-input-group" ref={timeDropdownRef}>
              <label><FaClock style={{ marginRight: 6 }} />TIME SLOT <span className="required-star">*</span></label>
              <div
                className={`custom-time-select ${!bookingDetails.date ? "disabled" : ""} ${bookingDetails.time ? "has-value" : "placeholder"}`}
                onClick={() => { if (bookingDetails.date) setShowTimeDropdown((v) => !v); }}
              >
                <span style={{ color: bookingDetails.time ? "var(--bark)" : "#bfab96", fontWeight: bookingDetails.time ? 500 : 400 }}>
                  {bookingDetails.time || "Select a time slot"}
                </span>
                <FaChevronDown />
              </div>

              {showTimeDropdown && (
                <div className="time-dropdown">
                  {availableTimeSlots.length === 0 ? (
                    <div className="time-option disabled">No time slots configured.</div>
                  ) : (
                    availableTimeSlots.map((slot) => {
                      const label      = typeof slot === "string" ? slot : slot.label || slot.time;
                      const isBooked   = bookedSlots.includes(label);
                      const isBlocked  = isTimeSlotBlocked(label);
                      const isPast     = isTimeSlotInPast(label, bookingDetails.date);
                      const unavailable = isBooked || isBlocked || isPast;

                      return (
                        <div
                          key={label}
                          className={`time-option ${unavailable ? "disabled" : ""} ${bookingDetails.time === label ? "selected" : ""}`}
                          onClick={() => {
                            if (unavailable) return;
                            setBookingDetails((p) => ({
                              ...p,
                              time: label,
                              timeFrom: label,
                              timeTo: calculateEndTime(label),
                            }));
                            if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: "" }));
                            setShowTimeDropdown(false);
                          }}
                        >
                          {label}
                          {isBooked  && <span className="slot-tag booked">Booked</span>}
                          {isBlocked && !isBooked && <span className="slot-tag blocked">Unavailable</span>}
                          {isPast    && !isBooked && !isBlocked && <span className="slot-tag past">Past</span>}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
              {fieldErrors.time && <span className="field-error">{fieldErrors.time}</span>}
            </div>

            {/* Terms checkbox */}
            <label className="terms-checkbox">
              <input
                type="checkbox"
                name="agreedTerms1"
                checked={bookingDetails.agreedTerms1}
                onChange={handleBookingChange}
              />
              <span>
                I agree to the{" "}
                <span className="terms-link" onClick={(e) => { e.preventDefault(); setShowTerms(true); }}>
                  Terms and Conditions
                </span>
              </span>
            </label>
            {fieldErrors.agreedTerms1 && <span className="field-error">{fieldErrors.agreedTerms1}</span>}

            <div className="button-full-width">
              <button
                type="submit"
                className="pill-next-btn"
                disabled={!bookingEnabled}
                style={!bookingEnabled ? { opacity: 0.5, cursor: "not-allowed" } : {}}
              >
                NEXT →
              </button>
            </div>
          </form>
        )}

        {/* ══════════════════════════════════════════
            STEP 2 — Payment
        ══════════════════════════════════════════ */}
        {step === 2 && (
          <form className="booking-grid-form step2-form" onSubmit={handlePaymentSubmit} noValidate>
            <button type="button" className="back-arrow-btn" onClick={() => setStep(1)}>
              <FaAngleLeft /> Back to Details
            </button>

            <div className="payment-info-banner">
              <p>
                📅 <b>{formatDate(bookingDetails.date)}</b>
                &nbsp;|&nbsp; 🕐 <b>{bookingDetails.time}</b>
                &nbsp;|&nbsp; 📦 <b>{BUNDLE_LABELS[bookingDetails.bundle]}</b>
              </p>
            </div>

            <div className="payment-full-col">
              {/* Payment Type */}
              <div className="pill-input-group select-wrapper">
                <label>PAYMENT TYPE <span className="required-star">*</span></label>
                <select name="paymentType" value={paymentDetails.paymentType} onChange={handlePaymentChange}>
                  <option value="">Select Payment Type</option>
                  <option value="Full Payment">Full Payment (₱{BUNDLE_PRICES[bookingDetails.bundle] || 0})</option>
                  <option value="Downpayment">Downpayment (₱100)</option>
                </select>
                <FaChevronDown className="select-icon" />
                {paymentErrors.paymentType && <span className="field-error">{paymentErrors.paymentType}</span>}
              </div>

              {paymentDetails.paymentType && (
                <div className="amount-preview-box">
                  <span>Amount to Pay:</span>
                  <strong>₱{calculateFinalAmount()}.00</strong>
                </div>
              )}

              {/* Account Name */}
              <div className="pill-input-group">
                <label>ACCOUNT NAME <span className="required-star">*</span></label>
                <input
                  type="text"
                  name="accountName"
                  value={paymentDetails.accountName}
                  onChange={handleAccountNameChange}
                  onBlur={() => {
                    const err = validateAccountName(paymentDetails.accountName);
                    setPaymentErrors((p) => ({ ...p, accountName: err }));
                  }}
                  placeholder="Name on your GCash account"
                  maxLength={80}
                />
                {paymentErrors.accountName && <span className="field-error">{paymentErrors.accountName}</span>}
              </div>

              {/* GCash Number */}
              <div className="pill-input-group">
                <label>GCASH NUMBER <span className="required-star">*</span></label>
                <input
                  type="tel"
                  name="gcashNumber"
                  value={paymentDetails.gcashNumber}
                  placeholder="09XXXXXXXXX"
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (val.length <= 11) setPaymentDetails((p) => ({ ...p, gcashNumber: val }));
                    if (paymentErrors.gcashNumber) {
                      const err = validateGcashNumber(val);
                      setPaymentErrors((p) => ({ ...p, gcashNumber: err }));
                    }
                  }}
                  onBlur={() => {
                    const err = validateGcashNumber(paymentDetails.gcashNumber);
                    setPaymentErrors((p) => ({ ...p, gcashNumber: err }));
                  }}
                  maxLength={11}
                />
                {paymentErrors.gcashNumber && <span className="field-error">{paymentErrors.gcashNumber}</span>}
              </div>

              {/* Terms */}
              <label className="terms-checkbox">
                <input
                  type="checkbox"
                  name="agreedTerms2"
                  checked={paymentDetails.agreedTerms2}
                  onChange={handlePaymentChange}
                />
                <span>
                  I agree to the{" "}
                  <span className="terms-link" onClick={(e) => { e.preventDefault(); setShowTerms(true); }}>
                    Terms and Conditions
                  </span>
                </span>
              </label>
              {paymentErrors.agreedTerms2 && <span className="field-error">{paymentErrors.agreedTerms2}</span>}
            </div>

            <div className="button-full-width">
              <button type="submit" className="pill-next-btn">PROCEED TO PAYMENT →</button>
            </div>
          </form>
        )}

        {/* ══════════════════════════════════════════
            STEP 3 — Review & Confirm
        ══════════════════════════════════════════ */}
        {step === 3 && receipt && (
          <div className="receipt-review-box">
            <h3 className="review-title">
              {isEditing ? "✏️ Edit Your Information" : "📋 Review Your Booking"}
            </h3>

            {isEditing ? (
              <div className="edit-mode-form">
                <div className="edit-grid">
                  <div className="pill-input-group">
                    <label>FULL NAME</label>
                    <input
                      type="text"
                      name="fullname"
                      value={bookingDetails.fullname}
                      onChange={handleNameChange}
                      maxLength={80}
                    />
                    {fieldErrors.fullname && <span className="field-error">{fieldErrors.fullname}</span>}
                  </div>
                  <div className="pill-input-group">
                    <label>EMAIL</label>
                    <input
                      type="email"
                      name="email"
                      value={bookingDetails.email}
                      onChange={handleBookingChange}
                      maxLength={254}
                    />
                    {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
                  </div>
                  <div className="pill-input-group">
                    <label>MOBILE NUMBER</label>
                    <input
                      type="tel"
                      name="number"
                      value={bookingDetails.number}
                      maxLength={11}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        if (val.length <= 11) setBookingDetails((p) => ({ ...p, number: val }));
                      }}
                    />
                  </div>
                  <div className="pill-input-group">
                    <label>THEME</label>
                    <input
                      type="text"
                      name="theme"
                      value={bookingDetails.theme}
                      onChange={handleBookingChange}
                      maxLength={100}
                    />
                  </div>
                </div>
                <p className="edit-note">
                  ⚠️ Date, time, bundle, and payment cannot be changed.
                  <br />To change those, please go back to Step 1.
                </p>
                <div className="review-action-buttons">
                  <button className="edit-btn" onClick={() => setIsEditing(false)}>Cancel Edit</button>
                  <button
                    className="confirm-final-btn"
                    onClick={() => {
                      // Validate all editable fields before saving
                      const nameErr  = validateFullName(bookingDetails.fullname);
                      const emailErr = validateEmail(bookingDetails.email);
                      const phoneErr = validatePhone(bookingDetails.number);
                      const themeErr = validateTheme(bookingDetails.theme);

                      const errs = {};
                      if (nameErr)  errs.fullname = nameErr;
                      if (emailErr) errs.email    = emailErr;
                      if (phoneErr) errs.number   = phoneErr;
                      if (themeErr) errs.theme    = themeErr;

                      if (Object.keys(errs).length > 0) {
                        setFieldErrors(errs);
                        return;
                      }

                      setReceipt((prev) => ({
                        ...prev,
                        fullname: bookingDetails.fullname,
                        email:    bookingDetails.email,
                        number:   bookingDetails.number,
                        theme:    bookingDetails.theme,
                      }));
                      setFieldErrors({});
                      setIsEditing(false);
                    }}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="receipt-card">
                  <div className="receipt-ref-banner">
                    <span>Reference No.</span>
                    <strong>{receipt.referenceNumber}</strong>
                  </div>
                  <div className="receipt-summary-grid">
                    <div className="summary-col">
                      <p><span className="receipt-label">Name</span><span className="receipt-value">{receipt.fullname}</span></p>
                      <p><span className="receipt-label">Email</span><span className="receipt-value">{receipt.email}</span></p>
                      <p><span className="receipt-label">Mobile</span><span className="receipt-value">{receipt.number}</span></p>
                      {receipt.theme && (
                        <p><span className="receipt-label">Theme</span><span className="receipt-value">{receipt.theme}</span></p>
                      )}
                    </div>
                    <div className="summary-col">
                      <p><span className="receipt-label">Bundle</span><span className="receipt-value">{BUNDLE_LABELS[receipt.bundle]}</span></p>
                      <p><span className="receipt-label">Date</span><span className="receipt-value">{formatDate(receipt.date)}</span></p>
                      <p><span className="receipt-label">Time</span><span className="receipt-value">{receipt.time}</span></p>
                      <p><span className="receipt-label">Payment</span><span className="receipt-value">{receipt.modeOfPayment}</span></p>
                      <p><span className="receipt-label">Amount</span><span className="receipt-value receipt-amount">₱{receipt.amount}.00</span></p>
                    </div>
                  </div>
                </div>
                <div className="review-action-buttons">
                  <button
                    className="edit-btn"
                    onClick={() => {
                      setIsEditing(true);
                      setBookingDetails((p) => ({
                        ...p,
                        fullname: receipt.fullname,
                        email:    receipt.email,
                        number:   receipt.number,
                        theme:    receipt.theme || "",
                      }));
                    }}
                  >
                    <FaEdit style={{ marginRight: 6 }} /> Edit Info
                  </button>
                  <button className="confirm-final-btn" onClick={confirmBooking}>
                    ✓ Confirm Booking
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingForm;