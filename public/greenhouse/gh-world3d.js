// Skyline Greenhouse - Victorian-Futuristic glasshouse world (Central Rotunda + 4 radiating wings).
// Third-person explorer, live HK weather sync, plots, tool rack, holographic Wing Progress Tree.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GREENHOUSE_RARITIES, GREENHOUSE_WINGS, SEED_PACKETS, SPECIES_BY_ID, WING_BY_ID } from "./gh-species.js";
import {
  buildPlantMesh,
  buildVessel,
  drawSeedPacketIcon,
  getCondensationTexture,
  getGlassMaterial,
  getSurfaceMaterial,
  pokePlant,
  updatePlant
} from "./gh-flora3d.js";

/* ------------------------------------------------------------------------- */
/* Layout constants                                                          */
/* ------------------------------------------------------------------------- */

export const ROTUNDA_R = 9;
const WALK_R = 8.2;
const WING_HALF = 5;
const WING_Z0 = 8;
const WING_Z1 = 34;
const WING_LEN = WING_Z1 - WING_Z0;
const WING_ZC = (WING_Z0 + WING_Z1) / 2;
const AISLE = 2.2;
const WALK_LEN = 32.6;
const WALL_H = 3.6;
const PLOT_LAT = 3.35;
const PLOT_Z0 = 12;
const PLOT_DZ = 3.6;
const WING_YAW = { 1: Math.PI, 2: Math.PI / 2, 3: 0, 4: -Math.PI / 2 };
const PLOT_BASE_Y = { 1: 0.82, 2: 0.72, 3: 0.88, 4: 0.52 };
const OPEN_HALF = Math.asin(WING_HALF / ROTUNDA_R);
const SPAWN_ANGLE = Math.PI / 4;
const TOOL_ORDER = ["water", "mist", "lamp", "care"];
const WHITE = new THREE.Color(0xffffff);

function wingBasis(id) {
  const th = WING_YAW[id] || 0;
  return { ax: Math.sin(th), az: Math.cos(th), lx: Math.cos(th), lz: -Math.sin(th) };
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function colorFromString(str, sat = 0.75, light = 0.6) {
  return new THREE.Color().setHSL((hashString(str) % 360) / 360, sat, light);
}

function lerpColor(out, a, b, t) {
  out.r = a.r + (b.r - a.r) * t;
  out.g = a.g + (b.g - a.g) * t;
  out.b = a.b + (b.b - a.b) * t;
  return out;
}

/* ------------------------------------------------------------------------- */
/* Canvas helpers (labels, plaques, sprites)                                 */
/* ------------------------------------------------------------------------- */

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function rr(x, X, Y, W, H, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + W, Y, X + W, Y + H, r);
  x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r);
  x.arcTo(X, Y, X + W, Y, r);
  x.closePath();
}

function fitFont(x, text, maxW, size, weight = 800, family = "system-ui, -apple-system, 'Segoe UI', sans-serif") {
  let s = size;
  do {
    x.font = `${weight} ${s}px ${family}`;
    if (x.measureText(text).width <= maxW) break;
    s -= 1;
  } while (s > 9);
  return s;
}

let dotTexture = null;
function getDotTexture() {
  if (dotTexture) return dotTexture;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.65)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  dotTexture = new THREE.CanvasTexture(c);
  dotTexture.colorSpace = THREE.SRGBColorSpace;
  return dotTexture;
}

let shaftTexture = null;
function getShaftTexture() {
  if (shaftTexture) return shaftTexture;
  const c = makeCanvas(64, 256);
  const x = c.getContext("2d");
  const img = x.createImageData(64, 256);
  for (let j = 0; j < 256; j += 1) {
    const v = j / 255;
    const vf = Math.pow(1 - v, 0.6) * Math.min(1, v * 6);
    for (let i = 0; i < 64; i += 1) {
      const u = (i / 63 - 0.5) * 2;
      const hf = Math.exp(-u * u * 3.5);
      const a = Math.round(255 * hf * vf);
      const o = (j * 64 + i) * 4;
      img.data[o] = 255;
      img.data[o + 1] = 255;
      img.data[o + 2] = 255;
      img.data[o + 3] = a;
    }
  }
  x.putImageData(img, 0, 0);
  shaftTexture = new THREE.CanvasTexture(c);
  return shaftTexture;
}

function drawNameplate(canvas, info) {
  const x = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  x.clearRect(0, 0, W, H);
  const help = info.needsHelp;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#f2d488");
  g.addColorStop(0.5, "#c99a3c");
  g.addColorStop(1, "#8a6420");
  rr(x, 4, 4, W - 8, H - 8, 14);
  x.fillStyle = g;
  x.fill();
  x.lineWidth = 4;
  x.strokeStyle = help ? "#fb923c" : "#5b3f12";
  x.stroke();
  rr(x, 12, 10, W - 24, 40, 8);
  x.fillStyle = "rgba(30,20,8,0.82)";
  x.fill();
  // rivets
  x.fillStyle = "#5b3f12";
  for (const px of [14, W - 14]) {
    x.beginPath();
    x.arc(px, H / 2, 3.5, 0, Math.PI * 2);
    x.fill();
  }
  const label = String(info.label || "");
  fitFont(x, label, W - 40, 26);
  x.fillStyle = "#fdf3d6";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(label, W / 2, 31);
  // pips: water (blue), health (green)
  const pip = (cx, cy, on, colOn) => {
    x.beginPath();
    x.arc(cx, cy, 6, 0, Math.PI * 2);
    x.fillStyle = on ? colOn : "rgba(40,30,15,0.55)";
    x.fill();
    x.lineWidth = 1.5;
    x.strokeStyle = "rgba(40,25,8,0.8)";
    x.stroke();
  };
  const wn = Math.round(clamp(info.water, 0, 100) / 20);
  const hn = Math.round(clamp(info.health, 0, 100) / 20);
  for (let i = 0; i < 5; i += 1) pip(30 + i * 17, 68, i < wn, "#38bdf8");
  for (let i = 0; i < 5; i += 1) pip(W - 98 + i * 17, 68, i < hn, info.health < 40 ? "#f59e0b" : "#4ade80");
  if (info.paused || info.pest) {
    rr(x, W / 2 - 22, 58, 44, 20, 6);
    x.fillStyle = info.pest ? "#b45309" : "#475569";
    x.fill();
    x.fillStyle = "#fff";
    x.font = "900 13px system-ui, sans-serif";
    x.fillText(info.pest ? "PEST" : "REST", W / 2, 68.5);
  }
}

function makeLabelSprite(text, { bg = "rgba(10,16,30,0.78)", fg = "#e2f3ff", border = "#c9a24a", scale = 1 } = {}) {
  const c = makeCanvas(256, 56);
  const x = c.getContext("2d");
  rr(x, 3, 3, 250, 50, 22);
  x.fillStyle = bg;
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = border;
  x.stroke();
  fitFont(x, text, 220, 24);
  x.fillStyle = fg;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, 128, 29);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(1.25 * scale, 0.27 * scale, 1);
  return s;
}

function disposeObject(obj, keepShared = true) {
  obj.traverse((o) => {
    if (o.userData && o.userData.shared && keepShared) return;
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.userData && m.userData.shared) continue;
        if (m.map && m.map.userData && m.map.userData.owned) m.map.dispose();
        m.dispose();
      }
    }
  });
}

/* ------------------------------------------------------------------------- */
/* Articulated explorer figure                                               */
/* ------------------------------------------------------------------------- */

const FIG = {};
const figMats = new Map();
function figMat(hex, opts = {}) {
  const key = `${hex}|${JSON.stringify(opts)}`;
  if (!figMats.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.6, metalness: 0.05, ...opts });
    m.userData.shared = true;
    figMats.set(key, m);
  }
  return figMats.get(key);
}
function figGeos() {
  if (FIG.torso) return FIG;
  FIG.torso = new THREE.CapsuleGeometry(0.2, 0.4, 4, 10);
  FIG.head = new THREE.SphereGeometry(0.17, 16, 12);
  FIG.limb = new THREE.CapsuleGeometry(0.065, 0.34, 3, 8).translate(0, -0.23, 0);
  FIG.brim = new THREE.CylinderGeometry(0.29, 0.29, 0.03, 18);
  FIG.crown = new THREE.SphereGeometry(0.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  FIG.satchel = new THREE.BoxGeometry(0.24, 0.2, 0.09);
  FIG.orb = new THREE.SphereGeometry(0.11, 14, 10);
  for (const g of Object.values(FIG)) g.userData.shared = true;
  return FIG;
}

function buildFigure({ bodyHex = "#2f6f73", accentHex = "#c9a24a", skinHex = "#f1c9a5" } = {}) {
  const G = figGeos();
  const group = new THREE.Group();
  const body = figMat(bodyHex);
  const accent = figMat(accentHex, { metalness: 0.6, roughness: 0.35 });
  const skin = figMat(skinHex);
  const pants = figMat("#3b3a36");
  const torso = new THREE.Mesh(G.torso, body);
  torso.position.y = 0.96;
  const head = new THREE.Mesh(G.head, skin);
  head.position.y = 1.52;
  const brim = new THREE.Mesh(G.brim, figMat("#d8c79a"));
  brim.position.y = 1.62;
  const crown = new THREE.Mesh(G.crown, figMat("#d8c79a"));
  crown.position.y = 1.62;
  crown.scale.set(1, 0.8, 1);
  const band = new THREE.Mesh(G.brim, accent);
  band.position.y = 1.655;
  band.scale.set(0.68, 0.9, 0.68);
  const mk = (x, y, mat) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = new THREE.Mesh(G.limb, mat);
    m.castShadow = true;
    pivot.add(m);
    group.add(pivot);
    return pivot;
  };
  const legL = mk(-0.1, 0.62, pants);
  const legR = mk(0.1, 0.62, pants);
  const armL = mk(-0.27, 1.26, body);
  const armR = mk(0.27, 1.26, body);
  const satchel = new THREE.Mesh(G.satchel, figMat("#7a4b25"));
  satchel.position.set(0.2, 0.86, -0.12);
  satchel.rotation.y = 0.3;
  for (const m of [torso, head, brim, crown]) m.castShadow = true;
  group.add(torso, head, brim, crown, band, satchel);
  return { group, legL, legR, armL, armR, head, walk: 0 };
}

function animateFigure(fig, speed01, dt) {
  fig.walk += dt * (4 + speed01 * 6) * (speed01 > 0.05 ? 1 : 0);
  const a = speed01 > 0.05 ? Math.sin(fig.walk) * 0.7 * Math.min(1, speed01 * 1.3) : 0;
  fig.legL.rotation.x += (a - fig.legL.rotation.x) * Math.min(1, dt * 12);
  fig.legR.rotation.x += (-a - fig.legR.rotation.x) * Math.min(1, dt * 12);
  fig.armL.rotation.x += (-a * 0.8 - fig.armL.rotation.x) * Math.min(1, dt * 12);
  fig.armR.rotation.x += (a * 0.8 - fig.armR.rotation.x) * Math.min(1, dt * 12);
  fig.group.children[0].position.y = 0.96 + Math.abs(Math.sin(fig.walk)) * 0.04 * speed01;
}

function buildPetOrb(colorHex) {
  const G = figGeos();
  const col = new THREE.Color(colorHex);
  const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1, roughness: 0.3 });
  const orb = new THREE.Mesh(G.orb, mat);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: getDotTexture(), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
  halo.scale.set(0.6, 0.6, 1);
  orb.add(halo);
  return orb;
}

