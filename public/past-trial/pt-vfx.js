// The SLSJ Past Tense Championship — 32-Bit Pixel-Snapped Particle & Juice Engine (VFXEngine)
// 1,300 object-pooled pixel particles (1x1, 2x2, 3x3 & baked 32-bit debris sprites),
// homing keycap-to-monolith rune sparks, 60-100 floor-bouncing shatter chunks,
// victory pixel confetti, pixel-snapped trauma shake, zoom-punch & 45ms hit-stop.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { BUF_H, BUF_W, PAL, drawBitmapText } from "./pt-sprites32.js";

export class Spring1D {
  constructor(initial = 0, stiffness = 190, damping = 18) {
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
    const force = (this.target - this.value) * this.stiffness;
    const damp = -this.velocity * this.damping;
    this.velocity += (force + damp) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

export function computeSquashStretch(velocity, sensitivity = 0.0018, maxDeform = 0.22) {
  const stretch = Math.max(-maxDeform, Math.min(maxDeform, Math.abs(velocity) * sensitivity));
  return {
    sx: 1 + stretch * 0.58,
    sy: 1 - stretch * 0.48
  };
}

const POOL_CAPACITY = 1300;
const ARENA_FLOOR_Y = 232;

export class VFXEngine {
  constructor() {
    this.pool = new Array(POOL_CAPACITY);
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i] = {
        active: false,
        kind: "px", // "px" | "homing" | "debris" | "smoke" | "shockwave" | "confetti" | "callout"
        layer: 6, // 5 = midground, 6 = arena entities, 7 = foreground
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        tx: 0,
        ty: 0,
        drag: 0.98,
        bounce: 0,
        floorY: ARENA_FLOOR_Y,
        size: 2,
        endSize: 1,
        spriteIdx: 0,
        color: PAL.gold1,
        color2: PAL.ink,
        glow: true,
        life: 0,
        maxLife: 1,
        bounces: 0,
        text: ""
      };
    }
    this.cursor = 0;

    // Tactile Camera Rig (operating in 480x360 pixel buffer space)
    this.trauma = 0;
    this.shakeTime = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.zoomSpring = new Spring1D(1, 220, 17);
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
    this.flashColor = PAL.gold1;
  }

