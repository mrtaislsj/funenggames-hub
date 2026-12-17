// Batch B — 6 Bespoke 10-Layer Social Deduction, Poll & Economy Renderers (Modes 44-49)
// 44. Double Agent (CINEMATIC_NOIR_VOLUMETRIC)
// 45. Hivemind vs. Outlier (NEON_HYPER_ARCADE)
// 46. Bluff & Bounty (PAPERCRAFT_SHADOWTHEATER)
// 47. Hot Potato Circuit (NEON_HYPER_ARCADE)
// 48. Blind Auction House (BRUSHED_TACTILE_DIORAMA)
// 49. Crowd Stock Exchange (CINEMATIC_NOIR_VOLUMETRIC)
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import {
  drawArticulatedAvatar,
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  traceRoundRect
} from "../live-stage.js?v=5";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

/* =========================================================================
   44. DOUBLE AGENT — Noir Reactor Emergency Spotlight (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createDoubleAgentMode() {
  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "spotlight_accuse") {
        stage.audio?.play("stealth_pluck");
        stage.audio?.play("spotlight_on");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#ff859d" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#080b18", "#131c33", "#1e2a47"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 28; x < W; x += 74) {
        drawTexturedBevelPanel(ctx, x, 24, 48, 168, { baseColor: "#11192e", textureId: "noir_marble", radius: 3 });
      }
    },
    renderLayer2({ ctx }) {
      // Noir Briefing Situation Monitors
      drawTexturedBevelPanel(ctx, 168, 34, 144, 52, { baseColor: "#162642", litColor: "#9ef2ff", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sx = 240 + Math.sin(time * 1.5) * 96;
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 12, sx, H, 14, 78, "#ff6b8b", 0.22);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      // Obsidian Marble Floor & Circular Reactor Briefing Table
      drawTexturedBevelPanel(ctx, 12, 186, W - 24, H - 186, { baseColor: "#0e1526", textureId: "noir_marble", radius: 4 });
      ctx.fillStyle = "#182742";
      ctx.strokeStyle = "#5ec8f8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(240, 182, 108, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },
    renderLayer6({ players, time, drawScanlineReflection }) {
      drawScanlineReflection(208, 22, 0.25, 1.0, (rCtx) => {
        const list = players.length ? players.slice(0, 6) : [{}, {}, {}, {}];
        list.forEach((_, idx) => {
          const ax = 96 + idx * (288 / Math.max(1, list.length - 1));
          drawArticulatedAvatar(rCtx, null, { x: ax, y: 174, scale: 1.25, color: "#5ec8f8", anim: time + idx });
        });
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const stab = clampNum(modeState.reactor_stability, 0, 100, 74);
      const list = players.length
        ? players.slice(0, 6)
        : [{ display_name: "ALEX" }, { display_name: "MAYA" }, { display_name: "LIAM" }, { display_name: "ZOE" }];

      list.forEach((p, idx) => {
        const ax = 96 + idx * (288 / Math.max(1, list.length - 1));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 172,
          scale: 1.32,
          color: idx === 1 ? "#ff6b8b" : "#9ef2ff",
          anim: time + idx,
          label: p.display_name || ""
        });
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: stab / 100,
        colorA: "#d9385a",
        colorB: "#9ef2ff",
        label: `REACTOR INTEGRITY ${stab}%`,
        valueText: modeState.vote_open ? "EMERGENCY VOTE!" : "SCANNING MOLES"
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#060a17", 0.36);
      addLight(240 + Math.sin(time * 1.5) * 96, 168, 76, "#ff6b8b", 0.85, 0.05);
    }
  };
}

/* =========================================================================
   45. HIVEMIND VS. OUTLIER — Holographic Poll Arena (NEON_HYPER_ARCADE)
   ========================================================================= */
