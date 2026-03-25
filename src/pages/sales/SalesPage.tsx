import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Eye, X, Package, CreditCard, User, Hash, Filter, Calendar,
  ChevronDown, Download, Ban, Printer,
} from 'lucide-react';
import { salesApi } from '../../api/endpoints';
import type { Sale } from '../../types';
import toast from 'react-hot-toast';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getDefaultDates() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 7);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { from: fmt(from), to: fmt(to) };
}

const defaults = getDefaultDates();

function fmt(v: number) {
  if (v == null) return '—';
  return new Intl.NumberFormat('uz-UZ').format(v) + ' UZS';
}

const STATUS_LABELS: Record<string, string> = {
  COMPLETED: 'Yakunlandi',
  PENDING: 'Kutmoqda',
  VOIDED: 'Bekor',
  REFUNDED: 'Qaytarildi',
};

function statusColor(s: string) {
  switch (s) {
    case 'COMPLETED': return 'bg-green-900/50 text-green-400 border border-green-800';
    case 'PENDING': return 'bg-yellow-900/50 text-yellow-400 border border-yellow-800';
    case 'VOIDED': return 'bg-red-900/50 text-red-400 border border-red-800';
    case 'REFUNDED': return 'bg-purple-900/50 text-purple-400 border border-purple-800';
    default: return 'bg-gray-800 text-gray-400';
  }
}

// ---------------------------------------------------------------------------
// SaleDetailModal
// ---------------------------------------------------------------------------

interface SaleWithPayments extends Sale {
  payments?: Array<{ paymentMethodName: string; amount: number; changeAmount?: number }>;
  terminalId?: string;
}

interface SaleDetailModalProps {
  saleId: number;
  onClose: () => void;
  onVoided?: () => void;
}

