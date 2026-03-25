import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../stores/auth.store';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

// Request interceptor — attach Bearer token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Track in-progress refresh to avoid multiple parallel refresh calls
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// Response interceptor — handle errors and token refresh
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const status: number | undefined = error.response?.status;

    // Network error — no response at all
    if (!error.response) {
      toast.error('Server bilan ulanish yo\'q');
      return Promise.reject(error);
    }

    // 401 — try token refresh once
    if (status === 401 && !original._retry) {
      const store = useAuthStore.getState();

      // If no refresh token at all — logout immediately
      if (!store.refreshToken) {
        store.logout();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue the request until refresh completes
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }).catch((err) => Promise.reject(err));
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken: store.refreshToken,
        });
        const { accessToken, refreshToken } = res.data as {
          accessToken: string;
          refreshToken: string;
        };
        store.setTokens(accessToken, refreshToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError, null);
        store.logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // 403 — forbidden
    if (status === 403) {
      toast.error("Ruxsat yo'q");
    }

    // 500+ — server error
    if (status !== undefined && status >= 500) {
      toast.error('Server xatosi. Qayta urinib ko\'ring.');
    }

    return Promise.reject(error);
  }
);
