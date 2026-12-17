// Bespoke 10-Layer Multi-Style Renderers for Existing 7 Team vs. Team LIVE Modes
// 2. Tug-of-War Arena -> PIXEL_HD2D
// 3. Trebuchet Siege -> PAINTERLY_STORYBOOK
// 4. Dragon Boat Sprint -> PIXEL_HD2D
// 5. Gravity Pegboard -> BRUSHED_TACTILE_DIORAMA
// 6. Reactor Overload -> NEON_HYPER_ARCADE
// 7. Mecha Hangar Clash -> BRUSHED_TACTILE_DIORAMA
// 8. Potion Cauldron -> PAINTERLY_STORYBOOK
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO style mixing, ZERO pure #000000/#FFFFFF.

import { Spring1D } from "../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawPixelBanner,
  drawPixelCloudBank,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawHolographicGrid,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../live-stage.js?v=5";

function drawBrassWheel(ctx, cx, cy, r, teeth, angle, rimCol = "#f2c45a", coreCol = "#3b2c20") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = rimCol;
  ctx.strokeStyle = "#161a2e";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(-2.2, -r - 2.6, 4.4, 3.6);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* =========================================================================
   2. TUG-OF-WAR ARENA — Volcanic Foundry Pit (PIXEL_HD2D)
   ========================================================================= */
