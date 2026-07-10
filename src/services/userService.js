import api from "./api";

const userService = {
  getAll: () => api.get("/Users/GetUsers"),

  login: (username, password) =>
    api.post("/Users/Login", null, { params: { username, password } }),

  add: (user) => api.post("/Users/AddUser", user),

  update: (user) => api.put("/Users/UpdateUser", user),

  remove: (id) => api.delete(`/Users/DeleteUser/${id}`),
};

export default userService;
