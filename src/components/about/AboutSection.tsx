import { BUSINESS_INFO } from '../../data/business';
import { ScrollReveal } from '../animations/ScrollReveal';

function AboutImageShowcase() {
  return (
    <div className="mx-auto flex w-full max-w-[540px] items-center justify-center">
      <img
        src="/assets/aistudio/sugandha_stall_transparent.png"
        alt="Venkateswara Rao Cool Drinks Sugandha stall with friendly shopkeeper pouring chilled Red Sugandha beside Sugandha bottles and fresh yellow lemons"
        className="w-full max-w-[500px] h-auto object-contain select-none"
      />
    </div>
  );
}

export function AboutSection() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-gradient-to-br from-[#FFF6E5] via-[#FFFDF8] to-[#F8DDE3]/55 py-16 sm:py-20 lg:py-24"
    >
      {/* Ambient Warm Golden & Light-Cherry Section Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#FFF0A8]/65 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/4 h-72 w-72 -translate-y-1/2 rounded-full bg-[#FCE1E6]/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#F8DDE3]/55 blur-3xl"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Image Showcase */}
        <ScrollReveal className="lg:col-span-6 flex items-center justify-center">
          <AboutImageShowcase />
        </ScrollReveal>

        {/* Right Editorial Content Column */}
        <ScrollReveal delay={0.08} className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-lg bg-[#F8DDE3] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#D2042D]">
              About Us
            </span>
            <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
              {BUSINESS_INFO.about.heading}
            </h2>
          </div>

          <p className="font-dm-sans max-w-[480px] text-[19px] font-normal leading-[1.6] text-[#4a3f3f]">
            {BUSINESS_INFO.about.description}
          </p>

          <ul className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
            {BUSINESS_INFO.about.highlights.map((point) => (
              <li
                key={point}
                className="flex items-center gap-3 rounded-2xl border border-[#D2042D]/10 bg-white p-[20px] shadow-[0_8px_24px_rgba(48,39,39,0.04)] transition-colors hover:border-[#D2042D]/25 hover:bg-[#FFF8ED]"
              >
                <span
                  aria-hidden="true"
                  className="font-dm-sans flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8DDE3] text-[15px] font-bold text-[#D2042D]"
                >
                  ✓
                </span>
                <span className="font-dm-sans text-[16px] font-medium leading-snug text-[#302727]">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </div>
    </section>
  );
}
