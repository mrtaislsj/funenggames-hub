// Multiplayer Preset 1: OSRS Dragon & Titan Raid (mp_boss_raid) — Dedicated HD-2D Pixel Scene Module
// Primary Engine: ENGINE_D_PIXEL_HD2D (32-Bit Integer Pixel Buffer)
// Readability Surface: dark-frosted
// Obsidian demon citadel: dithered volcanic sky + eclipsed blood moon, stepped caldera ridges with an
// erupting cone, hovering rune monoliths, stepped fire shafts and drifting ash, a lava fall, banner pillars,
// flickering sconces and bat swarms, churning lava moat + ashlar bridge, magma reflections, a run-length
// pixel Dragon Wyrm with wing-flap frames, a Stone Titan co-boss, the knight party and a loot chest.
// Every shape is integer-snapped (crisp pixels, no smooth blur).
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { createBossRaidArena } from "../arena-boss-raid.js?v=6";
import { drawForegroundFrame } from "../../../live/live-stage.js?v=7";

const INK = "#1a0d1f";
const IVORY = "#fdf6e2";

// ---------- Run-length pixel sprite baking (pre-computed once at module load) ----------
function bakeSprite(rows) {
  const runs = [];
  let w = 0;
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    w = Math.max(w, row.length);
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === ".") {
        x += 1;
        continue;
      }
      let len = 1;
      while (row[x + len] === c) len += 1;
      runs.push({ x, y, len, c });
      x += len;
    }
  }
  return { runs, w, h: rows.length };
}

const DRAGON_BODY = bakeSprite([
  "..kkkk..................",
  ".khhrrk.................",
  "kehrrrrk.........kk.....",
  "krrrrrrrk.......krrk....",
  "ttkrrrrrrkkkkkkkrrrrk...",
  ".kkdrrrrrrrrrrrrrrrrrk..",
  "...kdryyyyrrrrrrrrrrrrk.",
  "....kyyyyyyrrrrrrddkkrrk",
  ".....kyyyyyyrrrrdkk..krk",
  "......kkdk.kdrrdk.....kk",
  "......kddk..kddk........",
  ".....kkkk..kkkk........."
]);
const DRAGON_WING_UP = bakeSprite([
  "..........kk",
  "........kkwk",
  "......kkwwwk",
  "....kkwwwwk.",
  "..kkwwwhwwk.",
  ".kwwwwhwwk..",
  "kwwwhwwwk...",
  "kkkkkkkk...."
]);
const DRAGON_WING_DOWN = bakeSprite([
  "kkkkkkkkkk..",
  "kwwwhwwwwwkk",
  ".kwwwhwwwwwk",
  "..kkwwhwwwk.",
  "....kkwwwk..",
  "......kkk..."
]);
const DRAGON_PAL = { k: INK, r: "#b82538", d: "#6e1426", h: "#f26b5b", y: "#f7c631", w: "#4a1530", e: "#ffd54a", t: IVORY };

const TITAN = bakeSprite([
  "...kkkkkk...",
  "..kGGGGggk..",
  "..kGcggcgk..",
  "..kggggggk..",
  "kkkkggggkkkk",
  "kGGgkggkgGgk",
  "kGgggcgggggk",
  "kggnggggnggk",
  "kgk.kggk.kgk",
  "kgk.kggk.kgk",
  "kkk.kggk.kkk",
  "...kggggk...",
  "..kggkkggk..",
  "..kkkk.kkkk."
]);
const TITAN_PAL = { k: INK, g: "#6f6a80", G: "#a59fb5", n: "#3a3548", c: "#6be2ff" };

const KNIGHT_A = bakeSprite([
  "..kkkk..",
  ".kssssk.",
  ".ksvvsk.",
  ".kssssk.",
  "kccsscck",
  "kcssssck",
  "kcsyysck",
  ".kssssk.",
  ".ks..sk.",
  ".kk..kk."
]);
const KNIGHT_B = bakeSprite([
  "..kkkk..",
  ".kssssk.",
  ".ksvvsk.",
  ".kssssk.",
  "kccsscck",
  "kcssssck",
  "kcsyysck",
  ".kssssk.",
  "..ks.sk.",
  "..kk.kk."
]);
const CAPES = ["#3a7bd5", "#d9264e", "#2b9458", "#c56bff", "#d49024"];
const KNIGHT_PALS = CAPES.map((c) => ({ k: INK, s: "#9aa5bd", v: "#2b253d", c, y: "#f7c631" }));

