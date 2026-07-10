import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import userService from "../services/userService";
import { validateForm, isRequired, isEmail, hasErrors } from "../utils/validation";

// LOGIC:
// 1. User enters Username + Email + a new password.
// 2. We call GET /api/Users/GetUsers (already public/no-auth on the backend)
//    and look for a user whose Username AND Email both match what was typed.
// 3. If found, we call PUT /api/Users/UpdateUser with that user's full record,
//    only replacing the Password field, so the reset is saved in the database.
// 4. If nothing matches, we show a generic error (do NOT reveal whether the
//    username or the email was the wrong part, so we don't leak account info).
//
// NOTE (security caveat, worth understanding for your report/demo):
// This works with zero backend changes because GetUsers already returns every
// user record. It is fine for a course project, but in a real product you
// would never expose passwords via GetUsers, and a reset would normally be
// done via a one-time emailed link/token instead of "prove you know the
// email" in the browser.
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", newPassword: "" });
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
      username: [{ test: isRequired, message: "Username is required." }],
      email: [
        { test: isRequired, message: "Email is required." },
        { test: isEmail, message: "Enter a valid email address." },
      ],
      newPassword: [{ test: isRequired, message: "Enter a new password." }],
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setLoading(true);
    try {
      const { data } = await userService.getAll();
      const allUsers = data.data || [];

      const match = allUsers.find(
        (u) =>
          u.username?.toLowerCase() === form.username.trim().toLowerCase() &&
          u.email?.toLowerCase() === form.email.trim().toLowerCase()
      );

      if (!match) {
        setServerError("No account matches that username and email combination.");
        return;
      }

      const updated = { ...match, password: form.newPassword };
      const res = await userService.update(updated);

      if (res.data.status) {
        setSuccess("Password updated. You can sign in now with your new password.");
        setTimeout(() => navigate("/login"), 1500);
      } else {
        setServerError(res.data.message || "Could not update password.");
      }
    } catch {
      setServerError("Could not reach the server. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crms-auth-screen d-flex align-items-center justify-content-center">
      <div className="card crms-auth-card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <i className="bi bi-key-fill display-5 text-primary"></i>
            <h4 className="mt-2 mb-0">Forgot Password</h4>
            <p className="text-muted small">
              Confirm your username and email to set a new password.
            </p>
          </div>

          {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}
          {success && <div className="alert alert-success py-2 small">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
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

            <div className="mb-4">
              <label className="form-label">New Password</label>
              <input
                type="text"
                name="newPassword"
                className={`form-control ${errors.newPassword ? "is-invalid" : ""}`}
                value={form.newPassword}
                onChange={handleChange}
              />
              {errors.newPassword && <div className="invalid-feedback">{errors.newPassword}</div>}
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2"></span>}
              Reset Password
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
