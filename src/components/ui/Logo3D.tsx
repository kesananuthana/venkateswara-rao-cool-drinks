import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { motion } from 'motion/react';
import { useWebGLCapability } from '../../hooks/useWebGLCapability';

const LOGO_SRC = '/assets/aistudio/Sugandha_Fresh_Juice_Logo_05cc6174.png';

interface Logo3DProps {
  sizeClass?: string;
  useWebGL?: boolean;
}

export function Logo3D({ sizeClass = 'h-12 w-12', useWebGL = true }: Logo3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const { supported, isSoftwareGl, prefersReducedMotion } = useWebGLCapability();
  const [contextLost, setContextLost] = useState(false);

  const shouldRender3D = useWebGL && supported && !contextLost && !prefersReducedMotion;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !shouldRender3D) return;

    const width = Math.max(container.clientWidth, 44);
    const height = Math.max(container.clientHeight, 44);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 20);
    camera.position.set(0, 0.08, 4.15);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xfce1e6, 1.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff6e0, 1.85);
    key.position.set(2.5, 3.5, 3.5);
    scene.add(key);

    const medallionGroup = new THREE.Group();
    scene.add(medallionGroup);

    // 1. Thick glossy white enamel disc core
    const discGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.15, 48);
    discGeo.rotateX(Math.PI / 2);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf9,
      roughness: 0.25,
      metalness: 0.08,
    });
    const discMesh = new THREE.Mesh(discGeo, discMat);
    medallionGroup.add(discMesh);

    // 2. Gleaming 24k golden outer bezel ring
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c842,
      roughness: 0.22,
      metalness: 0.78,
    });
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.068, 16, 48), goldMat);
    medallionGroup.add(bezel);

    // 3. Cherry-red inner pinstripe ring
    const cherryMat = new THREE.MeshStandardMaterial({
      color: 0xd2042d,
      roughness: 0.34,
      metalness: 0.15,
    });
    const frontCherryRing = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.022, 10, 48), cherryMat);
    frontCherryRing.position.z = 0.072;
    const backCherryRing = frontCherryRing.clone();
    backCherryRing.position.z = -0.072;
    medallionGroup.add(frontCherryRing, backCherryRing);

    // 4. Front & Back high-res Sugandha Brand Logo Medallion faces
    const loader = new THREE.TextureLoader();
    const logoTex = loader.load(LOGO_SRC, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      faceMat.needsUpdate = true;
    });
    logoTex.colorSpace = THREE.SRGBColorSpace;

    const faceGeo = new THREE.CircleGeometry(0.9, 48);
    const faceMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      roughness: 0.38,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const frontFace = new THREE.Mesh(faceGeo, faceMat);
    frontFace.position.z = 0.078;

    const backFace = new THREE.Mesh(faceGeo, faceMat);
    backFace.position.z = -0.078;
    backFace.rotation.y = Math.PI;

    medallionGroup.add(frontFace, backFace);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Continuous smooth 3D showcase spin + gentle floating bob + pointer tilt
      const targetX = Math.sin(elapsed * 1.5) * 0.14 - pointerRef.current.y * 0.35;
      const targetZ = Math.cos(elapsed * 1.1) * 0.06;
      medallionGroup.rotation.y = elapsed * 1.05 + pointerRef.current.x * 0.6;
      medallionGroup.rotation.x = THREE.MathUtils.damp(medallionGroup.rotation.x, targetX, 5, delta);
      medallionGroup.rotation.z = THREE.MathUtils.damp(medallionGroup.rotation.z, targetZ, 5, delta);
      medallionGroup.position.y = Math.sin(elapsed * 2.1) * 0.045;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      logoTex.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [shouldRender3D, isSoftwareGl]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  if (!shouldRender3D) {
    if (!prefersReducedMotion && !useWebGL) {
      return (
        <div className={`relative shrink-0 [perspective:420px] ${sizeClass}`}>
          <motion.img
            src={LOGO_SRC}
            alt="Sugandha - Freshness in Every Sip logo"
            animate={{ rotateY: [-18, 18, -18], y: [0, -2, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="h-full w-full rounded-full bg-white p-0.5 object-contain shadow-sm ring-1 ring-[#D2042D]/20"
          />
        </div>
      );
    }

    return (
      <img
        src={LOGO_SRC}
        alt="Sugandha - Freshness in Every Sip logo"
        className={`${sizeClass} shrink-0 rounded-full bg-white p-0.5 object-contain shadow-sm ring-1 ring-[#D2042D]/15`}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`${sizeClass} relative shrink-0`}
      aria-label="3D animated Sugandha logo"
      role="img"
    />
  );
}
