// 60 FPS AAA 2D Rendering Engine for Mode B Multiplayer Arenas
// Features: DPR clamped at 2, offscreen backdrop caching, document.hidden auto-pause,
// 45ms hit-stop, directional camera shake, spring-damper physics, additive light shafts,
// pooled particles, OSRS hitsplats & animated Podium celebration canvas.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { mpSprites } from "./mp-sprites.js";

export function getClampedDpr() {
  return Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
}

export function createSpring(initial = 0, stiffness = 220, damping = 18) {
  let value = initial;
  let target = initial;
  let velocity = 0;
  return {
    get value() {
      return value;
    },
    setTarget(next) {
      target = next;
    },
    impulse(v) {
      velocity += v;
    },
    snap(next) {
      value = next;
      target = next;
      velocity = 0;
    },
    update(dt) {
      const force = (target - value) * stiffness;
      velocity += force * dt;
      velocity *= Math.exp(-damping * dt);
      value += velocity * dt;
      return value;
    }
  };
}

export class OffscreenBackdropCache {
  constructor() {
    this._layers = new Map();
  }

  getLayer(key, width, height, painterFn) {
    const w = Math.max(64, Math.round(width));
    const h = Math.max(64, Math.round(height));
    const existing = this._layers.get(key);
    if (existing && existing.w === w && existing.h === h) {
      return existing.canvas;
    }
    const cvs = existing?.canvas || document.createElement("canvas");
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    painterFn(ctx, w, h);
    this._layers.set(key, { w, h, canvas: cvs });
    return cvs;
  }

  clear() {
    this._layers.clear();
  }
}

export class ParticlePool {
  constructor(capacity = 320) {
    this.items = [];
    this.capacity = capacity;
  }

  spawn(opts) {
    if (this.items.length >= this.capacity) {
      this.items.shift();
    }
    this.items.push({
      x: opts.x || 0,
      y: opts.y || 0,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      gravity: opts.gravity ?? 0,
      life: opts.life ?? 0.6,
      maxLife: opts.life ?? 0.6,
      size: opts.size ?? 5,
      color: opts.color || "#facc15",
      kind: opts.kind || "spark", // spark | ember | coin | ring | slash | confetti | text
      text: opts.text || "",
      additive: opts.additive !== false
    });
  }

