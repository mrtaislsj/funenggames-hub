// Class Playground - 3D Engine, Solo Sculpted Explorer Rig, Role Shaders & Rooftop Courtyard Lobby
// Strictly solo characters (no trailing companion followers), [display name] · [class number] Canvas nameplates,
// ACESFilmicToneMapping (1.05), PCFSoftShadowMap, PMREM reflections, selective UnrealBloomPass, and 60 FPS iPad budget.
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import {
  PG_BASE_SPEED,
  PG_CROUCH_SPEED_MULT,
  PG_CROWN_SPEED_MULT,
  PG_IT_SPEED_MULT,
  PG_SPRINT_SPEED,
  PLAYGROUND_ARENAS,
  PLAYGROUND_ARENA_BY_ID,
  formatPlaygroundLabel
} from "./pg-modes.js";
import {
  WIND_TIME_UNIFORM,
  applyWorldBoxUVs,
  buildArenaScene,
  buildExteriorHorizon,
  buildSplineTree,
  buildStoneArchway,
  buildTieredFountain,
  createAnimatedWaterMaterial,
  getArenaMaterial
} from "./pg-arenas3d.js";
import { PlaygroundRenderPipeline, attachPlaygroundStyleShader } from "./pg-render-styles.js";
import { floorLabelFromY } from "./pg-interiors3d.js";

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

