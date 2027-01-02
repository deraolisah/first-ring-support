import axios from "axios";

const apiOrigin = (
  import.meta.env.VITE_API_URL || "http://localhost:5555"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: `${apiOrigin}/api/v1`,
  timeout: 10_000,
  withCredentials: true,
});
