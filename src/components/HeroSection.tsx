import { useState } from 'react';
import type { BusinessSettings } from '../types/domain';
import { GENERATED_IMAGES } from '../data/defaults';

interface HeroSectionProps {
  settings: BusinessSettings;
  onExploreProducts: () => void;
  onCheckMarketPrice: () => void;
}

export function HeroSection({
  settings,
  onExploreProducts,
  onCheckMarketPrice,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const heroSrc = settings.heroImageUrl || GENERATED_IMAGES.hero;

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#0D2B1D] text-[#FAF8F3]"
    >
      {/* Background Plantation Image with Fallback */}
      {!imgFailed ? (
        <img
          src={heroSrc}
          alt="Terraced green cardamom plantation in the highlands of India"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0D2B1D] via-[#1B4A33] to-[#2E6647]"
        />
      )}

      {/* Measured Scrim for Guaranteed WCAG AA Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0A2116]/90 via-[#0D2B1D]/72 to-[#0D2B1D]/35"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
        <div className="max-w-2xl space-y-6">
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E7C273]">
            {settings.plantationLocation} · Direct Plantation Harvest
          </p>

          <h1 className="font-serif font-semibold text-[#FAF8F3] leading-[1.1] tracking-tight text-[clamp(2.25rem,4.2vw,3.75rem)]">
            Premium Quality Cardamom Directly From Our Plantation
          </h1>

          <p className="text-base sm:text-lg text-[#E4ECE7] leading-relaxed max-w-xl">
            Naturally cultivated, carefully harvested, and delivered with quality and freshness.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreProducts}
              className="px-6 py-3.5 rounded-lg bg-[#C88A1E] text-[#111D16] font-semibold text-sm sm:text-base hover:bg-[#DA9B2B] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              Explore Our Products
            </button>

            <button
              type="button"
              onClick={onCheckMarketPrice}
              className="px-6 py-3.5 rounded-lg border border-[#FAF8F3]/45 bg-[#0D2B1D]/55 text-[#FAF8F3] font-medium text-sm sm:text-base hover:bg-[#FAF8F3]/15 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              Check Today&apos;s Market Price
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
