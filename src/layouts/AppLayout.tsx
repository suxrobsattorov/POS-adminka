import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, Tag, ShoppingCart, Users, BarChart3,
  CreditCard, Settings, LogOut, UserCog, ChevronLeft, Menu, Bell, X,
} from 'lucide-react';
import { useAuthStore } from '../stores/auth.store';
import { authApi } from '../api/endpoints';

// ---------------------------------------------------------------------------
// Nav item type
// ---------------------------------------------------------------------------

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { path: '/products', label: 'Mahsulotlar', icon: <Package size={18} />, roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { path: '/categories', label: 'Kategoriyalar', icon: <Tag size={18} />, roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { path: '/sales', label: 'Sotuvlar', icon: <ShoppingCart size={18} /> },
  { path: '/customers', label: 'Mijozlar', icon: <Users size={18} />, roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { path: '/reports', label: 'Hisobotlar', icon: <BarChart3 size={18} />, roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { path: '/payments', label: "To'lov usullari", icon: <CreditCard size={18} />, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { path: '/users', label: 'Foydalanuvchilar', icon: <UserCog size={18} />, roles: ['SUPER_ADMIN'] },
  { path: '/settings', label: 'Sozlamalar', icon: <Settings size={18} />, roles: ['SUPER_ADMIN', 'ADMIN'] },
];

// ---------------------------------------------------------------------------
// Avatar color from user id hash
// ---------------------------------------------------------------------------

function getAvatarColor(str: string): string {
  const colors = [
    'bg-blue-600', 'bg-green-600', 'bg-purple-600',
    'bg-orange-600', 'bg-pink-600', 'bg-teal-600', 'bg-red-600',
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

// ---------------------------------------------------------------------------
// SidebarContent — shared between desktop and mobile
// ---------------------------------------------------------------------------

interface SidebarContentProps {
  collapsed: boolean;
  onNavClick?: () => void;
}

function SidebarContent({ collapsed, onNavClick }: SidebarContentProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try { await authApi.logout(); } catch (_) {}
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const visibleItems = NAV_ITEMS.filter(item =>
    !item.roles || item.roles.includes(user?.role ?? '')
  );

  const avatarColor = getAvatarColor(user?.username ?? 'admin');

  return (
    <>
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-gray-800 flex-shrink-0">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <ShoppingCart size={16} className="text-white" />
        </div>
        {!collapsed && (
          <span className="ml-3 font-bold text-white text-lg truncate">POS Admin</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        {visibleItems.map((item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onNavClick}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-colors text-sm relative ${
                active
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {/* Left accent border for active */}
              {active && !collapsed && (
                <span className="absolute left-0 top-1 bottom-1 w-0.5 bg-white rounded-r-full" />
              )}
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t border-gray-800 p-3 flex-shrink-0">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 ${avatarColor} rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0`}>
              {(user?.fullName || user?.username || 'A')[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.fullName ?? user?.username}</p>
              <p className="text-xs text-gray-400 truncate">{user?.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-red-400 transition-colors p-1 rounded hover:bg-red-400/10"
              title="Chiqish"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className={`w-8 h-8 ${avatarColor} rounded-full flex items-center justify-center text-sm font-bold`}>
              {(user?.fullName || user?.username || 'A')[0]?.toUpperCase()}
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-red-400 transition-colors"
              title="Chiqish"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// AppLayout
// ---------------------------------------------------------------------------

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuthStore();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Close on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (mobileOpen && drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [mobileOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const currentLabel = NAV_ITEMS.find(i => {
    if (i.path === '/') return location.pathname === '/';
    return location.pathname.startsWith(i.path);
  })?.label ?? 'POS Admin';

  const avatarColor = getAvatarColor(user?.username ?? 'admin');

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* ---- Desktop Sidebar ---- */}
      <aside
        className={`hidden md:flex flex-col bg-gray-900 border-r border-gray-800 transition-all duration-300 flex-shrink-0 relative ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Collapse toggle button — floats on the right edge of sidebar */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-5 z-10 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-full w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white transition-all shadow-lg"
        >
          <ChevronLeft size={12} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
        <SidebarContent collapsed={collapsed} />
      </aside>

      {/* ---- Mobile Overlay Drawer ---- */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <div
        ref={drawerRef}
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-gray-900 border-r border-gray-800 flex flex-col md:hidden transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile drawer close button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition-colors"
        >
          <X size={18} />
        </button>
        <SidebarContent collapsed={false} onNavClick={() => setMobileOpen(false)} />
      </div>

      {/* ---- Main Content ---- */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-16 flex items-center px-4 md:px-6 bg-gray-900 border-b border-gray-800 flex-shrink-0">
          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden mr-3 text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors"
          >
            <Menu size={20} />
          </button>

          <h1 className="text-lg font-semibold text-white truncate">{currentLabel}</h1>

          <div className="ml-auto flex items-center gap-2">
            <button className="relative text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors">
              <Bell size={18} />
            </button>
            <div className={`w-8 h-8 ${avatarColor} rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0`}>
              {(user?.fullName || user?.username || 'A')[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
