import { Citrus, Droplets, GlassWater, Package } from 'lucide-react';
import { BUSINESS_INFO, type WhyChooseFeature } from '../../data/business';
import { ScrollReveal } from '../animations/ScrollReveal';

const iconMap: Record<WhyChooseFeature['iconKey'], typeof GlassWater> = {
  sugandha: Droplets,
  variety: GlassWater,
  fresh: Citrus,
  bottle: Package,
};

export function WhyChooseUs() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center space-y-3">
          <p className="text-sm font-semibold tracking-wide text-[#D2042D]">
            Why Choose Us
          </p>
          <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
            {BUSINESS_INFO.whyChooseUs.heading}
          </h2>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_INFO.whyChooseUs.features.map((feature, idx) => {
            const Icon = iconMap[feature.iconKey];
            const cardTint =
              idx % 2 === 0 ? 'bg-[#FFF9F0]' : 'bg-[#FCE1E6]/55';

            return (
              <ScrollReveal key={feature.id} delay={idx * 0.06}>
                <div
                  className={`flex h-full flex-col rounded-3xl p-6 border border-[#302727]/8 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(48,39,39,0.08)] ${cardTint}`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#D2042D] shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-[#302727]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#302727]/80">
                    {feature.description}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
