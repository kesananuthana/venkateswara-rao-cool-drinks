import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  createContactShadowDisc,
  createStudioRenderer,
} from '../../lib/threeDrinkFactory';
import { solveCharacterArmIK } from '../../lib/threeCharacterFactory';
import { useWebGLCapability } from '../../hooks/useWebGLCapability';

const GROUND_Y = -1.15;
const STALL_POS = new THREE.Vector3(-0.08, GROUND_Y, 0.25);
const KEEPER_POS = new THREE.Vector3(0.05, GROUND_Y, -0.04);

const _leftTarget = new THREE.Vector3();
const _rightTarget = new THREE.Vector3();
const _leftPole = new THREE.Vector3(-0.62, -0.22, 0.48);
const _rightPole = new THREE.Vector3(0.62, -0.22, 0.48);
const _dummy = new THREE.Object3D();
const _tintColor = new THREE.Color();

function createSkyBackdropTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#2B93F5');
    grad.addColorStop(0.38, '#66BCFC');
    grad.addColorStop(0.68, '#B8E5FF');
    grad.addColorStop(1.0, '#E3F5FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createSidewalkPaverTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E4BA92';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 4;
    const cellW = 512 / cols;
    const cellH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cellW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tone = ((r * 7 + c * 13) & 3) * 4;
        ctx.fillStyle = `rgb(${232 - tone}, ${191 - tone}, ${152 - tone})`;
        ctx.fillRect(c * cellW + offset + 3, r * cellH + 3, cellW - 6, cellH - 6);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createHighwayAsphaltTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#4E5663');
    grad.addColorStop(0.5, '#5C6573');
    grad.addColorStop(1, '#474F5B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle aggregate speckle
    for (let i = 0; i < 2400; i++) {
      const x = (i * 193) % 1024;
      const y = (i * 317) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(20,24,30,0.06)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Crisp outer highway edge lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(0, 26, 1024, 12);
    ctx.fillRect(0, 474, 1024, 12);

    // Dashed lane dividers (near & far carriageways)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (let x = 24; x < 1024; x += 170) {
      ctx.fillRect(x, 142, 92, 10);
      ctx.fillRect(x, 360, 92, 10);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createMilestoneTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(48, 39, 39, 0.14)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 248);

    ctx.fillStyle = '#2B2424';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 76px sans-serif';
    ctx.fillText('NH', 128, 92);
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('65', 128, 178);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createCanopyHeaderTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#E30B35');
    grad.addColorStop(0.6, '#CE042B');
    grad.addColorStop(1, '#A5001E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 360);

    const shine = ctx.createLinearGradient(0, 0, 0, 54);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 2048, 54);

    const textCenterX = 1285;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(60, 0, 12, 0.42)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 104px sans-serif';
    ctx.fillText('Venkateswara Rao', textCenterX, 122);

    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('Cool Drinks', textCenterX, 242);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFE46B';
    ctx.fillRect(760, 242, 185, 5);
    ctx.fillRect(1625, 242, 185, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createFrontBannerTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const baseGrad = ctx.createLinearGradient(0, 0, 2048, 680);
    baseGrad.addColorStop(0, '#D4042C');
    baseGrad.addColorStop(0.5, '#C00326');
    baseGrad.addColorStop(1, '#D4042C');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 2048, 680);

    ctx.save();
    ctx.translate(1030, 345);
    ctx.rotate(-0.14);
    const ovalGrad = ctx.createRadialGradient(0, 0, 80, 0, 0, 740);
    ovalGrad.addColorStop(0, '#FFFDF7');
    ovalGrad.addColorStop(0.72, '#FFF3D1');
    ovalGrad.addColorStop(1, '#FCE1A6');
    ctx.fillStyle = ovalGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 760, 290, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8BE48';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(455, 520);
    ctx.fillStyle = '#F7CF28';
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE44D';
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.08;
      const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 82, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(1660, 445);
    ctx.rotate(0.12);
    ctx.fillStyle = '#C9001E';
    ctx.beginPath();
    ctx.moveTo(-82, -130);
    ctx.lineTo(82, -130);
    ctx.lineTo(58, 175);
    ctx.lineTo(-58, 175);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(-48, -98, 22, 160);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(130, 0, 22, 0.25)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.strokeStyle = '#FFE46B';
    ctx.lineWidth = 14;
    ctx.font = 'italic bold 198px Georgia, serif';
    ctx.strokeText('Sugandha', 1024, 290);
    ctx.fillStyle = '#D90429';
    ctx.fillText('Sugandha', 1024, 290);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3DA33E';
    ctx.beginPath();
    ctx.ellipse(965, 172, 34, 15, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1015, 162, 30, 13, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E7F34';
    ctx.font = 'italic bold 66px Georgia, serif';
    ctx.fillText('Freshness in Every Sip', 1024, 468);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createBottleLabelTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#D90429';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#FFE46B';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 144);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'italic bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sugandha', 128, 72);
    ctx.fillStyle = '#FFF0A8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Freshness in Every Sip', 128, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createApronChestTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#D2042D';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'italic bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sugandha', 128, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

interface HighwayEnvironmentBundle {
  envGroup: THREE.Group;
  leftTreeCanopy: THREE.Group;
  clouds: THREE.Group[];
  redCar: THREE.Group;
  orangeTruck: THREE.Group;
}

function createCartoonVehicleSedan(isSoftwareGl: boolean): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd91c34,
    roughness: 0.24,
    metalness: 0.32,
  });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x334455,
    roughness: 0.14,
    metalness: 0.4,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdce2ea, roughness: 0.25, metalness: 0.75 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  // Lower sculpted body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.84), bodyMat);
  chassis.position.y = 0.34;
  chassis.castShadow = !isSoftwareGl;

  // Rounded cabin roof
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.72), bodyMat);
  cabin.position.set(0.05, 0.66, 0);
  cabin.castShadow = !isSoftwareGl;

  // Windshield & side windows strip
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.25, 0.74), cabinGlassMat);
  glass.position.set(0.05, 0.65, 0);

  // Wheels + silver rims
  [
    [-0.55, 0.18, 0.43],
    [0.55, 0.18, 0.43],
    [-0.55, 0.18, -0.43],
    [0.55, 0.18, -0.43],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 16), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, wy, wz);
    car.add(tire, rim);
  });

  // Headlights on front (-X)
  [-0.28, 0.28].forEach((lz) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.16), headLightMat);
    lamp.position.set(-0.87, 0.36, lz);
    car.add(lamp);
  });

  car.add(chassis, cabin, glass);
  return car;
}

