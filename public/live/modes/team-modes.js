// Bespoke 10-Layer HD-2D 32-Bit Pixel-Art Renderers for All 7 Team vs. Team LIVE Modes
// Internal Resolution: 480x270 (16:9 Projector) / 160x90 (Live Mini-Preview).
// Modes: tug_of_war, trebuchet_siege, dragon_boat, gravity_pegboard,
//        reactor_overload, mecha_hangar, potion_cauldron
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { Spring1D } from "../live-vfx.js?v=4";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCloudBank,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawPixelTree,
  fillTiledRect
} from "../live-pixel-atlas.js?v=4";
import {
  drawArticulatedAvatar,
  drawDiegeticBar,
  drawForegroundFrame,
  drawProceduralCrest
} from "../live-stage.js?v=4";

/* =========================================================================
   1. TUG-OF-WAR ARENA — Industrial-Arcane Molten Foundry Pit
   ========================================================================= */
function createTugOfWarMode() {
  const ropeSpring = new Spring1D(0, 145, 16);

  return {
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
      if (Math.random() < dt * 16) {
        vfx.spawnWeather(W, H, "ash", 1);
      }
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
      // Distant Foundry Arches & Smelting Chimneys
      for (let x = 28; x < W; x += 96) {
        fillTiledRect(ctx, "volcanic_basalt", x, 46, 22, 118, { borderInk: true });
      }
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 90, 0, 145, H, 14, 52, "#ffb36b", 0.12);
      drawBayerLightCone(ctx, 390, 0, 335, H, 14, 52, "#8cf2ff", 0.12);
    },
    renderLayer4({ ctx, W, time }) {
      // Giant Rotating Iron Winches, Banners & Cheering Foundry Spectators
      drawPixelGear(ctx, 48, 154, 16, 8, time * 1.4, "#9fb3db", "#232642");
      drawPixelGear(ctx, W - 48, 154, 16, 8, -time * 1.4, "#9fb3db", "#232642");
      drawPixelBanner(ctx, 78, 52, 14, 34, "#d9264e", "#f7c631", time);
      drawPixelBanner(ctx, W - 92, 52, 14, 34, "#1f4bc4", "#8cf2ff", time + 1.1);
      drawPixelCrowdWave(ctx, 18, 158, 160, 12, time, ropeSpring.value < -15, "#ff7a8a");
      drawPixelCrowdWave(ctx, W - 178, 158, 160, 12, time, ropeSpring.value > 15, "#8cf2ff");
    },
    renderLayer5({ ctx, W, H, time }) {
      // Scorched Ashlar Stone Ledges flanking 4-Frame Bubbling Lava Chasm
      fillTiledRect(ctx, "ashlar_brick", 0, 190, 196, H - 190, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "ashlar_brick", W - 196, 190, 196, H - 190, { topTrim: "#8cf2ff", borderInk: true });
      fillTiledRect(ctx, "lava_crust", 196, 214, W - 392, H - 214, {
        frame: Math.floor(time * 5),
        topTrim: "#fff0a6"
      });
    },
    renderLayer6({ time, drawScanlineReflection }) {
      // Heat-Rippled Chasm Reflection of Center Plasma Marker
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

      // Braided Energy-Core Plasma Rope
      ctx.fillStyle = "#151329";
      ctx.fillRect(24, ry - 2, 432, 5);
      for (let x = 26; x < 454; x += 4) {
        ctx.fillStyle = x < cx ? "#d9264e" : "#3c84f5";
        ctx.fillRect(x, ry - 1, 3, 3);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(x + 1, ry, 2, 1);
      }

      // Glowing Center Spark Node & Pennant
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(cx - 5, ry - 5, 10, 18);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(cx - 4, ry - 4, 8, 8);
      ctx.fillStyle = ropeSpring.value < -2 ? "#d9264e" : ropeSpring.value > 2 ? "#3c84f5" : "#f78e2c";
      ctx.fillRect(cx - 3, ry + 4, 6, 8 + Math.round(Math.sin(time * 9)));

      // 8+ Multi-Frame Articulated Red & Blue Pullers with Heel Skid Dust
      const teamA = players.filter((p) => p.team_id === "A").slice(0, 5);
      const teamB = players.filter((p) => p.team_id === "B").slice(0, 5);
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
   2. TREBUCHET SIEGE — Golden-Hour Hilltop Castle Battlefield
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
        stage.vfx.burstSmoke(mx, 178, 12, { color: "#232642", size: 7 });
        stage.vfx.spawnCallout(mx, 146, "SOOT MISFIRE!", { color: "#b8c7de" });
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
          stage.vfx.burstSmoke(bx, by, 1, { color: b.flaming ? "#f78e2c" : "#7f8da6", size: 4, maxLife: 0.4 });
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
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.sunset_siege.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      // Setting Golden Sun + Distant Mountain Range
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(226, 74, 28, 28);
      drawPixelMountainRidge(ctx, W, 166, 48, 2.4, "#2b1738", "#6e344d", time * 1.5);
    },
    renderLayer2({ ctx, W, time }) {
      // Cypress Tree Hills & Siege Camp Tents
      drawPixelMountainRidge(ctx, W, 194, 26, 4.2, "#1c2438", "#354a3e", time * 3);
      for (let i = 0; i < 6; i += 1) {
        drawPixelTree(ctx, 152 + i * 34, 194, "pine", 0.85, Math.sin(time * 2 + i));
      }
    },
    renderLayer3({ ctx, H, time }) {
      drawBayerLightCone(ctx, 240, 74, 190 + Math.sin(time * 0.5) * 16, H, 26, 120, "#ffd584", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Fluttering Castle Pennants & Torch Sconces
      drawPixelBanner(ctx, 92, 92, 12, 26, "#d9264e", "#fff0a6", time);
      drawPixelBanner(ctx, 376, 92, 12, 26, "#3c84f5", "#fff0a6", time + 0.9);
      drawPixelSprite(ctx, "torch_sconce", Math.floor(time * 8), 84, 156, 1.4);
      drawPixelSprite(ctx, "torch_sconce", Math.floor(time * 8) + 2, 396, 156, 1.4);
    },
    renderLayer5({ ctx, W, H, modeState, time }) {
      // Grassy Siege Valley + Tiled Mossy Stone Castles + Destructible Masonry Wall Blocks
      fillTiledRect(ctx, "lush_grass", 0, 204, W, 12, { topTrim: "#8cf0b6", borderInk: true });
      fillTiledRect(ctx, "dark_timber", 0, 216, W, H - 216);

      const keeps = modeState.keeps || {
        A: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 },
        B: { wall_hp: 120, wall_max_hp: 120, blocks: 12, crystal_hp: 60, crystal_max_hp: 60 }
      };

      const drawCastle = (tk, towerX, wallX, crystalSprite, trimCol) => {
        const k = keeps[tk] || { blocks: 12, crystal_hp: 60, crystal_max_hp: 60, wall_hp: 120, wall_max_hp: 120 };
        // Keep Citadel Tower with Crenellations & Arched Gate
        fillTiledRect(ctx, "mossy_ruins", towerX - 22, 114, 44, 90, { topTrim: trimCol, borderInk: true });
        for (let c = -22; c < 22; c += 11) {
          fillTiledRect(ctx, "ashlar_brick", towerX + c, 106, 7, 8, { borderInk: true });
        }
        ctx.fillStyle = "#151329";
        ctx.fillRect(towerX - 8, 174, 16, 30);

        if (k.crystal_hp > 0) {
          drawPixelSprite(ctx, crystalSprite, Math.floor(time * 4), towerX, 148, 2);
        }

        // 12 Destructible Tiled Masonry Curtain Blocks
        const blkCount = Math.max(0, Number(k.blocks) || 0);
        for (let b = 0; b < blkCount; b += 1) {
          const col = b % 2;
          const row = Math.floor(b / 2);
          fillTiledRect(ctx, "ashlar_brick", wallX + col * 13, 192 - row * 12, 12, 11, {
            topTrim: "#9fb3db",
            borderInk: true
          });
        }
      };

      drawCastle("A", 86, 116, "crystal_amethyst", "#ff7a8a");
      drawCastle("B", 394, 340, "crystal_emerald", "#8cf2ff");
    },
    renderLayer6({ ctx }) {
      drawDitheredShadow(ctx, 48, 204, 18, 3);
      drawDitheredShadow(ctx, 432, 204, 18, 3);
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const qA = (modeState.queued_volley?.A || []).length;
      const qB = (modeState.queued_volley?.B || []).length;

      const drawTrebuchet = (cx, swing, queued, facingRight) => {
        const dir = facingRight ? 1 : -1;
        // Timber Trestle Frame
        fillTiledRect(ctx, "dark_timber", cx - 16, 198, 32, 6, { borderInk: true });
        fillTiledRect(ctx, "wood_grain", cx - 4, 166, 8, 34, { borderInk: true });

        // Articulated Throwing Arm + Dropping Stone Counterpoise Box
        const tipX = cx - dir * Math.round(22 - swing * 38);
        const tipY = Math.round(182 - swing * 34);
        const boxX = cx + dir * 12;
        const boxY = Math.round(162 + swing * 18);
        ctx.strokeStyle = "#c77d46";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(boxX, boxY - 6);
        ctx.stroke();

        fillTiledRect(ctx, "ashlar_brick", boxX - 6, boxY, 12, 12, { borderInk: true });
        if (queued > 0) {
          ctx.fillStyle = "#f78e2c";
          ctx.fillRect(tipX - 3, tipY - 3, 7, 7);
        }
      };

      drawTrebuchet(48, swingA, qA, true);
      drawTrebuchet(432, swingB, qB, false);

      const sootMap = modeState.soot_players || {};
      players.slice(0, 6).forEach((p, i) => {
        const isA = p.team_id !== "B";
        const ax = isA ? 20 + (i >> 1) * 18 : 460 - (i >> 1) * 18;
        drawArticulatedAvatar(ctx, glowCtx, {
          x: ax,
          y: 196,
          scale: 1.2,
          color: isA ? "#d9264e" : "#3c84f5",
          soot: Boolean(sootMap[String(p.login_id || "").toLowerCase()]),
          anim: time + i
        });
      });

      for (const b of boulders) {
        if (b.t < 0) continue;
        const u = Math.min(1, b.t / b.dur);
        const bx = Math.round(b.x0 + (b.x1 - b.x0) * u);
        const by = Math.round(b.y0 + (b.y1 - b.y0) * u - Math.sin(u * Math.PI) * b.arcH);
        ctx.fillStyle = b.flaming ? "#f78e2c" : "#6d7da6";
        ctx.fillRect(bx - 4, by - 4, 8, 8);
        if (b.flaming) {
          ctx.fillStyle = "#fff0a6";
          ctx.fillRect(bx - 2, by - 2, 4, 4);
        }
      }

      const kA = modeState.keeps?.A || { wall_hp: 120, wall_max_hp: 120, crystal_hp: 60, crystal_max_hp: 60 };
      const kB = modeState.keeps?.B || { wall_hp: 120, wall_max_hp: 120, crystal_hp: 60, crystal_max_hp: 60 };
      drawDiegeticBar(ctx, glowCtx, {
        x: 24,
        y: 244,
        w: 168,
        h: 12,
        ratio: (kA.wall_hp + kA.crystal_hp) / 180,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: `RED (${qA})`
      });
      drawDiegeticBar(ctx, glowCtx, {
        x: 288,
        y: 244,
        w: 168,
        h: 12,
        ratio: (kB.wall_hp + kB.crystal_hp) / 180,
        colorA: "#1f4bc4",
        colorB: "#8cf2ff",
        label: `BLUE (${qB})`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#1d132b", 0.22);
      addLight(240, 88, 120, "#ffd584", 0.72, 0.03);
      addLight(86, 150, 56, "#ff7a8a", 0.65, 0.09);
      addLight(394, 150, 56, "#8cf2ff", 0.65, 0.09);
    }
  };
}

