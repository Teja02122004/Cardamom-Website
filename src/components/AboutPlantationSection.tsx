import { useState } from 'react';
import type { BusinessSettings } from '../types/domain';
import { GENERATED_IMAGES } from '../data/defaults';

interface AboutPlantationSectionProps {
  settings: BusinessSettings;
}

const WHY_CHOOSE_ITEMS = [
  {
    num: '01',
    title: 'Direct Plantation Production',
    description:
      'Grown, harvested, and cured on our own agricultural land—removing intermediary markups and preserving full origin traceability.',
  },
  {
    num: '02',
    title: 'Quality-Assured Cardamom',
    description:
      'Every lot is mechanically sieved by pod size, tested for moisture balance, and cleaned before dispatch.',
  },
  {
    num: '03',
    title: 'Competitive Pricing',
    description:
      'Fair plantation-gate pricing benchmarked transparently alongside official Spices Board daily auction rates.',
  },
  {
    num: '04',
    title: 'Freshly Harvested Products',
    description:
      'Current-season harvests sealed promptly in moisture-barrier packaging to retain green colour and essential oil aroma.',
  },
  {
    num: '05',
    title: 'Bulk and Wholesale Orders',
    description:
      'Dedicated fulfillment for spice traders, retailers, hotels, and bulk buyers from 1 KG packs to metric tonne lots.',
  },
];

export function AboutPlantationSection({ settings }: AboutPlantationSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const aboutSrc = settings.aboutImageUrl || GENERATED_IMAGES.about;

  return (
    <section id="about" className="py-16 sm:py-24 bg-[#FAF8F3]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Two-column Plantation Story Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#E2DDD2] bg-[#EFECE4] min-h-[320px]">
            {!imgFailed ? (
              <img
                src={aboutSrc}
                alt="Freshly harvested green cardamom pods in a traditional woven bamboo basket"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-br from-[#113826] to-[#2E6647] text-[#FAF8F3] font-serif text-xl text-center">
                {settings.businessName} · Plantation Harvest
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide uppercase text-[#2E6647]">
                About Our Plantation · {settings.plantationLocation}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#113826]">
                {settings.aboutTitle}
              </h2>
              <p className="text-base text-[#354A3E] leading-relaxed">
                {settings.aboutOverview}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E2DDD2]">
              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-semibold text-[#113826]">
                  Cultivation Process
                </h3>
                <p className="text-sm text-[#4C5F54] leading-relaxed">
                  {settings.cultivationProcess}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-semibold text-[#113826]">
                  Harvesting &amp; Curing
                </h3>
                <p className="text-sm text-[#4C5F54] leading-relaxed">
                  {settings.harvestingProcess}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-semibold text-[#113826]">
                  Commitment to Quality
                </h3>
                <p className="text-sm text-[#4C5F54] leading-relaxed">
                  {settings.qualityCommitment}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-semibold text-[#113826]">
                  Direct-From-Farm Selling
                </h3>
                <p className="text-sm text-[#4C5F54] leading-relaxed">
                  {settings.directSellingNote}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us? */}
        <div className="pt-12 border-t border-[#E2DDD2] space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium tracking-wide uppercase text-[#2E6647]">
              Why Choose Us
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#113826]">
              Built for Retail Trust and Wholesale Reliability
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div
                key={item.num}
                className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-3"
              >
                <span className="font-mono text-xs font-semibold text-[#C88A1E]">
                  {item.num}.
                </span>
                <h3 className="font-serif text-base font-semibold text-[#113826]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#4C5F54] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
