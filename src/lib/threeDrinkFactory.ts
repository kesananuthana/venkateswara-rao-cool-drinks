import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export interface StudioRendererBundle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  pmremGenerator: THREE.PMREMGenerator;
  envTexture: THREE.Texture;
  cleanup: () => void;
}

export function createStudioRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean
): StudioRendererBundle {
  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 300);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environment = envTexture;

  // Balanced warm/cool 3-point beverage studio rig
  const hemiLight = new THREE.HemisphereLight(0xfff9f2, 0xfbd4de, 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5dc, 2.1);
  keyLight.position.set(4.2, 6.2, 5.2);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3;
    keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 3;
    keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffe2ea, 1.5);
  rimLight.position.set(-4.5, 4.2, -3.8);
  scene.add(rimLight);

  const backGlowLight = new THREE.PointLight(0xff4d6d, 1.15, 10);
  backGlowLight.position.set(0, -0.1, -2.4);
  scene.add(backGlowLight);

  const fillLight = new THREE.PointLight(0xffffff, 0.75, 16);
  fillLight.position.set(-3.4, 1.6, 4.2);
  scene.add(fillLight);

  // Studio softbox panels for crisp elongated vertical reflections on curved glassware
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();

    const leftSoftbox = new THREE.RectAreaLight(0xfff9f0, 4.2, 1.1, 4.2);
    leftSoftbox.position.set(-3.2, 0.35, 2.4);
    leftSoftbox.lookAt(0, 0.05, 0);
    scene.add(leftSoftbox);

    const rightSoftbox = new THREE.RectAreaLight(0xffeaf0, 3.2, 0.9, 3.8);
    rightSoftbox.position.set(3.4, 0.25, 2.0);
    rightSoftbox.lookAt(0, 0.05, 0);
    scene.add(rightSoftbox);
  }

  const cleanup = () => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
            m.dispose();
          });
        } else if (obj.material) {
          const mat = obj.material as THREE.MeshStandardMaterial;
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
      }
    });
    envTexture.dispose();
    pmremGenerator.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { renderer, scene, pmremGenerator, envTexture, cleanup };
}

export function createContactShadowDisc(radius = 1.4): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Grounding shadow with subtle crimson-ruby caustic ring like sunlit glassware
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    grad.addColorStop(0, 'rgba(48, 22, 26, 0.36)');
    grad.addColorStop(0.38, 'rgba(185, 8, 40, 0.14)');
    grad.addColorStop(0.68, 'rgba(210, 4, 45, 0.06)');
    grad.addColorStop(1, 'rgba(48, 39, 39, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -1.42;
  return mesh;
}

