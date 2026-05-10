import React, { useState } from "react";
import "./timeanddate.css";
import { FaClock, FaTrash } from "react-icons/fa";

// ═══════════════════════════════════════════════════════════════════════════════
// ── Store (exported for BookingForm) ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEY  = "admin_time_settings";
const CHANGE_EVENT = "timeSettingsChanged";

const DEFAULT_SETTINGS = {
  availableDays:   "Mon - Sat",
  openingTime:     "10:30 AM",
  closingTime:     "9:30 PM",
  // ✅ Strings — BookingForm reads: typeof slot === "string" ? slot : slot.label
  availableTimes:  [
    "1:00 PM - 2:00 PM",
    "2:00 PM - 3:00 PM",
    "4:00 PM - 5:00 PM",
  ],
  unavailableList: [
    { id: 1, date: "March 29, 2026", time: "5:00 PM - Onwards", reason: "Maintenance" },
  ],
  autoDisable:   false,
  enableBooking: true,
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // ✅ Migrate old object-format {id, from, to} → string "from - to"
      if (Array.isArray(parsed.availableTimes) && parsed.availableTimes.length > 0) {
        if (typeof parsed.availableTimes[0] === "object") {
          parsed.availableTimes = parsed.availableTimes.map(t => `${t.from} - ${t.to}`);
        }
      }
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch (_) {}
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    // Fires event → BookingForm's onSettingsChange listener updates instantly
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: settings }));
  } catch (_) {}
}

export function onSettingsChange(callback) {
  const handler = (e) => callback(e.detail);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── Time options (every 30 min, 12:00 AM → 11:30 PM) ─────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

const ALL_TIME_OPTIONS = (() => {
  const opts = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const meridiem = h >= 12 ? "PM" : "AM";
      const displayH = h % 12 === 0 ? 12 : h % 12;
      opts.push(`${displayH}:${String(m).padStart(2, "0")} ${meridiem}`);
    }
  }
  return opts;
})();

