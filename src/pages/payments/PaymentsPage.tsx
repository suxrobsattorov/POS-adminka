import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Edit2, Trash2, ToggleLeft, ToggleRight, CreditCard,
} from 'lucide-react';
import { paymentMethodsApi } from '../../api/endpoints';
import type { PaymentMethod } from '../../types';
import toast from 'react-hot-toast';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAYMENT_TYPES = ['CASH', 'CARD', 'CLICK', 'PAYME', 'UZCARD', 'HUMO', 'QR', 'OTHER'];

const DEFAULT_ICONS: Record<string, string> = {
  CASH: '💵',
  CARD: '💳',
  CLICK: '📱',
  PAYME: '💙',
  UZCARD: '🏦',
  HUMO: '🟢',
  QR: '📷',
  OTHER: '🔄',
};

const TYPE_COLORS: Record<string, string> = {
  CASH: 'bg-green-600/20 text-green-400',
  CARD: 'bg-blue-600/20 text-blue-400',
  CLICK: 'bg-purple-600/20 text-purple-400',
  PAYME: 'bg-cyan-600/20 text-cyan-400',
  UZCARD: 'bg-orange-600/20 text-orange-400',
  HUMO: 'bg-emerald-600/20 text-emerald-400',
  QR: 'bg-pink-600/20 text-pink-400',
  OTHER: 'bg-gray-600/20 text-gray-400',
};

// ---------------------------------------------------------------------------
// PaymentMethodModal
// ---------------------------------------------------------------------------

interface PaymentMethodModalProps {
  method: PaymentMethod | null;
  onClose: () => void;
  onSaved: () => void;
}

