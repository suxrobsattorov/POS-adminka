import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { settingsApi } from '../../api/endpoints';
import toast from 'react-hot-toast';
import {
  Moon, Sun, Globe, Store, DollarSign, FileText, Check,
  Receipt, Percent, CreditCard,
} from 'lucide-react';
import { useThemeStore } from '../../stores/theme.store';

// ---------------------------------------------------------------------------
// Input helpers
// ---------------------------------------------------------------------------

const inp = 'w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-colors';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1.5 block font-medium">{label}</label>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toggle component
// ---------------------------------------------------------------------------

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
        checked
          ? 'bg-green-600/20 text-green-400 border border-green-600/30'
          : 'bg-gray-800 text-gray-400 border border-gray-700'
      }`}
    >
      <div className={`w-8 h-4 rounded-full relative transition-colors ${
        checked ? 'bg-green-500' : 'bg-gray-600'
      }`}>
        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`} />
      </div>
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Tab types
// ---------------------------------------------------------------------------

type TabId = 'shop' | 'receipt' | 'tax' | 'payment';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
  { id: 'shop', label: "Do'kon", icon: Store },
  { id: 'receipt', label: 'Chek', icon: Receipt },
  { id: 'tax', label: 'Soliq', icon: Percent },
  { id: 'payment', label: "To'lov", icon: CreditCard },
];

// ---------------------------------------------------------------------------
// Receipt Preview
// ---------------------------------------------------------------------------

