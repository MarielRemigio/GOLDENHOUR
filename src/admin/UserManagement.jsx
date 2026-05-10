import React, { useState, useEffect } from "react";
import {
  FaSearch, FaCheckCircle, FaExclamationTriangle,
  FaQuestionCircle, FaSave, FaUserShield,
  FaUserSlash, FaUserCheck
} from "react-icons/fa";
import "./UserManagement.css";

const API = "http://localhost:5000/api";

const UserManagement = () => {
  const [users,              setUsers]              = useState([]);
  const [loading,            setLoading]            = useState(true);
  const [searchTerm,         setSearchTerm]         = useState("");
  const [filterRole,         setFilterRole]         = useState("All");
  const [toast,              setToast]              = useState({ show: false, message: "", type: "success" });
  const [saveConfirmModal,   setSaveConfirmModal]   = useState({ show: false, userId: "", email: "", role: "" });
  const [deactivateModal,    setDeactivateModal]    = useState({ show: false, userId: "", email: "", currentStatus: true });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  // ── Fetch all users ────────────────────────────────────────────────────────
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res  = await fetch(`${API}/users`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setUsers(data.map((u) => ({ ...u, tempRole: u.role })));
    } catch {
      showToast("Cannot connect to backend", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  // ── Role change (local state only — updates the dropdown) ─────────────────
  const handleRoleChange = (userId, newRole) => {
    setUsers(prev => prev.map((u) => (u._id === userId ? { ...u, tempRole: newRole } : u)));
  };

  // ── ✅ FIXED: Save role via PATCH /api/users/:id/role ─────────────────────
  //    The old PUT /api/user/update/:email route never included `role` in the
  //    update query, so the role change was silently discarded by the server.
  //    We now use a dedicated PATCH endpoint that only touches the role field.
  const executeSave = async () => {
    const { userId, email, role } = saveConfirmModal;
    try {
      const res = await fetch(`${API}/users/${userId}/role`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ role }),
      });

      const result = await res.json();

      if (res.ok) {
        showToast(`Role updated to "${role}" for ${email}`);
        setSaveConfirmModal({ show: false, userId: "", email: "", role: "" });
        fetchUsers();          // re-fetch so the table reflects the real DB value
      } else {
        showToast(result.error || "Update failed", "error");
      }
    } catch {
      showToast("Update failed — server unreachable", "error");
    }
  };

  // ── Toggle active/inactive ────────────────────────────────────────────────
  const toggleUserStatus = async () => {
    try {
      const res = await fetch(`${API}/users/${deactivateModal.userId}/toggle`, {
        method: "PUT",
      });
      const result = await res.json();
      if (res.ok) {
        showToast(`User ${result.isActive ? "activated" : "deactivated"} successfully`);
        setDeactivateModal({ show: false, userId: "", email: "", currentStatus: true });
        fetchUsers();
      } else {
        showToast(result.error || "Action failed", "error");
      }
    } catch {
      showToast("Server connection error", "error");
    }
  };

  // ── Filter ────────────────────────────────────────────────────────────────
  const filteredUsers = users.filter((user) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      user.fullname?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q);
    const matchesRole =
      filterRole === "All" || user.role?.toLowerCase() === filterRole.toLowerCase();
    return matchesSearch && matchesRole;
  });

  // ── Helpers ───────────────────────────────────────────────────────────────
  const getInitials = (name) => {
    if (!name) return "?";
    const parts = name.trim().split(" ");
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0][0].toUpperCase();
  };

  const avatarColors = ["#8b7355", "#5d6d4e", "#4a6fa5", "#7b5ea7", "#b05a5a"];
  const getAvatarColor = (name = "") => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div className="um-container">

      {/* TOAST */}
      {toast.show && (
        <div className={`um-toast ${toast.type}`}>
          {toast.type === "success" ? <FaCheckCircle /> : <FaExclamationTriangle />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ROLE CONFIRM MODAL */}
      {saveConfirmModal.show && (
        <div className="um-modal-overlay">
          <div className="um-modal">
            <div className="um-modal-icon confirm"><FaQuestionCircle /></div>
            <h3>Confirm Role Update</h3>
            <p>
              Change <strong>{saveConfirmModal.email}</strong> to{" "}
              <strong>{saveConfirmModal.role}</strong>?
            </p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-confirm" onClick={executeSave}>
                Yes, update
              </button>
              <button
                className="um-btn um-btn-cancel"
                onClick={() => setSaveConfirmModal({ show: false, userId: "", email: "", role: "" })}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATUS MODAL */}
      {deactivateModal.show && (
        <div className="um-modal-overlay">
          <div className="um-modal">
            <div className={`um-modal-icon ${deactivateModal.currentStatus ? "danger" : "success"}`}>
              {deactivateModal.currentStatus ? <FaUserSlash /> : <FaUserCheck />}
            </div>
            <h3>{deactivateModal.currentStatus ? "Deactivate" : "Activate"} User</h3>
            <p>
              Sure you want to {deactivateModal.currentStatus ? "deactivate" : "activate"}{" "}
              <strong>{deactivateModal.email}</strong>?
            </p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-confirm" onClick={toggleUserStatus}>Yes</button>
              <button
                className="um-btn um-btn-cancel"
                onClick={() => setDeactivateModal({ show: false, userId: "", email: "", currentStatus: true })}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="um-header">
        <div>
          <h2 className="um-title">User Management</h2>
          <p className="um-subtitle">
            {filteredUsers.length} user{filteredUsers.length !== 1 ? "s" : ""} found
          </p>
        </div>
        <div className="um-controls">
          <div className="um-search">
            <FaSearch className="um-search-icon" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="um-filter"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="All">All Roles</option>
            <option value="admin">Admin</option>
            <option value="staff">Staff</option>
            <option value="customer">Customer</option>
          </select>
        </div>
      </div>

      {/* TABLE */}
      <div className="um-table-wrap">
        <table className="um-table">
          <thead>
            <tr>
              <th>#</th>
              <th>User</th>
              <th>Email</th>
              <th>Status</th>
              <th>Role</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan="6" className="um-empty">Loading users...</td></tr>
            )}
            {!loading && filteredUsers.length === 0 && (
              <tr><td colSpan="6" className="um-empty">No users found.</td></tr>
            )}
            {!loading && filteredUsers.map((user, index) => (
              <tr key={user._id} className={user.isActive === false ? "um-row-inactive" : ""}>
                <td className="um-td-num">{index + 1}</td>
                <td>
                  <div className="um-user-cell">
                    <div
                      className="um-avatar"
                      style={{ background: getAvatarColor(user.fullname) }}
                    >
                      {getInitials(user.fullname)}
                    </div>
                    <span className="um-fullname">{user.fullname || "No Name"}</span>
                  </div>
                </td>
                <td className="um-email">{user.email}</td>
                <td>
                  <span className={`um-status-pill ${user.isActive === false ? "inactive" : "active"}`}>
                    {user.isActive === false ? "Inactive" : "Active"}
                  </span>
                </td>
                <td>
                  <span className={`um-role-pill ${user.role}`}>{user.role}</span>
                </td>
                <td>
                  <div className="um-actions">
                    <div className="um-role-picker">
                      <FaUserShield size={13} />
                      <select
                        value={user.tempRole}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                      >
                        <option value="customer">Customer</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <button
                      className="um-btn um-btn-save"
                      onClick={() =>
                        setSaveConfirmModal({
                          show:   true,
                          userId: user._id,       // ✅ pass _id, not email
                          email:  user.email,
                          role:   user.tempRole,
                        })
                      }
                    >
                      <FaSave size={12} /> Save
                    </button>
                    <button
                      className={`um-btn ${user.isActive === false ? "um-btn-activate" : "um-btn-deactivate"}`}
                      onClick={() =>
                        setDeactivateModal({
                          show:          true,
                          userId:        user._id,
                          email:         user.email,
                          currentStatus: user.isActive !== false,
                        })
                      }
                    >
                      {user.isActive === false
                        ? <><FaUserCheck size={12} /> Activate</>
                        : <><FaUserSlash size={12} /> Deactivate</>
                      }
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UserManagement;