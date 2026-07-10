import { useEffect, useMemo, useState } from "react";
import userService from "../services/userService";
import FormModal from "../components/FormModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertMessage from "../components/AlertMessage";
import { validateForm, isRequired, isEmail, isPhone, hasErrors } from "../utils/validation";

const EMPTY_FORM = {
  userId: 0,
  fullName: "",
  phone: "",
  email: "",
  username: "",
  password: "",
  role: "Staff",
  status: "Active",
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await userService.getAll();
      setUsers(data.data || []);
    } catch {
      setAlert({ type: "danger", message: "Failed to load users from the API." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (u) =>
        u.fullName?.toLowerCase().includes(term) ||
        u.username?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term)
    );
  }, [users, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditingId(u.userId);
    setForm({ ...u, password: u.password || "" });
    setErrors({});
    setShowModal(true);
  };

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
      username: [{ test: isRequired, message: "Username is required." }],
      password: [{ test: isRequired, message: "Password is required." }],
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    try {
      const { data } = editingId
        ? await userService.update(form)
        : await userService.add(form);

      if (data.status) {
        setAlert({ type: "success", message: data.message });
        setShowModal(false);
        loadUsers();
      } else {
        setAlert({ type: "danger", message: data.message });
      }
    } catch {
      setAlert({ type: "danger", message: "Request failed. Check the API connection." });
    }
  };

  const confirmDelete = async () => {
    try {
      const { data } = await userService.remove(deleteId);
      setAlert({ type: data.status ? "success" : "danger", message: data.message });
      loadUsers();
    } catch {
      setAlert({ type: "danger", message: "Failed to delete user." });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          <i className="bi bi-person-badge me-2"></i>Users
        </h4>
        <button className="btn btn-primary" onClick={openAdd}>
          <i className="bi bi-plus-lg me-1"></i>Add User
        </button>
      </div>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-transparent d-flex">
          <div className="input-group input-group-sm" style={{ maxWidth: 320 }}>
            <span className="input-group-text"><i className="bi bi-search"></i></span>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, username, email..."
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
                <th>Username</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">No users found.</td></tr>
              )}
              {filtered.map((u) => (
                <tr key={u.userId}>
                  <td>{u.userId}</td>
                  <td>{u.fullName}</td>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.phone}</td>
                  <td><span className="badge text-bg-secondary">{u.role}</span></td>
                  <td>
                    <span className={`badge ${u.status === "Active" ? "text-bg-success" : "text-bg-secondary"}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(u)}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteId(u.userId)}>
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
        title={editingId ? "Edit User" : "Add User"}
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
            <label className="form-label">Username</label>
            <input
              name="username"
              className={`form-control ${errors.username ? "is-invalid" : ""}`}
              value={form.username}
              onChange={handleChange}
            />
            {errors.username && <div className="invalid-feedback">{errors.username}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Password</label>
            <input
              type="text"
              name="password"
              className={`form-control ${errors.password ? "is-invalid" : ""}`}
              value={form.password}
              onChange={handleChange}
            />
            {errors.password && <div className="invalid-feedback">{errors.password}</div>}
          </div>
          <div className="col-md-3">
            <label className="form-label">Role</label>
            <select name="role" className="form-select" value={form.role} onChange={handleChange}>
              <option value="Admin">Admin</option>
              <option value="Employee">Employee</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Status</label>
            <select name="status" className="form-select" value={form.status} onChange={handleChange}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        show={!!deleteId}
        title="Delete User"
        message="Are you sure you want to delete this user account?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
