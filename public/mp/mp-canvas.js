// HD-2D 10-Layer 32-Bit Pixel-Art Rendering Pipeline for Mode B Multiplayer Arenas
// Native 480x360 (4:3) crisp integer buffer upscaled cleanly with nearest-neighbor scaling,
// DPR clamped at 2, document.hidden auto-pause, 35-55ms sub-frame hit-stop, integer trauma shake,
// scanline-rippled reflections, subtractive ambient darkness lightmap + radial point lights,
// downsampled additive bloom, 2-frame RGB chromatic aberration, and 1,650-slot PixelVFX pool.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { mpSprites } from "./mp-sprites.js";
import { VFXEngine } from "../live/live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPainterlyGrainOverlay,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect,
  prebakeAllPixelSprites
} from "../live/live-pixel-atlas.js?v=4";
import {
  ART_STYLE_META,
  PIXEL32_H,
  PIXEL32_W,
  StageRenderer,
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawProceduralCrest,
  drawSmoothVolumetricCone
} from "../live/live-stage.js?v=7";

export {
  BIOME_PALETTES,
  PIXEL32_H,
  PIXEL32_W,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPainterlyGrainOverlay,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect
};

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
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      painterFn(ctx, w, h);
    }
    this._layers.set(key, { w, h, canvas: cvs });
    return cvs;
  }

  clear() {
    this._layers.clear();
  }
}

export class ParticlePool {
  constructor(capacity = 420) {
    this.items = [];
    this.capacity = capacity;
  }

  spawn(opts) {
    if (this.items.length >= this.capacity) {
      this.items.shift();
    }
    this.items.push({
      x: Math.round(opts.x || 0),
      y: Math.round(opts.y || 0),
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      gravity: opts.gravity ?? 0,
      life: opts.life ?? 0.6,
      maxLife: opts.life ?? 0.6,
      size: Math.max(2, Math.round(opts.size ?? 3)),
      color: opts.color || "#ffd54a",
      kind: opts.kind || "spark",
      text: opts.text || "",
      additive: opts.additive !== false
    });
  }

  burst(x, y, count, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const ang =
        opts.angle !== undefined
          ? opts.angle + (Math.random() - 0.5) * (opts.spread || 1.2)
          : Math.random() * Math.PI * 2;
      const spd = (opts.speedMin ?? 45) + Math.random() * ((opts.speedMax ?? 160) - (opts.speedMin ?? 45));
      this.spawn({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (opts.vyBias || 0),
        gravity: opts.gravity ?? 150,
        life: (opts.lifeMin ?? 0.35) + Math.random() * ((opts.lifeMax ?? 0.85) - (opts.lifeMin ?? 0.35)),
        size: (opts.sizeMin ?? 2) + Math.random() * ((opts.sizeMax ?? 5) - (opts.sizeMin ?? 2)),
        color: Array.isArray(opts.colors) ? opts.colors[i % opts.colors.length] : opts.color || "#ffd54a",
        kind: opts.kind || "spark",
        additive: opts.additive !== undefined ? opts.additive : true
      });
    }
  }

  spawnHitsplat(x, y, text, color = "#d92b3a") {
    this.spawn({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -34,
      gravity: 0,
      life: 0.95,
      size: 14,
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
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      ctx.save();
      if (p.additive && p.kind !== "hitsplat") {
        ctx.globalCompositeOperation = "lighter";
      }
      ctx.globalAlpha = Math.min(1, t * 1.4);

      if (p.kind === "ring") {
        const radius = Math.max(2, Math.round(p.size * (1 + (1 - t) * 3.2)));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, Math.round(2 * t));
        ctx.strokeRect(px - radius, py - radius, radius * 2, radius * 2);
      } else if (p.kind === "hitsplat") {
        if (ctx.__hiDpiQueue && !ctx.__isPreview && !ctx.__isReflection) {
          ctx.__hiDpiQueue.push({
            kind: "hitsplat",
            x: px,
            y: py,
            text: String(p.text || ""),
            bgColor: p.color || "#d92b3a",
            textColor: "#fdf6e2",
            alpha: Math.min(1, t * 1.4)
          });
        } else if (!ctx.__isPreview && !ctx.__isReflection) {
          ctx.fillStyle = "#0d0b1c";
          ctx.fillRect(px - 15, py - 9, 30, 18);
          ctx.fillStyle = p.color;
          ctx.fillRect(px - 14, py - 8, 28, 16);
          drawPixelCallout(ctx, px, py + 1, p.text, "#fdf6e2", 0.9);
        }
      } else if (p.kind === "coin") {
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(px - 3, py - 4, 6, 8);
        ctx.fillStyle = "#ffd54a";
        ctx.fillRect(px - 2, py - 3, 4, 6);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(px - 1, py - 2, 1, 3);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - Math.floor(p.size * 0.5), py - Math.floor(p.size * 0.5), p.size, p.size);
      }
      ctx.restore();
    }
  }
}

