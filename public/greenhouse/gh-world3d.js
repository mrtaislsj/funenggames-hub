// Skyline Greenhouse - Victorian-Futuristic glasshouse world (Central Rotunda + 4 radiating wings).
// Third-person explorer, live HK weather sync, plots, tool rack, holographic Wing Progress Tree.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  GREENHOUSE_RARITIES,
  GREENHOUSE_WINGS,
  SEED_PACKETS,
  SPECIES_BY_ID,
  WING_BY_ID,
  formatOwnerLabel
} from "./gh-species.js";
import {
  applyWorldBoxUVs,
  buildCrystalClusterGeo,
  buildPlantMesh,
  buildVessel,
  drawSeedPacketIcon,
  getAmbientFoliageAssets,
  getCondensationTexture,
  getCrystalMaterial,
  getGlassMaterial,
  getSurfaceMaterial,
  getWaterCausticTexture,
  getWaterRippleBumpTexture,
  pokePlant,
  pulseGlowMaterials,
  updatePlant
} from "./gh-flora3d.js?v=5";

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
const AISLE = 1.94;
const PLAYER_R = 0.34;
const WALK_LEN = 32.4;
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

function drawCharacterPill(canvas, text, { bg = "rgba(11,20,18,0.86)", fg = "#f8fafc", border = "#d4a94c" } = {}) {
  const W = canvas.width;
  const H = canvas.height;
  const x = canvas.getContext("2d");
  x.clearRect(0, 0, W, H);
  const pad = 8;
  rr(x, pad, pad, W - pad * 2, H - pad * 2, (H - pad * 2) * 0.5);
  const grad = x.createLinearGradient(0, pad, 0, H - pad);
  grad.addColorStop(0, "rgba(20,35,30,0.92)");
  grad.addColorStop(1, bg);
  x.fillStyle = grad;
  x.fill();
  x.lineWidth = 4.5;
  x.strokeStyle = border;
  x.stroke();
  rr(x, pad + 5, pad + 5, W - (pad + 5) * 2, H - (pad + 5) * 2, (H - (pad + 5) * 2) * 0.5);
  x.lineWidth = 1.5;
  x.strokeStyle = "rgba(255,244,214,0.22)";
  x.stroke();
  fitFont(x, text, W - 64, 40, 800);
  x.fillStyle = "rgba(0,0,0,0.55)";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, W / 2, H / 2 + 3);
  x.fillStyle = fg;
  x.fillText(text, W / 2, H / 2 + 1);
}

function makeLabelSprite(text, { bg = "rgba(11,20,18,0.86)", fg = "#f8fafc", border = "#d4a94c", scale = 1, alwaysOnTop = false } = {}) {
  const c = makeCanvas(512, 112);
  drawCharacterPill(c, text, { bg, fg, border });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    depthTest: !alwaysOnTop,
    fog: !alwaysOnTop
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(1.42 * scale, 0.31 * scale, 1);
  if (alwaysOnTop) s.renderOrder = 12;
  s.userData.canvas = c;
  s.userData.text = text;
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

let fabricBumpTex = null;
let strawBumpTex = null;
let leatherBumpTex = null;
function getExplorerMicroBump(kind = "fabric") {
  if (kind === "fabric" && fabricBumpTex) return fabricBumpTex;
  if (kind === "straw" && strawBumpTex) return strawBumpTex;
  if (kind === "leather" && leatherBumpTex) return leatherBumpTex;
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  x.fillStyle = "#808080";
  x.fillRect(0, 0, 128, 128);
  if (kind === "fabric") {
    for (let y = 0; y < 128; y += 4) {
      x.fillStyle = y % 8 === 0 ? "#9c9c9c" : "#686868";
      x.fillRect(0, y, 128, 2);
    }
    for (let px = 0; px < 128; px += 4) {
      x.fillStyle = px % 8 === 0 ? "rgba(210,210,210,0.35)" : "rgba(50,50,50,0.35)";
      x.fillRect(px, 0, 2, 128);
    }
    fabricBumpTex = new THREE.CanvasTexture(c);
    fabricBumpTex.wrapS = fabricBumpTex.wrapT = THREE.RepeatWrapping;
    fabricBumpTex.repeat.set(4, 4);
    return fabricBumpTex;
  }
  if (kind === "straw") {
    for (let y = 0; y < 128; y += 6) {
      for (let px = 0; px < 128; px += 12) {
        x.fillStyle = ((px + y) / 6) % 2 === 0 ? "#b8b8b8" : "#565656";
        x.fillRect(px, y, 10, 4);
      }
    }
    strawBumpTex = new THREE.CanvasTexture(c);
    strawBumpTex.wrapS = strawBumpTex.wrapT = THREE.RepeatWrapping;
    strawBumpTex.repeat.set(6, 3);
    return strawBumpTex;
  }
  let s = 517;
  const rng = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 420; i += 1) {
    const shade = Math.round(92 + rng() * 72);
    x.fillStyle = `rgb(${shade},${shade},${shade})`;
    x.beginPath();
    x.arc(rng() * 128, rng() * 128, 1.2 + rng() * 2.4, 0, Math.PI * 2);
    x.fill();
  }
  leatherBumpTex = new THREE.CanvasTexture(c);
  leatherBumpTex.wrapS = leatherBumpTex.wrapT = THREE.RepeatWrapping;
  leatherBumpTex.repeat.set(3, 3);
  return leatherBumpTex;
}

const FIG = {};
const figMats = new Map();
function figMat(hex, opts = {}) {
  const { grain = null, ...rest } = opts;
  const key = `${hex}|${grain || ""}|${JSON.stringify(rest)}`;
  if (!figMats.has(key)) {
    const extra = grain ? { bumpMap: getExplorerMicroBump(grain), bumpScale: grain === "straw" ? 0.14 : 0.08 } : {};
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.6, metalness: 0.05, ...extra, ...rest });
    m.userData.shared = true;
    figMats.set(key, m);
  }
  return figMats.get(key);
}
const DWARF_H = 0.85;

/** Stamp seamless world-space planar UVs onto any horizontal floor geometry. */
function applyWorldPlanarUVs(geo, worldMatrix = null, scale = 0.34) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    if (worldMatrix) v.applyMatrix4(worldMatrix);
    uv[i * 2] = v.x * scale;
    uv[i * 2 + 1] = v.z * scale;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

let contactShadowTex = null;
function getContactShadowTexture() {
  if (contactShadowTex) return contactShadowTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, "rgba(10,16,12,0.62)");
  g.addColorStop(0.55, "rgba(10,16,12,0.28)");
  g.addColorStop(1, "rgba(10,16,12,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  contactShadowTex = new THREE.CanvasTexture(c);
  contactShadowTex.colorSpace = THREE.SRGBColorSpace;
  return contactShadowTex;
}

let explorerFaceTex = null;
function getExplorerFaceTexture() {
  if (explorerFaceTex) return explorerFaceTex;
  const c = makeCanvas(256, 256);
  const x = c.getContext("2d");
  x.clearRect(0, 0, 256, 256);
  x.lineCap = "round";
  for (const sx of [-1, 1]) {
    const cx = 128 + sx * 48;
    // Expressive warm arched eyebrows
    x.strokeStyle = "#362012";
    x.lineWidth = 7.5;
    x.beginPath();
    x.moveTo(cx - 21, 83);
    x.quadraticCurveTo(cx, 72, cx + 21, 81);
    x.stroke();
    // Upper lash & sclera depth
    x.fillStyle = "#181310";
    x.beginPath();
    x.ellipse(cx, 114, 17.5, 22.5, 0, 0, Math.PI * 2);
    x.fill();
    // Rich hazel-amber layered iris
    const ig = x.createRadialGradient(cx, 121, 2, cx, 116, 15);
    ig.addColorStop(0, "#7c5832");
    ig.addColorStop(0.65, "#462f1a");
    ig.addColorStop(1, "#1c130c");
    x.fillStyle = ig;
    x.beginPath();
    x.ellipse(cx, 118, 13, 15, 0, 0, Math.PI * 2);
    x.fill();
    // Pupil
    x.fillStyle = "#100c09";
    x.beginPath();
    x.arc(cx, 116, 6.8, 0, Math.PI * 2);
    x.fill();
    // Dual crisp specular catchlights
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.arc(cx - 5.5, 105, 6.2, 0, Math.PI * 2);
    x.arc(cx + 6.2, 124, 2.8, 0, Math.PI * 2);
    x.fill();
    // Soft warm cheek blush
    const bg = x.createRadialGradient(128 + sx * 66, 148, 2, 128 + sx * 66, 148, 20);
    bg.addColorStop(0, "rgba(236,118,112,0.46)");
    bg.addColorStop(1, "rgba(236,118,112,0)");
    x.fillStyle = bg;
    x.beginPath();
    x.ellipse(128 + sx * 66, 148, 20, 12, 0, 0, Math.PI * 2);
    x.fill();
  }
  // Friendly explorer smile
  x.strokeStyle = "#6b3523";
  x.lineWidth = 6.5;
  x.beginPath();
  x.arc(128, 150, 20, 0.2 * Math.PI, 0.8 * Math.PI);
  x.stroke();
  explorerFaceTex = new THREE.CanvasTexture(c);
  explorerFaceTex.colorSpace = THREE.SRGBColorSpace;
  explorerFaceTex.anisotropy = 4;
  return explorerFaceTex;
}

let figShadowMat = null;
function makeContactShadow(size = 0.95, opacity = 0.85) {
  if (!figShadowMat) {
    figShadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    figShadowMat.userData.shared = true;
  }
  const m = new THREE.Mesh(FIG.shadowPlane, figShadowMat);
  m.scale.setScalar(size);
  m.position.y = 0.018;
  m.renderOrder = 1;
  return m;
}

function figGeos() {
  if (FIG.torso) return FIG;
  FIG.shadowPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  FIG.torso = new THREE.CapsuleGeometry(0.165, 0.21, 5, 14);
  FIG.torso.scale(1.06, 1, 0.8);
  FIG.vestSide = new THREE.BoxGeometry(0.13, 0.34, 0.25, 1, 1, 1);
  FIG.collar = new THREE.TorusGeometry(0.125, 0.026, 6, 16, Math.PI * 1.35).rotateX(Math.PI / 2);
  FIG.belt = new THREE.TorusGeometry(0.168, 0.022, 6, 20).rotateX(Math.PI / 2);
  FIG.belt.scale(1.05, 1, 0.82);
  FIG.buckle = new THREE.BoxGeometry(0.058, 0.048, 0.03);
  FIG.shorts = new THREE.CylinderGeometry(0.17, 0.19, 0.15, 14);
  FIG.shorts.scale(1, 1, 0.82);

  // Head + face patch + sculpted nose bridge & ears + layered hair fringe + woven sun-hat
  FIG.head = new THREE.SphereGeometry(0.245, 24, 18);
  FIG.face = new THREE.SphereGeometry(0.249, 18, 12, Math.PI * 0.5 - 0.58, 1.16, Math.PI * 0.5 - 0.36, 0.72);
  FIG.nose = new THREE.CapsuleGeometry(0.021, 0.028, 4, 8);
  FIG.ear = new THREE.SphereGeometry(0.042, 10, 8);
  FIG.ear.scale(0.55, 1.1, 0.85);
  FIG.neck = new THREE.CylinderGeometry(0.072, 0.084, 0.11, 12);
  FIG.hairCap = new THREE.SphereGeometry(0.258, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
  FIG.hairBack = new THREE.SphereGeometry(0.232, 16, 12);
  FIG.hairBack.scale(1.05, 0.96, 0.76);
  FIG.hairFringe = new THREE.CapsuleGeometry(0.036, 0.085, 4, 8);
  FIG.hairTuft = new THREE.ConeGeometry(0.055, 0.16, 7);
  FIG.ponytail = new THREE.CapsuleGeometry(0.055, 0.2, 4, 8);
  const hatPts = [
    [0.42, 0.0], [0.435, 0.012], [0.428, 0.026], [0.355, 0.044], [0.275, 0.05], [0.246, 0.064],
    [0.236, 0.145], [0.215, 0.195], [0.165, 0.224], [0.085, 0.236], [0.0, 0.235]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  FIG.hat = new THREE.LatheGeometry(hatPts, 32);
  FIG.hatStitch = new THREE.TorusGeometry(0.392, 0.006, 5, 32).rotateX(Math.PI / 2).translate(0, 0.029, 0);
  FIG.hatBand = new THREE.CylinderGeometry(0.239, 0.248, 0.046, 26, 1, true).translate(0, 0.072, 0);
  FIG.hatBow = new THREE.BoxGeometry(0.028, 0.095, 0.012);
  FIG.hatPin = new THREE.SphereGeometry(0.025, 8, 6);

  // Vest pockets, buttons & brass botanical badge
  FIG.vestPocket = new THREE.BoxGeometry(0.078, 0.082, 0.024);
  FIG.vestButton = new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10).rotateX(Math.PI / 2);
  FIG.vestBadge = new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12).rotateX(Math.PI / 2);

  // Backpack + rolled botanical scroll + brass canteen
  FIG.pack = new THREE.BoxGeometry(0.26, 0.3, 0.14);
  FIG.packFlap = new THREE.BoxGeometry(0.27, 0.085, 0.15);
  FIG.packStrap = new THREE.BoxGeometry(0.032, 0.22, 0.025);
  FIG.scroll = new THREE.CylinderGeometry(0.046, 0.046, 0.33, 12).rotateZ(Math.PI / 2);
  FIG.scrollBand = new THREE.TorusGeometry(0.048, 0.009, 5, 14).rotateY(Math.PI / 2);
  FIG.canteen = new THREE.CylinderGeometry(0.058, 0.058, 0.042, 14).rotateZ(Math.PI / 2);
  FIG.canteenCap = new THREE.CylinderGeometry(0.016, 0.018, 0.035, 8);

  // Articulated limbs + smooth rounded joint caps + laced boots
  FIG.jointShoulder = new THREE.SphereGeometry(0.056, 10, 8);
  FIG.jointElbow = new THREE.SphereGeometry(0.046, 10, 8);
  FIG.jointKnee = new THREE.SphereGeometry(0.056, 10, 8);
  FIG.upperArm = new THREE.CapsuleGeometry(0.052, 0.12, 5, 10).translate(0, -0.09, 0);
  FIG.sleeveCuff = new THREE.TorusGeometry(0.054, 0.015, 5, 12).rotateX(Math.PI / 2);
  FIG.foreArm = new THREE.CapsuleGeometry(0.044, 0.11, 5, 10).translate(0, -0.08, 0);
  FIG.hand = new THREE.SphereGeometry(0.052, 10, 8);
  FIG.thigh = new THREE.CapsuleGeometry(0.064, 0.12, 5, 10).translate(0, -0.09, 0);
  FIG.shin = new THREE.CapsuleGeometry(0.05, 0.11, 5, 10).translate(0, -0.08, 0);
  FIG.sock = new THREE.CylinderGeometry(0.056, 0.056, 0.058, 12);
  FIG.sockCuff = new THREE.TorusGeometry(0.056, 0.011, 5, 14).rotateX(Math.PI / 2);
  FIG.boot = new THREE.BoxGeometry(0.116, 0.092, 0.2);
  FIG.bootCollar = new THREE.CylinderGeometry(0.062, 0.062, 0.036, 12);
  FIG.bootToe = new THREE.SphereGeometry(0.059, 12, 9);
  FIG.bootToe.scale(0.98, 0.76, 1.15);
  FIG.bootLace = new THREE.BoxGeometry(0.072, 0.011, 0.014);
  FIG.sole = new THREE.BoxGeometry(0.126, 0.028, 0.216);

  // Handheld miniature tools
  FIG.canBody = new THREE.CylinderGeometry(0.065, 0.078, 0.15, 14);
  FIG.canSpout = new THREE.CylinderGeometry(0.01, 0.018, 0.19, 7);
  FIG.canRose = new THREE.ConeGeometry(0.028, 0.034, 9);
  FIG.canHandle = new THREE.TorusGeometry(0.06, 0.01, 5, 14, Math.PI * 1.25);
  FIG.mistBottle = new THREE.CylinderGeometry(0.046, 0.054, 0.14, 12);
  FIG.mistHead = new THREE.BoxGeometry(0.055, 0.05, 0.09);
  FIG.mistNozzle = new THREE.CylinderGeometry(0.009, 0.012, 0.055, 7).rotateX(Math.PI / 2);
  FIG.shearBlade = new THREE.BoxGeometry(0.016, 0.14, 0.008);
  FIG.shearLoop = new THREE.TorusGeometry(0.024, 0.007, 5, 12);
  FIG.lampOrb = new THREE.SphereGeometry(0.052, 12, 10);
  FIG.lampRing = new THREE.TorusGeometry(0.068, 0.009, 6, 18);

  for (const g of Object.values(FIG)) g.userData.shared = true;
  return FIG;
}

