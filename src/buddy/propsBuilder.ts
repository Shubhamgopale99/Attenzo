import * as THREE from 'three';

export interface BuddyPropsBundle {
  officeDoorGroup: THREE.Group;
  officeDoorPivot: THREE.Group;
  deskGroup: THREE.Group;
  laptopScreen: THREE.Mesh;
  paperworkGroup: THREE.Group;
  paperStacks: THREE.Group[];
  lightbulbGroup: THREE.Group;
  lightbulbMesh: THREE.Mesh;
  achievementGroup: THREE.Group;
  capeMesh: THREE.Mesh;
  speedLinesGroup: THREE.Group;
  carGroup: THREE.Group;
  carWheels: THREE.Mesh[];
  motorcycleGroup: THREE.Group;
  motoWheels: THREE.Mesh[];
  homeGroup: THREE.Group;
  homeDoorPivot: THREE.Group;
  kids: THREE.Group[];
  catGroup: THREE.Group;
  dogGroup: THREE.Group;
  dogTail: THREE.Mesh;
  trafficGroup: THREE.Group;
  trafficCars: THREE.Group[];
  vacationScene: THREE.Group;
  summerGroup: THREE.Group;
  sunMesh: THREE.Mesh;
  sweatDrops: THREE.Mesh[];
  umbrellaGroup: THREE.Group;
  rainMesh: THREE.InstancedMesh;
  rainData: { x: number; y: number; z: number; speed: number }[];
  winterScene: THREE.Group;
  snowMesh: THREE.InstancedMesh;
  snowData: { x: number; y: number; z: number; speed: number; drift: number }[];
  sadGroup: THREE.Group;
  sadTear: THREE.Mesh;
  angryGroup: THREE.Group;
  steamPuffs: THREE.Mesh[];
  confusedSprite: THREE.Sprite;
  danceNotes: THREE.Sprite[];
  dispose: () => void;
}

function createTextSprite(text: string, color: string, bgHex?: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    if (bgHex) {
      ctx.fillStyle = bgHex;
      ctx.beginPath();
      ctx.arc(64, 64, 48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = 'bold 84px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.45, 0.45, 1);
  return sprite;
}

function createLaptopScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 160);
    // Header bar
    ctx.fillStyle = '#1a73e8';
    ctx.fillRect(0, 0, 256, 22);
    // Attendance bars
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(20, 42, 60, 88);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(96, 62, 60, 68);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(172, 76, 60, 54);
    // Subtle UI lines
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 140, 212, 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMiniCar(bodyColor: number): { group: THREE.Group; wheels: THREE.Mesh[] } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.82), bodyMat);
  chassis.position.y = 0.34;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.72), bodyMat);
  cabin.position.set(-0.08, 0.7, 0);
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.26, 0.64), glassMat);
  windshield.position.set(-0.08, 0.69, 0);
  g.add(windshield);

  // Headlights & taillights
  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.16), lightMat);
  hl1.position.set(0.76, 0.38, 0.24);
  const hl2 = hl1.clone();
  hl2.position.z = -0.24;
  const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.15), tailMat);
  tl1.position.set(-0.76, 0.38, 0.24);
  const tl2 = tl1.clone();
  tl2.position.z = -0.24;
  g.add(hl1, hl2, tl1, tl2);

  const wheels: THREE.Mesh[] = [];
  const wheelPositions: [number, number, number][] = [
    [0.46, 0.18, 0.42],
    [0.46, 0.18, -0.42],
    [-0.46, 0.18, 0.42],
    [-0.46, 0.18, -0.42],
  ];
  for (const [x, y, z] of wheelPositions) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), tireMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, y, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.13, 12), rimMat);
    w.add(rim);
    g.add(w);
    wheels.push(w);
  }
  return { group: g, wheels };
}

