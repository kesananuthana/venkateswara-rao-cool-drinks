import { useState } from 'react';
import { ArrowUpRight, GlassWater } from 'lucide-react';
import type { CardTint, DrinkProduct } from '../../data/products';

interface ProductCardProps {
  product: DrinkProduct;
  onSelectOrder: (productName: string) => void;
}

const tintBgClasses: Record<CardTint, string> = {
  'light-cherry': 'bg-[#FCE1E6]',
  'pale-yellow': 'bg-[#FFF0A8]/80',
  'warm-cream': 'bg-[#FFF9F0] border border-[#302727]/10',
};

export function ProductCard({ product, onSelectOrder }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const cardSurface = product.isFeatured
    ? 'bg-[#FCE1E6] ring-2 ring-[#D2042D]/40 shadow-[0_14px_34px_rgba(210,4,45,0.12)]'
    : `${tintBgClasses[product.cardTint]} shadow-[0_8px_24px_rgba(48,39,39,0.05)]`;

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-3xl p-4 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(48,39,39,0.10)] ${cardSurface}`}
    >
      {/* Uniform 4:3 Product Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white/80">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.imageAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#FCE1E6] to-[#FFF0A8]/60 p-4 text-center">
            <GlassWater className="h-9 w-9 text-[#D2042D]" aria-hidden="true" />
            <span className="font-display text-sm font-semibold text-[#302727]">
              {product.name}
            </span>
          </div>
        )}
      </div>

      {/* Product Metadata & Copy */}
      <div className="flex flex-1 flex-col justify-between pt-4 px-1">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-[#302727]/65">
            {product.isFeatured ? (
              <span className="font-semibold text-[#D2042D]">House Special · Freshly Mixed</span>
            ) : product.isBottle ? (
              <span>Take-Home Bottle</span>
            ) : (
              <span>Served Chilled</span>
            )}
          </p>

          <h3 className="font-display text-xl font-semibold leading-snug text-[#302727]">
            {product.name}
          </h3>

          <p className="text-base font-bold text-[#D2042D] tabular-nums">
            <span>{product.priceLabel}</span>
            {product.unitLabel && (
              <span className="ml-1 text-sm font-medium text-[#302727]/70">
                {product.unitLabel}
              </span>
            )}
          </p>

          <p className="text-sm leading-relaxed text-[#302727]/80">
            {product.description}
          </p>
        </div>

        <div className="pt-5">
          <button
            type="button"
            onClick={() => onSelectOrder(product.name)}
            className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] ${
              product.isFeatured
                ? 'bg-[#D2042D] text-white hover:bg-[#A80324]'
                : 'bg-white text-[#302727] hover:bg-[#D2042D] hover:text-white border border-[#302727]/10'
            }`}
          >
            <span>Contact to Order</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
