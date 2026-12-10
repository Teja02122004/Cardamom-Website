import { useState, type FormEvent } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, CheckCircle2, X } from 'lucide-react';
import type { BusinessSettings, Product } from '../types/domain';
import { buildWhatsAppUrl } from '../utils/formatting';
import { validateEnquiryInput } from '../utils/inventoryLogic';
import { submitCustomerEnquiry } from '../lib/firestoreService';

interface ContactAndFooterProps {
  settings: BusinessSettings;
  products: Product[];
  onNavigateSection: (id: string) => void;
}

export function ContactAndFooter({
  settings,
  products,
  onNavigateSection,
}: ContactAndFooterProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const defaultProduct = products[0];
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, {
    businessName: settings.businessName,
    customerName: name.trim() || 'Prospective Buyer',
    productName: defaultProduct?.name || 'Green Cardamom',
    quantity: defaultProduct?.minOrderQuantity || 10,
    unit: defaultProduct?.unit || 'KG',
    pricePerKg: defaultProduct?.sellingPricePerKg || 0,
    estimatedTotal:
      (defaultProduct?.minOrderQuantity || 10) * (defaultProduct?.sellingPricePerKg || 0),
    location: location.trim(),
  });

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSendError(null);
    const validation = validateEnquiryInput({
      customerName: name,
      mobileNumber: phone,
      email,
      location: location || 'India',
      productName: defaultProduct?.name || 'General Plantation Enquiry',
      requiredQuantity: 1,
      unit: 'KG',
      message,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      const id = await submitCustomerEnquiry({
        customerName: name.trim(),
        mobileNumber: phone.trim(),
        email: email.trim(),
        location: location.trim() || 'India',
        productId: defaultProduct?.id || '',
        productName: 'General Contact / Wholesale Enquiry',
        requiredQuantity: 1,
        unit: 'KG',
        sellingPricePerKg: defaultProduct?.sellingPricePerKg || 0,
        estimatedTotal: 0,
        message: message.trim(),
      });
      setSentId(id);
      setName('');
      setPhone('');
      setEmail('');
      setLocation('');
      setMessage('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section
        id="contact"
        className="py-16 sm:py-24 bg-[#F3EFE6] border-t border-[#E2DDD2]"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium tracking-wide uppercase text-[#2E6647]">
              Direct Trade Desk
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#113826]">
              Contact Our Plantation
            </h2>
            <p className="text-sm sm:text-base text-[#4C5F54]">
              Reach out for sample dispatches, daily estate pricing, or wholesale bulk contract enquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Business Details & Map */}
            <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#113826]">
                    {settings.businessName}
                  </h3>
                  <p className="text-sm text-[#4C5F54] mt-1">{settings.address}</p>
                </div>

                <dl className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#C88A1E] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs text-[#4C5F54]">Plantation Location</dt>
                      <dd className="font-medium text-[#14241C]">{settings.plantationLocation}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#C88A1E] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs text-[#4C5F54]">Contact Number</dt>
                      <dd className="font-mono text-[#14241C]">
                        {settings.contactNumber || 'Configured in Admin Website Settings'}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#C88A1E] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs text-[#4C5F54]">Email Address</dt>
                      <dd className="text-[#14241C]">
                        {settings.email || 'Configured in Admin Website Settings'}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#C88A1E] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs text-[#4C5F54]">Business Working Hours</dt>
                      <dd className="text-[#14241C]">{settings.workingHours}</dd>
                    </div>
                  </div>
                </dl>

                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors min-h-[44px]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp ({settings.whatsappNumber})
                  </a>
                ) : (
                  <div className="p-3 rounded-lg bg-[#FAF8F3] border border-[#E2DDD2] text-xs text-[#4C5F54]">
                    WhatsApp number is not configured yet. Administrators can set the business WhatsApp number in Admin Dashboard &gt; Website Settings.
                  </div>
                )}
              </div>

              {/* Google Maps Location */}
              <div className="space-y-2 pt-4 border-t border-[#EFECE4]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#354A3E]">Google Maps Location</span>
                  {settings.mapsDirectionsUrl && (
                    <a
                      href={settings.mapsDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2E6647] hover:underline font-medium"
                    >
                      Open in Maps
                    </a>
                  )}
                </div>
                {settings.mapsEmbedUrl && (
                  <div className="rounded-lg overflow-hidden border border-[#E2DDD2] h-44 bg-[#EFECE4]">
                    <iframe
                      title="Plantation Google Maps Location"
                      src={settings.mapsEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7 bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                <h3 className="font-serif text-xl font-semibold text-[#113826]">
                  Send a Message or Trade Enquiry
                </h3>

                {sentId && (
                  <div className="p-4 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46] flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      Message received (Reference: <strong className="font-mono">{sentId}</strong>). Our team will reply shortly.
                    </span>
                  </div>
                )}

                {sendError && (
                  <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                    {sendError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="contact-name" className="block text-xs font-medium text-[#354A3E]">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-[#991B1B]">{errors.customerName}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="contact-phone" className="block text-xs font-medium text-[#354A3E]">
                      Mobile Number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono focus:outline-none focus:border-[#113826]"
                    />
                    {errors.mobileNumber && (
                      <p className="text-xs text-[#991B1B]">{errors.mobileNumber}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="contact-email" className="block text-xs font-medium text-[#354A3E]">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#991B1B]">{errors.email}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="contact-location" className="block text-xs font-medium text-[#354A3E]">
                      City / State *
                    </label>
                    <input
                      id="contact-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                    />
                    {errors.location && (
                      <p className="text-xs text-[#991B1B]">{errors.location}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="contact-msg" className="block text-xs font-medium text-[#354A3E]">
                    Message / Requirement Details
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share grade preference, estimated volume, or delivery destination…"
                    className="w-full p-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm focus:outline-none focus:border-[#113826]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="px-6 py-3 rounded-lg bg-[#113826] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1C4D36] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  {sending ? 'Sending…' : 'Send Contact Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#0D2B1D] text-[#D5E1DA] border-t border-[#1C4D36]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-2">
              <h3 className="font-serif text-lg font-semibold text-[#FAF8F3]">
                {settings.businessName}
              </h3>
              <p className="text-sm text-[#B6CBC0] max-w-md leading-relaxed">
                {settings.tagline}
              </p>
              <p className="text-xs text-[#9BB4A6]">{settings.plantationLocation}</p>
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-medium text-[#FAF8F3]">Navigation</p>
              <ul className="space-y-1.5 text-[#B6CBC0]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('about')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('products')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    Our Products
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('market-price')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    Market Price
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('contact')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    Contact Information
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-medium text-[#FAF8F3]">Policies &amp; Contact</p>
              <ul className="space-y-1.5 text-[#B6CBC0]">
                {settings.contactNumber && <li>Phone: {settings.contactNumber}</li>}
                {settings.email && <li>Email: {settings.email}</li>}
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-[#FAF8F3] hover:underline"
                  >
                    Terms and Conditions
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[#1C4D36] flex flex-wrap items-center justify-between gap-4 text-xs text-[#9BB4A6]">
            <span>
              © {new Date().getFullYear()} {settings.businessName}. Direct Agricultural Produce.
            </span>
            <span>
              Auction benchmarks sourced from Spices Board of India.
            </span>
          </div>
        </div>
      </footer>

      {/* Privacy Policy & Terms Modal */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
          className="fixed inset-0 z-50 bg-[#0A2116]/65 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2DDD2] rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#113826]">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
              </h3>
              <button
                type="button"
                aria-label="Close legal notice"
                onClick={() => setLegalModal(null)}
                className="p-2 rounded-lg hover:bg-[#F3EFE6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-[#4C5F54] space-y-3 leading-relaxed">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    {settings.businessName} collects customer names, mobile numbers, email addresses, and delivery locations solely to respond to cardamom purchase enquiries and fulfill direct orders.
                  </p>
                  <p>
                    Enquiry records are stored securely and accessed only by authorized plantation administrators. We do not sell or share buyer contact details with third-party marketers.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    All product prices shown on this storefront are direct plantation selling rates per kilogram (₹/KG) and are subject to final seller confirmation, lot moisture verification, and prevailing dispatch terms.
                  </p>
                  <p>
                    Official Spices Board of India daily auction figures are displayed for informational market reference only and do not constitute an obligation to match exchange auction lots.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="px-4 py-2 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
