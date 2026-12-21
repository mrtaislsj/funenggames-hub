// Multiplayer Preset 4: Four-Banner Kingdom Siege (mp_territory) — Dedicated Painterly Storybook Scene Module
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Watercolor & Gouache Canvas 2D)
// Readability Surface: warm-parchment
// Sunlit alpine valley around a parchment war-table hex map: watercolour sky + sun wash, drifting gouache
// clouds, snow-capped ridges, rolling hills with forests, a far castle and turning windmill, sun rays and
// falling leaves, bird flocks, chimney smoke, grazing sheep and horn heralds, a river with a timber bridge,
// 25 gouache hex provinces (shrines, HQs, watchtowers, shield pips, army pawns), four faction keeps flying
// banners, arcing flaming boulder volleys and capture blooms, framed by ferns and rolled scroll ends.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { createTerritoryArena } from "../arena-territory.js?v=6";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex
} from "../../../live/live-stage.js?v=7";

const INK = "#241d36";
const IVORY = "#fcf4dc";
const SQUADS = Object.freeze({
  crimson: { fill: "#c9384a", hi: "#f78ca0", shade: "#731d2d" },
  cobalt: { fill: "#336cc9", hi: "#8cc2ff", shade: "#1b3b75" },
  gold: { fill: "#d49024", hi: "#fae287", shade: "#7a4c14" },
  emerald: { fill: "#2b9458", hi: "#82e8ae", shade: "#185232" }
});
const SQUAD_IDS = ["crimson", "cobalt", "gold", "emerald"];
// Keep anchors (fractions of W/H) matching the legacy arena tower layout
const KEEPS = {
  crimson: { fx: 0.09, fy: 0.37 },
  cobalt: { fx: 0.91, fy: 0.37 },
  emerald: { fx: 0.09, fy: 0.77 },
  gold: { fx: 0.91, fy: 0.77 }
};
const DEMO_OWNERS = [
  "crimson", "crimson", "", "cobalt", "cobalt",
  "crimson", "", "gold", "", "cobalt",
  "", "crimson", "gold", "cobalt", "",
  "emerald", "", "emerald", "", "gold",
  "emerald", "emerald", "", "gold", "gold"
];
const CLOUDS = Array.from({ length: 4 }, (_, i) => ({ off: i * 130, y: 0.1 + (i % 2) * 0.06, rx: 36 + (i % 3) * 8 }));
const BIRDS = Array.from({ length: 6 }, (_, i) => ({ dx: (i % 3) * 9 + Math.floor(i / 3) * 4, dy: (i % 3) * 4 - Math.floor(i / 3) * 3, ph: i * 0.8 }));
const SHEEP = [{ fx: 0.3, fy: 0.335 }, { fx: 0.36, fy: 0.345 }, { fx: 0.66, fy: 0.34 }];
const COTTAGES = [{ fx: 0.27, fy: 0.3 }, { fx: 0.71, fy: 0.305 }];
const TREES = Array.from({ length: 10 }, (_, i) => ({ fx: (20 + i * 49) / 480, c: i % 2 === 0 ? "#38755b" : "#4d9164" }));

