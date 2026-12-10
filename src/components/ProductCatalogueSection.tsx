import { useMemo, useState } from 'react';
import { Search, PackageCheck } from 'lucide-react';
import type { Product } from '../types/domain';
import { formatINR, type WeightUnit } from '../utils/formatting';
import { PriceCalculator } from './PriceCalculator';

interface ProductCatalogueSectionProps {
  products: Product[];
  categories: string[];
  loading: boolean;
  onEnquireProduct: (product: Product, qty?: number, unit?: WeightUnit) => void;
}

export function ProductCatalogueSection({
  products,
  categories,
  loading,
  onEnquireProduct,
}: ProductCatalogueSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [calcProductId, setCalcProductId] = useState<string | undefined>(undefined);

  // Only show products marked as available on the customer storefront
  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable),
    [products]
  );

  const allCategoryTabs = useMemo(() => {
    const set = new Set<string>(['All', ...categories]);
    for (const p of availableProducts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [categories, availableProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableProducts.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.grade.toLowerCase().includes(q) ||
        p.variety.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [availableProducts, selectedCategory, searchQuery]);

  return (
    <section id="products" className="py-16 sm:py-24 bg-[#FAF8F3]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium tracking-wide uppercase text-[#2E6647]">
              Direct Plantation Catalogue
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#113826]">
              Our Cardamom Products
            </h2>
            <p className="text-sm sm:text-base text-[#4C5F54]">
              Browse freshly graded cardamom lots currently available from our storehouse for retail, wholesale, and bulk trading.
            </p>
          </div>

          <div className="w-full lg:w-80">
            <label htmlFor="product-search" className="sr-only">
              Search cardamom products
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#4C5F54] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="product-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search grade, variety, or name…"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#D8D1C4] bg-white text-sm text-[#14241C] placeholder:text-[#78887F] focus:outline-none focus:border-[#113826]"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex flex-wrap items-center gap-2 border-b border-[#E2DDD2] pb-4"
        >
          {allCategoryTabs.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                selectedCategory === cat
                  ? 'bg-[#113826] text-[#FAF8F3]'
                  : 'bg-white border border-[#E2DDD2] text-[#354A3E] hover:bg-[#F3EFE6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[420px] rounded-xl bg-white border border-[#E2DDD2] animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E2DDD2] rounded-xl p-10 text-center space-y-3">
            <p className="font-serif text-xl font-semibold text-[#113826]">
              No matching available cardamom lots found
            </p>
            <p className="text-sm text-[#4C5F54]">
              Try clearing your search or selecting another category, or send us a custom wholesale requirement below.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg border border-[#113826] text-sm font-medium text-[#113826] hover:bg-[#F3EFE6]"
            >
              Show All Available Products
            </button>
          </div>
        ) : (
          <div
            data-testid="product-grid"
            className={`grid grid-cols-1 md:grid-cols-2 ${
              filteredProducts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            } gap-6`}
          >
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  {/* 4:3 Product Image with CSS Fallback */}
                  <div className="aspect-[4/3] w-full bg-[#EFECE4] overflow-hidden border-b border-[#EFECE4]">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-[#EFECE4] to-[#E2DDD2] text-[#113826] font-serif text-lg text-center">
                        {product.name}
                      </div>
                    )}
                  </div>

                  <div className="p-6 space-y-3">
                    {/* Zero-pill clean metadata */}
                    <div className="text-xs text-[#4C5F54] flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[#2E6647]">{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.grade}</span>
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#113826] leading-snug">
                      {product.name}
                    </h3>

                    <p className="text-sm text-[#4C5F54] leading-relaxed line-clamp-3">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#EFECE4] space-y-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#4C5F54]">Plantation Selling Price</p>
                      <p className="font-mono tabular-nums text-xl font-semibold text-[#113826]">
                        {formatINR(product.sellingPricePerKg)}
                        <span className="text-xs font-normal text-[#4C5F54]"> / KG</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#4C5F54]">Available Stock</p>
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#14241C]">
                        {product.availableQuantity.toLocaleString('en-IN')} {product.unit}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs text-[#4C5F54]">
                    <span>
                      Min Order: {product.minOrderQuantity} {product.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCalcProductId(product.id)}
                      className="text-[#2E6647] hover:underline font-medium"
                    >
                      Calculate Total
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnquireProduct(product, product.minOrderQuantity, product.unit)}
                    className="w-full py-3 px-4 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] transition-colors min-h-[44px]"
                  >
                    Enquire Now
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Interactive Price Calculator */}
        <PriceCalculator
          products={availableProducts}
          selectedProductId={calcProductId}
          onProceedToEnquiry={(prod, qty, unit) => onEnquireProduct(prod, qty, unit)}
        />

        {/* Available Stock Ledger (#available-stock) */}
        <div
          id="available-stock"
          className="bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <PackageCheck className="w-5 h-5 text-[#2E6647]" />
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#113826]">
                  Live Available Stock Summary
                </h3>
                <p className="text-xs text-[#4C5F54]">
                  Real-time estate inventory available for immediate dispatch or wholesale booking.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD2] text-xs text-[#4C5F54]">
                  <th className="py-3 pr-4 font-medium">Product &amp; Variety</th>
                  <th className="py-3 px-4 font-medium">Grade</th>
                  <th className="py-3 px-4 font-medium text-right">Available Stock</th>
                  <th className="py-3 px-4 font-medium text-right">Min Order</th>
                  <th className="py-3 px-4 font-medium text-right">Selling Price</th>
                  <th className="py-3 pl-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {availableProducts.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3.5 pr-4">
                      <div className="font-medium text-[#113826]">{item.name}</div>
                      <div className="text-xs text-[#4C5F54]">{item.variety}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#354A3E]">{item.grade}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#14241C]">
                      {item.availableQuantity.toLocaleString('en-IN')} {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4C5F54]">
                      {item.minOrderQuantity} {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#113826]">
                      {formatINR(item.sellingPricePerKg)} / KG
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => onEnquireProduct(item, item.minOrderQuantity, item.unit)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#113826] text-xs font-medium text-[#113826] hover:bg-[#113826] hover:text-[#FAF8F3] transition-colors whitespace-nowrap"
                      >
                        Enquire
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
