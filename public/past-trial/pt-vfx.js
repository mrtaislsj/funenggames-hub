// The SLSJ Past Tense Championship — Object-Pooled Particle, Camera Rig & Physics Engine (VFXEngine)
// 760 concurrent pooled particles (zero GC churn), trauma screen shake, zoom-punch,
// 35-50ms hit-stop freeze frames, and Spring1D spring-damper interpolation.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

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

export function computeSquashStretch(velocity, sensitivity = 0.00085, maxDeform = 0.24) {
  const stretch = Math.max(-maxDeform, Math.min(maxDeform, Math.abs(velocity) * sensitivity));
  return {
    sx: 1 + stretch * 0.62,
    sy: 1 - stretch * 0.52
  };
}

const POOL_CAPACITY = 760;

export class VFXEngine {
  constructor() {
    this.pool = new Array(POOL_CAPACITY);
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i] = {
        active: false,
        kind: "spark", // "spark" | "ember" | "smoke" | "sand" | "shard" | "shockwave" | "leaf" | "callout"
        layer: 3,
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
        color: "#fbbf24",
        color2: "#ffffff",
        alpha: 1,
        glow: true,
        life: 0,
        maxLife: 1,
        text: ""
      };
    }
    this.cursor = 0;

    // Camera rig & tactile juice
    this.trauma = 0;
    this.shakeTime = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camAngle = 0;
    this.zoomSpring = new Spring1D(1, 220, 17);
    this.hitStopSec = 0;
    this.chromatic = 0;
    this.flashAlpha = 0;
    this.flashColor = "#fde68a";
  }

  reset() {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      this.pool[i].active = false;
    }
    this.trauma = 0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camAngle = 0;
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
    p.kind = opts.kind || "spark";
    p.layer = opts.layer ?? 3;
    p.x = opts.x ?? 0;
    p.y = opts.y ?? 0;
    p.vx = opts.vx ?? 0;
    p.vy = opts.vy ?? 0;
    p.ax = opts.ax ?? 0;
    p.ay = opts.ay ?? 0;
    p.drag = opts.drag ?? 0.985;
    p.size = opts.size ?? 6;
    p.endSize = opts.endSize ?? 1;
    p.rot = opts.rot ?? 0;
    p.vRot = opts.vRot ?? 0;
    p.sides = opts.sides ?? 5;
    p.color = opts.color || "#fbbf24";
    p.color2 = opts.color2 || "#fffbeb";
    p.alpha = opts.alpha ?? 1;
    p.glow = opts.glow ?? true;
    p.life = 0;
    p.maxLife = Math.max(0.06, opts.maxLife ?? 0.65);
    p.text = opts.text || "";
    return p;
  }

  addTrauma(amount = 0.25) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  zoomPunch(impulse = 0.72) {
    this.zoomSpring.impulse(impulse);
  }

  triggerHitStop(ms = 42) {
    this.hitStopSec = Math.max(this.hitStopSec, Math.min(0.06, ms / 1000));
  }

  triggerChromatic(amount = 0.7) {
    this.chromatic = Math.max(this.chromatic, Math.min(1, amount));
  }

  triggerFlash(color = "#fef08a", alpha = 0.28) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  // Velocity-stretched golden rune sparks on every typed letter
  burstRuneSparks(x, y, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
      const spd = 120 + Math.random() * 240;
      this.spawn({
        kind: "spark",
        layer: 4,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        ay: 260,
        drag: 0.96,
        size: 3 + Math.random() * 2.5,
        endSize: 0.6,
        color: i % 3 === 0 ? "#fffbeb" : "#fbbf24",
        color2: "#f59e0b",
        maxLife: 0.34 + Math.random() * 0.22,
        glow: true
      });
    }
  }

  // Shattering carved-marble & terracotta verb shield burst on correct answer
  burstShieldShatter(x, y, multiplier = 1) {
    const shards = 18 + multiplier * 5;
    for (let i = 0; i < shards; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 380;
      const isTerracotta = i % 3 === 0;
      this.spawn({
        kind: "shard",
        layer: 3,
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 28,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 120,
        ay: 680,
        drag: 0.99,
        size: 8 + Math.random() * 11,
        endSize: 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        sides: 4 + (i % 3),
        color: isTerracotta ? "#c25934" : i % 2 === 0 ? "#f8f4e8" : "#d97706",
        color2: "#fef3c7",
        maxLife: 0.62 + Math.random() * 0.38,
        glow: i % 4 === 0
      });
    }

    const sparks = 24 + multiplier * 8;
    for (let i = 0; i < sparks; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 190 + Math.random() * 460;
      this.spawn({
        kind: "spark",
        layer: 4,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        ay: 180,
        drag: 0.95,
        size: 3.5 + Math.random() * 3,
        endSize: 0.5,
        color: multiplier >= 3 ? "#fb923c" : "#fde047",
        color2: "#ffffff",
        maxLife: 0.42 + Math.random() * 0.3,
        glow: true
      });
    }

    this.spawn({
      kind: "shockwave",
      layer: 3,
      x,
      y,
      size: 24,
      endSize: 190 + multiplier * 26,
      color: multiplier >= 3 ? "#fb923c" : "#fde047",
      maxLife: 0.42,
      glow: true
    });
  }

  // Swirling arena sand puffs behind champion stride
  spawnSandPuff(x, y) {
    for (let i = 0; i < 4; i += 1) {
      this.spawn({
        kind: "sand",
        layer: 3,
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 6,
        vx: -60 - Math.random() * 80,
        vy: -20 - Math.random() * 45,
        ay: 60,
        drag: 0.94,
        size: 7 + Math.random() * 7,
        endSize: 18 + Math.random() * 8,
        color: "#e6c993",
        alpha: 0.42,
        glow: false,
        maxLife: 0.48 + Math.random() * 0.22
      });
    }
  }

  // Rising brazier embers & warm smoke
  spawnBrazierEmber(x, y, intensity = 1) {
    this.spawn({
      kind: "ember",
      layer: 4,
      x: x + (Math.random() - 0.5) * 18,
      y,
      vx: (Math.random() - 0.5) * 28,
      vy: -55 - Math.random() * 75 * intensity,
      ay: -14,
      drag: 0.99,
      size: 2.2 + Math.random() * 2.4,
      endSize: 0.4,
      color: Math.random() < 0.5 ? "#fb923c" : "#fde047",
      maxLife: 0.9 + Math.random() * 0.7,
      glow: true
    });
    if (Math.random() < 0.35) {
      this.spawn({
        kind: "smoke",
        layer: 2,
        x: x + (Math.random() - 0.5) * 14,
        y: y - 6,
        vx: (Math.random() - 0.5) * 18,
        vy: -32 - Math.random() * 24,
        drag: 0.985,
        size: 10 + Math.random() * 8,
        endSize: 28 + Math.random() * 12,
        color: "#574b42",
        alpha: 0.2,
        glow: false,
        maxLife: 1.1 + Math.random() * 0.5
      });
    }
  }

  spawnCallout(x, y, text, color = "#fef08a") {
    this.spawn({
      kind: "callout",
      layer: 4,
      x,
      y,
      vx: 0,
      vy: -68,
      drag: 0.95,
      size: 26,
      color,
      maxLife: 0.95,
      glow: true,
      text
    });
  }

  step(dt) {
    // Hit-stop freeze frame
    if (this.hitStopSec > 0) {
      this.hitStopSec = Math.max(0, this.hitStopSec - dt);
      this.shakeTime += dt * 36;
      return true; // frozen this frame
    }

    // Camera trauma decay
    this.trauma = Math.max(0, this.trauma - dt * 1.85);
    this.shakeTime += dt * 32;
    const shake = this.trauma * this.trauma;
    this.camOffsetX = Math.sin(this.shakeTime * 1.7) * 18 * shake;
    this.camOffsetY = Math.cos(this.shakeTime * 2.3) * 14 * shake;
    this.camAngle = Math.sin(this.shakeTime * 1.3) * 0.016 * shake;

    this.zoomSpring.step(dt);
    this.chromatic = Math.max(0, this.chromatic - dt * 2.6);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);

    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vx += p.ax * dt;
      p.vy += p.ay * dt;
      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy *= dragPow;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }
    return false;
  }

  renderLayer(ctx, layer, glowCtx = null, glowScale = 0.35) {
    for (let i = 0; i < POOL_CAPACITY; i += 1) {
      const p = this.pool[i];
      if (!p.active || p.layer !== layer) continue;
      const t = p.life / p.maxLife;
      const invT = 1 - t;
      const curSize = p.size + (p.endSize - p.size) * t;
      const alpha = p.alpha * (p.kind === "shockwave" ? invT * invT : invT);
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.kind === "spark") {
        const speed = Math.hypot(p.vx, p.vy);
        const ang = Math.atan2(p.vy, p.vx);
        const len = Math.max(curSize * 2, Math.min(34, speed * 0.055));
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, curSize);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.lineTo(len * 0.5, 0);
        ctx.stroke();
      } else if (p.kind === "ember") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, curSize), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "smoke" || p.kind === "sand") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, curSize), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "shard") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color2;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let s = 0; s < p.sides; s += 1) {
          const a = (s / p.sides) * Math.PI * 2;
          const rad = curSize * (s % 2 === 0 ? 1 : 0.68);
          if (s === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "shockwave") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 7 * invT);
        ctx.beginPath();
        ctx.arc(p.x, p.y, curSize, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "callout") {
        ctx.font = `900 ${Math.round(p.size)}px 'Cinzel', Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(24, 14, 6, 0.88)";
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }

      ctx.restore();

      if (glowCtx && p.glow && (p.kind === "spark" || p.kind === "ember" || p.kind === "shockwave")) {
        glowCtx.save();
        glowCtx.globalAlpha = alpha * 0.72;
        glowCtx.fillStyle = p.color;
        glowCtx.beginPath();
        glowCtx.arc(p.x * glowScale, p.y * glowScale, Math.max(2, curSize * glowScale * 2.2), 0, Math.PI * 2);
        glowCtx.fill();
        glowCtx.restore();
      }
    }
  }
}
