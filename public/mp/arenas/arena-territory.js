// Arena 4: Four-Banner Kingdom Siege (mp_territory)
// Tactical 2D hexagonal war-table map for 4 balanced squads (Crimson, Cobalt, Gold, Emerald).
// Phase 2 (3.5s): Tap interactive hex tiles to capture territory, raise Watchtowers, or claim Coin Shrines.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  OffscreenBackdropCache,
  ParticlePool,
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
  const particles = new ParticlePool(220);

  let state = initialState;
  let actionActive = false;
  let actionResolved = false;
  let actionMode = "capture";
  let onActionComplete = null;
  let autoTimer = null;
  let hexCenters = [];

  function mySquadId() {
    const myLogin = String(me?.login_id || "").toLowerCase();
    const p = (state?.players || []).find((x) => x.login_id.toLowerCase() === myLogin);
    return p?.team_id || me?.team_id || "crimson";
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

    const pos = hexCenters[tileId] || { x: 400, y: 280 };
    if (actionMode === "watchtower") {
      audio?.playWatchtowerBuild?.();
    } else {
      audio?.playTileCapture?.();
    }
    loop.triggerHitStop(45);
    loop.triggerShake(0, 1, 6, 160);

    const sq = SQUAD_COLORS[mySquadId()] || SQUAD_COLORS.crimson;
    particles.burst(pos.x, pos.y, 20, {
      colors: [sq.fill, sq.stroke, "#facc15"],
      kind: "spark",
      speedMin: 60,
      speedMax: 210
    });
    particles.spawn({ x: pos.x, y: pos.y, size: 20, color: sq.stroke, kind: "ring", life: 0.45 });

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

    handlePointerDown(nx, ny, px, py) {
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

    update(dt) {
      particles.update(dt);
    },

    render(ctx, w, h, t) {
      const bg = cache.getLayer("territory_table", w, h, (bCtx, bw, bh) => {
        const g = bCtx.createRadialGradient(bw * 0.5, bh * 0.5, 40, bw * 0.5, bh * 0.5, bw * 0.7);
        g.addColorStop(0, "#13293d");
        g.addColorStop(1, "#07101f");
        bCtx.fillStyle = g;
        bCtx.fillRect(0, 0, bw, bh);

        // Tactical Grid Watermark
        bCtx.strokeStyle = "rgba(56, 189, 248, 0.08)";
        bCtx.lineWidth = 1;
        for (let x = 0; x < bw; x += 36) {
          bCtx.beginPath();
          bCtx.moveTo(x, 0);
          bCtx.lineTo(x, bh);
          bCtx.stroke();
        }
        for (let y = 0; y < bh; y += 36) {
          bCtx.beginPath();
          bCtx.moveTo(0, y);
          bCtx.lineTo(bw, y);
          bCtx.stroke();
        }
      });
      ctx.drawImage(bg, 0, 0);

      drawVolumetricLightShafts(ctx, w, h, t, { count: 2, color: "rgba(56, 189, 248, 0.07)" });

      // 4-Squad Score Strip at Top
      const teamScores = state?.arena?.team_scores || { crimson: 1, cobalt: 1, gold: 1, emerald: 1 };
      const totalPts = Math.max(1, Object.values(teamScores).reduce((a, b) => a + b, 0));
      let barX = w * 0.14;
      const barW = w * 0.72;
      for (const sqId of ["crimson", "cobalt", "gold", "emerald"]) {
        const segW = (Math.max(0, teamScores[sqId] || 0) / totalPts) * barW;
        ctx.fillStyle = SQUAD_COLORS[sqId].fill;
        ctx.fillRect(barX, 14, segW, 18);
        barX += segW;
      }
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.14, 14, barW, 18);

      // 5x5 Offset Hexagonal Map
      const tiles = state?.arena?.tiles || [];
      const hexR = Math.min(w / 14.5, h / 11.2);
      const dx = hexR * 1.82;
      const dy = hexR * 1.56;
      const originX = w / 2 - dx * 2.25;
      const originY = h * 0.24;

      hexCenters = [];
      for (let idx = 0; idx < 25; idx += 1) {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const cx = originX + col * dx + (row % 2 === 1 ? dx * 0.5 : 0);
        const cy = originY + row * dy;
        hexCenters.push({ id: idx, x: cx, y: cy, r: hexR });

        const tile = tiles[idx] || { id: idx, owner: "", kind: "plain", shield: 0 };
        const sq = tile.owner ? SQUAD_COLORS[tile.owner] : null;
        const fill = sq ? sq.fill : tile.kind === "shrine" ? "#422006" : "#1e293b";
        const pulse = actionActive && !actionResolved ? 0.5 + 0.5 * Math.sin(t * 5 + idx * 0.3) : 0;
        const stroke = actionActive && !actionResolved
          ? `rgba(250, 204, 21, ${0.45 + pulse * 0.5})`
          : (sq ? sq.stroke : "#475569");

        drawHex(ctx, cx, cy, hexR * 0.94, fill, stroke, actionActive ? 2.5 : 2);

        if (tile.kind === "shrine") {
          mpSprites.drawSprite(ctx, "coin_shrine", cx, cy - 2, hexR * 1.05, hexR * 1.05, { fallbackKey: "coin_shrine" });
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

      // Draw brief squad summary below map
      drawBevelBar(ctx, w * 0.32, h - 78, w * 0.36, 18, (teamScores[mySquadId()] || 1) / totalPts, SQUAD_COLORS[mySquadId()].stroke, SQUAD_COLORS[mySquadId()].fill, `YOUR SQUAD: ${teamScores[mySquadId()] || 0} TILES`);
      particles.render(ctx);
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
      cache.clear();
    }
  };
}