function createTugOfWarMode() {
  const ropeSpring = new Spring1D(0, 145, 16);

  return {
    pipeline: "PIXEL_HD2D",
    onEnter() {
      ropeSpring.snap(0);
    },
    onEvent(ev, stage) {
      const cx = 240 + Math.round(((Number(ev.rope_pos) || 0) / 100) * 92);
      if (ev.type === "rope_pull") {
        stage.audio?.play("rope_strain", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage.vfx.burstSparks(cx, 174, 14, { color: ev.team === "A" ? "#ff7a8a" : "#8cf2ff", speed: 120 });
        stage.vfx.addTrauma(0.18);
      } else if (ev.type === "mega_yank_trigger") {
        stage.audio?.play("mega_yank_snap", { pan: ev.team === "A" ? -0.5 : 0.5 });
        stage.vfx.heavyImpact(cx, 174, ev.team === "A" ? "#ff7a8a" : "#8cf2ff", 1.15, 192);
        stage.vfx.spawnLightning(cx, 24, cx, 176, { color: "#fff0a6", thickness: 2, maxLife: 0.28 });
        stage.vfx.spawnCallout(cx, 134, "MEGA YANK!", { color: "#fff0a6" });
      } else if (ev.type === "mega_yank_armed") {
        stage.audio?.play("charge_sweep");
        stage.vfx.spawnCallout(ev.team === "A" ? 110 : 370, 132, "YANK READY!", { color: "#fff0a6" });
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      ropeSpring.setTarget(Number(modeState.rope_pos) || 0);
      ropeSpring.step(dt);
      if (Math.random() < dt * 16) vfx.spawnWeather(W, H, "ash", 1);
      if (Math.random() < dt * 12) {
        const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
        vfx.burstSparks(cx, 174, 2, { color: "#fff0a6", speed: 75, maxLife: 0.25 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.foundry.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 152, 54, 1.3, "#1f1224", "#4a2233", time * 2);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 28; x < W; x += 96) {
        fillTiledRect(ctx, "volcanic_basalt", x, 46, 22, 118, { borderInk: true });
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 90, 0, 145, H, 14, 52, "#ffb36b", 0.12);
      drawBayerLightCone(ctx, 390, 0, 335, H, 14, 52, "#8cf2ff", 0.12);
    },
    renderLayer4({ ctx, W, time }) {
      drawPixelGear(ctx, 48, 154, 16, 8, time * 1.4, "#9fb3db", "#232642");
      drawPixelGear(ctx, W - 48, 154, 16, 8, -time * 1.4, "#9fb3db", "#232642");
      drawPixelBanner(ctx, 78, 52, 14, 34, "#d9264e", "#f7c631", time);
      drawPixelBanner(ctx, W - 92, 52, 14, 34, "#1f4bc4", "#8cf2ff", time + 1.1);
      drawPixelCrowdWave(ctx, 18, 158, 160, 12, time, ropeSpring.value < -15, "#ff7a8a");
      drawPixelCrowdWave(ctx, W - 178, 158, 160, 12, time, ropeSpring.value > 15, "#8cf2ff");
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "ashlar_brick", 0, 190, 196, H - 190, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "ashlar_brick", W - 196, 190, 196, H - 190, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "lava_crust", 196, 214, W - 392, H - 214, {
        frame: Math.floor(time * 5),
        topTrim: "#fff0a6"
      });
    },
    renderLayer6({ drawScanlineReflection }) {
      const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
      drawScanlineReflection(214, 32, 0.34, 1.8, (rCtx) => {
        rCtx.fillStyle = "#fff0a6";
        rCtx.fillRect(cx - 4, 170, 8, 22);
      });
    },
    renderLayer7({ ctx, glowCtx, players, time, vfx, dt }) {
      const ropeOffset = Math.round((ropeSpring.value / 100) * 92);
      const cx = 240 + ropeOffset;
      const ry = 176;

      ctx.fillStyle = "#151329";
      ctx.fillRect(24, ry - 2, 432, 5);
      for (let x = 26; x < 454; x += 4) {
        ctx.fillStyle = x < cx ? "#d9264e" : "#3c84f5";
        ctx.fillRect(x, ry - 1, 3, 3);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(x + 1, ry, 2, 1);
      }

      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(cx - 5, ry - 5, 10, 18);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(cx - 4, ry - 4, 8, 8);
      ctx.fillStyle = ropeSpring.value < -2 ? "#d9264e" : ropeSpring.value > 2 ? "#3c84f5" : "#f78e2c";
      ctx.fillRect(cx - 3, ry + 4, 6, 8 + Math.round(Math.sin(time * 9)));

      const teamA = players.filter((p) => (p.team_id || p.team) === "A").slice(0, 5);
      const teamB = players.filter((p) => (p.team_id || p.team) === "B").slice(0, 5);
      const countA = Math.max(4, teamA.length);
      const countB = Math.max(4, teamB.length);

      for (let i = 0; i < countA; i += 1) {
        const ax = Math.min(182, Math.max(22, 168 - i * 32 + Math.round(ropeOffset * 0.25)));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 180,
          scale: 1.5,
          color: "#d9264e",
          pose: "pull_left",
          anim: time + i * 0.5,
          label: teamA[i]?.display_name || ""
        });
        if (Math.random() < dt * 5) vfx.burstSmoke(ax + 4, 189, 1, { size: 3, color: "#b8c7de", maxLife: 0.35 });
      }

      for (let i = 0; i < countB; i += 1) {
        const bx = Math.max(298, Math.min(458, 312 + i * 32 + Math.round(ropeOffset * 0.25)));
        drawArticulatedAvatar(ctx, glowCtx, {
          x: bx,
          y: 180,
          scale: 1.5,
          color: "#3c84f5",
          pose: "pull_right",
          anim: time + i * 0.5,
          label: teamB[i]?.display_name || ""
        });
        if (Math.random() < dt * 5) vfx.burstSmoke(bx - 4, 189, 1, { size: 3, color: "#b8c7de", maxLife: 0.35 });
      }

      const normRatio = (100 - Math.max(-100, Math.min(100, ropeSpring.value))) / 200;
      drawDiegeticBar(ctx, glowCtx, {
        x: 110,
        y: 244,
        w: 260,
        h: 13,
        ratio: normRatio,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: "CRIMSON",
        valueText: "COBALT",
        segments: 10
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "chains");
    },
    renderLayer9({ setAmbient, addLight, time }) {
      const cx = 240 + Math.round((ropeSpring.value / 100) * 92);
      setAmbient("#1a0d18", 0.28);
      addLight(240, 232, 95, "#f78e2c", 0.85, 0.12);
      addLight(cx, 176, 48, "#fff0a6", 0.8, 0.1);
      addLight(78, 80, 58, "#ff7a8a", 0.45, 0.06);
      addLight(402, 80, 58, "#8cf2ff", 0.45 + Math.sin(time * 3) * 0.04, 0.06);
    }
  };
}

/* =========================================================================
   3. TREBUCHET SIEGE — Golden-Hour Hilltop Castles (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createTrebuchetSiegeMode() {
  let boulders = [];
  let swingA = 0;
  let swingB = 0;

  function launchSide(from, list, stage) {
    const x0 = from === "A" ? 56 : 424;
    const x1 = from === "A" ? 382 : 98;
    stage.audio?.play("boulder_launch", { pan: from === "A" ? -0.6 : 0.6 });
    if (from === "A") swingA = 1;
    else swingB = 1;
    list.forEach((b, idx) => {
      boulders.push({
        from,
        flaming: Boolean(b.flaming),
        t: -idx * 0.08,
        dur: 0.88 + (idx % 3) * 0.06,
        x0,
        y0: 146,
        x1: x1 + ((idx % 3) - 1) * 10,
        y1: 158 + ((idx * 13) % 34),
        arcH: 88 + (idx % 4) * 12
      });
    });
  }

  return {
    pipeline: "PAINTERLY_STORYBOOK",

    onEnter() {
      boulders = [];
      swingA = 0;
      swingB = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "boulder_loaded") {
        stage.audio?.play("winch_ratchet", { pan: ev.team === "A" ? -0.55 : 0.55 });
        stage.vfx.burstSparks(ev.team === "A" ? 56 : 424, 182, 10, { color: ev.flaming ? "#f78e2c" : "#cfe2f5" });
      } else if (ev.type === "catapult_misfire") {
        stage.audio?.play("penalty");
        const mx = ev.team === "A" ? 56 : 424;
        stage.vfx.burstSmoke(mx, 178, 12, { color: "#373154", size: 7 });
        stage.vfx.spawnCallout(mx, 146, "SOOT MISFIRE!", { color: "#f7b977" });
      } else if (ev.type === "trebuchet_volley_launch") {
        const last = stage.snapshot?.room?.mode_state?.last_volley || {};
        if ((last.A || []).length) launchSide("A", last.A, stage);
        if ((last.B || []).length) launchSide("B", last.B, stage);
      }
    },
    step({ dt, stage }) {
      swingA = Math.max(0, swingA - dt * 2.2);
      swingB = Math.max(0, swingB - dt * 2.2);
      const next = [];
      for (const b of boulders) {
        b.t += dt;
        if (b.t >= 0 && Math.random() < dt * 36) {
          const u = Math.min(1, b.t / b.dur);
          const bx = b.x0 + (b.x1 - b.x0) * u;
          const by = b.y0 + (b.y1 - b.y0) * u - Math.sin(u * Math.PI) * b.arcH;
          stage.vfx.burstSmoke(bx, by, 1, { color: b.flaming ? "#f78e2c" : "#8b7e99", size: 4, maxLife: 0.4 });
        }
        if (b.t >= b.dur) {
          stage.audio?.play("boulder_smash", { pan: b.from === "A" ? 0.6 : -0.6 });
          stage.vfx.heavyImpact(b.x1, b.y1, b.flaming ? "#f78e2c" : "#b8c7de", b.flaming ? 1.05 : 0.78, 206);
          stage.vfx.spawnCallout(b.x1, b.y1 - 16, b.flaming ? "CRIT 2X!" : "SMASH!", { color: "#fff0a6" });
        } else {
          next.push(b);
        }
      }
      boulders = next;
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3a4173", "#a85c6b", "#f5c47c"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Golden Setting Sun & Gouache Tuscan Mountain Ridge
      const sunGrad = ctx.createRadialGradient(240, 88, 4, 240, 88, 38);
      sunGrad.addColorStop(0, "#fcf4dc");
      sunGrad.addColorStop(0.5, "#f7c66c");
      sunGrad.addColorStop(1, "rgba(247, 198, 108, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(240, 88, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#5c436b";
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.bezierCurveTo(95, 132, 185, 162, 240, 146);
      ctx.bezierCurveTo(315, 128, 395, 158, W, 136);
      ctx.lineTo(W, 210);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, W, time }) {
      // Rolling Gouache Cypress Hills
      ctx.fillStyle = "#3f6356";
      ctx.beginPath();
      ctx.moveTo(0, 206);
      ctx.quadraticCurveTo(130, 174, 240, 192);
      ctx.quadraticCurveTo(350, 172, W, 204);
      ctx.lineTo(W, 224);
      ctx.lineTo(0, 224);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 6; i += 1) {
        const tx = 152 + i * 35;
        const sway = Math.sin(time * 2 + i) * 2;
        drawGouacheCluster(ctx, tx + sway * 0.5, 182, 6, 16, {
          baseColor: "#2e5749",
          litColor: "#78b88c",
          shadeColor: "#1d3836",
          dabs: 4,
          seed: i
        });
      }
    },
    renderLayer3({ ctx, glowCtx, H, time }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 82, 200 + Math.sin(time * 0.5) * 18, H, 32, 140, "#ffd88a", 0.18);
    },
    renderLayer4({ ctx, time }) {
      // Fluttering Gouache Silk Castle Pennants
      const drawPennant = (px, py, col) => {
        const wv = Math.sin(time * 5 + px) * 3.5;
        ctx.strokeStyle = "#2b1d2e";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + 24);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(px, py + 1);
        ctx.quadraticCurveTo(px + 10, py + 4 + wv, px + 18, py + 6 - wv * 0.6);
        ctx.lineTo(px, py + 11);
        ctx.closePath();
        ctx.fill();
      };
      drawPennant(86, 88, "#e04868");
      drawPennant(394, 88, "#3f84e5");
    },
    renderLayer5({ ctx, glowCtx, W, H, modeState, time }) {
      // Sunlit Meadow Turf & Hand-Inked Stone Keeps
      const turf = ctx.createLinearGradient(0, 204, 0, H);
      turf.addColorStop(0, "#68b074");
      turf.addColorStop(0.28, "#3e7553");
      turf.addColorStop(1, "#2a3b38");
      ctx.fillStyle = turf;
      ctx.fillRect(0, 204, W, H - 204);

      const keeps = modeState.keeps || {
        A: { wall_hp: 120, blocks: 12, crystal_hp: 60 },
        B: { wall_hp: 120, blocks: 12, crystal_hp: 60 }
      };

      const drawCastle = (tk, towerX, wallX, gemCol, roofCol) => {
        const k = keeps[tk] || { blocks: 12, crystal_hp: 60 };
        drawTexturedBevelPanel(ctx, towerX - 23, 112, 46, 92, {
          baseColor: "#8c8278",
          litColor: "#cfc3b4",
          textureId: "watercolor_paper",
          textureAlpha: 0.3,
          radius: 3,
          rivets: false,
          outline: "#241d36"
        });
        // Storybook conical slate roof
        ctx.fillStyle = roofCol;
        ctx.strokeStyle = "#241d36";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(towerX - 27, 114);
        ctx.lineTo(towerX, 88);
        ctx.lineTo(towerX + 27, 114);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Arched oak gate
        ctx.fillStyle = "#3b261d";
        ctx.beginPath();
        ctx.moveTo(towerX - 8, 204);
        ctx.lineTo(towerX - 8, 182);
        ctx.arc(towerX, 182, 8, Math.PI, 0);
        ctx.lineTo(towerX + 8, 204);
        ctx.closePath();
        ctx.fill();

        if ((k.crystal_hp ?? 60) > 0) {
          const pulse = 1 + Math.sin(time * 4) * 0.08;
          ctx.save();
          ctx.translate(towerX, 148);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = gemCol;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(7, 0);
          ctx.lineTo(0, 10);
          ctx.lineTo(-7, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          if (glowCtx) {
            glowCtx.fillStyle = hexAlpha(gemCol, 0.45);
            glowCtx.beginPath();
            glowCtx.arc(towerX, 148, 12, 0, Math.PI * 2);
            glowCtx.fill();
          }
        }

        const blkCount = Math.max(0, Number(k.blocks) ?? 12);
        for (let b = 0; b < blkCount; b += 1) {
          const col = b % 2;
          const row = Math.floor(b / 2);
          drawTexturedBevelPanel(ctx, wallX + col * 13, 192 - row * 12, 12, 11, {
            baseColor: "#9c9184",
            textureId: "watercolor_paper",
            radius: 2,
            rivets: false,
            outline: "#241d36"
          });
        }
      };

      drawCastle("A", 86, 116, "#e06bf2", "#b83b56");
      drawCastle("B", 394, 340, "#5be0a6", "#2f6bc4");
    },
    renderLayer6({ ctx }) {
      ctx.fillStyle = "rgba(22, 18, 36, 0.34)";
      ctx.beginPath();
      ctx.ellipse(48, 205, 18, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(432, 205, 18, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const qA = (modeState.queued_volley?.A || []).length || Number(modeState.loaded_a) || 0;
      const qB = (modeState.queued_volley?.B || []).length || Number(modeState.loaded_b) || 0;

      const drawTrebuchet = (cx, swing, queued, facingRight) => {
        const dir = facingRight ? 1 : -1;
        drawTexturedBevelPanel(ctx, cx - 16, 198, 32, 6, { baseColor: "#6e4427", textureId: "oak_wood", radius: 2, rivets: false });
        drawTexturedBevelPanel(ctx, cx - 4, 166, 8, 34, { baseColor: "#875634", textureId: "oak_wood", radius: 2, rivets: true });

        const tipX = cx - dir * (22 - swing * 38);
        const tipY = 182 - swing * 34;
        const boxX = cx + dir * 12;
        const boxY = 162 + swing * 18;
        ctx.strokeStyle = "#a66c43";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(boxX, boxY - 6);
        ctx.stroke();

        drawTexturedBevelPanel(ctx, boxX - 6, boxY, 12, 12, { baseColor: "#6c6574", radius: 2, rivets: false });
        if (queued > 0) {
          ctx.fillStyle = "#f78e2c";
          ctx.beginPath();
          ctx.arc(tipX, tipY, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawTrebuchet(48, swingA, qA, true);
      drawTrebuchet(432, swingB, qB, false);

      const sootMap = modeState.soot_players || {};
      players.slice(0, 6).forEach((p, i) => {
        const isA = (p.team_id || p.team) !== "B";
        const ax = isA ? 20 + (i >> 1) * 18 : 460 - (i >> 1) * 18;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 196,
          scale: 1.18,
          color: isA ? "#e04868" : "#3f84e5",
          soot: Boolean(sootMap[String(p.login_id || "").toLowerCase()]),
          anim: time + i
        });
      });

      for (const b of boulders) {
        if (b.t < 0) continue;
        const u = Math.min(1, b.t / b.dur);
        const bx = b.x0 + (b.x1 - b.x0) * u;
        const by = b.y0 + (b.y1 - b.y0) * u - Math.sin(u * Math.PI) * b.arcH;
        ctx.fillStyle = b.flaming ? "#f78e2c" : "#756d82";
        ctx.beginPath();
        ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
        ctx.fill();
        if (b.flaming) {
          ctx.fillStyle = "#fcf4dc";
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const kA = modeState.keeps?.A || { wall_hp: modeState.hp_a ?? 120, crystal_hp: 60 };
      const kB = modeState.keeps?.B || { wall_hp: modeState.hp_b ?? 120, crystal_hp: 60 };
      drawDiegeticBar(ctx, glowCtx, {
        x: 24,
        y: 244,
        w: 168,
        h: 12,
        ratio: (kA.wall_hp + (kA.crystal_hp ?? 60)) / 180,
        colorA: "#d9435f",
        colorB: "#f79489",
        label: `RED KEEP (${qA})`
      });
      drawDiegeticBar(ctx, glowCtx, {
        x: 288,
        y: 244,
        w: 168,
        h: 12,
        ratio: (kB.wall_hp + (kB.crystal_hp ?? 60)) / 180,
        colorA: "#2f6bc4",
        colorB: "#8cf2ff",
        label: `BLUE KEEP (${qB})`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#211630", 0.18);
      addLight(240, 88, 125, "#ffd584", 0.72, 0.03);
      addLight(86, 150, 56, "#ff8ca3", 0.65, 0.09);
      addLight(394, 150, 56, "#8cf2ff", 0.65, 0.09);
    }
  };
}

/* =========================================================================
   4. DRAGON BOAT SPRINT — Victoria Harbour Festival Course (PIXEL_HD2D)
   ========================================================================= */
function createDragonBoatMode() {
  const laneSprings = {
    A: new Spring1D(0.1, 95, 15),
    B: new Spring1D(0.1, 95, 15),
    C: new Spring1D(0.1, 95, 15),
    D: new Spring1D(0.1, 95, 15)
  };

  function drawDragonBoats(ctx, modeState, time, H) {
    const teams = modeState.teams_meta?.length
      ? modeState.teams_meta
      : [
          { id: "A", name: "Crimson", color: "#d9264e" },
          { id: "B", name: "Jade", color: "#1fb879" }
        ];
    const riverTop = 114;
    const laneH = (H - riverTop - 20) / teams.length;

    teams.forEach((tm, idx) => {
      const ratio = Math.max(0, Math.min(1, laneSprings[tm.id]?.value || 0));
      const bx = Math.round(62 + ratio * 340);
      const by = Math.round(riverTop + (idx + 0.5) * laneH);
      const oarFrame = Math.floor(time * 9 + idx) % 6;

      ctx.fillStyle = "#bef8ff";
      ctx.fillRect(bx - 42, by - 1, 16, 2);
      ctx.fillRect(bx - 52, by - 3 + (oarFrame % 2), 8, 1);

      fillTiledRect(ctx, "wood_grain", bx - 26, by - 4, 52, 8, { topTrim: tm.color, borderInk: true });
      ctx.fillStyle = tm.color;
      ctx.fillRect(bx + 26, by - 9, 7, 7);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(bx + 30, by - 8, 2, 2);
      drawPixelBanner(ctx, bx - 30, by - 14, 6, 10, tm.color, "#f7c631", time + idx);

      const oarShift = (oarFrame % 3) - 1;
      for (let r = -2; r <= 1; r += 1) {
        const rx = bx + r * 9;
        ctx.fillStyle = "#fae3b4";
        ctx.fillRect(rx - 1, by - 7, 3, 3);
        ctx.fillStyle = tm.color;
        ctx.fillRect(rx - 2, by - 4, 4, 3);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(rx + oarShift, by + 2, 2, 7);
      }
    });
  }

  return {
    pipeline: "PIXEL_HD2D",
    onEnter() {
      for (const s of Object.values(laneSprings)) s.snap(0.1);
    },
    onEvent(ev, stage) {
      if (ev.type === "oar_stroke") {
        stage.audio?.play("oar_splash");
      } else if (ev.type === "dragon_sync_wave") {
        stage.audio?.play("sync_drum");
        stage.vfx.addTrauma(0.32);
        stage.vfx.spawnShockwave(240, 175, { color: "#fff0a6", endSize: 85 });
        stage.vfx.spawnCallout(240, 130, `TEAM ${ev.team} SYNC WAVE!`, { color: "#fff0a6" });
      }
    },
    step({ modeState, dt, vfx, H }) {
      const lanes = modeState.lanes || {};
      const boatsArr = Array.isArray(modeState.boats) ? modeState.boats : null;
      const teams = modeState.teams_meta?.length ? modeState.teams_meta : [{ id: "A" }, { id: "B" }];
      const laneH = (H - 134) / teams.length;
      teams.forEach((tm, idx) => {
        const previewBoat = boatsArr ? boatsArr[idx] : null;
        const dist = previewBoat ? Number(previewBoat.dist) || 40 : Number(lanes[tm.id]?.distance) || 0;
        const target = previewBoat ? 100 : Math.max(1, Number(lanes[tm.id]?.target_distance) || 1000);
        laneSprings[tm.id].setTarget(dist / target);
        laneSprings[tm.id].step(dt);
        if (Math.random() < dt * 8) {
          const bx = 62 + laneSprings[tm.id].value * 340;
          const by = 114 + (idx + 0.5) * laneH;
          vfx.burstLiquid(bx, by + 4, 2, { color: "#bef8ff", speed: 45, maxLife: 0.3 });
        }
      });
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.harbour_dawn.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 102, 46, 0.8, "#263e63", "#5c7ca3", time * 1.2);
    },
    renderLayer2({ ctx, W }) {
      for (let x = 22; x < W; x += 38) {
        const bh = 14 + ((x * 7) % 24);
        fillTiledRect(ctx, "riveted_steel", x, 104 - bh, 18, bh, { topTrim: "#8cf2ff" });
      }
    },
    renderLayer3({ ctx, W, H, time }) {
      drawPixelCloudBank(ctx, W, 34, time, "#ffe9b8", "#f6a97a", "#8c5878", 4);
      drawBayerLightCone(ctx, 360, 0, 290, H, 22, 95, "#ffe9b8", 0.13);
    },
    renderLayer4({ ctx, W, time }) {
      fillTiledRect(ctx, "dark_timber", 0, 102, W, 12, { topTrim: "#c77d46", borderInk: true });
      for (let lx = 24; lx < W; lx += 54) {
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx, 94 + Math.round(Math.sin(time * 3 + lx)), 5, 6);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx + 1, 96 + Math.round(Math.sin(time * 3 + lx)), 3, 2);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      fillTiledRect(ctx, "caustic_water", 0, 114, W, H - 114, {
        frame: Math.floor(time * 6),
        scrollX: -time * 18,
        topTrim: "#bef8ff"
      });
      for (let y = 118; y < H - 18; y += 10) {
        ctx.fillStyle = (y / 10) % 2 === 0 ? "#fff0a6" : "#d9264e";
        ctx.fillRect(426, y, 5, 5);
      }
    },
    renderLayer6({ modeState, time, H, drawScanlineReflection }) {
      drawScanlineReflection(124, 34, 0.25, 1.8, (rCtx) => {
        drawDragonBoats(rCtx, modeState, time, H);
      });
    },
    renderLayer7({ ctx, modeState, time, H }) {
      drawDragonBoats(ctx, modeState, time, H);
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight, W }) {
      setAmbient("#122238", 0.18);
      for (let lx = 24; lx < W; lx += 108) {
        addLight(lx + 2, 98, 36, "#ffb36b", 0.62, 0.08);
      }
    }
  };
}

