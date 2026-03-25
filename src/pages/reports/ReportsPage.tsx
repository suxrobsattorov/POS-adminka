import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, usersApi } from '../../api/endpoints';
import type { CashierReportRow, User } from '../../types';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { Download, Calendar, Users, TrendingUp, ShoppingCart, DollarSign } from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Period = 'week' | 'month' | 'custom';
type TabId = 'overview' | 'cashier';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmtMoney(v: number) {
  return new Intl.NumberFormat('uz-UZ').format(v) + ' UZS';
}

function fmtMoneyShort(v: number) {
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M';
  if (v >= 1_000) return (v / 1_000).toFixed(0) + 'K';
  return String(v);
}

// ---------------------------------------------------------------------------
// DateRangeBar — shared date range selector
// ---------------------------------------------------------------------------

interface DateRangeBarProps {
  period: Period;
  setPeriod: (p: Period) => void;
  customFrom: string;
  setCustomFrom: (v: string) => void;
  customTo: string;
  setCustomTo: (v: string) => void;
  onExport?: () => void;
  exportLoading?: boolean;
}

function DateRangeBar({
  period,
  setPeriod,
  customFrom,
  setCustomFrom,
  customTo,
  setCustomTo,
  onExport,
}: DateRangeBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {(['week', 'month', 'custom'] as Period[]).map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 text-sm transition-colors ${
              period === p
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {p === 'week' ? '7 kun' : p === 'month' ? 'Bu oy' : 'Maxsus'}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <div className="flex items-center gap-2">
          <Calendar size={15} className="text-gray-400" />
          <input
            type="date"
            value={customFrom}
            onChange={e => setCustomFrom(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <span className="text-gray-500">—</span>
          <input
            type="date"
            value={customTo}
            onChange={e => setCustomTo(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      )}

      {onExport && (
        <button
          onClick={onExport}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl text-sm transition-colors ml-auto"
        >
          <Download size={15} /> Export
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// OverviewTab
// ---------------------------------------------------------------------------

interface OverviewTabProps {
  dateRange: { from: string; to: string };
  onExport: () => void;
}

function OverviewTab({ dateRange, onExport }: OverviewTabProps) {
  const { data: salesReport, isLoading } = useQuery({
    queryKey: ['reports-sales', dateRange],
    queryFn: () => reportsApi.getSalesReport(dateRange.from, dateRange.to).then(r => r.data),
  });

  const { data: topProductsRaw = [] } = useQuery({
    queryKey: ['reports-top-products', dateRange],
    queryFn: () => reportsApi.getTopProducts(dateRange.from, dateRange.to).then(r => r.data),
  });

  const { data: paymentStatsRaw = [] } = useQuery({
    queryKey: ['reports-payments', dateRange],
    queryFn: () => reportsApi.getPaymentStats(dateRange.from, dateRange.to).then(r => r.data),
  });

  const topProducts = topProductsRaw as Array<{ productName: string; totalQuantity: number }>;
  const paymentStats = paymentStatsRaw as Array<{ methodName: string; totalAmount: number }>;

  const dailyData = salesReport?.dailySales ?? [];
  const summary = salesReport?.summary;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-900 border border-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-gray-900 border border-gray-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Jami sotuv', value: fmtMoney(summary.totalRevenue), icon: DollarSign, color: 'bg-blue-600' },
            { label: 'Cheklarning soni', value: summary.totalSales?.toLocaleString() ?? '0', icon: ShoppingCart, color: 'bg-green-600' },
            { label: "O'rtacha chek", value: fmtMoney(summary.avgOrderValue), icon: TrendingUp, color: 'bg-yellow-600' },
            { label: 'Jami chegirma', value: fmtMoney(summary.totalDiscount), icon: Users, color: 'bg-purple-600' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-gray-400 text-xs mb-2">{item.label}</p>
                    <p className="text-white font-bold text-xl">{item.value}</p>
                  </div>
                  <div className={`w-9 h-9 ${item.color} rounded-lg flex items-center justify-center`}>
                    <Icon size={16} className="text-white" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!summary && !isLoading && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <TrendingUp size={40} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Ma'lumotlar topilmadi</p>
          <p className="text-gray-500 text-sm mt-1">Tanlangan davr uchun sotuv ma'lumotlari yo'q</p>
        </div>
      )}

      {/* Revenue area chart */}
      {dailyData.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Kunlik sotuv dinamikasi</h3>
            <button
              onClick={onExport}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Download size={12} />
              Export
            </button>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={dailyData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <YAxis
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickFormatter={v => fmtMoneyShort(Number(v))}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }}
                formatter={(v) => [fmtMoney(Number(v)), 'Sotuv']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fill="url(#revGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top products */}
        {topProducts.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Top mahsulotlar</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topProducts.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={v => v + ' ta'} />
                <YAxis type="category" dataKey="productName" tick={{ fill: '#9ca3af', fontSize: 11 }} width={100} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                  labelStyle={{ color: '#9ca3af' }}
                />
                <Bar dataKey="totalQuantity" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Payment methods pie */}
        {paymentStats.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">To'lov usullari</h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={paymentStats}
                  dataKey="totalAmount"
                  nameKey="methodName"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={50}
                  paddingAngle={3}
                >
                  {paymentStats.map((_: unknown, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                  formatter={(v) => [fmtMoney(Number(v))]}
                />
                <Legend
                  formatter={(value) => <span style={{ color: '#9ca3af', fontSize: 12 }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CashierReportTab
// ---------------------------------------------------------------------------

interface CashierReportTabProps {
  dateRange: { from: string; to: string };
}

function CashierReportTab({ dateRange }: CashierReportTabProps) {
  const [cashierId, setCashierId] = useState<number | ''>('');

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll({ role: 'CASHIER' }).then(r => r.data as User[]),
  });

  const cashiers = (users as User[]).filter(u => u.role === 'CASHIER' || u.role === 'ADMIN' || u.role === 'MANAGER');

  const {
    data: reportData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['reports-cashier', dateRange, cashierId],
    queryFn: () =>
      reportsApi.getCashierReport({
        from: dateRange.from,
        to: dateRange.to,
        cashierId: cashierId !== '' ? cashierId : undefined,
      }).then(r => r.data),
  });

  const rows: CashierReportRow[] = reportData?.rows ?? (Array.isArray(reportData) ? reportData : []);
  const summary = reportData?.summary ?? reportData;

  const totalShifts = summary?.totalShifts ?? rows.length;
  const totalSales = summary?.totalSales ?? rows.reduce((acc: number, r: CashierReportRow) => acc + r.salesCount, 0);
  const totalRevenue = summary?.totalRevenue ?? rows.reduce((acc: number, r: CashierReportRow) => acc + r.totalAmount, 0);
  const uniqueCashiers = new Set(rows.map((r: CashierReportRow) => r.cashierId)).size;

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Users size={15} className="text-gray-400" />
          <span className="text-sm text-gray-400">Kassir:</span>
        </div>
        <select
          value={cashierId}
          onChange={e => setCashierId(e.target.value === '' ? '' : Number(e.target.value))}
          className="bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500 min-w-[200px]"
        >
          <option value="">Barcha kassirlar</option>
          {cashiers.map(u => (
            <option key={u.id} value={u.id}>
              {u.fullName || u.username}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 ml-auto">
          {dateRange.from} — {dateRange.to}
        </p>
      </div>

      {/* Summary cards */}
      {!isLoading && !isError && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-xs mb-2">Kassirlar soni</p>
            <p className="text-2xl font-bold text-purple-400">{uniqueCashiers}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-xs mb-2">Jami smenalar</p>
            <p className="text-2xl font-bold text-white">{totalShifts}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-xs mb-2">Jami sotuvlar</p>
            <p className="text-2xl font-bold text-green-400">{totalSales}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-xs mb-2">Jami daromad</p>
            <p className="text-xl font-bold text-blue-400">{fmtMoney(totalRevenue)}</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 font-medium px-5 py-3">Kassir</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">Sana</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">Smena</th>
              <th className="text-right text-gray-400 font-medium px-5 py-3">Sotuvlar soni</th>
              <th className="text-right text-gray-400 font-medium px-5 py-3">Jami summa</th>
              <th className="text-right text-gray-400 font-medium px-5 py-3">O'rtacha chek</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-800/50">
                  {[...Array(6)].map((__, j) => (
                    <td key={j} className="px-5 py-3">
                      <div className="h-4 bg-gray-800 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : isError ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <TrendingUp size={36} className="text-gray-700" />
                    <p className="text-gray-400">Ma'lumotlar yuklanmadi</p>
                    <button
                      onClick={() => refetch()}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm transition-colors"
                    >
                      Qayta urinish
                    </button>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Users size={36} className="text-gray-700" />
                    <p className="text-gray-400 font-medium">Ma'lumot topilmadi</p>
                    <p className="text-gray-500 text-xs">Tanlangan davr uchun kassir hisoboti yo'q</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row: CashierReportRow, idx: number) => (
                <tr
                  key={idx}
                  className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {(row.cashierName ?? '?')[0]?.toUpperCase()}
                      </div>
                      <span className="text-white font-medium">{row.cashierName}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-300 text-xs whitespace-nowrap">
                    {row.date
                      ? new Date(row.date).toLocaleDateString('uz-UZ')
                      : '—'}
                  </td>
                  <td className="px-5 py-3">
                    {row.shiftNumber ? (
                      <span className="bg-gray-800 text-gray-300 px-2 py-0.5 rounded text-xs font-mono">
                        #{row.shiftNumber}
                      </span>
                    ) : (
                      <span className="text-gray-600 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-white font-semibold">{row.salesCount}</span>
                    <span className="text-gray-500 text-xs ml-1">ta</span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-green-400 font-semibold">{fmtMoney(row.totalAmount)}</span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-gray-300">{fmtMoney(row.avgAmount)}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {/* Footer totals */}
          {!isLoading && !isError && rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-700 bg-gray-800/30">
                <td className="px-5 py-3 text-gray-300 font-semibold text-sm" colSpan={3}>
                  Jami
                </td>
                <td className="px-5 py-3 text-right text-white font-bold">{totalSales} ta</td>
                <td className="px-5 py-3 text-right text-green-400 font-bold">{fmtMoney(totalRevenue)}</td>
                <td className="px-5 py-3 text-right text-gray-400">
                  {totalSales > 0 ? fmtMoney(Math.round(totalRevenue / totalSales)) : '—'}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main ReportsPage
// ---------------------------------------------------------------------------

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [customFrom, setCustomFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customTo, setCustomTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const dateRange = (() => {
    if (period === 'week') return { from: format(subDays(new Date(), 6), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') };
    if (period === 'month') return { from: format(startOfMonth(new Date()), 'yyyy-MM-dd'), to: format(endOfMonth(new Date()), 'yyyy-MM-dd') };
    return { from: customFrom, to: customTo };
  })();

  const handleExport = () => {
    const params = new URLSearchParams({ from: dateRange.from, to: dateRange.to });
    window.open(`/api/v1/reports/export?${params}`, '_blank');
  };

  const TABS: Array<{ id: TabId; label: string }> = [
    { id: 'overview', label: 'Umumiy hisobot' },
    { id: 'cashier', label: 'Kassir hisoboti' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Hisobotlar</h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1 w-fit">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date range selector */}
      <DateRangeBar
        period={period}
        setPeriod={setPeriod}
        customFrom={customFrom}
        setCustomFrom={setCustomFrom}
        customTo={customTo}
        setCustomTo={setCustomTo}
        onExport={activeTab === 'overview' ? handleExport : undefined}
      />

      {/* Tab content */}
      {activeTab === 'overview' && (
        <OverviewTab dateRange={dateRange} onExport={handleExport} />
      )}

      {activeTab === 'cashier' && (
        <CashierReportTab dateRange={dateRange} />
      )}
    </div>
  );
}