function fitFont(x, text, maxW, size, weight = 800) {
  let s = size;
  do {
    x.font = `${weight} ${s}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    if (x.measureText(text).width <= maxW) break;
    s -= 1;
  } while (s > 10);
  return s;
}

/* ========================================================================= */
/* Overhead Pill Nameplate ([display name] · [class number])                 */
/* ========================================================================= */

const ROLE_BORDER = {
  it: "#f59e0b",
  seeker: "#fb923c",
  shadow: "#a855f7",
  tagger: "#38bdf8",
  frozen: "#67e8f9",
  crown: "#facc15",
  guide: "#38bdf8",
  default: "#d4a94c"
};

function drawCharacterPill(canvas, text, borderHex = "#d4a94c") {
  const W = canvas.width;
  const H = canvas.height;
  const x = canvas.getContext("2d");
  x.clearRect(0, 0, W, H);
  const pad = 8;
  rr(x, pad, pad, W - pad * 2, H - pad * 2, (H - pad * 2) * 0.5);
  const grad = x.createLinearGradient(0, pad, 0, H - pad);
  grad.addColorStop(0, "rgba(18,30,36,0.93)");
  grad.addColorStop(1, "rgba(9,15,20,0.88)");
  x.fillStyle = grad;
  x.fill();
  x.lineWidth = 4.5;
  x.strokeStyle = borderHex;
  x.stroke();
  rr(x, pad + 5, pad + 5, W - (pad + 5) * 2, H - (pad + 5) * 2, (H - (pad + 5) * 2) * 0.5);
  x.lineWidth = 1.5;
  x.strokeStyle = "rgba(255,244,214,0.2)";
  x.stroke();
  fitFont(x, text, W - 64, 38, 800);
  x.fillStyle = "rgba(0,0,0,0.55)";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, W / 2, H / 2 + 3);
  x.fillStyle = "#f8fafc";
  x.fillText(text, W / 2, H / 2 + 1);
}

function makeNameplateSprite(label, borderHex = "#d4a94c") {
  const c = makeCanvas(512, 112);
  drawCharacterPill(c, label, borderHex);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    depthTest: true,
    fog: false
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(1.52, 0.33, 1);
  s.position.y = 2.02;
  s.renderOrder = 10;
  s.userData.canvas = c;
  s.userData.label = label;
  s.userData.border = borderHex;
  return s;
}

/* ========================================================================= */
/* Sculpted Solo Explorer Rig (Zero Trailing Followers)                      */
/* ========================================================================= */

let contactShadowTex = null;
function getContactShadowTexture() {
  if (contactShadowTex) return contactShadowTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, "rgba(10,14,18,0.62)");
  g.addColorStop(0.55, "rgba(10,14,18,0.28)");
  g.addColorStop(1, "rgba(10,14,18,0)");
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
    x.strokeStyle = "#362012";
    x.lineWidth = 7.5;
    x.beginPath();
    x.moveTo(cx - 21, 83);
    x.quadraticCurveTo(cx, 72, cx + 21, 81);
    x.stroke();
    x.fillStyle = "#181310";
    x.beginPath();
    x.ellipse(cx, 114, 17.5, 22.5, 0, 0, Math.PI * 2);
    x.fill();
    const ig = x.createRadialGradient(cx, 121, 2, cx, 116, 15);
    ig.addColorStop(0, "#7c5832");
    ig.addColorStop(0.65, "#462f1a");
    ig.addColorStop(1, "#1c130c");
    x.fillStyle = ig;
    x.beginPath();
    x.ellipse(cx, 118, 13, 15, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#100c09";
    x.beginPath();
    x.arc(cx, 116, 6.8, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.arc(cx - 5.5, 105, 6.2, 0, Math.PI * 2);
    x.arc(cx + 6.2, 124, 2.8, 0, Math.PI * 2);
    x.fill();
    const bg = x.createRadialGradient(128 + sx * 66, 148, 2, 128 + sx * 66, 148, 20);
    bg.addColorStop(0, "rgba(236,118,112,0.44)");
    bg.addColorStop(1, "rgba(236,118,112,0)");
    x.fillStyle = bg;
    x.beginPath();
    x.ellipse(128 + sx * 66, 148, 20, 12, 0, 0, Math.PI * 2);
    x.fill();
  }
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

let fabricBump = null;
let leatherBump = null;
function getMicroBump(kind = "fabric") {
  if (kind === "fabric" && fabricBump) return fabricBump;
  if (kind === "leather" && leatherBump) return leatherBump;
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  x.fillStyle = "#808080";
  x.fillRect(0, 0, 128, 128);
  if (kind === "fabric") {
    for (let y = 0; y < 128; y += 4) {
      x.fillStyle = y % 8 === 0 ? "#9c9c9c" : "#686868";
      x.fillRect(0, y, 128, 2);
    }
    fabricBump = new THREE.CanvasTexture(c);
    fabricBump.wrapS = fabricBump.wrapT = THREE.RepeatWrapping;
    fabricBump.repeat.set(4, 4);
    return fabricBump;
  }
  let s = 517;
  const rng = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 360; i += 1) {
    const sh = Math.round(92 + rng() * 72);
    x.fillStyle = `rgb(${sh},${sh},${sh})`;
    x.beginPath();
    x.arc(rng() * 128, rng() * 128, 1.2 + rng() * 2.2, 0, Math.PI * 2);
    x.fill();
  }
  leatherBump = new THREE.CanvasTexture(c);
  leatherBump.wrapS = leatherBump.wrapT = THREE.RepeatWrapping;
  leatherBump.repeat.set(3, 3);
  return leatherBump;
}

const FIG = {};
const figMats = new Map();
function figMat(hex, opts = {}) {
  const { grain = null, ...rest } = opts;
  const key = `${hex}|${grain || ""}|${JSON.stringify(rest)}`;
  if (!figMats.has(key)) {
    const extra = grain ? { bumpMap: getMicroBump(grain), bumpScale: 0.08 } : {};
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.6, metalness: 0.05, ...extra, ...rest });
    m.userData.shared = true;
    attachPlaygroundStyleShader(m);
    figMats.set(key, m);
  }
  return figMats.get(key);
}

function makeContactShadow(size = 0.95) {
  if (!FIG.shadowMat) {
    FIG.shadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    FIG.shadowMat.userData.shared = true;
  }
  const m = new THREE.Mesh(FIG.shadowPlane, FIG.shadowMat);
  m.scale.setScalar(size);
  m.position.y = 0.018;
  m.renderOrder = 1;
  return m;
}

function buildGoldenCrownGeo() {
  const pts = [
    [0.19, 0], [0.22, 0.07], [0.25, 0.16], [0.2, 0.16], [0.18, 0.06], [0.16, 0.01]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const band = new THREE.LatheGeometry(pts, 18);
  return band;
}

function figGeos() {
  if (FIG.torso) return FIG;
  FIG.shadowPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  FIG.torso = new THREE.CapsuleGeometry(0.165, 0.21, 5, 14);
  FIG.torso.scale(1.06, 1, 0.8);
  FIG.vestSide = new THREE.BoxGeometry(0.13, 0.34, 0.25);
  FIG.collar = new THREE.TorusGeometry(0.125, 0.026, 6, 16, Math.PI * 1.35).rotateX(Math.PI / 2);
  FIG.belt = new THREE.TorusGeometry(0.168, 0.022, 6, 20).rotateX(Math.PI / 2);
  FIG.belt.scale(1.05, 1, 0.82);
  FIG.buckle = new THREE.BoxGeometry(0.058, 0.048, 0.03);
  FIG.shorts = new THREE.CylinderGeometry(0.17, 0.19, 0.15, 14);
  FIG.shorts.scale(1, 1, 0.82);
  FIG.vestPocket = new THREE.BoxGeometry(0.078, 0.082, 0.024);
  FIG.vestButton = new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10).rotateX(Math.PI / 2);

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

  FIG.pack = new THREE.BoxGeometry(0.26, 0.3, 0.14);
  FIG.packFlap = new THREE.BoxGeometry(0.27, 0.085, 0.15);
  FIG.packStrap = new THREE.BoxGeometry(0.032, 0.22, 0.025);
  FIG.canteen = new THREE.CylinderGeometry(0.058, 0.058, 0.042, 14).rotateZ(Math.PI / 2);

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

  // Role attachments (faceted hexagonal ice crystal prism, golden crown, beacon, shadow wisps)
  FIG.icePrism = new THREE.CylinderGeometry(0.62, 0.72, 1.85, 6, 1, false).translate(0, 0.96, 0).toNonIndexed();
  FIG.icePrism.computeVertexNormals();
  FIG.iceCap = new THREE.ConeGeometry(0.62, 0.45, 6, 1, false).translate(0, 2.1, 0).toNonIndexed();
  FIG.iceCap.computeVertexNormals();
  FIG.thawRing = new THREE.RingGeometry(0.76, 0.92, 24).rotateX(-Math.PI / 2);
  FIG.crownBand = buildGoldenCrownGeo();
  FIG.crownSpire = new THREE.ConeGeometry(0.042, 0.14, 5);
  FIG.beaconRing = new THREE.TorusGeometry(0.56, 0.035, 8, 28).rotateX(Math.PI / 2);
  FIG.beaconGem = new THREE.OctahedronGeometry(0.14, 0);

  const wCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.48, 0.2, 0),
    new THREE.Vector3(0.32, 0.75, 0.36),
    new THREE.Vector3(-0.36, 1.2, 0.28),
    new THREE.Vector3(-0.46, 1.65, -0.25)
  ]);
  FIG.shadowRibbon = new THREE.TubeGeometry(wCurve, 18, 0.032, 6, false);

  for (const g of Object.values(FIG)) g.userData.shared = true;
  return FIG;
}

const VEST_PALETTE = ["#2563eb", "#0d9488", "#d97706", "#7c3aed", "#dc2626", "#059669", "#db2777", "#4f46e5"];
const HAIR_PALETTE = ["#2b1d16", "#4a2c18", "#1e293b", "#6b3e26", "#3a2618", "#854d27"];

function createGoldenCrownMesh() {
  const G = figGeos();
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 1.2,
    metalness: 0.9,
    roughness: 0.18
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  grp.add(new THREE.Mesh(G.crownBand, goldMat));
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(G.crownSpire, goldMat);
    sp.position.set(Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22);
    grp.add(sp);
    const gm = new THREE.Mesh(G.beaconGem, gemMat);
    gm.scale.setScalar(0.24);
    gm.position.set(Math.cos(a) * 0.23, 0.09, Math.sin(a) * 0.23);
    grp.add(gm);
  }
  return grp;
}

export function buildExplorerAvatar({ loginId = "player", label = "", isSelf = false, isGuide = false } = {}) {
  const G = figGeos();
  const hSeed = hashString(loginId);
  const group = new THREE.Group();
  group.add(makeContactShadow(1.0));

  const bodyHex = isGuide ? "#0e7490" : isSelf ? "#1d6f5c" : VEST_PALETTE[hSeed % VEST_PALETTE.length];
  const vestMat = figMat(bodyHex, { roughness: 0.68, grain: "fabric" });
  const shirtMat = figMat(isGuide ? "#fef9c3" : "#f4ecdc", { roughness: 0.76, grain: "fabric" });
  const accentMat = figMat(isGuide ? "#facc15" : "#d4a94c", { metalness: 0.82, roughness: 0.26 });
  const skinMat = figMat("#f4cca8", { roughness: 0.56 });
  const noseMat = figMat("#eab790", { roughness: 0.54 });
  const pantsMat = figMat("#36414a", { roughness: 0.78, grain: "fabric" });
  const leatherMat = figMat("#784722", { roughness: 0.62, grain: "leather" });
  const darkLeather = figMat("#4a2b13", { roughness: 0.66, grain: "leather" });
  const bootMat = figMat("#5c361b", { roughness: 0.54, grain: "leather" });
  const laceMat = figMat("#d9c5a0", { roughness: 0.75 });
  const soleMat = figMat("#1d140e", { roughness: 0.86 });
  const hairMat = figMat(HAIR_PALETTE[hSeed % HAIR_PALETTE.length], { roughness: 0.46 });

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.56;
  group.add(pelvis);

  const torsoGrp = new THREE.Group();
  pelvis.add(torsoGrp);

  const shirt = new THREE.Mesh(G.torso, shirtMat);
  shirt.position.y = 0.21;
  torsoGrp.add(shirt);
  for (const sx of [-1, 1]) {
    const panel = new THREE.Mesh(G.vestSide, vestMat);
    panel.position.set(sx * 0.1, 0.21, -0.01);
    panel.rotation.y = sx * -0.08;
    const pocket = new THREE.Mesh(G.vestPocket, vestMat);
    pocket.position.set(sx * 0.105, 0.135, 0.118);
    const pktBtn = new THREE.Mesh(G.vestButton, accentMat);
    pktBtn.position.set(sx * 0.105, 0.16, 0.132);
    torsoGrp.add(panel, pocket, pktBtn);
  }
  for (let bIdx = 0; bIdx < 3; bIdx += 1) {
    const btn = new THREE.Mesh(G.vestButton, accentMat);
    btn.position.set(0.036, 0.13 + bIdx * 0.08, 0.132);
    torsoGrp.add(btn);
  }
  const backVest = new THREE.Mesh(G.vestSide, vestMat);
  backVest.scale.set(1.9, 1, 0.55);
  backVest.position.set(0, 0.21, -0.08);
  const collar = new THREE.Mesh(G.collar, shirtMat);
  collar.position.set(0, 0.39, -0.01);
  collar.rotation.z = Math.PI * 0.82;
  const belt = new THREE.Mesh(G.belt, darkLeather);
  belt.position.y = 0.045;
  const buckle = new THREE.Mesh(G.buckle, accentMat);
  buckle.position.set(0, 0.045, 0.145);
  const shorts = new THREE.Mesh(G.shorts, pantsMat);
  shorts.position.y = -0.03;
  torsoGrp.add(backVest, collar, belt, buckle, shorts);

  const pack = new THREE.Mesh(G.pack, leatherMat);
  pack.position.set(0, 0.23, -0.19);
  const flap = new THREE.Mesh(G.packFlap, darkLeather);
  flap.position.set(0, 0.35, -0.19);
  const canteen = new THREE.Mesh(G.canteen, accentMat);
  canteen.position.set(-0.155, 0.14, -0.18);
  torsoGrp.add(pack, flap, canteen);
  for (const sx of [-0.075, 0.075]) {
    const st = new THREE.Mesh(G.packStrap, darkLeather);
    st.position.set(sx, 0.24, -0.265);
    const bk = new THREE.Mesh(G.buckle, accentMat);
    bk.scale.setScalar(0.55);
    bk.position.set(sx, 0.25, -0.278);
    torsoGrp.add(st, bk);
  }

  const neck = new THREE.Mesh(G.neck, skinMat);
  neck.position.y = 0.42;
  torsoGrp.add(neck);
  const headGrp = new THREE.Group();
  headGrp.position.y = 0.57;
  torsoGrp.add(headGrp);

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
  const head = new THREE.Mesh(G.head, skinMat);
  const face = new THREE.Mesh(G.face, FIG.faceMat);
  const nose = new THREE.Mesh(G.nose, noseMat);
  nose.position.set(0, -0.018, 0.244);
  nose.rotation.x = 0.18;
  const hairCap = new THREE.Mesh(G.hairCap, hairMat);
  hairCap.position.set(0, 0.02, -0.02);
  const hairBack = new THREE.Mesh(G.hairBack, hairMat);
  hairBack.position.set(0, -0.04, -0.11);
  headGrp.add(head, face, nose, hairCap, hairBack);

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
    return { shoulder, elbow };
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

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
    const bootShadow = makeContactShadow(0.32);
    bootShadow.position.set(side * 0.095, 0.016, 0.03);
    group.add(bootShadow);
    return { hip, knee, bootShadow };
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  group.traverse((o) => {
    if (o.isMesh && o.geometry !== FIG.shadowPlane) o.castShadow = true;
  });

  // 3D Role Attachments
  // 1. "It" / Seeker / Tagger amber beacon & rim halo
  const itFx = new THREE.Group();
  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffb703,
    emissive: 0xff8c00,
    emissiveIntensity: 1.9,
    roughness: 0.25
  });
  const beaconRing = new THREE.Mesh(G.beaconRing, amberGlowMat);
  beaconRing.position.y = 0.09;
  const beaconCrown = new THREE.Mesh(G.beaconGem, amberGlowMat);
  beaconCrown.position.y = 1.66;
  itFx.add(beaconRing, beaconCrown);
  itFx.visible = false;
  group.add(itFx);

  // 2. Shadow Runner violet-emerald wispy orbiting aura
  const shadowFx = new THREE.Group();
  const shadowMats = [
    new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7c3aed, emissiveIntensity: 1.65, transparent: true, opacity: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.55, transparent: true, opacity: 0.74 })
  ];
  for (let i = 0; i < 3; i += 1) {
    const r = new THREE.Mesh(G.shadowRibbon, shadowMats[i % 2]);
    r.rotation.y = (i / 3) * Math.PI * 2;
    shadowFx.add(r);
  }
  shadowFx.visible = false;
  group.add(shadowFx);

  // 3. Frozen faceted ice-crystal prism + ground thaw ring
  const iceFx = new THREE.Group();
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.06,
    transparent: true,
    opacity: 0.54,
    flatShading: true
  });
  const prism = new THREE.Mesh(G.icePrism, iceMat);
  const cap = new THREE.Mesh(G.iceCap, iceMat);
  const thawMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const thawRing = new THREE.Mesh(G.thawRing, thawMat);
  thawRing.position.y = 0.05;
  iceFx.add(prism, cap, thawRing);
  iceFx.visible = false;
  group.add(iceFx);

  // 4. Floating spinning Golden Crown for Crown Keep-Away carrier
  const crownFx = createGoldenCrownMesh();
  crownFx.position.y = 1.68;
  crownFx.visible = false;
  group.add(crownFx);

  // 5. Lava Burn-Stun Scorch Ring & Ember Sparks + Speed-Boost Spore Ring
  const burnFx = new THREE.Group();
  const burnMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0xff3d00, emissiveIntensity: 1.85, roughness: 0.3 });
  const burnRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 24).rotateX(-Math.PI / 2), burnMat);
  burnRing.position.y = 0.06;
  burnFx.add(burnRing);
  const burnSparkGeo = new THREE.OctahedronGeometry(0.06, 0);
  for (let i = 0; i < 4; i += 1) {
    const sp = new THREE.Mesh(burnSparkGeo, burnMat);
    sp.position.set(Math.cos((i / 4) * Math.PI * 2) * 0.36, 0.45 + (i % 2) * 0.25, Math.sin((i / 4) * Math.PI * 2) * 0.36);
    burnFx.add(sp);
  }
  burnFx.visible = false;
  group.add(burnFx);

  const boostFx = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.64, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  boostFx.position.y = 0.05;
  boostFx.visible = false;
  group.add(boostFx);

  let guideRing = null;
  if (isGuide) {
    const ringGeo = new THREE.RingGeometry(0.52, 0.66, 36).rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    guideRing = new THREE.Mesh(ringGeo, ringMat);
    guideRing.position.y = 0.03;
    group.add(guideRing);
  }

  const nameplate = makeNameplateSprite(label, isGuide ? ROLE_BORDER.guide : ROLE_BORDER.default);
  if (!label) {
    nameplate.material.opacity = 0;
    nameplate.visible = false;
  }
  group.add(nameplate);

  return {
    group,
    pelvis,
    torsoGrp,
    headGrp,
    legL,
    legR,
    armL,
    armR,
    itFx,
    beaconCrown,
    shadowFx,
    iceFx,
    thawRing,
    crownFx,
    burnFx,
    boostFx,
    guideRing,
    nameplate,
    lean: 0,
    crouchBlend: 0,
    idlePhase: (hSeed % 628) * 0.01,
    walk: (hSeed % 100) * 0.06
  };
}

function updateExplorerAvatar(fig, state, dt, t) {
  const speed01 = clamp((state.speed || 0) / PG_SPRINT_SPEED, 0, 1.25);
  const immob = Boolean(state.frozen || state.burnt);
  const moving = speed01 > 0.04 && !immob;
  const crouching = Boolean(state.crouching) && !immob;
  fig.crouchBlend += ((crouching ? 1 : 0) - fig.crouchBlend) * Math.min(1, dt * 10);

  if (!immob) {
    fig.walk += dt * (moving ? 5.6 + speed01 * 6.4 : 1.5);
  }
  const w = fig.walk;
  const ph = fig.idlePhase;
  const amp = moving ? Math.min(1, speed01 * 1.2) : 0;
  const stride = Math.sin(w) * 0.72 * amp;
  const lerp = Math.min(1, dt * 14);

  const breath = Math.sin(t * 2.1 + ph);
  const hipShift = moving ? 0 : Math.sin(t * 0.72 + ph) * 0.015;
  const hipTilt = moving ? 0 : Math.sin(t * 0.72 + ph) * 0.03;
  const targetLean = moving ? clamp((state.turnRate || 0) * 0.14, -0.18, 0.18) : 0;
  fig.lean += (targetLean - fig.lean) * Math.min(1, dt * 7);

  const crouchKnee = fig.crouchBlend * 0.55;
  if (state.climbing) {
    const cOsc = Math.sin(t * 11.0);
    fig.legL.hip.rotation.x = -0.55 + cOsc * 0.42;
    fig.legR.hip.rotation.x = -0.55 - cOsc * 0.42;
    fig.legL.knee.rotation.x = 0.85;
    fig.legR.knee.rotation.x = 0.85;
    fig.armL.shoulder.rotation.x = -2.45 - cOsc * 0.38;
    fig.armR.shoulder.rotation.x = -2.45 + cOsc * 0.38;
    fig.armL.elbow.rotation.x = -0.35;
    fig.armR.elbow.rotation.x = -0.35;
  } else if (state.ziplining) {
    fig.legL.hip.rotation.x = 0.22;
    fig.legR.hip.rotation.x = 0.14;
    fig.legL.knee.rotation.x = 0.45;
    fig.legR.knee.rotation.x = 0.52;
    fig.armL.shoulder.rotation.x = -2.85;
    fig.armR.shoulder.rotation.x = -2.85;
    fig.armL.elbow.rotation.x = -0.18;
    fig.armR.elbow.rotation.x = -0.18;
  } else {
    fig.legL.hip.rotation.x += (stride - crouchKnee * 0.5 - fig.legL.hip.rotation.x) * lerp;
    fig.legR.hip.rotation.x += (-stride - crouchKnee * 0.5 - fig.legR.hip.rotation.x) * lerp;
    const kneeL = (Math.max(0, Math.sin(w + 0.7)) * 0.65 * amp) + crouchKnee;
    const kneeR = (Math.max(0, Math.sin(w + Math.PI + 0.7)) * 0.65 * amp) + crouchKnee;
    fig.legL.knee.rotation.x += (kneeL - fig.legL.knee.rotation.x) * lerp;
    fig.legR.knee.rotation.x += (kneeR - fig.legR.knee.rotation.x) * lerp;

    const idleArmSway = moving ? 0 : Math.sin(t * 1.35 + ph) * 0.045;
    fig.armL.shoulder.rotation.x += ((-stride * 0.75 + idleArmSway) - fig.armL.shoulder.rotation.x) * lerp;
    fig.armL.elbow.rotation.x += (-0.22 - Math.max(0, -stride) * 0.35 - fig.armL.elbow.rotation.x) * lerp;
    if (state.waving && !moving) {
      const waveOsc = Math.sin(t * 6.8) * 0.28;
      fig.armR.shoulder.rotation.x += (-2.35 - fig.armR.shoulder.rotation.x) * Math.min(1, dt * 10);
      fig.armR.shoulder.rotation.z += (-0.34 + waveOsc * 0.45 - fig.armR.shoulder.rotation.z) * Math.min(1, dt * 12);
      fig.armR.elbow.rotation.x += (-0.42 - fig.armR.elbow.rotation.x) * Math.min(1, dt * 10);
    } else {
      fig.armR.shoulder.rotation.x += ((stride * 0.75 - idleArmSway) - fig.armR.shoulder.rotation.x) * lerp;
      fig.armR.shoulder.rotation.z += (0 - fig.armR.shoulder.rotation.z) * lerp;
      fig.armR.elbow.rotation.x += (-0.22 - Math.max(0, stride) * 0.35 - fig.armR.elbow.rotation.x) * lerp;
    }
  }

  const bob = moving ? Math.abs(Math.sin(w)) * 0.055 * amp : breath * 0.008;
  fig.pelvis.position.y = 0.56 + bob - fig.crouchBlend * 0.18;
  fig.pelvis.position.x += (hipShift - fig.pelvis.position.x) * Math.min(1, dt * 5);
  fig.pelvis.rotation.z = hipTilt + fig.lean * 0.35;

  fig.torsoGrp.rotation.y = moving ? Math.sin(w) * 0.085 * amp : Math.sin(t * 0.55 + ph) * 0.03;
  fig.torsoGrp.rotation.x = (moving ? 0.06 * amp : breath * 0.012) + fig.crouchBlend * 0.28;
  fig.torsoGrp.rotation.z = -hipTilt * 0.6 + fig.lean;

  const targetHeadX = (moving ? -0.02 : Math.sin(t * 0.68 + ph) * 0.04) - fig.crouchBlend * 0.16;
  fig.headGrp.rotation.x += (targetHeadX - fig.headGrp.rotation.x) * Math.min(1, dt * 5);
  fig.headGrp.rotation.y += ((moving ? -Math.sin(w) * 0.05 * amp : Math.sin(t * 0.5 + ph) * 0.16) - fig.headGrp.rotation.y) * Math.min(1, dt * 4);

  if (fig.legL.bootShadow && fig.legR.bootShadow) {
    fig.legL.bootShadow.position.z = 0.03 - Math.sin(fig.legL.hip.rotation.x) * 0.34;
    fig.legR.bootShadow.position.z = 0.03 - Math.sin(fig.legR.hip.rotation.x) * 0.34;
  }

  // Role attachments
  const roleState = state.roleState || "runner";
  const isIt = roleState === "it" || roleState === "seeker" || roleState === "tagger";
  const isShadow = roleState === "shadow";
  const isFrozen = Boolean(state.frozen);
  const hasCrown = Boolean(state.hasCrown);

  fig.itFx.visible = isIt && !isFrozen;
  if (fig.itFx.visible) {
    fig.beaconCrown.rotation.y = t * 2.4;
    fig.beaconCrown.position.y = 1.66 + Math.sin(t * 3.5) * 0.06;
  }

  fig.shadowFx.visible = isShadow;
  if (fig.shadowFx.visible) {
    fig.shadowFx.rotation.y = t * 2.8;
  }

  fig.iceFx.visible = isFrozen;
  if (fig.iceFx.visible) {
    const thaw = clamp(state.thawProgress || 0, 0, 1);
    fig.thawRing.scale.setScalar(0.8 + thaw * 0.45);
    fig.thawRing.material.opacity = thaw > 0.02 ? 0.9 : 0.28;
  }

  fig.crownFx.visible = hasCrown;
  if (fig.crownFx.visible) {
    fig.crownFx.rotation.y = t * 1.9;
    fig.crownFx.position.y = 1.7 + Math.sin(t * 3.0) * 0.05;
  }

  if (fig.burnFx) {
    fig.burnFx.visible = Boolean(state.burnt);
    if (fig.burnFx.visible) {
      fig.burnFx.rotation.y = t * 5.2;
      fig.pelvis.position.x += Math.sin(t * 38) * 0.015;
    }
  }
  if (fig.boostFx) {
    fig.boostFx.visible = Boolean(state.boosted) && !state.burnt && !isFrozen;
    if (fig.boostFx.visible) {
      fig.boostFx.scale.setScalar(1 + Math.sin(t * 8.0) * 0.1);
    }
  }

  // Update nameplate pill color & Hide-and-Seek camouflage fade
  const desiredBorder = isFrozen
    ? ROLE_BORDER.frozen
    : hasCrown
      ? ROLE_BORDER.crown
      : ROLE_BORDER[roleState] || ROLE_BORDER.default;
  const nextLabel = String(state.label || "");
  if (nextLabel && (fig.nameplate.userData.label !== nextLabel || fig.nameplate.userData.border !== desiredBorder)) {
    drawCharacterPill(fig.nameplate.userData.canvas, nextLabel, desiredBorder);
    fig.nameplate.material.map.needsUpdate = true;
    fig.nameplate.userData.label = nextLabel;
    fig.nameplate.userData.border = desiredBorder;
  }
  if (fig.guideRing) {
    fig.guideRing.scale.setScalar(1 + Math.sin(t * 2.8) * 0.07);
    fig.guideRing.material.opacity = 0.56 + Math.sin(t * 2.8) * 0.2;
  }
  fig.nameplate.position.y = 2.02 - fig.crouchBlend * 0.25;
  const targetOpacity = state.hideNameplate || !nextLabel ? 0 : 1;
  fig.nameplate.material.opacity += (targetOpacity - fig.nameplate.material.opacity) * Math.min(1, dt * 8);
  fig.nameplate.visible = fig.nameplate.material.opacity > 0.03;
}

/* ========================================================================= */
/* Sky Dome Shader & Rooftop Courtyard Lobby                                 */
/* ========================================================================= */

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uTime;
uniform float uCloudOpacity;
uniform float uStars;
uniform float uAurora;
uniform float uScatterBoost;
varying vec3 vDir;

float pgHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float pgNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = pgHash21(i);
  float b = pgHash21(i + vec2(1.0, 0.0));
  float c = pgHash21(i + vec2(0.0, 1.0));
  float d = pgHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float pgFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * pgNoise2(p);
    p = rot * p * 2.03 + vec2(11.7, 5.3);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 sDir = normalize(uSunDir);
  vec3 col = h > 0.0
    ? mix(uHorizon, uTop, pow(h, 0.54))
    : mix(uHorizon, uBottom, pow(-h, 0.36));

  // Warm atmospheric Mie scatter & crisp solar/lunar disc
  float sd = max(dot(d, sDir), 0.0);
  float horizonGlow = exp(-abs(h) * 4.8) * pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(sDir.x, 0.0, sDir.z) + 1e-4)), 0.0), 2.6);
  col += uSunCol * (pow(sd, 780.0) * 5.4 + (pow(sd, 32.0) * 0.45 + pow(sd, 5.5) * 0.22 + horizonGlow * 0.18) * uScatterBoost);

  if (h > 0.01) {
    // Twinkling procedural night starfield (visible on twilight / nocturnal maps)
    if (uStars > 0.01) {
      vec2 starUv = d.xz / (h + 0.38) * 34.0;
      vec2 cell = floor(starUv);
      vec2 f = fract(starUv) - 0.5;
      float rnd = pgHash21(cell);
      if (rnd > 0.915) {
        vec2 jitter = vec2(pgHash21(cell + 7.1), pgHash21(cell + 19.3)) - 0.5;
        float dist = length(f - jitter * 0.55);
        float twinkle = 0.62 + 0.38 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 40.0);
        float spark = smoothstep(0.11, 0.01, dist) * twinkle * smoothstep(0.03, 0.28, h);
        vec3 starTint = mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.95, 0.84), fract(rnd * 31.7));
        col += starTint * spark * uStars * 1.45;
      }
    }

    // Shimmering Northern Lights curtains (Frostfjord Harbor & polar twilight)
    if (uAurora > 0.01) {
      vec2 aUv = d.xz / (h + 0.26);
      float wave = sin(aUv.x * 2.1 + uTime * 0.22 + pgNoise2(aUv * 1.4 + uTime * 0.05) * 3.4);
      float fold = pgFbm(vec2(aUv.x * 1.85 + uTime * 0.07, aUv.y * 0.9 - uTime * 0.04));
      float ribbon = smoothstep(0.18, 0.86, 0.5 + 0.5 * wave) * smoothstep(0.36, 0.78, fold);
      float vBand = smoothstep(0.06, 0.32, h) * smoothstep(0.88, 0.38, h);
      vec3 aurCol = mix(vec3(0.14, 0.92, 0.64), vec3(0.32, 0.68, 1.0), fold);
      aurCol = mix(aurCol, vec3(0.68, 0.42, 0.96), smoothstep(0.55, 0.85, h));
      col += aurCol * ribbon * vBand * uAurora * 0.72;
    }

    // Drifting sun-lit cumulus & cirrus clouds
    if (uCloudOpacity > 0.01) {
      vec2 cUv = d.xz / (h + 0.24) * 1.15;
      float c1 = pgFbm(cUv + vec2(uTime * 0.016, uTime * 0.008));
      float c2 = pgFbm(cUv * 2.15 - vec2(uTime * 0.022, -uTime * 0.011));
      float density = smoothstep(0.47, 0.82, c1 * 0.72 + c2 * 0.34);
      float hFade = smoothstep(0.03, 0.24, h) * smoothstep(0.98, 0.45, h * 0.72);
      float cloudAlpha = density * hFade * uCloudOpacity;
      float sunLit = smoothstep(0.35, 0.88, c2) * (0.45 + 0.55 * pow(sd, 2.0));
      vec3 cloudBase = mix(mix(uTop, uHorizon, 0.68), vec3(0.96, 0.97, 1.0), 0.35);
      vec3 cloudLit = mix(cloudBase, uSunCol * 1.08, 0.35 + sunLit * 0.5);
      col = mix(col, cloudLit, clamp(cloudAlpha, 0.0, 0.85));
    }
  }

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function makeArenaPortalTexture(arenaMeta) {
  const c = makeCanvas(256, 256);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 124);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.22, arenaMeta.accentHex);
  g.addColorStop(0.68, arenaMeta.fogHex);
  g.addColorStop(1, "rgba(12,18,28,0.08)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);

  // Pure swirling luminous vortex rings (NO placename text inside the portal disc!)
  for (const [rad, lw, col] of [
    [104, 2.5, "rgba(255,255,255,0.45)"],
    [84, 3.2, arenaMeta.accentHex],
    [60, 2.2, "rgba(255,255,255,0.65)"],
    [36, 2.0, arenaMeta.accentHex]
  ]) {
    x.strokeStyle = col;
    x.lineWidth = lw;
    x.beginPath();
    x.arc(128, 128, rad, 0, Math.PI * 2);
    x.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildArchSignboard(title, accentHex = "#f59e0b") {
  const grp = new THREE.Group();
  const darkWood = getArenaMaterial("nordicTimber");
  const brass = getArenaMaterial("brass");

  // Carved timber signboard beam + brass trim + twin mounting posts sitting atop the stone archway
  const board = new THREE.Mesh(applyWorldBoxUVs(new THREE.BoxGeometry(3.36, 0.72, 0.18), 1.4), darkWood);
  board.castShadow = true;
  grp.add(board);

  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.07, 0.22), brass);
  trimTop.position.y = 0.37;
  const trimBot = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.07, 0.22), brass);
  trimBot.position.y = -0.37;
  grp.add(trimTop, trimBot);

  for (const sx of [-1.28, 1.28]) {
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.96, 8), brass);
    mount.position.set(sx, -0.82, 0);
    grp.add(mount);
  }

  const c = makeCanvas(512, 112);
  const ctx = c.getContext("2d");
  rr(ctx, 6, 6, 500, 100, 18);
  const bg = ctx.createLinearGradient(0, 6, 0, 106);
  bg.addColorStop(0, "#162436");
  bg.addColorStop(1, "#0b131e");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentHex;
  ctx.stroke();
  rr(ctx, 13, 13, 486, 86, 13);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "rgba(253, 230, 138, 0.45)";
  ctx.stroke();

  fitFont(ctx, title, 452, 36, 900);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillText(title, 256, 59);
  ctx.fillStyle = "#fffbeb";
  ctx.fillText(title, 256, 56);

  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = 4;
  const faceMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
  const faceGeo = new THREE.PlaneGeometry(3.26, 0.66);

  const front = new THREE.Mesh(faceGeo, faceMat);
  front.position.z = 0.096;
  const back = new THREE.Mesh(faceGeo, faceMat);
  back.position.z = -0.096;
  back.rotation.y = Math.PI;
  grp.add(front, back);
  return grp;
}

function buildMiniArenaDiorama(arenaId, accentHex = "#38bdf8") {
  const grp = new THREE.Group();
  const brass = getArenaMaterial("brass");
  const stone = getArenaMaterial("limestone");
  const wood = getArenaMaterial("nordicTimber");
  const hedge = getArenaMaterial("topiaryHedge");
  const basalt = getArenaMaterial("basalt");
  const ice = getArenaMaterial("glacierIce");

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.12, 18), brass);
  plinth.position.y = -0.36;
  grp.add(plinth);

  const turntable = new THREE.Group();
  turntable.position.y = -0.28;
  grp.add(turntable);

  if (arenaId === "volcanic_jungle") {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.56, 10, 1, true), basalt);
    cone.position.y = 0.28;
    const magma = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 12).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0xff4500, emissiveIntensity: 1.8 })
    );
    magma.position.y = 0.48;
    turntable.add(cone, magma);
  } else if (arenaId === "canopy_village") {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.52, 8), wood);
    trunk.position.y = 0.26;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.06, 12), getArenaMaterial("timberPlank"));
    deck.position.y = 0.42;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.25 })
    );
    cap.position.set(0.18, 0.16, 0.12);
    turntable.add(trunk, deck, cap);
  } else if (arenaId === "whitestone_citadel") {
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.2), hedge);
    h1.position.y = 0.12;
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.72), hedge);
    h2.position.y = 0.12;
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.58, 4), getArenaMaterial("marble"));
    ob.position.y = 0.32;
    turntable.add(h1, h2, ob);
  } else if (arenaId === "frostfjord_harbor") {
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.06, 14), ice);
    floe.position.y = 0.03;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.62), wood);
    hull.position.y = 0.12;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.28), getArenaMaterial("stripedCool", { side: THREE.DoubleSide }));
    sail.position.set(0, 0.34, 0);
    turntable.add(floe, hull, sail);
  } else if (arenaId === "clockwork_courtyard") {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 0.28), stone);
    tower.position.y = 0.32;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.28, 4), getArenaMaterial("copperVerdigris"));
    spire.position.y = 0.78;
    spire.rotation.y = Math.PI / 4;
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12), brass);
    gear.position.set(0, 0.38, 0.16);
    turntable.add(tower, spire, gear);
  } else if (arenaId === "starlight_glade") {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.42, 10), getArenaMaterial("marble"));
    stem.position.y = 0.21;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.45 })
    );
    cap.position.y = 0.42;
    turntable.add(stem, cap);
  } else {
    const tL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.56, 8), stone);
    tL.position.set(-0.22, 0.28, 0);
    const tR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.56, 8), stone);
    tR.position.set(0.22, 0.28, 0);
    const span = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.18), stone);
    span.position.y = 0.44;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), emissive: new THREE.Color(accentHex), emissiveIntensity: 1.3 })
    );
    gem.position.y = 0.2;
    turntable.add(tL, tR, span, gem);
  }

  return { group: grp, turntable };
}

function buildCourtyardLobbyScene() {
  const grp = new THREE.Group();
  const colliders = [];
  const platforms = [];
  const effectZones = [];
  const animators = [];
  const disposables = [];

  const limestone = getArenaMaterial("limestone");
  const timber = getArenaMaterial("timberPlank");
  const terracotta = getArenaMaterial("terracotta");
  const iron = getArenaMaterial("wroughtIron");
  const brass = getArenaMaterial("brass");

  // Harbor hills & distant ocean water framing the rooftop courtyard
  grp.add(buildExteriorHorizon({ groundHex: "#557d5a", ridgeHex: "#43645c", farHex: "#7695b2", waterHex: "#246c8e" }));
  const harborWaterMat = createAnimatedWaterMaterial({ colorHex: "#25789b", opacity: 0.9, repeat: 8 });
  const harborWater = new THREE.Mesh(new THREE.RingGeometry(21, 95, 48).rotateX(-Math.PI / 2), harborWaterMat);
  harborWater.position.y = -2.2;
  grp.add(harborWater);

  // Carved-limestone rooftop courtyard terrace (radius ~18.5m square with timber pergola corners)
  const floorGeo = applyWorldBoxUVs(new THREE.BoxGeometry(36, 1.2, 36), 2.2);
  disposables.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, limestone);
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  grp.add(floor);

  // Timber deck promenade ring around central fountain
  const deckGeo = applyWorldBoxUVs(new THREE.BoxGeometry(12, 0.14, 12), 1.8);
  disposables.push(deckGeo);
  const deck = new THREE.Mesh(deckGeo, timber);
  deck.position.y = 0.04;
  deck.receiveShadow = true;
  grp.add(deck);

  // Balustrade parapet walls + ornate wrought-iron railings overlooking Victoria Harbour hills
  const wallGeoH = applyWorldBoxUVs(new THREE.BoxGeometry(36, 1.05, 0.75), 1.8);
  const wallGeoV = applyWorldBoxUVs(new THREE.BoxGeometry(0.75, 1.05, 36), 1.8);
  const railBarH = new THREE.BoxGeometry(35.6, 0.06, 0.08);
  const railBarV = new THREE.BoxGeometry(0.08, 0.06, 35.6);
  const picketGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6);
  disposables.push(wallGeoH, wallGeoV, railBarH, railBarV, picketGeo);
  for (const sz of [-17.6, 17.6]) {
    const w = new THREE.Mesh(wallGeoH, limestone);
    w.position.set(0, 0.52, sz);
    w.castShadow = true;
    w.receiveShadow = true;
    const topRail = new THREE.Mesh(railBarH, iron);
    topRail.position.set(0, 1.56, sz);
    grp.add(w, topRail);
    for (let px = -16.5; px <= 16.5; px += 1.5) {
      const pk = new THREE.Mesh(picketGeo, iron);
      pk.position.set(px, 1.3, sz);
      grp.add(pk);
    }
  }
  for (const sx of [-17.6, 17.6]) {
    const w = new THREE.Mesh(wallGeoV, limestone);
    w.position.set(sx, 0.52, 0);
    w.castShadow = true;
    w.receiveShadow = true;
    const topRail = new THREE.Mesh(railBarV, iron);
    topRail.position.set(sx, 1.56, 0);
    grp.add(w, topRail);
    for (let pz = -16.5; pz <= 16.5; pz += 1.5) {
      const pk = new THREE.Mesh(picketGeo, iron);
      pk.position.set(sx, 1.3, pz);
      grp.add(pk);
    }
  }

  // Warm swaying overhead string-lantern posts flanking the central terrace
  const postGeo = new THREE.CylinderGeometry(0.06, 0.085, 3.3, 8);
  const bulbGeo = new THREE.SphereGeometry(0.095, 8, 6);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xffa726, emissiveIntensity: 1.55, roughness: 0.25 });
  disposables.push(postGeo, bulbGeo, bulbMat);
  const lanternCorners = [[-6.4, -6.4], [6.4, -6.4], [6.4, 6.4], [-6.4, 6.4]];
  const stringBulbs = [];
  for (let i = 0; i < lanternCorners.length; i += 1) {
    const [lx, lz] = lanternCorners[i];
    const post = new THREE.Mesh(postGeo, iron);
    post.position.set(lx, 1.65, lz);
    post.castShadow = true;
    grp.add(post);
    colliders.push({ minX: lx - 0.22, maxX: lx + 0.22, minZ: lz - 0.22, maxZ: lz + 0.22, maxY: 3.4 });

    const [nx, nz] = lanternCorners[(i + 1) % lanternCorners.length];
    for (let bIdx = 1; bIdx <= 5; bIdx += 1) {
      const u = bIdx / 6;
      const sag = Math.sin(u * Math.PI) * 0.36;
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      const bx = lx + (nx - lx) * u;
      const bz = lz + (nz - lz) * u;
      const by = 3.18 - sag;
      bulb.position.set(bx, by, bz);
      grp.add(bulb);
      stringBulbs.push({ mesh: bulb, y0: by, ph: i * 1.7 + bIdx * 0.8 });
    }
  }

  // Mini Warm-Up Parkour & Stepping-Stone Course along the East Harbor Terrace (x = 11..14.6, z = 0.8..11.2)
  const stepSpecs = [
    [11.2, 1.8, 0.95, 0.32],
    [12.8, 3.6, 0.9, 0.62],
    [11.4, 5.5, 0.9, 0.92],
    [13.2, 7.3, 0.95, 1.22]
  ];
  for (const [sx, sz, rad, topY] of stepSpecs) {
    const pGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(rad, rad * 1.06, topY, 16), 1.4);
    const capGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(rad + 0.06, rad + 0.06, 0.1, 16), 1.2);
    disposables.push(pGeo, capGeo);
    const pillar = new THREE.Mesh(pGeo, limestone);
    pillar.position.set(sx, topY * 0.5, sz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, timber);
    cap.position.set(sx, topY - 0.02, sz);
    cap.receiveShadow = true;
    grp.add(pillar, cap);
    platforms.push({ minX: sx - rad * 0.88, maxX: sx + rad * 0.88, minZ: sz - rad * 0.88, maxZ: sz + rad * 0.88, topY });
    if (topY > 0.95) {
      // Block ground-level players (y=0) from walking inside tall stepping stones while allowing step-up from prior stone
      colliders.push({ minX: sx - rad, maxX: sx + rad, minZ: sz - rad, maxZ: sz + rad, maxY: 0.96 });
    }
  }
  // Elevated timber balance beam leading from highest stepping stone to south lookout platform!
  const beamGeo = applyWorldBoxUVs(new THREE.BoxGeometry(0.95, 0.18, 3.6), 1.4);
  const endDeckGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(1.35, 1.42, 1.25, 18), 1.5);
  const endCapGeo = applyWorldBoxUVs(new THREE.CylinderGeometry(1.42, 1.42, 0.1, 18), 1.2);
  disposables.push(beamGeo, endDeckGeo, endCapGeo);
  const beam = new THREE.Mesh(beamGeo, timber);
  beam.position.set(13.2, 1.18, 9.6);
  beam.castShadow = true;
  const endDeck = new THREE.Mesh(endDeckGeo, limestone);
  endDeck.position.set(13.2, 0.625, 12.0);
  endDeck.castShadow = true;
  endDeck.receiveShadow = true;
  const endCap = new THREE.Mesh(endCapGeo, timber);
  endCap.position.set(13.2, 1.23, 12.0);
  endCap.receiveShadow = true;
  grp.add(beam, endDeck, endCap);
  platforms.push({ minX: 12.68, maxX: 13.72, minZ: 7.8, maxZ: 11.4, topY: 1.28 });
  platforms.push({ minX: 11.95, maxX: 14.45, minZ: 10.75, maxZ: 13.25, topY: 1.28 });
  // Solid ground collider so ground-level players cannot clip inside the 1.25m lookout cylinder (skipped when curY >= 1.06 on beam/deck)
  colliders.push({ minX: 11.78, maxX: 14.62, minZ: 10.58, maxZ: 13.42, maxY: 1.18 });

  // Practice Spring-Hop Pad at the start of the warm-up parkour course!
  const hopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.95, 0.14, 18), brass);
  hopBase.position.set(9.4, 0.07, 1.6);
  const hopRim = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.74, 18).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4 })
  );
  hopRim.position.set(9.4, 0.16, 1.6);
  disposables.push(hopBase.geometry, hopRim.geometry, hopRim.material);
  grp.add(hopBase, hopRim);
  effectZones.push((px, py, pz) => {
    if (Math.hypot(px - 9.4, pz - 1.6) <= 0.98 && py < 0.7) {
      return { triggerBoost: true, boostMult: 1.42, boostDur: 2.2, triggerHop: true, jumpVel: 6.2, label: "WARM-UP PARKOUR HOP!", kind: "boost" };
    }
    return null;
  });

  // Central tiered fountain with animated water caustics
  const fountain = buildTieredFountain({ stoneMat: limestone, radius: 2.5 });
  grp.add(fountain.group);
  colliders.push({ minX: -2.55, maxX: 2.55, minZ: -2.55, maxZ: 2.55 });
  // Courtyard Party Guide Helper standing post collider
  colliders.push({ minX: -3.32, maxX: -2.48, minZ: 3.68, maxZ: 4.52 });
  animators.push((dt, t) => {
    fountain.update(dt, t);
    harborWaterMat.map.offset.x = (t * 0.02) % 1;
    harborWaterMat.bumpMap.offset.y = (t * 0.03) % 1;
  });

  // Sculpted stone portal archways with animated miniature 3D dioramas & raised overhead signboards (100% clear of keystones!)
  const portalMatList = [];
  const portalDiscs = [];
  const portalDioramas = [];
  const pickPortalArena = (id, fallbackIdx) => PLAYGROUND_ARENA_BY_ID[id] || PLAYGROUND_ARENAS[fallbackIdx % PLAYGROUND_ARENAS.length];
  const portalSpecs = [
    [-9.5, -14.5, 0, pickPortalArena("cobblestone_square", 0)],
    [0, -14.5, 0, pickPortalArena("canopy_village", 5)],
    [9.5, -14.5, 0, pickPortalArena("volcanic_jungle", 4)],
    [-14.5, -5.5, Math.PI / 2, pickPortalArena("whitestone_citadel", 6)],
    [14.5, -5.5, -Math.PI / 2, pickPortalArena("frostfjord_harbor", 9)],
    [-14.5, 5.5, Math.PI / 2, pickPortalArena("clockwork_courtyard", 10)]
  ];
  portalSpecs.forEach(([px, pz, ry, arenaMeta], idx) => {
    const arch = buildStoneArchway({ width: 4.1, height: 3.75, depth: 0.9, stoneMat: limestone, lanterns: true });
    arch.position.set(px, 0, pz);
    arch.rotation.y = ry;
    const pTex = makeArenaPortalTexture(arenaMeta);
    const pMat = new THREE.MeshBasicMaterial({
      map: pTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    portalMatList.push({ mat: pMat, ph: idx });
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.68, 1.16, 32), pMat);
    disc.position.set(0, 1.85, 0);
    portalDiscs.push(disc);
    arch.add(disc);

    // Animated miniature 3D landmark diorama floating inside each archway!
    const diorama = buildMiniArenaDiorama(arenaMeta.id, arenaMeta.accentHex);
    diorama.group.position.set(0, 1.78, 0);
    arch.add(diorama.group);
    portalDioramas.push(diorama);

    // Overhead carved signboard mounted at y = 4.96 (well above the y = 4.29 stone keystone!)
    const sign = buildArchSignboard(arenaMeta.name, arenaMeta.accentHex);
    sign.position.set(0, 4.96, 0);
    arch.add(sign);

    grp.add(arch);
    if (ry === 0) {
      colliders.push({ minX: px - 2.0, maxX: px + 2.0, minZ: pz - 0.5, maxZ: pz + 0.5 });
    } else {
      colliders.push({ minX: px - 0.5, maxX: px + 0.5, minZ: pz - 2.0, maxZ: pz + 2.0 });
    }
  });

  // Swaying potted ornamental courtyard trees (positioned cleanly in corners well clear of the parkour lookout deck!)
  const potPts = [[0, 0], [0.48, 0], [0.64, 0.68], [0.56, 0.76], [0.46, 0.76], [0.42, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const potGeo = applyWorldBoxUVs(new THREE.LatheGeometry(potPts, 18), 0.9);
  const soilGeo = new THREE.CylinderGeometry(0.47, 0.44, 0.08, 16);
  const soilMat = getArenaMaterial("mudSludge");
  disposables.push(potGeo, soilGeo);
  const trees = [];
  for (const [tx, tz, s] of [[-14.8, 14.2, 1], [15.4, 15.0, 2], [-6.5, 13.8, 3], [6.5, 13.8, 4]]) {
    const pot = new THREE.Mesh(potGeo, terracotta);
    pot.position.set(tx, 0, tz);
    pot.castShadow = true;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.set(tx, 0.64, tz);
    grp.add(pot, soil);
    const tr = buildSplineTree({ kind: "oak", seed: 20 + s, height: 3.1 });
    tr.group.position.set(tx, 0.62, tz);
    tr.group.scale.setScalar(0.65);
    grp.add(tr.group);
    colliders.push({ minX: tx - 0.7, maxX: tx + 0.7, minZ: tz - 0.7, maxZ: tz + 0.7 });
    trees.push(tr);
  }
  animators.push((_dt, t) => {
    WIND_TIME_UNIFORM.value = t;
    portalMatList.forEach((p, idx) => {
      p.mat.opacity = 0.52 + Math.sin(t * 2.2 + p.ph) * 0.14;
      if (portalDiscs[idx]) portalDiscs[idx].rotation.z = t * 0.45 * (idx % 2 === 0 ? 1 : -1);
    });
    portalDioramas.forEach((d, idx) => {
      d.turntable.rotation.y = t * 0.72 + idx;
      d.group.position.y = 1.78 + Math.sin(t * 1.8 + idx) * 0.05;
    });
    stringBulbs.forEach((b) => {
      b.mesh.position.y = b.y0 + Math.sin(t * 1.9 + b.ph) * 0.025;
    });
    trees.forEach((tr, idx) => {
      if (tr.canopy) tr.canopy.rotation.z = Math.sin(t * 1.3 + idx) * 0.03;
    });
  });

  const mood = {
    top: "#3b7ec9",
    horizon: "#c6dff4",
    bottom: "#617266",
    fog: "#c8dce9",
    fogDensity: 0.0075,
    sunCol: "#fff3d4",
    sunI: 1.72,
    hemiTop: "#d8eeff",
    hemiBot: "#786c58",
    hemiI: 0.78,
    exposure: 0.92,
    bloomStrength: 0.22,
    bloomThreshold: 1.18
  };

  const getGroundY = (x, z, curY = 0) => {
    let best = 0;
    for (const p of platforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
        if (p.topY <= curY + 0.95 && p.topY > best) best = p.topY;
      }
    }
    return best;
  };

  const sampleEffects = (x, y, z) => {
    for (const fn of effectZones) {
      const hit = fn(x, y, z);
      if (hit) return hit;
    }
    return null;
  };

  const resolveMovement = (prev, next, radius = 0.38) => {
    let x = clamp(next.x, -16.8, 16.8);
    let z = clamp(next.z, -16.8, 16.8);
    const curY = (prev.y || 0) + (prev.hopOffset || 0);
    for (const c of colliders) {
      if (c.maxY && curY >= c.maxY - 0.12) continue;
      const cx = clamp(x, c.minX, c.maxX);
      const cz = clamp(z, c.minZ, c.maxZ);
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          x += (dx / d) * (radius - d);
          z += (dz / d) * (radius - d);
        } else {
          const left = Math.abs(x - c.minX);
          const right = Math.abs(c.maxX - x);
          const top = Math.abs(z - c.minZ);
          const bot = Math.abs(c.maxZ - z);
          const minD = Math.min(left, right, top, bot);
          if (minD === left) x = c.minX - radius;
          else if (minD === right) x = c.maxX + radius;
          else if (minD === top) z = c.minZ - radius;
          else z = c.maxZ + radius;
        }
      }
    }
    const cx = clamp(x, -16.8, 16.8);
    const cz = clamp(z, -16.8, 16.8);
    return { x: cx, y: getGroundY(cx, cz, curY), z: cz };
  };

  return {
    arenaId: "courtyard_lobby",
    group: grp,
    mood,
    resolveMovement,
    getGroundY,
    sampleEffects,
    getSurfaceAt: (x, z, y = 0) => ((Math.abs(x) < 6 && Math.abs(z) < 6) || y > 0.2 ? "timber" : "cobblestone"),
    isNearCover: () => false,
    update: (dt, t) => animators.forEach((fn) => fn(dt, t)),
    dispose: () => disposables.forEach((d) => d.dispose && d.dispose())
  };
}

/* ========================================================================= */
/* Playground 3D World Orchestrator                                          */
/* ========================================================================= */

const COURTYARD_GUIDE_POS = { x: -2.9, y: 0, z: 4.1, defaultYaw: 0.68 };

export class PlaygroundWorld3D {
  constructor({ canvas, audio = null, onFootstep = null, onGuideInteract = null } = {}) {
    this.canvas = canvas;
    this.audio = audio;
    this.onFootstep = onFootstep || (() => {});
    this.onGuideInteract = onGuideInteract || (() => {});

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    if (!this.renderer.getContext()) throw new Error("WebGL unavailable");
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.93;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xcce0ee, 0.0075);
    this.camera = new THREE.PerspectiveCamera(54, 1, 0.1, 540);

    this._buildLights();
    this._buildSky();

    this.renderPipeline = new PlaygroundRenderPipeline({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera
    });

    this.clock = 0;
    this.running = false;
    this.raf = 0;
    this.lastT = 0;
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.sprinting = false;
    this.crouching = false;

    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDist = 7.4;
    this.camPos = new THREE.Vector3(0, 4, 14);
    this.camLook = new THREE.Vector3(0, 1.1, 6);

    this.selfPlayer = {
      loginId: "",
      label: "",
      x: 0,
      y: 0,
      z: 7,
      vx: 0,
      vz: 0,
      vy: 0,
      hopOffset: 0,
      yaw: Math.PI,
      speed: 0,
      sprinting: false,
      crouching: false,
      roleState: "runner",
      frozen: false,
      burnt: false,
      boosted: false,
      burnStunUntil: 0,
      burnImmunityUntil: 0,
      boostUntil: 0,
      boostMult: 1,
      boostLabel: "",
      thawProgress: 0,
      hasCrown: false,
      stepDist: 0
    };
    this.activeEffectHud = { label: "", kind: "" };
    this.pendingEffectSfx = "";
    this.selfAvatar = buildExplorerAvatar({ loginId: "self", label: "", isSelf: true });
    this.selfAvatar.group.position.set(0, 0, 7);
    this.scene.add(this.selfAvatar.group);

    this.guideYaw = COURTYARD_GUIDE_POS.defaultYaw;
    this.guideAvatar = buildExplorerAvatar({
      loginId: "party_guide_helper",
      label: "Party Guide \u00b7 Helper",
      isGuide: true
    });
    this.guideAvatar.group.position.set(COURTYARD_GUIDE_POS.x, COURTYARD_GUIDE_POS.y, COURTYARD_GUIDE_POS.z);
    this.guideAvatar.group.rotation.y = this.guideYaw;
    this.scene.add(this.guideAvatar.group);

    this.remoteAvatars = new Map();
    this.pulseRings = [];
    this.fxParticles = [];
    this._lastSplashAt = 0;
    this._lastRustleAt = 0;
    this._lastDustAt = 0;
    this._prevSpeed = 0;
    this.currentFloorLabel = "1F";
    this.isIndoors = false;
    this.inBasement = false;
    this.nearestPrompt = null;
    this.pendingActionMsg = "";
    this.flyover = { active: false, elapsed: 0, duration: 2.5, arenaHalf: 65 };

    // Final-20s subtle glowing directional compass ring around selfPlayer
    this.compassGrp = new THREE.Group();
    const compRing = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.74, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    const compArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.36, 4).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85, depthWrite: false })
    );
    compArrow.position.set(0, 0.04, 0.92);
    this.compassRingMat = compRing.material;
    this.compassArrowMat = compArrow.material;
    this.compassGrp.add(compRing, compArrow);
    this.compassGrp.visible = false;
    this.scene.add(this.compassGrp);
    this.compassTarget = null;

    this.worldCrown = createGoldenCrownMesh();
    this.worldCrown.scale.setScalar(1.35);
    this.worldCrown.visible = false;
    this.scene.add(this.worldCrown);

    this.activeWorld = null;
    this.enterCourtyardLobby();
    this._bindInput();
    this._resize();

    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    this._onContextLost = (e) => {
      e.preventDefault();
      this._stopLoop();
    };
    this._onContextRestored = () => {
      if (this.renderPipeline) this.renderPipeline._composerFailed = true;
      if (!document.hidden) this._startLoop();
    };
    this._onPageHide = () => {
      this.dispose();
    };
    this.canvas.addEventListener("webglcontextlost", this._onContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this._onContextRestored, false);
    window.addEventListener("pagehide", this._onPageHide);
    this._onVis = () => {
      if (document.hidden) {
        this._stopLoop();
        if (this.audio) this.audio.setPaused(true);
      } else {
        if (this.audio) this.audio.setPaused(false);
        this._startLoop();
      }
    };
    document.addEventListener("visibilitychange", this._onVis);
    if (!document.hidden) this._startLoop();
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0xd8eeff, 0x786c58, 0.94);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff3d4, 2.3);
    this.sun.castShadow = true;
    const isTouch = typeof navigator !== "undefined" && ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent || ""));
    const mapRes = isTouch ? 1024 : 1536;
    this.sun.shadow.mapSize.set(mapRes, mapRes);
    const d = 28;
    Object.assign(this.sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 120 });
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.028;
    this.sunDir = new THREE.Vector3(0.42, 0.82, 0.36).normalize();
    this.scene.add(this.sun, this.sun.target);
  }

  _buildSky() {
    this.skyUniforms = {
      uTop: { value: new THREE.Color("#3b7ec9") },
      uHorizon: { value: new THREE.Color("#cbe4f8") },
      uBottom: { value: new THREE.Color("#617266") },
      uSunDir: { value: this.sunDir.clone() },
      uSunCol: { value: new THREE.Color("#fff3d4") },
      uTime: { value: 0 },
      uCloudOpacity: { value: 0.38 },
      uStars: { value: 0.0 },
      uAurora: { value: 0.0 },
      uScatterBoost: { value: 1.0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(470, 28, 16), mat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }

  _applyMood(m) {
    this.skyUniforms.uTop.value.set(m.top);
    this.skyUniforms.uHorizon.value.set(m.horizon);
    this.skyUniforms.uBottom.value.set(m.bottom);
    this.skyUniforms.uSunCol.value.set(m.sunCol);
    this.skyUniforms.uCloudOpacity.value = m.cloudOpacity ?? 0.42;
    this.skyUniforms.uStars.value = m.stars ?? 0.0;
    this.skyUniforms.uAurora.value = m.aurora ?? 0.0;
    this.scene.fog.color.set(m.fog);
    this.scene.fog.density = m.fogDensity;
    this.scene.background = this.scene.fog.color;
    this.sun.color.set(m.sunCol);
    this.sun.intensity = m.sunI;
    this.hemi.color.set(m.hemiTop);
    this.hemi.groundColor.set(m.hemiBot);
    this.hemi.intensity = m.hemiI;
    this.renderer.toneMappingExposure = m.exposure ?? 0.93;
    if (this.renderPipeline) {
      this.renderPipeline.configureWorld({
        arenaId: this.activeWorld?.arenaId || "",
        mood: m,
        worldGroup: this.activeWorld?.group || null,
        sunLight: this.sun,
        hemiLight: this.hemi,
        skyUniforms: this.skyUniforms
      });
    }
  }

  _swapWorld(worldObj, spawn = { x: 0, y: 0, z: 7, yaw: Math.PI }, { playFlyover = false } = {}) {
    if (this.activeWorld) {
      this.scene.remove(this.activeWorld.group);
      this.activeWorld.dispose();
    }
    this.activeWorld = worldObj;
    this.scene.add(worldObj.group);
    this._applyMood(worldObj.mood);
    this.selfPlayer.x = spawn.x;
    this.selfPlayer.y = spawn.y || 0;
    this.selfPlayer.z = spawn.z;
    this.selfPlayer.yaw = spawn.yaw ?? Math.PI;
    this.selfPlayer.vx = 0;
    this.selfPlayer.vz = 0;
    this.selfPlayer.vy = 0;
    this.selfPlayer.hopOffset = 0;
    this.selfPlayer.burnStunUntil = 0;
    this.selfPlayer.burnImmunityUntil = 0;
    this.selfPlayer.boostUntil = 0;
    this.selfPlayer.boostMult = 1;
    this.selfPlayer.burnt = false;
    this.selfPlayer.boosted = false;
    this.selfPlayer.speed = 0;
    this.selfPlayer.climbAnim = null;
    this.selfPlayer.ziplineAnim = null;
    this.selfPlayer.squashTimer = 0;
    this.activeEffectHud = { label: "", kind: "" };
    this.pendingEffectSfx = "";
    this.pendingActionMsg = "";
    this.nearestPrompt = null;
    this.compassTarget = null;
    this.compassGrp.visible = false;
    this.selfAvatar.group.position.set(this.selfPlayer.x, this.selfPlayer.y, this.selfPlayer.z);
    this.selfAvatar.group.rotation.y = this.selfPlayer.yaw;
    this.selfAvatar.group.scale.set(1, 1, 1);
    this.worldCrown.visible = false;

    if (playFlyover) {
      this.flyover = {
        active: true,
        elapsed: 0,
        duration: 2.5,
        arenaHalf: worldObj.boundsHalf || 65
      };
    } else {
      this.flyover.active = false;
    }
  }

  setRenderStyle(styleId = "auto") {
    return this.renderPipeline ? this.renderPipeline.setRenderStyle(styleId) : "pbr_ultra";
  }

  setQualityPreset(qualityId = "auto") {
    return this.renderPipeline ? this.renderPipeline.setQualityPreset(qualityId) : "ultra";
  }

  getActiveRenderStyleId() {
    return this.renderPipeline ? this.renderPipeline.getActiveStyleId() : "pbr_ultra";
  }

  getActiveRenderStyleLabel() {
    return this.renderPipeline ? this.renderPipeline.getActiveStyleLabel() : "Physical PBR Ultra";
  }

  getCurrentFloorLabel() {
    return this.currentFloorLabel || "1F";
  }

  getMinimapData() {
    return this.activeWorld?.minimapData || null;
  }

  getNearestInteractPrompt() {
    return this.nearestPrompt;
  }

  consumeActionMessage() {
    const m = this.pendingActionMsg;
    this.pendingActionMsg = "";
    return m;
  }

  skipIntroFlyover() {
    if (this.flyover.active) {
      this.flyover.active = false;
      return true;
    }
    return false;
  }

  isFlyoverActive() {
    return Boolean(this.flyover.active);
  }

  setCompassTarget(target, colorHex = 0xfacc15) {
    this.compassTarget = target || null;
    if (this.compassTarget) {
      this.compassRingMat.color.setHex(colorHex);
      this.compassArrowMat.color.setHex(colorHex);
    } else {
      this.compassGrp.visible = false;
    }
  }

  triggerContextAction() {
    if (this.flyover.active) {
      this.flyover.active = false;
      return true;
    }
    if (this.isNearGuide(4.0)) {
      this.onGuideInteract();
      return true;
    }
    const sp = this.selfPlayer;
    if (sp.frozen || sp.blindfolded || sp.burnt || sp.climbAnim || sp.ziplineAnim) return false;
    const hit = this.activeWorld?.findNearestInteractable
      ? this.activeWorld.findNearestInteractable(sp.x, sp.y + sp.hopOffset, sp.z, this.clock)
      : null;
    if (!hit || !hit.item?.onTrigger) return false;
    const res = hit.item.onTrigger(sp, this.clock) || {};
    if (res.sfx) this.pendingEffectSfx = res.sfx;
    if (res.msg) this.pendingActionMsg = res.msg;

    if (res.climbTo) {
      sp.climbAnim = {
        elapsed: 0,
        duration: 0.46,
        x0: sp.x,
        y0: sp.y + sp.hopOffset,
        z0: sp.z,
        ladderX: res.climbTo.ladderX,
        ladderZ: res.climbTo.ladderZ,
        destX: res.climbTo.x,
        destY: res.climbTo.y,
        destZ: res.climbTo.z
      };
      sp.hopOffset = 0;
      sp.vy = 0;
    } else if (res.ziplineTo) {
      sp.ziplineAnim = {
        elapsed: 0,
        duration: res.ziplineTo.duration || 1.15,
        ...res.ziplineTo
      };
      sp.hopOffset = 0;
      sp.vy = 0;
    } else if (res.vaultTo) {
      sp.x = res.vaultTo.x;
      sp.y = res.vaultTo.y;
      sp.z = res.vaultTo.z;
      sp.vy = res.vaultTo.jumpVel || 5.2;
      sp.hopOffset = 0.12;
      sp.squashTimer = 0.36;
      if (res.boostMult) {
        sp.boostUntil = Math.max(sp.boostUntil, this.clock + (res.boostDur || 1.8));
        sp.boostMult = Math.max(sp.boostMult, res.boostMult);
        sp.boostLabel = "AGILITY SHORTCUT BOOST!";
      }
    } else if (res.teleportTo) {
      this.spawnSplashRipple(sp.x, sp.y + 0.08, sp.z, 0x38bdf8, 3.2, 0.55);
      sp.x = res.teleportTo.x;
      sp.y = res.teleportTo.y;
      sp.z = res.teleportTo.z;
      sp.hopOffset = 0;
      sp.vy = 0;
      this.spawnSplashRipple(sp.x, sp.y + 0.08, sp.z, 0xfacc15, 3.4, 0.6);
    }
    return true;
  }

  getActiveEffectState() {
    return this.activeEffectHud;
  }

  consumeEffectSfx() {
    if (this.activeWorld?.consumeWorldSfx) {
      const ws = this.activeWorld.consumeWorldSfx();
      if (ws && !this.pendingEffectSfx) this.pendingEffectSfx = ws;
    }
    const ev = this.pendingEffectSfx;
    this.pendingEffectSfx = "";
    return ev;
  }

  enterCourtyardLobby() {
    if (this.guideAvatar) this.guideAvatar.group.visible = true;
    this._swapWorld(buildCourtyardLobbyScene(), { x: 0, y: 0, z: 7, yaw: Math.PI }, { playFlyover: false });
  }

  enterArena(arenaId, spawn = { x: 0, y: 0, z: 12, yaw: Math.PI }) {
    if (this.guideAvatar) this.guideAvatar.group.visible = false;
    this._swapWorld(buildArenaScene(arenaId), spawn, { playFlyover: true });
  }

  setSelfIdentity(loginId, label) {
    if (!loginId) return;
    if (this.selfPlayer.loginId !== loginId) {
      this.scene.remove(this.selfAvatar.group);
      this.selfAvatar = buildExplorerAvatar({ loginId, label, isSelf: true });
      this.selfAvatar.group.position.set(this.selfPlayer.x, this.selfPlayer.y, this.selfPlayer.z);
      this.selfAvatar.group.rotation.y = this.selfPlayer.yaw;
      this.scene.add(this.selfAvatar.group);
    }
    this.selfPlayer.loginId = loginId;
    this.selfPlayer.label = label;
  }

  isNearGuide(maxDist = 3.8) {
    if (!this.guideAvatar || !this.guideAvatar.group.visible) return false;
    return Math.hypot(this.selfPlayer.x - COURTYARD_GUIDE_POS.x, this.selfPlayer.z - COURTYARD_GUIDE_POS.z) <= maxDist;
  }

  setSelfState(patch = {}) {
    Object.assign(this.selfPlayer, patch);
  }

  setJoystick(x, y) {
    this.joy.x = clamp(x, -1, 1);
    this.joy.y = clamp(y, -1, 1);
  }

  setSprinting(s) {
    this.sprinting = Boolean(s);
  }

  setCrouching(c) {
    this.crouching = Boolean(c);
  }

  spawnSplashRipple(x, y, z, colorHex = 0xdff6ff, maxScale = 2.5, maxAge = 0.65) {
    const geo = new THREE.RingGeometry(0.18, 0.28, 22).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    this.scene.add(m);
    this.pulseRings.push({ mesh: m, age: 0, maxAge, grow: maxScale, baseAlpha: 0.68 });
  }

  spawnLeafRustle(x, y, z) {
    const leafGeo = new THREE.PlaneGeometry(0.11, 0.07);
    const leafMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + this.clock * 2.1;
      const m = new THREE.Mesh(leafGeo, leafMat);
      m.position.set(x + Math.cos(a) * 0.25, y + 0.55 + (i % 2) * 0.2, z + Math.sin(a) * 0.25);
      m.rotation.set(a, a * 0.7, i);
      this.scene.add(m);
      this.fxParticles.push({
        mesh: m,
        vx: Math.cos(a) * 0.85,
        vy: 1.15 + (i % 2) * 0.4,
        vz: Math.sin(a) * 0.85,
        age: 0,
        maxAge: 0.62,
        sharedMat: i > 0,
        sharedGeo: i > 0
      });
    }
  }
  spawnPulseRing(x, y, z) {
    const geo = new THREE.RingGeometry(0.4, 0.8, 36).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, (y || 0) + 0.14, z);
    this.scene.add(m);
    this.pulseRings.push({ mesh: m, age: 0, maxAge: 1.15, grow: 20, baseAlpha: 0.88 });
  }

  syncWorldCrown(crown) {
    if (!crown || crown.carrierId) {
      this.worldCrown.visible = false;
      return;
    }
    this.worldCrown.visible = true;
    this.worldCrown.position.set(crown.x, (crown.y || 1.0) + Math.sin(this.clock * 3.2) * 0.14, crown.z);
    this.worldCrown.rotation.y = this.clock * 1.8;
  }

  syncRemotePeers(peersMap, { hideSeekActive = false, selfRoleState = "runner" } = {}) {
    const keep = new Set();
    for (const [key, peer] of peersMap.entries()) {
      keep.add(key);
      let entry = this.remoteAvatars.get(key);
      if (!entry) {
        const av = buildExplorerAvatar({ loginId: peer.loginId, label: peer.label, isSelf: false });
        this.scene.add(av.group);
        entry = { av, lastYaw: peer.yaw || 0 };
        this.remoteAvatars.set(key, entry);
      }
      entry.av.group.position.set(peer.x, peer.y || 0, peer.z);
      entry.av.group.rotation.y = peer.yaw || 0;

      const dist = Math.hypot(peer.x - this.selfPlayer.x, peer.z - this.selfPlayer.z);
      const nearCover = this.activeWorld?.isNearCover(peer.x, peer.z);
      const inFoliage = this.activeWorld?.isInFoliage ? this.activeWorld.isInFoliage(peer.x, peer.z) : false;
      const hideNameplate =
        hideSeekActive &&
        selfRoleState === "seeker" &&
        peer.roleState === "hider" &&
        !peer.revealed &&
        ((peer.crouching && (nearCover || dist > 6.5)) || (inFoliage && (peer.crouching || dist > 3.2)));

      entry.turnRate = (peer.yaw - entry.lastYaw) * 10;
      entry.lastYaw = peer.yaw;
      entry.state = { ...peer, hideNameplate, turnRate: entry.turnRate };
    }

    for (const [key, entry] of this.remoteAvatars.entries()) {
      if (!keep.has(key)) {
        this.scene.remove(entry.av.group);
        this.remoteAvatars.delete(key);
      }
    }
  }

  isSelfNearCover() {
    return Boolean(this.activeWorld?.isNearCover(this.selfPlayer.x, this.selfPlayer.z));
  }

  _bindInput() {
    this._onKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "shift") this.sprinting = true;
      if (k === "c" || k === "control") this.crouching = true;
      if ((k === " " || k === "escape") && this.flyover.active) {
        this.flyover.active = false;
      }
      if (k === "e" && !e.repeat) {
        this.triggerContextAction();
      }
    };
    this._onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === "shift") this.sprinting = false;
      if (k === "c" || k === "control") this.crouching = false;
    };
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);

    let dragId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    this.canvas.addEventListener("pointerdown", (e) => {
      dragId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (dragId !== e.pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = clamp(this.camPitch + dy * 0.0045, 0.16, 0.92);
    });
    window.addEventListener("pointerup", (e) => {
      if (dragId !== e.pointerId) return;
      dragId = null;
      if (
        e.target === this.canvas &&
        Math.hypot(e.clientX - startX, e.clientY - startY) < 9 &&
        this._hitTestGuideScreen(e.clientX, e.clientY)
      ) {
        this.onGuideInteract();
      }
    });
    this.canvas.addEventListener("wheel", (e) => {
      this.camDist = clamp(this.camDist + e.deltaY * 0.004, 4.5, 13.5);
    }, { passive: true });
  }

  _hitTestGuideScreen(clientX, clientY) {
    if (!this.guideAvatar || !this.guideAvatar.group.visible) return false;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const pMid = new THREE.Vector3(COURTYARD_GUIDE_POS.x, 1.08, COURTYARD_GUIDE_POS.z).project(this.camera);
    if (pMid.z < -1 || pMid.z > 1) return false;
    const sx = rect.left + (pMid.x * 0.5 + 0.5) * rect.width;
    const sy = rect.top + (-pMid.y * 0.5 + 0.5) * rect.height;
    const camDist = this.camera.position.distanceTo(this.guideAvatar.group.position);
    const scale = clamp(8.5 / Math.max(2.5, camDist), 0.55, 1.8);
    return Math.abs(clientX - sx) <= 62 * scale && Math.abs(clientY - sy) <= 96 * scale;
  }

  _resize() {
    const w = Math.max(2, this.canvas.clientWidth || window.innerWidth || 800);
    const h = Math.max(2, this.canvas.clientHeight || window.innerHeight || 600);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.renderPipeline) {
      this.renderPipeline.setSize(w, h);
    } else {
      this.renderer.setSize(w, h, false);
    }
  }

  _startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastT = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
      this.lastT = now;
      try {
        this._step(dt);
      } catch (err) {
        if (!this._loggedStepErr) {
          this._loggedStepErr = true;
          if (typeof console !== "undefined") console.error("[PlaygroundWorld3D] step error:", err);
        }
      }
      try {
        if (this.renderPipeline) {
          this.renderPipeline.render();
        } else {
          this.renderer.render(this.scene, this.camera);
        }
      } catch (err) {
        if (!this._loggedRenderErr) {
          this._loggedRenderErr = true;
          if (typeof console !== "undefined") console.error("[PlaygroundWorld3D] render error:", err);
        }
        try {
          this.renderer.setRenderTarget(null);
          this.renderer.render(this.scene, this.camera);
        } catch (_) {}
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  _stopLoop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  _step(dt) {
    this.clock += dt;
    if (this.skyUniforms) this.skyUniforms.uTime.value = this.clock;

    // 1. Player movement input
    let ix = this.joy.x;
    let iz = this.joy.y;
    if (this.keys.has("w") || this.keys.has("arrowup")) iz -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) iz += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) ix -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) ix += 1;
    const len = Math.hypot(ix, iz);
    if (len > 1) {
      ix /= len;
      iz /= len;
    }

    const sp = this.selfPlayer;
    const fx = this.activeWorld?.sampleEffects ? this.activeWorld.sampleEffects(sp.x, sp.y, sp.z, this.clock) : null;

    // Smooth dynamic weather fog blending (e.g. Sunstone Oasis Sandstorms)
    if (fx && fx.fogDensity !== undefined) {
      this.scene.fog.density += (fx.fogDensity - this.scene.fog.density) * Math.min(1, dt * 2.4);
      if (fx.fogHex) {
        this._tmpFogCol = this._tmpFogCol || new THREE.Color();
        this._tmpFogCol.set(fx.fogHex);
        this.scene.fog.color.lerp(this._tmpFogCol, Math.min(1, dt * 2.4));
        this.scene.background = this.scene.fog.color;
      }
    }

    // Trigger burn-stun (lava / cinder hazard) with post-burn recovery immunity
    if (fx?.triggerBurn && !sp.frozen && this.clock >= sp.burnImmunityUntil) {
      const dur = fx.burnDur || 2.0;
      sp.burnStunUntil = this.clock + dur;
      sp.burnImmunityUntil = sp.burnStunUntil + 2.2;
      sp.vx = 0;
      sp.vz = 0;
      this.pendingEffectSfx = "burn";
    }

    // Trigger speed boost / spring vault hop / bouncy giant toadstool launch
    if (fx?.triggerBoost && !sp.frozen && this.clock >= sp.burnStunUntil) {
      if (this.clock >= sp.boostUntil - 0.35) {
        this.pendingEffectSfx = fx.triggerBounce ? "bounce" : fx.triggerHop ? "hop" : "boost";
      }
      sp.boostUntil = Math.max(sp.boostUntil, this.clock + (fx.boostDur || 3.0));
      sp.boostMult = Math.max(this.clock < sp.boostUntil ? sp.boostMult : 1, fx.boostMult || 1.45);
      sp.boostLabel = fx.label || "SPEED BOOST!";
    }
    if (fx?.triggerHop && sp.hopOffset <= 0.08 && !sp.frozen && this.clock >= sp.burnStunUntil) {
      sp.vy = fx.jumpVel || 5.4;
      sp.squashTimer = 0.42;
      this.pendingEffectSfx = fx.triggerBounce ? "bounce" : "hop";
    }
    if (fx?.triggerSlow && !this._wasInSlow) {
      if (!this.pendingEffectSfx) this.pendingEffectSfx = "slow";
    }
    this._wasInSlow = Boolean(fx?.triggerSlow);

    sp.burnt = this.clock < sp.burnStunUntil;
    sp.boosted = !sp.burnt && this.clock < sp.boostUntil;

    if (sp.burnt) {
      const rem = Math.max(0.1, sp.burnStunUntil - this.clock).toFixed(1);
      this.activeEffectHud = { label: `BURNT - STATIC (${rem}s)`, kind: "burn" };
    } else if (sp.boosted) {
      this.activeEffectHud = { label: sp.boostLabel || "SPEED BOOST!", kind: "boost" };
    } else if (fx?.label) {
      this.activeEffectHud = { label: fx.label, kind: fx.kind || "water" };
    } else {
      this.activeEffectHud = { label: "", kind: "" };
    }

    // Skippable flyover skips immediately if player pushes stick/WASD after 0.35s grace
    if (this.flyover.active) {
      this.flyover.elapsed += dt;
      if ((len > 0.25 && this.flyover.elapsed > 0.35) || this.flyover.elapsed >= this.flyover.duration) {
        this.flyover.active = false;
      }
    }

    // Special vertical kinematics: Ladder/Rope Climbing & Ziplining override standard XZ walk
    let isClimbing = false;
    let isZiplining = false;
    if (sp.climbAnim) {
      isClimbing = true;
      sp.climbAnim.elapsed += dt;
      const u = clamp(sp.climbAnim.elapsed / sp.climbAnim.duration, 0, 1);
      const smooth = u * u * (3 - 2 * u);
      sp.x = sp.climbAnim.ladderX + (sp.climbAnim.destX - sp.climbAnim.ladderX) * Math.pow(u, 3);
      sp.z = sp.climbAnim.ladderZ + (sp.climbAnim.destZ - sp.climbAnim.ladderZ) * Math.pow(u, 3);
      sp.y = sp.climbAnim.y0 + (sp.climbAnim.destY - sp.climbAnim.y0) * smooth;
      sp.vx = 0;
      sp.vz = 0;
      sp.speed = 0;
      if (u >= 1) sp.climbAnim = null;
    } else if (sp.ziplineAnim) {
      isZiplining = true;
      sp.ziplineAnim.elapsed += dt;
      const u = clamp(sp.ziplineAnim.elapsed / sp.ziplineAnim.duration, 0, 1);
      const sag = Math.sin(u * Math.PI) * 0.45;
      sp.x = sp.ziplineAnim.x0 + (sp.ziplineAnim.x1 - sp.ziplineAnim.x0) * u;
      sp.z = sp.ziplineAnim.z0 + (sp.ziplineAnim.z1 - sp.ziplineAnim.z0) * u;
      sp.y = sp.ziplineAnim.y0 + (sp.ziplineAnim.y1 - sp.ziplineAnim.y0) * u - sag + 0.3 * (1 - u);
      sp.yaw = Math.atan2(sp.ziplineAnim.x1 - sp.ziplineAnim.x0, sp.ziplineAnim.z1 - sp.ziplineAnim.z0);
      sp.vx = 0;
      sp.vz = 0;
      sp.speed = PG_SPRINT_SPEED;
      if (u >= 1) {
        sp.y = sp.ziplineAnim.y1;
        sp.ziplineAnim = null;
        sp.squashTimer = 0.3;
      }
    }

    const lockedMove = Boolean(sp.frozen || sp.blindfolded || sp.burnt || isClimbing || isZiplining);
    if (lockedMove) {
      ix = 0;
      iz = 0;
    }

    const sprintNow = this.sprinting && !this.crouching && !lockedMove && len > 0.05;
    let moveSpeed = sprintNow ? PG_SPRINT_SPEED : PG_BASE_SPEED;
    if (sp.roleState === "it" || sp.roleState === "seeker" || sp.roleState === "shadow" || sp.roleState === "tagger") {
      moveSpeed *= PG_IT_SPEED_MULT;
    }
    if (sp.hasCrown) moveSpeed *= PG_CROWN_SPEED_MULT;
    if (this.crouching) moveSpeed *= PG_CROUCH_SPEED_MULT;
    if (fx?.speedMult) moveSpeed *= fx.speedMult;
    if (sp.boosted) moveSpeed *= sp.boostMult;

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const wx = ix * cosY + iz * sinY;
    const wz = -ix * sinY + iz * cosY;

    let turnRate = 0;
    const desVx = len > 0.05 && !lockedMove ? wx * moveSpeed : 0;
    const desVz = len > 0.05 && !lockedMove ? wz * moveSpeed : 0;
    const slip = !lockedMove ? (typeof fx?.slippery === "number" ? fx.slippery : fx?.slippery ? 0.75 : 0) : 0;

    if (slip > 0) {
      // Ultra-slippery Glacier Ice (slip=1.0 -> wide skating drift & long low-friction coasting!) & Polished Marble
      const steerGrip = 0.88 + (1 - slip) * 2.2;
      const coastDrag = 0.22 + (1 - slip) * 1.3;
      const traction = len > 0.05 ? steerGrip : coastDrag;
      sp.vx += (desVx - sp.vx) * Math.min(1, dt * traction);
      sp.vz += (desVz - sp.vz) * Math.min(1, dt * traction);
      sp._iceCarry = 1;
    } else if (sp._iceCarry > 0.02 && !lockedMove) {
      // Smooth off-ice momentum bleed when skating onto snow or timber
      sp.vx += (desVx - sp.vx) * Math.min(1, dt * 8.0);
      sp.vz += (desVz - sp.vz) * Math.min(1, dt * 8.0);
      sp._iceCarry = Math.max(0, sp._iceCarry - dt * 4.0);
    } else {
      sp.vx = desVx;
      sp.vz = desVz;
      sp._iceCarry = 0;
    }

    if (len > 0.05 && !lockedMove) {
      const targetYaw = Math.atan2(wx, wz);
      let diff = (targetYaw - sp.yaw) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      turnRate = diff * (slip > 0.8 ? 13 : 10);
      sp.yaw += diff * Math.min(1, dt * (slip > 0 ? 4.8 + (1 - slip) * 5.5 : 14));
    }

    const pushVx = lockedMove ? 0 : (fx?.pushX || 0);
    const pushVz = lockedMove ? 0 : (fx?.pushZ || 0);
    const totVx = sp.vx + pushVx;
    const totVz = sp.vz + pushVz;
    sp.speed = Math.hypot(sp.vx, sp.vz);
    sp.sprinting = sprintNow;
    sp.crouching = this.crouching && !lockedMove;

    // Vertical spring-hop, toadstool launch & ledge drop gravity integration
    const prevHop = sp.hopOffset;
    if (!isClimbing && !isZiplining && (sp.hopOffset > 0 || sp.vy !== 0)) {
      sp.hopOffset += sp.vy * dt;
      sp.vy -= 14.5 * dt;
      if (sp.hopOffset <= 0) {
        sp.hopOffset = 0;
        sp.vy = 0;
        if (prevHop > 0.08) {
          sp.squashTimer = 0.28;
          this.spawnSplashRipple(sp.x, sp.y + 0.04, sp.z, 0xfef3c7, 2.2, 0.45);
        }
      }
    }

    // Skid-stop dust puff when braking sharply from a sprint
    if (this._prevSpeed > 6.8 && sp.speed < 2.2 && sp.hopOffset < 0.08 && this.clock - this._lastDustAt > 0.45) {
      this._lastDustAt = this.clock;
      this.spawnSplashRipple(sp.x, sp.y + 0.035, sp.z, 0xe2e8f0, 1.8, 0.42);
    }
    this._prevSpeed = sp.speed;

    const moveMag = Math.hypot(totVx, totVz);
    if (this.activeWorld && !isClimbing && !isZiplining && moveMag > 0.03) {
      const prevY = sp.y;
      const prevTotalY = sp.y + sp.hopOffset;
      const probe = { ...sp, y: prevTotalY };
      const next = this.activeWorld.resolveMovement(probe, { x: sp.x + totVx * dt, y: prevTotalY, z: sp.z + totVz * dt }, 0.38);
      sp.x = next.x;
      sp.z = next.z;
      if (next.y > sp.y + 0.35 && sp.hopOffset > 0.1) {
        sp.y = next.y;
        sp.hopOffset = Math.max(0, prevTotalY - next.y);
      } else if (sp.y - next.y > 0.55) {
        sp.hopOffset += sp.y - next.y;
        sp.y = next.y;
      } else {
        sp.y += (next.y - sp.y) * Math.min(1, dt * 15);
      }
      // Subtle stair footstep puff when ascending/descending staircases
      if (Math.abs(next.y - prevY) > 0.03 && this.clock - this._lastDustAt > 0.34) {
        this._lastDustAt = this.clock;
        this.spawnSplashRipple(sp.x, sp.y + 0.03, sp.z, 0xf1f5f9, 1.35, 0.35);
      }

      const surf = this.activeWorld.getSurfaceAt(sp.x, sp.z, sp.y);
      if (sp.speed > 0.35 && sp.hopOffset < 0.08) {
        if ((surf === "water" || sp.y < -0.1) && this.clock - this._lastSplashAt > 0.3) {
          this._lastSplashAt = this.clock;
          this.spawnSplashRipple(sp.x, -0.045, sp.z, 0xdff6ff, 2.6, 0.65);
        } else if (surf === "mud" && this.clock - this._lastSplashAt > 0.42) {
          this._lastSplashAt = this.clock;
          this.spawnSplashRipple(sp.x, sp.y + 0.035, sp.z, 0xd6b48a, 1.9, 0.55);
        }
        if (fx?.inFoliage && this.clock - this._lastRustleAt > 0.38) {
          this._lastRustleAt = this.clock;
          this.spawnLeafRustle(sp.x, sp.y, sp.z);
          if (!this.pendingEffectSfx) this.pendingEffectSfx = "rustle";
        }
      }

      if (sp.speed > 0.15 && sp.hopOffset < 0.08) {
        sp.stepDist += sp.speed * dt;
        const stepStride = sprintNow ? 1.42 : 1.18;
        if (sp.stepDist >= stepStride) {
          sp.stepDist = 0;
          this.onFootstep(surf, sprintNow);
        }
      }
    } else if (this.activeWorld && !isClimbing && !isZiplining) {
      const ground = this.activeWorld.getGroundY ? this.activeWorld.getGroundY(sp.x, sp.z, sp.y + sp.hopOffset) : 0;
      if (sp.y - ground > 0.55) {
        sp.hopOffset += sp.y - ground;
        sp.y = ground;
      } else {
        sp.y += (ground - sp.y) * Math.min(1, dt * 12);
      }
    }

    // Automatic Roof & Upper-Story Cutaway + Basement/Sight-Radius Visibility Culling
    const totalSelfY = sp.y + sp.hopOffset;
    if (this.activeWorld?.updateVisibilityAndCutaways) {
      const vis = this.activeWorld.updateVisibilityAndCutaways(sp.x, totalSelfY, sp.z);
      this.isIndoors = vis.isIndoors;
      this.inBasement = vis.inBasement;
      this.currentFloorLabel = vis.floorLabel;
    } else {
      this.isIndoors = false;
      this.inBasement = false;
      this.currentFloorLabel = floorLabelFromY(totalSelfY);
    }

    this.nearestPrompt = this.activeWorld?.findNearestInteractable
      ? this.activeWorld.findNearestInteractable(sp.x, totalSelfY, sp.z, this.clock)
      : null;

    // Squash-and-stretch bounce feedback
    if (sp.squashTimer > 0) {
      sp.squashTimer = Math.max(0, sp.squashTimer - dt);
      const w = Math.sin(sp.squashTimer * Math.PI * 6.0) * (sp.squashTimer / 0.42);
      this.selfAvatar.group.scale.set(1 - w * 0.16, 1 + w * 0.24, 1 - w * 0.16);
    } else {
      this.selfAvatar.group.scale.set(1, 1, 1);
    }

    this.selfAvatar.group.position.set(sp.x, totalSelfY, sp.z);
    this.selfAvatar.group.rotation.y = sp.yaw;
    updateExplorerAvatar(
      this.selfAvatar,
      { ...sp, turnRate, climbing: isClimbing, ziplining: isZiplining, hideNameplate: false },
      dt,
      this.clock
    );

    // Update final-20s directional compass ring toward target
    if (this.compassTarget) {
      const cdx = this.compassTarget.x - sp.x;
      const cdz = this.compassTarget.z - sp.z;
      const cDist = Math.hypot(cdx, cdz);
      this.compassGrp.visible = cDist > 2.2;
      if (this.compassGrp.visible) {
        this.compassGrp.position.set(sp.x, totalSelfY + 0.04, sp.z);
        this.compassGrp.rotation.y = Math.atan2(cdx, cdz);
      }
    }

    // 2. Courtyard Party Guide Helper NPC, remote avatars & active world animations
    if (this.guideAvatar && this.guideAvatar.group.visible) {
      const gdx = sp.x - COURTYARD_GUIDE_POS.x;
      const gdz = sp.z - COURTYARD_GUIDE_POS.z;
      const gDist = Math.hypot(gdx, gdz);
      const targetGuideYaw = gDist < 8.5 ? Math.atan2(gdx, gdz) : COURTYARD_GUIDE_POS.defaultYaw;
      let gDiff = (targetGuideYaw - this.guideYaw) % (Math.PI * 2);
      if (gDiff > Math.PI) gDiff -= Math.PI * 2;
      if (gDiff < -Math.PI) gDiff += Math.PI * 2;
      this.guideYaw += gDiff * Math.min(1, dt * 6);
      this.guideAvatar.group.rotation.y = this.guideYaw;
      updateExplorerAvatar(
        this.guideAvatar,
        {
          label: "Party Guide \u00b7 Helper",
          roleState: "guide",
          speed: 0,
          waving: gDist <= 4.2,
          hideNameplate: false
        },
        dt,
        this.clock
      );
    }
    for (const entry of this.remoteAvatars.values()) {
      const peerInBasement = (entry.state?.y ?? 0) < -1.35;
      entry.av.group.visible = peerInBasement === this.inBasement;
      if (entry.state && entry.av.group.visible) updateExplorerAvatar(entry.av, entry.state, dt, this.clock);
    }
    if (this.activeWorld) this.activeWorld.update(dt, this.clock);

    // 3. Sonar pulse & water/landing FX rings + foliage leaf-rustle motes
    for (let i = this.pulseRings.length - 1; i >= 0; i -= 1) {
      const r = this.pulseRings[i];
      r.age += dt;
      const u = r.age / r.maxAge;
      if (u >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.pulseRings.splice(i, 1);
      } else {
        r.mesh.scale.setScalar(1 + u * (r.grow ?? 20));
        r.mesh.material.opacity = (1 - u) * (r.baseAlpha ?? 0.88);
      }
    }
    for (let i = this.fxParticles.length - 1; i >= 0; i -= 1) {
      const p = this.fxParticles[i];
      p.age += dt;
      const u = p.age / p.maxAge;
      if (u >= 1) {
        this.scene.remove(p.mesh);
        if (!p.sharedGeo) p.mesh.geometry.dispose();
        if (!p.sharedMat) p.mesh.material.dispose();
        this.fxParticles.splice(i, 1);
      } else {
        p.vy -= 3.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 5.2;
        p.mesh.rotation.z += dt * 4.1;
        if (!p.sharedMat) p.mesh.material.opacity = (1 - u) * 0.85;
      }
    }

    // 4. Camera follow (with indoor pull-in, wall collision avoidance & skippable 2.5s Flyover Intro!)
    const targetDist = this.isIndoors ? Math.min(this.camDist, 5.4) : this.camDist;
    const horiz = Math.cos(this.camPitch) * targetDist;
    const vert = Math.sin(this.camPitch) * targetDist + (this.isIndoors ? 1.05 : 1.3);
    const pivotY = totalSelfY + 1.15 - (sp.crouching ? 0.2 : 0);
    let camDestX = sp.x + Math.sin(this.camYaw) * horiz;
    let camDestY = totalSelfY + vert;
    let camDestZ = sp.z + Math.cos(this.camYaw) * horiz;

    // Lightweight 2D ray-vs-AABB camera wall avoidance against current-floor walls when indoors
    if (this.isIndoors && this.activeWorld?.colliders) {
      const rdx = camDestX - sp.x;
      const rdz = camDestZ - sp.z;
      let minHitT = 1.0;
      for (const c of this.activeWorld.colliders) {
        if (c.disabled) continue;
        if (totalSelfY >= c.maxY - 0.3) continue;
        if (c.minY !== undefined && totalSelfY + 1.4 <= c.minY) continue;
        // Slab intersection in XZ
        const invX = Math.abs(rdx) > 1e-5 ? 1 / rdx : 1e5;
        const invZ = Math.abs(rdz) > 1e-5 ? 1 / rdz : 1e5;
        const tx1 = (c.minX - sp.x) * invX;
        const tx2 = (c.maxX - sp.x) * invX;
        const tz1 = (c.minZ - sp.z) * invZ;
        const tz2 = (c.maxZ - sp.z) * invZ;
        const tEnter = Math.max(Math.min(tx1, tx2), Math.min(tz1, tz2));
        const tExit = Math.min(Math.max(tx1, tx2), Math.max(tz1, tz2));
        if (tExit >= Math.max(0.08, tEnter) && tEnter > 0.08 && tEnter < minHitT) {
          minHitT = tEnter;
        }
      }
      if (minHitT < 1.0) {
        const pull = Math.max(0.28, minHitT * 0.85);
        camDestX = sp.x + rdx * pull;
        camDestZ = sp.z + rdz * pull;
        camDestY = pivotY + (camDestY - pivotY) * Math.max(0.55, pull);
      }
    }

    const desiredCam = new THREE.Vector3(camDestX, camDestY, camDestZ);
    const desiredLook = new THREE.Vector3(sp.x, pivotY, sp.z);

    if (this.flyover.active) {
      const u = clamp(this.flyover.elapsed / this.flyover.duration, 0, 1);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const orbitAng = this.camYaw + (1 - ease) * 0.95;
      const rFly = this.flyover.arenaHalf * 0.58 * (1 - ease) + targetDist * ease;
      const yFly = 23.0 * (1 - ease) + camDestY * ease;
      this.camPos.set(
        sp.x * ease + Math.sin(orbitAng) * rFly,
        yFly,
        sp.z * ease + Math.cos(orbitAng) * rFly
      );
      this.camLook.set(sp.x * ease, 3.2 * (1 - ease) + pivotY * ease, (sp.z - 6 * (1 - ease)) * ease);
    } else {
      this.camPos.lerp(desiredCam, Math.min(1, dt * 11));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 13));
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.sun.target.position.set(sp.x, totalSelfY, sp.z);
    this.sun.position.set(sp.x + this.sunDir.x * 42, totalSelfY + this.sunDir.y * 42, sp.z + this.sunDir.z * 42);
    this.sky.position.set(sp.x, totalSelfY, sp.z);

    if (this.renderPipeline) {
      this.renderPipeline.updateFrame({
        clock: this.clock,
        focusPos: desiredLook,
        sunDir: this.sunDir
      });
    }
  }

  dispose() {
    this._stopLoop();
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("pagehide", this._onPageHide);
    this.canvas.removeEventListener("webglcontextlost", this._onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onContextRestored);
    document.removeEventListener("visibilitychange", this._onVis);
    if (this.activeWorld) this.activeWorld.dispose();
    if (this.renderPipeline) this.renderPipeline.dispose();
    this.renderer.dispose();
  }
}
