import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi, salesApi } from '../../api/endpoints';
import type { Customer, Sale } from '../../types';
import toast from 'react-hot-toast';
import {
  Plus, Search, Pencil, Trash2, Users, Eye,
  Phone, CreditCard, Star, TrendingUp, ShoppingBag,
  ToggleRight, ToggleLeft, X,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const PHONE_REGEX = /^\+998[0-9]{9}$/;

function fmtMoney(v: number) {
  if (!v) return '0 UZS';
  return new Intl.NumberFormat('uz-UZ').format(v) + ' UZS';
}

function getInitials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

const AVATAR_COLORS = [
  'bg-blue-600', 'bg-green-600', 'bg-purple-600',
  'bg-orange-600', 'bg-pink-600', 'bg-teal-600',
];

function avatarColor(id: number) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

// ---------------------------------------------------------------------------
// CustomerModal — Create / Edit
// ---------------------------------------------------------------------------

interface CustomerModalProps {
  customer?: Customer;
  onClose: () => void;
}

function CustomerModal({ customer, onClose }: CustomerModalProps) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    email: customer?.email ?? '',
    address: customer?.address ?? '',
    cardNumber: (customer as CustomerExtended)?.cardNumber ?? '',
    discountPercent: customer?.discountPercent?.toString() ?? '0',
    bonusPoints: customer?.bonusPoints?.toString() ?? '0',
    isActive: customer?.isActive ?? true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Ism majburiy';
    if (form.phone && !PHONE_REGEX.test(form.phone)) {
      newErrors.phone = '+998XXXXXXXXX formatida kiriting';
    }
    const discount = parseFloat(form.discountPercent);
    if (isNaN(discount) || discount < 0 || discount > 100) {
      newErrors.discountPercent = '0 dan 100 gacha bo\'lishi kerak';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const mutation = useMutation({
    mutationFn: () => {
      const data = {
        name: form.name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        address: form.address || undefined,
        cardNumber: form.cardNumber || undefined,
        discountPercent: parseFloat(form.discountPercent) || 0,
        bonusPoints: parseInt(form.bonusPoints) || 0,
        isActive: form.isActive,
      };
      return customer ? customersApi.update(customer.id, data) : customersApi.create(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success(customer ? 'Mijoz yangilandi' : 'Mijoz qo\'shildi');
      onClose();
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      if (status === 409) {
        toast.error('Bu raqam allaqachon mavjud');
        setErrors(prev => ({ ...prev, phone: 'Bu telefon raqam allaqachon ro\'yxatda bor' }));
      } else {
        toast.error('Xatolik yuz berdi');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate();
  };

  const update = (field: string, val: string | boolean) =>
    setForm(f => ({ ...f, [field]: val }));

  const inputCls = (field: string) =>
    `w-full bg-gray-800 border text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors ${
      errors[field]
        ? 'border-red-500 focus:border-red-400'
        : 'border-gray-700 focus:border-blue-500'
    }`;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <h3 className="font-bold text-white text-lg">
            {customer ? 'Mijozni tahrirlash' : 'Yangi mijoz'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Full name */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">To'liq ismi *</label>
            <input
              value={form.name}
              onChange={e => update('name', e.target.value)}
              placeholder="Alisher Karimov"
              className={inputCls('name')}
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
          </div>

          {/* Phone */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Telefon raqami</label>
            <div className="relative">
              <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                placeholder="+998901234567"
                className={`${inputCls('phone')} pl-9`}
              />
            </div>
            {errors.phone && <p className="text-xs text-red-400 mt-1">{errors.phone}</p>}
          </div>

          {/* Card number */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Karta raqami (ixtiyoriy)</label>
            <div className="relative">
              <CreditCard size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={form.cardNumber}
                onChange={e => update('cardNumber', e.target.value)}
                placeholder="8600 XXXX XXXX XXXX"
                className={`${inputCls('cardNumber')} pl-9`}
              />
            </div>
          </div>

          {/* Discount + Bonus */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Chegirma (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={form.discountPercent}
                onChange={e => update('discountPercent', e.target.value)}
                className={inputCls('discountPercent')}
              />
              {errors.discountPercent && (
                <p className="text-xs text-red-400 mt-1">{errors.discountPercent}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Bonus ballari</label>
              <input
                type="number"
                min="0"
                value={form.bonusPoints}
                onChange={e => update('bonusPoints', e.target.value)}
                className={inputCls('bonusPoints')}
              />
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Manzil</label>
            <input
              value={form.address}
              onChange={e => update('address', e.target.value)}
              placeholder="Toshkent, Chilonzor tumani"
              className={inputCls('address')}
            />
          </div>

          {/* Status */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Status</label>
            <button
              type="button"
              onClick={() => update('isActive', !form.isActive)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                form.isActive
                  ? 'bg-green-600/20 text-green-400 border border-green-600/30 hover:bg-green-600/30'
                  : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700'
              }`}
            >
              {form.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
              {form.isActive ? 'Faol mijoz' : 'Nofaol'}
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-2.5 text-sm transition-colors"
            >
              Bekor
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50 transition-colors"
            >
              {mutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CustomerHistoryModal
// ---------------------------------------------------------------------------

interface CustomerHistoryModalProps {
  customer: Customer;
  onClose: () => void;
}

function CustomerHistoryModal({ customer, onClose }: CustomerHistoryModalProps) {
  const { data: salesData, isLoading } = useQuery({
    queryKey: ['customer-sales', customer.id],
    queryFn: () =>
      salesApi.getAll({ customerId: customer.id, size: 20, page: 0 }).then(r => r.data),
  });

  const sales: Sale[] = salesData?.content ?? [];
  const totalSales = salesData?.totalElements ?? 0;
  const avgOrder = totalSales > 0 && customer.totalPurchases
    ? customer.totalPurchases / totalSales
    : 0;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div
        className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${avatarColor(customer.id)}`}>
              {getInitials(customer.name)}
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">{customer.name}</h3>
              <p className="text-gray-400 text-sm">{customer.phone ?? 'Telefon yo\'q'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left: profile stats */}
          <div className="w-64 border-r border-gray-800 p-5 space-y-4 flex-shrink-0 overflow-y-auto">
            <h4 className="text-xs text-gray-500 uppercase tracking-wider font-medium">Statistika</h4>

            <div className="space-y-3">
              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp size={13} className="text-blue-400" />
                  <span className="text-xs text-gray-400">Jami xaridlar</span>
                </div>
                <p className="text-white font-bold">{fmtMoney(customer.totalPurchases ?? 0)}</p>
              </div>

              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <ShoppingBag size={13} className="text-green-400" />
                  <span className="text-xs text-gray-400">Xaridlar soni</span>
                </div>
                <p className="text-white font-bold">{totalSales} ta</p>
              </div>

              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp size={13} className="text-purple-400" />
                  <span className="text-xs text-gray-400">O'rtacha chek</span>
                </div>
                <p className="text-white font-bold">{fmtMoney(avgOrder)}</p>
              </div>

              <div className="bg-gray-800/60 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Star size={13} className="text-yellow-400" />
                  <span className="text-xs text-gray-400">Bonus ballari</span>
                </div>
                <p className="text-white font-bold">{customer.bonusPoints ?? 0} ball</p>
              </div>

              {customer.discountPercent > 0 && (
                <div className="bg-green-900/20 border border-green-800/30 rounded-xl p-3">
                  <p className="text-xs text-gray-400 mb-1">Doimiy chegirma</p>
                  <p className="text-green-400 font-bold text-lg">{customer.discountPercent}%</p>
                </div>
              )}
            </div>

            <div className="border-t border-gray-800 pt-3 space-y-2">
              <h4 className="text-xs text-gray-500 uppercase tracking-wider font-medium">Ma'lumotlar</h4>
              {customer.phone && (
                <p className="text-xs text-gray-300 flex items-center gap-1.5">
                  <Phone size={11} className="text-gray-500" />
                  {customer.phone}
                </p>
              )}
              {customer.email && (
                <p className="text-xs text-gray-300">{customer.email}</p>
              )}
              {customer.createdAt && (
                <p className="text-xs text-gray-500">
                  Ro'yxatga olingan: {new Date(customer.createdAt).toLocaleDateString('uz-UZ')}
                </p>
              )}
            </div>
          </div>

          {/* Right: recent sales */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-5">
              <h4 className="text-sm font-semibold text-white mb-4">
                So'ngi sotuvlar
                {totalSales > 0 && (
                  <span className="ml-2 text-xs text-gray-500 font-normal">{totalSales} ta jami</span>
                )}
              </h4>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-14 bg-gray-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : sales.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingBag size={32} className="text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-500">Sotuvlar topilmadi</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sales.map(sale => (
                    <div
                      key={sale.id}
                      className="bg-gray-800/50 rounded-xl px-4 py-3 flex items-center justify-between hover:bg-gray-800 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-mono font-semibold text-blue-400">
                          #{sale.saleNumber}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(sale.createdAt).toLocaleString('uz-UZ')}
                          {' · '}
                          {sale.items?.length ?? 0} ta mahsulot
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-white">{fmtMoney(sale.netAmount)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          sale.status === 'COMPLETED'
                            ? 'bg-green-900/50 text-green-400'
                            : sale.status === 'VOIDED'
                            ? 'bg-red-900/50 text-red-400'
                            : 'bg-gray-700 text-gray-400'
                        }`}>
                          {sale.status === 'COMPLETED' ? 'Yakunlandi'
                            : sale.status === 'VOIDED' ? 'Bekor'
                            : sale.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Extended type
// ---------------------------------------------------------------------------

interface CustomerExtended extends Customer {
  cardNumber?: string;
  purchaseCount?: number;
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export function CustomersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | undefined>();
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: () => customersApi.getAll({ page, size: 20, search }).then(r => r.data),
  });

  const customers: CustomerExtended[] = (data?.content ?? []) as CustomerExtended[];
  const totalPages: number = data?.totalPages ?? 1;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customersApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Mijoz o\'chirildi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const handleDelete = (c: Customer) => {
    if (confirm(`"${c.name}" ni o'chirasizmi?`)) deleteMutation.mutate(c.id);
  };

  const openAdd = () => { setEditing(undefined); setModalOpen(true); };
  const openEdit = (c: Customer) => { setEditing(c); setModalOpen(true); };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Mijozlar</h2>
          <p className="text-gray-400 text-sm mt-1">
            {data?.totalElements ?? customers.length} ta mijoz
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Qo'shish
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }}
          placeholder="Ism yoki telefon orqali qidirish..."
          className="w-full bg-gray-900 border border-gray-800 text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 max-w-sm"
        />
      </div>

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-gray-800 animate-pulse">
              <div className="w-9 h-9 bg-gray-800 rounded-full" />
              <div className="flex-1 h-4 bg-gray-800 rounded" />
              <div className="h-4 bg-gray-800 rounded w-28" />
              <div className="h-4 bg-gray-800 rounded w-16" />
              <div className="h-4 bg-gray-800 rounded w-24" />
              <div className="h-6 bg-gray-800 rounded w-12" />
            </div>
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Hali mijoz yo'q</p>
          {search && (
            <p className="text-gray-500 text-sm mt-1">"{search}" bo'yicha natija topilmadi</p>
          )}
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left text-gray-400 font-medium px-5 py-3">Mijoz</th>
                <th className="text-left text-gray-400 font-medium px-5 py-3">Telefon</th>
                <th className="text-right text-gray-400 font-medium px-5 py-3">Xaridlar summa</th>
                <th className="text-right text-gray-400 font-medium px-5 py-3">Bonus</th>
                <th className="text-right text-gray-400 font-medium px-5 py-3">Chegirma</th>
                <th className="text-left text-gray-400 font-medium px-5 py-3">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {customers.map((c, i) => (
                <tr
                  key={c.id}
                  className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${
                    i % 2 === 0 ? '' : 'bg-gray-800/10'
                  }`}
                >
                  {/* Avatar + Name */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 ${avatarColor(c.id)}`}
                      >
                        {getInitials(c.name)}
                      </div>
                      <div>
                        <p className="text-white font-medium">{c.name}</p>
                        {c.email && <p className="text-gray-500 text-xs">{c.email}</p>}
                      </div>
                    </div>
                  </td>

                  {/* Phone */}
                  <td className="px-5 py-3 text-gray-300">
                    {c.phone ?? '—'}
                  </td>

                  {/* Total purchases */}
                  <td className="px-5 py-3 text-right">
                    <span className="text-white font-medium">
                      {c.totalPurchases != null ? fmtMoney(c.totalPurchases) : '—'}
                    </span>
                  </td>

                  {/* Bonus points */}
                  <td className="px-5 py-3 text-right">
                    {c.bonusPoints > 0 ? (
                      <span className="flex items-center justify-end gap-1 text-yellow-400 font-medium">
                        <Star size={12} />
                        {c.bonusPoints}
                      </span>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </td>

                  {/* Discount */}
                  <td className="px-5 py-3 text-right">
                    {c.discountPercent > 0 ? (
                      <span className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded-lg text-xs font-medium">
                        {c.discountPercent}%
                      </span>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      c.isActive
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {c.isActive ? 'Faol' : 'Nofaol'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setViewCustomer(c)}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                        title="Tarixi"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                        title="Tahrirlash"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                        title="O'chirish"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-800">
              <p className="text-sm text-gray-400">
                {page * 20 + 1}–{Math.min((page + 1) * 20, data?.totalElements ?? 0)} / {data?.totalElements ?? 0}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs disabled:opacity-40 transition-colors"
                >
                  Oldingi
                </button>
                <span className="px-3 py-1.5 text-gray-400 text-xs">{page + 1} / {totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs disabled:opacity-40 transition-colors"
                >
                  Keyingi
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {modalOpen && (
        <CustomerModal customer={editing} onClose={() => setModalOpen(false)} />
      )}

      {viewCustomer && (
        <CustomerHistoryModal
          customer={viewCustomer}
          onClose={() => setViewCustomer(null)}
        />
      )}
    </div>
  );
}