  burst(x, y, count, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const ang = opts.angle !== undefined ? opts.angle + (Math.random() - 0.5) * (opts.spread || 1.2) : Math.random() * Math.PI * 2;
      const spd = (opts.speedMin ?? 60) + Math.random() * ((opts.speedMax ?? 220) - (opts.speedMin ?? 60));
      this.spawn({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (opts.vyBias || 0),
        gravity: opts.gravity ?? 180,
        life: (opts.lifeMin ?? 0.35) + Math.random() * ((opts.lifeMax ?? 0.8) - (opts.lifeMin ?? 0.35)),
        size: (opts.sizeMin ?? 3) + Math.random() * ((opts.sizeMax ?? 7) - (opts.sizeMin ?? 3)),
        color: Array.isArray(opts.colors) ? opts.colors[i % opts.colors.length] : (opts.color || "#facc15"),
        kind: opts.kind || "spark",
        additive: opts.additive !== undefined ? opts.additive : true
      });
    }
  }

  spawnHitsplat(x, y, text, color = "#dc2626") {
    this.spawn({
      x,
      y,
      vx: (Math.random() - 0.5) * 18,
      vy: -42,
      gravity: 0,
      life: 0.95,
      size: 16,
      color,
      text: String(text),
      kind: "hitsplat",
      additive: false
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  render(ctx) {
    for (let i = 0; i < this.items.length; i += 1) {
      const p = this.items[i];
      const t = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.additive && p.kind !== "hitsplat") {
        ctx.globalCompositeOperation = "lighter";
      }
      ctx.globalAlpha = Math.min(1, t * 1.4);

      if (p.kind === "ring") {
        const radius = p.size * (1 + (1 - t) * 3.4);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "hitsplat") {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = "#080c18";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 12px Orbitron, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === "coin") {
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#854d0e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 0.7, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
      ctx.restore();
    }
  }
}

export function drawVolumetricLightShafts(ctx, w, h, timeSec, opts = {}) {
  const count = opts.count || 3;
  const color = opts.color || "rgba(250, 204, 21, 0.08)";
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < count; i += 1) {
    const base = (i + 0.5) / count;
    const sway = Math.sin(timeSec * 0.6 + i * 1.9) * w * 0.04;
    const topX = w * base + sway;
    const topW = w * 0.07;
    const botW = w * 0.22;
    const grad = ctx.createLinearGradient(topX, 0, topX + w * 0.08, h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(topX - topW * 0.5, 0);
    ctx.lineTo(topX + topW * 0.5, 0);
    ctx.lineTo(topX + botW * 0.65, h);
    ctx.lineTo(topX - botW * 0.45, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawBevelBar(ctx, x, y, w, h, pct, fillTop = "#22c55e", fillBot = "#15803d", label = "") {
  const clamped = Math.max(0, Math.min(1, pct));
  ctx.save();
  ctx.fillStyle = "#070c1c";
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  if (clamped > 0) {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);
    ctx.fillStyle = grad;
    ctx.fillRect(x + 2, y + 2, (w - 4) * clamped, h - 4);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(x + 2, y + 2, (w - 4) * clamped, Math.max(2, (h - 4) * 0.35));
  }

  if (label) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 11px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 4;
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }
  ctx.restore();
}

export function createArenaLoop(canvas, { onResize, onUpdate, onRender }) {
  let rafId = 0;
  let running = true;
  let lastMs = performance.now();
  let width = 800;
  let height = 600;
  let hitStopMs = 0;
  let shakeMag = 0;
  let shakeMs = 0;
  let shakeMaxMs = 1;
  let shakeDirX = 1;
  let shakeDirY = 1;
  const ctx = canvas.getContext("2d");

  function syncSize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || canvas.clientWidth || 800));
    const cssH = Math.max(180, Math.round(rect.height || canvas.clientHeight || 600));
    const dpr = getClampedDpr();
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    width = cssW;
    height = cssH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (typeof onResize === "function") onResize(width, height);
  }

  let ro = null;
  if (typeof ResizeObserver === "function") {
    ro = new ResizeObserver(() => syncSize());
    ro.observe(canvas);
  }
  const onVis = () => {
    if (!document.hidden) {
      lastMs = performance.now();
      if (running && !rafId) rafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("resize", syncSize);
  syncSize();

  function tick(nowMs) {
    rafId = 0;
    if (!running || document.hidden) return;
    const rawDtMs = Math.min(50, Math.max(1, nowMs - lastMs));
    lastMs = nowMs;

    if (hitStopMs > 0) {
      hitStopMs = Math.max(0, hitStopMs - rawDtMs);
    } else if (typeof onUpdate === "function") {
      onUpdate(rawDtMs / 1000, nowMs / 1000, width, height);
    }

    let ox = 0;
    let oy = 0;
    if (shakeMs > 0) {
      shakeMs = Math.max(0, shakeMs - rawDtMs);
      const decay = shakeMs / shakeMaxMs;
      const wave = Math.sin(nowMs * 0.085);
      ox = shakeDirX * shakeMag * decay * wave;
      oy = shakeDirY * shakeMag * decay * Math.cos(nowMs * 0.11);
    }

    ctx.save();
    ctx.clearRect(0, 0, width, height);
    if (ox || oy) ctx.translate(ox, oy);
    if (typeof onRender === "function") {
      onRender(ctx, width, height, nowMs / 1000, hitStopMs > 0);
    }
    ctx.restore();

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  return {
    triggerHitStop(ms = 45) {
      hitStopMs = Math.max(hitStopMs, ms);
    },
    triggerShake(dx = 1, dy = 0.6, magnitude = 8, durationMs = 200) {
      shakeDirX = dx;
      shakeDirY = dy;
      shakeMag = magnitude;
      shakeMs = durationMs;
      shakeMaxMs = Math.max(1, durationMs);
    },
    getSize() {
      return { width, height };
    },
    destroy() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", syncSize);
      if (ro) ro.disconnect();
    }
  };
}

export function mountMpPodiumCanvas(canvas, standings = [], myLoginId = "") {
  const top3 = standings.slice(0, 3);
  const particles = new ParticlePool(180);
  let burstTimer = 0;

  // Preload companions
  for (const p of top3) {
    mpSprites.getCompanionAsset(p.pet_id);
  }

  const loop = createArenaLoop(canvas, {
    onUpdate(dt) {
      particles.update(dt);
      burstTimer -= dt;
      if (burstTimer <= 0) {
        burstTimer = 0.65;
        const { width, height } = loop.getSize();
        particles.burst(width * (0.2 + Math.random() * 0.6), height * 0.25, 16, {
          colors: ["#facc15", "#22d3ee", "#4ade80", "#f43f5e"],
          kind: "confetti",
          gravity: 140,
          speedMin: 40,
          speedMax: 160
        });
      }
    },
    onRender(ctx, w, h, t) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0b1535");
      bg.addColorStop(1, "#040814");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 3, color: "rgba(250, 204, 21, 0.1)" });
      particles.render(ctx);

      const slots = [
        { idx: 1, x: w * 0.24, pedH: h * 0.28, topCol: "#cbd5e1", botCol: "#475569", label: "2ND" },
        { idx: 0, x: w * 0.5, pedH: h * 0.38, topCol: "#facc15", botCol: "#a16207", label: "1ST" },
        { idx: 2, x: w * 0.76, pedH: h * 0.22, topCol: "#fb923c", botCol: "#7c2d12", label: "3RD" }
      ];

      const baseY = h * 0.88;
      const pedW = Math.min(160, w * 0.24);

      for (const s of slots) {
        const player = top3[s.idx];
        const py = baseY - s.pedH;

        const g = ctx.createLinearGradient(0, py, 0, baseY);
        g.addColorStop(0, s.topCol);
        g.addColorStop(1, s.botCol);
        ctx.fillStyle = g;
        ctx.fillRect(s.x - pedW / 2, py, pedW, s.pedH);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x - pedW / 2, py, pedW, s.pedH);

        ctx.fillStyle = "#081020";
        ctx.font = "900 18px Orbitron, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.label, s.x, py + 26);

        if (player) {
          const bounce = Math.sin(t * 4 + s.idx) * 5;
          const comp = mpSprites.getCompanionAsset(player.pet_id);
          mpSprites.drawSprite(ctx, comp, s.x, py - 34 + bounce, 56, 56);
          if (s.idx === 0) {
            mpSprites.drawSprite(ctx, "crown", s.x, py - 74 + bounce, 26, 20);
          }

          const isMe = String(player.login_id).toLowerCase() === String(myLoginId || "").toLowerCase();
          ctx.fillStyle = isMe ? "#fef08a" : "#ffffff";
          ctx.font = "900 13px Nunito, sans-serif";
          ctx.fillText(String(player.display_name || "").slice(0, 14), s.x, py + 48);

          ctx.fillStyle = "#e2e8f0";
          ctx.font = "800 12px Orbitron, monospace";
          ctx.fillText(`${player.score} PTS`, s.x, py + 66);
        }
      }
    }
  });
  return loop;
}