function buildHandTool(toolId = "water") {
  const G = figGeos();
  const g = new THREE.Group();
  const copper = figMat("#c8743c", { metalness: 0.88, roughness: 0.3 });
  const brass = figMat("#d4a94c", { metalness: 0.86, roughness: 0.32 });
  if (toolId === "water") {
    const body = new THREE.Mesh(G.canBody, copper);
    body.position.set(0, -0.07, 0.07);
    const spout = new THREE.Mesh(G.canSpout, copper);
    spout.position.set(0, -0.02, 0.18);
    spout.rotation.x = 0.88;
    const rose = new THREE.Mesh(G.canRose, brass);
    rose.position.set(0, 0.045, 0.255);
    rose.rotation.x = 0.88 - Math.PI;
    const handle = new THREE.Mesh(G.canHandle, copper);
    handle.position.set(0, -0.01, 0.03);
    handle.rotation.y = Math.PI / 2;
    g.add(body, spout, rose, handle);
  } else if (toolId === "mist") {
    const bottle = new THREE.Mesh(G.mistBottle, figMat("#67d5c8", { roughness: 0.15, metalness: 0.1 }));
    bottle.position.set(0, -0.08, 0.05);
    const head = new THREE.Mesh(G.mistHead, brass);
    head.position.set(0, 0.01, 0.06);
    const noz = new THREE.Mesh(G.mistNozzle, brass);
    noz.position.set(0, 0.015, 0.125);
    g.add(bottle, head, noz);
  } else if (toolId === "care") {
    const steel = figMat("#e2e8f0", { metalness: 0.92, roughness: 0.2 });
    const red = figMat("#b91c1c", { roughness: 0.45 });
    for (const s of [-1, 1]) {
      const bl = new THREE.Mesh(G.shearBlade, steel);
      bl.position.set(s * 0.01, 0.01, 0.11);
      bl.rotation.x = Math.PI / 2;
      bl.rotation.z = s * 0.24;
      const lp = new THREE.Mesh(G.shearLoop, red);
      lp.position.set(s * 0.024, -0.01, 0.0);
      lp.rotation.x = Math.PI / 2;
      g.add(bl, lp);
    }
  } else {
    const staff = new THREE.Mesh(G.canSpout, brass);
    staff.position.set(0, 0.02, 0.07);
    staff.rotation.x = 0.55;
    const orb = new THREE.Mesh(G.lampOrb, new THREE.MeshStandardMaterial({ color: 0xffe494, emissive: 0xffb830, emissiveIntensity: 1.1, roughness: 0.2 }));
    orb.material.userData.shared = true;
    orb.position.set(0, 0.09, 0.14);
    const ring = new THREE.Mesh(G.lampRing, brass);
    ring.position.copy(orb.position);
    g.add(staff, orb, ring);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

function setFigureTool(fig, toolId) {
  if (!fig || !fig.toolMount || fig.heldToolId === toolId) return;
  fig.heldToolId = toolId;
  while (fig.toolMount.children.length) fig.toolMount.remove(fig.toolMount.children[0]);
  if (toolId) fig.toolMount.add(buildHandTool(toolId));
}

const HAIR_PALETTE = ["#2b1d16", "#4a2c18", "#1e293b", "#6b3e26", "#3a2618", "#854d27"];

function buildFigure({
  bodyHex = "#2d6a5b",
  accentHex = "#c9a24a",
  skinHex = "#f4cca8",
  hairHex = null,
  seed = "explorer",
  heldTool = null
} = {}) {
  const G = figGeos();
  const hSeed = hashString(seed);
  const group = new THREE.Group();
  group.add(makeContactShadow(1.02));

  const vestMat = figMat(bodyHex, { roughness: 0.72, grain: "fabric" });
  const shirtMat = figMat("#f4ecdc", { roughness: 0.76, grain: "fabric" });
  const accentMat = figMat(accentHex, { metalness: 0.78, roughness: 0.3 });
  const skinMat = figMat(skinHex, { roughness: 0.56 });
  const noseMat = figMat("#eab790", { roughness: 0.54 });
  const pantsMat = figMat("#3d463d", { roughness: 0.78, grain: "fabric" });
  const leatherMat = figMat("#784722", { roughness: 0.62, grain: "leather" });
  const darkLeather = figMat("#4a2b13", { roughness: 0.66, grain: "leather" });
  const bootMat = figMat("#5c361b", { roughness: 0.54, grain: "leather" });
  const laceMat = figMat("#d9c5a0", { roughness: 0.75 });
  const soleMat = figMat("#1d140e", { roughness: 0.86 });
  const hatMat = figMat("#dfc99b", { roughness: 0.74, grain: "straw" });
  const bandMat = figMat("#26523a", { roughness: 0.64, grain: "fabric" });
  const hairMat = figMat(hairHex || HAIR_PALETTE[hSeed % HAIR_PALETTE.length], { roughness: 0.46 });

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.56;
  group.add(pelvis);

  const torsoGrp = new THREE.Group();
  pelvis.add(torsoGrp);

  // Shirt core + tailored botanical vest panels + collar + belt + brass buckle + shorts
  const shirt = new THREE.Mesh(G.torso, shirtMat);
  shirt.position.y = 0.21;
  torsoGrp.add(shirt);
  for (const sx of [-1, 1]) {
    const panel = new THREE.Mesh(G.vestSide, vestMat);
    panel.position.set(sx * 0.1, 0.21, -0.01);
    panel.rotation.y = sx * -0.08;
    const pocket = new THREE.Mesh(G.vestPocket, vestMat);
    pocket.position.set(sx * 0.105, 0.135, 0.118);
    pocket.rotation.y = sx * -0.08;
    const pktBtn = new THREE.Mesh(G.vestButton, accentMat);
    pktBtn.position.set(sx * 0.105, 0.16, 0.132);
    torsoGrp.add(panel, pocket, pktBtn);
  }
  for (let bIdx = 0; bIdx < 3; bIdx += 1) {
    const btn = new THREE.Mesh(G.vestButton, accentMat);
    btn.position.set(0.036, 0.13 + bIdx * 0.08, 0.132);
    torsoGrp.add(btn);
  }
  const badge = new THREE.Mesh(G.vestBadge, accentMat);
  badge.position.set(-0.105, 0.285, 0.126);
  torsoGrp.add(badge);
  const backVest = new THREE.Mesh(G.vestSide, vestMat);
  backVest.scale.set(1.9, 1, 0.55);
  backVest.position.set(0, 0.21, -0.08);
  torsoGrp.add(backVest);
  const collar = new THREE.Mesh(G.collar, shirtMat);
  collar.position.set(0, 0.39, -0.01);
  collar.rotation.z = Math.PI * 0.82;
  const belt = new THREE.Mesh(G.belt, darkLeather);
  belt.position.y = 0.045;
  const buckle = new THREE.Mesh(G.buckle, accentMat);
  buckle.position.set(0, 0.045, 0.145);
  const shorts = new THREE.Mesh(G.shorts, pantsMat);
  shorts.position.y = -0.03;
  torsoGrp.add(collar, belt, buckle, shorts);

  // Backpack on -Z + rolled parchment botanical scroll + brass canteen
  const pack = new THREE.Mesh(G.pack, leatherMat);
  pack.position.set(0, 0.23, -0.19);
  const flap = new THREE.Mesh(G.packFlap, darkLeather);
  flap.position.set(0, 0.35, -0.19);
  torsoGrp.add(pack, flap);
  for (const sx of [-0.075, 0.075]) {
    const st = new THREE.Mesh(G.packStrap, darkLeather);
    st.position.set(sx, 0.24, -0.265);
    const bk = new THREE.Mesh(G.buckle, accentMat);
    bk.scale.setScalar(0.55);
    bk.position.set(sx, 0.25, -0.278);
    torsoGrp.add(st, bk);
  }
  const scroll = new THREE.Mesh(G.scroll, figMat("#f5e6c4", { roughness: 0.72 }));
  scroll.position.set(0, 0.43, -0.19);
  torsoGrp.add(scroll);
  for (const sx of [-0.1, 0.1]) {
    const sb = new THREE.Mesh(G.scrollBand, figMat("#9f2b2b", { roughness: 0.6 }));
    sb.position.set(sx, 0.43, -0.19);
    torsoGrp.add(sb);
  }
  const canteen = new THREE.Mesh(G.canteen, accentMat);
  canteen.position.set(-0.155, 0.14, -0.18);
  const cCap = new THREE.Mesh(G.canteenCap, darkLeather);
  cCap.position.set(-0.155, 0.21, -0.18);
  torsoGrp.add(canteen, cCap);

  // Neck + sculpted head (+Z forward) + 3D nose bridge + ears + layered hair fringe + woven sun-hat
  const neck = new THREE.Mesh(G.neck, skinMat);
  neck.position.y = 0.42;
  torsoGrp.add(neck);
  const headGrp = new THREE.Group();
  headGrp.position.y = 0.57;
  torsoGrp.add(headGrp);
  const head = new THREE.Mesh(G.head, skinMat);
  if (!FIG.faceMat) {
    FIG.faceMat = new THREE.MeshStandardMaterial({
      map: getExplorerFaceTexture(),
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.56,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    FIG.faceMat.userData.shared = true;
  }
  const face = new THREE.Mesh(G.face, FIG.faceMat);
  const nose = new THREE.Mesh(G.nose, noseMat);
  nose.position.set(0, -0.018, 0.244);
  nose.rotation.x = 0.18;
  const hairCap = new THREE.Mesh(G.hairCap, hairMat);
  hairCap.position.set(0, 0.02, -0.02);
  const hairBack = new THREE.Mesh(G.hairBack, hairMat);
  hairBack.position.set(0, -0.04, -0.11);
  headGrp.add(head, face, nose, hairCap, hairBack);
  // Stylized layered hair fringe across forehead
  for (let fIdx = -1; fIdx <= 1; fIdx += 1) {
    const fr = new THREE.Mesh(G.hairFringe, hairMat);
    fr.position.set(fIdx * 0.072, 0.085, 0.218 - Math.abs(fIdx) * 0.018);
    fr.rotation.set(0.32, fIdx * 0.2, 0.35 + fIdx * 0.28);
    headGrp.add(fr);
  }
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(G.ear, skinMat);
    ear.position.set(sx * 0.238, -0.015, 0.01);
    const tuft = new THREE.Mesh(G.hairTuft, hairMat);
    tuft.position.set(sx * 0.2, -0.05, 0.11);
    tuft.rotation.set(-0.28, 0, sx * -0.22 + Math.PI);
    headGrp.add(ear, tuft);
  }
  if (hSeed % 2 === 1) {
    const tail = new THREE.Mesh(G.ponytail, hairMat);
    tail.position.set(0, -0.13, -0.25);
    tail.rotation.x = -0.45;
    headGrp.add(tail);
  }
  const hat = new THREE.Mesh(G.hat, hatMat);
  hat.position.set(0, 0.11, -0.01);
  hat.rotation.x = -0.08;
  const stitch = new THREE.Mesh(G.hatStitch, darkLeather);
  stitch.position.copy(hat.position);
  stitch.rotation.copy(hat.rotation);
  const band = new THREE.Mesh(G.hatBand, bandMat);
  band.position.copy(hat.position);
  band.rotation.copy(hat.rotation);
  for (const bs of [-1, 1]) {
    const bow = new THREE.Mesh(G.hatBow, bandMat);
    bow.position.set(bs * 0.025, 0.095, -0.26);
    bow.rotation.set(-0.25, 0, bs * 0.28);
    headGrp.add(bow);
  }
  const pin = new THREE.Mesh(G.hatPin, accentMat);
  pin.position.set(0.22, 0.18, 0.08);
  headGrp.add(hat, stitch, band, pin);

  // Articulated arms (smooth shoulder/elbow joints, rolled sleeves & right-hand tool mount)
  const mkArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.22, 0.35, 0);
    torsoGrp.add(shoulder);
    const shJoint = new THREE.Mesh(G.jointShoulder, shirtMat);
    const upper = new THREE.Mesh(G.upperArm, shirtMat);
    const cuff = new THREE.Mesh(G.sleeveCuff, vestMat);
    cuff.position.y = -0.15;
    shoulder.add(shJoint, upper, cuff);
    const elbow = new THREE.Group();
    elbow.position.y = -0.18;
    shoulder.add(elbow);
    const elJoint = new THREE.Mesh(G.jointElbow, skinMat);
    const fore = new THREE.Mesh(G.foreArm, skinMat);
    const hand = new THREE.Mesh(G.hand, skinMat);
    hand.position.y = -0.165;
    elbow.add(elJoint, fore, hand);
    let toolMount = null;
    if (side > 0) {
      toolMount = new THREE.Group();
      toolMount.position.set(0, -0.17, 0.02);
      elbow.add(toolMount);
    }
    return { shoulder, elbow, toolMount };
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

  // Articulated legs (smooth knee joints + individual grounded boot ambient-occlusion contact shadows)
  const mkLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.06, 0);
    pelvis.add(hip);
    const thigh = new THREE.Mesh(G.thigh, pantsMat);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.19;
    hip.add(knee);
    const knJoint = new THREE.Mesh(G.jointKnee, skinMat);
    const shin = new THREE.Mesh(G.shin, skinMat);
    const sock = new THREE.Mesh(G.sock, shirtMat);
    sock.position.y = -0.16;
    const sockCuff = new THREE.Mesh(G.sockCuff, shirtMat);
    sockCuff.position.y = -0.132;
    const bootCollar = new THREE.Mesh(G.bootCollar, darkLeather);
    bootCollar.position.set(0, -0.175, 0.01);
    const boot = new THREE.Mesh(G.boot, bootMat);
    boot.position.set(0, -0.225, 0.03);
    const toe = new THREE.Mesh(G.bootToe, darkLeather);
    toe.position.set(0, -0.232, 0.095);
    const sole = new THREE.Mesh(G.sole, soleMat);
    sole.position.set(0, -0.272, 0.03);
    knee.add(knJoint, shin, sock, sockCuff, bootCollar, boot, toe, sole);
    for (let lIdx = 0; lIdx < 3; lIdx += 1) {
      const lace = new THREE.Mesh(G.bootLace, laceMat);
      lace.position.set(0, -0.194 - lIdx * 0.015, 0.078 + lIdx * 0.018);
      lace.rotation.x = -0.5;
      knee.add(lace);
    }
    const bootShadow = makeContactShadow(0.32, 0.85);
    bootShadow.position.set(side * 0.095, 0.016, 0.03);
    group.add(bootShadow);
    return { hip, knee, bootShadow };
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  group.traverse((o) => {
    if (o.isMesh && o.geometry !== FIG.shadowPlane) o.castShadow = true;
  });

  const fig = {
    group,
    pelvis,
    torsoGrp,
    headGrp,
    legL,
    legR,
    armL,
    armR,
    toolMount: armR.toolMount,
    heldToolId: null,
    lean: 0,
    idlePhase: (hSeed % 628) * 0.01,
    walk: (hSeed % 100) * 0.06
  };
  if (heldTool) setFigureTool(fig, heldTool);
  return fig;
}

function animateFigure(fig, speed01, dt, t = 0, turnRate = 0) {
  const moving = speed01 > 0.04;
  fig.walk += dt * (moving ? 5.2 + speed01 * 5.6 : 1.5);
  const w = fig.walk;
  const ph = fig.idlePhase || 0;
  const amp = moving ? Math.min(1, speed01 * 1.25) : 0;
  const stride = Math.sin(w) * 0.68 * amp;
  const lerp = Math.min(1, dt * 13);

  // Smooth bank/lean into turns when walking + subtle hip weight-shift when idle
  const breath = Math.sin(t * 2.1 + ph);
  const hipShift = moving ? 0 : Math.sin(t * 0.72 + ph) * 0.016;
  const hipTilt = moving ? 0 : Math.sin(t * 0.72 + ph) * 0.032;
  const targetLean = moving ? clamp(turnRate * 0.14, -0.18, 0.18) : 0;
  fig.lean = (fig.lean || 0) + (targetLean - (fig.lean || 0)) * Math.min(1, dt * 7);

  // +X rotation swings a downward (-Y) limb toward -Z; -X swings it forward toward +Z
  fig.legL.hip.rotation.x += (stride - fig.legL.hip.rotation.x) * lerp;
  fig.legR.hip.rotation.x += (-stride - fig.legR.hip.rotation.x) * lerp;
  fig.legL.hip.rotation.z = -hipTilt * 0.7;
  fig.legR.hip.rotation.z = -hipTilt * 0.7;
  const kneeL = Math.max(0, Math.sin(w + 0.7)) * 0.65 * amp;
  const kneeR = Math.max(0, Math.sin(w + Math.PI + 0.7)) * 0.65 * amp;
  fig.legL.knee.rotation.x += (kneeL - fig.legL.knee.rotation.x) * lerp;
  fig.legR.knee.rotation.x += (kneeR - fig.legR.knee.rotation.x) * lerp;

  const idleArmSway = moving ? 0 : Math.sin(t * 1.35 + ph) * 0.045;
  fig.armL.shoulder.rotation.x += ((-stride * 0.75 + idleArmSway) - fig.armL.shoulder.rotation.x) * lerp;
  fig.armL.shoulder.rotation.z = -0.05 - Math.max(0, breath) * 0.025;
  fig.armL.elbow.rotation.x += (-0.22 - Math.max(0, -stride) * 0.35 - fig.armL.elbow.rotation.x) * lerp;

  const holding = Boolean(fig.heldToolId);
  const targetRShoulder = holding ? -0.34 + stride * 0.28 - idleArmSway * 0.6 : stride * 0.75 - idleArmSway;
  const targetRElbow = holding ? -0.58 + (moving ? 0 : breath * 0.025) : -0.22 - Math.max(0, stride) * 0.35;
  fig.armR.shoulder.rotation.x += (targetRShoulder - fig.armR.shoulder.rotation.x) * lerp;
  fig.armR.shoulder.rotation.z = 0.05 + Math.max(0, breath) * 0.025;
  fig.armR.elbow.rotation.x += (targetRElbow - fig.armR.elbow.rotation.x) * lerp;

  const bob = moving ? Math.abs(Math.sin(w)) * 0.05 * amp : breath * 0.008;
  fig.pelvis.position.y = 0.56 + bob;
  fig.pelvis.position.x += (hipShift - fig.pelvis.position.x) * Math.min(1, dt * 5);
  fig.pelvis.rotation.z = hipTilt + fig.lean * 0.35;

  // Chest breathing expansion + walk counter-twist & turn lean
  const breathScale = moving ? 1 : 1 + breath * 0.016;
  fig.torsoGrp.scale.set(breathScale, 1 + (moving ? 0 : breath * 0.012), breathScale);
  fig.torsoGrp.rotation.y = moving ? Math.sin(w) * 0.085 * amp : Math.sin(t * 0.55 + ph) * 0.03;
  fig.torsoGrp.rotation.x = moving ? 0.055 * amp : breath * 0.012;
  fig.torsoGrp.rotation.z = -hipTilt * 0.6 + fig.lean;

  // Periodic natural head look-around when standing still
  const lookWave = Math.sin(t * 0.48 + ph * 1.7) + 0.35 * Math.sin(t * 1.15 + ph);
  const idleLookYaw = Math.abs(lookWave) > 0.55 ? Math.sign(lookWave) * (Math.abs(lookWave) - 0.55) * 0.42 : 0;
  const targetHeadY = moving ? -Math.sin(w) * 0.05 * amp - fig.lean * 0.4 : idleLookYaw;
  const targetHeadX = moving ? -0.02 : Math.sin(t * 0.68 + ph) * 0.045;
  fig.headGrp.rotation.y += (targetHeadY - fig.headGrp.rotation.y) * Math.min(1, dt * 4.5);
  fig.headGrp.rotation.x += (targetHeadX - fig.headGrp.rotation.x) * Math.min(1, dt * 4.5);

  // Ground individual boot contact shadows directly under each foot during stride
  if (fig.legL.bootShadow && fig.legR.bootShadow) {
    const zL = 0.03 - Math.sin(fig.legL.hip.rotation.x) * 0.34;
    const zR = 0.03 - Math.sin(fig.legR.hip.rotation.x) * 0.34;
    const sL = 0.32 * (1 - kneeL * 0.22);
    const sR = 0.32 * (1 - kneeR * 0.22);
    fig.legL.bootShadow.position.z = zL;
    fig.legR.bootShadow.position.z = zR;
    fig.legL.bootShadow.scale.setScalar(sL);
    fig.legR.bootShadow.scale.setScalar(sR);
  }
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

// Dynamic per-wing atmospheric modifiers layered smoothly (~1.2s lerp) with live HKO weather
const WING_ATMOSPHERE = {
  0: { lightTint: "#fff4e0", fogTint: "#e7f1df", fogMix: 0.32, fogDensity: 0.012, sunMult: 1.0, hemiMult: 1.0, skyDim: 0.0, bloom: 0.55 },
  1: { lightTint: "#ffe6a8", fogTint: "#fff0c4", fogMix: 0.38, fogDensity: 0.0095, sunMult: 1.22, hemiMult: 1.06, skyDim: 0.0, bloom: 0.52 },
  2: { lightTint: "#9adbc8", fogTint: "#96d6c6", fogMix: 0.56, fogDensity: 0.024, sunMult: 0.76, hemiMult: 0.95, skyDim: 0.14, bloom: 0.48 },
  3: { lightTint: "#e8dcff", fogTint: "#dfd4f8", fogMix: 0.42, fogDensity: 0.011, sunMult: 1.06, hemiMult: 1.08, skyDim: 0.05, bloom: 0.6 },
  4: { lightTint: "#7fa0ff", fogTint: "#131b3a", fogMix: 0.88, fogDensity: 0.02, sunMult: 0.24, hemiMult: 0.48, skyDim: 0.84, bloom: 0.82 }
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
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xe7f1df, 0.012);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 420);

    // 60 FPS selective post-processing bloom (half-resolution UnrealBloomPass + automatic fallback)
    this.composer = null;
    this.bloomPass = null;
    try {
      const initW = Math.max(2, canvas.clientWidth || window.innerWidth || 800);
      const initH = Math.max(2, canvas.clientHeight || window.innerHeight || 600);
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(initW / 2)), Math.max(1, Math.floor(initH / 2))),
        0.55,
        0.65,
        0.84
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch (_) {
      this.composer = null;
      this.bloomPass = null;
    }

    const z0 = WING_ATMOSPHERE[0];
    this.zoneAtmo = {
      lightTint: new THREE.Color(z0.lightTint),
      fogTint: new THREE.Color(z0.fogTint),
      fogMix: z0.fogMix,
      fogDensity: z0.fogDensity,
      sunMult: z0.sunMult,
      hemiMult: z0.hemiMult,
      skyDim: z0.skyDim,
      bloom: z0.bloom
    };
    this._tmpColA = new THREE.Color();
    this._tmpColB = new THREE.Color();
    this._nightDomeCol = new THREE.Color("#131b3a");

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = this._buildConservatoryEnvScene();
      this.scene.environment = pmrem.fromScene(envScene, 0.035).texture;
      envScene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      pmrem.dispose();
    } catch (_) {
      this.scene.environment = null;
    }
    this.scene.environmentIntensity = 0.72;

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
    this._buildAmbientGreenery();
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

  _buildConservatoryEnvScene() {
    const s = new THREE.Scene();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 12),
      new THREE.MeshBasicMaterial({ color: 0xbde0ff, side: THREE.BackSide })
    );
    s.add(dome);
    const panel = (col, x, y, z, sx, sy, sz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(x, y, z);
      s.add(m);
    };
    // Overhead sunlit glass panels + horizon sky + warm terracotta/foliage bounce
    panel(0xfff6dd, 5, 14, 4, 10, 0.5, 10);
    panel(0xdcf2ff, -7, 11, -5, 10, 0.5, 10);
    panel(0xe8f6ff, 0, 5, 14, 14, 6, 0.5);
    panel(0xe8f6ff, 0, 5, -14, 14, 6, 0.5);
    panel(0x7c8a65, 0, -6, 0, 22, 0.5, 22);
    panel(0xc9a36e, 8, -3, 0, 6, 2, 12);
    return s;
  }

  _buildLights() {
    // Cool sky / warm botanical earth bounce so shaded undersides stay rich and dimensional
    this.hemi = new THREE.HemisphereLight(0xd8eeff, 0x6f5d44, 0.92);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2d2, 2.25);
    this.sun.castShadow = true;
    const isMobile = typeof navigator !== "undefined" && ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent || ""));
    const mapRes = isMobile ? 1024 : 1536;
    this.sun.shadow.mapSize.set(mapRes, mapRes);
    const d = 15.5;
    Object.assign(this.sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 85 });
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.028;
    this.scene.add(this.sun, this.sun.target);
    this.sunDir = new THREE.Vector3(0.4, 0.8, 0.3).normalize();

    // Point light budget: chandelier + 2 night-dome halos + event + fx = 5
    this.chandelier = new THREE.PointLight(0xffd59a, 6, 15, 2);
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
    const amb = getAmbientFoliageAssets();
    const limestone = getSurfaceMaterial("limestone");
    const dwarfMat = getSurfaceMaterial("dwarfWall");
    const terracotta = getSurfaceMaterial("terracotta");

    // 1. Rooftop Botanical Stone Terrace (r = 46m) in seamless world-space UVs
    const terraceR = 46;
    const terraceGeo = applyWorldPlanarUVs(new THREE.CircleGeometry(terraceR, 64).rotateX(-Math.PI / 2), null, 0.32);
    const terrace = new THREE.Mesh(terraceGeo, limestone);
    terrace.position.y = -0.025;
    terrace.receiveShadow = true;
    this.scene.add(terrace);

    // Subtle lush garden lawn quadrants set into the rooftop terrace between the 4 wings
    const lawnC = makeCanvas(128, 128);
    const lx = lawnC.getContext("2d");
    lx.fillStyle = "#3f6a3e";
    lx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i += 1) {
      lx.fillStyle = i % 2 ? "rgba(92,146,74,0.35)" : "rgba(32,58,34,0.35)";
      lx.fillRect((i * 53) % 128, (i * 97) % 128, 3, 5);
    }
    const lawnTex = new THREE.CanvasTexture(lawnC);
    lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping;
    lawnTex.repeat.set(6, 6);
    lawnTex.colorSpace = THREE.SRGBColorSpace;
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92, metalness: 0 });
    for (let qIdx = 0; qIdx < 4; qIdx += 1) {
      const ang = (qIdx + 0.5) * (Math.PI / 2);
      const bed = new THREE.Mesh(new THREE.CircleGeometry(11.5, 24).rotateX(-Math.PI / 2), lawnMat);
      bed.position.set(Math.sin(ang) * 23.5, -0.012, Math.cos(ang) * 23.5);
      bed.receiveShadow = true;
      const curb = new THREE.Mesh(new THREE.TorusGeometry(11.55, 0.14, 6, 36).rotateX(Math.PI / 2), dwarfMat);
      curb.position.copy(bed.position);
      curb.position.y = 0.04;
      this.scene.add(bed, curb);
    }

    // 2. Rooftop Stone Parapet Balustrade + Exterior Planter Urns
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(terraceR - 0.5, 0.28, 6, 72).rotateX(Math.PI / 2), dwarfMat);
    baseRing.position.y = 0.18;
    const topRail = new THREE.Mesh(new THREE.TorusGeometry(terraceR - 0.5, 0.18, 6, 72).rotateX(Math.PI / 2), limestone);
    topRail.position.y = 1.04;
    this.scene.add(baseRing, topRail);

    const balPts = [
      [0, 0], [0.11, 0], [0.11, 0.08], [0.065, 0.16], [0.125, 0.36], [0.07, 0.58], [0.105, 0.7], [0.105, 0.78], [0, 0.78]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const balGeo = new THREE.LatheGeometry(balPts, 10);
    const balCount = 96;
    const balusters = new THREE.InstancedMesh(balGeo, limestone, balCount);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < balCount; i += 1) {
      const a = (i / balCount) * Math.PI * 2;
      m.makeTranslation(Math.sin(a) * (terraceR - 0.5), 0.22, Math.cos(a) * (terraceR - 0.5));
      balusters.setMatrixAt(i, m);
    }
    balusters.castShadow = true;
    this.scene.add(balusters);

    const pierCount = 16;
    const piers = new THREE.InstancedMesh(applyWorldBoxUVs(new THREE.BoxGeometry(0.75, 1.22, 0.75).translate(0, 0.61, 0), 1.4), dwarfMat, pierCount);
    const urns = new THREE.InstancedMesh(amb.potGeo, terracotta, pierCount);
    for (let i = 0; i < pierCount; i += 1) {
      const a = (i / pierCount) * Math.PI * 2 + Math.PI / 16;
      const px = Math.sin(a) * (terraceR - 0.5);
      const pz = Math.cos(a) * (terraceR - 0.5);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
      m.compose(new THREE.Vector3(px, 0, pz), q, new THREE.Vector3(1, 1, 1));
      piers.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(px, 1.22, pz), q, new THREE.Vector3(1.1, 1.05, 1.1));
      urns.setMatrixAt(i, m);
    }
    piers.castShadow = urns.castShadow = true;
    this.scene.add(piers, urns);

    // 3. Sculpted Ringed Exterior Rooftop Palms, Trimmed Hedges, Flowering Shrubs & Leafy Subtropical Trees
    const trunkMat = getSurfaceMaterial("teak");
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x356e3c, roughness: 0.78, metalness: 0 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x295d32, roughness: 0.86, metalness: 0 });
    const palmSpots = [];
    const treeSpots = [];
    const shrubSpots = [];
    for (let qIdx = 0; qIdx < 4; qIdx += 1) {
      const baseA = (qIdx + 0.5) * (Math.PI / 2);
      for (let k = 0; k < 5; k += 1) {
        const a = baseA + (k - 2) * 0.14;
        const rad = 18 + (k % 3) * 5.8;
        palmSpots.push({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, h: 2.9 + (k % 3) * 0.95, yaw: k * 1.3 + qIdx });
      }
      for (let k = 0; k < 4; k += 1) {
        const a = baseA + (k - 1.5) * 0.22;
        const rad = 33 + (k % 2) * 6.5;
        treeSpots.push({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, h: 3.4 + (k % 2) * 1.1, s: 1.2 + (k % 3) * 0.25 });
      }
      // Flowering courtyard shrubs & trimmed boxwood borders visible right outside every glass wing wall
      for (let k = 0; k < 10; k += 1) {
        const a = baseA + (k - 4.5) * 0.11;
        const rad = 14.5 + (k % 3) * 7.2;
        shrubSpots.push({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, yaw: k * 1.7 + qIdx, sc: 0.95 + (k % 3) * 0.28 });
      }
    }
    const extPalms = new THREE.InstancedMesh(amb.palmGeo, amb.leafMat, palmSpots.length + pierCount);
    const palmTrunks = new THREE.InstancedMesh(amb.palmTrunkGeo, amb.barkMat, palmSpots.length);
    let pIdx = 0;
    palmSpots.forEach((p, idx) => {
      q.setFromEuler(new THREE.Euler(0.03, p.yaw, 0.02));
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(1.05, p.h, 1.05));
      palmTrunks.setMatrixAt(idx, m);
      // Offset crown slightly to follow the gentle trunk curve top (0.06, 1.0, 0.03)
      const cOff = new THREE.Vector3(0.06, p.h - 0.1, 0.03).applyQuaternion(q);
      m.compose(new THREE.Vector3(p.x + cOff.x, cOff.y, p.z + cOff.z), q, new THREE.Vector3(1.38, 1.28, 1.38));
      extPalms.setMatrixAt(pIdx, m);
      pIdx += 1;
    });
    for (let i = 0; i < pierCount; i += 1) {
      const a = (i / pierCount) * Math.PI * 2 + Math.PI / 16;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * 2);
      m.compose(new THREE.Vector3(Math.sin(a) * (terraceR - 0.5), 1.56, Math.cos(a) * (terraceR - 0.5)), q, new THREE.Vector3(0.68, 0.68, 0.68));
      extPalms.setMatrixAt(pIdx, m);
      pIdx += 1;
    }
    // Flowering exterior courtyard shrubs + low boxwood hedge border around balustrade
    const extShrubLeaves = new THREE.InstancedMesh(amb.shrubLeafGeo, amb.leafMat, shrubSpots.length);
    const extShrubBlooms = new THREE.InstancedMesh(amb.shrubBloomGeo, amb.petalMat, shrubSpots.length);
    shrubSpots.forEach((sh, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sh.yaw);
      m.compose(new THREE.Vector3(sh.x, 0, sh.z), q, new THREE.Vector3(sh.sc, sh.sc, sh.sc));
      extShrubLeaves.setMatrixAt(i, m);
      extShrubBlooms.setMatrixAt(i, m);
    });
    const hedgeSegs = 48;
    const hedges = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.45, 1.8, 4, 8).rotateZ(Math.PI / 2), hedgeMat, hedgeSegs);
    for (let i = 0; i < hedgeSegs; i += 1) {
      const a = (i / hedgeSegs) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
      m.compose(new THREE.Vector3(Math.sin(a) * (terraceR - 2.1), 0.36, Math.cos(a) * (terraceR - 2.1)), q, new THREE.Vector3(1.1, 0.92, 0.9));
      hedges.setMatrixAt(i, m);
    }
    extShrubLeaves.castShadow = hedges.castShadow = true;
    this.scene.add(extShrubLeaves, extShrubBlooms, hedges);
    const treeTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.26, 1, 8).translate(0, 0.5, 0), trunkMat, treeSpots.length);
    const treeCrowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.55, 1), canopyMat, treeSpots.length * 3);
    let cIdx = 0;
    treeSpots.forEach((tr, idx) => {
      q.set(0, 0, 0, 1);
      m.compose(new THREE.Vector3(tr.x, 0, tr.z), q, new THREE.Vector3(1, tr.h * 0.72, 1));
      treeTrunks.setMatrixAt(idx, m);
      for (const [ox, oy, oz, sc] of [[0, tr.h, 0, tr.s], [0.85, tr.h - 0.35, 0.45, tr.s * 0.78], [-0.75, tr.h - 0.3, -0.55, tr.s * 0.82]]) {
        m.compose(new THREE.Vector3(tr.x + ox, oy, tr.z + oz), q, new THREE.Vector3(sc, sc * 0.78, sc));
        treeCrowns.setMatrixAt(cIdx, m);
        cIdx += 1;
      }
    });
    palmTrunks.castShadow = extPalms.castShadow = treeTrunks.castShadow = treeCrowns.castShadow = true;
    this.scene.add(palmTrunks, extPalms, treeTrunks, treeCrowns);

    // 4. Shimmering Victoria Harbour Water Band & Outer Hillside
    const harbour = new THREE.Mesh(
      new THREE.RingGeometry(terraceR - 1, 185, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x255a73, roughness: 0.14, metalness: 0.55, envMapIntensity: 1.4 })
    );
    harbour.position.y = -6.5;
    const outerHill = new THREE.Mesh(
      new THREE.RingGeometry(175, 290, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2d4c39, roughness: 0.95 })
    );
    outerHill.position.y = -5.8;
    this.scene.add(harbour, outerHill);

    // 5. Multi-Layered Kowloon / Victoria Harbour Skyline Towers
    const c = makeCanvas(64, 128);
    const x = c.getContext("2d");
    const bg = x.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, "#33475e");
    bg.addColorStop(1, "#1b2636");
    x.fillStyle = bg;
    x.fillRect(0, 0, 64, 128);
    const e = makeCanvas(64, 128);
    const ex = e.getContext("2d");
    ex.fillStyle = "#000";
    ex.fillRect(0, 0, 64, 128);
    let winSeed = 42;
    const wrng = () => ((winSeed = (Math.imul(winSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let j = 0; j < 20; j += 1) {
      for (let i = 0; i < 8; i += 1) {
        const lit = wrng() < 0.42;
        x.fillStyle = lit ? "#5c7591" : "#27374a";
        x.fillRect(3 + i * 7.5, 4 + j * 6, 5, 4);
        if (lit) {
          ex.fillStyle = wrng() < 0.68 ? "#ffd796" : "#a8dcff";
          ex.fillRect(3 + i * 7.5, 4 + j * 6, 5, 4);
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const emap = new THREE.CanvasTexture(e);
    emap.colorSpace = THREE.SRGBColorSpace;
    this.skylineMat = new THREE.MeshStandardMaterial({
      map,
      emissiveMap: emap,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.42,
      metalness: 0.45
    });
    const count = 108;
    const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.skylineMat, count);
    const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(0.68, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), this.skylineMat, 28);
    let crIdx = 0;
    for (let i = 0; i < count; i += 1) {
      const layer = i % 2;
      const a = (i / count) * Math.PI * 2 + (wrng() - 0.5) * 0.05;
      const r = (layer === 0 ? 86 : 122) + wrng() * 28;
      const isLandmark = i % 13 === 0;
      const h = isLandmark ? 48 + wrng() * 26 : (layer === 0 ? 14 : 22) + Math.pow(wrng(), 1.6) * 34;
      const w = isLandmark ? 6.5 + wrng() * 2.5 : 4.2 + wrng() * 5.5;
      const d = 4 + wrng() * 5;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      m.compose(new THREE.Vector3(Math.sin(a) * r, -6.5, Math.cos(a) * r), q, new THREE.Vector3(w, h, d));
      towers.setMatrixAt(i, m);
      if (crIdx < 28 && (isLandmark || i % 4 === 0)) {
        m.compose(new THREE.Vector3(Math.sin(a) * r, -6.5 + h, Math.cos(a) * r), q, new THREE.Vector3(w * 0.85, isLandmark ? 9 : 4.2, d * 0.85));
        crowns.setMatrixAt(crIdx, m);
        crIdx += 1;
      }
    }
    this.scene.add(towers, crowns);

    // 6. Sculpted Rolling Green Hills & Lion Rock Mountain Ridge (vertex-colored ribbon mesh)
    const segA = 96;
    const segR = 5;
    const rPos = [];
    const rCol = [];
    const rIdx = [];
    const cLow = new THREE.Color(0x274636);
    const cHigh = new THREE.Color(0x41684c);
    const cCrag = new THREE.Color(0x6e756a);
    const tmpC = new THREE.Color();
    for (let j = 0; j <= segR; j += 1) {
      const v = j / segR; // 0 inner base -> 1 ridge crest -> outer back
      const profile = Math.sin(v * Math.PI);
      const radBase = 162 + v * 58;
      for (let i = 0; i <= segA; i += 1) {
        const a = (i / segA) * Math.PI * 2;
        const ridgeWave =
          Math.sin(a * 3 + 0.4) * 0.35 +
          Math.sin(a * 7 - 1.1) * 0.22 +
          Math.cos(a * 13 + 2.0) * 0.1;
        // Iconic Lion Rock crouching-lion crest centered around North-East (a ~ 2.45 rad)
        const dLion = Math.atan2(Math.sin(a - 2.45), Math.cos(a - 2.45));
        const lionBack = Math.exp(-(dLion * dLion) / 0.11) * 26;
        const lionHead = Math.exp(-((dLion - 0.22) * (dLion - 0.22)) / 0.012) * 14;
        const h = Math.max(0, (18 + ridgeWave * 16 + lionBack + lionHead) * Math.pow(profile, 0.85)) - 6.5;
        const r = radBase + Math.sin(a * 5) * 6;
        rPos.push(Math.sin(a) * r, h, Math.cos(a) * r);
        const hNorm = clamp((h + 6.5) / 52, 0, 1);
        tmpC.copy(cLow).lerp(cHigh, Math.min(1, hNorm * 1.3));
        if (hNorm > 0.62) tmpC.lerp(cCrag, (hNorm - 0.62) * 1.8);
        rCol.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }
    for (let j = 0; j < segR; j += 1) {
      for (let i = 0; i < segA; i += 1) {
        const a = j * (segA + 1) + i;
        const b = a + 1;
        const c1 = a + segA + 1;
        const d1 = c1 + 1;
        rIdx.push(a, c1, b, b, c1, d1);
      }
    }
    const ridgeGeo = new THREE.BufferGeometry();
    ridgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(rPos, 3));
    ridgeGeo.setAttribute("color", new THREE.Float32BufferAttribute(rCol, 3));
    ridgeGeo.setIndex(rIdx);
    ridgeGeo.computeVertexNormals();
    const ridge = new THREE.Mesh(ridgeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 }));
    this.scene.add(ridge);
  }

  /* ---------------- Rotunda ---------------- */

  _buildCurvedWallArcGeo(rInner, rOuter, y0, y1, segs, thetaStart, thetaLength, uvScale = 0.45) {
    const n = Math.max(2, segs | 0);
    const pos = [];
    const uv = [];
    const idx = [];
    const pushQuad = (ax, ay, az, au, av, bx, by, bz, bu, bv, cx, cy, cz, cu, cv, dx, dy, dz, du, dv) => {
      const base = pos.length / 3;
      pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
      uv.push(au, av, bu, bv, cu, cv, du, dv);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    const h = y1 - y0;
    const w = rOuter - rInner;
    const rMid = (rInner + rOuter) * 0.5;
    for (let i = 0; i < n; i += 1) {
      const a0 = thetaStart + (i / n) * thetaLength;
      const a1 = thetaStart + ((i + 1) / n) * thetaLength;
      const s0 = Math.sin(a0), c0 = Math.cos(a0);
      const s1 = Math.sin(a1), c1 = Math.cos(a1);
      const uOut0 = a0 * rOuter * uvScale, uOut1 = a1 * rOuter * uvScale;
      const uIn0 = a0 * rInner * uvScale, uIn1 = a1 * rInner * uvScale;
      const uMid0 = a0 * rMid * uvScale, uMid1 = a1 * rMid * uvScale;

      // Outer face (+R), inner face (-R), top sill (+Y), bottom (-Y) — hollow ring sector, zero center fan vertices
      pushQuad(
        s0 * rOuter, y0, c0 * rOuter, uOut0, y0 * uvScale,
        s1 * rOuter, y0, c1 * rOuter, uOut1, y0 * uvScale,
        s1 * rOuter, y1, c1 * rOuter, uOut1, y1 * uvScale,
        s0 * rOuter, y1, c0 * rOuter, uOut0, y1 * uvScale
      );
      pushQuad(
        s1 * rInner, y0, c1 * rInner, uIn1, y0 * uvScale,
        s0 * rInner, y0, c0 * rInner, uIn0, y0 * uvScale,
        s0 * rInner, y1, c0 * rInner, uIn0, y1 * uvScale,
        s1 * rInner, y1, c1 * rInner, uIn1, y1 * uvScale
      );
      pushQuad(
        s0 * rInner, y1, c0 * rInner, 0, uMid0,
        s0 * rOuter, y1, c0 * rOuter, w * uvScale, uMid0,
        s1 * rOuter, y1, c1 * rOuter, w * uvScale, uMid1,
        s1 * rInner, y1, c1 * rInner, 0, uMid1
      );
      pushQuad(
        s0 * rInner, y0, c0 * rInner, 0, uMid0,
        s1 * rInner, y0, c1 * rInner, 0, uMid1,
        s1 * rOuter, y0, c1 * rOuter, w * uvScale, uMid1,
        s0 * rOuter, y0, c0 * rOuter, w * uvScale, uMid0
      );
    }

    const sStart = Math.sin(thetaStart), cStart = Math.cos(thetaStart);
    pushQuad(
      sStart * rInner, y0, cStart * rInner, 0, 0,
      sStart * rOuter, y0, cStart * rOuter, w * uvScale, 0,
      sStart * rOuter, y1, cStart * rOuter, w * uvScale, h * uvScale,
      sStart * rInner, y1, cStart * rInner, 0, h * uvScale
    );
    const aEnd = thetaStart + thetaLength;
    const sEnd = Math.sin(aEnd), cEnd = Math.cos(aEnd);
    pushQuad(
      sEnd * rOuter, y0, cEnd * rOuter, 0, 0,
      sEnd * rInner, y0, cEnd * rInner, w * uvScale, 0,
      sEnd * rInner, y1, cEnd * rInner, w * uvScale, h * uvScale,
      sEnd * rOuter, y1, cEnd * rOuter, 0, h * uvScale
    );

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  _buildRotunda() {
    const g = new THREE.Group();
    this.rotunda = g;
    this.scene.add(g);
    const limestone = getSurfaceMaterial("limestone");
    const herringbone = getSurfaceMaterial("herringbone");
    const dwarfMat = getSurfaceMaterial("dwarfWall");
    const iron = getSurfaceMaterial("iron");
    const brass = getSurfaceMaterial("brass");
    const glass = getGlassMaterial("#e8f6ff", 0.14);

    // Seamless world-space limestone floor + subtle inlaid terracotta compass medallion ring
    const floorGeo = applyWorldPlanarUVs(new THREE.CircleGeometry(ROTUNDA_R + 0.2, 64).rotateX(-Math.PI / 2), null, 0.32);
    const floor = new THREE.Mesh(floorGeo, limestone);
    floor.receiveShadow = true;
    const inlayGeo = applyWorldPlanarUVs(new THREE.RingGeometry(3.4, 5.2, 48).rotateX(-Math.PI / 2), null, 0.42);
    const inlay = new THREE.Mesh(inlayGeo, herringbone);
    inlay.position.y = 0.004;
    inlay.receiveShadow = true;
    const inlayTrim1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.04, 6, 64).rotateX(Math.PI / 2), dwarfMat);
    const inlayTrim2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.04, 6, 64).rotateX(Math.PI / 2), dwarfMat);
    inlayTrim1.position.y = inlayTrim2.position.y = 0.008;
    g.add(floor, inlay, inlayTrim1, inlayTrim2);

    // 0.85m mossy limestone dwarf wall + stone coping + mullioned glass segments between the 4 wing portals
    const spanTheta = Math.PI / 2 - OPEN_HALF * 2;
    for (const id of [1, 2, 3, 4]) {
      const th = WING_YAW[id];
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(ROTUNDA_R, ROTUNDA_R, 4 - DWARF_H, 14, 1, true, th + OPEN_HALF, spanTheta),
        glass
      );
      seg.position.y = DWARF_H + (4 - DWARF_H) / 2;
      seg.renderOrder = 3;
      g.add(seg);

      // 0.85m mossy limestone dwarf wall + chamfered stone coping cap (hollow ring-sector arc, no center pie-fan caps)
      const dwarf = new THREE.Mesh(
        this._buildCurvedWallArcGeo(ROTUNDA_R - 0.16, ROTUNDA_R + 0.16, 0, DWARF_H, 14, th + OPEN_HALF, spanTheta, 0.45),
        dwarfMat
      );
      dwarf.castShadow = dwarf.receiveShadow = true;
      const coping = new THREE.Mesh(
        this._buildCurvedWallArcGeo(
          ROTUNDA_R - 0.21,
          ROTUNDA_R + 0.21,
          DWARF_H - 0.01,
          DWARF_H + 0.07,
          14,
          th + OPEN_HALF - 0.01,
          spanTheta + 0.02,
          0.38
        ),
        limestone
      );
      coping.castShadow = coping.receiveShadow = true;
      g.add(dwarf, coping);

      // Slender intermediate cast-iron glazing mullions along the curved glass bay
      for (let mIdx = 1; mIdx <= 3; mIdx += 1) {
        const ma = th + OPEN_HALF + (mIdx / 4) * spanTheta;
        const mul = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 4 - DWARF_H, 6), iron);
        mul.position.set(Math.sin(ma) * ROTUNDA_R, DWARF_H + (4 - DWARF_H) / 2, Math.cos(ma) * ROTUNDA_R);
        mul.castShadow = true;
        g.add(mul);
      }

      // Fluted Victorian portal columns with stone pedestals & brass astragal collars
      for (const s of [-1, 1]) {
        const a = th + s * OPEN_HALF;
        const cx = Math.sin(a) * ROTUNDA_R;
        const cz = Math.cos(a) * ROTUNDA_R;
        const ped = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(0.56, DWARF_H + 0.08, 0.56), 1.4), dwarfMat);
        ped.position.set(cx, (DWARF_H + 0.08) / 2, cz);
        ped.castShadow = ped.receiveShadow = true;
        if (!this.obstacles) this.obstacles = [];
        this.obstacles.push({ x: cx, z: cz, r: 0.42 + PLAYER_R });
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 3.35, 12), iron);
        col.position.set(cx, DWARF_H + 1.68, cz);
        col.castShadow = true;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.035, 6, 16).rotateX(Math.PI / 2), brass);
        collar.position.set(cx, 3.92, cz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.17, 0.24, 12), iron);
        cap.position.set(cx, 4.08, cz);
        g.add(ped, col, collar, cap);
      }

      // Vaulted iron portal arch + clean brass-framed wing nameplate
      const b = wingBasis(id);
      const wing = WING_BY_ID[id];
      const c = makeCanvas(512, 96);
      const x = c.getContext("2d");
      const grd = x.createLinearGradient(0, 0, 0, 96);
      grd.addColorStop(0, "#29382f");
      grd.addColorStop(1, "#16201a");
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
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 0.79),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 })
      );
      sign.position.set(b.ax * (ROTUNDA_R - 0.32), 4.68, b.az * (ROTUNDA_R - 0.32));
      sign.lookAt(0, 4.68, 0);
      const signBack = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.9, 0.08), brass);
      signBack.position.set(b.ax * (ROTUNDA_R - 0.27), 4.68, b.az * (ROTUNDA_R - 0.27));
      signBack.lookAt(0, 4.68, 0);
      g.add(sign, signBack);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(ROTUNDA_R, 0.16, 8, 64).rotateX(Math.PI / 2), iron);
    ring.position.y = 4.15;
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(ROTUNDA_R - 0.04, 0.06, 6, 64).rotateX(Math.PI / 2), brass);
    ringB.position.y = 4.36;
    // Horizontal dome purlin rings for mullioned Victorian dome panes
    for (const el of [0.35, 0.7, 1.05]) {
      const pr = Math.cos(el) * ROTUNDA_R;
      const py = 4.15 + Math.sin(el) * ROTUNDA_R;
      const dPurlin = new THREE.Mesh(new THREE.TorusGeometry(pr, 0.045, 6, 48).rotateX(Math.PI / 2), iron);
      dPurlin.position.y = py;
      g.add(dPurlin);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(ROTUNDA_R, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.y = 4.15;
    dome.renderOrder = 3;
    this.domeMesh = dome;
    const oculus = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.13, 8, 36).rotateX(Math.PI / 2), brass);
    oculus.position.y = 4.15 + Math.sqrt(ROTUNDA_R * ROTUNDA_R - 2.4);
    const lanternCupola = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 1.1, 16, 1, true), glass);
    lanternCupola.position.y = oculus.position.y + 0.55;
    lanternCupola.renderOrder = 3;
    const finialCap = new THREE.Mesh(new THREE.ConeGeometry(1.58, 0.85, 16), iron);
    finialCap.position.y = oculus.position.y + 1.5;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.2, 10), brass);
    finial.position.y = oculus.position.y + 2.35;
    g.add(ring, ringB, dome, oculus, lanternCupola, finialCap, finial);

    // Ornate Victorian Brass Chandelier
    const ch = new THREE.Group();
    ch.position.y = 7.2;
    const chRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.055, 6, 36).rotateX(Math.PI / 2), brass);
    const chInner = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 24).rotateX(Math.PI / 2), brass);
    chInner.position.y = 0.35;
    ch.add(chRing, chInner);
    const globeMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffd59a, emissiveIntensity: 1.6 });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 6).rotateZ(Math.PI / 2), brass);
      arm.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
      arm.rotation.y = -a;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), globeMat);
      globe.position.set(Math.cos(a) * 1.25, -0.16, Math.sin(a) * 1.25);
      ch.add(arm, globe);
    }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 5.8, 6), iron);
    chain.position.y = 2.9;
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
    const shelf = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(2.8, 0.09, 0.7), 1.6), teak);
    shelf.position.y = 0.9;
    shelf.castShadow = shelf.receiveShadow = true;
    rack.add(shelf);
    this._addBoxCollider(rack.position.x, rack.position.z, 1.46, 0.42, rack.rotation.y);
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
    const limestone = getSurfaceMaterial("limestone");
    const dwarfMat = getSurfaceMaterial("dwarfWall");
    const brass = getSurfaceMaterial("brass");
    const teak = getSurfaceMaterial("teak");

    // Grand Central Rotunda Two-Tier Carved Limestone Fountain
    const curbOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.14, 0.42, 32, 1, true), dwarfMat);
    curbOuter.position.y = 0.21;
    curbOuter.castShadow = curbOuter.receiveShadow = true;
    const curbInner = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.4, 32, 1, true), dwarfMat);
    curbInner.position.y = 0.2;
    const curbRim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.15, 8, 48).rotateX(Math.PI / 2), limestone);
    curbRim.position.y = 0.42;
    curbRim.castShadow = curbRim.receiveShadow = true;
    const basinFloor = new THREE.Mesh(new THREE.CircleGeometry(1.82, 32).rotateX(-Math.PI / 2), getSurfaceMaterial("slate"));
    basinFloor.position.y = 0.06;

    // Animated fountain water caustics + normal/bump ripples + expanding concentric ripple rings
    this.fountainWaterTex = getWaterCausticTexture().clone();
    this.fountainWaterTex.needsUpdate = true;
    this.fountainWaterBump = getWaterRippleBumpTexture().clone();
    this.fountainWaterBump.needsUpdate = true;
    const waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.82, 36).rotateX(-Math.PI / 2),
      new THREE.MeshPhysicalMaterial({
        map: this.fountainWaterTex,
        bumpMap: this.fountainWaterBump,
        bumpScale: 0.14,
        color: 0x62d2dc,
        emissive: 0x1e7888,
        emissiveMap: this.fountainWaterTex,
        emissiveIntensity: 0.42,
        roughness: 0.07,
        metalness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.86,
        envMapIntensity: 1.85
      })
    );
    waterMesh.position.y = 0.33;

    // 3 Expanding concentric surface ripple rings on the fountain basin
    const rippleGeo = new THREE.RingGeometry(0.96, 1.0, 36).rotateX(-Math.PI / 2);
    const rippleRings = [];
    for (let rIdx = 0; rIdx < 3; rIdx += 1) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xd6fbff,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const rMesh = new THREE.Mesh(rippleGeo, rMat);
      rMesh.position.y = 0.336;
      t.add(rMesh);
      rippleRings.push(rMesh);
    }

    // Inner carved stone island pedestal + 8 brass water-jet nozzles
    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.02, 0.56, 24), limestone);
    ped1.position.y = 0.28;
    ped1.castShadow = ped1.receiveShadow = true;
    const pedRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 8, 32).rotateX(Math.PI / 2), brass);
    pedRim.position.y = 0.56;
    const rootTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.36, 12), teak);
    rootTrunk.position.y = 0.72;
    rootTrunk.castShadow = true;
    t.add(curbOuter, curbInner, curbRim, basinFloor, waterMesh, ped1, pedRim, rootTrunk);

    const jetPositions = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const jx = Math.cos(a) * 1.56;
      const jz = Math.sin(a) * 1.56;
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.14, 8), brass);
      spout.position.set(jx, 0.44, jz);
      spout.rotation.z = Math.cos(a) * 0.45;
      spout.rotation.x = -Math.sin(a) * 0.45;
      t.add(spout);
      jetPositions.push({ x: jx, z: jz, ax: -Math.cos(a), az: -Math.sin(a) });
    }
    // Fountain arcing water-spray droplets + rising cool fountain mist + rotating Brass Armillary Sphere / Anemometer
    const jCount = 64;
    const jArr = new Float32Array(jCount * 3);
    const jGeo = new THREE.BufferGeometry();
    jGeo.setAttribute("position", new THREE.BufferAttribute(jArr, 3));
    const jPts = new THREE.Points(
      jGeo,
      new THREE.PointsMaterial({ map: getDotTexture(), color: 0xe6fbff, size: 0.11, transparent: true, opacity: 0.78, depthWrite: false })
    );
    const fmCount = 36;
    const fmArr = new Float32Array(fmCount * 3);
    const fmGeo = new THREE.BufferGeometry();
    fmGeo.setAttribute("position", new THREE.BufferAttribute(fmArr, 3));
    const fmPts = new THREE.Points(
      fmGeo,
      new THREE.PointsMaterial({ map: getDotTexture(), color: 0xdcf7ff, size: 0.36, transparent: true, opacity: 0.22, depthWrite: false })
    );
    t.add(jPts, fmPts);

    // Ornate Brass Armillary Sphere & 4-Cup Anemometer atop the Central Rotunda Fountain
    const armSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 2.75, 8), brass);
    armSpire.position.y = 1.95;
    const armRoot = new THREE.Group();
    armRoot.position.y = 3.38;
    const armOuter = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 36), brass);
    const armEcliptic = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.015, 8, 36).rotateX(Math.PI / 2 + 0.41), brass);
    const armInner = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.014, 8, 32).rotateY(Math.PI / 2), brass);
    const armCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xffbf47, emissiveIntensity: 1.55, roughness: 0.2 })
    );
    const anemometer = new THREE.Group();
    anemometer.position.y = 0.56;
    const aneHub = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), brass);
    anemometer.add(aneHub);
    for (let cIdx = 0; cIdx < 4; cIdx += 1) {
      const ca = (cIdx / 4) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5).rotateZ(Math.PI / 2), brass);
      arm.position.set(Math.cos(ca) * 0.14, 0, Math.sin(ca) * 0.14);
      arm.rotation.y = -ca;
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), brass);
      cup.position.set(Math.cos(ca) * 0.28, 0, Math.sin(ca) * 0.28);
      cup.rotation.z = Math.PI / 2;
      cup.rotation.y = -ca + Math.PI / 2;
      anemometer.add(arm, cup);
    }
    armRoot.add(armOuter, armEcliptic, armInner, armCore, anemometer);
    t.add(armSpire, armRoot);

    this.addUpdater((dt, time) => {
      this.fountainWaterTex.offset.x = Math.sin(time * 0.28) * 0.12 + time * 0.035;
      this.fountainWaterTex.offset.y += dt * 0.11;
      this.fountainWaterBump.offset.x -= dt * 0.09;
      this.fountainWaterBump.offset.y += dt * 0.13;
      armOuter.rotation.y = time * 0.32;
      armEcliptic.rotation.z = time * 0.24;
      armInner.rotation.x = time * 0.52;
      armInner.rotation.y = -time * 0.38;
      anemometer.rotation.y += dt * (1.8 + this.wind * 1.6);
      for (let rIdx = 0; rIdx < rippleRings.length; rIdx += 1) {
        const u = (time * 0.42 + rIdx / rippleRings.length) % 1;
        const rad = 0.92 + u * 0.84;
        rippleRings[rIdx].scale.set(rad, 1, rad);
        rippleRings[rIdx].material.opacity = Math.sin(u * Math.PI) * 0.36;
      }
      if (this.currentWing !== 0 && this.frame % 3 !== 0) return;
      const arr = jGeo.attributes.position.array;
      for (let i = 0; i < jCount; i += 1) {
        const jp = jetPositions[i % 8];
        const u = (time * 1.15 + i * 0.13) % 1;
        arr[i * 3] = jp.x + jp.ax * u * 0.62;
        arr[i * 3 + 1] = 0.48 + Math.sin(u * Math.PI) * 0.48 - u * 0.14;
        arr[i * 3 + 2] = jp.z + jp.az * u * 0.62;
      }
      jGeo.attributes.position.needsUpdate = true;
      const mArr = fmGeo.attributes.position.array;
      for (let i = 0; i < fmCount; i += 1) {
        const u = (time * 0.32 + i * 0.19) % 1;
        const ang = i * 1.7 + time * 0.25;
        const rad = 0.75 + (i % 5) * 0.18;
        mArr[i * 3] = Math.cos(ang) * rad;
        mArr[i * 3 + 1] = 0.38 + u * 0.85;
        mArr[i * 3 + 2] = Math.sin(ang) * rad;
      }
      fmGeo.attributes.position.needsUpdate = true;
    });

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x7ef7d4, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.028, 6, 48).rotateX(Math.PI / 2), ringMat);
    ring.position.y = 0.6;
    t.add(ring);

    // Sculpted Holographic Heritage Wing Progress Tree (selective bloom glow)
    const holo = new THREE.Group();
    holo.position.y = 0.62;
    t.add(holo);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.38,
      roughness: 0.25,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide
    });
    const leafPts = [];
    const rng = (() => {
      let s = 7;
      return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    })();
    const branchGeos = [];
    const branch = (start, dir, len, rad, depth) => {
      const end = start.clone().add(dir.clone().multiplyScalar(len));
      const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3((rng() - 0.5) * 0.18, 0, (rng() - 0.5) * 0.18));
      branchGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 7, rad, 6, false));
      if (depth <= 0) {
        for (let i = 0; i < 10; i += 1) leafPts.push(end.x + (rng() - 0.5) * 0.72, end.y + (rng() - 0.3) * 0.5, end.z + (rng() - 0.5) * 0.72);
        return;
      }
      const n = depth > 2 ? 3 : 2;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + rng();
        const nd = dir.clone().multiplyScalar(0.56).add(new THREE.Vector3(Math.cos(a) * 0.58, 0.36, Math.sin(a) * 0.58)).normalize();
        branch(end, nd, len * 0.68, rad * 0.62, depth - 1);
      }
    };
    branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 1.48, 0.12, 4);
    const mergedTree = mergeGeometries(branchGeos, false);
    branchGeos.forEach((g) => g.dispose());
    holo.add(new THREE.Mesh(mergedTree, mat));

    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(leafPts, 3));
    const colors = new Float32Array(leafPts.length);
    for (let i = 0; i < colors.length; i += 3) {
      const c = new THREE.Color().setHSL(0.38 + (i % 7) * 0.025, 0.85, 0.64);
      colors[i] = c.r;
      colors[i + 1] = c.g;
      colors[i + 2] = c.b;
    }
    lg.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.treeLeaves = new THREE.Points(
      lg,
      new THREE.PointsMaterial({ map: getDotTexture(), size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    holo.add(this.treeLeaves);
    this.treeLeafTotal = leafPts.length / 3;
    this.treeHolo = holo;
    this.treeMat = mat;
    this.treeRing = ring;
    this.treeGroup = t;
    this.treeLevel = 0;
    this.treeScale = 0.5;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 2.8, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.4;
    t.add(hit);
    this.registerPickable(t, { kind: "tree" });
    this.obstacles.push({ x: 0, z: 0, r: 2.15 });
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
    const brass = getSurfaceMaterial("brass");
    const limestone = getSurfaceMaterial("limestone");
    const herringbone = getSurfaceMaterial("herringbone");
    const dwarfMat = getSurfaceMaterial("dwarfWall");
    const soilMat = getSurfaceMaterial("soil");

    // Seamless world-space floor UVs (matches Rotunda limestone with zero UV discontinuity!)
    const wingWorldM = new THREE.Matrix4().makeRotationY(WING_YAW[id]).multiply(new THREE.Matrix4().makeTranslation(0, 0, WING_ZC));
    const baseFloorGeo = applyWorldPlanarUVs(new THREE.PlaneGeometry(WING_HALF * 2, WING_LEN).rotateX(-Math.PI / 2), wingWorldM, 0.32);
    const floor = new THREE.Mesh(baseFloorGeo, id === 4 ? getSurfaceMaterial("slate") : limestone);
    floor.position.set(0, 0.002, WING_ZC);
    floor.receiveShadow = true;
    g.add(floor);

    // Inlaid central walkway runner + chamfered mossy limestone curbing + sunken organic soil beds along outer walls
    const runnerW = 3.2;
    const runnerWorldM = new THREE.Matrix4().makeRotationY(WING_YAW[id]).multiply(new THREE.Matrix4().makeTranslation(0, 0, WING_ZC + 0.3));
    const runnerGeo = applyWorldPlanarUVs(new THREE.PlaneGeometry(runnerW, WING_LEN - 1.2).rotateX(-Math.PI / 2), runnerWorldM, 0.42);
    const runner = new THREE.Mesh(runnerGeo, id === 4 ? getSurfaceMaterial("slate") : herringbone);
    runner.position.set(0, 0.006, WING_ZC + 0.3);
    runner.receiveShadow = true;
    g.add(runner);

    const innerCurbGeo = applyWorldBoxUVs(new THREE.BoxGeometry(0.14, 0.05, WING_LEN - 1.2), 1.45);
    const bedSoilGeo = applyWorldBoxUVs(new THREE.PlaneGeometry(2.3, WING_LEN - 0.8).rotateX(-Math.PI / 2), 1.35);
    const bedCurbGeo = applyWorldBoxUVs(new THREE.BoxGeometry(0.18, 0.15, WING_LEN - 0.8), 1.45);
    for (const s of [-1, 1]) {
      // Inner walkway stone curb (world-box UVs — zero stretching)
      const innerCurb = new THREE.Mesh(innerCurbGeo, dwarfMat);
      innerCurb.position.set(s * (runnerW / 2 + 0.07), 0.025, WING_ZC + 0.3);
      innerCurb.receiveShadow = true;
      // Outer sunken soil garden bed + raised stone garden curb along the dwarf wall
      const bedSoil = new THREE.Mesh(bedSoilGeo, soilMat);
      bedSoil.position.set(s * (WING_HALF - 1.25), 0.012, WING_ZC + 0.2);
      bedSoil.receiveShadow = true;
      const bedCurb = new THREE.Mesh(bedCurbGeo, dwarfMat);
      bedCurb.position.set(s * 2.42, 0.075, WING_ZC + 0.2);
      bedCurb.castShadow = bedCurb.receiveShadow = true;
      g.add(innerCurb, bedSoil, bedCurb);
    }

    const tint = wing.glassTint;
    const glass = id === 4 ? getGlassMaterial("#2d3380", 0.3) : getGlassMaterial(tint, 0.14);

    // Side walls: 0.85m carved limestone dwarf wall + stone coping + mullioned glass (world-box UVs)
    const glassH = WALL_H - DWARF_H;
    const glassMidY = DWARF_H + glassH / 2;
    const sideDwarfGeo = applyWorldBoxUVs(new THREE.BoxGeometry(0.32, DWARF_H, WING_LEN), 1.5);
    const sideCopingGeo = applyWorldBoxUVs(new THREE.BoxGeometry(0.42, 0.08, WING_LEN + 0.1), 1.5);
    for (const s of [-1, 1]) {
      const dwarf = new THREE.Mesh(sideDwarfGeo, dwarfMat);
      dwarf.position.set(s * WING_HALF, DWARF_H / 2, WING_ZC);
      dwarf.castShadow = dwarf.receiveShadow = true;
      const coping = new THREE.Mesh(sideCopingGeo, limestone);
      coping.position.set(s * WING_HALF, DWARF_H + 0.03, WING_ZC);
      coping.castShadow = coping.receiveShadow = true;
      g.add(dwarf, coping);

      const wall = new THREE.Mesh(new THREE.PlaneGeometry(WING_LEN, glassH), glass);
      wall.position.set(s * WING_HALF, glassMidY, WING_ZC);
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

    // Vaulted barrel glass roof
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(WING_HALF, WING_HALF, WING_LEN, 22, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2),
      glass
    );
    roof.position.set(0, WALL_H, WING_ZC);
    roof.renderOrder = 3;
    g.add(roof);

    // End wall: 0.85m dwarf wall + mullioned glass + Victorian brass rose window tracery
    const endDwarf = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(WING_HALF * 2 + 0.32, DWARF_H, 0.32), 1.5), dwarfMat);
    endDwarf.position.set(0, DWARF_H / 2, WING_Z1);
    endDwarf.castShadow = endDwarf.receiveShadow = true;
    const endCoping = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(WING_HALF * 2 + 0.44, 0.08, 0.44), 1.5), limestone);
    endCoping.position.set(0, DWARF_H + 0.03, WING_Z1);
    g.add(endDwarf, endCoping);

    const endGlass = new THREE.Mesh(new THREE.PlaneGeometry(WING_HALF * 2, glassH), glass);
    endGlass.position.set(0, glassMidY, WING_Z1);
    endGlass.renderOrder = 3;
    const lunette = new THREE.Mesh(new THREE.CircleGeometry(WING_HALF, 22, 0, Math.PI), glass);
    lunette.position.set(0, WALL_H, WING_Z1);
    lunette.renderOrder = 3;
    const endTransom = new THREE.Mesh(new THREE.BoxGeometry(WING_HALF * 2, 0.12, 0.14), iron);
    endTransom.position.set(0, WALL_H, WING_Z1 - 0.02);
    for (const mx of [-3.3, -1.65, 0, 1.65, 3.3]) {
      const em = new THREE.Mesh(new THREE.BoxGeometry(0.07, glassH, 0.09), iron);
      em.position.set(mx, glassMidY, WING_Z1 - 0.02);
      g.add(em);
    }
    const rose = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 32), brass);
    rose.position.set(0, WALL_H + 2.0, WING_Z1 - 0.05);
    const roseHub = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 6, 20), brass);
    roseHub.position.copy(rose.position);
    for (let sp = 0; sp < 8; sp += 1) {
      const sa = (sp / 8) * Math.PI;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.95, 6), brass);
      spoke.position.copy(rose.position);
      spoke.rotation.z = sa;
      g.add(spoke);
    }
    const condEnd = new THREE.Mesh(endGlass.geometry, this._condensationMat());
    condEnd.position.set(0, glassMidY, WING_Z1 - 0.04);
    condEnd.renderOrder = 4;
    g.add(endGlass, lunette, endTransom, rose, roseHub, condEnd);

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

  _benches(g, topMat, height, trimMat = null) {
    // Waist-high slatted teak/cedar potting benches with cross-braced cast-iron frames & lower slatted storage shelf
    const iron = getSurfaceMaterial("iron");
    const len = 21.4;
    const slatParts = [];
    for (let i = 0; i < 6; i += 1) {
      const dx = -0.68 + i * 0.272;
      slatParts.push(applyWorldBoxUVs(new THREE.BoxGeometry(0.22, 0.055, len).translate(dx, height - 0.028, 21), 1.8));
    }
    for (let i = 0; i < 4; i += 1) {
      const dx = -0.54 + i * 0.36;
      slatParts.push(applyWorldBoxUVs(new THREE.BoxGeometry(0.26, 0.04, len - 0.4).translate(dx, 0.28, 21), 1.8));
    }
    const benchWoodGeo = mergeGeometries(slatParts, false);
    slatParts.forEach((p) => p.dispose());

    const frameParts = [
      new THREE.CylinderGeometry(0.04, 0.048, height - 0.04, 8).translate(-0.74, (height - 0.04) / 2, 0),
      new THREE.CylinderGeometry(0.04, 0.048, height - 0.04, 8).translate(0.74, (height - 0.04) / 2, 0),
      new THREE.BoxGeometry(1.56, 0.06, 0.07).translate(0, height - 0.08, 0),
      new THREE.BoxGeometry(1.52, 0.05, 0.06).translate(0, 0.24, 0),
      new THREE.CylinderGeometry(0.018, 0.018, 1.54, 6).rotateZ(Math.PI / 2 + 0.32).translate(0, height * 0.54, 0),
      new THREE.CylinderGeometry(0.018, 0.018, 1.54, 6).rotateZ(Math.PI / 2 - 0.32).translate(0, height * 0.54, 0)
    ];
    const trestleGeo = mergeGeometries(frameParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    frameParts.forEach((p) => p.dispose());

    for (const s of [-1, 1]) {
      const wood = new THREE.Mesh(benchWoodGeo, topMat);
      wood.position.x = s * PLOT_LAT;
      wood.castShadow = wood.receiveShadow = true;
      g.add(wood);

      const trestles = new THREE.InstancedMesh(trestleGeo, iron, 8);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 8; i += 1) {
        m.makeTranslation(s * PLOT_LAT, 0, 10.8 + i * (20.4 / 7));
        trestles.setMatrixAt(i, m);
      }
      trestles.castShadow = true;
      g.add(trestles);

      if (trimMat) {
        const fascia = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(0.045, 0.11, len + 0.06), 1.6), trimMat);
        fascia.position.set(s * (PLOT_LAT - 0.82), height - 0.045, 21);
        g.add(fascia);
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

    // Warm meadow breeze particles: drifting white dandelion fluff & golden sunlit pollen
    const fluffN = 108;
    const fPos = new Float32Array(fluffN * 3);
    const fCol = new Float32Array(fluffN * 3);
    const fSeeds = [];
    let mSeed = 114;
    const mrng = () => ((mSeed = (Math.imul(mSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < fluffN; i += 1) {
      fSeeds.push({
        x: (mrng() - 0.5) * 8.6,
        y: 0.45 + mrng() * 3.4,
        z: 9.2 + mrng() * 23.5,
        p: mrng() * 6.28,
        spd: 0.35 + mrng() * 0.45
      });
      const isFluff = i % 3 === 0;
      const c = new THREE.Color(isFluff ? "#fffdf5" : "#ffe074");
      fCol[i * 3] = c.r;
      fCol[i * 3 + 1] = c.g;
      fCol[i * 3 + 2] = c.b;
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    fGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));
    const fluff = new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({
        map: getDotTexture(),
        size: 0.13,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    fluff.frustumCulled = false;
    g.add(fluff);
    this.addUpdater((dt, t) => {
      if (this.frame % 2 && this._wingDistance(1) > 20) return;
      const a = fGeo.attributes.position.array;
      for (let i = 0; i < fluffN; i += 1) {
        const s = fSeeds[i];
        s.z += dt * s.spd * (0.6 + this.wind * 0.4);
        if (s.z > 32.8) s.z = 9.2;
        a[i * 3] = s.x + Math.sin(t * 0.75 + s.p) * 0.55;
        a[i * 3 + 1] = s.y + Math.sin(t * 1.15 + s.p * 1.3) * 0.22;
        a[i * 3 + 2] = s.z;
      }
      fGeo.attributes.position.needsUpdate = true;
    });
  }

  _decorCloudforest(g) {
    this._buildingWing = 2;
    const stone = getSurfaceMaterial("stone");
    const slate = getSurfaceMaterial("slate");
    // Sculpted tiered mossy basalt rockery pedestals & clustered boulders (replaces plain grey box shelf)
    const slabGeo = new THREE.CylinderGeometry(0.68, 0.86, PLOT_BASE_Y[2], 7).translate(0, PLOT_BASE_Y[2] / 2, 0);
    const slabs = new THREE.InstancedMesh(slabGeo, stone, 12);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 12; i += 1) {
      const s = i < 6 ? -1 : 1;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.9);
      m.compose(new THREE.Vector3(s * PLOT_LAT, 0, PLOT_Z0 + (i % 6) * PLOT_DZ), q, new THREE.Vector3(1.05, 1, 0.96));
      slabs.setMatrixAt(i, m);
    }
    slabs.castShadow = slabs.receiveShadow = true;
    g.add(slabs);

    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.52, 0), stone, 44);
    let rSeed = 91;
    const rrng = () => ((rSeed = (Math.imul(rSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 44; i += 1) {
      const s = i % 2 ? 1 : -1;
      q.setFromEuler(new THREE.Euler(rrng() * 2, rrng() * 3, rrng() * 2));
      const k = 0.55 + rrng() * 0.78;
      const lat = 2.85 + rrng() * 1.75;
      m.compose(new THREE.Vector3(s * lat, 0.22 * k, 10.2 + (i / 44) * 22.2), q, new THREE.Vector3(k * 1.15, k * 0.72, k));
      rocks.setMatrixAt(i, m);
    }
    rocks.castShadow = rocks.receiveShadow = true;
    g.add(rocks);

    // Multi-tier cascading basalt rock waterfall & reflection pool at the end wall
    const c = makeCanvas(64, 256);
    const x = c.getContext("2d");
    x.fillStyle = "rgba(110,192,212,0.42)";
    x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 48; i += 1) {
      x.fillStyle = `rgba(235,252,255,${0.25 + rrng() * 0.5})`;
      x.fillRect(rrng() * 64, rrng() * 256, 1 + rrng() * 2.2, 22 + rrng() * 60);
    }
    this.waterTex = new THREE.CanvasTexture(c);
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(4, 1);
    this.waterTex.colorSpace = THREE.SRGBColorSpace;
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.1),
      new THREE.MeshStandardMaterial({ map: this.waterTex, transparent: true, roughness: 0.06, metalness: 0.22, emissive: 0x266575, emissiveIntensity: 0.28 })
    );
    wall.position.set(0, 1.88, WING_Z1 - 0.55);
    wall.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.55, 0.36), slate);
    back.position.set(0, 1.78, WING_Z1 - 0.34);
    back.castShadow = true;
    const basin = new THREE.Mesh(this._buildCurvedWallArcGeo(2.15, 2.52, 0, 0.48, 18, Math.PI / 2, Math.PI, 0.5), stone);
    basin.position.set(0, 0, WING_Z1 - 0.45);
    basin.castShadow = basin.receiveShadow = true;
    const wfWorld = this.wingPoint(2, 0, WING_Z1 - 0.45);
    if (!this.obstacles) this.obstacles = [];
    this.obstacles.push({ x: wfWorld.x, z: wfWorld.z, r: 2.56 + PLAYER_R });
    const wfPoolTex = getWaterCausticTexture().clone();
    wfPoolTex.needsUpdate = true;
    const wfPoolBump = getWaterRippleBumpTexture().clone();
    wfPoolBump.needsUpdate = true;
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(2.22, 18, 0, Math.PI).rotateX(-Math.PI / 2),
      new THREE.MeshPhysicalMaterial({
        map: wfPoolTex,
        bumpMap: wfPoolBump,
        bumpScale: 0.16,
        color: 0x3596a8,
        emissive: 0x185e6e,
        emissiveMap: wfPoolTex,
        emissiveIntensity: 0.38,
        roughness: 0.06,
        metalness: 0.2,
        clearcoat: 0.85,
        envMapIntensity: 1.7
      })
    );
    pool.position.set(0, 0.42, WING_Z1 - 0.45);
    g.add(back, wall, basin, pool);

    // Drifting low-lying floor-level Cloudforest condensation wisps
    const wispN = 72;
    const wPos = new Float32Array(wispN * 3);
    const wSeeds = [];
    for (let i = 0; i < wispN; i += 1) {
      wSeeds.push({
        x: (rrng() - 0.5) * 8.2,
        y: 0.1 + rrng() * 0.42,
        z: 9.5 + rrng() * 23,
        p: rrng() * 6.28,
        spd: 0.22 + rrng() * 0.25
      });
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.BufferAttribute(wPos, 3));
    const wisps = new THREE.Points(
      wGeo,
      new THREE.PointsMaterial({
        map: getDotTexture(),
        color: 0xd0f5ec,
        size: 0.92,
        transparent: true,
        opacity: 0.17,
        depthWrite: false
      })
    );
    wisps.frustumCulled = false;
    g.add(wisps);

    this.addUpdater((dt, t) => {
      this.waterTex.offset.y += dt * 0.65;
      wfPoolTex.offset.y -= dt * 0.16;
      wfPoolTex.offset.x = Math.sin(t * 0.4) * 0.1;
      wfPoolBump.offset.y -= dt * 0.22;
      if (this.frame % 2 && this._wingDistance(2) > 20) return;
      const a = wGeo.attributes.position.array;
      for (let i = 0; i < wispN; i += 1) {
        const s = wSeeds[i];
        a[i * 3] = s.x + Math.sin(t * s.spd + s.p) * 0.75;
        a[i * 3 + 1] = s.y + Math.sin(t * 0.6 + s.p) * 0.06;
        a[i * 3 + 2] = s.z + Math.cos(t * s.spd * 0.8 + s.p) * 0.65;
      }
      wGeo.attributes.position.needsUpdate = true;
    });

    const nozzles = [];
    for (let i = 0; i < 5; i += 1) nozzles.push(new THREE.Vector3((i % 2 ? 1 : -1) * 3.2, 3.35, 12 + i * 4.5));
    this._mistEmitter(g, nozzles);

    // Warm meadow breeze particles: drifting white dandelion fluff & golden sunlit pollen
    const fluffN = 108;
    const fPos = new Float32Array(fluffN * 3);
    const fCol = new Float32Array(fluffN * 3);
    const fSeeds = [];
    let mSeed = 114;
    const mrng = () => ((mSeed = (Math.imul(mSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < fluffN; i += 1) {
      fSeeds.push({
        x: (mrng() - 0.5) * 8.6,
        y: 0.45 + mrng() * 3.4,
        z: 9.2 + mrng() * 23.5,
        p: mrng() * 6.28,
        spd: 0.35 + mrng() * 0.45
      });
      const isFluff = i % 3 === 0;
      const c = new THREE.Color(isFluff ? "#fffdf5" : "#ffe074");
      fCol[i * 3] = c.r;
      fCol[i * 3 + 1] = c.g;
      fCol[i * 3 + 2] = c.b;
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    fGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));
    const fluff = new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({
        map: getDotTexture(),
        size: 0.13,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    fluff.frustumCulled = false;
    g.add(fluff);
    this.addUpdater((dt, t) => {
      if (this.frame % 2 && this._wingDistance(1) > 20) return;
      const a = fGeo.attributes.position.array;
      for (let i = 0; i < fluffN; i += 1) {
        const s = fSeeds[i];
        s.z += dt * s.spd * (0.6 + this.wind * 0.4);
        if (s.z > 32.8) s.z = 9.2;
        a[i * 3] = s.x + Math.sin(t * 0.75 + s.p) * 0.55;
        a[i * 3 + 1] = s.y + Math.sin(t * 1.15 + s.p * 1.3) * 0.22;
        a[i * 3 + 2] = s.z;
      }
      fGeo.attributes.position.needsUpdate = true;
    });
  }

  _decorLab(g) {
    this._buildingWing = 3;
    const brass = getSurfaceMaterial("brass");
    const marble = getSurfaceMaterial("marble");
    const H = PLOT_BASE_Y[3];

    // 12 Bespoke Brass & Honed-Marble Botanical Pedestal Tables (eliminates the brown truncated cones!)
    const brassParts = [
      new THREE.CylinderGeometry(0.36, 0.42, 0.07, 18).translate(0, 0.035, 0),
      new THREE.TorusGeometry(0.33, 0.02, 6, 22).rotateX(Math.PI / 2).translate(0, 0.24, 0),
      new THREE.TorusGeometry(0.47, 0.022, 6, 26).rotateX(Math.PI / 2).translate(0, H - 0.04, 0),
      new THREE.TorusGeometry(0.45, 0.012, 5, 26).rotateX(Math.PI / 2).translate(0, H + 0.025, 0)
    ];
    for (let l = 0; l < 4; l += 1) {
      const a = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const lx = Math.cos(a) * 0.31;
      const lz = Math.sin(a) * 0.31;
      brassParts.push(new THREE.CylinderGeometry(0.026, 0.036, H - 0.1, 8).translate(lx, (H - 0.04) / 2, lz));
      brassParts.push(new THREE.SphereGeometry(0.042, 8, 6).translate(lx, H - 0.12, lz));
    }
    const tableBrassGeo = mergeGeometries(brassParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    brassParts.forEach((p) => p.dispose());
    const tableTopGeo = new THREE.CylinderGeometry(0.46, 0.48, 0.07, 24).translate(0, H - 0.035, 0);

    const brassInst = new THREE.InstancedMesh(tableBrassGeo, brass, 12);
    const topInst = new THREE.InstancedMesh(tableTopGeo, marble, 12);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 12; i += 1) {
      const s = i < 6 ? -1 : 1;
      m.makeTranslation(s * PLOT_LAT, 0, PLOT_Z0 + (i % 6) * PLOT_DZ);
      brassInst.setMatrixAt(i, m);
      topInst.setMatrixAt(i, m);
    }
    brassInst.castShadow = topInst.castShadow = topInst.receiveShadow = true;
    g.add(brassInst, topInst);

    // Faceted hexagonal quartz prisms mounted inside brass gimbal rings + dancing rainbow caustic light patches + sparkle motes
    const prismGeo = buildCrystalClusterGeo(19, 1, 1.35);
    const prismMat = getCrystalMaterial("quartz");
    const rc = makeCanvas(128, 128);
    const rx = rc.getContext("2d");
    const rg = rx.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, "rgba(255,255,255,0.35)");
    rg.addColorStop(0.24, "rgba(120,210,255,0.42)");
    rg.addColorStop(0.46, "rgba(130,255,190,0.34)");
    rg.addColorStop(0.68, "rgba(255,220,120,0.36)");
    rg.addColorStop(0.86, "rgba(245,140,225,0.3)");
    rg.addColorStop(1, "rgba(180,120,255,0)");
    rx.fillStyle = rg;
    rx.fillRect(0, 0, 128, 128);
    const rainbowTex = new THREE.CanvasTexture(rc);
    rainbowTex.colorSpace = THREE.SRGBColorSpace;
    const causticMat = new THREE.MeshBasicMaterial({
      map: rainbowTex,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const causticPlaneGeo = new THREE.PlaneGeometry(1.75, 0.95).rotateX(-Math.PI / 2);
    const causticPatches = [];

    this.prisms = [];
    for (let i = 0; i < 4; i += 1) {
      const z = 13.5 + i * 5.2;
      const mount = new THREE.Group();
      mount.position.set(0, 5.75, z);
      const prism = new THREE.Mesh(prismGeo, prismMat);
      prism.position.y = -0.26;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.016, 6, 24), brass);
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 22).rotateY(Math.PI / 2), brass);
      const topPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.18, 6), brass);
      topPin.position.y = 0.28;
      const botPin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.18, 6), brass);
      botPin.position.y = -0.28;
      mount.add(prism, ring, innerRing, topPin, botPin);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 2.32, 5), brass);
      chain.position.set(0, 7.26, z);
      g.add(mount, chain);
      this.prisms.push({ prism: mount, ring, innerRing, baseY: 5.75, phase: i * 1.4 });

      // Refracted rainbow caustic patches cast onto the brass/marble tables and floor
      for (const s of [-1, 0, 1]) {
        const patch = new THREE.Mesh(causticPlaneGeo, causticMat);
        const py = s === 0 ? 0.014 : H + 0.008;
        const px = s === 0 ? 0 : s * PLOT_LAT;
        patch.position.set(px, py, z);
        if (s !== 0) patch.scale.setScalar(0.54);
        g.add(patch);
        causticPatches.push({ mesh: patch, ox: px, oz: z, s, phase: i * 1.7 + s });
      }
    }

    // Floating iridescent sparkle motes in Exotic Hybrid Lab
    const spN = 96;
    const spPos = new Float32Array(spN * 3);
    const spCol = new Float32Array(spN * 3);
    const spSeeds = [];
    let lSeed = 505;
    const lrng = () => ((lSeed = (Math.imul(lSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < spN; i += 1) {
      spSeeds.push({ x: (lrng() - 0.5) * 8.4, y: 0.6 + lrng() * 4.4, z: 9.5 + lrng() * 23, p: lrng() * 6.28 });
      const c = new THREE.Color().setHSL(0.72 + (i % 5) * 0.08, 0.85, 0.76);
      spCol[i * 3] = c.r;
      spCol[i * 3 + 1] = c.g;
      spCol[i * 3 + 2] = c.b;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
    spGeo.setAttribute("color", new THREE.BufferAttribute(spCol, 3));
    const sparkles = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({ map: getDotTexture(), size: 0.12, vertexColors: true, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    sparkles.frustumCulled = false;
    g.add(sparkles);

    this.addUpdater((dt, t) => {
      for (const p of this.prisms) {
        p.prism.rotation.y += dt * 0.48;
        p.prism.position.y = p.baseY + Math.sin(t * 1.45 + p.phase) * 0.085;
        p.ring.rotation.y -= dt * 0.32;
        p.innerRing.rotation.x += dt * 0.4;
      }
      if (this.frame % 2 && this._wingDistance(3) > 20) return;
      causticMat.opacity = 0.24 + Math.sin(t * 1.8) * 0.08;
      for (const cp of causticPatches) {
        const rad = cp.s === 0 ? 0.55 : 0.14;
        cp.mesh.position.x = cp.ox + Math.cos(t * 0.65 + cp.phase) * rad;
        cp.mesh.position.z = cp.oz + Math.sin(t * 0.52 + cp.phase) * rad;
        cp.mesh.rotation.y = t * 0.28 + cp.phase;
      }
      const a = spGeo.attributes.position.array;
      for (let i = 0; i < spN; i += 1) {
        const s = spSeeds[i];
        a[i * 3] = s.x + Math.sin(t * 0.6 + s.p) * 0.32;
        a[i * 3 + 1] = s.y + Math.sin(t * 1.1 + s.p) * 0.26;
        a[i * 3 + 2] = s.z + Math.cos(t * 0.55 + s.p) * 0.32;
      }
      spGeo.attributes.position.needsUpdate = true;
    });
  }

  _decorNight(g) {
    this._buildingWing = 4;
    const slate = getSurfaceMaterial("slate");
    const brass = getSurfaceMaterial("brass");
    const H = PLOT_BASE_Y[4];

    // Carved hexagonal starlight-slate & brass crystal planter pedestals
    const colParts = [
      new THREE.CylinderGeometry(0.52, 0.58, 0.09, 6).translate(0, 0.045, 0),
      new THREE.CylinderGeometry(0.42, 0.46, H - 0.16, 6).translate(0, H / 2, 0),
      new THREE.CylinderGeometry(0.5, 0.46, 0.08, 6).translate(0, H - 0.04, 0)
    ];
    const slatePedGeo = mergeGeometries(colParts, false);
    colParts.forEach((p) => p.dispose());
    const collarGeo = new THREE.TorusGeometry(0.48, 0.018, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6).translate(0, H - 0.01, 0);

    const plinths = new THREE.InstancedMesh(slatePedGeo, slate, 12);
    const collars = new THREE.InstancedMesh(collarGeo, brass, 12);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 12; i += 1) {
      const s = i < 6 ? -1 : 1;
      m.makeTranslation(s * PLOT_LAT, 0, PLOT_Z0 + (i % 6) * PLOT_DZ);
      plinths.setMatrixAt(i, m);
      collars.setMatrixAt(i, m);
    }
    plinths.castShadow = plinths.receiveShadow = true;
    g.add(plinths, collars);

    // Shaded multi-faceted hexagonal crystal clusters (aqua, amethyst & citrine — zero flat white diamonds!)
    const clusterAqua = new THREE.InstancedMesh(buildCrystalClusterGeo(101, 4, 1.25), getCrystalMaterial("aqua"), 12);
    const clusterAmethyst = new THREE.InstancedMesh(buildCrystalClusterGeo(202, 4, 1.2), getCrystalMaterial("amethyst"), 10);
    const clusterCitrine = new THREE.InstancedMesh(buildCrystalClusterGeo(303, 3, 1.05), getCrystalMaterial("citrine"), 8);
    const q = new THREE.Quaternion();
    let cSeed = 313;
    const crng = () => ((cSeed = (Math.imul(cSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const placeClusters = (inst, total, offset) => {
      for (let i = 0; i < total; i += 1) {
        const s = (i + offset) % 2 ? 1 : -1;
        q.setFromEuler(new THREE.Euler((crng() - 0.5) * 0.2, crng() * Math.PI * 2, (crng() - 0.5) * 0.2));
        const k = 0.78 + crng() * 0.55;
        m.compose(
          new THREE.Vector3(s * (4.22 + (crng() - 0.5) * 0.45), 0.02, 10.2 + ((i + offset * 0.35) / total) * 21.8),
          q,
          new THREE.Vector3(k, k, k)
        );
        inst.setMatrixAt(i, m);
      }
      inst.castShadow = true;
      g.add(inst);
    };
    placeClusters(clusterAqua, 12, 0);
    placeClusters(clusterAmethyst, 10, 1);
    placeClusters(clusterCitrine, 8, 2);

    this.nightLights = [];
    const haloMat = new THREE.SpriteMaterial({ map: getDotTexture(), color: 0x7cf7ff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const z of [15, 26]) {
      const pl = new THREE.PointLight(0x7cf7ff, 5, 11, 2);
      pl.position.set(0, 3.2, z);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.0, 2.0, 1);
      halo.position.copy(pl.position);
      g.add(pl, halo);
      this.nightLights.push(pl);
    }

    const n = 160;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const seeds = [];
    for (let i = 0; i < n; i += 1) {
      seeds.push({ x: (crng() - 0.5) * 9, y: 0.3 + crng() * 5, z: 9 + crng() * 24, p: crng() * 6.28 });
      const c = new THREE.Color().setHSL(0.5 + crng() * 0.28, 0.9, 0.65);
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

    // 44 Glowing cyan & violet bioluminescent fireflies orbiting Night Dome planters
    const ffN = 44;
    const ffPos = new Float32Array(ffN * 3);
    const ffCol = new Float32Array(ffN * 3);
    const ffSeeds = [];
    for (let i = 0; i < ffN; i += 1) {
      const s = i % 2 ? 1 : -1;
      ffSeeds.push({
        cx: s * (PLOT_LAT + (crng() - 0.5) * 1.2),
        cy: 0.75 + crng() * 1.4,
        cz: 10.5 + crng() * 21.5,
        r: 0.45 + crng() * 0.85,
        spd: 0.7 + crng() * 0.8,
        p: crng() * 6.28
      });
      const c = new THREE.Color(i % 3 === 0 ? "#c084fc" : "#5ef2ff");
      ffCol[i * 3] = c.r;
      ffCol[i * 3 + 1] = c.g;
      ffCol[i * 3 + 2] = c.b;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
    ffGeo.setAttribute("color", new THREE.BufferAttribute(ffCol, 3));
    const fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ map: getDotTexture(), size: 0.22, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    fireflies.frustumCulled = false;
    g.add(fireflies);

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
      const fa = ffGeo.attributes.position.array;
      for (let i = 0; i < ffN; i += 1) {
        const f = ffSeeds[i];
        const ang = t * f.spd + f.p;
        fa[i * 3] = f.cx + Math.cos(ang) * f.r;
        fa[i * 3 + 1] = f.cy + Math.sin(ang * 2.1) * 0.24;
        fa[i * 3 + 2] = f.cz + Math.sin(ang) * Math.cos(ang * 0.5) * f.r;
      }
      ffGeo.attributes.position.needsUpdate = true;
      fireflies.material.opacity = 0.72 + Math.sin(t * 3.1) * 0.24;
    });
  }

  _buildStructureInstances() {
    // Authentic Victorian cast-iron conservatory trusses, fluted columns, scrolled spandrel brackets & ridge cresting
    const iron = getSurfaceMaterial("iron");
    const brass = getSurfaceMaterial("brass");
    const arches = 9;

    // 1. Vaulted double-chord Victorian iron roof truss (outer arch + inner chord + radial web struts)
    const trussParts = [
      new THREE.TorusGeometry(WING_HALF, 0.075, 6, 26, Math.PI),
      new THREE.TorusGeometry(WING_HALF - 0.34, 0.045, 5, 24, Math.PI)
    ];
    for (let wIdx = 1; wIdx < 11; wIdx += 1) {
      const a = (wIdx / 11) * Math.PI;
      const rMid = WING_HALF - 0.17;
      const strut = new THREE.CylinderGeometry(0.02, 0.02, 0.34, 5);
      strut.rotateZ(a - Math.PI / 2);
      strut.translate(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
      trussParts.push(strut);
    }
    const trussGeo = mergeGeometries(trussParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    trussParts.forEach((p) => p.dispose());

    // 2. Fluted Victorian cast-iron column above the 0.85m dwarf wall + moulded base & capital
    const colH = WALL_H - DWARF_H;
    const postParts = [
      new THREE.BoxGeometry(0.26, 0.12, 0.26).translate(0, DWARF_H + 0.06, 0),
      new THREE.CylinderGeometry(0.085, 0.105, colH - 0.2, 10).translate(0, DWARF_H + colH / 2, 0),
      new THREE.CylinderGeometry(0.16, 0.095, 0.16, 10).translate(0, WALL_H - 0.06, 0)
    ];
    const postGeo = mergeGeometries(postParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    postParts.forEach((p) => p.dispose());

    // 3. Ornate scrolled wrought-iron corner spandrel bracket (curved brace + C-scroll + filigree eyelet)
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.78, 0),
      new THREE.Vector3(0.14, -0.45, 0),
      new THREE.Vector3(0.42, -0.14, 0),
      new THREE.Vector3(0.76, -0.02, 0)
    ]);
    const bracketParts = [
      new THREE.TubeGeometry(scrollCurve, 12, 0.026, 6, false),
      new THREE.TorusGeometry(0.16, 0.018, 5, 16).translate(0.24, -0.26, 0),
      new THREE.TorusGeometry(0.085, 0.014, 5, 12).translate(0.52, -0.11, 0)
    ];
    const bracketGeo = mergeGeometries(bracketParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    bracketParts.forEach((p) => p.dispose());

    // 4. Slender intermediate vertical glazing mullions + longitudinal roof purlins + ridge cresting
    const mullionGeo = new THREE.CylinderGeometry(0.026, 0.026, colH, 6).translate(0, DWARF_H + colH / 2, 0);
    const purlinGeo = new THREE.CylinderGeometry(0.032, 0.032, WING_LEN, 6).rotateX(Math.PI / 2);

    const crestParts = [new THREE.BoxGeometry(0.04, 0.07, WING_LEN).translate(0, 0.035, 0)];
    for (let f = 0; f < 26; f += 1) {
      const fz = -WING_LEN / 2 + 0.5 + f * (WING_LEN / 26);
      crestParts.push(new THREE.TorusGeometry(0.14, 0.016, 5, 12, Math.PI).rotateY(Math.PI / 2).translate(0, 0.07, fz));
      crestParts.push(new THREE.ConeGeometry(0.035, 0.16, 6).translate(0, 0.28, fz));
    }
    const crestGeo = mergeGeometries(crestParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    crestParts.forEach((p) => p.dispose());

    const archMesh = new THREE.InstancedMesh(trussGeo, iron, arches * 4);
    const postMesh = new THREE.InstancedMesh(postGeo, iron, arches * 8);
    const bracketMesh = new THREE.InstancedMesh(bracketGeo, iron, arches * 8);
    const mullionMesh = new THREE.InstancedMesh(mullionGeo, iron, (arches - 1) * 2 * 2 * 4);
    const purlinMesh = new THREE.InstancedMesh(purlinGeo, iron, 7 * 4);
    const crestMesh = new THREE.InstancedMesh(crestGeo, brass, 4);

    const local = new THREE.Matrix4();
    const wm = new THREE.Matrix4();
    let ai = 0;
    let pi = 0;
    let bi = 0;
    let mi = 0;
    let ui = 0;
    const bayStep = (WING_LEN - 1) / (arches - 1);

    for (const id of [1, 2, 3, 4]) {
      wm.makeRotationY(WING_YAW[id]);
      local.makeTranslation(0, WALL_H + WING_HALF, WING_ZC);
      crestMesh.setMatrixAt(id - 1, wm.clone().multiply(local));

      for (let k = 0; k < arches; k += 1) {
        const z = WING_Z0 + 0.6 + k * bayStep;
        local.makeTranslation(0, WALL_H, z);
        archMesh.setMatrixAt(ai, wm.clone().multiply(local));
        ai += 1;
        for (const s of [-1, 1]) {
          local.makeTranslation(s * WING_HALF, 0, z);
          postMesh.setMatrixAt(pi, wm.clone().multiply(local));
          pi += 1;
          // Scrolled spandrel bracket facing inward from the column capital to the truss haunch
          local.makeScale(-s, 1, 1);
          local.setPosition(s * (WING_HALF - 0.08), WALL_H + 0.02, z);
          bracketMesh.setMatrixAt(bi, wm.clone().multiply(local));
          bi += 1;
          if (k < arches - 1) {
            for (const sub of [0.33, 0.67]) {
              local.makeTranslation(s * WING_HALF, 0, z + bayStep * sub);
              mullionMesh.setMatrixAt(mi, wm.clone().multiply(local));
              mi += 1;
            }
          }
        }
      }
      for (let j = 0; j < 7; j += 1) {
        const a = ((j + 1) / 8) * Math.PI;
        local.makeTranslation(Math.cos(a) * WING_HALF, WALL_H + Math.sin(a) * WING_HALF, WING_ZC);
        purlinMesh.setMatrixAt(ui, wm.clone().multiply(local));
        ui += 1;
      }
    }
    archMesh.castShadow = postMesh.castShadow = bracketMesh.castShadow = purlinMesh.castShadow = true;

    // Vaulted double-rib Rotunda dome arches (NO floating torus rings!)
    const domeRibParts = [
      new THREE.TorusGeometry(ROTUNDA_R, 0.085, 6, 22, Math.PI / 2),
      new THREE.TorusGeometry(ROTUNDA_R - 0.3, 0.045, 5, 20, Math.PI / 2)
    ];
    const ribGeo = mergeGeometries(domeRibParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    domeRibParts.forEach((p) => p.dispose());
    const ribs = new THREE.InstancedMesh(ribGeo, iron, 16);
    for (let k = 0; k < 16; k += 1) {
      local.makeRotationY((k / 16) * Math.PI * 2);
      local.setPosition(0, 4.15, 0);
      ribs.setMatrixAt(k, local);
    }
    ribs.castShadow = true;

    this.scene.add(archMesh, postMesh, bracketMesh, mullionMesh, purlinMesh, crestMesh, ribs);
  }

  _buildAmbientGreenery() {
    // Lush conservatory greenery & hanging brass fern baskets using shared InstancedMesh batches
    const amb = getAmbientFoliageAssets();
    const brass = getSurfaceMaterial("brass");
    const terracotta = getSurfaceMaterial("terracotta");
    const stone = getSurfaceMaterial("stone");

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sV = new THREE.Vector3();
    let seed = 777;
    const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

    // 1. 24 Hanging Brass Fern Baskets suspended on vertical iron chains from the vaulted wing trusses
    const basketSpots = [];
    for (const id of [1, 2, 3, 4]) {
      for (const along of [13.2, 20.8, 28.4]) {
        for (const s of [-1, 1]) {
          const lat = s * 2.15;
          // Roof truss inner chord height at x = lat: WALL_H + sqrt((WING_HALF-0.34)^2 - lat^2) - 1.35 chain length
          const trussY = WALL_H + Math.sqrt(Math.max(1, (WING_HALF - 0.34) ** 2 - lat * lat));
          const wp = this.wingPoint(id, lat, along, trussY - 1.35);
          basketSpots.push({ pos: wp, phase: rng() * 6.28, yaw: rng() * 6.28 });
        }
      }
    }
    const basketMetals = new THREE.InstancedMesh(amb.basketMetalGeo, brass, basketSpots.length);
    const basketLeaves = new THREE.InstancedMesh(amb.basketLeafGeo, amb.leafMat, basketSpots.length);
    basketMetals.castShadow = basketLeaves.castShadow = true;
    const updateBaskets = (t) => {
      basketSpots.forEach((b, i) => {
        const sway = Math.sin(t * 1.05 + b.phase) * 0.045 * this.wind;
        q.setFromEuler(new THREE.Euler(sway * 0.6, b.yaw, sway));
        m.compose(b.pos, q, sV.set(1, 1, 1));
        basketMetals.setMatrixAt(i, m);
        basketLeaves.setMatrixAt(i, m);
      });
      basketMetals.instanceMatrix.needsUpdate = true;
      basketLeaves.instanceMatrix.needsUpdate = true;
    };
    updateBaskets(0);
    this.scene.add(basketMetals, basketLeaves);
    this.addUpdater((_dt, t) => {
      if (this.frame % 2 === 0) updateBaskets(t);
    });

    // 2. 48 Cascading Ceiling Ivy Vines trailing from roof eaves & truss haunches
    const ivySpots = [];
    for (const id of [1, 2, 3, 4]) {
      for (let k = 0; k < 6; k += 1) {
        const along = 10.5 + k * 3.9;
        for (const s of [-1, 1]) {
          const wp = this.wingPoint(id, s * 4.45, along, WALL_H + 1.05);
          ivySpots.push({ pos: wp, yaw: rng() * 6.28, sc: 0.85 + rng() * 0.4 });
        }
      }
    }
    const ivies = new THREE.InstancedMesh(amb.ivyGeo, amb.leafMat, ivySpots.length);
    ivySpots.forEach((iv, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), iv.yaw);
      m.compose(iv.pos, q, sV.set(iv.sc, iv.sc, iv.sc));
      ivies.setMatrixAt(i, m);
    });
    this.scene.add(ivies);

    // 3. Lush Layered Understory (Boston Ferns, Broadleaf Hostas, Velvety Moss Cushions, River Pebbles & Ringed Palms)
    const fernSpots = [];
    const hostaSpots = [];
    const mossSpots = [];
    const pebbleSpots = [];
    const palmSpots = [];
    for (const id of [1, 2, 3, 4]) {
      for (let k = 0; k < 10; k += 1) {
        for (const s of [-1, 1]) {
          const along = 9.8 + k * 2.4 + (rng() - 0.5) * 0.55;
          const lat = s * (4.12 + (rng() - 0.5) * 0.58);
          fernSpots.push({ pos: this.wingPoint(id, lat, along, 0.02), yaw: rng() * 6.28, sc: 0.74 + rng() * 0.42 });
          const hLat = s * (2.95 + (rng() - 0.5) * 0.72);
          const hAlong = 10.4 + k * 2.35 + (rng() - 0.5) * 0.65;
          hostaSpots.push({ pos: this.wingPoint(id, hLat, hAlong, 0.02), yaw: rng() * 6.28, sc: 0.78 + rng() * 0.44 });
          if (k % 2 === 0) {
            mossSpots.push({ pos: this.wingPoint(id, s * (3.4 + (rng() - 0.5) * 1.3), along + 0.5, 0.01), yaw: rng() * 6.28, sc: 0.8 + rng() * 0.65 });
            pebbleSpots.push({ pos: this.wingPoint(id, s * (2.68 + rng() * 0.45), along - 0.4, 0.012), yaw: rng() * 6.28, sc: 0.85 + rng() * 0.5 });
          }
        }
      }
      for (const [lat, along] of [[-4.15, 9.4], [4.15, 9.4], [-4.1, 32.3], [4.1, 32.3]]) {
        palmSpots.push({ pos: this.wingPoint(id, lat, along, 0.02), yaw: rng() * 6.28, h: 1.55 + rng() * 0.55, sc: 0.82 + rng() * 0.22 });
      }
    }
    for (let k = 0; k < 4; k += 1) {
      const a = (k + 0.5) * (Math.PI / 2) + 0.28;
      palmSpots.push({ pos: new THREE.Vector3(Math.sin(a) * 7.85, 0.02, Math.cos(a) * 7.85), yaw: -a, h: 1.85, sc: 0.92 });
    }
    const ferns = new THREE.InstancedMesh(amb.fernGeo, amb.leafMat, fernSpots.length);
    fernSpots.forEach((f, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw);
      m.compose(f.pos, q, sV.set(f.sc, f.sc, f.sc));
      ferns.setMatrixAt(i, m);
    });
    const hostas = new THREE.InstancedMesh(amb.hostaGeo, amb.leafMat, hostaSpots.length);
    hostaSpots.forEach((h, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.yaw);
      m.compose(h.pos, q, sV.set(h.sc, h.sc, h.sc));
      hostas.setMatrixAt(i, m);
    });
    const mossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    const mosses = new THREE.InstancedMesh(amb.mossCushionGeo, mossMat, mossSpots.length);
    mossSpots.forEach((ms, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ms.yaw);
      m.compose(ms.pos, q, sV.set(ms.sc * 1.2, ms.sc * 0.75, ms.sc));
      mosses.setMatrixAt(i, m);
    });
    const pebMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.04 });
    const pebbles = new THREE.InstancedMesh(amb.pebbleClusterGeo, pebMat, pebbleSpots.length);
    pebbleSpots.forEach((pb, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pb.yaw);
      m.compose(pb.pos, q, sV.set(pb.sc, pb.sc, pb.sc));
      pebbles.setMatrixAt(i, m);
    });
    const inPalmTrunks = new THREE.InstancedMesh(amb.palmTrunkGeo, amb.barkMat, palmSpots.length);
    const palms = new THREE.InstancedMesh(amb.palmGeo, amb.leafMat, palmSpots.length);
    palmSpots.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
      m.compose(p.pos, q, sV.set(0.68, p.h, 0.68));
      inPalmTrunks.setMatrixAt(i, m);
      const topOff = new THREE.Vector3(0.04, p.h - 0.08, 0.02).applyQuaternion(q);
      m.compose(new THREE.Vector3(p.pos.x + topOff.x, p.pos.y + topOff.y, p.pos.z + topOff.z), q, sV.set(p.sc, p.sc, p.sc));
      palms.setMatrixAt(i, m);
    });
    ferns.castShadow = hostas.castShadow = inPalmTrunks.castShadow = palms.castShadow = true;
    mosses.receiveShadow = pebbles.receiveShadow = true;
    this.scene.add(ferns, hostas, mosses, pebbles, inPalmTrunks, palms);

    // Gentle multi-frequency wind-wave sway across ambient conservatory ferns & palm crowns
    this.addUpdater((_dt, t) => {
      if (this.frame % 3 !== 0) return;
      const wAmp = 0.03 * this.wind;
      for (let i = 0; i < fernSpots.length; i += 1) {
        const f = fernSpots[i];
        const sw = Math.sin(t * 1.45 + i * 0.55) * wAmp;
        q.setFromEuler(new THREE.Euler(sw * 0.7, f.yaw, sw));
        m.compose(f.pos, q, sV.set(f.sc, f.sc, f.sc));
        ferns.setMatrixAt(i, m);
      }
      for (let i = 0; i < palmSpots.length; i += 1) {
        const p = palmSpots[i];
        const sw = Math.sin(t * 1.1 + i * 0.8) * wAmp * 0.9;
        q.setFromEuler(new THREE.Euler(sw * 0.6, p.yaw, sw));
        const topOff = new THREE.Vector3(0.04, p.h - 0.08, 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
        m.compose(new THREE.Vector3(p.pos.x + topOff.x, p.pos.y + topOff.y, p.pos.z + topOff.z), q, sV.set(p.sc, p.sc, p.sc));
        palms.setMatrixAt(i, m);
      }
      ferns.instanceMatrix.needsUpdate = true;
      palms.instanceMatrix.needsUpdate = true;
    });

    // 4. Stacked Spare Terracotta Pots under Wing 1 benches, Mossy Garden Stones & Flickering Wrought-Iron Walkway Lanterns
    const sparePots = new THREE.InstancedMesh(amb.potGeo, terracotta, 24);
    for (let i = 0; i < 24; i += 1) {
      const s = i % 2 ? 1 : -1;
      const along = 11.6 + Math.floor(i / 2) * 1.75 + (rng() - 0.5) * 0.3;
      const wp = this.wingPoint(1, s * (PLOT_LAT + (rng() - 0.5) * 0.35), along, i % 3 === 0 ? 0.3 : 0.02);
      q.setFromEuler(new THREE.Euler(i % 5 === 0 ? Math.PI / 2 : 0, rng() * 6.28, 0));
      const sc = 0.58 + rng() * 0.26;
      m.compose(wp, q, sV.set(sc, sc, sc));
      sparePots.setMatrixAt(i, m);
    }
    const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.24, 0), stone, 32);
    for (let i = 0; i < 32; i += 1) {
      const id = (i % 4) + 1;
      const s = i % 2 ? 1 : -1;
      const wp = this.wingPoint(id, s * (3.9 + rng() * 0.7), 10.5 + rng() * 22, 0.08);
      q.setFromEuler(new THREE.Euler(rng() * 2, rng() * 3, rng() * 2));
      const sc = 0.6 + rng() * 0.85;
      m.compose(wp, q, sV.set(sc * 1.2, sc * 0.65, sc));
      stones.setMatrixAt(i, m);
    }
    sparePots.castShadow = stones.castShadow = stones.receiveShadow = true;
    this.scene.add(sparePots, stones);

    // 5. 20 Wrought-Iron Glasshouse Walkway Lanterns with Subtle Warm Candle/Filament Flicker
    const iron = getSurfaceMaterial("iron");
    const lanternFrameParts = [
      new THREE.CylinderGeometry(0.036, 0.068, 1.55, 8).translate(0, 0.775, 0),
      new THREE.CylinderGeometry(0.11, 0.085, 0.06, 8).translate(0, 1.56, 0),
      new THREE.ConeGeometry(0.16, 0.14, 6).translate(0, 1.9, 0),
      new THREE.SphereGeometry(0.028, 8, 6).translate(0, 1.99, 0)
    ];
    for (let b = 0; b < 4; b += 1) {
      const ba = (b / 4) * Math.PI * 2;
      lanternFrameParts.push(new THREE.CylinderGeometry(0.008, 0.008, 0.27, 5).translate(Math.cos(ba) * 0.1, 1.71, Math.sin(ba) * 0.1));
    }
    const lanternFrameGeo = mergeGeometries(lanternFrameParts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    lanternFrameParts.forEach((p) => p.dispose());
    const lanternGlobeGeo = new THREE.CylinderGeometry(0.085, 0.072, 0.23, 8).translate(0, 1.71, 0);

    const lanternSpots = [];
    for (let k = 0; k < 4; k += 1) {
      const a = (k + 0.5) * (Math.PI / 2) - 0.34;
      lanternSpots.push(new THREE.Vector3(Math.sin(a) * 4.9, 0, Math.cos(a) * 4.9));
    }
    for (const id of [1, 2, 3, 4]) {
      for (const [lat, along] of [[-2.42, 11.2], [2.42, 18.8], [-2.42, 26.2], [2.42, 31.6]]) {
        lanternSpots.push(this.wingPoint(id, lat, along, 0.12));
      }
    }
    const lanternFrames = new THREE.InstancedMesh(lanternFrameGeo, iron, lanternSpots.length);
    const lanternMatA = new THREE.MeshStandardMaterial({ color: 0xffe7b3, emissive: 0xffb347, emissiveIntensity: 1.65, roughness: 0.22 });
    const lanternMatB = new THREE.MeshStandardMaterial({ color: 0xffe7b3, emissive: 0xffa938, emissiveIntensity: 1.65, roughness: 0.22 });
    const halfL = Math.ceil(lanternSpots.length / 2);
    const lanternGlobesA = new THREE.InstancedMesh(lanternGlobeGeo, lanternMatA, halfL);
    const lanternGlobesB = new THREE.InstancedMesh(lanternGlobeGeo, lanternMatB, lanternSpots.length - halfL);
    lanternSpots.forEach((lp, i) => {
      q.set(0, 0, 0, 1);
      m.compose(lp, q, sV.set(1, 1, 1));
      lanternFrames.setMatrixAt(i, m);
      if (i % 2 === 0) lanternGlobesA.setMatrixAt(Math.floor(i / 2), m);
      else lanternGlobesB.setMatrixAt(Math.floor(i / 2), m);
    });
    lanternFrames.castShadow = true;
    this.scene.add(lanternFrames, lanternGlobesA, lanternGlobesB);
    this.addUpdater((_dt, t) => {
      // Organic warm candle/filament flicker across alternating lantern banks (catches soft selective bloom)
      lanternMatA.emissiveIntensity = 1.56 + Math.sin(t * 7.3) * 0.12 + Math.sin(t * 17.1) * 0.06;
      lanternMatB.emissiveIntensity = 1.56 + Math.cos(t * 6.4 + 1.2) * 0.13 + Math.sin(t * 14.7 + 0.6) * 0.06;
    });
  }

  /* ---------------- Soft Fresnel light shafts + sunlit dust motes + rain ---------------- */

  _buildShafts() {
    // Tapered open-ended volumetric light cylinder with Fresnel edge dissolve & soft height fade (ZERO hard floor edges!)
    const geo = new THREE.CylinderGeometry(0.68, 1.45, 9.5, 20, 1, true).translate(0, 5.4, 0);
    this.shaftUniforms = {
      uColor: { value: new THREE.Color(0xfff1c8) },
      uOpacity: { value: 0.11 },
      uTime: { value: 0 }
    };
    this.shaftMat = new THREE.ShaderMaterial({
      uniforms: this.shaftUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(abs(dot(normalize(vNormalW), viewDir)), 2.25);
          float vFade = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.66, vUv.y);
          float rays = 0.82 + 0.18 * sin(vUv.x * 25.1327 + uTime * 0.35);
          float camFade = smoothstep(1.2, 4.2, length(cameraPosition - vWorldPos));
          float alpha = uOpacity * fresnel * vFade * rays * camFade;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });
    this.shafts = [];
    const spots = [new THREE.Vector3(2.1, 0, 1.4), new THREE.Vector3(-2.3, 0, -1.7)];
    for (const id of [1, 2, 3]) {
      const b = wingBasis(id);
      for (const along of [14.5, 22, 29.5]) {
        const lat = (along > 20 ? 1 : -1) * 0.55;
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

    // Gentle floating sunlit golden dust motes inside the conservatory
    const moteN = 140;
    const mPos = new Float32Array(moteN * 3);
    const mSeeds = [];
    for (let i = 0; i < moteN; i += 1) {
      const inRotunda = i < 36;
      const wId = 1 + (i % 3);
      const bp = inRotunda
        ? new THREE.Vector3((Math.random() - 0.5) * 11, 1.1 + Math.random() * 5.2, (Math.random() - 0.5) * 11)
        : this.wingPoint(wId, (Math.random() - 0.5) * 6.8, 10 + Math.random() * 22, 1.0 + Math.random() * 3.8);
      mSeeds.push({ ox: bp.x, oy: bp.y, oz: bp.z, p: Math.random() * 6.28, s: 0.25 + Math.random() * 0.45 });
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
    this.moteMat = new THREE.PointsMaterial({
      map: getDotTexture(),
      color: 0xfff3c4,
      size: 0.085,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const motes = new THREE.Points(mGeo, this.moteMat);
    motes.frustumCulled = false;
    this.scene.add(motes);
    this.addUpdater((_dt, t) => {
      this.shaftUniforms.uTime.value = t;
      if (this.frame % 2 !== 0) return;
      const arr = mGeo.attributes.position.array;
      for (let i = 0; i < moteN; i += 1) {
        const s = mSeeds[i];
        arr[i * 3] = s.ox + Math.sin(t * s.s + s.p) * 0.45;
        arr[i * 3 + 1] = s.oy + Math.cos(t * s.s * 0.8 + s.p) * 0.32;
        arr[i * 3 + 2] = s.oz + Math.sin(t * s.s * 0.7 + s.p * 1.3) * 0.45;
      }
      mGeo.attributes.position.needsUpdate = true;
    });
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
    if (this.player) setFigureTool(this.player, tool);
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
        disposeObject(v.label);
        this.visitors.delete(id);
      }
    }
    for (const [id, info] of wanted) {
      const formatted = info.display_name
        ? formatOwnerLabel(info.display_name, info.class_number)
        : String(info.label || formatOwnerLabel(id, null));
      if (this.visitors.has(id)) {
        const cur = this.visitors.get(id);
        if (cur.label && cur.label.userData.text !== formatted) {
          drawCharacterPill(cur.label.userData.canvas, formatted);
          cur.label.material.map.needsUpdate = true;
          cur.label.userData.text = formatted;
        }
        continue;
      }
      const body = colorFromString(id, 0.42, 0.38);
      const fig = buildFigure({
        bodyHex: `#${body.getHexString()}`,
        accentHex: "#c9a24a",
        seed: id,
        heldTool: TOOL_ORDER[hashString(id) % TOOL_ORDER.length]
      });
      const start = this._randomWalkPoint();
      fig.group.position.set(start.x, 0, start.z);
      fig.group.scale.setScalar(0.96);
      const label = makeLabelSprite(formatted, { scale: 1, alwaysOnTop: true });
      label.material.map.userData.owned = true;
      label.position.y = 2.02;
      fig.group.add(label);
      this.scene.add(fig.group);
      this.visitors.set(id, { fig, label, target: this._randomWalkPoint(), wait: Math.random() * 3, speed: 0.9 + Math.random() * 0.4 });
    }
  }

  _randomWalkPoint() {
    if (Math.random() < 0.3) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.5 + Math.random() * 4.9;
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
      let turnRate = 0;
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
        const dYaw = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
        g.rotation.y += dYaw * Math.min(1, dt * 6);
        turnRate = dYaw * 3;
        spd = 0.75;
      }
      const near = g.position.distanceToSquared(this.camera.position) < 400;
      if (near || this.frame % 4 === 0) {
        const stepDt = near ? dt : dt * 4;
        animateFigure(v.fig, spd, stepDt, t, turnRate);
      }
    }
  }

  /* ---------------- Avatar + controls ---------------- */

  _buildAvatar() {
    this.player = buildFigure({ bodyHex: "#2a6354", accentHex: "#d4a94c", seed: "player", heldTool: this.selectedTool });
    this.playerLabel = makeLabelSprite("", { scale: 1.04, alwaysOnTop: true });
    this.playerLabel.material.map.userData.owned = true;
    this.playerLabel.position.y = 2.04;
    this.playerLabel.visible = false;
    this.player.group.add(this.playerLabel);
    this.scene.add(this.player.group);
    this.camYaw = SPAWN_ANGLE;
    this.camPitch = 0.42;
    this.camDist = 7.2;
    this.camDistTarget = 7.2;
    this.camTarget = new THREE.Vector3();
    this.warpToWing(0, true);
  }

  setPlayerAppearance({ loginId = "", displayName = "", classNumber = null, label = "" } = {}) {
    const formatted =
      String(label || "").trim() ||
      (displayName || loginId ? formatOwnerLabel(displayName || loginId, classNumber) : "");
    if (this.playerLabel && formatted && this.playerLabel.userData.text !== formatted) {
      drawCharacterPill(this.playerLabel.userData.canvas, formatted, {
        bg: "rgba(11,22,19,0.88)",
        fg: "#fffbeb",
        border: "#e2b857"
      });
      this.playerLabel.material.map.needsUpdate = true;
      this.playerLabel.userData.text = formatted;
      this.playerLabel.visible = true;
    }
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

  _addBoxCollider(cx, cz, hx, hz, yaw = 0) {
    if (!this.boxColliders) this.boxColliders = [];
    this.boxColliders.push({ cx, cz, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw) });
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
    // Capsule-vs-circle collisions (fountain curb, portal stone pedestals, waterfall basin, chamber)
    for (const o of this.obstacles || []) {
      const dx = px - o.x;
      const dz = pz - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r && d > 1e-4) {
        px = o.x + (dx / d) * o.r;
        pz = o.z + (dz / d) * o.r;
      }
    }
    // Capsule-vs-oriented-AABB collisions (tool rack, leaderboard easel, raised curbs/benches)
    for (const b of this.boxColliders || []) {
      const rx = px - b.cx;
      const rz = pz - b.cz;
      const lx = rx * b.c - rz * b.s;
      const lz = rx * b.s + rz * b.c;
      const clx = clamp(lx, -b.hx, b.hx);
      const clz = clamp(lz, -b.hz, b.hz);
      const dx = lx - clx;
      const dz = lz - clz;
      const d2 = dx * dx + dz * dz;
      if (d2 < PLAYER_R * PLAYER_R) {
        let nlx = lx;
        let nlz = lz;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          nlx = clx + (dx / d) * PLAYER_R;
          nlz = clz + (dz / d) * PLAYER_R;
        } else {
          const penX = b.hx - Math.abs(lx);
          const penZ = b.hz - Math.abs(lz);
          if (penX < penZ) nlx = (lx >= 0 ? 1 : -1) * (b.hx + PLAYER_R);
          else nlz = (lz >= 0 ? 1 : -1) * (b.hz + PLAYER_R);
        }
        px = b.cx + nlx * b.c + nlz * b.s;
        pz = b.cz - nlx * b.s + nlz * b.c;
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
    let turnRate = 0;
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
      const dYaw = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
      g.rotation.y += dYaw * Math.min(1, dt * 10);
      turnRate = dYaw * 4.5;
      this.lastMoveMs = Date.now();
      if (this.frame % 10 === 0) this._checkWing();
    }
    animateFigure(this.player, mag, dt, t, turnRate);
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
    if (instant) this._blendWeather(1, 1);
  }

  _blendWeather(k, zk = k) {
    const T = this.weatherTarget;
    if (!T) return;
    const S = this.skyState;
    for (const key of ["top", "horizon", "bottom", "sunCol", "cloudCol"]) S[key].lerp(T[key], k);
    for (const key of ["sunI", "hemiI", "stars", "cloud", "shafts", "rain", "cond", "env", "wind", "night"]) S[key] += (T[key] - S[key]) * k;
    this.sunDir.lerp(T.sunDir, k).normalize();

    // Smooth ~1.2s per-wing atmospheric interpolation layered harmoniously with live HKO weather
    const ZT = WING_ATMOSPHERE[this.currentWing] || WING_ATMOSPHERE[0];
    const Z = this.zoneAtmo;
    Z.lightTint.lerp(this._tmpColA.set(ZT.lightTint), zk);
    Z.fogTint.lerp(this._tmpColB.set(ZT.fogTint), zk);
    for (const key of ["fogMix", "fogDensity", "sunMult", "hemiMult", "skyDim", "bloom"]) {
      Z[key] += (ZT[key] - Z[key]) * zk;
    }

    const U = this.skyUniforms;
    U.uTop.value.copy(S.top).lerp(this._nightDomeCol, Z.skyDim * 0.88);
    U.uHorizon.value.copy(S.horizon).lerp(Z.fogTint, Z.skyDim * 0.72 + Z.fogMix * 0.25);
    U.uBottom.value.copy(S.bottom).lerp(this._nightDomeCol, Z.skyDim * 0.7);
    U.uSunCol.value.copy(S.sunCol).lerp(Z.lightTint, 0.35).multiplyScalar((1 - S.cloud * 0.7) * (1 - Z.skyDim * 0.65));
    U.uCloudCol.value.copy(S.cloudCol).lerp(this._nightDomeCol, Z.skyDim * 0.75);
    U.uSunDir.value.copy(this.sunDir);
    U.uStars.value = Math.max(S.stars, Z.skyDim * 0.92);
    U.uCloud.value = S.cloud;
    U.uSunSize.value = S.night > 0.8 || Z.skyDim > 0.6 ? 0.5 : 1;

    this.scene.fog.color.copy(S.horizon).lerp(Z.fogTint, Z.fogMix);
    this.scene.fog.density = Z.fogDensity * (1 + S.rain * 0.22);
    this.sun.color.copy(S.sunCol).lerp(Z.lightTint, 0.45);
    this.sun.intensity = S.sunI * Z.sunMult;
    this.hemi.color.copy(S.horizon).lerp(Z.lightTint, 0.45).lerp(WHITE, 0.2);
    this.hemi.intensity = S.hemiI * Z.hemiMult + this.flash * 3;
    this.scene.environmentIntensity = S.env * 1.15 * (1 - Z.skyDim * 0.42);
    if (this.bloomPass) this.bloomPass.strength = Z.bloom;
    if (this.shaftUniforms) {
      this.shaftUniforms.uOpacity.value = 0.12 * S.shafts * (1 - Z.skyDim * 0.55);
      this.shaftUniforms.uColor.value.copy(S.sunCol).lerp(Z.lightTint, 0.55);
    }
    if (this.moteMat) {
      this.moteMat.opacity = 0.14 + 0.32 * S.shafts;
      this.moteMat.color.copy(S.sunCol).lerp(Z.lightTint, 0.6);
    }
    this.condMat.opacity = Math.min(0.92, 0.85 * S.cond + (this.currentWing === 2 ? 0.18 : 0));
    const nightGlow = Math.max(S.night, Z.skyDim * 0.85);
    this.skylineMat.emissiveIntensity = 0.1 + nightGlow * 1.15;
    this.chandelier.intensity = 3.2 + nightGlow * 5.8;
    this.globeMat.emissiveIntensity = 1.25 + nightGlow * 0.85;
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
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
      }
    }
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
        if (this.composer) this.composer.render(dt);
        else this.renderer.render(this.scene, this.camera);
      } catch (err) {
        if (!this._loggedErr) {
          this._loggedErr = true;
          console.error("[greenhouse] frame error", err);
        }
        // Automatic fallback to standard WebGLRenderer if post-processing fails
        if (this.composer) {
          try { this.composer.dispose(); } catch (_) {}
          this.composer = null;
          this.bloomPass = null;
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
    if (this.shaftUniforms) this.shaftUniforms.uTime.value = t;
    this._blendWeather(Math.min(1, dt * 0.8), 1 - Math.exp(-dt * 2.5));
    pulseGlowMaterials(t);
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
    this.treeMat.opacity = 0.62 + Math.sin(t * 2.2) * 0.1;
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
    if (this.composer) {
      try { this.composer.dispose(); } catch (_) {}
      this.composer = null;
    }
    this.renderer.dispose();
  }
}
