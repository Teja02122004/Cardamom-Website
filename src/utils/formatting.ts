export type WeightUnit = 'KG' | 'G' | 'Quintals' | 'Metric Tonnes';

export function formatINR(amount: number, decimals = 0): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

const MONTHS: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

export function parseSpicesBoardDate(raw: string): { iso: string; display: string } | null {
  const cleaned = raw.trim();
  // Format 1: DD-Mon-YYYY (e.g. 10-Dec-2026)
  const monMatch = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(cleaned);
  if (monMatch) {
    const day = monMatch[1].padStart(2, '0');
    const month = MONTHS[monMatch[2].toLowerCase()];
    const year = monMatch[3];
    if (!month) return null;
    return {
      iso: `${year}-${month}-${day}`,
      display: `${day}/${month}/${year}`,
    };
  }
  // Format 2: DD/MM/YYYY or DD-MM-YYYY
  const numMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(cleaned);
  if (numMatch) {
    const day = numMatch[1].padStart(2, '0');
    const month = numMatch[2].padStart(2, '0');
    const year = numMatch[3];
    return {
      iso: `${year}-${month}-${day}`,
      display: `${day}/${month}/${year}`,
    };
  }
  // Format 3: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
  if (isoMatch) {
    return {
      iso: cleaned,
      display: `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`,
    };
  }
  return null;
}

export function formatIndianDate(input: string | Date): string {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return '—';
    const d = String(input.getDate()).padStart(2, '0');
    const m = String(input.getMonth() + 1).padStart(2, '0');
    const y = input.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const parsed = parseSpicesBoardDate(input);
  if (parsed) return parsed.display;
  const dt = new Date(input);
  if (!Number.isNaN(dt.getTime())) {
    return formatIndianDate(dt);
  }
  return input || '—';
}

export function convertToKg(quantity: number, unit: WeightUnit): number {
  if (!Number.isFinite(quantity) || quantity < 0) return 0;
  switch (unit) {
    case 'KG':
      return quantity;
    case 'G':
      return quantity / 1000;
    case 'Quintals':
      return quantity * 100;
    case 'Metric Tonnes':
      return quantity * 1000;
    default:
      return quantity;
  }
}

export function convertFromKg(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg) || kg < 0) return 0;
  switch (unit) {
    case 'KG':
      return kg;
    case 'G':
      return kg * 1000;
    case 'Quintals':
      return kg / 100;
    case 'Metric Tonnes':
      return kg / 1000;
    default:
      return kg;
  }
}

export function calculateOrderTotal(quantity: number, unit: WeightUnit, pricePerKg: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(pricePerKg) || quantity <= 0 || pricePerKg < 0) {
    return 0;
  }
  const kg = convertToKg(quantity, unit);
  return Math.round(kg * pricePerKg * 100) / 100;
}

export function sanitizeWhatsAppDigits(rawPhone: string): string {
  return rawPhone.replace(/\D/g, '');
}

export interface WhatsAppEnquiryParams {
  businessName: string;
  customerName: string;
  productName: string;
  quantity: number;
  unit: WeightUnit;
  pricePerKg: number;
  estimatedTotal: number;
  location?: string;
}

export function buildWhatsAppUrl(phone: string, params: WhatsAppEnquiryParams): string | null {
  const digits = sanitizeWhatsAppDigits(phone);
  if (digits.length < 7) return null;

  const lines = [
    `Hello ${params.businessName || 'Plantation Team'},`,
    `I would like to enquire about purchasing cardamom:`,
    `• Customer Name: ${params.customerName || 'Buyer'}`,
    ...(params.location ? [`• Location: ${params.location}`] : []),
    `• Product: ${params.productName}`,
    `• Required Quantity: ${params.quantity} ${params.unit}`,
    `• Listed Price: ${formatINR(params.pricePerKg)} / KG`,
    `• Estimated Total: ${formatINR(params.estimatedTotal)}`,
    `Please confirm availability and final pricing.`,
  ];
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
