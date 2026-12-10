import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  BusinessSettings,
  CustomerEnquiry,
  EnquiryStatus,
  InventoryBatch,
  MarketPriceDoc,
  OrderRecord,
  OrderStatus,
  Product,
  StockChangeType,
  StockHistoryEntry,
} from '../types/domain';
import { DEFAULT_BUSINESS_SETTINGS, STARTER_PRODUCTS } from '../data/defaults';
import type { AuctionRecord } from '../utils/marketMath';

function toIsoString(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return undefined;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function newSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

// --- Admin Authorization Check ---
export async function checkIsAdmin(uid: string, email: string | null): Promise<boolean> {
  if (!uid) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (err) {
    // Permission denied simply means user is not an admin
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return false;
    }
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// --- Business Settings ---
export async function fetchBusinessSettings(): Promise<{
  settings: BusinessSettings;
  existsInDb: boolean;
}> {
  const path = 'businessSettings/main';
  try {
    const snap = await getDoc(doc(db, 'businessSettings', 'main'));
    if (!snap.exists()) {
      return { settings: DEFAULT_BUSINESS_SETTINGS, existsInDb: false };
    }
    const data = snap.data();
    return {
      settings: {
        ...DEFAULT_BUSINESS_SETTINGS,
        ...data,
        categories:
          Array.isArray(data.categories) && data.categories.length > 0
            ? data.categories
            : DEFAULT_BUSINESS_SETTINGS.categories,
        updatedAt: toIsoString(data.updatedAt),
      } as BusinessSettings,
      existsInDb: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  const path = 'businessSettings/main';
  try {
    const payload = {
      businessName: clampStr(settings.businessName, 120) || DEFAULT_BUSINESS_SETTINGS.businessName,
      tagline: clampStr(settings.tagline, 200),
      logoUrl: clampStr(settings.logoUrl, 500),
      contactNumber: clampStr(settings.contactNumber, 30),
      whatsappNumber: clampStr(settings.whatsappNumber, 30),
      email: clampStr(settings.email, 160),
      plantationLocation: clampStr(settings.plantationLocation, 240),
      address: clampStr(settings.address, 400),
      workingHours: clampStr(settings.workingHours, 160),
      mapsEmbedUrl: clampStr(settings.mapsEmbedUrl, 500),
      mapsDirectionsUrl: clampStr(settings.mapsDirectionsUrl, 500),
      aboutTitle: clampStr(settings.aboutTitle, 160),
      aboutOverview: clampStr(settings.aboutOverview, 2000),
      cultivationProcess: clampStr(settings.cultivationProcess, 1500),
      harvestingProcess: clampStr(settings.harvestingProcess, 1500),
      qualityCommitment: clampStr(settings.qualityCommitment, 1500),
      directSellingNote: clampStr(settings.directSellingNote, 1500),
      aboutImageUrl: clampStr(settings.aboutImageUrl, 500),
      heroImageUrl: clampStr(settings.heroImageUrl, 500),
      categories: (settings.categories || [])
        .map((c) => clampStr(c, 80))
        .filter(Boolean)
        .slice(0, 20),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'businessSettings', 'main'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Products & Stock ---
export async function fetchAvailableProducts(): Promise<{
  products: Product[];
  fromDatabase: boolean;
}> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), where('isAvailable', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return {
        products: [],
        fromDatabase: false,
      };
    }
    const items: Product[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name,
        imageUrl: data.imageUrl || '',
        variety: data.variety,
        grade: data.grade,
        category: data.category,
        description: data.description,
        availableQuantity: Number(data.availableQuantity ?? 0),
        unit: data.unit,
        minOrderQuantity: Number(data.minOrderQuantity ?? 1),
        minStockThreshold: Number(data.minStockThreshold ?? 20),
        sellingPricePerKg: Number(data.sellingPricePerKg ?? 0),
        isAvailable: Boolean(data.isAvailable),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    return { products: items, fromDatabase: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name,
        imageUrl: data.imageUrl || '',
        variety: data.variety,
        grade: data.grade,
        category: data.category,
        description: data.description,
        availableQuantity: Number(data.availableQuantity ?? 0),
        unit: data.unit,
        minOrderQuantity: Number(data.minOrderQuantity ?? 1),
        minStockThreshold: Number(data.minStockThreshold ?? 20),
        sellingPricePerKg: Number(data.sellingPricePerKg ?? 0),
        isAvailable: Boolean(data.isAvailable),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedStarterCatalogInDb(): Promise<void> {
  const userEmail = auth.currentUser?.email || 'admin';
  for (const item of STARTER_PRODUCTS) {
    const prodRef = doc(db, 'products', item.id);
    const histRef = doc(db, 'stockHistory', newSafeId('hist'));
    const path = `products/${item.id}`;
    try {
      const existing = await getDoc(prodRef);
      if (existing.exists()) continue;

      await setDoc(prodRef, {
        name: clampStr(item.name, 140),
        imageUrl: clampStr(item.imageUrl, 500),
        variety: clampStr(item.variety, 100),
        grade: clampStr(item.grade, 100),
        category: clampStr(item.category, 80),
        description: clampStr(item.description, 2000),
        availableQuantity: item.availableQuantity,
        unit: item.unit,
        minOrderQuantity: item.minOrderQuantity,
        minStockThreshold: item.minStockThreshold,
        sellingPricePerKg: item.sellingPricePerKg,
        isAvailable: item.isAvailable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(histRef, {
        productId: item.id,
        productName: clampStr(item.name, 160),
        changeType: 'initial_seed' as StockChangeType,
        quantityDelta: item.availableQuantity,
        previousQuantity: 0,
        newQuantity: item.availableQuantity,
        unit: item.unit,
        reason: 'Initial plantation catalog setup',
        performedByEmail: clampStr(userEmail, 160),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

export async function createProduct(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = newSafeId('prod');
  const path = `products/${id}`;
  const userEmail = auth.currentUser?.email || 'admin';
  try {
    await setDoc(doc(db, 'products', id), {
      name: clampStr(input.name, 140),
      imageUrl: clampStr(input.imageUrl, 500),
      variety: clampStr(input.variety, 100),
      grade: clampStr(input.grade, 100),
      category: clampStr(input.category, 80),
      description: clampStr(input.description, 2000),
      availableQuantity: Math.max(0, Number(input.availableQuantity) || 0),
      unit: input.unit,
      minOrderQuantity: Math.max(0.1, Number(input.minOrderQuantity) || 1),
      minStockThreshold: Math.max(0, Number(input.minStockThreshold) || 0),
      sellingPricePerKg: Math.max(0, Number(input.sellingPricePerKg) || 0),
      isAvailable: Boolean(input.isAvailable),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const histId = newSafeId('hist');
    await setDoc(doc(db, 'stockHistory', histId), {
      productId: id,
      productName: clampStr(input.name, 160),
      changeType: 'initial_seed' as StockChangeType,
      quantityDelta: Math.max(0, Number(input.availableQuantity) || 0),
      previousQuantity: 0,
      newQuantity: Math.max(0, Number(input.availableQuantity) || 0),
      unit: input.unit,
      reason: 'Product created with opening stock',
      performedByEmail: clampStr(userEmail, 160),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProductDetails(
  productId: string,
  updates: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = clampStr(updates.name, 140);
    if (updates.imageUrl !== undefined) clean.imageUrl = clampStr(updates.imageUrl, 500);
    if (updates.variety !== undefined) clean.variety = clampStr(updates.variety, 100);
    if (updates.grade !== undefined) clean.grade = clampStr(updates.grade, 100);
    if (updates.category !== undefined) clean.category = clampStr(updates.category, 80);
    if (updates.description !== undefined) clean.description = clampStr(updates.description, 2000);
    if (updates.unit !== undefined) clean.unit = updates.unit;
    if (updates.minOrderQuantity !== undefined)
      clean.minOrderQuantity = Math.max(0.1, Number(updates.minOrderQuantity));
    if (updates.minStockThreshold !== undefined)
      clean.minStockThreshold = Math.max(0, Number(updates.minStockThreshold));
    if (updates.sellingPricePerKg !== undefined)
      clean.sellingPricePerKg = Math.max(0, Number(updates.sellingPricePerKg));
    if (updates.isAvailable !== undefined) clean.isAvailable = Boolean(updates.isAvailable);
    if (updates.availableQuantity !== undefined)
      clean.availableQuantity = Math.max(0, Number(updates.availableQuantity));

    await updateDoc(doc(db, 'products', productId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adjustProductStockTransaction(params: {
  productId: string;
  mode: 'add' | 'deduct' | 'set';
  amount: number;
  changeType: StockChangeType;
  reason: string;
}): Promise<{ previousQty: number; newQty: number }> {
  const path = `products/${params.productId}`;
  const userEmail = auth.currentUser?.email || 'admin';
  const histId = newSafeId('hist');

  try {
    return await runTransaction(db, async (tx) => {
      const prodRef = doc(db, 'products', params.productId);
      const snap = await tx.get(prodRef);
      if (!snap.exists()) {
        throw new Error('Product does not exist.');
      }
      const data = snap.data();
      const previousQty = Number(data.availableQuantity ?? 0);
      let newQty = previousQty;

      if (params.mode === 'add') {
        newQty = Math.round((previousQty + params.amount) * 1000) / 1000;
      } else if (params.mode === 'deduct') {
        newQty = Math.round((previousQty - params.amount) * 1000) / 1000;
      } else {
        newQty = Math.round(params.amount * 1000) / 1000;
      }

      if (newQty < 0) {
        throw new Error(
          `Insufficient stock: cannot deduct ${params.amount} from ${previousQty} ${data.unit}.`
        );
      }

      const delta = Math.round((newQty - previousQty) * 1000) / 1000;

      tx.update(prodRef, {
        availableQuantity: newQty,
        isAvailable: newQty === 0 ? false : Boolean(data.isAvailable),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'stockHistory', histId), {
        productId: params.productId,
        productName: clampStr(data.name, 160),
        changeType: params.changeType,
        quantityDelta: delta,
        previousQuantity: previousQty,
        newQuantity: newQty,
        unit: data.unit,
        reason: clampStr(params.reason, 300) || 'Stock adjustment',
        performedByEmail: clampStr(userEmail, 160),
        createdAt: serverTimestamp(),
      });

      return { previousQty, newQty };
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Insufficient stock')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchStockHistory(): Promise<StockHistoryEntry[]> {
  const path = 'stockHistory';
  try {
    const q = query(collection(db, 'stockHistory'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: data.productId,
        productName: data.productName,
        changeType: data.changeType,
        quantityDelta: Number(data.quantityDelta ?? 0),
        previousQuantity: Number(data.previousQuantity ?? 0),
        newQuantity: Number(data.newQuantity ?? 0),
        unit: data.unit,
        reason: data.reason,
        performedByEmail: data.performedByEmail,
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// --- Inventory Harvest Batches ---
export async function fetchInventoryBatches(): Promise<InventoryBatch[]> {
  const path = 'inventory';
  try {
    const q = query(collection(db, 'inventory'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: data.productId,
        lotCode: data.lotCode,
        harvestDate: data.harvestDate || '',
        quantityKg: Number(data.quantityKg ?? 0),
        warehouseLocation: data.warehouseLocation || '',
        status: data.status,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createInventoryBatch(
  input: Omit<InventoryBatch, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = newSafeId('lot');
  const path = `inventory/${id}`;
  try {
    await setDoc(doc(db, 'inventory', id), {
      productId: input.productId,
      lotCode: clampStr(input.lotCode, 64),
      harvestDate: clampStr(input.harvestDate, 32),
      quantityKg: Math.max(0, Number(input.quantityKg) || 0),
      warehouseLocation: clampStr(input.warehouseLocation, 160),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- Customer Enquiries ---
export async function submitCustomerEnquiry(
  input: Omit<CustomerEnquiry, 'id' | 'status' | 'adminNotes' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = newSafeId('enq');
  const path = `customerEnquiries/${id}`;
  try {
    await setDoc(doc(db, 'customerEnquiries', id), {
      customerName: clampStr(input.customerName, 120),
      mobileNumber: clampStr(input.mobileNumber, 20),
      email: clampStr(input.email, 160),
      location: clampStr(input.location, 160),
      productId: clampStr(input.productId, 128),
      productName: clampStr(input.productName, 160),
      requiredQuantity: Math.max(0.01, Number(input.requiredQuantity) || 1),
      unit: input.unit,
      sellingPricePerKg: Math.max(0, Number(input.sellingPricePerKg) || 0),
      estimatedTotal: Math.max(0, Number(input.estimatedTotal) || 0),
      message: clampStr(input.message, 1500),
      status: 'New Enquiry' as EnquiryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchCustomerEnquiries(): Promise<CustomerEnquiry[]> {
  const path = 'customerEnquiries';
  try {
    const q = query(collection(db, 'customerEnquiries'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        customerName: data.customerName,
        mobileNumber: data.mobileNumber,
        email: data.email,
        location: data.location,
        productId: data.productId || '',
        productName: data.productName,
        requiredQuantity: Number(data.requiredQuantity ?? 0),
        unit: data.unit,
        sellingPricePerKg: Number(data.sellingPricePerKg ?? 0),
        estimatedTotal: Number(data.estimatedTotal ?? 0),
        message: data.message || '',
        status: data.status,
        adminNotes: data.adminNotes || '',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus,
  adminNotes: string
): Promise<void> {
  const path = `customerEnquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'customerEnquiries', enquiryId), {
      status,
      adminNotes: clampStr(adminNotes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Orders ---
export async function fetchOrders(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        enquiryId: data.enquiryId || '',
        customerName: data.customerName,
        mobileNumber: data.mobileNumber,
        email: data.email || '',
        location: data.location,
        productId: data.productId,
        productName: data.productName,
        quantity: Number(data.quantity ?? 0),
        unit: data.unit,
        unitPricePerKg: Number(data.unitPricePerKg ?? 0),
        totalAmount: Number(data.totalAmount ?? 0),
        status: data.status,
        stockDeducted: Boolean(data.stockDeducted),
        notes: data.notes || '',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createOrderFromEnquiry(
  input: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>,
  deductStockNow: boolean
): Promise<string> {
  const orderId = newSafeId('ord');
  const path = `orders/${orderId}`;
  try {
    if (deductStockNow) {
      await adjustProductStockTransaction({
        productId: input.productId,
        mode: 'deduct',
        amount: input.quantity,
        changeType: 'sale_deduct',
        reason: `Order ${orderId} confirmed for ${input.customerName}`,
      });
    }

    await setDoc(doc(db, 'orders', orderId), {
      enquiryId: clampStr(input.enquiryId, 128),
      customerName: clampStr(input.customerName, 120),
      mobileNumber: clampStr(input.mobileNumber, 20),
      email: clampStr(input.email, 160),
      location: clampStr(input.location, 160),
      productId: input.productId,
      productName: clampStr(input.productName, 160),
      quantity: Math.max(0.01, Number(input.quantity) || 1),
      unit: input.unit,
      unitPricePerKg: Math.max(0, Number(input.unitPricePerKg) || 0),
      totalAmount: Math.max(0, Number(input.totalAmount) || 0),
      status: input.status,
      stockDeducted: deductStockNow,
      notes: clampStr(input.notes, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return orderId;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Insufficient stock')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  notes: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      notes: clampStr(notes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Market Prices (Firestore Archive + Manual Fallback) ---
export async function fetchStoredMarketPrices(): Promise<MarketPriceDoc[]> {
  const path = 'marketPrices';
  try {
    const q = query(collection(db, 'marketPrices'), orderBy('auctionDateIso', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        auctionDateIso: data.auctionDateIso,
        auctionDateDisplay: data.auctionDateDisplay,
        auctioneer: data.auctioneer,
        minPrice: Number(data.minPrice ?? 0),
        maxPrice: Number(data.maxPrice ?? 0),
        avgPrice: Number(data.avgPrice ?? 0),
        lots: data.lots !== undefined ? Number(data.lots) : undefined,
        qtyArrivedKg: data.qtyArrivedKg !== undefined ? Number(data.qtyArrivedKg) : undefined,
        qtySoldKg: data.qtySoldKg !== undefined ? Number(data.qtySoldKg) : undefined,
        sourceType: data.sourceType,
        notes: data.notes || '',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveMarketPriceEntry(
  record: AuctionRecord & { notes?: string }
): Promise<string> {
  const slug = record.auctioneer
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const id = `${record.auctionDateIso}-${slug || 'auction'}`;
  const path = `marketPrices/${id}`;
  try {
    const existing = await getDoc(doc(db, 'marketPrices', id));
    const baseData = {
      auctionDateIso: record.auctionDateIso,
      auctionDateDisplay: record.auctionDateDisplay,
      auctioneer: clampStr(record.auctioneer, 200),
      minPrice: Math.max(0, Number(record.minPrice) || 0),
      maxPrice: Math.max(0, Number(record.maxPrice) || 0),
      avgPrice: Math.max(0, Number(record.avgPrice) || 0),
      lots: Math.max(0, Number(record.lots) || 0),
      qtyArrivedKg: Math.max(0, Number(record.qtyArrivedKg) || 0),
      qtySoldKg: Math.max(0, Number(record.qtySoldKg) || 0),
      sourceType: record.sourceType,
      notes: clampStr(record.notes, 300),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(doc(db, 'marketPrices', id), baseData);
    } else {
      await setDoc(doc(db, 'marketPrices', id), {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
