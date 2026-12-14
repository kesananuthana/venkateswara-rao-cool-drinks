import { PRODUCTS } from '../../data/products';
import { ScrollReveal } from '../animations/ScrollReveal';
import { ProductCard } from './ProductCard';

interface ProductSectionProps {
  onSelectOrder: (productName: string) => void;
}

export function ProductSection({ onSelectOrder }: ProductSectionProps) {
  return (
    <section id="drinks" className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center space-y-3">
          <p className="text-sm font-semibold tracking-wide text-[#D2042D]">
            Our Drinks
          </p>
          <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
            Discover Our Refreshing Drinks
          </h2>
          <p className="text-base text-[#302727]/75 sm:text-lg">
            Explore our refreshing drink collection and find your favourite.
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((product, idx) => (
            <ScrollReveal key={product.id} delay={idx * 0.05}>
              <ProductCard product={product} onSelectOrder={onSelectOrder} />
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
