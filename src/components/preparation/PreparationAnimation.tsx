import { Suspense, lazy, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/business';
import { PRODUCTS } from '../../data/products';
import { useWebGLCapability } from '../../hooks/useWebGLCapability';

const SugandhaPrepScene3D = lazy(() =>
  import('./SugandhaPrepScene3D').then((m) => ({ default: m.SugandhaPrepScene3D }))
);

const STEP_INGREDIENT_META = [
  'Crystal Highball · Empty chilled serving vessel',
  'Prepared Red Sugandha · Deep crimson base pour',
  'Fresh Yellow Lemon · Hand-squeezed citrus zest',
  'Chilled Sparkling Soda · Crisp effervescent layer',
  'Bar Spoon Swirl · Blended luminous ruby finish',
  'Soaked Sabja & Katora · Final chilled presentation',
];

interface PreparationAnimationProps {
  activePhase: number;
  focusPhase: number | null;
  focusNonce: number;
  replayNonce: number;
  isPlaying: boolean;
  isCompleted: boolean;
  onPhaseChange?: (phase: number) => void;
  onSelectPhase?: (phase: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onReplay: () => void;
  onComplete: () => void;
}

export function PreparationAnimation({
  activePhase,
  focusPhase,
  focusNonce,
  replayNonce,
  isPlaying,
  isCompleted,
  onPhaseChange,
  onSelectPhase,
  onPrevious,
  onNext,
  onTogglePlay,
  onReplay,
  onComplete,
}: PreparationAnimationProps) {
  const { isSoftwareGl, isMobile, prefersReducedMotion } = useWebGLCapability();
  const [contextLost, setContextLost] = useState(false);

  const phases = BUSINESS_INFO.preparation.steps;
  const clampedIdx = Math.max(0, Math.min(phases.length - 1, activePhase - 1));
  const currentProcess = phases[clampedIdx];
  const ingredientMeta = STEP_INGREDIENT_META[clampedIdx] ?? STEP_INGREDIENT_META[0];
  const fallbackDrink = PRODUCTS[0];

  const formattedStep = String(currentProcess.stepNumber).padStart(2, '0');
  const formattedTotal = String(phases.length).padStart(2, '0');

  return (
    <div className="relative mx-auto w-full max-w-[540px]">
      <div className="overflow-hidden rounded-[24px] border border-[#302727]/10 bg-[#FFFDF9] p-5 shadow-[0_18px_48px_rgba(48,39,39,0.06)] sm:p-6">
        {/* Clean Editorial Header + Step Counter */}
        <div className="mb-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-xs font-medium text-[#302727]/65">
            <span className="truncate font-semibold tracking-wide text-[#D2042D]">
              {isCompleted && activePhase === phases.length
                ? 'Final Completed Sugandha'
                : ingredientMeta}
            </span>
            <span className="whitespace-nowrap shrink-0 font-semibold tabular-nums tracking-wider text-[#302727]/60">
              {formattedStep} / {formattedTotal}
            </span>
          </div>

          <div className="min-h-[1.875rem] overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h3
                key={currentProcess.stepNumber}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="truncate font-display text-xl font-semibold tracking-tight text-[#302727] sm:text-2xl"
              >
                {currentProcess.title}
              </motion.h3>
            </AnimatePresence>
          </div>

          {/* 6-Step Segmented Preparation Progress Indicator */}
          <div
            className="grid grid-cols-6 gap-1.5 pt-0.5"
            role="group"
            aria-label="Preparation step progress"
          >
            {phases.map((step) => {
              const reached = step.stepNumber <= activePhase;
              const isCurrent = step.stepNumber === activePhase;
              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  onClick={() => onSelectPhase?.(step.stepNumber)}
                  aria-label={`Jump to step ${step.stepNumber}: ${step.title}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="group py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] rounded-xs cursor-pointer"
                >
                  <span
                    className={`block h-1.5 w-full rounded-full transition-colors duration-300 ${
                      isCurrent
                        ? 'bg-[#D2042D]'
                        : reached
                        ? 'bg-[#E6A13E]'
                        : 'bg-[#302727]/12 group-hover:bg-[#302727]/25'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Continuous Fixed-Glass Studio Stage (Seamless Warm Cream-Ivory Canvas) */}
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#302727]/8 bg-[#FBF2E6]"
          role="region"
          aria-label={`Continuous Sugandha preparation animation showing ${currentProcess.title}`}
        >
          <div className="relative z-10 h-full w-full">
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#FBF2E6] text-xs font-medium text-[#302727]/60">
                  Preparing serving glass...
                </div>
              }
            >
              <SugandhaPrepScene3D
                focusPhase={focusPhase}
                focusNonce={focusNonce}
                replayNonce={replayNonce}
                isPlaying={isPlaying}
                isSoftwareGl={isSoftwareGl}
                prefersReducedMotion={prefersReducedMotion}
                isMobile={isMobile}
                onPhaseChange={onPhaseChange}
                onComplete={onComplete}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </div>
          {contextLost && (
            <img
              src={fallbackDrink.image}
              alt={fallbackDrink.imageAlt}
              referrerPolicy="no-referrer"
              className="relative z-10 h-full w-full object-cover"
              loading="lazy"
            />
          )}
        </div>

        {/* Active Ingredient Description */}
        <div className="mt-4 min-h-[2.75rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={currentProcess.stepNumber}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm leading-relaxed text-[#302727]/85 sm:text-[15px]"
            >
              {currentProcess.description}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Interactive Playback & Step Navigation Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#302727]/10 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevious}
              disabled={activePhase <= 1}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#302727]/15 bg-white px-3 py-2 text-xs font-semibold text-[#302727] transition-colors hover:bg-[#FFF4DF] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={activePhase >= phases.length}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#302727]/15 bg-white px-3 py-2 text-xs font-semibold text-[#302727] transition-colors hover:bg-[#FFF4DF] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#302727]/15 bg-[#FFF8ED] px-3 py-2 text-xs font-semibold text-[#302727] transition-colors hover:bg-[#FFF0A8]/70 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D]"
            >
              {isPlaying && !isCompleted ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#D2042D]" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#D2042D]" aria-hidden="true" />
                  Play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2042D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B20325] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
