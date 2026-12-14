import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/business';
import { Button } from '../ui/Button';

function AnimatedSugandhaShowcase() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  // Smooth spring-damped 3D perspective tilt following cursor movement
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 20, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 20, mass: 0.6 });

  const rotateY = useTransform(smoothX, [-1, 1], [-8, 8]);
  const rotateX = useTransform(smoothY, [-1, 1], [6, -6]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative mx-auto flex w-full max-w-[540px] items-center justify-center select-none"
      style={{ perspective: '1100px' }}
    >
      {/* Circular Soft Blush-Pink Backdrop behind Hero Image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[48%] left-1/2 z-0 aspect-square w-[90%] max-w-[475px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/95 bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.95)_0%,rgba(253,234,239,0.78)_62%,rgba(247,209,220,0.85)_100%)] shadow-[0_24px_60px_rgba(210,4,45,0.08)]"
      />

      {/* Top-Right Sugandha Price Badge */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
        className="pointer-events-auto absolute top-2 right-2 sm:top-4 sm:right-4 z-30 rounded-2xl bg-white px-4 py-3 shadow-[0_16px_38px_rgba(48,39,39,0.10)] ring-1 ring-[#302727]/5"
      >
        <p className="text-xs font-semibold tracking-tight text-[#302727]">Sugandha</p>
        <p className="font-display text-2xl font-bold leading-tight text-[#D2042D] tabular-nums">
          ₹25
        </p>
      </motion.div>

      {/* 3D Floating Product Showcase */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { y: [0, -12, 0] }}
        transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
        style={
          prefersReducedMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        className="relative z-10 flex w-full flex-col items-center justify-center will-change-transform"
      >
        {/* Clean Transparent Sugandha Beverage Photography with Cup of Sabja */}
        <img
          src="/assets/aistudio/sugandha_hero_with_sabja.png"
          alt="Chilled Sugandha Lemon Soda bottle and refreshing red drink glass alongside a cup of soaked sabja seeds, fresh lemons, mint leaves, and ice cubes"
          className="relative z-10 w-full max-w-[520px] h-auto object-contain select-none"
        />

        {/* Natural ground contact shadow with breathing float animation */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 0.92, 1], opacity: [0.65, 0.45, 0.65] }
          }
          transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none -mt-4 h-4 w-44 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(140,8,28,0.24)_0%,rgba(48,39,39,0.08)_50%,transparent_75%)]"
        />
      </motion.div>
    </div>
  );
}

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-br from-[#FFF9F0] via-[#FFFDF8] to-[#F8DDE3]/60"
    >
      {/* Primary Background Identity: Smooth Scrolling Flat Cherry-Red Cursive "Sugandha" Typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex items-start justify-start overflow-hidden pt-16 sm:pt-20 lg:items-center lg:pt-0 select-none"
      >
        {prefersReducedMotion ? (
          <div className="flex w-full justify-center">
            <span className="whitespace-nowrap font-cursive text-[21vw] sm:text-[18.5vw] lg:text-[16.8vw] font-normal leading-[1.15] tracking-[0.02em] text-[#CF334E]/[0.05]">
              Sugandha
            </span>
          </div>
        ) : (
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
            className="flex w-max shrink-0 items-center will-change-transform"
          >
            {[0, 1].map((half) => (
              <div
                key={half}
                className="flex shrink-0 items-center gap-16 pr-16 sm:gap-24 sm:pr-24 lg:gap-32 lg:pr-32"
              >
                <span className="whitespace-nowrap font-cursive text-[21vw] sm:text-[18.5vw] lg:text-[16.8vw] font-normal leading-[1.15] tracking-[0.02em] text-[#CF334E]/[0.05]">
                  Sugandha
                </span>
                <span className="whitespace-nowrap font-cursive text-[21vw] sm:text-[18.5vw] lg:text-[16.8vw] font-normal leading-[1.15] tracking-[0.02em] text-[#CF334E]/[0.05]">
                  Sugandha
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-20">
        {/* Left Column: Brand Headline, Supporting Copy, and Primary/Secondary CTAs */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D2042D]/25 bg-[#FFF0A8]/85 px-4 py-2 text-xs font-semibold tracking-wide text-[#D2042D] shadow-xs sm:text-[13px]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D2042D]" aria-hidden="true" />
            Freshly Prepared Daily
          </div>

          <h1 className="font-display text-[clamp(40px,5.2vw,66px)] font-bold leading-[1.1] tracking-tight text-[#302727]">
            Refresh Your Day with Our{' '}
            <span className="text-[#D2042D]">Special Sugandha</span>
          </h1>

          <p className="font-hero-body max-w-[480px] text-[19px] font-normal leading-[1.6] text-[#4a3f3f]">
            {BUSINESS_INFO.hero.supportingText}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button href="#drinks" variant="primary" size="lg">
              {BUSINESS_INFO.hero.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button href="#special" variant="secondary" size="lg">
              {BUSINESS_INFO.hero.secondaryCta}
            </Button>
          </div>
        </motion.div>

        {/* Right Column: Animated Boxless Contoured Sugandha Showcase */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex items-center justify-center"
        >
          <AnimatedSugandhaShowcase />
        </motion.div>
      </div>
    </section>
  );
}
