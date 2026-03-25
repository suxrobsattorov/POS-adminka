import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api/endpoints';
import type { User } from '../../types';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/auth.store';
import {
  Plus, Pencil, Trash2, UserCheck, UserX,
  Lock, LockOpen, Copy, Search, AlertTriangle, Eye, EyeOff,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  CASHIER: 'Kassir',
};

const ROLE_BADGE_COLORS: Record<string, string> = {
  SUPER_ADMIN: 'bg-red-900/50 text-red-400 border border-red-800/50',
  ADMIN: 'bg-purple-900/50 text-purple-400 border border-purple-800/50',
  MANAGER: 'bg-orange-900/50 text-orange-400 border border-orange-800/50',
  CASHIER: 'bg-blue-900/50 text-blue-400 border border-blue-800/50',
};

const ROLE_AVATAR_COLORS: Record<string, string> = {
  SUPER_ADMIN: 'bg-red-600',
  ADMIN: 'bg-purple-600',
  MANAGER: 'bg-orange-600',
  CASHIER: 'bg-blue-600',
};

// ---------------------------------------------------------------------------
// RoleBadge component
// ---------------------------------------------------------------------------

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
      ROLE_BADGE_COLORS[role] ?? 'bg-gray-700 text-gray-300'
    }`}>
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

// ---------------------------------------------------------------------------
// PIN reveal with auto-hide after 5s
// ---------------------------------------------------------------------------

interface PinCellProps {
  user: User;
  isRevealed: boolean;
  onToggle: () => void;
}

function PinCell({ user, isRevealed, onToggle }: PinCellProps) {
  useEffect(() => {
    if (!isRevealed) return;
    const timer = setTimeout(onToggle, 5000);
    return () => clearTimeout(timer);
  }, [isRevealed, onToggle]);

  if (!user.pinCodePlain && !user.hasPin) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-orange-400">
        <LockOpen size={13} />
        Yo'q
      </span>
    );
  }

  if (!user.pinCodePlain) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-yellow-400">
        <Lock size={13} />
        O'rnatilgan
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`font-mono text-sm font-bold tracking-widest bg-gray-800 px-2 py-0.5 rounded-lg transition-all ${
          isRevealed ? 'text-white' : 'text-transparent select-none'
        }`}
        style={!isRevealed ? { textShadow: '0 0 8px rgba(255,255,255,0.5)' } : {}}
      >
        {isRevealed ? user.pinCodePlain : '••••'}
      </span>
      <button
        onClick={onToggle}
        className="p-1 text-gray-500 hover:text-blue-400 rounded transition-colors"
        title={isRevealed ? 'Yashirish' : 'Ko\'rish (5 soniya)'}
      >
        {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
      </button>
      <button
        onClick={() => {
          navigator.clipboard.writeText(user.pinCodePlain!);
          toast.success('PIN nusxalandi');
        }}
        className="p-1 text-gray-500 hover:text-green-400 rounded transition-colors"
        title="Nusxalash"
      >
        <Copy size={13} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PinDialog — shown after user creation
// ---------------------------------------------------------------------------

function PinDialog({ pin, onClose }: { pin: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(pin).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-sm">
        <div className="p-6 pb-4 text-center">
          <div className="w-14 h-14 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock size={26} className="text-green-400" />
          </div>
          <h3 className="text-white font-bold text-lg">Foydalanuvchi yaratildi!</h3>
          <p className="text-gray-400 text-sm mt-1">PIN kod muvaffaqiyatli yaratildi</p>
        </div>

        <div className="px-6 pb-4">
          <p className="text-xs text-gray-400 mb-2 text-center">PIN kod</p>
          <div className="bg-gray-800 border border-gray-700 rounded-xl px-6 py-4 flex items-center justify-center gap-4">
            <span className="text-3xl font-mono font-bold tracking-[0.4em] text-white">{pin}</span>
            <button
              onClick={handleCopy}
              className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
            >
              <Copy size={18} />
            </button>
          </div>
          {copied && <p className="text-green-400 text-xs text-center mt-2">Nusxalandi!</p>}
        </div>

        <div className="mx-6 mb-5 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amber-400 mt-0.5 shrink-0" />
          <p className="text-amber-300 text-xs leading-relaxed">
            PIN kodni saqlab qo'ying! Bu faqat bir marta ko'rsatiladi.
          </p>
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-2.5 text-sm transition-colors"
          >
            <Copy size={15} />
            Nusxalash
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-medium transition-colors"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// UserModal
// ---------------------------------------------------------------------------

interface UserModalProps {
  user?: User;
  onClose: () => void;
  onCreated: (pin: string) => void;
}

function UserModal({ user, onClose, onCreated }: UserModalProps) {
  const qc = useQueryClient();
  const isEditing = Boolean(user);

  const [form, setForm] = useState({
    username: user?.username ?? '',
    fullName: user?.fullName ?? '',
    password: '',
    role: user?.role ?? 'CASHIER',
    pin: '',
    isActive: user?.isActive ?? true,
  });

  const mutation = useMutation({
    mutationFn: () => {
      const data: Record<string, string | boolean> = {
        username: form.username,
        fullName: form.fullName,
        role: form.role,
        isActive: form.isActive,
      };
      if (form.password) data.password = form.password;
      if (form.pin) data.pin = form.pin;
      return isEditing ? usersApi.update(user!.id, data) : usersApi.create(data);
    },
    onSuccess: (response) => {
      qc.invalidateQueries({ queryKey: ['users'] });
      if (!isEditing) {
        const generatedPin =
          (response as { data?: { generatedPin?: string } })?.data?.generatedPin;
        if (generatedPin) {
          onCreated(generatedPin);
        } else {
          toast.success('Foydalanuvchi qo\'shildi');
          onClose();
        }
      } else {
        toast.success('Foydalanuvchi yangilandi');
        onClose();
      }
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username.trim()) return toast.error('Login kiriting');
    if (!isEditing && !form.password) return toast.error('Parol kiriting');
    if (form.pin && !/^\d{4}$/.test(form.pin)) {
      return toast.error('PIN 4 ta raqamdan iborat bo\'lishi kerak');
    }
    mutation.mutate();
  };

  const update = (field: string, val: string | boolean) =>
    setForm(f => ({ ...f, [field]: val }));

  const inpCls = 'w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 placeholder-gray-600';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <h3 className="font-bold text-white text-lg">
            {isEditing ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Basic info */}
          <div className="space-y-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">
              Asosiy ma'lumotlar
            </p>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">Login *</label>
              <input
                value={form.username}
                onChange={e => update('username', e.target.value)}
                placeholder="username"
                autoComplete="off"
                className={inpCls}
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">To'liq ismi</label>
              <input
                value={form.fullName}
                onChange={e => update('fullName', e.target.value)}
                placeholder="Ism Familiya"
                className={inpCls}
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">Rol</label>
              <select
                value={form.role}
                onChange={e => update('role', e.target.value)}
                className={inpCls}
              >
                <option value="CASHIER">Kassir</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
            </div>
          </div>

          <div className="border-t border-gray-800" />

          {/* Security */}
          <div className="space-y-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Xavfsizlik</p>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">
                {isEditing ? 'Yangi parol (o\'zgartirish uchun)' : 'Parol *'}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={e => update('password', e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                className={inpCls}
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">PIN kod (4 raqam)</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{0,4}"
                maxLength={4}
                value={form.pin}
                onChange={e => update('pin', e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
                className={`${inpCls} font-mono tracking-widest`}
              />
              <p className="text-xs text-gray-500 mt-1.5">
                {isEditing
                  ? user?.hasPin
                    ? 'PIN o\'rnatilgan — yangi qiymat kiritsangiz o\'zgaradi'
                    : 'Bo\'sh qoldirilsa PIN o\'zgarmaydi'
                  : 'Bo\'sh qoldirilsa PIN avtomatik yaratiladi'
                }
              </p>
            </div>
          </div>

          {/* Active */}
          {isEditing && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Status</label>
              <button
                type="button"
                onClick={() => update('isActive', !form.isActive)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  form.isActive
                    ? 'bg-green-600/20 text-green-400 border border-green-600/30'
                    : 'bg-gray-800 text-gray-400 border border-gray-700'
                }`}
              >
                {form.isActive ? <UserCheck size={16} /> : <UserX size={16} />}
                {form.isActive ? 'Faol' : 'Bloklangan'}
              </button>
            </div>
          )}

          {!isEditing && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 flex items-start gap-3">
              <Lock size={14} className="text-blue-400 mt-0.5 shrink-0" />
              <p className="text-blue-300 text-xs leading-relaxed">
                PIN kod bo'sh qoldirilsa, tizim avtomatik 4 xonali PIN yaratadi va sizga ko'rsatadi.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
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
// Main page
// ---------------------------------------------------------------------------

export function UsersPage() {
  const qc = useQueryClient();
  const currentUser = useAuthStore(s => s.user);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | undefined>();
  const [generatedPin, setGeneratedPin] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [revealedPins, setRevealedPins] = useState<Set<number>>(new Set());

  const togglePinReveal = (id: number) => {
    setRevealedPins(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll().then(r => r.data),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      usersApi.update(id, { active: !active }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      toast.success('Holat yangilandi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      toast.success('Foydalanuvchi o\'chirildi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const handleDelete = (u: User) => {
    // Guard: cannot delete yourself
    if (currentUser && currentUser.id === u.id) {
      toast.error('O\'zingizni o\'chirib bo\'lmaydi');
      return;
    }
    if (confirm(`"${u.username}" ni o'chirasizmi?`)) {
      deleteMutation.mutate(u.id);
    }
  };

  const openAdd = () => { setEditing(undefined); setModalOpen(true); };
  const openEdit = (u: User) => { setEditing(u); setModalOpen(true); };
  const handleCreated = (pin: string) => { setModalOpen(false); setGeneratedPin(pin); };

  const filteredUsers = (users as User[]).filter(u => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || u.username.toLowerCase().includes(q) || (u.fullName ?? '').toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-14 bg-gray-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Foydalanuvchilar</h2>
          <p className="text-gray-400 text-sm mt-1">
            {(users as User[]).length} ta foydalanuvchi
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Qo'shish
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Login yoki ism bo'yicha qidirish..."
            className="w-full bg-gray-900 border border-gray-800 text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 placeholder-gray-600"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="bg-gray-900 border border-gray-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">Barcha rollar</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 font-medium px-5 py-3">Foydalanuvchi</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">Rol</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">PIN</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">Holat</th>
              <th className="text-left text-gray-400 font-medium px-5 py-3">Yaratilgan</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-gray-500">
                  {search || roleFilter
                    ? 'Qidiruv bo\'yicha natija topilmadi'
                    : 'Foydalanuvchilar yo\'q'
                  }
                </td>
              </tr>
            ) : filteredUsers.map((u: User) => {
              const isSelf = currentUser?.id === u.id;
              const avatarColor = ROLE_AVATAR_COLORS[u.role] ?? 'bg-gray-600';

              return (
                <tr
                  key={u.id}
                  className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${
                    isSelf ? 'bg-blue-900/5' : ''
                  }`}
                >
                  {/* User info with initials avatar */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-xs ${avatarColor}`}>
                        {(u.fullName || u.username)[0]?.toUpperCase() ?? 'U'}
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          {u.username}
                          {isSelf && (
                            <span className="ml-2 text-xs text-blue-400 font-normal">(siz)</span>
                          )}
                        </p>
                        {u.fullName && (
                          <p className="text-gray-400 text-xs">{u.fullName}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Role badge */}
                  <td className="px-5 py-3">
                    <RoleBadge role={u.role} />
                  </td>

                  {/* PIN */}
                  <td className="px-5 py-3">
                    <PinCell
                      user={u}
                      isRevealed={revealedPins.has(u.id)}
                      onToggle={() => togglePinReveal(u.id)}
                    />
                  </td>

                  {/* Active toggle */}
                  <td className="px-5 py-3">
                    <button
                      onClick={() => toggleMutation.mutate({ id: u.id, active: u.isActive })}
                      disabled={isSelf}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                        u.isActive
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                      }`}
                    >
                      {u.isActive ? <UserCheck size={13} /> : <UserX size={13} />}
                      {u.isActive ? 'Faol' : 'Bloklangan'}
                    </button>
                  </td>

                  {/* Created date */}
                  <td className="px-5 py-3 text-gray-400 whitespace-nowrap text-xs">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString('uz-UZ') : '—'}
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(u)}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        disabled={isSelf}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title={isSelf ? "O'zingizni o'chirib bo'lmaydi" : "O'chirish"}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {modalOpen && (
        <UserModal
          user={editing}
          onClose={() => setModalOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {generatedPin && (
        <PinDialog
          pin={generatedPin}
          onClose={() => setGeneratedPin(null)}
        />
      )}
    </div>
  );
}
