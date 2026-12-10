import { useState } from 'react';
import { MessageCircle, ArrowRightLeft } from 'lucide-react';
import type {
  BusinessSettings,
  CustomerEnquiry,
  EnquiryStatus,
  OrderRecord,
  OrderStatus,
  Product,
} from '../../types/domain';
import { buildWhatsAppUrl, formatIndianDate, formatINR } from '../../utils/formatting';
import {
  createOrderFromEnquiry,
  updateEnquiryStatus,
  updateOrderStatus,
} from '../../lib/firestoreService';

interface AdminEnquiriesOrdersTabProps {
  mode: 'enquiries' | 'orders';
  enquiries: CustomerEnquiry[];
  orders: OrderRecord[];
  products: Product[];
  settings: BusinessSettings;
  onRefresh: () => Promise<void>;
}

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'New Enquiry',
  'Contacted',
  'Price Negotiation',
  'Confirmed',
  'Completed',
  'Cancelled',
];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Price Negotiation',
  'Confirmed',
  'Dispatched',
  'Completed',
  'Cancelled',
];

export function AdminEnquiriesOrdersTab({
  mode,
  enquiries,
  orders,
  products,
  settings,
  onRefresh,
}: AdminEnquiriesOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const handleEnquiryStatusChange = async (
    enq: CustomerEnquiry,
    nextStatus: EnquiryStatus
  ) => {
    setError(null);
    setFeedback(null);
    setBusyId(enq.id);
    try {
      const notes = notesDraft[enq.id] ?? enq.adminNotes ?? '';
      await updateEnquiryStatus(enq.id, nextStatus, notes);
      setFeedback(`Updated enquiry from ${enq.customerName} to "${nextStatus}".`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update enquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConvertToOrder = async (enq: CustomerEnquiry, deductStock: boolean) => {
    setError(null);
    setFeedback(null);
    const matchedProduct =
      products.find((p) => p.id === enq.productId) ||
      products.find((p) => p.name === enq.productName);

    if (!matchedProduct) {
      setError('Cannot link order: matching product was not found in database.');
      return;
    }

    setBusyId(enq.id);
    try {
      const orderId = await createOrderFromEnquiry(
        {
          enquiryId: enq.id,
          customerName: enq.customerName,
          mobileNumber: enq.mobileNumber,
          email: enq.email,
          location: enq.location,
          productId: matchedProduct.id,
          productName: matchedProduct.name,
          quantity: enq.requiredQuantity,
          unit: enq.unit,
          unitPricePerKg: enq.sellingPricePerKg || matchedProduct.sellingPricePerKg,
          totalAmount: enq.estimatedTotal,
          status: deductStock ? 'Confirmed' : 'Pending',
          stockDeducted: deductStock,
          notes: enq.message || '',
        },
        deductStock
      );
      await updateEnquiryStatus(enq.id, 'Confirmed', `Converted to order ${orderId}`);
      setFeedback(
        `Created order ${orderId}${deductStock ? ' and deducted stock automatically.' : '.'}`
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert enquiry to order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderStatusChange = async (order: OrderRecord, nextStatus: OrderStatus) => {
    setError(null);
    setFeedback(null);
    setBusyId(order.id);
    try {
      const notes = notesDraft[order.id] ?? order.notes ?? '';
      await updateOrderStatus(order.id, nextStatus, notes);
      setFeedback(`Updated order ${order.id} to "${nextStatus}".`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredEnquiries =
    statusFilter === 'All'
      ? enquiries
      : enquiries.filter((e) => e.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#113826]">
            {mode === 'enquiries' ? 'Customer Enquiries' : 'Orders Management'}
          </h2>
          <p className="text-sm text-[#4C5F54]">
            {mode === 'enquiries'
              ? 'Review buyer requests, update status, reply via WhatsApp, or convert enquiries into orders.'
              : 'Track confirmed and dispatched plantation orders.'}
          </p>
        </div>

        {mode === 'enquiries' && (
          <select
            aria-label="Filter enquiries by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#D8D1C4] bg-white text-sm"
          >
            <option value="All">All Statuses ({enquiries.length})</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {mode === 'enquiries' ? (
        filteredEnquiries.length === 0 ? (
          <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 text-center text-sm text-[#4C5F54]">
            No customer enquiries match this filter yet.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEnquiries.map((enq) => {
              const waUrl = buildWhatsAppUrl(enq.mobileNumber, {
                businessName: settings.businessName,
                customerName: enq.customerName,
                productName: enq.productName,
                quantity: enq.requiredQuantity,
                unit: enq.unit,
                pricePerKg: enq.sellingPricePerKg,
                estimatedTotal: enq.estimatedTotal,
                location: enq.location,
              });

              return (
                <div
                  key={enq.id}
                  className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-semibold text-[#113826]">
                          {enq.customerName}
                        </h3>
                        <span className="text-xs text-[#4C5F54]">·</span>
                        <span className="text-xs text-[#4C5F54]">{enq.location}</span>
                        <span className="text-xs text-[#4C5F54]">·</span>
                        <span className="font-mono text-xs text-[#4C5F54]">
                          {enq.createdAt ? formatIndianDate(enq.createdAt) : 'Today'}
                        </span>
                      </div>
                      <p className="text-xs text-[#4C5F54] font-mono">
                        {enq.mobileNumber} · {enq.email}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-medium text-[#113826]">{enq.productName}</p>
                      <p className="font-mono tabular-nums text-xs text-[#4C5F54]">
                        {enq.requiredQuantity} {enq.unit} · Est. {formatINR(enq.estimatedTotal)}
                      </p>
                    </div>
                  </div>

                  {enq.message && (
                    <p className="text-sm text-[#354A3E] bg-[#FAF8F3] border border-[#EFECE4] rounded-lg p-3">
                      {enq.message}
                    </p>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-2 border-t border-[#EFECE4]">
                    <div className="lg:col-span-3">
                      <label htmlFor={`enq-st-${enq.id}`} className="sr-only">
                        Enquiry Status
                      </label>
                      <select
                        id={`enq-st-${enq.id}`}
                        disabled={busyId === enq.id}
                        value={enq.status}
                        onChange={(e) =>
                          handleEnquiryStatusChange(enq, e.target.value as EnquiryStatus)
                        }
                        className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-xs font-medium"
                      >
                        {ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-4">
                      <input
                        type="text"
                        placeholder="Internal follow-up notes…"
                        value={notesDraft[enq.id] ?? enq.adminNotes ?? ''}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({ ...prev, [enq.id]: e.target.value }))
                        }
                        onBlur={() => {
                          if (notesDraft[enq.id] !== undefined) {
                            void handleEnquiryStatusChange(enq, enq.status);
                          }
                        }}
                        className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-xs"
                      />
                    </div>

                    <div className="lg:col-span-5 flex flex-wrap items-center justify-end gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#166534] text-xs font-medium text-[#166534] hover:bg-[#ECFDF5]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Buyer
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busyId === enq.id}
                        onClick={() => handleConvertToOrder(enq, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#113826] text-[#FAF8F3] text-xs font-medium hover:bg-[#1C4D36] disabled:opacity-60"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Confirm Order &amp; Deduct Stock
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD2] bg-[#FAF8F3] text-[#4C5F54]">
                  <th className="py-3 px-4 font-medium">Order / Date</th>
                  <th className="py-3 px-4 font-medium">Buyer</th>
                  <th className="py-3 px-4 font-medium">Product &amp; Qty</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium">Stock</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#4C5F54]">
                      No orders created yet. Confirm a customer enquiry to convert it into an order.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 px-4">
                        <div className="font-mono font-medium text-[#113826]">{ord.id}</div>
                        <div className="text-[#4C5F54]">
                          {ord.createdAt ? formatIndianDate(ord.createdAt) : 'Today'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#14241C]">{ord.customerName}</div>
                        <div className="text-[#4C5F54]">
                          {ord.mobileNumber} · {ord.location}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#14241C]">{ord.productName}</div>
                        <div className="font-mono tabular-nums text-[#4C5F54]">
                          {ord.quantity} {ord.unit} @ {formatINR(ord.unitPricePerKg)}/KG
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#113826]">
                        {formatINR(ord.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-[#4C5F54]">
                        {ord.stockDeducted ? 'Deducted' : 'Not deducted'}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Order status for ${ord.id}`}
                          disabled={busyId === ord.id}
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderStatusChange(ord, e.target.value as OrderStatus)
                          }
                          className="h-9 px-2.5 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-xs font-medium"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