/* =========================================================================
   3. DRAGON BOAT SPRINT — Sunlit Victoria Harbour Festival Course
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

      // Whitewater Foam Wake
      ctx.fillStyle = "#bef8ff";
      ctx.fillRect(bx - 42, by - 1, 16, 2);
      ctx.fillRect(bx - 52, by - 3 + (oarFrame % 2), 8, 1);

      // Carved Dragon Hull with Scales, Stern Flag & Dragon Head Prow
      fillTiledRect(ctx, "wood_grain", bx - 26, by - 4, 52, 8, { topTrim: tm.color, borderInk: true });
      ctx.fillStyle = tm.color;
      ctx.fillRect(bx + 26, by - 9, 7, 7); // Dragon head
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(bx + 30, by - 8, 2, 2); // Horn/eye
      drawPixelBanner(ctx, bx - 30, by - 14, 6, 10, tm.color, "#f7c631", time + idx);

      // 6-Frame Synchronized Rowing Crew & Oars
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
    step({ modeState, dt, vfx, time, H }) {
      const lanes = modeState.lanes || {};
      const teams = modeState.teams_meta?.length ? modeState.teams_meta : [{ id: "A" }, { id: "B" }];
      const laneH = (H - 134) / teams.length;
      teams.forEach((tm, idx) => {
        const dist = Number(lanes[tm.id]?.distance) || 0;
        const target = Math.max(1, Number(lanes[tm.id]?.target_distance) || 1000);
        laneSprings[tm.id].setTarget(dist / target);
        laneSprings[tm.id].step(dt);
        if (Math.random() < dt * 8) {
          const bx = 62 + laneSprings[tm.id].value * 340;
          const by = 114 + (idx + 0.5) * laneH;
          vfx.burstLiquid(bx, by + 4, 2, { color: "#bef8ff", speed: 45, maxLife: 0.3 });
        }
      });
      void time;
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.harbour_dawn.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      // Layered Misty HK-Inspired Mountain Peaks (Victoria Peak Silhouette)
      drawPixelMountainRidge(ctx, W, 102, 46, 0.8, "#263e63", "#5c7ca3", time * 1.2);
    },
    renderLayer2({ ctx, W }) {
      // Distant Harbor Pagoda & Skyline Silhouettes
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
      // Wooden Festival Pier & Hanging Red Shoreline Lanterns
      fillTiledRect(ctx, "dark_timber", 0, 102, W, 12, { topTrim: "#c77d46", borderInk: true });
      for (let lx = 24; lx < W; lx += 54) {
        ctx.fillStyle = "#d9264e";
        ctx.fillRect(lx, 94 + Math.round(Math.sin(time * 3 + lx)), 5, 6);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(lx + 1, 96 + Math.round(Math.sin(time * 3 + lx)), 3, 2);
      }
    },
    renderLayer5({ ctx, W, H, time }) {
      // 6-Frame Animated Turquoise Caustic River + Finish Arch Buoys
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
   4. GRAVITY PEGBOARD — Warm Neon-Brass Tokyo Arcade Pachinko Cabinet
   ========================================================================= */
