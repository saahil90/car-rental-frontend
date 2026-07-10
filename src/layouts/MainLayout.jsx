import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "bi-speedometer2" },
  { to: "/vehicles", label: "Vehicles", icon: "bi-car-front" },
  { to: "/customers", label: "Customers", icon: "bi-people" },
  { to: "/rentals", label: "Rentals", icon: "bi-key" },
  { to: "/payments", label: "Payments", icon: "bi-cash-coin" },
  { to: "/users", label: "Users", icon: "bi-person-badge", adminOnly: true },
  { to: "/reports", label: "Reports", icon: "bi-bar-chart" },
  { to: "/about", label: "About / Contact", icon: "bi-info-circle" },
];

export default function MainLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(
    () => localStorage.getItem("crms_theme") || "light"
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("crms_theme", theme);
  }, [theme]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="d-flex crms-shell">
      {/* Sidebar */}
      <aside className={`crms-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="crms-brand">
          <i className="bi bi-car-front-fill fs-4 me-2"></i>
          <span>Car Rental MS</span>
        </div>
        <nav className="nav flex-column px-2">
          {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `nav-link crms-nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <i className={`bi ${item.icon} me-2`}></i>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main column */}
      <div className="flex-grow-1 d-flex flex-column crms-main">
        <header className="crms-topbar d-flex align-items-center justify-content-between px-3">
          <button
            className="btn btn-outline-secondary d-lg-none"
            onClick={() => setSidebarOpen((s) => !s)}
          >
            <i className="bi bi-list"></i>
          </button>

          <div className="ms-auto d-flex align-items-center gap-3">
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title="Toggle theme"
            >
              <i className={`bi ${theme === "light" ? "bi-moon-stars" : "bi-sun"}`}></i>
            </button>

            <div className="dropdown">
              <button
                className="btn btn-sm btn-primary dropdown-toggle"
                data-bs-toggle="dropdown"
              >
                <i className="bi bi-person-circle me-1"></i>
                {user?.fullName || user?.username || "Account"}
              </button>
              <ul className="dropdown-menu dropdown-menu-end">
                <li>
                  <span className="dropdown-item-text text-muted small">
                    Role: {user?.role || "N/A"}
                  </span>
                </li>
                <li>
                  <hr className="dropdown-divider" />
                </li>
                <li>
                  <button className="dropdown-item text-danger" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </header>

        <main className="crms-content flex-grow-1 p-3 p-md-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
