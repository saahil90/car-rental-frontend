import { useEffect, useMemo, useState } from "react";
import vehicleService from "../services/vehicleService";
import FormModal from "../components/FormModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertMessage from "../components/AlertMessage";
import { useAuth } from "../context/AuthContext";
import { validateForm, isRequired, isPositiveNumber, hasErrors } from "../utils/validation";

const EMPTY_FORM = {
  vehicleId: 0,
  vehicleName: "",
  model: "",
  plateNumber: "",
  color: "",
  pricePerDay: "",
  status: "Available",
};

export default function Vehicles() {
  const { isAdmin } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [deleteId, setDeleteId] = useState(null);

  const counts = useMemo(() => {
    const c = { Available: 0, Rented: 0, Maintenance: 0 };
    vehicles.forEach((v) => {
      if (c[v.status] !== undefined) c[v.status] += 1;
    });
    return c;
  }, [vehicles]);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const { data } = await vehicleService.getAll();
      setVehicles(data.data || []);
    } catch {
      setAlert({ type: "danger", message: "Failed to load vehicles from the API." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return vehicles;
    return vehicles.filter(
      (v) =>
        v.vehicleName?.toLowerCase().includes(term) ||
        v.model?.toLowerCase().includes(term) ||
        v.plateNumber?.toLowerCase().includes(term)
    );
  }, [vehicles, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (v) => {
    setEditingId(v.vehicleId);
    setForm({ ...v });
    setErrors({});
    setShowModal(true);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!editingId && !isAdmin) {
      setAlert({ type: "danger", message: "Only Admin can add new vehicles." });
      setShowModal(false);
      return;
    }

    const validationErrors = validateForm(form, {
      vehicleName: [{ test: isRequired, message: "Vehicle name is required." }],
      model: [{ test: isRequired, message: "Model is required." }],
      plateNumber: [{ test: isRequired, message: "Plate number is required." }],
      pricePerDay: [
        { test: isRequired, message: "Price per day is required." },
        { test: isPositiveNumber, message: "Price per day must be a positive number." },
      ],
    });
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    const payload = { ...form, pricePerDay: Number(form.pricePerDay) };

    try {
      const { data } = editingId
        ? await vehicleService.update(payload)
        : await vehicleService.add(payload);

      if (data.status) {
        setAlert({ type: "success", message: data.message });
        setShowModal(false);
        loadVehicles();
      } else {
        setAlert({ type: "danger", message: data.message });
      }
    } catch {
      setAlert({ type: "danger", message: "Request failed. Check the API connection." });
    }
  };

  const confirmDelete = async () => {
    try {
      const { data } = await vehicleService.remove(deleteId);
      setAlert({ type: data.status ? "success" : "danger", message: data.message });
      loadVehicles();
    } catch {
      setAlert({ type: "danger", message: "Failed to delete vehicle." });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          <i className="bi bi-car-front me-2"></i>Vehicles
        </h4>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <i className="bi bi-plus-lg me-1"></i>Add Vehicle
          </button>
        )}
      </div>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-success">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Available Vehicles</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.Available}</div>
              </div>
              <i className="bi bi-check-circle fs-2 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-primary">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Rented</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.Rented}</div>
              </div>
              <i className="bi bi-key fs-2 text-primary"></i>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm border-start border-4 border-warning">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Maintenance</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : counts.Maintenance}</div>
              </div>
              <i className="bi bi-tools fs-2 text-warning"></i>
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
              placeholder="Search by name, model or plate..."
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
                <th>Vehicle</th>
                <th>Model</th>
                <th>Plate</th>
                <th>Color</th>
                <th>Price/Day</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">No vehicles found.</td></tr>
              )}
              {filtered.map((v) => (
                <tr key={v.vehicleId}>
                  <td>{v.vehicleId}</td>
                  <td>{v.vehicleName}</td>
                  <td>{v.model}</td>
                  <td>{v.plateNumber}</td>
                  <td>{v.color}</td>
                  <td>${Number(v.pricePerDay).toFixed(2)}</td>
                  <td>
                    <span className={`badge ${v.status === "Available" ? "text-bg-success" : "text-bg-secondary"}`}>
                      {v.status}
                    </span>
                  </td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(v)}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteId(v.vehicleId)}>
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
        title={editingId ? "Edit Vehicle" : "Add Vehicle"}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Vehicle Name</label>
            <input
              name="vehicleName"
              className={`form-control ${errors.vehicleName ? "is-invalid" : ""}`}
              value={form.vehicleName}
              onChange={handleChange}
            />
            {errors.vehicleName && <div className="invalid-feedback">{errors.vehicleName}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Model</label>
            <input
              name="model"
              className={`form-control ${errors.model ? "is-invalid" : ""}`}
              value={form.model}
              onChange={handleChange}
            />
            {errors.model && <div className="invalid-feedback">{errors.model}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Plate Number</label>
            <input
              name="plateNumber"
              className={`form-control ${errors.plateNumber ? "is-invalid" : ""}`}
              value={form.plateNumber}
              onChange={handleChange}
            />
            {errors.plateNumber && <div className="invalid-feedback">{errors.plateNumber}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Color</label>
            <input name="color" className="form-control" value={form.color} onChange={handleChange} />
          </div>
          <div className="col-md-6">
            <label className="form-label">Price Per Day</label>
            <input
              type="number"
              step="0.01"
              name="pricePerDay"
              className={`form-control ${errors.pricePerDay ? "is-invalid" : ""}`}
              value={form.pricePerDay}
              onChange={handleChange}
            />
            {errors.pricePerDay && <div className="invalid-feedback">{errors.pricePerDay}</div>}
          </div>
          <div className="col-md-6">
            <label className="form-label">Status</label>
            <select name="status" className="form-select" value={form.status} onChange={handleChange}>
              <option value="Available">Available</option>
              <option value="Rented">Rented</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        show={!!deleteId}
        title="Delete Vehicle"
        message="Are you sure you want to delete this vehicle? This cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
