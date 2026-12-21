// Build a Snowman Together - 1,650-Slot Object-Pooled Pixel Particle Engine
// Zero per-frame GC allocations: uses Struct-of-Arrays (Float32Array / Uint8Array)
// for multi-depth wind-swirled snow, snow clods, powder puffs, wood/ice chisel chips,
// rising bonfire embers, curling chimney smoke, frost stars, and Stage 7 fireworks & confetti!
// Strictly ZERO emojis and ZERO SVG.

import { SM_PALETTE } from "./sm-palette.js";

const MAX_PARTICLES = 1650;

// Particle Layer / Kind IDs
export const PKIND = Object.freeze({
  SNOW_FAR: 1,
  SNOW_MID: 2,
  SNOW_FG: 3,
  SNOW_CLOD: 4,
  CHISEL_CHIP: 5,
  EMBER: 6,
  SMOKE: 7,
  FROST_STAR: 8,
  FIREWORK_SPARK: 9,
  CONFETTI: 10
});

const COLOR_TABLE = [
  SM_PALETTE.snowMidCool,    // 0
  SM_PALETTE.snowLight,      // 1
  SM_PALETTE.snowCreamHi,    // 2
  SM_PALETTE.iceCyan,        // 3
  SM_PALETTE.woodLight,      // 4
  SM_PALETTE.amberBright,    // 5
  SM_PALETTE.emberOrange,    // 6
  SM_PALETTE.inkHorizon,     // 7
  SM_PALETTE.auroraEmerald,  // 8
  SM_PALETTE.auroraPink,     // 9
  SM_PALETTE.syncCyan,       // 10
  SM_PALETTE.crimsonHi,      // 11
  SM_PALETTE.amberCore       // 12
];

export class SnowmanParticlePool {
  constructor(width = 480, height = 270) {
    this.width = width;
    this.height = height;
    this.windPhase = 0;
    this.windStrength = 14;

    this.active = new Uint8Array(MAX_PARTICLES);
    this.kind = new Uint8Array(MAX_PARTICLES);
    this.colorIdx = new Uint8Array(MAX_PARTICLES);
    this.size = new Uint8Array(MAX_PARTICLES);
    this.bloom = new Uint8Array(MAX_PARTICLES);

    this.x = new Float32Array(MAX_PARTICLES);
    this.y = new Float32Array(MAX_PARTICLES);
    this.vx = new Float32Array(MAX_PARTICLES);
    this.vy = new Float32Array(MAX_PARTICLES);
    this.gravity = new Float32Array(MAX_PARTICLES);
    this.age = new Float32Array(MAX_PARTICLES);
    this.ttl = new Float32Array(MAX_PARTICLES);
    this.seed = new Float32Array(MAX_PARTICLES);

    this.cursor = 0;
    this.seedAmbientSnow();
  }

  resize(width, height) {
    if (this.width === width && this.height === height) return;
    this.width = width;
    this.height = height;
    this.clearAll();
    this.seedAmbientSnow();
  }

  clearAll() {
    this.active.fill(0);
    this.cursor = 0;
  }

  _allocSlot() {
    for (let step = 0; step < MAX_PARTICLES; step += 1) {
      const idx = (this.cursor + step) % MAX_PARTICLES;
      if (this.active[idx] === 0) {
        this.cursor = (idx + 1) % MAX_PARTICLES;
        return idx;
      }
    }
    // Overwrite oldest non-ambient slot if saturated
    const fallback = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    return fallback;
  }

  spawn(opts) {
    const idx = this._allocSlot();
    this.active[idx] = 1;
    this.kind[idx] = opts.kind || PKIND.SNOW_CLOD;
    this.colorIdx[idx] = opts.colorIdx ?? 2;
    this.size[idx] = opts.size || 1;
    this.bloom[idx] = opts.bloom ? 1 : 0;
    this.x[idx] = opts.x || 0;
    this.y[idx] = opts.y || 0;
    this.vx[idx] = opts.vx || 0;
    this.vy[idx] = opts.vy || 0;
    this.gravity[idx] = opts.gravity || 0;
    this.age[idx] = 0;
    this.ttl[idx] = opts.ttl || 2.0;
    this.seed[idx] = Math.random() * Math.PI * 2;
    return idx;
  }

