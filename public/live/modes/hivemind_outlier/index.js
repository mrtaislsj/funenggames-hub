// Mode 45: Hivemind vs. Outlier — High-DPI Kinetic Holographic Poll Arena & Threshold Laser
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Kinetic Infographic Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (NEON_HYPER_ARCADE)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../../live-stage.js?v=7";

export function createMode() {
  const BAR_COLS = ["#f02e7e", "#14c2e8", "#fad02c", "#5be0a6"];
  const DEFAULT_COUNTS = [14, 8, 2, 5];

  // Server spire skyline (pre-computed)
  const SPIRES = [];
  for (let i = 0; i < 16; i += 1) {
    const w = 14 + ((i * 7) % 12);
    SPIRES.push({
      x: 8 + i * 30 + ((i * 11) % 9),
      w,
      h: 34 + ((i * 23) % 52),
      antenna: i % 3 === 0,
      leds: 3 + (i % 4)
    });
  }
  // Drifting data motes (deterministic orbits, no per-frame allocation)
  const MOTES = [];
  for (let i = 0; i < 28; i += 1) {
    MOTES.push({
      x: (i * 61) % 480,
      y: 40 + ((i * 37) % 140),
      sp: 6 + (i % 5) * 3,
      amp: 4 + (i % 4) * 2,
      col: BAR_COLS[i % 4],
      size: 1 + (i % 3 === 0 ? 1 : 0)
    });
  }

  let pulseT = 0;
  let pulseCol = "#14c2e8";

  const readCounts = (modeState) => (Array.isArray(modeState.choice_counts) && modeState.choice_counts.some((x) => x > 0)
    ? modeState.choice_counts
    : DEFAULT_COUNTS);
  const barGeom = (counts, total, i, time) => {
    const pct = (Number(counts[i]) || 0) / total;
    const bh = Math.max(10, pct * 136 + Math.sin(time * 3 + i) * 3);
    return { bx: 94 + i * 82, bh, pct };
  };
  const sumCounts = (counts) => {
    let t = 0;
    for (let i = 0; i < counts.length; i += 1) t += Number(counts[i]) || 0;
    return Math.max(1, t);
  };

  return {
    id: "hivemind_outlier",
    name: "Hivemind vs. Outlier",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "NEON_HYPER_ARCADE",
    readabilitySurface: "dark-frosted",
    primary: "#14c2e8",
    accent: "#fad02c",

    onEvent(ev, stage) {
      if (ev.type === "poll_morph" || ev.type === "hive_scanner_tuned") {
        stage?.audio?.play?.("holo_hum");
        pulseT = 1;
        pulseCol = BAR_COLS[Math.floor(Math.random() * 4)];
      } else if (ev.type === "hive_stance_locked") {
        stage?.audio?.play?.(ev.stance === "outlier" ? "solo_jackpot" : "lock_in");
      } else if (ev.type === "beat3_climax") {
        stage?.audio?.play?.("poll_swell");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#9bf8ff" });
      if (pulseT > 0) pulseT = Math.max(0, pulseT - dt * 1.4);
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#09091f", "#181345", "#321d66"], tension, time);
      // Faint constellation of network nodes in the dome
      ctx.fillStyle = "rgba(155, 248, 255, 0.35)";
      for (let i = 0; i < 18; i += 1) {
        const nx = (i * 83) % W;
        const ny = 8 + ((i * 47) % 60);
        const tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
        ctx.fillRect(nx, ny, tw * 1.6, tw * 1.6);
      }
    },
    renderLayer1({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 184, time, "#14c2e8", 18);
      // Distant hub monolith with rotating scan ring
      ctx.fillStyle = "#120f33";
      ctx.beginPath();
      ctx.moveTo(228, 110);
      ctx.lineTo(240, 30);
      ctx.lineTo(252, 110);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hexAlpha("#9bf8ff", 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(240, 56 + Math.sin(time * 1.2) * 20, 16, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    renderLayer2({ ctx, W, time, isPreview }) {
      // Drafting-grid blueprint underlay with tick marks
      ctx.strokeStyle = "rgba(20, 194, 232, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        ctx.moveTo(x + 0.5, 20);
        ctx.lineTo(x + 0.5, 180);
      }
      for (let y = 20; y <= 180; y += 24) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(155, 248, 255, 0.18)";
      for (let x = 0; x <= W; x += 24) {
        for (let y = 20; y <= 180; y += 24) ctx.fillRect(x - 1, y, 3, 1);
      }
      // Server spire skyline with blinking rack LEDs
      for (let i = 0; i < SPIRES.length; i += 1) {
        const s = SPIRES[i];
        const top = 184 - s.h;
        ctx.fillStyle = "#14123a";
        ctx.fillRect(s.x, top, s.w, s.h);
        ctx.fillStyle = "#1d1a4d";
        ctx.fillRect(s.x, top, 3, s.h);
        ctx.fillStyle = hexAlpha("#9bf8ff", 0.35);
        ctx.fillRect(s.x, top, s.w, 1);
        // Stepped crown
        ctx.fillStyle = "#14123a";
        ctx.fillRect(s.x + 3, top - 4, s.w - 6, 4);
        if (s.antenna) {
          ctx.fillRect(s.x + (s.w >> 1), top - 16, 1, 12);
          ctx.fillStyle = hexAlpha("#f02e7e", 0.5 + 0.5 * Math.sin(time * 4 + i));
          ctx.fillRect(s.x + (s.w >> 1) - 1, top - 18, 3, 2);
        }
        if (!isPreview) {
          for (let r = 0; r < s.leds; r += 1) {
            const on = (Math.floor(time * 5) + i * 3 + r * 7) % 5 < 3;
            ctx.fillStyle = hexAlpha(BAR_COLS[(i + r) % 4], on ? 0.7 : 0.15);
            ctx.fillRect(s.x + 5, top + 6 + r * 8, s.w - 10, 2);
          }
        }
      }
    },
    renderLayer3({ ctx, glowCtx, H, time, isPreview }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 50, 210, "#14c2e8", 0.12);
      if (!isPreview) {
        const sw = Math.sin(time * 0.6) * 90;
        drawSmoothVolumetricCone(ctx, glowCtx, 40, 0, 160 + sw, H, 8, 60, "#f02e7e", 0.05);
        drawSmoothVolumetricCone(ctx, glowCtx, 440, 0, 320 - sw, H, 8, 60, "#fad02c", 0.05);
      }
    },
    renderLayer4({ ctx, glowCtx, W, modeState, time, stage, isPreview }) {
      const calm = 1 - (Number(stage?.revealCalm) || 0);
      const counts = readCounts(modeState);
      const total = sumCounts(counts);
      // Kinetic pulse rings expanding from each bar's base
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i += 1) {
        const { bx, pct } = barGeom(counts, total, i, time);
        const cx = bx + 23;
        for (let k = 0; k < 2; k += 1) {
          const ph = (time * (0.5 + pct) + k * 0.5 + i * 0.25) % 1;
          ctx.strokeStyle = hexAlpha(BAR_COLS[i], (1 - ph) * 0.4);
          ctx.beginPath();
          ctx.ellipse(cx, 196, 10 + ph * 40, 2 + ph * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // Event-driven hive pulse sweeping out from the threshold laser
      if (pulseT > 0) {
        const r = (1 - pulseT) * 240;
        ctx.strokeStyle = hexAlpha(pulseCol, pulseT * 0.6 * calm);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(240, 172, r, r * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (glowCtx) {
          glowCtx.strokeStyle = hexAlpha(pulseCol, pulseT * 0.35 * calm);
          glowCtx.lineWidth = 4;
          glowCtx.beginPath();
          glowCtx.ellipse(240, 172, r, r * 0.18, 0, 0, Math.PI * 2);
          glowCtx.stroke();
        }
      }
      // Drifting data motes swarming toward the majority bar
      let maxI = 0;
      for (let i = 1; i < 4; i += 1) if ((Number(counts[i]) || 0) > (Number(counts[maxI]) || 0)) maxI = i;
      const hiveX = 94 + maxI * 82 + 23;
      const limit = isPreview ? 10 : MOTES.length;
      for (let m = 0; m < limit; m += 1) {
        const mo = MOTES[m];
        const baseX = (mo.x + time * mo.sp) % W;
        const pull = 0.12 * Math.sin(time * 0.4 + m);
        const x = baseX + (hiveX - baseX) * Math.max(0, pull);
        const y = mo.y + Math.sin(time * 1.3 + m) * mo.amp;
        ctx.fillStyle = hexAlpha(mo.col, 0.75);
        ctx.fillRect(x, y, mo.size + 1, mo.size + 1);
        if (m % 4 === 0) {
          ctx.fillStyle = hexAlpha(mo.col, 0.25);
          ctx.fillRect(x - 4, y + 0.5, 4, 1);
        }
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      // Holo deck floor below the plinth
      ctx.fillStyle = "#0c0b26";
      ctx.fillRect(0, 206, W, H - 206);
      ctx.strokeStyle = "rgba(20, 194, 232, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = -10; k <= 10; k += 1) {
        ctx.moveTo(240 + k * 14, 206);
        ctx.lineTo(240 + k * 48, H);
      }
      const off = (time * 12) % 12;
      for (let y = 206 + off; y < H; y += 12) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
      drawTexturedBevelPanel(ctx, 56, 194, W - 112, 12, { baseColor: "#222959", litColor: "#9bf8ff", radius: 3 });
      // Plinth LED segments under each bar
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.5 + 0.3 * Math.sin(time * 4 + i));
        ctx.fillRect(98 + i * 82, 199, 38, 2);
      }
    },
    renderLayer6({ ctx, modeState, time, drawScanlineReflection }) {
      const counts = readCounts(modeState);
      const total = sumCounts(counts);
      drawScanlineReflection(207, 46, 0.32, 1.2, (rCtx) => {
        for (let i = 0; i < 4; i += 1) {
          const { bx, bh } = barGeom(counts, total, i, time);
          rCtx.fillStyle = hexAlpha(BAR_COLS[i], 0.8);
          rCtx.fillRect(bx, 207 - Math.min(bh, 46), 46, Math.min(bh, 46));
        }
        rCtx.fillStyle = "#9bf8ff";
        rCtx.fillRect(56, 201, 368, 6);
      });
      // Soft holographic contact pools under each bar
      for (let i = 0; i < 4; i += 1) {
        const cx = 94 + i * 82 + 23;
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.12);
        ctx.beginPath();
        ctx.ellipse(cx, 210, 34, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(6, 5, 20, 0.4)";
        ctx.beginPath();
        ctx.ellipse(cx, 194, 25, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const counts = readCounts(modeState);
      const total = sumCounts(counts);

      for (let i = 0; i < 4; i += 1) {
        const { bx, bh, pct } = barGeom(counts, total, i, time);
        const by = 194 - bh;
        traceRoundRect(ctx, bx, by, 46, bh, 4);
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.45);
        ctx.fill();
        ctx.strokeStyle = BAR_COLS[i];
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Internal scanning stripes rising through the hologram
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.35);
        const scan = (time * 30 + i * 9) % 10;
        for (let y = by + bh - scan; y > by + 3; y -= 10) ctx.fillRect(bx + 4, y, 38, 1);
        // Rim highlight cap
        ctx.fillStyle = "rgba(253, 246, 226, 0.55)";
        ctx.fillRect(bx + 4, by + 2, 38, 1);
        // Outlier bars (<10%) get a pulsing gold halo marker
        if (pct < 0.1) {
          ctx.strokeStyle = hexAlpha("#fad02c", 0.5 + 0.4 * Math.sin(time * 6));
          ctx.lineWidth = 1;
          ctx.strokeRect(bx - 3, by - 3, 52, bh + 3);
        }
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(BAR_COLS[i], 0.4);
          glowCtx.fillRect(bx, by, 46, bh);
        }
      }

      const threshY = 194 - 0.1 * 136 - 8;
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -time * 12;
      ctx.beginPath();
      ctx.moveTo(68, threshY);
      ctx.lineTo(412, threshY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      // Laser emitter nodes at either end
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(68, threshY, 2.5, 0, Math.PI * 2);
      ctx.arc(412, threshY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = hexAlpha("#fad02c", 0.25);
        glowCtx.fillRect(68, threshY - 2, 344, 4);
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: 0.6,
        colorA: "#14c2e8",
        colorB: "#fad02c",
        label: "CONFORM (+100 TOP)",
        valueText: "OUTLIER (<10% +300)"
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
      // Foreground cable bundles drooping across the top corners
      ctx.strokeStyle = "#0a0920";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.quadraticCurveTo(60, 40 + Math.sin(time) * 2, 120, 6);
      ctx.moveTo(W, 22);
      ctx.quadraticCurveTo(W - 60, 44 + Math.sin(time + 1) * 2, W - 120, 6);
      ctx.stroke();
      ctx.strokeStyle = hexAlpha("#14c2e8", 0.25);
      ctx.lineWidth = 1;
      ctx.stroke();
    },
    renderLayer9({ setAmbient, addLight, modeState, time }) {
      setAmbient("#090922", 0.24);
      addLight(240, 146, 130, "#14c2e8", 0.78, 0.05);
      const counts = readCounts(modeState);
      const total = sumCounts(counts);
      for (let i = 0; i < 4; i += 1) {
        const { bx, bh } = barGeom(counts, total, i, time);
        addLight(bx + 23, 194 - bh * 0.5, 30 + bh * 0.2, BAR_COLS[i], 0.3, 0.05);
      }
      if (pulseT > 0) addLight(240, 172, 90, pulseCol, pulseT * 0.4, 0.1);
    }
  };
}
