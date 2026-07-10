import api from "./api";

const vehicleService = {
  getAll: () => api.get("/Vehicles/GetVehicles"),
  add: (vehicle) => api.post("/Vehicles/AddVehicle", vehicle),
  update: (vehicle) => api.put("/Vehicles/UpdateVehicle", vehicle),
  remove: (id) => api.delete(`/Vehicles/DeleteVehicle/${id}`),
};

export default vehicleService;
