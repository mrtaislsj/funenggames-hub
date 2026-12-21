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
} from "../../live-stage.js?v=7";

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
  const DEFAULT_STOCKS = { alpha: 128, beta: 112, gamma: 96, delta: 142 };

  // Pre-computed trader silhouettes along the pit rail
  const TRADERS = [];
  for (let i = 0; i < 18; i += 1) {
    TRADERS.push({
      x: 30 + i * 24 + ((i * 7) % 9),
      h: 15 + ((i * 5) % 6),
      phase: i * 1.37,
      jacket: ["#16233d", "#1b2a47", "#202f52", "#121c33"][i % 4],
      phone: i % 5 === 2,
      tick: TICKERS[i % 4].col
    });
  }
  // Ticker ribbon glyph blocks (abstract bars + arrows, never letters)
  const RIBBON = [];
  for (let i = 0; i < 26; i += 1) {
    RIBBON.push({ w: 6 + ((i * 11) % 14), up: (i * 3) % 5 < 3, col: TICKERS[i % 4].col });
  }
  const RIBBON_LEN = RIBBON.reduce((a, r) => a + r.w + 14, 0);
  // Background index trace points
  const TRACE = [];
  for (let i = 0; i <= 40; i += 1) TRACE.push(Math.sin(i * 0.7) * 10 + Math.sin(i * 0.23) * 16 - i * 0.6);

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
        stage?.audio?.play?.("ticker_click");
        if (ev.bet === "down") stage?.audio?.play?.("dip_buzz");
        else if (ev.bet === "up") stage?.audio?.play?.("profit_chime");
      } else if (ev.type === "market_bell_rung") {
        stage?.audio?.play?.("ticker_bell");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#090d1c", "#0f1c33", "#172b4a"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      drawTexturedBevelPanel(ctx, 24, 24, W - 48, 162, { baseColor: "#0d1629", litColor: "#20a4c9", textureId: "noir_marble", radius: 5 });
      // Giant LED wall: blinking dot-matrix cells in ticker hues
      const blink = Math.floor(time * 4);
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 34; c += 1) {
          const n = (r * 31 + c * 17 + blink * 7) % 23;
          if (n > 6) continue;
          ctx.fillStyle = hexAlpha(TICKERS[(c + r) % 4].col, 0.18 + n * 0.03);
          ctx.fillRect(40 + c * 12, 50 + r * 6, 8, 3);
        }
      }
      // Arched clerestory windows with city glow
      for (let i = 0; i < 6; i += 1) {
        const wx = 52 + i * 68;
        ctx.fillStyle = "rgba(94, 200, 248, 0.08)";
        ctx.beginPath();
        ctx.moveTo(wx, 120);
        ctx.lineTo(wx, 88);
        ctx.arc(wx + 14, 88, 14, Math.PI, 0);
        ctx.lineTo(wx + 28, 120);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(158, 242, 255, 0.16)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    },
    renderLayer2({ ctx, W, time }) {
      ctx.strokeStyle = "rgba(158, 242, 255, 0.14)";
      ctx.lineWidth = 1;
      for (let y = 48; y < 176; y += 24) {
        ctx.beginPath();
        ctx.moveTo(36, y);
        ctx.lineTo(W - 36, y);
        ctx.stroke();
      }
      // Composite index trace sweeping left (mid-far parallax)
      const shift = (time * 14) % 10;
      ctx.strokeStyle = "rgba(91, 224, 166, 0.32)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < TRACE.length; i += 1) {
        const x = 36 + i * 10 - shift;
        const y = 140 + TRACE[(i + Math.floor(time * 1.4)) % TRACE.length];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Overhead hanging quote boards (mid-far)
      for (let i = 0; i < 4; i += 1) {
        const bx = 54 + i * 106;
        ctx.strokeStyle = "rgba(158, 242, 255, 0.18)";
        ctx.beginPath();
        ctx.moveTo(bx + 10, 24);
        ctx.lineTo(bx + 10, 34);
        ctx.moveTo(bx + 62, 24);
        ctx.lineTo(bx + 62, 34);
        ctx.stroke();
        ctx.fillStyle = "#0b1426";
        ctx.fillRect(bx, 34, 72, 10);
        ctx.fillStyle = hexAlpha(TICKERS[i].col, 0.55);
        const fill = 0.4 + 0.4 * Math.sin(time * 0.8 + i * 2);
        ctx.fillRect(bx + 3, 37, 66 * fill, 4);
      }
    },
    renderLayer3({ ctx, glowCtx, H, time, isPreview }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#9ef2ff", 0.12);
      if (!isPreview) {
        const sweep = Math.sin(time * 0.5) * 60;
        drawSmoothVolumetricCone(ctx, glowCtx, 70, 0, 110 + sweep, H, 14, 80, "#5be0a6", 0.05);
        drawSmoothVolumetricCone(ctx, glowCtx, 410, 0, 370 - sweep, H, 14, 80, "#ff6b8b", 0.05);
      }
    },
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      // Scrolling ticker ribbon: abstract bar glyphs + up/down chevrons
      ctx.fillStyle = "#070b17";
      ctx.fillRect(24, 168, W - 48, 10);
      ctx.fillStyle = "rgba(158, 242, 255, 0.25)";
      ctx.fillRect(24, 168, W - 48, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(24, 168, W - 48, 10);
      ctx.clip();
      let rx = 24 - ((time * 36) % RIBBON_LEN);
      for (let pass = 0; pass < 2 && rx < W; pass += 1) {
        for (const g of RIBBON) {
          if (rx > W) break;
          if (rx + g.w + 14 > 24) {
            ctx.fillStyle = hexAlpha(g.col, 0.8);
            ctx.fillRect(rx, 171, g.w, 4);
            ctx.beginPath();
            if (g.up) {
              ctx.moveTo(rx + g.w + 3, 176);
              ctx.lineTo(rx + g.w + 6, 170);
              ctx.lineTo(rx + g.w + 9, 176);
            } else {
              ctx.moveTo(rx + g.w + 3, 170);
              ctx.lineTo(rx + g.w + 6, 176);
              ctx.lineTo(rx + g.w + 9, 170);
            }
            ctx.fill();
          }
          rx += g.w + 14;
        }
      }
      ctx.restore();

      // Trader silhouettes in the pit: shoulders, heads, gesturing arms
      for (const t of TRADERS) {
        const bob = Math.sin(time * 3 + t.phase) * 1.2;
        const baseY = 194 + bob;
        const topY = baseY - t.h;
        ctx.fillStyle = t.jacket;
        ctx.beginPath();
        ctx.moveTo(t.x - 7, baseY);
        ctx.quadraticCurveTo(t.x - 7, topY + 4, t.x, topY + 3);
        ctx.quadraticCurveTo(t.x + 7, topY + 4, t.x + 7, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#0e1628";
        ctx.beginPath();
        ctx.arc(t.x, topY - 1, 3.6, 0, Math.PI * 2);
        ctx.fill();
        // Rim light from the LED wall
        ctx.strokeStyle = hexAlpha("#9ef2ff", 0.28);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(t.x, topY - 1, 3.6, Math.PI * 1.1, Math.PI * 1.8);
        ctx.stroke();
        // Arm: open-outcry signal raise or phone to ear
        const raise = Math.max(0, Math.sin(time * 2.2 + t.phase * 2));
        ctx.strokeStyle = t.jacket;
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        if (t.phone) {
          ctx.moveTo(t.x + 5, topY + 6);
          ctx.lineTo(t.x + 5, topY - 1);
          ctx.stroke();
          ctx.fillStyle = "#9ef2ff";
          ctx.fillRect(t.x + 4, topY - 3, 2, 3);
        } else {
          const hx = t.x + 6 + raise * 2;
          const hy = topY + 6 - raise * 12;
          ctx.moveTo(t.x + 5, topY + 6);
          ctx.lineTo(hx, hy);
          ctx.stroke();
          if (raise > 0.6) {
            // Trade slip flashing in the raised hand
            ctx.fillStyle = hexAlpha(t.tick, 0.9);
            ctx.fillRect(hx - 1.5, hy - 4, 3, 4);
            if (glowCtx && !isPreview) {
              glowCtx.fillStyle = hexAlpha(t.tick, 0.25);
              glowCtx.fillRect(hx - 3, hy - 6, 6, 8);
            }
          }
        }
        ctx.lineCap = "butt";
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      drawTexturedBevelPanel(ctx, 14, 192, W - 28, H - 192, { baseColor: "#0e1526", textureId: "noir_marble", radius: 4 });
      // Brass pit rail with glinting highlight
      ctx.fillStyle = "#6b5530";
      ctx.fillRect(14, 192, W - 28, 3);
      ctx.fillStyle = "#e0c27a";
      const glint = 20 + ((time * 60) % (W - 40));
      ctx.fillRect(glint, 192, 18, 1);
      // Trading desks with screen glow
      for (let i = 0; i < 5; i += 1) {
        const dx = 30 + i * 88;
        ctx.fillStyle = "#0a1120";
        ctx.fillRect(dx, 226, 60, 8);
        ctx.fillStyle = "#1a2744";
        ctx.fillRect(dx, 226, 60, 1);
        ctx.fillStyle = hexAlpha(TICKERS[i % 4].col, 0.4 + 0.2 * Math.sin(time * 3 + i));
        ctx.fillRect(dx + 8, 219, 18, 7);
        ctx.fillRect(dx + 32, 219, 18, 7);
      }
    },
    renderLayer6({ ctx, modeState, drawScanlineReflection }) {
      const stocks = modeState.stocks || DEFAULT_STOCKS;
      drawScanlineReflection(196, 28, 0.28, 1.0, (rCtx) => {
        TICKERS.forEach((t, i) => {
          const val = clampNum(stocks[t.key], 25, 260, 110);
          const bh = (val / 260) * 110;
          rCtx.fillStyle = t.col;
          rCtx.fillRect(68 + i * 96, 178 - bh, 52, bh);
        });
      });
      // Soft contact pools under each candle column and trading desk
      TICKERS.forEach((t, i) => {
        ctx.fillStyle = hexAlpha(t.col, 0.06);
        ctx.beginPath();
        ctx.ellipse(94 + i * 96, 206, 34, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(94 + i * 96, 206, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "rgba(5, 8, 18, 0.45)";
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.ellipse(60 + i * 88, 236, 32, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const stocks = modeState.stocks || DEFAULT_STOCKS;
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
          // Hue-shifted body shading + rim highlight
          ctx.fillStyle = "rgba(9, 13, 28, 0.28)";
          ctx.fillRect(cx + 6, cy, 3, Math.max(8, h * 0.55));
          ctx.fillStyle = "rgba(253, 246, 226, 0.45)";
          ctx.fillRect(cx, cy, 1, Math.max(8, h * 0.55));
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
      // Out-of-focus foreground monitor bezels at the lower corners
      ctx.fillStyle = "rgba(6, 9, 20, 0.85)";
      ctx.fillRect(-6, H - 30, 54, 36);
      ctx.fillRect(W - 48, H - 26, 54, 32);
      ctx.fillStyle = hexAlpha("#5ec8f8", 0.18 + 0.06 * Math.sin(time * 2));
      ctx.fillRect(0, H - 26, 44, 2);
      ctx.fillRect(W - 44, H - 22, 40, 2);
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      setAmbient("#090d1c", 0.3);
      addLight(240, 118, 150, "#9ef2ff", 0.76, 0.04);
      const stocks = modeState.stocks || DEFAULT_STOCKS;
      TICKERS.forEach((t, i) => {
        const val = clampNum(stocks[t.key], 25, 260, 115);
        addLight(94 + i * 96, 168 - (val / 260) * 40, 46, t.col, 0.32, 0.06);
      });
    }
  };
}