/* ------------------------------------------------------------------------- */
/* Sky dome shader                                                           */
/* ------------------------------------------------------------------------- */

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = `
uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSunDir; uniform vec3 uSunCol;
uniform vec3 uCloudCol; uniform float uStars; uniform float uCloud; uniform float uFlash; uniform float uTime; uniform float uSunSize;
varying vec3 vDir;
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash3(vec3(i, 0.0)); float b = hash3(vec3(i + vec2(1.0, 0.0), 0.0));
  float c = hash3(vec3(i + vec2(0.0, 1.0), 0.0)); float d = hash3(vec3(i + vec2(1.0, 1.0), 0.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(h, 0.55)) : mix(uHorizon, uBottom, pow(-h, 0.35));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunCol * (pow(sd, 900.0) * 8.0 * uSunSize + pow(sd, 10.0) * 0.28);
  if (h > 0.0) {
    vec3 sp = floor(d * 260.0);
    float st = step(0.9972, hash3(sp));
    col += vec3(st) * uStars * (0.55 + 0.45 * sin(uTime * 2.0 + hash3(sp + 3.0) * 30.0));
    vec2 cuv = d.xz / (h + 0.18) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
    float c = smoothstep(0.62 - uCloud * 0.35, 0.95 - uCloud * 0.3, fbm(cuv)) * min(1.0, uCloud * 1.4 + 0.15);
    col = mix(col, uCloudCol, c * smoothstep(0.0, 0.18, h));
  }
  col += vec3(0.75, 0.82, 1.0) * uFlash;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SKY_PRESETS = {
  dawn: { top: "#45528f", horizon: "#ffbf8a", bottom: "#4a4a40", sun: "#ffb27a", sunI: 1.3, hemiI: 0.55, stars: 0.15 },
  day: { top: "#3a7bd5", horizon: "#c4e6ff", bottom: "#64775d", sun: "#fff1d0", sunI: 2.3, hemiI: 0.85, stars: 0 },
  sunset: { top: "#383d7a", horizon: "#ff965a", bottom: "#4a3a34", sun: "#ff9d5c", sunI: 1.25, hemiI: 0.5, stars: 0.1 },
  night: { top: "#060a20", horizon: "#1b2350", bottom: "#0c0f18", sun: "#9fb6ff", sunI: 0.38, hemiI: 0.28, stars: 1 }
};

const COND_MOD = {
  sunny: { dim: 1, gray: 0, cloud: 0.12, shafts: 1, rain: 0, wind: 1 },
  partly_cloudy: { dim: 0.85, gray: 0.15, cloud: 0.45, shafts: 0.6, rain: 0, wind: 1.1 },
  cloudy: { dim: 0.6, gray: 0.55, cloud: 0.85, shafts: 0.18, rain: 0, wind: 1.2 },
  rain: { dim: 0.45, gray: 0.7, cloud: 0.95, shafts: 0, rain: 1, wind: 1.4 },
  thunderstorm: { dim: 0.3, gray: 0.85, cloud: 1, shafts: 0, rain: 1.3, wind: 1.9 },
  windy_dry: { dim: 0.95, gray: 0.1, cloud: 0.35, shafts: 0.8, rain: 0, wind: 2.2 }
};

/* ------------------------------------------------------------------------- */
/* World                                                                     */
/* ------------------------------------------------------------------------- */

export class GreenhouseWorld {
  constructor({ canvas, audio = null, onPick, onLightning, onWingChanged, onStageUp } = {}) {
    this.canvas = canvas;
    this.audio = audio;
    this.onPick = onPick || (() => {});
    this.onLightning = onLightning || (() => {});
    this.onWingChanged = onWingChanged || (() => {});
    this.onStageUp = onStageUp || (() => {});

    // WebGL creation (caller wraps in try/catch for friendly fallback)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    if (!this.renderer.getContext()) throw new Error("WebGL unavailable");
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xbfe3ff, 70, 190);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 420);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new RoomEnvironment();
      this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      envScene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      pmrem.dispose();
    } catch (_) {
      this.scene.environment = null;
    }
    this.scene.environmentIntensity = 0.6;

    this.clock = 0;
    this.frame = 0;
    this.running = false;
    this.userPaused = false;
    this.raf = 0;
    this.lastT = 0;
    this.updaters = new Set();
    this.fx = [];
    this.pickables = [];
    this.plots = [];
    this.visitors = new Map();
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.selectedTool = "water";
    this.selectedPlot = -1;
    this.currentWing = 0;
    this.lastMoveMs = 0;
    this.firstSync = true;
    this.weatherTarget = null;
    this.wind = 1;
    this.flash = 0;
    this.lightningTimer = 12;
    this.thunder = false;

    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._tmpV = new THREE.Vector3();
    this._tmpM = new THREE.Matrix4();
    this._frustum = new THREE.Frustum();
    this._projScreen = new THREE.Matrix4();

    this._buildLights();
    this._buildSky();
    this._buildSkyline();
    this._buildRotunda();
    for (const w of GREENHOUSE_WINGS) this._buildWing(w);
    this._buildStructureInstances();
    this._buildShafts();
    this._buildRain();
    this._buildPlots();
    this._buildAvatar();
    this._bindInput();

    this.applyWeather({ condition: "partly_cloudy", timeOfDay: "day", hktHour: 13 }, true);
    this._resize();
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    this._onVis = () => {
      if (document.hidden) this._stopLoop();
      else if (!this.userPaused) this._startLoop();
    };
    document.addEventListener("visibilitychange", this._onVis);
    if (!document.hidden) this._startLoop();
  }

  /* ---------------- Lights, sky, surroundings ---------------- */

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3b4a32, 0.8);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1d0, 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const d = 17;
    Object.assign(this.sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 90 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
    this.sunDir = new THREE.Vector3(0.4, 0.8, 0.3).normalize();

    // Point light budget: chandelier + 2 night-dome halos + event + fx = 5
    this.chandelier = new THREE.PointLight(0xffd59a, 6, 14, 2);
    this.chandelier.position.set(0, 6.5, 0);
    this.eventLight = new THREE.PointLight(0xffffff, 0, 8, 2);
    this.fxLight = new THREE.PointLight(0xffffff, 0, 9, 2);
    this.scene.add(this.chandelier, this.eventLight, this.fxLight);
  }

  _buildSky() {
    this.skyUniforms = {
      uTop: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color() },
      uCloudCol: { value: new THREE.Color(0xffffff) },
      uStars: { value: 0 },
      uCloud: { value: 0.3 },
      uFlash: { value: 0 },
      uTime: { value: 0 },
      uSunSize: { value: 1 }
    };
    const mat = new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    // Current blended sky state
    this.skyState = {
      top: new THREE.Color(),
      horizon: new THREE.Color(),
      bottom: new THREE.Color(),
      sunCol: new THREE.Color(),
      cloudCol: new THREE.Color(),
      sunI: 2,
      hemiI: 0.8,
      stars: 0,
      cloud: 0.3,
      shafts: 0.5,
      rain: 0,
      cond: 0,
      env: 0.6,
      wind: 1,
      night: 0
    };
  }

  _buildSkyline() {
    // Outside ground
    const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4f6b45, roughness: 1 }));
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.scene.add(ground);
    // Hong Kong skyline towers with lit windows (emissive at night)
    const c = makeCanvas(64, 128);
    const x = c.getContext("2d");
    x.fillStyle = "#1c2433";
    x.fillRect(0, 0, 64, 128);
    const e = makeCanvas(64, 128);
    const ex = e.getContext("2d");
    ex.fillStyle = "#000";
    ex.fillRect(0, 0, 64, 128);
    for (let j = 0; j < 16; j += 1) {
      for (let i = 0; i < 6; i += 1) {
        const lit = Math.random() < 0.45;
        x.fillStyle = "#3d4d66";
        x.fillRect(4 + i * 10, 4 + j * 8, 6, 5);
        if (lit) {
          ex.fillStyle = Math.random() < 0.7 ? "#ffd99a" : "#bfe3ff";
          ex.fillRect(4 + i * 10, 4 + j * 8, 6, 5);
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const emap = new THREE.CanvasTexture(e);
    emap.colorSpace = THREE.SRGBColorSpace;
    this.skylineMat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, metalness: 0.3 });
    const count = 90;
    const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.skylineMat, count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.05;
      const r = 95 + Math.random() * 45;
      const h = 10 + Math.pow(Math.random(), 2) * 45;
      const w = 4 + Math.random() * 6;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      m.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), q, new THREE.Vector3(w, h, w));
      towers.setMatrixAt(i, m);
    }
    this.scene.add(towers);
    // Distant ridgeline (Lion Rock silhouette)
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x2f4a3a, roughness: 1, flatShading: true });
    for (let i = 0; i < 7; i += 1) {
      const a = -1.3 + i * 0.42;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(30 + i * 3, 30 + (i % 3) * 14, 6), ridgeMat);
      cone.position.set(Math.cos(a) * 185, 8, Math.sin(a) * 185 - 20);
      cone.scale.y = 0.8;
      this.scene.add(cone);
    }
  }

  /* ---------------- Rotunda ---------------- */

  _buildRotunda() {
    const g = new THREE.Group();
    this.rotunda = g;
    this.scene.add(g);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ROTUNDA_R + 0.2, 48).rotateX(-Math.PI / 2), getSurfaceMaterial("tile", 5));
    floor.receiveShadow = true;
    g.add(floor);
    const iron = getSurfaceMaterial("iron");
    const brass = getSurfaceMaterial("brass");
    const glass = getGlassMaterial("#e8f6ff", 0.14);
    // Glass wall segments between the four wing openings
    for (const id of [1, 2, 3, 4]) {
      const th = WING_YAW[id];
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(ROTUNDA_R, ROTUNDA_R, 4, 10, 1, true, th + OPEN_HALF, Math.PI / 2 - OPEN_HALF * 2), glass);
      seg.position.y = 2;
      seg.renderOrder = 3;
      g.add(seg);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(ROTUNDA_R + 0.05, ROTUNDA_R + 0.05, 0.6, 10, 1, true, th + OPEN_HALF, Math.PI / 2 - OPEN_HALF * 2), iron);
      plinth.position.y = 0.3;
      g.add(plinth);
      for (const s of [-1, 1]) {
        const a = th + s * OPEN_HALF;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 4.2, 10), iron);
        col.position.set(Math.sin(a) * ROTUNDA_R, 2.1, Math.cos(a) * ROTUNDA_R);
        col.castShadow = true;
        g.add(col);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), brass);
        cap.position.set(col.position.x, 4.25, col.position.z);
        g.add(cap);
      }
      // Wing signage above each opening (plain wing names)
      const wing = WING_BY_ID[id];
      const c = makeCanvas(512, 96);
      const x = c.getContext("2d");
      const grd = x.createLinearGradient(0, 0, 0, 96);
      grd.addColorStop(0, "#3b2a12");
      grd.addColorStop(1, "#1d1408");
      rr(x, 4, 4, 504, 88, 18);
      x.fillStyle = grd;
      x.fill();
      x.lineWidth = 6;
      x.strokeStyle = "#d4a94c";
      x.stroke();
      fitFont(x, wing.name, 460, 38, 800, "Georgia, 'Times New Roman', serif");
      x.fillStyle = "#f8e7b8";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(wing.name, 256, 50);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.79), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }));
      const b = wingBasis(id);
      sign.position.set(b.ax * (ROTUNDA_R - 0.3), 4.75, b.az * (ROTUNDA_R - 0.3));
      sign.lookAt(0, 4.75, 0);
      g.add(sign);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ROTUNDA_R, 0.16, 8, 64).rotateX(Math.PI / 2), iron);
    ring.position.y = 4;
    g.add(ring);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(ROTUNDA_R - 0.05, 0.07, 6, 64).rotateX(Math.PI / 2), brass);
    ringB.position.y = 4.32;
    g.add(ringB);
    // Dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(ROTUNDA_R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.y = 4;
    dome.renderOrder = 3;
    g.add(dome);
    this.domeMesh = dome;
    const oculus = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 32).rotateX(Math.PI / 2), brass);
    oculus.position.y = 4 + Math.sqrt(ROTUNDA_R * ROTUNDA_R - 2.25);
    g.add(oculus);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 8), brass);
    finial.position.y = 4 + ROTUNDA_R + 0.6;
    g.add(finial);
    // Chandelier (brass ring + glowing globes)
    const ch = new THREE.Group();
    ch.position.y = 7.2;
    const chRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 6, 32).rotateX(Math.PI / 2), brass);
    ch.add(chRing);
    const globeMat = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd59a, emissiveIntensity: 1.6 });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), globeMat);
      globe.position.set(Math.cos(a) * 1.1, -0.15, Math.sin(a) * 1.1);
      ch.add(globe);
    }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 5.5, 4), iron);
    chain.position.y = 2.75;
    ch.add(chain);
    g.add(ch);
    this.globeMat = globeMat;

    this._buildToolRack();
    this._buildChamber();
    this._buildPlaque();
    this._buildTree();
  }

  _rotundaSpot(angle, radius) {
    return new THREE.Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
  }

  _faceCenter(obj) {
    obj.rotation.y = Math.atan2(-obj.position.x, -obj.position.z);
  }

  _buildToolRack() {
    const rack = new THREE.Group();
    rack.position.copy(this._rotundaSpot((3 * Math.PI) / 4, 6.2));
    this._faceCenter(rack);
    this.scene.add(rack);
    const teak = getSurfaceMaterial("teak");
    const brass = getSurfaceMaterial("brass");
    const iron = getSurfaceMaterial("iron");
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 0.7), teak);
    shelf.position.y = 0.9;
    shelf.castShadow = shelf.receiveShadow = true;
    rack.add(shelf);
    for (const sx of [-1.3, 1.3]) {
      for (const sz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), iron);
        leg.position.set(sx, 0.45, sz);
        rack.add(leg);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 8), brass);
      post.position.set(sx, 1.7, -0.3);
      rack.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8).rotateZ(Math.PI / 2), brass);
    bar.position.set(0, 2.45, -0.3);
    rack.add(bar);
    // Title plate
    const c = makeCanvas(512, 80);
    const x = c.getContext("2d");
    rr(x, 2, 2, 508, 76, 14);
    x.fillStyle = "#2a1c0b";
    x.fill();
    x.strokeStyle = "#d4a94c";
    x.lineWidth = 5;
    x.stroke();
    x.fillStyle = "#f8e7b8";
    x.font = "800 36px Georgia, serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("Free Tool Rack", 256, 42);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.28), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
    plate.position.set(0, 2.2, -0.27);
    rack.add(plate);

    this.toolMeshes = {};
    const copper = new THREE.MeshStandardMaterial({ color: 0xc8743c, metalness: 0.9, roughness: 0.32 });
    const glassTeal = new THREE.MeshStandardMaterial({ color: 0x7dd3c7, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.7 });
    const led = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.5 });
    const sunMat = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb020, emissiveIntensity: 1.2 });
    const moonMat = new THREE.MeshStandardMaterial({ color: 0xc7d2fe, emissive: 0x6d83ff, emissiveIntensity: 1.0 });
    const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xd9dee5, metalness: 1, roughness: 0.2 });
    const green = new THREE.MeshStandardMaterial({ color: 0x4ade80, transparent: true, opacity: 0.8, roughness: 0.1 });

    const mkTool = (id, xPos) => {
      const t = new THREE.Group();
      t.position.set(xPos, 0.95, 0.05);
      rack.add(t);
      this.toolMeshes[id] = t;
      // Generous invisible hit volume
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.62), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.35;
      t.add(hit);
      this.registerPickable(t, { kind: "tool", tool: id });
      return t;
    };
    // Copper Watering Can
    {
      const t = mkTool("water", -0.99);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.28, 18), copper);
      body.position.y = 0.14;
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.36, 8), copper);
      spout.position.set(0.2, 0.22, 0);
      spout.rotation.z = -0.9;
      const rose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.06, 10), copper);
      rose.position.set(0.34, 0.33, 0);
      rose.rotation.z = -0.9 - Math.PI;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 16, Math.PI), copper);
      handle.position.set(-0.03, 0.27, 0);
      handle.rotation.z = 0.35;
      for (const m of [body, spout, rose, handle]) m.castShadow = true;
      t.add(body, spout, rose, handle);
    }
    // Ultrasonic Misting Sprayer
    {
      const t = mkTool("mist", -0.33);
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.3, 14), glassTeal);
      bottle.position.y = 0.15;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.16), brass);
      head.position.set(0, 0.35, 0.02);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.1, 8).rotateX(Math.PI / 2), brass);
      nozzle.position.set(0, 0.36, 0.14);
      const trig = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.03), iron);
      trig.position.set(0, 0.27, 0.08);
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), led);
      light.position.set(0, 0.4, 0.06);
      t.add(bottle, head, nozzle, trig, light);
    }
    // Sun & Moon Grow-Lamp Switch
    {
      const t = mkTool("lamp", 0.33);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.22), brass);
      base.position.y = 0.03;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20).rotateX(Math.PI / 2), teak);
      dial.position.set(0, 0.22, 0);
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), iron);
      lever.position.set(0, 0.16, 0.03);
      lever.rotation.z = 0.5;
      const sunB = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), sunMat);
      sunB.position.set(-0.07, 0.3, 0.03);
      const moonB = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), moonMat);
      moonB.position.set(0.07, 0.3, 0.03);
      t.add(base, dial, lever, sunB, moonB);
    }
    // Botanical Shears & Care Tonic
    {
      const t = mkTool("care", 0.99);
      for (const s of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.012), steel);
        blade.position.set(-0.06, 0.2, 0);
        blade.rotation.z = s * 0.3;
        const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 14), red);
        ringH.position.set(-0.06 + s * 0.05, 0.05, 0);
        t.add(blade, ringH);
      }
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.18, 12), green);
      bottle.position.set(0.1, 0.09, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.06, 8), green);
      neck.position.set(0.1, 0.21, 0);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.04, 8), teak);
      cork.position.set(0.1, 0.26, 0);
      t.add(bottle, neck, cork);
    }
    // Selection halo
    this.toolHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.025, 8, 32).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.toolHalo.position.y = 0.96;
    rack.add(this.toolHalo);
    this.rackGroup = rack;
    this.obstacles = [{ x: rack.position.x, z: rack.position.z, r: 1.55 }];
  }

  _buildChamber() {
    const ch = new THREE.Group();
    ch.position.copy(this._rotundaSpot(-Math.PI / 4, 6.2));
    this._faceCenter(ch);
    this.scene.add(ch);
    const brass = getSurfaceMaterial("brass");
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.9, 16), brass);
    ped.position.y = 0.45;
    ped.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), getSurfaceMaterial("teak"));
    top.position.y = 0.94;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 20, 1, true), getGlassMaterial("#fdf6e3", 0.22));
    jar.position.y = 1.33;
    const jarTop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), getGlassMaterial("#fdf6e3", 0.22));
    jarTop.position.y = 1.68;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), brass);
    knob.position.y = 2.12;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffc93c, emissiveIntensity: 1.6 }));
    core.position.y = 1.32;
    ch.add(ped, top, jar, jarTop, knob, core);
    // Swirling pollen
    const n = 40;
    const pos = new Float32Array(n * 3);
    this.pollenSeeds = [];
    for (let i = 0; i < n; i += 1) this.pollenSeeds.push({ a: Math.random() * 6.28, r: 0.12 + Math.random() * 0.25, y: Math.random() * 0.6, s: 0.6 + Math.random() * 1.2 });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.pollenPts = new THREE.Points(geo, new THREE.PointsMaterial({ map: getDotTexture(), color: 0xffe066, size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pollenPts.position.y = 1.02;
    ch.add(this.pollenPts);
    this.chamberCore = core;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.1;
    ch.add(hit);
    this.registerPickable(ch, { kind: "chamber" });
    const label = makeLabelSprite("Cross-Pollination Chamber", { scale: 1.3 });
    label.position.y = 2.55;
    ch.add(label);
    this.obstacles.push({ x: ch.position.x, z: ch.position.z, r: 1.0 });
  }

  _buildPlaque() {
    const p = new THREE.Group();
    p.position.copy(this._rotundaSpot((-3 * Math.PI) / 4, 6.4));
    this._faceCenter(p);
    this.scene.add(p);
    const teak = getSurfaceMaterial("teak");
    const brass = getSurfaceMaterial("brass");
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.6, 0.12), teak);
    board.position.y = 1.75;
    board.castShadow = true;
    for (const sx of [-1.05, 1.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), brass);
      post.position.set(sx, 0.5, 0);
      p.add(post);
    }
    this.plaqueCanvas = makeCanvas(512, 320);
    this.plaqueTex = new THREE.CanvasTexture(this.plaqueCanvas);
    this.plaqueTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.44), new THREE.MeshStandardMaterial({ map: this.plaqueTex, roughness: 0.55, metalness: 0.15, emissive: 0xffffff, emissiveMap: this.plaqueTex, emissiveIntensity: 0.18 }));
    face.position.set(0, 1.75, 0.065);
    p.add(board, face);
    this.registerPickable(p, { kind: "plaque" });
    this.setLeaderboard([]);
    this.obstacles.push({ x: p.position.x, z: p.position.z, r: 1.4 });
  }

  _buildTree() {
    const t = new THREE.Group();
    this.scene.add(t);
    const brass = getSurfaceMaterial("brass");
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.35, 24), brass);
    base.position.y = 0.17;
    base.castShadow = base.receiveShadow = true;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 6, 48).rotateX(Math.PI / 2), ringMat);
    ring.position.y = 0.36;
    t.add(base, ring);
    // Procedural branch skeleton (merged tubes)
    const holo = new THREE.Group();
    holo.position.y = 0.36;
    t.add(holo);
    const mat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const leafPts = [];
    const rng = (() => {
      let s = 7;
      return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    })();
    const branch = (start, dir, len, rad, depth) => {
      const end = start.clone().add(dir.clone().multiplyScalar(len));
      const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3((rng() - 0.5) * 0.2, 0, (rng() - 0.5) * 0.2));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 6, rad, 5, false), mat);
      holo.add(tube);
      if (depth <= 0) {
        for (let i = 0; i < 9; i += 1) leafPts.push(end.x + (rng() - 0.5) * 0.7, end.y + (rng() - 0.3) * 0.5, end.z + (rng() - 0.5) * 0.7);
        return;
      }
      const n = depth > 2 ? 3 : 2;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + rng();
        const nd = dir.clone().multiplyScalar(0.55).add(new THREE.Vector3(Math.cos(a) * 0.6, 0.35, Math.sin(a) * 0.6)).normalize();
        branch(end, nd, len * 0.68, rad * 0.62, depth - 1);
      }
    };
    branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 1.5, 0.11, 4);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(leafPts, 3));
    const colors = new Float32Array(leafPts.length);
    for (let i = 0; i < colors.length; i += 3) {
      const c = new THREE.Color().setHSL(0.42 + Math.random() * 0.12, 0.9, 0.6);
      colors[i] = c.r;
      colors[i + 1] = c.g;
      colors[i + 2] = c.b;
    }
    lg.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.treeLeaves = new THREE.Points(lg, new THREE.PointsMaterial({ map: getDotTexture(), size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    holo.add(this.treeLeaves);
    this.treeLeafTotal = leafPts.length / 3;
    this.treeHolo = holo;
    this.treeMat = mat;
    this.treeRing = ring;
    this.treeGroup = t;
    this.treeLevel = 0;
    this.treeScale = 0.5;
    this.registerPickable(t, { kind: "tree" });
    this.obstacles.push({ x: 0, z: 0, r: 1.5 });
    this.setTreeLevel(0);
  }

  /* ---------------- Wings ---------------- */

  _wingGroup(id) {
    const g = new THREE.Group();
    g.rotation.y = WING_YAW[id];
    this.scene.add(g);
    return g;
  }

  _buildWing(wing) {
    const id = wing.id;
    const g = this._wingGroup(id);
    if (!this.wingGroups) this.wingGroups = {};
    this.wingGroups[id] = g;
    const iron = getSurfaceMaterial("iron");
    const floorMat = id === 3 ? getSurfaceMaterial("tile", 6) : getSurfaceMaterial("stone", 5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(WING_HALF * 2, WING_LEN).rotateX(-Math.PI / 2), floorMat);
    floor.position.set(0, 0.005, WING_ZC);
    floor.receiveShadow = true;
    g.add(floor);
    const tint = wing.glassTint;
    const glass = id === 4 ? getGlassMaterial("#3b3f9e", 0.34) : getGlassMaterial(tint, 0.14);
    // Side walls: iron plinth + glass
    for (const s of [-1, 1]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, WING_LEN), iron);
      plinth.position.set(s * WING_HALF, 0.3, WING_ZC);
      plinth.receiveShadow = true;
      g.add(plinth);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(WING_LEN, WALL_H - 0.6), glass);
      wall.position.set(s * WING_HALF, (WALL_H + 0.6) / 2, WING_ZC);
      wall.rotation.y = Math.PI / 2;
      wall.renderOrder = 3;
      g.add(wall);
      const cond = new THREE.Mesh(wall.geometry, this._condensationMat());
      cond.position.copy(wall.position);
      cond.position.x -= s * 0.04;
      cond.rotation.y = Math.PI / 2;
      cond.renderOrder = 4;
      g.add(cond);
    }
    // Barrel roof
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(WING_HALF, WING_HALF, WING_LEN, 18, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), glass);
    roof.position.set(0, WALL_H, WING_ZC);
    roof.renderOrder = 3;
    g.add(roof);
    // End wall (glass lunette + rose window ring)
    const endGlass = new THREE.Mesh(new THREE.PlaneGeometry(WING_HALF * 2, WALL_H), glass);
    endGlass.position.set(0, WALL_H / 2, WING_Z1);
    endGlass.renderOrder = 3;
    const lunette = new THREE.Mesh(new THREE.CircleGeometry(WING_HALF, 18, 0, Math.PI), glass);
    lunette.position.set(0, WALL_H, WING_Z1);
    lunette.renderOrder = 3;
    const rose = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 8, 32), getSurfaceMaterial("brass"));
    rose.position.set(0, WALL_H + 1.8, WING_Z1 - 0.05);
    const condEnd = new THREE.Mesh(endGlass.geometry, this._condensationMat());
    condEnd.position.set(0, WALL_H / 2, WING_Z1 - 0.04);
    condEnd.renderOrder = 4;
    g.add(endGlass, lunette, rose, condEnd);
    const endPlinth = new THREE.Mesh(new THREE.BoxGeometry(WING_HALF * 2, 0.6, 0.3), iron);
    endPlinth.position.set(0, 0.3, WING_Z1);
    g.add(endPlinth);

    if (id === 1) this._decorMeadow(g);
    else if (id === 2) this._decorCloudforest(g);
    else if (id === 3) this._decorLab(g);
    else this._decorNight(g);
  }

  _condensationMat() {
    if (!this.condMat) {
      this.condMat = new THREE.MeshBasicMaterial({ map: getCondensationTexture(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    }
    return this.condMat;
  }

  _benches(g, topMat, height, color = null) {
    const iron = getSurfaceMaterial("iron");
    const len = 21;
    const legGeo = new THREE.BoxGeometry(0.08, height, 0.08);
    for (const s of [-1, 1]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, len), topMat);
      top.position.set(s * PLOT_LAT, height - 0.05, 21);
      top.castShadow = top.receiveShadow = true;
      g.add(top);
      const legs = new THREE.InstancedMesh(legGeo, iron, 16);
      const m = new THREE.Matrix4();
      let k = 0;
      for (let i = 0; i < 8; i += 1) {
        for (const dx of [-0.75, 0.75]) {
          m.makeTranslation(s * PLOT_LAT + dx, (height - 0.1) / 2, 11 + i * (20 / 7));
          legs.setMatrixAt(k, m);
          k += 1;
        }
      }
      legs.castShadow = true;
      g.add(legs);
      if (color) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, len), color);
        trim.position.set(s * (PLOT_LAT - 0.86), height - 0.12, 21);
        g.add(trim);
      }
    }
  }

  _mistEmitter(g, positions) {
    const n = positions.length * 14;
    const pos = new Float32Array(n * 3);
    const seeds = [];
    for (let i = 0; i < n; i += 1) {
      const p = positions[i % positions.length];
      seeds.push({ ox: p.x, oy: p.y, oz: p.z, t: Math.random(), vx: (Math.random() - 0.5) * 0.8, vz: (Math.random() - 0.5) * 0.8 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: getDotTexture(), color: 0xe0f2fe, size: 0.32, transparent: true, opacity: 0.28, depthWrite: false }));
    pts.frustumCulled = false;
    g.add(pts);
    const wingId = this._buildingWing;
    this.addUpdater((dt) => {
      if (this.frame % 2 && this._wingDistance(wingId) > 18) return;
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i += 1) {
        const s = seeds[i];
        s.t += dt * 0.35;
        if (s.t > 1) s.t -= 1;
        a[i * 3] = s.ox + s.vx * s.t;
        a[i * 3 + 1] = s.oy + s.t * 0.9 - s.t * s.t * 0.6;
        a[i * 3 + 2] = s.oz + s.vz * s.t;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  _decorMeadow(g) {
    this._buildingWing = 1;
    this._benches(g, getSurfaceMaterial("teak"), PLOT_BASE_Y[1], getSurfaceMaterial("terracotta"));
    // Stone path border + brass mist sprinkler posts
    const brass = getSurfaceMaterial("brass");
    const nozzles = [];
    for (let i = 0; i < 4; i += 1) {
      const z = 13.8 + i * 5.4;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 6), brass);
        post.position.set(s * 2.45, 1.3, z);
        g.add(post);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), brass);
        head.position.set(s * 2.45, 2.62, z);
        g.add(head);
        nozzles.push(new THREE.Vector3(s * 2.45, 2.62, z));
      }
    }
    this._mistEmitter(g, nozzles);
  }

  _decorCloudforest(g) {
    this._buildingWing = 2;
    const stone = getSurfaceMaterial("stone");
    for (const s of [-1, 1]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, PLOT_BASE_Y[2], 21), stone);
      shelf.position.set(s * PLOT_LAT, PLOT_BASE_Y[2] / 2, 21);
      shelf.castShadow = shelf.receiveShadow = true;
      g.add(shelf);
    }
    // Mossy basalt rockery boulders
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), getSurfaceMaterial("stone"), 30);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 30; i += 1) {
      const s = i % 2 ? 1 : -1;
      q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
      const k = 0.5 + Math.random() * 0.7;
      m.compose(new THREE.Vector3(s * (4.45 + Math.random() * 0.2), 0.3 + Math.random() * 0.4, 10.5 + (i / 30) * 21), q, new THREE.Vector3(k, k * 0.8, k));
      rocks.setMatrixAt(i, m);
    }
    rocks.castShadow = rocks.receiveShadow = true;
    g.add(rocks);
    // Cascading water wall at the end
    const c = makeCanvas(64, 256);
    const x = c.getContext("2d");
    x.fillStyle = "rgba(120,190,210,0.35)";
    x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i += 1) {
      x.fillStyle = `rgba(235,250,255,${0.25 + Math.random() * 0.5})`;
      x.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 20 + Math.random() * 60);
    }
    this.waterTex = new THREE.CanvasTexture(c);
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(4, 1);
    this.waterTex.colorSpace = THREE.SRGBColorSpace;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), new THREE.MeshStandardMaterial({ map: this.waterTex, transparent: true, roughness: 0.05, metalness: 0.2, emissive: 0x2a6a7a, emissiveIntensity: 0.3 }));
    wall.position.set(0, 1.9, WING_Z1 - 0.5);
    wall.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 0.3), getSurfaceMaterial("stone"));
    back.position.set(0, 1.8, WING_Z1 - 0.3);
    const basin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 1.0), getSurfaceMaterial("stone"));
    basin.position.set(0, 0.22, WING_Z1 - 0.9);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2e7f8f, roughness: 0.05, metalness: 0.3 }));
    pool.position.set(0, 0.42, WING_Z1 - 0.9);
    g.add(back, wall, basin, pool);
    this.addUpdater((dt) => {
      this.waterTex.offset.y += dt * 0.6;
    });
    // Misting nozzles overhead
    const nozzles = [];
    for (let i = 0; i < 5; i += 1) nozzles.push(new THREE.Vector3((i % 2 ? 1 : -1) * 3.3, 3.3, 12 + i * 4.5));
    this._mistEmitter(g, nozzles);
  }

  _decorLab(g) {
    this._buildingWing = 3;
    const brass = getSurfaceMaterial("brass");
    const ped = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, PLOT_BASE_Y[3], 14).translate(0, PLOT_BASE_Y[3] / 2, 0), brass, 12);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 12; i += 1) {
      const s = i < 6 ? -1 : 1;
      m.makeTranslation(s * PLOT_LAT, 0, PLOT_Z0 + (i % 6) * PLOT_DZ);
      ped.setMatrixAt(i, m);
    }
    ped.castShadow = ped.receiveShadow = true;
    g.add(ped);
    // Glass prism light splitters hanging from the ridge with rainbow fans
    const prismMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ff, roughness: 0.02, metalness: 0.4, transparent: true, opacity: 0.55, envMapIntensity: 2.4 });
    const c = makeCanvas(256, 32);
    const x = c.getContext("2d");
    const gr = x.createLinearGradient(0, 0, 256, 0);
    ["#ff3b3b", "#ff9f1c", "#ffee32", "#3ddc84", "#3b82f6", "#8b5cf6"].forEach((h, i) => gr.addColorStop(i / 5, h));
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 32);
    const rainbow = new THREE.CanvasTexture(c);
    rainbow.colorSpace = THREE.SRGBColorSpace;
    const fanMat = new THREE.MeshBasicMaterial({ map: rainbow, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.prisms = [];
    for (let i = 0; i < 4; i += 1) {
      const z = 13.5 + i * 5.2;
      const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 3), prismMat);
      prism.position.set(0, 5.6, z);
      prism.rotation.z = Math.PI / 2;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.6, 4), brass);
      chain.position.set(0, 7.2, z);
      const fan = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.2, 24, 1, true, 0, Math.PI * 0.5), fanMat);
      fan.position.set(0, 3, z);
      fan.rotation.y = i * 1.3;
      g.add(prism, chain, fan);
      this.prisms.push({ prism, fan });
    }
    this.addUpdater((dt) => {
      for (const p of this.prisms) {
        p.prism.rotation.x += dt * 0.3;
        p.fan.rotation.y += dt * 0.12;
      }
    });
  }

  _decorNight(g) {
    this._buildingWing = 4;
    const basalt = getSurfaceMaterial("stone", 1, { color: 0x4b4f6b });
    const plinths = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.46, 0.52, PLOT_BASE_Y[4], 6).translate(0, PLOT_BASE_Y[4] / 2, 0), basalt, 12);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 12; i += 1) {
      const s = i < 6 ? -1 : 1;
      m.makeTranslation(s * PLOT_LAT, 0, PLOT_Z0 + (i % 6) * PLOT_DZ);
      plinths.setMatrixAt(i, m);
    }
    plinths.castShadow = plinths.receiveShadow = true;
    g.add(plinths);
    // Glowing crystal clusters along the walls
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x38e1ff, emissiveIntensity: 1.4, roughness: 0.15 });
    const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat, 24);
    const q = new THREE.Quaternion();
    for (let i = 0; i < 24; i += 1) {
      const s = i % 2 ? 1 : -1;
      q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.6, Math.random() * 3, (Math.random() - 0.5) * 0.6));
      const k = 0.6 + Math.random() * 0.9;
      m.compose(new THREE.Vector3(s * 4.55, 0.25 * k, 10 + (i / 24) * 22), q, new THREE.Vector3(k * 0.6, k * 1.8, k * 0.6));
      crystals.setMatrixAt(i, m);
    }
    g.add(crystals);
    // Two point-light halos
    this.nightLights = [];
    const haloMat = new THREE.SpriteMaterial({ map: getDotTexture(), color: 0x7cf7ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const z of [15, 26]) {
      const pl = new THREE.PointLight(0x7cf7ff, 5, 11, 2);
      pl.position.set(0, 3.2, z);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.2, 2.2, 1);
      halo.position.copy(pl.position);
      g.add(pl, halo);
      this.nightLights.push(pl);
    }
    // Floating spores
    const n = 160;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const seeds = [];
    for (let i = 0; i < n; i += 1) {
      seeds.push({ x: (Math.random() - 0.5) * 9, y: 0.3 + Math.random() * 5, z: 9 + Math.random() * 24, p: Math.random() * 6.28 });
      const c = new THREE.Color().setHSL(0.5 + Math.random() * 0.3, 0.9, 0.65);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const spores = new THREE.Points(geo, new THREE.PointsMaterial({ map: getDotTexture(), size: 0.14, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    spores.frustumCulled = false;
    g.add(spores);
    this.addUpdater((dt, t) => {
      if (this.frame % 2 && this._wingDistance(4) > 20) return;
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i += 1) {
        const s = seeds[i];
        s.y += dt * 0.12;
        if (s.y > 5.5) s.y = 0.3;
        a[i * 3] = s.x + Math.sin(t * 0.5 + s.p) * 0.3;
        a[i * 3 + 1] = s.y;
        a[i * 3 + 2] = s.z + Math.cos(t * 0.4 + s.p) * 0.3;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  _buildStructureInstances() {
    // Instanced riveted iron arches, posts and purlins across all four wings
    const iron = getSurfaceMaterial("iron");
    const arches = 9;
    const archGeo = new THREE.TorusGeometry(WING_HALF, 0.09, 6, 22, Math.PI);
    const postGeo = new THREE.BoxGeometry(0.16, WALL_H, 0.16).translate(0, WALL_H / 2, 0);
    const purlinGeo = new THREE.CylinderGeometry(0.035, 0.035, WING_LEN, 5).rotateX(Math.PI / 2);
    const archMesh = new THREE.InstancedMesh(archGeo, iron, arches * 4);
    const postMesh = new THREE.InstancedMesh(postGeo, iron, arches * 8);
    const purlinMesh = new THREE.InstancedMesh(purlinGeo, iron, 7 * 4);
    const local = new THREE.Matrix4();
    const wm = new THREE.Matrix4();
    let ai = 0;
    let pi = 0;
    let ui = 0;
    for (const id of [1, 2, 3, 4]) {
      wm.makeRotationY(WING_YAW[id]);
      for (let k = 0; k < arches; k += 1) {
        const z = WING_Z0 + 0.6 + k * ((WING_LEN - 1) / (arches - 1));
        local.makeTranslation(0, WALL_H, z);
        archMesh.setMatrixAt(ai, wm.clone().multiply(local));
        ai += 1;
        for (const s of [-1, 1]) {
          local.makeTranslation(s * WING_HALF, 0, z);
          postMesh.setMatrixAt(pi, wm.clone().multiply(local));
          pi += 1;
        }
      }
      for (let j = 0; j < 7; j += 1) {
        const a = ((j + 1) / 8) * Math.PI;
        local.makeTranslation(Math.cos(a) * WING_HALF, WALL_H + Math.sin(a) * WING_HALF, WING_ZC);
        purlinMesh.setMatrixAt(ui, wm.clone().multiply(local));
        ui += 1;
      }
    }
    archMesh.castShadow = postMesh.castShadow = purlinMesh.castShadow = true;
    // Dome ribs
    const ribGeo = new THREE.TorusGeometry(ROTUNDA_R, 0.1, 6, 18, Math.PI / 2);
    const ribs = new THREE.InstancedMesh(ribGeo, iron, 12);
    for (let k = 0; k < 12; k += 1) {
      local.makeRotationY((k / 12) * Math.PI * 2);
      local.setPosition(0, 4, 0);
      ribs.setMatrixAt(k, local);
    }
    ribs.castShadow = true;
    // Brass filigree loops along the ring beam
    const fil = new THREE.InstancedMesh(new THREE.TorusGeometry(0.28, 0.025, 5, 14), getSurfaceMaterial("brass"), 40);
    const q = new THREE.Quaternion();
    for (let k = 0; k < 40; k += 1) {
      const a = (k / 40) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
      local.compose(new THREE.Vector3(Math.sin(a) * (ROTUNDA_R - 0.05), 3.55, Math.cos(a) * (ROTUNDA_R - 0.05)), q, new THREE.Vector3(1, 1, 1));
      fil.setMatrixAt(k, local);
    }
    this.scene.add(archMesh, postMesh, purlinMesh, ribs, fil);
  }

  /* ---------------- Light shafts + rain ---------------- */

  _buildShafts() {
    const plane = new THREE.PlaneGeometry(1.6, 13).translate(0, 6.5, 0);
    const plane2 = plane.clone().rotateY(Math.PI / 2);
    const geo = new THREE.BufferGeometry();
    const merged = [plane, plane2];
    const pos = [];
    const uv = [];
    for (const p of merged) {
      const pp = p.toNonIndexed();
      pos.push(...pp.attributes.position.array);
      uv.push(...pp.attributes.uv.array);
      pp.dispose();
    }
    plane.dispose();
    plane2.dispose();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.shaftMat = new THREE.MeshBasicMaterial({ map: getShaftTexture(), color: 0xfff1c8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.shafts = [];
    const spots = [new THREE.Vector3(1.8, 0, 1.2), new THREE.Vector3(-2.2, 0, -1.6), new THREE.Vector3(0.5, 0, -3)];
    for (const id of [1, 2, 3, 4]) {
      const b = wingBasis(id);
      for (const along of [14, 21.5, 29]) {
        const lat = (along % 2 ? 1 : -1) * 0.8;
        spots.push(new THREE.Vector3(b.ax * along + b.lx * lat, 0, b.az * along + b.lz * lat));
      }
    }
    for (const p of spots) {
      const m = new THREE.Mesh(geo, this.shaftMat);
      m.position.copy(p);
      m.renderOrder = 5;
      m.frustumCulled = false;
      this.scene.add(m);
      this.shafts.push(m);
    }
  }

  _buildRain() {
    const n = 520;
    this.rainCount = n;
    const geo = new THREE.PlaneGeometry(0.025, 0.42);
    this.rainMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false }), n);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainMesh.renderOrder = 6;
    this.rainDrops = [];
    for (let i = 0; i < n; i += 1) this.rainDrops.push(this._newDrop({}));
    this.scene.add(this.rainMesh);
    this._rainLocal = new THREE.Matrix4();
    this._rainWing = {};
    for (const id of [1, 2, 3, 4]) this._rainWing[id] = new THREE.Matrix4().makeRotationY(WING_YAW[id]);
  }

  _newDrop(d) {
    d.wing = 1 + Math.floor(Math.random() * 4);
    d.z = WING_Z0 + 0.5 + Math.random() * (WING_LEN - 1);
    d.side = Math.random() < 0.5 ? -1 : 1;
    d.phi = Math.PI / 2 - d.side * (0.05 + Math.random() * 1.0);
    d.speed = 0.25 + Math.random() * 0.45;
    return d;
  }

  _updateRain(dt) {
    const amt = this.skyState.rain;
    this.rainMesh.visible = amt > 0.02;
    if (!this.rainMesh.visible) return;
    this.rainMesh.material.opacity = 0.55 * Math.min(1, amt);
    const active = Math.floor(this.rainCount * Math.min(1, amt));
    const m = this._rainLocal;
    if (!this._rainTmp) {
      this._rainTmp = { q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), zero: new THREE.Matrix4().makeScale(0, 0, 0), out: new THREE.Matrix4() };
    }
    const { q, e, v, s, zero, out } = this._rainTmp;
    for (let i = 0; i < this.rainCount; i += 1) {
      if (i >= active) {
        this.rainMesh.setMatrixAt(i, zero);
        continue;
      }
      const d = this.rainDrops[i];
      d.phi += d.side * d.speed * dt * (0.4 + Math.abs(Math.cos(d.phi)) * 1.6) * (1 + amt * 0.4);
      if (d.phi < 0.05 || d.phi > Math.PI - 0.05) this._newDrop(d);
      const r = WING_HALF * 0.985;
      v.set(Math.cos(d.phi) * r, WALL_H + Math.sin(d.phi) * r, d.z);
      e.set(0, 0, d.phi);
      q.setFromEuler(e);
      m.compose(v, q, s);
      out.multiplyMatrices(this._rainWing[d.wing], m);
      this.rainMesh.setMatrixAt(i, out);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------------- Plots ---------------- */

  plotLocal(plotIndex) {
    const idx = clamp(Math.floor(plotIndex), 0, 47);
    const wingId = Math.floor(idx / 12) + 1;
    const i = idx % 12;
    const side = i < 6 ? -1 : 1;
    return { wingId, lat: side * PLOT_LAT, along: PLOT_Z0 + (i % 6) * PLOT_DZ };
  }

  wingPoint(wingId, lat, along, y = 0) {
    if (!wingId) return new THREE.Vector3(Math.sin(lat) * along, y, Math.cos(lat) * along);
    const b = wingBasis(wingId);
    return new THREE.Vector3(b.ax * along + b.lx * lat, y, b.az * along + b.lz * lat);
  }

  getPlotWorldPosition(plotIndex) {
    const L = this.plotLocal(plotIndex);
    return this.wingPoint(L.wingId, L.lat, L.along, PLOT_BASE_Y[L.wingId]);
  }

  /** Approximate top of the plant (for perching pests/creatures). */
  getPlotTopPosition(plotIndex) {
    const p = this.getPlotWorldPosition(plotIndex);
    const plot = this.plots[plotIndex];
    const soil = plot && plot.vesselInfo ? plot.vesselInfo.soilY : 0.36;
    const stage = plot && plot.data ? Number(plot.data.stage) || 0 : 0;
    p.y += soil + [0.08, 0.2, 0.5, 0.75][stage];
    return p;
  }

  _buildPlots() {
    const hitGeo = new THREE.BoxGeometry(1.3, 1.6, 1.3).translate(0, 0.8, 0);
    hitGeo.userData.shared = true;
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    for (let i = 0; i < 48; i += 1) {
      const L = this.plotLocal(i);
      const root = new THREE.Group();
      root.position.copy(this.getPlotWorldPosition(i));
      root.rotation.y = WING_YAW[L.wingId] + (L.lat < 0 ? Math.PI / 2 : -Math.PI / 2);
      this.scene.add(root);
      const hit = new THREE.Mesh(hitGeo, hitMat);
      root.add(hit);
      const canvas = makeCanvas(256, 86);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sprite.scale.set(1.25, 0.42, 1);
      sprite.position.y = 1.95;
      sprite.visible = false;
      sprite.renderOrder = 8;
      root.add(sprite);
      const plot = { index: i, wingId: L.wingId, root, hit, sprite, canvas, tex, nameKey: "", plant: null, plantKey: "", vessel: null, vesselType: "", vesselInfo: null, pest: null, pestType: null, data: null, dist: 0 };
      this.plots.push(plot);
      this.registerPickable(root, { kind: "plot", plotIndex: i });
      this._setVessel(plot, WING_BY_ID[L.wingId].vessel);
    }
    // Selected plot ring
    this.plotRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.035, 8, 40).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.plotRing.visible = false;
    this.scene.add(this.plotRing);
  }

  _setVessel(plot, type) {
    if (plot.vessel) {
      plot.root.remove(plot.vessel);
    }
    const wing = WING_BY_ID[plot.wingId];
    const v = buildVessel(type, { tintHex: wing.glassTint === "#2a2f6e" ? "#cfd6ff" : wing.glassTint, glowHex: wing.accentHex });
    plot.vessel = v.group;
    plot.vesselType = v.type;
    plot.vesselInfo = v;
    plot.root.add(v.group);
    if (plot.plant) {
      plot.plant.position.y = v.soilY;
      plot.plant.scale.setScalar(v.plantScale);
    }
  }

  _setPest(plot, type) {
    if (plot.pestType === type) return;
    if (plot.pest) {
      plot.root.remove(plot.pest);
      plot.pest = null;
    }
    plot.pestType = type;
    if (!type) return;
    const g = new THREE.Group();
    const soil = plot.vesselInfo ? plot.vesselInfo.soilY : 0.36;
    if (type === "aphids") {
      if (!this._aphidGeo) {
        this._aphidGeo = new THREE.SphereGeometry(0.022, 6, 5);
        this._aphidMat = new THREE.MeshStandardMaterial({ color: 0x9ae63c, roughness: 0.4, emissive: 0x1a3d00, emissiveIntensity: 0.4 });
      }
      for (let i = 0; i < 14; i += 1) {
        const a = Math.random() * 6.28;
        const m = new THREE.Mesh(this._aphidGeo, this._aphidMat);
        m.position.set(Math.cos(a) * 0.03, soil + 0.05 + Math.random() * 0.3, Math.sin(a) * 0.03);
        m.scale.set(1, 0.8, 1.3);
        g.add(m);
      }
      g.userData.kind = "aphids";
    } else {
      if (!this._blightMat) this._blightMat = new THREE.SpriteMaterial({ map: getDotTexture(), color: 0xb8a070, transparent: true, opacity: 0.6, depthWrite: false });
      for (let i = 0; i < 10; i += 1) {
        const s = new THREE.Sprite(this._blightMat);
        s.userData.seed = Math.random() * 6.28;
        s.scale.setScalar(0.18 + Math.random() * 0.15);
        g.add(s);
      }
      g.userData.kind = "blight";
      g.userData.soil = soil;
    }
    plot.pest = g;
    plot.root.add(g);
  }

  syncPlots(plots = []) {
    if (!Array.isArray(plots)) return;
    for (const p of plots) {
      const idx = Number(p && p.plotIndex);
      if (!Number.isFinite(idx) || idx < 0 || idx > 47) continue;
      const plot = this.plots[idx];
      const prev = plot.data;
      plot.data = p;
      const vt = p.vesselType || WING_BY_ID[plot.wingId].vessel;
      if (vt !== plot.vesselType) this._setVessel(plot, vt);
      const sp = p.speciesId ? SPECIES_BY_ID[p.speciesId] : null;
      const stage = clamp(Number(p.stage) || 0, 0, 3);
      const health = Number(p.healthLevel ?? 100);
      const water = Number(p.waterLevel ?? 100);
      const wilted = health < 40 || water <= 0;
      const key = sp ? `${sp.id}:${stage}:${wilted ? 1 : 0}` : "";
      if (key !== plot.plantKey) {
        if (plot.plant) plot.root.remove(plot.plant);
        plot.plant = null;
        if (sp) {
          plot.plant = buildPlantMesh(sp, stage, { health, water });
          plot.plant.position.y = plot.vesselInfo.soilY;
          plot.plant.scale.setScalar(plot.vesselInfo.plantScale);
          plot.plant.rotation.y = (idx * 1.7) % 6.28;
          plot.root.add(plot.plant);
        }
        if (!this.firstSync && prev && sp && prev.speciesId === p.speciesId && stage > (Number(prev.stage) || 0)) {
          this.onStageUp(idx, stage, p);
          if (stage === 3) this.playBloomFx(idx);
        }
        plot.plantKey = key;
      }
      this._setPest(plot, p.pestType || null);
      const label = p.ownerLabel || "";
      const nk = `${label}|${Math.round(water / 20)}|${Math.round(health / 20)}|${p.needsHelp ? 1 : 0}|${p.paused ? 1 : 0}|${p.pestType || ""}`;
      if (nk !== plot.nameKey) {
        plot.nameKey = nk;
        if (label) {
          drawNameplate(plot.canvas, { label, water, health, needsHelp: p.needsHelp, paused: p.paused, pest: p.pestType });
          plot.tex.needsUpdate = true;
        }
      }
      plot.sprite.userData.hasLabel = Boolean(label);
    }
    this.firstSync = false;
  }

  setSelectedPlot(index) {
    this.selectedPlot = Number.isFinite(index) && index >= 0 ? index : -1;
    if (this.selectedPlot < 0) {
      this.plotRing.visible = false;
      return;
    }
    const p = this.getPlotWorldPosition(this.selectedPlot);
    this.plotRing.position.set(p.x, p.y + 0.03, p.z);
    this.plotRing.visible = true;
  }

  setSelectedTool(tool) {
    if (!TOOL_ORDER.includes(tool)) return;
    this.selectedTool = tool;
    const m = this.toolMeshes[tool];
    if (m) this.toolHalo.position.x = m.position.x;
  }

  /* ---------------- Rotunda data displays ---------------- */

  setLeaderboard(list = []) {
    const x = this.plaqueCanvas.getContext("2d");
    const W = 512;
    const H = 320;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2b1d0c");
    g.addColorStop(1, "#140d05");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "#d4a94c";
    x.lineWidth = 10;
    x.strokeRect(8, 8, W - 16, H - 16);
    x.lineWidth = 2;
    x.strokeRect(20, 20, W - 40, H - 40);
    x.fillStyle = "#f8e7b8";
    x.font = "800 34px Georgia, serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("Class Leaderboard", W / 2, 50);
    x.font = "600 16px Georgia, serif";
    x.fillStyle = "#c9a24a";
    x.fillText("Most Mature Blooms Harvested", W / 2, 80);
    const rows = Array.isArray(list) ? list.slice(0, 5) : [];
    if (!rows.length) {
      x.font = "600 22px Georgia, serif";
      x.fillStyle = "#e7d6a8";
      x.fillText("Be the first to harvest a bloom!", W / 2, 180);
    }
    const medal = ["#facc15", "#cbd5e1", "#d97706", "#a3a3a3", "#a3a3a3"];
    rows.forEach((r, i) => {
      const y = 116 + i * 40;
      x.fillStyle = medal[i];
      x.beginPath();
      x.arc(56, y, 14, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#1a1208";
      x.font = "900 16px system-ui, sans-serif";
      x.textAlign = "center";
      x.fillText(String(i + 1), 56, y + 1);
      x.textAlign = "left";
      x.fillStyle = "#fdf3d6";
      fitFont(x, String(r.label || ""), 300, 22, 700, "Georgia, serif");
      x.fillText(String(r.label || ""), 84, y + 1);
      x.textAlign = "right";
      x.fillStyle = "#facc15";
      x.font = "800 22px Georgia, serif";
      x.fillText(String(Number(r.harvests) || 0), W - 44, y + 1);
    });
    this.plaqueTex.needsUpdate = true;
  }

  setTreeLevel(level = 0) {
    this.treeLevel = clamp(Number(level) || 0, 0, 10);
    this.treeScaleTarget = 0.45 + this.treeLevel * 0.06;
    const visible = Math.floor(this.treeLeafTotal * (0.15 + this.treeLevel * 0.085));
    this.treeLeaves.geometry.setDrawRange(0, Math.min(this.treeLeafTotal, visible));
  }

  /* ---------------- Visitors (AI-strolling classmates) ---------------- */

  setVisitors(list = [], myLoginId = "") {
    const wanted = new Map();
    (Array.isArray(list) ? list : []).filter((v) => v && v.login_id && v.login_id !== myLoginId).slice(0, 8).forEach((v) => wanted.set(v.login_id, v));
    for (const [id, v] of this.visitors) {
      if (!wanted.has(id)) {
        this.scene.remove(v.fig.group);
        this.scene.remove(v.pet);
        disposeObject(v.label);
        v.pet.material.dispose();
        this.visitors.delete(id);
      }
    }
    for (const [id, info] of wanted) {
      if (this.visitors.has(id)) continue;
      const body = colorFromString(id, 0.45, 0.42);
      const fig = buildFigure({ bodyHex: `#${body.getHexString()}`, accentHex: "#c9a24a" });
      const start = this._randomWalkPoint();
      fig.group.position.set(start.x, 0, start.z);
      fig.group.scale.setScalar(0.92);
      const label = makeLabelSprite(String(info.label || "Classmate"), { scale: 1 });
      label.material.map.userData.owned = true;
      label.position.y = 2.05;
      fig.group.add(label);
      const pet = buildPetOrb(`#${colorFromString(info.equippedPet || id, 0.85, 0.62).getHexString()}`);
      this.scene.add(fig.group, pet);
      this.visitors.set(id, { fig, label, pet, target: this._randomWalkPoint(), wait: Math.random() * 3, speed: 0.9 + Math.random() * 0.4 });
    }
  }

  _randomWalkPoint() {
    if (Math.random() < 0.3) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.2 + Math.random() * 5.2;
      return this._resolveWalk(Math.sin(a) * r, Math.cos(a) * r);
    }
    const id = 1 + Math.floor(Math.random() * 4);
    const p = this.wingPoint(id, (Math.random() - 0.5) * 2 * (AISLE - 0.3), 9 + Math.random() * 22);
    return { x: p.x, z: p.z };
  }

  _updateVisitors(dt, t) {
    for (const v of this.visitors.values()) {
      const g = v.fig.group;
      const dx = v.target.x - g.position.x;
      const dz = v.target.z - g.position.z;
      const d = Math.hypot(dx, dz);
      let spd = 0;
      if (v.wait > 0) v.wait -= dt;
      else if (d < 0.3) {
        v.wait = 2 + Math.random() * 5;
        v.target = this._randomWalkPoint();
      } else {
        const step = Math.min(d, v.speed * dt);
        const nx = g.position.x + (dx / d) * step;
        const nz = g.position.z + (dz / d) * step;
        const r = this._resolveWalk(nx, nz);
        if (Math.hypot(r.x - nx, r.z - nz) > 0.01 && Math.random() < 0.02) v.target = this._randomWalkPoint();
        g.position.set(r.x, 0, r.z);
        const yaw = Math.atan2(dx, dz);
        g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 6);
        spd = 0.75;
      }
      const near = g.position.distanceToSquared(this.camera.position) < 400;
      if (near || this.frame % 4 === 0) animateFigure(v.fig, spd, near ? dt : dt * 4);
      v.pet.position.set(g.position.x - Math.sin(g.rotation.y) * 0.6 + 0.35, 1.1 + Math.sin(t * 2.2 + g.position.x) * 0.12, g.position.z - Math.cos(g.rotation.y) * 0.6);
    }
  }

  /* ---------------- Avatar + controls ---------------- */

  _buildAvatar() {
    this.player = buildFigure({ bodyHex: "#2f6f73", accentHex: "#d4a94c" });
    this.scene.add(this.player.group);
    this.playerPet = buildPetOrb("#7cf7ff");
    this.scene.add(this.playerPet);
    this.camYaw = SPAWN_ANGLE;
    this.camPitch = 0.42;
    this.camDist = 7.5;
    this.camDistTarget = 7.5;
    this.camTarget = new THREE.Vector3();
    this.warpToWing(0, true);
  }

  setPlayerAppearance({ loginId = "", equippedPet = null } = {}) {
    const c = colorFromString(equippedPet || loginId || "pet", 0.85, 0.62);
    this.playerPet.material.color.copy(c);
    this.playerPet.material.emissive.copy(c);
    if (this.playerPet.children[0]) this.playerPet.children[0].material.color.copy(c);
  }

  warpToWing(wingId = 0, instant = false) {
    const g = this.player.group;
    if (!wingId) {
      const p = this._rotundaSpot(SPAWN_ANGLE, 6.0);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = Math.atan2(-p.x, -p.z);
      this.camYaw = SPAWN_ANGLE;
    } else {
      const p = this.wingPoint(wingId, 0, 9.6);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = WING_YAW[wingId];
      this.camYaw = WING_YAW[wingId] + Math.PI;
    }
    this.camTarget.set(g.position.x, 1.2, g.position.z);
    if (!instant) this.burst(new THREE.Vector3(g.position.x, 0.8, g.position.z), { count: 40, color: 0x7cf7ff, speed: 2.2, life: 0.9, size: 0.14 });
    this.lastMoveMs = Date.now();
    this._checkWing(true);
  }

  setJoystick(x, y) {
    this.joy.x = clamp(Number(x) || 0, -1, 1);
    this.joy.y = clamp(Number(y) || 0, -1, 1);
  }

  _resolveWalk(x, z) {
    let px = x;
    let pz = z;
    if (px * px + pz * pz > WALK_R * WALK_R) {
      const r = Math.hypot(px, pz) || 1;
      let bx = (px / r) * WALK_R;
      let bz = (pz / r) * WALK_R;
      let bd = (bx - px) ** 2 + (bz - pz) ** 2;
      let inside = false;
      for (const id of [1, 2, 3, 4]) {
        const b = wingBasis(id);
        const al = px * b.ax + pz * b.az;
        const la = px * b.lx + pz * b.lz;
        const cal = clamp(al, 0, WALK_LEN);
        const cla = clamp(la, -AISLE, AISLE);
        if (cal === al && cla === la) {
          inside = true;
          break;
        }
        const cx = b.ax * cal + b.lx * cla;
        const cz = b.az * cal + b.lz * cla;
        const d = (cx - px) ** 2 + (cz - pz) ** 2;
        if (d < bd) {
          bd = d;
          bx = cx;
          bz = cz;
        }
      }
      if (!inside) {
        px = bx;
        pz = bz;
      }
    }
    for (const o of this.obstacles || []) {
      const dx = px - o.x;
      const dz = pz - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r && d > 1e-4) {
        px = o.x + (dx / d) * o.r;
        pz = o.z + (dz / d) * o.r;
      }
    }
    return { x: px, z: pz };
  }

  _bindInput() {
    const typing = (e) => {
      const t = e.target;
      return t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    this._onKeyDown = (e) => {
      if (typing(e)) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        this.keys.add(k);
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    this._onBlur = () => this.keys.clear();
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);

    const ptrs = new Map();
    let pinchDist = 0;
    let downInfo = null;
    const c = this.canvas;
    c.style.touchAction = "none";
    this._onPtrDown = (e) => {
      c.setPointerCapture && c.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        if (downInfo) downInfo.moved = true;
      }
    };
    this._onPtrMove = (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (ptrs.size === 1) {
        if (downInfo && Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) > 7) downInfo.moved = true;
        if (downInfo && downInfo.moved) {
          this.camYaw -= dx * 0.0065;
          this.camPitch = clamp(this.camPitch + dy * 0.005, 0.08, 1.25);
        }
      } else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) this.camDistTarget = clamp(this.camDistTarget * (pinchDist / d), 3, 16);
        pinchDist = d;
      }
    };
    this._onPtrUp = (e) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinchDist = 0;
      if (ptrs.size === 0 && downInfo) {
        if (!downInfo.moved && performance.now() - downInfo.t < 600) this._tap(e.clientX, e.clientY);
        downInfo = null;
      }
    };
    this._onWheel = (e) => {
      e.preventDefault();
      this.camDistTarget = clamp(this.camDistTarget * (1 + Math.sign(e.deltaY) * 0.1), 3, 16);
    };
    c.addEventListener("pointerdown", this._onPtrDown);
    c.addEventListener("pointermove", this._onPtrMove);
    c.addEventListener("pointerup", this._onPtrUp);
    c.addEventListener("pointercancel", this._onPtrUp);
    c.addEventListener("wheel", this._onWheel, { passive: false });
  }

  _tap(cx, cy) {
    const rect = this.canvas.getBoundingClientRect();
    this._ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this._raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !(o.userData && o.userData.pick)) o = o.parent;
      if (o && o.visible !== false) {
        this.onPick(o.userData.pick, h.point);
        return;
      }
    }
    this.onPick(null, null);
  }

  registerPickable(obj, info) {
    obj.userData.pick = info;
    if (!this.pickables.includes(obj)) this.pickables.push(obj);
  }

  unregisterPickable(obj) {
    const i = this.pickables.indexOf(obj);
    if (i >= 0) this.pickables.splice(i, 1);
  }

  addUpdater(fn) {
    this.updaters.add(fn);
    return fn;
  }

  removeUpdater(fn) {
    this.updaters.delete(fn);
  }

  _wingDistance(wingId) {
    const p = this.wingPoint(wingId, 0, WING_ZC);
    return Math.hypot(this.camera.position.x - p.x, this.camera.position.z - p.z) - WING_LEN / 2;
  }

  _checkWing(force = false) {
    const g = this.player.group.position;
    let w = 0;
    if (g.x * g.x + g.z * g.z > (ROTUNDA_R - 0.5) ** 2) {
      for (const id of [1, 2, 3, 4]) {
        const b = wingBasis(id);
        if (g.x * b.ax + g.z * b.az > ROTUNDA_R - 0.6) w = id;
      }
    }
    if (w !== this.currentWing || force) {
      this.currentWing = w;
      this.onWingChanged(w);
    }
  }

  getCurrentWing() {
    return this.currentWing;
  }

  _updatePlayer(dt, t) {
    let ix = this.joy.x;
    let iy = this.joy.y;
    if (this.keys.has("w") || this.keys.has("arrowup")) iy += 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) iy -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) ix += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) ix -= 1;
    const mag = Math.min(1, Math.hypot(ix, iy));
    const g = this.player.group;
    if (mag > 0.05) {
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      const rx = Math.cos(this.camYaw);
      const rz = -Math.sin(this.camYaw);
      let mx = fx * iy + rx * ix;
      let mz = fz * iy + rz * ix;
      const ml = Math.hypot(mx, mz) || 1;
      mx /= ml;
      mz /= ml;
      const speed = 3.4 * mag;
      const r = this._resolveWalk(g.position.x + mx * speed * dt, g.position.z + mz * speed * dt);
      g.position.x = r.x;
      g.position.z = r.z;
      const yaw = Math.atan2(mx, mz);
      g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 10);
      this.lastMoveMs = Date.now();
      if (this.frame % 15 === 0) this._checkWing();
    }
    animateFigure(this.player, mag, dt);
    // Pet companion orb trails behind the shoulder
    const tx = g.position.x - Math.sin(g.rotation.y) * 0.7 + Math.cos(g.rotation.y) * 0.45;
    const tz = g.position.z - Math.cos(g.rotation.y) * 0.7 - Math.sin(g.rotation.y) * 0.45;
    const pet = this.playerPet.position;
    pet.x += (tx - pet.x) * Math.min(1, dt * 4);
    pet.z += (tz - pet.z) * Math.min(1, dt * 4);
    pet.y = 1.35 + Math.sin(t * 2.4) * 0.12;
    // Orbit camera
    this.camDist += (this.camDistTarget - this.camDist) * Math.min(1, dt * 6);
    const tgt = this._tmpV.set(g.position.x, 1.25, g.position.z);
    this.camTarget.lerp(tgt, Math.min(1, dt * 8));
    const cp = Math.cos(this.camPitch);
    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camYaw) * cp * this.camDist,
      Math.max(0.6, this.camTarget.y + Math.sin(this.camPitch) * this.camDist),
      this.camTarget.z + Math.cos(this.camYaw) * cp * this.camDist
    );
    this.camera.lookAt(this.camTarget);
    // Shadow camera follows the player
    this.sun.target.position.set(g.position.x, 0, g.position.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 40);
  }

  /* ---------------- Weather ---------------- */

  applyWeather(weather = {}, instant = false) {
    const w = weather || {};
    const tod = SKY_PRESETS[w.timeOfDay] ? w.timeOfDay : "day";
    const cond = COND_MOD[w.condition] ? w.condition : "partly_cloudy";
    const P = SKY_PRESETS[tod];
    const C = COND_MOD[cond];
    const gray = new THREE.Color(cond === "thunderstorm" ? "#2a2f3a" : cond === "rain" ? "#6b7480" : "#a9b3bd");
    const grayH = new THREE.Color(cond === "thunderstorm" ? "#4a505c" : cond === "rain" ? "#9aa3ad" : "#cfd6dc");
    const night = tod === "night";
    const target = {
      top: lerpColor(new THREE.Color(), new THREE.Color(P.top), night ? new THREE.Color("#0b0e18") : gray, C.gray),
      horizon: lerpColor(new THREE.Color(), new THREE.Color(P.horizon), night ? new THREE.Color("#1a1e2a") : grayH, C.gray),
      bottom: new THREE.Color(P.bottom),
      sunCol: new THREE.Color(P.sun),
      cloudCol: night ? new THREE.Color("#1c2233") : lerpColor(new THREE.Color(), new THREE.Color("#ffffff"), new THREE.Color("#3a3f4a"), C.gray * 0.85),
      sunI: P.sunI * C.dim,
      hemiI: P.hemiI * (0.65 + C.dim * 0.35),
      stars: P.stars * (1 - C.cloud * 0.85),
      cloud: C.cloud,
      shafts: C.shafts * (night ? 0.25 : tod === "day" ? 1 : 0.7),
      rain: C.rain,
      cond: C.rain > 0 ? 1 : cond === "cloudy" ? 0.25 : 0,
      env: night ? 0.18 : 0.35 + C.dim * 0.35,
      wind: C.wind,
      night: night ? 1 : tod === "day" ? 0 : 0.4
    };
    this.thunder = cond === "thunderstorm";
    // Sun/moon direction from fractional HKT hour
    const hour = Number.isFinite(Number(w.hktHour)) ? Number(w.hktHour) : 13;
    let tt;
    if (hour >= 6 && hour < 18.5) tt = (hour - 6) / 12.5;
    else tt = ((hour + 24 - 18.5) % 24) / 11.5;
    const elev = Math.max(0.12, Math.sin(Math.PI * clamp(tt, 0, 1))) * (night ? 0.9 : 1.2);
    const az = Math.PI * clamp(tt, 0, 1);
    target.sunDir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev) * 0.6 + 0.3).normalize();
    this.weatherTarget = target;
    this.currentCondition = cond;
    if (instant) this._blendWeather(1);
  }

  _blendWeather(k) {
    const T = this.weatherTarget;
    if (!T) return;
    const S = this.skyState;
    for (const key of ["top", "horizon", "bottom", "sunCol", "cloudCol"]) S[key].lerp(T[key], k);
    for (const key of ["sunI", "hemiI", "stars", "cloud", "shafts", "rain", "cond", "env", "wind", "night"]) S[key] += (T[key] - S[key]) * k;
    this.sunDir.lerp(T.sunDir, k).normalize();
    const U = this.skyUniforms;
    U.uTop.value.copy(S.top);
    U.uHorizon.value.copy(S.horizon);
    U.uBottom.value.copy(S.bottom);
    U.uSunCol.value.copy(S.sunCol).multiplyScalar(1 - S.cloud * 0.7);
    U.uCloudCol.value.copy(S.cloudCol);
    U.uSunDir.value.copy(this.sunDir);
    U.uStars.value = S.stars;
    U.uCloud.value = S.cloud;
    U.uSunSize.value = S.night > 0.8 ? 0.5 : 1;
    this.scene.fog.color.copy(S.horizon);
    this.sun.color.copy(S.sunCol);
    this.sun.intensity = S.sunI;
    this.hemi.color.copy(S.horizon).lerp(WHITE, 0.3);
    this.hemi.intensity = S.hemiI + this.flash * 3;
    this.scene.environmentIntensity = S.env;
    this.shaftMat.opacity = 0.22 * S.shafts;
    this.shaftMat.color.copy(S.sunCol);
    this.condMat.opacity = 0.85 * S.cond;
    this.skylineMat.emissiveIntensity = 0.1 + S.night * 1.2;
    this.chandelier.intensity = 3 + S.night * 6;
    this.globeMat.emissiveIntensity = 0.8 + S.night * 1.4;
    this.wind = S.wind;
    // Shafts lean toward the sun (clamped so they stay inside the glasshouse)
    const sd = this._tmpV.copy(this.sunDir);
    sd.y = Math.max(sd.y, 0.55);
    sd.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sd);
    for (const s of this.shafts) s.quaternion.copy(q);
    for (const s of this.shafts) s.visible = S.shafts > 0.02;
  }

  _updateLightning(dt) {
    if (this.thunder) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 9 + Math.random() * 16;
        this.flash = 1;
        this._flashSeq = [0.08, 0.18, 0.3];
        this.onLightning();
      }
    }
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 3.2);
      if (this._flashSeq && this._flashSeq.length && 1 - this.flash > this._flashSeq[0] * 3.2) {
        this._flashSeq.shift();
        this.flash = Math.min(1, this.flash + 0.6);
      }
    }
    this.skyUniforms.uFlash.value = this.flash * 0.8;
    this.hemi.intensity = this.skyState.hemiI + this.flash * 3;
  }

  /* ---------------- FX ---------------- */

  burst(pos, { count = 40, color = 0xffffff, speed = 1.5, up = 1.2, gravity = 3, life = 1, size = 0.1, additive = true, spread = 1 } = {}) {
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const v = [];
    for (let i = 0; i < count; i += 1) {
      p[i * 3] = pos.x;
      p[i * 3 + 1] = pos.y;
      p[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      v.push((Math.cos(a) * s * spread), up * (0.5 + Math.random()), Math.sin(a) * s * spread);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ map: getDotTexture(), color, size, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    let age = 0;
    this.fx.push({
      update: (dt) => {
        age += dt;
        const a = geo.attributes.position.array;
        for (let i = 0; i < count; i += 1) {
          v[i * 3 + 1] -= gravity * dt;
          a[i * 3] += v[i * 3] * dt;
          a[i * 3 + 1] += v[i * 3 + 1] * dt;
          a[i * 3 + 2] += v[i * 3 + 2] * dt;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.max(0, 1 - age / life);
        return age < life;
      },
      dispose: () => {
        this.scene.remove(pts);
        geo.dispose();
        mat.dispose();
      }
    });
  }

  _flashLight(pos, color, intensity = 8, dur = 0.6) {
    const L = this.fxLight;
    L.position.copy(pos);
    L.color.set(color);
    let age = 0;
    this.fx.push({
      update: (dt) => {
        age += dt;
        L.intensity = intensity * Math.max(0, 1 - age / dur);
        return age < dur;
      },
      dispose: () => {
        L.intensity = 0;
      }
    });
  }

  /** Tool feedback on a plot (squash wobble + particles). */
  tendFx(plotIndex, tool) {
    const plot = this.plots[plotIndex];
    if (!plot) return;
    if (plot.plant) pokePlant(plot.plant);
    const top = this.getPlotTopPosition(plotIndex);
    if (tool === "water") {
      const src = top.clone().add(new THREE.Vector3(0, 0.9, 0));
      this.burst(src, { count: 46, color: 0x7dd3fc, speed: 0.5, up: 0.2, gravity: 6, life: 0.9, size: 0.07, additive: false });
    } else if (tool === "mist") {
      this.burst(top, { count: 60, color: 0xe0f2fe, speed: 0.9, up: 0.4, gravity: 0.2, life: 1.4, size: 0.22, additive: false });
    } else if (tool === "lamp") {
      const moon = plot.data && plot.data.lampMode === "moon";
      this._flashLight(top.clone().add(new THREE.Vector3(0, 0.8, 0)), moon ? 0x8fa8ff : 0xffd36b, 10, 0.8);
      this.burst(top, { count: 30, color: moon ? 0xa5b4fc : 0xffe08a, speed: 1.4, up: 0.8, gravity: 0.5, life: 1, size: 0.12 });
    } else if (tool === "care" || tool === "harvest") {
      this.burst(top, { count: 50, color: tool === "harvest" ? 0xffd75e : 0x86efac, speed: 1.2, up: 1.6, gravity: 1.2, life: 1.3, size: 0.12 });
    }
  }

  playBloomFx(plotIndex) {
    const top = this.getPlotTopPosition(plotIndex);
    this.burst(top, { count: 70, color: 0xffe9a8, speed: 1.6, up: 2, gravity: 1.6, life: 1.6, size: 0.12 });
    this._flashLight(top, 0xffe2a0, 9, 1.2);
  }

  /** 3D foil seed pouch bursting open with a rarity light beam. */
  playSeedPouch(plotIndex, tier = "meadow", rarity = null) {
    const base = this.getPlotWorldPosition(plotIndex);
    const packet = SEED_PACKETS[tier] || SEED_PACKETS.meadow;
    const rHex = (rarity && GREENHOUSE_RARITIES[rarity] && GREENHOUSE_RARITIES[rarity].hex) || packet.hex;
    const c = makeCanvas(128, 128);
    drawSeedPacketIcon(c, tier);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.3, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
    const pouch = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), faceMat);
    pouch.position.set(base.x, base.y + 0.5, base.z);
    this.scene.add(pouch);
    const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rHex), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const beamGeo = new THREE.CylinderGeometry(0.22, 0.55, 7, 20, 1, true).translate(0, 3.5, 0);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(base);
    this.scene.add(beam);
    let age = 0;
    let burst = false;
    this.fx.push({
      update: (dt) => {
        age += dt;
        if (age < 0.8) {
          const k = age / 0.8;
          pouch.position.y = base.y + 0.5 + k * 0.9;
          pouch.rotation.y += dt * 9;
          pouch.lookAt(this.camera.position.x, pouch.position.y, this.camera.position.z);
          pouch.rotateY(Math.sin(age * 20) * 0.2);
        } else if (age < 1.05) {
          const k = (age - 0.8) / 0.25;
          pouch.scale.setScalar(1 + k * 0.4);
          pouch.rotation.z = Math.sin(age * 60) * 0.15;
        } else if (!burst) {
          burst = true;
          pouch.visible = false;
          const at = pouch.position.clone();
          this.burst(at, { count: 90, color: new THREE.Color(packet.foilHex).getHex(), speed: 2.4, up: 1.4, gravity: 2.5, life: 1.3, size: 0.12 });
          this.burst(at, { count: 50, color: new THREE.Color(rHex).getHex(), speed: 1.4, up: 2, gravity: 0.6, life: 1.6, size: 0.18 });
          this._flashLight(at, rHex, 12, 1.2);
        }
        if (age > 0.95) {
          const k = age - 0.95;
          beamMat.opacity = Math.max(0, Math.min(0.55, k * 3) * (1 - Math.max(0, k - 0.8) / 1.0));
          beam.rotation.y += dt;
        }
        return age < 2.9;
      },
      dispose: () => {
        this.scene.remove(pouch, beam);
        pouch.geometry.dispose();
        faceMat.dispose();
        tex.dispose();
        beamGeo.dispose();
        beamMat.dispose();
      }
    });
  }

  /* ---------------- Loop ---------------- */

  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = w < h ? 68 : 55;
    this.camera.updateProjectionMatrix();
  }

  _startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastT = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
      this.lastT = now;
      try {
        this._update(dt);
        this.renderer.render(this.scene, this.camera);
      } catch (err) {
        if (!this._loggedErr) {
          this._loggedErr = true;
          console.error("[greenhouse] frame error", err);
        }
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  _stopLoop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  pause() {
    this.userPaused = true;
    this._stopLoop();
  }

  resume() {
    this.userPaused = false;
    if (!document.hidden) this._startLoop();
  }

  _update(dt) {
    this.frame += 1;
    this.clock += dt;
    const t = this.clock;
    this.skyUniforms.uTime.value = t;
    this._blendWeather(Math.min(1, dt * 0.8));
    this._updateLightning(dt);
    this._updatePlayer(dt, t);
    this.sky.position.copy(this.camera.position);
    this._updateRain(dt);
    this._updateVisitors(dt, t);

    // Frustum for throttling
    this._projScreen.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._projScreen);
    const cam = this.camera.position;
    for (const plot of this.plots) {
      const rp = plot.root.position;
      const d = Math.hypot(cam.x - rp.x, cam.z - rp.z);
      plot.dist = d;
      const label = plot.sprite.userData.hasLabel;
      plot.sprite.visible = Boolean(label) && d < 15;
      if (!plot.plant && !plot.pest) continue;
      const inView = d < 4 || this._frustum.containsPoint(this._tmpV.set(rp.x, rp.y + 0.6, rp.z));
      if (!inView) continue;
      const every = d < 14 ? 1 : d < 24 ? 3 : 6;
      if ((this.frame + plot.index) % every !== 0) continue;
      const data = plot.data || {};
      if (plot.plant) updatePlant(plot.plant, t, { health: Number(data.healthLevel ?? 100), water: Number(data.waterLevel ?? 100), dt: dt * every, wind: this.wind });
      if (plot.pest && plot.pest.userData.kind === "blight") {
        plot.pest.children.forEach((s, i) => {
          const a = t * 0.6 + s.userData.seed;
          s.position.set(Math.cos(a) * 0.3, plot.pest.userData.soil + 0.2 + ((t * 0.15 + i * 0.1) % 0.6), Math.sin(a) * 0.3);
        });
      }
    }

    // Rotunda animation
    this.toolHalo.material.opacity = 0.55 + Math.sin(t * 4) * 0.35;
    for (const [id, m] of Object.entries(this.toolMeshes)) {
      const sel = id === this.selectedTool;
      m.position.y += ((sel ? 1.02 : 0.95) - m.position.y) * Math.min(1, dt * 8);
      m.rotation.y = sel ? Math.sin(t * 1.5) * 0.35 : m.rotation.y * 0.9;
    }
    if (this.plotRing.visible) {
      this.plotRing.material.opacity = 0.55 + Math.sin(t * 5) * 0.35;
      this.plotRing.rotation.y += dt;
    }
    this.treeScale += ((this.treeScaleTarget || 0.5) - this.treeScale) * Math.min(1, dt * 2);
    this.treeHolo.scale.setScalar(this.treeScale);
    this.treeHolo.rotation.y += dt * 0.15;
    this.treeMat.opacity = 0.35 + Math.sin(t * 2.2) * 0.1;
    this.treeRing.rotation.y -= dt * 0.6;
    this.chamberCore.rotation.y += dt * 1.5;
    this.chamberCore.position.y = 1.32 + Math.sin(t * 2) * 0.05;
    if (this.frame % 2 === 0 || this.currentWing === 0) {
      const a = this.pollenPts.geometry.attributes.position.array;
      this.pollenSeeds.forEach((s, i) => {
        const ang = s.a + t * s.s;
        a[i * 3] = Math.cos(ang) * s.r;
        a[i * 3 + 1] = 0.1 + ((s.y + t * 0.1 * s.s) % 0.6);
        a[i * 3 + 2] = Math.sin(ang) * s.r;
      });
      this.pollenPts.geometry.attributes.position.needsUpdate = true;
    }
    if (this.nightLights) this.nightLights.forEach((l, i) => (l.intensity = 4 + Math.sin(t * 1.3 + i) * 1.2));

    for (const fn of this.updaters) {
      try {
        fn(dt, t);
      } catch (_) {}
    }
    for (let i = this.fx.length - 1; i >= 0; i -= 1) {
      const f = this.fx[i];
      let alive = false;
      try {
        alive = f.update(dt);
      } catch (_) {}
      if (!alive) {
        try {
          f.dispose();
        } catch (_) {}
        this.fx.splice(i, 1);
      }
    }
  }

  dispose() {
    this._stopLoop();
    window.removeEventListener("resize", this._onResize);
    document.removeEventListener("visibilitychange", this._onVis);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    this.renderer.dispose();
  }
}
