// PixelVFX — 1,650-Slot Zero-GC Object-Pooled Integer Pixel Particle, Weather & Camera Rig
// Supports velocity-stretched sparks, multi-frame dithered smoke/steam puffs, physics debris shards
// (2x2 to 5x5 with gravity/tumble/bounce), liquid droplets, biome weather, jagged pixel lightning,
// concentric shockwave rings, speed-lines, victory confetti showers, integer trauma shake,
// micro zoom-punches, 35-55ms hit-stop freeze frames, and spring-damper physics.
// Strictly ZERO SVG elements, ZERO Unicode emojis, and ZERO pure black/white shading ramps.

import { drawPixelCallout } from "./PixelAtlas32.js";

export class Spring1D {
  constructor(initial = 0, stiffness = 175, damping = 18) {
    this.value = initial;
    this.target = initial;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  setTarget(t) {
    this.target = t;
  }

  impulse(dv) {
    this.velocity += dv;
  }

  snap(v) {
    this.value = v;
    this.target = v;
    this.velocity = 0;
  }

  step(dt) {
    const accel = (this.target - this.value) * this.stiffness - this.velocity * this.damping;
    this.velocity += accel * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

export function computeSquashStretch(velocity, sensitivity = 0.0022, maxDeform = 0.22) {
  const stretch = Math.max(-maxDeform, Math.min(maxDeform, Math.abs(velocity) * sensitivity));
  return {
    sx: 1 + stretch * 0.65,
    sy: 1 - stretch * 0.55
  };
}

export const POOL_CAPACITY = 1650;
const CONFETTI_COLORS = Object.freeze(["#fff0a6", "#ff7acc", "#8cf2ff", "#8cf0b6", "#f78e2c", "#b37afa"]);

function drawCrispPixelLine(ctx, x0, y0, x1, y1, thickness = 1) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const sx = ix0 < ix1 ? 1 : -1;
  const dy = -Math.abs(iy1 - iy0);
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;
  const sz = Math.max(1, Math.round(thickness));
  let guard = 0;
  while (guard < 260) {
    ctx.fillRect(ix0, iy0, sz, sz);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ix0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      iy0 += sy;
    }
    guard += 1;
  }
}

function drawCrispPixelRing(ctx, cx, cy, radius, thickness = 1) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const r = Math.max(1, Math.round(radius));
  const sz = Math.max(1, Math.round(thickness));
  const steps = Math.max(16, Math.min(96, r * 3));
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    ctx.fillRect(Math.round(ix + Math.cos(a) * r), Math.round(iy + Math.sin(a) * r), sz, sz);
  }
}

export class PixelVFX {
  constructor() {
    this.pool = new Array(POOL_CAPACITY);
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      // Pre-allocate bolt segment scratch array per slot so lightning never allocates at runtime
      const boltPts = new Float32Array(18);
      this.pool[i] = {
        active: false,
        kind: "spark",
        layer: 7,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        drag: 0.98,
        groundY: 9999,
        bounce: 0.42,
        size: 2,
        endSize: 1,
        rot: 0,
        vRot: 0,
        color: "#8cf2ff",
        color2: "#fdf6e2",
        alpha: 1,
        glow: true,
        life: 0,
        maxLife: 1,
        seed: 0,
        text: "",
        boltPts,
        boltCount: 0
      };
    }
    this.cursor = 0;

