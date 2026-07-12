import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import userService from "../services/userService";
import {
  validateForm,
  isRequired,
  isEmail,
  isPhone,
  hasErrors,
} from "../utils/validation";

// LOGIC:
// This is a public sign-up form. It calls the exact same POST /api/Users/AddUser
// endpoint as the admin "Add User" form, but it never shows a Role selector -
// the Role is hard-coded to "Staff" before sending the request. This is what
// guarantees that anyone who self-registers becomes a regular employee
// account, never an Admin. Admins can still promote someone to Admin later
// from the Users page (Admin-only).
export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    username: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccess("");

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

    const payload = {
      ...form,
      role: "Staff", // always Staff on self-registration, never editable here
      status: "Active",
    };

    setLoading(true);
    try {
      const { data } = await userService.add(payload);
      if (data.status) {
        setSuccess("Account created! Redirecting to sign in...");
        setTimeout(() => navigate("/login"), 1200);
      } else {
        setServerError(data.message || "Could not create account.");
      }
    } catch {
      setServerError("Could not reach the server. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crms-auth-screen d-flex align-items-center justify-content-center py-4">
      <div className="card crms-auth-card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <i className="bi bi-person-plus-fill display-5 text-primary"></i>
            <h4 className="mt-2 mb-0">Create Account</h4>
            <p className="text-muted small">
              New accounts are registered as Staff by default.
            </p>
          </div>

          {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}
          {success && <div className="alert alert-success py-2 small">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label">Full Name</label>
              <input
                name="fullName"
                className={`form-control ${errors.fullName ? "is-invalid" : ""}`}
                value={form.fullName}
                onChange={handleChange}
              />
              {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label">Phone</label>
              <input
                name="phone"
                className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                value={form.phone}
                onChange={handleChange}
              />
              {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                name="email"
                className={`form-control ${errors.email ? "is-invalid" : ""}`}
                value={form.email}
                onChange={handleChange}
              />
              {errors.email && <div className="invalid-feedback">{errors.email}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label">Username</label>
              <input
                name="username"
                className={`form-control ${errors.username ? "is-invalid" : ""}`}
                value={form.username}
                onChange={handleChange}
              />
              {errors.username && <div className="invalid-feedback">{errors.username}</div>}
            </div>

            <div className="mb-4">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                className={`form-control ${errors.password ? "is-invalid" : ""}`}
                value={form.password}
                onChange={handleChange}
              />
              {errors.password && <div className="invalid-feedback">{errors.password}</div>}
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2"></span>}
              Create Account
            </button>
          </form>

          <div className="text-center mt-3">
            <Link to="/login" className="small text-decoration-none">
              <i className="bi bi-arrow-left me-1"></i>Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
