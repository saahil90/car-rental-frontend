import { useEffect, useMemo, useState } from "react";
import rentalService from "../services/rentalService";
import paymentService from "../services/paymentService";
import customerService from "../services/customerService";
import vehicleService from "../services/vehicleService";
import AlertMessage from "../components/AlertMessage";

// LOGIC: one report tab per entity, EXCEPT Users - staff accounts are
// intentionally left out of every report view, matching the requirement
// that user records stay admin-only information.
const TABS = [
  { key: "rentals", label: "Rentals", icon: "bi-key" },
  { key: "vehicles", label: "Vehicles", icon: "bi-car-front" },
  { key: "customers", label: "Customers", icon: "bi-people" },
  { key: "payments", label: "Payments", icon: "bi-cash-coin" },
];

export default function Reports() {
  const [tab, setTab] = useState("rentals");

  const [rentals, setRentals] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [rentalsRes, paymentsRes, customersRes, vehiclesRes] = await Promise.all([
          rentalService.getAll(),
          paymentService.getAll(),
          customerService.getAll(),
          vehicleService.getAll(),
        ]);
        setRentals(rentalsRes.data.data || []);
        setPayments(paymentsRes.data.data || []);
        setCustomers(customersRes.data.data || []);
        setVehicles(vehiclesRes.data.data || []);
      } catch {
        setAlert({ type: "danger", message: "Failed to load report data from the API." });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const customerName = (id) => customers.find((c) => c.customerId === id)?.fullName || `#${id}`;
  const vehicleName = (id) => vehicles.find((v) => v.vehicleId === id)?.vehicleName || `#${id}`;

  const filteredRentals = useMemo(() => {
    return rentals.filter((r) => {
      if (fromDate && new Date(r.rentalDate) < new Date(fromDate)) return false;
      if (toDate && new Date(r.rentalDate) > new Date(toDate)) return false;
      if (customerFilter && String(r.customerId) !== customerFilter) return false;
      return true;
    });
  }, [rentals, fromDate, toDate, customerFilter]);

  const paymentsForRentals = useMemo(() => {
    const ids = new Set(filteredRentals.map((r) => r.rentalId));
    return payments.filter((p) => ids.has(p.rentalId));
  }, [payments, filteredRentals]);

  const totalRevenue = paymentsForRentals.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalRentalValue = filteredRentals.reduce((sum, r) => sum + Number(r.totalAmount), 0);

  const term = search.trim().toLowerCase();
  const filteredVehicles = vehicles.filter(
    (v) =>
      !term ||
      v.vehicleName?.toLowerCase().includes(term) ||
      v.model?.toLowerCase().includes(term) ||
      v.plateNumber?.toLowerCase().includes(term)
  );
  const filteredCustomers = customers.filter(
    (c) =>
      !term ||
      c.fullName?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.phone?.toLowerCase().includes(term)
  );
  const filteredPayments = payments.filter(
    (p) =>
      !term ||
      customerName(rentals.find((r) => r.rentalId === p.rentalId)?.customerId)
        .toLowerCase()
        .includes(term) ||
      p.paymentMethod?.toLowerCase().includes(term)
  );

  return (
    <div>
      <h4 className="mb-3"><i className="bi bi-bar-chart me-2"></i>Reports</h4>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <ul className="nav nav-pills mb-3">
        {TABS.map((t) => (
          <li className="nav-item" key={t.key}>
            <button
              className={`nav-link ${tab === t.key ? "active" : ""}`}
              onClick={() => { setTab(t.key); setSearch(""); }}
            >
              <i className={`bi ${t.icon} me-1`}></i>{t.label}
            </button>
          </li>
        ))}
      </ul>

      {tab === "rentals" && (
        <>
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body">
              <div className="row g-3 align-items-end">
                <div className="col-md-3">
                  <label className="form-label">From Date</label>
                  <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                </div>
                <div className="col-md-3">
                  <label className="form-label">To Date</label>
                  <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Customer</label>
                  <select className="form-select" value={customerFilter} onChange={(e) => setCustomerFilter(e.target.value)}>
                    <option value="">All customers</option>
                    {customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>{c.fullName}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2">
                  <button
                    className="btn btn-outline-secondary w-100"
                    onClick={() => { setFromDate(""); setToDate(""); setCustomerFilter(""); }}
                  >
                    <i className="bi bi-x-circle me-1"></i>Reset
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="text-muted small">Rentals in range</div>
                  <div className="fs-4 fw-semibold">{loading ? "…" : filteredRentals.length}</div>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="text-muted small">Total Rental Value</div>
                  <div className="fs-4 fw-semibold">${totalRentalValue.toFixed(2)}</div>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="text-muted small">Payments Collected</div>
                  <div className="fs-4 fw-semibold">${totalRevenue.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-transparent">Rental Details</div>
            <div className="table-responsive">
              <table className="table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>ID</th><th>Customer</th><th>Vehicle</th><th>Rental Date</th><th>Return Date</th><th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={6} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>}
                  {!loading && filteredRentals.length === 0 && (
                    <tr><td colSpan={6} className="text-center text-muted py-4">No rentals match this filter.</td></tr>
                  )}
                  {filteredRentals.map((r) => (
                    <tr key={r.rentalId}>
                      <td>{r.rentalId}</td>
                      <td>{customerName(r.customerId)}</td>
                      <td>{vehicleName(r.vehicleId)}</td>
                      <td>{new Date(r.rentalDate).toLocaleDateString()}</td>
                      <td>{new Date(r.returnDate).toLocaleDateString()}</td>
                      <td>${Number(r.totalAmount).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab !== "rentals" && (
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body">
            <div className="input-group input-group-sm" style={{ maxWidth: 320 }}>
              <span className="input-group-text"><i className="bi bi-search"></i></span>
              <input
                type="text"
                className="form-control"
                placeholder={`Search ${tab}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {tab === "vehicles" && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-transparent">Vehicle Report</div>
          <div className="table-responsive">
            <table className="table mb-0 align-middle">
              <thead>
                <tr><th>ID</th><th>Vehicle</th><th>Model</th><th>Plate</th><th>Price/Day</th><th>Status</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={6} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>}
                {!loading && filteredVehicles.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-muted py-4">No vehicles found.</td></tr>
                )}
                {filteredVehicles.map((v) => (
                  <tr key={v.vehicleId}>
                    <td>{v.vehicleId}</td><td>{v.vehicleName}</td><td>{v.model}</td>
                    <td>{v.plateNumber}</td><td>${Number(v.pricePerDay).toFixed(2)}</td><td>{v.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "customers" && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-transparent">Customer Report</div>
          <div className="table-responsive">
            <table className="table mb-0 align-middle">
              <thead>
                <tr><th>ID</th><th>Full Name</th><th>Phone</th><th>Email</th><th>Status</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>}
                {!loading && filteredCustomers.length === 0 && (
                  <tr><td colSpan={5} className="text-center text-muted py-4">No customers found.</td></tr>
                )}
                {filteredCustomers.map((c) => (
                  <tr key={c.customerId}>
                    <td>{c.customerId}</td><td>{c.fullName}</td><td>{c.phone}</td><td>{c.email}</td>
                    <td>
                      <span className={`badge ${c.status === "Blacklisted" ? "text-bg-danger" : "text-bg-success"}`}>
                        {c.status === "Blacklisted" ? "Blacklisted" : "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-transparent">Payment Report</div>
          <div className="table-responsive">
            <table className="table mb-0 align-middle">
              <thead>
                <tr><th>ID</th><th>Rental</th><th>Customer</th><th>Amount</th><th>Date</th><th>Method</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={6} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>}
                {!loading && filteredPayments.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-muted py-4">No payments found.</td></tr>
                )}
                {filteredPayments.map((p) => {
                  const rental = rentals.find((r) => r.rentalId === p.rentalId);
                  return (
                    <tr key={p.paymentId}>
                      <td>{p.paymentId}</td>
                      <td>#{p.rentalId}</td>
                      <td>{rental ? customerName(rental.customerId) : "-"}</td>
                      <td className={Number(p.amount) < 0 ? "text-danger fw-semibold" : ""}>
                        {Number(p.amount) < 0 ? "-" : ""}${Math.abs(Number(p.amount)).toFixed(2)}
                      </td>
                      <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                      <td>{p.paymentMethod}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
