import { api } from './axios';
import type { Product, Category, Customer, PaymentMethod, Sale, User, DashboardStats, Setting, PageResponse } from '../types';

// Auth
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// Dashboard
export const dashboardApi = {
  getStats: () => api.get<DashboardStats>('/reports/dashboard'),
  getSalesChart: (period: string) => api.get('/reports/sales-chart', { params: { period } }),
};

// Products
export const productsApi = {
  getAll: (params?: object) => api.get<PageResponse<Product>>('/products', { params }),
  getById: (id: number) => api.get<Product>(`/products/${id}`),
  create: (data: Partial<Product>) => api.post<Product>('/products', data),
  update: (id: number, data: Partial<Product>) => api.put<Product>(`/products/${id}`, data),
  delete: (id: number) => api.delete(`/products/${id}`),
  getLowStock: () => api.get<Product[]>('/products/low-stock'),
};

// Categories
export const categoriesApi = {
  getAll: () => api.get<Category[]>('/categories'),
  getById: (id: number) => api.get<Category>(`/categories/${id}`),
  create: (data: Partial<Category>) => api.post<Category>('/categories', data),
  update: (id: number, data: Partial<Category>) => api.put<Category>(`/categories/${id}`, data),
  toggle: (id: number) => api.patch(`/categories/${id}/toggle`),
  delete: (id: number) => api.delete(`/categories/${id}`),
};

// Customers
export const customersApi = {
  getAll: (params?: object) => api.get<PageResponse<Customer>>('/customers', { params }),
  getById: (id: number) => api.get<Customer>(`/customers/${id}`),
  getByPhone: (phone: string) => api.get<Customer>(`/customers/phone/${encodeURIComponent(phone)}`),
  create: (data: Partial<Customer>) => api.post<Customer>('/customers', data),
  update: (id: number, data: Partial<Customer>) => api.put<Customer>(`/customers/${id}`, data),
  delete: (id: number) => api.delete(`/customers/${id}`),
};

// Sales
export const salesApi = {
  getAll: (params?: object) => api.get<PageResponse<Sale>>('/sales', { params }),
  getById: (id: number) => api.get<Sale>(`/sales/${id}`),
  getByDateRange: (from: string, to: string) =>
    api.get<Sale[]>('/sales/by-date', { params: { from, to } }),
  void: (id: number, reason: string) =>
    api.post(`/sales/${id}/void`, { reason }),
  exportCsv: (from: string, to: string) =>
    api.get('/reports/export', {
      params: { from, to },
      responseType: 'blob',
    }),
};

// Payment Methods
export const paymentMethodsApi = {
  getAll: () => api.get<PaymentMethod[]>('/payment-methods'),
  getById: (id: number) => api.get<PaymentMethod>(`/payment-methods/${id}`),
  create: (data: Partial<PaymentMethod>) => api.post<PaymentMethod>('/payment-methods', data),
  update: (id: number, data: Partial<PaymentMethod>) => api.put<PaymentMethod>(`/payment-methods/${id}`, data),
  toggle: (id: number) => api.patch(`/payment-methods/${id}/toggle`),
  delete: (id: number) => api.delete(`/payment-methods/${id}`),
};

// Users
export const usersApi = {
  getAll: (params?: object) => api.get<User[]>('/users', { params }),
  getById: (id: number) => api.get<User>(`/users/${id}`),
  create: (data: Partial<User> & { password?: string }) => api.post<User>('/users', data),
  update: (id: number, data: Partial<User> & { active?: boolean; password?: string; pin?: string }) =>
    api.put<User>(`/users/${id}`, data),
  toggleActive: (id: number) => api.patch(`/users/${id}/toggle`),
  delete: (id: number) => api.delete(`/users/${id}`),
};

// Settings
export const settingsApi = {
  getAll: () => api.get<Setting[]>('/settings'),
  update: (key: string, value: string) => api.put(`/settings/${key}`, { value }),
  bulkUpdate: (settings: Record<string, string>) => api.post('/settings/bulk', settings),
};

// Reports
export const reportsApi = {
  getDashboard: () => api.get('/reports/dashboard'),
  getSalesReport: (from: string, to: string) => api.get('/reports/sales', { params: { from, to } }),
  getTopProducts: (from: string, to: string) => api.get('/reports/top-products', { params: { from, to } }),
  getPaymentStats: (from: string, to: string) => api.get('/reports/payment-stats', { params: { from, to } }),
  getCashierReport: (params: { from: string; to: string; cashierId?: number }) =>
    api.get('/reports/cashiers', { params }),
};
