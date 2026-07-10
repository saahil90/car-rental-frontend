import api from "./api";

const paymentService = {
  getAll: () => api.get("/Payments/GetPayments"),
  add: (payment) => api.post("/Payments/AddPayment", payment),
  update: (payment) => api.put("/Payments/UpdatePayment", payment),
  remove: (id) => api.delete(`/Payments/DeletePayment/${id}`),
};

export default paymentService;
