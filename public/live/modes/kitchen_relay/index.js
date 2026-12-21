// Mode 50: Kitchen Relay — HD-2D 32-Bit Conveyor-Belt Diner Squads
// Primary Engine: ENGINE_D_PIXEL_HD2D (480x270 / 480x360 Integer Pixel Buffer + Bayer Dithering)
// Fallback / Preview: ENGINE_D_PIXEL_HD2D (PIXEL_HD2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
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
  const ING_COLORS = ["#f7c631", "#9e5527", "#faf0a6", "#d9264e"];
  // Copper pot rack: pivot x, hang length, pot width
  const POTS = [
    { x: 64, len: 14, w: 14, ph: 0.0 },
    { x: 92, len: 20, w: 18, ph: 0.9 },
    { x: 124, len: 12, w: 12, ph: 1.7 },
    { x: 356, len: 16, w: 16, ph: 2.3 },
    { x: 388, len: 22, w: 20, ph: 3.1 },
    { x: 420, len: 12, w: 12, ph: 3.8 }
  ];
  const JARS = [
    { x: 34, h: 10, col: "#d9264e" }, { x: 46, h: 8, col: "#8cf0b6" }, { x: 56, h: 12, col: "#f7c631" },
    { x: 410, h: 9, col: "#f78e2c" }, { x: 422, h: 12, col: "#9e5527" }, { x: 436, h: 8, col: "#8cf2ff" }
  ];
  const STEAM_SRC = [160, 320, 240];

  const chefX = (i, time) => {
    const base = i === 0 ? 108 : 372;
    return Math.round(base + Math.sin(time * 0.9 + i * 2.1) * 26);
  };
  const plateSteps = (modeState) => [
    clampNum(modeState.step_by_team?.A, 0, 4, 3),
    clampNum(modeState.step_by_team?.B, 0, 4, 2)
  ];

  const drawChef = (ctx, cx, time, i, apron) => {
    const bob = Math.floor(time * 6 + i) % 2;
    const by = 177;
    // Body (whites with warm shade dither)
    ctx.fillStyle = "#151329";
    ctx.fillRect(cx - 8, by - 30 - bob, 16, 30 + bob);
    ctx.fillStyle = "#e9dcc4";
    ctx.fillRect(cx - 7, by - 29 - bob, 14, 29 + bob);
    ctx.fillStyle = "#c9b89c";
    for (let y = by - 28 - bob; y < by; y += 2) ctx.fillRect(cx + 4 + (y & 1), y, 1, 1);
    ctx.fillStyle = apron;
    ctx.fillRect(cx - 5, by - 18 - bob, 10, 18 + bob);
    // Head + toque hat
    ctx.fillStyle = "#151329";
    ctx.fillRect(cx - 5, by - 40 - bob, 10, 11);
    ctx.fillStyle = "#e8b48a";
    ctx.fillRect(cx - 4, by - 39 - bob, 8, 9);
    ctx.fillStyle = "#151329";
    ctx.fillRect(cx - 6, by - 52 - bob, 12, 13);
    ctx.fillStyle = "#fbf4e0";
    ctx.fillRect(cx - 5, by - 51 - bob, 10, 12);
    ctx.fillStyle = "#e3d6bd";
    ctx.fillRect(cx - 5, by - 43 - bob, 10, 2);
    // Arm with ladle stirring
    const stir = Math.round(Math.sin(time * 5 + i) * 3);
    ctx.fillStyle = "#e9dcc4";
    ctx.fillRect(cx + 7, by - 24 - bob, 6, 3);
    ctx.fillStyle = "#b8743a";
    ctx.fillRect(cx + 12 + stir, by - 30 - bob, 2, 10);
  };

  return {
    id: "kitchen_relay",
    name: "Kitchen Relay",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "warm-parchment",
    primary: "#d9264e",
    accent: "#f7c631",

    onEvent(ev, stage) {
      if (ev.type === "ingredient_stacked" || ev.type === "diner_belt_step") {
        stage?.audio?.play?.(ev.type === "diner_belt_step" ? "chop_thud" : "pan_sear");
      } else if (ev.type === "dish_plated" || ev.type === "diner_order_served") {
        stage?.audio?.play?.("plate_slide");
        stage?.audio?.play?.("service_bell");
        stage?.vfx?.burstConfetti?.(240, 152, 20);
      } else if (ev.type === "diner_tray_scrubbed") {
        stage?.audio?.play?.("plate_slide");
      } else if (ev.type === "kitchen_soot") {
        stage?.audio?.play?.("chop_thud");
        stage?.vfx?.burstSmoke?.(240, 162, 14, { color: "#c9b89c", size: 6 });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 7) vfx.burstSmoke(240, 152, 1, { color: "#fbf4e0", size: 3, vy: -22 });
    },
    renderLayer0({ ctx, W, H }) {
      // Bright daytime Hong Kong diner: sunlit cream sky-wall with a jade awning band (distinct from ramen_rush's rainy night).
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#fef3c7");
      g.addColorStop(0.6, "#fde7b0");
      g.addColorStop(1, "#f5d08a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1f7a5a";
      ctx.fillRect(0, 0, W, 16);
      ctx.fillStyle = "#fbf4e0";
      for (let x = 0; x < W; x += 16) ctx.fillRect(x, 14, 8, 3);
      ctx.fillStyle = "#e8c27a";
      ctx.fillRect(0, 17, W, 1);
    },
    renderLayer1({ ctx, W, time }) {
      for (let y = 32; y < 166; y += 16) {
        for (let x = 20; x < W - 20; x += 16) {
          ctx.fillStyle = (x / 16 + y / 16) % 2 === 0 ? "#fdf3dc" : "#bfe3cf";
          ctx.fillRect(x, y, 16, 16);
          ctx.fillStyle = "#d9cfb4";
          ctx.fillRect(x, y + 15, 16, 1);
        }
      }
      // Spice shelves with jars on both walls
      fillTiledRect(ctx, "dark_timber", 26, 92, 46, 5, { borderInk: true });
      fillTiledRect(ctx, "dark_timber", 404, 92, 46, 5, { borderInk: true });
      for (const j of JARS) {
        ctx.fillStyle = "#151329";
        ctx.fillRect(j.x - 1, 91 - j.h, 9, j.h + 1);
        ctx.fillStyle = j.col;
        ctx.fillRect(j.x, 92 - j.h + 2, 7, j.h - 2);
        ctx.fillStyle = "#c9e8e4";
        ctx.fillRect(j.x, 92 - j.h, 7, 2);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(j.x + 1, 92 - j.h + 3, 1, Math.max(1, j.h - 5));
      }
      // Order ticket rail with clipped tickets fluttering
      ctx.fillStyle = "#8a94b8";
      ctx.fillRect(170, 70, 140, 2);
      for (let i = 0; i < 5; i += 1) {
        const flut = Math.floor(time * 3 + i) % 2;
        ctx.fillStyle = "#151329";
        ctx.fillRect(178 + i * 26, 71, 14, 16 + flut);
        ctx.fillStyle = "#fbf4e0";
        ctx.fillRect(179 + i * 26, 72, 12, 14 + flut);
        ctx.fillStyle = i % 2 ? "#d9264e" : "#3c84f5";
        ctx.fillRect(179 + i * 26, 72, 12, 2);
        ctx.fillStyle = "#b8ad94";
        ctx.fillRect(181 + i * 26, 77, 8, 1);
        ctx.fillRect(181 + i * 26, 80, 6, 1);
      }
    },
    renderLayer2({ ctx }) {
      fillTiledRect(ctx, "dark_timber", 96, 22, 288, 34, { topTrim: "#f7c631", borderInk: true });
      ING_COLORS.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(128 + i * 62, 33, 36, 12);
        ctx.fillStyle = "#151329";
        ctx.fillRect(128 + i * 62, 44, 36, 1);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(130 + i * 62, 34, 6, 1);
      });
      // Back-line stoves (brick ovens with ember mouths)
      for (const sx of [160, 320]) {
        fillTiledRect(ctx, "riveted_steel", sx - 30, 128, 60, 34, { topTrim: "#8cf2ff", borderInk: true });
        ctx.fillStyle = "#151329";
        ctx.fillRect(sx - 14, 140, 28, 14);
        ctx.fillStyle = "#d9562c";
        ctx.fillRect(sx - 12, 148, 24, 6);
        ctx.fillStyle = "#f7c631";
        ctx.fillRect(sx - 8, 150, 16, 3);
      }
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 160, 56, 160, H, 18, 72, "#faf0a6", 0.12);
      drawBayerLightCone(ctx, 320, 56, 320, H, 18, 72, "#faf0a6", 0.12);
      // Heat shimmer columns over the stoves (dithered wavering pixels)
      ctx.fillStyle = "#ffcf8a";
      for (const sx of [160, 320]) {
        for (let y = 96; y < 128; y += 3) {
          const wx = Math.round(Math.sin(y * 0.4 + time * 6) * 3);
          if ((y + Math.floor(time * 10)) % 2 === 0) ctx.fillRect(sx - 6 + wx, y, 1, 1);
          ctx.fillRect(sx + 6 - wx, y + 1, 1, 1);
        }
      }
    },
    renderLayer4({ ctx, time, isPreview }) {
      // Pot rail
      ctx.fillStyle = "#8a6a3a";
      ctx.fillRect(48, 58, 92, 3);
      ctx.fillRect(340, 58, 96, 3);
      ctx.fillStyle = "#d8b06a";
      ctx.fillRect(48, 58, 92, 1);
      ctx.fillRect(340, 58, 96, 1);
      // Swinging copper pots (pendulum, integer-snapped)
      for (const p of POTS) {
        const ang = Math.sin(time * 1.6 + p.ph) * 0.22;
        const hx = Math.round(p.x + Math.sin(ang) * p.len);
        const hy = Math.round(61 + Math.cos(ang) * p.len);
        ctx.fillStyle = "#4a3a28";
        for (let k = 0; k <= p.len; k += 2) {
          const t = k / p.len;
          ctx.fillRect(Math.round(p.x + (hx - p.x) * t), Math.round(61 + (hy - 61) * t), 1, 1);
        }
        const half = p.w >> 1;
        ctx.fillStyle = "#151329";
        ctx.fillRect(hx - half - 1, hy, p.w + 2, Math.round(p.w * 0.7) + 1);
        ctx.fillStyle = "#b8643a";
        ctx.fillRect(hx - half, hy + 1, p.w, Math.round(p.w * 0.7) - 1);
        ctx.fillStyle = "#e08a52";
        ctx.fillRect(hx - half, hy + 1, p.w, 2);
        ctx.fillStyle = "#7a3a22";
        for (let y = hy + 4; y < hy + Math.round(p.w * 0.7); y += 2) ctx.fillRect(hx + half - 3 + (y & 1), y, 1, 1);
        ctx.fillStyle = "#ffd9a8";
        ctx.fillRect(hx - half + 2, hy + 4, 2, 2);
        ctx.fillStyle = "#4a3a28";
        ctx.fillRect(hx + half, hy + 2, 4, 2);
      }
      // Steam puffs rising from stoves and the pass
      const puffN = isPreview ? 2 : 5;
      for (let s = 0; s < STEAM_SRC.length; s += 1) {
        const sx = STEAM_SRC[s];
        for (let k = 0; k < puffN; k += 1) {
          const life = ((time * 0.6 + k / puffN + s * 0.31) % 1);
          const py = Math.round((s === 2 ? 150 : 126) - life * 60);
          const px = Math.round(sx + Math.sin(life * 6 + k + s) * 6);
          const r = 2 + Math.round(life * 5);
          ctx.fillStyle = life < 0.6 ? "#d8dcea" : "#9aa3c4";
          ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
          ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
          ctx.fillStyle = "#eef0f6";
          if (life < 0.5) ctx.fillRect(px - r + 1, py - r, r, 1);
        }
      }
      // Chef silhouettes working the line behind the conveyor
      drawChef(ctx, chefX(0, time), time, 0, "#d9264e");
      drawChef(ctx, chefX(1, time), time, 1, "#3c84f5");
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "riveted_steel", 18, 178, W - 36, 16, { topTrim: "#8cf2ff", borderInk: true });
      const off = Math.floor(time * 28) % 16;
      ctx.fillStyle = "#151329";
      for (let x = 22 + off; x < W - 24; x += 16) {
        ctx.fillRect(x, 182, 3, 8);
      }
      // Glazed checker floor tiles (diner style) with grout lines
      for (let y = 194; y < H; y += 12) {
        for (let x = 0; x < W; x += 12) {
          const even = (x / 12 + (y - 194) / 12) % 2 === 0;
          ctx.fillStyle = even ? "#e6dcc6" : "#2a2c4a";
          ctx.fillRect(x, y, 12, 12);
          ctx.fillStyle = even ? "#c8bca4" : "#1c1d36";
          ctx.fillRect(x, y + 11, 12, 1);
          ctx.fillRect(x + 11, y, 1, 12);
        }
      }
      ctx.fillStyle = "#151329";
      ctx.fillRect(0, 194, W, 2);
    },
    renderLayer6({ ctx, modeState, time, drawScanlineReflection, isPreview }) {
      const steps = plateSteps(modeState);
      // Polished glazed-tile reflections: chefs, pots glow, burger stacks
      if (!isPreview) {
        drawScanlineReflection(196, 46, 0.26, 1, (rCtx) => {
          for (let i = 0; i < 2; i += 1) {
            const cx = chefX(i, time);
            rCtx.fillStyle = "#e9dcc4";
            rCtx.fillRect(cx - 7, 160, 14, 36);
            rCtx.fillStyle = i === 0 ? "#d9264e" : "#3c84f5";
            rCtx.fillRect(cx - 5, 170, 10, 26);
          }
          [160, 320].forEach((px, k) => {
            rCtx.fillStyle = "#fbf4e0";
            rCtx.fillRect(px - 24, 188, 48, 8);
            for (let s = 0; s < Math.max(1, steps[k]); s += 1) {
              rCtx.fillStyle = ING_COLORS[s % 4];
              rCtx.fillRect(px - 18, 182 - s * 6, 36, 5);
            }
          });
          rCtx.fillStyle = "#8cf2ff";
          rCtx.fillRect(18, 192, 444, 4);
        });
      }
      // Specular glints sliding across the tiles
      ctx.fillStyle = "#fdf6e2";
      const g = Math.round((time * 40) % 480);
      ctx.fillRect(g, 206, 6, 1);
      ctx.fillRect((g + 230) % 480, 230, 4, 1);
      // Contact shadows: plates on belt, chefs on floor
      drawDitheredShadow(ctx, 160, 179, 26, 2, "#100d24");
      drawDitheredShadow(ctx, 320, 179, 26, 2, "#100d24");
      drawDitheredShadow(ctx, chefX(0, time), 198, 12, 2, "#100d24");
      drawDitheredShadow(ctx, chefX(1, time), 198, 12, 2, "#100d24");
    },
    renderLayer7({ ctx, glowCtx, modeState }) {
      const [stepA, stepB] = plateSteps(modeState);

      const drawBurgerPlate = (cx, steps) => {
        ctx.fillStyle = "#151329";
        ctx.fillRect(cx - 25, 171, 50, 8);
        ctx.fillStyle = "#fbf4e0";
        ctx.fillRect(cx - 24, 172, 48, 6);
        ctx.fillStyle = "#d6ccb6";
        ctx.fillRect(cx - 24, 176, 48, 2);
        for (let s = 0; s < Math.max(1, steps); s += 1) {
          ctx.fillStyle = ING_COLORS[s % 4];
          ctx.fillRect(cx - 18, 164 - s * 7, 36, 6);
          ctx.fillStyle = "rgba(21, 19, 41, 0.35)";
          ctx.fillRect(cx - 18, 169 - s * 7, 36, 1);
          ctx.fillStyle = "rgba(253, 246, 226, 0.4)";
          ctx.fillRect(cx - 16, 164 - s * 7, 8, 1);
        }
      };

      drawBurgerPlate(160, stepA);
      drawBurgerPlate(320, stepB);

      const dA = Number(modeState.dishes_by_team?.A) || 0;
      const dB = Number(modeState.dishes_by_team?.B) || 0;
      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: 0.65,
        colorA: "#d9264e",
        colorB: "#3c84f5",
        label: `RED DINER: ${dA} PLATED`,
        valueText: `BLUE DINER: ${dB} PLATED`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
      // Foreground pass counter lip with heat-lamp brass rim
      ctx.fillStyle = "#151329";
      ctx.fillRect(0, H - 8, W, 8);
      ctx.fillStyle = "#8a6a3a";
      ctx.fillRect(0, H - 8, W, 2);
      ctx.fillStyle = "#d8b06a";
      ctx.fillRect(Math.round((time * 30) % W), H - 8, 10, 1);
    },
    renderLayer9({ setAmbient, addLight, time }) {
      setAmbient("#141229", 0.18);
      addLight(160, 152, 76, "#faf0a6", 0.72, 0.04);
      addLight(320, 152, 76, "#faf0a6", 0.72, 0.04);
      addLight(160, 150, 30, "#f78e2c", 0.45, 0.2);
      addLight(320, 150, 30, "#f78e2c", 0.45, 0.2);
      addLight(chefX(0, time), 140, 36, "#ffd9a8", 0.2, 0.03);
      addLight(chefX(1, time), 140, 36, "#ffd9a8", 0.2, 0.03);
    }
  };
}
