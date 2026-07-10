import api from "./api";

const rentalService = {
  getAll: () => api.get("/Rentals/GetRentals"),
  add: (rental) => api.post("/Rentals/AddRental", rental),
  update: (rental) => api.put("/Rentals/UpdateRental", rental),
  remove: (id) => api.delete(`/Rentals/DeleteRental/${id}`),
};

export default rentalService;