export function drawVolumetricLightShafts(ctx, w, h, timeSec, opts = {}) {
  const count = opts.count || 3;
  const color = opts.color || "#ffd54a";
  const alpha = opts.alpha ?? 0.14;
  const isNative = ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D";
  for (let i = 0; i < count; i += 1) {
    const base = (i + 0.5) / count;
    const sway = Math.sin(timeSec * 0.65 + i * 1.9) * (w * 0.04);
    const topX = w * base + sway;
    const botX = topX + w * 0.07;
    if (isNative) {
      drawSmoothVolumetricCone(ctx, null, topX, 0, botX, h, w * 0.06, w * 0.2, color, alpha);
    } else {
      drawBayerLightCone(ctx, Math.round(topX), 0, Math.round(botX), h, Math.round(w * 0.06), Math.round(w * 0.2), color, alpha);
    }
  }
}

export function drawBevelBar(ctx, x, y, w, h, pct, fillTop = "#38d973", fillBot = "#187a42", label = "") {
  if (ctx.__pipelineId && ctx.__pipelineId !== "PIXEL_HD2D") {
    drawDiegeticBar(ctx, null, {
      x,
      y,
      w,
      h,
      ratio: pct,
      colorA: fillBot,
      colorB: fillTop,
      label
    });
    return;
  }
  const clamped = Math.max(0, Math.min(1, pct));
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(16, Math.round(w));
  const ih = Math.max(10, Math.round(h));

  ctx.save();
  // Chromatic 1px outer ink frame + riveted dark bezel
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  ctx.fillStyle = "#312d4b";
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = "#17142b";
  ctx.fillRect(ix + 2, iy + 2, iw - 4, ih - 4);

  const fillW = Math.round((iw - 4) * clamped);
  if (fillW > 0) {
    ctx.fillStyle = fillBot;
    ctx.fillRect(ix + 2, iy + 2, fillW, ih - 4);
    ctx.fillStyle = fillTop;
    ctx.fillRect(ix + 2, iy + 2, fillW, Math.max(2, Math.round((ih - 4) * 0.62)));
    ctx.fillStyle = "#fdf6e2";
    ctx.globalAlpha = 0.34;
    ctx.fillRect(ix + 2, iy + 2, fillW, Math.max(1, Math.round((ih - 4) * 0.22)));
    ctx.globalAlpha = 1;

    // Pixel segment notches every 16px
    ctx.fillStyle = "#0d0b1c";
    ctx.globalAlpha = 0.26;
    for (let sx = ix + 18; sx < ix + 2 + fillW; sx += 16) {
      ctx.fillRect(sx, iy + 2, 1, ih - 4);
    }
    ctx.globalAlpha = 1;
  }

  // Corner brass rivets
  ctx.fillStyle = "#d9a441";
  ctx.fillRect(ix + 1, iy + 1, 2, 2);
  ctx.fillRect(ix + iw - 3, iy + 1, 2, 2);
  ctx.fillRect(ix + 1, iy + ih - 3, 2, 2);
  ctx.fillRect(ix + iw - 3, iy + ih - 3, 2, 2);

  if (label && !ctx.__isReflection && !ctx.__isPreview) {
    if (ctx.__hiDpiQueue) {
      ctx.__hiDpiQueue.push({
        kind: "bar_hud",
        x: ix,
        y: iy,
        w: iw,
        h: ih,
        centerText: String(label),
        labelColor: "#fdf6e2",
        accentColor: fillTop
      });
    } else {
      drawPixelCallout(ctx, ix + Math.round(iw * 0.5), iy + Math.round(ih * 0.5) + 1, label, "#fdf6e2", 0.9);
    }
  }
  ctx.restore();
}

