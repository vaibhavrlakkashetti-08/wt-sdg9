import axios from "axios";
import { handleUnauthorized } from "./session-events.js";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api/v1",
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use((response) => response, handleUnauthorized);

let currentUserRequest;

export async function getApiHealth({ signal } = {}) {
  const response = await apiClient.get("/health", { signal });
  return response.data.data;
}

export function getCurrentUser() {
  if (!currentUserRequest) {
    currentUserRequest = apiClient
      .get("/auth/me")
      .then((response) => response.data.data.user)
      .finally(() => {
        currentUserRequest = null;
      });
  }
  return currentUserRequest;
}

export async function registerAccount(credentials) {
  const response = await apiClient.post("/auth/register", credentials);
  return response.data.data.user;
}

export async function loginAccount(credentials) {
  const response = await apiClient.post("/auth/login", credentials);
  return response.data.data.user;
}

export async function logoutAccount() {
  const response = await apiClient.post("/auth/logout");
  return response.data.data;
}