// Mode 43: Pixel Mosaic — HD-2D 32-Bit Wooden Studio Easel & Mystery Crest Unveiling
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelBanner,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  const ART = [
    "22444422",
    "24555542",
    "45155154",
    "45533554",
    "24533542",
    "22455422",
    "11244211",
    "11122111"
  ];
  const PAL = { "1": "#1f4bc4", "2": "#d9264e", "3": "#8cf2ff", "4": "#f78e2c", "5": "#faf0a6" };
  const PAL_SHADE = { "1": "#163a99", "2": "#a81c3d", "3": "#5cc4d6", "4": "#c46a1c", "5": "#d9c97a" };
  // Pre-computed mini paintings on the gallery walls (4x4 swatches)
  const MINI = [
    { x: 40, y: 52, cols: ["#3c84f5", "#8cf2ff", "#faf0a6", "#1f4bc4"] },
    { x: 92, y: 68, cols: ["#1fb879", "#8cf0b6", "#246b4b", "#faf0a6"] },
    { x: 358, y: 68, cols: ["#f78e2c", "#d9264e", "#faf0a6", "#9e5527"] },
    { x: 410, y: 52, cols: ["#9c5ec9", "#f2a0c8", "#3c84f5", "#faf0a6"] }
  ];
  const BOT_COLS = ["#d9264e", "#3c84f5", "#f7c631"];

  const botPos = (i, time) => {
    const lane = i === 0 ? 70 : i === 1 ? 410 : 128;
    const range = i === 2 ? 14 : 22;
    return {
      x: Math.round(lane + Math.sin(time * 0.7 + i * 2.3) * range),
      y: Math.round(194 - Math.abs(Math.sin(time * 3 + i)) * 2)
    };
  };

  const drawBot = (ctx, b, i, time) => {
    const col = BOT_COLS[i];
    const x = b.x;
    const y = b.y;
    // Treads
    ctx.fillStyle = "#151329";
    ctx.fillRect(x - 8, y + 6, 16, 6);
    ctx.fillStyle = "#4a5678";
    const tread = Math.floor(time * 10) % 3;
    for (let k = tread; k < 14; k += 3) ctx.fillRect(x - 7 + k, y + 8, 1, 2);
    // Body
    ctx.fillStyle = "#151329";
    ctx.fillRect(x - 7, y - 10, 14, 17);
    ctx.fillStyle = "#c9cfe0";
    ctx.fillRect(x - 6, y - 9, 12, 15);
    ctx.fillStyle = "#8a94b8";
    ctx.fillRect(x + 3, y - 9, 3, 15);
    ctx.fillStyle = col;
    ctx.fillRect(x - 6, y - 2, 12, 3);
    // Head visor with blinking eye
    ctx.fillStyle = "#151329";
    ctx.fillRect(x - 5, y - 17, 10, 8);
    ctx.fillStyle = "#232642";
    ctx.fillRect(x - 4, y - 16, 8, 6);
    ctx.fillStyle = (Math.floor(time * 2 + i) % 6) === 0 ? "#232642" : "#8cf2ff";
    ctx.fillRect(x - 2, y - 14, 4, 2);
    ctx.fillStyle = "#6d7da6";
    ctx.fillRect(x, y - 21, 1, 4);
    ctx.fillStyle = col;
    ctx.fillRect(x - 1, y - 22, 3, 2);
    // Brush arm dabbing
    const dab = Math.round(Math.sin(time * 6 + i * 1.7) * 3);
    const dir = i === 1 ? -1 : 1;
    ctx.fillStyle = "#6d7da6";
    ctx.fillRect(x + dir * 7 - (dir < 0 ? 6 : 0), y - 6, 6, 2);
    ctx.fillStyle = "#9e5527";
    ctx.fillRect(x + dir * 12 - (dir < 0 ? 1 : 0), y - 12 + dab, 2, 8);
    ctx.fillStyle = col;
    ctx.fillRect(x + dir * 12 - (dir < 0 ? 1 : 0), y - 14 + dab, 2, 3);
  };

  return {
    id: "pixel_mosaic",
    name: "Pixel Mosaic",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#3c84f5",
    accent: "#f7c631",

    onEvent(ev, stage) {
      if (ev.type === "mosaic_tile_pop" || ev.type === "mosaic_swatch_stamped") {
        stage?.audio?.play?.(ev.type === "mosaic_swatch_stamped" ? "brush_dab" : "palette_click");
        stage?.vfx?.burstConfetti?.(240, 126, 12);
        if ((Number(ev.mosaic_revealed) || 0) >= 0.5) stage?.audio?.play?.("sparkle_reveal");
      } else if (ev.type === "mosaic_outline_sketched") {
        stage?.audio?.play?.("correct_chime");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf0a6" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.alchemist.sky, tension);
      // Gallery skylight lattice across the ceiling
      ctx.fillStyle = "#151329";
      ctx.fillRect(0, 0, W, 22);
      for (let i = 0; i < 8; i += 1) {
        const sx = 14 + i * 58;
        ctx.fillStyle = "#3a4a7a";
        ctx.fillRect(sx, 4, 44, 14);
        ctx.fillStyle = "#6f86c4";
        ctx.fillRect(sx + 1, 5, 42, 5);
        ctx.fillStyle = "#151329";
        ctx.fillRect(sx + 21, 4, 2, 14);
        ctx.fillRect(sx, 10, 44, 1);
        // Drifting cloud pixels seen through the glass
        const cx = sx + ((Math.round(time * 4) + i * 13) % 40);
        ctx.fillStyle = "#c9d6f0";
        ctx.fillRect(cx, 13, 4, 2);
      }
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 18, 24, W - 36, 184, { borderInk: true });
      // Wainscot rail and lower panelling
      ctx.fillStyle = "#c9953a";
      ctx.fillRect(18, 150, W - 36, 2);
      ctx.fillStyle = "#2a1a14";
      for (let x = 30; x < W - 30; x += 40) ctx.fillRect(x, 158, 30, 40);
      ctx.fillStyle = "#4a2e20";
      for (let x = 30; x < W - 30; x += 40) ctx.fillRect(x, 158, 30, 1);
      // Framed mini paintings
      for (const m of MINI) {
        ctx.fillStyle = "#151329";
        ctx.fillRect(m.x - 3, m.y - 3, 38, 38);
        ctx.fillStyle = "#c9953a";
        ctx.fillRect(m.x - 2, m.y - 2, 36, 36);
        ctx.fillStyle = "#f7c631";
        ctx.fillRect(m.x - 2, m.y - 2, 36, 1);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = m.cols[(r * 3 + c * 5 + (r ^ c)) % 4];
            ctx.fillRect(m.x + c * 8, m.y + r * 8, 8, 8);
          }
        }
      }
    },
    renderLayer2({ ctx }) {
      // Easel legs behind the board
      ctx.fillStyle = "#4a2a18";
      ctx.fillRect(166, 190, 5, 18);
      ctx.fillRect(309, 190, 5, 18);
      ctx.fillStyle = "#6b3e22";
      ctx.fillRect(238, 14, 5, 14);
      fillTiledRect(ctx, "wood_grain", 160, 26, 160, 174, { topTrim: "#f7c631", borderInk: true });
      // Canvas frame inset + easel tray
      ctx.fillStyle = "#151329";
      ctx.fillRect(170, 38, 140, 140);
      ctx.fillStyle = "#e6dcc6";
      ctx.fillRect(172, 40, 136, 136);
      fillTiledRect(ctx, "dark_timber", 162, 182, 156, 6, { topTrim: "#c9953a", borderInk: true });
      // Paint palette and brush jar on the tray
      ctx.fillStyle = "#e0c08a";
      ctx.fillRect(176, 177, 24, 5);
      const dots = ["#d9264e", "#3c84f5", "#f7c631", "#1fb879"];
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = dots[i];
        ctx.fillRect(178 + i * 5, 178, 3, 2);
      }
      ctx.fillStyle = "#8cb8c8";
      ctx.fillRect(288, 172, 10, 10);
      ctx.fillStyle = "#9e5527";
      ctx.fillRect(290, 162, 1, 10);
      ctx.fillRect(294, 164, 1, 8);
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 240, 0, 240, H, 32, 150, "#faf0a6", 0.14);
      drawBayerLightCone(ctx, 72, 18, 60, 150, 8, 40, "#fbe9b4", 0.08);
      drawBayerLightCone(ctx, 408, 18, 420, 150, 8, 40, "#fbe9b4", 0.08);
      // Dust specks sparkling inside the main cone
      ctx.fillStyle = "#fdf6e2";
      for (let i = 0; i < 10; i += 1) {
        const dx = Math.round(200 + ((i * 37) % 80) + Math.sin(time * 0.8 + i) * 8);
        const dy = Math.round((time * (6 + (i % 3) * 2) + i * 29) % 200);
        if ((i + Math.floor(time * 3)) % 3 !== 0) ctx.fillRect(dx, dy, 1, 1);
      }
    },
    renderLayer4({ ctx, time, isPreview }) {
      // Gallery banners swaying from the ceiling
      drawPixelBanner(ctx, 120, 26, 16, 36, "#3c84f5", "#f7c631", time);
      drawPixelBanner(ctx, 344, 26, 16, 36, "#d9264e", "#f7c631", time + 0.7);
      if (!isPreview) {
        drawPixelBanner(ctx, 28, 26, 10, 22, "#1fb879", "#faf0a6", time + 1.3);
        drawPixelBanner(ctx, 442, 26, 10, 22, "#9c5ec9", "#faf0a6", time + 2.1);
      }
      // Painter bots trundling and dabbing at the side canvases
      for (let i = 0; i < 3; i += 1) {
        if (isPreview && i === 2) continue;
        drawBot(ctx, botPos(i, time), i, time);
      }
      // Fresh paint drips sliding down the mini paintings
      for (let i = 0; i < MINI.length; i += 1) {
        const m = MINI[i];
        const d = Math.round(((time * 5 + i * 7) % 18));
        ctx.fillStyle = BOT_COLS[i % 3];
        ctx.fillRect(m.x + 6 + i * 5, m.y + 32, 1, d);
        ctx.fillRect(m.x + 5 + i * 5, m.y + 32 + d, 3, 2);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "marble_tile", 0, 206, W, H - 206, { topTrim: "#fbf4e0", borderInk: true });
      // Velvet stanchion posts guarding the easel
      for (const px of [140, 340]) {
        ctx.fillStyle = "#151329";
        ctx.fillRect(px - 2, 186, 5, 22);
        ctx.fillStyle = "#c9953a";
        ctx.fillRect(px - 1, 187, 3, 20);
        ctx.fillStyle = "#f7c631";
        ctx.fillRect(px - 2, 184, 5, 3);
        ctx.fillRect(px - 4, 206, 9, 2);
      }
      const sag = Math.round(Math.sin(time * 1.1));
      ctx.fillStyle = "#a81c3d";
      for (let x = 143; x < 338; x += 1) {
        const t = (x - 143) / 195;
        const y = Math.round(190 + 8 * 4 * t * (1 - t) + sag);
        ctx.fillRect(x, y, 1, 2);
      }
    },
    renderLayer6({ ctx, modeState, time, drawScanlineReflection, isPreview }) {
      const rev = clampNum(modeState.mosaic_revealed, 0, 1, 0.65);
      const revealedTiles = Math.round(rev * 64);
      // Polished marble mirror: easel, bottom mosaic rows and the bots
      if (!isPreview) {
        drawScanlineReflection(208, 44, 0.3, 1, (rCtx) => {
          rCtx.fillStyle = "#8a5a32";
          rCtx.fillRect(160, 160, 160, 48);
          for (let r = 5; r < 8; r += 1) {
            for (let c = 0; c < 8; c += 1) {
              const idx = ((r * 8 + c) * 19) % 64;
              rCtx.fillStyle = idx < revealedTiles ? (PAL[ART[r][c]] || "#3c84f5") : "#2c3060";
              rCtx.fillRect(176 + c * 16, 120 + r * 10, 15, 9);
            }
          }
          for (let i = 0; i < 2; i += 1) {
            const b = botPos(i, time);
            rCtx.fillStyle = "#c9cfe0";
            rCtx.fillRect(b.x - 6, 190, 12, 18);
            rCtx.fillStyle = BOT_COLS[i];
            rCtx.fillRect(b.x - 6, 196, 12, 3);
          }
        });
      }
      // Specular sheen sweeping across the floor
      ctx.fillStyle = "#fdf6e2";
      const sx = Math.round((time * 36) % 520) - 20;
      for (let k = 0; k < 6; k += 1) ctx.fillRect(sx + k * 2, 214 + k, 6, 1);
      // Contact shadows under easel legs, stanchions, bots
      drawDitheredShadow(ctx, 168, 208, 7, 1, "#100d24");
      drawDitheredShadow(ctx, 311, 208, 7, 1, "#100d24");
      drawDitheredShadow(ctx, 140, 208, 5, 1, "#100d24");
      drawDitheredShadow(ctx, 340, 208, 5, 1, "#100d24");
      for (let i = 0; i < 3; i += 1) {
        if (isPreview && i === 2) continue;
        const b = botPos(i, time);
        drawDitheredShadow(ctx, b.x, 207, 10, 2, "#100d24");
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const rev = clampNum(modeState.mosaic_revealed, 0, 1, 0.65);
      const revealedTiles = Math.round(rev * 64);
      const shine = Math.floor(time * 6) % 24;

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const idx = ((r * 8 + c) * 19) % 64;
          const x = 176 + c * 16;
          const y = 44 + r * 16;
          if (idx < revealedTiles) {
            const key = ART[r][c];
            ctx.fillStyle = PAL[key] || "#3c84f5";
            ctx.fillRect(x, y, 15, 15);
            // Bevelled glaze: shade bottom-right, ivory top-left glint
            ctx.fillStyle = PAL_SHADE[key] || "#1f4bc4";
            ctx.fillRect(x, y + 13, 15, 2);
            ctx.fillRect(x + 13, y, 2, 13);
            ctx.fillStyle = "#fdf6e2";
            ctx.fillRect(x + 1, y + 1, 4, 1);
            ctx.fillRect(x + 1, y + 2, 1, 2);
            if ((r + c) === shine) ctx.fillRect(x + 4, y + 4, 7, 7);
          } else {
            ctx.fillStyle = (r + c + Math.floor(time * 3)) % 2 === 0 ? "#282c54" : "#3a4073";
            ctx.fillRect(x, y, 15, 15);
            ctx.fillStyle = "#1e2142";
            for (let k = 1; k < 15; k += 2) ctx.fillRect(x + k, y + (k % 4), 1, 1);
            ctx.fillStyle = "#8cf2ff";
            ctx.fillRect(x + 6, y + 6, 3, 3);
          }
        }
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: rev,
        colorA: "#3c84f5",
        colorB: "#faf0a6",
        label: "MYSTERY MOSAIC",
        valueText: `${Math.round(rev * 100)}% UNVEILED`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
      // Foreground potted palm silhouettes in the gallery corners
      const sw = Math.round(Math.sin(time * 1.2) * 2);
      for (const [px, dir] of [[10, 1], [W - 10, -1]]) {
        ctx.fillStyle = "#2a1a14";
        ctx.fillRect(px - 8, H - 18, 16, 18);
        ctx.fillStyle = "#4a2e20";
        ctx.fillRect(px - 8, H - 18, 16, 2);
        ctx.fillStyle = "#123a2a";
        for (let k = 0; k < 4; k += 1) {
          const lx = px + dir * k * 5 + sw;
          ctx.fillRect(lx - 1, H - 30 - k * 6, 3, 14);
          ctx.fillRect(dir > 0 ? lx + 2 : lx - 7, H - 32 - k * 6, 6, 2);
        }
      }
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#141026", 0.18);
      addLight(240, 112, 110, "#faf0a6", 0.78, 0.04);
      addLight(72, 70, 40, "#fbe9b4", 0.35, 0.03);
      addLight(408, 70, 40, "#fbe9b4", 0.35, 0.03);
      for (let i = 0; i < 2; i += 1) {
        const b = botPos(i, time);
        addLight(b.x, b.y - 14, 18, "#8cf2ff", 0.3, 0.1);
      }
    }
  };
}
