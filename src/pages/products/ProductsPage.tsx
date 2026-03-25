import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { productsApi, categoriesApi } from '../../api/endpoints';
import type { Product } from '../../types';
import toast from 'react-hot-toast';

export function ProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: () => productsApi.getAll({ page, size: 20, search }).then(r => r.data),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll().then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Mahsulot o\'chirildi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const handleDelete = (product: Product) => {
    if (confirm(`"${product.name}" ni o'chirishni tasdiqlaysizmi?`)) {
      deleteMutation.mutate(product.id);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Mahsulotlar</h2>
          <p className="text-sm text-gray-400">{data?.totalElements ?? 0} ta mahsulot</p>
        </div>
        <button
          onClick={() => { setEditProduct(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Yangi mahsulot
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Mahsulot qidirish..."
          className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              {['Nomi', 'Kategoriya', 'Narx', 'Qoldiq', 'Status', ''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">Yuklanmoqda...</td></tr>
            ) : data?.content.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">Mahsulot topilmadi</td></tr>
            ) : data?.content.map((product) => (
              <tr key={product.id} className="hover:bg-gray-800/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 text-xs">
                      {product.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{product.name}</p>
                      {product.barcode && <p className="text-xs text-gray-500">{product.barcode}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-400">{product.categoryName || '—'}</td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{formatPrice(product.sellPrice)}</p>
                    <p className="text-xs text-gray-500">Sotib olish: {formatPrice(product.buyPrice)}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <span className={`text-sm font-medium ${product.isLowStock ? 'text-yellow-400' : 'text-white'}`}>
                      {product.stockQuantity}
                    </span>
                    <span className="text-xs text-gray-500">{product.unit}</span>
                    {product.isLowStock && <AlertTriangle size={12} className="text-yellow-400" />}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${product.isActive ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                    {product.isActive ? 'Aktiv' : 'Nofaol'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => { setEditProduct(product); setShowForm(true); }}
                      className="text-gray-400 hover:text-blue-400 transition-colors p-1.5 rounded hover:bg-gray-700"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(product)}
                      className="text-gray-400 hover:text-red-400 transition-colors p-1.5 rounded hover:bg-gray-700"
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
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
            <p className="text-sm text-gray-400">
              {page * 20 + 1}–{Math.min((page + 1) * 20, data.totalElements)} / {data.totalElements}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded text-white"
              >
                Oldingi
              </button>
              <button
                onClick={() => setPage(p => Math.min(data.totalPages - 1, p + 1))}
                disabled={page >= data.totalPages - 1}
                className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded text-white"
              >
                Keyingi
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <ProductModal
          product={editProduct}
          categories={categories || []}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ['products'] });
          }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, categories, onClose, onSaved }: {
  product: Product | null;
  categories: { id: number; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: product?.name || '',
    barcode: product?.barcode || '',
    categoryId: product?.categoryId?.toString() || '',
    unit: product?.unit || 'piece',
    buyPrice: product?.buyPrice?.toString() || '',
    sellPrice: product?.sellPrice?.toString() || '',
    stockQuantity: product?.stockQuantity?.toString() || '',
    minStock: product?.minStock?.toString() || '5',
    description: product?.description || '',
    isActive: product?.isActive ?? true,
  });

  const mutation = useMutation({
    mutationFn: (data: typeof form) => {
      const payload = {
        ...data,
        categoryId: data.categoryId ? Number(data.categoryId) : undefined,
        buyPrice: Number(data.buyPrice),
        sellPrice: Number(data.sellPrice),
        stockQuantity: Number(data.stockQuantity),
        minStock: Number(data.minStock),
      };
      return product
        ? productsApi.update(product.id, payload)
        : productsApi.create(payload);
    },
    onSuccess: () => {
      toast.success(product ? 'Mahsulot yangilandi' : 'Mahsulot qo\'shildi');
      onSaved();
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-900 flex items-center justify-between p-6 border-b border-gray-800">
          <h3 className="text-lg font-bold text-white">
            {product ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>
        <form
          className="p-6 space-y-4"
          onSubmit={(e) => { e.preventDefault(); mutation.mutate(form); }}
        >
          <Field label="Nomi *">
            <input required className={inputCls} value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Barkod">
              <input className={inputCls} value={form.barcode} onChange={e => setForm(f => ({...f, barcode: e.target.value}))} />
            </Field>
            <Field label="Kategoriya">
              <select className={inputCls} value={form.categoryId} onChange={e => setForm(f => ({...f, categoryId: e.target.value}))}>
                <option value="">Tanlang</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Sotib olish narxi *">
              <input required type="number" min="0" className={inputCls} value={form.buyPrice} onChange={e => setForm(f => ({...f, buyPrice: e.target.value}))} />
            </Field>
            <Field label="Sotuv narxi *">
              <input required type="number" min="0" className={inputCls} value={form.sellPrice} onChange={e => setForm(f => ({...f, sellPrice: e.target.value}))} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Miqdor">
              <input type="number" min="0" className={inputCls} value={form.stockQuantity} onChange={e => setForm(f => ({...f, stockQuantity: e.target.value}))} />
            </Field>
            <Field label="Min. miqdor">
              <input type="number" min="0" className={inputCls} value={form.minStock} onChange={e => setForm(f => ({...f, minStock: e.target.value}))} />
            </Field>
          </div>
          <Field label="O'lchov birligi">
            <select className={inputCls} value={form.unit} onChange={e => setForm(f => ({...f, unit: e.target.value}))}>
              {['piece', 'kg', 'g', 'l', 'm', 'box'].map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </Field>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="active" checked={form.isActive} onChange={e => setForm(f => ({...f, isActive: e.target.checked}))} className="w-4 h-4" />
            <label htmlFor="active" className="text-sm text-gray-300">Aktiv</label>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 text-sm transition-colors">
              Bekor
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors disabled:opacity-50">
              {mutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      {children}
    </div>
  );
}

const inputCls = 'w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500';

function formatPrice(v: number) {
  return v.toLocaleString('uz-UZ') + ' UZS';
}
