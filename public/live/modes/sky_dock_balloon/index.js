// Mode 17: Sky-Dock Balloon Race — Sunset Cloud Sea & Clockwork Airships
// Primary Engine: ENGINE_E_CANVAS_ART (High-DPI Cold-Press Gouache & Watercolor Canvas 2D)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import {
  drawDiegeticBar,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawSmoothVolumetricCone,
  hexAlpha,
  lerpHex,
  traceRoundRect
} from "../../live-stage.js?v=7";

export function createMode() {
  const STRIPES = [
    ["#e05368", "#fae69e"],
    ["#3f8fc9", "#fcf4dc"],
    ["#48a878", "#fae69e"],
    ["#9c5ec9", "#f7b977"]
  ];

  function drawSilkBalloon(ctx, glowCtx, cx, cy, idx, time) {
    const [cA, cB] = STRIPES[idx % STRIPES.length];
    const burnerPulse = 0.6 + 0.4 * Math.sin(time * 8 + idx * 1.7);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 1.8 + idx) * 0.04);

    ctx.strokeStyle = "#5c3c28";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.lineTo(-3.5, 16);
    ctx.moveTo(5, 9);
    ctx.lineTo(3.5, 16);
    ctx.stroke();

    ctx.fillStyle = "#8c5834";
    ctx.strokeStyle = "#241d36";
    ctx.lineWidth = 1.1;
    traceRoundRect(ctx, -4.5, 15.5, 9, 6.5, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fcf4dc";
    ctx.beginPath();
    ctx.arc(0, 11.5, 2.2 * burnerPulse, 0, Math.PI * 2);
    ctx.fill();

    const envGrad = ctx.createRadialGradient(0, 4, 2, 0, -2, 16);
    envGrad.addColorStop(0, lerpHex(cB, "#fcf4dc", 0.55));
    envGrad.addColorStop(0.55, cA);
    envGrad.addColorStop(1, lerpHex(cA, "#241d36", 0.38));
    ctx.fillStyle = envGrad;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.bezierCurveTo(-15, 2, -14, -14, 0, -15);
    ctx.bezierCurveTo(14, -14, 15, 2, 5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hexAlpha(cB, 0.72);
    ctx.beginPath();
    ctx.ellipse(0, -3, 4.4, 11.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (glowCtx) {
      glowCtx.fillStyle = hexAlpha("#ffb36b", 0.35 * burnerPulse);
      glowCtx.beginPath();
      glowCtx.arc(cx, cy, 14, 0, Math.PI * 2);
      glowCtx.fill();
    }
  }

  const DEFAULT_LIST = [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }];
  const stormSurfaceY = (modeState) => {
    const stormAlt = Number(modeState.storm_altitude || modeState.storm_y) || 80;
    return Math.max(152, 232 - Math.min(82, stormAlt * 0.14));
  };

  return {
    id: "sky_dock_balloon",
    name: "Sky-Dock Balloon Race",
    engine: "ENGINE_E_CANVAS_ART",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAINTERLY_STORYBOOK",
    readabilitySurface: "warm-parchment",
    primary: "#e05368",
    accent: "#f5b673",

    onEvent(ev, stage) {
      if (ev.type === "burner_burst") {
        stage.audio?.play("burner_whoosh");
      } else if (ev.type === "storm_front_rise") {
        stage.audio?.play("thunder_crack");
        stage.vfx.addTrauma(0.38);
        stage.vfx.triggerFlash("#cfe2f5", 0.22);
        stage.vfx.spawnLightning(240, 198, 220, 250, { color: "#fff0a6", thickness: 2, maxLife: 0.25 });
      } else if (ev.type === "sandbag_action" || ev.type === "silk_patched") {
        stage?.audio?.play?.("kite_twang");
      } else if (ev.type === "lightning_singe") {
        stage?.audio?.play?.("thunder_crack");
      }
    },
    step({ dt, vfx, W, H }) {
      if (Math.random() < dt * 12) vfx.spawnWeather(W, H, "rain", 1, { groundY: 245 });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#3a2459", "#9e4868", "#f5b673"], tension, time);
    },
    renderLayer1({ ctx, W, time }) {
      // Distant floating sky-dock mooring masts with lantern beacons
      for (const [mx, mh] of [[34, 70], [446, 58]]) {
        ctx.fillStyle = "#4a2f5c";
        ctx.beginPath();
        ctx.moveTo(mx - 12, 150);
        ctx.quadraticCurveTo(mx, 162, mx + 12, 150);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(mx - 1.5, 150 - mh, 3, mh);
        ctx.fillRect(mx - 9, 150 - mh + 6, 18, 2);
        ctx.fillStyle = hexAlpha("#ffd88a", 0.55 + 0.35 * Math.sin(time * 3 + mx));
        ctx.beginPath();
        ctx.arc(mx, 150 - mh - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 2; i += 1) {
        const ax = ((time * (10 + i * 4) + i * 240) % (W + 90)) - 45;
        const ay = 52 + i * 24;
        ctx.fillStyle = "#5c3c63";
        ctx.beginPath();
        ctx.ellipse(ax, ay, 18, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ax - 7, ay + 7, 14, 3.5);
      }
    },
    renderLayer2({ ctx, W, time }) {
      for (let i = 0; i < 5; i += 1) {
        const cx = ((i * 110 + time * 12) % (W + 80)) - 40;
        drawGouacheCluster(ctx, cx, 78 + (i % 2) * 10, 44, 15, {
          baseColor: "#f2b885",
          litColor: "#fcf0d4",
          shadeColor: "#8f5c7a",
          dabs: 5,
          seed: i
        });
      }
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 180, 0, 224, H, 28, 110, "#ffd88a", 0.16);
    },
    renderLayer4({ ctx, time }) {
      for (let b = 0; b < 3; b += 1) {
        const bx = ((time * 28 + b * 74) % 520) - 20;
        const by = 46 + b * 11 + Math.sin(time * 5 + b) * 3;
        const wing = Math.sin(time * 11 + b) * 4;
        ctx.strokeStyle = "#2b1d38";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx - 5, by - wing);
        ctx.quadraticCurveTo(bx - 2, by, bx, by + 1);
        ctx.quadraticCurveTo(bx + 2, by, bx + 5, by - wing);
        ctx.stroke();
      }
    },
    renderLayer5({ ctx, W, H, time, modeState, vfx }) {
      const stormAlt = Number(modeState.storm_altitude || modeState.storm_y) || 80;
      const sy = Math.max(152, 232 - Math.min(82, stormAlt * 0.14));
      for (let i = 0; i < 7; i += 1) {
        drawGouacheCluster(ctx, i * 82 + Math.sin(time + i) * 8, sy + 6, 56, 22, {
          baseColor: "#482673",
          litColor: "#7c4da8",
          shadeColor: "#201038",
          dabs: 5,
          seed: i + 10
        });
      }
      ctx.fillStyle = "#1d1033";
      ctx.fillRect(0, sy + 14, W, H - sy);

      if (Math.sin(time * 7) > 0.84) {
        const lx = 60 + ((Math.floor(time * 5) * 97) % 360);
        vfx.spawnLightning(lx, sy, lx - 12, sy + 36, { color: "#fff0a6", thickness: 1.4, maxLife: 0.08 });
      }
    },
    renderLayer6({ ctx, W, modeState, players, time, drawScanlineReflection, isPreview }) {
      const sy = stormSurfaceY(modeState);
      const surf = Math.round(sy + 14);
      const altMap = modeState.altitude_by_player || modeState.balloons || {};
      const list = players.length ? players.slice(0, 8) : DEFAULT_LIST;
      let maxAlt = 100;
      for (const k in altMap) maxAlt = Math.max(maxAlt, Number(altMap[k]) || 60);
      const n = list.length;

      // Cloud-sea mirror: sunset band + burner glows projected just above the
      // cloud floor so the scanline reflector paints shimmering light columns.
      if (!isPreview) {
        drawScanlineReflection(surf, 36, 0.3, 1.8, (rCtx) => {
          rCtx.fillStyle = "#f5b673";
          rCtx.fillRect(150, surf - 10, 120, 10);
          rCtx.fillStyle = "#ffd88a";
          rCtx.fillRect(186, surf - 6, 48, 6);
          for (let idx = 0; idx < n; idx += 1) {
            const bx = n === 1 ? 240 : 64 + (idx / (n - 1)) * 352;
            rCtx.fillStyle = STRIPES[idx % STRIPES.length][0];
            rCtx.fillRect(bx - 6, surf - 9, 12, 9);
          }
        });
      }
      // Long horizontal light streaks gliding over the cloud tops
      ctx.fillStyle = "rgba(255, 216, 138, 0.22)";
      for (let i = 0; i < 6; i += 1) {
        const lx = ((i * 97 + time * (14 + i * 3)) % (W + 80)) - 40;
        ctx.beginPath();
        ctx.ellipse(lx, surf + 4 + (i % 3) * 7, 22 + (i % 2) * 14, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Balloon shadows cast down onto the cloud sea (smaller + fainter when higher)
      for (let idx = 0; idx < n; idx += 1) {
        const lk = String(list[idx].login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 55;
        const ratio = Math.min(1, alt / maxAlt);
        const bx = n === 1 ? 240 : 64 + (idx / (n - 1)) * 352;
        const rx = 14 - ratio * 6;
        ctx.fillStyle = `rgba(20, 10, 40, ${(0.38 - ratio * 0.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(bx + 6 + ratio * 10, sy + 8, rx, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(20, 10, 40, ${(0.2 - ratio * 0.1).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(bx + 6 + ratio * 10, sy + 8, rx * 1.6, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const altMap = modeState.altitude_by_player || modeState.balloons || {};
      const list = players.length ? players.slice(0, 8) : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }];
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 60));

      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 55;
        const ratio = Math.min(1, alt / maxAlt);
        const bx = list.length === 1 ? 240 : 64 + (idx / (list.length - 1)) * 352;
        const by = 186 - ratio * 112 + Math.sin(time * 2.2 + idx) * 3.5;
        drawSilkBalloon(ctx, glowCtx, bx, by, idx, time);
      });

      drawDiegeticBar(ctx, glowCtx, {
        x: 96,
        y: 244,
        w: 288,
        h: 13,
        ratio: Math.min(1, (Number(modeState.storm_altitude) || 80) / Math.max(550, maxAlt)),
        colorA: "#5d24b8",
        colorB: "#fae69e",
        label: "STORM FRONT",
        valueText: `${modeState.storm_altitude || 80}M`
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "ferns");
    },
    renderLayer9({ setAmbient, addLight, players, modeState }) {
      setAmbient("#1c1636", 0.2);
      const list = players.length ? players.slice(0, 8) : [{ login_id: "p1" }, { login_id: "p2" }, { login_id: "p3" }];
      const altMap = modeState.altitude_by_player || modeState.balloons || {};
      const maxAlt = Math.max(100, ...Object.values(altMap).map((v) => Number(v) || 60));
      list.forEach((p, idx) => {
        const lk = String(p.login_id || "").toLowerCase();
        const alt = altMap[lk] !== undefined ? Number(altMap[lk]) : 55;
        const bx = list.length === 1 ? 240 : 64 + (idx / (list.length - 1)) * 352;
        const by = 186 - Math.min(1, alt / maxAlt) * 112;
        addLight(bx, by + 6, 40, "#ffb36b", 0.74, 0.12);
      });
    }
  };
}

export default createMode;