function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawKeep(ctx, x, y, sq, intact, t, flash) {
  const tw = 34;
  const th = 56;
  const topY = y - th * 0.5;
  drawTexturedBevelPanel(ctx, x - tw * 0.5, topY, tw, th, {
    baseColor: flash > 0 ? lerpHex("#8f857b", sq.hi, flash * 0.6) : "#8f857b",
    litColor: "#cfc4b8",
    textureId: "watercolor_paper",
    textureAlpha: 0.3,
    radius: 3,
    rivets: false,
    outline: INK
  });
  // stone course lines
  ctx.strokeStyle = hexAlpha("#5e554e", 0.5);
  ctx.lineWidth = 0.8;
  for (let r = 1; r < 6; r += 1) {
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.5 + 2, topY + r * 9);
    ctx.lineTo(x + tw * 0.5 - 2, topY + r * 9);
    ctx.stroke();
  }
  drawTexturedBevelPanel(ctx, x - tw * 0.62, topY + 20, tw * 1.24, 6, { baseColor: "#75482b", textureId: "oak_wood", radius: 2, rivets: false });
  // brazier
  ctx.fillStyle = "#3b2820";
  ctx.fillRect(x - tw * 0.5 - 3, topY + 17, 6, 3);
  ctx.fillStyle = "#f78e2c";
  ctx.beginPath();
  ctx.arc(x - tw * 0.5, topY + 15, 2.8 + Math.sin(t * 10 + x) * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fae287";
  ctx.beginPath();
  ctx.arc(x - tw * 0.5, topY + 15.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // arched gate + glowing window
  ctx.fillStyle = "#2b1d2e";
  ctx.beginPath();
  ctx.moveTo(x - 5, topY + th);
  ctx.lineTo(x - 5, topY + th - 12);
  ctx.arc(x, topY + th - 12, 5, Math.PI, 0);
  ctx.lineTo(x + 5, topY + th);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f5ce93";
  ctx.fillRect(x + 6, topY + 30, 3, 5);
  // crenellations by integrity
  const crenels = Math.max(1, Math.round(intact * 3));
  for (let c = 0; c < crenels; c += 1) {
    drawTexturedBevelPanel(ctx, x - tw * 0.5 + c * 12.5, topY - 7, 9, 8, { baseColor: "#9c9186", radius: 1.5, rivets: false, outline: INK });
  }
  // war banner on pole
  const wave = Math.sin(t * 5 + x * 0.03) * 4;
  ctx.strokeStyle = "#3b2820";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, topY - 7);
  ctx.lineTo(x, topY - 31);
  ctx.stroke();
  ctx.fillStyle = sq.fill;
  ctx.strokeStyle = sq.hi;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, topY - 30);
  ctx.quadraticCurveTo(x + 10, topY - 27 + wave, x + 20, topY - 23 - wave * 0.5);
  ctx.lineTo(x + 16, topY - 15 + wave * 0.4);
  ctx.lineTo(x, topY - 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sq.shade;
  ctx.beginPath();
  ctx.arc(x + 8, topY - 23 + wave * 0.3, 2, 0, Math.PI * 2);
  ctx.fill();
}

