export interface Product {
  id: number;
  name: string;
  barcode?: string;
  categoryId?: number;
  categoryName?: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stockQuantity: number;
  minStock: number;
  imageUrl?: string;
  description?: string;
  isActive: boolean;
  isLowStock: boolean;
}

export interface Category {
  id: number;
  name: string;
  parentId?: number;
  parentName?: string;
  description?: string;
  isActive: boolean;
  children?: Category[];
}

export interface Customer {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  discountPercent: number;
  bonusPoints: number;
  totalPurchases: number;
  isActive: boolean;
  createdAt: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  type: string;
  isActive: boolean;
  sortOrder: number;
  configJson?: string;
}

export interface Sale {
  id: number;
  saleNumber: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  netAmount: number;
  paidAmount: number;
  changeAmount: number;
  cashierName: string;
  customerName?: string;
  notes?: string;
  createdAt: string;
  items: SaleItem[];
}

export interface SaleItem {
  id: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  subtotal: number;
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: string;
  isActive: boolean;
  hasPin?: boolean;
  pinCodePlain?: string;
  generatedPin?: string;
  createdAt: string;
}

export interface DashboardStats {
  todaySales: number;
  todayRevenue: number;
  yesterdaySales: number;
  yesterdayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  totalProducts: number;
  lowStockProducts: number;
  totalCustomers: number;
  pendingSyncs: number;
  weeklyData?: Array<{ date: string; revenue: number; sales: number }>;
}

export interface CashierReportRow {
  cashierId: number;
  cashierName: string;
  date: string;
  shiftNumber?: string;
  salesCount: number;
  totalAmount: number;
  avgAmount: number;
}

export interface CashierReportSummary {
  totalShifts: number;
  totalSales: number;
  totalRevenue: number;
  rows: CashierReportRow[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface Setting {
  id: number;
  key: string;
  value: string;
  description?: string;
}
