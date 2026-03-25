import { useQuery } from '@tanstack/react-query';
import {
  Package, Users, ShoppingCart, AlertTriangle, DollarSign,
  TrendingUp, TrendingDown, ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardApi, reportsApi } from '../../api/endpoints';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { format, subDays } from 'date-fns';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

function formatFull(value: number): string {
  return new Intl.NumberFormat('uz-UZ').format(value) + ' UZS';
}

// ---------------------------------------------------------------------------
// StatCard
// ---------------------------------------------------------------------------

interface StatCardDelta {
  value: number;
  percent: number;
}

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  delta?: StatCardDelta;
  subtitle?: string;
  href?: string;
  loading?: boolean;
}

function StatCard({ title, value, icon, color, delta, subtitle, href, loading }: StatCardProps) {
  if (loading) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="h-3 bg-gray-800 rounded w-24 mb-3" />
            <div className="h-7 bg-gray-800 rounded w-32 mb-2" />
            <div className="h-3 bg-gray-800 rounded w-20" />
          </div>
          <div className="w-10 h-10 bg-gray-800 rounded-lg" />
        </div>
      </div>
    );
  }

  const isPositive = delta ? delta.value >= 0 : null;

  const content = (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 group hover:border-gray-700 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-white mt-1 truncate">{value}</p>

          {delta && (
            <div className={`flex items-center gap-1 mt-1.5 text-xs font-medium ${
              isPositive ? 'text-green-400' : 'text-red-400'
            }`}>
              {isPositive
                ? <TrendingUp size={12} />
                : <TrendingDown size={12} />
              }
              <span>
                {isPositive ? '+' : ''}{delta.value} ({isPositive ? '+' : ''}{delta.percent.toFixed(1)}%)
              </span>
              <span className="text-gray-500 font-normal ml-0.5">kechaga nisbatan</span>
            </div>
          )}

          {subtitle && !delta && (
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
          {icon}
        </div>
      </div>

      {href && (
        <div className="mt-3 flex items-center gap-1 text-xs text-gray-500 group-hover:text-blue-400 transition-colors">
          <span>Ko'rish</span>
          <ArrowRight size={11} />
        </div>
      )}
    </div>
  );

  if (href) {
    return <Link to={href}>{content}</Link>;
  }
  return content;
}

// ---------------------------------------------------------------------------
// Chart Skeleton
// ---------------------------------------------------------------------------

function ChartSkeleton() {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="h-4 bg-gray-800 rounded w-36 mb-4 animate-pulse" />
      <div className="h-[200px] bg-gray-800 animate-pulse rounded-lg" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.getStats().then(r => r.data),
    staleTime: 30_000,
  });

  const dateFrom = format(subDays(new Date(), 6), 'yyyy-MM-dd');
  const dateTo = format(new Date(), 'yyyy-MM-dd');

  const { data: salesReport, isLoading: chartLoading } = useQuery({
    queryKey: ['dashboard-chart', dateFrom, dateTo],
    queryFn: () => reportsApi.getSalesReport(dateFrom, dateTo).then(r => r.data),
    staleTime: 60_000,
  });

  const chartData: Array<{ day: string; revenue: number; sales: number }> =
    (salesReport?.dailySales ?? []).map((d: { date: string; revenue: number; salesCount?: number }) => ({
      day: d.date ? format(new Date(d.date), 'dd.MM') : '',
      revenue: d.revenue ?? 0,
      sales: d.salesCount ?? 0,
    }));

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          loading={statsLoading}
          title="Bugungi sotuvlar"
          value={stats?.todaySales ?? 0}
          icon={<ShoppingCart size={18} className="text-white" />}
          color="bg-blue-600"
          delta={
            stats?.yesterdaySales != null
              ? {
                  value: (stats.todaySales ?? 0) - stats.yesterdaySales,
                  percent: stats.yesterdaySales > 0
                    ? (((stats.todaySales ?? 0) - stats.yesterdaySales) / stats.yesterdaySales) * 100
                    : 0,
                }
              : undefined
          }
          href="/sales"
        />
        <StatCard
          loading={statsLoading}
          title="Bugungi daromad"
          value={`${formatPrice(stats?.todayRevenue ?? 0)} UZS`}
          icon={<DollarSign size={18} className="text-white" />}
          color="bg-green-600"
          delta={
            stats?.yesterdayRevenue != null
              ? {
                  value: (stats.todayRevenue ?? 0) - stats.yesterdayRevenue,
                  percent: stats.yesterdayRevenue > 0
                    ? (((stats.todayRevenue ?? 0) - stats.yesterdayRevenue) / stats.yesterdayRevenue) * 100
                    : 0,
                }
              : undefined
          }
          subtitle={
            !stats?.yesterdayRevenue && stats?.weekRevenue
              ? `Haftalik: ${formatFull(stats.weekRevenue)}`
              : undefined
          }
        />
        <StatCard
          loading={statsLoading}
          title="Mahsulotlar"
          value={stats?.totalProducts ?? 0}
          icon={<Package size={18} className="text-white" />}
          color="bg-purple-600"
          subtitle={
            stats?.lowStockProducts
              ? `${stats.lowStockProducts} ta kam qolgan`
              : 'Hammasi yetarli'
          }
          href={stats?.lowStockProducts ? '/products?lowStock=true' : '/products'}
        />
        <StatCard
          loading={statsLoading}
          title="Mijozlar"
          value={stats?.totalCustomers ?? 0}
          icon={<Users size={18} className="text-white" />}
          color="bg-orange-600"
          href="/customers"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {chartLoading ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
          </>
        ) : (
          <>
            {/* Revenue area chart */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Haftalik daromad</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={formatPrice} />
                  <Tooltip
                    contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                    labelStyle={{ color: '#f3f4f6' }}
                    formatter={(v) => [`${formatFull(Number(v))}`, 'Daromad']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3b82f6"
                    fill="url(#revenue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Sales count bar chart */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Sotuvlar soni</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} />
                  <Tooltip
                    contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                    labelStyle={{ color: '#f3f4f6' }}
                    formatter={(v) => [Number(v), 'Sotuvlar']}
                  />
                  <Bar dataKey="sales" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Low stock warning */}
      {!statsLoading && stats && stats.lowStockProducts > 0 && (
        <Link
          to="/products?lowStock=true"
          className="block bg-yellow-900/20 border border-yellow-700/50 rounded-xl p-4 hover:bg-yellow-900/30 transition-colors"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-yellow-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-yellow-400 font-medium">Kam qolgan mahsulotlar</p>
              <p className="text-yellow-500/80 text-sm">
                {stats.lowStockProducts} ta mahsulot minimum darajasidan past
              </p>
            </div>
            <ArrowRight size={16} className="text-yellow-600" />
          </div>
        </Link>
      )}
    </div>
  );
}
