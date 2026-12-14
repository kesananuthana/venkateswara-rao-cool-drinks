import * as THREE from 'three';

export interface DrinkCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyelidsGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthFriendly: THREE.Mesh;
  mouthSip: THREE.Mesh;
  mouthBigSmile: THREE.Group;
  leftCheek: THREE.Mesh;
  rightCheek: THREE.Mesh;
  leftUpperArm: THREE.Group;
  leftForearm: THREE.Group;
  leftHand: THREE.Group;
  leftFingers: THREE.Group;
  rightUpperArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHand: THREE.Group;
  rightFingers: THREE.Group;
  leftShoulderLocal: THREE.Vector3;
  rightShoulderLocal: THREE.Vector3;
  mouthLocalInHead: THREE.Vector3;
}

export function createYoungDrinkerCharacter(isSoftwareGl: boolean): DrinkCharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc9825a,
    roughness: 0.46,
    metalness: 0.0,
  });
  const warmShadowSkinMat = new THREE.MeshStandardMaterial({
    color: 0xb8724c,
    roughness: 0.5,
    metalness: 0.0,
  });
  const kurtiMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4, // Warm cream-lemon matching hero palette
    roughness: 0.64,
    metalness: 0.0,
  });
  const blushTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf6b8c6, // Soft pastel blush trim
    roughness: 0.52,
    metalness: 0.02,
  });
  const cherryAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd2042d, // Signature cherry red trim
    roughness: 0.42,
    metalness: 0.04,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x452b30, // Warm deep plum-espresso leggings
    roughness: 0.74,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1b1515,
    roughness: 0.52,
    metalness: 0.03,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffe07d,
    roughness: 0.25,
    metalness: 0.65,
  });

  // 1. Shoes (dainty cream & cherry ballet flats grounded flush at y = 0)
  [-0.105, 0.105].forEach((xPos) => {
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(xPos, 0.035, 0.04);

    const soleGeo = new THREE.SphereGeometry(0.078, 16, 12);
    soleGeo.scale(0.86, 0.3, 1.46);
    const sole = new THREE.Mesh(
      soleGeo,
      new THREE.MeshStandardMaterial({ color: 0xfff9f0, roughness: 0.58 })
    );
    sole.position.y = -0.018;

    const upperGeo = new THREE.SphereGeometry(0.074, 16, 14);
    upperGeo.scale(0.82, 0.48, 1.4);
    const upper = new THREE.Mesh(upperGeo, cherryAccentMat);
    upper.castShadow = !isSoftwareGl;

    const bowStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.008, 8, 16),
      goldMat
    );
    bowStrap.position.set(0, 0.026, 0.045);
    bowStrap.rotation.x = Math.PI / 2.2;

    shoeGroup.add(sole, upper, bowStrap);
    bodyGroup.add(shoeGroup);
  });

  // 2. Slim Leggings / Trousers
  [-0.1, 0.1].forEach((xPos) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.066, 0.84, 20),
      trouserMat
    );
    leg.position.set(xPos, 0.46, 0);
    leg.castShadow = !isSoftwareGl;
    bodyGroup.add(leg);
  });

  // 3. Flowing Pastel Cream-Lemon Kurti Tunic (flares gracefully past hips)
  const kurtiPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.68),
    new THREE.Vector2(0.325, 0.68), // soft A-line hem
    new THREE.Vector2(0.285, 0.88),
    new THREE.Vector2(0.22, 1.16), // slim waist
    new THREE.Vector2(0.258, 1.44),
    new THREE.Vector2(0.242, 1.58),
    new THREE.Vector2(0.115, 1.65),
    new THREE.Vector2(0.0, 1.65),
  ];
  const kurtiGeo = new THREE.LatheGeometry(kurtiPts, 36);
  kurtiGeo.scale(1.04, 1.0, 0.7);
  kurtiGeo.computeVertexNormals();
  const kurtiMesh = new THREE.Mesh(kurtiGeo, kurtiMat);
  kurtiMesh.castShadow = !isSoftwareGl;
  kurtiMesh.receiveShadow = !isSoftwareGl;
  bodyGroup.add(kurtiMesh);

  // Cherry-red & blush decorative hem border at bottom of kurti
  const hemBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.33, 0.055, 36, 1, true),
    cherryAccentMat
  );
  hemBand.scale.set(1.04, 1, 0.7);
  hemBand.position.y = 0.708;
  bodyGroup.add(hemBand);

  const hemPiping = new THREE.Mesh(
    new THREE.TorusGeometry(0.312, 0.008, 8, 40),
    blushTrimMat
  );
  hemPiping.rotation.x = Math.PI / 2;
  hemPiping.scale.set(1.04, 0.7, 1);
  hemPiping.position.y = 0.74;
  bodyGroup.add(hemPiping);

  // Subtle decorative embroidered yoke & notch neckline
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.024), cherryAccentMat);
  placket.position.set(0, 1.5, 0.175);
  placket.rotation.x = -0.09;
  bodyGroup.add(placket);

  [1.43, 1.5, 1.57].forEach((by) => {
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), goldMat);
    gem.position.set(0, by, 0.19);
    bodyGroup.add(gem);
  });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.025, 12, 28), cherryAccentMat);
  collar.position.set(0, 1.63, 0.02);
  collar.rotation.x = Math.PI / 2 + 0.18;
  bodyGroup.add(collar);

  // 4. Slender Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.076, 0.094, 0.18, 22),
    warmShadowSkinMat
  );
  neck.position.set(0, 1.71, 0.015);
  neck.castShadow = !isSoftwareGl;
  bodyGroup.add(neck);

  // 5. Expressive Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.95, 0.025);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.222, 36, 30), skinMat);
  headMesh.scale.set(0.91, 1.03, 0.91);
  headMesh.castShadow = !isSoftwareGl;
  headGroup.add(headMesh);

  // Ears + dainty gold jhumka/stud earrings
  [-0.205, 0.205].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), warmShadowSkinMat);
    ear.position.set(ex, -0.015, -0.015);
    ear.scale.set(0.4, 0.74, 0.52);
    headGroup.add(ear);

    const earringStud = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 12), goldMat);
    earringStud.position.set(ex * 1.03, -0.052, -0.005);
    headGroup.add(earringStud);

    const earringDrop = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.036, 12),
      cherryAccentMat
    );
    earringDrop.position.set(ex * 1.03, -0.08, -0.005);
    headGroup.add(earringDrop);
  });

  // Feminine Sculpted Hairstyle: Tilted crown (leaves forehead & eyes completely open), temple waves + long ponytail
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hairMat
  );
  hairCap.position.set(0, 0.035, -0.045);
  hairCap.rotation.x = -0.52;
  hairCap.scale.set(1.01, 0.96, 1.02);
  hairCap.castShadow = !isSoftwareGl;
  headGroup.add(hairCap);

  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 18), hairMat);
  backHair.position.set(0, -0.01, -0.095);
  backHair.scale.set(0.98, 1.0, 0.78);
  headGroup.add(backHair);

  // Softly parted side waves framing upper temples (well above eyebrows & eyes)
  const leftBang = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), hairMat);
  leftBang.position.set(-0.115, 0.165, 0.068);
  leftBang.rotation.set(0.2, 0.28, 0.45);
  leftBang.scale.set(1.08, 0.52, 0.84);
  headGroup.add(leftBang);

  const rightBang = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), hairMat);
  rightBang.position.set(0.115, 0.165, 0.068);
  rightBang.rotation.set(0.2, -0.28, -0.45);
  rightBang.scale.set(1.08, 0.52, 0.84);
  headGroup.add(rightBang);

  // Cute cherry-red scrunchie & long cascading braid/ponytail down her back/shoulder
  const scrunchie = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.02, 10, 22),
    cherryAccentMat
  );
  scrunchie.position.set(0, -0.02, -0.22);
  scrunchie.rotation.x = Math.PI / 3;
  headGroup.add(scrunchie);

  const tailSegments = [
    { x: 0.015, y: -0.09, z: -0.255, r: 0.074 },
    { x: 0.042, y: -0.19, z: -0.27, r: 0.068 },
    { x: 0.068, y: -0.295, z: -0.26, r: 0.06 },
    { x: 0.088, y: -0.39, z: -0.24, r: 0.05 },
    { x: 0.1, y: -0.47, z: -0.215, r: 0.036 },
  ];
  tailSegments.forEach((seg) => {
    const segMesh = new THREE.Mesh(new THREE.SphereGeometry(seg.r, 16, 14), hairMat);
    segMesh.position.set(seg.x, seg.y, seg.z);
    segMesh.scale.set(0.92, 1.35, 0.88);
    segMesh.castShadow = !isSoftwareGl;
    headGroup.add(segMesh);
  });

  // Delicate tiny cherry-red bindi clearly centered on open forehead
  const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), cherryAccentMat);
  bindi.position.set(0, 0.092, 0.196);
  bindi.scale.set(1, 1, 0.45);
  headGroup.add(bindi);

  // Soft Warm Rosy Cheeks
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xe37b6f,
    roughness: 0.72,
    transparent: true,
    opacity: 0.28,
  });
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), cheekMat);
  leftCheek.position.set(-0.11, -0.044, 0.16);
  leftCheek.scale.set(1.15, 0.7, 0.35);
  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), cheekMat);
  rightCheek.position.set(0.11, -0.044, 0.16);
  rightCheek.scale.set(1.15, 0.7, 0.35);
  headGroup.add(leftCheek, rightCheek);

  // Bright, clear eyes with subtle upper lash line & blinking eyelids
  const eyelidsGroup = new THREE.Group();
  eyelidsGroup.position.set(0, 0.018, 0.188);
  headGroup.add(eyelidsGroup);

  [-0.068, 0.068].forEach((ex) => {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 })
    );
    sclera.position.set(ex, 0, 0);
    sclera.scale.set(1.04, 1.12, 0.62);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.0185, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0x361f16, roughness: 0.14 })
    );
    iris.position.set(ex - 0.002, -0.001, 0.015);

    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    catchlight.position.set(ex + 0.004, 0.006, 0.028);

    // Delicate upper lash rim tracing only the top eyelid arc
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.031, 0.0032, 6, 14, Math.PI * 0.72),
      hairMat
    );
    lash.position.set(ex, 0.013, 0.008);
    lash.rotation.set(0.24, 0, Math.PI * 0.14);

    eyelidsGroup.add(sclera, iris, catchlight, lash);
  });

  // Gently arched eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.008, 0.044, 6, 10);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.072, 0.078, 0.19);
  leftBrow.rotation.z = Math.PI / 2 + 0.14;

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.072, 0.078, 0.19);
  rightBrow.rotation.z = Math.PI / 2 - 0.14;
  headGroup.add(leftBrow, rightBrow);

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 14), warmShadowSkinMat);
  nose.position.set(0, -0.022, 0.214);
  nose.scale.set(0.78, 1.0, 0.9);
  headGroup.add(nose);

  // Expressive 3-state Animated Mouth
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xb6363e, roughness: 0.34 });

  // A) Friendly neutral resting smile
  const mouthFriendly = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.0095, 10, 22, Math.PI * 0.82),
    lipMat
  );
  mouthFriendly.position.set(0, -0.084, 0.188);
  mouthFriendly.rotation.set(0.12, 0, Math.PI * 1.09);

  // B) Natural pursed sip lip (meets straw tip!)
  const mouthSip = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.01, 10, 18), lipMat);
  mouthSip.position.set(0, -0.1, 0.204);
  mouthSip.rotation.x = 0.2;
  mouthSip.scale.set(1, 0.85, 1);
  mouthSip.visible = false;

  // C) Joyful refreshed wide smile with bright happy teeth
  const mouthBigSmile = new THREE.Group();
  mouthBigSmile.position.set(0, -0.084, 0.158);
  const smileTeeth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.021, 18, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.22 })
  );
  smileTeeth.rotation.x = Math.PI * 0.08;
  smileTeeth.position.set(0, -0.007, 0);
  const smileLowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.049, 0.0105, 10, 24, Math.PI * 0.88),
    lipMat
  );
  smileLowerLip.position.set(0, 0.002, 0.03);
  smileLowerLip.rotation.set(0.15, 0, Math.PI * 1.06);
  mouthBigSmile.add(smileTeeth, smileLowerLip);
  mouthBigSmile.visible = false;

  headGroup.add(mouthFriendly, mouthSip, mouthBigSmile);

  // 6. Articulated IK Left Arm + Fingers (reaches & lifts the Sugandha glass on her left!)
  const leftUpperArm = new THREE.Group();
  const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.13, 10, 16), kurtiMat);
  leftSleeve.position.y = 0.1;
  leftSleeve.castShadow = !isSoftwareGl;
  const leftUpperSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.19, 10, 16), skinMat);
  leftUpperSkin.position.y = 0.275;
  leftUpperSkin.castShadow = !isSoftwareGl;
  leftUpperArm.add(leftSleeve, leftUpperSkin);

  const leftForearm = new THREE.Group();
  const leftForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.041, 0.3, 10, 16), skinMat);
  leftForeMesh.position.y = 0.205;
  leftForeMesh.castShadow = !isSoftwareGl;
  // Pretty cherry-gold bangle on left wrist
  const leftBangle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 20), goldMat);
  leftBangle.rotation.x = Math.PI / 2;
  leftBangle.position.y = 0.35;
  leftForearm.add(leftForeMesh, leftBangle);

  const leftHand = new THREE.Group();
  const leftPalm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), skinMat);
  leftPalm.scale.set(0.92, 0.86, 1.15);
  leftHand.add(leftPalm);

  const leftThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.045, 6, 10), skinMat);
  leftThumb.position.set(0.02, 0.034, 0.046);
  leftThumb.rotation.set(0.6, -0.2, -0.4);
  leftHand.add(leftThumb);

  const leftFingers = new THREE.Group();
  [-0.026, -0.008, 0.01, 0.028].forEach((fy) => {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.056, 6, 10), skinMat);
    finger.position.set(-0.04, fy, 0.044);
    finger.rotation.set(0.2, 0, Math.PI / 2.3);
    leftFingers.add(finger);
  });
  leftHand.add(leftFingers);

  bodyGroup.add(leftUpperArm, leftForearm, leftHand);

  // 7. Articulated IK Right Arm + Fingers (relaxed graceful posture)
  const rightUpperArm = new THREE.Group();
  const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.13, 10, 16), kurtiMat);
  rightSleeve.position.y = 0.1;
  rightSleeve.castShadow = !isSoftwareGl;
  const rightUpperSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.19, 10, 16), skinMat);
  rightUpperSkin.position.y = 0.275;
  rightUpperSkin.castShadow = !isSoftwareGl;
  rightUpperArm.add(rightSleeve, rightUpperSkin);

  const rightForearm = new THREE.Group();
  const rightForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.041, 0.3, 10, 16), skinMat);
  rightForeMesh.position.y = 0.205;
  rightForeMesh.castShadow = !isSoftwareGl;
  const rightBangle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 20), goldMat);
  rightBangle.rotation.x = Math.PI / 2;
  rightBangle.position.y = 0.35;
  rightForearm.add(rightForeMesh, rightBangle);

  const rightHand = new THREE.Group();
  const rightPalm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), skinMat);
  rightPalm.scale.set(0.92, 0.86, 1.15);
  rightHand.add(rightPalm);

  const rightThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.045, 6, 10), skinMat);
  rightThumb.position.set(-0.02, 0.034, 0.046);
  rightThumb.rotation.set(0.6, 0.2, 0.4);
  rightHand.add(rightThumb);

  const rightFingers = new THREE.Group();
  [-0.026, -0.008, 0.01, 0.028].forEach((fy) => {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.056, 6, 10), skinMat);
    finger.position.set(0.04, fy, 0.044);
    finger.rotation.set(0.2, 0, -Math.PI / 2.3);
    rightFingers.add(finger);
  });
  rightHand.add(rightFingers);

  bodyGroup.add(rightUpperArm, rightForearm, rightHand);

  return {
    root,
    bodyGroup,
    headGroup,
    eyelidsGroup,
    leftBrow,
    rightBrow,
    mouthFriendly,
    mouthSip,
    mouthBigSmile,
    leftCheek,
    rightCheek,
    leftUpperArm,
    leftForearm,
    leftHand,
    leftFingers,
    rightUpperArm,
    rightForearm,
    rightHand,
    rightFingers,
    leftShoulderLocal: new THREE.Vector3(-0.27, 1.5, 0.02),
    rightShoulderLocal: new THREE.Vector3(0.27, 1.5, 0.02),
    mouthLocalInHead: new THREE.Vector3(0, -0.1, 0.204),
  };
}