function createHivemindOutlierMode() {
  const BAR_COLS = ["#f02e7e", "#14c2e8", "#fad02c", "#5be0a6"];
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEvent(ev, stage) {
      if (ev.type === "poll_morph") stage.audio?.play("lock_in");
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#9bf8ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#09081f", "#181345", "#321d66"], tension, time);
    },
    renderLayer1({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 184, time, "#14c2e8", 18);
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 50, 210, "#14c2e8", 0.12);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 56, 194, W - 112, 12, { baseColor: "#222959", litColor: "#9bf8ff", radius: 3 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const counts = Array.isArray(modeState.choice_counts) && modeState.choice_counts.some((x) => x > 0)
        ? modeState.choice_counts
        : [14, 8, 2, 5];
      const total = Math.max(1, counts.reduce((a, b) => a + b, 0));

      for (let i = 0; i < 4; i += 1) {
        const pct = counts[i] / total;
        const bh = Math.max(10, pct * 136 + Math.sin(time * 3 + i) * 3);
        const bx = 94 + i * 82;
        const by = 194 - bh;
        traceRoundRect(ctx, bx, by, 46, bh, 4);
        ctx.fillStyle = hexAlpha(BAR_COLS[i], 0.45);
        ctx.fill();
        ctx.strokeStyle = BAR_COLS[i];
        ctx.lineWidth = 2;
        ctx.stroke();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(BAR_COLS[i], 0.4);
          glowCtx.fillRect(bx, by, 46, bh);
        }
      }

      // Glowing 10% Outlier Laser Threshold Line
      const threshY = 194 - 0.1 * 136 - 8;
      ctx.strokeStyle = "#fad02c";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(68, threshY);
      ctx.lineTo(412, threshY);
      ctx.stroke();
      ctx.setLineDash([]);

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
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090822", 0.24);
      addLight(240, 146, 130, "#14c2e8", 0.78, 0.05);
    }
  };
}

/* =========================================================================
   46. BLUFF & BOUNTY — Parchment Dossier & Wax Seals (PAPERCRAFT_SHADOWTHEATER)
   ========================================================================= */
function createBluffBountyMode() {
  return {
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    onEvent(ev, stage) {
      if (ev.type === "dossier_filed" || ev.type === "wax_seal_truth") {
        stage.audio?.play("paper_fold");
      } else if (ev.type === "bluff_steal") {
        stage.audio?.play("coin_cascade", { count: 4 });
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 5) vfx.spawnAmbientEmber(90 + Math.random() * 300, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1f1424", "#452436", "#8c4d3b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 20, 28, W - 40, 186, { baseColor: "#4a2c20", textureId: "oak_wood", radius: 6 });
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 250, "#faeed7", 0.18);
    },
    renderLayer4() {},
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      // 4 Cut-Paper Dossier Cards with Crimson Wax Seals
      for (let i = 0; i < 4; i += 1) {
        const cx = 86 + i * 102;
        const cy = 128 + Math.sin(time * 2.2 + i) * 3;
        drawCutPaperLayer(
          ctx,
          [[cx - 38, cy - 48], [cx + 38, cy - 48], [cx + 38, cy + 48], [cx - 38, cy + 48]],
          { fill: "#efe0c4", creaseSplit: false, elevation: 5, foilEdge: true }
        );
        // Crimson Wax Seal Stamp
        ctx.fillStyle = "#b82d38";
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e8b44c";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Inked Dossier Text Lines
        ctx.fillStyle = "#3b242c";
        ctx.fillRect(cx - 24, cy - 28, 48, 3);
        ctx.fillRect(cx - 24, cy - 18, 38, 3);
        ctx.fillRect(cx - 24, cy - 8, 42, 3);
      }

      const pool = Number(modeState.bounty_pool) || 150;
      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: Math.min(1, pool / 300),
        colorA: "#c94a38",
        colorB: "#e8b44c",
        label: "BLUFFER BOUNTY POT",
        valueText: `${pool} COINS`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a1020", 0.22);
      addLight(240, 128, 150, "#faeed7", 0.8, 0.04);
    }
  };
}

/* =========================================================================
   47. HOT POTATO CIRCUIT — Tethered Digital Fuse (NEON_HYPER_ARCADE)
   ========================================================================= */