function createCartoonCargoTruck(isSoftwareGl: boolean): THREE.Group {
  const truck = new THREE.Group();
  const cabMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.35, metalness: 0.1 });
  const cargoMat = new THREE.MeshStandardMaterial({ color: 0xe6721f, roughness: 0.45, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x354759, roughness: 0.16, metalness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.85 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x363b42, roughness: 0.72 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 1.05), frameMat);
  chassis.position.y = 0.28;

  // Orange cargo container
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.18, 1.12), cargoMat);
  box.position.set(-0.35, 0.94, 0);
  box.castShadow = !isSoftwareGl;

  // White driver cab (+X)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.92, 1.04), cabMat);
  cab.position.set(1.06, 0.78, 0);
  cab.castShadow = !isSoftwareGl;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.92), glassMat);
  windshield.position.set(1.44, 0.92, 0);

  [
    [-0.95, 0.24, 0.54],
    [0.05, 0.24, 0.54],
    [1.08, 0.24, 0.54],
    [-0.95, 0.24, -0.54],
    [0.05, 0.24, -0.54],
    [1.08, 0.24, -0.54],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    truck.add(tire);
  });

  truck.add(chassis, box, cab, windshield);
  return truck;
}

function createHighwayEnvironment(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): HighwayEnvironmentBundle {
  const envGroup = new THREE.Group();

  // 1. Sunlit Stone Sidewalk Pavement Beneath & Around the Stall
  const paverTex = createSidewalkPaverTexture(renderer);
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 6.2),
    new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.88 })
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, GROUND_Y, 1.8);
  sidewalk.receiveShadow = !isSoftwareGl;
  envGroup.add(sidewalk);

  // Lush Green Grass Shoulder Strip Behind & Right of Curb
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x62aa3b, roughness: 0.9 });
  const grassShoulder = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), grassMat);
  grassShoulder.rotation.x = -Math.PI / 2;
  grassShoulder.position.set(0, GROUND_Y - 0.03, -8.5);
  grassShoulder.receiveShadow = !isSoftwareGl;
  envGroup.add(grassShoulder);

  // 2. Multi-Lane NH 65 Highway Asphalt Sweeping Behind & Right of the Stall
  const asphaltTex = createHighwayAsphaltTexture(renderer);
  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 7.6),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.86 })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.rotation.z = 0.055;
  roadMesh.position.set(2.2, GROUND_Y + 0.005, -4.7);
  roadMesh.receiveShadow = !isSoftwareGl;
  envGroup.add(roadMesh);

  // Concrete Median Barrier Dividing Highway Lanes
  const medianMat = new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.82 });
  const median = new THREE.Mesh(new THREE.BoxGeometry(34, 0.24, 0.22), medianMat);
  median.position.set(2.2, GROUND_Y + 0.12, -4.75);
  median.rotation.y = 0.055;
  envGroup.add(median);

  // 3. Black & White Striped Highway Curb Edge Along Foreground Right & Roadside
  const curbDarkMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.78 });
  const curbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.72 });
  for (let i = 0; i < 20; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.26),
      i % 2 === 0 ? curbDarkMat : curbWhiteMat
    );
    const t = i - 4;
    seg.position.set(0.65 + t * 0.45, GROUND_Y + 0.08, -0.82 - t * 0.025);
    seg.rotation.y = 0.055;
    seg.receiveShadow = !isSoftwareGl;
    envGroup.add(seg);
  }

  // 4. Red-Topped White "NH 65" Milestone Marker on Right Shoulder
  const milestoneGroup = new THREE.Group();
  milestoneGroup.position.set(1.75, GROUND_Y, 0.22);
  milestoneGroup.rotation.y = -0.22;

  const stoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.44, 0.22),
    new THREE.MeshStandardMaterial({
      map: createMilestoneTexture(renderer),
      roughness: 0.76,
    })
  );
  stoneBody.position.y = 0.22;
  stoneBody.castShadow = !isSoftwareGl;

  const redCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.22, 20, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd4042c, roughness: 0.52 })
  );
  redCap.rotation.z = Math.PI / 2;
  redCap.rotation.y = Math.PI / 2;
  redCap.position.y = 0.44;
  redCap.castShadow = !isSoftwareGl;
  milestoneGroup.add(stoneBody, redCap);
  envGroup.add(milestoneGroup);

  // 5. Left Foreground Lush Shade Tree + Branching Canopy
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-2.35, GROUND_Y, -0.25);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x875430, roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 2.7, 14), barkMat);
  trunk.position.y = 1.35;
  trunk.rotation.z = -0.05;
  trunk.castShadow = !isSoftwareGl;
  treeGroup.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 10), barkMat);
  branch.position.set(0.32, 2.15, 0.08);
  branch.rotation.z = -0.75;
  treeGroup.add(branch);

  const leftTreeCanopy = new THREE.Group();
  leftTreeCanopy.position.set(0.18, 2.65, 0.05);
  const foliageDark = new THREE.MeshStandardMaterial({ color: 0x3b8e2e, roughness: 0.62 });
  const foliageBright = new THREE.MeshStandardMaterial({ color: 0x76c038, roughness: 0.55 });
  [
    [-0.45, -0.05, 0.1, 0.68, true],
    [0.25, 0.22, 0.15, 0.72, false],
    [0.72, -0.08, 0.22, 0.55, false],
    [-0.1, 0.45, -0.1, 0.62, true],
    [0.42, 0.42, -0.15, 0.58, false],
  ].forEach(([cx, cy, cz, rad, bright]) => {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(rad as number, 16, 14),
      bright ? foliageBright : foliageDark
    );
    puff.scale.set(1.15, 0.92, 0.95);
    puff.position.set(cx as number, cy as number, cz as number);
    puff.castShadow = !isSoftwareGl;
    leftTreeCanopy.add(puff);
  });
  treeGroup.add(leftTreeCanopy);
  envGroup.add(treeGroup);

  // 6. Left Foreground Blooming Pink-and-Green Shrub
  const shrubGroup = new THREE.Group();
  shrubGroup.position.set(-1.62, GROUND_Y, 0.42);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x459936, roughness: 0.64 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xff8ea6, roughness: 0.45 });
  const flowerCenterMat = new THREE.MeshStandardMaterial({ color: 0xffe252, roughness: 0.4 });
  [
    [-0.18, 0.24, 0.06, 0.28],
    [0.08, 0.34, -0.02, 0.32],
    [0.24, 0.2, 0.1, 0.24],
  ].forEach(([sx, sy, sz, sr]) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(sr, 12, 10), shrubMat);
    bush.position.set(sx, sy, sz);
    shrubGroup.add(bush);
  });
  [
    [-0.2, 0.35, 0.3],
    [0.05, 0.48, 0.25],
    [0.18, 0.28, 0.32],
    [-0.06, 0.22, 0.34],
    [0.26, 0.34, 0.22],
  ].forEach(([fx, fy, fz]) => {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), flowerMat);
    petal.scale.set(1.1, 1.1, 0.55);
    petal.position.set(fx, fy, fz);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), flowerCenterMat);
    center.position.set(fx, fy, fz + 0.024);
    shrubGroup.add(petal, center);
  });
  envGroup.add(shrubGroup);

  // 7. Distant Cozy Striped-Awning Roadside Shop on Far Left
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-4.1, GROUND_Y, -3.5);
  shopGroup.rotation.y = 0.35;
  const shopWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.6, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xf7e3c3, roughness: 0.78 })
  );
  shopWall.position.y = 0.8;
  const shopWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.7, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x80543a, roughness: 0.65 })
  );
  shopWindow.position.set(0.1, 0.82, 0.71);
  shopGroup.add(shopWall, shopWindow);
  for (let s = 0; s < 6; s++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.14, 0.68),
      new THREE.MeshStandardMaterial({
        color: s % 2 === 0 ? 0xd4042c : 0xfffdf8,
        roughness: 0.6,
      })
    );
    stripe.position.set(-0.88 + s * 0.35, 1.54, 0.92);
    stripe.rotation.x = 0.38;
    shopGroup.add(stripe);
  }
  envGroup.add(shopGroup);

  // 8. Distant Highway Tree Line (InstancedMesh) + Highway Light Pole
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8);
  const crownGeo = new THREE.SphereGeometry(0.88, 12, 10);
  const bgTreeCount = 24;
  const trunksInst = new THREE.InstancedMesh(trunkGeo, barkMat, bgTreeCount);
  const crownsInst = new THREE.InstancedMesh(
    crownGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }),
    bgTreeCount
  );
  for (let i = 0; i < bgTreeCount; i++) {
    const tx = -11 + i * 1.15 + (i % 3) * 0.25;
    const tz = -11.5 - (i % 4) * 1.4;
    const sc = 0.85 + (i % 5) * 0.12;

    _dummy.position.set(tx, GROUND_Y + 0.7 * sc, tz);
    _dummy.scale.set(sc, sc, sc);
    _dummy.updateMatrix();
    trunksInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(tx, GROUND_Y + 1.85 * sc, tz);
    _dummy.scale.set(sc * 1.15, sc * 0.95, sc);
    _dummy.updateMatrix();
    crownsInst.setMatrixAt(i, _dummy.matrix);

    _tintColor.setHSL(0.28 + (i % 4) * 0.02, 0.56, 0.42 + (i % 3) * 0.05);
    crownsInst.setColorAt(i, _tintColor);
  }
  trunksInst.instanceMatrix.needsUpdate = true;
  crownsInst.instanceMatrix.needsUpdate = true;
  if (crownsInst.instanceColor) crownsInst.instanceColor.needsUpdate = true;
  trunksInst.computeBoundingSphere();
  crownsInst.computeBoundingSphere();
  envGroup.add(trunksInst, crownsInst);

  // Highway streetlamp pole on far right
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd4, roughness: 0.42, metalness: 0.5 });
  const lightPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 10), poleMat);
  lightPole.position.set(4.5, GROUND_Y + 2.2, -9.2);
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), poleMat);
  lampArm.position.set(4.1, GROUND_Y + 4.3, -9.2);
  envGroup.add(lightPole, lampArm);

  // 9. Puffy White 3D Cartoon Clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    emissive: 0xdff2ff,
    emissiveIntensity: 0.25,
  });
  [
    [-4.8, 4.2, -16, 1.0],
    [3.8, 3.8, -17.5, 1.25],
    [0.2, 4.7, -19, 0.9],
  ].forEach(([cx, cy, cz, cs]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    [
      [0, 0, 0, 0.72],
      [-0.62, -0.14, 0.05, 0.52],
      [0.64, -0.12, 0.05, 0.56],
      [0.18, 0.28, -0.05, 0.48],
    ].forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      puff.position.set(px, py, pz);
      cg.add(puff);
    });
    envGroup.add(cg);
    clouds.push(cg);
  });

  // 10. Animated Highway Traffic (Red Sedan & Orange Cargo Truck)
  const redCar = createCartoonVehicleSedan(isSoftwareGl);
  redCar.position.set(2.35, GROUND_Y + 0.01, -3.15);
  redCar.rotation.y = 0.055;
  envGroup.add(redCar);

  const orangeTruck = createCartoonCargoTruck(isSoftwareGl);
  orangeTruck.position.set(4.15, GROUND_Y + 0.01, -6.5);
  orangeTruck.rotation.y = Math.PI + 0.055;
  envGroup.add(orangeTruck);

  return { envGroup, leftTreeCanopy, clouds, redCar, orangeTruck };
}

