import { useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import userService from "../services/userService";
import { validateForm, isRequired, hasErrors } from "../utils/validation";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validateForm(form, {
      username: [{ test: isRequired, message: "Username is required." }],
      password: [{ test: isRequired, message: "Password is required." }],
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    try {
      setLoading(true);
      const { data } = await userService.login(form.username, form.password);

      if (data.status) {
        login(data.data);
        navigate("/dashboard");
      } else {
        setServerError(data.message || "Invalid username or password.");
      }
    } catch (err) {
      setServerError(
        err?.response?.data?.message ||
          "Could not reach the server. Make sure the API is running on  http://localhost:5250"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crms-auth-screen d-flex align-items-center justify-content-center">
      <div className="card crms-auth-card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <i className="bi bi-car-front-fill display-5 text-primary"></i>
            <h4 className="mt-2 mb-0">Car Rental Management System</h4>
            <p className="text-muted small">Sign in to continue</p>
          </div>

          {serverError && (
            <div className="alert alert-danger py-2 small">{serverError}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label">Username</label>
              <input
                type="text"
                name="username"
                className={`form-control ${errors.username ? "is-invalid" : ""}`}
                value={form.username}
                onChange={handleChange}
                autoFocus
              />
              {errors.username && (
                <div className="invalid-feedback">{errors.username}</div>
              )}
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
              {errors.password && (
                <div className="invalid-feedback">{errors.password}</div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner-border spinner-border-sm me-2"></span>
              ) : (
                <i className="bi bi-box-arrow-in-right me-2"></i>
              )}
              Sign In
            </button>
          </form>

          <div className="d-flex justify-content-between mt-3">
            <Link to="/forgot-password" className="small text-decoration-none">
              Forgot password?
            </Link>
            <Link to="/register" className="small text-decoration-none">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