export function buildBuddyProps(): BuddyPropsBundle {
  const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // --- 1. OFFICE DOOR (Login / Logout) ---
  const officeDoorGroup = new THREE.Group();
  officeDoorGroup.visible = false;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.25 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });

  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.2), frameMat);
  frameL.position.set(-0.62, 1.175, 0);
  const frameR = frameL.clone();
  frameR.position.x = 0.62;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.22), frameMat);
  frameTop.position.set(0, 2.35, 0);
  officeDoorGroup.add(frameL, frameR, frameTop);

  const officeDoorPivot = new THREE.Group();
  officeDoorPivot.position.set(-0.56, 0, 0);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.28, 0.08), doorWoodMat);
  doorPanel.position.set(0.56, 1.14, 0);
  const doorWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.62, 0.095),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.6 }),
  );
  doorWindow.position.set(0.56, 1.62, 0);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), brassMat);
  doorKnob.position.set(0.96, 1.05, 0.08);
  officeDoorPivot.add(doorPanel, doorWindow, doorKnob);
  officeDoorGroup.add(officeDoorPivot);

  // --- 2. DESK, CHAIR & GLOWING LAPTOP (Work) ---
  const deskGroup = new THREE.Group();
  deskGroup.visible = false;
  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58, metalness: 0.05 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });

  const desktop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.78), deskWoodMat);
  desktop.position.set(0, 0.88, 0);
  deskGroup.add(desktop);

  const deskLegPos: [number, number, number][] = [
    [-0.66, 0.44, -0.32],
    [0.66, 0.44, -0.32],
    [-0.66, 0.44, 0.32],
    [0.66, 0.44, 0.32],
  ];
  for (const [lx, ly, lz] of deskLegPos) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), legMat);
    leg.position.set(lx, ly, lz);
    deskGroup.add(leg);
  }

  // Laptop
  const lapBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.03, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.75 }),
  );
  lapBase.position.set(0, 0.94, 0.06);
  deskGroup.add(lapBase);

  const lapLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.34, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.75 }),
  );
  lapLid.position.set(0, 1.11, -0.11);
  lapLid.rotation.x = -0.18;
  deskGroup.add(lapLid);

  const screenTex = trackTex(createLaptopScreenTexture());
  const laptopScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.28),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: 0x1e40af,
      emissiveMap: screenTex,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    }),
  );
  laptopScreen.position.set(0, 1.11, -0.092);
  laptopScreen.rotation.x = -0.18;
  deskGroup.add(laptopScreen);

  // Desk chair (behind character)
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.48), chairMat);
  chairSeat.position.set(0, 0.48, -0.58);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.07), chairMat);
  chairBack.position.set(0, 0.8, -0.8);
  const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 10), legMat);
  chairStem.position.set(0, 0.24, -0.58);
  deskGroup.add(chairSeat, chairBack, chairStem);

  // --- 3. OVERLOADED PAPERWORK STACKS ---
  const paperworkGroup = new THREE.Group();
  paperworkGroup.visible = false;
  const paperStacks: THREE.Group[] = [];
  const folderColors = [0xfef3c7, 0xdbeafe, 0xfee2e2, 0xdcfce7, 0xf3e8ff, 0xffffff];
  const stackOffsets: [number, number][] = [
    [-0.78, 0.12],
    [0.78, 0.08],
    [-0.52, -0.45],
    [0.54, -0.42],
  ];
  for (let s = 0; s < stackOffsets.length; s++) {
    const stack = new THREE.Group();
    stack.position.set(stackOffsets[s][0], 0, stackOffsets[s][1]);
    const layers = 7 + (s % 3) * 2;
    for (let i = 0; i < layers; i++) {
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.08, 0.32),
        new THREE.MeshStandardMaterial({
          color: folderColors[(i + s) % folderColors.length],
          roughness: 0.82,
        }),
      );
      sheet.position.set((Math.sin(i * 1.7 + s) * 0.03), 0.05 + i * 0.095, Math.cos(i * 1.3) * 0.025);
      sheet.rotation.y = Math.sin(i * 2.1 + s) * 0.18;
      stack.add(sheet);
    }
    paperworkGroup.add(stack);
    paperStacks.push(stack);
  }

  // --- 4. CREATIVE LIGHTBULB ---
  const lightbulbGroup = new THREE.Group();
  lightbulbGroup.visible = false;
  lightbulbGroup.position.set(0, 2.38, 0.05);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.05,
  });
  const lightbulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), bulbMat);
  lightbulbMesh.position.y = 0.14;
  const bulbBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.85 }),
  );
  bulbBase.position.y = -0.04;
  lightbulbGroup.add(lightbulbMesh, bulbBase);
  // Radiating rays
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), bulbMat);
    ray.position.set(Math.cos(angle) * 0.31, 0.14 + Math.sin(angle) * 0.31, 0);
    ray.rotation.z = angle - Math.PI / 2;
    lightbulbGroup.add(ray);
  }

  // --- 5. ACHIEVEMENT (Cape + Trophy + Speed Lines) ---
  const achievementGroup = new THREE.Group();
  achievementGroup.visible = false;
  const capeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.9, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, side: THREE.DoubleSide }),
  );
  capeMesh.position.set(0, 0.92, -0.26);
  capeMesh.rotation.x = 0.45;
  achievementGroup.add(capeMesh);

  // Golden Trophy floating beside right hand
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(0.62, 1.48, 0.25);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.06, 0.22, 16), brassMat);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), brassMat);
  stem.position.y = -0.15;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), legMat);
  base.position.y = -0.23;
  trophyGroup.add(cup, stem, base);
  achievementGroup.add(trophyGroup);

  const speedLinesGroup = new THREE.Group();
  const speedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.6 + (i % 3) * 0.25, 0.03, 0.03), speedMat);
    line.position.set(-0.9 - (i % 2) * 0.35, 0.35 + i * 0.28, -0.15);
    speedLinesGroup.add(line);
  }
  achievementGroup.add(speedLinesGroup);

  // --- 6. COMMUTE VEHICLES (Car & Motorcycle) ---
  const mainCar = makeMiniCar(0x1a73e8);
  const carGroup = mainCar.group;
  carGroup.visible = false;
  const carWheels = mainCar.wheels;

  const motorcycleGroup = new THREE.Group();
  motorcycleGroup.visible = false;
  const motoMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 });

  const motoBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.28), motoMat);
  motoBody.position.y = 0.45;
  const motoTank = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 6, 10), motoMat);
  motoTank.rotation.z = Math.PI / 2;
  motoTank.position.set(0.16, 0.62, 0);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 10), chromeMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.46, 0.78, 0);
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1 }),
  );
  headlight.position.set(0.58, 0.6, 0);

  const motoWheels: THREE.Mesh[] = [];
  for (const x of [-0.52, 0.52]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 20), tireMat);
    w.position.set(x, 0.28, 0);
    motorcycleGroup.add(w);
    motoWheels.push(w);
  }
  motorcycleGroup.add(motoBody, motoTank, handlebar, headlight);

  // --- 7. COZY HOME SCENE (House, Kids, Cat, Dog) ---
  const homeGroup = new THREE.Group();
  homeGroup.visible = false;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 });

  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 0.08, 28), grassMat);
  lawn.position.y = -0.02;
  homeGroup.add(lawn);

  const houseWall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.75, 1.1), wallMat);
  houseWall.position.set(0, 0.88, -1.05);
  homeGroup.add(houseWall);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1.0, 0.65);
  roof.position.set(0, 2.2, -1.05);
  homeGroup.add(roof);

  // Warm windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.65 });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), winMat);
  winL.position.set(-0.72, 1.08, -0.49);
  const winR = winL.clone();
  winR.position.x = 0.72;
  homeGroup.add(winL, winR);

  // Swinging front door
  const homeDoorPivot = new THREE.Group();
  homeDoorPivot.position.set(-0.34, 0, -0.48);
  const hDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.25, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),
  );
  hDoor.position.set(0.34, 0.625, 0);
  homeDoorPivot.add(hDoor);
  homeGroup.add(homeDoorPivot);

  // 2 Joyful Kids
  const makeKid = (shirtColor: number, x: number, z: number): THREE.Group => {
    const k = new THREE.Group();
    k.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.28, 6, 10),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 }),
    );
    body.position.y = 0.36;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 }),
    );
    head.position.y = 0.72;
    k.add(body, head);
    return k;
  };
  const kid1 = makeKid(0x0ea5e9, -0.95, 0.28);
  const kid2 = makeKid(0xf43f5e, 0.95, 0.22);
  homeGroup.add(kid1, kid2);
  const kids = [kid1, kid2];

  // Playful Cat
  const catGroup = new THREE.Group();
  catGroup.position.set(-0.55, 0, 0.85);
  const catMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 });
  const catBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 10), catMat);
  catBody.rotation.z = Math.PI / 2;
  catBody.position.y = 0.16;
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), catMat);
  catHead.position.set(0.18, 0.26, 0);
  const earGeo = new THREE.ConeGeometry(0.035, 0.08, 4);
  const catEarL = new THREE.Mesh(earGeo, catMat);
  catEarL.position.set(0.18, 0.36, -0.055);
  const catEarR = catEarL.clone();
  catEarR.position.z = 0.055;
  catGroup.add(catBody, catHead, catEarL, catEarR);
  homeGroup.add(catGroup);

  // Wagging Dog
  const dogGroup = new THREE.Group();
  dogGroup.position.set(0.62, 0, 0.9);
  const dogMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  const dogBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), dogMat);
  dogBody.rotation.z = Math.PI / 2;
  dogBody.position.y = 0.22;
  const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), dogMat);
  dogHead.position.set(-0.2, 0.36, 0);
  const dogTail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 8), dogMat);
  dogTail.position.set(0.24, 0.34, 0);
  dogTail.rotation.z = -0.5;
  dogGroup.add(dogBody, dogHead, dogTail);
  homeGroup.add(dogGroup);

  // --- 8. LATE / TRAFFIC JAM ---
  const trafficGroup = new THREE.Group();
  trafficGroup.visible = false;
  const tCar1 = makeMiniCar(0xef4444).group;
  tCar1.scale.setScalar(0.68);
  tCar1.position.set(-1.35, 0, -0.35);
  const tCar2 = makeMiniCar(0xfacc15).group;
  tCar2.scale.setScalar(0.68);
  tCar2.position.set(1.35, 0, -0.15);
  tCar2.rotation.y = Math.PI;
  trafficGroup.add(tCar1, tCar2);
  const trafficCars = [tCar1, tCar2];

  // --- 9. VACATION (On Leave) ---
  const vacationScene = new THREE.Group();
  vacationScene.visible = false;
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.85, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.92 }),
  );
  sand.position.y = -0.02;
  vacationScene.add(sand);

  // Lounge chair
  const lounge = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.14, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.72 }),
  );
  lounge.position.set(-0.78, 0.2, 0.1);
  lounge.rotation.y = 0.28;
  vacationScene.add(lounge);

  // Palm tree
  const palmGroup = new THREE.Group();
  palmGroup.position.set(1.05, 0, -0.35);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 1.7, 10),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }),
  );
  trunk.position.y = 0.85;
  trunk.rotation.z = 0.12;
  palmGroup.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.22), leafMat);
    const a = (i / 5) * Math.PI * 2;
    frond.position.set(-0.1 + Math.cos(a) * 0.4, 1.65, Math.sin(a) * 0.4);
    frond.rotation.y = -a;
    frond.rotation.z = -0.35;
    palmGroup.add(frond);
  }
  vacationScene.add(palmGroup);

  // Tropical drink
  const coconut = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }),
  );
  coconut.position.set(-0.42, 0.44, 0.48);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e }),
  );
  straw.position.set(-0.38, 0.56, 0.48);
  straw.rotation.z = -0.35;
  vacationScene.add(coconut, straw);

  // --- 10. SUMMER (Glowing Sun + Sweat Drops) ---
  const summerGroup = new THREE.Group();
  summerGroup.visible = false;
  const sunMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 18), sunMat);
  sunMesh.position.set(1.35, 2.55, -0.4);
  summerGroup.add(sunMesh);

  const sweatMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.2 });
  const sweatDrops: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), sweatMat);
    drop.position.set(-0.22 - i * 0.05, 1.85 - i * 0.12, 0.2);
    summerGroup.add(drop);
    sweatDrops.push(drop);
  }

  // --- 11. RAINY (Umbrella + Rain InstancedMesh) ---
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.visible = false;
  umbrellaGroup.position.set(0.32, 1.38, 0.1);
  const umbPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 }),
  );
  umbPole.position.y = 0.4;
  const umbCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color: 0x1a73e8, roughness: 0.35, side: THREE.DoubleSide }),
  );
  umbCanopy.position.y = 0.88;
  umbrellaGroup.add(umbPole, umbCanopy);

  const rainCount = 90;
  const rainGeo = new THREE.BoxGeometry(0.018, 0.24, 0.018);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.68 });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.visible = false;
  const rainData: { x: number; y: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    rainData.push({
      x: (Math.random() - 0.5) * 4.2,
      y: Math.random() * 4.0,
      z: (Math.random() - 0.5) * 2.4,
      speed: 4.5 + Math.random() * 2.5,
    });
  }

  // --- 12. WINTER (Frosty Patch + Snow InstancedMesh) ---
  const winterScene = new THREE.Group();
  winterScene.visible = false;
  const frostPatch = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.2, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4, metalness: 0.08 }),
  );
  frostPatch.position.y = 0.0;
  winterScene.add(frostPatch);

  const snowCount = 55;
  const snowGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const snowMesh = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
  snowMesh.visible = false;
  const snowData: { x: number; y: number; z: number; speed: number; drift: number }[] = [];
  for (let i = 0; i < snowCount; i++) {
    snowData.push({
      x: (Math.random() - 0.5) * 4.0,
      y: Math.random() * 3.8,
      z: (Math.random() - 0.5) * 2.2,
      speed: 0.8 + Math.random() * 0.7,
      drift: Math.random() * Math.PI * 2,
    });
  }

  // --- 13. EMOTE VFX ---
  // Sad raincloud + teardrop
  const sadGroup = new THREE.Group();
  sadGroup.visible = false;
  sadGroup.position.set(0, 2.55, 0);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), cloudMat);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), cloudMat);
  c2.position.set(-0.22, -0.04, 0);
  const c3 = c2.clone();
  c3.position.x = 0.22;
  sadGroup.add(c1, c2, c3);
  const sadTear = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  sadTear.position.set(-0.08, -0.4, 0.22);
  sadGroup.add(sadTear);

  // Angry steam puffs
  const angryGroup = new THREE.Group();
  angryGroup.visible = false;
  angryGroup.position.set(0, 2.05, 0);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfef2f2, transparent: true, opacity: 0.8 });
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), steamMat);
    puff.position.set((i % 2 === 0 ? -1 : 1) * 0.4, 0.1 + i * 0.08, 0);
    angryGroup.add(puff);
    steamPuffs.push(puff);
  }

  // Confused '?' sprite
  const confusedSprite = createTextSprite('?', '#d97706', '#fef3c7');
  confusedSprite.visible = false;
  confusedSprite.position.set(0.32, 2.28, 0.15);

  // Dancing music notes
  const danceNotes = [
    createTextSprite('♪', '#1a73e8'),
    createTextSprite('♫', '#16a34a'),
    createTextSprite('♪', '#d97706'),
  ];
  for (const n of danceNotes) {
    n.visible = false;
    n.scale.set(0.38, 0.38, 1);
  }

  const dispose = () => {
    const groups = [
      officeDoorGroup,
      deskGroup,
      paperworkGroup,
      lightbulbGroup,
      achievementGroup,
      carGroup,
      motorcycleGroup,
      homeGroup,
      trafficGroup,
      vacationScene,
      summerGroup,
      umbrellaGroup,
      winterScene,
      sadGroup,
      angryGroup,
    ];
    for (const g of groups) {
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m.dispose();
        }
      });
    }
    rainMesh.geometry.dispose();
    (rainMesh.material as THREE.Material).dispose();
    snowMesh.geometry.dispose();
    (snowMesh.material as THREE.Material).dispose();

    const sprites = [confusedSprite, ...danceNotes];
    for (const sp of sprites) {
      const m = sp.material as THREE.SpriteMaterial;
      m.map?.dispose();
      m.dispose();
    }
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    officeDoorGroup,
    officeDoorPivot,
    deskGroup,
    laptopScreen,
    paperworkGroup,
    paperStacks,
    lightbulbGroup,
    lightbulbMesh,
    achievementGroup,
    capeMesh,
    speedLinesGroup,
    carGroup,
    carWheels,
    motorcycleGroup,
    motoWheels,
    homeGroup,
    homeDoorPivot,
    kids,
    catGroup,
    dogGroup,
    dogTail,
    trafficGroup,
    trafficCars,
    vacationScene,
    summerGroup,
    sunMesh,
    sweatDrops,
    umbrellaGroup,
    rainMesh,
    rainData,
    winterScene,
    snowMesh,
    snowData,
    sadGroup,
    sadTear,
    angryGroup,
    steamPuffs,
    confusedSprite,
    danceNotes,
    dispose,
  };
}