interface StallBundle {
  stallGroup: THREE.Group;
  cupLiquid: THREE.Mesh;
}

function createSugandhaStall(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onAssetLoad?: () => void
): StallBundle {
  const stallGroup = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    roughness: 0.22,
    metalness: 0.82,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xd2042d,
    roughness: 0.38,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.28,
    metalness: 0.38,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
    depthWrite: false,
  });

  // 1. Sleek Stainless Steel Feet & Base Plinth
  [
    [-1.02, -0.4],
    [1.02, -0.4],
    [-1.02, 0.4],
    [1.02, 0.4],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.055, 16), steelMat);
    foot.position.set(fx, 0.0275, fz);
    stallGroup.add(foot);
  });

  const lowerPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.04, 0.96), steelMat);
  lowerPlinth.position.set(0, 0.075, 0);
  lowerPlinth.castShadow = !isSoftwareGl;
  lowerPlinth.receiveShadow = !isSoftwareGl;
  stallGroup.add(lowerPlinth);

  // 2. Main Crimson Counter Cabinet (y = 0.095 .. 0.86)
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.76, 0.9), crimsonMat);
  cabinet.position.set(0, 0.475, 0);
  cabinet.castShadow = !isSoftwareGl;
  cabinet.receiveShadow = !isSoftwareGl;
  stallGroup.add(cabinet);

  const frontBannerTex = createFrontBannerTexture(renderer);
  const frontBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.14, 0.7),
    new THREE.MeshStandardMaterial({ map: frontBannerTex, roughness: 0.65, metalness: 0.02 })
  );
  frontBanner.position.set(0, 0.475, 0.453);
  stallGroup.add(frontBanner);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.065, 1.0), steelMat);
  counterTop.position.set(0, 0.888, 0);
  counterTop.castShadow = !isSoftwareGl;
  counterTop.receiveShadow = !isSoftwareGl;
  stallGroup.add(counterTop);

  // 3. Four Taller Brushed Chrome Support Pillars (y = 0.92 .. 2.30) giving clear headroom for shopkeeper
  [
    [-1.03, 0.41],
    [1.03, 0.41],
    [-1.03, -0.41],
    [1.03, -0.41],
  ].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.38, 20), steelMat);
    pillar.position.set(px, 1.61, pz);
    pillar.castShadow = !isSoftwareGl;
    stallGroup.add(pillar);
  });

  // 4. Prominent Red Overhead Canopy + 4 Warm Recessed Ceiling LEDs (y = 2.30 .. 2.66)
  const canopyBox = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 1.08), crimsonMat);
  canopyBox.position.set(0, 2.48, 0);
  canopyBox.castShadow = !isSoftwareGl;
  stallGroup.add(canopyBox);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff5cb });
  [
    [-0.72, 2.296, 0.16],
    [-0.24, 2.296, 0.16],
    [0.24, 2.296, 0.16],
    [0.72, 2.296, 0.16],
  ].forEach(([lx, ly, lz]) => {
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), ledMat);
    led.rotation.x = Math.PI / 2;
    led.position.set(lx, ly, lz);
    stallGroup.add(led);
  });

  const canopyHeaderTex = createCanopyHeaderTexture(renderer);
  const canopyHeader = new THREE.Mesh(
    new THREE.PlaneGeometry(2.34, 0.34),
    new THREE.MeshStandardMaterial({ map: canopyHeaderTex, roughness: 0.65, metalness: 0.02 })
  );
  canopyHeader.position.set(0, 2.48, 0.543);
  stallGroup.add(canopyHeader);

  // Overlapping Circular Sugandha Badge on Top-Left of Canopy
  const logoBadgeGroup = new THREE.Group();
  logoBadgeGroup.position.set(-0.62, 2.5, 0.556);
  const logoRing = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.02, 36), goldMat);
  logoRing.rotation.x = Math.PI / 2;
  const logoDiscMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const logoLoader = new THREE.TextureLoader();
  logoLoader.load('/assets/aistudio/Sugandha_Fresh_Juice_Logo_05cc6174.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    logoDiscMat.map = tex;
    logoDiscMat.needsUpdate = true;
    onAssetLoad?.();
  });
  const logoFace = new THREE.Mesh(new THREE.CircleGeometry(0.23, 36), logoDiscMat);
  logoFace.position.z = 0.012;
  logoBadgeGroup.add(logoRing, logoFace);
  stallGroup.add(logoBadgeGroup);

  // 5. COUNTERTOP ITEMS: 3 Red Sugandha Bottles, Cup Stack, Active Cup, Bowl of Lemons
  const bottleLabelTex = createBottleLabelTexture(renderer);
  const redSyrupMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2001d,
    emissive: 0x6e0010,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    clearcoat: 1,
  });

  [-0.82, -0.62, -0.42].forEach((bx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0.92, 0.14);

    const syr = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.058, 0.28, 18), redSyrupMat);
    syr.position.y = 0.15;

    const glassBody = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.31, 20), glassMat);
    glassBody.position.y = 0.16;
    glassBody.renderOrder = 4;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.056, 0.12, 16), glassMat);
    neck.position.y = 0.37;
    neck.renderOrder = 4;

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 14), crimsonMat);
    cap.position.y = 0.44;

    const lbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.13, 18, 1, true, -0.9, 1.8),
      new THREE.MeshStandardMaterial({ map: bottleLabelTex, roughness: 0.48 })
    );
    lbl.position.y = 0.16;

    bGroup.add(syr, glassBody, neck, cap, lbl);
    stallGroup.add(bGroup);
  });

  for (let i = 0; i < 6; i++) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.044, 0.12, 16), glassMat);
    sc.position.set(-0.22, 0.98 + i * 0.022, 0.16);
    sc.renderOrder = 3;
    stallGroup.add(sc);
  }

  const activeCup = new THREE.Group();
  activeCup.position.set(0.18, 0.92, 0.18);
  const cupShell = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.21, 22), glassMat);
  cupShell.position.y = 0.105;
  cupShell.renderOrder = 4;
  const cupLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.048, 0.17, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xd40424,
      emissive: 0x6e0010,
      emissiveIntensity: 0.38,
      roughness: 0.08,
      clearcoat: 1,
    })
  );
  cupLiquid.position.y = 0.095;

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1,
  });
  [
    [-0.02, 0.145, 0.015],
    [0.022, 0.135, -0.01],
    [0.0, 0.16, 0.005],
  ].forEach(([ix, iy, iz]) => {
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.032), iceMat);
    ice.position.set(ix, iy, iz);
    ice.rotation.set(0.4, 0.5, 0.3);
    activeCup.add(ice);
  });

  activeCup.add(cupLiquid, cupShell);
  stallGroup.add(activeCup);

  // Glass Bowl of Fresh Yellow Lemons
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(0.72, 0.92, 0.16);
  const lemonBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 24, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
    glassMat
  );
  lemonBowl.position.y = 0.145;
  lemonBowl.renderOrder = 4;
  bowlGroup.add(lemonBowl);

  const lemonMat = new THREE.MeshStandardMaterial({ color: 0xf7cf28, roughness: 0.38 });
  [
    [-0.052, 0.072, 0.02],
    [0.052, 0.072, -0.02],
    [0.0, 0.135, 0.015],
    [-0.025, 0.068, -0.052],
    [0.036, 0.11, 0.048],
    [-0.048, 0.115, 0.03],
  ].forEach(([lx, ly, lz]) => {
    const lem = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), lemonMat);
    lem.scale.set(1.18, 0.92, 0.92);
    lem.position.set(lx, ly, lz);
    bowlGroup.add(lem);
  });
  stallGroup.add(bowlGroup);

  return { stallGroup, cupLiquid };
}

