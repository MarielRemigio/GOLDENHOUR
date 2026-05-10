import React, { createContext, useContext, useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// Customer Pages
import BookingForm from "./pages/BookingForm";
import Login from "./pages/login";
import RegisterTemp from "./pages/RegisterTemp";
import CustomerDashboard from "./pages/CustomerDashboard";
import Bundles from "./pages/Bundles";
import BookingHistory from "./pages/BookingHistory";
import PaymentPage from "./pages/PaymentPage";
import PaymentModal from "./pages/PaymentModal";
import PaymentSuccess from "./pages/PaymentSuccess";

// Admin Pages
import Dashboard from "./admin/cafeDashboard";
import OrderTaking from "./admin/OrderTaking";
import Inventory from "./admin/Inventory";
import ProductList from "./admin/ProductList";
import Supplier from "./admin/Supplier";
import AdminDashboard from "./admin/AdminDashboard";
import Analytics from "./admin/Analytics";
import DataAnalytics from "./admin/DataAnalytics";
import AccountSettings from "./admin/AccountSettings";
import UserManagement from "./admin/UserManagement";
import StudioDashboard from "./admin/StudioDashboard";
import History from "./admin/History";
import Customersitesetting from "./admin/Customersitesetting";
import CustomerSitePage from "./admin/CustomerSitePage";
import TimeAndDate from "./admin/TimeAndDate";

// Staff Pages
import StaffDashboard from "./staff/StaffDashboard";
import OrderTakings from "./staff/OrderTakings";
import Schedule from "./staff/Schedule";
import AccountSetting from "./staff/AccountSetting";

/* ================================================================
   AUTH CONTEXT — tracks who is logged in, survives page refresh
   ================================================================ */
const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on refresh
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));
    } catch {
      localStorage.removeItem("user");
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (userData) => {
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

/* ================================================================
   PROTECTED ROUTE — blocks access if not logged in or wrong role
   ================================================================ */
const getRoleHome = (role) => {
  if (role === "admin") return "/admin/admindashboard";
  if (role === "staff") return "/staff/staffdashboard";
  return "/dashboard";
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to={getRoleHome(user.role)} replace />;
  return children;
};

/* ================================================================
   APP — same routes you had, now protected
   ================================================================ */
function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>

          {/* Public */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<RegisterTemp />} />

          {/* Customer */}
          <Route path="/dashboard" element={<ProtectedRoute allowedRoles={["customer"]}><CustomerDashboard /></ProtectedRoute>} />
          <Route path="/customer-dashboard" element={<ProtectedRoute allowedRoles={["customer"]}><CustomerDashboard /></ProtectedRoute>} />
          <Route path="/bookingform" element={<ProtectedRoute allowedRoles={["customer"]}><BookingForm /></ProtectedRoute>} />
          <Route path="/bundles" element={<ProtectedRoute allowedRoles={["customer"]}><Bundles /></ProtectedRoute>} />
          <Route path="/bookinghistory" element={<ProtectedRoute allowedRoles={["customer"]}><BookingHistory /></ProtectedRoute>} />
          <Route path="/payment" element={<ProtectedRoute allowedRoles={["customer"]}><PaymentPage /></ProtectedRoute>} />
          <Route path="/paymentmodal" element={<ProtectedRoute allowedRoles={["customer"]}><PaymentModal /></ProtectedRoute>} />
          <Route path="/paymentsuccess" element={<ProtectedRoute allowedRoles={["customer"]}><PaymentSuccess /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><Dashboard /></ProtectedRoute>} />
          <Route path="/admin/cafedashboard" element={<ProtectedRoute allowedRoles={["admin"]}><Dashboard /></ProtectedRoute>} />
          <Route path="/admin/admindashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={["admin"]}><OrderTaking /></ProtectedRoute>} />
          <Route path="/admin/inventory" element={<ProtectedRoute allowedRoles={["admin"]}><Inventory /></ProtectedRoute>} />
          <Route path="/admin/productlists" element={<ProtectedRoute allowedRoles={["admin"]}><ProductList /></ProtectedRoute>} />
          <Route path="/admin/suppliers" element={<ProtectedRoute allowedRoles={["admin"]}><Supplier /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={["admin"]}><Analytics /></ProtectedRoute>} />
          <Route path="/admin/DataAnalytics" element={<ProtectedRoute allowedRoles={["admin"]}><DataAnalytics /></ProtectedRoute>} />
          <Route path="/admin/accountsettings" element={<ProtectedRoute allowedRoles={["admin"]}><AccountSettings /></ProtectedRoute>} />
          <Route path="/admin/usermanagement" element={<ProtectedRoute allowedRoles={["admin"]}><UserManagement /></ProtectedRoute>} />
          <Route path="/admin/studiodashboard" element={<ProtectedRoute allowedRoles={["admin"]}><StudioDashboard /></ProtectedRoute>} />
          <Route path="/admin/history" element={<ProtectedRoute allowedRoles={["admin"]}><History /></ProtectedRoute>} />
          <Route path="/admin/Customersitesetting" element={<ProtectedRoute allowedRoles={["admin"]}><Customersitesetting /></ProtectedRoute>} />
          <Route path="/admin/CustomerSitePage" element={<ProtectedRoute allowedRoles={["admin"]}><CustomerSitePage /></ProtectedRoute>} />
          <Route path="/admin/TimeAndDate" element={<ProtectedRoute allowedRoles={["admin"]}><TimeAndDate /></ProtectedRoute>} />

          {/* Staff */}
          <Route path="/staff/staffdashboard" element={<ProtectedRoute allowedRoles={["staff"]}><StaffDashboard /></ProtectedRoute>} />
          <Route path="/staff/ordertakings" element={<ProtectedRoute allowedRoles={["staff"]}><OrderTakings /></ProtectedRoute>} />
          <Route path="/staff/schedule" element={<ProtectedRoute allowedRoles={["staff"]}><Schedule /></ProtectedRoute>} />
          <Route path="/staff/AccountSetting" element={<ProtectedRoute allowedRoles={["staff"]}><AccountSetting /></ProtectedRoute>} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;