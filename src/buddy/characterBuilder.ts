import * as THREE from 'three';
import type { BuddyConfig, BuddyExpression, WeatherMode } from './types';

export interface BuddyRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  // Facial expressions
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthSmile: THREE.Mesh;
  mouthSad: THREE.Mesh;
  mouthNeutral: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  // Gender-specific accessories
  maleParts: THREE.Group;
  femaleParts: THREE.Group;
  femaleBlazerGroup: THREE.Group;
  femaleSkirtGroup: THREE.Group;
  femaleTrousersGroup: THREE.Group;
  femaleGlassesGroup: THREE.Group;
  briefcase: THREE.Group;
  watch: THREE.Group;
  tablet: THREE.Group;
  coffeeMug: THREE.Group;
  // Weather outfit overlays
  winterGroup: THREE.Group;
  vacationGroup: THREE.Group;
  // Dedicated simplified raycast hitbox
  hitbox: THREE.Mesh;
  // Materials for live color updates
  materials: {
    coat: THREE.MeshStandardMaterial;
    shirt: THREE.MeshStandardMaterial;
    bottom: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
  };
  applyConfig: (config: BuddyConfig) => void;
  applyExpression: (expr: BuddyExpression) => void;
  applyWeatherOutfit: (mode: WeatherMode) => void;
  dispose: () => void;
}

function createWoolBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 64; x += 2) {
        const shade = ((x + y) % 4 === 0 ? 142 : 112) + ((x * 7 + y * 13) % 10) - 5;
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createIdBadgeTexture(name: string, isFemale: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Card background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 180);
    // Top Google-blue brand band
    ctx.fillStyle = '#1a73e8';
    ctx.fillRect(0, 0, 128, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATTENZO', 64, 24);
    // Photo frame
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(28, 48, 72, 72);
    // Silhouette avatar
    ctx.fillStyle = isFemale ? '#0284c7' : '#1e293b';
    ctx.beginPath();
    ctx.arc(64, 76, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 114, 24, 18, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Name bar
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(name.slice(0, 10).toUpperCase(), 64, 145);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.fillText('EMPLOYEE', 64, 162);
    // Subtle barcode
    ctx.fillStyle = '#334155';
    for (let x = 24; x < 104; x += 6) {
      ctx.fillRect(x, 168, x % 12 === 0 ? 3 : 1.5, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBuddyRig(initialConfig: BuddyConfig): BuddyRig {
  const disposables: (THREE.Texture)[] = [];
  const woolBump = createWoolBumpTexture();
  disposables.push(woolBump);

  const badgeTex = createIdBadgeTexture(initialConfig.name, initialConfig.gender === 'female');
  disposables.push(badgeTex);

  const root = new THREE.Group();
  root.name = 'corpbuddy_root';

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'buddy_body_pivot';
  root.add(bodyPivot);

  // Realistic PBR Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b692,
    roughness: 0.56,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xb86d5b,
    roughness: 0.48,
    metalness: 0.04,
  });
  const hairMaleMat = new THREE.MeshStandardMaterial({
    color: 0x261a12,
    roughness: 0.68,
    metalness: 0.06,
  });
  const hairFemaleMat = new THREE.MeshStandardMaterial({
    color: 0x2e1a10,
    roughness: 0.52,
    metalness: 0.08,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.24,
    metalness: 0.18,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x2b211a,
    roughness: 0.62,
    metalness: 0.05,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.32,
    metalness: 0.22,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.9,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.88,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfafafa,
    roughness: 0.12,
    metalness: 0.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1a,
    roughness: 0.18,
    metalness: 0.12,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.08,
    metalness: 0.1,
  });

  const coatMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialConfig.colors.coat),
    roughness: 0.78,
    metalness: 0.04,
    bumpMap: woolBump,
    bumpScale: 0.008,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialConfig.colors.shirt),
    roughness: 0.66,
    metalness: 0.02,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialConfig.colors.bottom),
    roughness: 0.8,
    metalness: 0.03,
    bumpMap: woolBump,
    bumpScale: 0.006,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialConfig.colors.accent),
    roughness: 0.36,
    metalness: 0.18,
  });
  const badgeFaceMat = new THREE.MeshStandardMaterial({
    map: badgeTex,
    roughness: 0.35,
    metalness: 0.05,
  });

  // Invisible simplified proxy hitbox for crisp dragging without blocking dashboard clicks
  const hitbox = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 1.35, 6, 10),
    new THREE.MeshBasicMaterial({ visible: false, transparent: true, opacity: 0 }),
  );
  hitbox.position.y = 1.08;
  hitbox.name = 'buddy_hitbox';
  root.add(hitbox);

  // --- REALISTIC ADULT TORSO & SHOULDERS ---
  // Tapered chest -> slim waist (human silhouette)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.44, 18), shirtMat);
  chest.scale.set(1.12, 1, 0.66);
  chest.position.set(0, 1.32, 0);
  bodyPivot.add(chest);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.206, 0.26, 16), shirtMat);
  abdomen.scale.set(1.06, 1, 0.65);
  abdomen.position.set(0, 1.0, 0);
  bodyPivot.add(abdomen);

  // Tailored structured shoulder pads
  const shoulderBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 8, 14), coatMat);
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.scale.set(1, 1, 1.08);
  shoulderBar.position.set(0, 1.49, 0);
  bodyPivot.add(shoulderBar);

  // Shirt collar ring + crisp folded points
  const collarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.112, 0.09, 16), shirtMat);
  collarBase.position.set(0, 1.565, 0);
  bodyPivot.add(collarBase);

  const collarWingGeo = new THREE.BoxGeometry(0.085, 0.048, 0.024);
  const cWingL = new THREE.Mesh(collarWingGeo, shirtMat);
  cWingL.position.set(-0.055, 1.55, 0.095);
  cWingL.rotation.set(0.22, -0.35, -0.36);
  const cWingR = new THREE.Mesh(collarWingGeo, shirtMat);
  cWingR.position.set(0.055, 1.55, 0.095);
  cWingR.rotation.set(0.22, 0.35, 0.36);
  bodyPivot.add(cWingL, cWingR);

  // Leather belt with brushed metal frame buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.216, 0.052, 18), beltMat);
  belt.scale.set(1.08, 1, 0.67);
  belt.position.set(0, 0.9, 0);
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.026), steelMat);
  buckle.position.set(0, 0.9, 0.145);
  bodyPivot.add(buckle);

  // Pelvis / hips
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.22, 0.2, 18), bottomMat);
  pelvis.scale.set(1.08, 1, 0.68);
  pelvis.position.set(0, 0.8, 0);
  bodyPivot.add(pelvis);

  // Corporate ID Lanyard & Badge (worn by both Alex & Maya)
  const lanyardGroup = new THREE.Group();
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1a73e8, roughness: 0.72 });
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.012), strapMat);
  strapL.position.set(-0.058, 1.38, 0.13);
  strapL.rotation.set(-0.18, 0, -0.2);
  const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.012), strapMat);
  strapR.position.set(0.058, 1.38, 0.13);
  strapR.rotation.set(-0.18, 0, 0.2);
  const badgeClip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.018), steelMat);
  badgeClip.position.set(0, 1.185, 0.158);
  const badgeHolder = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.13, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 }),
  );
  badgeHolder.position.set(0, 1.115, 0.158);
  const badgeFront = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.118), badgeFaceMat);
  badgeFront.position.set(0, 1.115, 0.166);
  lanyardGroup.add(strapL, strapR, badgeClip, badgeHolder, badgeFront);
  bodyPivot.add(lanyardGroup);

  // --- REALISTIC NECK & HEAD ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.16, 16), skinMat);
  neck.position.set(0, 1.63, 0);
  bodyPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.86, 0);
  bodyPivot.add(headGroup);

  // Natural oval adult cranium & sculpted jaw
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.12, 0.96);
  cranium.position.set(0, 0.02, -0.01);
  headGroup.add(cranium);

  // Jaw / chin contour
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.092, 0.14, 16), skinMat);
  jaw.scale.set(0.96, 1, 0.92);
  jaw.position.set(0, -0.1, 0.03);
  headGroup.add(jaw);

  // Sculpted ears
  const earGeo = new THREE.SphereGeometry(0.036, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.48, 1.25, 0.8);
  leftEar.position.set(-0.172, 0.0, -0.02);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.172;
  headGroup.add(leftEar, rightEar);

  // Realistic nose bridge + tip
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.072, 0.042), skinMat);
  noseBridge.position.set(0, 0.005, 0.165);
  noseBridge.rotation.x = -0.22;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), skinMat);
  noseTip.scale.set(1.05, 0.78, 1.1);
  noseTip.position.set(0, -0.032, 0.182);
  headGroup.add(noseBridge, noseTip);

  // Lifelike eyes (sclera, iris, pupil, specular catchlight)
  const makeEye = (x: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0.042, 0.152);
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), eyeWhiteMat);
    white.scale.set(1.12, 0.76, 0.55);
    g.add(white);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.016, 14), irisMat);
    iris.position.set(0, 0, 0.0185);
    g.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 12), pupilMat);
    pupil.position.set(0, 0, 0.0195);
    g.add(pupil);
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.0038, 8), eyeWhiteMat);
    glint.position.set(0.0055, 0.0055, 0.0205);
    g.add(glint);
    return g;
  };
  const leftEye = makeEye(-0.064);
  const rightEye = makeEye(0.064);
  headGroup.add(leftEye, rightEye);

  // Eyebrows
  const browGeo = new THREE.BoxGeometry(0.062, 0.013, 0.016);
  const leftBrow = new THREE.Mesh(browGeo, hairMaleMat);
  leftBrow.position.set(-0.064, 0.088, 0.158);
  const rightBrow = new THREE.Mesh(browGeo, hairMaleMat);
  rightBrow.position.set(0.064, 0.088, 0.158);
  headGroup.add(leftBrow, rightBrow);

  // Expressive Mouths
  const mouthSmile = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.0085, 8, 16, Math.PI),
    lipMat,
  );
  mouthSmile.position.set(0, -0.072, 0.156);
  mouthSmile.rotation.z = Math.PI;
  headGroup.add(mouthSmile);

  const mouthSad = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.008, 8, 14, Math.PI),
    lipMat,
  );
  mouthSad.position.set(0, -0.108, 0.154);
  mouthSad.visible = false;
  headGroup.add(mouthSad);

  const mouthNeutral = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.015), lipMat);
  mouthNeutral.position.set(0, -0.09, 0.158);
  mouthNeutral.visible = false;
  headGroup.add(mouthNeutral);

  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), lipMat);
  mouthOpen.scale.set(1.2, 0.72, 0.45);
  mouthOpen.position.set(0, -0.092, 0.156);
  mouthOpen.visible = false;
  headGroup.add(mouthOpen);

  // --- MALE TAILORED SUIT & FEATURES (Alex) ---
  const maleParts = new THREE.Group();
  bodyPivot.add(maleParts);

  // Jacket sides & back forming crisp V opening
  const jacketLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.275), coatMat);
  jacketLeft.position.set(-0.148, 1.18, -0.006);
  const jacketRight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.275), coatMat);
  jacketRight.position.set(0.148, 1.18, -0.006);
  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.62, 0.12), coatMat);
  jacketBack.position.set(0, 1.18, -0.088);
  // Subtle lower coat flare (suit skirt hem)
  const jacketHem = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.18, 0.285), coatMat);
  jacketHem.position.set(0, 0.85, -0.01);
  // Center shirt placket visible inside V
  const shirtPanel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.04), shirtMat);
  shirtPanel.position.set(0, 1.3, 0.118);
  maleParts.add(jacketLeft, jacketRight, jacketBack, jacketHem, shirtPanel);

  // Notched Lapels
  const lapelGeo = new THREE.BoxGeometry(0.068, 0.34, 0.032);
  const mLapelL = new THREE.Mesh(lapelGeo, coatMat);
  mLapelL.position.set(-0.09, 1.36, 0.132);
  mLapelL.rotation.z = -0.22;
  const mLapelR = new THREE.Mesh(lapelGeo, coatMat);
  mLapelR.position.set(0.09, 1.36, 0.132);
  mLapelR.rotation.z = 0.22;
  maleParts.add(mLapelL, mLapelR);

  // Two suit jacket buttons
  const btnGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.014, 10);
  const btn1 = new THREE.Mesh(btnGeo, beltMat);
  btn1.rotation.x = Math.PI / 2;
  btn1.position.set(0.02, 1.09, 0.14);
  const btn2 = btn1.clone();
  btn2.position.y = 0.99;
  maleParts.add(btn1, btn2);

  // Pocket square
  const pocketSquare = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.028, 0.016), accentMat);
  pocketSquare.position.set(0.145, 1.36, 0.136);
  pocketSquare.rotation.z = 0.08;
  maleParts.add(pocketSquare);

  // Silk Tie with Windsor knot & tapered blade
  const tieKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.044, 4), accentMat);
  tieKnot.rotation.y = Math.PI / 4;
  tieKnot.position.set(0, 1.505, 0.135);
  const tieBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.34, 4), accentMat);
  tieBlade.rotation.y = Math.PI / 4;
  tieBlade.scale.set(1, 1, 0.35);
  tieBlade.position.set(0, 1.32, 0.142);
  const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.055, 4), accentMat);
  tieTip.rotation.set(0, Math.PI / 4, Math.PI);
  tieTip.scale.set(1, 1, 0.35);
  tieTip.position.set(0, 1.12, 0.142);
  maleParts.add(tieKnot, tieBlade, tieTip);

  // Male natural side-part hair & neatly trimmed beard
  const maleHeadParts = new THREE.Group();
  headGroup.add(maleHeadParts);

  const mHairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMaleMat,
  );
  mHairCap.scale.set(0.95, 1.12, 1.0);
  mHairCap.position.set(0, 0.045, -0.02);
  maleHeadParts.add(mHairCap);

  const sideSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.16, 8, 12), hairMaleMat);
  sideSweep.position.set(0.025, 0.215, 0.065);
  sideSweep.rotation.set(0.35, 0.15, -1.2);
  maleHeadParts.add(sideSweep);

  // Neat corporate stubble/trimmed beard hugging jawline
  const beard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.138, 0.098, 0.115, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    hairMaleMat,
  );
  beard.scale.set(0.96, 1, 0.96);
  beard.position.set(0, -0.105, 0.036);
  maleHeadParts.add(beard);

  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.018, 0.026), hairMaleMat);
  mustache.position.set(0, -0.056, 0.166);
  maleHeadParts.add(mustache);

  // --- FEMALE TAILORED WARDROBE & FEATURES (Maya) ---
  const femaleParts = new THREE.Group();
  bodyPivot.add(femaleParts);

  const femaleBlazerGroup = new THREE.Group();
  femaleParts.add(femaleBlazerGroup);

  const fJacketL = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.58, 0.265), coatMat);
  fJacketL.position.set(-0.145, 1.2, -0.006);
  const fJacketR = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.58, 0.265), coatMat);
  fJacketR.position.set(0.145, 1.2, -0.006);
  const fJacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.115), coatMat);
  fJacketBack.position.set(0, 1.2, -0.088);
  const fLapelL = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.32, 0.03), coatMat);
  fLapelL.position.set(-0.086, 1.35, 0.128);
  fLapelL.rotation.z = -0.22;
  const fLapelR = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.32, 0.03), coatMat);
  fLapelR.position.set(0.086, 1.35, 0.128);
  fLapelR.rotation.z = 0.22;
  femaleBlazerGroup.add(fJacketL, fJacketR, fJacketBack, fLapelL, fLapelR);

  // Subtle gold pendant necklace
  const necklaceChain = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.005, 6, 18, Math.PI), metalMat);
  necklaceChain.position.set(0, 1.52, 0.068);
  necklaceChain.rotation.set(0.48, 0, Math.PI);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), metalMat);
  pendant.position.set(0, 1.44, 0.118);
  femaleParts.add(necklaceChain, pendant);

  // Tailored Pencil Skirt
  const femaleSkirtGroup = new THREE.Group();
  femaleParts.add(femaleSkirtGroup);
  const skirtMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.242, 0.44, 22),
    bottomMat,
  );
  skirtMesh.scale.set(1.06, 1, 0.68);
  skirtMesh.position.set(0, 0.65, 0);
  femaleSkirtGroup.add(skirtMesh);

  // Tailored Trousers trim option
  const femaleTrousersGroup = new THREE.Group();
  femaleParts.add(femaleTrousersGroup);
  const fWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.218, 0.12, 18), bottomMat);
  fWaist.scale.set(1.06, 1, 0.68);
  fWaist.position.set(0, 0.82, 0);
  femaleTrousersGroup.add(fWaist);

  // Female Hair (sleek corporate bun + side-parted strands)
  const femaleHeadParts = new THREE.Group();
  headGroup.add(femaleHeadParts);

  const fHairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.192, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairFemaleMat,
  );
  fHairCap.scale.set(0.96, 1.12, 1.0);
  fHairCap.position.set(0, 0.035, -0.02);
  femaleHeadParts.add(fHairCap);

  const sideStrandL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 10), hairFemaleMat);
  sideStrandL.position.set(-0.148, 0.04, 0.092);
  sideStrandL.rotation.set(0.18, 0, 0.2);
  const sideStrandR = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 10), hairFemaleMat);
  sideStrandR.position.set(0.148, 0.04, 0.092);
  sideStrandR.rotation.set(0.18, 0, -0.2);
  femaleHeadParts.add(sideStrandL, sideStrandR);

  // Neat sculpted corporate bun
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 14), hairFemaleMat);
  bun.position.set(0, 0.11, -0.195);
  const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 16), accentMat);
  bunBand.position.set(0, 0.105, -0.148);
  bunBand.rotation.x = Math.PI * 0.12;
  femaleHeadParts.add(bun, bunBand);

  // Optional Thin Metal-Frame Eyeglasses
  const femaleGlassesGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.22, metalness: 0.85 });
  const lensGeo = new THREE.TorusGeometry(0.044, 0.005, 8, 22);
  const lensL = new THREE.Mesh(lensGeo, frameMat);
  lensL.position.set(-0.064, 0.042, 0.175);
  const lensR = new THREE.Mesh(lensGeo, frameMat);
  lensR.position.set(0.064, 0.042, 0.175);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.007), frameMat);
  bridge.position.set(0, 0.046, 0.177);
  femaleGlassesGroup.add(lensL, lensR, bridge);
  femaleHeadParts.add(femaleGlassesGroup);

  // --- REALISTIC ARTICULATED ARMS ---
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.295, 1.46, 0);
    bodyPivot.add(pivot);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.3, 14), coatMat);
    upperArm.position.y = -0.15;
    pivot.add(upperArm);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), coatMat);
    elbowCap.position.y = -0.3;
    pivot.add(elbowCap);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.y = -0.3;
    pivot.add(forearmPivot);

    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.27, 14), coatMat);
    lowerArm.position.y = -0.135;
    forearmPivot.add(lowerArm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.046, 0.036, 12), shirtMat);
    cuff.position.y = -0.27;
    forearmPivot.add(cuff);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
    palm.scale.set(0.88, 1.15, 0.65);
    palm.position.y = -0.325;
    forearmPivot.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 4, 8), skinMat);
    thumb.position.set(-side * 0.034, -0.32, 0.02);
    thumb.rotation.z = side * 0.55;
    forearmPivot.add(thumb);

    return { pivot, forearmPivot, upperArm, elbowCap, lowerArm };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Metallic wristwatch with dark dial on left wrist
  const watch = new THREE.Group();
  watch.position.set(0, -0.26, 0);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 16), steelMat);
  strap.rotation.x = Math.PI / 2;
  const watchFace = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.6 }));
  watchFace.rotation.z = Math.PI / 2;
  watchFace.position.set(-0.048, 0, 0);
  watch.add(strap, watchFace);
  leftArm.forearmPivot.add(watch);

  // Structured Leather Executive Briefcase (right hand)
  const briefcase = new THREE.Group();
  briefcase.position.set(0.02, -0.46, 0.02);
  const caseLeather = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.36, metalness: 0.14 });
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.39), caseLeather);
  caseBody.position.y = -0.05;
  const caseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.018, 0.394), beltMat);
  caseTrim.position.y = 0.02;
  const caseHandle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 14, Math.PI), beltMat);
  caseHandle.rotation.y = Math.PI / 2;
  caseHandle.position.y = 0.095;
  const clasp1 = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.032, 0.042), metalMat);
  clasp1.position.set(0, 0.025, -0.09);
  const clasp2 = clasp1.clone();
  clasp2.position.z = 0.09;
  briefcase.add(caseBody, caseTrim, caseHandle, clasp1, clasp2);
  rightArm.forearmPivot.add(briefcase);

  // Slim Tablet (female idle quirk)
  const tablet = new THREE.Group();
  tablet.position.set(-0.06, -0.25, 0.22);
  tablet.rotation.set(-0.45, 0.3, 0);
  const tabBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.17, 0.016),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.72 }),
  );
  const tabScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.18,
    }),
  );
  tabScreen.position.z = 0.01;
  tablet.add(tabBody, tabScreen);
  tablet.visible = false;
  leftArm.forearmPivot.add(tablet);

  // Porcelain Coffee Mug
  const coffeeMug = new THREE.Group();
  coffeeMug.position.set(0.01, -0.34, 0.06);
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.05 });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.095, 16), mugMat);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), mugMat);
  mugHandle.position.set(0.04, 0, 0);
  mugHandle.rotation.z = -Math.PI / 2;
  const coffeeTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 12),
    new THREE.MeshStandardMaterial({ color: 0x3e1e08, roughness: 0.25 }),
  );
  coffeeTop.rotation.x = -Math.PI / 2;
  coffeeTop.position.y = 0.044;
  coffeeMug.add(mugBody, mugHandle, coffeeTop);
  coffeeMug.visible = false;
  rightArm.forearmPivot.add(coffeeMug);

  // --- REALISTIC TAPERED LEGS & LEATHER DRESS SHOES / PUMPS ---
  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.118, 0.78, 0);
    bodyPivot.add(pivot);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.074, 0.38, 16), bottomMat);
    thigh.position.y = -0.19;
    pivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.34, 16), bottomMat);
    shin.position.y = -0.53;
    pivot.add(shin);

    // Polished dress shoe / pump
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.068, 0.23), shoeMat);
    shoe.position.set(0, -0.73, 0.052);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), shoeMat);
    toeCap.scale.set(0.95, 0.62, 1.25);
    toeCap.position.set(0, -0.735, 0.145);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.018, 0.24), soleMat);
    sole.position.set(0, -0.768, 0.052);
    pivot.add(shoe, toeCap, sole);

    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.065, 0.042), shoeMat);
    heel.position.set(0, -0.765, -0.04);
    heel.visible = false;
    pivot.add(heel);

    return { pivot, thigh, shin, heel };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- WINTER OVERLAY (Wool Overcoat Scarf) ---
  const winterGroup = new THREE.Group();
  winterGroup.visible = false;
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.92, metalness: 0.0 });
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.046, 10, 20), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.56, 0.015);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.36, 0.035), scarfMat);
  scarfTail.position.set(0.088, 1.35, 0.155);
  scarfTail.rotation.z = -0.08;
  winterGroup.add(scarfRing, scarfTail);
  bodyPivot.add(winterGroup);

  // --- VACATION OVERLAY (Sunglasses + Straw Hat) ---
  const vacationGroup = new THREE.Group();
  vacationGroup.visible = false;

  const shadesMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.88 });
  const shadeL = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.018), shadesMat);
  shadeL.position.set(-0.062, 0.042, 0.178);
  const shadeR = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.018), shadesMat);
  shadeR.position.set(0.062, 0.042, 0.178);
  const shadeBridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.014), shadesMat);
  shadeBridge.position.set(0, 0.048, 0.178);
  vacationGroup.add(shadeL, shadeR, shadeBridge);

  const strawMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.86, metalness: 0.0 });
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.024, 24), strawMat);
  hatBrim.position.set(0, 0.18, -0.015);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.195, 0.125, 20), strawMat);
  hatCrown.position.set(0, 0.245, -0.015);
  const hatBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.194, 0.198, 0.032, 20),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 }),
  );
  hatBand.position.set(0, 0.198, -0.015);
  vacationGroup.add(hatBrim, hatCrown, hatBand);
  headGroup.add(vacationGroup);

  // Track last badge identity so we only rebuild texture when name/gender changes
  let lastBadgeKey = `${initialConfig.name}:${initialConfig.gender}`;

  // --- Controllers ---
  const applyConfig = (config: BuddyConfig) => {
    coatMat.color.set(config.colors.coat);
    shirtMat.color.set(config.colors.shirt);
    bottomMat.color.set(config.colors.bottom);
    accentMat.color.set(config.colors.accent);

    const isMale = config.gender === 'male';
    maleParts.visible = isMale;
    maleHeadParts.visible = isMale;
    watch.visible = true;
    briefcase.visible = isMale;

    femaleParts.visible = !isMale;
    femaleHeadParts.visible = !isMale;
    femaleBlazerGroup.visible = !isMale && config.femaleBlazer;
    femaleSkirtGroup.visible = !isMale && config.femaleBottomStyle === 'skirt';
    femaleTrousersGroup.visible = !isMale && config.femaleBottomStyle === 'trousers';
    femaleGlassesGroup.visible = !isMale && config.femaleGlasses;

    const sleeveMat = isMale || config.femaleBlazer ? coatMat : shirtMat;
    shoulderBar.material = sleeveMat;
    leftArm.upperArm.material = sleeveMat;
    leftArm.elbowCap.material = sleeveMat;
    leftArm.lowerArm.material = sleeveMat;
    rightArm.upperArm.material = sleeveMat;
    rightArm.elbowCap.material = sleeveMat;
    rightArm.lowerArm.material = sleeveMat;

    const useSkirtLegs = !isMale && config.femaleBottomStyle === 'skirt';
    leftLeg.thigh.material = useSkirtLegs ? bottomMat : bottomMat;
    rightLeg.thigh.material = useSkirtLegs ? bottomMat : bottomMat;
    leftLeg.shin.material = useSkirtLegs ? skinMat : bottomMat;
    rightLeg.shin.material = useSkirtLegs ? skinMat : bottomMat;
    leftLeg.heel.visible = !isMale;
    rightLeg.heel.visible = !isMale;

    if (isMale) {
      tablet.visible = false;
      coffeeMug.visible = false;
    }

    const browMat = isMale ? hairMaleMat : hairFemaleMat;
    leftBrow.material = browMat;
    rightBrow.material = browMat;

    const newBadgeKey = `${config.name}:${config.gender}`;
    if (newBadgeKey !== lastBadgeKey) {
      lastBadgeKey = newBadgeKey;
      const oldMap = badgeFaceMat.map;
      const freshMap = createIdBadgeTexture(config.name || (isMale ? 'Alex' : 'Maya'), !isMale);
      badgeFaceMat.map = freshMap;
      badgeFaceMat.needsUpdate = true;
      disposables.push(freshMap);
      if (oldMap) oldMap.dispose();
    }
  };

  const applyExpression = (expr: BuddyExpression) => {
    mouthSmile.visible = false;
    mouthSad.visible = false;
    mouthNeutral.visible = false;
    mouthOpen.visible = false;

    leftBrow.rotation.z = 0;
    rightBrow.rotation.z = 0;
    leftBrow.position.y = 0.088;
    rightBrow.position.y = 0.088;

    if (expr === 'happy' || expr === 'dancing') {
      mouthSmile.visible = true;
      mouthSmile.scale.setScalar(1.08);
      leftBrow.position.y = 0.095;
      rightBrow.position.y = 0.095;
    } else if (expr === 'sad') {
      mouthSad.visible = true;
      leftBrow.rotation.z = 0.25;
      rightBrow.rotation.z = -0.25;
      leftBrow.position.y = 0.082;
      rightBrow.position.y = 0.082;
    } else if (expr === 'angry') {
      mouthSad.visible = true;
      leftBrow.rotation.z = -0.34;
      rightBrow.rotation.z = 0.34;
      leftBrow.position.y = 0.078;
      rightBrow.position.y = 0.078;
    } else if (expr === 'confused') {
      mouthNeutral.visible = true;
      leftBrow.rotation.z = -0.15;
      rightBrow.rotation.z = 0.28;
      rightBrow.position.y = 0.098;
    } else {
      mouthSmile.visible = true;
      mouthSmile.scale.setScalar(0.84);
    }
  };

  const applyWeatherOutfit = (mode: WeatherMode) => {
    winterGroup.visible = mode === 'winter';
    vacationGroup.visible = mode === 'vacation';
  };

  applyConfig(initialConfig);
  applyExpression('happy');

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    for (const tex of disposables) {
      tex.dispose();
    }
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.pivot,
    rightLegPivot: rightLeg.pivot,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    mouthSmile,
    mouthSad,
    mouthNeutral,
    mouthOpen,
    maleParts,
    femaleParts,
    femaleBlazerGroup,
    femaleSkirtGroup,
    femaleTrousersGroup,
    femaleGlassesGroup,
    briefcase,
    watch,
    tablet,
    coffeeMug,
    winterGroup,
    vacationGroup,
    hitbox,
    materials: { coat: coatMat, shirt: shirtMat, bottom: bottomMat, accent: accentMat },
    applyConfig,
    applyExpression,
    applyWeatherOutfit,
    dispose,
  };
}