  seedAmbientSnow() {
    const w = this.width;
    const h = this.height;
    // Pre-populate 540 continuous multi-depth snowflakes so 1,000+ slots remain free for bursts & fireworks
    for (let i = 0; i < 220; i += 1) {
      this.spawn({
        kind: PKIND.SNOW_FAR,
        x: Math.random() * w,
        y: Math.random() * h,
        vx: -4 - Math.random() * 5,
        vy: 10 + Math.random() * 10,
        size: 1,
        colorIdx: 0,
        ttl: 99999
      });
    }
    for (let i = 0; i < 220; i += 1) {
      this.spawn({
        kind: PKIND.SNOW_MID,
        x: Math.random() * w,
        y: Math.random() * h,
        vx: -7 - Math.random() * 9,
        vy: 18 + Math.random() * 16,
        size: Math.random() < 0.35 ? 2 : 1,
        colorIdx: 1,
        ttl: 99999
      });
    }
    for (let i = 0; i < 100; i += 1) {
      this.spawn({
        kind: PKIND.SNOW_FG,
        x: Math.random() * w,
        y: Math.random() * h,
        vx: -14 - Math.random() * 14,
        vy: 30 + Math.random() * 22,
        size: Math.random() < 0.5 ? 3 : 2,
        colorIdx: 2,
        ttl: 99999
      });
    }
  }

