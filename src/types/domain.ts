import type { WeightUnit } from '../utils/formatting';

export type EnquiryStatus =
  | 'New Enquiry'
  | 'Contacted'
  | 'Price Negotiation'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled';

export type OrderStatus =
  | 'Pending'
  | 'Price Negotiation'
  | 'Confirmed'
  | 'Dispatched'
  | 'Completed'
  | 'Cancelled';

export type StockChangeType =
  | 'harvest_add'
  | 'sale_deduct'
  | 'damage_adjust'
  | 'manual_set'
  | 'initial_seed';

export interface Product {
  id: string;
  name: string;
  imageUrl?: string;
  variety: string;
  grade: string;
  category: string;
  description: string;
  availableQuantity: number;
  unit: WeightUnit;
  minOrderQuantity: number;
  minStockThreshold: number;
  sellingPricePerKg: number;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryBatch {
  id: string;
  productId: string;
  lotCode: string;
  harvestDate?: string;
  quantityKg: number;
  warehouseLocation?: string;
  status: 'Active' | 'Depleted' | 'Reserved';
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerEnquiry {
  id: string;
  customerName: string;
  mobileNumber: string;
  email: string;
  location: string;
  productId?: string;
  productName: string;
  requiredQuantity: number;
  unit: WeightUnit;
  sellingPricePerKg: number;
  estimatedTotal: number;
  message?: string;
  status: EnquiryStatus;
  adminNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderRecord {
  id: string;
  enquiryId?: string;
  customerName: string;
  mobileNumber: string;
  email?: string;
  location: string;
  productId: string;
  productName: string;
  quantity: number;
  unit: WeightUnit;
  unitPricePerKg: number;
  totalAmount: number;
  status: OrderStatus;
  stockDeducted: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockHistoryEntry {
  id: string;
  productId: string;
  productName: string;
  changeType: StockChangeType;
  quantityDelta: number;
  previousQuantity: number;
  newQuantity: number;
  unit: WeightUnit;
  reason: string;
  performedByEmail?: string;
  createdAt?: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  logoUrl: string;
  contactNumber: string;
  whatsappNumber: string;
  email: string;
  plantationLocation: string;
  address: string;
  workingHours: string;
  mapsEmbedUrl: string;
  mapsDirectionsUrl: string;
  aboutTitle: string;
  aboutOverview: string;
  cultivationProcess: string;
  harvestingProcess: string;
  qualityCommitment: string;
  directSellingNote: string;
  aboutImageUrl: string;
  heroImageUrl: string;
  categories: string[];
  updatedAt?: string;
}

export interface MarketPriceDoc {
  id: string;
  auctionDateIso: string;
  auctionDateDisplay: string;
  auctioneer: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  lots?: number;
  qtyArrivedKg?: number;
  qtySoldKg?: number;
  sourceType: 'spices_board' | 'manual_fallback';
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}
