import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useAuth } from "../context/AuthContext";
import vehicleService from "../services/vehicleService";
import customerService from "../services/customerService";
import rentalService from "../services/rentalService";
import paymentService from "../services/paymentService";
import userService from "../services/userService";

const STATUS_COLORS = {
  Available: "#198754",
  Rented: "#0d6efd",
  Maintenance: "#ffc107",
};

// LOGIC:
// - Admins see everything: users, revenue, vehicles by status, and a
//   revenue-by-month chart built from the Payments table.
// - Staff (non-admin) never receive user counts or money figures on this
//   page - those fields are simply left out of the `cards` array and the
//   revenue chart isn't rendered - so there is nothing sensitive to leak
//   even if someone inspects the page source.
export default function Dashboard() {
  const { user, isAdmin } = useAuth();

  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [vehicleService.getAll(), rentalService.getAll()];
        // Only ask for Users/Payments data at all if this is an admin session -
        // keeps the network traffic (and any chance of exposure) minimal for staff.
        if (isAdmin) {
          requests.push(userService.getAll(), paymentService.getAll());
        }

        const results = await Promise.all(requests);
        setVehicles(results[0].data.data || []);
        setRentals(results[1].data.data || []);
        if (isAdmin) {
          setUsers(results[2].data.data || []);
          setPayments(results[3].data.data || []);
        }
      } catch {
        setError("Could not load dashboard data. Make sure the API is running and CORS is enabled.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAdmin]);

  const vehicleCounts = useMemo(() => {
    const counts = { Available: 0, Rented: 0, Maintenance: 0 };
    vehicles.forEach((v) => {
      if (counts[v.status] !== undefined) counts[v.status] += 1;
    });
    return counts;
  }, [vehicles]);

  const pieData = Object.entries(vehicleCounts)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const revenueByMonth = useMemo(() => {
    if (!isAdmin) return [];
    const map = {};
    payments.forEach((p) => {
      const d = new Date(p.paymentDate);
      const key = d.toLocaleString("default", { month: "short", year: "2-digit" });
      map[key] = (map[key] || 0) + Number(p.amount || 0);
    });
    return Object.entries(map).map(([month, revenue]) => ({ month, revenue }));
  }, [payments, isAdmin]);

  const cards = isAdmin
    ? [
        { label: "Total Users", value: users.length, icon: "bi-person-badge", color: "primary", to: "/users" },
        { label: "Total Revenue", value: `$${totalRevenue.toFixed(2)}`, icon: "bi-cash-coin", color: "success", to: "/payments" },
        { label: "Total Vehicles", value: vehicles.length, icon: "bi-car-front", color: "info", to: "/vehicles" },
        { label: "Available Vehicles", value: vehicleCounts.Available, icon: "bi-check-circle", color: "success", to: "/vehicles" },
        { label: "Maintenance", value: vehicleCounts.Maintenance, icon: "bi-tools", color: "warning", to: "/vehicles" },
      ]
    : [
        { label: "Total Vehicles", value: vehicles.length, icon: "bi-car-front", color: "info", to: "/vehicles" },
        { label: "Rented Vehicles", value: vehicleCounts.Rented, icon: "bi-key", color: "primary", to: "/vehicles" },
        { label: "Maintenance", value: vehicleCounts.Maintenance, icon: "bi-tools", color: "warning", to: "/vehicles" },
      ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="mb-0">Welcome, {user?.fullName || user?.username}</h3>
          <p className="text-muted mb-0">Here's what's happening today.</p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div className={isAdmin ? "col-6 col-lg-3" : "col-6 col-lg-4"} key={c.label}>
            <Link to={c.to} className="text-decoration-none">
              <div className={`card crms-stat-card border-0 shadow-sm border-start border-4 border-${c.color}`}>
                <div className="card-body d-flex align-items-center justify-content-between">
                  <div>
                    <div className="text-muted small">{c.label}</div>
                    <div className="fs-4 fw-semibold">{loading ? "…" : c.value}</div>
                  </div>
                  <i className={`bi ${c.icon} fs-2 text-${c.color}`}></i>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className={isAdmin ? "col-lg-6" : "col-lg-12"}>
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent">
              <i className="bi bi-pie-chart me-2"></i>Vehicle Fleet Status
            </div>
            <div className="card-body" style={{ height: 300 }}>
              {pieData.length === 0 ? (
                <p className="text-muted text-center mt-5">No vehicle data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "#6c757d"} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-transparent">
                <i className="bi bi-bar-chart me-2"></i>Revenue by Month
              </div>
              <div className="card-body" style={{ height: 300 }}>
                {revenueByMonth.length === 0 ? (
                  <p className="text-muted text-center mt-5">No payment data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByMonth}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#0d6efd" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-transparent">
          <i className="bi bi-clock-history me-2"></i>Recent Rentals
        </div>
        <div className="table-responsive">
          <table className="table mb-0 align-middle">
            <thead>
              <tr>
                <th>Rental ID</th>
                <th>Customer ID</th>
                <th>Vehicle ID</th>
                <th>Rental Date</th>
                <th>Return Date</th>
                {isAdmin && <th>Total</th>}
              </tr>
            </thead>
            <tbody>
              {!loading &&
                [...rentals]
                  .sort((a, b) => new Date(b.rentalDate) - new Date(a.rentalDate))
                  .slice(0, 5)
                  .map((r) => (
                    <tr key={r.rentalId}>
                      <td>{r.rentalId}</td>
                      <td>{r.customerId}</td>
                      <td>{r.vehicleId}</td>
                      <td>{new Date(r.rentalDate).toLocaleDateString()}</td>
                      <td>{new Date(r.returnDate).toLocaleDateString()}</td>
                      {isAdmin && <td>${Number(r.totalAmount).toFixed(2)}</td>}
                    </tr>
                  ))}
              {!loading && rentals.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center text-muted py-4">
                    No rentals yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
