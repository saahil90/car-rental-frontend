import { useEffect, useMemo, useState } from "react";
import rentalService from "../services/rentalService";
import customerService from "../services/customerService";
import vehicleService from "../services/vehicleService";
import userService from "../services/userService";
import FormModal from "../components/FormModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertMessage from "../components/AlertMessage";
import { useAuth } from "../context/AuthContext";
import { validateForm, isRequired, isPositiveNumber, hasErrors } from "../utils/validation";

const todayStr = () => new Date().toISOString().slice(0, 10);

const emptyForm = (userId) => ({
  rentalId: 0,
  customerId: "",
  vehicleId: "",
  userId: userId || "",
  rentalDate: todayStr(),
  returnDate: todayStr(),
  totalAmount: "",
});

export default function Rentals() {
  const { user } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);

  const customerName = (id) => customers.find((c) => c.customerId === id)?.fullName || `#${id}`;
  const vehicleName = (id) => {
    const v = vehicles.find((v) => v.vehicleId === id);
    return v ? `${v.vehicleName} (${v.plateNumber})` : `#${id}`;
  };

  // LOGIC: there's no separate "status" column on Rentals, so a rental is
  // treated as Returned once its returnDate has passed, and Active
  // (ongoing) otherwise. Both Admin and Staff see the exact same numbers.
  const rentalCounts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let active = 0;
    let returned = 0;
    rentals.forEach((r) => {
      const due = new Date(r.returnDate);
      due.setHours(0, 0, 0, 0);
      if (due < today) returned += 1;
      else active += 1;
    });
    return { total: rentals.length, active, returned };
  }, [rentals]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rentalsRes, customersRes, vehiclesRes, usersRes] = await Promise.all([
        rentalService.getAll(),
        customerService.getAll(),
        vehicleService.getAll(),
        userService.getAll(),
      ]);
      setRentals(rentalsRes.data.data || []);
      setCustomers(customersRes.data.data || []);
      setVehicles(vehiclesRes.data.data || []);
      setUsers(usersRes.data.data || []);
    } catch {
      setAlert({ type: "danger", message: "Failed to load rentals from the API." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rentals;
    return rentals.filter(
      (r) =>
        customerName(r.customerId).toLowerCase().includes(term) ||
        vehicleName(r.vehicleId).toLowerCase().includes(term)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rentals, search, customers, vehicles]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm(user?.userId));
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (r) => {
    setEditingId(r.rentalId);
    setForm({
      ...r,
      rentalDate: r.rentalDate?.slice(0, 10),
      returnDate: r.returnDate?.slice(0, 10),
    });
    setErrors({});
    setShowModal(true);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const calcTotal = () => {
    const vehicle = vehicles.find((v) => v.vehicleId === Number(form.vehicleId));
    if (!vehicle || !form.rentalDate || !form.returnDate) return;
    const days = Math.max(
      1,
      Math.round((new Date(form.returnDate) - new Date(form.rentalDate)) / (1000 * 60 * 60 * 24))
    );
    setForm((f) => ({ ...f, totalAmount: (days * Number(vehicle.pricePerDay)).toFixed(2) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form, {
      customerId: [{ test: isRequired, message: "Please select a customer." }],
      vehicleId: [{ test: isRequired, message: "Please select a vehicle." }],
      userId: [{ test: isRequired, message: "Please select a staff user." }],
      rentalDate: [{ test: isRequired, message: "Rental date is required." }],
      returnDate: [{ test: isRequired, message: "Return date is required." }],
      totalAmount: [
        { test: isRequired, message: "Total amount is required." },
        { test: isPositiveNumber, message: "Total amount must be a positive number." },
      ],
    });

    if (
      form.rentalDate &&
      form.returnDate &&
      new Date(form.returnDate) < new Date(form.rentalDate)
    ) {
      validationErrors.returnDate = "Return date cannot be before rental date.";
    }

    const selectedCustomer = customers.find((c) => c.customerId === Number(form.customerId));
    if (selectedCustomer?.status === "Blacklisted") {
      validationErrors.customerId = "This customer is blacklisted and cannot rent vehicles.";
    }

    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    const payload = {
      ...form,
      customerId: Number(form.customerId),
      vehicleId: Number(form.vehicleId),
      userId: Number(form.userId),
      totalAmount: Number(form.totalAmount),
    };

    try {
      const { data } = editingId
        ? await rentalService.update(payload)
        : await rentalService.add(payload);

      if (data.status) {
        setAlert({ type: "success", message: data.message });
        setShowModal(false);
        loadAll();
      } else {
        setAlert({ type: "danger", message: data.message });
      }
    } catch {
      setAlert({ type: "danger", message: "Request failed. Check the API connection." });
    }
  };

  const confirmDelete = async () => {
    try {
      const { data } = await rentalService.remove(deleteId);
      setAlert({ type: data.status ? "success" : "danger", message: data.message });
      loadAll();
    } catch {
      setAlert({ type: "danger", message: "Failed to delete rental." });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          <i className="bi bi-key me-2"></i>Rentals
        </h4>
        <button className="btn btn-primary" onClick={openAdd}>
          <i className="bi bi-plus-lg me-1"></i>New Rental
        </button>
      </div>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-primary">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Total Rentals</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : rentalCounts.total}</div>
              </div>
              <i className="bi bi-key fs-2 text-primary"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-success">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Active (Ongoing)</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : rentalCounts.active}</div>
              </div>
              <i className="bi bi-hourglass-split fs-2 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-secondary">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Returned</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : rentalCounts.returned}</div>
              </div>
              <i className="bi bi-check2-circle fs-2 text-secondary"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-transparent d-flex">
          <div className="input-group input-group-sm" style={{ maxWidth: 320 }}>
            <span className="input-group-text"><i className="bi bi-search"></i></span>
            <input
              type="text"
              className="form-control"
              placeholder="Search by customer or vehicle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="table-responsive">
          <table className="table mb-0 align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Vehicle</th>
                <th>Rental Date</th>
                <th>Return Date</th>
                <th>Status</th>
                <th>Total</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">No rentals found.</td></tr>
              )}
              {filtered.map((r) => {
                const due = new Date(r.returnDate);
                due.setHours(0, 0, 0, 0);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const isReturned = due < today;
                return (
                <tr key={r.rentalId}>
                  <td>{r.rentalId}</td>
                  <td>{customerName(r.customerId)}</td>
                  <td>{vehicleName(r.vehicleId)}</td>
                  <td>{new Date(r.rentalDate).toLocaleDateString()}</td>
                  <td>{new Date(r.returnDate).toLocaleDateString()}</td>
                  <td>
                    {isReturned ? (
                      <span className="badge text-bg-secondary">Returned</span>
                    ) : (
                      <span className="badge text-bg-success">Active</span>
                    )}
                  </td>
                  <td>${Number(r.totalAmount).toFixed(2)}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(r)}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteId(r.rentalId)}>
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <FormModal
        show={showModal}
        title={editingId ? "Edit Rental" : "New Rental"}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Customer</label>
            <select
              name="customerId"
              className={`form-select ${errors.customerId ? "is-invalid" : ""}`}
              value={form.customerId}
              onChange={handleChange}
            >
              <option value="">-- Select customer --</option>
              {customers.map((c) => (
                <option
                  key={c.customerId}
                  value={c.customerId}
                  disabled={c.status === "Blacklisted"}
                >
                  {c.fullName}
                  {c.status === "Blacklisted" ? " (Blacklisted - cannot rent)" : ""}
                </option>
              ))}
            </select>
            {errors.customerId && <div className="invalid-feedback">{errors.customerId}</div>}
          </div>

          <div className="col-md-6">
            <label className="form-label">Vehicle</label>
            <select
              name="vehicleId"
              className={`form-select ${errors.vehicleId ? "is-invalid" : ""}`}
              value={form.vehicleId}
              onChange={handleChange}
              onBlur={calcTotal}
            >
              <option value="">-- Select vehicle --</option>
              {vehicles.map((v) => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  {v.vehicleName} - {v.plateNumber} (${Number(v.pricePerDay).toFixed(2)}/day)
                </option>
              ))}
            </select>
            {errors.vehicleId && <div className="invalid-feedback">{errors.vehicleId}</div>}
          </div>

          <div className="col-md-6">
            <label className="form-label">Handled By (Staff)</label>
            <select
              name="userId"
              className={`form-select ${errors.userId ? "is-invalid" : ""}`}
              value={form.userId}
              onChange={handleChange}
            >
              <option value="">-- Select staff --</option>
              {users.map((u) => (
                <option key={u.userId} value={u.userId}>{u.fullName}</option>
              ))}
            </select>
            {errors.userId && <div className="invalid-feedback">{errors.userId}</div>}
          </div>

          <div className="col-md-3">
            <label className="form-label">Rental Date</label>
            <input
              type="date"
              name="rentalDate"
              className={`form-control ${errors.rentalDate ? "is-invalid" : ""}`}
              value={form.rentalDate}
              onChange={handleChange}
              onBlur={calcTotal}
            />
            {errors.rentalDate && <div className="invalid-feedback">{errors.rentalDate}</div>}
          </div>

          <div className="col-md-3">
            <label className="form-label">Return Date</label>
            <input
              type="date"
              name="returnDate"
              className={`form-control ${errors.returnDate ? "is-invalid" : ""}`}
              value={form.returnDate}
              onChange={handleChange}
              onBlur={calcTotal}
            />
            {errors.returnDate && <div className="invalid-feedback">{errors.returnDate}</div>}
          </div>

          <div className="col-md-6">
            <label className="form-label">
              Total Amount
              <button
                type="button"
                className="btn btn-link btn-sm p-0 ms-2"
                onClick={calcTotal}
              >
                (auto-calculate)
              </button>
            </label>
            <input
              type="number"
              step="0.01"
              name="totalAmount"
              className={`form-control ${errors.totalAmount ? "is-invalid" : ""}`}
              value={form.totalAmount}
              onChange={handleChange}
            />
            {errors.totalAmount && <div className="invalid-feedback">{errors.totalAmount}</div>}
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        show={!!deleteId}
        title="Delete Rental"
        message="Are you sure you want to delete this rental record?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
