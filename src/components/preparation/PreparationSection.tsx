import { useCallback, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Citrus, Droplets, GlassWater, Leaf, RefreshCw, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/business';
import { ScrollReveal } from '../animations/ScrollReveal';
import { PreparationAnimation } from './PreparationAnimation';

const PROCESS_ICONS = [GlassWater, Droplets, Citrus, Sparkles, RefreshCw, Leaf];

export function PreparationSection() {
  const steps = BUSINESS_INFO.preparation.steps;
  const [activePhase, setActivePhase] = useState<number>(1);
  const [focusPhase, setFocusPhase] = useState<number | null>(null);
  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();

  const jumpToPhase = useCallback((phaseNumber: number) => {
    const clamped = Math.max(1, Math.min(steps.length, phaseNumber));
    setActivePhase(clamped);
    setFocusPhase(clamped);
    setFocusNonce((n) => n + 1);
    setIsCompleted(false);
  }, [steps.length]);

  const handlePrevious = useCallback(() => {
    jumpToPhase(activePhase - 1);
  }, [activePhase, jumpToPhase]);

  const handleNext = useCallback(() => {
    jumpToPhase(activePhase + 1);
  }, [activePhase, jumpToPhase]);

  const handleReplay = useCallback(() => {
    setActivePhase(1);
    setFocusPhase(1);
    setReplayNonce((n) => n + 1);
    setIsCompleted(false);
    setIsPlaying(true);
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isCompleted) {
      handleReplay();
      return;
    }
    setIsPlaying((prev) => !prev);
  }, [handleReplay, isCompleted]);

  const handlePhaseChange = useCallback((phase: number) => {
    setActivePhase(phase);
    if (phase < steps.length) {
      setIsCompleted(false);
    }
  }, [steps.length]);

  const handleComplete = useCallback(() => {
    setIsCompleted(true);
    setIsPlaying(false);
  }, []);

  return (
    <section
      id="preparation"
      className="relative overflow-hidden bg-gradient-to-b from-[#FFF9F0] via-[#FFF4DF] to-[#FFF9F0] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center space-y-3">
          <p className="text-sm font-semibold tracking-wide text-[#D2042D]">
            Our Preparation
          </p>
          <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
            {BUSINESS_INFO.preparation.heading}
          </h2>
          <p className="font-dm-sans mx-auto max-w-[480px] text-[19px] font-normal leading-[1.6] text-[#4a3f3f]">
            {BUSINESS_INFO.preparation.supportingText}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left-Side 6 Interactive Preparation Steps */}
          <div className="lg:col-span-7 space-y-3">
            {steps.map((phase, index) => {
              const isActive = activePhase === phase.stepNumber;
              const isDone = phase.stepNumber < activePhase || (isCompleted && phase.stepNumber === steps.length);
              const Icon = PROCESS_ICONS[index % PROCESS_ICONS.length];
              const stepNum = String(phase.stepNumber).padStart(2, '0');

              return (
                <motion.button
                  key={phase.stepNumber}
                  type="button"
                  onClick={() => jumpToPhase(phase.stepNumber)}
                  aria-pressed={isActive}
                  whileHover={prefersReducedMotion ? undefined : { x: 4, scale: 1.004 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`relative flex w-full items-start gap-4 overflow-hidden rounded-2xl p-5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2042D] ${
                    isActive
                      ? 'shadow-[0_12px_30px_rgba(210,4,45,0.12)]'
                      : 'border border-[#D2042D]/10 bg-white/95 shadow-xs hover:bg-[#FFF0A8]/45'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="prepActiveStepHighlight"
                      aria-hidden="true"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                      className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FCE1E6] via-[#FFF0A8]/55 to-[#FFF8ED] ring-1 ring-inset ring-[#D2042D]/35"
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'scale-105 bg-[#D2042D] text-white shadow-sm'
                        : isDone
                        ? 'bg-[#FCE1E6] text-[#D2042D]'
                        : 'bg-[#FFF0A8] text-[#D2042D]'
                    }`}
                  >
                    {isDone && !isActive ? (
                      <Check className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="relative z-10 min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-[#302727] transition-colors duration-200">
                        {stepNum}. {phase.title}
                      </h3>
                      <span className="text-xs font-medium tabular-nums text-[#302727]/50">
                        {isActive ? 'Active' : isDone ? 'Added' : ''}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#302727]/80">
                      {phase.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Right-Side Sticky Continuous Single-Glass Preparation Experience */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <PreparationAnimation
              activePhase={activePhase}
              focusPhase={focusPhase}
              focusNonce={focusNonce}
              replayNonce={replayNonce}
              isPlaying={isPlaying}
              isCompleted={isCompleted}
              onPhaseChange={handlePhaseChange}
              onSelectPhase={jumpToPhase}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onTogglePlay={handleTogglePlay}
              onReplay={handleReplay}
              onComplete={handleComplete}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
