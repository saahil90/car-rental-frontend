  import axios from "axios";

  // The ASP.NET Core backend runs on this URL by default (see launchSettings.json,
  // "http" profile). Change this if you run the "https" profile instead
  // (https://localhost:7206) or if you deploy the API somewhere else.
  export const BASE_URL = "http://localhost:5250/api";

  const api = axios.create({
    baseURL: BASE_URL,
    headers: {
      "Content-Type": "application/json",
    },
  });

  export default api;
