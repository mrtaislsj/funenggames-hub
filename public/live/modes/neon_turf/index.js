// Mode 38: Neon Turf — HD-2D 32-Bit City-Grid Territory Hex War
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelCrowdWave,
  drawPixelMountainRidge,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

export function createMode() {
  const TEAM_COLS = { A: "#d9264e", B: "#3c84f5", C: "#f7c631", D: "#1fb879" };
  const TEAM_SHADE = { A: "#9c1a3a", B: "#2a5cb0", C: "#c4961c", D: "#14865a" };
  const TEAM_LIT = { A: "#ff7a8a", B: "#8cc4ff", C: "#faf0a6", D: "#8cf0b6" };
  const DEFAULT_GRID = ["A", "A", "", "B", "A", "A", "B", "B", "", "C", "B", "", "C", "C", "", "D"];

  // Pre-computed paint splatter stamps per tile (integer offsets)
  const SPLATS = [];
  for (let i = 0; i < 16; i += 1) {
    const dots = [];
    for (let k = 0; k < 6; k += 1) {
      dots.push({
        x: 4 + ((i * 13 + k * 7) % 36),
        y: 4 + ((i * 5 + k * 11) % 12),
        s: 1 + ((i + k) % 3)
      });
    }
    SPLATS.push({ dots, dripX: 6 + ((i * 17) % 32) });
  }
  // Distant neon city windows
  const TOWERS = [];
  for (let i = 0; i < 20; i += 1) TOWERS.push({ x: i * 25 + ((i * 7) % 6), h: 18 + ((i * 19) % 30), w: 14 + (i % 3) * 3 });

  // Territory bursts spawned by events (capped)
  const MAX_BURSTS = 8;
  const bursts = [];

  const tilePos = (idx) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    return { tx: 132 + c * 54 + (r % 2) * 8, ty: 118 + r * 28 };
  };
  const readGrid = (modeState) => (Array.isArray(modeState.turf_grid) && modeState.turf_grid.length === 16
    ? modeState.turf_grid
    : DEFAULT_GRID);

  return {
    id: "neon_turf",
    name: "Neon Turf",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#d9264e",
    accent: "#3c84f5",

    onEvent(ev, stage) {
      if (ev.type === "turf_cluster_flipped") {
        stage?.audio?.play?.("turf_flip_cascade");
        stage?.vfx?.spawnCallout?.(240, 96, "SURROUND FLIP!", { color: TEAM_COLS[ev.team] || "#8cf2ff" });
      } else if (ev.type === "turf_nexus_charged") {
        stage?.audio?.play?.("nexus_charge");
      } else if (ev.type === "turf_border_fortified") {
        stage?.audio?.play?.("hex_claim_thud");
      }
      if (ev.type === "turf_hex_claimed") {
        stage?.audio?.play?.("tile_capture");
        stage?.vfx?.spawnShockwave?.(240, 148, { color: TEAM_COLS[ev.team] || "#8cf2ff", endSize: 64 });
        const rawIdx = Number(ev.hex_index ?? ev.index ?? ev.hex ?? ev.cell ?? ev.idx);
        let bx = 240;
        let by = 160;
        if (Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < 16) {
          const p = tilePos(Math.floor(rawIdx));
          bx = p.tx + 22;
          by = p.ty + 10;
        }
        if (bursts.length >= MAX_BURSTS) bursts.shift();
        bursts.push({ x: bx, y: by, col: TEAM_COLS[ev.team] || "#8cf2ff", lit: TEAM_LIT[ev.team] || "#e3f6fa", age: 0 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#8cf2ff" });
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        bursts[i].age += dt;
        if (bursts[i].age > 0.9) bursts.splice(i, 1);
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.cyber_vault.sky, tension);
      // Searchlight dither stripes sweeping the night clouds
      const sweep = Math.round(Math.sin(time * 0.5) * 120);
      ctx.fillStyle = "#2a3266";
      for (let y = 6; y < 70; y += 2) {
        const x = 240 + sweep + Math.round((70 - y) * 0.8);
        ctx.fillRect(x, y, 10, 1);
      }
    },
    renderLayer1({ ctx, W, time }) {
      // Far neon city behind the ridge
      for (let i = 0; i < TOWERS.length; i += 1) {
        const t = TOWERS[i];
        ctx.fillStyle = "#10132e";
        ctx.fillRect(t.x, 96 - t.h, t.w, t.h + 20);
        for (let y = 96 - t.h + 3; y < 106; y += 5) {
          for (let x = t.x + 2; x < t.x + t.w - 2; x += 4) {
            if (((x * 7 + y * 3 + i + Math.floor(time * 0.5)) % 9) < 2) {
              ctx.fillStyle = i % 2 ? "#3a5a9c" : "#8c3a6a";
              ctx.fillRect(x, y, 2, 2);
            }
          }
        }
      }
      drawPixelMountainRidge(ctx, W, 112, 34, 2.2, "#141838", "#273066", time * 0.8);
    },
    renderLayer2({ ctx, W, time }) {
      for (let x = 18; x < W; x += 42) {
        const bh = 22 + ((x * 13) % 36);
        fillTiledRect(ctx, "corrugated_hangar", x, 114 - bh, 24, bh, { topTrim: "#8cf2ff", borderInk: true });
        // Flickering neon sign bars on rooftops (no glyphs)
        const flick = (Math.floor(time * 7) + x) % 11 !== 0;
        if (flick && x % 84 === 18) {
          ctx.fillStyle = (x / 42) % 4 < 2 ? "#ff7a8a" : "#8cf2ff";
          ctx.fillRect(x + 2, 108 - bh, 20, 3);
          ctx.fillRect(x + 2, 104 - bh, 3, 4);
          ctx.fillRect(x + 19, 104 - bh, 3, 4);
        }
      }
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 120, 0, 160, H, 16, 68, "#ff7a8a", 0.11);
      drawBayerLightCone(ctx, 360, 0, 320, H, 16, 68, "#8cf2ff", 0.11);
      // Neon drizzle streaks (pixel rain)
      ctx.fillStyle = "#4a6aa8";
      for (let i = 0; i < 24; i += 1) {
        const rx = (i * 41 + Math.round(time * 30)) % 480;
        const ry = (i * 67 + Math.round(time * 160)) % 270;
        ctx.fillRect(rx, ry, 1, 4);
      }
    },
    renderLayer4({ ctx, W, time, isPreview }) {
      const bob = Math.round(Math.sin(time * 3) * 3);
      fillTiledRect(ctx, "riveted_steel", 42, 82 + bob, 18, 8, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 420, 82 - bob, 18, 8, { topTrim: "#8cf2ff", borderInk: true });
      // Drone searchlight bulbs under the hover pods
      ctx.fillStyle = (Math.floor(time * 4) % 2) ? "#ff7a8a" : "#ffb0b8";
      ctx.fillRect(50, 90 + bob, 2, 2);
      ctx.fillStyle = (Math.floor(time * 4) % 2) ? "#8cf2ff" : "#d0f8ff";
      ctx.fillRect(428, 90 - bob, 2, 2);
      // Sideline bleachers + crowd sprites waving team light-sticks
      fillTiledRect(ctx, "riveted_steel", 6, 160, 110, 6, { borderInk: true });
      fillTiledRect(ctx, "riveted_steel", W - 116, 160, 110, 6, { borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 6, 186, 110, 6, { borderInk: true });
      fillTiledRect(ctx, "riveted_steel", W - 116, 186, 110, 6, { borderInk: true });
      const wave = Math.floor(time * 0.4) % 2 === 0;
      drawPixelCrowdWave(ctx, 6, 158, 110, isPreview ? 6 : 12, time, wave, "#ff7a8a");
      drawPixelCrowdWave(ctx, W - 116, 158, 110, isPreview ? 6 : 12, time + 1.3, !wave, "#8cf2ff");
      if (!isPreview) {
        drawPixelCrowdWave(ctx, 6, 184, 110, 10, time + 0.6, wave, "#f7c631");
        drawPixelCrowdWave(ctx, W - 116, 184, 110, 10, time + 2.1, !wave, "#1fb879");
      }
    },
    renderLayer5({ ctx, W, H, modeState, time }) {
      const grid = readGrid(modeState);
      // Wet asphalt city plaza under the grid
      ctx.fillStyle = "#121530";
      ctx.fillRect(118, 112, 244, 122);
      ctx.fillStyle = "#0d0f24";
      for (let y = 114; y < 234; y += 4) {
        for (let x = 120 + (y & 4); x < 360; x += 12) ctx.fillRect(x, y, 1, 1);
      }
      ctx.fillStyle = "#1a1e40";
      ctx.fillRect(0, 234, W, H - 234);

      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const idx = r * 4 + c;
          const owner = grid[idx];
          const { tx, ty } = tilePos(idx);
          const col = TEAM_COLS[owner] || "#283254";
          ctx.fillStyle = "#100e22";
          ctx.fillRect(tx - 1, ty - 1, 46, 22);
          ctx.fillStyle = col;
          ctx.fillRect(tx, ty, 44, 20);
          ctx.fillStyle = owner ? "#fbf4e0" : "#4a5678";
          ctx.fillRect(tx + 2, ty + 1, 40, 2);
          if (owner) {
            // Animated paint splatter: dithered shade, blobs, slow drip
            const sp = SPLATS[idx];
            ctx.fillStyle = TEAM_SHADE[owner];
            for (let y = ty + 15; y < ty + 20; y += 2) {
              for (let x = tx + ((y & 2) ? 1 : 0); x < tx + 44; x += 2) ctx.fillRect(x, y, 1, 1);
            }
            ctx.fillStyle = TEAM_LIT[owner];
            const pulse = Math.floor(time * 2 + idx) % 3;
            for (let k = 0; k < sp.dots.length; k += 1) {
              const d = sp.dots[k];
              const s = d.s + (k === pulse ? 1 : 0);
              ctx.fillRect(tx + d.x, ty + d.y, s, s);
            }
            const drip = Math.floor((time * 4 + idx * 3) % 8);
            ctx.fillStyle = col;
            ctx.fillRect(tx + sp.dripX, ty + 20, 2, drip);
            if (drip > 5) ctx.fillRect(tx + sp.dripX - 1, ty + 20 + drip, 4, 1);
          } else {
            ctx.fillStyle = "#1e2644";
            for (let k = 4; k < 44; k += 8) ctx.fillRect(tx + k, ty + 10, 4, 1);
          }
          if (owner && (idx + Math.floor(time * 5)) % 4 === 0) {
            ctx.fillStyle = "#faf0a6";
            ctx.fillRect(tx + 19, ty + 8, 6, 4);
          }
        }
      }
    },
    renderLayer6({ ctx, modeState, time, drawScanlineReflection, isPreview }) {
      const grid = readGrid(modeState);
      if (!isPreview) {
        // Wet-paint plaza mirror: neon tiles and hover pods smeared below
        drawScanlineReflection(234, 34, 0.3, 1.0, (rCtx) => {
          for (let idx = 0; idx < 16; idx += 1) {
            const owner = grid[idx];
            const { tx } = tilePos(idx);
            const r = Math.floor(idx / 4);
            rCtx.fillStyle = TEAM_COLS[owner] || "#283254";
            rCtx.fillRect(tx, 200 + r * 8, 44, 7);
          }
          rCtx.fillStyle = "#8cf2ff";
          rCtx.fillRect(140, 226, 200, 8);
        });
      } else {
        drawScanlineReflection(230, 14, 0.22, 1.0, (rCtx) => {
          rCtx.fillStyle = "#8cf2ff";
          rCtx.fillRect(140, 208, 200, 14);
        });
      }
      // Paint puddles glistening on the asphalt (team colored)
      const owners = ["A", "B", "C", "D"];
      for (let i = 0; i < 4; i += 1) {
        const px = 34 + i * 128 + (i > 1 ? 20 : 0);
        const py = 244 + (i % 2) * 6;
        drawDitheredShadow(ctx, px, py, 10, 2, TEAM_SHADE[owners[i]]);
        ctx.fillStyle = TEAM_LIT[owners[i]];
        if ((Math.floor(time * 3) + i) % 4 !== 0) ctx.fillRect(px - 3, py - 1, 3, 1);
      }
      // Contact shadows under the board edge and bleachers
      drawDitheredShadow(ctx, 244, 236, 116, 2, "#08091a");
      drawDitheredShadow(ctx, 61, 194, 52, 2, "#08091a");
      drawDitheredShadow(ctx, 419, 194, 52, 2, "#08091a");
    },
    renderLayer7({ ctx, glowCtx, modeState, stage }) {
      const grid = Array.isArray(modeState.turf_grid) ? modeState.turf_grid : [];
      const aCnt = grid.filter((x) => x === "A").length || 5;
      const bCnt = grid.filter((x) => x === "B").length || 4;
      // Territory bursts: expanding pixel square rings + splatter flecks
      const calm = 1 - (Number(stage?.revealCalm) || 0);
      for (const b of bursts) {
        const t = b.age / 0.9;
        const rad = Math.round(6 + t * 30);
        const x = Math.round(b.x);
        const y = Math.round(b.y);
        if (calm > 0.05) {
          ctx.globalAlpha = (1 - t) * calm;
          ctx.fillStyle = b.col;
          ctx.fillRect(x - rad, y - Math.round(rad * 0.5), rad * 2, 2);
          ctx.fillRect(x - rad, y + Math.round(rad * 0.5) - 2, rad * 2, 2);
          ctx.fillRect(x - rad, y - Math.round(rad * 0.5), 2, rad);
          ctx.fillRect(x + rad - 2, y - Math.round(rad * 0.5), 2, rad);
          ctx.fillStyle = b.lit;
          for (let k = 0; k < 8; k += 1) {
            const a = k * 0.785;
            const d = Math.round(rad * 0.8);
            ctx.fillRect(x + Math.round(Math.cos(a) * d), y + Math.round(Math.sin(a) * d * 0.5), 2, 2);
          }
          ctx.globalAlpha = 1;
          if (glowCtx) {
            glowCtx.globalAlpha = (1 - t) * 0.5 * calm;
            glowCtx.fillStyle = b.col;
            glowCtx.fillRect(x - rad, y - Math.round(rad * 0.5), rad * 2, rad);
            glowCtx.globalAlpha = 1;
          }
        }
      }
      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 244,
        w: 312,
        h: 13,
        ratio: aCnt / Math.max(1, aCnt + bCnt),
        colorA: "#d9264e",
        colorB: "#3c84f5",
        label: `CRIMSON ${aCnt} HEX`,
        valueText: `CYAN ${bCnt} HEX`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
      // Foreground paint cans tipped over at the corners, still oozing
      const ooze = Math.floor(time * 2) % 3;
      for (const [cx, col] of [[16, "#d9264e"], [W - 22, "#3c84f5"]]) {
        ctx.fillStyle = "#100e22";
        ctx.fillRect(cx - 1, H - 15, 14, 12);
        ctx.fillStyle = "#6d7da6";
        ctx.fillRect(cx, H - 14, 12, 10);
        ctx.fillStyle = col;
        ctx.fillRect(cx, H - 11, 12, 3);
        ctx.fillRect(cx + 12, H - 5, 4 + ooze, 2);
        ctx.fillStyle = "#c9cfe0";
        ctx.fillRect(cx + 1, H - 14, 2, 10);
      }
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0d1026", 0.24);
      addLight(240, 168, 120, "#8cf2ff", 0.72, 0.05);
      addLight(60, 170, 50, "#ff7a8a", 0.3, 0.08);
      addLight(420, 170, 50, "#8cf2ff", 0.3, 0.08);
      for (const b of bursts) addLight(b.x, b.y, 40, b.col, 0.5 * (1 - b.age / 0.9), 0.1);
    }
  };
}