interface KeeperRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyelidsGroup: THREE.Group;
  leftUpperArm: THREE.Group;
  leftForearm: THREE.Group;
  leftHand: THREE.Group;
  rightUpperArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHand: THREE.Group;
  pitcherGroup: THREE.Group;
  streamMesh: THREE.Mesh;
  leftShoulderLocal: THREE.Vector3;
  rightShoulderLocal: THREE.Vector3;
}

function createStallShopkeeper(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): KeeperRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9966b, roughness: 0.48 });
  const shadowSkinMat = new THREE.MeshStandardMaterial({ color: 0xc28056, roughness: 0.52 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.62 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xd2042d, roughness: 0.58 });
  const turbanMat = new THREE.MeshStandardMaterial({ color: 0xf46e97, roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x262020, roughness: 0.6 });

  [-0.12, 0.12].forEach((tx) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3131, roughness: 0.78 })
    );
    leg.position.set(tx, 0.44, 0);
    bodyGroup.add(leg);
  });

  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.85),
    new THREE.Vector2(0.26, 0.85),
    new THREE.Vector2(0.285, 1.08),
    new THREE.Vector2(0.305, 1.28),
    new THREE.Vector2(0.275, 1.42),
    new THREE.Vector2(0.125, 1.48),
    new THREE.Vector2(0.0, 1.48),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
  torsoGeo.scale(1.06, 1.0, 0.7);
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.castShadow = !isSoftwareGl;
  bodyGroup.add(torso);

  const apronChest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.06), apronMat);
  apronChest.position.set(0, 1.13, 0.205);
  bodyGroup.add(apronChest);

  const chestBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.14),
    new THREE.MeshStandardMaterial({ map: createApronChestTexture(renderer), roughness: 0.6 })
  );
  chestBadge.position.set(0, 1.19, 0.237);
  bodyGroup.add(chestBadge);

  [-0.14, 0.14].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.03), apronMat);
    strap.position.set(sx, 1.38, 0.165);
    strap.rotation.x = 0.22;
    bodyGroup.add(strap);
  });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.028, 10, 24), shirtMat);
  collar.position.set(0, 1.47, 0.025);
  collar.rotation.x = Math.PI / 2 + 0.2;
  bodyGroup.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.108, 0.14, 20), shadowSkinMat);
  neck.position.set(0, 1.54, 0.015);
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.76, 0.03);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 32, 26), skinMat);
  headMesh.scale.set(0.96, 1.04, 0.94);
  headMesh.castShadow = !isSoftwareGl;
  headGroup.add(headMesh);

  [-0.22, 0.22].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), shadowSkinMat);
    ear.position.set(ex, -0.015, -0.015);
    ear.scale.set(0.42, 0.75, 0.52);
    headGroup.add(ear);
  });

  const turbanCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.45),
    turbanMat
  );
  turbanCrown.position.set(0, 0.08, -0.02);
  turbanCrown.rotation.x = -0.32;
  turbanCrown.scale.set(1.08, 0.98, 1.06);
  headGroup.add(turbanCrown);

  const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.058, 12, 28), turbanMat);
  wrap1.position.set(-0.015, 0.15, 0.01);
  wrap1.rotation.set(Math.PI / 2 - 0.34, 0.2, 0.12);
  const wrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.054, 12, 28), turbanMat);
  wrap2.position.set(0.02, 0.17, -0.01);
  wrap2.rotation.set(Math.PI / 2 - 0.24, -0.22, -0.14);
  headGroup.add(wrap1, wrap2);

  const eyelidsGroup = new THREE.Group();
  eyelidsGroup.position.set(0, 0.015, 0.198);
  headGroup.add(eyelidsGroup);

  [-0.072, 0.072].forEach((ex) => {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16 })
    );
    sclera.position.set(ex, 0, 0);
    sclera.scale.set(1.0, 1.12, 0.6);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x261714, roughness: 0.14 })
    );
    iris.position.set(ex + 0.002, -0.001, 0.016);

    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.006, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    catchlight.position.set(ex + 0.007, 0.005, 0.028);
    eyelidsGroup.add(sclera, iris, catchlight);
  });

  const browGeo = new THREE.CapsuleGeometry(0.011, 0.044, 6, 10);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.074, 0.08, 0.196);
  leftBrow.rotation.z = Math.PI / 2 + 0.14;
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.074, 0.08, 0.196);
  rightBrow.rotation.z = Math.PI / 2 - 0.14;
  headGroup.add(leftBrow, rightBrow);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), shadowSkinMat);
  nose.position.set(0, -0.022, 0.222);
  nose.scale.set(0.92, 1.0, 0.92);
  headGroup.add(nose);

  [-0.03, 0.03].forEach((mx) => {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.04, 6, 10), hairMat);
    stache.position.set(mx, -0.056, 0.21);
    stache.rotation.z = mx < 0 ? Math.PI / 2 - 0.26 : Math.PI / 2 + 0.26;
    headGroup.add(stache);
  });

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.01, 8, 20, Math.PI * 0.85),
    new THREE.MeshStandardMaterial({ color: 0xa63c36, roughness: 0.38 })
  );
  smile.position.set(0, -0.088, 0.194);
  smile.rotation.set(0.16, 0, Math.PI * 1.07);
  headGroup.add(smile);

  const makeArm = () => {
    const upper = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.12, 10, 14), shirtMat);
    sleeve.position.y = 0.09;
    const upperSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 10, 14), skinMat);
    upperSkin.position.y = 0.24;
    upper.add(sleeve, upperSkin);

    const fore = new THREE.Group();
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 10, 14), skinMat);
    foreMesh.position.y = 0.18;
    fore.add(foreMesh);

    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 12), skinMat);
    palm.scale.set(1.05, 0.72, 1.18);
    hand.add(palm);

    bodyGroup.add(upper, fore, hand);
    return { upper, fore, hand };
  };

  const leftArm = makeArm();
  const rightArm = makeArm();

  const pitcherGroup = new THREE.Group();
  pitcherGroup.position.set(0.05, 0.03, 0.04);
  const pitcherMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const pitcherBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.2, 22), pitcherMat);
  pitcherBody.renderOrder = 5;
  const pitcherLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.068, 0.13, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xc9001c,
      emissive: 0x6b000d,
      emissiveIntensity: 0.4,
      roughness: 0.08,
      clearcoat: 1,
    })
  );
  pitcherLiquid.position.y = -0.02;
  const pitcherHandle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 16, Math.PI), pitcherMat);
  pitcherHandle.position.set(-0.085, 0.0, 0);
  pitcherHandle.rotation.z = Math.PI / 2;
  pitcherGroup.add(pitcherLiquid, pitcherBody, pitcherHandle);
  leftArm.hand.add(pitcherGroup);

  const streamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.018, 0.24, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0xd40424,
      emissive: 0x720010,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.94,
    })
  );
  streamMesh.position.set(0.05, 1.15, 0.47);
  bodyGroup.add(streamMesh);

  return {
    root,
    bodyGroup,
    headGroup,
    eyelidsGroup,
    leftUpperArm: leftArm.upper,
    leftForearm: leftArm.fore,
    leftHand: leftArm.hand,
    rightUpperArm: rightArm.upper,
    rightForearm: rightArm.fore,
    rightHand: rightArm.hand,
    pitcherGroup,
    streamMesh,
    leftShoulderLocal: new THREE.Vector3(-0.3, 1.38, 0.03),
    rightShoulderLocal: new THREE.Vector3(0.3, 1.38, 0.03),
  };
}