function PaymentMethodModal({ method, onClose, onSaved }: PaymentMethodModalProps) {
  const [form, setForm] = useState({
    name: method?.name ?? '',
    type: method?.type ?? 'CASH',
    icon: (method as PaymentMethodExtended)?.icon ?? '',
    isActive: method?.isActive ?? true,
    sortOrder: method?.sortOrder?.toString() ?? '0',
    configJson: method?.configJson ?? '',
  });

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        icon: form.icon || DEFAULT_ICONS[form.type] || '💳',
        sortOrder: Number(form.sortOrder),
      };
      return method
        ? paymentMethodsApi.update(method.id, payload)
        : paymentMethodsApi.create(payload);
    },
    onSuccess: () => {
      toast.success(method ? 'Yangilandi' : 'Qo\'shildi');
      onSaved();
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const inp = 'w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <h3 className="font-bold text-white text-lg">
            {method ? 'Tahrirlash' : "Yangi to'lov usuli"}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">✕</button>
        </div>

        <form
          className="p-6 space-y-4"
          onSubmit={e => { e.preventDefault(); mutation.mutate(); }}
        >
          {/* Name */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Nomi *</label>
            <input
              required
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Naqd pul"
              className={inp}
            />
          </div>

          {/* Type */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Turi *</label>
            <select
              value={form.type}
              onChange={e => {
                const t = e.target.value;
                setForm(f => ({
                  ...f,
                  type: t,
                  icon: f.icon || DEFAULT_ICONS[t] || '',
                }));
              }}
              className={inp}
            >
              {PAYMENT_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Icon + preview */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Ikon (emoji)</label>
            <div className="flex items-center gap-3">
              <input
                value={form.icon}
                onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                placeholder={DEFAULT_ICONS[form.type] ?? '💳'}
                maxLength={4}
                className={`${inp} flex-1`}
              />
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${
                TYPE_COLORS[form.type] ?? 'bg-gray-700'
              }`}>
                {form.icon || DEFAULT_ICONS[form.type] || '?'}
              </div>
            </div>
          </div>

          {/* Sort order */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Tartib raqami</label>
            <input
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))}
              className={inp}
            />
          </div>

          {/* Active toggle */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Status</label>
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                form.isActive
                  ? 'bg-green-600/20 text-green-400 border border-green-600/30 hover:bg-green-600/30'
                  : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700'
              }`}
            >
              {form.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
              {form.isActive ? 'Faol' : 'Nofaol'}
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 text-sm"
            >
              Bekor
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50"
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
// Extended type
// ---------------------------------------------------------------------------

interface PaymentMethodExtended extends PaymentMethod {
  icon?: string;
  usageCount?: number;
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export function PaymentsPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editMethod, setEditMethod] = useState<PaymentMethod | null>(null);

  const { data: methods = [], isLoading } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => paymentMethodsApi.getAll().then(r => r.data as PaymentMethodExtended[]),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => paymentMethodsApi.toggle(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Status yangilandi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => paymentMethodsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success("To'lov usuli o'chirildi");
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        toast.error('Bu to\'lov usuli sotuvlarda ishlatilgan, o\'chirib bo\'lmaydi');
      } else {
        toast.error('Xatolik yuz berdi');
      }
    },
  });

  const handleDelete = (method: PaymentMethodExtended) => {
    if (method.usageCount && method.usageCount > 0) {
      toast.error(`Bu to'lov usuli ${method.usageCount} ta sotuvda ishlatilgan`);
      return;
    }
    if (confirm(`"${method.name}" o'chirasizmi?`)) {
      deleteMutation.mutate(method.id);
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-6 bg-gray-800 rounded w-36 animate-pulse mb-2" />
            <div className="h-4 bg-gray-800 rounded w-52 animate-pulse" />
          </div>
          <div className="h-9 bg-gray-800 rounded-xl w-40 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-900 border border-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">To'lov usullari</h2>
          <p className="text-sm text-gray-400">Kassada ko'rinadigan to'lov usullarini sozlang</p>
        </div>
        <button
          onClick={() => { setEditMethod(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Yangi to'lov usuli
        </button>
      </div>

      {/* Empty state */}
      {methods.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <CreditCard className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">To'lov usullari yo'q</p>
          <button
            onClick={() => { setEditMethod(null); setShowForm(true); }}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl text-sm transition-colors"
          >
            Qo'shish
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(methods as PaymentMethodExtended[]).map((method) => {
            const icon = method.icon || DEFAULT_ICONS[method.type] || '💳';
            const colorCls = TYPE_COLORS[method.type] ?? 'bg-gray-700 text-gray-300';

            return (
              <div
                key={method.id}
                className={`bg-gray-900 border rounded-xl p-5 flex flex-col gap-4 transition-opacity ${
                  method.isActive ? 'border-gray-700' : 'border-gray-800 opacity-60'
                }`}
              >
                {/* Top row */}
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${colorCls}`}>
                    {icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{method.name}</p>
                    <p className={`text-xs font-mono mt-0.5 px-2 py-0.5 rounded-md inline-block ${colorCls}`}>
                      {method.type}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleMutation.mutate(method.id)}
                    disabled={toggleMutation.isPending}
                    className={`flex-shrink-0 transition-colors ${
                      method.isActive ? 'text-green-400 hover:text-green-300' : 'text-gray-500 hover:text-gray-400'
                    }`}
                    title={method.isActive ? 'O\'chirish' : 'Yoqish'}
                  >
                    {method.isActive
                      ? <ToggleRight size={26} />
                      : <ToggleLeft size={26} />
                    }
                  </button>
                </div>

                {/* Sort order */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Tartib: {method.sortOrder ?? 0}</span>
                  <span className={`px-2 py-0.5 rounded-full ${
                    method.isActive ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-500'
                  }`}>
                    {method.isActive ? 'Aktiv' : 'Nofaol'}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1 border-t border-gray-800">
                  <button
                    onClick={() => { setEditMethod(method); setShowForm(true); }}
                    className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-400/10 flex-1 justify-center"
                  >
                    <Edit2 size={13} />
                    Tahrirlash
                  </button>
                  <button
                    onClick={() => handleDelete(method)}
                    disabled={deleteMutation.isPending}
                    className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-400/10 flex-1 justify-center"
                  >
                    <Trash2 size={13} />
                    O'chirish
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <PaymentMethodModal
          method={editMethod}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ['payment-methods'] });
          }}
        />
      )}
    </div>
  );
}