/* =========================================================================
   5. GRAVITY PEGBOARD — Neon-Brass Tokyo Pachinko Cabinet (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createGravityPegboardMode() {
  const pegs = [];
  for (let r = 0; r < 6; r += 1) {
    const cols = r % 2 === 0 ? 7 : 6;
    const sx = 240 - ((cols - 1) * 24) * 0.5;
    for (let c = 0; c < cols; c += 1) {
      pegs.push({ x: sx + c * 24, y: 68 + r * 22, lit: 0 });
    }
  }
  let orbs = [];
  const SLOTS = [10, 25, 50, 100, 50, 25, 10];

  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEnter() {
      orbs = [];
    },
    onEvent(ev, stage) {
      if (ev.type === "orb_queued") {
        stage.audio?.play("peg_chime");
      } else if (ev.type === "pegboard_drop") {
        const drop = stage.snapshot?.room?.mode_state?.last_drop;
        if (!drop) return;
        for (const tk of ["A", "B"]) {
          (drop.drops?.[tk] || []).forEach((item, idx) => {
            orbs.push({
              team: tk,
              golden: Boolean(item.golden),
              points: item.points,
              x: (tk === "A" ? 210 : 270) + (Math.random() - 0.5) * 24,
              y: 44 - idx * 8,
              vx: (Math.random() - 0.5) * 24,
              vy: 12,
              targetX: 240 + (item.slot - 3) * 24
            });
          });
        }
      }
    },
    step({ dt, stage, isPreview }) {
      for (const peg of pegs) peg.lit = Math.max(0, peg.lit - dt * 3.5);
      if (isPreview && orbs.length < 3 && Math.random() < dt * 3) {
        orbs.push({
          team: Math.random() > 0.5 ? "A" : "B",
          golden: Math.random() > 0.55,
          points: 50,
          x: 220 + Math.random() * 40,
          y: 42,
          vx: (Math.random() - 0.5) * 20,
          vy: 14,
          targetX: 240 + (Math.floor(Math.random() * 5) - 2) * 24
        });
      }
      const keep = [];
      for (const o of orbs) {
        o.vy += 210 * dt;
        o.vx = o.vx * 0.98 + (o.targetX - o.x) * 1.6 * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        for (const peg of pegs) {
          const dx = o.x - peg.x;
          const dy = o.y - peg.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.01 && d < 7) {
            o.x = peg.x + (dx / d) * 7;
            o.y = peg.y + (dy / d) * 7;
            o.vx = (dx / d) * 52 + (o.targetX - o.x) * 0.5;
            o.vy = -Math.abs(o.vy) * 0.48;
            if (peg.lit < 0.2 && !isPreview) stage.audio?.play("peg_chime");
            peg.lit = 1;
            stage.vfx.burstSparks(peg.x, peg.y, 4, { color: "#fae69e", speed: 60, maxLife: 0.2 });
          }
        }
        if (o.y >= 216) {
          stage.vfx.burstConfetti(o.x, 216, o.golden ? 14 : 6);
          if (!isPreview) stage.vfx.spawnCallout(o.x, 202, `+${o.points}`, { color: o.golden ? "#fff0a6" : "#8cf2ff" });
        } else {
          keep.push(o);
        }
      }
      orbs = keep;
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#1b122e", "#2d1d4a", "#4a2759"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 18; x < W; x += 72) {
        drawTexturedBevelPanel(ctx, x, 64, 42, 165, {
          baseColor: "#242242",
          textureId: "brushed_metal",
          radius: 5,
          rivets: true
        });
      }
    },
    renderLayer2({ ctx, time }) {
      drawBrassWheel(ctx, 92, 135, 19, 10, time * 2.1, "#f2c45a", "#4f321e");
      drawBrassWheel(ctx, 388, 135, 19, 10, -time * 2.1, "#f2c45a", "#4f321e");
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 12, 240, H, 120, 210, "#ff9de6", 0.14);
    },
    renderLayer4({ ctx, time }) {
      for (let i = 0; i < 15; i += 1) {
        const lit = (i + Math.floor(time * 8)) % 2 === 0;
        ctx.fillStyle = lit ? "#fdf6e2" : "#e84a5f";
        ctx.beginPath();
        ctx.arc(138 + i * 14.5, 24, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer5({ ctx, modeState }) {
      // Varnished Oak & Brass Cabinet Frame
      drawTexturedBevelPanel(ctx, 126, 16, 228, 236, {
        baseColor: "#824e2c",
        litColor: "#c98b56",
        textureId: "oak_wood",
        textureAlpha: 0.34,
        radius: 8,
        rivets: true
      });
      // Deep Enamel Indigo Playfield + Glass Glare Streak
      traceRoundRect(ctx, 138, 32, 204, 204, 5);
      ctx.fillStyle = "#161233";
      ctx.fill();

      for (const peg of pegs) {
        ctx.fillStyle = peg.lit > 0.1 ? "#fdf6e2" : "#f2c45a";
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, peg.lit > 0.1 ? 3.1 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      SLOTS.forEach((v, idx) => {
        const sx = 240 + (idx - 3) * 24;
        drawTexturedBevelPanel(ctx, sx - 11, 214, 22, 18, {
          baseColor: v === 100 ? "#c98a2c" : "#2b3b5e",
          textureId: "brushed_metal",
          radius: 3,
          rivets: false
        });
      });

      drawTexturedBevelPanel(ctx, 18, 96, 86, 68, { baseColor: "#4a2736", textureId: "oak_wood", radius: 5 });
      drawTexturedBevelPanel(ctx, 376, 96, 86, 68, { baseColor: "#223659", textureId: "oak_wood", radius: 5 });
      drawDiegeticBar(ctx, null, {
        x: 22,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: `R:${modeState.team_scores?.A ?? modeState.score_a ?? 0}`
      });
      drawDiegeticBar(ctx, null, {
        x: 380,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#1f4bc4",
        colorB: "#8cf2ff",
        label: `B:${modeState.team_scores?.B ?? modeState.score_b ?? 0}`
      });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(236, 16, 0.22, 0.8, (rCtx) => {
        rCtx.fillStyle = "#fae69e";
        rCtx.fillRect(150, 216, 180, 14);
      });
    },
    renderLayer7({ ctx, glowCtx }) {
      for (const o of orbs) {
        const col = o.golden ? "#fad02c" : o.team === "A" ? "#ff6b8b" : "#5ec8f8";
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fdf6e2";
        ctx.beginPath();
        ctx.arc(o.x - 1.3, o.y - 1.3, 1.3, 0, Math.PI * 2);
        ctx.fill();
        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(col, 0.55);
          glowCtx.beginPath();
          glowCtx.arc(o.x, o.y, 8, 0, Math.PI * 2);
          glowCtx.fill();
        }
      }
      // Diagonal Cabinet Glass Specular Glare Streak
      ctx.save();
      ctx.fillStyle = "rgba(253, 246, 226, 0.07)";
      ctx.beginPath();
      ctx.moveTo(152, 32);
      ctx.lineTo(186, 32);
      ctx.lineTo(142, 168);
      ctx.lineTo(138, 128);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#140c29", 0.22);
      addLight(240, 130, 118, "#ff9de6", 0.65, 0.05);
      for (const o of orbs) {
        addLight(o.x, o.y, 24, o.golden ? "#fae69e" : "#8cf2ff", 0.78, 0);
      }
    }
  };
}

/* =========================================================================
   6. REACTOR OVERLOAD — Magnetic Plasma Containment Bay (NEON_HYPER_ARCADE)
   ========================================================================= */
