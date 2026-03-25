import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriesApi } from '../../api/endpoints';
import type { Category } from '../../types';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Tag, ChevronUp, ChevronDown, ToggleLeft, ToggleRight, ChevronRight } from 'lucide-react';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PRESET_COLORS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
];

// ---------------------------------------------------------------------------
// Extended Category type
// ---------------------------------------------------------------------------

interface CategoryWithExtras extends Category {
  color?: string;
  sortOrder?: number;
  productCount?: number;
}

// ---------------------------------------------------------------------------
// CategoryModal
// ---------------------------------------------------------------------------

interface CategoryModalProps {
  category?: CategoryWithExtras;
  categories: CategoryWithExtras[];
  onClose: () => void;
}

function CategoryModal({ category, categories, onClose }: CategoryModalProps) {
  const qc = useQueryClient();
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [color, setColor] = useState(category?.color ?? PRESET_COLORS[0]);
  const [sortOrder, setSortOrder] = useState<number>(category?.sortOrder ?? 0);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [parentId, setParentId] = useState<number | ''>(category?.parentId ?? '');

  // Exclude self and own children from parent options to avoid circular refs
  const parentOptions = categories.filter(c => {
    if (c.id === category?.id) return false;
    // Exclude children of current category
    if (category && c.parentId === category.id) return false;
    return true;
  });

  const mutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        name,
        description,
        color,
        sortOrder,
        isActive,
        parentId: parentId !== '' ? parentId : null,
      };
      return category
        ? categoriesApi.update(category.id, payload)
        : categoriesApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success(category ? 'Kategoriya yangilandi' : "Kategoriya qo'shildi");
      onClose();
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      if (status === 409) {
        const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(message ?? 'Kategoriya allaqachon mavjud');
      } else {
        toast.error('Xatolik yuz berdi');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Nomni kiriting');
    mutation.mutate();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <h3 className="font-bold text-white text-lg">
            {category ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors text-xl">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Nomi *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Kategoriya nomi"
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Parent category */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Parent kategoriya (ixtiyoriy)</label>
            <select
              value={parentId}
              onChange={e => setParentId(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">— Asosiy kategoriya (parent yo'q) —</option>
              {parentOptions.map(c => (
                <option key={c.id} value={c.id}>
                  {c.parentId ? `  ↳ ${c.name}` : c.name}
                </option>
              ))}
            </select>
            {parentId !== '' && (
              <p className="text-xs text-blue-400 mt-1 flex items-center gap-1">
                <ChevronRight size={11} />
                Bu kategoriya tanlangan kategoriya ostiga joylashadi
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Tavsif</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Qisqacha tavsif"
              rows={2}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Color picker */}
          <div>
            <label className="text-xs text-gray-400 mb-2 block">Rang</label>
            <div className="flex items-center gap-2 flex-wrap">
              {PRESET_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg transition-all border-2 ${
                    color === c ? 'border-white scale-110' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <div className="flex items-center gap-1.5 ml-1">
                <label className="text-xs text-gray-400">Boshqa:</label>
                <input
                  type="color"
                  value={color}
                  onChange={e => setColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-gray-800 border border-gray-700"
                />
              </div>
            </div>

            {/* Color preview */}
            <div className="mt-2 flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: color + '33' }}
              >
                <Tag size={16} style={{ color }} />
              </div>
              <span className="text-xs text-gray-400">Ko'rinish: </span>
              <span className="text-xs font-mono text-gray-300">{color}</span>
            </div>
          </div>

          {/* Sort order + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Tartib raqami</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={sortOrder}
                  onChange={e => setSortOrder(Number(e.target.value))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => setSortOrder(n => n + 1)}
                    className="p-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-400"
                  >
                    <ChevronUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortOrder(n => Math.max(0, n - 1))}
                    className="p-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-400"
                  >
                    <ChevronDown size={12} />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 mb-1 block">Status</label>
              <button
                type="button"
                onClick={() => setIsActive(v => !v)}
                className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-green-600/20 text-green-400 border border-green-600/30 hover:bg-green-600/30'
                    : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700'
                }`}
              >
                {isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                {isActive ? 'Faol' : 'Nofaol'}
              </button>
            </div>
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
// DeleteConfirmDialog
// ---------------------------------------------------------------------------

interface DeleteConfirmProps {
  categoryName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}

function DeleteConfirmDialog({ categoryName, onConfirm, onCancel, isPending }: DeleteConfirmProps) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-sm">
        <div className="p-6">
          <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 size={22} className="text-red-400" />
          </div>
          <h3 className="text-white font-bold text-center text-lg mb-2">O'chirishni tasdiqlang</h3>
          <p className="text-gray-400 text-sm text-center">
            <span className="text-white font-medium">"{categoryName}"</span> kategoriyasini o'chirasizmi?
            Bu amalni qaytarib bo'lmaydi.
          </p>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            className="flex-1 bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-2.5 text-sm transition-colors"
          >
            Bekor qilish
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50 transition-colors"
          >
            {isPending ? "O'chirilmoqda..." : "O'chirish"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export function CategoriesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryWithExtras | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<CategoryWithExtras | null>(null);
  const [sortField, setSortField] = useState<'name' | 'sortOrder' | 'productCount'>('sortOrder');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showTree, setShowTree] = useState(false);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll().then(r => r.data as CategoryWithExtras[]),
  });

  const toggleMutation = useMutation({
    mutationFn: (cat: CategoryWithExtras) =>
      categoriesApi.update(cat.id, { isActive: !cat.isActive }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Status yangilandi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => categoriesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success("Kategoriya o'chirildi");
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      if (status === 409) {
        const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(message ?? "Bu kategoriyada mahsulotlar bor, o'chirib bo'lmaydi");
      } else {
        toast.error("O'chirib bo'lmadi");
      }
      setDeleteTarget(null);
    },
  });

  const handleDeleteClick = (cat: CategoryWithExtras) => {
    if (cat.productCount && cat.productCount > 0) {
      toast.error(`Bu kategoriyada ${cat.productCount} ta mahsulot bor`);
      return;
    }
    setDeleteTarget(cat);
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedCategories = [...(categories as CategoryWithExtras[])].sort((a, b) => {
    let av: number | string;
    let bv: number | string;
    if (sortField === 'name') {
      av = a.name.toLowerCase();
      bv = b.name.toLowerCase();
    } else if (sortField === 'sortOrder') {
      av = a.sortOrder ?? 0;
      bv = b.sortOrder ?? 0;
    } else {
      av = a.productCount ?? 0;
      bv = b.productCount ?? 0;
    }
    if (av < bv) return sortDir === 'asc' ? -1 : 1;
    if (av > bv) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  // Build tree structure for tree view
  const rootCategories = sortedCategories.filter(c => !c.parentId);
  const childrenMap: Record<number, CategoryWithExtras[]> = {};
  sortedCategories.forEach(c => {
    if (c.parentId) {
      if (!childrenMap[c.parentId]) childrenMap[c.parentId] = [];
      childrenMap[c.parentId].push(c);
    }
  });

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <ChevronUp size={12} className="text-gray-600" />;
    return sortDir === 'asc'
      ? <ChevronUp size={12} className="text-blue-400" />
      : <ChevronDown size={12} className="text-blue-400" />;
  };

  const openAdd = () => { setEditing(undefined); setModalOpen(true); };
  const openEdit = (cat: CategoryWithExtras) => { setEditing(cat); setModalOpen(true); };

  // Loading skeleton
  if (isLoading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="h-6 bg-gray-800 rounded w-32 animate-pulse mb-2" />
            <div className="h-4 bg-gray-800 rounded w-24 animate-pulse" />
          </div>
          <div className="h-9 bg-gray-800 rounded-xl w-28 animate-pulse" />
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-gray-800">
              <div className="w-8 h-8 bg-gray-800 rounded-lg animate-pulse" />
              <div className="flex-1 h-4 bg-gray-800 rounded animate-pulse" />
              <div className="h-4 bg-gray-800 rounded w-20 animate-pulse" />
              <div className="h-6 bg-gray-800 rounded w-16 animate-pulse" />
              <div className="h-6 bg-gray-800 rounded w-8 animate-pulse" />
            </div>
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
          <h2 className="text-xl font-bold text-white">Kategoriyalar</h2>
          <p className="text-gray-400 text-sm mt-1">{categories.length} ta kategoriya</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Tree / Flat toggle */}
          <button
            onClick={() => setShowTree(v => !v)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors border ${
              showTree
                ? 'bg-blue-600/20 text-blue-400 border-blue-600/30'
                : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700'
            }`}
          >
            <ChevronRight size={15} className={`transition-transform ${showTree ? 'rotate-90' : ''}`} />
            Tree
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus size={16} /> Qo'shish
          </button>
        </div>
      </div>

      {/* Empty state */}
      {categories.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <Tag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Hali kategoriya yo'q</p>
          <p className="text-gray-500 text-sm mt-1">Birinchi kategoriyani qo'shing</p>
          <button
            onClick={openAdd}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl text-sm transition-colors"
          >
            Qo'shish
          </button>
        </div>
      ) : showTree ? (
        // ---- Tree view ----
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          {rootCategories.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">Asosiy kategoriyalar topilmadi</p>
          ) : (
            rootCategories.map(root => (
              <TreeNode
                key={root.id}
                cat={root}
                children={childrenMap[root.id] ?? []}
                allChildren={childrenMap}
                onEdit={openEdit}
                onDelete={handleDeleteClick}
                onToggle={cat => toggleMutation.mutate(cat)}
                togglePending={toggleMutation.isPending}
                deletePending={deleteMutation.isPending}
              />
            ))
          )}
        </div>
      ) : (
        // ---- Flat table view ----
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left text-gray-400 font-medium px-5 py-3 w-10">Rang</th>
                <th
                  className="text-left text-gray-400 font-medium px-5 py-3 cursor-pointer hover:text-white select-none"
                  onClick={() => toggleSort('name')}
                >
                  <span className="flex items-center gap-1">
                    Nomi <SortIcon field="name" />
                  </span>
                </th>
                <th className="text-left text-gray-400 font-medium px-5 py-3">Parent</th>
                <th
                  className="text-left text-gray-400 font-medium px-5 py-3 cursor-pointer hover:text-white select-none"
                  onClick={() => toggleSort('productCount')}
                >
                  <span className="flex items-center gap-1">
                    Mahsulotlar <SortIcon field="productCount" />
                  </span>
                </th>
                <th
                  className="text-left text-gray-400 font-medium px-5 py-3 cursor-pointer hover:text-white select-none"
                  onClick={() => toggleSort('sortOrder')}
                >
                  <span className="flex items-center gap-1">
                    Tartib <SortIcon field="sortOrder" />
                  </span>
                </th>
                <th className="text-left text-gray-400 font-medium px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right text-gray-400 font-medium">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {sortedCategories.map((cat) => {
                const catColor = cat.color ?? '#3b82f6';
                return (
                  <tr
                    key={cat.id}
                    className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                  >
                    {/* Color swatch */}
                    <td className="px-5 py-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: catColor + '33' }}
                      >
                        <Tag size={16} style={{ color: catColor }} />
                      </div>
                    </td>

                    {/* Name */}
                    <td className="px-5 py-3">
                      <p className="text-white font-medium">{cat.name}</p>
                      {cat.description && (
                        <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">{cat.description}</p>
                      )}
                    </td>

                    {/* Parent */}
                    <td className="px-5 py-3">
                      {cat.parentName ? (
                        <span className="flex items-center gap-1 text-gray-400 text-xs">
                          <ChevronRight size={12} className="text-gray-600" />
                          {cat.parentName}
                        </span>
                      ) : (
                        <span className="text-gray-600 text-xs">—</span>
                      )}
                    </td>

                    {/* Product count */}
                    <td className="px-5 py-3">
                      <span className="text-gray-300 text-sm">
                        {cat.productCount != null ? `${cat.productCount} ta` : '—'}
                      </span>
                    </td>

                    {/* Sort order */}
                    <td className="px-5 py-3">
                      <span className="text-gray-400 text-sm font-mono">
                        {cat.sortOrder ?? 0}
                      </span>
                    </td>

                    {/* Status toggle */}
                    <td className="px-5 py-3">
                      <button
                        onClick={() => toggleMutation.mutate(cat)}
                        disabled={toggleMutation.isPending}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          cat.isActive
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                        }`}
                      >
                        {cat.isActive
                          ? <ToggleRight size={14} />
                          : <ToggleLeft size={14} />
                        }
                        {cat.isActive ? 'Faol' : 'Nofaol'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(cat)}
                          className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                          title="Tahrirlash"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(cat)}
                          disabled={deleteMutation.isPending}
                          className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                          title="O'chirish"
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
      )}

      {/* Modals */}
      {modalOpen && (
        <CategoryModal
          category={editing}
          categories={categories as CategoryWithExtras[]}
          onClose={() => setModalOpen(false)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          categoryName={deleteTarget.name}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
          isPending={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TreeNode — recursive tree row component
// ---------------------------------------------------------------------------

interface TreeNodeProps {
  cat: CategoryWithExtras;
  children: CategoryWithExtras[];
  allChildren: Record<number, CategoryWithExtras[]>;
  depth?: number;
  onEdit: (cat: CategoryWithExtras) => void;
  onDelete: (cat: CategoryWithExtras) => void;
  onToggle: (cat: CategoryWithExtras) => void;
  togglePending: boolean;
  deletePending: boolean;
}

function TreeNode({
  cat,
  children,
  allChildren,
  depth = 0,
  onEdit,
  onDelete,
  onToggle,
  togglePending,
  deletePending,
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(true);
  const catColor = cat.color ?? '#3b82f6';
  const hasChildren = children.length > 0;

  return (
    <div>
      <div
        className="flex items-center gap-3 px-5 py-3 hover:bg-gray-800/30 transition-colors border-b border-gray-800/50"
        style={{ paddingLeft: `${20 + depth * 28}px` }}
      >
        {/* Expand/collapse */}
        <button
          onClick={() => setExpanded(v => !v)}
          className={`w-5 h-5 flex items-center justify-center text-gray-500 transition-transform flex-shrink-0 ${
            hasChildren ? 'hover:text-white' : 'invisible'
          }`}
        >
          <ChevronRight size={14} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} />
        </button>

        {/* Color icon */}
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: catColor + '33' }}
        >
          <Tag size={14} style={{ color: catColor }} />
        </div>

        {/* Name + description */}
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium">{cat.name}</p>
          {cat.description && (
            <p className="text-gray-500 text-xs truncate">{cat.description}</p>
          )}
        </div>

        {/* Product count */}
        {cat.productCount != null && (
          <span className="text-gray-500 text-xs mr-3">{cat.productCount} mahsulot</span>
        )}

        {/* Children count badge */}
        {hasChildren && (
          <span className="bg-blue-600/20 text-blue-400 text-xs px-2 py-0.5 rounded-lg mr-2">
            {children.length} ta
          </span>
        )}

        {/* Status toggle */}
        <button
          onClick={() => onToggle(cat)}
          disabled={togglePending}
          className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium transition-colors mr-2 ${
            cat.isActive
              ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
              : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
          }`}
        >
          {cat.isActive ? <ToggleRight size={12} /> : <ToggleLeft size={12} />}
          {cat.isActive ? 'Faol' : 'Nofaol'}
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(cat)}
            className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => onDelete(cat)}
            disabled={deletePending}
            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Children */}
      {expanded && hasChildren && (
        <div>
          {children.map(child => (
            <TreeNode
              key={child.id}
              cat={child}
              children={allChildren[child.id] ?? []}
              allChildren={allChildren}
              depth={depth + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggle={onToggle}
              togglePending={togglePending}
              deletePending={deletePending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
