// Arena 4: Four-Banner Kingdom Siege (mp_territory) — `painted_epic` 2.5D Painted Parallax Pass
// 5-Layer Grand Sunlit Medieval Valley: four rival heraldic banner towers (Crimson, Cobalt, Emerald, Gold)
// with destructible crenellated stone battlements & fluttering silk war banners, catapult volleys & archer fire
// arcing between towers, tactical 2D hex siege map, and a golden triumph horn climax.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  drawBevelBar,
  drawVolumetricLightShafts
} from "../mp-canvas.js";
import { mpSprites } from "../mp-sprites.js";

const SQUAD_COLORS = Object.freeze({
  crimson: { fill: "#dc2626", stroke: "#fca5a5", name: "CRIMSON" },
  cobalt: { fill: "#2563eb", stroke: "#93c5fd", name: "COBALT" },
  gold: { fill: "#d97706", stroke: "#fde68a", name: "GOLD" },
  emerald: { fill: "#16a34a", stroke: "#86efac", name: "EMERALD" }
});

export function createTerritoryArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_territory");

  const cache = new OffscreenBackdropCache();

  let state = initialState;
  let actionActive = false;
  let actionResolved = false;
  let actionMode = "capture";
  let onActionComplete = null;
  let autoTimer = null;
  let hexCenters = [];
  let volleys = [];

  function mySquadId() {
    const myLogin = String(me?.login_id || "").toLowerCase();
    const p = (state?.players || []).find((x) => x.login_id.toLowerCase() === myLogin);
    return p?.team_id || me?.team_id || "crimson";
  }

  function towerAnchor(squadId, w, h) {
    if (squadId === "crimson") return { x: w * 0.09, y: h * 0.34 };
    if (squadId === "cobalt") return { x: w * 0.91, y: h * 0.34 };
    if (squadId === "emerald") return { x: w * 0.09, y: h * 0.78 };
    return { x: w * 0.91, y: h * 0.78 };
  }

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive || actionResolved) return;

    const sq = SQUAD_COLORS[mySquadId()] || SQUAD_COLORS.crimson;

    const tag = document.createElement("span");
    tag.className = "mp-hud-pill";
    tag.style.borderColor = sq.stroke;
    tag.style.color = sq.stroke;
    tag.textContent = `SQUAD: ${sq.name} — TAP A HEX ON MAP!`;

    const capBtn = document.createElement("button");
    capBtn.type = "button";
    capBtn.className = `mp-action-btn ${actionMode === "capture" ? "gold" : ""}`;
    capBtn.textContent = "CLAIM / SIEGE";
    capBtn.addEventListener("click", () => {
      actionMode = "capture";
      renderControls();
    });

    const towerBtn = document.createElement("button");
    towerBtn.type = "button";
    towerBtn.className = `mp-action-btn ${actionMode === "watchtower" ? "emerald" : ""}`;
    towerBtn.textContent = "RAISE WATCHTOWER";
    towerBtn.addEventListener("click", () => {
      actionMode = "watchtower";
      renderControls();
    });

    const quickBtn = document.createElement("button");
    quickBtn.type = "button";
    quickBtn.className = "mp-action-btn crimson";
    quickBtn.textContent = "AUTO-DEPLOY";
    quickBtn.addEventListener("click", () => deployTile(pickSmartTileId()));

    controlsEl.append(tag, capBtn, towerBtn, quickBtn);
  }

  function pickSmartTileId() {
    const tiles = state?.arena?.tiles || [];
    const team = mySquadId();
    const shrine = tiles.find((t) => t.kind === "shrine" && t.owner !== team);
    if (shrine) return shrine.id;
    const neutral = tiles.find((t) => !t.owner);
    if (neutral) return neutral.id;
    const enemy = tiles.find((t) => t.owner && t.owner !== team);
    return enemy ? enemy.id : 12;
  }

  function deployTile(tileId) {
    if (!actionActive || actionResolved) return;
    actionResolved = true;
    if (autoTimer) clearTimeout(autoTimer);

    const { width, height } = loop.getSize();
    const pos = hexCenters[tileId] || { x: width * 0.5, y: height * 0.5 };
    const sqKey = mySquadId();
    const sq = SQUAD_COLORS[sqKey] || SQUAD_COLORS.crimson;
    const src = towerAnchor(sqKey, width, height);

    // Launch catapult boulder & archer volley from our Heraldic Banner Tower onto target hex!
    volleys.push({
      x0: src.x,
      y0: src.y - 24,
      x1: pos.x,
      y1: pos.y,
      color: sq.fill,
      t: 0,
      dur: 0.34
    });

    if (actionMode === "watchtower") {
      audio?.play?.("triumph_horn");
    } else {
      audio?.playTileCapture?.();
    }
    loop.triggerHitStop(45);
    loop.triggerShake(0, 1, 7, 175);
    loop.zoomPunch?.(0.036);

    loop.vfx?.burstSparks(pos.x, pos.y, 20, { color: sq.fill, color2: "#facc15", speed: 260 });
    loop.vfx?.burstDebris(pos.x, pos.y, 10, { color: "#94a3b8", color2: sq.stroke, speed: 220 });
    loop.vfx?.spawnShockwave(pos.x, pos.y, { color: sq.stroke, endSize: 85, maxLife: 0.42 });

    controlsEl.innerHTML = "";
    setTimeout(() => {
      actionActive = false;
      onActionComplete?.({ tile_id: tileId, action_type: actionMode });
    }, 360);
  }

  function drawHex(ctx, cx, cy, r, fill, stroke, lineW = 2) {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const ang = (Math.PI / 3) * i - Math.PI / 6;
      const hx = cx + r * Math.cos(ang);
      const hy = cy + r * Math.sin(ang);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.stroke();
  }

  function drawHeraldicBannerTower(ctx, x, y, sq, intactRatio, t, flipBanner = false) {
    const towerW = 46;
    const towerH = 82;
    ctx.save();
    ctx.translate(x, y);

    // Stone Keep Body
    const sg = ctx.createLinearGradient(-towerW * 0.5, -towerH * 0.5, towerW * 0.5, towerH * 0.5);
    sg.addColorStop(0, "#64748b");
    sg.addColorStop(1, "#334155");
    ctx.fillStyle = sg;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.fillRect(-towerW * 0.5, -towerH * 0.5, towerW, towerH);
    ctx.strokeRect(-towerW * 0.5, -towerH * 0.5, towerW, towerH);

    // Destructible Crenellated Stone Battlements
    const crenels = Math.max(1, Math.round(intactRatio * 3));
    for (let c = 0; c < crenels; c += 1) {
      const cx = -towerW * 0.5 + c * 17;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx, -towerH * 0.5 - 9, 12, 9);
    }

    // Fluttering Silk War Banner
    const dir = flipBanner ? -1 : 1;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -towerH * 0.5 - 9);
    ctx.lineTo(0, -towerH * 0.5 - 42);
    ctx.stroke();

    ctx.fillStyle = sq.fill;
    ctx.beginPath();
    ctx.moveTo(0, -towerH * 0.5 - 40);
    ctx.lineTo(dir * 28, -towerH * 0.5 - 32 + Math.sin(t * 5.5 + x) * 4);
    ctx.lineTo(0, -towerH * 0.5 - 22);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    loop.addLightHalo?.(x, y - towerH * 0.4, 58, sq.fill, 0.35);
  }

  return {
    updateState(nextState) {
      state = nextState;
    },

    startActionWindow(_info, doneCb) {
      onActionComplete = doneCb;
      actionActive = true;
      actionResolved = false;
      actionMode = "capture";
      renderControls();

      if (autoTimer) clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (!actionResolved) deployTile(pickSmartTileId());
      }, 3500);
    },

    handlePointerDown(_nx, _ny, px, py) {
      if (!actionActive || actionResolved || hexCenters.length === 0) return;
      let bestId = -1;
      let bestDist = Infinity;
      for (const hc of hexCenters) {
        const d = Math.hypot(px - hc.x, py - hc.y);
        if (d < bestDist && d <= hc.r * 1.15) {
          bestDist = d;
          bestId = hc.id;
        }
      }
      if (bestId >= 0) {
        deployTile(bestId);
      }
    },

    update(dt, t, w, h) {
      volleys = volleys.filter((v) => {
        v.t += dt;
        return v.t < v.dur;
      });
      // Ambient cross-valley archer/catapult skirmish every ~2.4s
      if (Math.random() < dt * 0.45) {
        const keys = ["crimson", "cobalt", "emerald", "gold"];
        const a = towerAnchor(keys[Math.floor(Math.random() * 4)], w, h);
        const b = { x: w * (0.35 + Math.random() * 0.3), y: h * (0.32 + Math.random() * 0.36) };
        volleys.push({ x0: a.x, y0: a.y - 22, x1: b.x, y1: b.y, color: "#facc15", t: 0, dur: 0.65 });
      }
    },

    render(ctx, w, h, t) {
      // LAYER 0 & 1: Cached Sunlit Medieval Valley Sky, Distant Mountain Ridges & Emerald Meadow
      const bg = cache.getLayer("territory_valley_v2", w, h, (bCtx, bw, bh) => {
        const sky = bCtx.createLinearGradient(0, 0, 0, bh);
        sky.addColorStop(0, "#0c4a6e");
        sky.addColorStop(0.26, "#d97706");
        sky.addColorStop(0.38, "#14532d");
        sky.addColorStop(1, "#061a14");
        bCtx.fillStyle = sky;
        bCtx.fillRect(0, 0, bw, bh);

        // Distant Valley Ridges
        bCtx.fillStyle = "#1e293b";
        bCtx.beginPath();
        bCtx.moveTo(0, bh * 0.32);
        for (let i = 0; i <= 10; i += 1) {
          bCtx.lineTo((bw / 10) * i, bh * 0.25 - Math.abs(Math.sin(i * 1.5)) * 28);
        }
        bCtx.lineTo(bw, bh * 0.38);
        bCtx.lineTo(0, bh * 0.38);
        bCtx.closePath();
        bCtx.fill();
      });
      ctx.drawImage(bg, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 4, color: "rgba(254, 243, 199, 0.12)" });

      // LAYER 2: Four Rival Heraldic Banner Towers Flanking the Valley
      const teamScores = state?.arena?.team_scores || { crimson: 1, cobalt: 1, gold: 1, emerald: 1 };
      const totalPts = Math.max(1, Object.values(teamScores).reduce((a, b) => a + b, 0));

      drawHeraldicBannerTower(ctx, w * 0.09, h * 0.36, SQUAD_COLORS.crimson, Math.min(1, (teamScores.crimson || 1) / 6), t, false);
      drawHeraldicBannerTower(ctx, w * 0.91, h * 0.36, SQUAD_COLORS.cobalt, Math.min(1, (teamScores.cobalt || 1) / 6), t, true);
      drawHeraldicBannerTower(ctx, w * 0.09, h * 0.78, SQUAD_COLORS.emerald, Math.min(1, (teamScores.emerald || 1) / 6), t, false);
      drawHeraldicBannerTower(ctx, w * 0.91, h * 0.78, SQUAD_COLORS.gold, Math.min(1, (teamScores.gold || 1) / 6), t, true);

      // 4-Squad Score Strip at Top
      let barX = w * 0.16;
      const barW = w * 0.68;
      for (const sqId of ["crimson", "cobalt", "gold", "emerald"]) {
        const segW = (Math.max(0, teamScores[sqId] || 0) / totalPts) * barW;
        ctx.fillStyle = SQUAD_COLORS[sqId].fill;
        ctx.fillRect(barX, 12, segW, 18);
        barX += segW;
      }
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.16, 12, barW, 18);

      // LAYER 3: 5x5 Offset Hexagonal Siege Map & Arcing Catapult/Archer Volleys
      const tiles = state?.arena?.tiles || [];
      const hexR = Math.min(w / 15.2, h / 11.4);
      const dx = hexR * 1.82;
      const dy = hexR * 1.56;
      const originX = w / 2 - dx * 2.25;
      const originY = h * 0.25;

      hexCenters = [];
      for (let idx = 0; idx < 25; idx += 1) {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const cx = originX + col * dx + (row % 2 === 1 ? dx * 0.5 : 0);
        const cy = originY + row * dy;
        hexCenters.push({ id: idx, x: cx, y: cy, r: hexR });

        const tile = tiles[idx] || { id: idx, owner: "", kind: "plain", shield: 0 };
        const sq = tile.owner ? SQUAD_COLORS[tile.owner] : null;
        const fill = sq ? sq.fill : tile.kind === "shrine" ? "#422006" : "rgba(15, 23, 42, 0.88)";
        const pulse = actionActive && !actionResolved ? 0.5 + 0.5 * Math.sin(t * 5 + idx * 0.3) : 0;
        const stroke =
          actionActive && !actionResolved
            ? `rgba(250, 204, 21, ${0.45 + pulse * 0.5})`
            : sq
              ? sq.stroke
              : "#64748b";

        drawHex(ctx, cx, cy, hexR * 0.94, fill, stroke, actionActive ? 2.5 : 2);

        if (tile.kind === "shrine") {
          mpSprites.drawSprite(ctx, "coin_shrine", cx, cy - 2, hexR * 1.05, hexR * 1.05, { fallbackKey: "coin_shrine" });
          loop.addLightHalo?.(cx, cy, hexR * 1.1, "#facc15", 0.38);
        } else if (tile.kind === "watchtower" || tile.kind === "hq") {
          mpSprites.drawSprite(ctx, "stone_watchtower", cx, cy - 2, hexR * 1.05, hexR * 1.05, { fallbackKey: "stone_watchtower" });
        }

        if (Number(tile.shield) > 1) {
          ctx.fillStyle = "#fef08a";
          ctx.font = "900 10px Orbitron, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`S${tile.shield}`, cx, cy + hexR * 0.56);
        }
      }

      // Render Flying Parabolic Siege Volleys
      for (const v of volleys) {
        const u = Math.min(1, v.t / v.dur);
        const vx = v.x0 + (v.x1 - v.x0) * u;
        const vy = v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 78;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        loop.addLightHalo?.(vx, vy, 24, v.color, 0.7);
      }

      const mySq = SQUAD_COLORS[mySquadId()] || SQUAD_COLORS.crimson;
      drawBevelBar(
        ctx,
        w * 0.3,
        h - 74,
        w * 0.4,
        18,
        (teamScores[mySquadId()] || 1) / totalPts,
        mySq.stroke,
        mySq.fill,
        `YOUR BANNER (${mySq.name}): ${teamScores[mySquadId()] || 0} TILES`
      );
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
      cache.clear();
    }
  };
}
