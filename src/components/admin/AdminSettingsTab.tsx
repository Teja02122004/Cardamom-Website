import { useState, type FormEvent } from 'react';
import { Plus, Save, X } from 'lucide-react';
import type { BusinessSettings } from '../../types/domain';
import { saveBusinessSettings } from '../../lib/firestoreService';

interface AdminSettingsTabProps {
  mode: 'business' | 'website';
  settings: BusinessSettings;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({
  mode,
  settings,
  onRefresh,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<BusinessSettings>(settings);
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!form.businessName.trim()) {
      setError('Business Name is required.');
      return;
    }

    setSaving(true);
    try {
      await saveBusinessSettings(form);
      await onRefresh();
      setFeedback('Settings saved to Firestore and updated across the storefront.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (form.categories.includes(trimmed)) {
      setNewCategory('');
      return;
    }
    setForm((prev) => ({ ...prev, categories: [...prev.categories, trimmed] }));
    setNewCategory('');
  };

  const removeCategory = (cat: string) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== cat),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#113826]">
            {mode === 'business'
              ? 'Business Information & Plantation Story'
              : 'Website & Contact Settings'}
          </h2>
          <p className="text-sm text-[#4C5F54]">
            {mode === 'business'
              ? 'Edit plantation story, cultivation, harvesting, quality commitment, and imagery.'
              : 'Configure business name, logo, WhatsApp number, contact info, Google Maps location, and categories.'}
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Changes'}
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

      {mode === 'website' ? (
        <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-bname" className="block text-xs font-medium text-[#354A3E]">
                Business Name *
              </label>
              <input
                id="set-bname"
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-tagline" className="block text-xs font-medium text-[#354A3E]">
                Business Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-phone" className="block text-xs font-medium text-[#354A3E]">
                Contact Number
              </label>
              <input
                id="set-phone"
                type="text"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                placeholder="+91 ..."
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-wa" className="block text-xs font-medium text-[#354A3E]">
                WhatsApp Number (with country code, e.g. 919876543210)
              </label>
              <input
                id="set-wa"
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="91XXXXXXXXXX"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-email" className="block text-xs font-medium text-[#354A3E]">
                Business Email Address
              </label>
              <input
                id="set-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="sales@yourplantation.com"
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-logo" className="block text-xs font-medium text-[#354A3E]">
                Business Logo URL (Optional)
              </label>
              <input
                id="set-logo"
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-loc" className="block text-xs font-medium text-[#354A3E]">
                Plantation Location
              </label>
              <input
                id="set-loc"
                type="text"
                value={form.plantationLocation}
                onChange={(e) => setForm({ ...form, plantationLocation: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-hours" className="block text-xs font-medium text-[#354A3E]">
                Business Working Hours
              </label>
              <input
                id="set-hours"
                type="text"
                value={form.workingHours}
                onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="set-address" className="block text-xs font-medium text-[#354A3E]">
              Full Estate &amp; Trading Office Address
            </label>
            <textarea
              id="set-address"
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-map-embed" className="block text-xs font-medium text-[#354A3E]">
                Google Maps Embed URL
              </label>
              <input
                id="set-map-embed"
                type="text"
                value={form.mapsEmbedUrl}
                onChange={(e) => setForm({ ...form, mapsEmbedUrl: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="set-map-dir" className="block text-xs font-medium text-[#354A3E]">
                Google Maps Directions Link
              </label>
              <input
                id="set-map-dir"
                type="text"
                value={form.mapsDirectionsUrl}
                onChange={(e) => setForm({ ...form, mapsDirectionsUrl: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>

          {/* Product Categories Management */}
          <div className="pt-4 border-t border-[#EFECE4] space-y-3">
            <p className="text-xs font-medium text-[#354A3E]">Product Catalogue Categories</p>
            <div className="flex flex-wrap gap-2">
              {form.categories.map((cat) => (
                <div
                  key={cat}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F3EFE6] border border-[#E2DDD2] text-xs font-medium text-[#14241C]"
                >
                  <span>{cat}</span>
                  <button
                    type="button"
                    aria-label={`Remove category ${cat}`}
                    onClick={() => removeCategory(cat)}
                    className="text-[#4C5F54] hover:text-[#991B1B]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add new category (e.g., Organic Cardamom)"
                className="flex-1 h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
              <button
                type="button"
                onClick={addCategory}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#113826] text-xs font-medium text-[#113826] hover:bg-[#F3EFE6]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <label htmlFor="bus-title" className="block text-xs font-medium text-[#354A3E]">
              About Section Heading
            </label>
            <input
              id="bus-title"
              type="text"
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="bus-overview" className="block text-xs font-medium text-[#354A3E]">
              Plantation Overview
            </label>
            <textarea
              id="bus-overview"
              rows={3}
              value={form.aboutOverview}
              onChange={(e) => setForm({ ...form, aboutOverview: e.target.value })}
              className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="bus-cult" className="block text-xs font-medium text-[#354A3E]">
                Cultivation Process
              </label>
              <textarea
                id="bus-cult"
                rows={3}
                value={form.cultivationProcess}
                onChange={(e) => setForm({ ...form, cultivationProcess: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="bus-harv" className="block text-xs font-medium text-[#354A3E]">
                Harvesting &amp; Curing Process
              </label>
              <textarea
                id="bus-harv"
                rows={3}
                value={form.harvestingProcess}
                onChange={(e) => setForm({ ...form, harvestingProcess: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="bus-qual" className="block text-xs font-medium text-[#354A3E]">
                Commitment to Quality
              </label>
              <textarea
                id="bus-qual"
                rows={3}
                value={form.qualityCommitment}
                onChange={(e) => setForm({ ...form, qualityCommitment: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="bus-direct" className="block text-xs font-medium text-[#354A3E]">
                Direct-From-Farm Selling Note
              </label>
              <textarea
                id="bus-direct"
                rows={3}
                value={form.directSellingNote}
                onChange={(e) => setForm({ ...form, directSellingNote: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="bus-hero-img" className="block text-xs font-medium text-[#354A3E]">
                Hero Plantation Photo URL
              </label>
              <input
                id="bus-hero-img"
                type="text"
                value={form.heroImageUrl}
                onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="bus-about-img" className="block text-xs font-medium text-[#354A3E]">
                About Section Photo URL
              </label>
              <input
                id="bus-about-img"
                type="text"
                value={form.aboutImageUrl}
                onChange={(e) => setForm({ ...form, aboutImageUrl: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