  reset() {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i].active = false;
    }
    this.trauma = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.zoomSpring.snap(1);
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
  }

  _alloc() {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const idx = (this.cursor + i) % POOL_CAPACITY;
      if (!this.pool[idx].active) {
        this.cursor = (idx + 1) % POOL_CAPACITY;
        return this.pool[idx];
      }
    }
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_CAPACITY;
    return p;
  }

  spawn(opts) {
    const p = this._alloc();
    p.active = true;
    p.kind = opts.kind || "px";
    p.layer = opts.layer ?? 6;
    p.x = opts.x ?? 0;
    p.y = opts.y ?? 0;
    p.vx = opts.vx ?? 0;
    p.vy = opts.vy ?? 0;
    p.ax = opts.ax ?? 0;
    p.ay = opts.ay ?? 0;
    p.tx = opts.tx ?? 0;
    p.ty = opts.ty ?? 0;
    p.drag = opts.drag ?? 0.985;
    p.bounce = opts.bounce ?? 0;
    p.floorY = opts.floorY ?? ARENA_FLOOR_Y;
    p.size = opts.size ?? 2;
    p.endSize = opts.endSize ?? 1;
    p.spriteIdx = opts.spriteIdx ?? 0;
    p.color = opts.color || PAL.gold1;
    p.color2 = opts.color2 || PAL.ink;
    p.glow = opts.glow ?? true;
    p.life = 0;
    p.maxLife = Math.max(0.06, opts.maxLife ?? 0.65);
    p.bounces = 0;
    p.text = opts.text || "";
    return p;
  }

  addTrauma(amount = 0.28) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  zoomPunch(impulse = 0.65) {
    this.zoomSpring.impulse(impulse);
  }

  triggerHitStop(ms = 45) {
    this.hitStopSec = Math.max(this.hitStopSec, Math.min(0.065, ms / 1000));
  }

  triggerChromatic(amount = 0.7) {
    this.chromatic = Math.max(this.chromatic, Math.min(1, amount));
  }

  triggerFlash(color = PAL.goldHi, alpha = 0.25) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  // Launches a glowing rune spark trail from the tapped 4:3 QWERTY keycap straight into the Verb Monolith
  burstHomingRuneSparks(fromX, fromY, toX, toY) {
    for (let i = 0; i < 14; i += 1) {
      const spreadA = (Math.random() - 0.5) * 2.4;
      const spd = 45 + Math.random() * 90;
      this.spawn({
        kind: "homing",
        layer: 7,
        x: fromX + (Math.random() - 0.5) * 8,
        y: fromY + (Math.random() - 0.5) * 5,
        vx: Math.cos(-Math.PI * 0.5 + spreadA) * spd,
        vy: Math.sin(-Math.PI * 0.5 + spreadA) * spd,
        tx: toX + (Math.random() - 0.5) * 14,
        ty: toY + (Math.random() - 0.5) * 18,
        drag: 0.92,
        size: i % 3 === 0 ? 3 : 2,
        endSize: 1,
        color: i % 4 === 0 ? PAL.cyanHi : i % 2 === 0 ? PAL.goldHi : PAL.gold1,
        maxLife: 0.32 + Math.random() * 0.18,
        glow: true
      });
    }
    // Immediate crisp keycap pop sparks
    for (let i = 0; i < 8; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 65;
      this.spawn({
        kind: "px",
        layer: 7,
        x: fromX,
        y: fromY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        ay: 140,
        drag: 0.94,
        size: 2,
        endSize: 1,
        color: PAL.goldHi,
        maxLife: 0.24 + Math.random() * 0.14,
        glow: true
      });
    }
  }

  // Detonates 65-100 pixel marble/gold debris chunks with gravity, floor bounce, smoke & pixel shockwaves
  burstMonolithShatter(x, y, multiplier = 1, isCritical = false) {
    const chunkCount = Math.min(100, 64 + multiplier * 9 + (isCritical ? 8 : 0));

    // 1. 16+ large baked 32-bit marble/bronze/gold sprite shards + crisp 2x2/3x3 stone fragments
    for (let i = 0; i < chunkCount; i += 1) {
      const ang = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84 + (Math.random() - 0.5) * 1.1;
      const spd = 55 + Math.random() * 165;
      const useSprite = i < 24;
      const cols = [PAL.marbleHi, PAL.marble1, PAL.marble3, PAL.goldHi, PAL.gold1, PAL.terra1, PAL.bronze1];
      this.spawn({
        kind: useSprite ? "debris" : "px",
        layer: 6,
        x: x + (Math.random() - 0.5) * 22,
        y: y + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        ay: 320,
        drag: 0.988,
        bounce: 0.46,
        floorY: ARENA_FLOOR_Y - 4 + (i % 14),
        size: useSprite ? 4 : 2 + (i % 2),
        endSize: 1,
        spriteIdx: i % 16,
        color: cols[i % cols.length],
        glow: i % 3 === 0,
        maxLife: 0.85 + Math.random() * 0.55
      });
    }

    // 2. Trailing pixel smoke puffs
    for (let i = 0; i < 14; i += 1) {
      this.spawn({
        kind: "smoke",
        layer: 6,
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 42,
        vy: -18 - Math.random() * 34,
        drag: 0.94,
        size: 4 + (i % 4),
        endSize: 9 + (i % 4),
        color: i % 2 === 0 ? PAL.marble2 : PAL.marble3,
        glow: false,
        maxLife: 0.48 + Math.random() * 0.25
      });
    }

    // 3. High-velocity radiant pixel sparks
    const sparkCount = 30 + multiplier * 8;
    for (let i = 0; i < sparkCount; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 195;
      this.spawn({
        kind: "px",
        layer: 7,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        ay: 90,
        drag: 0.94,
        size: i % 3 === 0 ? 3 : 2,
        endSize: 1,
        color: isCritical ? PAL.cyanHi : multiplier >= 3 ? PAL.terra1 : PAL.goldHi,
        glow: true,
        maxLife: 0.35 + Math.random() * 0.26
      });
    }

    // 4. Expanding pixel-stepped shockwave ring(s)
    this.spawn({
      kind: "shockwave",
      layer: 6,
      x,
      y,
      size: 6,
      endSize: 58 + multiplier * 10,
      color: isCritical ? PAL.cyanHi : multiplier >= 3 ? PAL.gold2 : PAL.goldHi,
      glow: true,
      maxLife: 0.38
    });
    if (isCritical || multiplier >= 3) {
      this.spawn({
        kind: "shockwave",
        layer: 7,
        x,
        y,
        size: 3,
        endSize: 82,
        color: PAL.gold1,
        glow: true,
        maxLife: 0.46
      });
    }
  }

  // Sand-kick pixel puffs behind sprinting champion
  spawnSandKick(x, y) {
    for (let i = 0; i < 4; i += 1) {
      this.spawn({
        kind: "px",
        layer: 6,
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 2,
        vx: -24 - Math.random() * 34,
        vy: -12 - Math.random() * 22,
        ay: 85,
        drag: 0.92,
        size: 2 + (i % 2),
        endSize: 1,
        color: i % 2 === 0 ? PAL.sandHi : PAL.sand1,
        glow: false,
        maxLife: 0.32 + Math.random() * 0.16
      });
    }
  }

  // Rising Olympic brazier pixel embers
  spawnBrazierEmber(x, y, boost = 1) {
    this.spawn({
      kind: "px",
      layer: 5,
      x: x + (Math.random() - 0.5) * 8,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -22 - Math.random() * 30 * boost,
      ay: -6,
      drag: 0.99,
      size: Math.random() < 0.35 ? 2 : 1,
      endSize: 1,
      color: Math.random() < 0.45 ? PAL.goldHi : Math.random() < 0.7 ? PAL.gold1 : PAL.terra1,
      glow: true,
      maxLife: 0.75 + Math.random() * 0.55
    });
  }

  // Celebratory Golden Pixel Confetti Shower on New Personal Best & Champion S-Rank
  burstVictoryConfetti() {
    const colors = [PAL.goldHi, PAL.gold1, PAL.gold2, PAL.crimson1, PAL.cobaltHi, PAL.marbleHi];
    for (let i = 0; i < 150; i += 1) {
      this.spawn({
        kind: "confetti",
        layer: 7,
        x: 24 + Math.random() * (BUF_W - 48),
        y: -8 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 55,
        vy: 35 + Math.random() * 75,
        ay: 45,
        drag: 0.985,
        size: 2 + (i % 2),
        endSize: 2,
        spriteIdx: i,
        color: colors[i % colors.length],
        glow: i % 2 === 0,
        maxLife: 1.8 + Math.random() * 1.4
      });
    }
  }

  spawnCallout(x, y, text, color = PAL.goldHi) {
    this.spawn({
      kind: "callout",
      layer: 7,
      x,
      y,
      vx: 0,
      vy: -28,
      drag: 0.95,
      size: 1,
      color,
      color2: PAL.ink,
      glow: true,
      maxLife: 0.9,
      text
    });
  }

  step(dt) {
    if (this.hitStopSec > 0) {
      this.hitStopSec = Math.max(0, this.hitStopSec - dt);
      this.shakeTime += dt * 40;
      return true;
    }

    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.shakeTime += dt * 36;
    const shake = this.trauma * this.trauma;
    // Pixel-snapped integer camera shake offsets
    this.camOffsetX = Math.round(Math.sin(this.shakeTime * 1.8) * 7 * shake);
    this.camOffsetY = Math.round(Math.cos(this.shakeTime * 2.4) * 5 * shake);

    this.zoomSpring.step(dt);
    this.chromatic = Math.max(0, this.chromatic - dt * 2.8);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.0);

    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      if (p.kind === "homing") {
        // Accelerate strongly toward monolith target
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        p.vx += dx * 26 * dt;
        p.vy += dy * 26 * dt;
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5 && p.life > 0.1) {
          p.active = false;
          continue;
        }
      } else if (p.kind === "confetti") {
        p.vx += Math.sin(p.life * 8 + p.spriteIdx) * 65 * dt;
      }

      p.vx += p.ax * dt;
      p.vy += p.ay * dt;
      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy *= dragPow;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Arena floor bounce physics for shatter debris
      if (p.bounce > 0 && p.y >= p.floorY && p.vy > 0) {
        p.y = p.floorY;
        p.vy = -p.vy * p.bounce;
        p.vx *= 0.72;
        p.bounces += 1;
        if (Math.abs(p.vy) < 14) {
          p.vy = 0;
          p.ay = 0;
        }
      }
    }
    return false;
  }

  renderLayer(ctx, layer, atlas, bloomCtx = null, bloomScale = 0.5) {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active || p.layer !== layer) continue;
      const t = p.life / p.maxLife;
      const px = Math.round(p.x);
      const py = Math.round(p.y);

      if (p.kind === "px" || p.kind === "homing") {
        const sz = t > 0.75 ? 1 : Math.max(1, Math.round(p.size));
        ctx.fillStyle = PAL.ink;
        if (sz >= 2) ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, sz, sz);

        if (bloomCtx && p.glow) {
          bloomCtx.fillStyle = p.color;
          bloomCtx.fillRect(Math.round(px * bloomScale), Math.round(py * bloomScale), Math.max(1, sz), Math.max(1, sz));
        }
      } else if (p.kind === "debris" && atlas?.debris) {
        if (t > 0.85 && (Math.floor(p.life * 30) & 1) === 0) continue; // crisp retro blink-out
        const spr = atlas.debris[p.spriteIdx % atlas.debris.length];
        ctx.drawImage(spr, Math.round(px - spr.width * 0.5), Math.round(py - spr.height * 0.5));
      } else if (p.kind === "smoke") {
        if (t > 0.7 && (i + Math.floor(t * 16)) % 2 === 0) continue; // dithered fade
        const sz = Math.round(p.size + (p.endSize - p.size) * t);
        const half = Math.floor(sz * 0.5);
        ctx.fillStyle = p.color;
        ctx.fillRect(px - half, py - half + 1, sz, sz - 2);
        ctx.fillRect(px - half + 1, py - half, sz - 2, sz);
      } else if (p.kind === "confetti") {
        const w = (Math.floor(p.life * 12 + p.spriteIdx) % 2) + 1;
        const h = p.size;
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(px - 1, py - 1, w + 2, h + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, w, h);
        if (bloomCtx && p.glow) {
          bloomCtx.fillStyle = p.color;
          bloomCtx.fillRect(Math.round(px * bloomScale), Math.round(py * bloomScale), 1, 1);
        }
      } else if (p.kind === "shockwave") {
        const rad = Math.round(p.size + (p.endSize - p.size) * t);
        const steps = Math.max(16, Math.min(48, rad * 2));
        ctx.fillStyle = p.color;
        for (let s = 0; s < steps; s += 1) {
          if (t > 0.65 && (s & 1) === 1) continue;
          const a = (s / steps) * Math.PI * 2;
          const rx = px + Math.round(Math.cos(a) * rad);
          const ry = py + Math.round(Math.sin(a) * rad * 0.65);
          ctx.fillRect(rx, ry, 2, 2);
          if (bloomCtx && p.glow && (s & 1) === 0) {
            bloomCtx.fillStyle = p.color;
            bloomCtx.fillRect(Math.round(rx * bloomScale), Math.round(ry * bloomScale), 2, 2);
          }
        }
      } else if (p.kind === "callout") {
        if (t > 0.8 && (Math.floor(p.life * 28) & 1) === 0) continue;
        drawBitmapText(ctx, p.text, px, py, {
          color: p.color,
          shadow: PAL.ink,
          scale: 1
        });
      }
    }
  }
}