function applyCrystalFresnelGlassShader(mat: THREE.MeshPhysicalMaterial, baseAlpha: number, rimStrength: number) {
  mat.customProgramCacheKey = () => `crystal-fresnel-glass-v2-${baseAlpha}-${rimStrength}`;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      vec3 fViewDir = normalize(vViewPosition);
      vec3 fNorm = normalize(normal);
      float ndv = clamp(abs(dot(fNorm, fViewDir)), 0.0, 1.0);
      float fresnelEdge = pow(1.0 - ndv, 2.8);
      float softboxBand = smoothstep(0.68, 0.94, abs(fNorm.x)) * (0.2 + 0.65 * fresnelEdge);
      gl_FragColor.rgb += vec3(1.0, 0.97, 0.98) * (fresnelEdge * ${rimStrength.toFixed(2)} + softboxBand * 0.38);
      gl_FragColor.a = clamp(${baseAlpha.toFixed(2)} + fresnelEdge * 0.78 + softboxBand * 0.24, ${baseAlpha.toFixed(2)}, 0.88);
      `
    );
  };
}

export function createGlassVessel(_isSoftwareGl: boolean): THREE.Group {
  const glassGroup = new THREE.Group();

  // 1. Primary contoured soda-fountain bell glass silhouette with pinched waist, collar groove, beaded band & thick foot
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.455, 0.0),
    new THREE.Vector2(0.5, 0.07),
    new THREE.Vector2(0.482, 0.19),
    new THREE.Vector2(0.422, 0.68), // pinched waist
    new THREE.Vector2(0.568, 1.45), // flared bell
    new THREE.Vector2(0.732, 2.02), // shoulder curve
    new THREE.Vector2(0.706, 2.1), // collar groove
    new THREE.Vector2(0.758, 2.16), // raised beaded collar band
    new THREE.Vector2(0.762, 2.34),
    new THREE.Vector2(0.786, 2.48), // rolled mouth rim
    new THREE.Vector2(0.764, 2.54),
    new THREE.Vector2(0.714, 2.54),
    new THREE.Vector2(0.698, 2.38),
    new THREE.Vector2(0.665, 2.1),
    new THREE.Vector2(0.525, 1.45),
    new THREE.Vector2(0.378, 0.68),
    new THREE.Vector2(0.425, 0.21),
    new THREE.Vector2(0.0, 0.21),
  ];
  const outerGeo = new THREE.LatheGeometry(pts, 64);
  outerGeo.translate(0, -1.25, 0);
  outerGeo.computeVertexNormals();

  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.02,
    roughness: 0.02,
    transparent: true,
    opacity: 0.3,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 2.6,
    specularIntensity: 1.0,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  applyCrystalFresnelGlassShader(outerMat, 0.02, 0.45);

  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.renderOrder = 8;
  glassGroup.add(outerMesh);

  // 2. Inner glass wall reflection liner (reveals true double-wall glass thickness above liquid & along contours)
  const innerWallPts: THREE.Vector2[] = [
    new THREE.Vector2(0.424, 0.21),
    new THREE.Vector2(0.377, 0.68),
    new THREE.Vector2(0.524, 1.45),
    new THREE.Vector2(0.664, 2.1),
    new THREE.Vector2(0.697, 2.38),
    new THREE.Vector2(0.713, 2.535),
  ];
  const innerGeo = new THREE.LatheGeometry(innerWallPts, 56);
  innerGeo.translate(0, -1.25, 0);
  innerGeo.computeVertexNormals();

  const innerMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5f7,
    roughness: 0.04,
    metalness: 0.02,
    transparent: true,
    opacity: 0.24,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
    depthWrite: false,
    side: THREE.BackSide,
  });
  applyCrystalFresnelGlassShader(innerMat, 0.03, 0.34);

  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  innerMesh.renderOrder = 8;
  glassGroup.add(innerMesh);

  // 3. Heavy solid crystal glass base block (distinctive thick-bottom refraction)
  const footPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.495, 0.07),
    new THREE.Vector2(0.478, 0.19),
    new THREE.Vector2(0.422, 0.205),
    new THREE.Vector2(0.0, 0.205),
  ];
  const footGeo = new THREE.LatheGeometry(footPts, 52);
  footGeo.translate(0, -1.25, 0);
  footGeo.computeVertexNormals();

  const footMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd6de,
    emissive: 0x620012,
    emissiveIntensity: 0.14,
    roughness: 0.04,
    metalness: 0.04,
    transparent: true,
    opacity: 0.48,
    clearcoat: 1.0,
    envMapIntensity: 2.4,
    depthWrite: false,
  });
  applyCrystalFresnelGlassShader(footMat, 0.22, 0.42);

  const footMesh = new THREE.Mesh(footGeo, footMat);
  footMesh.renderOrder = 8;
  glassGroup.add(footMesh);

  // 4. Crisp embossed collar band & rolled glass rim specular rings
  const collarRingGeo = new THREE.TorusGeometry(0.752, 0.015, 14, 60);
  collarRingGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 2.5,
    depthWrite: false,
  });
  const collarRing = new THREE.Mesh(collarRingGeo, ringMat);
  collarRing.position.y = 2.16 - 1.25;
  collarRing.renderOrder = 9;

  const lipRingGeo = new THREE.TorusGeometry(0.742, 0.022, 16, 64);
  lipRingGeo.rotateX(Math.PI / 2);
  const lipRing = new THREE.Mesh(lipRingGeo, ringMat);
  lipRing.position.y = 2.53 - 1.25;
  lipRing.renderOrder = 9;

  glassGroup.add(collarRing, lipRing);

  return glassGroup;
}

export function createSugandhaLiquid(_isSoftwareGl: boolean): {
  group: THREE.Group;
  liquidMesh: THREE.Mesh;
  topCap: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Opaque deep garnet-crimson inner core with Beer-Lambert ruby edge scatter
  const corePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.21),
    new THREE.Vector2(0.365, 0.21),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.464, 1.45),
    new THREE.Vector2(0.598, 2.02),
    new THREE.Vector2(0.0, 2.02),
  ];
  const coreGeo = new THREE.LatheGeometry(corePts, 48);
  coreGeo.translate(0, -1.25, 0);
  coreGeo.computeVertexNormals();

  // 100% opaque thick crimson-red inner core blocking any pale background bleed-through
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xc20018,
    emissive: 0x6b000c,
    emissiveIntensity: 0.44,
    roughness: 0.16,
    metalness: 0.0,
    envMapIntensity: 0.75,
  });
  coreMat.customProgramCacheKey = () => 'sugandha-subsurface-core-v3';
  coreMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      vec3 sView = normalize(vViewPosition);
      vec3 sNorm = normalize(normal);
      float edgeGlow = pow(1.0 - clamp(abs(dot(sNorm, sView)), 0.0, 1.0), 1.8);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.92, 0.03, 0.15), edgeGlow * 0.45);
      `
    );
  };

  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.renderOrder = 1;
  group.add(coreMesh);

  // Glossy outer thick red Sugandha syrup sheath hugging the inner glass wall
  const bodyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.205),
    new THREE.Vector2(0.422, 0.205),
    new THREE.Vector2(0.375, 0.68),
    new THREE.Vector2(0.522, 1.45),
    new THREE.Vector2(0.66, 2.04),
    new THREE.Vector2(0.0, 2.04),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 56);
  bodyGeo.translate(0, -1.25, 0);
  bodyGeo.computeVertexNormals();

  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9001e,
    emissive: 0x78000f,
    emissiveIntensity: 0.34,
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.25,
    depthWrite: false,
  });

  const liquidMesh = new THREE.Mesh(bodyGeo, liquidMat);
  liquidMesh.renderOrder = 3;
  group.add(liquidMesh);

  // Realistic concave crimson liquid meniscus curving slightly up where syrup clings to glass wall
  const meniscusPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 2.04),
    new THREE.Vector2(0.46, 2.042),
    new THREE.Vector2(0.58, 2.048),
    new THREE.Vector2(0.642, 2.062),
    new THREE.Vector2(0.662, 2.084),
  ];
  const capGeo = new THREE.LatheGeometry(meniscusPts, 56);
  capGeo.translate(0, -1.25, 0);
  capGeo.computeVertexNormals();

  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc0326,
    emissive: 0x6e0010,
    emissiveIntensity: 0.38,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.96,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const topCap = new THREE.Mesh(capGeo, capMat);
  topCap.renderOrder = 5;
  group.add(topCap);

  return { group, liquidMesh, topCap };
}

export function createLemonSlice(scale = 1): THREE.Group {
  const lemonGroup = new THREE.Group();

  const rindGeo = new THREE.TorusGeometry(0.32, 0.04, 12, 32);
  const rindMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf28,
    roughness: 0.48,
    metalness: 0.0,
  });
  const rind = new THREE.Mesh(rindGeo, rindMat);
  lemonGroup.add(rind);

  const pithGeo = new THREE.RingGeometry(0.24, 0.3, 28);
  const pithMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const pithFront = new THREE.Mesh(pithGeo, pithMat);
  pithFront.position.z = 0.015;
  const pithBack = pithFront.clone();
  pithBack.position.z = -0.015;
  lemonGroup.add(pithFront, pithBack);

  const fleshGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.032, 24);
  fleshGeo.rotateX(Math.PI / 2);
  const fleshMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe45e,
    roughness: 0.18,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.9,
  });
  const flesh = new THREE.Mesh(fleshGeo, fleshMat);
  lemonGroup.add(flesh);

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const spokeGeo = new THREE.BoxGeometry(0.49, 0.014, 0.036);
    const spoke = new THREE.Mesh(spokeGeo, lineMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    lemonGroup.add(spoke);
  }

  lemonGroup.scale.setScalar(scale);
  return lemonGroup;
}

