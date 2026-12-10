import type { WeightUnit } from './formatting';

export type StockAdjustmentMode = 'add' | 'deduct' | 'set';

export interface StockAdjustmentResult {
  nextQty: number;
  actualDelta: number;
  error?: string;
}

export function applyStockAdjustment(
  currentQty: number,
  amount: number,
  mode: StockAdjustmentMode
): StockAdjustmentResult {
  if (!Number.isFinite(currentQty) || currentQty < 0) {
    return { nextQty: Math.max(0, currentQty || 0), actualDelta: 0, error: 'Current quantity is invalid.' };
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return { nextQty: currentQty, actualDelta: 0, error: 'Adjustment quantity cannot be negative.' };
  }

  let nextQty = currentQty;
  if (mode === 'add') {
    if (amount === 0) {
      return { nextQty: currentQty, actualDelta: 0, error: 'Enter a quantity greater than zero to add.' };
    }
    nextQty = Math.round((currentQty + amount) * 1000) / 1000;
  } else if (mode === 'deduct') {
    if (amount === 0) {
      return { nextQty: currentQty, actualDelta: 0, error: 'Enter a quantity greater than zero to deduct.' };
    }
    nextQty = Math.round((currentQty - amount) * 1000) / 1000;
    if (nextQty < 0) {
      return {
        nextQty: currentQty,
        actualDelta: 0,
        error: `Cannot deduct ${amount} when only ${currentQty} is available in stock.`,
      };
    }
  } else {
    nextQty = Math.round(amount * 1000) / 1000;
  }

  const actualDelta = Math.round((nextQty - currentQty) * 1000) / 1000;
  return { nextQty, actualDelta };
}

export function isLowStock(availableQty: number, minThreshold: number): boolean {
  if (!Number.isFinite(availableQty) || !Number.isFinite(minThreshold)) return false;
  return availableQty <= minThreshold;
}

export interface EnquiryFormInput {
  customerName: string;
  mobileNumber: string;
  email: string;
  location: string;
  productName: string;
  requiredQuantity: number;
  unit: WeightUnit;
  message?: string;
}

export function validateEnquiryInput(input: EnquiryFormInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.customerName || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  }

  const digits = (input.mobileNumber || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errors.mobileNumber = 'Please enter a valid 10 to 15 digit mobile number.';
  }

  const emailTrimmed = (input.email || '').trim();
  if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.location || input.location.trim().length < 2) {
    errors.location = 'Please enter your city or delivery location.';
  }

  if (!input.productName || input.productName.trim().length < 2) {
    errors.productName = 'Please select a cardamom product.';
  }

  if (!Number.isFinite(input.requiredQuantity) || input.requiredQuantity <= 0) {
    errors.requiredQuantity = 'Please enter a positive quantity.';
  }

  if (input.message && input.message.length > 1500) {
    errors.message = 'Message must be 1500 characters or fewer.';
  }

  return errors;
}
