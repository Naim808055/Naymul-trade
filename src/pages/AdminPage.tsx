import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  Check,
  Download,
  ExternalLink,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Receipt,
  Settings as SettingsIcon,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, Review } from '../types';
import { MagneticButton } from '../components/Effects';

type AdminTab = 'dashboard' | 'orders' | 'products' | 'licenses' | 'reviews' | 'settings';

interface DashboardData {
  kpis: {
    totalProducts: number;
    downloadCount: number;
    proCount: number;
    noFileCount: number;
    pendingOrders: number;
    approvedOrders: number;
    totalOrders: number;
    revenueBdt: number;
    revenueUsd: number;
    revenue30dBdt: number;
    activeKeys: number;
    unusedKeys: number;
    revokedKeys: number;
    devicesUnlocked: number;
    downloadsServed: number;
    pendingReviews: number;
  };
  warnings: string[];
  productSales: Array<Product & { sold: number; earned_bdt: number }>;
  recentOrders: Array<{
    id: string;
    created_at: string;
    name: string;
    amount_text: string;
    status: string;
  }>;
}

interface AdminOrder {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  email: string;
  items: Array<{ id: string; name: string; price_bdt: number }>;
  total_bdt: number;
  amount_text: string;
  method: string;
  trx: string;
  sender: string;
  status: 'pending' | 'approved' | 'rejected';
  license_key?: string;
  note?: string;
}

interface AdminLicense {
  id: number;
  license_key: string;
  status: 'unused' | 'active' | 'revoked';
  order_id: string;
  name: string;
  phone: string;
  products: string[];
  max_devices: number;
  devices_used: number;
  download_count: number;
  note: string;
  last_used: string | null;
}

