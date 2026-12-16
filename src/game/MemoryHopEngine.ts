import { CharacterDef, getCharacter } from './characters';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { GamePhase, GameSnapshot } from './types';
import { getWorldTheme, WORLD_THEMES } from './worldThemes';
import { buildScenery, Scenery } from './worldScenery';

const HIGH_SCORE_STORAGE_KEY = 'memory_hop_high_score_v1';

const TILE_PALETTE = [
  0x22d3ee, // Cyan
  0x38bdf8, // Sky
  0x60a5fa, // Blue
  0x818cf8, // Indigo
  0xa78bfa, // Violet
  0xe879f9, // Fuchsia
  0xf472b6, // Pink
  0xfb7185, // Rose
  0xf97316, // Orange
  0xfbbf24, // Amber
  0xa3e635, // Lime
  0x34d399, // Emerald
  0x2dd4bf, // Teal
  0x3b82f6, // Cobalt
  0xc084fc, // Purple
  0xf43f5e, // Crimson
];


// ---------------------------------------------------------------------
// Har mission par naya look: background (sky), fog, stars, rings, pillars
// aur tiles ke colors. Level 1 = original look, phir har level par agla theme.
// ---------------------------------------------------------------------
type SkyUniforms = Record<
  'uTopColor' | 'uMidColor' | 'uHorizonColor' | 'uBottomColor',
  { value: THREE.Color }
>;

interface LevelTheme {
  name: string;
  fog: number;
  sky: [number, number, number, number]; // top, mid, horizon, bottom
  star: number;
  rings: [number, number, number];
  pillarHue: number; // 0..1
  tiles: number[];
}

const LEVEL_THEMES: LevelTheme[] = [
  {
    name: 'Neon Night',
    fog: 0x0b122b,
    sky: [0x070b1a, 0x161c42, 0x1b3b6f, 0x090d1f],
    star: 0xe0f2fe,
    rings: [0x38bdf8, 0xa78bfa, 0x22d3ee],
    pillarHue: 0.54,
    tiles: TILE_PALETTE,
  },
  {
    name: 'Sunset Candy',
    fog: 0x2a0f2e,
    sky: [0x1a0824, 0x5a1a5e, 0xe0527f, 0x1f0b24],
    star: 0xffe4f1,
    rings: [0xfb7185, 0xfbbf24, 0xf472b6],
    pillarHue: 0.88,
    tiles: [0xfb7185, 0xfbbf24, 0xf472b6, 0xfb923c, 0xe879f9, 0xfde047, 0xf43f5e, 0xfda4af],
  },
  {
    name: 'Emerald Forest',
    fog: 0x04160f,
    sky: [0x03100b, 0x0b3a2a, 0x1f8a5b, 0x04120c],
    star: 0xd9f99d,
    rings: [0x34d399, 0xa3e635, 0x2dd4bf],
    pillarHue: 0.38,
    tiles: [0x34d399, 0xa3e635, 0x2dd4bf, 0x4ade80, 0xfde047, 0x22d3ee, 0x86efac, 0xbef264],
  },
  {
    name: 'Lava Core',
    fog: 0x1a0705,
    sky: [0x120403, 0x4a120a, 0xc2410c, 0x140504],
    star: 0xfed7aa,
    rings: [0xf97316, 0xef4444, 0xfbbf24],
    pillarHue: 0.02,
    tiles: [0xef4444, 0xf97316, 0xfbbf24, 0xf43f5e, 0xfb923c, 0xfacc15, 0xdc2626, 0xfda4af],
  },
  {
    name: 'Arctic Ice',
    fog: 0x07182a,
    sky: [0x061a2e, 0x0f4c75, 0x7dd3fc, 0x08192b],
    star: 0xffffff,
    rings: [0x7dd3fc, 0xc4b5fd, 0xa5f3fc],
    pillarHue: 0.57,
    tiles: [0x7dd3fc, 0xa5f3fc, 0xc4b5fd, 0x93c5fd, 0xf0abfc, 0x67e8f9, 0xbae6fd, 0xddd6fe],
  },
  {
    name: 'Royal Galaxy',
    fog: 0x12062b,
    sky: [0x0d0422, 0x3b0f80, 0x7c3aed, 0x0e0524],
    star: 0xf5d0fe,
    rings: [0xa78bfa, 0xe879f9, 0xfbbf24],
    pillarHue: 0.75,
    tiles: [0xa78bfa, 0xe879f9, 0xc084fc, 0xfbbf24, 0x818cf8, 0xf472b6, 0xd946ef, 0xfde047],
  },
  {
    name: 'Golden Desert',
    fog: 0x241a06,
    sky: [0x1c1405, 0x5c3d0c, 0xd9a21b, 0x1a1204],
    star: 0xfef3c7,
    rings: [0xfbbf24, 0xf97316, 0x2dd4bf],
    pillarHue: 0.11,
    tiles: [0xfbbf24, 0xf59e0b, 0x2dd4bf, 0xfb923c, 0x38bdf8, 0xfde047, 0x14b8a6, 0xf97316],
  },
  {
    name: 'Ocean Deep',
    fog: 0x03121f,
    sky: [0x020b14, 0x053a5c, 0x0e8aa8, 0x030f1a],
    star: 0xcffafe,
    rings: [0x22d3ee, 0x38bdf8, 0xfb7185],
    pillarHue: 0.5,
    tiles: [0x22d3ee, 0x2dd4bf, 0x38bdf8, 0xfb7185, 0x60a5fa, 0xfdba74, 0x5eead4, 0xf472b6],
  },
];


const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec2 = new THREE.Vector2();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface TileEntity {
  index: number;
  row: number;
  col: number;
  basePos: THREE.Vector3;
  baseColor: THREE.Color;
  group: THREE.Group;
  deckMat: THREE.MeshStandardMaterial;
  padMat: THREE.MeshStandardMaterial;
  beaconRing: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  hitProxy: THREE.Mesh;
  glowAmount: number;
  pressOffset: number;
  pressVelocity: number;
  hoverAmount: number;
  bobPhase: number;
}

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
  size: number;
}

interface JumpState {
  active: boolean;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  elapsed: number;
  duration: number;
  arcHeight: number;
  onComplete: (() => void) | null;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// More blocks every mission: [columns, rows]
const LEVEL_GRIDS: Array<[number, number]> = [
  [3, 3], // 9 blocks
  [3, 4], // 12
  [4, 4], // 16
  [4, 5], // 20
  [5, 5], // 25
  [5, 6], // 30 (max)
];

function gridForLevel(level: number): [number, number] {
  return LEVEL_GRIDS[Math.min(Math.max(level, 1), LEVEL_GRIDS.length) - 1];
}

function detectLowEnd(): boolean {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const mem = nav.deviceMemory;
    const cores = nav.hardwareConcurrency;
    return typeof mem === 'number' && mem <= 1 && typeof cores === 'number' && cores <= 4;
  } catch {
    return false;
  }
}

function createTileSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141c30';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle geometric border & circuit lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 228);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 2;
    for (let i = 48; i < 256; i += 40) {
      ctx.beginPath();
      ctx.moveTo(20, i);
      ctx.lineTo(236, i);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 20);
      ctx.lineTo(i, 236);
      ctx.stroke();
    }

    // Center diamond motif
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 52);
    ctx.lineTo(204, 128);
    ctx.lineTo(128, 204);
    ctx.lineTo(52, 128);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(3, 7, 18, 0.72)');
    grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.28)');
    grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size / 2;
  const r = Math.min(radius, h * 0.45);
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

export type SnapshotListener = (snapshot: GameSnapshot) => void;
export type GameHookCallbacks = {
  onGameOver?: (snapshot: GameSnapshot) => void;
  onLevelClear?: (snapshot: GameSnapshot) => void;
  onContextLost?: (lost: boolean) => void;
};

