import { useEffect, useRef } from 'react';

export interface SugandhaPrepScene3DProps {
  focusPhase: number | null;
  focusNonce: number;
  replayNonce: number;
  isPlaying: boolean;
  isSoftwareGl?: boolean;
  prefersReducedMotion: boolean;
  isMobile?: boolean;
  onPhaseChange?: (phase: number) => void;
  onComplete?: () => void;
  onContextLost?: () => void;
}

// Logical canvas coordinates matching public/assets/aistudio/prep_studio_glass.jpg (1200 x 896)
const STAGE_W = 1200;
const STAGE_H = 896;

// Fixed crystal glass coordinates measured directly from prep_studio_glass.jpg
const GLASS_CX = 600;
const GLASS_RIM_Y = 252;
const GLASS_RIM_RX = 119;
const GLASS_RIM_RY = 9.5;
const GLASS_FLOOR_Y = 628;
const GLASS_FLOOR_RX = 110;
const GLASS_FLOOR_RY = 13.5;
const LIQUID_TOP_FULL_Y = 278; // 95% full drink height

// Continuous 6-step timeline (~19.5s total)
const TOTAL_DURATION = 19.5;
const PHASE_WINDOWS = [
  { phase: 1, start: 0.0, end: 2.4 }, // 1. Take a Serving Glass (empty studio crystal glass)
  { phase: 2, start: 2.4, end: 5.8 }, // 2. Add Prepared Red Sugandha
  { phase: 3, start: 5.8, end: 8.8 }, // 3. Squeeze Fresh Lemon
  { phase: 4, start: 8.8, end: 12.6 }, // 4. Pour Soda (layered syrup + fizz + ice)
  { phase: 5, start: 12.6, end: 15.8 }, // 5. Mix Thoroughly (bar spoon swirl & blend)
  { phase: 6, start: 15.8, end: TOTAL_DURATION }, // 6. Add Sabja & Katora + Garnish
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function getInnerHalfW(y: number): number {
  const t = clamp((y - GLASS_RIM_Y) / (GLASS_FLOOR_Y - GLASS_RIM_Y), 0, 1);
  return lerp(GLASS_RIM_RX, GLASS_FLOOR_RX, t);
}

function getOuterHalfW(y: number): number {
  const t = clamp((y - GLASS_RIM_Y) / (702 - GLASS_RIM_Y), 0, 1);
  return lerp(131, 123, t);
}

function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface BubbleParticle {
  xNorm: number; // -1..1
  speed: number;
  phase: number;
  radius: number;
  wobbleAmp: number;
}

interface SabjaParticle {
  xNorm: number;
  yNorm: number; // 0..1 inside liquid column
  angle: number;
  scale: number;
  phase: number;
  speed: number;
  topBand: boolean;
}

interface KatoraParticle {
  xNorm: number;
  yNorm: number;
  rx: number;
  ry: number;
  angle: number;
  phase: number;
}

interface CondensationDrop {
  xNorm: number; // -0.96..0.96 across outer glass width
  y: number;
  r: number;
  stretch: number;
  rivuletLen: number;
}

interface LemonDrop {
  xOffset: number;
  phase: number;
  speed: number;
  size: number;
}

interface IceCubeSpec {
  imgIdx: number;
  xOffset: number;
  depthOffset: number; // vertical offset below surfaceY
  size: number;
  baseAngle: number;
  opacity: number;
}

const ICE_SPECS: IceCubeSpec[] = [
  { imgIdx: 0, xOffset: -44, depthOffset: 54, size: 112, baseAngle: -0.22, opacity: 0.78 },
  { imgIdx: 1, xOffset: 42, depthOffset: 46, size: 108, baseAngle: 0.25, opacity: 0.8 },
  { imgIdx: 2, xOffset: -4, depthOffset: 94, size: 102, baseAngle: 0.11, opacity: 0.72 },
];

function traceGlassInteriorClip(ctx: CanvasRenderingContext2D, topY: number) {
  const topHW = getInnerHalfW(topY);
  const t = clamp((topY - GLASS_RIM_Y) / (GLASS_FLOOR_Y - GLASS_RIM_Y), 0, 1);
  const topRy = lerp(GLASS_RIM_RY, GLASS_FLOOR_RY, t);
  ctx.beginPath();
  ctx.moveTo(GLASS_CX - topHW, topY);
  ctx.lineTo(GLASS_CX - GLASS_FLOOR_RX, GLASS_FLOOR_Y);
  ctx.ellipse(GLASS_CX, GLASS_FLOOR_Y, GLASS_FLOOR_RX, GLASS_FLOOR_RY, 0, Math.PI, 0, true);
  ctx.lineTo(GLASS_CX + topHW, topY);
  ctx.ellipse(GLASS_CX, topY, topHW, topRy, 0, 0, Math.PI, true);
  ctx.closePath();
}

function buildSpecularHighlightBuffer(stageImg: HTMLImageElement): HTMLCanvasElement {
  const buf = document.createElement('canvas');
  buf.width = STAGE_W;
  buf.height = STAGE_H;
  const bctx = buf.getContext('2d');
  if (!bctx) return buf;

  bctx.drawImage(stageImg, 0, 0, STAGE_W, STAGE_H);
  const imgData = bctx.getImageData(0, 0, STAGE_W, STAGE_H);
  const d = imgData.data;

  for (let y = 0; y < STAGE_H; y++) {
    const insideVertical = y >= 246 && y <= 706;
    const outerHW = getOuterHalfW(y);
    for (let x = 0; x < STAGE_W; x++) {
      const idx = (y * STAGE_W + x) * 4;
      if (!insideVertical || Math.abs(x - GLASS_CX) > outerHW + 2) {
        d[idx + 3] = 0;
        continue;
      }

      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const lum = (r + g + b) / 3;
      const distNorm = Math.abs(x - GLASS_CX) / outerHW;

      // Preserve crisp window highlights on the left wall, specular edge on right wall, and thick base highlights
      const edgeHighlightBoost = smoothstep(0.68, 0.98, distNorm) * 0.45;
      const threshold = 218 - edgeHighlightBoost * 24;
      const strength = clamp((lum - threshold) / 36, 0, 1);
      const bottomBoost = y > 626 ? 0.55 : 1.0;

      // Pure warm-white studio specular layer for 'screen' compositing
      d[idx] = 255;
      d[idx + 1] = 252;
      d[idx + 2] = 247;
      d[idx + 3] = Math.round(strength * (0.58 + edgeHighlightBoost * 0.6) * bottomBoost * 255);
    }
  }

  bctx.putImageData(imgData, 0, 0);
  return buf;
}

export function SugandhaPrepScene3D({
  focusPhase,
  focusNonce,
  replayNonce,
  isPlaying,
  prefersReducedMotion,
  onPhaseChange,
  onComplete,
}: SugandhaPrepScene3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isPlayingRef = useRef(isPlaying);
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onCompleteRef = useRef(onComplete);

  isPlayingRef.current = isPlaying;
  prefersReducedMotionRef.current = prefersReducedMotion;
  onPhaseChangeRef.current = onPhaseChange;
  onCompleteRef.current = onComplete;

  const timelineRef = useRef({
    clock: prefersReducedMotion ? TOTAL_DURATION - 0.4 : 0.0,
    lastPhase: prefersReducedMotion ? 6 : 1,
    completedNotified: false,
  });

  const lastFocusNonceRef = useRef(focusNonce);
  useEffect(() => {
    if (focusPhase !== null && focusNonce !== lastFocusNonceRef.current) {
      lastFocusNonceRef.current = focusNonce;
      const win = PHASE_WINDOWS.find((w) => w.phase === focusPhase);
      if (win) {
        timelineRef.current.clock = isPlayingRef.current
          ? win.start + 0.05
          : Math.max(win.start, win.end - 0.35);
        timelineRef.current.completedNotified = false;
      }
    }
  }, [focusPhase, focusNonce]);

  const lastReplayNonceRef = useRef(replayNonce);
  useEffect(() => {
    if (replayNonce !== lastReplayNonceRef.current) {
      lastReplayNonceRef.current = replayNonce;
      timelineRef.current.clock = 0.0;
      timelineRef.current.lastPhase = 1;
      timelineRef.current.completedNotified = false;
    }
  }, [replayNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Preload photographic studio glass + crisp extracted ingredient assets
    const loadImg = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    let stageImg: HTMLImageElement | null = null;
    let specCanvas: HTMLCanvasElement | null = null;
    let lemonSqueezeImg: HTMLImageElement | null = null;
    let barSpoonImg: HTMLImageElement | null = null;
    let garnishImg: HTMLImageElement | null = null;
    let iceImgs: HTMLImageElement[] = [];

    let disposed = false;

    Promise.all([
      loadImg('/assets/aistudio/prep_studio_glass.jpg'),
      loadImg('/assets/aistudio/prep_lemon_squeeze.png'),
      loadImg('/assets/aistudio/prep_bar_spoon.png'),
      loadImg('/assets/aistudio/prep_lemon_garnish.png'),
      loadImg('/assets/aistudio/prep_ice_cube_1.png'),
      loadImg('/assets/aistudio/prep_ice_cube_2.png'),
      loadImg('/assets/aistudio/prep_ice_cube_3.png'),
    ])
      .then(([sImg, lSq, spoon, garn, ice1, ice2, ice3]) => {
        if (disposed) return;
        stageImg = sImg;
        specCanvas = buildSpecularHighlightBuffer(sImg);
        lemonSqueezeImg = lSq;
        barSpoonImg = spoon;
        garnishImg = garn;
        iceImgs = [ice1, ice2, ice3];
      })
      .catch(() => {
        // Assets gracefully omitted if blocked offline
      });

    // Deterministic particle fields
    const rand = createSeededRandom(314159);

    const bubbles: BubbleParticle[] = Array.from({ length: 96 }, () => ({
      xNorm: (rand() - 0.5) * 1.76,
      speed: 0.24 + rand() * 0.42,
      phase: rand(),
      radius: 1.3 + rand() * 2.7,
      wobbleAmp: 2.5 + rand() * 5.0,
    }));

    const sabjaSeeds: SabjaParticle[] = Array.from({ length: 145 }, (_, idx) => {
      const topBand = idx >= 98;
      return {
        xNorm: (rand() - 0.5) * 1.72,
        yNorm: topBand ? 0.8 + rand() * 0.17 : 0.05 + rand() * 0.76,
        angle: (rand() - 0.5) * 1.2,
        scale: 0.85 + rand() * 0.38,
        phase: rand() * Math.PI * 2,
        speed: 0.9 + rand() * 1.1,
        topBand,
      };
    });

    const katoraChunks: KatoraParticle[] = Array.from({ length: 18 }, (_, idx) => ({
      xNorm: (rand() - 0.5) * 1.56,
      yNorm: 0.1 + (idx / 18) * 0.82,
      rx: 8 + rand() * 6,
      ry: 6 + rand() * 5,
      angle: rand() * Math.PI,
      phase: rand() * Math.PI * 2,
    }));

    const condensation: CondensationDrop[] = Array.from({ length: 115 }, (_, idx) => ({
      xNorm: (rand() - 0.5) * 1.84,
      y: 286 + rand() * 342,
      r: idx % 9 === 0 ? 3.2 + rand() * 1.6 : 1.3 + rand() * 1.7,
      stretch: idx % 9 === 0 ? 1.38 : 1.1,
      rivuletLen: idx % 19 === 0 ? 22 + rand() * 26 : 0,
    }));

    const lemonDrops: LemonDrop[] = Array.from({ length: 8 }, (_, idx) => ({
      xOffset: (idx - 3.5) * 5.5,
      phase: idx * 0.14,
      speed: 1.9 + (idx % 3) * 0.22,
      size: 4.0 + (idx % 2) * 1.4,
    }));

    const state = {
      fill: prefersReducedMotionRef.current ? 0.95 : 0.0,
      layerMix: prefersReducedMotionRef.current ? 1.0 : 0.0,
      citrus: prefersReducedMotionRef.current ? 1.0 : 0.0,
      foamOpacity: 0.0,
      spoonLift: 1.0,
      sabjaDrop: prefersReducedMotionRef.current ? 1.0 : 0.0,
      garnishScale: prefersReducedMotionRef.current ? 1.0 : 0.0,
      condensationAlpha: prefersReducedMotionRef.current ? 1.0 : 0.0,
      elapsed: 0.0,
    };

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(parent.clientWidth, 1);
      const h = Math.max(parent.clientHeight, 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let rafId = 0;
    let lastTime = performance.now();

    function renderFrame() {
      if (disposed || !ctx || !canvas) return;
      resizeCanvas();

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const tl = timelineRef.current;
      state.elapsed += dt;
      const t = state.elapsed;

      if (prefersReducedMotionRef.current) {
        tl.clock = TOTAL_DURATION - 0.4;
      } else if (isPlayingRef.current) {
        if (tl.clock < TOTAL_DURATION) {
          tl.clock = Math.min(TOTAL_DURATION, tl.clock + dt);
        }
        if (tl.clock >= TOTAL_DURATION && !tl.completedNotified) {
          tl.completedNotified = true;
          onCompleteRef.current?.();
        }
      }

      const c = tl.clock;
      let activePhase = 6;
      for (let i = 0; i < PHASE_WINDOWS.length; i++) {
        if (c >= PHASE_WINDOWS[i].start && c < PHASE_WINDOWS[i].end) {
          activePhase = PHASE_WINDOWS[i].phase;
          break;
        }
      }
      if (activePhase !== tl.lastPhase) {
        tl.lastPhase = activePhase;
        onPhaseChangeRef.current?.(activePhase);
      }

      const p2 = clamp((c - 2.4) / 3.0, 0, 1);
      const p3 = clamp((c - 5.8) / 2.6, 0, 1);
      const p4 = clamp((c - 8.8) / 3.4, 0, 1);
      const p5 = clamp((c - 12.6) / 2.8, 0, 1);
      const p6 = clamp((c - 15.8) / 2.6, 0, 1);

      const targetFill = 0.38 * p2 + 0.08 * p3 + 0.45 * p4 + 0.04 * p6;
      const targetLayerMix = p5;
      const targetCitrus = p3;
      const targetFoam =
        activePhase === 4
          ? smoothstep(0.12, 0.88, p4) * 0.85
          : activePhase === 5
          ? (1 - p5) * 0.65
          : 0.1 * (1 - p6 * 0.6);

      const dampLambda = prefersReducedMotionRef.current ? 24 : 7.8;
      state.fill = damp(state.fill, targetFill, dampLambda, dt);
      state.layerMix = damp(state.layerMix, targetLayerMix, dampLambda, dt);
      state.citrus = damp(state.citrus, targetCitrus, dampLambda, dt);
      state.foamOpacity = damp(state.foamOpacity, targetFoam, 5.5, dt);
      state.sabjaDrop = damp(state.sabjaDrop, p6, 4.8, dt);
      state.garnishScale = damp(
        state.garnishScale,
        activePhase === 6 && p6 > 0.3 ? 1.0 : 0.0,
        5.5,
        dt
      );
      state.condensationAlpha = damp(
        state.condensationAlpha,
        state.fill > 0.56 ? clamp((state.fill - 0.56) * 2.6, 0, 1) : 0.0,
        4.2,
        dt
      );

      // Compute responsive cover scaling from 1200x896 studio coordinates to physical canvas pixels
      const cw = canvas.width;
      const ch = canvas.height;
      const baseScale = Math.max(cw / STAGE_W, ch / STAGE_H);

      // Subtle smooth editorial zoom during final Step 6 presentation
      const camZoom =
        prefersReducedMotionRef.current || activePhase !== 6
          ? 1.0
          : 1.0 + 0.065 * smoothstep(0.25, 1.0, p6);
      const zoomScale = baseScale * camZoom;
      const anchorY = 475; // focus midpoint of the glass
      const ox = cw * 0.5 - GLASS_CX * zoomScale;
      const oy = ch * (anchorY / STAGE_H) - anchorY * zoomScale;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#EBDDC9';
      ctx.fillRect(0, 0, cw, ch);

      ctx.setTransform(zoomScale, 0, 0, zoomScale, ox, oy);

      // 1. Base studio photograph (empty crystal glass on travertine pedestal)
      if (!stageImg) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      ctx.drawImage(stageImg, 0, 0, STAGE_W, STAGE_H);

      const surfaceY = lerp(GLASS_FLOOR_Y - 2, LIQUID_TOP_FULL_Y, state.fill);
      const surfaceHW = getInnerHalfW(surfaceY);
      const surfaceRy = lerp(
        GLASS_FLOOR_RY,
        GLASS_RIM_RY,
        clamp((surfaceY - GLASS_FLOOR_Y) / (GLASS_RIM_Y - GLASS_FLOOR_Y), 0, 1)
      );
      const liquidVisible = state.fill > 0.012;

      // 2. Ruby Caustic Transmission through the Thick Glass Puck & Travertine Pedestal
      if (liquidVisible) {
        const causticAlpha = clamp(state.fill * 1.35, 0, 0.55);
        // Subtle crimson glow inside thick crystal bottom puck
        ctx.save();
        const puckGrad = ctx.createRadialGradient(GLASS_CX - 16, 658, 12, GLASS_CX, 660, 128);
        puckGrad.addColorStop(0, `rgba(210, 4, 45, ${0.42 * causticAlpha})`);
        puckGrad.addColorStop(0.6, `rgba(175, 4, 34, ${0.22 * causticAlpha})`);
        puckGrad.addColorStop(1, 'rgba(140, 0, 22, 0)');
        ctx.fillStyle = puckGrad;
        ctx.beginPath();
        ctx.ellipse(GLASS_CX, 662, 118, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm ruby caustic shadow spill onto travertine stone to the right
        const stoneGrad = ctx.createRadialGradient(GLASS_CX + 65, 710, 8, GLASS_CX + 85, 714, 130);
        stoneGrad.addColorStop(0, `rgba(205, 8, 42, ${0.24 * causticAlpha})`);
        stoneGrad.addColorStop(1, 'rgba(205, 8, 42, 0)');
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.ellipse(GLASS_CX + 80, 712, 135, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Liquid Body, Layering, Ice Cubes, Fizz, Sabja & Katora (clipped cleanly inside the glass!)
      if (liquidVisible) {
        ctx.save();
        traceGlassInteriorClip(ctx, surfaceY);
        ctx.clip();

        // 3A. Beer-Lambert Cylindrical Crimson Liquid Gradient (warmer sunlit left -> deep ruby right)
        const syrupTopY = lerp(GLASS_FLOOR_Y, LIQUID_TOP_FULL_Y, 0.42);
        const isLayeredSoda = p4 > 0.02 && state.layerMix < 0.99;

        const bodyGrad = ctx.createLinearGradient(GLASS_CX - 118, 0, GLASS_CX + 118, 0);
        if (state.layerMix > 0.05) {
          // Blending into luminous unified ruby Sugandha
          bodyGrad.addColorStop(0, 'rgba(235, 38, 64, 0.90)');
          bodyGrad.addColorStop(0.24, 'rgba(210, 8, 42, 0.92)');
          bodyGrad.addColorStop(0.68, 'rgba(176, 3, 30, 0.94)');
          bodyGrad.addColorStop(0.92, 'rgba(128, 0, 18, 0.95)');
          bodyGrad.addColorStop(1, 'rgba(220, 28, 56, 0.88)');
        } else {
          // Deep concentrated Red Sugandha base
          const citrusShift = state.citrus * 18;
          bodyGrad.addColorStop(0, `rgba(${210 + citrusShift}, 16, 40, 0.92)`);
          bodyGrad.addColorStop(0.25, `rgba(${186 + citrusShift}, 4, 30, 0.95)`);
          bodyGrad.addColorStop(0.7, 'rgba(148, 0, 22, 0.96)');
          bodyGrad.addColorStop(0.92, 'rgba(105, 0, 14, 0.97)');
          bodyGrad.addColorStop(1, 'rgba(195, 18, 42, 0.90)');
        }

        if (!isLayeredSoda) {
          ctx.fillStyle = bodyGrad;
          ctx.fillRect(GLASS_CX - 130, surfaceY - 20, 260, GLASS_FLOOR_Y - surfaceY + 45);
        } else {
          // Draw clear/sparkling rose-tinted soda region across upper part, and dense deep syrup below organic wave
          const waveStrength = 1 - state.layerMix;
          const sodaGrad = ctx.createLinearGradient(GLASS_CX - 118, surfaceY, GLASS_CX + 118, GLASS_FLOOR_Y);
          const mixR = Math.round(lerp(255, 210, state.layerMix));
          const mixG = Math.round(lerp(205, 8, state.layerMix));
          const mixB = Math.round(lerp(215, 42, state.layerMix));
          const sodaAlpha = lerp(0.56, 0.93, state.layerMix);
          sodaGrad.addColorStop(0, `rgba(${mixR}, ${mixG}, ${mixB}, ${sodaAlpha})`);
          sodaGrad.addColorStop(0.65, `rgba(${Math.max(150, mixR - 25)}, ${Math.max(5, mixG - 22)}, ${Math.max(28, mixB - 20)}, ${sodaAlpha + 0.08})`);
          sodaGrad.addColorStop(1, `rgba(182, 4, 32, 0.94)`);

          ctx.fillStyle = sodaGrad;
          ctx.fillRect(GLASS_CX - 130, surfaceY - 20, 260, GLASS_FLOOR_Y - surfaceY + 45);

          // Wavy crimson bottom syrup layer rising with swirling tendrils
          ctx.save();
          ctx.beginPath();
          const boundaryBaseY = lerp(syrupTopY, surfaceY + 12, state.layerMix * 0.45);
          ctx.moveTo(GLASS_CX - 130, GLASS_FLOOR_Y + 30);
          ctx.lineTo(GLASS_CX - 130, boundaryBaseY);
          for (let sx = -130; sx <= 130; sx += 10) {
            const w1 = Math.sin(sx * 0.045 + t * 2.8) * 14 * waveStrength;
            const w2 = Math.cos(sx * 0.085 - t * 2.1) * 7 * waveStrength;
            ctx.lineTo(GLASS_CX + sx, boundaryBaseY + w1 + w2);
          }
          ctx.lineTo(GLASS_CX + 130, GLASS_FLOOR_Y + 30);
          ctx.closePath();
          ctx.fillStyle = bodyGrad;
          ctx.fill();
          ctx.restore();

          // Swirling crimson-rose helical mixing ribbons during Step 5
          if (state.layerMix > 0.02 && state.layerMix < 0.96) {
            ctx.save();
            const ribbonAlpha = Math.sin(state.layerMix * Math.PI) * 0.62;
            ctx.strokeStyle = `rgba(255, 165, 185, ${ribbonAlpha})`;
            ctx.lineCap = 'round';
            for (let rIdx = 0; rIdx < 3; rIdx++) {
              ctx.lineWidth = 10 - rIdx * 2.2;
              ctx.beginPath();
              for (let y = surfaceY + 18; y < GLASS_FLOOR_Y - 12; y += 8) {
                const ph = (y - surfaceY) * 0.036 - t * 6.5 + rIdx * 2.1;
                const rx = GLASS_CX + Math.sin(ph) * (66 - rIdx * 10);
                if (y === surfaceY + 18) ctx.moveTo(rx, y);
                else ctx.lineTo(rx, y);
              }
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Subtle left-wall warm window refraction strip inside liquid
        const leftRefr = ctx.createLinearGradient(GLASS_CX - 118, 0, GLASS_CX - 72, 0);
        leftRefr.addColorStop(0, 'rgba(255, 225, 220, 0.28)');
        leftRefr.addColorStop(1, 'rgba(255, 225, 220, 0)');
        ctx.fillStyle = leftRefr;
        ctx.fillRect(GLASS_CX - 125, surfaceY, 55, GLASS_FLOOR_Y - surfaceY + 20);

        // 3B. Photographic Floating Ice Cubes (Step 4 onward)
        if (state.fill > 0.48 && iceImgs.length === 3) {
          const iceAppear = smoothstep(0.48, 0.72, state.fill);
          const swirlAngle = activePhase === 5 && !prefersReducedMotionRef.current ? t * 2.1 : 0;
          ICE_SPECS.forEach((spec, idx) => {
            const img = iceImgs[spec.imgIdx];
            const bob = prefersReducedMotionRef.current ? 0 : Math.sin(t * 1.4 + idx * 1.7) * 3.5;
            const orbitX =
              activePhase === 5 && !prefersReducedMotionRef.current
                ? Math.cos(swirlAngle + idx * 2.1) * 36
                : spec.xOffset;
            const ix = GLASS_CX + orbitX;
            const iy = surfaceY + spec.depthOffset + bob;
            if (iy - spec.size * 0.4 > GLASS_FLOOR_Y) return;

            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(spec.baseAngle + Math.sin(t * 0.8 + idx) * 0.04);
            ctx.globalAlpha = spec.opacity * iceAppear * 0.76;
            ctx.drawImage(img, -spec.size / 2, -spec.size / 2, spec.size, spec.size);
            ctx.restore();
          });

          // Subtle crimson depth glaze over submerged ice so cubes sit visibly inside the drink
          const glazeAlpha = lerp(0.08, 0.28, state.layerMix) * smoothstep(0.48, 0.72, state.fill);
          ctx.fillStyle = `rgba(195, 4, 34, ${glazeAlpha})`;
          ctx.fillRect(GLASS_CX - 128, surfaceY, 256, GLASS_FLOOR_Y - surfaceY + 24);
        }

        // 3C. Sparkling CO2 Micro-Bubbles (Step 4 onward)
        if (state.fill > 0.48) {
          const fizzAlpha = smoothstep(0.48, 0.65, state.fill);
          const swirl = activePhase === 5 && !prefersReducedMotionRef.current ? t * 4.2 : 0;
          ctx.save();
          for (let i = 0; i < bubbles.length; i++) {
            const b = bubbles[i];
            const prog = prefersReducedMotionRef.current
              ? b.phase
              : (t * b.speed + b.phase) % 1;
            const by = lerp(GLASS_FLOOR_Y - 6, surfaceY + 4, prog);
            const hw = getInnerHalfW(by) * 0.88;
            const rawX = b.xNorm * hw;
            const bx =
              GLASS_CX +
              (swirl > 0
                ? Math.sin(Math.acos(clamp(b.xNorm, -0.99, 0.99)) + swirl) * hw * 0.85
                : rawX + Math.sin(t * 2.5 + b.phase * 12) * b.wobbleAmp);

            ctx.fillStyle = `rgba(255, 250, 252, ${0.72 * fizzAlpha})`;
            ctx.beginPath();
            ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `rgba(255, 195, 208, ${0.45 * fizzAlpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
          ctx.restore();
        }

        // 3D. Translucent Pearl Katora Chunks & Hydrated Sabja Seeds (Step 6)
        if (state.sabjaDrop > 0.02) {
          const dropYOffset = (1 - clamp(state.sabjaDrop * 1.25, 0, 1)) * 180;
          const fadeIn = smoothstep(0.02, 0.35, state.sabjaDrop);

          // Translucent pearl Katora gel blobs
          ctx.save();
          katoraChunks.forEach((k, idx) => {
            const floatY = prefersReducedMotionRef.current ? 0 : Math.sin(t * 1.1 + k.phase) * 3;
            const ky = clamp(
              lerp(GLASS_FLOOR_Y - 14, surfaceY + 14, k.yNorm) - dropYOffset * 0.55 + floatY,
              surfaceY + 10,
              GLASS_FLOOR_Y - 12
            );
            const hw = getInnerHalfW(ky) * 0.82;
            const swirlOffset =
              activePhase === 5 && !prefersReducedMotionRef.current
                ? Math.sin(t * 2.2 + idx) * 28
                : 0;
            const kx = GLASS_CX + clamp(k.xNorm * hw + swirlOffset, -hw, hw);

            ctx.save();
            ctx.translate(kx, ky);
            ctx.rotate(k.angle + Math.sin(t * 0.6 + k.phase) * 0.08);
            const kg = ctx.createRadialGradient(-k.rx * 0.25, -k.ry * 0.25, 1, 0, 0, k.rx);
            kg.addColorStop(0, `rgba(255, 250, 252, ${0.65 * fadeIn})`);
            kg.addColorStop(0.65, `rgba(255, 224, 230, ${0.42 * fadeIn})`);
            kg.addColorStop(1, `rgba(235, 150, 168, ${0.18 * fadeIn})`);
            ctx.fillStyle = kg;
            ctx.beginPath();
            ctx.ellipse(0, 0, k.rx, k.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * fadeIn})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();
          });
          ctx.restore();

          // 145 Hydrated Sabja Seeds (jet-black core + misty white mucilage halo)
          ctx.save();
          for (let i = 0; i < sabjaSeeds.length; i++) {
            const s = sabjaSeeds[i];
            const floatY = prefersReducedMotionRef.current
              ? 0
              : Math.sin(t * s.speed + s.phase) * 3.5;
            const sy = clamp(
              lerp(GLASS_FLOOR_Y - 10, surfaceY + 8, s.yNorm) - dropYOffset * 0.75 + floatY,
              surfaceY + 6,
              GLASS_FLOOR_Y - 8
            );
            const hw = getInnerHalfW(sy) * 0.88;
            const sx = GLASS_CX + s.xNorm * hw;

            const haloR = 5.4 * s.scale;
            const haloGrad = ctx.createRadialGradient(sx, sy, 1.2, sx, sy, haloR);
            haloGrad.addColorStop(0, `rgba(255, 252, 254, ${0.68 * fadeIn})`);
            haloGrad.addColorStop(0.55, `rgba(248, 228, 232, ${0.32 * fadeIn})`);
            haloGrad.addColorStop(1, 'rgba(240, 200, 210, 0)');
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(s.angle);
            ctx.fillStyle = `rgba(12, 8, 10, ${0.95 * fadeIn})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 2.2 * s.scale, 1.45 * s.scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Specular pinpoint on hydrated seed
            ctx.fillStyle = `rgba(255, 255, 255, ${0.7 * fadeIn})`;
            ctx.beginPath();
            ctx.arc(-0.7 * s.scale, -0.45 * s.scale, 0.55 * s.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        ctx.restore(); // end liquid interior clip
      }

      // 4. Liquid Top Meniscus Ellipse, Citrus Ripples & Effervescent Soda Foam Collar
      if (liquidVisible) {
        ctx.save();
        const topGrad = ctx.createRadialGradient(
          GLASS_CX - 22,
          surfaceY - 2,
          6,
          GLASS_CX,
          surfaceY,
          surfaceHW
        );
        if (p4 > 0.04 && state.layerMix < 0.99) {
          const r1 = Math.round(lerp(255, 235, state.layerMix));
          const g1 = Math.round(lerp(214, 24, state.layerMix));
          const b1 = Math.round(lerp(222, 56, state.layerMix));
          topGrad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, 0.92)`);
          topGrad.addColorStop(1, `rgba(${Math.round(lerp(240, 175, state.layerMix))}, ${Math.round(lerp(165, 6, state.layerMix))}, ${Math.round(lerp(182, 34, state.layerMix))}, 0.88)`);
        } else {
          topGrad.addColorStop(0, 'rgba(242, 42, 72, 0.95)');
          topGrad.addColorStop(0.7, 'rgba(205, 8, 38, 0.94)');
          topGrad.addColorStop(1, 'rgba(155, 0, 24, 0.95)');
        }
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.ellipse(GLASS_CX, surfaceY, surfaceHW, surfaceRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp meniscus highlight arc
        ctx.strokeStyle = 'rgba(255, 236, 240, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(GLASS_CX, surfaceY, surfaceHW - 1, surfaceRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Frothy soda foam collar along rim of meniscus during Step 4 Soda pour
        if (state.foamOpacity > 0.03) {
          ctx.save();
          ctx.globalAlpha = state.foamOpacity;
          ctx.strokeStyle = 'rgba(255, 246, 248, 0.88)';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.ellipse(GLASS_CX, surfaceY + 1, surfaceHW - 5, Math.max(4, surfaceRy - 1.5), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Golden citrus drop surface ripples during Step 3
        if (activePhase === 3 && !prefersReducedMotionRef.current) {
          const ripProg = (t * 1.9) % 1;
          ctx.strokeStyle = `rgba(255, 224, 96, ${(1 - ripProg) * 0.78})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(
            GLASS_CX,
            surfaceY,
            lerp(12, surfaceHW * 0.72, ripProg),
            lerp(2, surfaceRy * 0.72, ripProg),
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Interior Pouring Streams & Bar Spoon (clipped cleanly behind front rim lip arc so they enter INSIDE the glass)
      const isPouringRed = activePhase === 2 && p2 < 0.94 && !prefersReducedMotionRef.current;
      const isPouringSoda = activePhase === 4 && p4 < 0.94 && !prefersReducedMotionRef.current;
      const isSqueezingLemon = activePhase === 3 && !prefersReducedMotionRef.current;
      const wantSpoon = activePhase === 5 && !prefersReducedMotionRef.current;
      state.spoonLift = damp(state.spoonLift, wantSpoon ? 0.0 : 1.0, 6.2, dt);

      // Build clip mask that sits behind the glass opening lower lip arc and stays inside glass bottom
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(STAGE_W, 0);
      ctx.lineTo(STAGE_W, GLASS_RIM_Y);
      ctx.lineTo(GLASS_CX + GLASS_RIM_RX, GLASS_RIM_Y);
      ctx.lineTo(GLASS_CX + GLASS_FLOOR_RX, GLASS_FLOOR_Y);
      ctx.ellipse(GLASS_CX, GLASS_FLOOR_Y, GLASS_FLOOR_RX, GLASS_FLOOR_RY, 0, 0, Math.PI, false);
      ctx.lineTo(GLASS_CX - GLASS_RIM_RX, GLASS_RIM_Y);
      ctx.lineTo(0, GLASS_RIM_Y);
      ctx.closePath();
      ctx.clip();

      // 5A. Step 2: Glossy Ruby Red Sugandha Syrup Stream
      if (isPouringRed) {
        const taper = p2 > 0.8 ? (0.94 - p2) / 0.14 : smoothstep(0.0, 0.12, p2);
        const halfWTop = 7.5 * taper;
        const halfWBot = 10.5 * taper;
        const streamGrad = ctx.createLinearGradient(GLASS_CX - 12, 0, GLASS_CX + 12, 0);
        streamGrad.addColorStop(0, '#8A0012');
        streamGrad.addColorStop(0.32, '#FF4764');
        streamGrad.addColorStop(0.65, '#C8021E');
        streamGrad.addColorStop(1, '#6E000C');

        ctx.fillStyle = streamGrad;
        ctx.beginPath();
        ctx.moveTo(GLASS_CX - halfWTop, -10);
        ctx.quadraticCurveTo(
          GLASS_CX - halfWTop * 0.9,
          surfaceY * 0.5,
          GLASS_CX - halfWBot,
          surfaceY + 2
        );
        ctx.lineTo(GLASS_CX + halfWBot, surfaceY + 2);
        ctx.quadraticCurveTo(
          GLASS_CX + halfWTop * 0.9,
          surfaceY * 0.5,
          GLASS_CX + halfWTop,
          -10
        );
        ctx.closePath();
        ctx.fill();

        // Specular ribbon inside pouring syrup
        ctx.strokeStyle = `rgba(255, 225, 232, ${0.65 * taper})`;
        ctx.lineWidth = 2.2 * taper;
        ctx.beginPath();
        ctx.moveTo(GLASS_CX - halfWTop * 0.35, 0);
        ctx.lineTo(GLASS_CX - halfWBot * 0.3, surfaceY);
        ctx.stroke();
      }

      // 5B. Step 3: Fresh Lemon Juice Droplets Falling into Glass
      if (isSqueezingLemon && p3 > 0.1 && p3 < 0.94) {
        ctx.save();
        lemonDrops.forEach((d) => {
          const dropProg = (t * d.speed + d.phase) % 1;
          const dy = lerp(196, surfaceY + 2, dropProg);
          const dx = GLASS_CX + d.xOffset * lerp(1.0, 0.65, dropProg);
          const dg = ctx.createRadialGradient(dx - 1, dy - 1, 0.5, dx, dy, d.size * 1.4);
          dg.addColorStop(0, 'rgba(255, 250, 195, 0.96)');
          dg.addColorStop(0.55, 'rgba(250, 208, 44, 0.92)');
          dg.addColorStop(1, 'rgba(220, 165, 10, 0.85)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.ellipse(dx, dy, d.size * 0.65, d.size * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 5C. Step 4: Crisp Sparkling Clear Soda Stream
      if (isPouringSoda) {
        const taper = p4 > 0.8 ? (0.94 - p4) / 0.14 : smoothstep(0.0, 0.12, p4);
        const sx = GLASS_CX + 6;
        const halfW = 8.5 * taper;
        const sodaStreamGrad = ctx.createLinearGradient(sx - halfW, 0, sx + halfW, 0);
        sodaStreamGrad.addColorStop(0, 'rgba(230, 246, 255, 0.35)');
        sodaStreamGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.86)');
        sodaStreamGrad.addColorStop(0.7, 'rgba(235, 248, 255, 0.52)');
        sodaStreamGrad.addColorStop(1, 'rgba(210, 232, 246, 0.28)');

        ctx.fillStyle = sodaStreamGrad;
        ctx.beginPath();
        ctx.moveTo(sx - halfW * 0.82, -10);
        ctx.lineTo(sx - halfW * 1.15, surfaceY + 4);
        ctx.lineTo(sx + halfW * 1.15, surfaceY + 4);
        ctx.lineTo(sx + halfW * 0.82, -10);
        ctx.closePath();
        ctx.fill();
      }

      // 5D. Step 5: Photographic Bar Spoon Stirring Inside Glass
      if (barSpoonImg && state.spoonLift < 0.96) {
        const orbit = t * 5.0;
        const orbitRx = 58 * (1 - state.spoonLift * 0.5);
        const bowlX = GLASS_CX + Math.cos(orbit) * orbitRx;
        const depthNorm = Math.sin(orbit); // -1 back, +1 front
        const spoonYOffset = lerp(0, -440, state.spoonLift);
        const bowlBottomY = 588 + Math.sin(orbit) * 8 + spoonYOffset;
        const spoonH = 540;
        const spoonW = (barSpoonImg.width / barSpoonImg.height) * spoonH * (1 + depthNorm * 0.05);
        const tilt = -Math.cos(orbit) * 0.075;

        const baseSpoonAlpha = 1 - state.spoonLift * 0.85;
        ctx.save();
        ctx.translate(bowlX, bowlBottomY);
        ctx.rotate(tilt);

        // Draw stem above liquid surface at full metallic clarity, and submerged bowl slightly softened behind crimson liquid
        const localSurfaceY = -(bowlBottomY - surfaceY);
        if (liquidVisible && localSurfaceY < 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(-spoonW, -spoonH - 20, spoonW * 2, spoonH + 20 + localSurfaceY);
          ctx.clip();
          ctx.globalAlpha = baseSpoonAlpha;
          ctx.drawImage(barSpoonImg, -spoonW / 2, -spoonH, spoonW, spoonH);
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.rect(-spoonW, localSurfaceY, spoonW * 2, -localSurfaceY + 20);
          ctx.clip();
          ctx.globalAlpha = baseSpoonAlpha * 0.56;
          ctx.drawImage(barSpoonImg, -spoonW / 2, -spoonH, spoonW, spoonH);
          ctx.restore();
        } else {
          ctx.globalAlpha = baseSpoonAlpha;
          ctx.drawImage(barSpoonImg, -spoonW / 2, -spoonH, spoonW, spoonH);
        }
        ctx.restore();
      }

      // 5E. Step 6: Falling Sabja & Katora Cascade into Glass Opening
      if (activePhase === 6 && p6 < 0.65 && !prefersReducedMotionRef.current) {
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const prog = (t * 1.75 + i * 0.13) % 1;
          const fy = lerp(90, surfaceY + 4, prog);
          const fx = GLASS_CX + Math.sin(i * 2.1 + t) * 44;
          const isKatora = i % 3 === 0;
          if (isKatora) {
            ctx.fillStyle = 'rgba(255, 245, 248, 0.72)';
            ctx.beginPath();
            ctx.ellipse(fx, fy, 6.5, 4.8, i, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(12, 8, 10, 0.9)';
            ctx.beginPath();
            ctx.ellipse(fx, fy, 2.5, 1.7, i, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.restore(); // end interior-over-back-rim clip

      // 6. Photorealistic Glass Reflection Overlay (from prep_studio_glass.jpg) + Crisp Front Rim Arc
      if (specCanvas) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(specCanvas, 0, 0, STAGE_W, STAGE_H);
        ctx.restore();
      }

      // Crisp translucent front crystal lip arc (sits over pouring streams & bar spoon shaft)
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(GLASS_CX, GLASS_RIM_Y, GLASS_RIM_RX, GLASS_RIM_RY, 0, 0.04, Math.PI - 0.04);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(235, 224, 212, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(GLASS_CX, GLASS_RIM_Y + 3.2, GLASS_RIM_RX - 2, GLASS_RIM_RY, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
      ctx.restore();

      // 7. Chilled Outside Condensation Droplets (Step 4-6)
      if (state.condensationAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = state.condensationAlpha;
        condensation.forEach((drop) => {
          const hw = getOuterHalfW(drop.y) * 0.94;
          const dx = GLASS_CX + drop.xNorm * hw;
          const dy = drop.y;

          // Optional vertical condensation rivulet trail
          if (drop.rivuletLen > 0) {
            const rivGrad = ctx.createLinearGradient(dx, dy - drop.rivuletLen, dx, dy);
            rivGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            rivGrad.addColorStop(1, 'rgba(255, 255, 255, 0.48)');
            ctx.strokeStyle = rivGrad;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(dx, dy - drop.rivuletLen);
            ctx.lineTo(dx, dy);
            ctx.stroke();
          }

          // Micro drop shadow below bead
          ctx.fillStyle = 'rgba(55, 4, 14, 0.28)';
          ctx.beginPath();
          ctx.ellipse(dx + 0.6, dy + 1.0, drop.r * 0.95, drop.r * drop.stretch * 0.95, 0, 0, Math.PI * 2);
          ctx.fill();

          // Glossy dome highlight
          const dg = ctx.createRadialGradient(
            dx - drop.r * 0.32,
            dy - drop.r * 0.32,
            0.2,
            dx,
            dy,
            drop.r * 1.1
          );
          dg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
          dg.addColorStop(0.55, 'rgba(255, 240, 242, 0.42)');
          dg.addColorStop(1, 'rgba(255, 225, 232, 0.15)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.ellipse(dx, dy, drop.r, drop.r * drop.stretch, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 8. Step 3: Photographic Lemon Squeeze Above Glass Opening
      if (isSqueezingLemon && lemonSqueezeImg) {
        const fade = smoothstep(0.0, 0.14, p3) * (1 - smoothstep(0.86, 1.0, p3));
        const squeezePulse = (Math.sin(t * 4.4) + 1) * 0.5;
        const lx = GLASS_CX + 10;
        const ly = 134 + squeezePulse * 8;
        const size = 185;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(-0.35 + Math.sin(t * 2.2) * 0.08);
        ctx.scale(1 + squeezePulse * 0.05, 1 - squeezePulse * 0.07);
        ctx.globalAlpha = fade;
        ctx.drawImage(lemonSqueezeImg, -size / 2, -size / 2, size, size);
        ctx.restore();
      }

      // 9. Step 6 Completion: Photographic Lemon Wheel & Mint Garnish Mounted on Left Rim
      if (garnishImg && state.garnishScale > 0.04) {
        const gw = 165 * state.garnishScale;
        const gh = (garnishImg.height / garnishImg.width) * gw;
        ctx.save();
        ctx.translate(GLASS_CX - GLASS_RIM_RX + 6, GLASS_RIM_Y - 2);
        ctx.rotate(-0.22);
        ctx.globalAlpha = smoothstep(0.04, 0.5, state.garnishScale);
        // Subtle natural rim contact shadow
        ctx.shadowColor = 'rgba(48, 28, 22, 0.22)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(garnishImg, -gw * 0.54, -gh * 0.52, gw, gh);
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    }

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full select-none"
      aria-label="Photorealistic continuous step-by-step preparation animation of Red Sugandha"
    />
  );
}
