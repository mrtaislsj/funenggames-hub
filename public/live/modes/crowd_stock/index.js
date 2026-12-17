// Mode 49: Crowd Stock Exchange — High-DPI Panoramic Candlestick Trading Floor
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Kinetic Infographic & Volumetric Canvas 2D)
// Fallback / Preview: ENGINE_E_CANVAS_ART (CINEMATIC_NOIR_VOLUMETRIC)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=6";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  const TICKERS = [
    { key: "alpha", col: "#ff6b8b" },
    { key: "beta", col: "#5ec8f8" },
    { key: "gamma", col: "#fad02c" },
    { key: "delta", col: "#5be0a6" }
  ];

  return {
    id: "crowd_stock",
    name: "Crowd Stock Exchange",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    readabilitySurface: "dark-frosted",
    primary: "#5ec8f8",
    accent: "#5be0a6",

    onEvent(ev, stage) {
      if (ev.type === "stock_tick" || ev.type === "stock_trade") {
        stage.audio?.play("ticker_bell");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090d1c", "#0f1c33", "#172b4a"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 24, 24, W - 48, 162, { baseColor: "#0d1629", litColor: "#20a4c9", textureId: "noir_marble", radius: 5 });
    },
    renderLayer2({ ctx, W }) {
      ctx.strokeStyle = "rgba(158, 242, 255, 0.14)";
      ctx.lineWidth = 1;
      for (let y = 48; y < 176; y += 24) {
        ctx.beginPath();
        ctx.moveTo(36, y);
        ctx.lineTo(W - 36, y);
        ctx.stroke();
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#9ef2ff", 0.12);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 14, 192, W - 28, H - 192, { baseColor: "#0e1526", textureId: "noir_marble", radius: 4 });
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      const stocks = modeState.stocks || { alpha: 128, beta: 112, gamma: 96, delta: 142 };
      drawScanlineReflection(196, 28, 0.28, 1.0, (rCtx) => {
        TICKERS.forEach((t, i) => {
          const val = clampNum(stocks[t.key], 25, 260, 110);
          const bh = (val / 260) * 110;
          rCtx.fillStyle = t.col;
          rCtx.fillRect(68 + i * 96, 178 - bh, 52, bh);
        });
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const stocks = modeState.stocks || { alpha: 128, beta: 112, gamma: 96, delta: 142 };
      TICKERS.forEach((t, i) => {
        const val = clampNum(stocks[t.key], 25, 260, 115);
        const baseX = 64 + i * 96;
        for (let c = 0; c < 4; c += 1) {
          const cx = baseX + c * 15;
          const wave = Math.sin(time * 2.5 + i + c) * 10;
          const h = Math.max(10, (val / 260) * 72 + wave);
          const cy = 168 - h;
          ctx.strokeStyle = t.col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + 4.5, cy - 7);
          ctx.lineTo(cx + 4.5, cy + h + 7);
          ctx.stroke();

          ctx.fillStyle = t.col;
          ctx.fillRect(cx, cy, 9, Math.max(8, h * 0.55));
          if (glowCtx && c === 3) {
            glowCtx.fillStyle = hexAlpha(t.col, 0.45);
            glowCtx.fillRect(cx - 2, cy - 2, 13, h * 0.55 + 4);
          }
        }
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 64,
        y: 242,
        w: 352,
        h: 13,
        ratio: 0.78,
        colorA: "#20a4c9",
        colorB: "#5be0a6",
        label: (modeState.headline || "LIVE TRADING FLOOR").slice(0, 34),
        valueText: "BUY / SELL / HOLD"
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090d1c", 0.3);
      addLight(240, 118, 150, "#9ef2ff", 0.76, 0.04);
    }
  };
}
