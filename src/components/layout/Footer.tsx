import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_INFO, getWhatsAppHref } from '../../data/business';
import { PRODUCTS } from '../../data/products';
import { NAV_ITEMS } from './Navbar';
import { Logo3D } from '../ui/Logo3D';

export function Footer() {
  const whatsappHref = getWhatsAppHref(BUSINESS_INFO.contact.whatsapp);

  return (
    <footer className="border-t border-[#D2042D]/15 bg-[#FFF9F0] text-[#302727]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Summary */}
          <div className="space-y-3.5 lg:col-span-4">
            <a
              href="#top"
              className="group inline-flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] rounded-xl"
            >
              <Logo3D sizeClass="h-14 w-14" useWebGL={false} />
              <div className="min-w-0">
                <span className="block font-display text-lg font-semibold leading-tight text-[#302727] transition-colors duration-200 group-hover:text-[#D2042D]">
                  {BUSINESS_INFO.name}
                </span>
                <span className="block text-xs font-medium text-[#D2042D]/80">
                  {BUSINESS_INFO.category}
                </span>
              </div>
            </a>
            <p className="font-dm-sans max-w-xs text-[15px] leading-relaxed text-[#4a3f3f]">
              Special Red Sugandha, fresh lemon soda, and chilled traditional
              cool drinks prepared fresh at our shop.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3.5 lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D2042D]">
              Quick Links
            </h3>
            <ul className="font-dm-sans grid grid-cols-2 gap-x-4 gap-y-2.5 text-[15px]">
              {[...NAV_ITEMS, { id: 'contact', label: 'Contact' }].map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="group inline-flex items-center gap-1.5 text-[#4a3f3f] transition-all duration-200 hover:translate-x-1 hover:text-[#D2042D]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#D2042D]/30 transition-all duration-200 group-hover:scale-125 group-hover:bg-[#D2042D]"
                    />
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Available Drinks */}
          <div className="space-y-3.5 lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D2042D]">
              Available Drinks
            </h3>
            <ul className="font-dm-sans space-y-2 text-[15px] tabular-nums">
              {PRODUCTS.map((product) => (
                <li key={product.id}>
                  <a
                    href="#products"
                    className="group flex items-baseline justify-between gap-3 rounded-lg px-2 py-1 -mx-2 text-[#4a3f3f] transition-colors duration-200 hover:bg-[#FCE1E6]/45 hover:text-[#4a3f3f]"
                  >
                    <span className="transition-colors duration-200 group-hover:text-[#D2042D]">
                      {product.name}
                    </span>
                    <span className="shrink-0 font-semibold text-[#4a3f3f]">
                      {product.priceLabel}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit & Connect */}
          <div className="space-y-3.5 lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D2042D]">
              Visit &amp; Connect
            </h3>
            <div className="font-dm-sans space-y-2.5 text-[15px] leading-relaxed text-[#4a3f3f]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-[#D2042D]" aria-hidden="true" />
                <span>{BUSINESS_INFO.contact.address ?? 'Shop address (update pending)'}</span>
              </p>
              <p className="flex items-start gap-2 tabular-nums">
                <Phone className="mt-1 h-3.5 w-3.5 shrink-0 text-[#D2042D]" aria-hidden="true" />
                <span>{BUSINESS_INFO.contact.phone ?? 'Phone number (update pending)'}</span>
              </p>
            </div>
            <div className="pt-1">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D2042D] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#A80324] hover:shadow-md"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp Us
                </a>
              ) : (
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D2042D] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#A80324] hover:shadow-md"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Contact Details
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#302727]/10 pt-5 flex flex-col gap-2 text-xs text-[#302727]/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {BUSINESS_INFO.name}. All rights reserved.
          </p>
          <p className="font-medium text-[#302727]/75">{BUSINESS_INFO.category}</p>
        </div>
      </div>
    </footer>
  );
}
