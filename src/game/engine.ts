import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createCharacterRig, type CharacterRig } from './character';
import { getMayaTopicLine } from './mayaDialogue';
import { LocalSimulatedRoomAdapter, type RoomAdapter } from './multiplayer';
import { createMaterialLibrary, type MaterialLibrary } from './textures';
import { buildWinterWorld, type AnimatedWorldHandles } from './worldBuilder';
import {
  CAMPFIRE_POS,
  COAT_PRESETS,
  EMOTES,
  INTERACTABLES,
  PLAYER_RADIUS,
  STATIC_CIRCLE_COLLIDERS,
  STATIC_RECT_COLLIDERS,
  WAYPOINTS,
  ZONE_LABELS,
  clampCameraAgainstWalls,
  detectZone,
  findNearestInteractable,
  getClockLabel,
  getResponsiveFov,
  isInsideBuilding,
  resolvePlayerCollisions,
  stepVitals,
} from './worldData';
import type {
  ChatMessage,
  CircleCollider,
  EmoteId,
  GameMode,
  HudSnapshot,
  InteractableDef,
  PlayerProfile,
  PoseState,
  TimeOfDay,
  ZoneId,
} from './types';
import type { WinterAudioManager } from './audio';

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onChatMessage: (msg: ChatMessage) => void;
}

const _dummy = new THREE.Object3D();

const TIME_PALETTES: Record<
  TimeOfDay,
  {
    bg: number;
    fogDensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    dirColor: number;
    dirIntensity: number;
    dirPos: [number, number, number];
    exposure: number;
    envIntensity: number;
    starsOpacity: number;
    moonVisible: boolean;
  }
> = {
  night: {
    bg: 0x091326,
    fogDensity: 0.0175,
    hemiSky: 0x3b5b92,
    hemiGround: 0x151c2e,
    hemiIntensity: 0.56,
    dirColor: 0x8fb4f5,
    dirIntensity: 0.72,
    dirPos: [-24, 34, -26],
    exposure: 1.02,
    envIntensity: 0.24,
    starsOpacity: 0.95,
    moonVisible: true,
  },
  sunset: {
    bg: 0x2c2440,
    fogDensity: 0.014,
    hemiSky: 0xe39475,
    hemiGround: 0x2a2438,
    hemiIntensity: 0.85,
    dirColor: 0xffab6e,
    dirIntensity: 1.38,
    dirPos: [-32, 16, -24],
    exposure: 1.06,
    envIntensity: 0.48,
    starsOpacity: 0.35,
    moonVisible: false,
  },
  day: {
    bg: 0xa2bfe0,
    fogDensity: 0.0105,
    hemiSky: 0xd8ebff,
    hemiGround: 0x6f84a3,
    hemiIntensity: 1.05,
    dirColor: 0xfff5e4,
    dirIntensity: 1.48,
    dirPos: [26, 40, 22],
    exposure: 0.94,
    envIntensity: 0.72,
    starsOpacity: 0.0,
    moonVisible: false,
  },
};

