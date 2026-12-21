// Mode 37: Spin-Top Arena Royale — GPU-Accelerated Floating Sky-Ring Gyro Battle Royale
// Primary Engine: ENGINE_B_PIXI_GPU2D (PixiJS v8 + WebGL 2 2,600-Particle Instanced GPU Batcher)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  hexAlpha
} from "../../live-stage.js?v=7";

const MAX_TOPS = 8;
const CX = 240;
const CY = 146;
const RIM_DOTS = 20;

export function createMode() {
  const TOP_COLORS = ["#14c2e8", "#f02e7e", "#fad02c", "#5be0a6", "#c56bff", "#ff9b42"];

  // Shared simulation state: canvas layers and the GPU layer read the same top positions.
  const TOPS = [];
  for (let i = 0; i < MAX_TOPS; i += 1) {
    TOPS.push({ x: CX, y: CY, vx: 0, vy: 0, ghost: false, col: TOP_COLORS[i % TOP_COLORS.length], on: false });
  }
  const S = { n: 4, pct: 0.88, calm: 0, clashCd: 0, clashSeq: 0, clashX: CX, clashY: CY, clashFlash: 0 };
  const pixi = {};

  function drawGyroTop(ctx, glowCtx, x, y, color, ghost, time) {
    ctx.save();
    ctx.globalAlpha = ghost ? 0.52 : 1;
    ctx.translate(x, y);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.scale(1, 0.52);
    ctx.rotate(time * 22);
    ctx.fillStyle = "#eef8fc";
    for (let b = 0; b < 3; b += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillRect(-2, -12, 4, 12);
    }
    ctx.restore();

    ctx.fillStyle = "#fad02c";
    ctx.beginPath();
    ctx.arc(0, -1.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (glowCtx && !ghost) {
      glowCtx.fillStyle = hexAlpha(color, 0.5);
      glowCtx.beginPath();
      glowCtx.arc(x, y, 16, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  return {
    id: "spin_top_royale",
    name: "Spin-Top Arena Royale",
    engine: "ENGINE_B_PIXI_GPU2D",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#fad02c",

    onEventGpu2D(ev, gpuOverlay) {
      if (ev.type === "spintop_slingshot_return") {
        gpuOverlay.burstNormalized(0.5, 0.54, 85, {
          colors: ["#5be0a6", "#14c2e8", "#fad02c"],
          speed: 0.48,
          size: 13
        });
      } else {
        gpuOverlay.burstNormalized(0.5, 0.54, ev.type === "spintop_clash" ? 110 : 48, {
          colors: ["#fad02c", "#14c2e8", "#f02e7e", "#9bf8ff"],
          speed: 0.58,
          size: 14
        });
      }
    },

    onEvent(ev, stage) {
      if (ev.type === "spintop_clash") {
        triggerMaterialFoley("metal_slam");
        stage?.audio?.play?.("gyro_clank");
        stage?.vfx?.burstSparks?.(240, 146, 18, { color: "#fad02c" });
      } else if (ev.type === "spintop_ripcord_launch") {
        stage?.audio?.play?.(ev.style === "slingshot" ? "top_clash" : "ripcord_zip");
      } else if (ev.type === "spintop_bearing_polished") {
        stage?.audio?.play?.("ring_whoosh");
      } else if (ev.type === "spintop_slingshot_return") {
        stage?.audio?.play?.("turbo_sweep");
        stage?.vfx?.spawnCallout?.(240, 92, "SLINGSHOT!", { color: "#5be0a6" });
      } else if (ev.type === "spintop_ring_out") {
        stage?.audio?.play?.("wrong_buzz");
      }
    },
    step({ dt, vfx, time, players, modeState, stage, isPreview }) {
      S.calm = Math.max(0, Math.min(1, stage?.revealCalm || 0));
      if (Math.random() < dt * 10 * (1 - S.calm * 0.7)) {
        vfx.burstSparks(240 + (Math.random() - 0.5) * 60, 146 + (Math.random() - 0.5) * 24, 3, {
          color: "#9bf8ff",
          speed: 90,
          maxLife: 0.22
        });
      }
      const pct = Math.max(48, Math.min(100, Number(modeState.ring_radius) || 88)) / 100;
      S.pct = pct;
      const ghostMap = modeState.ghost_orbit || {};
      const n = players.length ? Math.min(MAX_TOPS, players.length) : 4;
      S.n = n;
      const idt = dt > 0 ? 1 / dt : 0;
      for (let idx = 0; idx < MAX_TOPS; idx += 1) {
        const tp = TOPS[idx];
        tp.on = idx < n;
        if (!tp.on) continue;
        const lk = players.length ? String(players[idx].login_id || "").toLowerCase() : "";
        const isGhost = Boolean(lk && ghostMap[lk]);
        tp.ghost = isGhost;
        const ang = time * (isGhost ? 1.4 : 2.8 + (idx % 3) * 0.4) + idx * 1.9;
        const k = 0.45 + ((idx * 17) % 50) / 100;
        const radX = isGhost ? 186 : 84 * pct * k;
        const radY = isGhost ? 73 : 32 * pct * k;
        const nx = CX + Math.cos(ang) * radX;
        const ny = CY + Math.sin(ang) * radY;
        tp.vx = (nx - tp.x) * idt;
        tp.vy = (ny - tp.y) * idt;
        tp.x = nx;
        tp.y = ny;
      }
      // Near-miss clash detection between live tops (cosmetic sparks only)
      S.clashCd = Math.max(0, S.clashCd - dt);
      S.clashFlash = Math.max(0, S.clashFlash - dt * 3);
      if (S.clashCd <= 0) {
        for (let a = 0; a < n && S.clashCd <= 0; a += 1) {
          const ta = TOPS[a];
          if (ta.ghost) continue;
          for (let b = a + 1; b < n; b += 1) {
            const tb = TOPS[b];
            if (tb.ghost) continue;
            const dx = ta.x - tb.x;
            const dy = (ta.y - tb.y) * 2;
            if (dx * dx + dy * dy < 300) {
              S.clashX = (ta.x + tb.x) * 0.5;
              S.clashY = (ta.y + tb.y) * 0.5;
              S.clashSeq += 1;
              S.clashFlash = 1;
              S.clashCd = 0.45;
              if (!isPreview) vfx.burstSparks(S.clashX, S.clashY, 6, { color: "#fad02c", speed: 110, maxLife: 0.25 });
              break;
            }
          }
        }
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090920", "#1b1648", "#3a226e"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      ctx.fillStyle = "rgba(110, 78, 168, 0.22)";
      for (let i = 0; i < 5; i += 1) {
        const cx = ((i * 112 + time * 14) % (W + 80)) - 40;
        ctx.beginPath();
        ctx.ellipse(cx, 206 + (i % 2) * 12, 54, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer2({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 186, time, "#14c2e8", 16);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 46, 200, "#9bf8ff", 0.12);
    },
    renderLayer4({ ctx }) {
      ctx.strokeStyle = "rgba(155, 248, 255, 0.3)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(240, 146, 188, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    renderLayer5({ ctx, glowCtx, modeState }) {
      const pct = Math.max(48, Math.min(100, Number(modeState.ring_radius) || 88)) / 100;
      const rx = 142 * pct;
      const ry = 56 * pct;

      const g = ctx.createRadialGradient(240, 142, 10, 240, 146, rx);
      g.addColorStop(0, "#263366");
      g.addColorStop(0.75, "#161d42");
      g.addColorStop(1, "#0e122b");
      ctx.fillStyle = g;
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(240, 146, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (glowCtx) {
        glowCtx.strokeStyle = "rgba(250, 208, 44, 0.52)";
        glowCtx.lineWidth = 6;
        glowCtx.beginPath();
        glowCtx.ellipse(240, 146, rx, ry, 0, 0, Math.PI * 2);
        glowCtx.stroke();
      }
    },
    // L6: Brushed-dish mirror sheen, per-top inverted reflections and soft contact shadows.
    renderLayer6({ ctx, time, drawScanlineReflection, isPreview }) {
      const rx = 142 * S.pct;
      const ry = 56 * S.pct;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(CX, CY, rx - 1.5, ry - 1.5, 0, 0, Math.PI * 2);
      ctx.clip();
      // Lathe-brushed concentric grain
      ctx.lineWidth = 0.8;
      for (let k = 1; k <= 7; k += 1) {
        ctx.strokeStyle = k % 2 ? "rgba(155, 248, 255, 0.06)" : "rgba(38, 51, 102, 0.5)";
        ctx.beginPath();
        ctx.ellipse(CX, CY, rx * k * 0.13, ry * k * 0.13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Rotating anisotropic specular streaks (the dish reads as spun metal)
      ctx.lineWidth = 2.2;
      const spin = time * 1.6;
      for (let k = 2; k <= 6; k += 2) {
        ctx.strokeStyle = `rgba(238, 248, 252, ${(0.1 + k * 0.012).toFixed(3)})`;
        for (let h = 0; h < 2; h += 1) {
          const a0 = spin + h * Math.PI + k * 0.4;
          ctx.beginPath();
          ctx.ellipse(CX, CY, rx * k * 0.13, ry * k * 0.13, 0, a0, a0 + 0.55);
          ctx.stroke();
        }
      }
      // Mirror of the far rim, light pillar and ghost orbit in the polished bowl
      drawScanlineReflection(CY + 2, ry + 4, 0.24, 0.7, (rCtx) => {
        rCtx.strokeStyle = "#fad02c";
        rCtx.lineWidth = 3;
        rCtx.beginPath();
        rCtx.ellipse(CX, CY, rx, ry, 0, Math.PI, Math.PI * 2);
        rCtx.stroke();
        rCtx.fillStyle = "rgba(155, 248, 255, 0.55)";
        rCtx.fillRect(CX - 22, CY - ry, 44, ry);
        rCtx.fillStyle = "rgba(197, 107, 255, 0.4)";
        rCtx.fillRect(CX - rx, CY - 8, rx * 2, 6);
      });
      // Inverted top reflections directly beneath each live top
      for (let i = 0; i < S.n; i += 1) {
        const tp = TOPS[i];
        if (tp.ghost) continue;
        ctx.strokeStyle = hexAlpha(tp.col, 0.28);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y + 9, 11, 4.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(250, 208, 44, 0.22)";
        ctx.beginPath();
        ctx.arc(tp.x, tp.y + 11, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft contact shadows + spin-scuff rings
      for (let i = 0; i < S.n; i += 1) {
        const tp = TOPS[i];
        if (tp.ghost) continue;
        ctx.fillStyle = "rgba(8, 8, 26, 0.5)";
        ctx.beginPath();
        ctx.ellipse(tp.x + 1.5, tp.y + 4.5, 12, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!isPreview) {
          ctx.strokeStyle = hexAlpha(tp.col, 0.22);
          ctx.lineWidth = 0.8;
          ctx.setLineDash([3, 3]);
          ctx.lineDashOffset = -time * 40;
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y + 4.5, 15, 4.6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;
        }
      }
      if (S.clashFlash > 0) {
        ctx.fillStyle = `rgba(250, 208, 44, ${(S.clashFlash * 0.25 * (1 - S.calm)).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(S.clashX, S.clashY + 4, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // Ghost tops float on the outer orbit: faint, hovering shadows
      ctx.fillStyle = "rgba(8, 8, 26, 0.22)";
      for (let i = 0; i < S.n; i += 1) {
        const tp = TOPS[i];
        if (!tp.ghost) continue;
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y + 10, 9, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, time }) {
      const pct = S.pct;
      for (let idx = 0; idx < S.n; idx += 1) {
        const tp = TOPS[idx];
        drawGyroTop(ctx, glowCtx, tp.x, tp.y, tp.col, tp.ghost, time + idx);
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: pct,
        colorA: "#14c2e8",
        colorB: "#fad02c",
        label: "SKY-RING ARENA",
        valueText: `${Math.round(pct * 100)}% RADIUS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090922", 0.24);
      addLight(240, 146, 115, "#14c2e8", 0.82, 0.06);
      for (let i = 0; i < S.n; i += 1) {
        const tp = TOPS[i];
        if (!tp.ghost) addLight(tp.x, tp.y, 22, tp.col, 0.5, 0.08);
      }
      if (S.clashFlash > 0) addLight(S.clashX, S.clashY, 50, "#fad02c", S.clashFlash * 0.8 * (1 - S.calm * 0.7), 0.2);
    },

    // ===== ENGINE B GPU 2D LAYER (PixiJS v8) =====
    // Gyro halos + spin streaks on each simulated top, chasing rim lights that track the shrinking ring.
    setupPixi(kit) {
      pixi.kit = kit;
      pixi.topGlows = TOPS.map((tp) => {
        const s = kit.makeGlowSprite(tp.col, 0.45);
        s.alpha = 0;
        return s;
      });
      pixi.topCores = TOPS.map(() => {
        const s = kit.makeSprite("spark", "#fad02c", kit.layers?.glow);
        s.alpha = 0;
        return s;
      });
      pixi.rim = [];
      for (let i = 0; i < RIM_DOTS; i += 1) pixi.rim.push(kit.makeGlowSprite(i % 2 ? "#fad02c" : "#ffe7a3", 0.18));
      pixi.vortex = kit.makeGlowSprite("#9bf8ff", 1.1);
      pixi.vortex.position.set(CX, CY);
      pixi.lastClash = S.clashSeq;
    },
    updatePixi(kit, { time, dt, revealCalm }) {
      if (!pixi.topGlows) return;
      const calm = revealCalm || 0;
      const dim = 1 - calm * 0.55;
      for (let i = 0; i < MAX_TOPS; i += 1) {
        const tp = TOPS[i];
        const g = pixi.topGlows[i];
        const c = pixi.topCores[i];
        if (!tp.on) {
          g.alpha = 0;
          c.alpha = 0;
          continue;
        }
        g.position.set(tp.x, tp.y);
        g.alpha = (tp.ghost ? 0.18 : 0.6) * dim;
        g.scale.set(tp.ghost ? 0.32 : 0.42 + 0.05 * Math.sin(time * 9 + i));
        c.position.set(tp.x, tp.y - 1.5);
        c.rotation = time * 14 + i;
        c.scale.set(0.3);
        c.alpha = (tp.ghost ? 0.2 : 0.85) * dim;
        if (!tp.ghost) {
          kit.trail(tp.x, tp.y, tp.vx, tp.vy, tp.col, 0.26);
          if (Math.random() < dt * 14 * dim) {
            kit.emit(tp.x, tp.y + 4, 1, { kind: "spark", colors: ["#9bf8ff", tp.col], speed: 50, angle: Math.atan2(-tp.vy, -tp.vx), spread: 0.9, gravity: 90, life: 0.3, size: 0.15 });
          }
        } else if (Math.random() < dt * 4) {
          kit.emit(tp.x, tp.y, 1, { kind: "glow", color: tp.col, speed: 8, life: 0.7, size: 0.18, alpha: 0.5 });
        }
      }
      const rx = 142 * S.pct;
      const ry = 56 * S.pct;
      for (let i = 0; i < RIM_DOTS; i += 1) {
        const a = (i / RIM_DOTS) * Math.PI * 2;
        const s = pixi.rim[i];
        s.position.set(CX + Math.cos(a) * rx, CY + Math.sin(a) * ry);
        let d = (a - time * 1.8) % (Math.PI * 2);
        if (d < 0) d += Math.PI * 2;
        const k = Math.max(0, 1 - d / 1.2);
        s.alpha = (0.15 + k * 0.7) * dim;
        s.scale.set(0.12 + k * 0.12);
      }
      pixi.vortex.alpha = (0.16 + 0.06 * Math.sin(time * 3)) * dim;
      pixi.vortex.scale.set(0.9 * S.pct + 0.05 * Math.sin(time * 5));
      if (pixi.lastClash !== S.clashSeq) {
        pixi.lastClash = S.clashSeq;
        kit.emit(S.clashX, S.clashY, 14, { kind: "spark", colors: ["#fad02c", "#fdf6e2", "#9bf8ff"], speed: 140, life: 0.4, size: 0.24, stretch: 0.012 });
        kit.shockwave(S.clashX, S.clashY, { color: "#fad02c", radius: 26, life: 0.3 });
      }
    },
    onEventPixi(ev, kit) {
      const rx = 142 * S.pct;
      const ry = 56 * S.pct;
      if (ev.type === "spintop_clash") {
        kit.shockwave(CX, CY, { color: "#fad02c", radius: 100, life: 0.55, ripple: true });
        kit.emit(CX, CY, 46, { kind: "spark", colors: ["#fad02c", "#fdf6e2", "#14c2e8"], speed: 190, life: 0.6, size: 0.3, stretch: 0.012 });
        kit.emit(CX, CY, 16, { kind: "shard", colors: ["#9bf8ff", "#3a4478"], speed: 120, gravity: 200, life: 0.7, size: 0.25, spin: 14 });
      } else if (ev.type === "spintop_slingshot_return") {
        kit.shockwave(CX, CY, { color: "#5be0a6", radius: 160, life: 0.7 });
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2;
          kit.emit(CX + Math.cos(a) * 186, CY + Math.sin(a) * 73, 3, { kind: "streak", colors: ["#5be0a6", "#14c2e8"], speed: 120, angle: a + Math.PI / 2, spread: 0.3, life: 0.45, size: 0.26, stretch: 0.015 });
        }
      } else if (ev.type === "spintop_ring_out") {
        const a = Math.random() * Math.PI * 2;
        const x = CX + Math.cos(a) * rx;
        const y = CY + Math.sin(a) * ry;
        kit.shockwave(x, y, { color: "#f02e7e", radius: 50, life: 0.5 });
        kit.emit(x, y, 22, { kind: "shard", colors: ["#f02e7e", "#fad02c", "#3a4478"], speed: 130, angle: a, spread: 1.4, gravity: 220, life: 0.8, size: 0.3, spin: 12 });
      }
    },
    disposePixi() {
      pixi.kit = null;
      pixi.topGlows = null;
      pixi.topCores = null;
      pixi.rim = null;
      pixi.vortex = null;
    }
  };
}
