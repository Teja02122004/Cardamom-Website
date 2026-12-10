import type { BusinessSettings, Product } from '../types/domain';

export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_cardamom_plantation_1796909230710.jpg',
  about: '/src/assets/images/about_plantation_harvest_1796909231192.jpg',
  bold8mm: '/src/assets/images/product_bold_8mm_1796909230519.jpg',
  green7mm: '/src/assets/images/product_green_7mm_1796909233027.jpg',
  bulkJute: '/src/assets/images/product_bulk_jute_1796909232193.jpg',
  seedsPowder: '/src/assets/images/product_seeds_powder_1796909232073.jpg',
} as const;

export const DEFAULT_CATEGORIES: string[] = [
  'Premium Quality Cardamom',
  'Regular Quality Cardamom',
  'Bulk Cardamom Orders',
  'Wholesale Enquiries',
];

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'Cardamom Plantation & Trading',
  tagline: 'Direct-from-plantation Indian green cardamom cultivation and bulk spice trading',
  logoUrl: '',
  contactNumber: '',
  whatsappNumber: '',
  email: '',
  plantationLocation: 'Idukki District, Kerala, India',
  address: 'Update your plantation and trading office address in Admin Dashboard > Website Settings.',
  workingHours: 'Monday to Saturday, 9:00 AM - 6:00 PM IST',
  mapsEmbedUrl: 'https://maps.google.com/maps?q=Idukki,Kerala,India&t=&z=10&ie=UTF8&iwloc=&output=embed',
  mapsDirectionsUrl: 'https://maps.google.com/?q=Idukki,Kerala,India',
  aboutTitle: 'Cultivated Under Forest Canopy, Graded at Source',
  aboutOverview:
    'We own and manage our cardamom agricultural estate, overseeing every stage from shade-grown cultivation to drying, grading, and direct dispatch. Selling directly to households, retailers, and wholesale buyers keeps pricing transparent and preserves fresh harvest aroma.',
  cultivationProcess:
    'Our cardamom plants grow beneath natural forest canopy in mineral-rich highland soil, cared for with organic mulching, careful irrigation, and regular field monitoring.',
  harvestingProcess:
    'Ripe pods are hand-picked across selective harvest rounds, washed in clean water, and cured in controlled drying rooms to retain bright green colour and essential oil richness.',
  qualityCommitment:
    'Each harvest batch is sieved by pod size, checked for moisture levels, and cleaned of stems and splits before packaging.',
  directSellingNote:
    'Orders from 1 KG retail packs to multi-quintal wholesale consignments are supplied directly from our estate storehouse.',
  aboutImageUrl: GENERATED_IMAGES.about,
  heroImageUrl: GENERATED_IMAGES.hero,
  categories: DEFAULT_CATEGORIES,
};

export const STARTER_PRODUCTS: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'starter-premium-green-8mm',
    name: 'Premium Green Cardamom (8mm+ Extra Bold)',
    imageUrl: GENERATED_IMAGES.bold8mm,
    variety: 'Small Green Cardamom',
    grade: '8mm+ Extra Bold',
    category: 'Premium Quality Cardamom',
    description:
      'Hand-selected extra-bold 8mm+ green pods with deep natural colour and high volatile oil content. Suited for export, retail packs, and specialty kitchens.',
    availableQuantity: 250,
    unit: 'KG',
    minOrderQuantity: 1,
    minStockThreshold: 40,
    sellingPricePerKg: 3000,
    isAvailable: true,
  },
  {
    id: 'starter-regular-green-7mm',
    name: 'Aromatic Green Cardamom (7mm-8mm Bold)',
    imageUrl: GENERATED_IMAGES.green7mm,
    variety: 'Small Green Cardamom',
    grade: '7mm-8mm Bold',
    category: 'Regular Quality Cardamom',
    description:
      'Uniform 7mm-8mm green cardamom pods cured for consistent aroma and weight. Ideal for confectionery makers, tea blenders, hotels, and grocery retailers.',
    availableQuantity: 420,
    unit: 'KG',
    minOrderQuantity: 5,
    minStockThreshold: 60,
    sellingPricePerKg: 2750,
    isAvailable: true,
  },
  {
    id: 'starter-bulk-wholesale-sack',
    name: 'Wholesale Estate Bulk Lot (6.5mm-7.5mm)',
    imageUrl: GENERATED_IMAGES.bulkJute,
    variety: 'Small Green Cardamom',
    grade: '6.5mm-7.5mm Bulk Grade',
    category: 'Bulk Cardamom Orders',
    description:
      'Moisture-checked estate lots packed in moisture-lined 25 KG and 50 KG wholesale sacks for spice traders, processors, and bulk buyers.',
    availableQuantity: 18,
    unit: 'Quintals',
    minOrderQuantity: 1,
    minStockThreshold: 3,
    sellingPricePerKg: 2580,
    isAvailable: true,
  },
  {
    id: 'starter-cardamom-seeds',
    name: 'Decorticated Cardamom Seeds',
    imageUrl: GENERATED_IMAGES.seedsPowder,
    variety: 'Small Cardamom Seeds',
    grade: 'Clean Husk-Free Seeds',
    category: 'Wholesale Enquiries',
    description:
      'Freshly hulled aromatic cardamom seeds ready for spice grinding, bakery mixes, and beverage production.',
    availableQuantity: 85,
    unit: 'KG',
    minOrderQuantity: 5,
    minStockThreshold: 20,
    sellingPricePerKg: 3250,
    isAvailable: true,
  },
];