export function createMode() {
  const demoTiles = DEMO_OWNERS.map((owner, id) => ({
    id,
    owner,
    kind: id === 12 ? "shrine" : id === 0 || id === 4 || id === 20 || id === 24 ? "watchtower" : "plain",
    shield: id % 4 === 0 ? 2 : 1
  }));
  const sim = {
    geomKey: "",
    hexes: [],
    hexR: 20,
    map: { x: 100, y: 50, w: 280, h: 170 },
    tiles: demoTiles,
    scores: { crimson: 5, cobalt: 4, gold: 5, emerald: 4 },
    prevOwners: DEMO_OWNERS.slice(),
    flash: new Float32Array(25),
    keepFlash: { crimson: 0, cobalt: 0, gold: 0, emerald: 0 },
    volleys: [],
    demoTimer: 1.2,
    ambientTimer: 0.8,
    W: 480,
    H: 270
  };

  function ensureGeometry(W, H) {
    const key = `${W}x${H}`;
    if (sim.geomKey === key) return;
    sim.geomKey = key;
    const r = Math.min(W / 16.5, H / 12.2);
    const dx = r * 1.84;
    const dy = r * 1.56;
    const ox = W * 0.5 - dx * 2.25;
    const oy = H * 0.27;
    sim.hexR = r;
    sim.hexes = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 25; i += 1) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const x = ox + col * dx + (row % 2 === 1 ? dx * 0.5 : 0);
      const y = oy + row * dy;
      sim.hexes.push({ x, y, d1: ((i * 37) % 11) / 11 - 0.5, d2: ((i * 53) % 13) / 13 - 0.5 });
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    sim.map = { x: minX - r - 14, y: minY - r - 12, w: maxX - minX + r * 2 + 28, h: maxY - minY + r * 2 + 24 };
  }

  function launchVolley(owner, tileIdx, W, H, color) {
    if (sim.volleys.length >= 6) return;
    const k = KEEPS[owner] || KEEPS.crimson;
    const h = sim.hexes[tileIdx] || { x: W * 0.5, y: H * 0.5 };
    sim.volleys.push({ x0: k.fx * W, y0: k.fy * H - 30, x1: h.x, y1: h.y, t: 0, dur: 0.75, col: color || "#f78e2c", tile: tileIdx });
  }

  return {
    id: "mp_territory",
    name: "Four-Banner Kingdom Siege",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#c9384a",
    accent: "#d49024",

    onEvent(ev, stage) {
      const type = ev?.type || ev?.kind || "";
      if (type === "tile_captured" || type === "capture" || type === "siege" || type === "watchtower") {
        const idx = Number.isFinite(Number(ev.tile_id)) ? Number(ev.tile_id) : 12;
        const owner = SQUADS[ev.team] ? ev.team : "crimson";
        launchVolley(owner, Math.max(0, Math.min(24, idx)), sim.W, sim.H, SQUADS[owner].fill);
        stage?.audio?.play?.(type === "watchtower" ? "triumph_horn" : "tile_capture");
      }
    },

    step(rc) {
      const { dt, W, H, modeState, stage, vfx, isPreview } = rc;
      ensureGeometry(W, H);
      sim.W = W;
      sim.H = H;
      const st = modeState || {};
      const live = Array.isArray(st.tiles) && st.tiles.length >= 25;
      if (live) {
        sim.tiles = st.tiles;
      } else {
        sim.tiles = demoTiles;
        sim.demoTimer -= dt;
        if (sim.demoTimer <= 0) {
          sim.demoTimer = isPreview ? 1.6 : 2.4;
          const idx = Math.floor(Math.random() * 25);
          const t = demoTiles[idx];
          if (t.kind !== "watchtower") t.owner = SQUAD_IDS[Math.floor(Math.random() * 4)];
        }
      }
      // Scores: live team_scores or derived from tile ownership
      if (st.team_scores && typeof st.team_scores === "object") {
        sim.scores = st.team_scores;
      } else {
        const sc = sim.scores;
        sc.crimson = 0;
        sc.cobalt = 0;
        sc.gold = 0;
        sc.emerald = 0;
        for (let i = 0; i < 25; i += 1) {
          const o = sim.tiles[i]?.owner;
          if (o && sc[o] !== undefined) sc[o] += 1;
        }
      }
      // Capture detection -> bloom + volley from the conquering keep
      const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
      for (let i = 0; i < 25; i += 1) {
        const o = sim.tiles[i]?.owner || "";
        if (o !== sim.prevOwners[i]) {
          sim.prevOwners[i] = o;
          if (o && SQUADS[o]) {
            sim.flash[i] = 1;
            sim.keepFlash[o] = 1;
            launchVolley(o, i, W, H, SQUADS[o].fill);
          }
        }
        sim.flash[i] = Math.max(0, sim.flash[i] - dt * 1.4);
      }
      for (const k of SQUAD_IDS) sim.keepFlash[k] = Math.max(0, sim.keepFlash[k] - dt * 1.5);
      // Ambient siege volleys between keeps
      sim.ambientTimer -= dt;
      if (sim.ambientTimer <= 0) {
        sim.ambientTimer = 1.4 + Math.random() * 1.2;
        launchVolley(SQUAD_IDS[Math.floor(Math.random() * 4)], Math.floor(Math.random() * 25), W, H, "#ffb347");
      }
      // Advance volleys; landing puffs
      for (let i = sim.volleys.length - 1; i >= 0; i -= 1) {
        const v = sim.volleys[i];
        v.t += dt;
        if (v.t >= v.dur) {
          if (calm > 0.2 && !isPreview) vfx?.burstSmoke?.(v.x1, v.y1, Math.round(4 * calm), { color: "#cfc4b8" });
          sim.volleys.splice(i, 1);
        }
      }
    },

    // L0: watercolour sky dome + sun wash
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#325988", "#7da8c9", "#f5ce93"], tension, time);
      const sx = W * 0.2;
      const sy = H * 0.1;
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 60);
      g.addColorStop(0, "rgba(255, 244, 214, 0.9)");
      g.addColorStop(0.25, "rgba(250, 226, 135, 0.45)");
      g.addColorStop(1, "rgba(250, 226, 135, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(sx - 60, sy - 60, 120, 120);
      ctx.fillStyle = "#fdf0c4";
      ctx.beginPath();
      ctx.arc(sx, sy, 9 + Math.sin(time * 0.8) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    },

    // L1: drifting gouache clouds + snow-capped alpine ridges
    renderLayer1({ ctx, W, H, time }) {
      for (let c = 0; c < CLOUDS.length; c += 1) {
        const cl = CLOUDS[c];
        drawGouacheCluster(ctx, ((cl.off + time * 8) % (W + 80)) - 40, H * cl.y, cl.rx, 13, { baseColor: "#f2d8b3", litColor: "#fcf4e3", shadeColor: "#9aa8c4", dabs: 5, seed: c });
      }
      ctx.fillStyle = "#7f8fb3";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.3);
      ctx.lineTo(W * 0.1, H * 0.22);
      ctx.lineTo(W * 0.32, H * 0.26);
      ctx.lineTo(W * 0.56, H * 0.15);
      ctx.lineTo(W * 0.86, H * 0.24);
      ctx.lineTo(W, H * 0.2);
      ctx.lineTo(W, H * 0.4);
      ctx.lineTo(0, H * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#4f6287";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.34);
      ctx.lineTo(W * 0.2, H * 0.19);
      ctx.lineTo(W * 0.44, H * 0.29);
      ctx.lineTo(W * 0.72, H * 0.17);
      ctx.lineTo(W, H * 0.32);
      ctx.lineTo(W, H * 0.42);
      ctx.lineTo(0, H * 0.42);
      ctx.closePath();
      ctx.fill();
      // snowcaps with warm sunlit side
      ctx.fillStyle = "#f4efe6";
      for (const [px, py] of [[0.2, 0.19], [0.72, 0.17]]) {
        ctx.beginPath();
        ctx.moveTo(W * px, H * py);
        ctx.lineTo(W * px + 14, H * py + 9);
        ctx.lineTo(W * px + 6, H * py + 7);
        ctx.lineTo(W * px, H * py + 11);
        ctx.lineTo(W * px - 5, H * py + 7);
        ctx.lineTo(W * px - 12, H * py + 9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = hexAlpha("#f5ce93", 0.35);
      ctx.beginPath();
      ctx.moveTo(W * 0.2, H * 0.19);
      ctx.lineTo(W * 0.2 - 12, H * 0.19 + 9);
      ctx.lineTo(W * 0.2 - 30, H * 0.3);
      ctx.lineTo(W * 0.2, H * 0.3);
      ctx.closePath();
      ctx.fill();
    },

    // L2: rolling hills, forest clusters, far castle and turning windmill
    renderLayer2({ ctx, W, H, time }) {
      const hill = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.4);
      hill.addColorStop(0, "#7fb26e");
      hill.addColorStop(1, "#4f8a5e");
      ctx.fillStyle = hill;
      ctx.beginPath();
      ctx.ellipse(W * 0.22, H * 0.4, W * 0.3, H * 0.1, 0, Math.PI, 0);
      ctx.ellipse(W * 0.78, H * 0.41, W * 0.32, H * 0.11, 0, Math.PI, 0);
      ctx.fill();
      // Far castle silhouette on the right hill
      const cx = W * 0.6;
      const cy = H * 0.27;
      ctx.fillStyle = "#6f7896";
      ctx.fillRect(cx - 14, cy - 8, 28, 10);
      ctx.fillRect(cx - 16, cy - 16, 6, 18);
      ctx.fillRect(cx + 10, cy - 16, 6, 18);
      ctx.fillRect(cx - 3, cy - 22, 6, 24);
      ctx.fillStyle = "#c9384a";
      ctx.fillRect(cx, cy - 28, 5, 3);
      // Windmill with rotating sails
      const mx = W * 0.4;
      const my = H * 0.27;
      ctx.fillStyle = "#d9c7a8";
      ctx.beginPath();
      ctx.moveTo(mx - 4, my + 8);
      ctx.lineTo(mx + 4, my + 8);
      ctx.lineTo(mx + 2, my - 6);
      ctx.lineTo(mx - 2, my - 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6b4a2c";
      ctx.lineWidth = 1;
      for (let s = 0; s < 4; s += 1) {
        const a = time * 1.2 + (s * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(mx, my - 6);
        ctx.lineTo(mx + Math.cos(a) * 9, my - 6 + Math.sin(a) * 9);
        ctx.stroke();
      }
      for (let i = 0; i < TREES.length; i += 1) {
        const tr = TREES[i];
        drawGouacheCluster(ctx, tr.fx * W + Math.sin(time * 2 + i) * 1.2, H * 0.33 - 4, 12, 16, { baseColor: tr.c, litColor: "#9ee0b0", dabs: 4, seed: i });
      }
    },

    // L3: sun god-rays + falling leaves
    renderLayer3({ ctx, glowCtx, W, H, time, dt, vfx, isPreview }) {
      for (let i = 0; i < 4; i += 1) {
        const bx = W * (0.14 + i * 0.2) + Math.sin(time * 0.45 + i * 1.3) * 12;
        drawSmoothVolumetricCone(ctx, isPreview ? null : glowCtx, bx, -6, bx + 46, H * 0.9, 12, 52, "#fae69e", 0.1);
      }
      if (Math.random() < dt * (isPreview ? 5 : 9)) vfx?.spawnWeather?.(W, H, "leaves", 1);
    },

    // L4: bird flocks, cottage smoke, grazing sheep, horn heralds
    renderLayer4({ ctx, glowCtx, W, H, time, isPreview }) {
      const fx = ((time * 16) % (W + 80)) - 40;
      ctx.strokeStyle = "#3b3550";
      ctx.lineWidth = 1;
      for (let i = 0; i < BIRDS.length; i += 1) {
        const b = BIRDS[i];
        const x = fx - b.dx;
        const y = H * 0.12 + b.dy + Math.sin(time * 1.5 + b.ph) * 1.5;
        const flap = Math.sin(time * 9 + b.ph) * 2;
        ctx.beginPath();
        ctx.moveTo(x - 3, y - flap);
        ctx.quadraticCurveTo(x - 1, y - 1, x, y);
        ctx.quadraticCurveTo(x + 1, y - 1, x + 3, y - flap);
        ctx.stroke();
      }
      for (let c = 0; c < COTTAGES.length; c += 1) {
        const co = COTTAGES[c];
        const x = co.fx * W;
        const y = co.fy * H;
        ctx.fillStyle = "#e8d6b6";
        ctx.fillRect(x - 6, y - 5, 12, 7);
        ctx.fillStyle = "#a8452e";
        ctx.beginPath();
        ctx.moveTo(x - 8, y - 5);
        ctx.lineTo(x, y - 11);
        ctx.lineTo(x + 8, y - 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#5e4a3a";
        ctx.fillRect(x + 3, y - 12, 2, 4);
        for (let p = 0; p < 3; p += 1) {
          const t = (time * 0.4 + p / 3 + c * 0.2) % 1;
          ctx.fillStyle = hexAlpha("#e6e1ea", 0.5 * (1 - t));
          ctx.beginPath();
          ctx.arc(x + 4 + t * 8 + Math.sin(t * 6) * 1.5, y - 13 - t * 16, 1.5 + t * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let s = 0; s < SHEEP.length; s += 1) {
        const sh = SHEEP[s];
        const x = sh.fx * W + Math.sin(time * 0.3 + s) * 3;
        const y = sh.fy * H;
        const graze = Math.sin(time * 1.4 + s * 2) > 0.3 ? 1.5 : 0;
        ctx.fillStyle = "#f4ecdc";
        ctx.beginPath();
        ctx.ellipse(x, y, 4, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b3550";
        ctx.beginPath();
        ctx.arc(x + 4, y - 1 + graze, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 2, y + 2, 0.8, 2);
        ctx.fillRect(x + 2, y + 2, 0.8, 2);
      }
      if (!isPreview) {
        drawArticulatedAvatar(ctx, glowCtx, { x: W * 0.16, y: H * 0.39, scale: 1.05, color: "#c9384a", pose: Math.sin(time * 0.8) > 0.6 ? "cheer" : "idle", anim: time });
        drawArticulatedAvatar(ctx, glowCtx, { x: W * 0.84, y: H * 0.39, scale: 1.05, color: "#336cc9", pose: Math.sin(time * 0.8 + 2) > 0.6 ? "cheer" : "idle", anim: time + 1 });
      }
    },

    // L5: meadow, river + bridge, parchment war table with gouache hex provinces
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      ensureGeometry(W, H);
      const meadowY = H * 0.36;
      const turf = ctx.createLinearGradient(0, meadowY, 0, H);
      turf.addColorStop(0, "#68b572");
      turf.addColorStop(1, "#3b7552");
      ctx.fillStyle = turf;
      ctx.fillRect(0, meadowY, W, H - meadowY);
      const riverY = H * 0.52;
      drawCausticLiquid(ctx, glowCtx, 0, riverY, W, 32, 1, "#a8eeff", "#387ca8", time);
      drawTexturedBevelPanel(ctx, W * 0.44, riverY - 2, W * 0.12, 36, { baseColor: "#875634", textureId: "oak_wood", radius: 3 });

      // Parchment war table
      const m = sim.map;
      ctx.fillStyle = "rgba(36, 29, 54, 0.3)";
      ctx.fillRect(m.x + 4, m.y + 5, m.w, m.h);
      drawTexturedBevelPanel(ctx, m.x, m.y, m.w, m.h, { baseColor: "#e6cf9f", litColor: "#f6e8c6", shadowColor: "#b8955d", textureId: "watercolor_paper", textureAlpha: 0.45, radius: 6, rivets: false, outline: "#6b4a2c" });
      ctx.strokeStyle = hexAlpha("#8a6a3c", 0.55);
      ctx.lineWidth = 1;
      ctx.strokeRect(m.x + 5, m.y + 5, m.w - 10, m.h - 10);
      // compass rose in a corner
      const crx = m.x + m.w - 14;
      const cry = m.y + 14;
      ctx.fillStyle = "#8a6a3c";
      ctx.beginPath();
      ctx.moveTo(crx, cry - 8);
      ctx.lineTo(crx + 2, cry);
      ctx.lineTo(crx, cry + 8);
      ctx.lineTo(crx - 2, cry);
      ctx.closePath();
      ctx.moveTo(crx - 8, cry);
      ctx.lineTo(crx, cry - 2);
      ctx.lineTo(crx + 8, cry);
      ctx.lineTo(crx, cry + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c9384a";
      ctx.beginPath();
      ctx.arc(crx, cry, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Hex provinces
      const r = sim.hexR;
      for (let i = 0; i < 25; i += 1) {
        const h = sim.hexes[i];
        const tile = sim.tiles[i] || { owner: "", kind: "plain", shield: 0 };
        const sq = tile.owner ? SQUADS[tile.owner] : null;
        const fill = sq ? sq.fill : tile.kind === "shrine" ? "#b78a3c" : "#a8a07e";
        const hi = sq ? sq.hi : tile.kind === "shrine" ? "#fae287" : "#d8d0aa";
        const shade = sq ? sq.shade : "#6e6a52";
        hexPath(ctx, h.x, h.y, r - 1.5);
        const g = ctx.createLinearGradient(h.x, h.y - r, h.x, h.y + r);
        g.addColorStop(0, hi);
        g.addColorStop(0.45, fill);
        g.addColorStop(1, shade);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // gouache brush dabs
        ctx.fillStyle = hexAlpha(hi, 0.3);
        ctx.beginPath();
        ctx.ellipse(h.x + h.d1 * r * 0.8, h.y - r * 0.3 + h.d2 * r * 0.4, r * 0.32, r * 0.16, -0.3, 0, Math.PI * 2);
        ctx.fill();
        if (tile.kind === "shrine") {
          ctx.strokeStyle = "#fae287";
          ctx.lineWidth = 1;
          for (let k = 0; k < 6; k += 1) {
            const a = (k / 6) * Math.PI * 2 + time * 0.6;
            ctx.beginPath();
            ctx.moveTo(h.x + Math.cos(a) * 5, h.y + Math.sin(a) * 5);
            ctx.lineTo(h.x + Math.cos(a) * 8, h.y + Math.sin(a) * 8);
            ctx.stroke();
          }
          ctx.fillStyle = "#fae287";
          ctx.beginPath();
          ctx.arc(h.x, h.y, 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile.kind === "hq" || tile.kind === "watchtower") {
          ctx.fillStyle = IVORY;
          ctx.fillRect(h.x - 2.5, h.y - 5, 5, 9);
          ctx.fillRect(h.x - 4, h.y - 7, 2, 3);
          ctx.fillRect(h.x + 2, h.y - 7, 2, 3);
          ctx.fillStyle = INK;
          ctx.fillRect(h.x - 1, h.y + 1, 2, 3);
        }
        const pips = Math.min(3, Number(tile.shield) || 0);
        for (let p = 0; p < pips; p += 1) {
          ctx.fillStyle = "#fae287";
          ctx.beginPath();
          ctx.arc(h.x - (pips - 1) * 2.5 + p * 5, h.y + r * 0.58, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    // L6: river reflections + soft contact shadows
    renderLayer6({ ctx, W, H, drawScanlineReflection }) {
      const riverY = H * 0.53;
      drawScanlineReflection(riverY, 26, 0.24, 1.3, (rCtx) => {
        rCtx.fillStyle = "#8f857b";
        rCtx.fillRect(W * 0.09 - 16, riverY - 30, 32, 30);
        rCtx.fillRect(W * 0.91 - 16, riverY - 30, 32, 30);
        rCtx.fillStyle = "#875634";
        rCtx.fillRect(W * 0.44, riverY - 6, W * 0.12, 6);
      });
      ctx.fillStyle = "rgba(24, 18, 36, 0.32)";
      for (const id of SQUAD_IDS) {
        const k = KEEPS[id];
        ctx.beginPath();
        ctx.ellipse(k.fx * W, k.fy * H + 29, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(36, 29, 54, 0.22)";
      for (let i = 0; i < 25; i += 3) {
        if (!sim.tiles[i]?.owner) continue;
        const h = sim.hexes[i];
        ctx.beginPath();
        ctx.ellipse(h.x + 1, h.y + 5, 5, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const v of sim.volleys) {
        const u = Math.min(1, v.t / v.dur);
        ctx.fillStyle = `rgba(36, 29, 54, ${0.1 + u * 0.2})`;
        ctx.beginPath();
        ctx.ellipse(v.x0 + (v.x1 - v.x0) * u, v.y0 + (v.y1 - v.y0) * u + 4, 4, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // L7: faction keeps, army pawns, capture blooms, flaming boulder volleys
    renderLayer7({ ctx, glowCtx, W, H, time, stage }) {
      const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
      for (const id of SQUAD_IDS) {
        const k = KEEPS[id];
        drawKeep(ctx, k.fx * W, k.fy * H, SQUADS[id], Math.min(1, (sim.scores[id] || 1) / 6), time, sim.keepFlash[id]);
      }
      const r = sim.hexR;
      // Army pawns on every third owned province
      for (let i = 0; i < 25; i += 3) {
        const tile = sim.tiles[i];
        if (!tile?.owner || !SQUADS[tile.owner] || tile.kind === "shrine") continue;
        const sq = SQUADS[tile.owner];
        const h = sim.hexes[i];
        const bob = Math.sin(time * 3 + i) * 0.8;
        const x = h.x + r * 0.3;
        const y = h.y + 3 + bob;
        ctx.fillStyle = sq.shade;
        ctx.beginPath();
        ctx.moveTo(x - 3.5, y + 1);
        ctx.lineTo(x + 3.5, y + 1);
        ctx.lineTo(x + 1.6, y - 5);
        ctx.lineTo(x - 1.6, y - 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = sq.hi;
        ctx.beginPath();
        ctx.arc(x, y - 7, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      // Capture blooms
      for (let i = 0; i < 25; i += 1) {
        const f = sim.flash[i];
        if (f <= 0.02) continue;
        const h = sim.hexes[i];
        const sq = SQUADS[sim.tiles[i]?.owner] || SQUADS.gold;
        hexPath(ctx, h.x, h.y, r * (1 + (1 - f) * 0.35));
        ctx.strokeStyle = hexAlpha(sq.hi, f * (0.4 + calm * 0.5));
        ctx.lineWidth = 2;
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(sq.hi, f * 0.35 * calm);
          glowCtx.beginPath();
          glowCtx.arc(h.x, h.y, r, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Flaming boulder volleys with smoke trail
      for (const v of sim.volleys) {
        const u = Math.min(1, v.t / v.dur);
        for (let s = 3; s >= 1; s -= 1) {
          const uu = Math.max(0, u - s * 0.06);
          const sx = v.x0 + (v.x1 - v.x0) * uu;
          const sy = v.y0 + (v.y1 - v.y0) * uu - Math.sin(uu * Math.PI) * 58;
          ctx.fillStyle = hexAlpha("#b8aeb8", 0.18 * (4 - s));
          ctx.beginPath();
          ctx.arc(sx, sy, 2 + s, 0, Math.PI * 2);
          ctx.fill();
        }
        const x = v.x0 + (v.x1 - v.x0) * u;
        const y = v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 58;
        ctx.fillStyle = "#5e4a3a";
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = v.col;
        ctx.beginPath();
        ctx.arc(x - 1, y - 1, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = IVORY;
        ctx.beginPath();
        ctx.arc(x - 1.2, y - 1.4, 1.1, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha("#f78e2c", 0.4 * (0.4 + calm * 0.6));
          glowCtx.beginPath();
          glowCtx.arc(x, y, 8, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
    },

    // L8: ferns, rolled scroll ends and ink vignette
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
      for (const x of [0, W - 22]) {
        const g = ctx.createLinearGradient(x, 0, x + 22, 0);
        g.addColorStop(0, "#b8955d");
        g.addColorStop(0.5, "#f0dcb0");
        g.addColorStop(1, "#9a7848");
        ctx.fillStyle = g;
        ctx.fillRect(x, H - 34, 22, 34);
        ctx.strokeStyle = "#6b4a2c";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, H - 33.5, 21, 33);
        ctx.fillStyle = "#8a5a2c";
        ctx.beginPath();
        ctx.ellipse(x + 11, H - 34, 11, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.45, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, "rgba(36, 29, 54, 0)");
      vg.addColorStop(1, "rgba(36, 29, 54, 0.32)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    },

    // L9: warm afternoon light, braziers, shrines and boulder glows
    renderLayer9({ setAmbient, addLight, W, H }) {
      setAmbient("#1c1a2e", 0.15);
      addLight(W * 0.2, H * 0.1, 120, "#fae287", 0.5, 0.02);
      for (const id of SQUAD_IDS) {
        const k = KEEPS[id];
        addLight(k.fx * W - 17, k.fy * H - 13, 40, "#f78e2c", 0.5, 0.12);
        addLight(k.fx * W, k.fy * H - 16, 46, SQUADS[id].fill, 0.35 + sim.keepFlash[id] * 0.4, 0.06);
      }
      for (let i = 0; i < 25; i += 1) {
        if (sim.tiles[i]?.kind === "shrine") addLight(sim.hexes[i].x, sim.hexes[i].y, sim.hexR * 1.3, "#ffd54a", 0.45, 0.08);
      }
      for (const v of sim.volleys) {
        const u = Math.min(1, v.t / v.dur);
        addLight(v.x0 + (v.x1 - v.x0) * u, v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 58, 26, "#ff7b39", 0.7, 0.1);
      }
    }
  };
}

export { createTerritoryArena };
export default createMode;
