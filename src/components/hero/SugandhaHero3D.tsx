import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  createCondensationDroplets,
  createContactShadowDisc,
  createDrinkStraw,
  createFizzMicroBubbles,
  createGlassVessel,
  createIceCubes,
  createKatiraGelChunks,
  createLemonSlice,
  createSabjaSeeds,
  createStudioRenderer,
  createSugandhaLiquid,
} from '../../lib/threeDrinkFactory';
import {
  createMaleVendorCharacter,
  solveCharacterArmIK,
} from '../../lib/threeCharacterFactory';
import { useWebGLCapability } from '../../hooks/useWebGLCapability';

const GROUND_Y = -1.18;
const CHAR_SCALE = 1.08;
const GLASS_SCALE = 0.6;
const TABLE_TOP_Y = -0.68;

// Male Sugandha vendor standing proudly on the RIGHT beside the Red Sugandha glass on the LEFT
const CHAR_POS = new THREE.Vector3(0.5, GROUND_Y, -0.04);
const GLASS_REST_POS = new THREE.Vector3(-0.46, TABLE_TOP_Y + 1.25 * GLASS_SCALE, 0.16);

const _dummy = new THREE.Object3D();
const _handTarget = new THREE.Vector3();
const _presentRestTarget = new THREE.Vector3(-0.45, 1.08, 0.33);
const _presentPeakTarget = new THREE.Vector3(-0.5, 1.18, 0.39);
const _rightHandTarget = new THREE.Vector3(0.41, 0.94, 0.18);
const _leftPole = new THREE.Vector3(-0.65, -0.35, -0.55);
const _rightPole = new THREE.Vector3(0.68, -0.25, -0.58);

const _glassRestQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.16, 0));
const _handRestQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.24, 0.45, 0.32));
const _handPresentQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, 0.56, 0.42));
const _handTempQuat = new THREE.Quaternion();

function createCafePedestalStand(isSoftwareGl: boolean): THREE.Group {
  const stand = new THREE.Group();

  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfff9f0,
    roughness: 0.42,
    metalness: 0.04,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xfce1e6,
    roughness: 0.48,
    metalness: 0.04,
  });
  const cherryRimMat = new THREE.MeshStandardMaterial({
    color: 0xd2042d,
    roughness: 0.36,
    metalness: 0.08,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xe6c7b8,
    roughness: 0.38,
    metalness: 0.22,
  });

  // Round pastel coaster tabletop (top surface sits cleanly at world TABLE_TOP_Y)
  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.48, 0.042, 44), creamMat);
  topDisc.position.y = 0.479;
  topDisc.receiveShadow = !isSoftwareGl;
  topDisc.castShadow = !isSoftwareGl;

  const blushTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.505, 0.018, 44), blushMat);
  blushTrim.position.y = 0.476;

  const cherryPinstripe = new THREE.Mesh(new THREE.TorusGeometry(0.504, 0.006, 8, 48), cherryRimMat);
  cherryPinstripe.rotation.x = Math.PI / 2;
  cherryPinstripe.position.y = 0.488;

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.44, 24), stemMat);
  column.position.y = 0.24;
  column.castShadow = !isSoftwareGl;

  const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.036, 36), blushMat);
  baseFoot.position.y = 0.018;
  baseFoot.receiveShadow = !isSoftwareGl;

  stand.add(topDisc, blushTrim, cherryPinstripe, column, baseFoot);
  return stand;
}