const CHEST_SHUT = bakeSprite([
  ".kkkkkkkk.",
  "kbBBBBBBbk",
  "kkkkyykkkk",
  "kbbbyybbbk",
  "kbbbbbbbbk",
  "kkkkkkkkkk"
]);
const CHEST_OPEN = bakeSprite([
  ".kkkkkkkk.",
  "kbBBBBBBbk",
  "kkkkkkkkkk",
  "kyYyYyYyyk",
  "kbbbyybbbk",
  "kbbbbbbbbk",
  "kkkkkkkkkk"
]);
const CHEST_PAL = { k: INK, b: "#6b3e1e", B: "#a8652e", y: "#f7c631", Y: "#fff0a6" };

const BAT_UP = bakeSprite(["k...k", "kk.kk", ".kkk."]);
const BAT_DOWN = bakeSprite([".kkk.", "kk.kk", "k...k"]);

function drawSprite(ctx, spr, pal, cx, footY, s, flip = false, flash = false) {
  const ox = Math.round(cx - (spr.w * s) / 2);
  const oy = Math.round(footY - spr.h * s);
  const runs = spr.runs;
  for (let i = 0; i < runs.length; i += 1) {
    const r = runs[i];
    ctx.fillStyle = flash && r.c !== "k" ? IVORY : pal[r.c] || INK;
    const px = flip ? spr.w - r.x - r.len : r.x;
    ctx.fillRect(ox + px * s, oy + r.y * s, r.len * s, s);
  }
}

function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Checker-dithered oval contact shadow (crisp pixel version of a soft shadow)
function ditherShadow(ctx, cx, cy, rx, ry, col = "rgba(13, 6, 18, 0.55)") {
  ctx.fillStyle = col;
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  for (let y = -ry; y <= ry; y += 2) {
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    ctx.fillRect(x0 - span, y0 + y, span * 2, 1);
    const inner = Math.round(span * 0.6);
    ctx.fillRect(x0 - inner, y0 + y + 1, inner * 2, 1);
  }
}

// Stepped integer ridge heightmaps (pre-computed)
function bakeRidge(seed, amp, step = 4, count = 140) {
  const out = new Array(count);
  for (let i = 0; i < count; i += 1) {
    const v = Math.sin(i * 0.21 + seed) * 0.55 + Math.sin(i * 0.067 + seed * 2.1) * 0.35 + Math.sin(i * 0.53 + seed * 0.7) * 0.1;
    out[i] = Math.round((v * 0.5 + 0.5) * amp / step) * step;
  }
  return out;
}

const RIDGE_FAR = bakeRidge(1.3, 52);
const RIDGE_NEAR = bakeRidge(2.7, 34);
const ASH = Array.from({ length: 34 }, (_, i) => ({
  sx: (i * 0.377) % 1,
  sy: (i * 0.613) % 1,
  vx: -6 - (i % 5) * 2,
  vy: 9 + (i % 7) * 3,
  ember: i % 6 === 0
}));
const LAVA_BLOBS = Array.from({ length: 18 }, (_, i) => ({ sx: (i * 0.293) % 1, row: i % 4, w: 6 + (i % 3) * 4 }));
const BATS = Array.from({ length: 5 }, (_, i) => ({ phase: i * 97, speed: 22 + i * 6, lane: 0.12 + (i % 3) * 0.07, wob: 1.2 + i * 0.3 }));
const SKY = ["#12061a", "#240a26", "#3d0f2c", "#5c1a2a", "#7a2a22"];

