import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import type { Product } from '../../types/domain';
import { formatINR, type WeightUnit } from '../../utils/formatting';
import { GENERATED_IMAGES } from '../../data/defaults';
import {
  createProduct,
  deleteProductDoc,
  updateProductDetails,
} from '../../lib/firestoreService';

interface AdminProductsTabProps {
  products: Product[];
  categories: string[];
  onRefresh: () => Promise<void>;
}

const UNITS: WeightUnit[] = ['KG', 'G', 'Quintals', 'Metric Tonnes'];

const IMAGE_PRESETS = [
  { label: 'Extra Bold 8mm Pods', url: GENERATED_IMAGES.bold8mm },
  { label: '7mm–8mm Green Pods Bowl', url: GENERATED_IMAGES.green7mm },
  { label: 'Wholesale Jute Sack Lot', url: GENERATED_IMAGES.bulkJute },
  { label: 'Cardamom Seeds & Pods', url: GENERATED_IMAGES.seedsPowder },
];

export function AdminProductsTab({
  products,
  categories,
  onRefresh,
}: AdminProductsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [variety, setVariety] = useState('Small Green Cardamom');
  const [grade, setGrade] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Premium Quality Cardamom');
  const [description, setDescription] = useState('');
  const [availableQuantity, setAvailableQuantity] = useState('100');
  const [unit, setUnit] = useState<WeightUnit>('KG');
  const [minOrderQuantity, setMinOrderQuantity] = useState('1');
  const [minStockThreshold, setMinStockThreshold] = useState('25');
  const [sellingPricePerKg, setSellingPricePerKg] = useState('3000');
  const [imageUrl, setImageUrl] = useState<string>(GENERATED_IMAGES.bold8mm);
  const [isAvailable, setIsAvailable] = useState(true);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setVariety('Small Green Cardamom');
    setGrade('');
    setCategory(categories[0] || 'Premium Quality Cardamom');
    setDescription('');
    setAvailableQuantity('100');
    setUnit('KG');
    setMinOrderQuantity('1');
    setMinStockThreshold('25');
    setSellingPricePerKg('3000');
    setImageUrl(GENERATED_IMAGES.bold8mm);
    setIsAvailable(true);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
    setError(null);
    setFeedback(null);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setVariety(p.variety);
    setGrade(p.grade);
    setCategory(p.category);
    setDescription(p.description);
    setAvailableQuantity(String(p.availableQuantity));
    setUnit(p.unit);
    setMinOrderQuantity(String(p.minOrderQuantity));
    setMinStockThreshold(String(p.minStockThreshold));
    setSellingPricePerKg(String(p.sellingPricePerKg));
    setImageUrl(p.imageUrl || GENERATED_IMAGES.bold8mm);
    setIsAvailable(p.isAvailable);
    setShowForm(true);
    setError(null);
    setFeedback(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (name.trim().length < 2 || grade.trim().length < 1 || description.trim().length < 5) {
      setError('Please provide product name, grade, and a short description (at least 5 characters).');
      return;
    }

    const qty = Number.parseFloat(availableQuantity);
    const minOrder = Number.parseFloat(minOrderQuantity);
    const threshold = Number.parseFloat(minStockThreshold);
    const price = Number.parseFloat(sellingPricePerKg);

    if (
      !Number.isFinite(qty) ||
      qty < 0 ||
      !Number.isFinite(minOrder) ||
      minOrder <= 0 ||
      !Number.isFinite(threshold) ||
      threshold < 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError('Numeric quantities and prices must be non-negative (Min Order > 0).');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateProductDetails(editingId, {
          name: name.trim(),
          variety: variety.trim(),
          grade: grade.trim(),
          category,
          description: description.trim(),
          availableQuantity: qty,
          unit,
          minOrderQuantity: minOrder,
          minStockThreshold: threshold,
          sellingPricePerKg: price,
          imageUrl: imageUrl.trim(),
          isAvailable,
        });
        setFeedback(`Updated "${name.trim()}" successfully.`);
      } else {
        await createProduct({
          name: name.trim(),
          variety: variety.trim(),
          grade: grade.trim(),
          category,
          description: description.trim(),
          availableQuantity: qty,
          unit,
          minOrderQuantity: minOrder,
          minStockThreshold: threshold,
          sellingPricePerKg: price,
          imageUrl: imageUrl.trim(),
          isAvailable,
        });
        setFeedback(`Created "${name.trim()}" in Firestore.`);
      }
      setShowForm(false);
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (p: Product) => {
    setError(null);
    try {
      await updateProductDetails(p.id, { isAvailable: !p.isAvailable });
      setFeedback(`Marked "${p.name}" as ${!p.isAvailable ? 'Available' : 'Out of Stock'}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteProductDoc(id);
      setConfirmDeleteId(null);
      setFeedback('Product deleted from catalog.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#113826]">
            Manage Products
          </h2>
          <p className="text-sm text-[#4C5F54]">
            Add, edit, toggle availability, or remove cardamom listings from your storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
            <h3 className="font-serif text-lg font-semibold text-[#113826]">
              {editingId ? 'Edit Cardamom Product' : 'Create Cardamom Product'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-[#4C5F54] hover:text-[#14241C]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="prod-name" className="block text-xs font-medium text-[#354A3E]">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Premium Green Cardamom (8mm+)"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-variety" className="block text-xs font-medium text-[#354A3E]">
                Cardamom Variety *
              </label>
              <input
                id="prod-variety"
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-grade" className="block text-xs font-medium text-[#354A3E]">
                Grade / Quality *
              </label>
              <input
                id="prod-grade"
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g., 8mm+ Extra Bold"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-category" className="block text-xs font-medium text-[#354A3E]">
                Category *
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-qty" className="block text-xs font-medium text-[#354A3E]">
                Available Quantity *
              </label>
              <input
                id="prod-qty"
                type="number"
                min="0"
                step="any"
                value={availableQuantity}
                onChange={(e) => setAvailableQuantity(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-unit" className="block text-xs font-medium text-[#354A3E]">
                Unit of Measurement *
              </label>
              <select
                id="prod-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as WeightUnit)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-price" className="block text-xs font-medium text-[#354A3E]">
                Selling Price per KG (₹) *
              </label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="any"
                value={sellingPricePerKg}
                onChange={(e) => setSellingPricePerKg(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-min-order" className="block text-xs font-medium text-[#354A3E]">
                Min Order Quantity *
              </label>
              <input
                id="prod-min-order"
                type="number"
                min="0.1"
                step="any"
                value={minOrderQuantity}
                onChange={(e) => setMinOrderQuantity(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-threshold" className="block text-xs font-medium text-[#354A3E]">
                Low-Stock Alert Threshold *
              </label>
              <input
                id="prod-threshold"
                type="number"
                min="0"
                step="any"
                value={minStockThreshold}
                onChange={(e) => setMinStockThreshold(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="prod-img-preset" className="block text-xs font-medium text-[#354A3E]">
                Choose Plantation Photo Preset
              </label>
              <select
                id="prod-img-preset"
                value={IMAGE_PRESETS.some((p) => p.url === imageUrl) ? imageUrl : 'custom'}
                onChange={(e) => {
                  if (e.target.value !== 'custom') setImageUrl(e.target.value);
                }}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              >
                {IMAGE_PRESETS.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
                <option value="custom">Custom Image URL</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="prod-img-url" className="block text-xs font-medium text-[#354A3E]">
                Product Image URL
              </label>
              <input
                id="prod-img-url"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prod-desc" className="block text-xs font-medium text-[#354A3E]">
              Description *
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#14241C] cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-4 h-4 accent-[#113826]"
            />
            Mark product as Available for public storefront display
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingId ? 'Save Product Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      )}

      {/* Product Table */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F3] text-xs text-[#4C5F54]">
                <th className="py-3 px-4 font-medium">Product &amp; Grade</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Stock</th>
                <th className="py-3 px-4 font-medium text-right">Selling Price</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#4C5F54]">
                    No products saved in Firestore yet. Click &ldquo;Add New Product&rdquo; above or initialize the starter catalog from Dashboard.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#113826]">{p.name}</div>
                      <div className="text-xs text-[#4C5F54]">
                        {p.variety} · {p.grade}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#354A3E]">{p.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {p.availableQuantity} {p.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#113826]">
                      {formatINR(p.sellingPricePerKg)}/KG
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(p)}
                        className={`text-xs font-medium underline-offset-2 hover:underline ${
                          p.isAvailable ? 'text-[#166534]' : 'text-[#991B1B]'
                        }`}
                      >
                        {p.isAvailable ? 'Available' : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-lg border border-[#D8D1C4] text-[#14241C] hover:bg-[#F3EFE6]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Confirm delete ${p.name}`}
                              onClick={() => handleDelete(p.id)}
                              className="p-2 rounded-lg bg-[#991B1B] text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel delete"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-2 rounded-lg border border-[#D8D1C4]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${p.name}`}
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="p-2 rounded-lg border border-[#D8D1C4] text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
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