function ReceiptPreview({
  shopName,
  address,
  header,
  footer,
  showLogo,
}: {
  shopName: string;
  address: string;
  header: string;
  footer: string;
  showLogo: boolean;
}) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('uz-UZ');
  const timeStr = now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="bg-white text-gray-900 rounded-xl p-4 font-mono text-xs leading-relaxed w-full max-w-[280px] mx-auto shadow-xl">
      {/* Shop info */}
      <div className="text-center mb-2">
        {showLogo && (
          <div className="w-8 h-8 bg-gray-200 rounded mx-auto mb-1 flex items-center justify-center text-gray-400">
            L
          </div>
        )}
        <p className="font-bold text-sm">{shopName || "DO'KON NOMI"}</p>
        {address && <p className="text-xs text-gray-600">{address}</p>}
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Header text */}
      {header && (
        <p className="text-center text-xs text-gray-600 mb-2">{header}</p>
      )}

      {/* Items example */}
      <div className="space-y-1 mb-2">
        <div className="flex justify-between">
          <span>Mahsulot 1</span>
          <span>15,000</span>
        </div>
        <div className="flex justify-between">
          <span>Mahsulot 2 x2</span>
          <span>30,000</span>
        </div>
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Total */}
      <div className="flex justify-between font-bold">
        <span>JAMI:</span>
        <span>45,000 UZS</span>
      </div>
      <div className="flex justify-between text-xs text-gray-600 mt-1">
        <span>Naqd:</span>
        <span>50,000 UZS</span>
      </div>
      <div className="flex justify-between text-xs text-gray-600">
        <span>Qaytim:</span>
        <span>5,000 UZS</span>
      </div>

      <div className="border-t border-dashed border-gray-400 my-2" />

      {/* Date/time */}
      <p className="text-center text-xs text-gray-500">{dateStr} {timeStr}</p>
      <p className="text-center text-xs text-gray-500">Kassir: Admin</p>

      {/* Footer */}
      {footer && (
        <>
          <div className="border-t border-dashed border-gray-400 my-2" />
          <p className="text-center text-xs text-gray-600">{footer}</p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main SettingsPage
// ---------------------------------------------------------------------------

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('shop');
  const [values, setValues] = useState<Record<string, string>>({});
  const { theme, language, setTheme, setLanguage } = useThemeStore();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
      document.body.style.backgroundColor = '#f1f5f9';
      document.body.style.color = '#0f172a';
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
      document.body.style.backgroundColor = '#030712';
      document.body.style.color = '#f9fafb';
    }
  }, [theme]);

  const { isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.getAll().then(r => r.data),
    select: (data) => {
      if (Array.isArray(data)) {
        const map: Record<string, string> = {};
        data.forEach((s: { key?: string; value?: string }) => {
          if (s?.key) map[s.key] = s.value ?? '';
        });
        setValues(map);
      }
      return data;
    },
  });

  const mutation = useMutation({
    mutationFn: (data: Record<string, string>) => settingsApi.bulkUpdate(data),
    onSuccess: () => toast.success('Sozlamalar saqlandi'),
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const set = (key: string, val: string) =>
    setValues(v => ({ ...v, [key]: val }));

  const setBool = (key: string, val: boolean) =>
    setValues(v => ({ ...v, [key]: val ? 'true' : 'false' }));

  const getBool = (key: string) => values[key] === 'true';

  const handleSetTheme = (t: 'dark' | 'light') => {
    setTheme(t);
    toast.success(t === 'dark' ? 'Tungi rejim yoqildi' : 'Kunduzgi rejim yoqildi', { duration: 1500 });
  };

  const handleSetLanguage = (lang: 'uz' | 'ru' | 'en') => {
    setLanguage(lang);
    const names = { uz: "O'zbek", ru: 'Rus', en: 'English' };
    toast.success(`Til: ${names[lang]}`, { duration: 1500 });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Sozlamalar</h2>
        <button
          onClick={() => mutation.mutate(values)}
          disabled={mutation.isPending}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50 transition-colors"
        >
          {mutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-gray-900 border border-gray-800 rounded-xl p-1 mb-6 gap-1">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 flex-1 justify-center px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Do'kon */}
      {activeTab === 'shop' && (
        <div className="space-y-5">
          {/* Appearance */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Globe size={16} className="text-blue-400" />
              <h3 className="font-semibold text-white">Ko'rinish va til</h3>
            </div>
            <div className="space-y-4">
              {/* Theme */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm text-white font-medium">Mavzu</p>
                  <p className="text-xs text-gray-400 mt-0.5">Interfeys rangini tanlang</p>
                </div>
                <div className="flex bg-gray-800 rounded-xl p-1 gap-1">
                  <button
                    onClick={() => handleSetTheme('light')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      theme === 'light'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700'
                    }`}
                  >
                    <Sun size={13} />
                    Kunduz
                    {theme === 'light' && <Check size={11} className="text-green-600" />}
                  </button>
                  <button
                    onClick={() => handleSetTheme('dark')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      theme === 'dark'
                        ? 'bg-gray-600 text-white shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700'
                    }`}
                  >
                    <Moon size={13} />
                    Tun
                    {theme === 'dark' && <Check size={11} className="text-blue-400" />}
                  </button>
                </div>
              </div>

              <div className="border-t border-gray-800" />

              {/* Language */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm text-white font-medium">Til</p>
                  <p className="text-xs text-gray-400 mt-0.5">Interfeys tilini tanlang</p>
                </div>
                <div className="flex bg-gray-800 rounded-xl p-1 gap-1">
                  {([
                    { value: 'uz', label: "O'zbek", flag: '🇺🇿' },
                    { value: 'ru', label: 'Рус', flag: '🇷🇺' },
                    { value: 'en', label: 'EN', flag: '🇬🇧' },
                  ] as const).map(lang => (
                    <button
                      key={lang.value}
                      onClick={() => handleSetLanguage(lang.value)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        language === lang.value
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-gray-400 hover:text-white hover:bg-gray-700'
                      }`}
                    >
                      <span>{lang.flag}</span>
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Shop info */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Store size={16} className="text-blue-400" />
              <h3 className="font-semibold text-white">Do'kon ma'lumotlari</h3>
            </div>
            <div className="space-y-3">
              <Field label="Do'kon nomi">
                <input
                  value={values['shop_name'] ?? ''}
                  onChange={e => set('shop_name', e.target.value)}
                  placeholder="Mening do'konim"
                  className={inp}
                />
              </Field>
              <Field label="Manzil">
                <input
                  value={values['shop_address'] ?? ''}
                  onChange={e => set('shop_address', e.target.value)}
                  placeholder="Toshkent sh., Chilonzor tumani"
                  className={inp}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Telefon">
                  <input
                    value={values['shop_phone'] ?? ''}
                    onChange={e => set('shop_phone', e.target.value)}
                    placeholder="+998 XX XXX XX XX"
                    className={inp}
                  />
                </Field>
                <Field label="INN">
                  <input
                    value={values['shop_inn'] ?? ''}
                    onChange={e => set('shop_inn', e.target.value)}
                    placeholder="123456789"
                    className={inp}
                  />
                </Field>
              </div>
              <Field label="Email">
                <input
                  type="email"
                  value={values['shop_email'] ?? ''}
                  onChange={e => set('shop_email', e.target.value)}
                  placeholder="info@dokon.uz"
                  className={inp}
                />
              </Field>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Chek */}
      {activeTab === 'receipt' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: settings */}
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText size={16} className="text-blue-400" />
                <h3 className="font-semibold text-white">Chek matni</h3>
              </div>
              <div className="space-y-3">
                <Field label="Chek yuqori matni (header)">
                  <textarea
                    value={values['receipt_header'] ?? ''}
                    onChange={e => set('receipt_header', e.target.value)}
                    placeholder="Xush kelibsiz!"
                    rows={3}
                    className={`${inp} resize-none`}
                  />
                </Field>
                <Field label="Chek pastki matni (footer)">
                  <textarea
                    value={values['receipt_footer'] ?? ''}
                    onChange={e => set('receipt_footer', e.target.value)}
                    placeholder="Xarid uchun rahmat!"
                    rows={3}
                    className={`${inp} resize-none`}
                  />
                </Field>
                <div className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-sm text-white">Logo ko'rsatish</p>
                    <p className="text-xs text-gray-500 mt-0.5">Chekda do'kon logosini ko'rsatish</p>
                  </div>
                  <Toggle
                    checked={getBool('receipt_show_logo')}
                    onChange={v => setBool('receipt_show_logo', v)}
                    label={getBool('receipt_show_logo') ? 'Yoqilgan' : 'O\'chirilgan'}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: live preview */}
          <div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Receipt size={16} className="text-blue-400" />
                <h3 className="font-semibold text-white">Real-time ko'rinish</h3>
              </div>
              <ReceiptPreview
                shopName={values['shop_name'] ?? ''}
                address={values['shop_address'] ?? ''}
                header={values['receipt_header'] ?? ''}
                footer={values['receipt_footer'] ?? ''}
                showLogo={getBool('receipt_show_logo')}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Soliq */}
      {activeTab === 'tax' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Percent size={16} className="text-blue-400" />
            <h3 className="font-semibold text-white">Soliq sozlamalari</h3>
          </div>
          <div className="space-y-4">
            <Field label="Soliq darajasi (%)">
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={values['tax_rate'] ?? '0'}
                onChange={e => set('tax_rate', e.target.value)}
                className={inp}
              />
            </Field>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm text-white font-medium">Narxga kiritilgan</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Soliq narxga allaqachon kiritilgan bo'lsa yoqing
                </p>
              </div>
              <Toggle
                checked={getBool('tax_inclusive')}
                onChange={v => setBool('tax_inclusive', v)}
                label={getBool('tax_inclusive') ? 'Ha' : "Yo'q"}
              />
            </div>
            <div className="bg-gray-800/60 rounded-xl p-3 text-xs text-gray-400">
              {getBool('tax_inclusive')
                ? 'Soliq narxga kiritilgan — mijozga alohida ko\'rsatilmaydi'
                : 'Soliq narxga qo\'shimcha hisoblanadi — chekda alohida ko\'rsatiladi'
              }
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: To'lov */}
      {activeTab === 'payment' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={16} className="text-blue-400" />
            <h3 className="font-semibold text-white">To'lov sozlamalari</h3>
          </div>
          <div className="space-y-4">
            <Field label="Valyuta">
              <select
                value={values['currency'] ?? 'UZS'}
                onChange={e => set('currency', e.target.value)}
                className={inp}
              >
                <option value="UZS">UZS — O'zbek so'mi</option>
                <option value="USD">USD — AQSh dollari</option>
                <option value="EUR">EUR — Yevro</option>
              </select>
            </Field>
            <Field label="Minimal to'lov summasi (UZS)">
              <input
                type="number"
                min="0"
                value={values['min_payment_amount'] ?? '0'}
                onChange={e => set('min_payment_amount', e.target.value)}
                placeholder="1000"
                className={inp}
              />
            </Field>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm text-white font-medium">Qarzga berish</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  To'liq to'lanmagan sotuvga ruxsat berish
                </p>
              </div>
              <Toggle
                checked={getBool('allow_credit_sales')}
                onChange={v => setBool('allow_credit_sales', v)}
                label={getBool('allow_credit_sales') ? 'Ruxsat' : 'Taqiqlangan'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
