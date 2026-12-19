import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildBuddyRig, type BuddyRig } from './characterBuilder';
import { buildBuddyProps, type BuddyPropsBundle } from './propsBuilder';
import type {
  BuddyConfig,
  BuddyExpression,
  BuddyLifecycleScene,
  WeatherMode,
} from './types';

interface CorpBuddyOverlayProps {
  config: BuddyConfig;
  userName: string;
  activeScene: BuddyLifecycleScene;
  sceneNonce: number;
  activeExpression: BuddyExpression;
  expressionNonce: number;
  effectiveWeather: WeatherMode;
  statusBubbleHint?: string;
  onSceneComplete?: (next: BuddyLifecycleScene) => void;
}

interface SpeechBubbleState {
  text: string;
  x: number;
  y: number;
  visible: boolean;
}

const SOFTWARE_GL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return SOFTWARE_GL_RE.test(renderer);
  } catch {
    return false;
  }
}

export function CorpBuddyOverlay({
  config,
  userName,
  activeScene,
  sceneNonce,
  activeExpression,
  expressionNonce,
  effectiveWeather,
  statusBubbleHint,
  onSceneComplete,
}: CorpBuddyOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Refs synced from React props so the render loop never tears down
  const configRef = useRef(config);
  const userNameRef = useRef(userName);
  const sceneRef = useRef<BuddyLifecycleScene>(activeScene);
  const sceneTimerRef = useRef(0);
  const exprRef = useRef<BuddyExpression>(activeExpression);
  const weatherRef = useRef<WeatherMode>(effectiveWeather);
  const bubbleHintRef = useRef<string>(statusBubbleHint || '');
  const onSceneCompleteRef = useRef(onSceneComplete);
  const rigRef = useRef<BuddyRig | null>(null);
  const lastSceneNonceRef = useRef(sceneNonce);
  const lastExprNonceRef = useRef(expressionNonce);

  const [bubble, setBubble] = useState<SpeechBubbleState>({
    text: '',
    x: 0,
    y: 0,
    visible: false,
  });

  // Keep refs updated
  useEffect(() => {
    configRef.current = config;
    rigRef.current?.applyConfig(config);
  }, [config]);

  useEffect(() => {
    userNameRef.current = userName;
  }, [userName]);

  useEffect(() => {
    bubbleHintRef.current = statusBubbleHint || '';
  }, [statusBubbleHint]);

  useEffect(() => {
    onSceneCompleteRef.current = onSceneComplete;
  }, [onSceneComplete]);

  useEffect(() => {
    weatherRef.current = effectiveWeather;
    rigRef.current?.applyWeatherOutfit(effectiveWeather);
  }, [effectiveWeather]);

  useEffect(() => {
    if (sceneRef.current !== activeScene || lastSceneNonceRef.current !== sceneNonce) {
      sceneRef.current = activeScene;
      sceneTimerRef.current = 0;
      lastSceneNonceRef.current = sceneNonce;
    }
  }, [activeScene, sceneNonce]);

  useEffect(() => {
    if (exprRef.current !== activeExpression || lastExprNonceRef.current !== expressionNonce) {
      exprRef.current = activeExpression;
      lastExprNonceRef.current = expressionNonce;
      rigRef.current?.applyExpression(activeExpression);
    }
  }, [activeExpression, expressionNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Perspective camera sized so ~8 world units vertically fits the viewport comfortably
    const camera = new THREE.PerspectiveCamera(34, width / Math.max(height, 1), 0.1, 80);
    camera.position.set(0, 3.2, 16.5);
    camera.lookAt(0, 2.5, 0);

    // Renderer with graceful software GL fallback detection
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('webgl2') || tempCanvas.getContext('webgl');
    const isSoftwareGl = tempCtx ? detectSoftwareGl(tempCtx) : true;
    tempCanvas.width = 1;
    tempCanvas.height = 1;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // PBR Environment lighting via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    // 3-point warm key + cool fill + rim light
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(6, 11, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.15);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // Character rig + Props bundle
    const rig = buildBuddyRig(configRef.current);
    rigRef.current = rig;
    rig.applyExpression(exprRef.current);
    rig.applyWeatherOutfit(weatherRef.current);
    scene.add(rig.root);

    const props: BuddyPropsBundle = buildBuddyProps();
    const stageGroup = new THREE.Group();
    stageGroup.add(
      props.officeDoorGroup,
      props.deskGroup,
      props.paperworkGroup,
      props.carGroup,
      props.motorcycleGroup,
      props.homeGroup,
      props.trafficGroup,
      props.vacationScene,
      props.summerGroup,
      props.winterScene,
    );
    scene.add(stageGroup);

    // Attach head/body-relative props directly to rig (calibrated to realistic adult height ~2.1u)
    props.lightbulbGroup.position.set(0, 2.34, 0.04);
    props.umbrellaGroup.position.set(0.26, 1.38, 0.1);
    props.sadGroup.position.set(0, 2.52, 0);
    props.angryGroup.position.set(0, 2.08, 0);
    props.confusedSprite.position.set(0.26, 2.26, 0.15);

    rig.bodyPivot.add(props.lightbulbGroup);
    rig.bodyPivot.add(props.achievementGroup);
    rig.bodyPivot.add(props.umbrellaGroup);
    rig.bodyPivot.add(props.sadGroup);
    rig.bodyPivot.add(props.angryGroup);
    rig.bodyPivot.add(props.confusedSprite);
    for (const n of props.danceNotes) {
      rig.bodyPivot.add(n);
    }

    // Weather particles in world space centered around stage
    scene.add(props.rainMesh);
    scene.add(props.snowMesh);

    // Soft ground contact shadow disc
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.65),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.02;
    scene.add(contactShadow);

    // --- Pre-allocated math objects for render loop ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const dummy = new THREE.Object3D();

    // Helper: compute world viewport bounds at z = 0 (mobile-safe bottom clearance)
    const getWorldBounds = () => {
      const isNarrow = window.innerWidth < 640;
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * camera.position.z;
      const visibleWidth = visibleHeight * camera.aspect;
      rig.root.scale.setScalar(isNarrow ? 0.68 : 1.0);
      // Offset camera target height = 2.5; raise floor slightly on mobile above bottom tab bar
      const bottomY = 2.5 - visibleHeight / 2 + (isNarrow ? 1.2 : 0.35);
      const topY = 2.5 + visibleHeight / 2 - 2.1;
      const halfW = visibleWidth / 2 - (isNarrow ? 0.55 : 0.9);
      return { bottomY, topY, halfW, visibleWidth, visibleHeight };
    };

    const screenYToWorldY = (clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcY = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * camera.position.z;
      return 2.5 + (ndcY * visibleHeight) / 2;
    };

    // Physics state — anchored in the bottom-right corner by default
    const boundsInit = getWorldBounds();
    const getBottomRightX = (b: { halfW: number }) => Math.max(0, b.halfW - 0.65);
    const defaultStartX = getBottomRightX(boundsInit);
    const phys = {
      x: defaultStartX,
      y: boundsInit.bottomY,
      vx: 0,
      vy: 0,
      facing: -1, // 1 right, -1 left (facing slightly inward toward dashboard)
      dragging: false,
      dragOffsetX: 0,
      dragOffsetY: 0,
      lastDragX: 0,
      lastDragY: 0,
      grounded: true,
      climbingSide: 0 as -1 | 0 | 1,
      roamTargetX: defaultStartX,
      roamPauseTimer: 3.5,
      idleQuirkTimer: 3.5,
      idleQuirkActive: 0, // 0 none, 1..3 gender quirks
      idleQuirkLeft: 0,
      squashX: 1,
      squashY: 1,
      walkPhase: 0,
    };

    const lastBubbleRef = { text: '', x: -999, y: -999, visible: false };
    const setBubbleState = (text: string, visible: boolean) => {
      if (!visible || !text) {
        if (lastBubbleRef.visible) {
          lastBubbleRef.visible = false;
          lastBubbleRef.text = '';
          setBubble({ text: '', x: 0, y: 0, visible: false });
        }
        return;
      }
      projVec.set(phys.x, phys.y + 2.45, 0);
      projVec.project(camera);
      const sx = Math.round(Math.max(120, Math.min(window.innerWidth - 120, (projVec.x * 0.5 + 0.5) * window.innerWidth)));
      const sy = Math.round(Math.max(82, (-projVec.y * 0.5 + 0.5) * window.innerHeight));
      if (
        lastBubbleRef.visible !== true ||
        lastBubbleRef.text !== text ||
        Math.abs(lastBubbleRef.x - sx) > 2 ||
        Math.abs(lastBubbleRef.y - sy) > 2
      ) {
        lastBubbleRef.visible = true;
        lastBubbleRef.text = text;
        lastBubbleRef.x = sx;
        lastBubbleRef.y = sy;
        setBubble({ text, x: sx, y: sy, visible: true });
      }
    };

    // Raycast drag-and-drop listeners (window-level so canvas stays pointer-events: none)
    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!configRef.current.enabled) return;
      updatePointerNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(rig.hitbox, false);
      if (hits.length > 0) {
        e.preventDefault();
        phys.dragging = true;
        phys.climbingSide = 0;
        phys.grounded = false;
        phys.vx = 0;
        phys.vy = 0;
        if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
          phys.dragOffsetX = phys.x - hitPoint.x;
          phys.dragOffsetY = phys.y - hitPoint.y;
          phys.lastDragX = phys.x;
          phys.lastDragY = phys.y;
        }
        document.body.style.cursor = 'grabbing';
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!phys.dragging) return;
      updatePointerNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        const b = getWorldBounds();
        const nx = THREE.MathUtils.clamp(hitPoint.x + phys.dragOffsetX, -b.halfW, b.halfW);
        const ny = THREE.MathUtils.clamp(hitPoint.y + phys.dragOffsetY, b.bottomY, b.topY);
        phys.vx = (nx - phys.lastDragX) * 28;
        phys.vy = (ny - phys.lastDragY) * 28;
        phys.lastDragX = nx;
        phys.lastDragY = ny;
        phys.x = nx;
        phys.y = ny;
      }
    };

    const handlePointerUp = () => {
      if (!phys.dragging) return;
      phys.dragging = false;
      document.body.style.cursor = '';
      phys.vx = THREE.MathUtils.clamp(phys.vx, -8, 8);
      phys.vy = THREE.MathUtils.clamp(phys.vy, -4, 7);
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const b = getWorldBounds();
      phys.x = THREE.MathUtils.clamp(phys.x, -b.halfW, b.halfW);
      if (phys.grounded) phys.y = b.bottomY;
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: false });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('resize', handleResize);

    // Render loop state
    let disposed = false;
    let rafId = 0;
    let softwareTimer = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    // Schedule helper honoring software WebGL pacing rules
    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext();
        const finishFence = () => {
          if (disposed) return;
          gl.finish();
          softwareTimer = window.setTimeout(() => {
            if (!disposed) rafId = window.requestAnimationFrame(cb);
          }, 80);
        };
        finishFence();
      } else {
        rafId = window.requestAnimationFrame(cb);
      }
    };

    const hideAllStageProps = () => {
      props.officeDoorGroup.visible = false;
      props.deskGroup.visible = false;
      props.paperworkGroup.visible = false;
      props.lightbulbGroup.visible = false;
      props.achievementGroup.visible = false;
      props.carGroup.visible = false;
      props.motorcycleGroup.visible = false;
      props.homeGroup.visible = false;
      props.trafficGroup.visible = false;
      props.vacationScene.visible = false;
      props.summerGroup.visible = false;
      props.umbrellaGroup.visible = false;
      props.rainMesh.visible = false;
      props.winterScene.visible = false;
      props.snowMesh.visible = false;
      props.sadGroup.visible = false;
      props.angryGroup.visible = false;
      props.confusedSprite.visible = false;
      for (const n of props.danceNotes) n.visible = false;
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      sceneTimerRef.current += dt;

      const enabled = configRef.current.enabled;
      rig.root.visible = enabled;
      stageGroup.visible = enabled;
      contactShadow.visible = enabled;
      props.rainMesh.visible = false;
      props.snowMesh.visible = false;

      if (!enabled) {
        setBubbleState('', false);
        renderer.render(scene, camera);
        scheduleNext(tick);
        return;
      }

      const b = getWorldBounds();
      const mode = sceneRef.current;
      const expr = exprRef.current;
      const weather = weatherRef.current;
      const st = sceneTimerRef.current;
      const isMale = configRef.current.gender === 'male';

      hideAllStageProps();

      // Default pose resets
      let targetBodyRotY = phys.facing > 0 ? 0.35 : -0.35;
      let targetBodyRotZ = 0;
      let targetHeadRotX = 0;
      let targetHeadRotY = 0;
      let targetHeadRotZ = 0;
      let lArmX = 0;
      let rArmX = 0;
      let lArmZ = -0.14;
      let rArmZ = 0.14;
      let lForeX = -0.15;
      let rForeX = -0.15;
      let lLegX = 0;
      let rLegX = 0;
      let bobY = Math.sin(elapsed * 2.4) * 0.03;
      let seatOffsetY = 0;
      let bubbleText = '';
      let bubbleShow = false;

      // Reset gender accessories visibility cleanly
      rig.tablet.visible = false;
      rig.coffeeMug.visible = false;
      rig.briefcase.visible = isMale && mode !== 'work' && mode !== 'creative';

      // --- WORKDAY LIFECYCLE STATE MACHINE ---
      if (phys.dragging) {
        // Kicking legs playfully while picked up!
        lLegX = Math.sin(elapsed * 18) * 0.55;
        rLegX = -Math.sin(elapsed * 18) * 0.55;
        lArmZ = -0.9;
        rArmZ = 0.9;
        targetBodyRotZ = THREE.MathUtils.clamp(-phys.vx * 0.04, -0.32, 0.32);
        targetBodyRotY = 0;
        bobY = 0;
        bubbleText = `Whoa! Put me down!`;
        bubbleShow = true;
      } else if (mode === 'login') {
        // Office door swings open -> walk in -> wave -> sit at desk (bottom-right)
        const stageRightX = getBottomRightX(b);
        props.officeDoorGroup.visible = true;
        props.officeDoorGroup.position.set(stageRightX - 1.35, b.bottomY, -0.5);
        props.officeDoorPivot.rotation.y =
          st < 3.6 ? -THREE.MathUtils.smoothstep(st, 0.1, 0.9) * 1.45 : -Math.max(0, 1 - (st - 3.6)) * 1.45;

        if (st < 1.8) {
          const t = THREE.MathUtils.clamp((st - 0.3) / 1.5, 0, 1);
          phys.x = THREE.MathUtils.lerp(stageRightX - 1.45, stageRightX, t);
          phys.y = b.bottomY;
          phys.facing = -1;
          targetBodyRotY = 0.25;
          phys.walkPhase += dt * 10;
          lLegX = Math.sin(phys.walkPhase) * 0.55;
          rLegX = -lLegX;
          lArmX = -lLegX * 0.5;
          rArmX = lLegX * 0.5;
        } else if (st < 5.0) {
          phys.x = stageRightX;
          phys.y = b.bottomY;
          targetBodyRotY = -0.18;
          rArmZ = 2.45 + Math.sin(elapsed * 12) * 0.35;
          rForeX = -0.3;
          bobY = Math.abs(Math.sin(elapsed * 6)) * 0.08;
          bubbleText = `Hi ${userNameRef.current}! Ready for a great day!`;
          bubbleShow = true;
        } else {
          // Sit down at work desk automatically
          sceneRef.current = 'work';
          sceneTimerRef.current = 0;
          onSceneCompleteRef.current?.('work');
        }
      } else if (mode === 'work') {
        const deskX = getBottomRightX(b);
        phys.x = THREE.MathUtils.lerp(phys.x, deskX, dt * 4);
        phys.y = b.bottomY;
        phys.grounded = true;
        props.deskGroup.visible = true;
        props.deskGroup.position.set(deskX, b.bottomY, 0.25);
        targetBodyRotY = -0.15;
        seatOffsetY = -0.18;
        lLegX = -1.25;
        rLegX = -1.25;
        lArmX = -1.05 + Math.sin(elapsed * 18) * 0.08;
        rArmX = -1.05 + Math.cos(elapsed * 21) * 0.08;
        lForeX = -0.45;
        rForeX = -0.45;
        targetHeadRotX = 0.14;
        bobY = Math.sin(elapsed * 5) * 0.015;
        // Laptop screen subtle pulse
        const lMat = props.laptopScreen.material as THREE.MeshStandardMaterial;
        lMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 6) * 0.18;
      } else if (mode === 'overloaded') {
        phys.y = b.bottomY;
        phys.grounded = true;
        props.paperworkGroup.visible = true;
        props.paperworkGroup.position.set(phys.x, b.bottomY, 0);
        props.paperStacks.forEach((stack, i) => {
          stack.rotation.z = Math.sin(elapsed * (3.2 + i * 0.4) + i) * 0.08;
          stack.rotation.x = Math.cos(elapsed * 2.5 + i) * 0.05;
        });
        targetBodyRotY = Math.sin(elapsed * 3) * 0.35;
        lArmX = -0.9 + Math.sin(elapsed * 14) * 0.4;
        rArmX = -0.9 + Math.cos(elapsed * 14) * 0.4;
        targetHeadRotY = Math.sin(elapsed * 6) * 0.32;
        bobY = Math.abs(Math.sin(elapsed * 10)) * 0.04;
        bubbleText = 'So many files today!';
        bubbleShow = true;
      } else if (mode === 'creative') {
        phys.y = b.bottomY;
        phys.grounded = true;
        props.lightbulbGroup.visible = true;
        const popScale = Math.min(1, st * 3.5);
        props.lightbulbGroup.scale.setScalar(popScale * (0.95 + Math.sin(elapsed * 6) * 0.08));
        props.lightbulbGroup.position.y = 2.38 + Math.sin(elapsed * 3.5) * 0.08;
        // Hand on chin
        rArmX = -1.25;
        rForeX = -1.05;
        rArmZ = 0.35;
        targetHeadRotZ = 0.14;
        targetHeadRotY = Math.sin(elapsed * 1.4) * 0.2;
        // Slow pacing
        phys.x += Math.sin(elapsed * 1.2) * dt * 0.7;
        targetBodyRotY = Math.cos(elapsed * 1.2) * 0.35;
        phys.walkPhase += dt * 4;
        lLegX = Math.sin(phys.walkPhase) * 0.2;
        rLegX = -lLegX;
        bubbleText = 'Aha! Great idea!';
        bubbleShow = true;
      } else if (mode === 'greeting') {
        phys.y = b.bottomY;
        phys.grounded = true;
        targetBodyRotY = 0;
        // Standing playfully on one leg!
        rLegX = -0.68;
        targetBodyRotZ = 0.08;
        rArmZ = 2.55 + Math.sin(elapsed * 14) * 0.32;
        lArmZ = -0.85;
        bobY = Math.abs(Math.sin(elapsed * 4.5)) * 0.09;
        bubbleText = `Hey ${userNameRef.current}!`;
        bubbleShow = true;
      } else if (mode === 'achievement') {
        phys.y = b.bottomY;
        phys.grounded = true;
        props.achievementGroup.visible = true;
        props.capeMesh.rotation.x = 0.65 + Math.sin(elapsed * 16) * 0.18;
        props.speedLinesGroup.position.x = -((elapsed * 6) % 0.8);
        phys.x += phys.facing * dt * 4.8;
        if (phys.x > b.halfW - 0.5) phys.facing = -1;
        if (phys.x < -b.halfW + 0.5) phys.facing = 1;
        targetBodyRotY = phys.facing > 0 ? 1.2 : -1.2;
        targetBodyRotZ = -0.18;
        phys.walkPhase += dt * 18;
        lLegX = Math.sin(phys.walkPhase) * 0.85;
        rLegX = -lLegX;
        rArmX = -1.6;
        lArmX = lLegX * 0.7;
        bobY = Math.abs(Math.sin(phys.walkPhase)) * 0.18;
        bubbleText = 'Goal crushed!';
        bubbleShow = true;
      } else if (mode === 'logout') {
        // Logout -> commute in Car or Motorcycle -> cozy Home scene with kids, cat & dog!
        if (st < 1.8) {
          props.officeDoorGroup.visible = true;
          props.officeDoorGroup.position.set(b.halfW * 0.45, b.bottomY, -0.4);
          props.officeDoorPivot.rotation.y = -THREE.MathUtils.smoothstep(st, 0.2, 0.9) * 1.4;
          phys.x = THREE.MathUtils.lerp(b.halfW * 0.45, b.halfW * 0.05, st / 1.8);
          phys.y = b.bottomY;
          targetBodyRotY = -0.6;
          phys.walkPhase += dt * 10;
          lLegX = Math.sin(phys.walkPhase) * 0.5;
          rLegX = -lLegX;
          bubbleText = 'Packing up for the day!';
          bubbleShow = true;
        } else if (st < 5.0) {
          const driveT = (st - 1.8) / 3.2;
          const vx = THREE.MathUtils.lerp(b.halfW * 0.1, -b.halfW * 1.15, driveT);
          phys.x = vx;
          phys.y = b.bottomY + 0.22;
          targetBodyRotY = -Math.PI / 2;
          const useCar = configRef.current.vehicle === 'car';
          props.carGroup.visible = useCar;
          props.motorcycleGroup.visible = !useCar;
          if (useCar) {
            props.carGroup.position.set(vx, b.bottomY, 0.25);
            props.carGroup.rotation.y = Math.PI;
            for (const w of props.carWheels) w.rotation.z += dt * 12;
          } else {
            props.motorcycleGroup.position.set(vx, b.bottomY, 0.25);
            props.motorcycleGroup.rotation.y = Math.PI;
            for (const w of props.motoWheels) w.rotation.z += dt * 14;
          }
          seatOffsetY = -0.15;
          lLegX = -1.1;
          rLegX = -1.1;
          bubbleText = `Heading home by ${useCar ? 'car' : 'bike'}!`;
          bubbleShow = true;
        } else {
          // Cozy Home Arrival Scene anchored at bottom-right
          const homeX = Math.max(0, getBottomRightX(b) - 0.6);
          props.homeGroup.visible = true;
          props.homeGroup.position.set(homeX, b.bottomY, -0.15);
          props.homeDoorPivot.rotation.y = -THREE.MathUtils.smoothstep(st, 5.0, 6.0) * 1.25;
          phys.x = homeX;
          phys.y = b.bottomY;
          targetBodyRotY = -0.12;
          rArmZ = 2.4 + Math.sin(elapsed * 10) * 0.25;
          // Kids bounce with joy
          props.kids.forEach((kid, idx) => {
            kid.position.y = Math.abs(Math.sin(elapsed * 6.5 + idx * 1.6)) * 0.26;
          });
          // Cat hops playfully
          props.catGroup.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.14;
          // Dog wags tail vigorously
          props.dogTail.rotation.y = Math.sin(elapsed * 16) * 0.65;
          bubbleText = 'Home sweet home!';
          bubbleShow = true;
        }
      } else {
        // --- AUTONOMOUS SHIMEJI ROAMING & PHYSICS ---
        if (!phys.grounded) {
          phys.vy -= 14.5 * dt;
          phys.x += phys.vx * dt;
          phys.y += phys.vy * dt;

          // Check landing on a real [data-buddy-card] top edge when falling down
          let landedY = b.bottomY;
          if (phys.vy <= 0) {
            const cards = document.querySelectorAll<HTMLElement>('[data-buddy-card]');
            for (let i = 0; i < cards.length; i++) {
              const rect = cards[i].getBoundingClientRect();
              if (rect.top > 90 && rect.top < window.innerHeight - 100) {
                const worldTopY = screenYToWorldY(rect.top);
                if (phys.y >= worldTopY - 0.15 && phys.y + phys.vy * dt <= worldTopY + 0.25) {
                  // Only land if horizontally over viewport region of card
                  const lx = ((rect.left / window.innerWidth) * 2 - 1) * b.halfW;
                  const rx = ((rect.right / window.innerWidth) * 2 - 1) * b.halfW;
                  if (phys.x >= lx && phys.x <= rx) {
                    landedY = Math.max(landedY, worldTopY);
                  }
                }
              }
            }
          }

          if (phys.x < -b.halfW) {
            phys.x = -b.halfW;
            phys.vx = -phys.vx * 0.5;
          }
          if (phys.x > b.halfW) {
            phys.x = b.halfW;
            phys.vx = -phys.vx * 0.5;
          }

          if (phys.y <= landedY) {
            phys.y = landedY;
            if (Math.abs(phys.vy) > 3.2) {
              // Playful squash-and-stretch bounce!
              phys.vy = -phys.vy * 0.36;
              phys.squashX = 1.24;
              phys.squashY = 0.78;
            } else {
              phys.vy = 0;
              phys.vx *= 0.2;
              phys.grounded = true;
            }
          }
        } else {
          // Grounded autonomous walking & occasional edge climb
          phys.roamPauseTimer -= dt;
          if (phys.roamPauseTimer <= 0) {
            const dx = phys.roamTargetX - phys.x;
            if (Math.abs(dx) < 0.25) {
              phys.roamPauseTimer = 3.2 + Math.random() * 2.5;
              const rightAnchor = getBottomRightX(b);
              phys.roamTargetX = rightAnchor - Math.random() * 1.05;
              // Drop back to floor if resting high
              if (phys.y > b.bottomY + 0.4) {
                phys.grounded = false;
                phys.vy = 1.5;
              }
            } else {
              phys.facing = dx > 0 ? 1 : -1;
              phys.x += phys.facing * dt * 1.55;
              targetBodyRotY = phys.facing > 0 ? 0.85 : -0.85;
              phys.walkPhase += dt * 9;
              lLegX = Math.sin(phys.walkPhase) * 0.48;
              rLegX = -lLegX;
              lArmX = -lLegX * 0.42;
              rArmX = lLegX * 0.42;
              bobY = Math.abs(Math.sin(phys.walkPhase)) * 0.06;
            }
          } else {
            // Distinct Gender Idle Behaviors!
            phys.idleQuirkTimer -= dt;
            if (phys.idleQuirkTimer <= 0) {
              phys.idleQuirkActive = 1 + Math.floor(Math.random() * 3);
              phys.idleQuirkLeft = 2.8;
              phys.idleQuirkTimer = 4.5 + Math.random() * 3.5;
            }

            if (phys.idleQuirkLeft > 0) {
              phys.idleQuirkLeft -= dt;
              if (isMale) {
                if (phys.idleQuirkActive === 1) {
                  // Adjusts tie
                  rArmX = -0.9;
                  rArmZ = 0.28;
                  rForeX = -0.95 + Math.sin(elapsed * 8) * 0.15;
                  targetHeadRotX = 0.12;
                } else if (phys.idleQuirkActive === 2) {
                  // Checks wristwatch
                  lArmX = -1.0;
                  lForeX = -1.05;
                  lArmZ = -0.2;
                  targetHeadRotX = 0.25;
                  targetHeadRotY = -0.25;
                } else {
                  // Juggles briefcase playfully
                  rArmX = -0.35 + Math.sin(elapsed * 10) * 0.45;
                  rArmZ = 0.45;
                }
              } else {
                if (phys.idleQuirkActive === 1) {
                  // Takes notes on floating tablet
                  rig.tablet.visible = true;
                  lArmX = -0.75;
                  lForeX = -0.6;
                  rArmX = -0.75 + Math.sin(elapsed * 12) * 0.08;
                  rForeX = -0.7;
                  targetHeadRotX = 0.18;
                } else if (phys.idleQuirkActive === 2) {
                  // Adjusts glasses / hair bun
                  rArmX = -1.25;
                  rForeX = -0.95 + Math.sin(elapsed * 6) * 0.12;
                  targetHeadRotZ = 0.1;
                } else {
                  // Sips from coffee mug
                  rig.coffeeMug.visible = true;
                  rArmX = -1.15;
                  rForeX = -1.05;
                  targetHeadRotX = -0.1 + Math.sin(elapsed * 3) * 0.05;
                }
              }
            }
          }
        }
      }

      // Surface subtle status/time-of-day speech hint when idle/working
      if (!bubbleShow && bubbleHintRef.current && (mode === 'work' || mode === 'idle')) {
        bubbleText = bubbleHintRef.current;
        bubbleShow = true;
      }

      // --- WEATHER & SEASON OVERLAYS ---
      if (mode !== 'logout') {
        if (weather === 'late') {
          props.trafficGroup.visible = true;
          props.trafficGroup.position.set(phys.x, b.bottomY, -0.3);
          props.trafficCars.forEach((tc, i) => {
            tc.position.y = Math.sin(elapsed * 14 + i * 2) * 0.03;
          });
          // Check watch anxiously
          lArmX = -1.05;
          lForeX = -1.0;
          targetHeadRotY = Math.sin(elapsed * 5) * 0.25;
          bubbleText = 'Stuck in traffic! Running late...';
          bubbleShow = true;
        } else if (weather === 'vacation') {
          props.vacationScene.visible = true;
          props.vacationScene.position.set(phys.x, b.bottomY, -0.15);
          rArmZ = 0.6 + Math.sin(elapsed * 2.5) * 0.2;
          targetHeadRotZ = Math.sin(elapsed * 1.8) * 0.08;
          bubbleText = 'Out of office! Vacation vibes!';
          bubbleShow = true;
        } else if (weather === 'summer') {
          props.summerGroup.visible = true;
          props.summerGroup.position.set(phys.x, b.bottomY, 0);
          props.sunMesh.rotation.y += dt * 0.8;
          props.sweatDrops.forEach((drop, i) => {
            drop.position.y = 1.9 - ((elapsed * 1.1 + i * 0.35) % 0.55);
          });
          // Fanning face with right hand
          rArmX = -1.1;
          rForeX = -0.8 + Math.sin(elapsed * 16) * 0.45;
        } else if (weather === 'rainy') {
          props.umbrellaGroup.visible = true;
          props.rainMesh.visible = true;
          for (let i = 0; i < props.rainData.length; i++) {
            const rd = props.rainData[i];
            rd.y -= rd.speed * dt;
            if (rd.y < b.bottomY - 0.5) {
              rd.y = b.bottomY + 4.4;
              rd.x = (Math.random() - 0.5) * 4.4;
            }
            dummy.position.set(phys.x + rd.x, rd.y, rd.z);
            dummy.rotation.set(0, 0, -0.12);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            props.rainMesh.setMatrixAt(i, dummy.matrix);
          }
          props.rainMesh.instanceMatrix.needsUpdate = true;
        } else if (weather === 'winter') {
          props.winterScene.visible = true;
          props.winterScene.position.set(phys.x, b.bottomY, 0);
          props.snowMesh.visible = true;
          // Gentle shiver
          phys.x += Math.sin(elapsed * 32) * 0.0025;
          for (let i = 0; i < props.snowData.length; i++) {
            const sd = props.snowData[i];
            sd.y -= sd.speed * dt;
            const driftX = Math.sin(elapsed * 1.6 + sd.drift) * 0.2;
            if (sd.y < b.bottomY - 0.2) {
              sd.y = b.bottomY + 4.0;
            }
            dummy.position.set(phys.x + sd.x + driftX, sd.y, sd.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            props.snowMesh.setMatrixAt(i, dummy.matrix);
          }
          props.snowMesh.instanceMatrix.needsUpdate = true;
        }
      }

      // --- EXPRESSIONS & EMOTES VFX ---
      if (expr === 'sad') {
        props.sadGroup.visible = true;
        props.sadTear.position.y = -0.35 - ((elapsed * 1.2) % 0.6);
        targetHeadRotX = 0.22;
        bobY -= 0.04;
      } else if (expr === 'angry') {
        props.angryGroup.visible = true;
        props.steamPuffs.forEach((p, i) => {
          p.position.y = 0.08 + ((elapsed * 1.6 + i * 0.22) % 0.55);
          p.scale.setScalar(0.6 + ((elapsed * 1.2 + i * 0.2) % 0.6));
        });
        targetBodyRotZ = Math.sin(elapsed * 28) * 0.06;
        bobY = Math.abs(Math.sin(elapsed * 16)) * 0.06;
      } else if (expr === 'confused') {
        props.confusedSprite.visible = true;
        props.confusedSprite.position.y = 2.28 + Math.sin(elapsed * 4) * 0.06;
        targetHeadRotZ = 0.24;
      } else if (expr === 'dancing') {
        props.danceNotes.forEach((n, i) => {
          n.visible = true;
          const a = elapsed * 2.5 + i * 2.1;
          n.position.set(Math.cos(a) * 0.65, 2.0 + ((elapsed * 0.9 + i * 0.35) % 0.8), 0.2);
        });
        targetBodyRotY = Math.sin(elapsed * 6) * 0.55;
        lArmZ = -1.8 + Math.sin(elapsed * 10) * 0.6;
        rArmZ = 1.8 - Math.sin(elapsed * 10) * 0.6;
        lLegX = Math.sin(elapsed * 10) * 0.42;
        rLegX = -lLegX;
        bobY = Math.abs(Math.sin(elapsed * 10)) * 0.16;
      }

      // Apply smoothed squash-and-stretch
      phys.squashX = THREE.MathUtils.lerp(phys.squashX, 1, dt * 10);
      phys.squashY = THREE.MathUtils.lerp(phys.squashY, 1, dt * 10);

      // Apply transforms to rig
      rig.root.position.set(phys.x, phys.y, 0);
      rig.bodyPivot.position.y = bobY + seatOffsetY;
      rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, targetBodyRotY, dt * 8);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, targetBodyRotZ, dt * 10);
      rig.bodyPivot.scale.set(phys.squashX, phys.squashY, phys.squashX);

      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, targetHeadRotX, dt * 10);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, targetHeadRotY, dt * 10);
      rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, targetHeadRotZ, dt * 10);

      rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, lArmX, dt * 12);
      rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, rArmX, dt * 12);
      rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, lArmZ, dt * 12);
      rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, rArmZ, dt * 12);
      rig.leftForearmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftForearmPivot.rotation.x, lForeX, dt * 12);
      rig.rightForearmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightForearmPivot.rotation.x, rForeX, dt * 12);

      rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, lLegX, dt * 14);
      rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, rLegX, dt * 14);

      // Subtle blinking
      const blinkCycle = elapsed % 4.2;
      const eyeScaleY = blinkCycle > 4.06 ? 0.12 : 1.0;
      rig.leftEye.scale.y = eyeScaleY;
      rig.rightEye.scale.y = eyeScaleY;

      // Ground contact shadow follows character height
      contactShadow.position.set(phys.x, b.bottomY + 0.02, 0);
      const heightRatio = Math.max(0.25, 1 - (phys.y - b.bottomY) * 0.22);
      contactShadow.scale.setScalar(heightRatio);

      setBubbleState(bubbleText, bubbleShow);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    scheduleNext(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(softwareTimer);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      document.body.style.cursor = '';

      rig.dispose();
      props.dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      rigRef.current = null;
    };
  }, []);

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="no-print fixed inset-0 pointer-events-none z-40"
      />
      {bubble.visible && config.enabled && (
        <div
          style={{
            left: `${bubble.x}px`,
            top: `${bubble.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="no-print fixed pointer-events-none z-[46] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F172A] text-[#111827] dark:text-[#F8FAFC] border border-[#CBD5E1] dark:border-[#334155] shadow-lg text-xs font-medium whitespace-nowrap"
        >
          {bubble.text}
        </div>
      )}
    </>
  );
}