export class MemoryHopEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private lowEnd: boolean;

  // Level theme (colors that change every mission)
  private theme: LevelTheme = LEVEL_THEMES[0];
  private themeIndex = 0;
  private worldId = 'classic';
  private scenery: Scenery | null = null;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private keyLight!: THREE.DirectionalLight;
  private hemiSkyTarget = new THREE.Color(0x93c5fd);
  private hemiGroundTarget = new THREE.Color(0x1e1b4b);
  private rimTarget = new THREE.Color(0x38bdf8);
  private keyTarget = new THREE.Color(0xfff1e0);
  private themeBlend = 0;
  private skyUniforms!: SkyUniforms;
  private starMat!: THREE.PointsMaterial;
  private ringMats: THREE.MeshBasicMaterial[] = [];
  private fogTarget = new THREE.Color();
  private skyTargets = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  private starTarget = new THREE.Color();
  private ringTargets = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
  private tileTargets: THREE.Color[] = [];
  private pillarHue = 0.54;
  private pillarHueTarget = 0.54;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private tileGroup = new THREE.Group();
  private tiles: TileEntity[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private tileSurfaceTex: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;
  private particleTex: THREE.CanvasTexture;

  // Player character rig (composite 9-part group, bottom-center pivot)
  private playerRoot = new THREE.Group();
  private playerVisual = new THREE.Group();
  private playerAntennaBobMat!: THREE.MeshStandardMaterial;
  private playerEyeLeft!: THREE.Mesh;
  private playerEyeRight!: THREE.Mesh;
  private playerContactShadow!: THREE.Mesh;
  private characterId = 'robot';
  private characterGeos: THREE.BufferGeometry[] = [];
  private characterMats: THREE.Material[] = [];
  private playerBobBaseColor = 0xfbbf24;
  private playerBobBaseEmissive = 0xf59e0b;
  private playerSquashY = 1;
  private playerSquashVel = 0;
  private playerTargetYaw = 0;
  private currentTileIndex = 0;

  private selectionReticle!: THREE.Mesh;
  private reticleMat!: THREE.MeshBasicMaterial;

  // Ambient floating world geometry
  private envRings: THREE.Mesh[] = [];
  private envPillarsMesh!: THREE.InstancedMesh;
  private starPoints!: THREE.Points;

  // Pooled particle system
  private particles: Particle[] = [];
  private particleGeo!: THREE.BufferGeometry;
  private particlePosAttr!: THREE.BufferAttribute;
  private particleColAttr!: THREE.BufferAttribute;
  private particlePoints!: THREE.Points;

  // Raycaster & input tracking
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private pointerDownTime = 0;
  private hoveredTileIndex = -1;
  private lastHoverCheck = 0;
  private userControllingCamera = false;

  // Jump physics
  private jump: JumpState = {
    active: false,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    elapsed: 0,
    duration: 0.28,
    arcHeight: 1.35,
    onComplete: null,
  };

  // Game logic state
  private phase: GamePhase = 'idle';
  private level = 1;
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private maxLives = 3;
  private streak = 0;
  private gridCols = 3;
  private gridRows = 3;
  private gridSpacing = 2.45;
  private gridTileSize = 1.88;
  private tileScale = 1;
  private camFitDist = 13.6;
  private camFitTimer = 0;
  private camOffset = new THREE.Vector3();
  private camPreset: 'default' | 'top' | 'side' | 'low' = 'default';
  private pixelCap = 2;
  private qualityFrames = 0;
  private qualityTime = 0;
  private qualityChecked = false;
  private sequence: number[] = [];
  private progressIndex = 0;
  private replayCount = 0;
  private maxReplaysPerLevel = 2;
  private selectedTileIndex = 4;
  private lastEventMessage = 'Press Play to watch the glowing sequence';
  private lastLevelBonus = 0;
  private sequenceTimers: number[] = [];

  private listeners: Set<SnapshotListener> = new Set();
  private hooks: GameHookCallbacks;

  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];
  private envMapTexture: THREE.Texture | null = null;

  constructor(container: HTMLElement, hooks: GameHookCallbacks = {}) {
    this.container = container;
    this.hooks = hooks;
    this.isSoftwareGl = detectSoftwareGl();
    this.lowEnd = this.isSoftwareGl || detectLowEnd();

    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_STORAGE_KEY) || '0');
      this.highScore = Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      this.highScore = 0;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowEnd,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.getPixelRatio());
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.lowEnd;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090f24);
    this.scene.fog = new THREE.FogExp2(0x0b122b, 0.017);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 180);
    this.camera.position.set(0, 8.6, 10.6);

    // Studio environment reflections
    // (kamzor / purane phones par skip ya fail ho to game phir bhi chalti hai)
    if (!this.lowEnd) {
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.envMapTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        this.scene.environment = this.envMapTexture;
        pmrem.dispose();
      } catch {
        this.envMapTexture = null;
      }
    }

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.lowEnd;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 19;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = 1.18;
    this.controls.target.set(0, 0.3, 0);

    this.controls.addEventListener('start', this.onControlsStart);
    this.controls.addEventListener('end', this.onControlsEnd);

    // Textures
    this.tileSurfaceTex = createTileSurfaceTexture();
    this.tileSurfaceTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.contactShadowTex = createContactShadowTexture();
    this.particleTex = createParticleTexture();

    // Raycaster only checks layer 1 (hit proxies)
    this.raycaster.layers.set(1);

    this.setupLighting();
    this.setupEnvironmentBackdrop();
    this.scene.add(this.tileGroup);
    this.buildSelectionReticle();
    this.buildPlayerCharacter();
    this.setupParticlePool();
    this.rebuildGrid(3, 3);
    this.fitCameraToGrid(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
    this.emitSnapshot();
  }

  private setupLighting(): void {
    // Cool sky / warm indigo ground hemisphere fill
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.85);
    this.hemiLight = hemi;
    this.scene.add(hemi);

    // Warm key directional light
    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.9);
    keyLight.position.set(7, 14, 8);
    this.keyLight = keyLight;
    keyLight.castShadow = !this.lowEnd;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 36;
    const d = 9;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // Cool neon cyan/violet rim backlight
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    this.rimLight = rimLight;
    rimLight.position.set(-8, 6, -10);
    this.scene.add(rimLight);
  }

  private setupEnvironmentBackdrop(): void {
    // Stylized gradient sky dome
    const skyGeo = new THREE.SphereGeometry(85, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x070b1a) },
        uMidColor: { value: new THREE.Color(0x161c42) },
        uHorizonColor: { value: new THREE.Color(0x1b3b6f) },
        uBottomColor: { value: new THREE.Color(0x090d1f) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = uHorizonColor;
          if (h >= 0.0) {
            col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.38, h));
            col = mix(col, uTopColor, smoothstep(0.32, 0.92, h));
          } else {
            col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.45, h));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyUniforms = skyMat.uniforms as unknown as SkyUniforms;
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(skyMesh);
    this.disposableGeometries.push(skyGeo);
    this.disposableMaterials.push(skyMat);

    // Starfield points
    const starCount = this.lowEnd ? 120 : 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 1.6 - 0.6); // mostly upper hemisphere
      const r = 54 + Math.random() * 20;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.starMat = starMat;
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starPoints);
    this.disposableGeometries.push(starGeo);
    this.disposableMaterials.push(starMat);

    // Orbiting neon horizon rings below the arena
    const ringConfigs = [
      { radius: 13.5, tube: 0.055, y: -3.2, color: 0x38bdf8, opacity: 0.32 },
      { radius: 18.0, tube: 0.045, y: -5.4, color: 0xa78bfa, opacity: 0.24 },
      { radius: 24.0, tube: 0.06, y: -8.0, color: 0x22d3ee, opacity: 0.18 },
    ];
    ringConfigs.forEach((cfg, idx) => {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 96);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = Math.PI / 2 + (idx % 2 === 0 ? 0.04 : -0.05);
      ring.position.y = cfg.y;
      this.scene.add(ring);
      this.envRings.push(ring);
      this.ringMats.push(mat);
      this.disposableGeometries.push(geo);
      this.disposableMaterials.push(mat);
    });

    // Distant floating crystalline monoliths via InstancedMesh (>20 repeated items)
    const pillarCount = 32;
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.78, 3.8, 6);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.5,
      emissive: 0x0f172a,
    });
    this.envPillarsMesh = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2 + (i % 3) * 0.14;
      const dist = 16 + (i % 5) * 3.8;
      const y = -6.5 - (i % 4) * 1.9;
      dummy.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      const s = 0.75 + (i % 4) * 0.28;
      dummy.scale.set(s, s * (0.9 + (i % 3) * 0.35), s);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      this.envPillarsMesh.setMatrixAt(i, dummy.matrix);

      _colorA.setHSL(0.54 + (i % 6) * 0.045, 0.65, 0.34);
      this.envPillarsMesh.setColorAt(i, _colorA);
    }
    this.envPillarsMesh.instanceMatrix.needsUpdate = true;
    if (this.envPillarsMesh.instanceColor) {
      this.envPillarsMesh.instanceColor.needsUpdate = true;
    }
    this.envPillarsMesh.computeBoundingSphere();
    this.scene.add(this.envPillarsMesh);
    this.disposableGeometries.push(pillarGeo);
    this.disposableMaterials.push(pillarMat);
  }

  private buildSelectionReticle(): void {
    const reticleGeo = new THREE.RingGeometry(0.86, 0.98, 4);
    reticleGeo.rotateZ(Math.PI / 4);
    reticleGeo.rotateX(-Math.PI / 2);
    this.reticleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.selectionReticle = new THREE.Mesh(reticleGeo, this.reticleMat);
    this.selectionReticle.position.y = 0.24;
    this.selectionReticle.visible = false;
    this.scene.add(this.selectionReticle);
    this.disposableGeometries.push(reticleGeo);
    this.disposableMaterials.push(this.reticleMat);
  }

  private buildPlayerCharacter(): void {
    // Bottom-center pivot at y = 0 (sits flush on tile top surface)
    this.playerRoot.position.set(0, 0.18, 0);
    this.scene.add(this.playerRoot);
    this.playerRoot.add(this.playerVisual);

    // Contact shadow grounding plane beneath player
    const shadowPlaneGeo = new THREE.PlaneGeometry(0.95, 0.95);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    this.playerContactShadow = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    this.playerContactShadow.position.y = 0.025;
    this.playerRoot.add(this.playerContactShadow);

    this.disposableGeometries.push(shadowPlaneGeo);
    this.disposableMaterials.push(shadowPlaneMat);

    this.buildCharacterVisual(getCharacter(this.characterId));
  }

  private buildAnimalVisual(def: CharacterDef): void {
    const pal = def.palette;
    if (!pal) return;
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const std = (color: number, rough = 0.5, metal = 0.05) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      mats.push(m);
      return m;
    };
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      geos.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.playerVisual.add(m);
      return m;
    };
    const ball = (r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
      const m = add(new THREE.SphereGeometry(r, 20, 16), mat, x, y, z);
      m.scale.set(sx, sy, sz);
      return m;
    };

    const bodyMat = std(pal.body);
    const bellyMat = std(pal.belly);
    const feetMat = std(pal.feet);
    const accentMat = std(pal.accent);
    const whiteMat = std(0xffffff, 0.25);
    const darkMat = std(0x111827, 0.25, 0.2);
    const pinkMat = std(0xf9a8d4, 0.5);
    const mouthMat = std(0x7f1d1d, 0.5);
    this.playerBobBaseColor = pal.cheek;
    this.playerBobBaseEmissive = pal.cheek;
    this.playerAntennaBobMat = new THREE.MeshStandardMaterial({
      color: pal.cheek,
      emissive: pal.cheek,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });
    mats.push(this.playerAntennaBobMat);

    const smile = (y: number, z: number, r: number) => {
      const g = new THREE.TorusGeometry(r, 0.014, 8, 20, Math.PI);
      const m = add(g, mouthMat, 0, y, z);
      m.rotation.z = Math.PI; // curve downward = smile
    };
    const cheeks = (x: number, y: number, z: number) => {
      const l = ball(0.055, this.playerAntennaBobMat, -x, y, z, 1, 0.7, 0.5);
      l.castShadow = false;
      ball(0.055, this.playerAntennaBobMat, x, y, z, 1, 0.7, 0.5);
    };

    if (def.kind === 'frog') {
      const body = ball(0.42, bodyMat, 0, 0.36, 0, 1.05, 0.82, 1.0);
      body.castShadow = true;
      body.receiveShadow = true;
      ball(0.3, bellyMat, 0, 0.28, 0.26, 1.0, 0.85, 0.55);
      const foot = (x: number, z: number, sx: number, sz: number) => {
        const f = ball(0.16, feetMat, x, 0.06, z, sx, 0.38, sz);
        f.castShadow = true;
      };
      foot(-0.34, -0.02, 1.2, 1.7);
      foot(0.34, -0.02, 1.2, 1.7);
      foot(-0.17, 0.36, 0.9, 1.1);
      foot(0.17, 0.36, 0.9, 1.1);
      // Big bulging eyes on top
      ball(0.15, whiteMat, -0.2, 0.72, 0.16).castShadow = true;
      ball(0.15, whiteMat, 0.2, 0.72, 0.16).castShadow = true;
      this.playerEyeLeft = ball(0.075, darkMat, -0.2, 0.73, 0.29);
      this.playerEyeRight = ball(0.075, darkMat, 0.2, 0.73, 0.29);
      smile(0.36, 0.39, 0.15);
      cheeks(0.28, 0.4, 0.34);
    } else {
      // Shared round body, belly patch, feet, eyes
      const big = def.kind === 'elephant' ? 1.06 : 1;
      const body = ball(0.42 * big, bodyMat, 0, 0.4, 0, 1, 0.92, 0.98);
      body.castShadow = true;
      body.receiveShadow = true;
      ball(0.28, bellyMat, 0, 0.3, 0.28, 1, 0.85, 0.5);
      const foot = (x: number) => {
        const f = ball(0.13, feetMat, x, 0.07, 0.14, 1, 0.5, 1.3);
        f.castShadow = true;
      };
      foot(-0.2);
      foot(0.2);
      if (def.kind === 'panda') {
        // black eye patches sit behind the eyes
        const pl = ball(0.1, accentMat, -0.16, 0.55, 0.31, 0.95, 1.3, 0.7);
        pl.rotation.z = -0.3;
        const pr = ball(0.1, accentMat, 0.16, 0.55, 0.31, 0.95, 1.3, 0.7);
        pr.rotation.z = 0.3;
      }
      ball(0.085, whiteMat, -0.16, 0.56, 0.34);
      ball(0.085, whiteMat, 0.16, 0.56, 0.34);
      this.playerEyeLeft = ball(0.048, darkMat, -0.16, 0.56, 0.41);
      this.playerEyeRight = ball(0.048, darkMat, 0.16, 0.56, 0.41);
      cheeks(0.28, 0.43, 0.33);

      if (def.kind === 'cat') {
        const ear = (x: number, tilt: number) => {
          const e = add(new THREE.ConeGeometry(0.13, 0.25, 4), bodyMat, x, 0.88, 0);
          e.rotation.z = tilt;
          e.castShadow = true;
          const inner = add(new THREE.ConeGeometry(0.07, 0.16, 4), accentMat, x * 0.98, 0.87, 0.04);
          inner.rotation.z = tilt;
        };
        ear(-0.22, 0.35);
        ear(0.22, -0.35);
        ball(0.04, accentMat, 0, 0.47, 0.385, 1.2, 0.8, 0.8);
        smile(0.43, 0.385, 0.06);
        for (const side of [-1, 1]) {
          for (const dy of [-0.03, 0.03]) {
            const w = add(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 5), whiteMat, side * 0.33, 0.44 + dy, 0.33);
            w.rotation.z = Math.PI / 2;
            w.rotation.y = side * (0.35 + dy * 4);
          }
        }
        const tail = add(new THREE.CapsuleGeometry(0.045, 0.34, 4, 8), bodyMat, 0.3, 0.42, -0.4);
        tail.rotation.z = -0.7;
        tail.rotation.x = -0.4;
      } else if (def.kind === 'dog') {
        const ear = (x: number, tilt: number) => {
          const e = ball(0.15, accentMat, x, 0.64, 0.04, 0.5, 1.25, 0.8);
          e.rotation.z = tilt;
          e.castShadow = true;
        };
        ear(-0.39, 0.22);
        ear(0.39, -0.22);
        ball(0.17, bellyMat, 0, 0.42, 0.38, 1, 0.75, 0.9);
        ball(0.055, darkMat, 0, 0.48, 0.53, 1.2, 0.8, 0.9);
        ball(0.045, pinkMat, 0, 0.33, 0.5, 0.8, 0.5, 1.1);
        const tail = add(new THREE.CapsuleGeometry(0.045, 0.26, 4, 8), bodyMat, 0, 0.48, -0.42);
        tail.rotation.x = -0.9;
      } else if (def.kind === 'elephant') {
        const ear = (x: number) => {
          const e = ball(0.25, bodyMat, x, 0.55, 0.02, 0.22, 1, 0.9);
          e.castShadow = true;
          ball(0.18, accentMat, x * 1.08, 0.55, 0.05, 0.18, 0.8, 0.7);
        };
        ear(-0.43);
        ear(0.43);
        // trunk: forward then down
        const t1 = add(new THREE.CapsuleGeometry(0.075, 0.18, 4, 10), bodyMat, 0, 0.42, 0.5);
        t1.rotation.x = Math.PI / 2 - 0.25;
        const t2 = add(new THREE.CapsuleGeometry(0.065, 0.2, 4, 10), bodyMat, 0, 0.27, 0.6);
        t2.rotation.x = -0.15;
        // tusks
        for (const side of [-1, 1]) {
          const tusk = add(new THREE.ConeGeometry(0.03, 0.15, 8), whiteMat, side * 0.12, 0.36, 0.5);
          tusk.rotation.x = Math.PI / 2 - 0.5;
          tusk.rotation.z = side * -0.25;
        }
      } else if (def.kind === 'panda') {
        ball(0.11, accentMat, -0.27, 0.82, -0.02).castShadow = true;
        ball(0.11, accentMat, 0.27, 0.82, -0.02).castShadow = true;
        ball(0.04, darkMat, 0, 0.47, 0.385, 1.2, 0.8, 0.8);
        smile(0.43, 0.385, 0.07);
        // black arms
        for (const side of [-1, 1]) {
          const arm = ball(0.12, accentMat, side * 0.4, 0.3, 0.1, 0.8, 1.2, 0.8);
          arm.rotation.z = side * -0.3;
        }
      }
    }

    this.characterGeos.push(...geos);
    this.characterMats.push(...mats);
  }

  /** Swap the hopping character (robot or one of the frogs). */
  public setCharacter(id: string): void {
    if (this.disposed) return;
    const def = getCharacter(id);
    this.characterId = def.id;
    while (this.playerVisual.children.length > 0) {
      this.playerVisual.remove(this.playerVisual.children[0]);
    }
    this.characterGeos.forEach((g) => g.dispose());
    this.characterMats.forEach((m) => m.dispose());
    this.characterGeos = [];
    this.characterMats = [];
    this.buildCharacterVisual(def);
    // Little celebratory hop so the change is visible
    this.playerSquashY = 1.24;
    this.playerSquashVel = 0;
  }

  private buildCharacterVisual(def: CharacterDef): void {
    if (def.kind !== 'robot' && def.palette) {
      this.buildAnimalVisual(def);
    } else {
      this.buildRobotVisual();
    }
  }

  private buildRobotVisual(): void {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.14,
      metalness: 0.88,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.3,
      metalness: 0.65,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    this.playerBobBaseColor = 0xfbbf24;
    this.playerBobBaseEmissive = 0xf59e0b;
    this.playerAntennaBobMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    });

    // 1. Left & right springy feet (bottom sits at y = 0)
    const footGeo = new THREE.CapsuleGeometry(0.11, 0.12, 6, 12);
    footGeo.rotateX(Math.PI / 2);
    const leftFoot = new THREE.Mesh(footGeo, accentMat);
    leftFoot.position.set(-0.18, 0.11, 0.04);
    leftFoot.castShadow = true;
    const rightFoot = new THREE.Mesh(footGeo, accentMat);
    rightFoot.position.set(0.18, 0.11, 0.04);
    rightFoot.castShadow = true;
    this.playerVisual.add(leftFoot, rightFoot);

    // 2. Main sculpted rounded pod body (LatheGeometry)
    const lathePts = [
      new THREE.Vector2(0.0, 0.16),
      new THREE.Vector2(0.28, 0.18),
      new THREE.Vector2(0.39, 0.34),
      new THREE.Vector2(0.41, 0.56),
      new THREE.Vector2(0.35, 0.78),
      new THREE.Vector2(0.21, 0.92),
      new THREE.Vector2(0.0, 0.96),
    ];
    const bodyGeo = new THREE.LatheGeometry(lathePts, 24);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    this.playerVisual.add(bodyMesh);

    // 3. Recessed glossy visor faceplate
    const visorGeo = new THREE.BoxGeometry(0.5, 0.25, 0.18);
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.set(0, 0.62, 0.31);
    visorMesh.castShadow = true;
    this.playerVisual.add(visorMesh);

    // 4 & 5. Glowing expressive eyes
    const eyeGeo = new THREE.SphereGeometry(0.058, 12, 12);
    this.playerEyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
    this.playerEyeLeft.scale.set(0.9, 1.25, 0.55);
    this.playerEyeLeft.position.set(-0.11, 0.63, 0.405);
    this.playerEyeRight = new THREE.Mesh(eyeGeo, eyeMat);
    this.playerEyeRight.scale.set(0.9, 1.25, 0.55);
    this.playerEyeRight.position.set(0.11, 0.63, 0.405);
    this.playerVisual.add(this.playerEyeLeft, this.playerEyeRight);

    // 6 & 7. Beveled side ear-fins
    const finShape = new THREE.Shape();
    finShape.moveTo(0, -0.14);
    finShape.lineTo(0.16, -0.04);
    finShape.lineTo(0.12, 0.18);
    finShape.lineTo(0, 0.12);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    finGeo.center();
    const leftFin = new THREE.Mesh(finGeo, accentMat);
    leftFin.position.set(-0.42, 0.56, 0);
    leftFin.rotation.y = Math.PI;
    leftFin.castShadow = true;
    const rightFin = new THREE.Mesh(finGeo, accentMat);
    rightFin.position.set(0.42, 0.56, 0);
    rightFin.castShadow = true;
    this.playerVisual.add(leftFin, rightFin);

    // 8 & 9. Antenna stem + glowing bobble orb
    const stemGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.24, 10);
    const stemMesh = new THREE.Mesh(stemGeo, visorMat);
    stemMesh.position.set(0, 1.06, -0.02);
    const bobGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const bobMesh = new THREE.Mesh(bobGeo, this.playerAntennaBobMat);
    bobMesh.position.set(0, 1.2, -0.02);
    this.playerVisual.add(stemMesh, bobMesh);

    this.characterGeos.push(footGeo, bodyGeo, visorGeo, eyeGeo, finGeo, stemGeo, bobGeo);
    this.characterMats.push(bodyMat, visorMat, accentMat, eyeMat, this.playerAntennaBobMat);
  }

  private setupParticlePool(): void {
    const count = 160;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -999; // hidden off-screen
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        color: new THREE.Color(0xffffff),
        life: 0,
        maxLife: 0.6,
        size: 1,
      });
    }

    this.particleGeo = new THREE.BufferGeometry();
    this.particlePosAttr = new THREE.BufferAttribute(positions, 3);
    this.particleColAttr = new THREE.BufferAttribute(colors, 3);
    this.particleGeo.setAttribute('position', this.particlePosAttr);
    this.particleGeo.setAttribute('color', this.particleColAttr);

    const pMat = new THREE.PointsMaterial({
      size: 0.28,
      map: this.particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particlePoints = new THREE.Points(this.particleGeo, pMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
    this.disposableGeometries.push(this.particleGeo);
    this.disposableMaterials.push(pMat);
  }

  private spawnBurst(origin: THREE.Vector3, hexColor: number | THREE.Color, amount = 18): void {
    let spawned = 0;
    _colorB.set(hexColor);
    for (let i = 0; i < this.particles.length && spawned < amount; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(
          origin.x + (Math.random() - 0.5) * 0.45,
          origin.y + 0.25,
          origin.z + (Math.random() - 0.5) * 0.45
        );
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 2.8;
        p.vel.set(
          Math.cos(angle) * speed,
          2.2 + Math.random() * 2.8,
          Math.sin(angle) * speed
        );
        p.color.copy(_colorB);
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.35;
        spawned++;
      }
    }
  }

  private rebuildGrid(cols: number, rows: number): void {
    // Clear existing tiles
    this.tiles.forEach((t) => {
      this.tileGroup.remove(t.group);
      this.tileGroup.remove(t.hitProxy);
      t.deckMat.dispose();
      t.padMat.dispose();
      t.beaconMat.dispose();
    });
    this.tiles = [];
    this.hitMeshes = [];
    this.gridCols = cols;
    this.gridRows = rows;

    // Width hamesha ek jaisi: zyada columns = chhote blocks
    const spacing = Math.min(2.45, 7.35 / cols);
    const tileSize = spacing * 0.767;
    const offsetX = ((cols - 1) * spacing) / 2;
    const offsetZ = ((rows - 1) * spacing) / 2;
    this.gridSpacing = spacing;
    this.gridTileSize = tileSize;
    this.tileScale = tileSize / 1.88;
    this.playerRoot.scale.setScalar(Math.max(0.7, Math.min(1, (spacing / 2.45) * 1.12)));

    // Shared geometries for current grid size
    const deckShape = createRoundedSquareShape(tileSize, 0.26);
    const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    deckGeo.rotateX(Math.PI / 2);

    const padShape = createRoundedSquareShape(tileSize * 0.72, 0.16);
    const padGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    padGeo.rotateX(Math.PI / 2);

    const basePodGeo = new THREE.CylinderGeometry(
      tileSize * 0.46,
      tileSize * 0.28,
      0.24,
      8
    );
    const beaconGeo = new THREE.RingGeometry(tileSize * 0.44, tileSize * 0.54, 24);
    beaconGeo.rotateX(-Math.PI / 2);
    const hitGeo = new THREE.BoxGeometry(tileSize + 0.14, 0.65, tileSize + 0.14);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.22,
      metalness: 0.85,
    });

    this.disposableGeometries.push(deckGeo, padGeo, basePodGeo, beaconGeo, hitGeo);
    this.disposableMaterials.push(hitMat, trimMat);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const index = r * cols + c;
        const x = c * spacing - offsetX;
        const z = r * spacing - offsetZ;
        const palette = this.theme.tiles;
        const baseColor = new THREE.Color(palette[index % palette.length]);

        const group = new THREE.Group();
        group.position.set(x, 0, z);

        // 1. Primary deck
        const deckMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          map: this.tileSurfaceTex,
          roughness: 0.36,
          metalness: 0.28,
          emissive: baseColor.clone().multiplyScalar(0.18),
          emissiveIntensity: 0.7,
        });
        const deckMesh = new THREE.Mesh(deckGeo, deckMat);
        deckMesh.position.y = 0.14;
        deckMesh.castShadow = true;
        deckMesh.receiveShadow = true;
        group.add(deckMesh);

        // 2. Inner glowing energy pad (offset >= 0.025 above deck top)
        const padMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.24,
          metalness: 0.15,
          emissive: baseColor,
          emissiveIntensity: 0.38,
        });
        const padMesh = new THREE.Mesh(padGeo, padMat);
        padMesh.position.y = 0.21;
        padMesh.receiveShadow = true;
        group.add(padMesh);

        // 3. Underside metallic thruster pod
        const podMesh = new THREE.Mesh(basePodGeo, trimMat);
        podMesh.position.y = -0.22;
        podMesh.castShadow = true;
        group.add(podMesh);

        // 4. Vertical pulse beacon ring
        const beaconMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const beaconRing = new THREE.Mesh(beaconGeo, beaconMat);
        beaconRing.position.y = 0.25;
        group.add(beaconRing);

        // 5. Raycast hit proxy on layer 1
        const hitProxy = new THREE.Mesh(hitGeo, hitMat);
        hitProxy.position.set(x, 0.05, z);
        hitProxy.layers.set(1);
        hitProxy.userData.tileIndex = index;

        this.tileGroup.add(group);
        this.tileGroup.add(hitProxy);
        this.hitMeshes.push(hitProxy);

        this.tiles.push({
          index,
          row: r,
          col: c,
          basePos: new THREE.Vector3(x, 0, z),
          baseColor,
          group,
          deckMat,
          padMat,
          beaconRing,
          beaconMat,
          hitProxy,
          glowAmount: 0,
          pressOffset: 0,
          pressVelocity: 0,
          hoverAmount: 0,
          bobPhase: (r * 0.7 + c * 0.9),
        });
      }
    }

    // Center player on center tile
    const centerIdx = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    this.currentTileIndex = centerIdx;
    this.selectedTileIndex = centerIdx;
    const centerTile = this.tiles[centerIdx];
    this.playerRoot.position.set(centerTile.basePos.x, 0.22, centerTile.basePos.z);
    this.updateReticleVisual();
  }

  private clearSequenceTimers(): void {
    this.sequenceTimers.forEach((id) => window.clearTimeout(id));
    this.sequenceTimers = [];
  }

  // ---- Mission theme (background + tile colors) ----
  private applyTheme(level: number, instant = false): void {
    // World theme (Space/Ocean/Airport/Desert) ho to uska fixed look, warna level-wise rang
    const world = getWorldTheme(this.worldId);
    const idx = world.look
      ? 1000 + WORLD_THEMES.indexOf(world)
      : (level - 1) % LEVEL_THEMES.length;
    if (idx === this.themeIndex && !instant) return;
    this.themeIndex = idx;
    this.theme = world.look ?? LEVEL_THEMES[idx];
    const th = this.theme;
    this.hemiSkyTarget.set(world.hemiSky);
    this.hemiGroundTarget.set(world.hemiGround);
    this.rimTarget.set(world.rim);
    this.keyTarget.set(world.key);

    this.fogTarget.set(th.fog);
    th.sky.forEach((hex, i) => this.skyTargets[i].set(hex));
    this.starTarget.set(th.star);
    th.rings.forEach((hex, i) => this.ringTargets[i].set(hex));
    this.tileTargets = th.tiles.map((hex) => new THREE.Color(hex));
    this.pillarHueTarget = th.pillarHue;

    if (instant) {
      this.themeBlend = 0.0001; // ek frame mein snap
    } else {
      this.themeBlend = 1.8; // ~2 second smooth transition
    }
  }

  /** Poore scene ka theme badalna (scenery + rang). instant=true ho to bina transition. */
  public setWorldTheme(id: string, instant = false): void {
    if (this.disposed) return;
    const world = getWorldTheme(id);
    if (world.id === this.worldId) return;
    this.worldId = world.id;

    if (this.scenery) {
      this.scene.remove(this.scenery.group);
      this.scenery.dispose();
      this.scenery = null;
    }
    try {
      const next = buildScenery(world.id, this.lowEnd);
      if (next) {
        this.scenery = next;
        this.scene.add(next.group);
      }
    } catch (err) {
      console.error('Theme scenery failed', err);
    }

    this.starPoints.visible = world.showStars;
    this.envRings.forEach((r) => {
      r.visible = world.showRings;
    });
    this.envPillarsMesh.visible = world.showPillars;
    (this.scene.fog as THREE.FogExp2).density = world.fogDensity ?? 0.017;
    this.applyTheme(this.level, instant);
  }

  private updateThemeBlend(dt: number): void {
    if (this.themeBlend <= 0) return;
    this.themeBlend -= dt;
    const done = this.themeBlend <= 0;
    const k = done ? 1 : 1 - Math.exp(-4.5 * dt);

    this.hemiLight.color.lerp(this.hemiSkyTarget, k);
    this.hemiLight.groundColor.lerp(this.hemiGroundTarget, k);
    this.rimLight.color.lerp(this.rimTarget, k);
    this.keyLight.color.lerp(this.keyTarget, k);
    (this.scene.background as THREE.Color).lerp(this.fogTarget, k);
    (this.scene.fog as THREE.FogExp2).color.lerp(this.fogTarget, k);

    const u = this.skyUniforms;
    u.uTopColor.value.lerp(this.skyTargets[0], k);
    u.uMidColor.value.lerp(this.skyTargets[1], k);
    u.uHorizonColor.value.lerp(this.skyTargets[2], k);
    u.uBottomColor.value.lerp(this.skyTargets[3], k);

    this.starMat.color.lerp(this.starTarget, k);
    this.ringMats.forEach((m, i) => m.color.lerp(this.ringTargets[i], k));

    this.pillarHue += (this.pillarHueTarget - this.pillarHue) * k;
    const pillars = this.envPillarsMesh;
    for (let i = 0; i < pillars.count; i++) {
      _colorA.setHSL((this.pillarHue + (i % 6) * 0.045) % 1, 0.65, 0.34);
      pillars.setColorAt(i, _colorA);
    }
    if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;

    const palette = this.tileTargets;
    for (const t of this.tiles) {
      t.baseColor.lerp(palette[t.index % palette.length], k);
      t.padMat.color.copy(t.baseColor);
      t.padMat.emissive.copy(t.baseColor);
      t.beaconMat.color.copy(t.baseColor);
      t.deckMat.emissive.copy(t.baseColor).multiplyScalar(0.18);
    }
  }


  public startNewGame(): void {
    soundEngine.unlock();
    this.clearSequenceTimers();
    this.jump.active = false;
    this.level = 1;
    this.score = 0;
    this.lives = this.maxLives;
    this.streak = 0;
    this.replayCount = 0;
    this.lastLevelBonus = 0;

    const [gc, gr] = gridForLevel(1);
    if (this.gridCols !== gc || this.gridRows !== gr) {
      this.rebuildGrid(gc, gr);
      this.fitCameraToGrid(false);
    } else {
      const centerIdx = Math.floor(gr / 2) * gc + Math.floor(gc / 2);
      this.currentTileIndex = centerIdx;
      this.selectedTileIndex = centerIdx;
      const t = this.tiles[centerIdx];
      this.playerRoot.position.set(t.basePos.x, 0.22, t.basePos.z);
    }

    this.startLevelSequence(true);
  }

  public startNextLevel(): void {
    if (this.phase !== 'level_clear') return;
    soundEngine.unlock();
    this.level += 1;
    this.startLevelSequence(true);
  }

  public continueAfterRewardedAd(extraLives = 1): void {
    if (this.phase !== 'game_over') return;
    soundEngine.unlock();
    soundEngine.playExtraLife();
    this.lives = Math.min(this.maxLives, Math.max(1, extraLives));
    this.replayCount = 0;
    this.progressIndex = 0;
    this.lastEventMessage = `+${extraLives} Life restored! Watch the pattern`;
    this.startLevelSequence(false);
  }

  public replaySequence(): void {
    if (this.phase !== 'playing') return;
    if (this.replayCount >= this.maxReplaysPerLevel) return;

    soundEngine.unlock();
    this.replayCount += 1;
    this.progressIndex = 0;
    this.lastEventMessage = 'Replaying sequence...';
    this.startLevelSequence(false);
  }

  private generateSequenceForLevel(level: number): number[] {
    const length = Math.min(14, level + 2);
    const totalTiles = this.gridCols * this.gridRows;
    const seq: number[] = [];
    for (let i = 0; i < length; i++) {
      let next = Math.floor(Math.random() * totalTiles);
      // Avoid 3 identical tiles in a row for cleaner musical variety
      if (i >= 2 && next === seq[i - 1] && next === seq[i - 2]) {
        next = (next + 1 + Math.floor(Math.random() * (totalTiles - 1))) % totalTiles;
      }
      seq.push(next);
    }
    return seq;
  }

  private startLevelSequence(generateNew: boolean): void {
    this.clearSequenceTimers();
    if (generateNew) this.applyTheme(this.level);
    const [tc, tr] = gridForLevel(this.level);
    if (tc !== this.gridCols || tr !== this.gridRows) {
      this.rebuildGrid(tc, tr);
      this.fitCameraToGrid(false);
    }

    if (generateNew) {
      this.sequence = this.generateSequenceForLevel(this.level);
      this.replayCount = 0;
    }

    this.progressIndex = 0;
    this.phase = 'watching';
    this.selectionReticle.visible = false;
    this.lastEventMessage = `Level ${this.level}: Watch & listen (${this.sequence.length} hops)`;
    this.emitSnapshot();

    // Speed scales smoothly with level
    const stepMs = Math.max(290, 620 - (this.level - 1) * 32);
    const litDurationMs = Math.max(210, stepMs * 0.72);
    const initialDelay = 520;

    this.sequence.forEach((tileIdx, stepIdx) => {
      const tOn = window.setTimeout(() => {
        if (this.disposed || this.phase !== 'watching') return;
        const tile = this.tiles[tileIdx];
        if (!tile) return;
        tile.glowAmount = 1.0;
        tile.pressVelocity = -1.6;
        this.spawnBurst(tile.basePos, tile.baseColor, 12);
        soundEngine.playTileNote(tileIdx, stepIdx, this.sequence.length);
      }, initialDelay + stepIdx * stepMs);

      const tOff = window.setTimeout(() => {
        if (this.disposed) return;
        const tile = this.tiles[tileIdx];
        if (tile) {
          tile.glowAmount = Math.min(tile.glowAmount, 0.2);
        }
      }, initialDelay + stepIdx * stepMs + litDurationMs);

      this.sequenceTimers.push(tOn, tOff);
    });

    const tDone = window.setTimeout(() => {
      if (this.disposed || this.phase !== 'watching') return;
      this.phase = 'playing';
      this.selectionReticle.visible = true;
      this.updateReticleVisual();
      this.lastEventMessage = 'Your turn! Hop the sequence in order';
      this.emitSnapshot();
    }, initialDelay + this.sequence.length * stepMs + 220);

    this.sequenceTimers.push(tDone);
  }

  public attemptTileHop(tileIndex: number): void {
    if (this.phase !== 'playing' || this.jump.active) return;
    const tile = this.tiles[tileIndex];
    if (!tile) return;

    soundEngine.unlock();
    this.selectedTileIndex = tileIndex;
    this.updateReticleVisual();

    const expectedTileIndex = this.sequence[this.progressIndex];
    const isCorrect = tileIndex === expectedTileIndex;

    // Launch smooth parabolic jump arc
    this.startJumpToTile(tile, () => {
      if (this.disposed) return;

      if (isCorrect) {
        tile.glowAmount = 1.0;
        tile.pressVelocity = -3.4;
        this.spawnBurst(tile.basePos, tile.baseColor, 20);
        soundEngine.playTileNote(tileIndex, this.progressIndex, this.sequence.length);

        this.progressIndex += 1;
        this.streak += 1;
        const points = 25 * this.level + Math.min(100, this.streak * 5);
        this.score += points;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          try {
            localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(this.highScore));
          } catch {
            // ignore storage failure
          }
        }

        if (this.progressIndex >= this.sequence.length) {
          // Level Cleared — pause for player to start Next Mission
          this.phase = 'level_clear';
          this.selectionReticle.visible = false;
          const bonus = 100 * this.level;
          this.lastLevelBonus = bonus;
          this.score += bonus;
          if (this.score > this.highScore) {
            this.highScore = this.score;
            try {
              localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(this.highScore));
            } catch {
              // ignore storage failure
            }
          }
          this.lastEventMessage = `Mission ${this.level} complete! +${bonus} bonus`;
          soundEngine.playLevelClear();

          // Celebratory multi-tile burst
          this.tiles.forEach((t, idx) => {
            if (idx % 2 === 0) {
              t.glowAmount = 0.85;
              this.spawnBurst(t.basePos, t.baseColor, 8);
            }
          });

          this.emitSnapshot();
          this.hooks.onLevelClear?.(this.getSnapshot());
        } else {
          this.lastEventMessage = `Nice hop! ${this.progressIndex} / ${this.sequence.length}`;
          this.emitSnapshot();
        }
      } else {
        // Mistake!
        soundEngine.playWrong();
        tile.pressVelocity = -4.0;
        tile.glowAmount = 0.9;
        this.spawnBurst(tile.basePos, 0xef4444, 22);
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.selectionReticle.visible = false;

        if (this.lives <= 0) {
          this.phase = 'game_over';
          this.lastEventMessage = 'Out of lives! Watch an ad to continue or restart';
          this.emitSnapshot();
          this.hooks.onGameOver?.(this.getSnapshot());
        } else {
          this.phase = 'mistake';
          this.lastEventMessage = `Wrong tile! ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left — replaying sequence`;
          this.emitSnapshot();
          const retryTimer = window.setTimeout(() => {
            if (this.disposed) return;
            this.startLevelSequence(false);
          }, 1100);
          this.sequenceTimers.push(retryTimer);
        }
      }
    });
  }

  private startJumpToTile(tile: TileEntity, onComplete: () => void): void {
    const startPos = this.playerRoot.position.clone();
    const endPos = new THREE.Vector3(tile.basePos.x, 0.22, tile.basePos.z);

    const dx = endPos.x - startPos.x;
    const dz = endPos.z - startPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.05) {
      this.playerTargetYaw = Math.atan2(dx, dz);
    }

    // Stretch vertically on launch
    this.playerSquashY = 1.24;
    this.playerSquashVel = 0;
    soundEngine.playJump();

    this.jump = {
      active: true,
      startPos,
      endPos,
      elapsed: 0,
      duration: Math.min(0.38, 0.22 + dist * 0.025),
      arcHeight: Math.min(2.1, 0.95 + dist * 0.16),
      onComplete,
    };
    this.currentTileIndex = tile.index;
  }

  private updateReticleVisual(): void {
    const tile = this.tiles[this.selectedTileIndex];
    if (!tile) return;
    this.selectionReticle.position.x = tile.basePos.x;
    this.selectionReticle.position.z = tile.basePos.z;
    this.reticleMat.color.copy(tile.baseColor);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.onResize);
  }

  private onControlsStart = (): void => {
    this.userControllingCamera = true;
  };

  private onControlsEnd = (): void => {
    this.userControllingCamera = false;
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.hooks.onContextLost?.(true);
  };

  private onContextRestored = (): void => {
    this.hooks.onContextLost?.(false);
  };

  private updateNdcFromClient(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _vec2.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _vec2.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.pointerDownTime = performance.now();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing') {
      if (this.hoveredTileIndex !== -1) {
        this.hoveredTileIndex = -1;
        this.renderer.domElement.style.cursor = 'grab';
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 40) return;
    this.lastHoverCheck = now;

    this.updateNdcFromClient(e.clientX, e.clientY);
    this.raycaster.setFromCamera(_vec2, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);

    if (hits.length > 0) {
      const idx = hits[0].object.userData.tileIndex as number;
      this.hoveredTileIndex = idx;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.hoveredTileIndex = -1;
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.jump.active) return;

    const moveDist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    const elapsed = performance.now() - this.pointerDownTime;

    // Ignore orbit drags
    if (moveDist > 10 || elapsed > 450) return;

    this.updateNdcFromClient(e.clientX, e.clientY);
    this.raycaster.setFromCamera(_vec2, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      const tileIndex = hits[0].object.userData.tileIndex as number;
      this.attemptTileHop(tileIndex);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing') return;

    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const row = Math.floor(this.selectedTileIndex / this.gridCols);
    const col = this.selectedTileIndex % this.gridCols;
    let nextRow = row;
    let nextCol = col;
    let moved = false;

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        nextRow = Math.max(0, row - 1);
        moved = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        nextRow = Math.min(this.gridRows - 1, row + 1);
        moved = true;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        nextCol = Math.max(0, col - 1);
        moved = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        nextCol = Math.min(this.gridCols - 1, col + 1);
        moved = true;
        break;
      case 'Space':
      case 'Enter':
        e.preventDefault();
        this.attemptTileHop(this.selectedTileIndex);
        return;
    }

    if (moved) {
      e.preventDefault();
      this.selectedTileIndex = nextRow * this.gridCols + nextCol;
      this.updateReticleVisual();
      this.emitSnapshot();
    }
  };

  public onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.getPixelRatio());
    this.fitCameraToGrid(false);
  };

  private getPixelRatio(): number {
    if (this.isSoftwareGl || this.lowEnd) return 1;
    return Math.min(window.devicePixelRatio, this.pixelCap);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    this.updateScene(delta, elapsed);
    this.controls.update();
    if (this.scenery?.follow === 'camera') {
      // Sky ki cheezein (chand, sayare, satellites) hamesha camera ke saamne rahen
      this.scenery.group.position.copy(this.camera.position);
      this.scenery.group.quaternion.copy(this.camera.quaternion);
    }
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(dt: number, elapsed: number): void {
    this.updateCameraFit(dt);
    this.monitorQuality(dt);
    this.updateThemeBlend(dt);
    this.scenery?.update(elapsed, dt);

    // 1. Ambient rings & stars
    this.starPoints.rotation.y = elapsed * 0.012;
    this.envRings.forEach((ring, i) => {
      ring.rotation.z = elapsed * (0.04 + i * 0.015) * (i % 2 === 0 ? 1 : -1);
    });

    // 2. Update tiles (hover, glow decay, spring press, floating bob)
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      const bob = Math.sin(elapsed * 1.9 + t.bobPhase) * 0.045;

      // Spring physics for tile press depression
      const springForce = -110 * t.pressOffset - 12 * t.pressVelocity;
      t.pressVelocity += springForce * dt;
      t.pressOffset += t.pressVelocity * dt;
      t.pressOffset = THREE.MathUtils.clamp(t.pressOffset, -0.25, 0.12);

      t.group.position.y = t.basePos.y + bob + t.pressOffset;

      const isHovered = this.phase === 'playing' && this.hoveredTileIndex === t.index;
      const isSelected = this.phase === 'playing' && this.selectedTileIndex === t.index;
      const targetHover = isHovered ? 1 : isSelected ? 0.45 : 0;
      t.hoverAmount = THREE.MathUtils.damp(t.hoverAmount, targetHover, 12, dt);

      t.glowAmount = THREE.MathUtils.damp(t.glowAmount, 0, 4.2, dt);

      const intensity = 0.25 + t.glowAmount * 2.1 + t.hoverAmount * 0.45;
      t.padMat.emissiveIntensity = intensity;
      t.deckMat.emissiveIntensity = 0.4 + t.glowAmount * 1.1 + t.hoverAmount * 0.25;

      // Rising pulse beacon ring when tile flashes
      if (t.glowAmount > 0.04) {
        t.beaconMat.opacity = Math.min(0.85, t.glowAmount * 0.9);
        const s = 1 + (1 - t.glowAmount) * 0.35;
        t.beaconRing.scale.set(s, 1, s);
        t.beaconRing.position.y = 0.24 + (1 - t.glowAmount) * 0.55;
      } else {
        t.beaconMat.opacity = 0;
      }
    }

    // 3. Selection reticle gentle float & scale pulse
    if (this.selectionReticle.visible) {
      const selTile = this.tiles[this.selectedTileIndex];
      if (selTile) {
        this.selectionReticle.position.y = selTile.group.position.y + 0.23;
        const pulseScale = 1 + Math.sin(elapsed * 5.2) * 0.035;
        const rs = pulseScale * this.tileScale;
        this.selectionReticle.scale.set(rs, 1, rs);
      }
    }

    // 4. Player jump arc & squash/stretch kinematics
    const activeTile = this.tiles[this.currentTileIndex];
    if (this.jump.active) {
      this.jump.elapsed += dt;
      const progress = Math.min(1, this.jump.elapsed / this.jump.duration);
      // Smooth ease-in-out horizontal
      const easeXZ =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const x = THREE.MathUtils.lerp(this.jump.startPos.x, this.jump.endPos.x, easeXZ);
      const z = THREE.MathUtils.lerp(this.jump.startPos.z, this.jump.endPos.z, easeXZ);
      const baseY = THREE.MathUtils.lerp(this.jump.startPos.y, this.jump.endPos.y, progress);
      const arcY = 4 * this.jump.arcHeight * progress * (1 - progress);

      this.playerRoot.position.set(x, baseY + arcY, z);

      // Contact shadow stays on tile plane height and shrinks with altitude
      const shadowScale = THREE.MathUtils.clamp(1 - arcY * 0.32, 0.38, 1);
      this.playerContactShadow.position.y = 0.025 - arcY;
      this.playerContactShadow.scale.set(shadowScale, shadowScale, shadowScale);
      (this.playerContactShadow.material as THREE.MeshBasicMaterial).opacity =
        0.52 * shadowScale;

      if (progress >= 1) {
        this.jump.active = false;
        this.playerSquashY = 0.74; // landing squash
        this.playerSquashVel = 0;
        this.playerContactShadow.position.y = 0.025;
        this.playerContactShadow.scale.set(1, 1, 1);
        (this.playerContactShadow.material as THREE.MeshBasicMaterial).opacity = 0.55;
        const cb = this.jump.onComplete;
        this.jump.onComplete = null;
        cb?.();
      }
    } else if (activeTile) {
      this.playerRoot.position.x = activeTile.basePos.x;
      this.playerRoot.position.z = activeTile.basePos.z;
      const idleHop = Math.abs(Math.sin(elapsed * 2.8)) * 0.04;
      this.playerRoot.position.y = activeTile.group.position.y + 0.21 + idleHop;
    }

    // Spring recovery for squash-and-stretch
    const squashForce = -150 * (this.playerSquashY - 1) - 14 * this.playerSquashVel;
    this.playerSquashVel += squashForce * dt;
    this.playerSquashY += this.playerSquashVel * dt;
    const invSquashXZ = 1 / Math.sqrt(Math.max(0.55, this.playerSquashY));
    this.playerVisual.scale.set(invSquashXZ, this.playerSquashY, invSquashXZ);

    // Smooth yaw turn toward target direction
    let yawDiff = this.playerTargetYaw - this.playerVisual.rotation.y;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.playerVisual.rotation.y += yawDiff * Math.min(1, dt * 14);

    // Expressive eyes & antenna glow based on phase
    if (this.phase === 'mistake' || this.phase === 'game_over') {
      this.playerAntennaBobMat.color.setHex(0xef4444);
      this.playerAntennaBobMat.emissive.setHex(0xef4444);
      this.playerEyeLeft.scale.y = 0.5;
      this.playerEyeRight.scale.y = 0.5;
    } else {
      this.playerAntennaBobMat.color.setHex(this.playerBobBaseColor);
      this.playerAntennaBobMat.emissive.setHex(this.playerBobBaseEmissive);
      const blink = Math.sin(elapsed * 1.7) > 0.96 ? 0.2 : 1.25;
      this.playerEyeLeft.scale.y = blink;
      this.playerEyeRight.scale.y = blink;
    }

    // 5. Smooth camera follow bias (never fights manual OrbitControls drag)
    if (!this.userControllingCamera) {
      _vec3A.set(
        this.playerRoot.position.x * 0.24,
        0.25,
        this.playerRoot.position.z * 0.24
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        _vec3A.x,
        3.5,
        dt
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        _vec3A.y,
        3.5,
        dt
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        _vec3A.z,
        3.5,
        dt
      );
    }

    // 6. Particle pool simulation (zero GC)
    const posArr = this.particlePosAttr.array as Float32Array;
    const colArr = this.particleColAttr.array as Float32Array;
    let dirty = false;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        posArr[i * 3 + 1] = -999;
        continue;
      }
      p.vel.y -= 7.2 * dt;
      _vec3B.copy(p.vel).multiplyScalar(dt);
      p.pos.add(_vec3B);

      const fade = 1 - p.life / p.maxLife;
      posArr[i * 3] = p.pos.x;
      posArr[i * 3 + 1] = p.pos.y;
      posArr[i * 3 + 2] = p.pos.z;
      colArr[i * 3] = p.color.r * fade;
      colArr[i * 3 + 1] = p.color.g * fade;
      colArr[i * 3 + 2] = p.color.b * fade;
    }

    if (dirty) {
      this.particlePosAttr.needsUpdate = true;
      this.particleColAttr.needsUpdate = true;
    }
  }

  // ---- Camera: grid ke hisaab se poora screen mein fit + angle presets ----
  private presetDirection(): THREE.Vector3 {
    switch (this.camPreset) {
      case 'top':
        return new THREE.Vector3(0, Math.cos(0.42), Math.sin(0.42)).normalize();
      case 'low':
        return new THREE.Vector3(0, Math.cos(1.12), Math.sin(1.12)).normalize();
      default:
        return new THREE.Vector3(0, 8.6, 10.6).normalize();
    }
  }

  private computeFitDistance(): number {
    const half = this.gridTileSize / 2 + 0.12;
    const hw = ((this.gridCols - 1) * this.gridSpacing) / 2 + half;
    const hd = ((this.gridRows - 1) * this.gridSpacing) / 2 + half;
    const target = new THREE.Vector3(0, 0.3, 0);
    const dir = this.presetDirection();
    const cam = new THREE.PerspectiveCamera(this.camera.fov, this.camera.aspect, 0.1, 180);
    const corners: Array<[number, number]> = [
      [-hw, -hd],
      [hw, -hd],
      [-hw, hd],
      [hw, hd],
    ];
    const v = new THREE.Vector3();
    let dist = 13.6;
    for (let i = 0; i < 80; i++) {
      cam.position.copy(dir).multiplyScalar(dist).add(target);
      cam.lookAt(target);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();
      let ok = true;
      for (const [x, z] of corners) {
        v.set(x, 0, z).project(cam);
        if (Math.abs(v.x) > 0.93 || v.y > 0.52 || v.y < -0.5) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      dist *= 1.04;
    }
    return Math.min(dist, 46);
  }

  private fitCameraToGrid(instant: boolean): void {
    this.camFitDist = this.computeFitDistance();
    this.controls.maxDistance = Math.max(19, this.camFitDist * 1.5);
    if (instant) {
      this.camera.position
        .copy(this.presetDirection())
        .multiplyScalar(this.camFitDist)
        .add(this.controls.target);
      this.controls.update();
    } else {
      this.camFitTimer = 2.5;
    }
  }

  /** Camera view: default, top (bird's eye) or low (side). */
  public setCameraPreset(preset: 'default' | 'top' | 'low'): void {
    this.camPreset = preset;
    this.controls.target.set(0, 0.3, 0);
    this.camFitDist = this.computeFitDistance();
    this.controls.maxDistance = Math.max(19, this.camFitDist * 1.5);
    this.camera.position
      .copy(this.presetDirection())
      .multiplyScalar(this.camFitDist)
      .add(this.controls.target);
    this.controls.update();
  }

  public cycleCameraPreset(): 'default' | 'top' | 'low' {
    const order: Array<'default' | 'top' | 'low'> = ['default', 'top', 'low'];
    const cur = order.indexOf(this.camPreset as 'default' | 'top' | 'low');
    const next = order[(cur + 1) % order.length];
    this.setCameraPreset(next);
    return next;
  }

  private updateCameraFit(dt: number): void {
    if (this.camFitTimer <= 0 || this.userControllingCamera) return;
    this.camFitTimer -= dt;
    this.camOffset.copy(this.camera.position).sub(this.controls.target);
    const len = this.camOffset.length();
    if (len < 0.001) return;
    const next = THREE.MathUtils.damp(len, this.camFitDist, 3, dt);
    this.camOffset.setLength(next);
    this.camera.position.copy(this.controls.target).add(this.camOffset);
  }

  // ---- Quality: screen sharp rahe; sirf bohat slow phone par resolution kam ----
  private monitorQuality(dt: number): void {
    if (this.qualityChecked || this.lowEnd) return;
    this.qualityFrames++;
    if (this.qualityFrames <= 60) return;
    this.qualityTime += dt;
    if (this.qualityFrames < 60 + 120) return;
    this.qualityChecked = true;
    if (this.qualityTime / 120 > 0.038) {
      this.pixelCap = 1.25;
      this.renderer.setPixelRatio(this.getPixelRatio());
      this.renderer.shadowMap.enabled = false;
      if (this.keyLight) this.keyLight.castShadow = false;
      this.scene.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!mat) return;
        (Array.isArray(mat) ? mat : [mat]).forEach((m) => {
          m.needsUpdate = true;
        });
      });
    }
  }

  public resetCamera(): void {
    this.setCameraPreset('default');
    this.camera.position.set(0, 8.6, 10.6).normalize().multiplyScalar(this.camFitDist).add(this.controls.target);
    this.controls.target.set(0, 0.3, 0);
    this.controls.update();
  }

  public getSnapshot(): GameSnapshot {
    return {
      phase: this.phase,
      level: this.level,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: this.maxLives,
      streak: this.streak,
      gridSize: this.gridCols,
      gridCols: this.gridCols,
      gridRows: this.gridRows,
      sequenceLength: this.sequence.length,
      progressIndex: this.progressIndex,
      replayCount: this.replayCount,
      maxReplaysPerLevel: this.maxReplaysPerLevel,
      selectedTileIndex: this.selectedTileIndex,
      lastEventMessage: this.lastEventMessage,
      lastLevelBonus: this.lastLevelBonus,
      nextGridSize: gridForLevel(this.level + 1)[0],
      nextGridCols: gridForLevel(this.level + 1)[0],
      nextGridRows: gridForLevel(this.level + 1)[1],
    };
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public dispose(): void {
    this.disposed = true;
    this.clearSequenceTimers();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('resize', this.onResize);

    this.controls.removeEventListener('start', this.onControlsStart);
    this.controls.removeEventListener('end', this.onControlsEnd);
    this.controls.dispose();

    this.tiles.forEach((t) => {
      t.deckMat.dispose();
      t.padMat.dispose();
      t.beaconMat.dispose();
    });

    if (this.scenery) {
      this.scene.remove(this.scenery.group);
      this.scenery.dispose();
      this.scenery = null;
    }
    this.characterGeos.forEach((g) => g.dispose());
    this.characterMats.forEach((m) => m.dispose());
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.tileSurfaceTex.dispose();
    this.contactShadowTex.dispose();
    this.particleTex.dispose();
    this.envMapTexture?.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
