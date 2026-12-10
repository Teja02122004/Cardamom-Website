import { useState, type FormEvent } from 'react';
import { AlertTriangle, History, PlusCircle, MinusCircle } from 'lucide-react';
import type {
  InventoryBatch,
  Product,
  StockChangeType,
  StockHistoryEntry,
} from '../../types/domain';
import { formatIndianDate } from '../../utils/formatting';
import { applyStockAdjustment, isLowStock } from '../../utils/inventoryLogic';
import {
  adjustProductStockTransaction,
  createInventoryBatch,
} from '../../lib/firestoreService';

interface AdminStockTabProps {
  products: Product[];
  stockHistory: StockHistoryEntry[];
  inventoryBatches: InventoryBatch[];
  onRefresh: () => Promise<void>;
}

export function AdminStockTab({
  products,
  stockHistory,
  inventoryBatches,
  onRefresh,
}: AdminStockTabProps) {
  const [selectedId, setSelectedId] = useState(products[0]?.id || '');
  const [mode, setMode] = useState<'add' | 'deduct' | 'set'>('deduct');
  const [amount, setAmount] = useState('25');
  const [changeType, setChangeType] = useState<StockChangeType>('sale_deduct');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Harvest batch state
  const [lotCode, setLotCode] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [batchQtyKg, setBatchQtyKg] = useState('');
  const [warehouse, setWarehouse] = useState('Main Estate Curing Store');

  const activeProduct = products.find((p) => p.id === selectedId) || products[0];

  const handleAdjust = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!activeProduct) {
      setError('Select a product first.');
      return;
    }
    const parsedAmount = Number.parseFloat(amount);
    const preview = applyStockAdjustment(activeProduct.availableQuantity, parsedAmount, mode);
    if (preview.error) {
      setError(preview.error);
      return;
    }

    setSubmitting(true);
    try {
      const res = await adjustProductStockTransaction({
        productId: activeProduct.id,
        mode,
        amount: parsedAmount,
        changeType,
        reason:
          reason.trim() ||
          (mode === 'add'
            ? 'New cardamom harvest added'
            : mode === 'deduct'
            ? 'Direct sale / dispatch deduction'
            : 'Manual stock count verification'),
      });
      setFeedback(
        `Stock updated for "${activeProduct.name}": ${res.previousQty} ${activeProduct.unit} → ${res.newQty} ${activeProduct.unit}.`
      );
      setReason('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stock adjustment failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAdjust = async (
    product: Product,
    quickMode: 'add' | 'deduct',
    delta: number
  ) => {
    setError(null);
    setFeedback(null);
    const preview = applyStockAdjustment(product.availableQuantity, delta, quickMode);
    if (preview.error) {
      setError(preview.error);
      return;
    }
    setSubmitting(true);
    try {
      const res = await adjustProductStockTransaction({
        productId: product.id,
        mode: quickMode,
        amount: delta,
        changeType: quickMode === 'add' ? 'harvest_add' : 'sale_deduct',
        reason:
          quickMode === 'add'
            ? `Quick harvest addition (+${delta} ${product.unit})`
            : `Quick sale deduction (-${delta} ${product.unit})`,
      });
      setFeedback(
        `${product.name} updated: ${res.previousQty} → ${res.newQty} ${product.unit}.`
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quick stock update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeProduct || !lotCode.trim() || !batchQtyKg) return;
    setError(null);
    setSubmitting(true);
    try {
      await createInventoryBatch({
        productId: activeProduct.id,
        lotCode: lotCode.trim(),
        harvestDate: harvestDate.trim(),
        quantityKg: Number.parseFloat(batchQtyKg) || 0,
        warehouseLocation: warehouse.trim(),
        status: 'Active',
      });
      setLotCode('');
      setBatchQtyKg('');
      setFeedback(`Recorded harvest batch ${lotCode.trim()}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save harvest batch.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-[#113826]">
          Manage Stock &amp; Inventory History
        </h2>
        <p className="text-sm text-[#4C5F54]">
          Add new harvest stock, deduct sales, prevent negative inventory, and inspect every recorded movement.
        </p>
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

      {/* Quick Stock Table */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFECE4]">
          <h3 className="font-serif text-lg font-semibold text-[#113826]">
            Current Stock Levels &amp; Quick Actions
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F3] text-xs text-[#4C5F54]">
                <th className="py-3 px-4 font-medium">Product</th>
                <th className="py-3 px-4 font-medium text-right">Available</th>
                <th className="py-3 px-4 font-medium text-right">Min Threshold</th>
                <th className="py-3 px-4 font-medium">Alert Status</th>
                <th className="py-3 px-4 font-medium text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {products.map((p) => {
                const low = isLowStock(p.availableQuantity, p.minStockThreshold);
                return (
                  <tr key={p.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#113826]">{p.name}</div>
                      <div className="text-xs text-[#4C5F54]">{p.grade}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#14241C]">
                      {p.availableQuantity} {p.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4C5F54]">
                      {p.minStockThreshold} {p.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      {low ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#166534]">Healthy</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleQuickAdjust(p, 'add', 25)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#166534] text-xs font-medium text-[#166534] hover:bg-[#ECFDF5]"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          +25 {p.unit}
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleQuickAdjust(p, 'deduct', 25)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#991B1B] text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                        >
                          <MinusCircle className="w-3.5 h-3.5" />
                          -25 {p.unit}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Stock Adjustment & Harvest Lot Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAdjust}
          className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-semibold text-[#113826]">
            Manual Stock Adjustment
          </h3>

          <div className="space-y-1">
            <label htmlFor="stock-prod" className="block text-xs font-medium text-[#354A3E]">
              Select Product
            </label>
            <select
              id="stock-prod"
              value={activeProduct?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.availableQuantity} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="stock-mode" className="block text-xs font-medium text-[#354A3E]">
                Action
              </label>
              <select
                id="stock-mode"
                value={mode}
                onChange={(e) => {
                  const m = e.target.value as 'add' | 'deduct' | 'set';
                  setMode(m);
                  setChangeType(
                    m === 'add' ? 'harvest_add' : m === 'deduct' ? 'sale_deduct' : 'manual_set'
                  );
                }}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              >
                <option value="add">Add New Stock (+)</option>
                <option value="deduct">Reduce Existing Stock (-)</option>
                <option value="set">Set Exact Quantity (=)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="stock-amount" className="block text-xs font-medium text-[#354A3E]">
                Quantity ({activeProduct?.unit || 'KG'})
              </label>
              <input
                id="stock-amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="stock-type" className="block text-xs font-medium text-[#354A3E]">
                Reason Category
              </label>
              <select
                id="stock-type"
                value={changeType}
                onChange={(e) => setChangeType(e.target.value as StockChangeType)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              >
                <option value="harvest_add">Harvest Addition</option>
                <option value="sale_deduct">Sale / Dispatch</option>
                <option value="damage_adjust">Damage / Moisture Loss</option>
                <option value="manual_set">Stock Audit Adjustment</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="stock-reason" className="block text-xs font-medium text-[#354A3E]">
              Notes / Invoice Reference
            </label>
            <input
              id="stock-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Sold 25 KG to Kochi Spice Merchants"
              className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !activeProduct}
            className="px-5 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] disabled:opacity-60"
          >
            {submitting ? 'Updating Stock…' : 'Apply Stock Update'}
          </button>
        </form>

        {/* Harvest Batch Logger */}
        <form
          onSubmit={handleAddBatch}
          className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-semibold text-[#113826]">
            Log Harvest Lot / Inventory Batch
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="lot-code" className="block text-xs font-medium text-[#354A3E]">
                Lot Code *
              </label>
              <input
                id="lot-code"
                type="text"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="e.g., LOT-2026-DEC-01"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lot-date" className="block text-xs font-medium text-[#354A3E]">
                Harvest Date
              </label>
              <input
                id="lot-date"
                type="text"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                placeholder="DD/MM/YYYY"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lot-qty" className="block text-xs font-medium text-[#354A3E]">
                Batch Weight (KG) *
              </label>
              <input
                id="lot-qty"
                type="number"
                min="1"
                step="any"
                value={batchQtyKg}
                onChange={(e) => setBatchQtyKg(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lot-wh" className="block text-xs font-medium text-[#354A3E]">
                Storehouse Location
              </label>
              <input
                id="lot-wh"
                type="text"
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !activeProduct}
            className="px-5 py-2.5 rounded-lg border border-[#113826] text-[#113826] text-sm font-semibold hover:bg-[#F3EFE6]"
          >
            Save Harvest Batch
          </button>

          {inventoryBatches.length > 0 && (
            <div className="pt-3 border-t border-[#EFECE4] space-y-2">
              <p className="text-xs font-medium text-[#4C5F54]">Recent Harvest Batches</p>
              <div className="space-y-1.5 max-h-28 overflow-y-auto text-xs">
                {inventoryBatches.slice(0, 6).map((b) => (
                  <div key={b.id} className="flex justify-between gap-2 text-[#354A3E]">
                    <span className="font-mono font-medium">{b.lotCode}</span>
                    <span className="font-mono tabular-nums">{b.quantityKg} KG · {b.warehouseLocation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Stock History Audit Log */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center gap-2">
          <History className="w-4 h-4 text-[#2E6647]" />
          <h3 className="font-serif text-lg font-semibold text-[#113826]">
            Stock History Log
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F3] text-[#4C5F54]">
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Product</th>
                <th className="py-2.5 px-4 font-medium text-right">Change</th>
                <th className="py-2.5 px-4 font-medium text-right">Previous → New</th>
                <th className="py-2.5 px-4 font-medium">Reason</th>
                <th className="py-2.5 px-4 font-medium">Updated By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {stockHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-[#4C5F54]">
                    No stock adjustments logged yet.
                  </td>
                </tr>
              ) : (
                stockHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4 font-mono tabular-nums text-[#4C5F54]">
                      {h.createdAt ? formatIndianDate(h.createdAt) : 'Just now'}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#113826]">{h.productName}</td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        h.quantityDelta >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'
                      }`}
                    >
                      {h.quantityDelta >= 0 ? `+${h.quantityDelta}` : h.quantityDelta} {h.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4C5F54]">
                      {h.previousQuantity} → {h.newQuantity} {h.unit}
                    </td>
                    <td className="py-3 px-4 text-[#354A3E]">{h.reason}</td>
                    <td className="py-3 px-4 text-[#4C5F54]">{h.performedByEmail || 'Admin'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