function createGravityPegboardMode() {
  const pegs = [];
  for (let r = 0; r < 6; r += 1) {
    const cols = r % 2 === 0 ? 7 : 6;
    const sx = 240 - ((cols - 1) * 24) * 0.5;
    for (let c = 0; c < cols; c += 1) {
      pegs.push({ x: Math.round(sx + c * 24), y: 68 + r * 22, lit: 0 });
    }
  }
  let orbs = [];
  const SLOTS = [10, 25, 50, 100, 50, 25, 10];

  return {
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
    step({ dt, stage }) {
      for (const peg of pegs) peg.lit = Math.max(0, peg.lit - dt * 3.5);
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
            if (peg.lit < 0.2) stage.audio?.play("peg_chime");
            peg.lit = 1;
            stage.vfx.burstSparks(peg.x, peg.y, 4, { color: "#fff0a6", speed: 60, maxLife: 0.2 });
          }
        }
        if (o.y >= 216) {
          stage.vfx.burstConfetti(o.x, 216, o.golden ? 16 : 8);
          stage.vfx.spawnCallout(o.x, 202, `+${o.points}`, { color: o.golden ? "#fff0a6" : "#8cf2ff" });
        } else {
          keep.push(o);
        }
      }
      orbs = keep;
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.tokyo_arcade.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      // Distant Tokyo Arcade Cabinets & Neon Signs
      for (let x = 18; x < W; x += 68) {
        fillTiledRect(ctx, "riveted_steel", x, 64, 38, 165, { topTrim: "#ff9de6", borderInk: true });
      }
    },
    renderLayer2({ ctx, time }) {
      // Spinning Brass Pachinko Wind-Wheels flanking Cabinet
      drawPixelGear(ctx, 96, 135, 18, 8, time * 2.2, "#f7c631", "#66331b");
      drawPixelGear(ctx, 384, 135, 18, 8, -time * 2.2, "#f7c631", "#66331b");
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 240, 12, 240, H, 120, 210, "#ff9de6", 0.1);
    },
    renderLayer4({ ctx, time }) {
      // Blinking Marquee Bulbs along Cabinet Header
      for (let i = 0; i < 15; i += 1) {
        ctx.fillStyle = (i + Math.floor(time * 8)) % 2 === 0 ? "#fff0a6" : "#ff7a8a";
        ctx.fillRect(138 + i * 14, 24, 3, 3);
      }
    },
    renderLayer5({ ctx, modeState }) {
      // Wood-and-Brass Riveted Pachinko Cabinet Frame + Velvet Indigo Playfield
      fillTiledRect(ctx, "wood_grain", 128, 18, 224, 232, { topTrim: "#f7c631", borderInk: true });
      ctx.fillStyle = "#140e30";
      ctx.fillRect(140, 32, 200, 204);

      for (const peg of pegs) {
        ctx.fillStyle = peg.lit > 0.1 ? "#fff0a6" : "#9fb3db";
        ctx.fillRect(peg.x - 2, peg.y - 2, 4, 4);
      }

      SLOTS.forEach((v, idx) => {
        const sx = 240 + (idx - 3) * 24;
        fillTiledRect(ctx, "riveted_steel", sx - 11, 214, 22, 18, {
          topTrim: v === 100 ? "#fff0a6" : "#8cf2ff",
          borderInk: true
        });
      });

      // Team Score Plaques
      fillTiledRect(ctx, "dark_timber", 18, 96, 86, 68, { topTrim: "#ff7a8a", borderInk: true });
      fillTiledRect(ctx, "dark_timber", 376, 96, 86, 68, { topTrim: "#8cf2ff", borderInk: true });
      drawDiegeticBar(ctx, null, {
        x: 22,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#d9264e",
        colorB: "#ff7a8a",
        label: `R:${modeState.team_scores?.A || 0}`
      });
      drawDiegeticBar(ctx, null, {
        x: 380,
        y: 142,
        w: 78,
        h: 12,
        ratio: 1,
        colorA: "#1f4bc4",
        colorB: "#8cf2ff",
        label: `B:${modeState.team_scores?.B || 0}`
      });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(236, 16, 0.25, 1.0, (rCtx) => {
        rCtx.fillStyle = "#fff0a6";
        rCtx.fillRect(150, 216, 180, 14);
      });
    },
    renderLayer7({ ctx }) {
      for (const o of orbs) {
        const ix = Math.round(o.x);
        const iy = Math.round(o.y);
        ctx.fillStyle = o.golden ? "#fff0a6" : o.team === "A" ? "#ff7a8a" : "#8cf2ff";
        ctx.fillRect(ix - 3, iy - 3, 6, 6);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(ix - 1, iy - 2, 2, 2);
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#140c29", 0.24);
      addLight(240, 130, 115, "#ff9de6", 0.65, 0.05);
      for (const o of orbs) {
        addLight(o.x, o.y, 22, o.golden ? "#fff0a6" : "#8cf2ff", 0.75, 0);
      }
    }
  };
}

