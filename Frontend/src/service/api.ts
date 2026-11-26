import axios from "axios";

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const apiFetch = async (
  input: string,
  init: RequestInit = {}
): Promise<Response> => {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem("token");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = input.startsWith("http") ? input : `${API_URL}${input}`;
  const response = await fetch(url, { ...init, headers });

  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
  }
  return response;
};

const API = axios.create({
  baseURL: API_URL,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default API;