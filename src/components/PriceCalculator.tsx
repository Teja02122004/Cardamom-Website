import { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import type { Product } from '../types/domain';
import {
  calculateOrderTotal,
  convertToKg,
  formatINR,
  type WeightUnit,
} from '../utils/formatting';

interface PriceCalculatorProps {
  products: Product[];
  selectedProductId?: string;
  onProceedToEnquiry: (product: Product, quantity: number, unit: WeightUnit) => void;
}

const UNITS: WeightUnit[] = ['KG', 'G', 'Quintals', 'Metric Tonnes'];

export function PriceCalculator({
  products,
  selectedProductId,
  onProceedToEnquiry,
}: PriceCalculatorProps) {
  const [productId, setProductId] = useState<string>(
    selectedProductId || products[0]?.id || ''
  );
  const [quantity, setQuantity] = useState<string>('10');
  const [unit, setUnit] = useState<WeightUnit>('KG');

  useEffect(() => {
    if (selectedProductId && products.some((p) => p.id === selectedProductId)) {
      setProductId(selectedProductId);
    } else if (!products.some((p) => p.id === productId) && products[0]) {
      setProductId(products[0].id);
    }
  }, [selectedProductId, products, productId]);

  const activeProduct = products.find((p) => p.id === productId) || products[0];
  const parsedQty = Number.parseFloat(quantity);
  const validQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const qtyInKg = convertToKg(validQty, unit);
  const sellingPricePerKg = activeProduct ? activeProduct.sellingPricePerKg : 0;
  const estimatedTotal = calculateOrderTotal(validQty, unit, sellingPricePerKg);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex items-start justify-between gap-4 border-b border-[#EFECE4] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#113826]">
            <Calculator className="w-5 h-5 text-[#C88A1E]" />
            <h3 className="font-serif text-xl font-semibold">
              Plantation Price Calculator
            </h3>
          </div>
          <p className="text-sm text-[#4C5F54]">
            Estimate your purchase value based on our direct plantation selling price per KG.
          </p>
        </div>
      </div>

      {!activeProduct ? (
        <p className="text-sm text-[#4C5F54]">
          No available products to calculate right now.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-4 space-y-1.5">
            <label
              htmlFor="calc-product"
              className="block text-xs font-medium text-[#354A3E]"
            >
              Select Cardamom Grade
            </label>
            <select
              id="calc-product"
              value={activeProduct.id}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm text-[#14241C] focus:outline-none focus:border-[#113826]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatINR(p.sellingPricePerKg)}/KG)
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1.5">
            <label
              htmlFor="calc-qty"
              className="block text-xs font-medium text-[#354A3E]"
            >
              Quantity
            </label>
            <input
              id="calc-qty"
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums text-[#14241C] focus:outline-none focus:border-[#113826]"
            />
          </div>

          <div className="lg:col-span-2 space-y-1.5">
            <label
              htmlFor="calc-unit"
              className="block text-xs font-medium text-[#354A3E]"
            >
              Unit
            </label>
            <select
              id="calc-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as WeightUnit)}
              className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm text-[#14241C] focus:outline-none focus:border-[#113826]"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-start xl:items-center justify-between gap-4 bg-[#F3EFE6] border border-[#E2DDD2] rounded-lg p-4">
            <div>
              <p className="text-xs text-[#4C5F54]">
                Estimated Total ({qtyInKg.toLocaleString('en-IN')} KG × {formatINR(sellingPricePerKg)}/KG)
              </p>
              <p
                data-testid="calculator-total"
                className="font-mono tabular-nums text-2xl font-semibold text-[#113826]"
              >
                {formatINR(estimatedTotal)}
              </p>
            </div>
            <button
              type="button"
              disabled={validQty <= 0}
              onClick={() => onProceedToEnquiry(activeProduct, validQty, unit)}
              className="px-4 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-medium hover:bg-[#1C4D36] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Enquire With Quote
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-[#4C5F54]">
        Note: Estimated total reflects base product pricing only. Final payable amount, packaging, and transport charges are confirmed by the seller upon enquiry.
      </p>
    </div>
  );
}
