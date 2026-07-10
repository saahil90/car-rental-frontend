export default function AlertMessage({ type = "success", message, onClose }) {
  if (!message) return null;

  return (
    <div
      className={`alert alert-${type} alert-dismissible fade show d-flex align-items-center`}
      role="alert"
    >
      <i
        className={`bi ${
          type === "success" ? "bi-check-circle" : "bi-exclamation-triangle"
        } me-2`}
      ></i>
      <div>{message}</div>
      {onClose && (
        <button
          type="button"
          className="btn-close"
          onClick={onClose}
          aria-label="Close"
        ></button>
      )}
    </div>
  );
}
