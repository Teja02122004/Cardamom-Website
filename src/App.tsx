import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  checkIsAdmin,
  fetchAvailableProducts,
  fetchBusinessSettings,
  fetchStoredMarketPrices,
} from './lib/firestoreService';
import { DEFAULT_BUSINESS_SETTINGS, STARTER_PRODUCTS } from './data/defaults';
import type { BusinessSettings, Product } from './types/domain';
import {
  aggregateDailyMarketPrices,
  type AuctionRecord,
  type DailyMarketSummary,
} from './utils/marketMath';
import type { WeightUnit } from './utils/formatting';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { MarketPriceSection } from './components/MarketPriceSection';
import { AboutPlantationSection } from './components/AboutPlantationSection';
import { ProductCatalogueSection } from './components/ProductCatalogueSection';
import { EnquiryModal } from './components/EnquiryModal';
import { ContactAndFooter } from './components/ContactAndFooter';
import { AdminDashboard } from './components/admin/AdminDashboard';

interface MarketApiPayload {
  history?: DailyMarketSummary[];
  meta?: {
    sourceUrl?: string;
    lastFetchedAt?: string | null;
    isStale?: boolean;
    freshnessWarning?: string | null;
  };
}

function CardamomTradingApp() {
  const initialAdminView =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' ||
      new URLSearchParams(window.location.search).get('view') === 'admin');

  const [activeView, setActiveView] = useState<'storefront' | 'admin'>(
    initialAdminView ? 'admin' : 'storefront'
  );

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [marketHistory, setMarketHistory] = useState<DailyMarketSummary[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [freshnessWarning, setFreshnessWarning] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>(
    'https://www.indianspices.com/marketing/price/domestic/daily-price?v=archive'
  );
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  // Enquiry modal state
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState<Product | null>(null);
  const [enquiryQty, setEnquiryQty] = useState<number | undefined>(undefined);
  const [enquiryUnit, setEnquiryUnit] = useState<WeightUnit | undefined>(undefined);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminOk = await checkIsAdmin(nextUser.uid, nextUser.email);
        setIsAdmin(adminOk);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadPublicStorefrontData = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const [settingsRes, prodRes] = await Promise.all([
        fetchBusinessSettings(),
        fetchAvailableProducts(),
      ]);
      setSettings(settingsRes.settings);
      if (prodRes.fromDatabase) {
        setProducts(prodRes.products);
      } else {
        setProducts(STARTER_PRODUCTS);
      }
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadMarketData = useCallback(async (forceRefresh = false) => {
    setMarketLoading(true);
    setMarketError(null);
    try {
      const endpoint = forceRefresh ? '/api/market-price/refresh' : '/api/market-price';
      const [apiRes, storedDocs] = await Promise.all([
        fetch(endpoint, {
          method: forceRefresh ? 'POST' : 'GET',
          headers: { 'Content-Type': 'application/json' },
          body: forceRefresh ? JSON.stringify({ deep: false }) : undefined,
        }),
        fetchStoredMarketPrices().catch(() => []),
      ]);

      let apiPayload: MarketApiPayload = {};
      if (apiRes.ok) {
        apiPayload = (await apiRes.json()) as MarketApiPayload;
      } else {
        setMarketError(`Live market feed returned status ${apiRes.status}.`);
      }

      const apiRecords: AuctionRecord[] = (apiPayload.history || []).flatMap(
        (day) => day.records || []
      );
      const dbRecords: AuctionRecord[] = storedDocs.map((d) => ({
        auctionDateIso: d.auctionDateIso,
        auctionDateDisplay: d.auctionDateDisplay,
        auctioneer: d.auctioneer,
        lots: d.lots || 0,
        qtyArrivedKg: d.qtyArrivedKg || 0,
        qtySoldKg: d.qtySoldKg || 0,
        minPrice: d.minPrice,
        maxPrice: d.maxPrice,
        avgPrice: d.avgPrice,
        sourceType: d.sourceType,
        notes: d.notes,
      }));

      // Merge live backend records with Firestore stored/manual fallback records
      const deduped = new Map<string, AuctionRecord>();
      for (const rec of dbRecords) {
        deduped.set(`${rec.auctionDateIso}::${rec.auctioneer.toLowerCase()}`, rec);
      }
      for (const rec of apiRecords) {
        deduped.set(`${rec.auctionDateIso}::${rec.auctioneer.toLowerCase()}`, rec);
      }

      const aggregated = aggregateDailyMarketPrices(Array.from(deduped.values()));
      setMarketHistory(aggregated);

      if (apiPayload.meta?.sourceUrl) setSourceUrl(apiPayload.meta.sourceUrl);
      if (apiPayload.meta?.lastFetchedAt) setLastFetchedAt(apiPayload.meta.lastFetchedAt);
      setFreshnessWarning(apiPayload.meta?.freshnessWarning || null);
    } catch (err) {
      setMarketError(
        err instanceof Error
          ? `Unable to fetch live Spices Board prices: ${err.message}`
          : 'Unable to fetch live Spices Board prices.'
      );
    } finally {
      setMarketLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicStorefrontData();
    void loadMarketData(false);
  }, [loadPublicStorefrontData, loadMarketData]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openEnquiryForProduct = (
    product: Product,
    qty?: number,
    unit?: WeightUnit
  ) => {
    setEnquiryProduct(product);
    setEnquiryQty(qty);
    setEnquiryUnit(unit);
    setEnquiryOpen(true);
  };

  const switchToAdmin = () => {
    setActiveView('admin');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const switchToStorefront = () => {
    setActiveView('storefront');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#14241C]">
      <Navbar
        settings={settings}
        activeView={activeView}
        isAdminSignedIn={Boolean(user && isAdmin)}
        onNavigateSection={scrollToSection}
        onOpenAdmin={switchToAdmin}
        onBackToStorefront={switchToStorefront}
      />

      {activeView === 'admin' ? (
        <AdminDashboard
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          settings={settings}
          liveMarketHistory={marketHistory}
          onRefreshLiveMarket={() => loadMarketData(true)}
          onRefreshPublicData={loadPublicStorefrontData}
          onBackToStorefront={switchToStorefront}
        />
      ) : (
        <main className="flex-1">
          <HeroSection
            settings={settings}
            onExploreProducts={() => scrollToSection('products')}
            onCheckMarketPrice={() => scrollToSection('market-price')}
          />

          <MarketPriceSection
            history={marketHistory}
            loading={marketLoading}
            error={marketError}
            freshnessWarning={freshnessWarning}
            sourceUrl={sourceUrl}
            lastFetchedAt={lastFetchedAt}
            onRefresh={() => loadMarketData(true)}
          />

          <ProductCatalogueSection
            products={products}
            categories={settings.categories}
            loading={loadingProducts}
            onEnquireProduct={openEnquiryForProduct}
          />

          <AboutPlantationSection settings={settings} />

          <ContactAndFooter
            settings={settings}
            products={products}
            onNavigateSection={(id) => scrollToSection(id)}
          />
        </main>
      )}

      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        products={products.filter((p) => p.isAvailable)}
        settings={settings}
        initialProduct={enquiryProduct}
        initialQuantity={enquiryQty}
        initialUnit={enquiryUnit}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CardamomTradingApp />
    </ErrorBoundary>
  );
}