export function AboutStallScene3D() {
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

    // Sunny outdoor sky backdrop & horizon-matched fog preserving the highway roadside scene
    const skyTex = createSkyBackdropTexture(renderer);
    scene.background = skyTex;
    scene.fog = new THREE.FogExp2(0xd8f0ff, 0.021);
    renderer.toneMappingExposure = 1.02;

    const outdoorSkyFill = new THREE.HemisphereLight(0xaee2ff, 0x8ea862, 0.72);
    scene.add(outdoorSkyFill);

    // Warm under-canopy light so the shopkeeper's face, apron, and counter items glow clearly
    const canopyLight = new THREE.PointLight(0xfff4dd, 1.75, 5.0);
    canopyLight.position.set(0.0, GROUND_Y + 2.15, 0.52);
    scene.add(canopyLight);

    const baseCamX = 0.04;
    const baseCamY = 0.22;
    const baseCamZ = isMobile ? 5.95 : 5.45;
    const camera = new THREE.PerspectiveCamera(
      isMobile ? 41 : 38,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      60
    );
    camera.position.set(baseCamX, baseCamY, baseCamZ);
    camera.lookAt(0.04, 0.2, -0.35);

    let disposed = false;

    // 1. Full Roadside Highway Environment (Road, Trees, NH 65 Milestone, Passing Traffic & Clouds)
    const highwayEnv = createHighwayEnvironment(renderer, isSoftwareGl);
    scene.add(highwayEnv.envGroup);

    // 2. Grounding Contact Shadow Under Stall
    const stallShadow = createContactShadowDisc(1.75);
    stallShadow.scale.set(1.22, 1, 0.72);
    stallShadow.position.set(STALL_POS.x, GROUND_Y + 0.01, STALL_POS.z);
    scene.add(stallShadow);

    // 3. Red & Stainless Sugandha Stall
    const { stallGroup, cupLiquid } = createSugandhaStall(renderer, isSoftwareGl, () => {
      if (disposed) return;
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    });
    stallGroup.position.copy(STALL_POS);
    scene.add(stallGroup);

    // 4. Friendly 3D Shopkeeper Pouring Red Sugandha
    const keeper = createStallShopkeeper(renderer, isSoftwareGl);
    keeper.root.position.copy(KEEPER_POS);
    keeper.root.scale.setScalar(1.0);
    scene.add(keeper.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. GSAP Pouring & Smiling Welcome Choreography
    const animState = {
      pour: 1,
      nod: 0,
    };
    let tl: gsap.core.Timeline | null = null;
    if (!prefersReducedMotion) {
      tl = gsap.timeline({ repeat: -1 });
      tl.to(animState, { pour: 1, nod: 0.8, duration: 1.6, ease: 'sine.inOut' })
        .to(animState, { pour: 0.35, nod: -0.3, duration: 1.4, ease: 'sine.inOut' })
        .to(animState, { pour: 0.95, nod: 0.5, duration: 1.5, ease: 'sine.inOut' })
        .to(animState, { pour: 0.55, nod: 0, duration: 1.4, ease: 'sine.inOut' });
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
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;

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

      // Subtle interactive pointer parallax
      const targetCamX = baseCamX + (prefersReducedMotion ? 0 : pointerRef.current.x * 0.24);
      const targetCamY = baseCamY - (prefersReducedMotion ? 0 : pointerRef.current.y * 0.12);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, delta);
      camera.lookAt(0.04, 0.2, -0.35);

      const breath = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.8);
      const sway = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.9);
      keeper.bodyGroup.position.y = breath * 0.008;
      keeper.headGroup.rotation.y = sway * 0.05;
      keeper.headGroup.rotation.x = animState.nod * 0.045 + breath * 0.01;

      if (!prefersReducedMotion) {
        const blinkCycle = elapsed % 4.0;
        const blinkAmt =
          blinkCycle > 3.78 ? Math.sin(((blinkCycle - 3.78) / 0.22) * Math.PI) : 0;
        keeper.eyelidsGroup.scale.y = Math.max(0.08, 1 - blinkAmt * 0.92);

        // Gentle breeze on left shade tree & drifting clouds
        highwayEnv.leftTreeCanopy.rotation.z = Math.sin(elapsed * 1.1) * 0.02;
        highwayEnv.clouds.forEach((cloud, idx) => {
          cloud.position.x = ((cloud.position.x + delta * (0.14 + idx * 0.03) + 8) % 16) - 8;
        });

        // Smooth passing highway traffic along NH 65
        const carTravel = ((2.35 - elapsed * 1.65 + 12) % 24) - 12;
        highwayEnv.redCar.position.x = carTravel;
        highwayEnv.redCar.position.z = -3.15 - (carTravel - 2.35) * 0.055;

        const truckTravel = ((4.15 + elapsed * 1.15 + 13) % 26) - 13;
        highwayEnv.orangeTruck.position.x = truckTravel;
        highwayEnv.orangeTruck.position.z = -6.5 - (truckTravel - 4.15) * 0.055;
      }

      // IK Left Arm pouring Red Sugandha
      _leftTarget.set(-0.04, 1.24 + animState.pour * 0.06 + breath * 0.008, 0.44);
      solveCharacterArmIK(
        keeper.leftShoulderLocal,
        _leftTarget,
        0.36,
        0.36,
        _leftPole,
        keeper.leftUpperArm,
        keeper.leftForearm,
        keeper.leftHand
      );
      keeper.pitcherGroup.rotation.z = -0.32 - animState.pour * 0.42;

      // IK Right Arm steadying serving cup
      _rightTarget.set(0.16, 1.03 + breath * 0.006, 0.47);
      solveCharacterArmIK(
        keeper.rightShoulderLocal,
        _rightTarget,
        0.36,
        0.36,
        _rightPole,
        keeper.rightUpperArm,
        keeper.rightForearm,
        keeper.rightHand
      );

      const pouringActive = animState.pour > 0.42;
      keeper.streamMesh.visible = pouringActive;
      if (pouringActive) {
        keeper.streamMesh.scale.set(1, 0.8 + animState.pour * 0.35, 1);
      }
      cupLiquid.scale.y = 0.72 + animState.pour * 0.28;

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
      if (scene.background instanceof THREE.Texture) {
        scene.background.dispose();
      }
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
          src="/assets/aistudio/Sugandha_Cool_Drinks_Roadside_Stall_455de918.png"
          alt="Venkateswara Rao Cool Drinks Sugandha stall by NH 65 with friendly shopkeeper pouring Red Sugandha beside Sugandha bottles and fresh yellow lemons"
          className="h-full w-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing select-none"
      aria-label="Interactive 3D animated Venkateswara Rao Cool Drinks Sugandha stall by NH 65 highway with lush trees and friendly shopkeeper pouring Red Sugandha"
      role="img"
    >
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}