    // Integer Camera Shake + Zoom Spring + 35-55ms Hit-Stop + 2-Frame RGB Chromatic Aberration
    this.trauma = 0;
    this.shakeTime = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.zoomSpring = new Spring1D(1, 215, 17);
    this.hitStopSec = 0;
    this.chromaticFrames = 0;
    this.chromatic = 0;
    this.flashFrames = 0;
    this.flashAlpha = 0;
    this.flashColor = "#fdf6e2";
  }

  reset() {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i].active = false;
    }
    this.trauma = 0;
    this.hitStopSec = 0;
    this.chromaticFrames = 0;
    this.chromatic = 0;
    this.flashFrames = 0;
    this.flashAlpha = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.zoomSpring.snap(1);
  }

  getActiveCount() {
    let n = 0;
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      if (this.pool[i].active) n += 1;
    }
    return n;
  }

  _alloc() {
    for (let n = 0; n < POOL_CAPACITY; n += 1) {
      const idx = (this.cursor + n) % POOL_CAPACITY;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % POOL_CAPACITY;
        p.active = true;
        p.boltCount = 0;
        return p;
      }
    }
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_CAPACITY;
    p.active = true;
    p.boltCount = 0;
    return p;
  }

  addTrauma(amount = 0.35) {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  zoomPunch(delta = 0.042) {
    this.zoomSpring.impulse(delta * 16);
  }

  triggerHitStop(ms = 45) {
    const clampedMs = Math.max(35, Math.min(55, Number(ms) || 45));
    this.hitStopSec = Math.max(this.hitStopSec, clampedMs / 1000);
  }

  triggerChromatic(intensity = 1, frames = 2) {
    this.chromatic = Math.max(this.chromatic, Math.min(1.4, intensity));
    this.chromaticFrames = Math.max(this.chromaticFrames, Math.max(1, Math.round(frames)));
  }

  triggerFlash(color = "#fdf6e2", alpha = 0.3, frames = 2) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, Math.min(0.58, alpha));
    this.flashFrames = Math.max(this.flashFrames, Math.max(1, Math.round(frames)));
  }

  triggerPhaseBreak(x, y, color = "#fff0a6", groundY = 220) {
    this.triggerHitStop(48);
    this.triggerChromatic(1.1, 2);
    this.triggerFlash("#fdf6e2", 0.34, 2);
    this.addTrauma(0.75);
    this.zoomPunch(0.055);
    this.spawnShockwave(x, y, { color, endSize: 74, maxLife: 0.46 });
    this.spawnSpeedLines(x, y, 16, { color });
    this.burstSparks(x, y, 36, { color, speed: 195 });
    this.burstDebris(x, y, 24, {
      colors: [color, "#6f80ab", "#3f4a73", "#eb7823"],
      speed: 165,
      groundY
    });
    this.burstSmoke(x, y, 14, { color: "#93a5cf" });
  }

  heavyImpact(x, y, color = "#eb7823", scale = 1, groundY = 224) {
    this.addTrauma(0.55 * scale);
    this.zoomPunch(0.045 * scale);
    this.triggerHitStop(44);
    this.triggerChromatic(0.95 * scale, 2);
    this.triggerFlash("#fdf6e2", 0.24 * scale, 2);
    this.spawnShockwave(x, y, { color, endSize: Math.round(56 * scale), maxLife: 0.42 });
    this.burstSparks(x, y, Math.round(30 * scale), { color, speed: 180 * scale });
    this.burstDebris(x, y, Math.round(18 * scale), { color, speed: 145 * scale, groundY });
    this.burstSmoke(x, y, Math.round(10 * scale), { color: "#b7c5e3" });
  }

  burstSparks(x, y, count = 20, opts = {}) {
    const baseSpeed = opts.speed || 155;
    const spread = opts.spread ?? Math.PI * 2;
    const baseAngle = opts.angle ?? 0;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = baseAngle + (Math.random() - 0.5) * spread;
      const spd = baseSpeed * (0.35 + Math.random() * 0.85);
      p.kind = "spark";
      p.layer = opts.layer || 7;
      p.x = x + (Math.random() - 0.5) * 4;
      p.y = y + (Math.random() - 0.5) * 4;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = opts.gravity ?? 210;
      p.drag = 0.94;
      p.groundY = opts.groundY ?? 9999;
      p.bounce = 0.45;
      p.size = opts.size || 1 + (i % 2);
      p.endSize = 1;
      p.color = opts.color || "#fff0a6";
      p.color2 = opts.color2 || "#fdf6e2";
      p.alpha = 1;
      p.glow = true;
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.46) * (0.65 + Math.random() * 0.65);
    }
  }

  burstSmoke(x, y, count = 10, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "smoke";
      p.layer = opts.layer || 7;
      p.x = x + (Math.random() - 0.5) * (opts.jitter || 10);
      p.y = y + (Math.random() - 0.5) * (opts.jitter || 7);
      p.vx = (opts.vx || 0) + (Math.random() - 0.5) * 26;
      p.vy = (opts.vy ?? -32) - Math.random() * 24;
      p.ax = opts.wind || 6;
      p.ay = opts.buoyancy ?? -14;
      p.drag = 0.96;
      p.groundY = 9999;
      p.size = Math.max(2, Math.round((opts.size || 6) * (0.6 + Math.random() * 0.55)));
      p.endSize = p.size + 6;
      p.color = opts.color || "#8593b8";
      p.alpha = opts.alpha ?? 0.62;
      p.glow = Boolean(opts.glow);
      p.seed = Math.random() * 100;
      p.life = 0;
      p.maxLife = (opts.maxLife || 1.05) * (0.75 + Math.random() * 0.55);
    }
  }

  burstDebris(x, y, count = 14, opts = {}) {
    const colors =
      Array.isArray(opts.colors) && opts.colors.length
        ? opts.colors
        : [opts.color || "#6f80ab", opts.color2 || "#b7c5e3"];
    const baseSpeed = opts.speed || 140;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.5;
      const spd = baseSpeed * (0.38 + Math.random() * 0.85);
      p.kind = "debris";
      p.layer = opts.layer || 7;
      p.x = x + (Math.random() - 0.5) * 6;
      p.y = y + (Math.random() - 0.5) * 6;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 24;
      p.ax = 0;
      p.ay = opts.gravity ?? 320;
      p.drag = 0.97;
      p.groundY = opts.groundY ?? y + 38;
      p.bounce = 0.44;
      p.size = 2 + (i % 4); // 2x2 to 5x5 pixel shard
      p.endSize = p.size;
      p.rot = Math.floor(Math.random() * 4);
      p.vRot = (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 8);
      p.color = colors[i % colors.length];
      p.color2 = "#17142e";
      p.alpha = 1;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.95) * (0.7 + Math.random() * 0.5);
    }
  }

  burstLiquid(x, y, count = 16, opts = {}) {
    const baseSpeed = opts.speed || 105;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * (opts.spread || 1.9);
      const spd = baseSpeed * (0.4 + Math.random() * 0.8);
      p.kind = "liquid";
      p.layer = opts.layer || 7;
      p.x = x + (Math.random() - 0.5) * 6;
      p.y = y + (Math.random() - 0.5) * 3;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = opts.gravity ?? 280;
      p.drag = 0.98;
      p.groundY = opts.groundY ?? 9999;
      p.bounce = 0.25;
      p.size = 2 + (i % 2);
      p.endSize = 1;
      p.color = opts.color || "#8cf2ff";
      p.alpha = 0.92;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.65) * (0.75 + Math.random() * 0.5);
    }
  }

  spawnWeather(w, h, kind = "motes", count = 2, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "weather";
      p.text = kind; // "ash" | "embers" | "rain" | "motes" | "sparkle" | "lantern_mist"
      p.layer = opts.layer || 8;
      p.seed = Math.random() * 60;
      p.life = 0;
      p.groundY = 9999;
      if (kind === "rain") {
        p.x = Math.random() * (w + 60);
        p.y = -6;
        p.vx = -38;
        p.vy = 220 + Math.random() * 60;
        p.ax = 0;
        p.ay = 0;
        p.drag = 1;
        p.size = 2;
        p.color = opts.color || "#8cf2ff";
        p.alpha = 0.48;
        p.glow = false;
        p.maxLife = 1.4;
      } else if (kind === "ash" || kind === "embers") {
        p.x = Math.random() * w;
        p.y = h + 4 - Math.random() * (h * 0.32);
        p.vx = (Math.random() - 0.35) * 24;
        p.vy = -22 - Math.random() * 28;
        p.ax = 4;
        p.ay = -4;
        p.drag = 0.995;
        p.size = 1 + (i % 2);
        p.color = opts.color || (kind === "embers" ? "#ffa84c" : "#d99b66");
        p.alpha = kind === "embers" ? 0.86 : 0.54;
        p.glow = kind === "embers";
        p.maxLife = 2.1 + Math.random() * 1.1;
      } else {
        p.x = Math.random() * w;
        p.y = Math.random() * h;
        p.vx = (Math.random() - 0.5) * 14;
        p.vy = -8 - Math.random() * 12;
        p.ax = 0;
        p.ay = 0;
        p.drag = 0.995;
        p.size = kind === "lantern_mist" ? 4 : 1 + (i % 2);
        p.color = opts.color || (kind === "sparkle" ? "#8cf2ff" : "#fff0a6");
        p.alpha = kind === "lantern_mist" ? 0.24 : 0.72;
        p.glow = kind !== "lantern_mist";
        p.maxLife = 1.8 + Math.random();
      }
    }
  }

  spawnLightning(x0, y0, x1, y1, opts = {}) {
    const p = this._alloc();
    p.kind = "lightning";
    p.layer = opts.layer || 7;
    p.color = opts.color || "#8cf2ff";
    p.color2 = "#fdf6e2";
    p.size = opts.thickness || 2;
    p.alpha = 1;
    p.glow = true;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.22;
    const segs = 7;
    p.boltCount = segs + 1;
    for (let s = 0; s <= segs; s += 1) {
      const t = s / segs;
      const jx = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * (opts.jag || 18);
      const jy = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * (opts.jag || 14);
      p.boltPts[s * 2] = x0 + (x1 - x0) * t + jx;
      p.boltPts[s * 2 + 1] = y0 + (y1 - y0) * t + jy;
    }
  }

  spawnShockwave(x, y, opts = {}) {
    const p = this._alloc();
    p.kind = "shockwave";
    p.layer = opts.layer || 7;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.ax = 0;
    p.ay = 0;
    p.drag = 1;
    p.groundY = 9999;
    p.size = opts.startSize || 4;
    p.endSize = opts.endSize || 52;
    p.color = opts.color || "#8cf2ff";
    p.alpha = 0.92;
    p.glow = true;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.38;
  }

  spawnSpeedLines(cx, cy, count = 12, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 16 + Math.random() * 18;
      const spd = 220 + Math.random() * 120;
      p.kind = "speedline";
      p.layer = opts.layer || 7;
      p.x = cx + Math.cos(ang) * dist;
      p.y = cy + Math.sin(ang) * dist;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = 0;
      p.drag = 0.95;
      p.groundY = 9999;
      p.size = 1;
      p.color = opts.color || "#fff0a6";
      p.alpha = 0.88;
      p.glow = true;
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.1;
    }
  }

  burstConfetti(w, yTop = 18, count = 48) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "confetti";
      p.layer = 8;
      p.x = Math.random() * w;
      p.y = yTop - Math.random() * 24;
      p.vx = (Math.random() - 0.5) * 75;
      p.vy = 28 + Math.random() * 64;
      p.ax = 0;
      p.ay = 42;
      p.drag = 0.985;
      p.groundY = 9999;
      p.size = 2 + (i % 2);
      p.rot = Math.random() * 6;
      p.vRot = (Math.random() - 0.5) * 10;
      p.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      p.alpha = 0.96;
      p.glow = true;
      p.life = 0;
      p.maxLife = 2.2 + Math.random() * 1.2;
    }
  }

  spawnCallout(x, y, text, opts = {}) {
    if (!text) return;
    const p = this._alloc();
    p.kind = "callout";
    p.layer = opts.layer || 8;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = opts.vy ?? -22;
    p.ax = 0;
    p.ay = 14;
    p.drag = 0.96;
    p.groundY = 9999;
    p.size = opts.scale || 1;
    p.color = opts.color || "#fff0a6";
    p.text = String(text);
    p.alpha = 1;
    p.glow = false;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.92;
  }

  step(rawDt) {
    const dt = Math.max(0.001, Math.min(0.05, rawDt));

    // Camera trauma & spring always update smoothly; hit-stop freezes world simulation dt!
    this.shakeTime += dt * 44;
    this.trauma = Math.max(0, this.trauma - dt * 1.75);
    const shakeMag = this.trauma * this.trauma * 7;
    this.camOffsetX = Math.round(Math.sin(this.shakeTime * 1.7) * shakeMag);
    this.camOffsetY = Math.round(Math.cos(this.shakeTime * 2.3) * shakeMag);
    this.zoomSpring.step(dt);

    if (this.chromaticFrames > 0) {
      this.chromaticFrames -= 1;
      if (this.chromaticFrames === 0) this.chromatic = 0;
    } else if (this.chromatic > 0) {
      this.chromatic = Math.max(0, this.chromatic - dt * 9);
    }

    if (this.flashFrames > 0) {
      this.flashFrames -= 1;
      if (this.flashFrames === 0) this.flashAlpha = 0;
    } else if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 4.5);
    }

    if (this.hitStopSec > 0) {
      this.hitStopSec = Math.max(0, this.hitStopSec - dt);
      return 0;
    }

    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      if (p.kind === "lightning" || p.kind === "shockwave") continue;

      p.vx = (p.vx + p.ax * dt) * p.drag;
      p.vy = (p.vy + p.ay * dt) * p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      if (p.kind === "weather" && (p.text === "motes" || p.text === "ash" || p.text === "embers")) {
        p.x += Math.sin(p.life * 3.4 + p.seed) * 9 * dt;
      } else if (p.kind === "confetti") {
        p.x += Math.sin(p.life * 6 + p.rot) * 20 * dt;
      }

      if (p.y >= p.groundY && p.vy > 0) {
        p.y = p.groundY;
        p.vy = -p.vy * p.bounce;
        p.vx *= 0.76;
      }
    }

    return dt;
  }

  renderLayer(ctx, glowCtx, targetLayer = 7) {
    const gxScale = glowCtx ? glowCtx.canvas.width / Math.max(1, ctx.canvas.width) : 0.5;
    const gyScale = glowCtx ? glowCtx.canvas.height / Math.max(1, ctx.canvas.height) : 0.5;

    ctx.save();
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active || p.layer !== targetLayer) continue;
      const prog = p.life / Math.max(0.001, p.maxLife);
      const fade = 1 - prog;
      const ix = Math.round(p.x);
      const iy = Math.round(p.y);

      if (p.kind === "spark" || p.kind === "speedline") {
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = prog < 0.25 ? p.color2 : p.color;
        const tailX = Math.round(p.x - p.vx * 0.022);
        const tailY = Math.round(p.y - p.vy * 0.022);
        drawCrispPixelLine(ctx, tailX, tailY, ix, iy, p.size);
      } else if (p.kind === "smoke") {
        const rad = Math.round(p.size + (p.endSize - p.size) * prog);
        ctx.globalAlpha = p.alpha * fade * 0.75;
        ctx.fillStyle = p.color;
        const step = prog > 0.5 ? 2 : 1;
        for (let dy = -rad; dy <= rad; dy += step) {
          const span = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy)));
          ctx.fillRect(ix - span, iy + dy, span * 2, 1);
        }
      } else if (p.kind === "debris") {
        ctx.globalAlpha = Math.min(1, fade * 1.35);
        const sz = p.size;
        ctx.fillStyle = p.color2;
        ctx.fillRect(ix - 1, iy - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, sz, sz);
        if ((Math.floor(p.rot) & 1) === 0 && sz >= 3) {
          ctx.fillStyle = "#fdf6e2";
          ctx.fillRect(ix, iy, 1, 1);
        }
      } else if (p.kind === "liquid") {
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, p.size, p.size);
      } else if (p.kind === "weather") {
        ctx.globalAlpha = p.alpha * Math.sin(prog * Math.PI);
        ctx.fillStyle = p.color;
        if (p.text === "rain") {
          drawCrispPixelLine(ctx, ix, iy, ix - 2, iy + 5, 1);
        } else {
          ctx.fillRect(ix, iy, p.size, p.size);
        }
      } else if (p.kind === "lightning") {
        ctx.globalAlpha = fade;
        for (let s = 0; s < p.boltCount - 1; s += 1) {
          const ax = p.boltPts[s * 2];
          const ay = p.boltPts[s * 2 + 1];
          const bx = p.boltPts[(s + 1) * 2];
          const by = p.boltPts[(s + 1) * 2 + 1];
          ctx.fillStyle = p.color;
          drawCrispPixelLine(ctx, ax, ay, bx, by, p.size + 1);
          ctx.fillStyle = p.color2;
          drawCrispPixelLine(ctx, ax, ay, bx, by, 1);
        }
      } else if (p.kind === "shockwave") {
        const r = p.size + (p.endSize - p.size) * (1 - Math.pow(1 - prog, 2));
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        drawCrispPixelRing(ctx, ix, iy, r, prog < 0.35 ? 2 : 1);
      } else if (p.kind === "confetti") {
        ctx.globalAlpha = Math.min(1, fade * 1.3);
        ctx.fillStyle = p.color;
        const w = (Math.floor(p.rot * 2) & 1) === 0 ? p.size + 1 : 1;
        ctx.fillRect(ix, iy, w, p.size);
      } else if (p.kind === "callout") {
        ctx.globalAlpha = Math.min(1, fade * 1.5);
        drawPixelCallout(ctx, ix, iy, p.text, p.color, p.size);
      }

      if (glowCtx && p.glow && fade > 0.15 && p.kind !== "callout") {
        glowCtx.save();
        glowCtx.globalAlpha = Math.min(0.55, fade * 0.42);
        glowCtx.fillStyle = p.color;
        const gr = p.kind === "shockwave" ? 6 : 3;
        glowCtx.fillRect(Math.round(ix * gxScale) - gr, Math.round(iy * gyScale) - gr, gr * 2, gr * 2);
        glowCtx.restore();
      }
    }
    ctx.restore();
  }
}

export const VFXEngine = PixelVFX;