function createReactorOverloadMode() {
  let beamTimer = 0;
  let beamFrom = "A";

  return {
    pipeline: "NEON_HYPER_ARCADE",
    onEnter() {
      beamTimer = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "core_charge") {
        stage.audio?.play("charge_sweep");
      } else if (ev.type === "coolant_leak") {
        stage.audio?.play("steam_hiss");
        stage.vfx.burstSmoke(ev.team === "A" ? 124 : 356, 142, 14, { color: "#cfe2f5", size: 6 });
      } else if (ev.type === "reactor_beam_fire") {
        beamTimer = 0.75;
        beamFrom = ev.from || "A";
        stage.audio?.play("reactor_blast");
        const hx = ev.to === "A" ? 124 : 356;
        stage.vfx.heavyImpact(hx, 142, beamFrom === "A" ? "#f78e2c" : "#14c2e8", 1.2, 206);
        stage.vfx.spawnCallout(hx, 102, "ARMOR SHATTERED!", { color: "#fff0a6" });
      }
    },
    step({ dt, modeState, vfx }) {
      if (beamTimer > 0) beamTimer = Math.max(0, beamTimer - dt);
      if (Math.random() < dt * 10) {
        const side = Math.random() > 0.5 ? 124 : 356;
        vfx.spawnLightning(side - 18, 142, side + 18, 142 + (Math.random() - 0.5) * 24, {
          color: side < 240 ? "#fad02c" : "#14c2e8",
          thickness: 1.4,
          maxLife: 0.12
        });
      }
      if ((Number(modeState.cores?.A?.charge ?? modeState.charge_a) || 0) > 40 && Math.random() < dt * 8) {
        vfx.burstSmoke(104, 102, 1, { color: "#cfe2f5", vy: -38 });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "NEON_HYPER_ARCADE", ["#090c20", "#131b42", "#222c63"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 24; x < W; x += 64) {
        drawTexturedBevelPanel(ctx, x, 30, 44, 174, {
          baseColor: "#151d3b",
          textureId: "neon_circuit",
          radius: 3,
          rivets: false
        });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 0, 74, W, 10, { baseColor: "#263359", radius: 0 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 124, 10, 124, H, 18, 84, "#ffb36b", 0.18);
      drawSmoothVolumetricCone(ctx, glowCtx, 356, 10, 356, H, 18, 84, "#14c2e8", 0.18);
    },
    renderLayer4({ ctx, time }) {
      // Central Rotating Magnetic Containment Turbine
      ctx.save();
      ctx.translate(240, 142);
      ctx.rotate(time * 1.6);
      ctx.strokeStyle = "#3f558c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
        ctx.stroke();
      }
      ctx.restore();
    },
    renderLayer5({ ctx, glowCtx, W, H, time }) {
      drawHolographicGrid(ctx, glowCtx, W, H, 202, time, "#14c2e8", 22);
      // Hazard Chevron Strip
      for (let x = 0; x < W; x += 18) {
        ctx.fillStyle = (x / 18) % 2 === 0 ? "#fad02c" : "#15132e";
        ctx.fillRect(x, 202, 9, 4);
      }
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 28, 0.28, 1.2, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.beginPath();
        rCtx.arc(124, 142, 18, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.fillStyle = "#14c2e8";
        rCtx.beginPath();
        rCtx.arc(356, 142, 18, 0, Math.PI * 2);
        rCtx.fill();
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cores?.A || { charge: modeState.charge_a ?? 55, armor: modeState.plates_a ?? 3 };
      const cB = modeState.cores?.B || { charge: modeState.charge_b ?? 50, armor: modeState.plates_b ?? 3 };

      const drawCore = (cx, core, outerCol, innerCol, isLeft, title) => {
        const charge = Math.min(100, Math.max(0, Number(core.charge) || 0));
        const rad = 16 + (charge / 100) * 10 + Math.sin(time * 7) * 1.5;

        drawTexturedBevelPanel(ctx, cx - 28, 184, 56, 18, { baseColor: "#1d274a", radius: 3 });
        drawTexturedBevelPanel(ctx, cx - 26, 94, 52, 12, { baseColor: "#1d274a", radius: 3 });

        // Twin Rotating Magnetic Gyro Rings
        ctx.save();
        ctx.translate(cx, 142);
        ctx.strokeStyle = innerCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 6, (rad + 6) * 0.42, time * 2.4 * (isLeft ? 1 : -1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 5, (rad + 5) * 0.42, -time * 1.9 * (isLeft ? 1 : -1), 0, Math.PI * 2);
        ctx.stroke();

        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rad);
        g.addColorStop(0, "#fdf6e2");
        g.addColorStop(0.45, innerCol);
        g.addColorStop(1, outerCol);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (glowCtx) {
          glowCtx.fillStyle = hexAlpha(outerCol, 0.55);
          glowCtx.beginPath();
          glowCtx.arc(cx, 142, rad + 10, 0, Math.PI * 2);
          glowCtx.fill();
        }

        // 3 Holographic Armor Shields
        const dir = isLeft ? 1 : -1;
        for (let p = 0; p < 3; p += 1) {
          const px = cx + dir * (38 + p * 8);
          const intact = p < (Number(core.armor) ?? 3);
          ctx.strokeStyle = intact ? innerCol : "#252c4d";
          ctx.lineWidth = intact ? 2.6 : 1.2;
          ctx.beginPath();
          ctx.moveTo(px, 114 + p * 4);
          ctx.lineTo(px + dir * 4, 142);
          ctx.lineTo(px, 170 - p * 4);
          ctx.stroke();
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 78,
          y: 242,
          w: 156,
          h: 13,
          ratio: charge / 100,
          colorA: outerCol,
          colorB: innerCol,
          label: title,
          valueText: `${charge}% | ${core.armor ?? 3}A`
        });
      };

      drawCore(124, cA, "#f78e2c", "#fad02c", true, "AMBER");
      drawCore(356, cB, "#14c2e8", "#9bf8ff", false, "CYAN");

      if (beamTimer > 0) {
        const col = beamFrom === "A" ? "#f78e2c" : "#14c2e8";
        const bh = Math.max(3, 18 * (beamTimer / 0.75));
        ctx.fillStyle = col;
        ctx.fillRect(136, 142 - bh * 0.5, 208, bh);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(136, 142 - bh * 0.22, 208, bh * 0.44);
        if (glowCtx) {
          glowCtx.fillStyle = col;
          glowCtx.fillRect(136, 142 - bh, 208, bh * 2);
        }
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      setAmbient("#090d22", 0.28);
      addLight(124, 142, 72 + (Number(modeState.cores?.A?.charge) || 0) * 0.3, "#ffb36b", 0.85, 0.08);
      addLight(356, 142, 72 + (Number(modeState.cores?.B?.charge) || 0) * 0.3, "#8cf2ff", 0.85, 0.08);
      if (beamTimer > 0) addLight(240, 142, 130, "#fdf6e2", 0.95, 0);
    }
  };
}