/* =========================================================================
   5. REACTOR OVERLOAD — Subterranean Cyber-Core Containment Bay
   ========================================================================= */
function createReactorOverloadMode() {
  let beamTimer = 0;
  let beamFrom = "A";

  return {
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
        stage.vfx.heavyImpact(hx, 142, beamFrom === "A" ? "#f78e2c" : "#8cf2ff", 1.2, 206);
        stage.vfx.spawnCallout(hx, 102, "ARMOR SHATTERED!", { color: "#fff0a6" });
      }
    },
    step({ dt, modeState, vfx }) {
      if (beamTimer > 0) beamTimer = Math.max(0, beamTimer - dt);
      if (Math.random() < dt * 10) {
        const side = Math.random() > 0.5 ? 124 : 356;
        vfx.spawnLightning(side - 18, 142, side + 18, 142 + (Math.random() - 0.5) * 24, {
          color: side < 240 ? "#fff0a6" : "#8cf2ff",
          thickness: 1,
          maxLife: 0.12
        });
      }
      if ((Number(modeState.cores?.A?.charge) || 0) > 40 && Math.random() < dt * 8) {
        vfx.burstSmoke(104, 102, 1, { color: "#cfe2f5", vy: -38 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.cyber_core.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      fillTiledRect(ctx, "corrugated_hangar", 0, 26, W, 178);
    },
    renderLayer2({ ctx, W }) {
      // Glass Plasma Conduits & Upper Catwalk
      fillTiledRect(ctx, "riveted_steel", 0, 74, W, 10, { topTrim: "#9fb3db", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 124, 10, 124, H, 16, 78, "#ffb36b", 0.14);
      drawBayerLightCone(ctx, 356, 10, 356, H, 16, 78, "#8cf2ff", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Tiny Animated Pixel Engineers patrolling Upper Catwalk + Rotating Turbines
      const walk = Math.round(Math.sin(time * 1.4) * 32);
      drawPixelSprite(ctx, "pixel_miner", Math.floor(time * 6), 240 + walk, 66, 1.1, walk < 0);
      drawPixelGear(ctx, 240, 142, 20, 10, time * 1.8, "#6d7da6", "#191c33");
    },
    renderLayer5({ ctx, W, H }) {
      // Riveted Steel Containment Floor + Hazard Stripes
      fillTiledRect(ctx, "riveted_steel", 0, 204, W, H - 204, { topTrim: "#9fb3db", borderInk: true });
      for (let x = 0; x < W; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0 ? "#f7c631" : "#151329";
        ctx.fillRect(x, 206, 8, 4);
      }
    },
    renderLayer6({ modeState, drawScanlineReflection }) {
      drawScanlineReflection(206, 28, 0.28, 1.2, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.fillRect(108, 126, 32, 32);
        rCtx.fillStyle = "#12a8c9";
        rCtx.fillRect(340, 126, 32, 32);
        void modeState;
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cores?.A || { charge: 0, armor: 3 };
      const cB = modeState.cores?.B || { charge: 0, armor: 3 };

      const drawCore = (cx, core, outerCol, innerCol, isLeft, title) => {
        const charge = Math.min(100, Math.max(0, Number(core.charge) || 0));
        const rad = Math.round(16 + (charge / 100) * 10 + Math.sin(time * 7) * 1.5);
        fillTiledRect(ctx, "riveted_steel", cx - 28, 184, 56, 20, { topTrim: outerCol, borderInk: true });
        fillTiledRect(ctx, "riveted_steel", cx - 26, 94, 52, 12, { borderInk: true });

        // Pulsing Magnetic Plasma Core
        ctx.fillStyle = outerCol;
        ctx.fillRect(cx - rad, 142 - rad, rad * 2, rad * 2);
        ctx.fillStyle = innerCol;
        ctx.fillRect(cx - rad + 4, 142 - rad + 4, (rad - 4) * 2, (rad - 4) * 2);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(cx - 5, 137, 10, 10);

        // 3 Bolted Armor Shields
        const dir = isLeft ? 1 : -1;
        for (let p = 0; p < 3; p += 1) {
          const px = cx + dir * (38 + p * 8);
          const intact = p < (Number(core.armor) ?? 3);
          ctx.fillStyle = intact ? outerCol : "#232642";
          ctx.fillRect(px - 2, 114 + p * 4, 4, 56 - p * 8);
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

      drawCore(124, cA, "#f78e2c", "#fff0a6", true, "AMBER");
      drawCore(356, cB, "#12a8c9", "#8cf2ff", false, "CYAN");

      if (beamTimer > 0) {
        const col = beamFrom === "A" ? "#f78e2c" : "#8cf2ff";
        const bh = Math.max(3, Math.round(16 * (beamTimer / 0.75)));
        ctx.fillStyle = col;
        ctx.fillRect(140, Math.round(142 - bh * 0.5), 200, bh);
        ctx.fillStyle = "#fdf6e2";
        ctx.fillRect(140, Math.round(142 - bh * 0.2), 200, Math.max(2, Math.round(bh * 0.4)));
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight, modeState }) {
      setAmbient("#0a1524", 0.3);
      addLight(124, 142, 68 + (Number(modeState.cores?.A?.charge) || 0) * 0.3, "#ffb36b", 0.85, 0.08);
      addLight(356, 142, 68 + (Number(modeState.cores?.B?.charge) || 0) * 0.3, "#8cf2ff", 0.85, 0.08);
      if (beamTimer > 0) addLight(240, 142, 120, "#fdf6e2", 0.95, 0);
    }
  };
}

/* =========================================================================
   6. MECHA HANGAR CLASH — Towering Rain-Lit Industrial Mech Gantry
   ========================================================================= */
function createMechaHangarMode() {
  let clashTimer = 0;

  return {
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
      if (Math.random() < dt * 22) {
        vfx.spawnWeather(W, H, "rain", 2, { groundY: 204 });
      }
      if (Math.random() < dt * 12) {
        vfx.burstSparks(Math.random() > 0.5 ? 132 : 348, 96, 2, { color: "#fff0a6", speed: 70, groundY: 204 });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.rain_hangar.sky, tension);
    },
    renderLayer1({ ctx, W }) {
      // Rainy Night Skyline visible through Hangar Skylights
      for (let x = 24; x < W; x += 52) {
        fillTiledRect(ctx, "corrugated_hangar", x, 40, 32, 160);
      }
    },
    renderLayer2({ ctx, W }) {
      // Steel Gantry Trusses
      fillTiledRect(ctx, "riveted_steel", 0, 36, W, 12, { borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 132, 48, 132, H, 18, 86, "#ffd275", 0.14);
      drawBayerLightCone(ctx, 348, 48, 348, H, 18, 86, "#8cf2ff", 0.14);
    },
    renderLayer4({ ctx, time }) {
      // Sliding Overhead Welding Cranes & Caution Strobes
      for (const baseX of [132, 348]) {
        const cx = baseX + Math.round(Math.sin(time * 2.1 + baseX) * 16);
        fillTiledRect(ctx, "riveted_steel", cx - 10, 48, 20, 10, { topTrim: "#f7c631", borderInk: true });
        ctx.fillStyle = "#9fb3db";
        ctx.fillRect(cx - 1, 58, 3, 24);
      }
    },
    renderLayer5({ ctx, W, H }) {
      // Wet Hangar Deck & Twin Hydraulic Mech Bays
      fillTiledRect(ctx, "riveted_steel", 0, 204, W, H - 204, { topTrim: "#9fb3db", borderInk: true });
      fillTiledRect(ctx, "corrugated_hangar", 82, 196, 100, 10, { topTrim: "#f78e2c", borderInk: true });
      fillTiledRect(ctx, "corrugated_hangar", 298, 196, 100, 10, { topTrim: "#8cf2ff", borderInk: true });
    },
    renderLayer6({ drawScanlineReflection }) {
      drawScanlineReflection(206, 26, 0.24, 1.4, (rCtx) => {
        rCtx.fillStyle = "#f78e2c";
        rCtx.fillRect(112, 120, 40, 76);
        rCtx.fillStyle = "#3c84f5";
        rCtx.fillRect(328, 120, 40, 76);
      });
    },
    renderLayer7({ ctx, glowCtx, modeState, vfx }) {
      const mA = modeState.mechs?.A || { tier: 2, part_points: 0, power: 0 };
      const mB = modeState.mechs?.B || { tier: 2, part_points: 0, power: 0 };

      const drawMech = (cx, mech, trimCol, visorCol, facingRight, label) => {
        const tier = Math.max(0, Number(mech.tier) || 0);
        const dir = facingRight ? 1 : -1;

        // Tier 1: Tiled Riveted Legs & Feet
        ctx.globalAlpha = tier >= 1 ? 1 : 0.28;
        fillTiledRect(ctx, "riveted_steel", cx - 18, 158, 14, 38, { topTrim: trimCol, borderInk: true });
        fillTiledRect(ctx, "riveted_steel", cx + 4, 158, 14, 38, { topTrim: trimCol, borderInk: true });

        // Tier 2: Armored Torso Chassis
        ctx.globalAlpha = tier >= 2 ? 1 : 0.24;
        fillTiledRect(ctx, "riveted_steel", cx - 24, 118, 48, 42, { topTrim: trimCol, borderInk: true });

        // Tier 3: Heavy Shield Arm
        if (tier >= 3) {
          ctx.globalAlpha = 1;
          fillTiledRect(ctx, "corrugated_hangar", cx + dir * 22 - 6, 122, 12, 36, { topTrim: visorCol, borderInk: true });
        }

        // Tier 4: Shoulder Rail-Cannon
        if (tier >= 4) {
          fillTiledRect(ctx, "riveted_steel", cx - dir * 10, 106, dir * 32, 10, { topTrim: "#fdf6e2", borderInk: true });
        }

        // Tier 5: Glowing Cockpit Head & Singularity Core
        ctx.globalAlpha = tier >= 2 ? 1 : 0.22;
        fillTiledRect(ctx, "riveted_steel", cx - 12, 98, 24, 20, { topTrim: visorCol, borderInk: true });
        ctx.fillStyle = visorCol;
        ctx.fillRect(cx - 8, 105, 16, 4);
        if (tier >= 5) {
          ctx.fillStyle = "#fff0a6";
          ctx.fillRect(cx - 6, 134, 12, 12);
        }
        ctx.globalAlpha = 1;

        drawDiegeticBar(ctx, glowCtx, {
          x: cx - 78,
          y: 242,
          w: 156,
          h: 13,
          ratio: tier >= 5 ? 1 : Math.max(0, Number(mech.part_points) || 0) / 5,
          colorA: trimCol,
          colorB: visorCol,
          label: `${label} T${tier}/5`,
          valueText: `${mech.power || 0}P`,
          segments: 5
        });
      };

      drawMech(132, mA, "#f78e2c", "#fff0a6", true, "TITAN");
      drawMech(348, mB, "#3c84f5", "#8cf2ff", false, "AEGIS");

      if (clashTimer > 0 || modeState.duel_result) {
        vfx.spawnLightning(156, 138, 240, 138, { color: "#f78e2c", thickness: 2, maxLife: 0.08 });
        vfx.spawnLightning(324, 138, 240, 138, { color: "#8cf2ff", thickness: 2, maxLife: 0.08 });
      }
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "girders");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0e1524", 0.28);
      addLight(132, 126, 72, "#ffd275", 0.78, 0.08);
      addLight(348, 126, 72, "#8cf2ff", 0.78, 0.08);
    }
  };
}

/* =========================================================================
   7. POTION CAULDRON — Candlelit Enchanted Alchemist Greenhouse
   ========================================================================= */
function createPotionCauldronMode() {
  const fillA = new Spring1D(0.25, 110, 15);
  const fillB = new Spring1D(0.25, 110, 15);

  return {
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
      fillA.setTarget(Math.max(0.12, (Number(modeState.cauldrons?.A?.fill) || 0) / 100));
      fillB.setTarget(Math.max(0.12, (Number(modeState.cauldrons?.B?.fill) || 0) / 100));
      fillA.step(dt);
      fillB.step(dt);
      if (Math.random() < dt * 9) {
        vfx.spawnWeather(W, H, "fireflies", 1, { color: "#9ef7d4" });
      }
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.alchemist.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      // Starry Twilight Hills seen through Arched Greenhouse Windows
      drawPixelMountainRidge(ctx, W, 174, 38, 5.1, "#1a1230", "#2f2252", time * 0.8);
    },
    renderLayer2({ ctx, W }) {
      // Arched Stone-and-Glass Workshop Mullions & Wooden Potion Shelves
      for (let x = 0; x < W; x += 96) {
        fillTiledRect(ctx, "mossy_ruins", x, 0, 16, 198, { borderInk: true });
      }
      fillTiledRect(ctx, "dark_timber", 20, 74, W - 40, 8, { topTrim: "#c77d46", borderInk: true });
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 142, 16, 142, H, 18, 72, "#e8cdfc", 0.11);
      drawBayerLightCone(ctx, 338, 16, 338, H, 18, 72, "#9ef7d4", 0.11);
    },
    renderLayer4({ ctx, time }) {
      // Glowing Tiny Vials on Shelves, Hanging Herb Bundles & Candle Sconces
      for (let i = 0; i < 10; i += 1) {
        const vx = 36 + i * 42;
        ctx.fillStyle = i % 2 === 0 ? "#e8cdfc" : "#8cf0b6";
        ctx.fillRect(vx, 64, 5, 10);
        drawPixelTree(ctx, vx + 16, 32, "willow", 0.45, Math.sin(time * 2 + i));
      }
      drawPixelSprite(ctx, "torch_sconce", Math.floor(time * 8), 240, 118, 1.6);
    },
    renderLayer5({ ctx, W, H }) {
      // Granite Cobble Workshop Floor & Oak Brewing Bench
      fillTiledRect(ctx, "dark_timber", 36, 198, W - 72, 12, { topTrim: "#c77d46", borderInk: true });
      fillTiledRect(ctx, "granite_cobble", 0, 210, W, H - 210, { topTrim: "#7a89ad", borderInk: true });
    },
    renderLayer6({ ctx }) {
      drawDitheredShadow(ctx, 142, 198, 28, 4);
      drawDitheredShadow(ctx, 338, 198, 28, 4);
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const cA = modeState.cauldrons?.A || { brewed: 0, fill: 25, slime_blocks: 0 };
      const cB = modeState.cauldrons?.B || { brewed: 0, fill: 25, slime_blocks: 0 };

      const drawCauldron = (cx, data, ratio, liqCol, rimCol, label) => {
        // Flickering Hearth Fire under Cauldron
        fillTiledRect(ctx, "lava_crust", cx - 18, 190, 36, 8, { frame: Math.floor(time * 8) });

        // Riveted Iron & Brass Cauldron Body
        fillTiledRect(ctx, "riveted_steel", cx - 28, 144, 56, 46, { topTrim: "#f7c631", borderInk: true });

        // Bubbling Magical Reagent Liquid inside Rim
        const fillH = Math.max(4, Math.round(36 * Math.min(1, ratio)));
        ctx.fillStyle = liqCol;
        ctx.fillRect(cx - 24, 184 - fillH, 48, fillH);
        ctx.fillStyle = rimCol;
        ctx.fillRect(cx - 24, 184 - fillH, 48, 3);

        // Rising Animated Bubbles
        for (let b = 0; b < 5; b += 1) {
          const bx = cx - 16 + b * 8;
          const by = 142 - Math.round(((time * 22 + b * 7) % 24));
          ctx.fillStyle = rimCol;
          ctx.fillRect(bx, by, 3, 3);
        }

        // Comical Splattering Neon-Green Sour Slime Blob
        if ((Number(data.slime_blocks) || 0) > 0) {
          const wob = Math.round(Math.sin(time * 9) * 2);
          ctx.fillStyle = "#1fb879";
          ctx.fillRect(cx - 18 - wob, 132, 36 + wob * 2, 12);
          ctx.fillStyle = "#8cf0b6";
          ctx.fillRect(cx - 14, 134, 28, 4);
        }

        // 5 Brewed Potion Badges
        for (let p = 0; p < 5; p += 1) {
          drawProceduralCrest(
            ctx,
            cx - 32 + p * 16,
            222,
            11,
            "cauldron",
            p < (Number(data.brewed) || 0) ? rimCol : "#3c466b",
            "#fff0a6"
          );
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

      drawCauldron(142, cA, fillA.value, "#5d24b8", "#e8cdfc", "AMETHYST");
      drawCauldron(338, cB, fillB.value, "#0f7a5c", "#8cf0b6", "EMERALD");
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#160e29", 0.32);
      addLight(142, 162, 74, "#e8cdfc", 0.82, 0.08);
      addLight(338, 162, 74, "#9ef7d4", 0.82, 0.08);
      addLight(240, 118, 52, "#ffd275", 0.7, 0.12);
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