export class WinterWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: WinterAudioManager;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: MaterialLibrary;
  private world: AnimatedWorldHandles;
  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private pmremTex: THREE.Texture;
  private isSoftwareGl: boolean;

  private playerRig: CharacterRig;
  private mayaRig: CharacterRig;
  private peerRigs = new Map<string, CharacterRig>();
  private roomAdapter: RoomAdapter;

  private mode: GameMode = 'title';
  private profile: PlayerProfile = {
    name: 'Guest',
    status: 'single',
    roomCode: 'XMAS-2026',
    coatId: COAT_PRESETS[0].id,
  };
  private timeOfDay: TimeOfDay = 'night';

  // Player state
  private px = 0;
  private pz = 10.4;
  private py = 0;
  private pYaw = Math.PI;
  private pPose: PoseState = 'idle';
  private warmth = 88;
  private energy = 92;
  private currentZone: ZoneId = 'plaza';
  private nearestInteractable: InteractableDef | null = null;
  private activeInteractable: InteractableDef | null = null;
  private actionTimer = 0;
  private showTimeSkipModal = false;
  private toastText: string | null = null;
  private toastTimer = 0;
  private mayaTurnCount = 0;

  // Maya companion state
  private mx = 1.4;
  private mz = 10.8;
  private mYaw = Math.PI;
  private mPose: PoseState = 'idle';

  // Camera orbit state
  private camYaw = 0; // behind player looking North toward the Christmas tree
  private camPitch = 0.28;
  private camDist = 6.2;
  private smoothCamPos = new THREE.Vector3(0, 4.5, 16);
  private smoothLookAt = new THREE.Vector3(0, 1.5, 0);
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragPointerId: number | null = null;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private mobileSprint = false;
  private stepSoundTimer = 0;

  // Loop & lifecycle
  private frameId = 0;
  private isTimeoutFrame = false;
  private disposed = false;
  private lastTimeMs = performance.now();
  private elapsedSec = 0;
  private hudEmitTimer = 0;
  private resizeObserver: ResizeObserver;
  private unsubRoom: (() => void) | null = null;
  private circleColliders: CircleCollider[] = [];

  constructor(container: HTMLElement, audio: WinterAudioManager, callbacks: EngineCallbacks) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    // Detect software WebGL strictly by GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const aspect = width / height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'winterhaven-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(TIME_PALETTES.night.bg);
    this.scene.fog = new THREE.FogExp2(TIME_PALETTES.night.bg, TIME_PALETTES.night.fogDensity);

    // Zero-dependency procedural RoomEnvironment reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremTex;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(getResponsiveFov(aspect), aspect, 0.15, 165);

    // Balanced warm/cool lighting rig (1 shadow caster!)
    this.hemiLight = new THREE.HemisphereLight(
      TIME_PALETTES.night.hemiSky,
      TIME_PALETTES.night.hemiGround,
      TIME_PALETTES.night.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(
      TIME_PALETTES.night.dirColor,
      TIME_PALETTES.night.dirIntensity,
    );
    this.dirLight.position.set(...TIME_PALETTES.night.dirPos);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    const sd = 34;
    this.dirLight.shadow.camera.left = -sd;
    this.dirLight.shadow.camera.right = sd;
    this.dirLight.shadow.camera.top = sd;
    this.dirLight.shadow.camera.bottom = -sd;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 96;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);

    this.mats = createMaterialLibrary(this.renderer);
    this.world = buildWinterWorld(this.scene, this.mats, this.isSoftwareGl);
    this.circleColliders = [...STATIC_CIRCLE_COLLIDERS, ...this.world.pineColliders];

    // Create Player & Maya Rigs
    const preset = COAT_PRESETS[0];
    this.playerRig = createCharacterRig({
      coatColor: preset.coat,
      scarfColor: preset.scarf,
      hatColor: preset.hat,
      pantsColor: preset.pants,
      isFemale: false,
      showBeanie: true,
      contactShadowTex: this.mats.contactShadowTex,
    });
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pYaw;
    this.scene.add(this.playerRig.root);

    this.mayaRig = createCharacterRig({
      name: 'Maya',
      coatColor: '#9c2d3c',
      scarfColor: '#f2e6d4',
      hairColor: '#2a1a14',
      skinColor: '#eabca2',
      isFemale: true,
      showBeanie: false,
      showNameTag: true,
      contactShadowTex: this.mats.contactShadowTex,
    });
    this.mayaRig.root.position.set(this.mx, 0, this.mz);
    this.mayaRig.root.rotation.y = this.mYaw;
    this.scene.add(this.mayaRig.root);

    this.roomAdapter = new LocalSimulatedRoomAdapter(this.profile.roomCode);
    this.unsubRoom = this.roomAdapter.onMessage((msg) => this.callbacks.onChatMessage(msg));

    this.applyTimeOfDay('night');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.emitHud();
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.dragging = false;
    this.joyX = 0;
    this.joyY = 0;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keys.clear();
      this.dragging = false;
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const isTyping =
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (isTyping) return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.mode === 'playing') {
      if (code === 'KeyE' && !e.repeat) {
        this.triggerInteract();
      } else if (code === 'KeyM' && !e.repeat) {
        this.audio.togglePlay();
      } else if (code === 'KeyF' && !e.repeat) {
        this.triggerEmote('wave');
      } else if (!e.repeat && code.startsWith('Digit')) {
        const idx = parseInt(code.slice(5), 10) - 1;
        if (idx >= 0 && idx < EMOTES.length) {
          this.triggerEmote(EMOTES[idx].id);
        }
      }
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (this.dragPointerId !== null) return;
    this.dragging = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0062;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0046, 0.08, 1.05);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.dragPointerId) {
      this.dragging = false;
      this.dragPointerId = null;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 3.2, 11.5);
  };

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = getResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode !== 'playing') {
      this.keys.clear();
      this.dragging = false;
      this.joyX = 0;
      this.joyY = 0;
    }
    this.emitHud();
  }

  public startSession(profile: PlayerProfile, fromUserGesture = true) {
    this.profile = { ...profile };
    const coat = COAT_PRESETS.find((c) => c.id === profile.coatId) ?? COAT_PRESETS[0];
    this.playerRig.setColors(coat.coat, coat.scarf, coat.hat, coat.pants);

    // Toggle Maya visibility based on Single vs Couple/Friends
    this.mayaRig.root.visible = profile.status === 'single';

    // Reconnect simulated room adapter with room code
    this.unsubRoom?.();
    this.roomAdapter.disconnect();
    this.clearPeers();
    this.roomAdapter = new LocalSimulatedRoomAdapter(profile.roomCode);
    this.unsubRoom = this.roomAdapter.onMessage((msg) => this.callbacks.onChatMessage(msg));
    this.roomAdapter.connect(profile.name);

    // Spawn cleanly on open plaza path facing the Giant Christmas Tree
    this.px = 0;
    this.pz = 10.4;
    this.py = 0;
    this.pYaw = Math.PI;
    this.mx = 1.45;
    this.mz = 10.8;
    this.mYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = this.camera.aspect < 1 ? 0.14 : 0.24;
    this.camDist = this.camera.aspect < 1 ? 8.4 : 6.2;
    this.activeInteractable = null;
    this.pPose = 'idle';
    this.mPose = 'idle';
    this.showTimeSkipModal = false;

    if (this.camera.aspect < 1) {
      this.smoothCamPos.set(0, 3.3, 18.8);
      this.smoothLookAt.set(0, 3.1, 0);
    } else {
      this.smoothCamPos.set(0, 3.6, 16.5);
      this.smoothLookAt.set(0, 1.8, 0);
    }
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothLookAt);

    this.mode = 'playing';
    if (fromUserGesture) {
      this.audio.play();
    }
    this.showToast(
      profile.status === 'single'
        ? `Welcome to Winterhaven, ${profile.name}! Maya is here with you.`
        : `Joined room ${profile.roomCode} with friends!`,
      4.5,
    );
    this.emitHud();
  }

  public previewCoat(coatId: string) {
    const coat = COAT_PRESETS.find((c) => c.id === coatId) ?? COAT_PRESETS[0];
    this.playerRig.setColors(coat.coat, coat.scarf, coat.hat, coat.pants);
  }

  public setJoystick(x: number, y: number) {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setMobileSprint(active: boolean) {
    this.mobileSprint = active;
  }

  public applyTimeOfDay(t: TimeOfDay) {
    this.timeOfDay = t;
    const p = TIME_PALETTES[t];
    this.scene.background = new THREE.Color(p.bg);
    (this.scene.fog as THREE.FogExp2).color.setHex(p.bg);
    (this.scene.fog as THREE.FogExp2).density = p.fogDensity;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.dirLight.color.setHex(p.dirColor);
    this.dirLight.intensity = p.dirIntensity;
    this.dirLight.position.set(...p.dirPos);
    this.renderer.toneMappingExposure = p.exposure;
    this.scene.environmentIntensity = p.envIntensity;
    (this.world.skyStars.material as THREE.PointsMaterial).opacity = p.starsOpacity;
    this.world.moonMesh.visible = p.moonVisible;
    this.emitHud();
  }

  public wakeAndSkipTime(nextTime: TimeOfDay) {
    this.applyTimeOfDay(nextTime);
    this.showTimeSkipModal = false;
    this.activeInteractable = null;
    this.pPose = 'idle';
    this.mPose = 'idle';
    this.py = 0;
    this.pz = -30.2; // step beside the bed facing south into suite arch
    this.mz = -30.2;
    this.pYaw = 0;
    this.mYaw = 0;
    this.camYaw = Math.PI;
    this.camPitch = 0.22;
    this.warmth = 100;
    this.energy = 100;

    const targetY = 1.38;
    const isPortrait = this.camera.aspect < 1;
    const desiredDist = isPortrait ? 3.35 : 3.6;
    const wakeZone = isInsideBuilding(this.px, this.pz);
    const rawCamX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * desiredDist;
    const rawCamY = Math.min(targetY + Math.sin(this.camPitch) * desiredDist + 0.28, 2.55);
    const rawCamZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * desiredDist;
    const safeCam = clampCameraAgainstWalls(
      this.px,
      targetY,
      this.pz,
      rawCamX,
      rawCamY,
      rawCamZ,
      STATIC_RECT_COLLIDERS,
      0.52,
    );
    if (wakeZone) {
      safeCam.x = THREE.MathUtils.clamp(safeCam.x, wakeZone.minX + 0.55, wakeZone.maxX - 0.55);
      safeCam.z = THREE.MathUtils.clamp(safeCam.z, wakeZone.minZ + 0.55, wakeZone.maxZ - 0.55);
      safeCam.y = Math.min(safeCam.y, Math.min(wakeZone.ceilingY - 0.8, 2.55));
    }
    this.smoothCamPos.set(safeCam.x, safeCam.y, safeCam.z);
    this.smoothLookAt.set(this.px, targetY, this.pz);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothLookAt);
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pYaw;
    this.mayaRig.root.position.set(this.mx, 0, this.mz);
    this.mayaRig.root.rotation.y = this.mYaw;

    this.audio.playInteractionChime('warm');
    this.showToast(`Woke up refreshed — ${getClockLabel(nextTime)} at Alpine Star Lodge.`, 3.5);
    this.emitHud();
  }

  public cancelInteraction() {
    this.activeInteractable = null;
    this.showTimeSkipModal = false;
    this.pPose = 'idle';
    this.mPose = 'idle';
    this.py = 0;
    this.emitHud();
  }

  public triggerEmote(emote: EmoteId) {
    if (this.mode !== 'playing' || this.activeInteractable) return;
    const def = EMOTES.find((e) => e.id === emote) ?? EMOTES[0];
    this.pPose = def.id;
    this.actionTimer = def.durationSec;
    if (this.profile.status === 'single') {
      this.mPose = def.id;
    }
    this.audio.playInteractionChime(def.id === 'heart' || def.id === 'cheer' ? 'warm' : 'click');
    this.showToast(def.toastText, Math.max(1.8, def.durationSec * 0.85));
    this.emitHud();
  }

  public triggerWave() {
    this.triggerEmote('wave');
  }

  public teleportTo(waypointId: string) {
    const wp = WAYPOINTS.find((w) => w.id === waypointId);
    if (!wp) return;
    this.activeInteractable = null;
    this.showTimeSkipModal = false;
    this.px = wp.x;
    this.pz = wp.z;
    this.py = 0;
    this.pYaw = wp.yaw;
    this.pPose = 'idle';
    this.mx = wp.x + (wp.zone === 'campfire' ? 0.2 : 1.15);
    this.mz = wp.z + (wp.zone === 'campfire' ? 1.1 : 0.35);
    this.mYaw = wp.yaw;
    this.mPose = 'idle';
    this.camYaw = wp.yaw + Math.PI;
    this.camPitch = wp.zone === 'campfire' ? 0.26 : 0.22;
    this.currentZone = wp.zone;
    this.nearestInteractable = findNearestInteractable(this.px, this.pz, INTERACTABLES);

    // Immediately snap camera behind player inside the destination room/clearing
    const insideZone = isInsideBuilding(this.px, this.pz);
    const indoor = insideZone !== null;
    const isPortrait = this.camera.aspect < 1;
    const desiredDist = indoor ? (isPortrait ? 3.35 : 3.6) : isPortrait ? Math.max(this.camDist, 8.4) : this.camDist;
    if (wp.zone === 'plaza' && isPortrait) {
      this.camPitch = 0.14;
    } else if (indoor) {
      this.camPitch = 0.14;
    }
    const targetY = indoor ? 1.38 : isPortrait && wp.zone === 'plaza' ? 3.1 : 1.48;
    const rawCamX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * desiredDist;
    const rawCamY = indoor
      ? Math.min(targetY + Math.sin(this.camPitch) * desiredDist + 0.25, 2.55)
      : targetY + Math.sin(this.camPitch) * desiredDist + 0.35;
    const rawCamZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * desiredDist;
    const safeCam = clampCameraAgainstWalls(
      this.px,
      targetY,
      this.pz,
      rawCamX,
      rawCamY,
      rawCamZ,
      STATIC_RECT_COLLIDERS,
      0.52,
    );
    if (insideZone) {
      safeCam.x = THREE.MathUtils.clamp(safeCam.x, insideZone.minX + 0.55, insideZone.maxX - 0.55);
      safeCam.z = THREE.MathUtils.clamp(safeCam.z, insideZone.minZ + 0.55, insideZone.maxZ - 0.55);
      safeCam.y = Math.min(safeCam.y, Math.min(insideZone.ceilingY - 0.8, 2.55));
    }
    this.smoothCamPos.set(safeCam.x, safeCam.y, safeCam.z);
    this.smoothLookAt.set(this.px, targetY, this.pz);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothLookAt);

    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pYaw;
    this.mayaRig.root.position.set(this.mx, 0, this.mz);
    this.mayaRig.root.rotation.y = this.mYaw;

    this.audio.playInteractionChime('click');
    this.showToast(`Visited ${wp.label}.`, 2.2);
    this.emitHud();
  }

  public sendPlayerChat(text: string) {
    this.roomAdapter.sendChat(text);
  }

  public getCurrentZone(): ZoneId {
    return this.currentZone;
  }

  public triggerInteract() {
    if (this.mode !== 'playing') return;

    if (this.activeInteractable) {
      this.cancelInteraction();
      return;
    }

    const item = this.nearestInteractable;
    if (!item) {
      this.triggerWave();
      return;
    }

    this.activeInteractable = item;
    this.px = item.actorX;
    this.pz = item.actorZ;
    this.py = item.actorY;
    this.pYaw = item.facingYaw;
    this.actionTimer = item.durationSec;

    if (item.type === 'drink') {
      this.pPose = 'drink';
      this.camYaw = 0; // Frame both seated guests & drinks across table cleanly
      this.camPitch = 0.2;
      this.audio.playInteractionChime('drink');
    } else if (item.type === 'eat') {
      this.pPose = 'eat';
      this.camYaw = 0; // Frame both seated guests & meals across table cleanly
      this.camPitch = 0.2;
      this.audio.playInteractionChime('eat');
    } else if (item.type === 'sleep') {
      this.pPose = 'sleep';
      this.showTimeSkipModal = true;
      this.audio.playInteractionChime('sleep');
    } else if (item.type === 'emote') {
      this.pPose = 'wave';
      this.audio.playInteractionChime('warm');
    } else {
      this.pPose = 'sit';
      this.audio.playInteractionChime('warm');
    }

    this.warmth = Math.min(100, this.warmth + item.warmthDelta);
    this.energy = Math.min(100, this.energy + item.energyDelta);
    this.showToast(item.toastText, 3.4);

    if (this.profile.status === 'single') {
      if (item.companionX !== undefined && item.companionZ !== undefined) {
        this.mx = item.companionX;
        this.mz = item.companionZ;
        this.mYaw = item.companionYaw ?? item.facingYaw;
        this.mPose = item.type === 'sleep' ? 'sleep' : item.type === 'drink' ? 'drink' : item.type === 'eat' ? 'eat' : item.type === 'emote' ? 'wave' : 'sit';
      }
      if (item.mayaTopic) {
        const line = getMayaTopicLine(item.mayaTopic, this.mayaTurnCount++);
        window.setTimeout(() => {
          if (this.disposed) return;
          this.callbacks.onChatMessage({
            id: `maya_act_${Date.now()}`,
            sender: 'Maya',
            role: 'maya',
            text: line,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accentColor: '#9c2d3c',
          });
        }, 420);
      }
    }

    this.emitHud();
  }

  private showToast(text: string, sec = 3.0) {
    this.toastText = text;
    this.toastTimer = sec;
  }

  private clearPeers() {
    for (const rig of this.peerRigs.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.peerRigs.clear();
  }

  private emitHud() {
    const indoor = isInsideBuilding(this.px, this.pz) !== null;
    this.callbacks.onHudUpdate({
      zone: this.currentZone,
      zoneLabel: ZONE_LABELS[this.currentZone],
      warmth: Math.round(this.warmth),
      energy: Math.round(this.energy),
      timeOfDay: this.timeOfDay,
      clockText: getClockLabel(this.timeOfDay),
      pose: this.pPose,
      isInteracting: this.activeInteractable !== null,
      activeActionLabel: this.activeInteractable ? this.activeInteractable.actionLabel : null,
      nearestInteractable: this.nearestInteractable,
      playerX: this.px,
      playerZ: this.pz,
      roomCode: this.profile.roomCode,
      peerCount: this.peerRigs.size + (this.profile.status === 'single' ? 1 : 0),
      isIndoor: indoor,
      showTimeSkipModal: this.showTimeSkipModal,
      toast: this.toastText,
      fpsTier: this.isSoftwareGl ? 'balanced' : 'smooth',
    });
  }

  private stepSimulation(dt: number) {
    this.elapsedSec += dt;
    const t = this.elapsedSec;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = null;
      }
    }

    // 1. World ambiance animations (fire flicker, star spin, embers, smoke, snow)
    this.world.starTopper.rotation.y = t * 0.55;
    if (this.world.fireLight) {
      this.world.fireLight.intensity = 17 + Math.sin(t * 11) * 2.4 + Math.cos(t * 7.3) * 1.4;
    }
    for (let i = 0; i < this.world.fireFlames.length; i++) {
      const f = this.world.fireFlames[i];
      const sc = 0.88 + Math.sin(t * 12 + i * 1.7) * 0.14;
      f.scale.set(0.92 + Math.cos(t * 9 + i) * 0.08, sc, 0.92 + Math.sin(t * 10 + i) * 0.08);
    }

    // Campfire rising embers
    const embPos = this.world.emberPositions;
    for (let i = 0; i < embPos.length; i += 3) {
      embPos[i + 1] += dt * (1.2 + (i % 5) * 0.25);
      embPos[i] += Math.sin(t * 2 + i) * dt * 0.25;
      if (embPos[i + 1] > 5.2) {
        embPos[i] = CAMPFIRE_POS.x + (Math.random() - 0.5) * 0.85;
        embPos[i + 1] = 0.65;
        embPos[i + 2] = CAMPFIRE_POS.z + (Math.random() - 0.5) * 0.85;
      }
    }
    this.world.emberPoints.geometry.attributes.position.needsUpdate = true;

    // Chimney rising smoke
    for (const sp of this.world.smokeParticles) {
      sp.phase = (sp.phase + dt * sp.speed) % 1;
      sp.sprite.position.set(
        sp.baseX + Math.sin(t * 0.7 + sp.phase * 5) * 0.55 + sp.phase * 1.1,
        sp.baseY + sp.phase * 5.8,
        sp.baseZ + Math.cos(t * 0.6 + sp.phase * 4) * 0.4,
      );
      sp.sprite.scale.setScalar(0.85 + sp.phase * 2.1);
      (sp.sprite.material as THREE.SpriteMaterial).opacity = (1 - sp.phase) * 0.42;
    }

    // Instanced falling snow drifting around camera/player area (hidden inside buildings)
    const insideNow = isInsideBuilding(this.px, this.pz) !== null;
    this.world.snowMesh.visible = !insideNow;
    if (!insideNow) {
      const centerX = this.px;
      const centerZ = this.pz;
      const sData = this.world.snowData;
      for (let i = 0; i < sData.length; i++) {
        const f = sData[i];
        f.y -= f.speed * dt;
        f.x += Math.sin(t * 0.8 + f.drift) * dt * 0.55;
        if (f.y < 0.05) {
          f.y = 21 + Math.random() * 5;
          f.x = centerX + (Math.random() - 0.5) * 62;
          f.z = centerZ + (Math.random() - 0.5) * 62;
        }
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.scale.setScalar(f.size);
        _dummy.rotation.set(t * 0.4 + i, t * 0.3, 0);
        _dummy.updateMatrix();
        this.world.snowMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.world.snowMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Simulated multiplayer peers
    const peers = this.roomAdapter.tick(dt);
    const activeIds = new Set<string>();
    for (const p of peers) {
      activeIds.add(p.id);
      let rig = this.peerRigs.get(p.id);
      if (!rig) {
        rig = createCharacterRig({
          name: p.name,
          coatColor: p.coatColor,
          scarfColor: p.scarfColor,
          isFemale: p.name === 'Priya',
          showBeanie: p.name !== 'Priya',
          showNameTag: true,
          contactShadowTex: this.mats.contactShadowTex,
        });
        this.peerRigs.set(p.id, rig);
        this.scene.add(rig.root);
      }
      // Hide extra peers slightly on title screen? No, keep town feeling alive!
      rig.root.position.set(p.x, p.y, p.z);
      rig.root.rotation.y = p.yaw;
      rig.setPose(p.pose, t + p.id.length, p.pose === 'walk' ? 1 : 0);
    }
    for (const [id, rig] of this.peerRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.peerRigs.delete(id);
      }
    }

    // 3. Player movement & controls
    if (this.mode === 'title') {
      // Live world orbital camera flyover around the glowing Christmas tree plaza
      const tourAngle = t * 0.12;
      const tourRadius = this.camera.aspect < 1 ? 24.5 : 19.5;
      this.camera.position.set(
        Math.sin(tourAngle) * tourRadius,
        6.8 + Math.sin(t * 0.28) * 1.1,
        Math.cos(tourAngle) * tourRadius + 2.0,
      );
      this.camera.lookAt(0, 3.8, -3.5);
      this.playerRig.setPose('idle', t);
      this.mayaRig.setPose('wave', t * 0.65);
      return;
    }

    if (this.mode === 'paused') {
      return;
    }

    let inX = this.joyX;
    let inY = this.joyY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inY += 1;

    const mag = Math.hypot(inX, inY);
    const wantsMove = mag > 0.1;

    if (wantsMove && this.activeInteractable && !this.showTimeSkipModal) {
      // Moving naturally stands up / cancels bench/drink/eat action!
      this.activeInteractable = null;
      this.py = 0;
      this.pPose = 'idle';
      this.mPose = 'idle';
    }

    let movingSpeed = 0;
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprint;

    if (wantsMove && !this.showTimeSkipModal) {
      const nx = inX / Math.max(mag, 1);
      const ny = inY / Math.max(mag, 1);
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const moveX = nx * cosY + ny * sinY;
      const moveZ = -nx * sinY + ny * cosY;

      movingSpeed = running ? 6.4 : 3.85;
      const targetX = this.px + moveX * movingSpeed * dt;
      const targetZ = this.pz + moveZ * movingSpeed * dt;

      const resolved = resolvePlayerCollisions(
        targetX,
        targetZ,
        PLAYER_RADIUS,
        STATIC_RECT_COLLIDERS,
        this.circleColliders,
      );
      this.px = resolved.x;
      this.pz = resolved.z;

      const desiredYaw = Math.atan2(moveX, moveZ);
      let dYaw = desiredYaw - this.pYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      this.pYaw += dYaw * Math.min(1, dt * 11);

      this.pPose = running ? 'run' : 'walk';
      this.actionTimer = 0;

      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = running ? 0.28 : 0.42;
        this.audio.playInteractionChime('step');
      }
    } else if (this.activeInteractable) {
      if (this.actionTimer > 0) {
        this.actionTimer -= dt;
        if (this.actionTimer <= 0 && this.activeInteractable.durationSec > 0) {
          this.activeInteractable = null;
          this.pPose = 'idle';
          this.mPose = 'idle';
        }
      }
    } else if (
      this.pPose === 'wave' ||
      this.pPose === 'cheer' ||
      this.pPose === 'dance' ||
      this.pPose === 'heart' ||
      this.pPose === 'spin'
    ) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.pPose = 'idle';
        if (
          this.mPose === 'wave' ||
          this.mPose === 'cheer' ||
          this.mPose === 'dance' ||
          this.mPose === 'heart' ||
          this.mPose === 'spin'
        ) {
          this.mPose = 'idle';
        }
      }
    } else {
      this.pPose = 'idle';
    }

    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pYaw;
    this.playerRig.setPose(this.pPose, t, movingSpeed > 0 ? 1 : 0);

    // 4. Maya companion AI follow (walk warmly beside player's right shoulder instead of behind toward camera)
    if (this.profile.status === 'single') {
      if (!this.activeInteractable) {
        const followOffX = Math.sin(this.pYaw + Math.PI * 0.45) * 1.18;
        const followOffZ = Math.cos(this.pYaw + Math.PI * 0.45) * 1.18;
        const targetMX = this.px + followOffX;
        const targetMZ = this.pz + followOffZ;
        const mdx = targetMX - this.mx;
        const mdz = targetMZ - this.mz;
        const mDist = Math.hypot(mdx, mdz);
        if (mDist > 0.72) {
          const mSpeed = Math.min(6.2, mDist > 4 ? 6.0 : mDist * 2.5);
          const step = Math.min(mDist, mSpeed * dt);
          const resM = resolvePlayerCollisions(
            this.mx + (mdx / mDist) * step,
            this.mz + (mdz / mDist) * step,
            0.38,
            STATIC_RECT_COLLIDERS,
            this.circleColliders,
          );
          this.mx = resM.x;
          this.mz = resM.z;
          this.mYaw = Math.atan2(mdx, mdz);
          this.mPose = mSpeed > 4.2 ? 'run' : 'walk';
        } else {
          // Turn warmly toward player when standing still
          const lookDx = this.px - this.mx;
          const lookDz = this.pz - this.mz;
          if (Math.hypot(lookDx, lookDz) > 0.25) {
            this.mYaw = Math.atan2(lookDx, lookDz);
          }
          if (this.mPose === 'walk' || this.mPose === 'run') {
            this.mPose = 'idle';
          }
        }
      }
      this.mayaRig.root.position.set(this.mx, this.activeInteractable?.type === 'sleep' ? 0.62 : 0, this.mz);
      this.mayaRig.root.rotation.y = this.mYaw;
      this.mayaRig.setPose(this.mPose, t + 0.7, this.mPose === 'walk' ? 1 : 0);
    }

    // 5. Zone, interactables, and warmth/energy vitals
    const newZone = detectZone(this.px, this.pz);
    const zoneChanged = newZone !== this.currentZone;
    this.currentZone = newZone;

    const indoor = isInsideBuilding(this.px, this.pz) !== null;
    const nearFire = Math.hypot(this.px - CAMPFIRE_POS.x, this.pz - CAMPFIRE_POS.z) < 6.0;
    const v = stepVitals(this.warmth, this.energy, dt, {
      indoor,
      nearFire,
      running: movingSpeed > 5,
      sleeping: this.activeInteractable?.type === 'sleep',
      sitting: this.pPose === 'sit',
      timeOfDay: this.timeOfDay,
    });
    this.warmth = v.warmth;
    this.energy = v.energy;

    this.nearestInteractable = this.activeInteractable
      ? null
      : findNearestInteractable(this.px, this.pz, INTERACTABLES);

    // 6. Smooth 3rd-person camera with wall & interior-bounds containment (never clips doorway lintels)
    const insideZone = isInsideBuilding(this.px, this.pz);
    const isPortrait = this.camera.aspect < 1;
    const frameTableMid =
      this.activeInteractable !== null &&
      (this.activeInteractable.type === 'eat' || this.activeInteractable.type === 'drink') &&
      this.activeInteractable.companionX !== undefined &&
      this.activeInteractable.companionZ !== undefined;
    const desiredDist = indoor
      ? frameTableMid && isPortrait
        ? 4.35
        : Math.min(this.camDist, isPortrait ? 3.35 : 3.6)
      : isPortrait
        ? Math.max(this.camDist, 8.4)
        : this.camDist;
    const nearTreePortrait = isPortrait && this.currentZone === 'plaza' && !indoor;
    const desiredLookY =
      this.activeInteractable?.type === 'sleep'
        ? 1.05
        : indoor
          ? 1.38
          : nearTreePortrait
            ? 2.85
            : 1.48;
    const targetX = frameTableMid
      ? (this.px + this.activeInteractable!.companionX!) * 0.5
      : this.px;
    const targetY = frameTableMid ? 1.08 : desiredLookY;
    const targetZ = frameTableMid
      ? (this.pz + this.activeInteractable!.companionZ!) * 0.5
      : this.pz;

    const effectivePitch = indoor ? Math.min(this.camPitch, frameTableMid ? 0.28 : 0.24) : this.camPitch;
    const rawCamX = targetX + Math.sin(this.camYaw) * Math.cos(effectivePitch) * desiredDist;
    const rawCamY = indoor
      ? Math.min(targetY + Math.sin(effectivePitch) * desiredDist + 0.25, 2.55)
      : targetY + Math.sin(effectivePitch) * desiredDist + (nearTreePortrait ? 0.15 : 0.45);
    const rawCamZ = targetZ + Math.cos(this.camYaw) * Math.cos(effectivePitch) * desiredDist;

    const safeCam = clampCameraAgainstWalls(
      targetX,
      targetY,
      targetZ,
      rawCamX,
      rawCamY,
      rawCamZ,
      STATIC_RECT_COLLIDERS,
      0.52,
    );
    if (insideZone) {
      safeCam.x = THREE.MathUtils.clamp(safeCam.x, insideZone.minX + 0.55, insideZone.maxX - 0.55);
      safeCam.z = THREE.MathUtils.clamp(safeCam.z, insideZone.minZ + 0.55, insideZone.maxZ - 0.55);
      safeCam.y = Math.min(safeCam.y, Math.min(insideZone.ceilingY - 0.8, 2.55));
    }

    const k = 1 - Math.exp(-9.5 * dt);
    this.smoothCamPos.x += (safeCam.x - this.smoothCamPos.x) * k;
    this.smoothCamPos.y += (safeCam.y - this.smoothCamPos.y) * k;
    this.smoothCamPos.z += (safeCam.z - this.smoothCamPos.z) * k;
    this.smoothLookAt.x += (targetX - this.smoothLookAt.x) * k;
    this.smoothLookAt.y += (targetY - this.smoothLookAt.y) * k;
    this.smoothLookAt.z += (targetZ - this.smoothLookAt.z) * k;

    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothLookAt);

    // Hide character name tags when right next to the camera lens so they never fill the screen indoors
    if (this.mayaRig.nameTag) {
      this.mayaRig.nameTag.visible =
        this.mayaRig.root.visible && this.mayaRig.root.position.distanceTo(this.camera.position) > 2.2;
    }
    for (const rig of this.peerRigs.values()) {
      if (rig.nameTag) {
        rig.nameTag.visible = rig.root.position.distanceTo(this.camera.position) > 2.2;
      }
    }

    this.hudEmitTimer -= dt;
    if (zoneChanged || this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.22;
      this.emitHud();
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTimeMs) / 1000, 0.05);
    this.lastTimeMs = now;

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.isTimeoutFrame = false;
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    if (this.isTimeoutFrame) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.unsubRoom?.();
    this.roomAdapter.disconnect();
    this.clearPeers();
    this.playerRig.dispose();
    this.mayaRig.dispose();
    this.world.dispose();
    this.mats.dispose();
    this.pmremTex.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