export function createArenaLoop(
  canvas,
  { artStyle = "pixel32", getRenderer = null, onResize, onUpdate, onRender } = {}
) {
  prebakeAllPixelSprites();

  const stage = new StageRenderer(canvas, { aspect: "4:3", isPreview: false });
  let hitStopMs = 0;

  // Bridge adapter allowing arenas to expose full 10-layer methods (renderLayer0..renderLayer8)
  // while gracefully supporting legacy onRender(ctx, w, h, t, isHitStop) callers.
  const bridgeMode = {
    pipeline: artStyle,
    step(rc) {
      if (hitStopMs > 0) {
        hitStopMs = Math.max(0, hitStopMs - rc.rawDt * 1000);
      } else if (rc.dt > 0 && typeof onUpdate === "function") {
        onUpdate(rc.dt, rc.time, PIXEL32_W, PIXEL32_H);
      }
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.step) r.step(rc);
    },
    renderLayer0(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer0) r.renderLayer0(rc);
      else if (!r?.renderLayer5 && !r?.renderLayer7) {
        drawBayerBackdrop(rc.ctx, rc.W, rc.H, BIOME_PALETTES.colosseum.sky, rc.tension);
      }
    },
    renderLayer1(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer1) r.renderLayer1(rc);
    },
    renderLayer2(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer2) r.renderLayer2(rc);
    },
    renderLayer3(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer3) r.renderLayer3(rc);
    },
    renderLayer4(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer4) r.renderLayer4(rc);
    },
    renderLayer5(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer5) {
        r.renderLayer5(rc);
      } else if (typeof onRender === "function") {
        onRender(rc.ctx, PIXEL32_W, PIXEL32_H, rc.time, hitStopMs > 0 || stage.vfx.hitStopSec > 0);
      }
    },
    renderLayer6(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer6) r.renderLayer6(rc);
    },
    renderLayer7(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer7) r.renderLayer7(rc);
    },
    renderLayer8(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer8) r.renderLayer8(rc);
      else drawForegroundFrame(rc.ctx, rc.W, rc.H, rc.time, "pillars");
    },
    renderLayer9(rc) {
      const r = typeof getRenderer === "function" ? getRenderer() : null;
      if (r?.renderLayer9) r.renderLayer9(rc);
    }
  };

  stage.registerModes({ mp_active: bridgeMode });
  stage.setMode("mp_active");
  stage.start();
  if (typeof onResize === "function") {
    onResize(PIXEL32_W, PIXEL32_H);
  }

  return {
    stage,
    vfx: stage.vfx,
    glowCtx: stage.glowCtx,
    artStyle: ART_STYLE_META[artStyle]?.id || "pixel32",
    setArtStyle() {},
    setAmbient(color, alpha) {
      stage.setAmbient(color, alpha);
    },
    addLight(x, y, radius, color, intensity = 0.72, flicker = 0.08) {
      stage.addLight(x, y, radius, color, intensity, flicker);
    },
    addLightHalo(x, y, radius, color, alpha = 0.55) {
      stage.addLightHalo(x, y, radius, color, alpha);
    },
    drawScanlineReflection(surfaceY, height, alpha, rippleAmp, drawFn) {
      stage.drawScanlineReflection(stage.pixelCtx, surfaceY, height, alpha, rippleAmp, drawFn);
    },
    triggerHitStop(ms = 45) {
      hitStopMs = Math.max(hitStopMs, ms);
      stage.vfx.triggerHitStop(ms);
    },
    triggerShake(_dx = 1, _dy = 0.6, magnitude = 8, _durationMs = 200) {
      stage.vfx.addTrauma(Math.min(0.85, magnitude / 14));
    },
    triggerChromatic(intensity = 0.85) {
      stage.vfx.triggerChromatic(intensity);
    },
    zoomPunch(delta = 0.04) {
      stage.vfx.zoomPunch(delta);
    },
    getSize() {
      return { width: PIXEL32_W, height: PIXEL32_H };
    },
    destroy() {
      stage.stop();
    }
  };
}

