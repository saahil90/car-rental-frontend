import { useEffect, useMemo, useState } from "react";
import paymentService from "../services/paymentService";
import rentalService from "../services/rentalService";
import customerService from "../services/customerService";
import FormModal from "../components/FormModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertMessage from "../components/AlertMessage";
import { validateForm, isRequired, isPositiveNumber, hasErrors } from "../utils/validation";

const todayStr = () => new Date().toISOString().slice(0, 10);
const EPSILON = 0.01; // tolerance for floating point cents

const EMPTY_FORM = {
  paymentId: 0,
  rentalId: "",
  type: "Payment", // "Payment" or "Refund" - UI-only concept, stored as a signed amount
  amount: "",
  paymentDate: todayStr(),
  paymentMethod: "Cash",
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);

  const rentalLabel = (id) => {
    const r = rentals.find((r) => r.rentalId === id);
    if (!r) return `#${id}`;
    const cust = customers.find((c) => c.customerId === r.customerId);
    return `Rental #${r.rentalId} - ${cust?.fullName || "Customer #" + r.customerId}`;
  };

  const customerNameForRental = (rentalId) => {
    const r = rentals.find((r) => r.rentalId === rentalId);
    if (!r) return "-";
    return customers.find((c) => c.customerId === r.customerId)?.fullName || `Customer #${r.customerId}`;
  };

  // LOGIC: net amount already settled on a rental so far, based on every
  // OTHER payment record for that rental (excluding the one being edited).
  // Payments are positive, refunds are stored as negative amounts, so a
  // plain sum already gives the correct net-paid figure.
  const alreadyPaidFor = (rentalId, excludePaymentId = null) =>
    payments
      .filter((p) => p.rentalId === rentalId && p.paymentId !== excludePaymentId)
      .reduce((sum, p) => sum + Number(p.amount), 0);

  const remainingFor = (rentalId, excludePaymentId = null) => {
    const rental = rentals.find((r) => r.rentalId === rentalId);
    if (!rental) return 0;
    return Number(rental.totalAmount) - alreadyPaidFor(rentalId, excludePaymentId);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [paymentsRes, rentalsRes, customersRes] = await Promise.all([
        paymentService.getAll(),
        rentalService.getAll(),
        customerService.getAll(),
      ]);
      setPayments(paymentsRes.data.data || []);
      setRentals(rentalsRes.data.data || []);
      setCustomers(customersRes.data.data || []);
    } catch {
      setAlert({ type: "danger", message: "Failed to load payments from the API." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // ---- Summary cards across ALL rentals/payments ----
  const summary = useMemo(() => {
    const totalCollected = payments
      .filter((p) => Number(p.amount) > 0)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const totalRefunded = payments
      .filter((p) => Number(p.amount) < 0)
      .reduce((sum, p) => sum + Math.abs(Number(p.amount)), 0);
    const netRevenue = totalCollected - totalRefunded;
    const totalOutstanding = rentals.reduce((sum, r) => {
      const remaining = Number(r.totalAmount) - alreadyPaidFor(r.rentalId);
      return sum + Math.max(remaining, 0);
    }, 0);
    return { totalCollected, totalRefunded, netRevenue, totalOutstanding };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, rentals]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return payments;
    return payments.filter(
      (p) =>
        rentalLabel(p.rentalId).toLowerCase().includes(term) ||
        p.paymentMethod?.toLowerCase().includes(term)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, search, rentals, customers]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditingId(p.paymentId);
    setForm({
      ...p,
      type: Number(p.amount) < 0 ? "Refund" : "Payment",
      amount: Math.abs(Number(p.amount)),
      paymentDate: p.paymentDate?.slice(0, 10),
    });
    setErrors({});
    setShowModal(true);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Live numbers shown in the "Rental Summary" box while the modal is open.
  const selectedRental = rentals.find((r) => r.rentalId === Number(form.rentalId));
  const totalDue = selectedRental ? Number(selectedRental.totalAmount) : 0;
  const netPaidBeforeThis = form.rentalId
    ? alreadyPaidFor(Number(form.rentalId), editingId)
    : 0;
  const remainingBefore = totalDue - netPaidBeforeThis;
  const enteredAmount = Number(form.amount) || 0;
  const signedAmount = form.type === "Refund" ? -enteredAmount : enteredAmount;
  const remainingAfter = remainingBefore - signedAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form, {
      rentalId: [{ test: isRequired, message: "Please select a rental." }],
      amount: [
        { test: isRequired, message: "Amount is required." },
        { test: isPositiveNumber, message: "Amount must be a positive number." },
      ],
      paymentDate: [{ test: isRequired, message: "Date is required." }],
    });

    if (form.rentalId && form.amount) {
      if (form.type === "Payment" && enteredAmount - remainingBefore > EPSILON) {
        validationErrors.amount = `Amount exceeds the remaining balance of $${remainingBefore.toFixed(2)}. This rental only owes that much.`;
      }
      if (form.type === "Refund" && enteredAmount - netPaidBeforeThis > EPSILON) {
        validationErrors.amount = `Cannot refund more than the $${netPaidBeforeThis.toFixed(2)} already collected on this rental.`;
      }
    }

    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    const payload = {
      ...form,
      rentalId: Number(form.rentalId),
      amount: signedAmount,
    };
    delete payload.type;

    try {
      const { data } = editingId
        ? await paymentService.update(payload)
        : await paymentService.add(payload);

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
      const { data } = await paymentService.remove(deleteId);
      setAlert({ type: data.status ? "success" : "danger", message: data.message });
      loadAll();
    } catch {
      setAlert({ type: "danger", message: "Failed to delete payment." });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">
          <i className="bi bi-cash-coin me-2"></i>Payments
        </h4>
        <button className="btn btn-primary" onClick={openAdd}>
          <i className="bi bi-plus-lg me-1"></i>Add Payment / Refund
        </button>
      </div>

      <AlertMessage {...alert} onClose={() => setAlert(null)} />

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3">
          <div className="card crms-stat-card border-0 shadow-sm border-start border-4 border-success">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Total Collected</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : `$${summary.totalCollected.toFixed(2)}`}</div>
              </div>
              <i className="bi bi-cash-stack fs-2 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card crms-stat-card border-0 shadow-sm border-start border-4 border-danger">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Total Refunded</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : `$${summary.totalRefunded.toFixed(2)}`}</div>
              </div>
              <i className="bi bi-arrow-counterclockwise fs-2 text-danger"></i>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card crms-stat-card border-0 shadow-sm border-start border-4 border-primary">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Net Revenue</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : `$${summary.netRevenue.toFixed(2)}`}</div>
              </div>
              <i className="bi bi-graph-up-arrow fs-2 text-primary"></i>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card crms-stat-card border-0 shadow-sm border-start border-4 border-warning">
            <div className="card-body d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small">Outstanding</div>
                <div className="fs-4 fw-semibold">{loading ? "…" : `$${summary.totalOutstanding.toFixed(2)}`}</div>
              </div>
              <i className="bi bi-hourglass-split fs-2 text-warning"></i>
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
              placeholder="Search by rental or method..."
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
                <th>Rental</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Method</th>
                <th>Rental Balance</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-4"><span className="spinner-border spinner-border-sm"></span></td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">No payments found.</td></tr>
              )}
              {filtered.map((p) => {
                const rental = rentals.find((r) => r.rentalId === p.rentalId);
                const netPaid = alreadyPaidFor(p.rentalId);
                const balance = rental ? Number(rental.totalAmount) - netPaid : 0;
                const isRefund = Number(p.amount) < 0;
                return (
                  <tr key={p.paymentId}>
                    <td>{p.paymentId}</td>
                    <td>{rentalLabel(p.rentalId)}</td>
                    <td>
                      {isRefund ? (
                        <span className="badge text-bg-danger">Refund</span>
                      ) : (
                        <span className="badge text-bg-success">Payment</span>
                      )}
                    </td>
                    <td className={isRefund ? "text-danger fw-semibold" : ""}>
                      {isRefund ? "-" : ""}${Math.abs(Number(p.amount)).toFixed(2)}
                    </td>
                    <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                    <td><span className="badge text-bg-light border">{p.paymentMethod}</span></td>
                    <td>
                      {balance <= EPSILON ? (
                        <span className="badge text-bg-success">Fully Paid</span>
                      ) : (
                        <span className="badge text-bg-warning text-dark">
                          ${balance.toFixed(2)} remaining
                        </span>
                      )}
                    </td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(p)}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setDeleteId(p.paymentId)}>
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
        title={editingId ? "Edit Payment" : "Add Payment / Refund"}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
      >
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label">Type</label>
            <div className="btn-group w-100" role="group">
              <input
                type="radio"
                className="btn-check"
                name="type"
                id="type-payment"
                autoComplete="off"
                checked={form.type === "Payment"}
                onChange={() => setForm({ ...form, type: "Payment" })}
              />
              <label className="btn btn-outline-success" htmlFor="type-payment">
                <i className="bi bi-cash-coin me-1"></i>Payment
              </label>

              <input
                type="radio"
                className="btn-check"
                name="type"
                id="type-refund"
                autoComplete="off"
                checked={form.type === "Refund"}
                onChange={() => setForm({ ...form, type: "Refund" })}
              />
              <label className="btn btn-outline-danger" htmlFor="type-refund">
                <i className="bi bi-arrow-counterclockwise me-1"></i>Refund
              </label>
            </div>
          </div>

          <div className="col-12">
            <label className="form-label">Rental</label>
            <select
              name="rentalId"
              className={`form-select ${errors.rentalId ? "is-invalid" : ""}`}
              value={form.rentalId}
              onChange={handleChange}
            >
              <option value="">-- Select rental --</option>
              {rentals.map((r) => {
                const remaining = remainingFor(r.rentalId, editingId);
                const fullyPaid = remaining <= EPSILON;
                const disable =
                  form.type === "Payment" && fullyPaid && Number(form.rentalId) !== r.rentalId;
                return (
                  <option key={r.rentalId} value={r.rentalId} disabled={disable}>
                    {rentalLabel(r.rentalId)}
                    {fullyPaid ? " (Fully Paid)" : ` (Remaining: $${remaining.toFixed(2)})`}
                  </option>
                );
              })}
            </select>
            {errors.rentalId && <div className="invalid-feedback">{errors.rentalId}</div>}
          </div>

          {selectedRental && (
            <div className="col-12">
              <div className="card bg-body-tertiary border-0">
                <div className="card-body py-2">
                  <div className="row text-center g-2">
                    <div className="col-3">
                      <div className="text-muted small">Customer</div>
                      <div className="fw-semibold">{customerNameForRental(selectedRental.rentalId)}</div>
                    </div>
                    <div className="col-3">
                      <div className="text-muted small">Total Due</div>
                      <div className="fw-semibold text-primary">${totalDue.toFixed(2)}</div>
                    </div>
                    <div className="col-3">
                      <div className="text-muted small">{form.type === "Refund" ? "Refunding" : "Paying Now"}</div>
                      <div className={`fw-semibold ${form.type === "Refund" ? "text-danger" : "text-success"}`}>
                        ${enteredAmount.toFixed(2)}
                      </div>
                    </div>
                    <div className="col-3">
                      <div className="text-muted small">Remaining After</div>
                      <div className={`fw-semibold ${remainingAfter > EPSILON ? "text-danger" : "text-success"}`}>
                        ${Math.max(remainingAfter, 0).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {form.amount && form.type === "Payment" && remainingAfter > EPSILON && (
                    <div className="alert alert-warning py-1 px-2 mt-2 mb-0 small">
                      <i className="bi bi-exclamation-triangle me-1"></i>
                      Partial payment — ${remainingAfter.toFixed(2)} will still be owed on this rental.
                    </div>
                  )}
                  {form.amount && form.type === "Payment" && remainingAfter <= EPSILON && remainingAfter > -EPSILON && (
                    <div className="alert alert-success py-1 px-2 mt-2 mb-0 small">
                      <i className="bi bi-check-circle me-1"></i>
                      This payment fully settles the rental.
                    </div>
                  )}
                  {form.amount && form.type === "Refund" && (
                    <div className="alert alert-danger py-1 px-2 mt-2 mb-0 small">
                      <i className="bi bi-arrow-counterclockwise me-1"></i>
                      ${enteredAmount.toFixed(2)} will be refunded to the customer. Balance owed goes back up to ${Math.max(remainingAfter, 0).toFixed(2)}.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="col-md-6">
            <label className="form-label">Amount ($)</label>
            <input
              type="number"
              step="0.01"
              name="amount"
              className={`form-control ${errors.amount ? "is-invalid" : ""}`}
              value={form.amount}
              onChange={handleChange}
            />
            {errors.amount && <div className="invalid-feedback">{errors.amount}</div>}
          </div>

          <div className="col-md-6">
            <label className="form-label">Date</label>
            <input
              type="date"
              name="paymentDate"
              className={`form-control ${errors.paymentDate ? "is-invalid" : ""}`}
              value={form.paymentDate}
              onChange={handleChange}
            />
            {errors.paymentDate && <div className="invalid-feedback">{errors.paymentDate}</div>}
          </div>

          <div className="col-md-6">
            <label className="form-label">Payment Method</label>
            <select name="paymentMethod" className="form-select" value={form.paymentMethod} onChange={handleChange}>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Mobile Money">Mobile Money</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
        </div>
      </FormModal>

      <ConfirmModal
        show={!!deleteId}
        title="Delete Payment"
        message="Are you sure you want to delete this payment record?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