function TimeSelect({ value, onChange, disabled = false, className = "" }) {
  return (
    <div className={`ampm-select-wrapper ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="ampm-select"
      >
        <option value="">-- Time --</option>
        {ALL_TIME_OPTIONS.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
      <FaClock className="ampm-icon" />
    </div>
  );
}

const DAY_RANGE_OPTIONS = [
  "Mon - Fri", "Mon - Sat", "Mon - Sun",
  "Tue - Sat", "Tue - Sun", "Wed - Sun",
];

// ═══════════════════════════════════════════════════════════════════════════════
// ── Main Component ────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export default function TimeAndDate() {
  const initial = loadSettings();

  const [availableDays,   setAvailableDays]  = useState(initial.availableDays);
  const [openingTime,     setOpeningTime]    = useState(initial.openingTime);
  const [closingTime,     setClosingTime]    = useState(initial.closingTime);
  const [availableTimes,  setAvailableTimes] = useState(initial.availableTimes); // string[]
  const [unavailableList, setUnavailableList]= useState(initial.unavailableList);
  const [autoDisable,     setAutoDisable]    = useState(initial.autoDisable);
  const [enableBooking,   setEnableBooking]  = useState(initial.enableBooking);

  // Add-slot form
  const [newFrom, setNewFrom] = useState("");
  const [newTo,   setNewTo]   = useState("");

  // Inline-edit
  const [editIdx,  setEditIdx]  = useState(null);
  const [editFrom, setEditFrom] = useState("");
  const [editTo,   setEditTo]   = useState("");

  // Add-unavailable form
  const [unDate,     setUnDate]     = useState("");
  const [unStart,    setUnStart]    = useState("");
  const [unEnd,      setUnEnd]      = useState("");
  const [unReason,   setUnReason]   = useState("");
  const [isWholeDay, setIsWholeDay] = useState(false);

  const [statusMsg, setStatusMsg] = useState("");

  // ── Persist helper ────────────────────────────────────────────────────────
  const persist = (patch = {}) => {
    saveSettings({
      availableDays, openingTime, closingTime,
      availableTimes, unavailableList, autoDisable, enableBooking,
      ...patch,
    });
  };

  // ── Available time slots ──────────────────────────────────────────────────
  const addAvailableTime = () => {
    if (!newFrom || !newTo) { alert("Please select both From and To times."); return; }
    const slotStr = `${newFrom} - ${newTo}`;   // ✅ "1:00 PM - 2:00 PM"
    if (availableTimes.includes(slotStr)) { alert("That slot already exists."); return; }
    const updated = [...availableTimes, slotStr];
    setAvailableTimes(updated);
    persist({ availableTimes: updated });
    setNewFrom(""); setNewTo("");
  };

  const deleteAvailableTime = (idx) => {
    const updated = availableTimes.filter((_, i) => i !== idx);
    setAvailableTimes(updated);
    persist({ availableTimes: updated });
  };

  const startEdit = (idx) => {
    // slot = "1:00 PM - 2:00 PM" → split on " - "
    const parts = availableTimes[idx].split(" - ");
    setEditIdx(idx);
    setEditFrom(parts[0] || "");
    setEditTo(parts.slice(1).join(" - ") || ""); // handles times with " - " in them safely
  };

  const saveEdit = () => {
    if (!editFrom || !editTo) return;
    const updated = availableTimes.map((s, i) =>
      i === editIdx ? `${editFrom} - ${editTo}` : s
    );
    setAvailableTimes(updated);
    persist({ availableTimes: updated });
    setEditIdx(null);
  };

  // ── Unavailable slots ─────────────────────────────────────────────────────
  const addUnavailableTime = () => {
    if (!unDate) { alert("Please pick a date."); return; }
    if (!isWholeDay && (!unStart || !unEnd)) {
      alert("Select Start and End times, or check Whole Day.");
      return;
    }
    const item = {
      id:     Date.now(),
      date:   unDate,
      time:   isWholeDay ? "Whole Day" : `${unStart} - ${unEnd}`,
      reason: unReason || "—",
    };
    const updated = [...unavailableList, item];
    setUnavailableList(updated);
    persist({ unavailableList: updated });
    setUnDate(""); setUnStart(""); setUnEnd(""); setUnReason(""); setIsWholeDay(false);
  };

  const deleteUnavailable = (id) => {
    const updated = unavailableList.filter((u) => u.id !== id);
    setUnavailableList(updated);
    persist({ unavailableList: updated });
  };

  // ── Save all to DB ────────────────────────────────────────────────────────
  const handleSave = async () => {
    const payload = {
      availableDays, openingTime, closingTime,
      availableTimes, unavailableList, autoDisable, enableBooking,
    };
    saveSettings(payload); // fires event → BookingForm updates instantly
    try {
      const res = await fetch("http://localhost:5000/api/time-settings", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload),
      });
      setStatusMsg(res.ok ? "✅ Saved & synced to server!" : "✅ Saved locally. (Server sync failed)");
    } catch {
      setStatusMsg("✅ Saved locally — BookingForm updated instantly.");
    }
    setTimeout(() => setStatusMsg(""), 4000);
  };

  // ═════════════════════════════════════════════════════════════════════════
  // ── Render ────────────────────────────────────────────────────────────────
  // ═════════════════════════════════════════════════════════════════════════

  return (
    <div className="time-date-wrapper">

      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      {/* ── TOP SETTINGS ── */}
      <div className="top-settings-row">
        <div className="setting-card">
          <label>Available Days:</label>
          <div className="input-with-icon">
            <select
              value={availableDays}
              className="full-select"
              onChange={(e) => { setAvailableDays(e.target.value); persist({ availableDays: e.target.value }); }}
            >
              {DAY_RANGE_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="setting-card">
          <label>Opening Time:</label>
          <TimeSelect value={openingTime} onChange={(v) => { setOpeningTime(v); persist({ openingTime: v }); }} />
        </div>

        <div className="setting-card">
          <label>Closing Time:</label>
          <TimeSelect value={closingTime} onChange={(v) => { setClosingTime(v); persist({ closingTime: v }); }} />
        </div>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="main-config-grid">

        {/* LEFT — Available Times */}
        <div className="config-section">
          <h3>Add Available Time Slot:</h3>

          <div className="time-input-row">
            <span>From:</span>
            <TimeSelect value={newFrom} onChange={setNewFrom} />
            <span>To:</span>
            <TimeSelect value={newTo}   onChange={setNewTo} />
            <button className="btn-small-add" onClick={addAvailableTime}>+ Add</button>
          </div>

          <div className="list-container">
            <h4>Available Time List:</h4>
            {availableTimes.length === 0 && (
              <p className="empty-note">No slots added yet.</p>
            )}
            {availableTimes.map((slot, idx) =>
              editIdx === idx ? (
                <div key={idx} className="list-item edit-row">
                  <TimeSelect value={editFrom} onChange={setEditFrom} className="small" />
                  <span>→</span>
                  <TimeSelect value={editTo}   onChange={setEditTo}   className="small" />
                  <button className="btn-small-add" onClick={saveEdit}>Save</button>
                  <button className="btn-cancel"    onClick={() => setEditIdx(null)}>✕</button>
                </div>
              ) : (
                <div key={idx} className="list-item">
                  {/* slot is already the string "1:00 PM - 2:00 PM" */}
                  <span className="slot-label">{slot}</span>
                  <div className="list-actions">
                    <button className="btn-edit-inline" onClick={() => startEdit(idx)} title="Edit">✏️</button>
                    <FaTrash className="delete-icon" onClick={() => deleteAvailableTime(idx)} title="Delete" />
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* RIGHT — Unavailable */}
        <div className="config-section">
          <h3>Unavailable Time &amp; Date:</h3>

          <div className="form-group">
            <label>Select Date:</label>
            <input
              type="date"
              value={unDate}
              onChange={(e) => setUnDate(e.target.value)}
              className="full-input"
            />
          </div>

          <div className="time-range-row">
            <label>Start Time:</label>
            <TimeSelect value={unStart} onChange={setUnStart} disabled={isWholeDay} className="short" />
            <span>→</span>
            <TimeSelect value={unEnd}   onChange={setUnEnd}   disabled={isWholeDay} className="short" />
          </div>

          <div className="checkbox-row">
            <input
              type="checkbox" id="whole-day"
              checked={isWholeDay}
              onChange={() => setIsWholeDay(!isWholeDay)}
            />
            <label htmlFor="whole-day">Mark as Whole Day Unavailable</label>
          </div>

          <div className="form-group">
            <label>Reason:</label>
            <input
              type="text"
              className="full-input"
              value={unReason}
              placeholder="e.g. Holiday, Maintenance"
              onChange={(e) => setUnReason(e.target.value)}
            />
            <button className="btn-small-add bottom-right" onClick={addUnavailableTime}>+ Add</button>
          </div>

          <div className="list-container">
            <h4>Unavailable Time:</h4>
            {unavailableList.length === 0 && (
              <p className="empty-note">No unavailable slots yet.</p>
            )}
            {unavailableList.map((u) => (
              <div key={u.id} className="unavailable-item">
                <div className="u-info">
                  <span className="u-date">{u.date}</span>
                  <span className="u-time">{u.time}</span>
                  <span className="u-reason">({u.reason})</span>
                </div>
                <FaTrash className="delete-icon" onClick={() => deleteUnavailable(u.id)} title="Delete" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── BOTTOM CONTROLS ── */}
      <div className="bottom-controls">
        <div className="toggles">
          <div className="switch-group">
            <label className="switch">
              <input
                type="checkbox" checked={autoDisable}
                onChange={() => { const v = !autoDisable; setAutoDisable(v); persist({ autoDisable: v }); }}
              />
              <span className="slider round"></span>
            </label>
            <span>Auto-disable Fully Booked Slots</span>
          </div>
          <div className="switch-group">
            <label className="switch">
              <input
                type="checkbox" checked={enableBooking}
                onChange={() => { const v = !enableBooking; setEnableBooking(v); persist({ enableBooking: v }); }}
              />
              <span className="slider round"></span>
            </label>
            <span>Enable Booking System</span>
          </div>
        </div>
        <button className="btn-save-main" onClick={handleSave}>Save Changes</button>
      </div>

    </div>
  );
}