export function mountMpPodiumCanvas(canvas, standings = [], myLoginId = "") {
  const top3 = standings.slice(0, 3);
  let burstTimer = 0.25;

  for (const p of top3) {
    mpSprites.getCompanionAsset(p.pet_id);
  }

  const podiumRenderer = {
    renderLayer0(rc) {
      rc.setAmbient("#110d26", 0.26);
      drawBayerBackdrop(rc.ctx, rc.W, rc.H, BIOME_PALETTES.colosseum.sky, 0.15);
    },
    renderLayer1(rc) {
      drawPixelMountainRidge(rc.ctx, rc.W, Math.round(rc.H * 0.54), 38, 1.4, "#1c1738", "#2d2654", Math.round(rc.time * 2));
    },
    renderLayer2(rc) {
      fillTiledRect(rc.ctx, "velvet_curtain", 0, 0, 56, Math.round(rc.H * 0.68), { borderInk: true });
      fillTiledRect(rc.ctx, "velvet_curtain", rc.W - 56, 0, 56, Math.round(rc.H * 0.68), { borderInk: true });
    },
    renderLayer3(rc) {
      drawVolumetricLightShafts(rc.ctx, rc.W, rc.H, rc.time, { count: 3, color: "#ffd54a", alpha: 0.18 });
      if (Math.random() < rc.dt * 14) {
        rc.vfx.spawnWeather(rc.W, rc.H, "motes", 1);
      }
    },
    renderLayer4(rc) {
      drawPixelCrowdWave(rc.ctx, 18, Math.round(rc.H * 0.66), rc.W - 36, 22, rc.time, true, "#ffd54a");
      drawPixelBanner(rc.ctx, 74, 18, 22, 48, "#d92b3a", "#ffd54a", rc.time);
      drawPixelBanner(rc.ctx, rc.W - 96, 18, 22, 48, "#2979d9", "#ffd54a", rc.time + 0.7);
    },
    renderLayer5(rc) {
      const floorY = Math.round(rc.H * 0.76);
      fillTiledRect(rc.ctx, "marble_tile", 0, floorY, rc.W, rc.H - floorY, {
        topTrim: "#ffe7a3",
        borderInk: true
      });
    },
    renderLayer6(rc) {
      const floorY = Math.round(rc.H * 0.76);
      rc.drawScanlineReflection(floorY, 44, 0.24, 1.4, (rCtx) => {
        const slots = [
          { idx: 1, x: Math.round(rc.W * 0.25), pedH: 76, tile: "riveted_steel" },
          { idx: 0, x: Math.round(rc.W * 0.5), pedH: 108, tile: "marble_tile" },
          { idx: 2, x: Math.round(rc.W * 0.75), pedH: 58, tile: "wood_grain" }
        ];
        for (const s of slots) {
          fillTiledRect(rCtx, s.tile, s.x - 46, floorY - s.pedH, 92, s.pedH);
        }
      });
    },
    renderLayer7(rc) {
      const floorY = Math.round(rc.H * 0.84);
      const slots = [
        { idx: 1, x: Math.round(rc.W * 0.24), pedH: 82, tile: "riveted_steel", trim: "#b8c7d9", label: "2ND", light: "#6be2ff" },
        { idx: 0, x: Math.round(rc.W * 0.5), pedH: 118, tile: "marble_tile", trim: "#ffd54a", label: "1ST", light: "#ffd54a" },
        { idx: 2, x: Math.round(rc.W * 0.76), pedH: 64, tile: "wood_grain", trim: "#e08b44", label: "3RD", light: "#ff9b42" }
      ];

      for (const s of slots) {
        const player = top3[s.idx];
        const py = floorY - s.pedH;
        drawDitheredShadow(rc.ctx, s.x, floorY + 2, 54, 10);
        fillTiledRect(rc.ctx, s.tile, s.x - 48, py, 96, s.pedH, {
          topTrim: s.trim,
          borderInk: true
        });
        rc.ctx.fillStyle = s.trim;
        rc.ctx.fillRect(s.x - 46, py + 2, 92, 4);
        drawPixelCallout(rc.ctx, s.x, py + 18, s.label, s.trim, 1.3);
        rc.addLight(s.x, py - 20, 88, s.light, s.idx === 0 ? 0.85 : 0.55, 0.08);

        if (player) {
          const bounce = Math.round(Math.sin(rc.time * 4.2 + s.idx) * 3);
          drawArticulatedAvatar(rc.ctx, rc.glowCtx, {
            x: s.x - 18,
            y: py - 18 + bounce,
            scale: 1,
            color: s.trim,
            pose: "cheer",
            anim: rc.time + s.idx,
            label: ""
          });
          const comp = mpSprites.getCompanionAsset(player.pet_id);
          mpSprites.drawSprite(rc.ctx, comp, s.x + 20, py - 24 + bounce, 36, 36);
          if (s.idx === 0) {
            drawProceduralCrest(rc.ctx, s.x, py - 60 + bounce, 20, "crown", "#ffd54a", "#fdf6e2");
          }
          const isMe = String(player.login_id).toLowerCase() === String(myLoginId || "").toLowerCase();
          drawPixelCallout(
            rc.ctx,
            s.x,
            py + 38,
            String(player.display_name || "").slice(0, 13),
            isMe ? "#fff0a6" : "#fdf6e2",
            1.0
          );
          drawPixelCallout(rc.ctx, s.x, py + 54, `${player.score} PTS`, "#8cf2ff", 0.9);
        }
      }
    },
    renderLayer8(rc) {
      drawForegroundFrame(rc.ctx, rc.W, rc.H, "#120e24");
    }
  };

  const loop = createArenaLoop(canvas, {
    artStyle: "pixel32",
    getRenderer: () => podiumRenderer,
    onUpdate(dt, _t, w, h) {
      burstTimer -= dt;
      if (burstTimer <= 0) {
        burstTimer = 0.72;
        loop.vfx.burstConfetti(Math.round(w * (0.22 + Math.random() * 0.56)), Math.round(h * 0.2), 20, 7);
      }
    }
  });
  return loop;
}
