// Mode 33: Ant Colony Picnic Heist — HD-2D 32-Bit Macro Grass & Checkered Blanket
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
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
  // Pre-computed static geometry (no per-frame allocation)
  const FAR_STEMS = [];
  for (let i = 0; i < 14; i += 1) {
    FAR_STEMS.push({ x: 6 + i * 35 + ((i * 17) % 11), h: 40 + ((i * 29) % 34), puff: i % 3 === 0 });
  }
  const DEWDROPS = [
    { x: 36, y: 206, r: 3 }, { x: 98, y: 230, r: 2 }, { x: 152, y: 214, r: 4 },
    { x: 214, y: 236, r: 2 }, { x: 268, y: 210, r: 3 }, { x: 330, y: 228, r: 3 },
    { x: 446, y: 214, r: 4 }, { x: 410, y: 238, r: 2 }
  ];
  const LEAF_BLOTCHES = [
    { x: 40, w: 30, h: 6, s: 0.6 }, { x: 150, w: 42, h: 7, s: 0.9 }, { x: 250, w: 26, h: 5, s: 1.2 },
    { x: 330, w: 38, h: 6, s: 0.7 }, { x: 430, w: 30, h: 6, s: 1.0 }
  ];
  const BUTTERFLIES = [
    { ox: 60, oy: 60, sp: 0.45, col: "#f78e2c", trim: "#faf0a6" },
    { ox: 300, oy: 44, sp: 0.32, col: "#8cf0b6", trim: "#246b4b" },
    { ox: 180, oy: 92, sp: 0.55, col: "#f2a0c8", trim: "#fbf4e0" }
  ];

  const progressX = (modeState) => {
    const prog = clampNum(modeState.food_progress, 0, 100, 62);
    return Math.round(124 + (prog / 100) * 246);
  };

  const pixelDisc = (ctx, cx, cy, r, col) => {
    ctx.fillStyle = col;
    for (let dy = -r; dy <= r; dy += 1) {
      const span = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  };

  return {
    id: "ant_picnic",
    name: "Ant Colony Picnic Heist",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#d9264e",
    accent: "#8cf0b6",

    onEvent(ev, stage) {
      if (ev.type === "ant_march" || ev.type === "ant_trail_heave") {
        stage?.audio?.play?.(ev.type === "ant_trail_heave" ? "march_thump" : "ant_marimba");
      } else if (ev.type === "leaf_dew_brushed") {
        stage?.audio?.play?.("leaf_rustle");
      } else if (ev.type === "picnic_slice_stored") {
        stage?.audio?.play?.("crumb_pop");
        stage?.audio?.play?.("victory_climax");
        stage?.vfx?.burstConfetti?.(398, 178, 22);
        stage?.vfx?.spawnCallout?.(398, 140, `SLICE #${ev.slices_hauled}!`, { color: "#faf0a6" });
      } else if (ev.type === "ant_crumb_scatter") {
        stage?.audio?.play?.("sneaker_thump");
        stage?.vfx?.addTrauma?.(0.32);
        stage?.vfx?.burstDebris?.(220, 174, 12, { color: "#fae3b4", groundY: 196 });
      }
    },

    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf0a6" });
    },

    renderLayer0({ ctx, W, H, tension, time }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.sky_sanctuary.sky, tension);
      // Hazy macro sun, dithered halo rings
      const sx = 404;
      const sy = 34;
      for (let ring = 0; ring < 3; ring += 1) {
        const r = 26 - ring * 6;
        ctx.fillStyle = ring === 0 ? "#fbe9b4" : ring === 1 ? "#fbefc4" : "#fdf6e2";
        for (let dy = -r; dy <= r; dy += 1) {
          const span = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
          if (ring === 0 && (dy & 1)) continue;
          ctx.fillRect(sx - span, sy + dy, span * 2 + 1, 1);
        }
      }
      // Drifting pollen haze bands
      const drift = Math.round(time * 6) % 64;
      ctx.fillStyle = "#e9f5d6";
      for (let x = -64 + drift; x < W; x += 64) {
        for (let k = 0; k < 24; k += 2) ctx.fillRect(x + k, 62 + (k % 4), 1, 1);
      }
    },
    renderLayer1({ ctx, W, time }) {
      // Far dandelion stems and seed puffs (atmospheric blue-green)
      for (const s of FAR_STEMS) {
        const sw = Math.round(Math.sin(time * 1.2 + s.x) * 1.5);
        ctx.fillStyle = "#7fb59a";
        ctx.fillRect(s.x + sw, 176 - s.h, 2, s.h);
        if (s.puff) {
          ctx.fillStyle = "#e3f2e6";
          ctx.fillRect(s.x + sw - 4, 176 - s.h - 6, 10, 6);
          ctx.fillStyle = "#b9d9c6";
          ctx.fillRect(s.x + sw - 3, 176 - s.h - 1, 8, 2);
        }
      }
      const sway = Math.round(Math.sin(time * 1.8) * 3);
      for (let x = 10; x < W; x += 26) {
        const gh = 84 + ((x * 13) % 58);
        ctx.fillStyle = (x / 26) % 2 === 0 ? "#246b4b" : "#369663";
        ctx.fillRect(x + sway, 176 - gh, 9, gh);
        ctx.fillStyle = "#8cf0b6";
        ctx.fillRect(x + sway, 176 - gh, 2, gh);
        // Pointed blade tip + midrib dither
        ctx.fillStyle = "#1a5038";
        ctx.fillRect(x + sway + 3, 176 - gh - 3, 3, 3);
        for (let y = 176 - gh + 4; y < 176; y += 6) ctx.fillRect(x + sway + 6, y, 1, 2);
      }
    },
    renderLayer2({ ctx }) {
      fillTiledRect(ctx, "wood_grain", 26, 108, 86, 68, { topTrim: "#fae3b4", borderInk: true });
      // Wicker picnic basket with arched handle
      const bx = 268;
      const by = 128;
      ctx.fillStyle = "#4a2a18";
      ctx.fillRect(bx + 6, by - 22, 4, 22);
      ctx.fillRect(bx + 62, by - 22, 4, 22);
      ctx.fillRect(bx + 6, by - 26, 60, 4);
      ctx.fillStyle = "#151329";
      ctx.fillRect(bx - 1, by - 1, 74, 50);
      ctx.fillStyle = "#b9773c";
      ctx.fillRect(bx, by, 72, 48);
      ctx.fillStyle = "#8a4f26";
      for (let y = by + 2; y < by + 48; y += 6) {
        const off = ((y - by) / 6) % 2 === 0 ? 0 : 3;
        for (let x = bx + off; x < bx + 72; x += 6) ctx.fillRect(x, y, 3, 3);
      }
      ctx.fillStyle = "#e6b37a";
      ctx.fillRect(bx, by, 72, 2);
      // Gingham napkin peeking out
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#d9264e" : "#fbf4e0";
        ctx.fillRect(bx + 14 + i * 6, by - 6, 6, 6);
      }
      // Lemonade jar on the crate
      ctx.fillStyle = "#151329";
      ctx.fillRect(56, 82, 26, 27);
      ctx.fillStyle = "#f7e27a";
      ctx.fillRect(57, 90, 24, 18);
      ctx.fillStyle = "#c9e8e4";
      ctx.fillRect(57, 83, 24, 7);
      ctx.fillStyle = "#fdf6e2";
      ctx.fillRect(59, 85, 2, 20);
      ctx.fillStyle = "#d9b44a";
      ctx.fillRect(55, 80, 28, 3);
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 180, 0, 230, H, 36, 140, "#faf0a6", 0.14);
      drawBayerLightCone(ctx, 404, 30, 330, H, 14, 70, "#fbe9b4", 0.08);
      // Sun flecks filtering through leaf gaps (dithered 2x2 dots)
      ctx.fillStyle = "#fdf6e2";
      for (let i = 0; i < 12; i += 1) {
        const fx = Math.round(170 + ((i * 47) % 140) + Math.sin(time * 0.9 + i) * 6);
        const fy = Math.round(((time * (10 + (i % 4) * 3) + i * 23) % 170));
        if ((i + Math.floor(time * 4)) % 3 !== 0) ctx.fillRect(fx, fy, 2, 2);
      }
    },
    renderLayer4({ ctx, modeState, time, isPreview }) {
      const danger = clampNum(modeState.shadow_close, 0, 100, 25);
      const sx = Math.round(210 + Math.sin(time * 1.7) * 70);
      const sw = 44 + Math.round(danger * 0.55);
      ctx.fillStyle = "rgba(13, 11, 28, 0.34)";
      ctx.fillRect(sx - Math.round(sw * 0.5), 186, sw, 10);
      // Butterflies flitting between grass blades
      for (const b of BUTTERFLIES) {
        const bx = Math.round(b.ox + ((time * 22 * b.sp) % 520) - 20) % 500;
        const by = Math.round(b.oy + Math.sin(time * 2.4 + b.ox) * 10);
        const flap = Math.floor(time * 12 + b.ox) % 2;
        ctx.fillStyle = "#2b1620";
        ctx.fillRect(bx, by - 2, 1, 6);
        ctx.fillStyle = b.col;
        if (flap) {
          ctx.fillRect(bx - 5, by - 3, 5, 4);
          ctx.fillRect(bx + 1, by - 3, 5, 4);
          ctx.fillRect(bx - 4, by + 1, 4, 3);
          ctx.fillRect(bx + 1, by + 1, 4, 3);
          ctx.fillStyle = b.trim;
          ctx.fillRect(bx - 4, by - 2, 1, 1);
          ctx.fillRect(bx + 4, by - 2, 1, 1);
        } else {
          ctx.fillRect(bx - 2, by - 5, 2, 6);
          ctx.fillRect(bx + 1, by - 5, 2, 6);
        }
      }
      // Ladybug climbing a grass blade
      const ly = Math.round(150 - ((time * 6) % 60));
      ctx.fillStyle = "#151329";
      ctx.fillRect(140, ly - 1, 6, 6);
      ctx.fillStyle = "#d9264e";
      ctx.fillRect(141, ly, 4, 4);
      ctx.fillStyle = "#151329";
      ctx.fillRect(143, ly, 1, 4);
      ctx.fillRect(141, ly + 1, 1, 1);
      // Scout ants trekking along the crate top, crumbs aloft
      if (!isPreview) {
        const step = Math.floor(time * 10) % 2;
        for (let i = 0; i < 4; i += 1) {
          const ax = 28 + Math.round((time * 9 + i * 22) % 82);
          ctx.fillStyle = "#2b1620";
          ctx.fillRect(ax, 104, 2, 2);
          ctx.fillRect(ax + 2, 103, 2, 2);
          ctx.fillRect(ax + 4, 102, 2, 2);
          ctx.fillStyle = "#120f24";
          ctx.fillRect(ax + 1 + step, 106, 1, 2);
          ctx.fillStyle = "#fae3b4";
          ctx.fillRect(ax + 2, 100, 3, 2);
        }
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      for (let y = 176; y < H; y += 16) {
        for (let x = 0; x < W; x += 16) {
          const even = (x / 16 + y / 16) % 2 === 0;
          ctx.fillStyle = even ? "#d9264e" : "#fbf4e0";
          ctx.fillRect(x, y, 16, 16);
          // Cotton weave dither: stitch dots along tile seams
          ctx.fillStyle = even ? "#b51d40" : "#ead9bd";
          for (let k = 3; k < 16; k += 8) {
            ctx.fillRect(x + k, y + 15, 2, 1);
            ctx.fillRect(x + 15, y + k, 1, 2);
          }
        }
      }
      // Blanket rumple crease (darker dithered band)
      const crease = Math.round(Math.sin(time * 0.4) * 2);
      ctx.fillStyle = "rgba(43, 22, 32, 0.22)";
      for (let x = 0; x < W; x += 2) {
        const cy = 220 + crease + Math.round(Math.sin(x * 0.05) * 3);
        ctx.fillRect(x, cy, 2, 2);
      }
      // Anthill mound with tunnel entrance
      fillTiledRect(ctx, "sandy_dune", 374, 166, 66, 26, { topTrim: "#c77d46", borderInk: true });
      ctx.fillStyle = "#a8643a";
      ctx.fillRect(384, 160, 46, 6);
      ctx.fillRect(394, 156, 26, 4);
      ctx.fillStyle = "#151329";
      ctx.fillRect(394, 174, 26, 18);
      ctx.fillStyle = "#2b1620";
      ctx.fillRect(398, 178, 18, 14);
    },
    renderLayer6({ ctx, modeState, time, drawScanlineReflection, isPreview }) {
      // Spilled lemonade puddle reflecting grass blades and the sky
      ctx.save();
      ctx.beginPath();
      ctx.rect(30, 198, 120, 14);
      ctx.rect(40, 212, 100, 6);
      ctx.clip();
      ctx.fillStyle = "rgba(247, 226, 122, 0.55)";
      ctx.fillRect(30, 198, 120, 20);
      if (!isPreview) {
        drawScanlineReflection(198, 20, 0.5, 1, (rCtx) => {
          rCtx.fillStyle = "#cfe9f2";
          rCtx.fillRect(30, 170, 120, 28);
          for (let x = 36; x < 150; x += 26) {
            rCtx.fillStyle = "#369663";
            rCtx.fillRect(x, 180, 7, 18);
            rCtx.fillStyle = "#8cf0b6";
            rCtx.fillRect(x, 180, 2, 18);
          }
        });
      }
      ctx.fillStyle = "#fdf6e2";
      ctx.fillRect(Math.round(44 + Math.sin(time * 2) * 3), 202, 14, 1);
      ctx.restore();

      // Dappled leaf shadows drifting across the blanket (checker-dithered)
      ctx.fillStyle = "#3a1a26";
      for (const lb of LEAF_BLOTCHES) {
        const lx = Math.round(lb.x + Math.sin(time * lb.s) * 14);
        const ly = 200 + Math.round(Math.cos(time * lb.s * 0.7 + lb.x) * 8);
        for (let dy = 0; dy < lb.h; dy += 1) {
          const inset = dy === 0 || dy === lb.h - 1 ? 4 : 0;
          for (let dx = inset; dx < lb.w - inset; dx += 1) {
            if (((dx + dy) & 1) === 0) ctx.fillRect(lx + dx, ly + dy, 1, 1);
          }
        }
      }

      // Dewdrops: tiny lenses with sky tint, rim highlight and caustic dot
      for (const d of DEWDROPS) {
        const tw = (Math.floor(time * 3 + d.x) % 5) === 0;
        pixelDisc(ctx, d.x, d.y + 1, d.r, "#7a3044");
        pixelDisc(ctx, d.x, d.y, d.r, "#9fd8e8");
        ctx.fillStyle = "#cfeef6";
        ctx.fillRect(d.x - d.r + 1, d.y + 1, d.r * 2 - 1, 1);
        ctx.fillStyle = tw ? "#fdf6e2" : "#e3f6fa";
        ctx.fillRect(d.x - 1, d.y - d.r + 1, 2, 1);
        ctx.fillStyle = "#faf0a6";
        ctx.fillRect(d.x + 1, d.y + d.r + 2, 1, 1);
      }

      // Grounded contact shadows under the cake slice and ant train
      const fx = progressX(modeState);
      drawDitheredShadow(ctx, fx, 184, 30, 3, "#3a1a26");
      for (let a = -3; a <= 3; a += 1) drawDitheredShadow(ctx, fx + a * 9 + 1, 184, 4, 1, "#3a1a26");
      drawDitheredShadow(ctx, 407, 193, 38, 3, "#3a1a26");
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const prog = clampNum(modeState.food_progress, 0, 100, 62);
      const fx = progressX(modeState);
      const bob = Math.floor(time * 10) % 2;

      const sy = 152 - bob;
      ctx.fillStyle = "#151329";
      ctx.fillRect(fx - 25, sy - 21, 50, 28);
      ctx.fillStyle = "#fae3b4";
      ctx.fillRect(fx - 24, sy - 14, 48, 20);
      ctx.fillStyle = "#fbf4e0";
      ctx.fillRect(fx - 24, sy - 20, 48, 6);
      ctx.fillRect(fx - 24, sy - 6, 48, 4);
      // Sponge crumb dither + jam layer
      ctx.fillStyle = "#e2c48e";
      for (let k = 0; k < 44; k += 5) ctx.fillRect(fx - 22 + k, sy - 11 + (k % 3), 2, 1);
      ctx.fillStyle = "#b51d40";
      ctx.fillRect(fx - 24, sy - 2, 48, 2);
      ctx.fillStyle = "#d9264e";
      ctx.fillRect(fx - 7, sy - 30, 14, 10);
      ctx.fillStyle = "#f2627e";
      ctx.fillRect(fx - 5, sy - 29, 3, 3);
      ctx.fillStyle = "#8cf0b6";
      ctx.fillRect(fx - 4, sy - 32, 8, 2);

      const legShift = Math.floor(time * 14) % 2;
      for (let a = -3; a <= 3; a += 1) {
        const ax = fx + a * 9;
        const ay = 180;
        ctx.fillStyle = "#2b1620";
        ctx.fillRect(ax - 3, ay - 3, 3, 3);
        ctx.fillRect(ax, ay - 4, 3, 3);
        ctx.fillRect(ax + 3, ay - 5, 3, 3);
        ctx.fillStyle = "#5a3040";
        ctx.fillRect(ax + 4, ay - 5, 1, 1);
        ctx.fillStyle = "#120f24";
        ctx.fillRect(ax - 2 + legShift, ay, 1, 3);
        ctx.fillRect(ax + 2 - legShift, ay, 1, 3);
        ctx.fillRect(ax + 5, ay - 7 - legShift, 1, 2);
      }

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: prog / 100,
        colorA: "#d9264e",
        colorB: "#faf0a6",
        label: `HAUL ${prog}%`,
        valueText: `CAKES ${modeState.slices_hauled || 0}/${modeState.target_slices || 5}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
      // Out-of-focus clover leaves framing the bottom corners
      const sw = Math.round(Math.sin(time * 1.4) * 2);
      const clover = (cx, cy) => {
        pixelDisc(ctx, cx - 6 + sw, cy, 7, "#123a2a");
        pixelDisc(ctx, cx + 6 + sw, cy, 7, "#123a2a");
        pixelDisc(ctx, cx + sw, cy - 9, 7, "#174a34");
        ctx.fillStyle = "#2c7a52";
        ctx.fillRect(cx - 8 + sw, cy - 3, 4, 1);
        ctx.fillRect(cx + 4 + sw, cy - 3, 4, 1);
        ctx.fillStyle = "#0f2a20";
        ctx.fillRect(cx, cy + 6, 2, H - cy);
      };
      clover(18, H - 18);
      clover(W - 20, H - 14);
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      setAmbient("#14261c", 0.14);
      addLight(230, 130, 130, "#faf0a6", 0.72, 0.03);
      addLight(404, 34, 70, "#fbe9b4", 0.5, 0.02);
      addLight(progressX(modeState), 146, 44, "#fae3b4", 0.36, 0.05);
      addLight(90, 208, 40, "#f7e27a", 0.28, 0.08);
    }
  };
}
