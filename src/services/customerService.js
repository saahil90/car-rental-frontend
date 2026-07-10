import api from "./api";

const customerService = {
  getAll: () => api.get("/Customers/GetCustomers"),
  add: (customer) => api.post("/Customers/AddCustomer", customer),
  update: (customer) => api.put("/Customers/UpdateCustomer", customer),
  remove: (id) => api.delete(`/Customers/DeleteCustomer/${id}`),
};

export default customerService;
