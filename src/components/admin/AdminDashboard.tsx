import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Boxes,
  TrendingUp,
  History,
  MessageSquare,
  ShoppingBag,
  Building2,
  Settings,
  LogOut,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import {
  fetchAllProductsAdmin,
  fetchCustomerEnquiries,
  fetchInventoryBatches,
  fetchOrders,
  fetchStockHistory,
  fetchStoredMarketPrices,
  seedStarterCatalogInDb,
} from '../../lib/firestoreService';
import type {
  BusinessSettings,
  CustomerEnquiry,
  InventoryBatch,
  MarketPriceDoc,
  OrderRecord,
  Product,
  StockHistoryEntry,
} from '../../types/domain';
import type { DailyMarketSummary } from '../../utils/marketMath';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminStockTab } from './AdminStockTab';
import { AdminMarketTab } from './AdminMarketTab';
import { AdminEnquiriesOrdersTab } from './AdminEnquiriesOrdersTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'stock'
  | 'market'
  | 'priceHistory'
  | 'enquiries'
  | 'orders'
  | 'business'
  | 'settings';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: BusinessSettings;
  liveMarketHistory: DailyMarketSummary[];
  onRefreshLiveMarket: () => Promise<void>;
  onRefreshPublicData: () => Promise<void>;
  onBackToStorefront: () => void;
}

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Manage Products', icon: Package },
  { id: 'stock', label: 'Manage Stock', icon: Boxes },
  { id: 'market', label: 'Market Price', icon: TrendingUp },
  { id: 'priceHistory', label: 'Price History', icon: History },
  { id: 'enquiries', label: 'Customer Enquiries', icon: MessageSquare },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'business', label: 'Business Information', icon: Building2 },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export function AdminDashboard({
  user,
  authReady,
  isAdmin,
  settings,
  liveMarketHistory,
  onRefreshLiveMarket,
  onRefreshPublicData,
  onBackToStorefront,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [stockHistory, setStockHistory] = useState<StockHistoryEntry[]>([]);
  const [inventoryBatches, setInventoryBatches] = useState<InventoryBatch[]>([]);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [storedMarketPrices, setStoredMarketPrices] = useState<MarketPriceDoc[]>([]);

  const loadAdminWorkspace = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [prods, hist, lots, enqs, ords, mPrices] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchStockHistory(),
        fetchInventoryBatches(),
        fetchCustomerEnquiries(),
        fetchOrders(),
        fetchStoredMarketPrices(),
      ]);
      setProducts(prods);
      setStockHistory(hist);
      setInventoryBatches(lots);
      setEnquiries(enqs);
      setOrders(ords);
      setStoredMarketPrices(mPrices);
    } finally {
      setLoadingAdminData(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAdminWorkspace();
  }, [loadAdminWorkspace]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    onBackToStorefront();
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedStarterCatalogInDb();
      await loadAdminWorkspace();
      await onRefreshPublicData();
    } finally {
      setSeeding(false);
    }
  };

  const handleRefreshAll = async () => {
    await loadAdminWorkspace();
    await onRefreshPublicData();
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-8">
        <p className="text-sm text-[#4C5F54]">Verifying administrator session…</p>
      </div>
    );
  }

  // Admin Login Gate
  if (!user) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F3]">
        <div className="max-w-md w-full bg-white border border-[#E2DDD2] rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-lg bg-[#113826] text-[#FAF8F3] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#113826]">
              Administrator Login
            </h1>
            <p className="text-sm text-[#4C5F54] leading-relaxed">
              Sign in with your authorized Google administrator account to manage cardamom inventory, live pricing, customer enquiries, and business settings.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-5 rounded-lg bg-[#113826] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1C4D36] transition-colors min-h-[44px]"
            >
              Sign in with Google
            </button>

            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full py-2.5 px-5 rounded-lg border border-[#D8D1C4] text-sm font-medium text-[#14241C] hover:bg-[#FAF8F3] min-h-[44px]"
            >
              Back to Public Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Unauthorized Account Guard
  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-[#FAF8F3]">
        <div className="max-w-md w-full bg-white border border-[#E2DDD2] rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-3 text-[#991B1B]">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <h1 className="font-serif text-xl font-semibold">Administrator Access Required</h1>
          </div>
          <p className="text-sm text-[#4C5F54] leading-relaxed">
            Signed in as <strong className="text-[#14241C]">{user.email}</strong>, which is not listed as an authorized administrator for {settings.businessName}.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-medium"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="flex-1 py-2.5 px-4 rounded-lg border border-[#D8D1C4] text-sm font-medium text-[#14241C]"
            >
              Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const latestMarket =
    liveMarketHistory.length > 0 ? liveMarketHistory[liveMarketHistory.length - 1] : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF8F3] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#113826] text-[#FAF8F3] border-b lg:border-b-0 lg:border-r border-[#1C4D36] p-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="px-3 py-2 border-b border-[#1C4D36]">
            <p className="text-xs text-[#B6CBC0]">Administrator</p>
            <p className="text-sm font-medium truncate">{user.email}</p>
          </div>

          <nav aria-label="Admin Dashboard Navigation" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
                    active
                      ? 'bg-[#C88A1E] text-[#111D16]'
                      : 'text-[#D5E1DA] hover:bg-[#1C4D36] hover:text-[#FAF8F3]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-4 border-t border-[#1C4D36]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#E4ECE7] hover:bg-[#1C4D36]"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
        {loadingAdminData && products.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#4C5F54]">
            Loading plantation database records…
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <AdminOverviewTab
                products={products}
                enquiries={enquiries}
                orders={orders}
                latestMarket={latestMarket}
                hasDbProducts={products.length > 0}
                seeding={seeding}
                onSeedStarterCatalog={handleSeedCatalog}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}

            {activeTab === 'products' && (
              <AdminProductsTab
                products={products}
                categories={settings.categories}
                onRefresh={handleRefreshAll}
              />
            )}

            {activeTab === 'stock' && (
              <AdminStockTab
                products={products}
                stockHistory={stockHistory}
                inventoryBatches={inventoryBatches}
                onRefresh={handleRefreshAll}
              />
            )}

            {(activeTab === 'market' || activeTab === 'priceHistory') && (
              <AdminMarketTab
                mode={activeTab === 'market' ? 'market' : 'history'}
                liveHistory={liveMarketHistory}
                storedMarketPrices={storedMarketPrices}
                onRefreshLive={onRefreshLiveMarket}
                onRefreshDb={loadAdminWorkspace}
              />
            )}

            {(activeTab === 'enquiries' || activeTab === 'orders') && (
              <AdminEnquiriesOrdersTab
                mode={activeTab === 'enquiries' ? 'enquiries' : 'orders'}
                enquiries={enquiries}
                orders={orders}
                products={products}
                settings={settings}
                onRefresh={handleRefreshAll}
              />
            )}

            {(activeTab === 'business' || activeTab === 'settings') && (
              <AdminSettingsTab
                mode={activeTab === 'business' ? 'business' : 'website'}
                settings={settings}
                onRefresh={handleRefreshAll}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
