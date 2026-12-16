// Object-Pooled Particle, Camera Rig, Hit-Stop & Spring-Damper Physics Engine (VFXEngine)
// Supports 850+ concurrent pooled particles with zero GC churn per frame.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export class Spring1D {
  constructor(initial = 0, stiffness = 170, damping = 18) {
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
    const accel = force + damp;
    this.velocity += accel * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

export function computeSquashStretch(velocity, sensitivity = 0.0009, maxDeform = 0.26) {
  const stretch = Math.max(-maxDeform, Math.min(maxDeform, Math.abs(velocity) * sensitivity));
  return {
    sx: 1 + stretch * 0.65,
    sy: 1 - stretch * 0.55
  };
}

const POOL_CAPACITY = 900;

export class VFXEngine {
  constructor() {
    this.pool = new Array(POOL_CAPACITY);
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i] = {
        active: false,
        kind: "spark", // "spark" | "smoke" | "ember" | "liquid" | "debris" | "pixel_debris" | "confetti" | "hitsplat" | "shockwave" | "callout"
        layer: 3, // 3 = entity layer, 4 = foreground layer
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        drag: 0.98,
        size: 6,
        endSize: 2,
        rot: 0,
        vRot: 0,
        sides: 5,
        color: "#38bdf8",
        color2: "#ffffff",
        alpha: 1,
        glow: true,
        life: 0,
        maxLife: 1,
        seed: 0,
        text: ""
      };
    }
    this.cursor = 0;

    // Camera Rig & Tactile Juice
    this.trauma = 0;
    this.shakeTime = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camAngle = 0;
    this.zoomSpring = new Spring1D(1, 210, 17);
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
    this.flashColor = "#ffffff";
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
        return p;
      }
    }
    // Overwrite oldest slot if full
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_CAPACITY;
    p.active = true;
    return p;
  }

  addTrauma(amount = 0.35) {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  zoomPunch(delta = 0.045) {
    this.zoomSpring.impulse(delta * 16);
  }

  triggerHitStop(ms = 42) {
    this.hitStopSec = Math.max(this.hitStopSec, Math.min(0.065, ms / 1000));
  }

  triggerChromatic(intensity = 0.85) {
    this.chromatic = Math.max(this.chromatic, Math.min(1.4, intensity));
  }

  triggerFlash(color = "#ffffff", alpha = 0.28) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, Math.min(0.65, alpha));
  }

  heavyImpact(x, y, color = "#f97316", scale = 1) {
    this.addTrauma(0.55 * scale);
    this.zoomPunch(0.05 * scale);
    this.triggerHitStop(44);
    this.triggerChromatic(0.95 * scale);
    this.spawnShockwave(x, y, { color, endSize: 190 * scale, maxLife: 0.46 });
    this.burstSparks(x, y, Math.round(28 * scale), { color, speed: 520 * scale });
    this.burstDebris(x, y, Math.round(14 * scale), { color, speed: 380 * scale });
    this.burstSmoke(x, y, Math.round(10 * scale), { color: "rgba(226,232,240,0.5)" });
  }

  burstSparks(x, y, count = 18, opts = {}) {
    const baseSpeed = opts.speed || 380;
    const spread = opts.spread ?? Math.PI * 2;
    const baseAngle = opts.angle ?? 0;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = baseAngle + (Math.random() - 0.5) * spread;
      const spd = baseSpeed * (0.35 + Math.random() * 0.85);
      p.kind = "spark";
      p.layer = opts.layer || 3;
      p.x = x + (Math.random() - 0.5) * 8;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = opts.gravity ?? 540;
      p.drag = 0.94;
      p.size = opts.size || 3 + Math.random() * 3;
      p.endSize = 0.8;
      p.color = opts.color || "#facc15";
      p.color2 = opts.color2 || "#ffffff";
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
      p.layer = opts.layer || 3;
      p.x = x + (Math.random() - 0.5) * (opts.jitter || 24);
      p.y = y + (Math.random() - 0.5) * (opts.jitter || 18);
      p.vx = (opts.vx || 0) + (Math.random() - 0.5) * 75;
      p.vy = (opts.vy ?? -85) - Math.random() * 70;
      p.ax = 0;
      p.ay = opts.buoyancy ?? -35;
      p.drag = 0.96;
      p.size = (opts.size || 16) * (0.7 + Math.random() * 0.6);
      p.endSize = p.size * (2.2 + Math.random() * 0.9);
      p.color = opts.color || "rgba(148, 163, 184, 0.42)";
      p.alpha = opts.alpha ?? 0.52;
      p.glow = Boolean(opts.glow);
      p.seed = Math.random() * 100;
      p.life = 0;
      p.maxLife = (opts.maxLife || 1.15) * (0.75 + Math.random() * 0.55);
    }
  }

  spawnAmbientEmber(x, y, opts = {}) {
    const p = this._alloc();
    p.kind = "ember";
    p.layer = opts.layer || 4;
    p.x = x;
    p.y = y;
    p.vx = (opts.vx || 0) + (Math.random() - 0.5) * 40;
    p.vy = (opts.vy ?? -55) - Math.random() * 45;
    p.ax = 0;
    p.ay = -12;
    p.drag = 0.99;
    p.size = opts.size || 2 + Math.random() * 3.2;
    p.endSize = 0.5;
    p.color = opts.color || "#fb923c";
    p.alpha = opts.alpha ?? 0.85;
    p.glow = opts.glow !== false;
    p.seed = Math.random() * 50;
    p.life = 0;
    p.maxLife = (opts.maxLife || 2.1) * (0.7 + Math.random() * 0.6);
  }

  burstLiquid(x, y, count = 14, opts = {}) {
    const baseSpeed = opts.speed || 260;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * (opts.spread || 1.9);
      const spd = baseSpeed * (0.4 + Math.random() * 0.8);
      p.kind = "liquid";
      p.layer = opts.layer || 3;
      p.x = x + (Math.random() - 0.5) * 16;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = opts.gravity ?? 720;
      p.drag = 0.98;
      p.size = (opts.size || 5.5) * (0.65 + Math.random() * 0.7);
      p.endSize = p.size * 0.4;
      p.color = opts.color || "#38bdf8";
      p.alpha = 0.92;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.68) * (0.75 + Math.random() * 0.5);
    }
  }

  burstDebris(x, y, count = 12, opts = {}) {
    const baseSpeed = opts.speed || 320;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = Math.random() * Math.PI * 2;
      const spd = baseSpeed * (0.35 + Math.random() * 0.85);
      p.kind = "debris";
      p.layer = opts.layer || 3;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 90;
      p.ax = 0;
      p.ay = opts.gravity ?? 820;
      p.drag = 0.97;
      p.size = (opts.size || 9) * (0.6 + Math.random() * 0.8);
      p.endSize = p.size * 0.75;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 16;
      p.sides = 4 + Math.floor(Math.random() * 3);
      p.color = opts.color || "#94a3b8";
      p.color2 = opts.color2 || "#cbd5e1";
      p.alpha = 1;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.85) * (0.7 + Math.random() * 0.5);
    }
  }

  spawnShockwave(x, y, opts = {}) {
    const p = this._alloc();
    p.kind = "shockwave";
    p.layer = opts.layer || 3;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.size = opts.startSize || 12;
    p.endSize = opts.endSize || 180;
    p.color = opts.color || "#38bdf8";
    p.alpha = opts.alpha ?? 0.95;
    p.glow = true;
    p.life = 0;
    p.maxLife = opts.maxLife || 0.48;
  }

  spawnCallout(x, y, text, opts = {}) {
    if (!text) return;
    const p = this._alloc();
    p.kind = "callout";
    p.layer = 4;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 28;
    p.vy = opts.vy ?? -78;
    p.ax = 0;
    p.ay = 22;
    p.drag = 0.96;
    p.size = opts.size || 24;
    p.color = opts.color || "#facc15";
    p.color2 = opts.stroke || "#090d16";
    p.alpha = 1;
    p.glow = true;
    p.text = String(text);
    p.life = 0;
    p.maxLife = opts.maxLife || 1.05;
  }

  burstPixelDebris(x, y, count = 14, opts = {}) {
    const baseSpeed = opts.speed || 280;
    const colors = opts.colors || [opts.color || "#facc15", opts.color2 || "#fb923c"];
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = (opts.angle ?? -Math.PI * 0.5) + (Math.random() - 0.5) * (opts.spread ?? Math.PI * 2);
      const spd = baseSpeed * (0.35 + Math.random() * 0.85);
      p.kind = "pixel_debris";
      p.layer = opts.layer || 3;
      p.x = x + (Math.random() - 0.5) * 12;
      p.y = y + (Math.random() - 0.5) * 12;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 65;
      p.ax = 0;
      p.ay = opts.gravity ?? 760;
      p.drag = 0.97;
      p.size = opts.size || 7 + (i % 3) * 3;
      p.endSize = p.size;
      p.color = colors[i % colors.length];
      p.color2 = "#090a14";
      p.alpha = 1;
      p.glow = Boolean(opts.glow);
      p.life = 0;
      p.maxLife = (opts.maxLife || 0.78) * (0.7 + Math.random() * 0.55);
    }
  }

  burstConfetti(x, y, count = 32, opts = {}) {
    const palette = opts.colors || ["#38bdf8", "#facc15", "#f43f5e", "#34d399", "#c084fc", "#fb923c"];
    const baseSpeed = opts.speed || 440;
    for (let i = 0; i < count; i += 1) {
      const p = this._alloc();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * (opts.spread || 2.2);
      const spd = baseSpeed * (0.35 + Math.random() * 0.9);
      p.kind = "confetti";
      p.layer = opts.layer || 4;
      p.x = x + (Math.random() - 0.5) * 26;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.ax = 0;
      p.ay = opts.gravity ?? 390;
      p.drag = 0.95;
      p.size = opts.size || 9 + Math.random() * 5;
      p.endSize = p.size * 0.85;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 14;
      p.seed = Math.random() * 30;
      p.color = palette[i % palette.length];
      p.alpha = 0.96;
      p.glow = true;
      p.life = 0;
      p.maxLife = (opts.maxLife || 1.55) * (0.75 + Math.random() * 0.55);
    }
  }

  spawnHitsplat(x, y, text, color = "#dc2626", opts = {}) {
    const p = this._alloc();
    p.kind = "hitsplat";
    p.layer = opts.layer || 4;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 22;
    p.vy = opts.vy ?? -56;
    p.ax = 0;
    p.ay = 0;
    p.drag = 0.96;
    p.size = opts.size || 20;
    p.color = color;
    p.color2 = "#090a14";
    p.alpha = 1;
    p.glow = true;
    p.text = String(text);
    p.life = 0;
    p.maxLife = opts.maxLife || 0.95;
  }

  step(rawDt) {
    // Camera shake & chromatic decay always advance so freeze-frames feel electric
    this.shakeTime += rawDt;
    this.trauma = Math.max(0, this.trauma - rawDt * 1.45);
    const shake = this.trauma * this.trauma;
    this.camOffsetX =
      (Math.sin(this.shakeTime * 53.1) * 0.6 + Math.cos(this.shakeTime * 87.3) * 0.4) * 26 * shake;
    this.camOffsetY =
      (Math.cos(this.shakeTime * 61.7) * 0.6 + Math.sin(this.shakeTime * 93.9) * 0.4) * 22 * shake;
    this.camAngle = Math.sin(this.shakeTime * 47.2) * 0.024 * shake;

    this.zoomSpring.step(rawDt);
    this.chromatic = Math.max(0, this.chromatic - rawDt * 3.4);
    this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 2.2);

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

      if (p.kind !== "shockwave") {
        p.vx += p.ax * dt;
        p.vy += p.ay * dt;
        const d = dampPow(p.drag);
        p.vx *= d;
        p.vy *= d;
        if (p.kind === "smoke" || p.kind === "ember") {
          p.x += (p.vx + Math.sin(p.life * 4.2 + p.seed) * 28) * dt;
        } else {
          p.x += p.vx * dt;
        }
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
      }
    }

    return dt;
  }

  renderLayer(ctx, glowCtx, targetLayer = 3) {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active || p.layer !== targetLayer) continue;

      const t = Math.max(0, Math.min(1, p.life / p.maxLife));
      const inv = 1 - t;
      const curSize = p.size + (p.endSize - p.size) * t;

      if (p.kind === "spark") {
        const len = Math.max(curSize * 1.5, Math.hypot(p.vx, p.vy) * 0.032);
        const ang = Math.atan2(p.vy, p.vx);
        const tx = p.x - Math.cos(ang) * len;
        const ty = p.y - Math.sin(ang) * len;

        ctx.save();
        ctx.globalAlpha = inv * p.alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, curSize);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.strokeStyle = p.color2;
        ctx.lineWidth = Math.max(0.8, curSize * 0.45);
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(ang) * len * 0.45, p.y - Math.sin(ang) * len * 0.45);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();

        if (glowCtx && p.glow) {
          glowCtx.save();
          glowCtx.globalAlpha = inv * 0.75;
          glowCtx.strokeStyle = p.color;
          glowCtx.lineWidth = curSize * 2.4;
          glowCtx.lineCap = "round";
          glowCtx.beginPath();
          glowCtx.moveTo(tx, ty);
          glowCtx.lineTo(p.x, p.y);
          glowCtx.stroke();
          glowCtx.restore();
        }
      } else if (p.kind === "smoke") {
        const fadeIn = Math.min(1, t * 4.5);
        const a = fadeIn * inv * inv * p.alpha;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, curSize), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === "ember" || p.kind === "liquid") {
        const flicker = p.kind === "ember" ? 0.75 + 0.25 * Math.sin(p.life * 18 + p.seed) : 1;
        const a = inv * p.alpha * flicker;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, curSize), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (glowCtx && p.glow) {
          glowCtx.save();
          glowCtx.globalAlpha = a * 0.7;
          glowCtx.fillStyle = p.color;
          glowCtx.beginPath();
          glowCtx.arc(p.x, p.y, Math.max(2, curSize * 2.5), 0, Math.PI * 2);
          glowCtx.fill();
          glowCtx.restore();
        }
      } else if (p.kind === "debris") {
        ctx.save();
        ctx.globalAlpha = Math.min(1, inv * 1.35) * p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color2;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const sides = p.sides || 5;
        for (let s = 0; s < sides; s += 1) {
          const a = (s / sides) * Math.PI * 2;
          const rad = curSize * (s % 2 === 0 ? 1 : 0.68);
          if (s === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === "pixel_debris") {
        const s = Math.max(3, Math.round(curSize));
        const px = Math.round(p.x - s * 0.5);
        const py = Math.round(p.y - s * 0.5);
        ctx.save();
        ctx.globalAlpha = Math.min(1, inv * 1.4) * p.alpha;
        ctx.fillStyle = p.color2;
        ctx.fillRect(px - 1, py - 1, s + 2, s + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(px, py, Math.max(1, Math.floor(s * 0.4)), Math.max(1, Math.floor(s * 0.4)));
        ctx.restore();
      } else if (p.kind === "confetti") {
        const flutter = Math.cos(p.life * 11 + p.seed);
        ctx.save();
        ctx.globalAlpha = Math.min(1, inv * 1.5) * p.alpha;
        ctx.translate(p.x + Math.sin(p.life * 5 + p.seed) * 6, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(0.2, Math.abs(flutter)));
        ctx.fillStyle = p.color;
        ctx.fillRect(-curSize * 0.6, -curSize * 0.32, curSize * 1.2, curSize * 0.64);
        ctx.restore();
      } else if (p.kind === "hitsplat") {
        const pop = t < 0.14 ? 0.6 + (t / 0.14) * 0.55 : 1;
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.translate(p.x, p.y);
        ctx.scale(pop, pop);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const a = (k / 8) * Math.PI * 2;
          const rOut = p.size * (k % 2 === 0 ? 1.12 : 0.78);
          if (k === 0) ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
          else ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.max(11, Math.round(p.size * 0.72))}px "Orbitron", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.text, 0, 1);
        ctx.restore();
      } else if (p.kind === "shockwave") {
        const ease = 1 - Math.pow(1 - t, 3);
        const rad = p.size + (p.endSize - p.size) * ease;
        const lw = Math.max(1.2, (1 - ease) * 11);
        ctx.save();
        ctx.globalAlpha = (1 - ease) * p.alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (glowCtx) {
          glowCtx.save();
          glowCtx.globalAlpha = (1 - ease) * 0.85;
          glowCtx.strokeStyle = p.color;
          glowCtx.lineWidth = lw * 2.3;
          glowCtx.beginPath();
          glowCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          glowCtx.stroke();
          glowCtx.restore();
        }
      } else if (p.kind === "callout") {
        const pop = t < 0.16 ? 0.55 + (t / 0.16) * 0.65 : t < 0.28 ? 1.2 - ((t - 0.16) / 0.12) * 0.2 : 1;
        const fade = t > 0.7 ? (1 - t) / 0.3 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.translate(p.x, p.y);
        ctx.scale(pop, pop);
        ctx.font = `900 ${Math.round(p.size)}px "Orbitron", "Chakra Petch", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = p.color2;
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, 0, 0);
        ctx.restore();
      }
    }
  }
}