function SaleDetailModal({ saleId, onClose, onVoided }: SaleDetailModalProps) {
  const qc = useQueryClient();
  const [showVoidConfirm, setShowVoidConfirm] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState('');

  const { data: saleDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['sale-detail', saleId],
    queryFn: () => salesApi.getById(saleId).then(r => r.data as SaleWithPayments),
    enabled: saleId !== null,
  });

  const voidMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      salesApi.void(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['sale-detail', saleId] });
      toast.success('Sotuv bekor qilindi');
      setShowVoidConfirm(false);
      onVoided?.();
      onClose();
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const handleVoid = () => {
    if (!voidReason.trim()) {
      setVoidError('Sababni kiriting');
      return;
    }
    voidMutation.mutate({ id: saleId, reason: voidReason });
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600/20 rounded-xl flex items-center justify-center">
              <Hash size={16} className="text-blue-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                {saleDetail ? `Sotuv #${saleDetail.saleNumber}` : 'Yuklanmoqda...'}
              </h3>
              {saleDetail && (
                <p className="text-xs text-gray-400">
                  {new Date(saleDetail.createdAt).toLocaleString('uz-UZ')}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saleDetail && (
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(saleDetail.status)}`}>
                {STATUS_LABELS[saleDetail.status] ?? saleDetail.status}
              </span>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-700 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        {detailLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : saleDetail ? (
          <div className="overflow-y-auto flex-1">
            {/* Section 1: Asosiy info */}
            <div className="grid grid-cols-2 gap-3 p-4">
              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <User size={13} className="text-gray-400" />
                  <span className="text-xs text-gray-400">Kassir</span>
                </div>
                <p className="text-sm font-medium text-white">{saleDetail.cashierName || '—'}</p>
              </div>
              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <User size={13} className="text-green-400" />
                  <span className="text-xs text-gray-400">Mijoz</span>
                </div>
                <p className="text-sm font-medium text-white">
                  {saleDetail.customerName || 'Anonim'}
                </p>
              </div>
              {saleDetail.terminalId && (
                <div className="bg-gray-800/60 rounded-xl p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Hash size={13} className="text-gray-400" />
                    <span className="text-xs text-gray-400">Terminal ID</span>
                  </div>
                  <p className="text-sm font-medium text-white font-mono">{saleDetail.terminalId}</p>
                </div>
              )}
              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Package size={13} className="text-gray-400" />
                  <span className="text-xs text-gray-400">Mahsulotlar</span>
                </div>
                <p className="text-sm font-medium text-white">
                  {saleDetail.items?.length ?? 0} ta
                </p>
              </div>
            </div>

            {/* Section 2: Mahsulotlar table */}
            <div className="px-4 pb-2">
              <div className="flex items-center gap-2 mb-3">
                <Package size={14} className="text-gray-400" />
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Mahsulotlar
                </span>
              </div>
              <div className="bg-gray-800/40 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-700/50">
                      <th className="text-left text-gray-500 font-medium px-4 py-2">Nomi</th>
                      <th className="text-right text-gray-500 font-medium px-4 py-2">Miqdor</th>
                      <th className="text-right text-gray-500 font-medium px-4 py-2">Narx</th>
                      <th className="text-right text-gray-500 font-medium px-4 py-2">Chegirma</th>
                      <th className="text-right text-gray-500 font-medium px-4 py-2">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!saleDetail.items?.length ? (
                      <tr>
                        <td colSpan={5} className="text-gray-500 text-center py-4">
                          Mahsulot topilmadi
                        </td>
                      </tr>
                    ) : saleDetail.items.map((item, i) => (
                      <tr key={item.id} className={i < saleDetail.items.length - 1 ? 'border-b border-gray-700/40' : ''}>
                        <td className="px-4 py-2.5 text-white">{item.productName}</td>
                        <td className="px-4 py-2.5 text-right text-gray-300">{item.quantity}</td>
                        <td className="px-4 py-2.5 text-right text-gray-300">
                          {fmt(item.unitPrice)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {item.discountPercent > 0
                            ? <span className="text-green-400">-{item.discountPercent}%</span>
                            : <span className="text-gray-500">—</span>
                          }
                        </td>
                        <td className="px-4 py-2.5 text-right text-white font-medium">
                          {fmt(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 3: Moliyaviy summary */}
            <div className="mx-4 mb-3 mt-3 bg-gray-800/60 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Jami:</span>
                <span className="text-white">
                  {fmt((saleDetail.netAmount ?? 0) + (saleDetail.discountAmount ?? 0))}
                </span>
              </div>
              {saleDetail.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Chegirma:</span>
                  <span className="text-green-400">-{fmt(saleDetail.discountAmount)}</span>
                </div>
              )}
              {saleDetail.taxAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Soliq:</span>
                  <span className="text-gray-300">{fmt(saleDetail.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm border-t border-gray-700 pt-2">
                <span className="text-gray-300 font-semibold">To'lov summasi:</span>
                <span className="text-blue-400 font-bold text-base">{fmt(saleDetail.netAmount)}</span>
              </div>
            </div>

            {/* Section 4: To'lovlar */}
            {(saleDetail.payments?.length || saleDetail.paidAmount) ? (
              <div className="px-4 pb-2">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard size={14} className="text-gray-400" />
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                    To'lovlar
                  </span>
                </div>
                <div className="bg-gray-800/40 rounded-xl overflow-hidden">
                  {saleDetail.payments?.length ? (
                    saleDetail.payments.map((p, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center px-4 py-3 border-b border-gray-700/50 last:border-0"
                      >
                        <span className="text-sm text-gray-300">{p.paymentMethodName}</span>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-white">{fmt(p.amount)}</span>
                          {p.changeAmount != null && p.changeAmount > 0 && (
                            <p className="text-xs text-yellow-400">Qaytim: {fmt(p.changeAmount)}</p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-3 flex justify-between">
                      <span className="text-sm text-gray-400">To'langan</span>
                      <span className="text-sm font-semibold text-white">
                        {fmt(saleDetail.paidAmount)}
                      </span>
                    </div>
                  )}
                  {saleDetail.changeAmount > 0 && !saleDetail.payments?.length && (
                    <div className="px-4 py-3 flex justify-between border-t border-gray-700/50">
                      <span className="text-sm text-gray-400">Qaytim</span>
                      <span className="text-sm font-semibold text-yellow-400">
                        {fmt(saleDetail.changeAmount)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Notes */}
            {saleDetail.notes && (
              <div className="mx-4 mb-4 bg-gray-800/40 rounded-xl px-4 py-3">
                <p className="text-xs text-gray-400 mb-1">Izoh</p>
                <p className="text-sm text-gray-300">{saleDetail.notes}</p>
              </div>
            )}

            {/* Void confirm */}
            {showVoidConfirm && (
              <div className="mx-4 mb-4 bg-red-900/20 border border-red-800/40 rounded-xl p-4">
                <p className="text-sm font-semibold text-red-400 mb-2">
                  Sotuvni bekor qilish
                </p>
                <textarea
                  value={voidReason}
                  onChange={e => { setVoidReason(e.target.value); setVoidError(''); }}
                  placeholder="Bekor qilish sababini kiriting..."
                  rows={3}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500 resize-none"
                />
                {voidError && (
                  <p className="text-xs text-red-400 mt-1">{voidError}</p>
                )}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => setShowVoidConfirm(false)}
                    className="flex-1 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-sm transition-colors"
                  >
                    Bekor
                  </button>
                  <button
                    onClick={handleVoid}
                    disabled={voidMutation.isPending}
                    className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
                  >
                    {voidMutation.isPending ? 'Bajarilmoqda...' : 'Tasdiqlash'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Footer actions */}
        {saleDetail && (
          <div className="border-t border-gray-800 px-6 py-4 flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-sm transition-colors"
            >
              <Printer size={14} />
              Chekni qayta chiqarish
            </button>
            {saleDetail.status === 'COMPLETED' && (
              <button
                onClick={() => setShowVoidConfirm(v => !v)}
                className="flex items-center gap-2 px-4 py-2 bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-800/40 rounded-xl text-sm transition-colors"
              >
                <Ban size={14} />
                Bekor qilish
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main SalesPage
// ---------------------------------------------------------------------------

export function SalesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showFilter, setShowFilter] = useState(false);

  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [status, setStatus] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  const [pendingFrom, setPendingFrom] = useState(defaults.from);
  const [pendingTo, setPendingTo] = useState(defaults.to);
  const [pendingStatus, setPendingStatus] = useState('');
  const [pendingMin, setPendingMin] = useState('');
  const [pendingMax, setPendingMax] = useState('');

  const params: Record<string, unknown> = { page, size: 20 };
  if (from) params.from = from + 'T00:00:00';
  if (to) params.to = to + 'T23:59:59';
  if (status) params.status = status;
  if (minAmount) params.minAmount = minAmount;
  if (maxAmount) params.maxAmount = maxAmount;

  const { data, isLoading } = useQuery({
    queryKey: ['sales', page, from, to, status, minAmount, maxAmount],
    queryFn: () => salesApi.getAll(params).then(r => r.data),
  });

  const isNonDefault = from !== defaults.from || to !== defaults.to ||
    status !== '' || minAmount !== '' || maxAmount !== '';

  const applyFilters = () => {
    setFrom(pendingFrom);
    setTo(pendingTo);
    setStatus(pendingStatus);
    setMinAmount(pendingMin);
    setMaxAmount(pendingMax);
    setPage(0);
    setShowFilter(false);
  };

  const clearFilters = () => {
    setPendingFrom(defaults.from);
    setPendingTo(defaults.to);
    setPendingStatus('');
    setPendingMin('');
    setPendingMax('');
    setFrom(defaults.from);
    setTo(defaults.to);
    setStatus('');
    setMinAmount('');
    setMaxAmount('');
    setPage(0);
    setShowFilter(false);
  };

  const openFilter = () => {
    setPendingFrom(from);
    setPendingTo(to);
    setPendingStatus(status);
    setPendingMin(minAmount);
    setPendingMax(maxAmount);
    setShowFilter(true);
  };

  const handleExport = async () => {
    try {
      const res = await salesApi.exportCsv(from, to);
      const blob = res.data as Blob;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sotuvlar_${from}_${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export xatosi');
    }
  };

  const formatDate = (d: string) => {
    if (!d) return '';
    const [y, m, day] = d.split('-');
    return `${day}.${m}.${y}`;
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Sotuvlar</h2>
          <p className="text-sm text-gray-400">
            {data?.totalElements ?? 0} ta sotuv
            {' · '}
            <span className="text-gray-500">{formatDate(from)} – {formatDate(to)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-sm transition-colors"
          >
            <Download size={14} />
            Export
          </button>
          <button
            onClick={showFilter ? () => setShowFilter(false) : openFilter}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              showFilter
                ? 'bg-blue-600 text-white border-blue-500'
                : isNonDefault
                ? 'bg-blue-900/30 text-blue-400 border-blue-700 hover:bg-blue-900/50'
                : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <Filter size={14} />
            Filter
            {isNonDefault && !showFilter && (
              <span className="w-2 h-2 rounded-full bg-blue-400 ml-0.5" />
            )}
            <ChevronDown size={14} className={`transition-transform ${showFilter ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {showFilter && (
        <div className="bg-gray-900 border border-blue-800/50 rounded-2xl p-5 mb-5 shadow-xl shadow-blue-900/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter size={15} className="text-blue-400" />
              <span className="text-sm font-semibold text-white">Filterlar</span>
            </div>
            <button onClick={() => setShowFilter(false)} className="text-gray-500 hover:text-white p-1 rounded">
              <X size={15} />
            </button>
          </div>

          {/* Date filter */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2.5">
              <Calendar size={13} className="text-blue-400" />
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Sana</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Boshlanish</label>
                <input
                  type="date"
                  value={pendingFrom}
                  onChange={e => setPendingFrom(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Tugash</label>
                <input
                  type="date"
                  value={pendingTo}
                  onChange={e => setPendingTo(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              {[
                { label: 'Bugun', days: 0 },
                { label: '3 kun', days: 3 },
                { label: '1 hafta', days: 7 },
                { label: '1 oy', days: 30 },
              ].map(({ label, days }) => (
                <button
                  key={label}
                  onClick={() => {
                    const t = new Date();
                    const f = new Date();
                    f.setDate(f.getDate() - days);
                    const fmtd = (d: Date) => d.toISOString().split('T')[0];
                    setPendingFrom(fmtd(f));
                    setPendingTo(fmtd(t));
                  }}
                  className="px-3 py-1 text-xs rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white border border-gray-700 transition-all"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-800 my-4" />

          {/* Status filter */}
          <div className="mb-4">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">
              Status
            </label>
            <select
              value={pendingStatus}
              onChange={e => setPendingStatus(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">Barchasi</option>
              <option value="COMPLETED">Yakunlandi</option>
              <option value="PENDING">Kutmoqda</option>
              <option value="VOIDED">Bekor</option>
              <option value="REFUNDED">Qaytarildi</option>
            </select>
          </div>

          {/* Amount filter */}
          <div className="mb-4">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">
              Summa
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Min (UZS)</label>
                <input
                  type="number"
                  min="0"
                  value={pendingMin}
                  onChange={e => setPendingMin(e.target.value)}
                  placeholder="0"
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Max (UZS)</label>
                <input
                  type="number"
                  min="0"
                  value={pendingMax}
                  onChange={e => setPendingMax(e.target.value)}
                  placeholder="∞"
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={applyFilters}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              Qo'llash
            </button>
            <button
              onClick={clearFilters}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700 transition-colors"
            >
              Tozalash
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              {['#', 'Chek', 'Kassir', 'Mijoz', "Mahsulotlar", 'Summa', "To'lov", 'Status', 'Vaqt', ''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {isLoading ? (
              [...Array(6)].map((_, i) => (
                <tr key={i}>
                  {[...Array(10)].map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-gray-800 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data?.content?.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-12 text-gray-500">
                  <div className="flex flex-col items-center gap-2">
                    <Package size={32} className="text-gray-700" />
                    <span>Sotuvlar topilmadi</span>
                    <span className="text-xs text-gray-600">Sana oralig'ini kengaytiring</span>
                  </div>
                </td>
              </tr>
            ) : data?.content?.map((sale, idx) => (
              <tr
                key={sale.id}
                className="hover:bg-gray-800/50 transition-colors cursor-pointer"
                onClick={() => setSelectedId(sale.id)}
              >
                <td className="px-4 py-3 text-xs text-gray-500">
                  {page * 20 + idx + 1}
                </td>
                <td className="px-4 py-3 text-sm font-mono font-bold text-blue-400">
                  #{sale.saleNumber}
                </td>
                <td className="px-4 py-3 text-sm text-gray-300">{sale.cashierName}</td>
                <td className="px-4 py-3 text-sm text-gray-400">{sale.customerName || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-400">
                  {sale.items?.length ?? 0} ta
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-white">
                  {fmt(sale.netAmount)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-400">
                  {fmt(sale.paidAmount)}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(sale.status)}`}>
                    {STATUS_LABELS[sale.status] ?? sale.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                  {new Date(sale.createdAt).toLocaleString('uz-UZ')}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={e => { e.stopPropagation(); setSelectedId(sale.id); }}
                    className="text-gray-400 hover:text-blue-400 p-1.5 rounded hover:bg-gray-700 transition-colors"
                  >
                    <Eye size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
            <p className="text-sm text-gray-400">
              {page * 20 + 1}–{Math.min((page + 1) * 20, data.totalElements)} / {data.totalElements}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 disabled:opacity-50 rounded text-white"
              >
                Oldingi
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= data.totalPages - 1}
                className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 disabled:opacity-50 rounded text-white"
              >
                Keyingi
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sale detail modal */}
      {selectedId !== null && (
        <SaleDetailModal
          saleId={selectedId}
          onClose={() => setSelectedId(null)}
          onVoided={() => qc.invalidateQueries({ queryKey: ['sales'] })}
        />
      )}
    </div>
  );
}
