// Mode 41: High-Stakes Vault — CSS 3D Multi-Tier Cut-Paper Pyramid Vault Climb
// Primary Engine: ENGINE_F_CSS3D_HYBRID (CSS 3D `preserve-3d` Stepped Washi Pyramid + Canvas VFX)
// Fallback / Preview: ENGINE_E_CANVAS_ART (PAPERCRAFT_SHADOWTHEATER)
// Readability Surface: warm-parchment
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { triggerMaterialFoley } from "../../audio/foley-synth.js?v=3";
import {
  drawArticulatedAvatar,
  drawCutPaperLayer,
  drawDiegeticBar,
  drawForegroundFrame,
  drawNativePipelineDome,
  drawSmoothVolumetricCone
} from "../../live-stage.js?v=7";

function clampNum(val, lo, hi, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

export function createMode() {
  let cssPyramid = null;
  const TIER_COLS = ["#4d2638", "#662d3d", "#82383f", "#a3463e", "#c95840", "#e88a48"];
  const HORIZON = 218;
  const tierPolys = [];
  for (let t = 0; t < 6; t += 1) {
    const w = 330 - t * 48;
    const y = 196 - t * 22;
    tierPolys.push([[240 - w * 0.5, y + 22], [240 - w * 0.44, y], [240 + w * 0.44, y], [240 + w * 0.5, y + 22]]);
  }
  const buildMesas = (defs) => defs.map(([x0, x1, top, cap]) => [[x0, HORIZON], [x0 + cap, top], [x0 + cap + 4, top - 2], [x1 - cap - 3, top - 1], [x1 - cap, top], [x1, HORIZON]]);
  const farMesas = buildMesas([[-20, 70, 150, 14], [52, 132, 166, 18], [300, 360, 160, 12], [350, 470, 144, 22], [440, 520, 170, 10]]);
  const nearMesas = buildMesas([[-30, 96, 176, 20], [384, 510, 168, 24]]);
  const dust = [];
  for (let i = 0; i < 26; i += 1) {
    const r1 = Math.sin(i * 12.9898) * 43758.5453;
    const r2 = Math.sin(i * 78.233) * 12543.123;
    dust.push({ sx: r1 - Math.floor(r1), sy: r2 - Math.floor(r2), sp: 10 + ((i * 7) % 11) * 2, ph: i * 1.7 });
  }
  const tilePts = [];
  for (let i = 0; i < 9; i += 1) tilePts.push(i);

  function fillPoly(ctx, pts, dx) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + dx, pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0] + dx, pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  function drawBanner(ctx, poleX, dir, time, phase) {
    ctx.fillStyle = "#3a2026";
    ctx.fillRect(poleX - 1.2, 90, 2.4, HORIZON - 90);
    ctx.fillStyle = "#e8b44c";
    ctx.beginPath();
    ctx.arc(poleX, 89, 2.4, 0, Math.PI * 2);
    ctx.fill();
    const segs = 7;
    ctx.beginPath();
    for (let j = 0; j <= segs; j += 1) {
      const x = poleX + dir * j * 5.2;
      const y = 94 + Math.sin(time * 6 + phase - j * 0.9) * j * 0.75;
      if (j === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const tipY = 94 + Math.sin(time * 6 + phase - segs * 0.9) * segs * 0.75;
    ctx.lineTo(poleX + dir * (segs * 5.2 - 7), tipY + 9);
    for (let j = segs; j >= 0; j -= 1) {
      const x = poleX + dir * j * 5.2;
      const y = 112 - j * 0.6 + Math.sin(time * 6 + phase - j * 0.9 - 0.3) * j * 0.75;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#a3363a";
    ctx.fill();
    ctx.strokeStyle = "#e8b44c";
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // Diamond vault emblem near the hoist
    const ex = poleX + dir * 9;
    const ey = 103 + Math.sin(time * 6 + phase - 1.6) * 1.2;
    ctx.fillStyle = "#faeed7";
    ctx.beginPath();
    ctx.moveTo(ex, ey - 4);
    ctx.lineTo(ex + 3.4, ey);
    ctx.lineTo(ex, ey + 4);
    ctx.lineTo(ex - 3.4, ey);
    ctx.closePath();
    ctx.fill();
  }

  function avatarSpots(modeState, players) {
    const floorMap = modeState?.floor_by_player || {};
    const list = players && players.length ? players.slice(0, 6) : [{ login_id: "p1" }, { login_id: "p2" }];
    return list.map((p, idx) => {
      const lk = String(p.login_id || "").toLowerCase();
      const fl = clampNum(floorMap[lk], 1, 15, 4 + idx * 3);
      const ratio = (fl - 1) / 14;
      return [240 + (idx - (list.length - 1) * 0.5) * (54 * (1 - ratio * 0.55)), 198 - ratio * 120];
    });
  }

  return {
    id: "high_stakes_vault",
    name: "High-Stakes Vault",
    engine: "ENGINE_F_CSS3D_HYBRID",
    fallbackEngine: "ENGINE_E_CANVAS_ART",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    readabilitySurface: "warm-parchment",
    primary: "#c94a38",
    accent: "#e8b44c",

    setupCss3D(domCtx) {
      const cols = ["#4d2638", "#662d3d", "#82383f", "#a3463e", "#c95840", "#e88a48"];
      const tiers = [];
      for (let t = 0; t < 6; t += 1) {
        const wPct = 62 - t * 8.5;
        const topPct = 69 - t * 7.8;
        const plane = domCtx.createPlane({
          width: `${wPct}%`,
          height: "9.5%",
          left: `${(100 - wPct) * 0.5}%`,
          top: `${topPct}%`,
          tint: cols[t],
          textureId: "washi_cardstock",
          border: "2px solid rgba(232, 180, 76, 0.85)"
        });
        plane.style.clipPath = "polygon(6% 0%, 94% 0%, 100% 100%, 0% 100%)";
        tiers.push(plane);
      }

      const apexSeal = domCtx.createPlane({
        width: "52px",
        height: "52px",
        left: "50%",
        top: "20%",
        tint: "#faeed7",
        textureId: "washi_cardstock",
        border: "2.5px solid rgba(232, 180, 76, 0.95)"
      });
      apexSeal.style.marginLeft = "-26px";
      apexSeal.style.marginTop = "-26px";
      apexSeal.style.clipPath = "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
      cssPyramid = { tiers, apexSeal };
    },

    updateCss3D({ time }) {
      if (!cssPyramid) return;
      cssPyramid.tiers.forEach((plane, idx) => {
        const z = 8 + idx * 9 + Math.sin(time * 2.2 + idx * 0.5) * 2.5;
        plane.style.transform = `translateZ(${z.toFixed(1)}px) rotateX(12deg)`;
      });
      cssPyramid.apexSeal.style.transform = `translateZ(72px) rotateZ(${(time * 28).toFixed(1)}deg)`;
    },

    onEvent(ev, stage) {
      if (ev.type === "vault_climb" || ev.type === "vault_chest_cracked") {
        triggerMaterialFoley("treasure_chest");
        stage?.audio?.play?.("chest_creak");
        if (ev.wager >= 3 || ev.factor >= 3) stage?.vfx?.spawnCallout?.(240, 74, "3X JEWELS!", { color: "#fae69e" });
      } else if (ev.type === "vault_gold_banked") {
        stage?.audio?.play?.("coin_cascade", { count: 4 });
      } else if (ev.type === "vault_key_polished") {
        stage?.audio?.play?.("key_click");
      } else if (ev.type === "seal_crumble" || ev.type === "vault_mimic_snap") {
        stage?.audio?.play?.("mimic_snap");
        stage?.vfx?.burstDebris?.(240, 150, 8, { color: "#c94a38", groundY: 218 });
      }
    },
    step({ dt, vfx, H }) {
      if (Math.random() < dt * 7) vfx.spawnAmbientEmber(80 + Math.random() * 320, H - 30, { color: "#e8b44c" });
    },
    renderLayer0({ ctx, W, H, tension, time }) {
      drawNativePipelineDome(ctx, W, H, "PAPERCRAFT_SHADOWTHEATER", ["#1e1324", "#472336", "#9c523b"], tension, time);
    },
    renderLayer1({ ctx }) {
      ctx.fillStyle = "#faeed7";
      ctx.beginPath();
      ctx.arc(240, 62, 28, 0, Math.PI * 2);
      ctx.fill();
    },
    renderLayer2({ ctx, W, time }) {
      // Moonlit desert mesas in two parallax ranges with rim-lit caps
      const farDx = Math.sin(time * 0.05) * 3;
      const nearDx = Math.sin(time * 0.05) * 7;
      ctx.save();
      const haze = ctx.createLinearGradient(0, 130, 0, HORIZON);
      haze.addColorStop(0, "rgba(156, 82, 59, 0)");
      haze.addColorStop(1, "rgba(196, 112, 72, 0.3)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 130, W, HORIZON - 130);
      ctx.fillStyle = "#4a2638";
      for (const m of farMesas) fillPoly(ctx, m, farDx);
      ctx.strokeStyle = "rgba(242, 184, 102, 0.35)";
      ctx.lineWidth = 0.8;
      for (const m of farMesas) {
        ctx.beginPath();
        ctx.moveTo(m[1][0] + farDx, m[1][1]);
        for (let i = 2; i <= 4; i += 1) ctx.lineTo(m[i][0] + farDx, m[i][1]);
        ctx.stroke();
      }
      // Strata bands on far buttes
      ctx.fillStyle = "rgba(140, 66, 60, 0.35)";
      for (const m of farMesas) {
        const x0 = m[1][0] + farDx;
        const w = m[4][0] - m[1][0];
        ctx.fillRect(x0 + 1, m[1][1] + 8, w - 2, 2);
        ctx.fillRect(x0 - 2, m[1][1] + 20, w + 4, 1.5);
      }
      ctx.fillStyle = "#341a2c";
      for (const m of nearMesas) fillPoly(ctx, m, nearDx);
      ctx.strokeStyle = "rgba(250, 230, 158, 0.42)";
      ctx.lineWidth = 1;
      for (const m of nearMesas) {
        ctx.beginPath();
        ctx.moveTo(m[1][0] + nearDx, m[1][1]);
        for (let i = 2; i <= 4; i += 1) ctx.lineTo(m[i][0] + nearDx, m[i][1]);
        ctx.stroke();
      }
      // Rolling dune ridge at the horizon
      ctx.fillStyle = "#6e3a38";
      ctx.beginPath();
      ctx.moveTo(0, HORIZON);
      for (let x = 0; x <= W; x += 24) ctx.lineTo(x, HORIZON - 6 - Math.sin(x * 0.03 + 1.2) * 4);
      ctx.lineTo(W, HORIZON);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    renderLayer3({ ctx, glowCtx, H }) {
      drawSmoothVolumetricCone(ctx, glowCtx, 240, 34, 240, H, 36, 190, "#f2b866", 0.18);
    },
    renderLayer4({ ctx, glowCtx, W, time, isPreview }) {
      // Circling vultures around the moon
      ctx.strokeStyle = "#2b1622";
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 2; k += 1) {
        const a = time * 0.32 + k * Math.PI;
        const vx = 240 + Math.cos(a) * (64 + k * 18);
        const vy = 70 + Math.sin(a) * 16;
        const flap = Math.sin(time * 5 + k) * 2.5;
        ctx.beginPath();
        ctx.moveTo(vx - 6, vy - flap);
        ctx.quadraticCurveTo(vx - 2, vy - 2, vx, vy);
        ctx.quadraticCurveTo(vx + 2, vy - 2, vx + 6, vy - flap);
        ctx.stroke();
      }

      // Flapping vault banners on tall poles
      drawBanner(ctx, 54, 1, time, 0);
      drawBanner(ctx, 426, -1, time, 1.3);

      // Wind-borne sand dust
      const n = isPreview ? 10 : dust.length;
      for (let i = 0; i < n; i += 1) {
        const d = dust[i];
        const x = ((d.sx * (W + 40) + time * d.sp) % (W + 40)) - 20;
        const y = 110 + d.sy * 104 + Math.sin(time * 1.3 + d.ph) * 5;
        const a = 0.25 + 0.2 * Math.sin(time * 2 + d.ph);
        ctx.fillStyle = `rgba(242, 196, 130, ${a.toFixed(3)})`;
        ctx.fillRect(x, y, 1.3, 1.1);
      }
      if (glowCtx && !isPreview) {
        glowCtx.fillStyle = "rgba(242, 184, 102, 0.08)";
        glowCtx.fillRect(0, HORIZON - 26, W, 20);
      }
    },
    renderLayer5({ ctx }) {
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
    renderLayer6({ ctx, glowCtx, W, H, time, isPreview, modeState, players, drawScanlineReflection }) {
      // Polished sandstone courtyard floor
      ctx.save();
      const floor = ctx.createLinearGradient(0, HORIZON, 0, H);
      floor.addColorStop(0, "#8c4a3a");
      floor.addColorStop(0.4, "#6e3a34");
      floor.addColorStop(1, "#3d2030");
      ctx.fillStyle = floor;
      ctx.fillRect(0, HORIZON, W, H - HORIZON);
      ctx.strokeStyle = "rgba(40, 18, 28, 0.35)";
      ctx.lineWidth = 0.8;
      for (let i = 0; i < tilePts.length; i += 1) {
        const fx = (i - 4) * 64;
        ctx.beginPath();
        ctx.moveTo(240 + fx * 0.6, HORIZON);
        ctx.lineTo(240 + fx * 1.8, H);
        ctx.stroke();
      }
      for (let y = HORIZON + 8, step = 8; y < H; step *= 1.35, y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();

      if (!isPreview && typeof drawScanlineReflection === "function") {
        drawScanlineReflection(HORIZON, Math.min(60, H - HORIZON), 0.28, 1.1, (r) => {
          for (let t = 0; t < 6; t += 1) {
            r.fillStyle = TIER_COLS[t];
            fillPoly(r, tierPolys[t], 0);
          }
          r.fillStyle = "rgba(232, 180, 76, 0.6)";
          for (let t = 0; t < 6; t += 1) r.fillRect(tierPolys[t][1][0], tierPolys[t][1][1], tierPolys[t][2][0] - tierPolys[t][1][0], 1.2);
        });
      }

      // Moonlit sheen streak and pyramid base contact shadow
      ctx.save();
      ctx.fillStyle = "rgba(20, 10, 22, 0.42)";
      ctx.beginPath();
      ctx.ellipse(240, HORIZON + 2, 172, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const spots = avatarSpots(modeState, players);
      ctx.fillStyle = "rgba(20, 10, 22, 0.3)";
      for (let i = 0; i < spots.length; i += 1) {
        ctx.beginPath();
        ctx.ellipse(spots[i][0], spots[i][1] + 1, 8, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (glowCtx) {
        glowCtx.fillStyle = `rgba(250, 238, 215, ${(0.08 + Math.sin(time * 0.8) * 0.02).toFixed(3)})`;
        glowCtx.beginPath();
        glowCtx.ellipse(240, HORIZON + 14, 40, 5, 0, 0, Math.PI * 2);
        glowCtx.fill();
      }
    },
    renderLayer7({ ctx, glowCtx, modeState, players, time }) {
      const floorMap = modeState.floor_by_player || {};
      const wagerMap = modeState.wager_by_player || {};
      const list = players.length ? players.slice(0, 6) : [{ login_id: "p1" }, { login_id: "p2" }];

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
          label: ""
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