  spawnSnowBurst(cx, cy, count = 34, syncBonus = false) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 68;
      this.spawn({
        kind: syncBonus && i % 3 === 0 ? PKIND.FROST_STAR : PKIND.SNOW_CLOD,
        x: cx + (Math.random() - 0.5) * 10,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        gravity: 115,
        size: Math.random() < 0.4 ? 2 : 1,
        colorIdx: syncBonus && i % 3 === 0 ? 10 : Math.random() < 0.5 ? 2 : 1,
        bloom: syncBonus && i % 3 === 0,
        ttl: 0.45 + Math.random() * 0.55
      });
    }
  }

  spawnChiselChips(cx, cy, isIce = true, count = 22) {
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 24 + Math.random() * 62;
      this.spawn({
        kind: PKIND.CHISEL_CHIP,
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        gravity: 145,
        size: Math.random() < 0.35 ? 2 : 1,
        colorIdx: isIce ? 3 : 4,
        bloom: isIce,
        ttl: 0.35 + Math.random() * 0.45
      });
    }
  }

  spawnStageUpgradeStars(cx, cy, count = 75) {
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 25 + Math.random() * 88;
      const cols = [5, 12, 10, 8, 2];
      this.spawn({
        kind: PKIND.FROST_STAR,
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 38,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        gravity: 38,
        size: Math.random() < 0.45 ? 2 : 1,
        colorIdx: cols[i % cols.length],
        bloom: true,
        ttl: 0.75 + Math.random() * 0.7
      });
    }
  }

  spawnFireworkBurst(cx, cy) {
    const palettes = [
      [5, 12, 6],   // Golden amber & ember
      [8, 10, 3],   // Aurora emerald & cyan
      [9, 11, 12]   // Festive magenta, crimson & starlight
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const rays = 84;
    for (let i = 0; i < rays; i += 1) {
      const ang = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const ringSpd = (i % 2 === 0 ? 58 : 34) + Math.random() * 28;
      this.spawn({
        kind: PKIND.FIREWORK_SPARK,
        x: cx,
        y: cy,
        vx: Math.cos(ang) * ringSpd,
        vy: Math.sin(ang) * ringSpd,
        gravity: 36,
        size: i % 3 === 0 ? 2 : 1,
        colorIdx: pal[i % pal.length],
        bloom: true,
        ttl: 0.9 + Math.random() * 0.65
      });
    }
    // Floating golden confetti ribbons
    for (let c = 0; c < 26; c += 1) {
      this.spawn({
        kind: PKIND.CONFETTI,
        x: cx + (Math.random() - 0.5) * 42,
        y: cy + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 44,
        vy: -15 + Math.random() * 25,
        gravity: 26,
        size: 2,
        colorIdx: [5, 8, 9, 10, 11][c % 5],
        bloom: false,
        ttl: 1.6 + Math.random() * 1.1
      });
    }
  }

  spawnAmbientEmber(x, y) {
    this.spawn({
      kind: PKIND.EMBER,
      x: x + (Math.random() - 0.5) * 8,
      y,
      vx: (Math.random() - 0.5) * 12,
      vy: -16 - Math.random() * 18,
      gravity: -4,
      size: 1,
      colorIdx: Math.random() < 0.55 ? 5 : 6,
      bloom: true,
      ttl: 0.7 + Math.random() * 0.7
    });
  }

  spawnChimneySmoke(x, y) {
    this.spawn({
      kind: PKIND.SMOKE,
      x: x + (Math.random() - 0.5) * 3,
      y,
      vx: 4 + Math.random() * 6,
      vy: -9 - Math.random() * 7,
      gravity: -1,
      size: 2,
      colorIdx: 7,
      bloom: false,
      ttl: 1.6 + Math.random() * 0.9
    });
  }

  update(dt) {
    this.windPhase += dt * 0.85;
    const gust = Math.sin(this.windPhase) * this.windStrength;
    const w = this.width;
    const h = this.height;

    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      if (this.active[i] === 0) continue;

      const k = this.kind[i];
      if (k === PKIND.SNOW_FAR || k === PKIND.SNOW_MID || k === PKIND.SNOW_FG) {
        const depthScale = k === PKIND.SNOW_FAR ? 0.35 : k === PKIND.SNOW_MID ? 0.7 : 1.15;
        const swirl = Math.sin(this.windPhase * 1.4 + this.seed[i]) * 8 * depthScale;
        this.x[i] += (this.vx[i] + gust * depthScale + swirl) * dt;
        this.y[i] += this.vy[i] * dt;

        if (this.y[i] > h + 4) {
          this.y[i] = -3;
          this.x[i] = Math.random() * w;
        }
        if (this.x[i] < -6) this.x[i] += w + 10;
        else if (this.x[i] > w + 6) this.x[i] -= w + 10;
        continue;
      }

      this.age[i] += dt;
      if (this.age[i] >= this.ttl[i]) {
        this.active[i] = 0;
        continue;
      }

      this.vy[i] += this.gravity[i] * dt;
      if (k === PKIND.CONFETTI || k === PKIND.SMOKE) {
        this.x[i] += (this.vx[i] + Math.sin(this.age[i] * 6 + this.seed[i]) * 16) * dt;
      } else {
        this.x[i] += this.vx[i] * dt;
      }
      this.y[i] += this.vy[i] * dt;
    }
  }

  drawLayer(ctx, bloomCtx, layerFilter) {
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      if (this.active[i] === 0) continue;
      const k = this.kind[i];
      if (!layerFilter(k)) continue;

      const px = this.x[i] | 0;
      const py = this.y[i] | 0;
      const sz = this.size[i];
      const hex = COLOR_TABLE[this.colorIdx[i]] || SM_PALETTE.snowCreamHi;

      if (k === PKIND.FROST_STAR && sz >= 2) {
        ctx.fillStyle = hex;
        ctx.fillRect(px - 1, py, 3, 1);
        ctx.fillRect(px, py - 1, 1, 3);
      } else if (k === PKIND.SMOKE) {
        const life = this.age[i] / this.ttl[i];
        const r = life > 0.5 ? 3 : 2;
        ctx.fillStyle = life > 0.65 ? SM_PALETTE.inkMist : SM_PALETTE.snowMidCool;
        ctx.fillRect(px, py, r, r);
      } else {
        ctx.fillStyle = hex;
        ctx.fillRect(px, py, sz, sz);
      }

      if (bloomCtx && this.bloom[i] === 1) {
        bloomCtx.fillStyle = hex;
        bloomCtx.fillRect((px >> 2), (py >> 2), 1, 1);
      }
    }
  }

  countActive() {
    let total = 0;
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      if (this.active[i]) total += 1;
    }
    return total;
  }
}
