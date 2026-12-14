import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/business';
import { Button } from '../ui/Button';
import { Logo3D } from '../ui/Logo3D';

export interface NavItem {
  id: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'drinks', label: 'Our Drinks' },
  { id: 'preparation', label: 'Preparation' },
  { id: 'special', label: 'Our Special' },
];

interface NavbarProps {
  activeSection: string;
  onNavigate?: (sectionId: string) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigate?.(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 border-b border-[#302727]/8 shadow-[0_1px_12px_rgba(48,39,39,0.04)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <a
          href="#home"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-2.5 text-[#302727] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] rounded-lg"
        >
          <Logo3D sizeClass="h-12 w-12" />
          <span className="font-display text-base sm:text-lg font-semibold tracking-tight whitespace-nowrap shrink-0">
            {BUSINESS_INFO.name}
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#302727]/75"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-1 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] rounded ${
                  isActive
                    ? 'text-[#D2042D] font-semibold'
                    : 'hover:text-[#D2042D]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#D2042D] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action & Mobile Drawer Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block">
            <Button
              href="#contact"
              variant="primary"
              size="sm"
              onClick={() => handleLinkClick('contact')}
            >
              Contact Us
            </Button>
          </div>
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#302727]/12 text-[#302727] lg:hidden hover:bg-[#FCE1E6]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#302727]/8 bg-white px-4 py-4 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {[...NAV_ITEMS, { id: 'contact', label: 'Contact' }].map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => handleLinkClick(item.id)}
                  className={`flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#FCE1E6] text-[#D2042D] font-semibold'
                      : 'text-[#302727] hover:bg-[#FFF9F0]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-2 sm:hidden">
              <Button
                href="#contact"
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => handleLinkClick('contact')}
              >
                Contact Us
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
