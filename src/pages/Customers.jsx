import { useEffect, useMemo, useState } from "react";
import customerService from "../services/customerService";
import FormModal from "../components/FormModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertMessage from "../components/AlertMessage";
import { validateForm, isRequired, isEmail, isPhone, hasErrors } from "../utils/validation";

const EMPTY_FORM = {
  customerId: 0,
  fullName: "",
  phone: "",
  email: "",
  address: "",
  licenseNumber: "",
  status: "Active",
};

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await customerService.getAll();
      setCustomers(data.data || []);
    } catch {
      setAlert({ type: "danger", message: "Failed to load customers from the API." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter(
      (c) =>
        c.fullName?.toLowerCase().includes(term) ||
        c.email?.toLowerCase().includes(term) ||
        c.phone?.toLowerCase().includes(term) ||
        c.licenseNumber?.toLowerCase().includes(term)
    );
  }, [customers, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditingId(c.customerId);
    setForm({ ...c, status: c.status || "Active" });
    setErrors({});
    setShowModal(true);
  };

  const counts = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status !== "Blacklisted").length;
    const blacklisted = customers.filter((c) => c.status === "Blacklisted").length;
    return { total, active, blacklisted };
  }, [customers]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form, {
      fullName: [{ test: isRequired, message: "Full name is required." }],
      phone: [
        { test: isRequired, message: "Phone is required." },
        { test: isPhone, message: "Enter a valid phone number." },
      ],
      email: [
        { test: isRequired, message: "Email is required." },
        { test: isEmail, message: "Enter a valid email address." },
      ],
      licenseNumber: [{ test: isRequired, message: "License number is required." }],
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    try {
      const { data } = editingId
        ? await customerService.update(form)
        : await customerService.add(form);

      if (data.status) {
        setAlert({ type: "success", message: data.message });
        setShowModal(false);
        loadCustomers();
      } else {
        setAlert({ type: "danger", message: data.message });
      }
    } catch {
      setAlert({ type: "danger", message: "Request failed. Check the API connection." });
    }
  };

  const confirmDelete = async () => {
    try {
      const { data } = await customerService.remove(deleteId);
      setAlert({ type: data.status ? "success" : "danger", message: data.message });
      loadCustomers();
    } catch {
      setAlert({ type: "danger", message: "Failed to delete customer." });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          <i className="bi bi-people me-2"></i>Customers
        </h4>
        <button className="btn btn-primary" onClick={openAdd}>
          <i className="bi bi-plus-lg me-1"></i>Add Customer
        </button>
      </div>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-primary">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Total Customers</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.total}</div>
              </div>
              <i className="bi bi-people fs-2 text-primary"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-success">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Active</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.active}</div>
              </div>
              <i className="bi bi-check-circle fs-2 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-danger">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Blacklisted</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.blacklisted}</div>
              </div>
              <i className="bi bi-slash-circle fs-2 text-danger"></i>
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
              placeholder="Search by name, phone, email..."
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
                <th>Full Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>License #</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">No customers found.</td></tr>
              )}
              {filtered.map((c) => (
                <tr key={c.customerId}>
                  <td>{c.customerId}</td>
                  <td>{c.fullName}</td>
                  <td>{c.phone}</td>
                  <td>{c.email}</td>
                  <td>{c.address}</td>
                  <td>{c.licenseNumber}</td>
                  <td>
                    <span className={`badge ${c.status === "Blacklisted" ? "text-bg-danger" : "text-bg-success"}`}>
                      {c.status === "Blacklisted" ? "Blacklisted" : "Active"}
                    </span>
                  </td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(c)}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteId(c.customerId)}>
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <FormModal
        show={showModal}
        title={editingId ? "Edit Customer" : "Add Customer"}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Full Name</label>
            <input
              name="fullName"
              className={`form-control ${errors.fullName ? "is-invalid" : ""}`}
              value={form.fullName}
              onChange={handleChange}
            />
            {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Phone</label>
            <input
              name="phone"
              className={`form-control ${errors.phone ? "is-invalid" : ""}`}
              value={form.phone}
              onChange={handleChange}
            />
            {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Email</label>
            <input
              name="email"
              className={`form-control ${errors.email ? "is-invalid" : ""}`}
              value={form.email}
              onChange={handleChange}
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">License Number</label>
            <input
              name="licenseNumber"
              className={`form-control ${errors.licenseNumber ? "is-invalid" : ""}`}
              value={form.licenseNumber}
              onChange={handleChange}
            />
            {errors.licenseNumber && <div className="invalid-feedback">{errors.licenseNumber}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Status</label>
            <select name="status" className="form-select" value={form.status} onChange={handleChange}>
              <option value="Active">Active</option>
              <option value="Blacklisted">Blacklisted</option>
            </select>
            <div className="form-text">
              Blacklisted customers cannot be selected for new rentals.
            </div>
          </div>
          <div className="col-12">
            <label className="form-label">Address</label>
            <textarea name="address" className="form-control" rows={2} value={form.address} onChange={handleChange} />
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        show={!!deleteId}
        title="Delete Customer"
        message="Are you sure you want to delete this customer? This cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