function createHotPotatoMode() {
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEvent(ev, stage) {
      if (ev.type === "potato_passed") {
        stage.audio?.play("breaker_snap");
        stage.vfx.spawnLightning(140, 130, 340, 130, { color: "#fad02c", thickness: 2 });
      } else if (ev.type === "potato_overload") {
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(240, 134, "#f02e7e", 1.2, 200);
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 12) vfx.burstSparks(240, 134, 2, { color: "#fad02c", speed: 80, maxLife: 0.22 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#0a0820", "#1c1345", "#3d1a5e"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 26, 26, W - 52, 184, { baseColor: "#121538", textureId: "neon_circuit", textureAlpha: 0.45, radius: 8 });
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 40, 180, "#f02e7e", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx }) {
      // Glowing Circuit Ring Connecting Avatar Nodes
      ctx.strokeStyle = "#14c2e8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(240, 128, 134, 58, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const list = players.length
        ? players.slice(0, 6)
        : [{ login_id: "p1", display_name: "ALEX" }, { login_id: "p2", display_name: "MAYA" }, { login_id: "p3", display_name: "LIAM" }, { login_id: "p4", display_name: "ZOE" }];

      const holderIdx = Math.floor(time * 1.4) % list.length;
      let hx = 240;
      let hy = 128;

      list.forEach((p, idx) => {
        const a = (idx / list.length) * Math.PI * 2;
        const nx = 240 + Math.cos(a) * 134;
        const ny = 128 + Math.sin(a) * 58;
        if (idx === holderIdx) {
          hx = nx;
          hy = ny;
        }
        drawArticulatedAvatar(ctx, glowCtx, {
          x: nx,
          y: ny,
          scale: 1.28,
          color: idx === holderIdx ? "#f02e7e" : "#14c2e8",
          anim: time + idx,
          label: p.display_name || ""
        });
      });

      // Pulsing Digital Fuse Bomb on Active Node!
      const pulse = 1 + Math.sin(time * 18) * 0.16;
      ctx.fillStyle = "#fad02c";
      ctx.beginPath();
      ctx.arc(hx, hy - 18, 7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "#f02e7e";
        glowCtx.beginPath();
        glowCtx.arc(hx, hy - 18, 16 * pulse, 0, Math.PI * 2);
        glowCtx.fill();
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 242,
        w: 288,
        h: 13,
        ratio: clampNum(modeState.fuse_charge, 10, 100, 68) / 100,
        colorA: "#f02e7e",
        colorB: "#fad02c",
        label: "DIGITAL FUSE",
        valueText: `${modeState.passes || 0} PASSES`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#090720", 0.26);
      addLight(240, 128, 125, "#f02e7e", 0.82, 0.08);
    }
  };
}

/* =========================================================================
   48. BLIND AUCTION HOUSE — Velvet Hall & Mystery Crate (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createBlindAuctionMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "auction_bid") stage.audio?.play("gavel_slam");
      else if (ev.type === "auction_crate_open") {
        stage.audio?.play("prize_chute");
        stage.vfx.heavyImpact(240, 146, "#f7d47c", 1.1, 204);
        stage.vfx.burstConfetti(240, 130, 30);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#f7d47c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1f1024", "#3d1830", "#66263d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Pleated Crimson Velvet Auction Hall Drapes
      for (let i = 0; i < 12; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#631830" : "#82203d";
        ctx.fillRect(i * (W / 12), 18, W / 12 + 1, 174);
      }
    },
    renderLayer2({ ctx }) {
      // Mahogany Auctioneer Lectern on Right
      drawTexturedBevelPanel(ctx, 356, 142, 64, 58, { baseColor: "#5c3420", textureId: "oak_wood", radius: 4 });
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      const sway = Math.sin(time * 1.4) * 18;
      drawSmoothVolumetricCone(ctx, glowCtx, 180, 0, 240 + sway, H, 20, 115, "#fae69e", 0.22);
      drawSmoothVolumetricCone(ctx, glowCtx, 300, 0, 240 - sway, H, 20, 115, "#fae69e", 0.18);
    },
    renderLayer4({ ctx, time }) {
      // Swinging Wooden Auctioneer Gavel
      ctx.save();
      ctx.translate(388, 134);
      ctx.rotate(Math.sin(time * 5) * 0.35);
      drawTexturedBevelPanel(ctx, -12, -6, 24, 12, { baseColor: "#8c542c", textureId: "oak_wood", radius: 3, rivets: false });
      ctx.fillStyle = "#c99236";
      ctx.fillRect(-2, 6, 4, 18);
      ctx.restore();
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 16, 196, W - 32, H - 196, { baseColor: "#4a2c20", textureId: "oak_wood", radius: 4 });
      // Brass-Trimmed Velvet Display Pedestal
      drawTexturedBevelPanel(ctx, 186, 174, 108, 24, { baseColor: "#82203d", litColor: "#f7d47c", radius: 4 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const bob = Math.sin(time * 3) * 2;
      // Riveted Brass-Bound Mystery Crate on Velvet Pedestal
      drawTexturedBevelPanel(ctx, 202, 112 + bob, 76, 62, {
        baseColor: "#784828",
        litColor: "#f7d47c",
        textureId: "oak_wood",
        textureAlpha: 0.36,
        radius: 5,
        rivets: true
      });
      // Brass Diagonal Straps & Question Seal Plate
      drawTexturedBevelPanel(ctx, 224, 128 + bob, 32, 30, {
        baseColor: "#c99236",
        litColor: "#fdf6e2",
        textureId: "brushed_metal",
        radius: 4
      });

      const topBid = Number(modeState.top_bid) || 240;
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: Math.min(1, topBid / 400),
        colorA: "#c98a32",
        colorB: "#f7d47c",
        label: `MYSTERY CRATE T${modeState.crate_tier || 1}`,
        valueText: `HIGH BID: ${topBid}G`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#140b1c", 0.24);
      addLight(240, 142, 110, "#fae69e", 0.88, 0.04);
    }
  };
}

/* =========================================================================
   49. CROWD STOCK EXCHANGE — Candlestick Trading Floor (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createCrowdStockMode() {
  const TICKERS = [
    { key: "alpha", name: "ALPHA", col: "#ff6b8b" },
    { key: "beta", name: "BETA", col: "#5ec8f8" },
    { key: "gamma", name: "GAMMA", col: "#fad02c" },
    { key: "delta", name: "DELTA", col: "#5be0a6" }
  ];

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "stock_tick" || ev.type === "stock_trade") {
        stage.audio?.play("ticker_bell");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#9ef2ff" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#070b18", "#0e1a30", "#172b4a"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Illuminated Panoramic Trading Board Wall
      drawTexturedBevelPanel(ctx, 24, 24, W - 48, 162, { baseColor: "#0d1629", litColor: "#20a4c9", textureId: "noir_marble", radius: 5 });
    },
    renderLayer2({ ctx, W }) {
      // Financial Grid Lines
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
        // 4 Animated Candlestick Bars per Ticker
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
        if (!ctx.__isPreview && ctx.__hiDpiQueue) {
          ctx.__hiDpiQueue.push({
            kind: "callout",
            x: baseX + 26,
            y: 40,
            text: `${t.name} $${Math.round(val)}`,
            color: t.col,
            scale: 0.82,
            pill: true
          });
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
      setAmbient("#060a17", 0.3);
      addLight(240, 118, 150, "#9ef2ff", 0.76, 0.04);
    }
  };
}

export function createBatchBSocialRenderers() {
  return {
    double_agent: createDoubleAgentMode(),
    hivemind_outlier: createHivemindOutlierMode(),
    bluff_bounty: createBluffBountyMode(),
    hot_potato: createHotPotatoMode(),
    blind_auction: createBlindAuctionMode(),
    crowd_stock: createCrowdStockMode()
  };
}
