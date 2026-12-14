import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, MapPin, MessageCircle, Navigation, Phone, X } from 'lucide-react';
import {
  BUSINESS_INFO,
  getMapsHref,
  getTelHref,
  getWhatsAppHref,
} from '../../data/business';
import { ScrollReveal } from '../animations/ScrollReveal';
import { Button } from '../ui/Button';

interface ContactSectionProps {
  selectedProduct: string | null;
  onClearSelectedProduct: () => void;
}

interface ContactDetailBoxProps {
  icon: ReactNode;
  iconBgClass: string;
  label: string;
  subtitle: string;
  value: string | null;
  fallbackText: string;
  href: string | null;
  external?: boolean;
  onPendingClick: () => void;
}

function ContactDetailBox({
  icon,
  iconBgClass,
  label,
  subtitle,
  value,
  fallbackText,
  href,
  external = false,
  onPendingClick,
}: ContactDetailBoxProps) {
  const cardClasses =
    'group flex w-full items-center justify-between gap-3 rounded-2xl bg-white/95 p-3.5 sm:p-4 text-left shadow-[0_10px_28px_rgba(48,39,39,0.05)] border border-[#302727]/10 transition-all duration-250 ease-out hover:-translate-y-0.5 hover:border-[#D2042D]/25 hover:bg-white hover:shadow-[0_14px_36px_rgba(210,4,45,0.10)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] focus-visible:ring-offset-2 cursor-pointer';

  const content = (
    <>
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-[#302727]/8 transition-transform duration-250 ease-out group-hover:scale-110 group-hover:rotate-3 ${iconBgClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D2042D]">
              {label}
            </p>
            {!value && (
              <span className="inline-flex items-center rounded-md bg-[#FFF0A8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#302727]">
                Coming Soon
              </span>
            )}
          </div>
          <p
            className={`mt-1 text-base sm:text-lg font-semibold tabular-nums truncate ${
              value ? 'text-[#302727]' : 'text-[#302727]/75'
            }`}
          >
            {value ?? fallbackText}
          </p>
          <p className="mt-0.5 text-xs text-[#302727]/60">{subtitle}</p>
        </div>
      </div>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FCE1E6]/45 text-[#302727]/50 transition-all duration-200 group-hover:bg-[#D2042D] group-hover:text-white">
        <ArrowUpRight
          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={cardClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onPendingClick} className={cardClasses}>
      {content}
    </button>
  );
}

export function ContactSection({
  selectedProduct,
  onClearSelectedProduct,
}: ContactSectionProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { contact } = BUSINESS_INFO;

  const telHref = getTelHref(contact.phone);
  const whatsappHref = getWhatsAppHref(contact.whatsapp, selectedProduct ?? undefined);
  const mapsHref = getMapsHref(contact.googleMapsUrl);

  const showPendingNotice = (label: string) => {
    setNotice(
      `${label} is ready to connect once the shop owner adds their live contact details.`
    );
  };

  return (
    <section
      id="contact"
      className="bg-gradient-to-br from-[#FCE1E6] via-[#FDE8EC] to-[#FCE1E6] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Side: Editorial Contact Heading, Supporting Copy & Action Buttons */}
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-semibold tracking-wide text-[#D2042D]">
              Contact Us
            </p>
            <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
              {BUSINESS_INFO.contactSection.heading}
            </h2>
            <p className="font-dm-sans max-w-[480px] text-[19px] font-normal leading-[1.6] text-[#4a3f3f]">
              {BUSINESS_INFO.contactSection.supportingText}
            </p>

            <AnimatePresence initial={false}>
              {selectedProduct && (
                <motion.div
                  key="selected-product-banner"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-[#D2042D]/15 bg-white/95 px-4 py-3 text-sm text-[#302727] shadow-sm"
                >
                  <span>
                    Selected drink inquiry:{' '}
                    <strong className="font-semibold text-[#D2042D]">
                      {selectedProduct}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={onClearSelectedProduct}
                    aria-label="Clear selected drink inquiry"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#302727]/70 transition-colors hover:bg-[#FCE1E6] hover:text-[#302727] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary Contact Actions */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              {telHref ? (
                <Button href={telHref} variant="primary" size="md" className="!rounded-full">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call Now
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  className="!rounded-full"
                  onClick={() => showPendingNotice('Call Now')}
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call Now
                </Button>
              )}

              {whatsappHref ? (
                <Button
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="md"
                  className="!rounded-full"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Us
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="md"
                  className="!rounded-full"
                  onClick={() => showPendingNotice('WhatsApp Us')}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Us
                </Button>
              )}

              {mapsHref ? (
                <Button
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="md"
                  className="!rounded-full"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  Get Directions
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="md"
                  className="!rounded-full"
                  onClick={() => showPendingNotice('Get Directions')}
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  Get Directions
                </Button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {notice && (
                <motion.div
                  key="contact-status-notice"
                  role="status"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="flex max-w-lg items-start justify-between gap-3 rounded-xl border border-[#D2042D]/15 bg-white/95 px-4 py-3 text-sm font-medium text-[#302727] shadow-sm"
                >
                  <p className="leading-relaxed">{notice}</p>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss status notice"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#302727]/60 transition-colors hover:bg-[#FCE1E6] hover:text-[#302727] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Side: Phone Number, WhatsApp Number & Shop Address in Clear Interactive Cards */}
          <div className="lg:col-span-6 space-y-4">
            <ContactDetailBox
              icon={<Phone className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[#FCE1E6] text-[#D2042D]"
              label="Phone Number"
              subtitle="Direct shop line for bottle & drink inquiries"
              value={contact.phone}
              fallbackText="Phone number placeholder — update pending"
              href={telHref}
              onPendingClick={() => showPendingNotice('Phone Number')}
            />

            <ContactDetailBox
              icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[#FFF0A8] text-[#302727]"
              label="WhatsApp Number"
              subtitle="Quick chat for fresh Sugandha & party orders"
              value={contact.whatsapp}
              fallbackText="WhatsApp number placeholder — update pending"
              href={whatsappHref}
              external
              onPendingClick={() => showPendingNotice('WhatsApp Number')}
            />

            <ContactDetailBox
              icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[#FCE1E6] text-[#D2042D]"
              label="Shop Address"
              subtitle="Visit our cool drinks counter in person"
              value={contact.address}
              fallbackText="Shop address placeholder — update pending"
              href={mapsHref}
              external
              onPendingClick={() => showPendingNotice('Shop Address')}
            />
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