/* =========================================================================
   7. MECHA HANGAR CLASH — Rain-Lit Steel Truss Bay (BRUSHED_TACTILE_DIORAMA)
   ========================================================================= */
function createMechaHangarMode() {
  let clashTimer = 0;

  return {
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    onEnter() {
      clashTimer = 0;
    },
    onEvent(ev, stage) {
      const mx = ev.team === "A" ? 132 : 348;
      if (ev.type === "mecha_part_welded") {
        stage.audio?.play("mech_clang");
        stage.vfx.burstSparks(mx, 138, 28, { color: "#fff0a6", speed: 150, groundY: 204 });
        stage.vfx.addTrauma(0.28);
        stage.vfx.spawnCallout(mx, 88, `TIER ${ev.tier}!`, { color: "#fff0a6" });
      } else if (ev.type === "mecha_weld_progress") {
        stage.audio?.play("weld_spark");
        stage.vfx.burstSparks(mx, 142, 12, { color: "#f78e2c", groundY: 204 });
      } else if (ev.type === "mecha_final_clash") {
        clashTimer = 2.4;
        stage.audio?.play("reactor_blast");
        stage.vfx.heavyImpact(240, 140, "#f78e2c", 1.25, 204);
      }
    },
    step({ dt, vfx, W, H }) {
      if (clashTimer > 0) clashTimer = Math.max(0, clashTimer - dt);
      if (Math.random() < dt * 20) vfx.spawnWeather(W, H, "rain", 2, { groundY: 204 });
      if (Math.random() < dt * 12) {
        vfx.burstSparks(Math.random() > 0.5 ? 132 : 348, 96, 2, { color: "#fff0a6", speed: 70, groundY: 204 });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "BRUSHED_TACTILE_DIORAMA", ["#111729", "#1f2a47", "#36466b"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      for (let x = 24; x < W; x += 56) {
        drawTexturedBevelPanel(ctx, x, 38, 34, 162, {
          baseColor: "#1d253d",
          textureId: "brushed_metal",
          radius: 3,
          rivets: true
        });
      }
    },
    renderLayer2({ ctx, W }) {
      drawTexturedBevelPanel(ctx, 0, 32, W, 14, { baseColor: "#334163", textureId: "brushed_metal", radius: 0 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 132, 46, 132, H, 20, 92, "#ffd275", 0.16);
      drawSmoothVolumetricCone(ctx, glowCtx, 348, 46, 348, H, 20, 92, "#8cf2ff", 0.16);
    },
    renderLayer4({ ctx, time }) {
      for (const baseX of [132, 348]) {
        const cx = baseX + Math.sin(time * 2.1 + baseX) * 16;
        drawTexturedBevelPanel(ctx, cx - 12, 46, 24, 11, { baseColor: "#c99236", radius: 2 });
        ctx.strokeStyle = "#9fb3db";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, 57);
        ctx.lineTo(cx, 82);
        ctx.stroke();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 0, 204, W, H - 204, { baseColor: "#26304a", textureId: "brushed_metal", radius: 0 });
      drawTexturedBevelPanel(ctx, 82, 196, 100, 10, { baseColor: "#9c4f24", radius: 2 });
      drawTexturedBevelPanel(ctx, 298, 196, 100, 10, { baseColor: "#24549c", radius: 2 });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 26, 0.24, 1.3, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.fillRect(112, 120, 40, 76);
        rCtx.fillStyle = "#3c84f5";
        rCtx.fillRect(328, 120, 40, 76);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, vfx, time }) {
      const mA = modeState.mechs?.A || { tier: modeState.tier_a ?? 3, part_points: modeState.progress_a ?? 2, power: 140 };
      const mB = modeState.mechs?.B || { tier: modeState.tier_b ?? 3, part_points: modeState.progress_b ?? 2, power: 120 };

      const drawMech = (cx, mech, armorCol, visorCol, facingRight, label) => {
        const tier = Math.max(0, Number(mech.tier) || 0);
        const dir = facingRight ? 1 : -1;
        const bob = Math.sin(time * 3 + cx) * 1.2;

        ctx.save();
        ctx.globalAlpha = tier >= 1 ? 1 : 0.28;
        drawTexturedBevelPanel(ctx, cx - 19, 158, 15, 38, { baseColor: armorCol, radius: 3 });
        drawTexturedBevelPanel(ctx, cx + 4, 158, 15, 38, { baseColor: armorCol, radius: 3 });

        ctx.globalAlpha = tier >= 2 ? 1 : 0.24;
        drawTexturedBevelPanel(ctx, cx - 25, 118 + bob, 50, 42, { baseColor: armorCol, radius: 5 });

        if (tier >= 3) {
          ctx.globalAlpha = 1;
          drawTexturedBevelPanel(ctx, cx + dir * 23 - 7, 122 + bob, 14, 36, { baseColor: "#3f4f73", radius: 3 });
        }
        if (tier >= 4) {
          drawTexturedBevelPanel(
            ctx,
            facingRight ? cx - 6 : cx - 28,
            105 + bob,
            34,
            10,
            { baseColor: "#c99236", radius: 2 }
          );
        }

        ctx.globalAlpha = tier >= 2 ? 1 : 0.22;
        drawTexturedBevelPanel(ctx, cx - 13, 97 + bob, 26, 21, { baseColor: armorCol, radius: 4 });
        ctx.fillStyle = visorCol;
        ctx.fillRect(cx - 8, 105 + bob, 16, 4);
        if (tier >= 5) {
          ctx.fillStyle = "#fdf6e2";
          ctx.beginPath();
          ctx.arc(cx, 138 + bob, 6.5, 0, Math.PI * 2);
          ctx.fill();
          if (glowCtx) {
            glowCtx.fillStyle = visorCol;
            glowCtx.beginPath();
            glowCtx.arc(cx, 138 + bob, 12, 0, Math.PI * 2);
            glowCtx.fill();
          }
        }
        ctx.restore();

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 78,
          y: 242,
          w: 156,
          h: 13,
          ratio: tier >= 5 ? 1 : Math.max(0, Number(mech.part_points) || 0) / 5,
          colorA: armorCol,
          colorB: visorCol,
          label: `${label} T${tier}/5`,
          valueText: `${mech.power || 0}P`,
          segments: 5
        });
      };

      drawMech(132, mA, "#d96b27", "#fae69e", true, "TITAN");
      drawMech(348, mB, "#2b68c4", "#8cf2ff", false, "AEGIS");

      if (clashTimer > 0 || modeState.duel_result) {
        vfx.spawnLightning(156, 138, 240, 138, { color: "#f78e2c", thickness: 2, maxLife: 0.08 });
        vfx.spawnLightning(324, 138, 240, 138, { color: "#8cf2ff", thickness: 2, maxLife: 0.08 });
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0e1524", 0.26);
      addLight(132, 126, 76, "#ffd275", 0.8, 0.08);
      addLight(348, 126, 76, "#8cf2ff", 0.8, 0.08);
    }
  };
}

