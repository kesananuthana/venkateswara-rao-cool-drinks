import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { BUSINESS_INFO, getWhatsAppHref } from '../../data/business';
import { useWebGLCapability } from '../../hooks/useWebGLCapability';
import { createContactShadowDisc, createStudioRenderer } from '../../lib/threeDrinkFactory';
import { ScrollReveal } from '../animations/ScrollReveal';
import { Button } from '../ui/Button';

interface BottleShowcaseProps {
  onSelectOrder: (productName: string) => void;
}

const TOTAL_H = 3.68;
const Y_MIN = -1.84;

function applyLinearPhotoUV(geometry: THREE.BufferGeometry): void {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const v = THREE.MathUtils.clamp((y - Y_MIN) / TOTAL_H, 0.001, 0.999);
    uv.setY(i, v);
  }
  uv.needsUpdate = true;
}

function buildPhotoBottleModel(
  wrapTex: THREE.Texture,
  isSoftwareGl: boolean
): THREE.Group {
  const root = new THREE.Group();

  // Exact silhouette profile measured from sugandha_bottle_takehome.png (308x1031)
  const lowerBodyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -1.84),
    new THREE.Vector2(0.145, -1.838),
    new THREE.Vector2(0.295, -1.825),
    new THREE.Vector2(0.417, -1.796),
    new THREE.Vector2(0.474, -1.733),
    new THREE.Vector2(0.5, -1.622),
    new THREE.Vector2(0.496, -1.401),
    new THREE.Vector2(0.498, -0.977),
    new THREE.Vector2(0.5, -0.498),
    new THREE.Vector2(0.5, -0.166),
    new THREE.Vector2(0.504, 0.0),
    new THREE.Vector2(0.489, 0.184),
    new THREE.Vector2(0.432, 0.332),
    new THREE.Vector2(0.343, 0.479),
    new THREE.Vector2(0.303, 0.645),
    new THREE.Vector2(0.288, 0.811),
    new THREE.Vector2(0.273, 0.959),
    new THREE.Vector2(0.264, 1.0583),
  ];
  const lowerBodyGeo = new THREE.LatheGeometry(lowerBodyPts, isSoftwareGl ? 48 : 72);
  applyLinearPhotoUV(lowerBodyGeo);
  lowerBodyGeo.computeVertexNormals();

  const photoBodyMat = new THREE.MeshPhysicalMaterial({
    map: wrapTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.09,
    envMapIntensity: 0.88,
  });

  const lowerBodyMesh = new THREE.Mesh(lowerBodyGeo, photoBodyMat);
  lowerBodyMesh.rotation.y = Math.PI; // orient u=0.5 front straight toward +Z
  lowerBodyMesh.castShadow = !isSoftwareGl;
  lowerBodyMesh.receiveShadow = !isSoftwareGl;
  root.add(lowerBodyMesh);

  // Dark glossy ruby liquid meniscus sealing top of drink inside lower neck
  const meniscusGeo = new THREE.CircleGeometry(0.256, 48);
  meniscusGeo.rotateX(-Math.PI / 2);
  const meniscusMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f0013,
    emissive: 0x450008,
    emissiveIntensity: 0.35,
    roughness: 0.04,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  const meniscusMesh = new THREE.Mesh(meniscusGeo, meniscusMat);
  meniscusMesh.position.y = 1.056;
  root.add(meniscusMesh);

  // Clear condensed crystal glass upper neck (y = 1.0583 .. 1.6261)
  const neckPts: THREE.Vector2[] = [
    new THREE.Vector2(0.264, 1.0583),
    new THREE.Vector2(0.247, 1.217),
    new THREE.Vector2(0.234, 1.346),
    new THREE.Vector2(0.223, 1.464),
    new THREE.Vector2(0.249, 1.56), // glass neck lip collar
    new THREE.Vector2(0.231, 1.6261),
  ];
  const neckGeo = new THREE.LatheGeometry(neckPts, isSoftwareGl ? 48 : 72);
  applyLinearPhotoUV(neckGeo);
  neckGeo.computeVertexNormals();

  const clearNeckMat = new THREE.MeshPhysicalMaterial({
    map: wrapTex,
    color: 0xffffff,
    transparent: true,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const neckMesh = new THREE.Mesh(neckGeo, clearNeckMat);
  neckMesh.rotation.y = Math.PI;
  neckMesh.renderOrder = 4;
  root.add(neckMesh);

  // Crimson & gold metallic crown cap (y = 1.6261 .. 1.8400)
  const capPts: THREE.Vector2[] = [
    new THREE.Vector2(0.231, 1.6261),
    new THREE.Vector2(0.251, 1.707),
    new THREE.Vector2(0.24, 1.77),
    new THREE.Vector2(0.21, 1.818),
    new THREE.Vector2(0.145, 1.836),
    new THREE.Vector2(0.0, 1.84),
  ];
  const capGeo = new THREE.LatheGeometry(capPts, isSoftwareGl ? 48 : 72);
  applyLinearPhotoUV(capGeo);
  capGeo.computeVertexNormals();

  const capMat = new THREE.MeshPhysicalMaterial({
    map: wrapTex,
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });

  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.rotation.y = Math.PI;
  capMesh.castShadow = !isSoftwareGl;
  root.add(capMesh);

  // Glossy metallic crimson crown top seal cap for overhead tilt angles
  const crownTopGeo = new THREE.CircleGeometry(0.185, 36);
  crownTopGeo.rotateX(-Math.PI / 2);
  const crownTopMat = new THREE.MeshPhysicalMaterial({
    color: 0x9b0d24,
    roughness: 0.24,
    metalness: 0.65,
    clearcoat: 0.8,
    envMapIntensity: 1.6,
  });
  const crownTopMesh = new THREE.Mesh(crownTopGeo, crownTopMat);
  crownTopMesh.position.y = 1.838;
  root.add(crownTopMesh);

  return root;
}

export function BottleShowcase({ onSelectOrder }: BottleShowcaseProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { supported, isSoftwareGl, prefersReducedMotion } = useWebGLCapability();
  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const whatsappUrl = getWhatsAppHref(BUSINESS_INFO.contact.whatsapp, 'Red Sugandha Bottle (₹100)');
  const useWebGL = supported && !prefersReducedMotion && !contextLost;

  useEffect(() => {
    const container = stageRef.current;
    if (!container || !useWebGL) return;

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let isDragging = false;
    let resumeSpinAt = 0;

    const bundle = createStudioRenderer(container, isSoftwareGl);
    const { renderer, scene, cleanup } = bundle;
    renderer.toneMappingExposure = 0.96;

    const camera = new THREE.PerspectiveCamera(
      27,
      Math.max(container.clientWidth, 300) / Math.max(container.clientHeight, 300),
      0.1,
      30
    );
    camera.position.set(0, 0.14, 9.1);
    camera.lookAt(0, 0.02, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minPolarAngle = Math.PI * 0.34;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, 0.02, 0);
    controls.update();

    const handleControlStart = () => {
      isDragging = true;
    };
    const handleControlEnd = () => {
      isDragging = false;
      resumeSpinAt = performance.now() + 900;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('end', handleControlEnd);

    // Subtle moving highlight light for studio glass reflection sweep as bottle rounds 360°
    const sweepLight = new THREE.PointLight(0xfff5e4, 1.35, 14);
    sweepLight.position.set(2.4, 1.1, 3.8);
    scene.add(sweepLight);

    const shadowDisc = createContactShadowDisc(1.05);
    shadowDisc.position.y = -1.86;
    scene.add(shadowDisc);

    const bottleGroup = new THREE.Group();
    bottleGroup.rotation.x = 0.045;
    scene.add(bottleGroup);

    let wrapTex: THREE.Texture | null = null;
    let hasPaintedTexture = false;

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('/assets/aistudio/sugandha_bottle_360_wrap.png', (loadedTex) => {
      if (disposed) {
        loadedTex.dispose();
        return;
      }
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      loadedTex.wrapS = THREE.RepeatWrapping;
      loadedTex.wrapT = THREE.ClampToEdgeWrapping;
      loadedTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      loadedTex.needsUpdate = true;
      wrapTex = loadedTex;

      const bottleModel = buildPhotoBottleModel(loadedTex, isSoftwareGl);
      bottleGroup.add(bottleModel);
      hasPaintedTexture = true;
      setCanvasReady(true);
    });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        setContextLost(true);
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const scheduleNext = (cb: (now: number) => void) => {
      rafId = requestAnimationFrame(cb);
    };

    const tick = (now: number) => {
      if (disposed) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden && hasPaintedTexture) {
        // Continuous 360-degree rounding spin (paused gently only during pointer drag)
        if (!isDragging && now >= resumeSpinAt) {
          bottleGroup.rotation.y += dt * 0.68;
        }
        const elapsed = now * 0.001;
        bottleGroup.position.y = Math.sin(elapsed * 1.45) * 0.038;
        sweepLight.position.x = Math.cos(elapsed * 0.7) * 2.8;
        sweepLight.position.z = 3.6 + Math.sin(elapsed * 0.7) * 0.6;
        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        rafId = requestAnimationFrame((nextNow) => scheduleNext(() => tick(nextNow)));
      } else {
        scheduleNext(tick);
      }
    };

    scheduleNext(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('end', handleControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      if (wrapTex) wrapTex.dispose();
      cleanup();
    };
  }, [isSoftwareGl, useWebGL]);

  return (
    <section
      id="special"
      className="bg-gradient-to-br from-[#FCE1E6] via-[#FFF9F0] to-[#FFF0A8]/65 py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Realistic Chilled Sugandha Bottle — Seamless 360° 3D Rounding Stage */}
        <ScrollReveal className="lg:col-span-6 order-2 lg:order-1">
          <div className="relative mx-auto flex h-[430px] sm:h-[500px] lg:h-[550px] w-full max-w-[460px] items-center justify-center select-none">
            {/* Soft sunlit studio backdrop aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.78)_0%,rgba(255,249,240,0)_72%)]"
            />

            {/* WebGL 360° 3D Rounding Bottle Canvas */}
            {useWebGL && (
              <div
                ref={stageRef}
                role="img"
                aria-label="Chilled sealed Sugandha Lemon Soda glass bottle rotating smoothly in 3D"
                className={`relative z-10 h-full w-full cursor-grab active:cursor-grabbing transition-opacity duration-500 ${
                  canvasReady ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Instant studio cutout / reduced-motion & non-WebGL fallback */}
            {(!useWebGL || !canvasReady) && (
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                className={`${
                  useWebGL ? 'pointer-events-none absolute inset-0' : 'relative'
                } z-10 flex h-full w-full flex-col items-center justify-center`}
              >
                <img
                  src="/assets/aistudio/sugandha_bottle_takehome.png"
                  alt="Chilled sealed Sugandha Lemon Soda glass bottle with water condensation droplets"
                  className="max-h-[400px] sm:max-h-[460px] lg:max-h-[510px] w-auto object-contain select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none -mt-3 h-4 w-36 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(140,8,28,0.22)_0%,rgba(48,39,39,0.08)_50%,transparent_75%)]"
                />
              </motion.div>
            )}
          </div>
        </ScrollReveal>

        {/* Promotional Content */}
        <ScrollReveal delay={0.08} className="lg:col-span-6 order-1 lg:order-2 space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-semibold tracking-wide text-[#D2042D]">
              Our Special · Take Home
            </p>
            <h2 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold leading-[1.1] tracking-tight text-[#302727] text-balance">
              {BUSINESS_INFO.bottleShowcase.heading}
            </h2>
          </div>

          <p className="font-dm-sans max-w-[480px] text-[19px] font-normal leading-[1.6] text-[#4a3f3f]">
            {BUSINESS_INFO.bottleShowcase.description}
          </p>

          <div className="inline-flex items-baseline gap-2 rounded-2xl bg-white px-5 py-3.5 shadow-sm border border-[#302727]/8 tabular-nums">
            <span className="font-display text-2xl font-bold text-[#D2042D]">₹100</span>
            <span className="text-sm font-medium text-[#302727]/75">/ bottle</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            {whatsappUrl ? (
              <Button
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="lg"
              >
                {BUSINESS_INFO.bottleShowcase.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                onClick={() => onSelectOrder('Red Sugandha Bottle (₹100)')}
              >
                {BUSINESS_INFO.bottleShowcase.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