export function createMode() {
  const sim = {
    bossFlash: 0,
    lunge: 0,
    slash: 0,
    chestOpen: 0,
    demoTimer: 1.4,
    lastHp: null,
    lastSlain: null,
    hpRatio: 0.68,
    wave: 2,
    party: 5,
    bx: 300,
    by: 113,
    breath: false,
    heroX: 120
  };

  function triggerStrike(stage, big = false) {
    sim.bossFlash = 0.16;
    sim.lunge = 1;
    sim.slash = 0.32;
    const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
    if (stage?.vfx && calm > 0.05) {
      stage.vfx.burstSparks?.(sim.bx - 14, sim.by, Math.round((big ? 22 : 12) * calm), { color: "#ffd54a", speed: 180 });
      if (big) stage.vfx.addTrauma?.(0.35 * calm);
    }
  }

  return {
    id: "mp_boss_raid",
    name: "OSRS Dragon & Titan Raid",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#f7c631",

    onEvent(ev, stage) {
      const type = ev?.type || ev?.kind || "";
      if (type === "boss_slain" || type === "boss_defeated") {
        sim.chestOpen = 2.6;
        stage?.audio?.play?.("coin_cascade");
        if (!stage?.isPreview) stage?.vfx?.spawnCallout?.(Math.round(stage.W ? stage.W * 0.48 : 230), 150, "LOOT!", { color: "#fff0a6" });
      } else if (type === "boss_hit" || type === "strike" || type === "attack" || type === "crit" || Number(ev?.dmg) > 0) {
        triggerStrike(stage, type === "crit" || Number(ev?.tier) >= 3);
        stage?.audio?.play?.("sword_impact");
      }
    },

    step(rc) {
      const { dt, modeState, players, time, W, H, stage } = rc;
      const st = modeState || {};
      const hasLive = st.boss_hp !== undefined && st.boss_hp !== null;
      const hp = Number(st.boss_hp);
      const max = Math.max(1, Number(st.boss_max_hp) || 1200);
      sim.hpRatio = hasLive ? Math.max(0, Math.min(1, hp / max)) : 0.55 + 0.22 * Math.sin(time * 0.35);
      sim.wave = Number(st.wave) || 2;
      sim.party = Math.min(8, Math.max(3, (players || []).length || 5));

      if (hasLive) {
        if (sim.lastHp !== null && hp < sim.lastHp) triggerStrike(stage, sim.lastHp - hp > 200);
        sim.lastHp = hp;
      } else {
        sim.demoTimer -= dt;
        if (sim.demoTimer <= 0) {
          sim.demoTimer = 2.2 + Math.random() * 0.8;
          triggerStrike(stage, Math.random() > 0.6);
        }
      }
      const slain = Number(st.bosses_slain);
      if (Number.isFinite(slain)) {
        if (sim.lastSlain !== null && slain > sim.lastSlain) sim.chestOpen = 2.6;
        sim.lastSlain = slain;
      } else if (!hasLive && Math.sin(time * 0.4) > 0.97) {
        sim.chestOpen = Math.max(sim.chestOpen, 0.6);
      }

      sim.bossFlash = Math.max(0, sim.bossFlash - dt);
      sim.slash = Math.max(0, sim.slash - dt);
      sim.chestOpen = Math.max(0, sim.chestOpen - dt);
      sim.lunge = Math.max(0, sim.lunge - dt * 3.2);
      sim.bx = Math.round(W * 0.63);
      sim.by = Math.round(H * 0.42 + Math.sin(time * 2.8) * 5);
      sim.breath = Math.sin(time * 2.7) > 0.56;
      sim.heroX = Math.round(W * 0.25 + Math.sin(sim.lunge * Math.PI) * 26);
    },

    // L0: dithered volcanic sky dome + eclipsed blood moon + ember stars
    renderLayer0({ ctx, W, H, time, tension }) {
      const skyH = Math.round(H * 0.66);
      const bands = SKY.length;
      const bandH = Math.ceil(skyH / bands);
      const heat = Math.max(tension || 0, sim.hpRatio < 0.45 ? 0.55 : 0.18);
      for (let b = 0; b < bands; b += 1) {
        px(ctx, 0, b * bandH, W, bandH + 1, SKY[b]);
        if (b < bands - 1) {
          ctx.fillStyle = SKY[b + 1];
          const yy = (b + 1) * bandH - 2;
          for (let x = (b % 2) * 4; x < W; x += 8) ctx.fillRect(x, yy, 4, 2);
        }
      }
      px(ctx, 0, skyH, W, H - skyH, "#7a2a22");
      if (heat > 0.4) {
        ctx.globalAlpha = 0.18 + 0.08 * Math.sin(time * 3);
        px(ctx, 0, skyH - 30, W, 30, "#b8402a");
        ctx.globalAlpha = 1;
      }
      // Ember stars
      for (let s = 0; s < 22; s += 1) {
        const on = (s + Math.floor(time * 3)) % 4 !== 0;
        if (!on) continue;
        px(ctx, (s * 89) % W, (s * 37) % Math.round(H * 0.34), s % 5 === 0 ? 2 : 1, s % 5 === 0 ? 2 : 1, s % 3 === 0 ? "#ffb36b" : "#d8a0b8");
      }
      // Eclipsed blood moon with stepped corona
      const mx = Math.round(W * 0.78);
      const my = Math.round(H * 0.16);
      px(ctx, mx - 20, my - 12, 40, 24, "#5c1628");
      px(ctx, mx - 12, my - 20, 24, 40, "#5c1628");
      px(ctx, mx - 17, my - 17, 34, 34, "#5c1628");
      px(ctx, mx - 18, my - 10, 2, 20, "#ff9b42");
      px(ctx, mx - 10, my - 18, 20, 2, "#ff9b42");
      px(ctx, mx - 14, my - 14, 28, 28, "#240a1c");
      px(ctx, mx - 10, my - 16, 20, 32, "#240a1c");
      px(ctx, mx - 16, my - 10, 32, 20, "#240a1c");
      px(ctx, mx + 4, my - 8, 4, 4, "#3a1228");
    },

    // L1: stepped caldera ridges + erupting volcano cone
    renderLayer1({ ctx, W, H, time }) {
      const drift = Math.round(Math.sin(time * 0.22) * 5);
      const baseFar = Math.round(H * 0.54);
      const baseNear = Math.round(H * 0.62);
      // Volcano cone
      const vx = Math.round(W * 0.36);
      for (let i = 0; i < 12; i += 1) {
        const w = 18 + i * 10;
        px(ctx, vx - w / 2, baseFar - 60 + i * 5, w, 6, i < 2 ? "#3a1424" : "#2a0f24");
      }
      const erupt = Math.floor(time * 6) % 3;
      px(ctx, vx - 8, baseFar - 62, 16, 3, erupt === 0 ? "#ffd54a" : "#ff6a2b");
      for (let i = 0; i < 5; i += 1) {
        const t = (time * 0.9 + i * 0.2) % 1;
        px(ctx, vx - 2 + Math.round(Math.sin(i * 2.3) * t * 16), baseFar - 64 - Math.round(t * 34), 3, 3, t < 0.5 ? "#ffb347" : "#7a2a22");
      }
      for (let i = 0; i < RIDGE_FAR.length; i += 1) {
        const x = i * 4 + drift - 20;
        if (x < -4 || x > W) continue;
        const h = RIDGE_FAR[i] + 8;
        px(ctx, x, baseFar - h, 4, H - baseFar + h, "#260e26");
        px(ctx, x, baseFar - h, 4, 2, "#42152a");
      }
      for (let i = 0; i < RIDGE_NEAR.length; i += 1) {
        const x = i * 4 - drift - 20;
        if (x < -4 || x > W) continue;
        const h = RIDGE_NEAR[i] + 6;
        px(ctx, x, baseNear - h, 4, H - baseNear + h, "#1b0b1f");
        px(ctx, x, baseNear - h, 4, 2, "#331124");
      }
    },

    // L2: hovering rune monoliths + distant keep with flickering windows
    renderLayer2({ ctx, W, H, time }) {
      const kx = 18;
      const ky = Math.round(H * 0.36);
      const kh = Math.round(H * 0.28);
      px(ctx, kx, ky, 54, kh, "#2e1a30");
      for (let c = 0; c < 5; c += 1) px(ctx, kx + c * 12, ky - 6, 6, 6, "#2e1a30");
      px(ctx, kx + 20, ky - 26, 14, 26, "#2e1a30");
      px(ctx, kx + 18, ky - 30, 18, 4, "#3e2440");
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const lit = (r * 3 + c + Math.floor(time * 1.5)) % 4 !== 0;
          px(ctx, kx + 8 + c * 16, ky + 8 + r * 14, 4, 6, lit ? "#ffb347" : "#1a0d1f");
        }
      }
      const pos = [0.14, 0.38, 0.62, 0.88];
      for (let i = 0; i < pos.length; i += 1) {
        const mx = Math.round(W * pos[i]);
        const hover = Math.round(Math.sin(time * 1.7 + i * 1.4) * 4);
        const my = Math.round(H * 0.24 + (i % 2) * 14 + hover);
        px(ctx, mx - 10, my, 20, 42, "#2b1f36");
        px(ctx, mx - 10, my, 20, 3, "#6e3b56");
        px(ctx, mx + 6, my + 3, 4, 39, "#1e1528");
        px(ctx, mx - 10, my, 1, 42, INK);
        px(ctx, mx + 9, my, 1, 42, INK);
        const rune = (Math.floor(time * 4) + i) % 2 === 0 ? "#ff6a2b" : "#ffd54a";
        px(ctx, mx - 2, my + 10, 4, 18, rune);
        px(ctx, mx - 5, my + 16, 10, 3, rune);
        // shed rock chips beneath
        px(ctx, mx - 4, my + 48 - hover, 3, 3, "#2b1f36");
        px(ctx, mx + 3, my + 53 - hover, 2, 2, "#2b1f36");
      }
    },

    // L3: stepped fire light shafts + drifting ash & embers
    renderLayer3({ ctx, W, H, time, dt, vfx, isPreview }) {
      for (let s = 0; s < 3; s += 1) {
        const bx = Math.round(W * (0.22 + s * 0.28) + Math.sin(time * 0.45 + s) * 10);
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = "#ff7b39";
        for (let y = 0; y < H * 0.7; y += 4) {
          const w = Math.round(10 + y * 0.22);
          ctx.fillRect(bx + Math.round(y * 0.3) - (w >> 1), y, w, 2);
        }
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < ASH.length; i += 1) {
        const a = ASH[i];
        const x = ((((a.sx * W + time * a.vx) % W) + W) % W);
        const y = (a.sy * H + time * a.vy) % H;
        px(ctx, x, y, a.ember ? 2 : 1, a.ember ? 2 : 1, a.ember ? "#ffb347" : "#8c7a8e");
      }
      if (!isPreview && Math.random() < dt * 6) vfx?.spawnWeather?.(W, H, "ash", 1);
    },

    // L4: lava fall, banner pillars with sconces, bat swarm
    renderLayer4({ ctx, W, H, time }) {
      const fallX = 36;
      const fallTop = Math.round(H * 0.38);
      const fallH = Math.round(H * 0.34);
      const f = Math.floor(time * 8);
      for (let y = 0; y < fallH; y += 3) {
        const k = (y / 3 + f) % 4;
        px(ctx, fallX, fallTop + y, 14, 3, k === 0 ? "#ffd54a" : k === 1 ? "#ff9b42" : "#e0502a");
      }
      px(ctx, fallX - 1, fallTop, 1, fallH, INK);
      px(ctx, fallX + 14, fallTop, 1, fallH, INK);

      const pillars = [0.22, 0.52, 0.86];
      for (let p = 0; p < pillars.length; p += 1) {
        const pxx = Math.round(W * pillars[p]);
        const top = Math.round(H * 0.34);
        const ph = Math.round(H * 0.3);
        px(ctx, pxx - 12, top, 24, ph, "#2b1f36");
        for (let y = top + 6; y < top + ph; y += 8) px(ctx, pxx - 12, y, 24, 1, "#1e1528");
        px(ctx, pxx - 12, top, 24, 3, "#543848");
        px(ctx, pxx - 12, top, 1, ph, INK);
        px(ctx, pxx + 11, top, 1, ph, INK);
        // Tattered war banner: per-column wave offset
        const bTop = Math.round(H * 0.37);
        for (let c = 0; c < 18; c += 2) {
          const off = Math.round(Math.sin(time * 4 + c * 0.5 + p) * 2 * (c / 18));
          const len = 32 + ((c * 7) % 5);
          px(ctx, pxx - 9 + c, bTop + off, 2, len, c % 6 === 0 ? "#8c1c2c" : "#b82538");
          if (c === 8) px(ctx, pxx - 9 + c, bTop + off + 10, 2, 10, "#ffd54a");
        }
        px(ctx, pxx - 10, bTop - 2, 20, 2, "#6c5b7b");
        // Iron sconce with 3-frame flame
        const ty = Math.round(H * 0.44);
        px(ctx, pxx - 3, ty + 14, 6, 6, "#2b253d");
        const fl = (Math.floor(time * 9) + p) % 3;
        px(ctx, pxx - 2, ty + 9 - fl, 4, 5 + fl, fl === 2 ? "#ffd54a" : "#ff6a2b");
        px(ctx, pxx - 1, ty + 10 - fl, 2, 2, "#fff0a6");
      }
      // Bat swarm crossing the sky
      for (let i = 0; i < BATS.length; i += 1) {
        const b = BATS[i];
        const span = W + 40;
        const x = span - ((((b.phase + time * b.speed) % span) + span) % span) - 20;
        const y = Math.round(H * b.lane + Math.sin(time * b.wob + i) * 6);
        drawSprite(ctx, (Math.floor(time * 8) + i) % 2 ? BAT_UP : BAT_DOWN, { k: "#2a0f24" }, x, y, 2);
      }
    },

    // L5: churning lava moat + ashlar bridge with merlons
    renderLayer5({ ctx, W, H, time }) {
      const lavaY = Math.round(H * 0.72);
      const f = Math.floor(time * 4.5);
      const LAVA = ["#e0502a", "#ff6a2b", "#ff9b42", "#c23a26"];
      for (let y = lavaY, r = 0; y < H; y += 3, r += 1) px(ctx, 0, y, W, 3, LAVA[(r + f) % 4]);
      px(ctx, 0, lavaY, W, 2, "#ffd54a");
      for (let i = 0; i < LAVA_BLOBS.length; i += 1) {
        const b = LAVA_BLOBS[i];
        const x = (((b.sx * W + time * (10 + b.row * 6)) % W) + W) % W;
        const y = lavaY + 6 + b.row * 9;
        px(ctx, x, y, b.w, 2, (i + f) % 3 === 0 ? "#fff0a6" : "#ffd54a");
        px(ctx, x + 2, y + 2, b.w - 4, 1, "#7a2a22");
      }
      const bridgeY = Math.round(H * 0.63);
      px(ctx, 0, bridgeY, W, 34, "#3a2d48");
      px(ctx, 0, bridgeY, W, 2, "#6c5b7b");
      for (let row = 0; row < 4; row += 1) {
        const y = bridgeY + 4 + row * 7;
        px(ctx, 0, y + 6, W, 1, "#241a30");
        for (let x = (row % 2) * 8; x < W; x += 16) px(ctx, x, y, 1, 6, "#241a30");
        for (let x = (row % 2) * 8 + 2; x < W; x += 32) px(ctx, x, y + 1, 6, 1, "#56476a");
      }
      px(ctx, 0, bridgeY + 32, W, 2, INK);
      // Arch supports dipping into lava
      for (let x = 30; x < W; x += 96) {
        px(ctx, x, bridgeY + 34, 18, lavaY - bridgeY - 30, "#2b1f36");
        px(ctx, x, bridgeY + 34, 2, lavaY - bridgeY - 30, INK);
      }
      for (let x = 8; x < W; x += 36) {
        px(ctx, x, bridgeY - 8, 20, 10, "#4a3c5c");
        px(ctx, x, bridgeY - 8, 20, 2, "#9c8fb0");
        px(ctx, x, bridgeY - 8, 1, 10, INK);
        px(ctx, x + 19, bridgeY - 8, 1, 10, INK);
      }
    },

    // L6: scanline magma reflections + dithered contact shadows
    renderLayer6({ ctx, W, H, time, drawScanlineReflection }) {
      const lavaY = Math.round(H * 0.73);
      const wingUp = Math.floor(time * 6) % 2 === 0;
      drawScanlineReflection(lavaY, 42, 0.26, 1.8, (rCtx) => {
        drawSprite(rCtx, DRAGON_BODY, DRAGON_PAL, sim.bx, lavaY, 3);
        drawSprite(rCtx, wingUp ? DRAGON_WING_UP : DRAGON_WING_DOWN, DRAGON_PAL, sim.bx + 6, lavaY - 24, 3);
        drawSprite(rCtx, KNIGHT_A, KNIGHT_PALS[0], Math.round(W * 0.25), lavaY, 2);
      });
      const floor = Math.round(H * 0.64);
      ditherShadow(ctx, sim.bx, floor + 2, 38, 5);
      ditherShadow(ctx, Math.round(W * 0.84), floor + 2, 24, 4);
      ditherShadow(ctx, sim.heroX, floor + 2, 14, 3);
      ditherShadow(ctx, Math.round(W * 0.48), floor + 2, 12, 3);
      const partyY = Math.round(H * 0.63) + 30;
      for (let i = 0; i < sim.party; i += 1) ditherShadow(ctx, 34 + i * 32, partyY + 1, 9, 2);
    },

    // L7: titan, dragon, fire breath, chest, hero, knight party, slash arc, boss HP pips
    renderLayer7({ ctx, W, H, time, isPreview, stage }) {
      const calm = 1 - Math.max(0, Math.min(1, stage?.revealCalm || 0));
      const floor = Math.round(H * 0.64);
      const f6 = Math.floor(time * 7.5) % 6;
      const flash = sim.bossFlash > 0;

      // Stone Titan with stomp bob + cyan slam telegraph
      const titanX = Math.round(W * 0.84);
      const stomp = Math.round(Math.abs(Math.sin(time * 2.2)) * 3);
      drawSprite(ctx, TITAN, TITAN_PAL, titanX, floor + 2 - stomp, 3, false, flash);
      if (Math.sin(time * 2.1) > 0.62) {
        ctx.strokeStyle = "#6be2ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(titanX - 28, floor - 2, 56, 7);
      }

      // Dragon Wyrm: body + flapping wing frames + glowing eye
      const wingUp = f6 < 3;
      const footY = sim.by + 24;
      drawSprite(ctx, DRAGON_BODY, DRAGON_PAL, sim.bx, footY, 3, false, flash);
      drawSprite(ctx, wingUp ? DRAGON_WING_UP : DRAGON_WING_DOWN, DRAGON_PAL, sim.bx + 6, footY - (wingUp ? 30 : 24), 3, false, flash);
      // tail flick
      const tail = Math.round(Math.sin(time * 5) * 3);
      px(ctx, sim.bx + 36, footY - 12 + tail, 6, 3, "#b82538");
      px(ctx, sim.bx + 42, footY - 14 + tail, 3, 3, "#f7c631");

      if (sim.breath) {
        ctx.globalAlpha = 0.5 * (0.4 + calm * 0.6);
        for (let s = 0; s < 6; s += 1) {
          const sx = sim.bx - 36 - s * 14;
          const sy = footY - 28 + s * 7;
          px(ctx, sx - s * 3, sy, 12 + s * 6, 6 + s * 2, s % 2 ? "#ff6a2b" : "#ffb347");
        }
        ctx.globalAlpha = 1;
      }

      // Loot chest
      const open = sim.chestOpen > 0;
      const chestX = Math.round(W * 0.48);
      drawSprite(ctx, open ? CHEST_OPEN : CHEST_SHUT, CHEST_PAL, chestX, floor + 2, 2);
      if (open) {
        for (let c = 0; c < 6; c += 1) {
          const t = (time * 1.6 + c / 6) % 1;
          px(ctx, chestX - 8 + c * 3, floor - 14 - Math.round(t * 22), 2, 2, c % 2 ? "#fff0a6" : "#f7c631");
        }
      }

      // Hero knight lunging with rune blade
      const heroY = floor + 2 + Math.round(Math.sin(time * 4.2) * 1);
      drawSprite(ctx, f6 % 2 ? KNIGHT_A : KNIGHT_B, KNIGHT_PALS[0], sim.heroX, heroY, 3);
      const bladeA = sim.lunge > 0.1 ? 0 : 1;
      px(ctx, sim.heroX + 12, heroY - 20 - bladeA * 6, 3, 14 + bladeA * 4, "#c9d3e6");
      px(ctx, sim.heroX + 10, heroY - 8, 7, 2, "#f7c631");

      if (sim.slash > 0) {
        const k = sim.slash / 0.32;
        for (let a = -4; a <= 4; a += 1) {
          const sx = sim.bx - 22 + Math.abs(a) * 4;
          const sy = sim.by + a * 8;
          px(ctx, sx, sy, Math.round(8 * k) + 2, 4, a % 2 === 0 ? "#ffd54a" : "#8cf2ff");
        }
      }

      // Knight party along the battlements
      const partyY = Math.round(H * 0.63) + 30;
      for (let i = 0; i < sim.party; i += 1) {
        const bob = (f6 + i) % 3 === 0 ? 1 : 0;
        drawSprite(ctx, (f6 + i) % 2 ? KNIGHT_A : KNIGHT_B, KNIGHT_PALS[(i + 1) % KNIGHT_PALS.length], 34 + i * 32, partyY - bob, 2);
        if ((Math.floor(time * 2) + i) % 4 === 0) px(ctx, 34 + i * 32 + 7, partyY - 22, 2, 8, "#c9d3e6");
      }

      // Diegetic boss HP pip bar (no text)
      if (!isPreview) {
        const bw = Math.round(W * 0.46);
        const bx = Math.round((W - bw) / 2);
        px(ctx, bx - 2, 6, bw + 4, 10, INK);
        px(ctx, bx, 8, bw, 6, "#3a1424");
        const fillW = Math.round(bw * sim.hpRatio);
        px(ctx, bx, 8, fillW, 6, sim.hpRatio <= 0.5 ? "#c56bff" : "#ff5964");
        px(ctx, bx, 8, fillW, 2, sim.hpRatio <= 0.5 ? "#e2b0ff" : "#ff9ba2");
        for (let x = bx + 12; x < bx + bw; x += 12) px(ctx, x, 8, 1, 6, INK);
        for (let w = 0; w < Math.min(5, sim.wave); w += 1) px(ctx, bx + bw + 6 + w * 6, 8, 4, 6, "#f7c631");
      }
    },

    // L8: foreground chains, crumbling arch corners and rubble
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "chains");
      for (let i = 0; i < 6; i += 1) {
        px(ctx, 0, H - 10 - i * 6, 26 - i * 4, 6, "#0f0714");
        px(ctx, W - 26 + i * 4, H - 10 - i * 6, 26 - i * 4, 6, "#0f0714");
      }
      px(ctx, 0, H - 10, W * 0.12, 10, "#0f0714");
      px(ctx, W * 0.88, H - 10, W * 0.12, 10, "#0f0714");
      px(ctx, 30, H - 16, 8, 6, "#1c1024");
      px(ctx, W - 44, H - 14, 10, 4, "#1c1024");
      for (let i = 0; i < 4; i += 1) {
        px(ctx, 0, i * 8, 12 - i * 3, 8, "#0f0714");
        px(ctx, W - 12 + i * 3, i * 8, 12 - i * 3, 8, "#0f0714");
      }
    },

    // L9: lava / torch / dragon lightmap
    renderLayer9({ setAmbient, addLight, W, H }) {
      setAmbient("#19091e", 0.3);
      addLight(Math.round(W * 0.78), Math.round(H * 0.16), 64, "#ff6a2b", 0.48, 0.04);
      addLight(43, Math.round(H * 0.55), 54, "#ff7b39", 0.55, 0.12);
      for (const p of [0.22, 0.52, 0.86]) addLight(Math.round(W * p), Math.round(H * 0.44) + 10, 48, "#ffa842", 0.6, 0.14);
      addLight(Math.round(W * 0.35), Math.round(H * 0.8), 115, "#ff6a2b", 0.52, 0.1);
      addLight(Math.round(W * 0.72), Math.round(H * 0.8), 125, "#ff7b39", 0.58, 0.1);
      addLight(sim.bx - 16, sim.by + 6, 86, "#ff7b39", 0.64, 0.1);
      addLight(sim.heroX, Math.round(H * 0.58), 54, "#6be2ff", 0.45, 0.06);
      if (sim.breath) addLight(sim.bx - 56, sim.by + 18, 88, "#ffd54a", 0.7, 0.16);
      if (sim.chestOpen > 0) addLight(Math.round(W * 0.48), Math.round(H * 0.58), 76, "#ffd54a", 0.85, 0.12);
      if (sim.slash > 0) addLight(sim.bx, sim.by, 100, "#ffd54a", 0.8, 0.05);
    }
  };
}

export { createBossRaidArena };
export default createMode;