/* =========================================================================
   8. POTION CAULDRON — Enchanted Glass Greenhouse (PAINTERLY_STORYBOOK)
   ========================================================================= */
function createPotionCauldronMode() {
  const fillA = new Spring1D(0.25, 110, 15);
  const fillB = new Spring1D(0.25, 110, 15);

  return {
    pipeline: "PAINTERLY_STORYBOOK",
    onEnter() {
      fillA.snap(0.25);
      fillB.snap(0.25);
    },
    onEvent(ev, stage) {
      const cx = ev.team === "A" ? 142 : 338;
      if (ev.type === "ingredient_drop") {
        stage.audio?.play("bubble_pop");
        stage.vfx.burstLiquid(cx, 152, 12, { color: ev.team === "A" ? "#e8cdfc" : "#8cf0b6", glow: true });
      } else if (ev.type === "sour_slime") {
        stage.audio?.play("slime_splat");
        stage.vfx.burstLiquid(cx, 140, 20, { color: "#8cf0b6", glow: true });
        stage.vfx.spawnCallout(cx, 112, "SOUR SLIME!", { color: "#8cf0b6" });
      } else if (ev.type === "potion_brewed") {
        stage.audio?.play("potion_overflow");
        stage.vfx.heavyImpact(cx, 142, ev.team === "A" ? "#9e4ef2" : "#1fb879", 0.95, 206);
        stage.vfx.spawnCallout(cx, 102, `POTION #${ev.brewed}!`, { color: "#fff0a6" });
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      fillA.setTarget(Math.max(0.14, (Number(modeState.cauldrons?.A?.fill ?? modeState.fill_a) || 0) / 100));
      fillB.setTarget(Math.max(0.14, (Number(modeState.cauldrons?.B?.fill ?? modeState.fill_b) || 0) / 100));
      fillA.step(dt);
      fillB.step(dt);
      if (Math.random() < dt * 9) {
        vfx.spawnWeather(W, H, "fireflies", 1, { color: "#9ef7d4" });
      }
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#221738", "#3b2c5e", "#63497d"], tension, time);
    },
    renderLayer1({ ctx, W }) {
      // Twilight Rolling Hills seen through Greenhouse Glass
      ctx.fillStyle = "#261e45";
      ctx.beginPath();
      ctx.moveTo(0, 182);
      ctx.quadraticCurveTo(120, 146, 240, 168);
      ctx.quadraticCurveTo(360, 144, W, 178);
      ctx.lineTo(W, 210);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
    },
    renderLayer2({ ctx, W }) {
      // Arched Wrought-Iron & Timber Greenhouse Mullions + Oak Potion Shelf
      ctx.strokeStyle = "#3b3554";
      ctx.lineWidth = 5;
      for (let x = 24; x < W; x += 108) {
        ctx.beginPath();
        ctx.moveTo(x, 200);
        ctx.lineTo(x, 54);
        ctx.arc(x + 54, 54, 54, Math.PI, 0);
        ctx.stroke();
      }
      drawTexturedBevelPanel(ctx, 24, 76, W - 48, 7, { baseColor: "#70452a", textureId: "oak_wood", radius: 2 });
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 142, 16, 142, H, 18, 78, "#e8cdfc", 0.14);
      drawSmoothVolumetricCone(ctx, glowCtx, 338, 16, 338, H, 18, 78, "#9ef7d4", 0.14);
    },
    renderLayer4({ ctx, glowCtx, time }) {
      // Bubbling Glass Shelf Vials, Hanging Herbs & Central Candle Lantern
      for (let i = 0; i < 9; i += 1) {
        const vx = 44 + i * 46;
        const col = i % 2 === 0 ? "#cfa8f8" : "#7be3b5";
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(vx, 71, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(vx - 1.5, 63, 3, 5);

        drawGouacheCluster(ctx, vx + 18 + Math.sin(time * 2 + i) * 1.5, 24, 9, 13, {
          baseColor: "#3e7d63",
          litColor: "#8bd4a8",
          dabs: 4,
          seed: i
        });
      }
      // Flickering Brass Candle Sconce
      const fl = 1 + Math.sin(time * 11) * 0.15;
      ctx.fillStyle = "#fcf4dc";
      ctx.beginPath();
      ctx.ellipse(240, 114, 3 * fl, 5.5 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      if (glowCtx) {
        glowCtx.fillStyle = "rgba(255, 210, 120, 0.45)";
        glowCtx.beginPath();
        glowCtx.arc(240, 114, 16, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer5({ ctx, W, H }) {
      drawTexturedBevelPanel(ctx, 28, 198, W - 56, 12, { baseColor: "#784a2c", textureId: "oak_wood", radius: 3 });
      drawTexturedBevelPanel(ctx, 0, 210, W, H - 210, { baseColor: "#38344f", textureId: "watercolor_paper", radius: 0 });
    },
    renderLayer6({ ctx }) {
      ctx.fillStyle = "rgba(18, 12, 30, 0.42)";
      ctx.beginPath();
      ctx.ellipse(142, 199, 30, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(338, 199, 30, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cauldrons?.A || { brewed: modeState.potions_a ?? 2, fill: modeState.fill_a ?? 55, slime_blocks: modeState.slime_a ?? 0 };
      const cB = modeState.cauldrons?.B || { brewed: modeState.potions_b ?? 2, fill: modeState.fill_b ?? 48, slime_blocks: modeState.slime_b ?? 0 };

      const drawCauldron = (cx, data, ratio, liqCol, rimCol, label) => {
        // Hearth fire tongues under cauldron
        for (let f = -2; f <= 2; f += 1) {
          const fh = 6 + Math.sin(time * 12 + f * 1.9) * 3;
          ctx.fillStyle = f % 2 === 0 ? "#f78e2c" : "#fae69e";
          ctx.beginPath();
          ctx.arc(cx + f * 6, 195 - fh * 0.3, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Belly Cast-Iron Cauldron Silhouette with Tapered Ink Contour
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, 170, 31, 24, 0, 0, Math.PI * 2);
        const iron = ctx.createRadialGradient(cx - 9, 162, 4, cx, 172, 32);
        iron.addColorStop(0, "#595570");
        iron.addColorStop(0.6, "#2c283d");
        iron.addColorStop(1, "#1b1729");
        ctx.fillStyle = iron;
        ctx.fill();
        ctx.strokeStyle = "#191326";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Clip liquid inside cauldron belly
        ctx.beginPath();
        ctx.ellipse(cx, 170, 27, 20, 0, 0, Math.PI * 2);
        ctx.clip();
        drawCausticLiquid(ctx, glowCtx, cx - 28, 150, 56, 40, ratio, rimCol, liqCol, time);
        ctx.restore();

        // Rolled cast-iron cauldron lip
        ctx.fillStyle = "#3f3a54";
        ctx.strokeStyle = "#191326";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx, 149, 27, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rising magical bubbles
        for (let b = 0; b < 5; b += 1) {
          const bx = cx - 15 + b * 7.5 + Math.sin(time * 3 + b) * 2;
          const by = 146 - ((time * 22 + b * 7) % 24);
          ctx.fillStyle = rimCol;
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Splattering Sour Slime Blob
        if ((Number(data.slime_blocks) || 0) > 0) {
          const wob = Math.sin(time * 9) * 2.5;
          drawGouacheCluster(ctx, cx, 142, 20 + wob, 8, {
            baseColor: "#3ac47d",
            litColor: "#a8f7c6",
            shadeColor: "#1b6b4c",
            dabs: 5,
            seed: 9
          });
        }

        // 5 Brewed Potion Flasks on Bench
        for (let p = 0; p < 5; p += 1) {
          const fx = cx - 32 + p * 16;
          const full = p < (Number(data.brewed) || 0);
          ctx.fillStyle = full ? rimCol : "#35314d";
          ctx.strokeStyle = "#191326";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(fx, 223, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 76,
          y: 242,
          w: 152,
          h: 13,
          ratio: (Number(data.fill) || 0) / 100,
          colorA: liqCol,
          colorB: rimCol,
          label,
          valueText: `${data.brewed || 0}/5`
        });
      };

      drawCauldron(142, cA, fillA.value, "#6c2bd9", "#e8cdfc", "AMETHYST");
      drawCauldron(338, cB, fillB.value, "#158a66", "#8cf0b6", "EMERALD");
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#160e29", 0.26);
      addLight(142, 162, 76, "#e8cdfc", 0.82, 0.08);
      addLight(338, 162, 76, "#9ef7d4", 0.82, 0.08);
      addLight(240, 114, 54, "#ffd275", 0.72, 0.12);
    }
  };
}

export function createTeamModeRenderers() {
  return {
    tug_of_war: createTugOfWarMode(),
    trebuchet_siege: createTrebuchetSiegeMode(),
    dragon_boat: createDragonBoatMode(),
    gravity_pegboard: createGravityPegboardMode(),
    reactor_overload: createReactorOverloadMode(),
    mecha_hangar: createMechaHangarMode(),
    potion_cauldron: createPotionCauldronMode()
  };
}
