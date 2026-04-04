import axios from "axios";

const api = axios.create({
  // baseURL: "https://hotel-room-management-system-api.onrender.com/api",
  baseURL: "https://hotel-room-management-system-api-x9.vercel.app/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;