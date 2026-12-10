import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { BusinessSettings } from '../types/domain';

interface NavbarProps {
  settings: BusinessSettings;
  activeView: 'storefront' | 'admin';
  isAdminSignedIn: boolean;
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  onBackToStorefront: () => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'products', label: 'Our Products' },
  { id: 'market-price', label: 'Live Market Price' },
  { id: 'available-stock', label: 'Available Stock' },
  { id: 'contact', label: 'Contact Us' },
];

export function Navbar({
  settings,
  activeView,
  isAdminSignedIn,
  onNavigateSection,
  onOpenAdmin,
  onBackToStorefront,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    if (activeView !== 'storefront') {
      onBackToStorefront();
      setTimeout(() => onNavigateSection(sectionId), 60);
    } else {
      onNavigateSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E2DDD2]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Logo & Business Name */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#113826]"
        >
          {settings.logoUrl && !logoError ? (
            <img
              src={settings.logoUrl}
              alt={`${settings.businessName} logo`}
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-8 h-8 rounded-md object-cover border border-[#E2DDD2] shrink-0"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-md bg-[#113826] text-[#FAF8F3] flex items-center justify-center font-serif font-semibold text-sm shrink-0"
            >
              {settings.businessName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="font-serif text-base sm:text-lg font-semibold tracking-tight text-[#113826] truncate lg:overflow-visible lg:whitespace-nowrap">
            {settings.businessName}
          </span>
        </a>

        {/* Zone 2: Clean Text Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-[#354A3E]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#113826] hover:underline underline-offset-4 decoration-[#C88A1E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#113826]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {activeView === 'admin' ? (
            <button
              type="button"
              onClick={onBackToStorefront}
              className="px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#113826] text-[#FAF8F3] hover:bg-[#1C4D36] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              View Storefront
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#113826] text-[#FAF8F3] hover:bg-[#1C4D36] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {isAdminSignedIn ? 'Dashboard' : 'Admin Login'}
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg border border-[#D8D1C4] text-[#113826] hover:bg-[#F3EFE6] min-w-[40px] min-h-[40px] flex items-center justify-center shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2DDD2] bg-[#FAF8F3] px-4 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              className="block px-3 py-3 rounded-lg text-base font-medium text-[#14241C] hover:bg-[#EFECE4] min-h-[44px]"
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
