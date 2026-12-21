// PixiKit — Shared GPU 2D Toolkit for every ENGINE_B_PIXI_GPU2D mode (PixiJS v8 stable core).
// Provides a camera-aligned world container that shares the exact 480xH virtual coordinate space
// of the StageRenderer canvas underneath (so GPU glows sit precisely on canvas-simulated entities),
// baked procedural textures (radial glow, hard spark, ring, motion streak, soft square, hex shard),
// a zero-GC pooled GPU particle system (ParticleContainer, with a Sprite fallback), additive bloom
// layer, expanding shockwave rings, displacement ripples and reveal-calm dimming.
// Readability rule: this layer NEVER renders readable text. All words live on the DOM plane.
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000 / #FFFFFF shading.

function makeCanvas(w, h) {
  if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function hexToNum(hex, fallback = 0x8cf2ff) {
  const s = String(hex || "").replace("#", "");
  if (s.length < 6) return fallback;
  const n = parseInt(s.slice(0, 6), 16);
  return Number.isFinite(n) ? n : fallback;
}

export { hexToNum };

function bakeTextureCanvases() {
  const out = {};

  // Soft radial glow (bloom sprite, light pools, orb halos)
  const glow = makeCanvas(64, 64);
  if (glow) {
    const g = glow.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(253, 248, 236, 1)");
    grad.addColorStop(0.22, "rgba(253, 248, 236, 0.78)");
    grad.addColorStop(0.55, "rgba(253, 248, 236, 0.22)");
    grad.addColorStop(1, "rgba(253, 248, 236, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    out.glow = glow;
  }

  // Hard four-point spark (welds, clashes, rail friction)
  const spark = makeCanvas(32, 32);
  if (spark) {
    const g = spark.getContext("2d");
    const core = g.createRadialGradient(16, 16, 0, 16, 16, 7);
    core.addColorStop(0, "rgba(253, 248, 236, 1)");
    core.addColorStop(1, "rgba(253, 248, 236, 0)");
    g.fillStyle = core;
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = "rgba(253, 248, 236, 0.85)";
    g.beginPath();
    g.moveTo(16, 1);
    g.lineTo(17.4, 14.6);
    g.lineTo(31, 16);
    g.lineTo(17.4, 17.4);
    g.lineTo(16, 31);
    g.lineTo(14.6, 17.4);
    g.lineTo(1, 16);
    g.lineTo(14.6, 14.6);
    g.closePath();
    g.fill();
    out.spark = spark;
  }

  // Ring (shockwaves, sync waves, lock-on reticles)
  const ring = makeCanvas(128, 128);
  if (ring) {
    const g = ring.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 44, 64, 64, 62);
    grad.addColorStop(0, "rgba(253, 248, 236, 0)");
    grad.addColorStop(0.55, "rgba(253, 248, 236, 0.92)");
    grad.addColorStop(0.72, "rgba(253, 248, 236, 0.5)");
    grad.addColorStop(1, "rgba(253, 248, 236, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    out.ring = ring;
  }

  // Horizontal motion streak (velocity smear, comet tails, laser bolts)
  const streak = makeCanvas(64, 12);
  if (streak) {
    const g = streak.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, "rgba(253, 248, 236, 0)");
    grad.addColorStop(0.7, "rgba(253, 248, 236, 0.7)");
    grad.addColorStop(1, "rgba(253, 248, 236, 1)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 6);
    g.quadraticCurveTo(40, 0.5, 64, 4);
    g.lineTo(64, 8);
    g.quadraticCurveTo(40, 11.5, 0, 6);
    g.fill();
    out.streak = streak;
  }

  // Soft-edged square (confetti, pixel-ish debris, data blocks)
  const square = makeCanvas(16, 16);
  if (square) {
    const g = square.getContext("2d");
    g.fillStyle = "rgba(253, 248, 236, 0.96)";
    g.fillRect(2, 2, 12, 12);
    g.fillStyle = "rgba(253, 248, 236, 0.5)";
    g.fillRect(1, 1, 14, 1);
    out.square = square;
  }

  // Hex shard (crystal / meteor / glass debris)
  const shard = makeCanvas(24, 24);
  if (shard) {
    const g = shard.getContext("2d");
    g.fillStyle = "rgba(253, 248, 236, 0.95)";
    g.beginPath();
    g.moveTo(12, 1);
    g.lineTo(21, 8);
    g.lineTo(18, 21);
    g.lineTo(7, 23);
    g.lineTo(2, 11);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(180, 196, 220, 0.55)";
    g.beginPath();
    g.moveTo(12, 1);
    g.lineTo(21, 8);
    g.lineTo(12, 12);
    g.closePath();
    g.fill();
    out.shard = shard;
  }

  // Displacement noise map (shockwave ripple filter)
  const disp = makeCanvas(128, 128);
  if (disp) {
    const g = disp.getContext("2d");
    g.fillStyle = "rgb(128, 128, 128)";
    g.fillRect(0, 0, 128, 128);
    for (let r = 60; r > 4; r -= 6) {
      const v = 128 + Math.round(Math.sin(r * 0.42) * 90);
      g.strokeStyle = `rgb(${v}, ${255 - v}, 128)`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(64, 64, r, 0, Math.PI * 2);
      g.stroke();
    }
    out.disp = disp;
  }

  return out;
}

/**
 * Pooled GPU particle system. Uses Pixi v8 ParticleContainer + Particle when available
 * (single batched draw per texture), otherwise falls back to a Container of Sprites.
 */
class GpuParticlePool {
  constructor(PIXI, parent, texture, capacity = 900, blend = "add") {
    this.PIXI = PIXI;
    this.capacity = capacity;
    this.cursor = 0;
    this.items = new Array(capacity);
    this.usingParticles = false;

    let container = null;
    if (PIXI.ParticleContainer && PIXI.Particle) {
      try {
        container = new PIXI.ParticleContainer({
          dynamicProperties: { position: true, rotation: true, vertex: true, color: true }
        });
        this.usingParticles = true;
      } catch {
        container = null;
      }
    }
    if (!container) {
      container = new PIXI.Container();
      this.usingParticles = false;
    }
    container.blendMode = blend;
    parent.addChild(container);
    this.container = container;

    for (let i = 0; i < capacity; i += 1) {
      let view;
      if (this.usingParticles) {
        view = new PIXI.Particle({ texture, x: -999, y: -999, anchorX: 0.5, anchorY: 0.5, alpha: 0 });
        container.addParticle(view);
      } else {
        view = new PIXI.Sprite(texture);
        view.anchor?.set?.(0.5);
        view.alpha = 0;
        view.visible = false;
        container.addChild(view);
      }
      this.items[i] = {
        view,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        drag: 1,
        life: 0,
        maxLife: 1,
        size0: 1,
        size1: 0,
        rot: 0,
        vrot: 0,
        alpha: 1,
        stretch: 0,
        tint: 0xfdf8ec
      };
    }
  }

  spawn(o) {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.capacity;
    p.active = true;
    p.x = o.x;
    p.y = o.y;
    p.vx = o.vx || 0;
    p.vy = o.vy || 0;
    p.ax = o.ax || 0;
    p.ay = o.ay ?? 0;
    p.drag = o.drag ?? 1;
    p.life = 0;
    p.maxLife = Math.max(0.05, o.life || 0.8);
    p.size0 = o.size ?? 1;
    p.size1 = o.endSize ?? 0;
    p.rot = o.rot ?? Math.random() * Math.PI * 2;
    p.vrot = o.vrot ?? 0;
    p.alpha = o.alpha ?? 1;
    p.stretch = o.stretch || 0;
    p.tint = typeof o.tint === "number" ? o.tint : hexToNum(o.tint || o.color, 0xfdf8ec);
    if (!this.usingParticles) p.view.visible = true;
    return p;
  }

  step(dt, alphaScale = 1) {
    let active = 0;
    for (let i = 0; i < this.capacity; i += 1) {
      const p = this.items[i];
      const v = p.view;
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        v.alpha = 0;
        if (this.usingParticles) {
          v.x = -999;
        } else {
          v.visible = false;
        }
        continue;
      }
      active += 1;
      p.vx = (p.vx + p.ax * dt) * p.drag;
      p.vy = (p.vy + p.ay * dt) * p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      const t = p.life / p.maxLife;
      const s = p.size0 + (p.size1 - p.size0) * t;
      v.x = p.x;
      v.y = p.y;
      if (p.stretch > 0) {
        const spd = Math.hypot(p.vx, p.vy);
        const ang = Math.atan2(p.vy, p.vx);
        if (this.usingParticles) {
          v.rotation = ang;
          v.scaleX = s * (1 + spd * p.stretch);
          v.scaleY = s;
        } else {
          v.rotation = ang;
          v.scale.set(s * (1 + spd * p.stretch), s);
        }
      } else if (this.usingParticles) {
        v.rotation = p.rot;
        v.scaleX = s;
        v.scaleY = s;
      } else {
        v.rotation = p.rot;
        v.scale.set(s);
      }
      v.tint = p.tint;
      const fadeIn = Math.min(1, t * 8);
      v.alpha = p.alpha * fadeIn * (1 - t) * alphaScale;
    }
    return active;
  }

  get activeCount() {
    let n = 0;
    for (let i = 0; i < this.capacity; i += 1) if (this.items[i].active) n += 1;
    return n;
  }
}

/**
 * Creates the shared GPU 2D kit for a mounted mode.
 * @returns kit object handed to mode.setupPixi(kit) / updatePixi(kit, frame) / onEventPixi(ev, kit)
 */
export function createPixiKit({ PIXI, app, W = 480, H = 270, lowPower = false }) {
  const disposables = [];
  const canvases = bakeTextureCanvases();
  const tex = {};
  for (const [k, c] of Object.entries(canvases)) {
    try {
      tex[k] = PIXI.Texture.from(c);
      disposables.push(tex[k]);
    } catch {
      tex[k] = PIXI.Texture.WHITE;
    }
  }

  // Camera-aligned world (matches StageRenderer virtual space exactly)
  const world = new PIXI.Container();
  world.label = "pixikit-world";
  app.stage.addChild(world);

  const back = new PIXI.Container();
  const mid = new PIXI.Container();
  const glow = new PIXI.Container();
  const front = new PIXI.Container();
  glow.blendMode = "add";
  world.addChild(back, mid, glow, front);

  // Selective additive bloom on the glow layer
  if (!lowPower && PIXI.BlurFilter) {
    try {
      const bloom = new PIXI.BlurFilter({ strength: 5, quality: 2 });
      glow.filters = [bloom];
      disposables.push(bloom);
    } catch {
      // Bloom optional
    }
  }

  const capGlow = lowPower ? 600 : 1100;
  const capSpark = lowPower ? 400 : 800;
  const capSquare = lowPower ? 200 : 420;
  const capShard = lowPower ? 140 : 280;
  const pools = {
    glow: new GpuParticlePool(PIXI, glow, tex.glow, capGlow, "add"),
    spark: new GpuParticlePool(PIXI, front, tex.spark, capSpark, "add"),
    streak: new GpuParticlePool(PIXI, glow, tex.streak, Math.round(capSpark * 0.5), "add"),
    square: new GpuParticlePool(PIXI, mid, tex.square, capSquare, "normal"),
    shard: new GpuParticlePool(PIXI, mid, tex.shard, capShard, "normal")
  };

  const rings = [];
  let ripple = null;

  // Displacement ripple filter (applies to the Pixi mid/back layers on heavy impacts)
  let dispSprite = null;
  let dispFilter = null;
  if (!lowPower && PIXI.DisplacementFilter && tex.disp) {
    try {
      dispSprite = new PIXI.Sprite(tex.disp);
      dispSprite.anchor.set(0.5);
      dispSprite.visible = false;
      dispSprite.renderable = false;
      world.addChild(dispSprite);
      dispFilter = new PIXI.DisplacementFilter({ sprite: dispSprite, scale: 0 });
      disposables.push(dispFilter);
    } catch {
      dispFilter = null;
    }
  }

  const state = { calm: 0, time: 0, cssW: 960, cssH: 540 };

  const kit = {
    PIXI,
    app,
    stage: app.stage,
    W,
    H,
    world,
    layers: { back, mid, glow, front },
    tex,
    pools,
    lowPower,
    hexToNum,

    /** Burst of particles in virtual stage coordinates. */
    emit(x, y, count = 24, opts = {}) {
      const pool = pools[opts.kind || "glow"] || pools.glow;
      const colors = opts.colors || [opts.color || "#8cf2ff"];
      const speed = opts.speed ?? 90;
      const spread = opts.spread ?? Math.PI * 2;
      const baseAng = opts.angle ?? -Math.PI / 2;
      const n = state.calm > 0.5 ? Math.ceil(count * 0.45) : count;
      for (let i = 0; i < n; i += 1) {
        const a = spread >= Math.PI * 2 ? Math.random() * Math.PI * 2 : baseAng + (Math.random() - 0.5) * spread;
        const s = speed * (0.3 + Math.random() * 0.9);
        pool.spawn({
          x: x + (Math.random() - 0.5) * (opts.jitter ?? 2),
          y: y + (Math.random() - 0.5) * (opts.jitter ?? 2),
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          ay: opts.gravity ?? 0,
          drag: opts.drag ?? 0.985,
          life: (opts.life ?? 0.7) * (0.6 + Math.random() * 0.7),
          size: (opts.size ?? 0.35) * (0.6 + Math.random() * 0.8),
          endSize: opts.endSize ?? 0,
          vrot: opts.spin ? (Math.random() - 0.5) * opts.spin : 0,
          alpha: opts.alpha ?? 1,
          stretch: opts.stretch || 0,
          tint: colors[i % colors.length]
        });
      }
    },

    /** Single persistent-looking glow puff (call every frame for steady halos). */
    halo(x, y, color = "#8cf2ff", size = 0.6, alpha = 0.55, life = 0.08) {
      pools.glow.spawn({ x, y, life, size, endSize: size, alpha, tint: color });
    },

    /** Comet / velocity trail at an entity position. */
    trail(x, y, vx, vy, color = "#8cf2ff", size = 0.22) {
      pools.streak.spawn({
        x,
        y,
        vx: vx * 0.05,
        vy: vy * 0.05,
        life: 0.28,
        size,
        endSize: size * 0.2,
        stretch: 0.02,
        alpha: 0.8,
        tint: color
      });
    },

    /** Expanding shockwave ring. */
    shockwave(x, y, { color = "#fdf2c4", radius = 90, life = 0.6, alpha = 0.9, ripple: doRipple = false } = {}) {
      const s = new PIXI.Sprite(tex.ring);
      s.anchor.set(0.5);
      s.x = x;
      s.y = y;
      s.tint = hexToNum(color);
      s.blendMode = "add";
      s.scale.set(0.05);
      glow.addChild(s);
      rings.push({ s, t: 0, life, radius, alpha });
      if (doRipple) kit.ripple(x, y, 28, life);
    },

    /** Brief displacement ripple on Pixi layers (heavy impacts only). */
    ripple(x, y, strength = 26, life = 0.5) {
      if (!dispFilter || !dispSprite || state.calm > 0.5) return;
      dispSprite.x = x;
      dispSprite.y = y;
      dispSprite.scale.set(0.2);
      mid.filters = [dispFilter];
      back.filters = [dispFilter];
      ripple = { t: 0, life, strength };
    },

    /** Convenience: tinted additive glow sprite owned by the mode (mode must keep a reference). */
    makeGlowSprite(color = "#8cf2ff", size = 1, parent = glow) {
      const s = new PIXI.Sprite(tex.glow);
      s.anchor.set(0.5);
      s.tint = hexToNum(color);
      s.blendMode = "add";
      s.scale.set(size);
      parent.addChild(s);
      return s;
    },

    makeSprite(texKey = "square", color = "#fdf8ec", parent = mid) {
      const s = new PIXI.Sprite(tex[texKey] || tex.square);
      s.anchor.set(0.5);
      s.tint = hexToNum(color);
      parent.addChild(s);
      return s;
    },

    makeGraphics(parent = mid) {
      const g = new PIXI.Graphics();
      parent.addChild(g);
      return g;
    },

    get calm() {
      return state.calm;
    },
    get time() {
      return state.time;
    },

    /** Aligns world to StageRenderer camera; steps particles, rings and ripple. */
    _frame(dt, camera, calm) {
      state.time += dt;
      state.calm = calm;
      const vw = camera?.vw || W;
      const vh = camera?.vh || H;
      const zoom = camera?.zoom || 1;
      const fit = Math.max(state.cssW / vw, state.cssH / vh);
      world.pivot.set(vw * 0.5 - (camera?.camX || 0), vh * 0.5 - (camera?.camY || 0));
      world.position.set(state.cssW * 0.5, state.cssH * 0.5);
      world.scale.set(fit * zoom);

      const alphaScale = 1 - calm * 0.5;
      glow.alpha = 1 - calm * 0.42;
      for (const pool of Object.values(pools)) pool.step(dt, alphaScale);

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        r.t += dt;
        const k = Math.min(1, r.t / r.life);
        const ease = 1 - Math.pow(1 - k, 3);
        r.s.scale.set(Math.max(0.05, (r.radius / 62) * ease));
        r.s.alpha = r.alpha * (1 - k) * alphaScale;
        if (k >= 1) {
          r.s.destroy();
          rings.splice(i, 1);
        }
      }

      if (ripple && dispFilter && dispSprite) {
        ripple.t += dt;
        const k = Math.min(1, ripple.t / ripple.life);
        dispSprite.scale.set(0.2 + k * 2.6);
        const sc = ripple.strength * (1 - k);
        dispFilter.scale.x = sc;
        dispFilter.scale.y = sc;
        if (k >= 1) {
          mid.filters = null;
          back.filters = null;
          ripple = null;
        }
      }
    },

    _resize(cssW, cssH) {
      state.cssW = Math.max(1, cssW);
      state.cssH = Math.max(1, cssH);
    },

    get activeParticleCount() {
      let n = 0;
      for (const pool of Object.values(pools)) n += pool.activeCount;
      return n;
    },

    destroy() {
      for (const r of rings) r.s.destroy?.();
      rings.length = 0;
      mid.filters = null;
      back.filters = null;
      glow.filters = null;
      try {
        world.destroy({ children: true });
      } catch {
        // Safe teardown
      }
      for (const d of disposables) {
        try {
          if (d?.destroy) d.destroy(true);
        } catch {
          // Safe teardown
        }
      }
      disposables.length = 0;
    }
  };

  return kit;
}