export function createIceCubes(count = 5, _isSoftwareGl = false): THREE.Group {
  const group = new THREE.Group();
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeef2,
    emissive: 0xffd0da,
    emissiveIntensity: 0.12,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.1,
    depthWrite: false,
  });
  applyCrystalFresnelGlassShader(iceMat, 0.22, 0.42);

  const shape = new THREE.Shape();
  const s = 0.135;
  shape.moveTo(-s, -s);
  shape.lineTo(s, -s);
  shape.lineTo(s, s);
  shape.lineTo(-s, s);
  shape.closePath();

  const iceGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.042,
    bevelSegments: 3,
  });
  iceGeo.center();

  // Slightly organic melted ice contour perturbation
  const pos = iceGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const melt = 1 + 0.05 * Math.sin(x * 18 + y * 14) * Math.cos(z * 16);
    pos.setXYZ(i, x * melt, y * melt, z * melt);
  }
  iceGeo.computeVertexNormals();

  const offsets = [
    [-0.24, 0.62, 0.14],
    [0.23, 0.56, -0.14],
    [0.01, 0.69, 0.04],
    [-0.14, 0.36, -0.2],
    [0.2, 0.31, 0.18],
  ];

  for (let i = 0; i < Math.min(count, offsets.length); i++) {
    const cube = new THREE.Mesh(iceGeo, iceMat);
    cube.position.set(offsets[i][0], offsets[i][1], offsets[i][2]);
    cube.rotation.set(i * 0.6 + 0.35, i * 0.95, i * 0.42);
    cube.renderOrder = 3;
    group.add(cube);
  }
  return group;
}

export interface SabjaSeedData {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  scale: number;
}

export function createSabjaSeeds(count = 136): {
  coreMesh: THREE.InstancedMesh;
  haloMesh: THREE.InstancedMesh;
  seeds: SabjaSeedData[];
} {
  // Pure matte jet-black Sabja seed kernel (zero environment reflection washout)
  const coreGeo = new THREE.SphereGeometry(0.03, 10, 10);
  coreGeo.scale(0.92, 1.38, 0.85);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x010102,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });

  // Subtle translucent outer mucilage jelly rim drawn BEFORE the jet-black seed core so the center stays 100% black
  const haloGeo = new THREE.SphereGeometry(0.041, 10, 10);
  haloGeo.scale(0.96, 1.3, 0.9);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xffd4df,
    roughness: 0.28,
    metalness: 0.0,
    envMapIntensity: 0.25,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const coreMesh = new THREE.InstancedMesh(coreGeo, coreMat, count);
  const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, count);
  coreMesh.frustumCulled = false;
  haloMesh.frustumCulled = false;
  haloMesh.renderOrder = 6;
  coreMesh.renderOrder = 7;

  const seeds: SabjaSeedData[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    // Cluster ~28% of Sabja seeds near the top meniscus raft, matching authentic Sugandha glasses
    const topBand = i >= Math.floor(count * 0.72);
    const t = topBand ? 0.91 + Math.random() * 0.085 : Math.random() * 0.91;
    const y = -1.01 + t * 1.79;
    const contourFactor =
      y < -0.57
        ? THREE.MathUtils.lerp(0.41, 0.37, (y + 1.03) / 0.46)
        : y < 0.2
        ? THREE.MathUtils.lerp(0.37, 0.51, (y + 0.57) / 0.77)
        : THREE.MathUtils.lerp(0.51, 0.642, (y - 0.2) / 0.59);
    const angle = Math.random() * Math.PI * 2;
    const r = topBand
      ? contourFactor * (0.48 + Math.random() * 0.48)
      : contourFactor * (0.9 + Math.random() * 0.07);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const scale = 0.92 + Math.random() * 0.4;

    seeds.push({
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: Math.random() * Math.PI * 2,
      speed: 0.55 + Math.random() * 0.75,
      scale,
    });

    dummy.position.set(x, y, z);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    coreMesh.setMatrixAt(i, dummy.matrix);
    haloMesh.setMatrixAt(i, dummy.matrix);
  }
  coreMesh.instanceMatrix.needsUpdate = true;
  haloMesh.instanceMatrix.needsUpdate = true;
  coreMesh.computeBoundingSphere();
  haloMesh.computeBoundingSphere();

  return { coreMesh, haloMesh, seeds };
}

