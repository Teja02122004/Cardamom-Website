import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import type { BusinessSettings, Product } from '../types/domain';
import {
  buildWhatsAppUrl,
  calculateOrderTotal,
  formatINR,
  type WeightUnit,
} from '../utils/formatting';
import { validateEnquiryInput } from '../utils/inventoryLogic';
import { submitCustomerEnquiry } from '../lib/firestoreService';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  settings: BusinessSettings;
  initialProduct?: Product | null;
  initialQuantity?: number;
  initialUnit?: WeightUnit;
}

const UNITS: WeightUnit[] = ['KG', 'G', 'Quintals', 'Metric Tonnes'];

export function EnquiryModal({
  isOpen,
  onClose,
  products,
  settings,
  initialProduct,
  initialQuantity,
  initialUnit,
}: EnquiryModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unit, setUnit] = useState<WeightUnit>('KG');
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    customerName: string;
    productName: string;
    quantity: number;
    unit: WeightUnit;
    pricePerKg: number;
    estimatedTotal: number;
    location: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSubmittedRecord(null);
    setSubmitError(null);
    setErrors({});
    const target = initialProduct || products[0];
    if (target) {
      setSelectedProductId(target.id);
      setQuantity(String(initialQuantity ?? target.minOrderQuantity ?? 10));
      setUnit(initialUnit ?? target.unit ?? 'KG');
    }
  }, [isOpen, initialProduct, initialQuantity, initialUnit, products]);

  if (!isOpen) return null;

  const activeProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const parsedQty = Number.parseFloat(quantity);
  const validQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const pricePerKg = activeProduct ? activeProduct.sellingPricePerKg : 0;
  const estimatedTotal = calculateOrderTotal(validQty, unit, pricePerKg);

  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, {
    businessName: settings.businessName,
    customerName: submittedRecord?.customerName || customerName.trim() || 'Buyer',
    productName: submittedRecord?.productName || activeProduct?.name || 'Cardamom',
    quantity: submittedRecord?.quantity || validQty || 1,
    unit: submittedRecord?.unit || unit,
    pricePerKg: submittedRecord?.pricePerKg ?? pricePerKg,
    estimatedTotal: submittedRecord?.estimatedTotal ?? estimatedTotal,
    location: submittedRecord?.location || location.trim(),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const productName = activeProduct?.name || '';
    const validation = validateEnquiryInput({
      customerName,
      mobileNumber,
      email,
      location,
      productName,
      requiredQuantity: validQty,
      unit,
      message,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const id = await submitCustomerEnquiry({
        customerName: customerName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        location: location.trim(),
        productId: activeProduct?.id || '',
        productName,
        requiredQuantity: validQty,
        unit,
        sellingPricePerKg: pricePerKg,
        estimatedTotal,
        message: message.trim(),
      });

      setSubmittedRecord({
        id,
        customerName: customerName.trim(),
        productName,
        quantity: validQty,
        unit,
        pricePerKg,
        estimatedTotal,
        location: location.trim(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit enquiry.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
      className="fixed inset-0 z-50 bg-[#0A2116]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-[#E2DDD2] rounded-xl max-w-2xl w-full p-6 sm:p-8 space-y-6 my-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EFECE4] pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[#2E6647]">
              Direct Plantation Enquiry
            </p>
            <h2
              id="enquiry-modal-title"
              className="font-serif text-2xl font-semibold text-[#113826]"
            >
              {submittedRecord ? 'Enquiry Submitted Successfully' : 'Submit Purchase Enquiry'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close enquiry dialog"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4C5F54] hover:bg-[#F3EFE6] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedRecord ? (
          <div className="space-y-6">
            <div className="p-5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold">
                  Thank you, {submittedRecord.customerName}. Your purchase enquiry has been recorded.
                </p>
                <p>
                  Reference ID: <span className="font-mono font-semibold">{submittedRecord.id}</span>
                </p>
                <p>
                  {submittedRecord.productName} · {submittedRecord.quantity} {submittedRecord.unit} · Estimated {formatINR(submittedRecord.estimatedTotal)}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532D] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  Continue on WhatsApp With Pre-Filled Order Details
                </a>
              ) : (
                <p className="text-xs text-[#4C5F54] bg-[#F3EFE6] p-3 rounded-lg border border-[#E2DDD2]">
                  WhatsApp instant chat will activate here once the plantation administrator configures the business WhatsApp number in Website Settings.
                </p>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full px-5 py-2.5 rounded-lg border border-[#D8D1C4] text-sm font-medium text-[#14241C] hover:bg-[#FAF8F3] min-h-[44px]"
              >
                Return to Products
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {submitError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="enq-name" className="block text-xs font-medium text-[#354A3E]">
                  Customer Name *
                </label>
                <input
                  id="enq-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name or company name"
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                />
                {errors.customerName && (
                  <p className="text-xs text-[#991B1B]">{errors.customerName}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="enq-phone" className="block text-xs font-medium text-[#354A3E]">
                  Mobile Number *
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono focus:outline-none focus:border-[#113826]"
                />
                {errors.mobileNumber && (
                  <p className="text-xs text-[#991B1B]">{errors.mobileNumber}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="enq-email" className="block text-xs font-medium text-[#354A3E]">
                  Email Address *
                </label>
                <input
                  id="enq-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="buyer@example.com"
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                />
                {errors.email && (
                  <p className="text-xs text-[#991B1B]">{errors.email}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="enq-location" className="block text-xs font-medium text-[#354A3E]">
                  Location / City *
                </label>
                <input
                  id="enq-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, State"
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                />
                {errors.location && (
                  <p className="text-xs text-[#991B1B]">{errors.location}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6 space-y-1">
                <label htmlFor="enq-product" className="block text-xs font-medium text-[#354A3E]">
                  Product Required *
                </label>
                <select
                  id="enq-product"
                  value={activeProduct?.id || ''}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatINR(p.sellingPricePerKg)}/KG)
                    </option>
                  ))}
                </select>
                {errors.productName && (
                  <p className="text-xs text-[#991B1B]">{errors.productName}</p>
                )}
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="enq-qty" className="block text-xs font-medium text-[#354A3E]">
                  Required Quantity *
                </label>
                <input
                  id="enq-qty"
                  type="number"
                  min="0.1"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums focus:outline-none focus:border-[#113826]"
                />
                {errors.requiredQuantity && (
                  <p className="text-xs text-[#991B1B]">{errors.requiredQuantity}</p>
                )}
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="enq-unit" className="block text-xs font-medium text-[#354A3E]">
                  Unit
                </label>
                <select
                  id="enq-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as WeightUnit)}
                  className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Estimated Quote Preview */}
            <div className="p-4 rounded-lg bg-[#F3EFE6] border border-[#E2DDD2] flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-[#4C5F54]">
                Estimated Total ({formatINR(pricePerKg)}/KG) — subject to seller confirmation:
              </span>
              <span className="font-mono tabular-nums text-lg font-semibold text-[#113826]">
                {formatINR(estimatedTotal)}
              </span>
            </div>

            <div className="space-y-1">
              <label htmlFor="enq-message" className="block text-xs font-medium text-[#354A3E]">
                Additional Message (Optional)
              </label>
              <textarea
                id="enq-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Packaging preference, delivery frequency, or wholesale requirements…"
                className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 px-5 rounded-lg bg-[#113826] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1C4D36] disabled:opacity-60 transition-colors min-h-[44px]"
              >
                {submitting ? 'Submitting Enquiry…' : 'Submit Purchase Enquiry'}
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-[#166534] text-[#166534] font-semibold text-sm hover:bg-[#ECFDF5] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Enquiry
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