export function SugandhaHero3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const { supported, isSoftwareGl, isMobile, prefersReducedMotion } = useWebGLCapability();
  const [contextLost, setContextLost] = useState(false);

  const shouldRender3D = supported && !contextLost;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !shouldRender3D) return;

    const bundle = createStudioRenderer(container, isSoftwareGl);
    const { renderer, scene, cleanup } = bundle;

    const baseCamX = 0.02;
    const baseCamY = 0.12;
    const baseCamZ = isMobile ? 6.1 : 5.45;
    const camera = new THREE.PerspectiveCamera(
      isMobile ? 38 : 34,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(baseCamX, baseCamY, baseCamZ);
    camera.lookAt(0.02, -0.02, 0);

    // 1. Soft grounding shadows + pastel cream-blush café pedestal stand directly beneath the glass on LEFT
    const standShadowDisc = createContactShadowDisc(0.62);
    standShadowDisc.position.set(GLASS_REST_POS.x, GROUND_Y - 0.01, GLASS_REST_POS.z);
    scene.add(standShadowDisc);

    const cafeStand = createCafePedestalStand(isSoftwareGl);
    cafeStand.position.set(GLASS_REST_POS.x, GROUND_Y, GLASS_REST_POS.z);
    scene.add(cafeStand);

    const glassShadowDisc = createContactShadowDisc(0.48);
    glassShadowDisc.position.set(GLASS_REST_POS.x, TABLE_TOP_Y + 0.004, GLASS_REST_POS.z);
    scene.add(glassShadowDisc);

    // Soft grounding shadow beneath male vendor's feet on RIGHT
    const vendorShadowDisc = createContactShadowDisc(0.56);
    vendorShadowDisc.position.set(CHAR_POS.x, GROUND_Y - 0.01, CHAR_POS.z);
    scene.add(vendorShadowDisc);

    // 2. Large Contoured Red Sugandha Bell Glass on pedestal stand
    const drinkGroup = new THREE.Group();
    drinkGroup.position.copy(GLASS_REST_POS);
    drinkGroup.scale.setScalar(GLASS_SCALE);
    drinkGroup.quaternion.copy(_glassRestQuat);
    scene.add(drinkGroup);

    const straw = createDrinkStraw(renderer, 1);
    const glass = createGlassVessel(isSoftwareGl);
    const { group: liquidGroup, topCap } = createSugandhaLiquid(isSoftwareGl);
    const { coreMesh, haloMesh, seeds } = createSabjaSeeds(isMobile ? 96 : 148);
    const katira = createKatiraGelChunks(isMobile ? 12 : 18);
    const iceGroup = createIceCubes(isMobile ? 3 : 4, isSoftwareGl);
    const { mesh: fizzMesh, bubbles } = createFizzMicroBubbles(isMobile ? 54 : 84);
    const droplets = createCondensationDroplets(isMobile ? 56 : 104);

    const katiraBaseY = katira.children.map((c) => c.position.y);
    const iceBaseY = iceGroup.children.map((c) => c.position.y);

    drinkGroup.add(
      straw,
      liquidGroup,
      fizzMesh,
      katira,
      iceGroup,
      haloMesh,
      coreMesh,
      glass,
      droplets
    );

    // 3. Male Sugandha Vendor standing proudly beside the glass on the RIGHT
    const charRig = createMaleVendorCharacter(renderer, isSoftwareGl);
    charRig.root.position.copy(CHAR_POS);
    charRig.root.scale.setScalar(CHAR_SCALE);
    charRig.root.rotation.y = -0.22;
    scene.add(charRig.root);

    // 4. Subtle 3D Floating Lemon Slices orbiting gently in depth
    const lemonConfigs = [
      { pos: new THREE.Vector3(-1.12, 0.72, -0.28), scale: 0.44, speed: 0.85, phase: 0.2 },
      { pos: new THREE.Vector3(-1.04, -0.38, 0.34), scale: 0.36, speed: 1.05, phase: 2.1 },
      { pos: new THREE.Vector3(1.06, -0.26, -0.32), scale: 0.38, speed: 0.92, phase: 4.0 },
    ];
    const floatingLemons = lemonConfigs.map((cfg) => {
      const slice = createLemonSlice(cfg.scale);
      slice.position.copy(cfg.pos);
      scene.add(slice);
      return { mesh: slice, ...cfg };
    });

    // Subtle rising chilled mist/refreshment droplets around the glass
    const chillMistCount = isMobile ? 8 : 14;
    const mistGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const mistMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xffe0e8,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const chillMistMesh = new THREE.InstancedMesh(mistGeo, mistMat, chillMistCount);
    chillMistMesh.frustumCulled = false;
    const mistSpecs = Array.from({ length: chillMistCount }, (_, i) => ({
      angle: (i / chillMistCount) * Math.PI * 2,
      radius: 0.56 + (i % 3) * 0.14,
      baseY: -0.75 + (i / chillMistCount) * 1.45,
      speed: 0.22 + (i % 4) * 0.07,
      scale: 0.55 + (i % 3) * 0.25,
    }));
    scene.add(chillMistMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Warm, Welcoming Presentation Choreography
    const animState = {
      present: prefersReducedMotion ? 0.75 : 0.3,
      smile: 1,
      headNod: 0,
      headTurn: prefersReducedMotion ? -0.15 : 0,
      browLift: prefersReducedMotion ? 0.5 : 0.25,
      lean: prefersReducedMotion ? 0.45 : 0.2,
    };

    let tl: gsap.core.Timeline | null = null;
    if (!prefersReducedMotion) {
      tl = gsap.timeline({ repeat: -1 });
      // Glance fondly toward the Red Sugandha glass while gesturing proudly
      tl.to(animState, {
        present: 1,
        lean: 0.85,
        headTurn: 0.62,
        browLift: 0.85,
        duration: 1.05,
        ease: 'power2.inOut',
      });
      // Look warmly back at customers with an inviting nod and beaming smile
      tl.to(animState, {
        headTurn: -0.25,
        headNod: 0.55,
        smile: 1,
        browLift: 0.95,
        duration: 0.75,
        ease: 'sine.inOut',
      })
        .to(animState, {
          headNod: -0.1,
          duration: 0.55,
          ease: 'sine.inOut',
        })
        .to(animState, {
          present: 0.82,
          headNod: 0.05,
          duration: 1.4,
          ease: 'sine.inOut',
        });
      // Ease gently back to resting proud stance before looping
      tl.to(animState, {
        present: 0.3,
        lean: 0.2,
        headTurn: 0,
        headNod: 0,
        browLift: 0.25,
        duration: 1.15,
        ease: 'power2.inOut',
      });
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let liquidTiltZ = 0;
    let liquidTiltX = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth camera parallax
      const targetCamX = baseCamX + (prefersReducedMotion ? 0 : pointerRef.current.x * 0.24);
      const targetCamY = baseCamY - (prefersReducedMotion ? 0 : pointerRef.current.y * 0.14);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, delta);
      camera.lookAt(0.02, -0.02, 0);

      // Subtle breathing & natural proud vendor stance sway
      const breath = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.9);
      const sway = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.95);
      charRig.bodyGroup.position.y = breath * 0.008;
      charRig.bodyGroup.position.x = -animState.lean * 0.03;
      charRig.bodyGroup.rotation.z = animState.lean * 0.032 + sway * 0.01;
      charRig.bodyGroup.rotation.y = -animState.lean * 0.08;

      // Expressive head glance between the Red Sugandha glass and customer
      charRig.headGroup.rotation.y = -animState.headTurn * 0.24 + sway * 0.025;
      charRig.headGroup.rotation.x = animState.headNod * 0.09 + breath * 0.012;
      charRig.headGroup.rotation.z = -animState.present * 0.035;

      // Natural blinking cadence
      if (!prefersReducedMotion) {
        const blinkCycle = elapsed % 3.8;
        const blinkAmt =
          blinkCycle > 3.58
            ? Math.sin(((blinkCycle - 3.58) / 0.22) * Math.PI)
            : 0;
        const eyeSquint = animState.smile * 0.08;
        charRig.eyelidsGroup.scale.y = Math.max(0.08, 1 - blinkAmt * 0.92 - eyeSquint);
      } else {
        charRig.eyelidsGroup.scale.y = 0.94;
      }

      // Dynamic friendly eyebrows & warm cheeks
      const browY = 0.082 + animState.browLift * 0.012;
      charRig.leftBrow.position.y = browY;
      charRig.rightBrow.position.y = browY;

      const cheekMat = charRig.leftCheek.material as THREE.MeshStandardMaterial;
      cheekMat.opacity = 0.22 + animState.present * 0.08;

      // Warm cheerful vendor open smile with bright teeth
      charRig.mouthSip.visible = false;
      charRig.mouthBigSmile.visible = true;
      charRig.mouthFriendly.visible = false;
      charRig.mouthBigSmile.scale.setScalar(0.96 + animState.present * 0.08);

      // Left arm (viewer's left, nearest the Red Sugandha glass): proud open-palm presenting gesture
      _handTarget.lerpVectors(_presentRestTarget, _presentPeakTarget, animState.present);
      _handTarget.y += breath * 0.012;
      solveCharacterArmIK(
        charRig.leftShoulderLocal,
        _handTarget,
        0.37,
        0.36,
        _leftPole,
        charRig.leftUpperArm,
        charRig.leftForearm,
        charRig.leftHand
      );
      _handTempQuat.slerpQuaternions(_handRestQuat, _handPresentQuat, animState.present);
      charRig.leftHand.quaternion.copy(_handTempQuat);
      charRig.leftFingers.rotation.x = -0.14 + animState.present * 0.08;

      // Right arm: natural poised posture beside apron/waist
      _rightHandTarget.set(
        0.41 + animState.lean * 0.02,
        0.94 + breath * 0.011,
        0.18 - animState.present * 0.03
      );
      solveCharacterArmIK(
        charRig.rightShoulderLocal,
        _rightHandTarget,
        0.37,
        0.36,
        _rightPole,
        charRig.rightUpperArm,
        charRig.rightForearm,
        charRig.rightHand
      );
      charRig.rightHand.rotation.set(0.34, -0.24, -0.22);

      // 3D Floating Lemon Slices slowly rotating and bobbing in depth
      if (!prefersReducedMotion) {
        for (let i = 0; i < floatingLemons.length; i++) {
          const fl = floatingLemons[i];
          fl.mesh.position.y = fl.pos.y + Math.sin(elapsed * fl.speed + fl.phase) * 0.075;
          fl.mesh.position.x = fl.pos.x + Math.cos(elapsed * 0.55 + fl.phase) * 0.025;
          fl.mesh.rotation.set(
            0.35 + Math.sin(elapsed * 0.65 + fl.phase) * 0.24,
            elapsed * 0.45 * (i % 2 === 0 ? 1 : -1) + fl.phase,
            Math.cos(elapsed * 0.5 + fl.phase) * 0.2
          );
        }

        const targetLiqZ = Math.sin(elapsed * 2.1) * 0.018;
        const targetLiqX = Math.cos(elapsed * 1.65) * 0.014;
        liquidTiltZ = THREE.MathUtils.damp(liquidTiltZ, targetLiqZ, 5.5, delta);
        liquidTiltX = THREE.MathUtils.damp(liquidTiltX, targetLiqX, 5.5, delta);
        topCap.rotation.z = liquidTiltZ;
        topCap.rotation.x = liquidTiltX;
        const rippleScale = 1 + Math.sin(elapsed * 3.6) * 0.005;
        topCap.scale.set(rippleScale, 1, rippleScale);

        iceGroup.children.forEach((cube, idx) => {
          cube.position.y = iceBaseY[idx] + Math.sin(elapsed * 1.45 + idx * 1.1) * 0.015;
          cube.rotation.z = Math.sin(elapsed * 0.9 + idx) * 0.04;
        });

        katira.children.forEach((chunk, idx) => {
          chunk.position.y = katiraBaseY[idx] + Math.sin(elapsed * 0.95 + idx * 0.8) * 0.017;
        });

        for (let i = 0; i < seeds.length; i++) {
          const s = seeds[i];
          _dummy.position.set(
            s.baseX + Math.sin(elapsed * 0.65 + s.phase) * 0.011,
            s.baseY + Math.sin(elapsed * s.speed + s.phase) * 0.017,
            s.baseZ + Math.cos(elapsed * 0.55 + s.phase) * 0.011
          );
          _dummy.rotation.set(s.phase + elapsed * 0.18, s.phase, 0);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          coreMesh.setMatrixAt(i, _dummy.matrix);
          haloMesh.setMatrixAt(i, _dummy.matrix);
        }
        coreMesh.instanceMatrix.needsUpdate = true;
        haloMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          const cycleY = ((b.baseY + 1.0 + elapsed * b.speed) % 1.72) - 1.0;
          _dummy.position.set(
            b.baseX + Math.sin(elapsed * 2.4 + b.phase) * 0.016,
            cycleY,
            b.baseZ + Math.cos(elapsed * 2.0 + b.phase) * 0.016
          );
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(b.scale);
          _dummy.updateMatrix();
          fizzMesh.setMatrixAt(i, _dummy.matrix);
        }
        fizzMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < mistSpecs.length; i++) {
          const m = mistSpecs[i];
          const a = m.angle + elapsed * 0.16;
          const driftY = ((m.baseY + 0.75 + elapsed * m.speed) % 1.45) - 0.75;
          _dummy.position.set(
            drinkGroup.position.x + Math.cos(a) * m.radius,
            drinkGroup.position.y + driftY,
            drinkGroup.position.z + Math.sin(a) * m.radius * 0.7
          );
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(m.scale);
          _dummy.updateMatrix();
          chillMistMesh.setMatrixAt(i, _dummy.matrix);
        }
        chillMistMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) {
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      tl?.kill();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      cleanup();
    };
  }, [shouldRender3D, isSoftwareGl, isMobile, prefersReducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
    pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  if (!shouldRender3D) {
    return (
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-09_at_15.50.02_6f36df10.jpeg"
          alt="Realistic contoured glass filled with red Sugandha, black Sabja seeds, and Katora"
          className="h-[290px] w-[220px] sm:h-[340px] sm:w-[250px] rounded-full object-cover [mask-image:radial-gradient(ellipse_78%_84%_at_50%_50%,#000_58%,transparent_100%)]"
        />
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing select-none"
      aria-label="Animated 3D male Sugandha vendor in a pink turban and cherry-red apron proudly presenting our large red Sugandha cool drink surrounded by floating 3D lemon slices"
      role="img"
    >
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}