function createOrganicKatiraGeometry(variant: number): THREE.IcosahedronGeometry {
  // Irregular puffy, hydrated Gond Katira (Katora) crystal-cloud jelly blob
  const geo = new THREE.IcosahedronGeometry(0.105, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const lobe =
      1 +
      0.28 * Math.sin(x * (18 + variant * 3) + y * 14 + variant) * Math.cos(z * 16 - variant) +
      0.16 * Math.cos(y * 22 + z * 13);
    pos.setXYZ(i, x * lobe, y * lobe * 0.86, z * lobe * 1.08);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createKatiraGelChunks(count = 16): THREE.Group {
  const group = new THREE.Group();
  const variants = [
    createOrganicKatiraGeometry(0),
    createOrganicKatiraGeometry(1),
    createOrganicKatiraGeometry(2),
  ];

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffedf1,
    emissive: 0xff5478,
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.0,
    sheen: 0.75,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xffffff),
    transparent: true,
    opacity: 0.64,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75,
    depthWrite: false,
  });
  mat.customProgramCacheKey = () => 'katora-gel-fresnel-v1';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      vec3 kView = normalize(vViewPosition);
      vec3 kNorm = normalize(normal);
      float kRim = pow(1.0 - clamp(abs(dot(kNorm, kView)), 0.0, 1.0), 1.6);
      gl_FragColor.rgb += vec3(1.0, 0.88, 0.92) * (kRim * 0.42);
      gl_FragColor.a = clamp(0.46 + kRim * 0.42, 0.46, 0.88);
      `
    );
  };

  for (let i = 0; i < count; i++) {
    const geo = variants[i % variants.length];
    const chunk = new THREE.Mesh(geo, mat);
    const t = (i + 0.5) / count;
    const y = -0.9 + t * 1.48;
    const contourR =
      y < -0.57
        ? THREE.MathUtils.lerp(0.39, 0.34, (y + 1.03) / 0.46)
        : y < 0.2
        ? THREE.MathUtils.lerp(0.34, 0.48, (y + 0.57) / 0.77)
        : THREE.MathUtils.lerp(0.48, 0.6, (y - 0.2) / 0.59);
    const angle = i * 2.39996 + 0.35; // golden angle natural distribution
    const r = contourR * (0.72 + (i % 3) * 0.09);
    chunk.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    const baseS = 0.76 + (i % 4) * 0.16;
    chunk.scale.set(baseS * 1.08, baseS * 0.88, baseS);
    chunk.rotation.set(i * 0.85, i * 1.25, i * 0.42);
    chunk.renderOrder = 3;
    group.add(chunk);
  }
  return group;
}

export interface MicroBubbleData {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  scale: number;
}

export function createFizzMicroBubbles(count = 72): {
  mesh: THREE.InstancedMesh;
  bubbles: MicroBubbleData[];
} {
  const geo = new THREE.SphereGeometry(0.011, 8, 8);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xffd9e2,
    emissiveIntensity: 0.35,
    roughness: 0.05,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;

  const bubbles: MicroBubbleData[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const y = -0.98 + Math.random() * 1.72;
    const contourFactor =
      y < -0.57
        ? THREE.MathUtils.lerp(0.39, 0.35, (y + 1.03) / 0.46)
        : y < 0.2
        ? THREE.MathUtils.lerp(0.35, 0.49, (y + 0.57) / 0.77)
        : THREE.MathUtils.lerp(0.49, 0.62, (y - 0.2) / 0.59);
    const theta = Math.random() * Math.PI * 2;
    const r = contourFactor * (0.65 + Math.random() * 0.28);
    const scale = 0.6 + Math.random() * 0.85;
    bubbles.push({
      baseX: Math.cos(theta) * r,
      baseY: y,
      baseZ: Math.sin(theta) * r,
      speed: 0.14 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      scale,
    });
    dummy.position.set(bubbles[i].baseX, y, bubbles[i].baseZ);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();

  return { mesh, bubbles };
}

export function createCondensationDroplets(
  count = 88,
  minY = -1.04,
  maxY = 1.18,
  radiusFn = (y: number) =>
    y < -0.57
      ? THREE.MathUtils.lerp(0.49, 0.422, (y + 1.07) / 0.5)
      : y < 0.77
      ? THREE.MathUtils.lerp(0.422, 0.732, (y + 0.57) / 1.34)
      : 0.758
): THREE.InstancedMesh {
  const dropGeo = new THREE.SphereGeometry(0.017, 10, 10);
  dropGeo.scale(1, 1.28, 0.52);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.02,
    metalness: 0.0,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
    envMapIntensity: 2.4,
    depthWrite: false,
  });

  const mesh = new THREE.InstancedMesh(dropGeo, dropMat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const y = minY + Math.random() * (maxY - minY);
    const r = radiusFn(y) + 0.008;
    const theta = Math.random() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    dummy.position.set(x, y, z);
    dummy.lookAt(x * 2, y, z * 2);
    const beadSize = i % 5 === 0 ? 1.15 + Math.random() * 0.55 : 0.45 + Math.random() * 0.75;
    dummy.scale.setScalar(beadSize);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.renderOrder = 9;
  return mesh;
}

export function createDrinkStraw(
  renderer: THREE.WebGLRenderer,
  bendDirection: 1 | -1 = 1
): THREE.Group {
  const strawGroup = new THREE.Group();

  // Procedural candy-crimson & warm-cream diagonal striped drinking straw texture
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFF9F2';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#D2042D';
    ctx.beginPath();
    for (let offset = -256; offset < 512; offset += 64) {
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + 26, 0);
      ctx.lineTo(offset + 282, 256);
      ctx.lineTo(offset + 256, 256);
      ctx.closePath();
    }
    ctx.fill();

    // Fine coral highlight pinstripe next to crimson bands
    ctx.fillStyle = '#FF708D';
    ctx.beginPath();
    for (let offset = -256; offset < 512; offset += 64) {
      ctx.moveTo(offset + 28, 0);
      ctx.lineTo(offset + 33, 0);
      ctx.lineTo(offset + 289, 256);
      ctx.lineTo(offset + 284, 256);
      ctx.closePath();
    }
    ctx.fill();
  }

  const stripeTex = new THREE.CanvasTexture(canvas);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(6, 1);
  stripeTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  // Curved path entering front outer syrup zone at top shoulder and emerging gracefully over mouth rim
  const sx = bendDirection;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 0.02, 0.12, 0.48),
    new THREE.Vector3(sx * 0.16, 0.54, 0.42),
    new THREE.Vector3(sx * 0.3, 0.94, 0.25),
    new THREE.Vector3(sx * 0.4, 1.24, 0.13),
    new THREE.Vector3(sx * 0.48, 1.44, 0.07),
    new THREE.Vector3(sx * 0.58, 1.54, 0.05),
    new THREE.Vector3(sx * 0.68, 1.58, 0.04),
  ]);

  const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.044, 20, false);
  const strawMat = new THREE.MeshPhysicalMaterial({
    map: stripeTex,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });

  const strawMesh = new THREE.Mesh(tubeGeo, strawMat);
  strawMesh.renderOrder = 2;
  strawGroup.add(strawMesh);

  // Accordion bendy collar ribs near the neck bend
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xfff3eb,
    roughness: 0.34,
    metalness: 0.0,
  });
  for (let i = 0; i < 6; i++) {
    const t = 0.72 + i * 0.017;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const ribGeo = new THREE.TorusGeometry(0.045, 0.0055, 8, 20);
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.copy(pt);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    rib.renderOrder = 2;
    strawGroup.add(rib);
  }

  // Hollow mouth opening at the top tip of the straw
  const tipPt = curve.getPointAt(1);
  const tipTan = curve.getTangentAt(1);
  const holeGeo = new THREE.CircleGeometry(0.035, 18);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x3b0d14, side: THREE.DoubleSide });
  const holeMesh = new THREE.Mesh(holeGeo, holeMat);
  holeMesh.position.copy(tipPt).addScaledVector(tipTan, 0.002);
  holeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tipTan);
  holeMesh.renderOrder = 2;
  strawGroup.add(holeMesh);

  return strawGroup;
}

export function getSugandhaBottleOuterRadius(y: number): number {
  // Normalized bottle height: y from -1.80 (bottom) to +1.80 (top lip) => total 3.60 units, body radius 0.50
  const localY = y + 1.8;
  if (localY <= 0.12) return THREE.MathUtils.lerp(0.44, 0.5, localY / 0.12);
  if (localY <= 1.64) return 0.5;
  if (localY <= 2.18) {
    const t = (localY - 1.64) / (2.18 - 1.64);
    // Smooth S-curve shoulder from 0.50 to 0.305
    const s = t * t * (3 - 2 * t);
    return THREE.MathUtils.lerp(0.5, 0.305, s);
  }
  if (localY <= 3.25) {
    const t = (localY - 2.18) / (3.25 - 2.18);
    return THREE.MathUtils.lerp(0.305, 0.232, t);
  }
  if (localY <= 3.44) return 0.246;
  return 0.248;
}

export interface SugandhaBottleRig {
  group: THREE.Group;
  bubblesMesh: THREE.InstancedMesh;
  bubbles: MicroBubbleData[];
  liquidSheathMat: THREE.MeshPhysicalMaterial;
  disposeTextures: () => void;
}

export function createSugandhaBottleModel(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): SugandhaBottleRig {
  const bottleGroup = new THREE.Group();
  const createdTextures: THREE.Texture[] = [];
  const Y_OFFSET = -1.8;

  // 1. Primary Crystal Glass Bottle Shell matching the Home hero Sugandha bottle (3.60:1.00 slender ratio)
  const bottlePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.435, 0.0),
    new THREE.Vector2(0.495, 0.075),
    new THREE.Vector2(0.502, 0.18),
    new THREE.Vector2(0.498, 0.88),
    new THREE.Vector2(0.502, 1.54),
    new THREE.Vector2(0.494, 1.68),
    new THREE.Vector2(0.456, 1.84),
    new THREE.Vector2(0.388, 2.01),
    new THREE.Vector2(0.312, 2.18),
    new THREE.Vector2(0.28, 2.48),
    new THREE.Vector2(0.252, 2.86),
    new THREE.Vector2(0.232, 3.24),
    new THREE.Vector2(0.252, 3.33), // subtle glass collar bead
    new THREE.Vector2(0.235, 3.39),
    new THREE.Vector2(0.254, 3.46), // crown lip ring
    new THREE.Vector2(0.244, 3.55),
    new THREE.Vector2(0.18, 3.55),
    new THREE.Vector2(0.165, 3.34),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 72);
  bottleGeo.translate(0, Y_OFFSET, 0);
  bottleGeo.computeVertexNormals();

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.03,
    transmission: isSoftwareGl ? 0 : 0.94,
    transparent: true,
    opacity: isSoftwareGl ? 0.3 : 1.0,
    ior: 1.52,
    thickness: 0.45,
    attenuationColor: new THREE.Color(0xfff6f7),
    attenuationDistance: 3.5,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 2.8,
    specularIntensity: 1.0,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  if (isSoftwareGl) {
    applyCrystalFresnelGlassShader(glassMat, 0.03, 0.48);
  }

  const glassMesh = new THREE.Mesh(bottleGeo, glassMat);
  glassMesh.renderOrder = 8;
  glassMesh.castShadow = !isSoftwareGl;
  bottleGroup.add(glassMesh);

  // 2. Inner glass wall reflection contour (reveals real wall thickness in empty upper neck)
  const innerGlassPts: THREE.Vector2[] = [
    new THREE.Vector2(0.452, 0.18),
    new THREE.Vector2(0.452, 1.62),
    new THREE.Vector2(0.352, 1.99),
    new THREE.Vector2(0.264, 2.2),
    new THREE.Vector2(0.208, 2.86),
    new THREE.Vector2(0.184, 3.24),
    new THREE.Vector2(0.166, 3.48),
  ];
  const innerGlassGeo = new THREE.LatheGeometry(innerGlassPts, 56);
  innerGlassGeo.translate(0, Y_OFFSET, 0);
  innerGlassGeo.computeVertexNormals();
  const innerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f6,
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.BackSide,
  });
  applyCrystalFresnelGlassShader(innerGlassMat, 0.02, 0.35);
  const innerGlassMesh = new THREE.Mesh(innerGlassGeo, innerGlassMat);
  innerGlassMesh.renderOrder = 8;
  bottleGroup.add(innerGlassMesh);

  // 3. Heavy solid ruby-refractive crystal bottle base heel
  const heelPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.005),
    new THREE.Vector2(0.43, 0.005),
    new THREE.Vector2(0.488, 0.075),
    new THREE.Vector2(0.475, 0.16),
    new THREE.Vector2(0.435, 0.172),
    new THREE.Vector2(0.0, 0.172),
  ];
  const heelGeo = new THREE.LatheGeometry(heelPts, 56);
  heelGeo.translate(0, Y_OFFSET, 0);
  heelGeo.computeVertexNormals();
  const heelMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd0da,
    emissive: 0x620012,
    emissiveIntensity: 0.2,
    roughness: 0.03,
    transparent: true,
    opacity: 0.56,
    clearcoat: 1.0,
    envMapIntensity: 2.4,
    depthWrite: false,
  });
  applyCrystalFresnelGlassShader(heelMat, 0.22, 0.44);
  const heelMesh = new THREE.Mesh(heelGeo, heelMat);
  heelMesh.renderOrder = 8;
  bottleGroup.add(heelMesh);

  // 4. Opaque Deep Garnet-Crimson Sugandha Syrup Core (fills to y = 2.86 inside bottle neck like Home photo)
  const coreSyrupPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.168),
    new THREE.Vector2(0.44, 0.168),
    new THREE.Vector2(0.444, 1.62),
    new THREE.Vector2(0.346, 1.98),
    new THREE.Vector2(0.258, 2.2),
    new THREE.Vector2(0.205, 2.84),
    new THREE.Vector2(0.0, 2.84),
  ];
  const coreSyrupGeo = new THREE.LatheGeometry(coreSyrupPts, 56);
  coreSyrupGeo.translate(0, Y_OFFSET, 0);
  coreSyrupGeo.computeVertexNormals();

  const coreSyrupMat = new THREE.MeshStandardMaterial({
    color: 0xa60015,
    emissive: 0x5c000b,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.0,
    envMapIntensity: 0.85,
  });
  coreSyrupMat.customProgramCacheKey = () => 'bottle-sugandha-ruby-core-v2';
  coreSyrupMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      vec3 bView = normalize(vViewPosition);
      vec3 bNorm = normalize(normal);
      float bEdge = pow(1.0 - clamp(abs(dot(bNorm, bView)), 0.0, 1.0), 1.75);
      // Warm backlit ruby Beer-Lambert rim glow
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.95, 0.06, 0.18), bEdge * 0.54);
      `
    );
  };
  const coreSyrupMesh = new THREE.Mesh(coreSyrupGeo, coreSyrupMat);
  coreSyrupMesh.renderOrder = 1;
  bottleGroup.add(coreSyrupMesh);

  // Glossy translucent outer liquid layer hugging the inner glass wall
  const sheathPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.162),
    new THREE.Vector2(0.464, 0.162),
    new THREE.Vector2(0.466, 1.62),
    new THREE.Vector2(0.366, 1.99),
    new THREE.Vector2(0.275, 2.21),
    new THREE.Vector2(0.218, 2.85),
    new THREE.Vector2(0.0, 2.85),
  ];
  const sheathGeo = new THREE.LatheGeometry(sheathPts, 56);
  sheathGeo.translate(0, Y_OFFSET, 0);
  sheathGeo.computeVertexNormals();

  const liquidSheathMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9001e,
    emissive: 0x72000e,
    emissiveIntensity: 0.34,
    roughness: 0.03,
    metalness: 0.0,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.4,
    depthWrite: false,
  });
  const sheathMesh = new THREE.Mesh(sheathGeo, liquidSheathMat);
  sheathMesh.renderOrder = 3;
  bottleGroup.add(sheathMesh);

  // Glossy crimson top meniscus in the lower neck
  const meniscusPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 2.85),
    new THREE.Vector2(0.16, 2.852),
    new THREE.Vector2(0.205, 2.862),
    new THREE.Vector2(0.22, 2.874),
  ];
  const meniscusGeo = new THREE.LatheGeometry(meniscusPts, 48);
  meniscusGeo.translate(0, Y_OFFSET, 0);
  meniscusGeo.computeVertexNormals();
  const meniscusMesh = new THREE.Mesh(
    meniscusGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xe60928,
      emissive: 0x700010,
      emissiveIntensity: 0.42,
      roughness: 0.02,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  meniscusMesh.renderOrder = 4;
  bottleGroup.add(meniscusMesh);

  // 5. Internal Sparkling Fizz Micro-Bubbles visible between deep ruby core & glass wall (opaque so glass transmission refracts them!)
  const bubbleCount = 64;
  const bubbleGeo = new THREE.SphereGeometry(0.008, 8, 8);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeef2,
    emissive: 0xffb3c4,
    emissiveIntensity: 0.55,
    roughness: 0.05,
    clearcoat: 1.0,
  });
  const bubblesMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
  bubblesMesh.frustumCulled = false;
  bubblesMesh.renderOrder = 2;
  const bubbles: MicroBubbleData[] = [];
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < bubbleCount; i++) {
    const localY = 0.24 + ((i * 0.618) % 1) * 2.52;
    const y = localY + Y_OFFSET;
    const maxR = getSugandhaBottleOuterRadius(y) * 0.91;
    const theta = i * 2.39996;
    const r = maxR;
    const scale = 0.6 + (i % 5) * 0.22;
    bubbles.push({
      baseX: Math.cos(theta) * r,
      baseY: y,
      baseZ: Math.sin(theta) * r,
      speed: 0.12 + (i % 5) * 0.045,
      phase: (i * 0.37) % 1,
      scale,
    });
    bDummy.position.set(bubbles[i].baseX, y, bubbles[i].baseZ);
    bDummy.scale.setScalar(scale);
    bDummy.updateMatrix();
    bubblesMesh.setMatrixAt(i, bDummy.matrix);
  }
  bubblesMesh.instanceMatrix.needsUpdate = true;
  bubblesMesh.computeBoundingSphere();
  bottleGroup.add(bubblesMesh);

  // 6. Sleek Metallic Crimson & Gold Crown Crimp Cap + Neck Foil Collar (authentic Take-Home bottle seal)
  const capGroup = new THREE.Group();
  capGroup.position.y = 3.55 + Y_OFFSET;

  const crownSkirtGeo = new THREE.CylinderGeometry(0.246, 0.264, 0.115, 21, 1, false);
  // Subtle fluted crown crimps on skirt bottom
  const skirtPos = crownSkirtGeo.attributes.position;
  for (let i = 0; i < skirtPos.count; i++) {
    const px = skirtPos.getX(i);
    const py = skirtPos.getY(i);
    const pz = skirtPos.getZ(i);
    if (py < 0) {
      const ang = Math.atan2(pz, px);
      const flute = 1 + 0.055 * Math.cos(ang * 21);
      skirtPos.setX(i, px * flute);
      skirtPos.setZ(i, pz * flute);
    }
  }
  crownSkirtGeo.computeVertexNormals();
  const crownCapMat = new THREE.MeshPhysicalMaterial({
    color: 0xc20424,
    roughness: 0.22,
    metalness: 0.82,
    clearcoat: 0.75,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.8,
  });
  const crownCapMesh = new THREE.Mesh(crownSkirtGeo, crownCapMat);
  crownCapMesh.position.y = 0.025;
  crownCapMesh.castShadow = !isSoftwareGl;
  capGroup.add(crownCapMesh);

  // Gold metallic foil collar ring beneath crown lip
  const collarGoldGeo = new THREE.TorusGeometry(0.244, 0.014, 12, 48);
  collarGoldGeo.rotateX(Math.PI / 2);
  const goldFoilMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6be53,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.6,
    envMapIntensity: 2.0,
  });
  const collarGoldMesh = new THREE.Mesh(collarGoldGeo, goldFoilMat);
  collarGoldMesh.position.y = -0.095;
  capGroup.add(collarGoldMesh);

  // Top Sugandha emblem disc on crown cap
  const capLogoTex = new THREE.TextureLoader().load(
    '/assets/aistudio/Sugandha_Fresh_Juice_Logo_05cc6174.png',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
  );
  capLogoTex.colorSpace = THREE.SRGBColorSpace;
  createdTextures.push(capLogoTex);
  const capTopDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.225, 36),
    new THREE.MeshStandardMaterial({
      map: capLogoTex,
      roughness: 0.28,
      metalness: 0.15,
    })
  );
  capTopDisc.rotation.x = -Math.PI / 2;
  capTopDisc.position.y = 0.085;
  capGroup.add(capTopDisc);
  bottleGroup.add(capGroup);

  // 7. Authentic Wrap-Around Die-Cut Arch "SUGANDHA LEMON SODA" Label (matching Home hero bottle!)
  const LABEL_W = 2048;
  const LABEL_H = 1024;
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = LABEL_W;
  labelCanvas.height = LABEL_H;
  const lctx = labelCanvas.getContext('2d');

  // Subtle parchment paper bump/roughness canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');
  if (bctx) {
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    let seed = 91;
    const nextR = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 6500; i++) {
      const g = Math.round(115 + nextR() * 28);
      bctx.fillStyle = `rgb(${g},${g},${g})`;
      bctx.fillRect(nextR() * 512, nextR() * 512, 1 + nextR() * 2, 1 + nextR() * 2);
    }
  }
  const paperBumpTex = new THREE.CanvasTexture(bumpCanvas);
  paperBumpTex.wrapS = THREE.RepeatWrapping;
  paperBumpTex.wrapT = THREE.RepeatWrapping;
  paperBumpTex.repeat.set(3, 2);
  createdTextures.push(paperBumpTex);

  const traceDieCutLabelPath = (ctx: CanvasRenderingContext2D) => {
    // Cylinder wraps from back (-Z) -> right -> front (+Z at u=0.5) -> left -> back (-Z)
    // Top straight edge y = 210 across sides, rising into the iconic curved arch at front center (x = 1024, peak y = 62)!
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.lineTo(640, 210);
    ctx.bezierCurveTo(790, 210, 860, 62, 1024, 62);
    ctx.bezierCurveTo(1188, 62, 1258, 210, 1408, 210);
    ctx.lineTo(LABEL_W, 210);
    ctx.lineTo(LABEL_W, LABEL_H - 36);
    ctx.lineTo(0, LABEL_H - 36);
    ctx.closePath();
  };

  const drawLabelArtwork = (
    lemonWholeImg?: HTMLImageElement,
    lemonGarnishImg?: HTMLImageElement,
    sealLogoImg?: HTMLImageElement
  ) => {
    if (!lctx) return;
    lctx.clearRect(0, 0, LABEL_W, LABEL_H);

    // Clip to curved die-cut arch label silhouette
    lctx.save();
    traceDieCutLabelPath(lctx);
    lctx.clip();

    // Warm cream parchment paper background gradient
    const bgGrad = lctx.createLinearGradient(0, 60, 0, LABEL_H);
    bgGrad.addColorStop(0, '#FBF3E2');
    bgGrad.addColorStop(0.5, '#F6E9CE');
    bgGrad.addColorStop(1, '#EAD7B4');
    lctx.fillStyle = bgGrad;
    lctx.fillRect(0, 0, LABEL_W, LABEL_H);

    // Subtle radial highlight on the front panel
    const frontGlow = lctx.createRadialGradient(1024, 520, 40, 1024, 520, 420);
    frontGlow.addColorStop(0, 'rgba(255, 252, 245, 0.72)');
    frontGlow.addColorStop(1, 'rgba(255, 252, 245, 0)');
    lctx.fillStyle = frontGlow;
    lctx.fillRect(600, 60, 848, LABEL_H);

    // Subtle tactile paper speckle
    lctx.fillStyle = 'rgba(130, 96, 56, 0.04)';
    let s = 42;
    for (let i = 0; i < 2400; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const px = (s / 4294967296) * LABEL_W;
      s = (s * 1664525 + 1013904223) >>> 0;
      const py = (s / 4294967296) * LABEL_H;
      lctx.fillRect(px, py, 2, 2);
    }

    // Gold foil bottom rule & top border trace
    lctx.strokeStyle = '#C69745';
    lctx.lineWidth = 6;
    lctx.beginPath();
    lctx.moveTo(0, LABEL_H - 54);
    lctx.lineTo(LABEL_W, LABEL_H - 54);
    lctx.stroke();

    lctx.strokeStyle = '#8F151E';
    lctx.lineWidth = 4;
    lctx.beginPath();
    lctx.moveTo(0, LABEL_H - 44);
    lctx.lineTo(LABEL_W, LABEL_H - 44);
    lctx.stroke();

    // -------- FRONT CENTERPIECE (around x = 1024) --------
    const FCX = 1024;

    // FSSAI Green Pure-Veg Square Mark (top-right inside front arch)
    lctx.save();
    lctx.strokeStyle = '#157A34';
    lctx.fillStyle = '#FFFFFF';
    lctx.lineWidth = 4;
    lctx.fillRect(1310, 224, 34, 34);
    lctx.strokeRect(1310, 224, 34, 34);
    lctx.fillStyle = '#157A34';
    lctx.beginPath();
    lctx.arc(1327, 241, 9, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();

    // Classic ornate Crimson "SUGANDHA" Brand Title + Flourish Swash
    lctx.save();
    lctx.textAlign = 'center';
    lctx.fillStyle = '#96121C';
    lctx.font = 'bold 118px Georgia, "Times New Roman", serif';
    lctx.fillText('SUGANDHA', FCX, 348);

    // Subtle ® mark
    lctx.font = 'bold 26px sans-serif';
    lctx.fillText('®', FCX + 344, 278);

    // Graceful crimson calligraphic swash beneath SUGANDHA (just like Home hero bottle!)
    lctx.strokeStyle = '#96121C';
    lctx.lineWidth = 5;
    lctx.lineCap = 'round';
    lctx.beginPath();
    lctx.moveTo(FCX - 240, 382);
    lctx.bezierCurveTo(FCX - 90, 355, FCX + 80, 412, FCX + 235, 368);
    lctx.stroke();

    // Crisp "LEMON SODA" subtitle
    lctx.fillStyle = '#231A18';
    lctx.font = 'bold 42px "Trebuchet MS", sans-serif';
    lctx.fillText('LEMON SODA', FCX, 456);
    lctx.restore();

    // Photographic Fresh Lemon & Mint Cluster on Front Label
    if (lemonWholeImg && lemonGarnishImg) {
      lctx.save();
      // Soft ground shadow under lemons on parchment
      const shGrad = lctx.createRadialGradient(FCX, 862, 30, FCX, 862, 220);
      shGrad.addColorStop(0, 'rgba(90, 62, 28, 0.28)');
      shGrad.addColorStop(1, 'rgba(90, 62, 28, 0)');
      lctx.fillStyle = shGrad;
      lctx.beginPath();
      lctx.ellipse(FCX, 862, 225, 42, 0, 0, Math.PI * 2);
      lctx.fill();

      // Back whole lemon (left-up)
      lctx.save();
      lctx.translate(FCX - 78, 695);
      lctx.rotate(-0.28);
      lctx.drawImage(lemonWholeImg, -108, -108, 216, 216);
      lctx.restore();

      // Front sliced lemon + fresh green mint leaves
      lctx.save();
      lctx.translate(FCX + 54, 718);
      lctx.rotate(0.18);
      lctx.drawImage(lemonGarnishImg, -148, -142, 296, 284);
      lctx.restore();
      lctx.restore();
    } else {
      // Vector fallback lemon cluster before async image onload
      lctx.fillStyle = '#F5C842';
      lctx.beginPath();
      lctx.arc(FCX, 710, 120, 0, Math.PI * 2);
      lctx.fill();
    }

    // Fine gold & crimson heritage line under citrus
    lctx.fillStyle = '#7A1C22';
    lctx.font = 'bold 24px Georgia, serif';
    lctx.textAlign = 'center';
    lctx.fillText('FRESHLY PREPARED · SERVE CHILLED', FCX, 942);

    // -------- RIGHT & LEFT FLANKS + BACK LABEL (wrapping 360° smoothly!) --------
    // Left flank (x ~ 540): Ingredients & Story
    lctx.save();
    lctx.fillStyle = '#3B2822';
    lctx.textAlign = 'left';
    lctx.font = 'bold 28px Georgia, serif';
    lctx.fillText('SIGNATURE INGREDIENTS', 310, 320);
    lctx.fillStyle = '#5B453C';
    lctx.font = '22px sans-serif';
    const leftLines = [
      '• Natural Red Sugandha Root Infusion',
      '• Freshly Hand-Squeezed Yellow Lemon',
      '• Pure Cane Sugar Syrup & Rock Salt',
      '• Sparkling Carbonated Chilled Water',
      '• Best Served Over Soaked Sabja & Katora',
    ];
    leftLines.forEach((line, i) => {
      lctx.fillText(line, 310, 378 + i * 44);
    });

    lctx.fillStyle = '#96121C';
    lctx.font = 'bold 26px Georgia, serif';
    lctx.fillText('NET QUANTITY: 750 ml', 310, 648);
    lctx.fillStyle = '#3B2822';
    lctx.font = '22px sans-serif';
    lctx.fillText('M.R.P. ₹100 (Incl. of all taxes)', 310, 694);
    lctx.restore();

    // Right flank (x ~ 1470): Venkateswara Rao Cool Drinks Heritage & Care
    lctx.save();
    lctx.fillStyle = '#3B2822';
    lctx.textAlign = 'left';
    lctx.font = 'bold 28px Georgia, serif';
    lctx.fillText('PREPARED BY', 1465, 320);
    lctx.fillStyle = '#96121C';
    lctx.font = 'bold 30px Georgia, serif';
    lctx.fillText('Venkateswara Rao Cool Drinks', 1465, 372);
    lctx.fillStyle = '#5B453C';
    lctx.font = '22px sans-serif';
    const rightLines = [
      'A beloved roadside refreshment tradition.',
      'Crafted fresh in small daily batches',
      'using fragrant red herbal syrup & citrus.',
      '',
      'KEEP REFRIGERATED · SHAKE GENTLY',
    ];
    rightLines.forEach((line, i) => {
      lctx.fillText(line, 1465, 424 + i * 42);
    });
    lctx.restore();

    // Back center seam (x near 0 and 2048): Circular Brand Seal
    if (sealLogoImg) {
      [0, LABEL_W].forEach((bx) => {
        lctx.save();
        lctx.fillStyle = '#FFFFFF';
        lctx.beginPath();
        lctx.arc(bx, 560, 128, 0, Math.PI * 2);
        lctx.fill();
        lctx.strokeStyle = '#C69745';
        lctx.lineWidth = 8;
        lctx.stroke();
        lctx.beginPath();
        lctx.arc(bx, 560, 120, 0, Math.PI * 2);
        lctx.clip();
        lctx.drawImage(sealLogoImg, bx - 120, 560 - 120, 240, 240);
        lctx.restore();
      });
    }

    lctx.restore(); // end die-cut arch clip

    // Crisp outer gold foil edge stroke along the curved die-cut arch
    lctx.save();
    traceDieCutLabelPath(lctx);
    lctx.strokeStyle = '#C69745';
    lctx.lineWidth = 7;
    lctx.stroke();
    lctx.restore();
  };

  drawLabelArtwork();

  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.minFilter = THREE.LinearMipmapLinearFilter;
  labelTex.magFilter = THREE.LinearFilter;
  labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  createdTextures.push(labelTex);

  // Async-load photographic citrus & heritage seal images onto the 3D wrap-around label
  let loadedWhole: HTMLImageElement | undefined;
  let loadedGarnish: HTMLImageElement | undefined;
  let loadedSeal: HTMLImageElement | undefined;
  const tryRedrawLabel = () => {
    drawLabelArtwork(loadedWhole, loadedGarnish, loadedSeal);
    labelTex.needsUpdate = true;
  };

  const img1 = new Image();
  img1.onload = () => {
    loadedWhole = img1;
    tryRedrawLabel();
  };
  img1.src = '/assets/aistudio/prep_lemon_squeeze.png';

  const img2 = new Image();
  img2.onload = () => {
    loadedGarnish = img2;
    tryRedrawLabel();
  };
  img2.src = '/assets/aistudio/prep_lemon_garnish.png';

  const img3 = new Image();
  img3.onload = () => {
    loadedSeal = img3;
    tryRedrawLabel();
  };
  img3.src = '/assets/aistudio/Sugandha_Fresh_Juice_Logo_05cc6174.png';

  const labelGeo = new THREE.CylinderGeometry(0.504, 0.504, 1.38, 72, 1, true, 0, Math.PI * 2);
  // Alpha-tested opaque paper label so Three.js physical transmission glass never double-blends or occludes it
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    bumpMap: paperBumpTex,
    bumpScale: 0.004,
    roughness: 0.62,
    metalness: 0.04,
    transparent: false,
    alphaTest: 0.5,
    side: THREE.FrontSide,
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 0.92 + Y_OFFSET;
  labelMesh.rotation.y = Math.PI;
  labelMesh.renderOrder = 6;
  bottleGroup.add(labelMesh);

  // 8. Dense Chilled Outside Water Condensation Sweat Beads on Body, Shoulder & Neck (like Home hero bottle!)
  const dropCount = 165;
  const dropGeo = new THREE.SphereGeometry(0.015, 10, 10);
  dropGeo.scale(1.0, 1.32, 0.48);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.02,
    metalness: 0.0,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1.0,
    envMapIntensity: 2.8,
    depthWrite: false,
  });
  const droplets = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dDummy = new THREE.Object3D();
  let dSeed = 505;
  const dRand = () => {
    dSeed = (dSeed * 1664525 + 1013904223) >>> 0;
    return dSeed / 4294967296;
  };
  let placed = 0;
  for (let attempt = 0; attempt < 600 && placed < dropCount; attempt++) {
    // Distribute across lower heel, shoulder, and clear neck (and avoid obscuring center front label text)
    const localY =
      placed < 105 ? 1.6 + dRand() * 1.65 : 0.12 + dRand() * 0.22; // shoulder/neck vs heel
    const y = localY + Y_OFFSET;
    const theta = dRand() * Math.PI * 2;
    const r = getSugandhaBottleOuterRadius(y) + 0.005;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    dDummy.position.set(x, y, z);
    dDummy.lookAt(x * 2, y, z * 2);
    const beadSize =
      placed % 6 === 0 ? 1.15 + dRand() * 0.6 : 0.42 + dRand() * 0.72;
    dDummy.scale.setScalar(beadSize);
    dDummy.updateMatrix();
    droplets.setMatrixAt(placed, dDummy.matrix);
    placed++;
  }
  droplets.count = placed;
  droplets.instanceMatrix.needsUpdate = true;
  droplets.computeBoundingSphere();
  droplets.renderOrder = 9;
  bottleGroup.add(droplets);

  return {
    group: bottleGroup,
    bubblesMesh,
    bubbles,
    liquidSheathMat,
    disposeTextures: () => {
      createdTextures.forEach((t) => t.dispose());
    },
  };
}

