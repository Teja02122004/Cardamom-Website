import { AlertTriangle, Database } from 'lucide-react';
import type { CustomerEnquiry, OrderRecord, Product } from '../../types/domain';
import { convertToKg, formatINR } from '../../utils/formatting';
import { isLowStock } from '../../utils/inventoryLogic';
import type { DailyMarketSummary } from '../../utils/marketMath';

interface AdminOverviewTabProps {
  products: Product[];
  enquiries: CustomerEnquiry[];
  orders: OrderRecord[];
  latestMarket: DailyMarketSummary | null;
  hasDbProducts: boolean;
  seeding: boolean;
  onSeedStarterCatalog: () => Promise<void>;
  onNavigateTab: (tab: 'products' | 'stock' | 'market' | 'enquiries' | 'orders') => void;
}

export function AdminOverviewTab({
  products,
  enquiries,
  orders,
  latestMarket,
  hasDbProducts,
  seeding,
  onSeedStarterCatalog,
  onNavigateTab,
}: AdminOverviewTabProps) {
  const totalAvailableKg = products
    .filter((p) => p.isAvailable)
    .reduce((sum, p) => sum + convertToKg(p.availableQuantity, p.unit), 0);

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Price Negotiation'
  ).length;
  const confirmedOrdersCount = orders.filter(
    (o) => o.status === 'Confirmed' || o.status === 'Dispatched' || o.status === 'Completed'
  ).length;

  const lowStockProducts = products.filter((p) =>
    isLowStock(p.availableQuantity, p.minStockThreshold)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#113826]">
            Plantation Operations Overview
          </h2>
          <p className="text-sm text-[#4C5F54]">
            Live snapshot of estate cardamom inventory, buyer enquiries, orders, and market benchmark.
          </p>
        </div>

        {!hasDbProducts && (
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedStarterCatalog}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C88A1E] text-[#111D16] text-sm font-semibold hover:bg-[#DA9B2B] disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Saving Catalog…' : 'Initialize Starter Catalog in Firestore'}
          </button>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#4C5F54]">Total Available Cardamom Stock</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#113826]">
            {totalAvailableKg.toLocaleString('en-IN', { maximumFractionDigits: 1 })} KG
          </p>
          <p className="text-xs text-[#4C5F54]">
            Across {products.filter((p) => p.isAvailable).length} available listings
          </p>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#4C5F54]">Number of Products</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#14241C]">
            {products.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="text-xs text-[#2E6647] hover:underline font-medium"
          >
            Manage product catalogue →
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#4C5F54]">Total Customer Enquiries</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#14241C]">
            {enquiries.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('enquiries')}
            className="text-xs text-[#2E6647] hover:underline font-medium"
          >
            {enquiries.filter((e) => e.status === 'New Enquiry').length} new enquiries →
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#4C5F54]">Pending Orders</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#B45309]">
            {pendingOrdersCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs text-[#2E6647] hover:underline font-medium"
          >
            Review pending orders →
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#4C5F54]">Confirmed Orders</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#166534]">
            {confirmedOrdersCount}
          </p>
          <p className="text-xs text-[#4C5F54]">Confirmed, dispatched &amp; completed</p>
        </div>

        <div className="bg-[#113826] text-[#FAF8F3] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#C6D6CC]">Latest Official Market Price (Avg)</p>
          <p className="font-mono tabular-nums text-2xl font-semibold">
            {latestMarket ? `${formatINR(latestMarket.avgPrice, 2)} / KG` : 'Not synced'}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('market')}
            className="text-xs text-[#E7C273] hover:underline"
          >
            {latestMarket
              ? `Auction date: ${latestMarket.auctionDateDisplay} →`
              : 'Sync Spices Board rates →'}
          </button>
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={`w-5 h-5 ${lowStockProducts.length > 0 ? 'text-[#B45309]' : 'text-[#2E6647]'}`}
            />
            <h3 className="font-serif text-lg font-semibold text-[#113826]">
              Low Stock Alerts ({lowStockProducts.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('stock')}
            className="text-xs font-medium text-[#2E6647] hover:underline"
          >
            Adjust Stock Quantities →
          </button>
        </div>

        {lowStockProducts.length === 0 ? (
          <p className="text-sm text-[#4C5F54]">
            All products are currently above their configured minimum stock thresholds.
          </p>
        ) : (
          <div className="divide-y divide-[#EFECE4]">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <span className="font-medium text-[#14241C]">{p.name}</span>
                  <span className="text-xs text-[#4C5F54] ml-2">({p.grade})</span>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
                  <span className="text-[#991B1B] font-semibold">
                    Current: {p.availableQuantity} {p.unit}
                  </span>
                  <span className="text-[#4C5F54]">
                    Threshold: {p.minStockThreshold} {p.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