const _upY = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _perp = new THREE.Vector3();
const _elbow = new THREE.Vector3();
const _segDir = new THREE.Vector3();

export function solveCharacterArmIK(
  shoulder: THREE.Vector3,
  handTarget: THREE.Vector3,
  upperLen: number,
  foreLen: number,
  poleHint: THREE.Vector3,
  upperMesh: THREE.Group,
  foreMesh: THREE.Group,
  handGroup: THREE.Group
) {
  _dir.subVectors(handTarget, shoulder);
  const rawDist = _dir.length();
  const minDist = 0.16;
  const maxDist = upperLen + foreLen - 0.02;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);
  if (rawDist > 0.0001) {
    _dir.multiplyScalar(1 / rawDist);
  } else {
    _dir.set(0, -1, 0);
  }

  const cosAngle = THREE.MathUtils.clamp(
    (upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d),
    -0.999,
    0.999
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  _perp.copy(poleHint).addScaledVector(_dir, -poleHint.dot(_dir));
  if (_perp.lengthSq() < 0.0001) {
    _perp.set(0, -1, 0);
  } else {
    _perp.normalize();
  }

  _elbow
    .copy(shoulder)
    .addScaledVector(_dir, upperLen * cosAngle)
    .addScaledVector(_perp, upperLen * sinAngle);

  upperMesh.position.copy(shoulder);
  _segDir.subVectors(_elbow, shoulder).normalize();
  upperMesh.quaternion.setFromUnitVectors(_upY, _segDir);

  foreMesh.position.copy(_elbow);
  _segDir.subVectors(handTarget, _elbow).normalize();
  foreMesh.quaternion.setFromUnitVectors(_upY, _segDir);

  handGroup.position.copy(handTarget);
}

function createVendorApronTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#D2042D';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle soft highlight sheen behind logo
    const glow = ctx.createRadialGradient(256, 128, 18, 256, 128, 210);
    glow.addColorStop(0, 'rgba(255, 240, 168, 0.14)');
    glow.addColorStop(1, 'rgba(210, 4, 45, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 256);

    // Small twin mint leaves accent above Sugandha wordmark
    ctx.save();
    ctx.translate(256, 66);
    ctx.fillStyle = '#3DA33D';
    ctx.beginPath();
    ctx.ellipse(-15, 0, 18, 8, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(15, 0, 18, 8, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp Sugandha brand wordmark
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'italic bold 88px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(72, 0, 14, 0.42)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillText('Sugandha', 256, 142);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#FFF0A8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('FRESHNESS IN EVERY SIP', 256, 208);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createMaleVendorCharacter(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): DrinkCharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9966b,
    roughness: 0.46,
    metalness: 0.0,
  });
  const warmShadowSkinMat = new THREE.MeshStandardMaterial({
    color: 0xc28056,
    roughness: 0.5,
    metalness: 0.0,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xfffcf8,
    roughness: 0.58,
    metalness: 0.0,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0xd2042d,
    roughness: 0.5,
    metalness: 0.02,
  });
  const turbanMat = new THREE.MeshStandardMaterial({
    color: 0xf46e97,
    roughness: 0.48,
    metalness: 0.02,
  });
  const turbanFoldMat = new THREE.MeshStandardMaterial({
    color: 0xe65884,
    roughness: 0.52,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1b1515,
    roughness: 0.52,
    metalness: 0.03,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x3b3131,
    roughness: 0.76,
    metalness: 0.0,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x4b2e24,
    roughness: 0.54,
    metalness: 0.04,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xfff6ea,
    roughness: 0.62,
  });

  // 1. Grounded Vendor Shoes (flush at y = 0)
  [-0.115, 0.115].forEach((xPos) => {
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(xPos, 0.038, 0.045);

    const soleGeo = new THREE.SphereGeometry(0.084, 16, 12);
    soleGeo.scale(0.88, 0.3, 1.5);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.y = -0.02;

    const upperGeo = new THREE.SphereGeometry(0.08, 16, 14);
    upperGeo.scale(0.84, 0.52, 1.44);
    const upper = new THREE.Mesh(upperGeo, shoeMat);
    upper.castShadow = !isSoftwareGl;

    shoeGroup.add(sole, upper);
    bodyGroup.add(shoeGroup);
  });

  // 2. Dark Trousers
  [-0.115, 0.115].forEach((xPos) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.084, 0.82, 20),
      trouserMat
    );
    leg.position.set(xPos, 0.45, 0);
    leg.castShadow = !isSoftwareGl;
    bodyGroup.add(leg);
  });

  // 3. Crisp White Short-Sleeved Collared Shirt Torso
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.8),
    new THREE.Vector2(0.255, 0.8),
    new THREE.Vector2(0.275, 1.04),
    new THREE.Vector2(0.295, 1.28),
    new THREE.Vector2(0.275, 1.46),
    new THREE.Vector2(0.125, 1.53),
    new THREE.Vector2(0.0, 1.53),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 36);
  torsoGeo.scale(1.06, 1.0, 0.72);
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.castShadow = !isSoftwareGl;
  torso.receiveShadow = !isSoftwareGl;
  bodyGroup.add(torso);

  // Shirt Collar & subtle front placket above apron
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.028, 12, 28), shirtMat);
  collar.position.set(0, 1.52, 0.025);
  collar.rotation.x = Math.PI / 2 + 0.22;
  bodyGroup.add(collar);

  const collarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.02), shirtMat);
  collarLeft.position.set(-0.048, 1.49, 0.135);
  collarLeft.rotation.set(-0.18, 0.25, -0.35);
  const collarRight = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.02), shirtMat);
  collarRight.position.set(0.048, 1.49, 0.135);
  collarRight.rotation.set(-0.18, -0.25, 0.35);
  bodyGroup.add(collarLeft, collarRight);

  // 4. Cherry-Red Sugandha Apron (curved bib + waist belt + full front apron skirt + shoulder straps)
  const apronBibGeo = new THREE.CylinderGeometry(
    0.292,
    0.285,
    0.34,
    32,
    1,
    false,
    -Math.PI * 0.28,
    Math.PI * 0.56
  );
  apronBibGeo.scale(1.06, 1.0, 0.74);
  const apronBib = new THREE.Mesh(apronBibGeo, apronMat);
  apronBib.position.set(0, 1.2, 0.012);
  apronBib.castShadow = !isSoftwareGl;
  bodyGroup.add(apronBib);

  const apronSkirtGeo = new THREE.CylinderGeometry(
    0.288,
    0.315,
    0.44,
    32,
    1,
    false,
    -Math.PI * 0.42,
    Math.PI * 0.84
  );
  apronSkirtGeo.scale(1.07, 1.0, 0.74);
  const apronSkirt = new THREE.Mesh(apronSkirtGeo, apronMat);
  apronSkirt.position.set(0, 0.84, 0.012);
  apronSkirt.castShadow = !isSoftwareGl;
  bodyGroup.add(apronSkirt);

  const waistBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.02, 10, 36),
    apronMat
  );
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.scale.set(1.06, 0.74, 1);
  waistBelt.position.set(0, 1.03, 0.008);
  bodyGroup.add(waistBelt);

  [-0.135, 0.135].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.24, 0.026), apronMat);
    strap.position.set(sx, 1.41, 0.16);
    strap.rotation.x = 0.34;
    strap.rotation.z = sx < 0 ? 0.08 : -0.08;
    bodyGroup.add(strap);
  });

  // Curved Sugandha chest branding badge sitting cleanly in front of apron bib
  const chestBadgeGeo = new THREE.CylinderGeometry(
    0.3,
    0.296,
    0.16,
    24,
    1,
    true,
    -Math.PI * 0.22,
    Math.PI * 0.44
  );
  chestBadgeGeo.scale(1.06, 1.0, 0.74);
  const chestBadge = new THREE.Mesh(
    chestBadgeGeo,
    new THREE.MeshStandardMaterial({
      map: createVendorApronTexture(renderer),
      roughness: 0.48,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  chestBadge.position.set(0, 1.2, 0.016);
  bodyGroup.add(chestBadge);

  // 5. Warm Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.16, 22),
    warmShadowSkinMat
  );
  neck.position.set(0, 1.59, 0.018);
  neck.castShadow = !isSoftwareGl;
  bodyGroup.add(neck);

  // 6. Expressive Cartoon Male Vendor Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.82, 0.028);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.232, 36, 30), skinMat);
  headMesh.scale.set(0.97, 1.04, 0.94);
  headMesh.castShadow = !isSoftwareGl;
  headGroup.add(headMesh);

  // Ears
  [-0.224, 0.224].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), warmShadowSkinMat);
    ear.position.set(ex, -0.018, -0.015);
    ear.scale.set(0.42, 0.76, 0.54);
    headGroup.add(ear);
  });

  // Dark hair peeking cleanly at sides, nape & slight wavy tuft beneath turban front
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.226, 24, 18), hairMat);
  backHair.position.set(0, 0.01, -0.065);
  backHair.scale.set(1.0, 0.98, 0.86);
  headGroup.add(backHair);

  const frontHairTuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), hairMat);
  frontHairTuft.position.set(0.082, 0.148, 0.105);
  frontHairTuft.rotation.set(0.18, -0.35, -0.25);
  frontHairTuft.scale.set(1.15, 0.55, 0.78);
  headGroup.add(frontHairTuft);

  [-0.186, 0.186].forEach((sx) => {
    const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.055, 6, 10), hairMat);
    sideburn.position.set(sx, 0.055, 0.075);
    sideburn.rotation.x = 0.25;
    headGroup.add(sideburn);
  });

  // Layered Pink Turban matching Sugandha stall artwork
  const turbanCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.252, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.48),
    turbanMat
  );
  turbanCrown.position.set(0, 0.088, -0.015);
  turbanCrown.rotation.x = -0.3;
  turbanCrown.scale.set(1.09, 0.98, 1.08);
  turbanCrown.castShadow = !isSoftwareGl;
  headGroup.add(turbanCrown);

  const wrapFrontLeft = new THREE.Mesh(
    new THREE.TorusGeometry(0.228, 0.062, 14, 32),
    turbanMat
  );
  wrapFrontLeft.position.set(-0.022, 0.155, 0.018);
  wrapFrontLeft.rotation.set(Math.PI / 2 - 0.36, 0.24, 0.14);
  wrapFrontLeft.castShadow = !isSoftwareGl;

  const wrapFrontRight = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.058, 14, 32),
    turbanFoldMat
  );
  wrapFrontRight.position.set(0.022, 0.175, -0.004);
  wrapFrontRight.rotation.set(Math.PI / 2 - 0.26, -0.24, -0.14);
  wrapFrontRight.castShadow = !isSoftwareGl;

  const wrapCrownTop = new THREE.Mesh(
    new THREE.TorusGeometry(0.185, 0.054, 12, 28),
    turbanMat
  );
  wrapCrownTop.position.set(-0.01, 0.235, -0.025);
  wrapCrownTop.rotation.set(Math.PI / 2 - 0.12, 0.12, 0.06);

  headGroup.add(wrapFrontLeft, wrapFrontRight, wrapCrownTop);

  // Subtle Warm Rosy Cheeks
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xe37b6f,
    roughness: 0.72,
    transparent: true,
    opacity: 0.24,
  });
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), cheekMat);
  leftCheek.position.set(-0.118, -0.036, 0.17);
  leftCheek.scale.set(1.15, 0.7, 0.35);
  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), cheekMat);
  rightCheek.position.set(0.118, -0.036, 0.17);
  rightCheek.scale.set(1.15, 0.7, 0.35);
  headGroup.add(leftCheek, rightCheek);

  // Bright, Friendly Eyes with Catchlights
  const eyelidsGroup = new THREE.Group();
  eyelidsGroup.position.set(0, 0.018, 0.198);
  headGroup.add(eyelidsGroup);

  [-0.072, 0.072].forEach((ex) => {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 })
    );
    sclera.position.set(ex, 0, 0);
    sclera.scale.set(1.02, 1.14, 0.62);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0x261714, roughness: 0.14 })
    );
    iris.position.set(ex - 0.002, -0.001, 0.016);

    const catchlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    catchlight.position.set(ex + 0.005, 0.006, 0.029);

    eyelidsGroup.add(sclera, iris, catchlight);
  });

  // Expressive Thick Black Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.012, 0.046, 6, 10);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.074, 0.082, 0.198);
  leftBrow.rotation.z = Math.PI / 2 + 0.16;

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.074, 0.082, 0.198);
  rightBrow.rotation.z = Math.PI / 2 - 0.16;
  headGroup.add(leftBrow, rightBrow);

  // Cute Rounded Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 14), warmShadowSkinMat);
  nose.position.set(0, -0.02, 0.224);
  nose.scale.set(0.92, 0.98, 0.92);
  headGroup.add(nose);

  // Iconic Thick Curved Black Moustache
  const moustacheGroup = new THREE.Group();
  moustacheGroup.position.set(0, -0.052, 0.214);
  headGroup.add(moustacheGroup);

  const leftStache = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.0145, 10, 18, Math.PI * 0.72),
    hairMat
  );
  leftStache.position.set(-0.034, 0.012, 0);
  leftStache.rotation.set(0.18, 0.18, Math.PI * 1.12);
  leftStache.scale.set(1.12, 0.85, 0.9);

  const rightStache = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.0145, 10, 18, Math.PI * 0.72),
    hairMat
  );
  rightStache.position.set(0.034, 0.012, 0);
  rightStache.rotation.set(0.18, -0.18, Math.PI * 1.16);
  rightStache.scale.set(1.12, 0.85, 0.9);

  const stacheCenter = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), hairMat);
  stacheCenter.position.set(0, -0.002, 0.008);
  stacheCenter.scale.set(1.3, 0.85, 0.75);

  const leftTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), hairMat);
  leftTip.position.set(-0.072, -0.006, -0.014);
  const rightTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), hairMat);
  rightTip.position.set(0.072, -0.006, -0.014);

  moustacheGroup.add(leftStache, rightStache, stacheCenter, leftTip, rightTip);

  // Expressive Smiling Mouth States
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xb6363e, roughness: 0.36 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.2 });
  const innerMouthMat = new THREE.MeshStandardMaterial({ color: 0x6a141c, roughness: 0.65 });

  // A) Friendly resting open smile
  const mouthFriendly = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.01, 10, 22, Math.PI * 0.84),
    lipMat
  );
  mouthFriendly.position.set(0, -0.092, 0.194);
  mouthFriendly.rotation.set(0.15, 0, Math.PI * 1.08);

  // B) Unused sip stub for DrinkCharacterRig interface parity
  const mouthSip = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.008, 8, 12), lipMat);
  mouthSip.position.set(0, -0.098, 0.2);
  mouthSip.visible = false;

  // C) Big joyful open vendor smile with teeth & warm mouth interior
  const mouthBigSmile = new THREE.Group();
  mouthBigSmile.position.set(0, -0.09, 0.168);

  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 16, 12),
    innerMouthMat
  );
  mouthCavity.position.set(0, -0.012, 0.015);
  mouthCavity.scale.set(1.12, 0.72, 0.45);

  const smileTeeth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.038, 0.018, 18, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    teethMat
  );
  smileTeeth.rotation.x = Math.PI * 0.08;
  smileTeeth.position.set(0, -0.004, 0.004);

  const smileLowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.01, 10, 24, Math.PI * 0.88),
    lipMat
  );
  smileLowerLip.position.set(0, -0.004, 0.028);
  smileLowerLip.rotation.set(0.18, 0, Math.PI * 1.06);

  mouthBigSmile.add(mouthCavity, smileTeeth, smileLowerLip);

  headGroup.add(mouthFriendly, mouthSip, mouthBigSmile);

  // 7. Articulated IK Arms with White Short Sleeves + Open Expressive Hands
  const makeVendorArm = (side: 'left' | 'right') => {
    const upperArm = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.125, 10, 16), shirtMat);
    sleeve.position.y = 0.092;
    sleeve.castShadow = !isSoftwareGl;

    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.01, 8, 18), shirtMat);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = 0.155;

    const upperSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.165, 10, 16), skinMat);
    upperSkin.position.y = 0.255;
    upperSkin.castShadow = !isSoftwareGl;
    upperArm.add(sleeve, sleeveCuff, upperSkin);

    const forearm = new THREE.Group();
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.275, 10, 16), skinMat);
    foreMesh.position.y = 0.185;
    foreMesh.castShadow = !isSoftwareGl;
    forearm.add(foreMesh);

    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), skinMat);
    palm.scale.set(1.02, 0.64, 1.18);
    hand.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.044, 6, 10), skinMat);
    thumb.position.set(side === 'left' ? 0.042 : -0.042, 0.01, 0.032);
    thumb.rotation.set(Math.PI / 2.4, 0, side === 'left' ? -0.55 : 0.55);
    hand.add(thumb);

    const fingers = new THREE.Group();
    [-0.028, -0.01, 0.01, 0.028].forEach((fx, idx) => {
      const len = idx === 1 || idx === 2 ? 0.058 : 0.048;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, len, 6, 10), skinMat);
      finger.position.set(fx, -0.004, 0.068);
      finger.rotation.set(Math.PI / 2.25, 0, -fx * 2.1);
      fingers.add(finger);
    });
    hand.add(fingers);

    bodyGroup.add(upperArm, forearm, hand);
    return { upperArm, forearm, hand, fingers };
  };

  const leftArm = makeVendorArm('left');
  const rightArm = makeVendorArm('right');

  return {
    root,
    bodyGroup,
    headGroup,
    eyelidsGroup,
    leftBrow,
    rightBrow,
    mouthFriendly,
    mouthSip,
    mouthBigSmile,
    leftCheek,
    rightCheek,
    leftUpperArm: leftArm.upperArm,
    leftForearm: leftArm.forearm,
    leftHand: leftArm.hand,
    leftFingers: leftArm.fingers,
    rightUpperArm: rightArm.upperArm,
    rightForearm: rightArm.forearm,
    rightHand: rightArm.hand,
    rightFingers: rightArm.fingers,
    leftShoulderLocal: new THREE.Vector3(-0.295, 1.44, 0.025),
    rightShoulderLocal: new THREE.Vector3(0.295, 1.44, 0.025),
    mouthLocalInHead: new THREE.Vector3(0, -0.09, 0.2),
  };
}

