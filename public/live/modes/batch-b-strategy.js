// Batch B — 7 Bespoke 10-Layer Strategy & Co-Op Renderers (Modes 38-43 & 50)
// 38. Neon Turf (PIXEL_HD2D)
// 39. Signal Breach (CINEMATIC_NOIR_VOLUMETRIC)
// 40. Skyline Stack (BRUSHED_TACTILE_DIORAMA)
// 41. High-Stakes Vault (PAPERCRAFT_SHADOWTHEATER)
// 42. Meteor Rush (NEON_HYPER_ARCADE)
// 43. Pixel Mosaic (PIXEL_HD2D)
// 50. Kitchen Relay (PIXEL_HD2D)
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelMountainRidge,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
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
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

/* =========================================================================
   38. NEON TURF — City-Grid Territory War (PIXEL_HD2D)
   ========================================================================= */
function createNeonTurfMode() {
  const TEAM_COLS = { A: "#d9264e", B: "#3c84f5", C: "#f7c631", D: "#1fb879" };
  return {
    pipeline: "PIXEL_HD2D",
    onEvent(ev, stage) {
      if (ev.type === "turf_hex_claimed") {
        stage.audio?.play("tile_capture");
        stage.vfx.spawnShockwave(240, 148, { color: TEAM_COLS[ev.team] || "#8cf2ff", endSize: 64 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#8cf2ff" });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.cyber_vault.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 112, 34, 2.2, "#141838", "#273066", time * 0.8);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 18; x < W; x += 42) {
        const bh = 22 + ((x * 13) % 36);
        fillTiledRect(ctx, "corrugated_hangar", x, 114 - bh, 24, bh, { topTrim: "#8cf2ff", borderInk: true });
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 120, 0, 160, H, 16, 68, "#ff7a8a", 0.11);
      drawBayerLightCone(ctx, 360, 0, 320, H, 16, 68, "#8cf2ff", 0.11);
    },
    renderLayer4({ ctx, time }) {
      // Hovering Broadcast Drones Flanking Grid
      const bob = Math.round(Math.sin(time * 3) * 3);
      fillTiledRect(ctx, "riveted_steel", 42, 82 + bob, 18, 8, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 420, 82 - bob, 18, 8, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer5({ ctx, modeState, time }) {
      // 4x4 Isometric-Beveled Pixel Territory Hex/Tile Matrix
      const grid = Array.isArray(modeState.turf_grid) && modeState.turf_grid.length === 16
        ? modeState.turf_grid
        : ["A", "A", "", "B", "A", "A", "B", "B", "", "C", "B", "", "C", "C", "", "D"];

      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const idx = r * 4 + c;
          const owner = grid[idx];
          const tx = 132 + c * 54 + (r % 2) * 8;
          const ty = 118 + r * 28;
          const col = TEAM_COLS[owner] || "#283254";
          ctx.fillStyle = "#0d0b1c";
          ctx.fillRect(tx - 1, ty - 1, 46, 22);
          ctx.fillStyle = col;
          ctx.fillRect(tx, ty, 44, 20);
          ctx.fillStyle = owner ? "#fdf6e2" : "#4a5678";
          ctx.fillRect(tx + 2, ty + 1, 40, 2);
          if (owner && (idx + Math.floor(time * 5)) % 4 === 0) {
            ctx.fillStyle = "#fff0a6";
            ctx.fillRect(tx + 19, ty + 8, 6, 4);
          }
        }
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(230, 14, 0.22, 1.0, (rCtx) => {
        rCtx.fillStyle = "#8cf2ff";
        rCtx.fillRect(140, 208, 200, 14);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState }) {
      const grid = Array.isArray(modeState.turf_grid) ? modeState.turf_grid : [];
      const aCnt = grid.filter((x) => x === "A").length || 5;
      const bCnt = grid.filter((x) => x === "B").length || 4;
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
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0d1026", 0.24);
      addLight(240, 168, 120, "#8cf2ff", 0.72, 0.05);
    }
  };
}

/* =========================================================================
   39. SIGNAL BREACH — Submarine Cipher Firewall (CINEMATIC_NOIR_VOLUMETRIC)
   ========================================================================= */
function createSignalBreachMode() {
  function drawCipherGlyph(ctx, cx, cy, r, kind, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (kind === "DELTA") {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r * 0.8);
      ctx.lineTo(cx - r, cy + r * 0.8);
      ctx.closePath();
    } else if (kind === "DIAMOND") {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
    } else if (kind === "CROSS") {
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
    } else {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  return {
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    onEvent(ev, stage) {
      if (ev.type === "cipher_sealed" || ev.type === "firewall_boost") {
        stage.audio?.play("sonar_ping");
        stage.vfx.spawnShockwave(240, 128, { color: "#9ef2ff", endSize: 88 });
      } else if (ev.type === "virus_glitch") {
        stage.audio?.play("anti_spam");
        stage.vfx.triggerChromatic(0.85);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 8) vfx.spawnWeather(W, H, "spores", 1, { color: "#ff6b8b" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "CINEMATIC_NOIR_VOLUMETRIC", ["#070b18", "#0e1b33", "#152b4a"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Curved Submarine Bulkhead Ribs
      for (let x = 36; x < W; x += 82) {
        drawTexturedBevelPanel(ctx, x, 16, 18, 198, { baseColor: "#132038", textureId: "noir_marble", radius: 3 });
      }
    },
    renderLayer2({ ctx, time }) {
      // Encroaching Red Glitch Virus Tendrils from Outer Edges
      ctx.strokeStyle = "rgba(255, 77, 121, 0.42)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const y = 54 + i * 26;
        const reach = 74 + Math.sin(time * 4 + i) * 18;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(reach, y);
        ctx.moveTo(480, y);
        ctx.lineTo(480 - reach, y);
        ctx.stroke();
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 10, 240, H, 24, 150, "#20a4c9", 0.16);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 18, 206, W - 36, H - 206, { baseColor: "#0e172b", textureId: "noir_marble", radius: 4 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const hp = clampNum(modeState.firewall_hp, 0, 100, 82);
      const ciphers = Array.isArray(modeState.cipher_target) ? modeState.cipher_target : ["DELTA", "DIAMOND", "RING"];
      const prog = Number(modeState.cipher_progress) || 1;

      // Central Rotating Firewall Shield Dome
      ctx.save();
      ctx.translate(240, 124);
      ctx.strokeStyle = hp > 40 ? "#9ef2ff" : "#ff6b8b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.rotate(time * 1.2);
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ciphers.forEach((g, idx) => {
        const gx = 204 + idx * 36;
        const active = idx < prog;
        drawCipherGlyph(ctx, gx, 124, 10, g, active ? "#fae69e" : "#9ef2ff");
        if (glowCtx && active) {
          glowCtx.fillStyle = "rgba(250, 230, 158, 0.5)";
          glowCtx.beginPath();
          glowCtx.arc(gx, 124, 14, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 84,
        y: 242,
        w: 312,
        h: 13,
        ratio: hp / 100,
        colorA: "#20a4c9",
        colorB: "#9ef2ff",
        label: `FIREWALL SHIELD ${hp}%`,
        valueText: `CIPHER ${prog}/${ciphers.length}`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#060a18", 0.36);
      addLight(240, 124, 110, "#20a4c9", 0.84, 0.05);
    }
  };
}

/* =========================================================================
   40. SKYLINE STACK — Swaying Crane Skyscraper (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createSkylineStackMode() {
  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEvent(ev, stage) {
      if (ev.type === "skyscraper_drop") {
        stage.audio?.play("mech_clang");
        stage.vfx.heavyImpact(ev.team === "B" ? 344 : 136, 150, "#f7d47c", 0.85, 212);
        if (ev.centered) stage.vfx.spawnCallout(ev.team === "B" ? 344 : 136, 98, "PERFECT 2X DROP!", { color: "#f7d47c" });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 7) vfx.spawnWeather(W, H, "motes", 1, { color: "#faf3e3" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1b2847", "#364f7d", "#7a98c2"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 14; x < W; x += 56) {
        drawTexturedBevelPanel(ctx, x, 112, 34, 98, { baseColor: "#253352", radius: 2, rivets: false });
      }
    },
    renderLayer2({ ctx, W }) {
      // Twin Yellow Lattice Tower Cranes Overhead
      drawTexturedBevelPanel(ctx, 18, 18, W - 36, 10, { baseColor: "#c99236", litColor: "#fae69e", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 0, 240, H, 60, 220, "#fae69e", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 210, W, H - 210, { baseColor: "#242c42", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const fA = clampNum(modeState.floors_a, 1, 12, 6);
      const fB = clampNum(modeState.floors_b, 1, 12, 5);

      const drawTowerAndCrane = (cx, floors, col, phaseOff) => {
        for (let f = 0; f < Math.min(8, floors); f += 1) {
          const fy = 194 - f * 15;
          drawTexturedBevelPanel(ctx, cx - 32, fy, 64, 15, {
            baseColor: col,
            litColor: "#eef8fc",
            textureId: "brushed_metal",
            radius: 2
          });
          // Glass Curtain-Wall Specular Windows
          ctx.fillStyle = "rgba(238, 248, 252, 0.55)";
          for (let w = -24; w <= 16; w += 12) {
            ctx.fillRect(cx + w, fy + 4, 7, 7);
          }
        }
        // Swaying Suspended Floor Module on Crane Cable
        const swayX = cx + Math.sin(time * 2.5 + phaseOff) * 24;
        ctx.strokeStyle = "#dce6f5";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(swayX, 28);
        ctx.lineTo(swayX, 58);
        ctx.stroke();
        drawTexturedBevelPanel(ctx, swayX - 24, 58, 48, 13, { baseColor: col, litColor: "#fae69e", radius: 2 });
      };

      drawTowerAndCrane(136, fA, "#b8384f", 0);
      drawTowerAndCrane(344, fB, "#2b68c4", 1.7);

      drawDiegeticBar(ctx, glowCtx, { x: 28, y: 242, w: 180, h: 13, ratio: Math.min(1, fA / 10), colorA: "#e84a5f", colorB: "#f7d47c", label: "APEX TOWER", valueText: `${fA}F` });
      drawDiegeticBar(ctx, glowCtx, { x: 272, y: 242, w: 180, h: 13, ratio: Math.min(1, fB / 10), colorA: "#2b7de0", colorB: "#7cc6ff", label: "ZENITH TOWER", valueText: `${fB}F` });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141a2e", 0.16);
      addLight(240, 82, 140, "#fae69e", 0.72, 0.03);
    }
  };
}

/* =========================================================================
   41. HIGH-STAKES VAULT — Cut-Paper Pyramid Climb (PAPERCRAFT_SHADOWTHEATER)
   ========================================================================= */
function createHighStakesVaultMode() {
  return {
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    onEvent(ev, stage) {
      if (ev.type === "vault_climb") {
        stage.audio?.play("paper_fold");
        if (ev.wager >= 3) stage.vfx.spawnCallout(240, 74, "ALL-IN 3X CLIMB!", { color: "#fae69e" });
      } else if (ev.type === "seal_crumble") {
        stage.audio?.play("wrong_buzz");
        stage.vfx.burstDebris(240, 150, 8, { color: "#c94a38", groundY: 218 });
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 7) vfx.spawnAmbientEmber(80 + Math.random() * 320, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1e1324", "#472336", "#9c523b"], tension, time);
    },
    renderLayer1({ ctx }) {
      // Glowing Washi Moon Halo Behind Pyramid Apex
      ctx.fillStyle = "#faeed7";
      ctx.beginPath();
      ctx.arc(240, 62, 28, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer2() {},
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 34, 240, H, 36, 190, "#f2b866", 0.18);
    },
    renderLayer4() {},
    renderLayer5({ ctx }) {
      // 6 Layered Cut-Paper Stepped Pyramid Vault Tiers with Gold-Foil Edges
      const cols = ["#4d2638", "#662d3d", "#82383f", "#a3463e", "#c95840", "#e88a48"];
      for (let t = 0; t < 6; t += 1) {
        const w = 330 - t * 48;
        const y = 196 - t * 22;
        drawCutPaperLayer(
          ctx,
          [[240 - w * 0.5, y + 22], [240 - w * 0.44, y], [240 + w * 0.44, y], [240 + w * 0.5, y + 22]],
          { fill: cols[t], creaseSplit: true, elevation: 3.5, foilEdge: true }
        );
      }
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const floorMap = modeState.floor_by_player || {};
      const wagerMap = modeState.wager_by_player || {};
      const list = players.length ? players.slice(0, 6) : [{ login_id: "p1", display_name: "ALEX" }, { login_id: "p2", display_name: "MAYA" }];

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const fl = clampNum(floorMap[lk], 1, 15, 4 + idx * 3);
        const wg = wagerMap[lk] || (idx % 3) + 1;
        const ratio = (fl - 1) / 14;
        const py = 198 - ratio * 120;
        const px = 240 + (idx - (list.length - 1) * 0.5) * (54 * (1 - ratio * 0.55));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: px,
          y: py,
          scale: 1.25,
          color: wg === 3 ? "#e8b44c" : wg === 2 ? "#c94a38" : "#2d7a78",
          crowned: fl >= 12,
          anim: time + idx,
          label: p.display_name ? `${p.display_name} (${wg}x)` : ""
        });
      });

      drawDiegeticBar(ctx, glowCtx, { x: 96, y: 242, w: 288, h: 13, ratio: 0.75, colorA: "#c94a38", colorB: "#e8b44c", label: "CONFIDENCE WAGER", valueText: "1X / 2X / 3X" });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1a1020", 0.24);
      addLight(240, 68, 120, "#faeed7", 0.85, 0.04);
    }
  };
}

/* =========================================================================
   42. METEOR RUSH — Self-Paced Starship & Gem Reflex (NEON_HYPER_ARCADE)
   ========================================================================= */
function createMeteorRushMode() {
  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEvent(ev, stage) {
      if (ev.type === "starship_fuel" || ev.type === "gem_collected") {
        stage.audio?.play("coin_cascade", { count: 3 });
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 10) vfx.spawnSpeedLines(W, H, -1, 1, "#14c2e8");
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#06071a", "#11133b", "#241b5c"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      for (let s = 0; s < 32; s += 1) {
        const sx = ((s * 67 - time * 55) % W + W) % W;
        const sy = (s * 37) % 210;
        ctx.fillStyle = s % 3 === 0 ? "#9bf8ff" : "#eef8fc";
        ctx.fillRect(sx, sy, 2, 1.5);
      }
    },
    renderLayer2({ ctx, W, H, time }) {
      drawHolographicGrid(ctx, null, W, H, 198, time, "#f02e7e", 28);
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 460, 110, 40, H, 24, 150, "#14c2e8", 0.11);
    },
    renderLayer4() {},
    renderLayer5() {},
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      // Drifting Crystal Gems & Asteroids Ahead of Fleet
      for (let g = 0; g < 5; g += 1) {
        const gx = 290 + ((g * 44 - time * 38) % 160 + 160) % 160;
        const gy = 58 + g * 32 + Math.sin(time * 3 + g) * 6;
        ctx.fillStyle = g % 2 === 0 ? "#5be0a6" : "#fad02c";
        ctx.beginPath();
        ctx.moveTo(gx, gy - 7);
        ctx.lineTo(gx + 6, gy);
        ctx.lineTo(gx, gy + 7);
        ctx.lineTo(gx - 6, gy);
        ctx.closePath();
        ctx.fill();
      }

      const fuelMap = modeState.fuel_by_player || {};
      const list = players.length ? players.slice(0, 5) : [{ login_id: "p1", display_name: "ALEX" }, { login_id: "p2", display_name: "MAYA" }];
      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const fuel = clampNum(fuelMap[lk], 0, 200, 75 - idx * 18);
        const sx = 64 + Math.min(180, fuel * 0.9);
        const sy = 72 + idx * 32 + Math.sin(time * 4 + idx) * 3;

        // Sleek Chrome Starship
        ctx.fillStyle = "#14c2e8";
        ctx.fillRect(sx - 24, sy - 2, 14 + Math.sin(time * 22) * 3, 4);
        ctx.fillStyle = "#eef8fc";
        ctx.strokeStyle = idx === 0 ? "#fad02c" : "#14c2e8";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx + 14, sy);
        ctx.lineTo(sx - 10, sy - 8);
        ctx.lineTo(sx - 6, sy);
        ctx.lineTo(sx - 10, sy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (glowCtx) {
          glowCtx.fillStyle = "rgba(20, 194, 232, 0.45)";
          glowCtx.beginPath();
          glowCtx.arc(sx - 12, sy, 10, 0, Math.PI * 2);
          glowCtx.fill();
        }
      });

      drawDiegeticBar(ctx, glowCtx, { x: 96, y: 242, w: 288, h: 13, ratio: 0.72, colorA: "#14c2e8", colorB: "#5be0a6", label: "STARSHIP BOOST", valueText: "3-STREAK GEM BURST" });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#080820", 0.24);
      addLight(180, 130, 120, "#14c2e8", 0.78, 0.05);
    }
  };
}

/* =========================================================================
   43. PIXEL MOSAIC — Mystery Easel Unveiling (PIXEL_HD2D)
   ========================================================================= */
function createPixelMosaicMode() {
  // 8x8 Pixel Masterpiece Crest (Golden Crowned Dragon Shield)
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
  const PAL = { "1": "#1f4bc4", "2": "#d9264e", "3": "#8cf2ff", "4": "#f78e2c", "5": "#fff0a6" };

  return {
    pipeline: "PIXEL_HD2D",
    onEvent(ev, stage) {
      if (ev.type === "mosaic_tile_pop") {
        stage.audio?.play("correct_chime");
        stage.vfx.burstConfetti(240, 126, 12);
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 6) vfx.spawnWeather(W, H, "motes", 1, { color: "#fff0a6" });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.alchemist.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "dark_timber", 18, 24, W - 36, 184, { borderInk: true });
    },
    renderLayer2({ ctx }) {
      // Wooden Studio Easel Legs & Frame
      fillTiledRect(ctx, "wood_grain", 160, 26, 160, 174, { topTrim: "#f7c631", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 240, 0, 240, H, 32, 150, "#fff0a6", 0.14);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H }) {
      fillTiledRect(ctx, "marble_tile", 0, 206, W, H - 206, { topTrim: "#fdf6e2", borderInk: true });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const rev = clampNum(modeState.mosaic_revealed, 0, 1, 0.65);
      const revealedTiles = Math.round(rev * 64);

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const idx = ((r * 8 + c) * 19) % 64;
          const x = 176 + c * 16;
          const y = 44 + r * 16;
          if (idx < revealedTiles) {
            ctx.fillStyle = PAL[ART[r][c]] || "#3c84f5";
            ctx.fillRect(x, y, 15, 15);
          } else {
            ctx.fillStyle = (r + c + Math.floor(time * 3)) % 2 === 0 ? "#282c54" : "#3a4073";
            ctx.fillRect(x, y, 15, 15);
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
        colorB: "#fff0a6",
        label: "MYSTERY MOSAIC",
        valueText: `${Math.round(rev * 100)}% UNVEILED`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141026", 0.18);
      addLight(240, 112, 110, "#fff0a6", 0.78, 0.04);
    }
  };
}

/* =========================================================================
   50. KITCHEN RELAY — Conveyor-Belt Diner Squads (PIXEL_HD2D)
   ========================================================================= */
function createKitchenRelayMode() {
  const ING_COLORS = ["#f7c631", "#9e5527", "#fff0a6", "#d9264e"];
  return {
    pipeline: "PIXEL_HD2D",
    onEvent(ev, stage) {
      if (ev.type === "ingredient_stacked") stage.audio?.play("broth_sizzle");
      else if (ev.type === "dish_plated") {
        stage.audio?.play("register_ding");
        stage.vfx.burstConfetti(240, 152, 20);
      } else if (ev.type === "kitchen_soot") {
        stage.audio?.play("penalty");
        stage.vfx.burstSmoke(240, 162, 14, { color: "#232642", size: 6 });
      }
    },
    step({ dt, vfx }) {
      if (Math.random() < dt * 7) vfx.burstSmoke(240, 152, 1, { color: "#fdf6e2", size: 3, vy: -22 });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.tokyo_arcade.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      // Checkerboard Retro Diner Backsplash
      for (let y = 32; y < 166; y += 16) {
        for (let x = 20; x < W - 20; x += 16) {
          ctx.fillStyle = ((x / 16) + (y / 16)) % 2 === 0 ? "#243254" : "#364a78";
          ctx.fillRect(x, y, 16, 16);
        }
      }
    },
    renderLayer2({ ctx }) {
      // Overhead Recipe Order Pass-Through Board
      fillTiledRect(ctx, "dark_timber", 96, 22, 288, 34, { topTrim: "#f7c631", borderInk: true });
      ING_COLORS.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(128 + i * 62, 33, 36, 12);
      });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 160, 56, 160, H, 18, 72, "#fff0a6", 0.12);
      drawBayerLightCone(ctx, 320, 56, 320, H, 18, 72, "#fff0a6", 0.12);
    },
    renderLayer4() {},
    renderLayer5({ ctx, W, H, time }) {
      // Moving Stainless-Steel Conveyor Belt Counter
      fillTiledRect(ctx, "riveted_steel", 18, 178, W - 36, 16, { topTrim: "#8cf2ff", borderInk: true });
      const off = Math.floor(time * 28) % 16;
      ctx.fillStyle = "#151329";
      for (let x = 22 + off; x < W - 24; x += 16) {
        ctx.fillRect(x, 182, 3, 8);
      }
      fillTiledRect(ctx, "dark_timber", 18, 194, W - 36, H - 194, { borderInk: true });
    },
    renderLayer6() {},
    renderLayer7({ ctx, glowCtx, modeState }) {
      const stepA = clampNum(modeState.step_by_team?.A, 0, 4, 3);
      const stepB = clampNum(modeState.step_by_team?.B, 0, 4, 2);

      const drawBurgerPlate = (cx, steps) => {
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(cx - 24, 172, 48, 6);
        for (let s = 0; s < Math.max(1, steps); s += 1) {
          ctx.fillStyle = ING_COLORS[s % 4];
          ctx.fillRect(cx - 18, 164 - s * 7, 36, 6);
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
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#141229", 0.18);
      addLight(160, 152, 76, "#fff0a6", 0.72, 0.04);
      addLight(320, 152, 76, "#fff0a6", 0.72, 0.04);
    }
  };
}

export function createBatchBStrategyRenderers() {
  return {
    neon_turf: createNeonTurfMode(),
    signal_breach: createSignalBreachMode(),
    skyline_stack: createSkylineStackMode(),
    high_stakes_vault: createHighStakesVaultMode(),
    meteor_rush: createMeteorRushMode(),
    pixel_mosaic: createPixelMosaicMode(),
    kitchen_relay: createKitchenRelayMode()
  };
}
