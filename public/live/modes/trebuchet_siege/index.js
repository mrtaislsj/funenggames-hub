// Mode 3: Trebuchet Siege — Golden-Hour Gouache Hilltop Castles
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Watercolor & Gouache Canvas 2D)
// Readability Surface: warm-parchment (>= 14:1 contrast dark ink on warm parchment card)
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live-stage.js?v=7";

export function createMode() {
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
    id: "trebuchet_siege",
    name: "Trebuchet Siege",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#d9264e",
    accent: "#f78e2c",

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
      } else if (ev.type === "trebuchet_aim_locked") {
        stage?.audio?.play?.("wood_creak", { pan: ev.team === "A" ? -0.45 : 0.45 });
      } else if (ev.type === "masonry_patched") {
        stage?.audio?.play?.("wood_clack", { pan: ev.team === "A" ? -0.45 : 0.45 });
        stage?.vfx?.burstSparks?.(ev.team === "A" ? 86 : 394, 170, 12, { color: "#fae27a" });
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
        drawTexturedBevelPanel(ctx, cx - 16, 198, 32, 6, { baseColor: "#6e4427", textureId: "oak_wood", radius: 2 });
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

        drawTexturedBevelPanel(ctx, boxX - 6, boxY, 12, 12, { baseColor: "#6c6574", radius: 2 });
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

export default createMode;