export default function AdminPage() {
  const { navigate, toast, refreshBootstrap } = useStore();

  // Auth held strictly in React memory (never localStorage)
  const [authState, setAuthState] = useState<{
    checked: boolean;
    needsSetup: boolean;
    envOverride: boolean;
    authenticated: boolean;
    username: string;
  }>({ checked: false, needsSetup: false, envOverride: false, authenticated: false, username: '' });
  const [adminToken, setAdminToken] = useState('');

  // Login / Setup forms
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [setupWa, setSetupWa] = useState('8801715740004');
  const [authLoading, setAuthLoading] = useState(false);

  // Admin navigation & data
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [dash, setDash] = useState<DashboardData | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [privateFiles, setPrivateFiles] = useState<string[]>([]);
  const [licenses, setLicenses] = useState<AdminLicense[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [adminSettings, setAdminSettings] = useState<Record<string, string>>({});

  // Order confirm modal state (avoiding window.confirm/alert per runtime constraints)
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null);
  const [rejectOrderId, setRejectOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('Transaction ID not found in statement.');

  // Product editor state
  const [editingProd, setEditingProd] = useState<Partial<Product> & { bulletsText?: string; chipsText?: string } | null>(null);
  const [isNewProd, setIsNewProd] = useState(false);

  // License create / import state
  const [licSearch, setLicSearch] = useState('');
  const [newLicName, setNewLicName] = useState('');
  const [newLicPhone, setNewLicPhone] = useState('');
  const [newLicMaxDev, setNewLicMaxDev] = useState(3);
  const [newLicProds, setNewLicProds] = useState<string[]>([]);
  const [newLicNote, setNewLicNote] = useState('');
  const [importText, setImportText] = useState('');
  const [editingLic, setEditingLic] = useState<AdminLicense | null>(null);

  // Settings password change
  const [newAdminPass, setNewAdminPass] = useState('');

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (adminToken) headers.set('Authorization', `Bearer ${adminToken}`);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json();
      if (res.status === 401) {
        setAdminToken('');
        setAuthState((s) => ({ ...s, authenticated: false }));
      }
      return { res, data };
    },
    [adminToken]
  );

  useEffect(() => {
    fetch('/api/admin/auth-state')
      .then((r) => r.json())
      .then((d) => {
        setAuthState({
          checked: true,
          needsSetup: Boolean(d.needsSetup),
          envOverride: Boolean(d.envOverride),
          authenticated: Boolean(d.authenticated),
          username: d.username || '',
        });
      })
      .catch(() => setAuthState((s) => ({ ...s, checked: true })));
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!adminToken) return;
    const [d1, d2, d3, d4, d5, d6] = await Promise.all([
      apiFetch('/api/admin/dashboard'),
      apiFetch('/api/admin/orders'),
      apiFetch('/api/admin/products'),
      apiFetch('/api/admin/licenses'),
      apiFetch('/api/admin/reviews'),
      apiFetch('/api/admin/settings'),
    ]);
    if (d1.data.ok) setDash(d1.data);
    if (d2.data.ok) setOrders(d2.data.orders || []);
    if (d3.data.ok) {
      setProducts(d3.data.products || []);
      setPrivateFiles(d3.data.privateFiles || []);
    }
    if (d4.data.ok) setLicenses(d4.data.licenses || []);
    if (d5.data.ok) setReviews(d5.data.reviews || []);
    if (d6.data.ok) setAdminSettings(d6.data.settings || {});
  }, [adminToken, apiFetch]);

  useEffect(() => {
    if (authState.authenticated && adminToken) {
      void loadAllAdminData();
    }
  }, [authState.authenticated, adminToken, loadAllAdminData]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass, whatsapp: setupWa }),
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Setup failed.', 'red');
      } else {
        setAdminToken(data.token);
        setAuthState({
          checked: true,
          needsSetup: false,
          envOverride: false,
          authenticated: true,
          username: data.username,
        });
        toast('Admin account created and logged in!', 'mint');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Login failed.', 'red');
      } else {
        setAdminToken(data.token);
        setAuthState((s) => ({ ...s, authenticated: true, username: data.username }));
        toast('Welcome back to NAYMUL TRADE Admin.', 'mint');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  // Actions
  const approveOrder = async (orderId: string) => {
    const { data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/approve`, { method: 'POST' });
    setConfirmApproveId(null);
    if (!data.ok) toast(data.error || 'Approval failed.', 'red');
    else {
      toast(`Approved! License Key: ${data.licenseKey}`, 'mint');
      await loadAllAdminData();
    }
  };

  const rejectOrder = async () => {
    if (!rejectOrderId) return;
    const { data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(rejectOrderId)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: rejectReason }),
    });
    setRejectOrderId(null);
    if (data.ok) {
      toast('Order rejected.', 'gold');
      await loadAllAdminData();
    }
  };

  const deleteOrder = async (orderId: string) => {
    const { data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
    if (!data.ok) toast(data.error || 'Could not delete order.', 'red');
    else {
      toast('Order deleted.', 'gold');
      await loadAllAdminData();
    }
  };

  const openEditor = (p: Product) => {
    setIsNewProd(false);
    setEditingProd({
      ...p,
      bulletsText: (p.bullets || []).join('\n'),
      chipsText: (p.chips || []).join(', '),
    });
    setTab('products');
  };

  const openNewProduct = () => {
    setIsNewProd(true);
    setEditingProd({
      name: '',
      category: 'Books',
      badge: '',
      tagline: '',
      short_text: '',
      long_description: '',
      bulletsText: '',
      chipsText: '',
      format: 'PDF',
      currency: 'BDT',
      list_price: 1000,
      sale_price: 400,
      after_offer_price: 1000,
      cover_image: '',
      preview_images: [],
      included_ids: [],
      file_name: '',
      file_original_name: '',
      file_size: 0,
      type: 'download',
      enabled: true,
      sort_order: 110,
    });
  };

  const uploadAdminFile = async (file: File, kind: 'image' | 'file') => {
    const reader = new FileReader();
    const base64: string = await new Promise((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const { data } = await apiFetch('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ kind, filename: file.name, dataBase64: base64 }),
    });
    if (!data.ok) {
      toast(data.error || 'Upload failed.', 'red');
      return null;
    }
    return data;
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    const payload = {
      ...editingProd,
      bullets: (editingProd.bulletsText || '').split('\n').map((s) => s.trim()).filter(Boolean),
      chips: (editingProd.chipsText || '').split(',').map((s) => s.trim()).filter(Boolean),
    };
    const url = isNewProd ? '/api/admin/products' : `/api/admin/products/${encodeURIComponent(editingProd.id || '')}`;
    const method = isNewProd ? 'POST' : 'PUT';
    const { data } = await apiFetch(url, { method, body: JSON.stringify(payload) });
    if (!data.ok) toast(data.error || 'Could not save product.', 'red');
    else {
      toast('Product saved!', 'mint');
      setEditingProd(null);
      await loadAllAdminData();
      await refreshBootstrap();
    }
  };

  const toggleProductVisibility = async (p: Product) => {
    const { data } = await apiFetch(`/api/admin/products/${encodeURIComponent(p.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: !p.enabled }),
    });
    if (data.ok) {
      toast(p.enabled ? 'Product hidden from shop.' : 'Product enabled in shop.', 'gold');
      await loadAllAdminData();
      await refreshBootstrap();
    }
  };

  const deleteProduct = async (id: string) => {
    const { data } = await apiFetch(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (data.ok) {
      toast('Product deleted.', 'gold');
      setEditingProd(null);
      await loadAllAdminData();
      await refreshBootstrap();
    }
  };

  // License actions
  const createManualKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await apiFetch('/api/admin/licenses/create', {
      method: 'POST',
      body: JSON.stringify({
        name: newLicName,
        phone: newLicPhone,
        maxDevices: newLicMaxDev,
        products: newLicProds,
        note: newLicNote,
      }),
    });
    if (!data.ok) toast(data.error || 'Failed to create key.', 'red');
    else {
      toast(`Created key: ${data.licenseKey}`, 'mint');
      setNewLicName('');
      setNewLicPhone('');
      setNewLicProds([]);
      setNewLicNote('');
      await loadAllAdminData();
    }
  };

  const importKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await apiFetch('/api/admin/licenses/import', {
      method: 'POST',
      body: JSON.stringify({ text: importText }),
    });
    if (!data.ok) toast(data.error || 'Import failed.', 'red');
    else {
      toast(`Imported ${data.imported} new unused keys.`, 'mint');
      setImportText('');
      await loadAllAdminData();
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings: adminSettings, newPassword: newAdminPass }),
    });
    if (!data.ok) toast(data.error || 'Failed to save settings.', 'red');
    else {
      setNewAdminPass('');
      toast('Settings saved!', 'mint');
      await loadAllAdminData();
      await refreshBootstrap();
    }
  };

  const testAlerts = async () => {
    const { data } = await apiFetch('/api/admin/settings/test-alert', { method: 'POST' });
    if (!data.ok) toast(data.error || 'Test alert failed.', 'red');
    else toast(`Test alert sent via ${data.channel}!`, 'mint');
  };

  if (!authState.checked) {
    return <div className="min-h-screen bg-[#061015] flex items-center justify-center text-sm text-[#8da89d]">Loading admin...</div>;
  }

  // First-Run Setup or Login Gate
  if (!authState.authenticated) {
    return (
      <div className="min-h-screen nt-radial-bg flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[24px] border border-[#1d3b34] bg-[#081519] p-7 shadow-2xl space-y-6">
          <div>
            <div className="text-lg font-bold">
              NAYMUL <span className="text-[#74ef9e]">TRADE</span>
            </div>
            <h1 className="font-display mt-2 text-2xl font-bold text-[#eef5f0]">
              {authState.needsSetup ? 'First-Run Admin Setup' : 'Owner Admin Login'}
            </h1>
            <p className="mt-1 text-xs text-[#90aba0]">
              {authState.needsSetup
                ? 'Choose your admin username and strong password to initialize your store console.'
                : authState.envOverride
                ? 'Server ADMIN_PASSCODE environment override is active.'
                : 'Sign in with your owner credentials to manage orders, products, licenses, and reviews.'}
            </p>
          </div>

          <form onSubmit={authState.needsSetup ? handleSetup : handleLogin} className="space-y-4">
            {!authState.envOverride && (
              <div>
                <label className="block text-xs text-[#9fb8ad] mb-1">Admin username</label>
                <input
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="e.g. naymul"
                  className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-[#9fb8ad] mb-1">
                {authState.envOverride ? 'Admin Passcode' : 'Password (min 8 chars)'}
              </label>
              <input
                required
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
              />
            </div>
            {authState.needsSetup && (
              <div>
                <label className="block text-xs text-[#9fb8ad] mb-1">Owner WhatsApp (with country code)</label>
                <input
                  value={setupWa}
                  onChange={(e) => setSetupWa(e.target.value)}
                  placeholder="8801715740004"
                  className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm text-[#eef5f0] focus:border-[#35d6a1] focus:outline-none"
                />
              </div>
            )}
            <MagneticButton type="submit" disabled={authLoading} variant="gold" className="w-full">
              {authLoading ? 'Please wait...' : authState.needsSetup ? 'Create Admin Account' : 'Log in to Dashboard'}
            </MagneticButton>
          </form>

          <button onClick={() => navigate('/')} className="block w-full text-center text-xs text-[#7c978d] hover:text-[#eef5f0] cursor-pointer">
            ← Back to Website
          </button>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => orderFilter === 'all' || o.status === orderFilter);
  const filteredLicenses = licenses.filter((l) => {
    const q = licSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.license_key.toLowerCase().includes(q) ||
      l.name.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q)
    );
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { id: 'orders', label: 'Orders', icon: Receipt },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'licenses', label: 'Licenses & Access', icon: KeyRound },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#050d11] text-[#eef5f0]">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between border-b border-[#142a26] bg-[#061015] px-4 py-3">
        <span className="text-base font-bold">
          NAYMUL <span className="text-[#74ef9e]">TRADE</span>
        </span>
        <button
          onClick={() => setMobileMenu((v) => !v)}
          className="rounded-lg border border-[#1d3933] p-2 text-[#cfe5db] cursor-pointer"
        >
          {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Left Sidebar matching screenshots */}
      <aside
        className={`${
          mobileMenu ? 'block' : 'hidden'
        } lg:flex lg:w-64 lg:flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-r border-[#122622] bg-[#061015] p-4`}
      >
        <div>
          <div className="hidden lg:block px-3 py-3 text-lg font-bold tracking-tight">
            NAYMUL <span className="text-[#74ef9e]">TRADE</span>
          </div>

          <nav className="mt-3 space-y-1.5">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setEditingProd(null);
                    setMobileMenu(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f4c668] text-[#171104]'
                      : 'text-[#b7cfc4] hover:bg-[#0b1b1f] hover:text-[#eef5f0]'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="my-3 border-t border-[#142a26]" />

            <button
              onClick={() => navigate('/')}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#9fb8ad] hover:bg-[#0b1b1f] hover:text-[#eef5f0] cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>View website</span>
            </button>

            <button
              onClick={() => {
                setAdminToken('');
                setAuthState((s) => ({ ...s, authenticated: false }));
              }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-300 hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </nav>
        </div>

        <div className="hidden lg:block px-3 pt-4 text-[11px] text-[#6d877d]">
          Signed in as <strong className="text-[#9cb5aa]">{authState.username}</strong>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-7 overflow-x-hidden">
        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && dash && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#eef5f0]">Dashboard</h1>
              <p className="mt-1 text-xs text-[#88a398]">Your store at a glance.</p>
            </div>

            {dash.warnings.map((w) => (
              <div
                key={w}
                onClick={() => setTab('settings')}
                className="flex items-start gap-3 rounded-xl border border-[#5a4718] bg-[#1e1706] px-4 py-3 text-xs text-[#f2d079] cursor-pointer hover:border-[#ffd479]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}

            {/* KPI Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">PRODUCTS</div>
                <div className="font-mono-num mt-2 text-3xl font-bold">{dash.kpis.totalProducts}</div>
                <div className="mt-1 text-xs text-[#84a095]">
                  {dash.kpis.downloadCount} download · {dash.kpis.proCount} website feature
                </div>
              </div>
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">PENDING ORDERS</div>
                <div className="font-mono-num mt-2 text-3xl font-bold text-[#ffd479]">{dash.kpis.pendingOrders}</div>
                <div className="mt-1 text-xs text-[#84a095]">waiting for verification</div>
              </div>
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">APPROVED ORDERS</div>
                <div className="font-mono-num mt-2 text-3xl font-bold text-[#74ef9e]">{dash.kpis.approvedOrders}</div>
                <div className="mt-1 text-xs text-[#84a095]">of {dash.kpis.totalOrders} total</div>
              </div>
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">REVENUE (APPROVED)</div>
                <div className="font-mono-num mt-2 text-3xl font-bold">৳{dash.kpis.revenueBdt.toLocaleString('en-US')}</div>
                <div className="font-mono-num mt-1 text-xs text-[#84a095]">≈ ${dash.kpis.revenueUsd.toFixed(2)}</div>
              </div>
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">ACTIVE LICENSES</div>
                <div className="font-mono-num mt-2 text-3xl font-bold">{dash.kpis.activeKeys}</div>
                <div className="mt-1 text-xs text-[#84a095]">
                  {dash.kpis.unusedKeys} unused · {dash.kpis.revokedKeys} revoked
                </div>
              </div>
              <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-5">
                <div className="text-[11px] font-semibold tracking-wider text-[#7c978d]">DEVICES UNLOCKED</div>
                <div className="font-mono-num mt-2 text-3xl font-bold">{dash.kpis.devicesUnlocked}</div>
                <div className="mt-1 text-xs text-[#84a095]">{dash.kpis.downloadsServed} downloads served</div>
              </div>
            </div>

            {/* Products & Sales Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Products &amp; sales</h2>
                <button
                  onClick={() => {
                    setTab('products');
                    openNewProduct();
                  }}
                  className="nt-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add new product
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-[#16302b] bg-[#081519]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#142a26] text-[11px] tracking-wider text-[#7c978d]">
                      <th className="px-4 py-3">PRODUCT</th>
                      <th className="px-4 py-3">TYPE</th>
                      <th className="px-4 py-3">PRICE NOW</th>
                      <th className="px-4 py-3">SOLD</th>
                      <th className="px-4 py-3">EARNED</th>
                      <th className="px-4 py-3">STATUS</th>
                      <th className="px-4 py-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#122622]">
                    {dash.productSales.map((p) => (
                      <tr key={p.id} className="hover:bg-[#0b1c20]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#eef5f0]">{p.name}</div>
                          <div className="text-[11px] text-[#7c978d]">{p.tagline || p.category}</div>
                        </td>
                        <td className="px-4 py-3 text-[#b5cdc2]">
                          {p.type === 'pro' ? 'Website feature (PRO)' : 'Download'}
                        </td>
                        <td className="px-4 py-3 font-mono-num">
                          {p.currency === 'USD' ? `$${p.effective_usd.toFixed(2)}` : `৳${p.effective_bdt.toLocaleString('en-US')}`}
                        </td>
                        <td className="px-4 py-3 font-mono-num">{p.sold}</td>
                        <td className="px-4 py-3 font-mono-num">৳{p.earned_bdt.toLocaleString('en-US')}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${p.enabled ? 'bg-[#0c2920] text-[#74ef9e]' : 'bg-[#22190c] text-[#ffd479]'}`}>
                            {p.enabled ? 'On sale' : 'Hidden'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => openEditor(p)}
                            className="rounded-lg border border-[#1f3d37] bg-[#0a1b1f] px-3 py-1 text-xs font-semibold text-[#d6ede2] hover:border-[#35d6a1] cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Latest Orders */}
            <div className="space-y-3">
              <h2 className="text-lg font-bold">Latest orders</h2>
              <div className="overflow-x-auto rounded-2xl border border-[#16302b] bg-[#081519]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#142a26] text-[11px] tracking-wider text-[#7c978d]">
                      <th className="px-4 py-3">ORDER</th>
                      <th className="px-4 py-3">CUSTOMER</th>
                      <th className="px-4 py-3">TOTAL</th>
                      <th className="px-4 py-3">STATUS</th>
                      <th className="px-4 py-3">DATE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#122622]">
                    {dash.recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-[#7c978d]">
                          No orders yet.
                        </td>
                      </tr>
                    ) : (
                      dash.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono-num font-bold text-[#ffd479]">{o.id}</td>
                          <td className="px-4 py-3">{o.name}</td>
                          <td className="px-4 py-3 font-mono-num">{o.amount_text}</td>
                          <td className="px-4 py-3 capitalize">{o.status}</td>
                          <td className="px-4 py-3 font-mono-num text-[#7c978d]">{o.created_at.slice(0, 10)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Orders</h1>
              <p className="mt-1 text-xs text-[#88a398]">Every order placed on the website. Check payment TrxID, then approve.</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setOrderFilter(f)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize cursor-pointer ${
                    orderFilter === f ? 'bg-[#f4c668] text-[#171104]' : 'border border-[#1c3832] bg-[#09181c] text-[#b4cbc1]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#16302b] bg-[#081519]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#142a26] text-[11px] tracking-wider text-[#7c978d]">
                    <th className="px-4 py-3">ORDER</th>
                    <th className="px-4 py-3">CUSTOMER</th>
                    <th className="px-4 py-3">ITEMS</th>
                    <th className="px-4 py-3">TOTAL</th>
                    <th className="px-4 py-3">PAYMENT / TRXID</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#122622]">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-[#7c978d]">No orders here.</td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => {
                      const cleanPhone = o.phone.replace(/[^0-9]/g, '');
                      const siteBase = (adminSettings.site_url || window.location.origin).replace(/\/+$/, '');
                      const sendKeyWaText = o.license_key
                        ? `Hello ${o.name}, your NAYMUL TRADE order ${o.id} is approved!\n\nLicense Key: ${o.license_key}\nUnlock here: ${siteBase}/access?key=${o.license_key}`
                        : '';
                      return (
                        <tr key={o.id} className="hover:bg-[#0b1c20]">
                          <td className="px-4 py-3 font-mono-num font-bold text-[#ffd479]">{o.id}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#eef5f0]">{o.name}</div>
                            <div className="text-[11px] text-[#84a095]">{o.phone}</div>
                          </td>
                          <td className="px-4 py-3 max-w-[200px]">
                            {o.items.map((i) => i.name).join(', ')}
                          </td>
                          <td className="px-4 py-3 font-mono-num">{o.amount_text}</td>
                          <td className="px-4 py-3">
                            <div>{o.method}</div>
                            <div className="font-mono-num text-[#74ef9e]">{o.trx}</div>
                            {o.sender && <div className="text-[11px] text-[#7c978d]">From: {o.sender}</div>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              o.status === 'approved'
                                ? 'bg-[#0b271e] text-[#74ef9e]'
                                : o.status === 'rejected'
                                ? 'bg-red-950/60 text-red-300'
                                : 'bg-[#251d09] text-[#ffd479]'
                            }`}>
                              {o.status}
                            </span>
                            {o.license_key && (
                              <div className="font-mono-num mt-1 text-[10px] text-[#ffd479]">{o.license_key}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                            {o.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => setConfirmApproveId(o.id)}
                                  className="rounded-lg bg-[#74ef9e] px-2.5 py-1.5 text-[11px] font-bold text-[#05130d] cursor-pointer"
                                >
                                  Approve + Key
                                </button>
                                <button
                                  onClick={() => setRejectOrderId(o.id)}
                                  className="rounded-lg border border-red-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {o.license_key && cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(sendKeyWaText)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block rounded-lg border border-[#245343] bg-[#0b221c] px-2.5 py-1.5 text-[11px] font-semibold text-[#74ef9e]"
                              >
                                Send Key WA
                              </a>
                            )}
                            {o.status !== 'approved' && (
                              <button
                                onClick={() => void deleteOrder(o.id)}
                                className="rounded-lg border border-[#1d3933] px-2 py-1.5 text-[11px] text-[#8da89d] hover:text-red-300 cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {tab === 'products' && !editingProd && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold">Products</h1>
                <p className="mt-1 text-xs text-[#88a398]">Add digital downloads or website features like PRO. Changes update the shop instantly.</p>
              </div>
              <button onClick={openNewProduct} className="nt-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer">
                <Plus className="w-4 h-4" /> Add new product
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#16302b] bg-[#081519]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#142a26] text-[11px] tracking-wider text-[#7c978d]">
                    <th className="px-4 py-3">PRODUCT</th>
                    <th className="px-4 py-3">TYPE</th>
                    <th className="px-4 py-3">REGULAR</th>
                    <th className="px-4 py-3">SALE</th>
                    <th className="px-4 py-3">FILES</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#122622]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#0b1c20]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#eef5f0]">{p.name}</div>
                        <div className="text-[11px] text-[#7c978d]">{p.id} · {p.category}</div>
                      </td>
                      <td className="px-4 py-3">{p.type === 'pro' ? 'Website feature' : 'Download'}</td>
                      <td className="px-4 py-3 font-mono-num">
                        {p.currency === 'USD' ? `$${p.list_price}` : `৳${p.list_price.toLocaleString('en-US')}`}
                      </td>
                      <td className="px-4 py-3 font-mono-num">
                        {p.currency === 'USD' ? `$${p.sale_price}` : `৳${p.sale_price.toLocaleString('en-US')}`}
                      </td>
                      <td className="px-4 py-3 font-mono-num">{p.type === 'pro' ? '—' : p.has_file ? '1' : '0'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${p.enabled ? 'bg-[#0b271e] text-[#74ef9e]' : 'bg-[#251d09] text-[#ffd479]'}`}>
                          {p.enabled ? 'On sale' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button onClick={() => openEditor(p)} className="rounded-lg border border-[#1f3d37] px-3 py-1.5 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => void toggleProductVisibility(p)} className="rounded-lg border border-[#1f3d37] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                          {p.enabled ? 'Hide' : 'Show'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRODUCT EDITOR */}
        {tab === 'products' && editingProd && (
          <form onSubmit={saveProduct} className="space-y-6 max-w-4xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">{isNewProd ? 'Add New Product' : 'Edit product'}</h1>
                <p className="text-xs text-[#88a398]">{editingProd.name || 'Configure digital download or PRO feature'}</p>
              </div>
              <button type="button" onClick={() => setEditingProd(null)} className="rounded-xl border border-[#1d3933] px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
            </div>

            <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Product name *</label>
                  <input required value={editingProd.name || ''} onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Small tag line</label>
                  <input value={editingProd.tagline || ''} onChange={(e) => setEditingProd({ ...editingProd, tagline: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Type</label>
                  <select value={editingProd.type || 'download'} onChange={(e) => setEditingProd({ ...editingProd, type: e.target.value as 'download' | 'pro' })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2.5 text-sm">
                    <option value="download">Download (customer gets files)</option>
                    <option value="pro">Website feature (unlocks PRO app)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Category</label>
                  <input value={editingProd.category || ''} onChange={(e) => setEditingProd({ ...editingProd, category: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Badge (e.g. BEST SELLER)</label>
                  <input value={editingProd.badge || ''} onChange={(e) => setEditingProd({ ...editingProd, badge: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#9fb8ad] mb-1">Short description (card)</label>
                <input value={editingProd.short_text || ''} onChange={(e) => setEditingProd({ ...editingProd, short_text: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
              </div>

              <div>
                <label className="block text-xs text-[#9fb8ad] mb-1">Full description</label>
                <textarea rows={3} value={editingProd.long_description || ''} onChange={(e) => setEditingProd({ ...editingProd, long_description: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
              </div>

              <div>
                <label className="block text-xs text-[#9fb8ad] mb-1">What the customer gets — one point per line</label>
                <textarea rows={4} value={editingProd.bulletsText || ''} onChange={(e) => setEditingProd({ ...editingProd, bulletsText: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Small chips (comma separated)</label>
                  <input value={editingProd.chipsText || ''} onChange={(e) => setEditingProd({ ...editingProd, chipsText: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">File format text</label>
                  <input value={editingProd.format || ''} onChange={(e) => setEditingProd({ ...editingProd, format: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 border-t border-[#142a26] pt-4">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Currency</label>
                  <select value={editingProd.currency || 'BDT'} onChange={(e) => setEditingProd({ ...editingProd, currency: e.target.value as 'BDT' | 'USD' })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2.5 text-sm">
                    <option value="BDT">Taka (BDT)</option>
                    <option value="USD">Dollar (USD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Regular price</label>
                  <input type="number" value={editingProd.list_price ?? 0} onChange={(e) => setEditingProd({ ...editingProd, list_price: Number(e.target.value) })} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Black Friday / sale</label>
                  <input type="number" value={editingProd.sale_price ?? 0} onChange={(e) => setEditingProd({ ...editingProd, sale_price: Number(e.target.value) })} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">After-offer price</label>
                  <input type="number" value={editingProd.after_offer_price ?? 0} onChange={(e) => setEditingProd({ ...editingProd, after_offer_price: Number(e.target.value) })} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              {/* Cover Picture & Private File Upload */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[#142a26] pt-4">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Cover picture (PNG/JPG/WEBP)</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const res = await uploadAdminFile(f, 'image');
                      if (res?.url) {
                        setEditingProd({ ...editingProd, cover_image: res.url });
                        toast('Cover uploaded!', 'mint');
                      }
                    }}
                    className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-xs"
                  />
                  {editingProd.cover_image && (
                    <div className="mt-2 text-[11px] text-[#74ef9e] truncate">Current: {editingProd.cover_image}</div>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Private downloadable file (PDF/CSV/XLSX/ZIP)</label>
                  <input
                    type="file"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const res = await uploadAdminFile(f, 'file');
                      if (res?.fileName) {
                        setEditingProd({
                          ...editingProd,
                          file_name: res.fileName,
                          file_original_name: res.originalName,
                          file_size: res.size,
                        });
                        toast('Protected file uploaded to private storage!', 'mint');
                      }
                    }}
                    className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-xs"
                  />
                  <select
                    value={editingProd.file_name || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, file_name: e.target.value, file_original_name: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-xs"
                  >
                    <option value="">— No private file attached —</option>
                    {privateFiles.map((fn) => (
                      <option key={fn} value={fn}>{fn}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bundle Includes */}
              <div className="border-t border-[#142a26] pt-4">
                <label className="block text-xs text-[#9fb8ad] mb-2">Bundle (optional) — tick products included</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {products
                    .filter((p) => p.id !== editingProd.id)
                    .map((p) => {
                      const checked = (editingProd.included_ids || []).includes(p.id);
                      return (
                        <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const cur = editingProd.included_ids || [];
                              const next = e.target.checked ? [...cur, p.id] : cur.filter((id) => id !== p.id);
                              setEditingProd({ ...editingProd, included_ids: next });
                            }}
                            className="accent-[#35d6a1]"
                          />
                          <span className="truncate">{p.name}</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center border-t border-[#142a26] pt-4">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Sort order (smaller = earlier)</label>
                  <input type="number" value={editingProd.sort_order ?? 100} onChange={(e) => setEditingProd({ ...editingProd, sort_order: Number(e.target.value) })} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2 text-sm" />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
                  <input type="checkbox" checked={editingProd.enabled !== false} onChange={(e) => setEditingProd({ ...editingProd, enabled: e.target.checked })} className="accent-[#35d6a1]" />
                  <span>Show on website (Yes, on sale)</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex gap-3">
                  <button type="submit" className="nt-btn-gold rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer">
                    Save product
                  </button>
                  <button type="button" onClick={() => setEditingProd(null)} className="rounded-xl border border-[#1d3933] px-4 py-2.5 text-xs cursor-pointer">
                    Cancel
                  </button>
                </div>
                {!isNewProd && editingProd.id && (
                  <button type="button" onClick={() => void deleteProduct(editingProd.id!)} className="rounded-xl bg-red-900/60 border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-200 cursor-pointer">
                    Delete product
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {/* LICENSES TAB */}
        {tab === 'licenses' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold">Licenses &amp; Access</h1>
                <p className="mt-1 text-xs text-[#88a398]">Every issued key. Revoke stops downloads and PRO access immediately.</p>
              </div>
              <input
                type="search"
                value={licSearch}
                onChange={(e) => setLicSearch(e.target.value)}
                placeholder="Search key, name, or phone..."
                className="w-full sm:w-64 rounded-xl border border-[#1d3933] bg-[#081519] px-3.5 py-2 text-xs"
              />
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#16302b] bg-[#081519]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#142a26] text-[11px] tracking-wider text-[#7c978d]">
                    <th className="px-4 py-3">KEY</th>
                    <th className="px-4 py-3">CUSTOMER</th>
                    <th className="px-4 py-3">GIVES</th>
                    <th className="px-4 py-3">DEVICES</th>
                    <th className="px-4 py-3">LAST SEEN</th>
                    <th className="px-4 py-3">STATUS</th>
                    <th className="px-4 py-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#122622]">
                  {filteredLicenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-[#7c978d]">No licenses yet.</td>
                    </tr>
                  ) : (
                    filteredLicenses.map((l) => (
                      <tr key={l.id} className="hover:bg-[#0b1c20]">
                        <td className="px-4 py-3 font-mono-num font-bold text-[#ffd479]">{l.license_key}</td>
                        <td className="px-4 py-3">
                          <div>{l.name || '—'}</div>
                          <div className="text-[11px] text-[#7c978d]">{l.phone}</div>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[#b4cbc1] max-w-[180px] truncate">{l.products.join(', ') || '—'}</td>
                        <td className="px-4 py-3 font-mono-num">{l.devices_used}/{l.max_devices}</td>
                        <td className="px-4 py-3 font-mono-num text-[#7c978d]">{l.last_used ? l.last_used.slice(0, 10) : 'Never'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            l.status === 'active'
                              ? 'bg-[#0b271e] text-[#74ef9e]'
                              : l.status === 'revoked'
                              ? 'bg-red-950/60 text-red-300'
                              : 'bg-[#251d09] text-[#ffd479]'
                          }`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {l.status !== 'revoked' ? (
                            <button
                              onClick={async () => {
                                await apiFetch(`/api/admin/licenses/${l.id}/revoke`, { method: 'POST' });
                                toast('License revoked immediately!', 'red');
                                await loadAllAdminData();
                              }}
                              className="rounded-lg border border-red-500/40 px-2.5 py-1 text-[11px] font-semibold text-red-300 cursor-pointer"
                            >
                              Revoke
                            </button>
                          ) : (
                            <button
                              onClick={async () => {
                                await apiFetch(`/api/admin/licenses/${l.id}/restore`, { method: 'POST' });
                                toast('License restored!', 'mint');
                                await loadAllAdminData();
                              }}
                              className="rounded-lg border border-[#2a5c4a] px-2.5 py-1 text-[11px] font-semibold text-[#74ef9e] cursor-pointer"
                            >
                              Restore
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              await apiFetch(`/api/admin/licenses/${l.id}/reset-devices`, { method: 'POST' });
                              toast('Devices reset!', 'gold');
                              await loadAllAdminData();
                            }}
                            className="rounded-lg border border-[#1f3d37] px-2.5 py-1 text-[11px] cursor-pointer"
                          >
                            Reset devices
                          </button>
                          <button
                            onClick={() => setEditingLic(l)}
                            className="rounded-lg border border-[#1f3d37] px-2.5 py-1 text-[11px] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              await apiFetch(`/api/admin/licenses/${l.id}`, { method: 'DELETE' });
                              toast('Key deleted.', 'gold');
                              await loadAllAdminData();
                            }}
                            className="rounded-lg border border-[#1f3d37] px-2 py-1 text-[11px] text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {editingLic && (
              <div className="rounded-2xl border border-[#3a331d] bg-[#081519] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">Edit License: <span className="font-mono-num text-[#ffd479]">{editingLic.license_key}</span></h3>
                  <button onClick={() => setEditingLic(null)} className="text-xs text-[#7c978d] cursor-pointer">Close</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block mb-1 text-[#9fb8ad]">Max devices</label>
                    <input type="number" min={1} value={editingLic.max_devices} onChange={(e) => setEditingLic({ ...editingLic, max_devices: Number(e.target.value) })} className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 text-[#9fb8ad]">Note</label>
                    <input value={editingLic.note || ''} onChange={(e) => setEditingLic({ ...editingLic, note: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {products.map((p) => {
                    const checked = editingLic.products.includes(p.id);
                    return (
                      <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editingLic.products, p.id]
                              : editingLic.products.filter((x) => x !== p.id);
                            setEditingLic({ ...editingLic, products: next });
                          }}
                          className="accent-[#35d6a1]"
                        />
                        <span>{p.name}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/admin/licenses/${editingLic.id}`, {
                      method: 'PUT',
                      body: JSON.stringify({
                        products: editingLic.products,
                        maxDevices: editingLic.max_devices,
                        note: editingLic.note,
                      }),
                    });
                    setEditingLic(null);
                    toast('License updated!', 'mint');
                    await loadAllAdminData();
                  }}
                  className="nt-btn-gold rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Save License Changes
                </button>
              </div>
            )}

            {/* Create Key Manually */}
            <form onSubmit={createManualKey} className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold">Create a key manually</h2>
                <p className="text-xs text-[#88a398]">For customers who paid you directly via WhatsApp or cash.</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input value={newLicName} onChange={(e) => setNewLicName(e.target.value)} placeholder="Customer name" className="rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                <input value={newLicPhone} onChange={(e) => setNewLicPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
                <input type="number" min={1} value={newLicMaxDev} onChange={(e) => setNewLicMaxDev(Number(e.target.value))} placeholder="Max devices" className="font-mono-num rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <div className="text-xs text-[#9fb8ad] mb-2">Give access to</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {products.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newLicProds.includes(p.id)}
                        onChange={(e) => {
                          setNewLicProds((prev) =>
                            e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                          );
                        }}
                        className="accent-[#35d6a1]"
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <input value={newLicNote} onChange={(e) => setNewLicNote(e.target.value)} placeholder="Note (private)" className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm" />
              <button type="submit" className="nt-btn-gold rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer">
                Create key
              </button>
            </form>

            {/* Import Existing Keys */}
            <form onSubmit={importKeys} className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-3">
              <h2 className="text-base font-bold">Import pre-made keys into unused stock</h2>
              <p className="text-xs text-[#88a398]">Paste text containing NTP-XXXX-XXXX-XXXX keys. Valid keys are extracted automatically.</p>
              <textarea rows={3} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="NTP-ABCD-1234-EFGH&#10;NTP-JKLM-5678-NPQR" className="font-mono-num w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-xs" />
              <button type="submit" className="rounded-xl border border-[#244e3f] bg-[#0a1e1d] px-4 py-2 text-xs font-semibold text-[#74ef9e] cursor-pointer">
                Import Keys
              </button>
            </form>
          </div>
        )}

        {/* REVIEWS MODERATION TAB */}
        {tab === 'reviews' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Customer Reviews</h1>
              <p className="mt-1 text-xs text-[#88a398]">Approve pending reviews, mark verified buyers, or feature top testimonials.</p>
            </div>

            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#16302b] bg-[#081519] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-0.5 text-[#ffd479]">
                        <Star className="w-3.5 h-3.5 fill-current" /> {r.rating}/5
                      </span>
                      <span className="font-bold text-[#eef5f0]">{r.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        r.status === 'approved' ? 'bg-[#0b271e] text-[#74ef9e]' : 'bg-[#251d09] text-[#ffd479]'
                      }`}>
                        {r.status}
                      </span>
                      {r.verified === 1 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#74ef9e]">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                      {r.featured === 1 && <span className="text-[11px] text-[#ffd479]">★ Featured</span>}
                    </div>
                    <p className="text-xs text-[#9cb5aa]">{r.body}</p>
                    <div className="text-[11px] text-[#789288]">{r.author_name} · {r.author_role} · Product: {r.product_id}</div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {r.status !== 'approved' && (
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/admin/reviews/${r.id}`, { method: 'PUT', body: JSON.stringify({ status: 'approved' }) });
                          await loadAllAdminData();
                          await refreshBootstrap();
                        }}
                        className="rounded-lg bg-[#74ef9e] px-3 py-1.5 text-xs font-bold text-[#05130d] cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        await apiFetch(`/api/admin/reviews/${r.id}`, { method: 'PUT', body: JSON.stringify({ featured: r.featured !== 1 }) });
                        await loadAllAdminData();
                        await refreshBootstrap();
                      }}
                      className="rounded-lg border border-[#1f3d37] px-3 py-1.5 text-xs cursor-pointer"
                    >
                      {r.featured === 1 ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      onClick={async () => {
                        await apiFetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                        await loadAllAdminData();
                        await refreshBootstrap();
                      }}
                      className="rounded-lg border border-red-500/35 px-3 py-1.5 text-xs text-red-300 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <form onSubmit={saveSettings} className="space-y-6 max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>
                <p className="mt-1 text-xs text-[#88a398]">Prices, payment numbers, order alerts, and security.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/admin/readme-bn', { headers: { Authorization: `Bearer ${adminToken}` } });
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'README-BN.txt';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#244e3f] bg-[#0a1e1d] px-4 py-2 text-xs font-semibold text-[#74ef9e] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download README-BN.txt
              </button>
            </div>

            <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-4">
              <h2 className="text-base font-bold">Store &amp; offer</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  ['store_name', 'Store name'],
                  ['whatsapp', 'Your WhatsApp (with country code)'],
                  ['email', 'Support email'],
                  ['usd_bdt_rate', '1 USD = ? BDT'],
                  ['offer_ends_at', 'Offer ends (ISO datetime)'],
                  ['max_devices', 'Max devices per key'],
                  ['max_downloads', 'Max downloads per file (0=unlimited)'],
                  ['pro_offline_days', 'PRO offline re-check days'],
                  ['site_url', 'Canonical Site URL'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs text-[#9fb8ad] mb-1">{label}</label>
                    <input
                      value={adminSettings[key] || ''}
                      onChange={(e) => setAdminSettings({ ...adminSettings, [key]: e.target.value })}
                      className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminSettings.show_key_on_order_page === '1'}
                  onChange={(e) => setAdminSettings({ ...adminSettings, show_key_on_order_page: e.target.checked ? '1' : '0' })}
                  className="accent-[#35d6a1]"
                />
                <span>Show license key on /order status page immediately after approval</span>
              </label>
            </div>

            <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold">Where customers send money</h2>
                <p className="text-xs text-[#88a398]">Shown at checkout. Real automatic bKash/Nagad verification requires a merchant gateway (bKash PGW, SSLCommerz, UddoktaPay).</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  ['bkash_number', 'bKash number'],
                  ['nagad_number', 'Nagad number'],
                  ['rocket_number', 'Rocket number'],
                  ['bank_details', 'Bank details'],
                  ['binance_pay_id', 'Binance Pay ID'],
                  ['usdt_trc20_wallet', 'USDT (TRC20) wallet'],
                  ['paypal_email', 'PayPal email'],
                  ['webhook_secret', 'Optional Gateway Webhook Secret'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs text-[#9fb8ad] mb-1">{label}</label>
                    <input
                      value={adminSettings[key] || ''}
                      onChange={(e) => setAdminSettings({ ...adminSettings, [key]: e.target.value })}
                      className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-4">
              <h2 className="text-base font-bold">Order alerts (automatic message to you)</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">CallMeBot WhatsApp (+880...)</label>
                  <input value={adminSettings.callmebot_phone || ''} onChange={(e) => setAdminSettings({ ...adminSettings, callmebot_phone: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">CallMeBot API key</label>
                  <input value={adminSettings.callmebot_key || ''} onChange={(e) => setAdminSettings({ ...adminSettings, callmebot_key: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Telegram Bot token</label>
                  <input value={adminSettings.telegram_bot_token || ''} onChange={(e) => setAdminSettings({ ...adminSettings, telegram_bot_token: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#9fb8ad] mb-1">Telegram Chat ID</label>
                  <input value={adminSettings.telegram_chat_id || ''} onChange={(e) => setAdminSettings({ ...adminSettings, telegram_chat_id: e.target.value })} className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3 py-2 text-sm" />
                </div>
              </div>
              <button type="button" onClick={() => void testAlerts()} className="rounded-xl border border-[#244e3f] bg-[#0b201e] px-4 py-2 text-xs font-semibold text-[#74ef9e] cursor-pointer">
                Send test message
              </button>
            </div>

            <div className="rounded-2xl border border-[#16302b] bg-[#081519] p-6 space-y-3">
              <h2 className="text-base font-bold">Admin password</h2>
              <input
                type="password"
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="New password (leave empty to keep current)"
                className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm"
              />
            </div>

            <button type="submit" className="nt-btn-gold inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold cursor-pointer">
              <Check className="w-4 h-4" /> Save settings
            </button>
          </form>
        )}
      </main>

      {/* Approve Confirmation Dialog */}
      {confirmApproveId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#3a331d] bg-[#081519] p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#eef5f0]">Confirm Payment &amp; Issue License Key</h3>
            <p className="text-xs leading-relaxed text-[#9cb5aa]">
              Before approving order <strong className="font-mono-num text-[#ffd479]">{confirmApproveId}</strong>, verify that the Transaction ID (TrxID) and amount actually arrived in your bKash, Nagad, Rocket, or USD account.
            </p>
            <div className="flex justify-end gap-2.5">
              <button onClick={() => setConfirmApproveId(null)} className="rounded-xl border border-[#1f3d37] px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button onClick={() => void approveOrder(confirmApproveId)} className="nt-btn-mint rounded-xl px-4 py-2 text-xs font-bold cursor-pointer">
                Yes, Approve + Generate Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Dialog */}
      {rejectOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-[#081519] p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#eef5f0]">Reject Order {rejectOrderId}</h3>
            <input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason shown to customer"
              className="w-full rounded-xl border border-[#1d3933] bg-[#061015] px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2.5">
              <button onClick={() => setRejectOrderId(null)} className="rounded-xl border border-[#1f3d37] px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button onClick={() => void rejectOrder()} className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer">
                Reject Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
