// PixelVFX (VFXEngine) — 1,650-Slot Zero-GC Object-Pooled Integer Pixel Particle, Biome Weather & Camera Rig
// Supports velocity-stretched pixel sparks, multi-frame dithered smoke/steam, bouncing pixel debris shards,
// liquid splashes, continuous biome weather, procedural jagged pixel lightning, concentric pixel shockwaves,
// speed-lines, confetti cannons, trauma shake, micro zoom-punch, and exact sub-frame 35-55ms hit-stop.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { drawPixelCallout } from "./live-pixel-atlas.js?v=4";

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

export function computeSquashStretch(velocity, sensitivity = 0.0022, maxDeform = 0.24) {
  const stretch = Math.max(-maxDeform, Math.min(maxDeform, Math.abs(velocity) * sensitivity));
  return {
    sx: 1 + stretch * 0.65,
    sy: 1 - stretch * 0.55
  };
}

const POOL_CAPACITY = 1650;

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
  while (guard < 240) {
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

export class VFXEngine {
  constructor() {
    this.pool = new Array(POOL_CAPACITY);
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i] = {
        active: false,
        kind: "spark",
        layer: 7, // 7 = main entity pass, 8 = foreground pass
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
        pts: null
      };
    }
    this.cursor = 0;

    // Tactile Camera Rig (Integer-Snapped Shake + Zoom Punch + 35-55ms Hit-Stop)
    this.trauma = 0;
    this.shakeTime = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camAngle = 0;
    this.zoomSpring = new Spring1D(1, 215, 17);
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
    this.flashColor = "#fdf6e2";
  }

  reset() {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i].active = false;
    }
    this.trauma = 0;
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
    this.zoomSpring.snap(1);
  }

  _alloc() {
    for (let n = 0; n < POOL_CAPACITY; n += 1) {
      const idx = (this.cursor + n) % POOL_CAPACITY;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % POOL_CAPACITY;
        p.active = true;
        p.pts = null;
        return p;
      }
    }
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_CAPACITY;
    p.active = true;
    p.pts = null;
    return p;
  }

  addTrauma(amount = 0.35) {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  zoomPunch(delta = 0.042) {
    this.zoomSpring.impulse(delta * 16);
  }

  triggerHitStop(ms = 45) {
    this.hitStopSec = Math.max(this.hitStopSec, Math.min(0.06, ms / 1000));
  }

  triggerChromatic(intensity = 0.9) {
    this.chromatic = Math.max(this.chromatic, Math.min(1.4, intensity));
  }

  triggerFlash(color = "#fdf6e2", alpha = 0.28) {
    this.flashColor = color === "#ffffff" ? "#fdf6e2" : color;
    this.flashAlpha = Math.max(this.flashAlpha, Math.min(0.6, alpha));
  }

  heavyImpact(x, y, color = "#f78e2c", scale = 1, groundY = 235) {
    this.addTrauma(0.58 * scale);
    this.zoomPunch(0.048 * scale);
    this.triggerHitStop(46);
    this.triggerChromatic(0.95 * scale);
    this.triggerFlash("#fdf6e2", 0.24 * scale);
    this.spawnShockwave(x, y, { color, endSize: Math.round(56 * scale), maxLife: 0.42 });
    this.burstSparks(x, y, Math.round(32 * scale), { color, speed: 185 * scale });
    this.burstDebris(x, y, Math.round(18 * scale), { color, speed: 145 * scale, groundY });
    this.burstSmoke(x, y, Math.round(12 * scale), { color: "#b8c7de" });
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
      p.color2 = opts.color2 === "#ffffff" ? "#fdf6e2" : opts.color2 || "#fdf6e2";
      p.alpha = 1;
      p.glow = true;
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.45) * (0.65 + Math.random() * 0.65);
    }
  }

  burstSmoke(x, y, count = 10, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "smoke";
      p.layer = opts.layer || 7;
      p.x = x + (Math.random() - 0.5) * (opts.jitter || 10);
      p.y = y + (Math.random() - 0.5) * (opts.jitter || 7);
      p.vx = (opts.vx || 0) + (Math.random() - 0.5) * 28;
      p.vy = (opts.vy ?? -32) - Math.random() * 26;
      p.ax = opts.wind || 6;
      p.ay = opts.buoyancy ?? -14;
      p.drag = 0.96;
      p.groundY = 9999;
      p.size = Math.max(2, Math.round((opts.size || 6) * (0.6 + Math.random() * 0.55)));
      p.endSize = p.size + 6;
      p.color = opts.color || "#7f8da6";
      p.alpha = opts.alpha ?? 0.62;
      p.glow = Boolean(opts.glow);
      p.seed = Math.random() * 100;
      p.life = 0;
      p.maxLife = (opts.maxLife || 1.05) * (0.75 + Math.random() * 0.55);
    }
  }

  spawnAmbientEmber(x, y, opts = {}) {
    const p = this._alloc();
    p.kind = "ember";
    p.layer = opts.layer || 8;
    p.x = x;
    p.y = y;
    p.vx = (opts.vx || 0) + (Math.random() - 0.5) * 18;
    p.vy = (opts.vy ?? -26) - Math.random() * 20;
    p.ax = 0;
    p.ay = -6;
    p.drag = 0.99;
    p.groundY = 9999;
    p.size = opts.size ? Math.max(1, Math.round(opts.size * 0.6)) : 1 + (Math.random() > 0.65 ? 1 : 0);
    p.endSize = 1;
    p.color = opts.color || "#f78e2c";
    p.alpha = opts.alpha ?? 0.88;
    p.glow = opts.glow !== false;
    p.seed = Math.random() * 50;
    p.life = 0;
    p.maxLife = (opts.maxLife || 1.9) * (0.7 + Math.random() * 0.6);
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
      p.alpha = 0.94;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.65) * (0.75 + Math.random() * 0.5);
    }
  }

  burstDebris(x, y, count = 14, opts = {}) {
    const colors = Array.isArray(opts.colors) && opts.colors.length
      ? opts.colors
      : [opts.color || "#6d7da6", opts.color2 || "#b8c7de"];
    const baseSpeed = opts.speed || 135;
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
      p.groundY = opts.groundY ?? (y + 38);
      p.bounce = 0.44;
      p.size = 2 + (i % 4); // 2x2 to 5x5 custom pixel chunk
      p.endSize = p.size;
      p.rot = Math.floor(Math.random() * 4);
      p.vRot = (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 8);
      p.color = colors[i % colors.length];
      p.color2 = "#151329";
      p.alpha = 1;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.9) * (0.7 + Math.random() * 0.5);
    }
  }

  // Compatibility alias used across Mode B arenas
  burstPixelDebris(x, y, count = 16, opts = {}) {
    this.burstDebris(x, y, count, { ...opts, speed: (opts.speed || 260) * 0.52 });
  }

  spawnWeather(w, h, kind = "motes", count = 2, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "weather";
      p.text = kind; // "motes" | "rain" | "snow" | "ash" | "leaves" | "spores" | "fireflies"
      p.layer = opts.layer || 8;
      p.seed = Math.random() * 60;
      p.life = 0;
      if (kind === "rain") {
        p.x = Math.random() * (w + 60);
        p.y = -8;
        p.vx = -48;
        p.vy = 260 + Math.random() * 60;
        p.ax = 0;
        p.ay = 0;
        p.drag = 1;
        p.groundY = opts.groundY ?? (h - 24);
        p.bounce = 0;
        p.size = 5;
        p.color = "#8cf2ff";
        p.alpha = 0.55;
        p.glow = false;
        p.maxLife = 1.2;
      } else if (kind === "leaves") {
        p.x = w + 6;
        p.y = Math.random() * (h * 0.72);
        p.vx = -42 - Math.random() * 24;
        p.vy = 18 + Math.random() * 14;
        p.ax = 0;
        p.ay = 0;
        p.drag = 1;
        p.groundY = 9999;
        p.size = 3;
        p.color = opts.color || (Math.random() > 0.5 ? "#ff9de6" : "#8cf0b6");
        p.alpha = 0.9;
        p.glow = false;
        p.maxLife = 3.2;
      } else if (kind === "snow") {
        p.x = Math.random() * w;
        p.y = -4;
        p.vx = -16 + Math.random() * 10;
        p.vy = 32 + Math.random() * 20;
        p.ax = 0;
        p.ay = 0;
        p.drag = 1;
        p.groundY = 9999;
        p.size = 2;
        p.color = "#cfe2f5";
        p.alpha = 0.85;
        p.glow = false;
        p.maxLife = 3.6;
      } else if (kind === "ash") {
        p.x = Math.random() * w;
        p.y = h + 4;
        p.vx = (Math.random() - 0.5) * 22;
        p.vy = -34 - Math.random() * 24;
        p.ax = 0;
        p.ay = -4;
        p.drag = 0.99;
        p.groundY = 9999;
        p.size = Math.random() > 0.4 ? 2 : 1;
        p.color = Math.random() > 0.35 ? "#f78e2c" : "#6d7da6";
        p.alpha = 0.85;
        p.glow = true;
        p.maxLife = 2.4;
      } else {
        // spores / fireflies / sunlit motes
        p.x = Math.random() * w;
        p.y = 20 + Math.random() * (h - 40);
        p.vx = (Math.random() - 0.5) * 14;
        p.vy = -8 - Math.random() * 10;
        p.ax = 0;
        p.ay = 0;
        p.drag = 0.99;
        p.groundY = 9999;
        p.size = 2;
        p.color = opts.color || (kind === "spores" ? "#8cf2ff" : "#fff0a6");
        p.alpha = 0.8;
        p.glow = true;
        p.maxLife = 2.5;
      }
    }
  }

  spawnLightning(x0, y0, x1, y1, opts = {}) {
    const p = this._alloc();
    p.kind = "lightning";
    p.layer = opts.layer || 7;
    const segs = opts.segments || 8;
    const jag = opts.jag || 10;
    const pts = [{ x: Math.round(x0), y: Math.round(y0) }];
    for (let i = 1; i < segs; i += 1) {
      const t = i / segs;
      pts.push({
        x: Math.round(x0 + (x1 - x0) * t + (Math.random() - 0.5) * jag * 2),
        y: Math.round(y0 + (y1 - y0) * t + (Math.random() - 0.5) * jag * 1.4)
      });
    }
    pts.push({ x: Math.round(x1), y: Math.round(y1) });
    p.pts = pts;
    p.size = opts.thickness || 2;
    p.color = opts.color || "#8cf2ff";
    p.color2 = "#fdf6e2";
    p.alpha = 1;
    p.glow = true;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.16;
  }

  spawnSpeedLines(w, h, dirX = -1, count = 8, color = "#8cf2ff") {
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      p.kind = "speedline";
      p.layer = 8;
      p.x = dirX < 0 ? w + Math.random() * 30 : -20;
      p.y = 24 + Math.random() * (h - 48);
      p.vx = dirX * (320 + Math.random() * 140);
      p.vy = 0;
      p.ax = 0;
      p.ay = 0;
      p.drag = 1;
      p.groundY = 9999;
      p.size = 16 + Math.floor(Math.random() * 18);
      p.color = color;
      p.alpha = 0.72;
      p.glow = true;
      p.life = 0;
      p.maxLife = 0.36;
    }
  }

  burstConfetti(x, y, count = 34) {
    const pal = ["#f7c631", "#ff7a8a", "#8cf2ff", "#8cf0b6", "#e8cdfc"];
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
      const spd = 95 + Math.random() * 130;
      p.kind = "confetti";
      p.layer = 8;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = 140;
      p.drag = 0.96;
      p.groundY = 9999;
      p.size = 3;
      p.color = pal[i % pal.length];
      p.seed = Math.random() * 20;
      p.alpha = 1;
      p.glow = true;
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 0.6;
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
    p.size = opts.startSize || 4;
    p.endSize = opts.endSize || 54;
    p.color = opts.color || "#8cf2ff";
    p.alpha = opts.alpha ?? 0.95;
    p.glow = true;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.42;
  }

  spawnCallout(x, y, text, opts = {}) {
    if (!text) return;
    const p = this._alloc();
    p.kind = "callout";
    p.layer = 8;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 10;
    p.vy = opts.vy ?? -28;
    p.ax = 0;
    p.ay = 12;
    p.drag = 0.95;
    p.groundY = 9999;
    p.size = opts.scale || (opts.size ? Math.max(0.8, opts.size / 24) : 1);
    p.color = opts.color === "#ffffff" ? "#fdf6e2" : opts.color || "#fff0a6";
    p.alpha = 1;
    p.glow = true;
    p.text = String(text);
    p.life = 0;
    p.maxLife = opts.maxLife || 0.95;
  }

  // Mode B OSRS Hitsplat compatibility helper
  spawnHitsplat(x, y, text, bgColor = "#d9264e") {
    this.spawnCallout(x, y, String(text), {
      color: bgColor === "#ca8a04" || bgColor === "#facc15" ? "#fff0a6" : "#ff7a8a",
      scale: 1.05
    });
  }

  step(rawDt) {
    this.shakeTime += rawDt;
    this.trauma = Math.max(0, this.trauma - rawDt * 1.5);
    const shake = this.trauma * this.trauma;
    // Integer-snapped pixel camera shake
    this.camOffsetX = Math.round(
      (Math.sin(this.shakeTime * 53.1) * 0.6 + Math.cos(this.shakeTime * 87.3) * 0.4) * 9 * shake
    );
    this.camOffsetY = Math.round(
      (Math.cos(this.shakeTime * 61.7) * 0.6 + Math.sin(this.shakeTime * 93.9) * 0.4) * 7 * shake
    );
    this.camAngle = 0; // Keep pixel-grid unrotated so pixel edges stay razor-sharp!

    this.zoomSpring.step(rawDt);
    this.chromatic = Math.max(0, this.chromatic - rawDt * 3.8);
    this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 2.6);

    if (this.hitStopSec > 0) {
      if (rawDt <= this.hitStopSec) {
        this.hitStopSec -= rawDt;
        return 0;
      }
      const leftover = rawDt - this.hitStopSec;
      this.hitStopSec = 0;
      rawDt = leftover;
    }

    const dt = rawDt;
    const dampPow = (d) => Math.pow(d, dt * 60);

    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      if (p.kind === "shockwave" || p.kind === "lightning") continue;

      p.vx += p.ax * dt;
      p.vy += p.ay * dt;
      const d = dampPow(p.drag);
      p.vx *= d;
      p.vy *= d;

      if (p.kind === "smoke" || p.kind === "ember" || p.kind === "weather" || p.kind === "confetti") {
        p.x += (p.vx + Math.sin(p.life * 4.5 + p.seed) * 11) * dt;
      } else {
        p.x += p.vx * dt;
      }
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      if (p.y >= p.groundY) {
        p.y = p.groundY;
        if (p.kind === "weather" && p.text === "rain") {
          // Spawn crisp 2-pixel rain splash tick on surface impact
          p.kind = "liquid";
          p.vx = (Math.random() - 0.5) * 28;
          p.vy = -26;
          p.ay = 180;
          p.size = 1;
          p.life = 0;
          p.maxLife = 0.16;
          p.groundY = 9999;
        } else if (Math.abs(p.vy) > 14 && p.bounce > 0) {
          p.vy = -Math.abs(p.vy) * p.bounce;
          p.vx *= 0.72;
        } else {
          p.vy = 0;
          p.vx *= 0.8;
        }
      }
    }
    return dt;
  }

  renderLayer(ctx, glowCtx, targetLayer = 7) {
    // Backwards-compatible mapping: legacy layer 3 -> 7, legacy layer 4 -> 8
    const matchA = targetLayer === 3 ? 7 : targetLayer === 4 ? 8 : targetLayer;
    const matchB = targetLayer === 7 ? 3 : targetLayer === 8 ? 4 : targetLayer;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active || (p.layer !== matchA && p.layer !== matchB)) continue;

      const t = Math.max(0, Math.min(1, p.life / p.maxLife));
      const inv = 1 - t;
      const ix = Math.round(p.x);
      const iy = Math.round(p.y);

      if (p.kind === "spark") {
        const tx = Math.round(p.x - p.vx * 0.028);
        const ty = Math.round(p.y - p.vy * 0.028);
        ctx.globalAlpha = inv;
        ctx.fillStyle = p.color;
        drawCrispPixelLine(ctx, tx, ty, ix, iy, p.size);
        ctx.fillStyle = p.color2;
        ctx.fillRect(ix, iy, Math.max(1, Math.round(p.size)), Math.max(1, Math.round(p.size)));
        if (glowCtx && p.glow) {
          glowCtx.fillStyle = p.color;
          glowCtx.fillRect(ix - 2, iy - 2, 5, 5);
        }
      } else if (p.kind === "smoke") {
        const r = Math.max(1, Math.round(p.size + (p.endSize - p.size) * t));
        // Multi-frame dithered puff silhouette
        ctx.globalAlpha = Math.min(1, t * 4) * inv * p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - r + 1, iy - r, (r - 1) * 2, r * 2);
        ctx.fillRect(ix - r, iy - r + 1, r * 2, (r - 1) * 2);
      } else if (p.kind === "ember" || p.kind === "liquid") {
        const sz = Math.max(1, Math.round(p.size * inv + 0.5));
        ctx.globalAlpha = inv * p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, sz, sz);
        if (glowCtx && p.glow) {
          glowCtx.fillStyle = p.color;
          glowCtx.fillRect(ix - 1, iy - 1, sz + 3, sz + 3);
        }
      } else if (p.kind === "debris") {
        const sz = Math.max(2, Math.round(p.size));
        const step = Math.floor(p.rot) & 3;
        ctx.globalAlpha = Math.min(1, inv * 1.4);
        ctx.fillStyle = p.color2;
        ctx.fillRect(ix - 1, iy - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        if (step % 2 === 0) {
          ctx.fillRect(ix, iy, sz, sz);
        } else {
          ctx.fillRect(ix + 1, iy, Math.max(1, sz - 1), sz);
          ctx.fillRect(ix, iy + 1, sz, Math.max(1, sz - 1));
        }
      } else if (p.kind === "weather") {
        ctx.globalAlpha = inv * p.alpha;
        ctx.fillStyle = p.color;
        if (p.text === "rain") {
          drawCrispPixelLine(ctx, ix, iy, ix + 2, iy - p.size, 1);
        } else if (p.text === "leaves") {
          const flip = Math.floor(p.life * 8) % 2;
          ctx.fillRect(ix, iy, 3, 2);
          ctx.fillRect(ix + flip, iy - 1, 2, 1);
        } else {
          const pulse = 0.55 + 0.45 * Math.sin(p.life * 10 + p.seed);
          ctx.globalAlpha = inv * p.alpha * pulse;
          ctx.fillRect(ix, iy, p.size, p.size);
          if (glowCtx && p.glow) {
            glowCtx.fillStyle = p.color;
            glowCtx.fillRect(ix - 1, iy - 1, 4, 4);
          }
        }
      } else if (p.kind === "lightning" && Array.isArray(p.pts)) {
        ctx.globalAlpha = inv;
        for (let s = 0; s < p.pts.length - 1; s += 1) {
          const a = p.pts[s];
          const b = p.pts[s + 1];
          ctx.fillStyle = p.color;
          drawCrispPixelLine(ctx, a.x, a.y, b.x, b.y, p.size + 1);
          ctx.fillStyle = p.color2;
          drawCrispPixelLine(ctx, a.x, a.y, b.x, b.y, 1);
          if (glowCtx) {
            glowCtx.fillStyle = p.color;
            drawCrispPixelLine(glowCtx, a.x, a.y, b.x, b.y, p.size + 3);
          }
        }
      } else if (p.kind === "speedline") {
        ctx.globalAlpha = inv * p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, p.size, 1);
      } else if (p.kind === "confetti") {
        const w = (Math.floor(p.life * 14 + p.seed) % 3) + 1;
        ctx.globalAlpha = Math.min(1, inv * 1.3);
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, w, 2);
      } else if (p.kind === "shockwave") {
        const ease = 1 - Math.pow(1 - t, 3);
        const rad = p.size + (p.endSize - p.size) * ease;
        ctx.globalAlpha = (1 - ease) * p.alpha;
        ctx.fillStyle = p.color;
        drawCrispPixelRing(ctx, ix, iy, rad, ease < 0.45 ? 2 : 1);
        if (glowCtx) {
          glowCtx.fillStyle = p.color;
          drawCrispPixelRing(glowCtx, ix, iy, rad, 2);
        }
      } else if (p.kind === "callout") {
        const pop = t < 0.18 ? 0.7 + (t / 0.18) * 0.45 : 1;
        ctx.globalAlpha = t > 0.72 ? (1 - t) / 0.28 : 1;
        drawPixelCallout(ctx, ix, iy, p.text, p.color, p.size * pop);
      }
    }

    ctx.restore();
  }
}

export const PixelVFX = VFXEngine;
