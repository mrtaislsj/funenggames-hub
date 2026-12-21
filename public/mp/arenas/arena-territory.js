// Arena 4: Four-Banner Kingdom Siege (mp_territory) — 10-Layer PAINTERLY_STORYBOOK Overhaul
// Sunlit alpine valley, four detailed stone faction towers (Crimson, Cobalt, Emerald, Gold) flying
// animated gouache war banners, timber walkways, braziers, arcing flaming boulders & golden horn waves.
// Strictly ZERO Unicode emojis, ZERO SVG elements, ZERO aliased pixel mixing, ZERO pure #000000/#FFFFFF.

import {
  drawBevelBar,
  drawVolumetricLightShafts
} from "../mp-canvas.js?v=7";
import {
  drawArticulatedAvatar,
  drawCausticLiquid,
  drawForegroundFrame,
  drawGouacheCluster,
  drawNativePipelineDome,
  drawTexturedBevelPanel,
  hexAlpha
} from "../../live/live-stage.js?v=7";
import { mpSprites } from "../mp-sprites.js";

const SQUAD_COLORS = Object.freeze({
  crimson: { fill: "#c9384a", hi: "#f78ca0", shade: "#731d2d", name: "CRIMSON" },
  cobalt: { fill: "#336cc9", hi: "#8cc2ff", shade: "#1b3b75", name: "COBALT" },
  gold: { fill: "#d49024", hi: "#fae287", shade: "#7a4c14", name: "GOLD" },
  emerald: { fill: "#2b9458", hi: "#82e8ae", shade: "#185232", name: "EMERALD" }
});

function towerAnchor(squadId, w, h) {
  if (squadId === "crimson") return { x: Math.round(w * 0.09), y: Math.round(h * 0.37) };
  if (squadId === "cobalt") return { x: Math.round(w * 0.91), y: Math.round(h * 0.37) };
  if (squadId === "emerald") return { x: Math.round(w * 0.09), y: Math.round(h * 0.77) };
  return { x: Math.round(w * 0.91), y: Math.round(h * 0.77) };
}

function drawGouacheHex(ctx, cx, cy, r, fill, hiColor, shadeColor, borderCol) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, hiColor);
  g.addColorStop(0.45, fill);
  g.addColorStop(1, shadeColor);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = borderCol || "#241d36";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawStorybookFactionKeep(ctx, rc, x, y, sq, intactRatio, t) {
  const tw = 34;
  const th = 56;
  const topY = y - th * 0.5;

  ctx.fillStyle = "rgba(24, 18, 36, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x, topY + th + 2, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawTexturedBevelPanel(ctx, x - tw * 0.5, topY, tw, th, {
    baseColor: "#8f857b",
    litColor: "#cfc4b8",
    textureId: "watercolor_paper",
    textureAlpha: 0.3,
    radius: 3,
    rivets: false,
    outline: "#241d36"
  });

  // Timber walkway & flickering iron brazier
  drawTexturedBevelPanel(ctx, x - tw * 0.62, topY + 20, tw * 1.24, 6, {
    baseColor: "#75482b",
    textureId: "oak_wood",
    radius: 2,
    rivets: false
  });
  ctx.fillStyle = "#f78e2c";
  ctx.beginPath();
  ctx.arc(x - tw * 0.5, topY + 18, 2.8 + Math.sin(t * 10) * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Arched gatehouse
  ctx.fillStyle = "#2b1d2e";
  ctx.beginPath();
  ctx.moveTo(x - 5, topY + th);
  ctx.lineTo(x - 5, topY + th - 12);
  ctx.arc(x, topY + th - 12, 5, Math.PI, 0);
  ctx.lineTo(x + 5, topY + th);
  ctx.closePath();
  ctx.fill();

  // Crenellations
  const crenels = Math.max(1, Math.round(intactRatio * 3));
  for (let c = 0; c < crenels; c += 1) {
    drawTexturedBevelPanel(ctx, x - tw * 0.5 + c * 12, topY - 7, 9, 8, {
      baseColor: "#9c9186",
      radius: 1.5,
      rivets: false,
      outline: "#241d36"
    });
  }

  // Flowing Gouache War Banner
  const wave = Math.sin(t * 5 + x * 0.03) * 4;
  ctx.strokeStyle = "#3b2820";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, topY - 7);
  ctx.lineTo(x, topY - 31);
  ctx.stroke();

  ctx.fillStyle = sq.fill;
  ctx.strokeStyle = sq.hi;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, topY - 30);
  ctx.quadraticCurveTo(x + 10, topY - 27 + wave, x + 20, topY - 23 - wave * 0.5);
  ctx.lineTo(x + 16, topY - 15 + wave * 0.4);
  ctx.lineTo(x, topY - 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  rc.addLight(x, topY + 12, 46, sq.fill, 0.45, 0.06);
}

function drawTerritoryLayers(ctxState, onHexLayout = null) {
  return {
    pipeline: "PAINTERLY_STORYBOOK",

    renderLayer0(rc) {
      const { ctx, W, H, tension, time } = rc;
      rc.setAmbient("#1c1a2e", 0.15);
      drawNativePipelineDome(ctx, W, H, "PAINTERLY_STORYBOOK", ["#325988", "#7da8c9", "#f5ce93"], tension, time);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      for (let c = 0; c < 4; c += 1) {
        drawGouacheCluster(ctx, ((c * 130 + time * 8) % (W + 70)) - 35, H * 0.14, 42, 14, {
          baseColor: "#f2d8b3",
          litColor: "#fcf4e3",
          shadeColor: "#9aa8c4",
          dabs: 5,
          seed: c
        });
      }
      // Alpine Gouache Mountain Ridge
      ctx.fillStyle = "#4f6287";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.34);
      ctx.lineTo(W * 0.2, H * 0.19);
      ctx.lineTo(W * 0.44, H * 0.29);
      ctx.lineTo(W * 0.72, H * 0.17);
      ctx.lineTo(W, H * 0.32);
      ctx.lineTo(W, H * 0.42);
      ctx.lineTo(0, H * 0.42);
      ctx.closePath();
      ctx.fill();
    },

    renderLayer2(rc) {
      const { ctx, W, H, time } = rc;
      const ridgeY = H * 0.33;
      for (let i = 0; i < 10; i += 1) {
        const tx = 20 + i * (W / 9.8);
        drawGouacheCluster(ctx, tx + Math.sin(time * 2 + i) * 1.2, ridgeY - 4, 12, 16, {
          baseColor: i % 2 === 0 ? "#38755b" : "#4d9164",
          litColor: "#9ee0b0",
          dabs: 4,
          seed: i
        });
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 4, color: "#fae69e", alpha: 0.15 });
      if (Math.random() < dt * (rc.isPreview ? 5 : 10)) {
        vfx.spawnWeather(W, H, "leaves", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      drawArticulatedAvatar(ctx, glowCtx, { x: W * 0.16, y: H * 0.39, scale: 1.1, color: "#c9384a", anim: time });
      drawArticulatedAvatar(ctx, glowCtx, { x: W * 0.84, y: H * 0.39, scale: 1.1, color: "#336cc9", anim: time + 1 });
    },

    renderLayer5(rc) {
      const { ctx, glowCtx, W, H, time } = rc;
      const meadowY = H * 0.32;
      const turf = ctx.createLinearGradient(0, meadowY, 0, H);
      turf.addColorStop(0, "#68b572");
      turf.addColorStop(1, "#3b7552");
      ctx.fillStyle = turf;
      ctx.fillRect(0, meadowY, W, H - meadowY);

      const riverY = H * 0.52;
      drawCausticLiquid(ctx, glowCtx, 0, riverY, W, 32, 1, "#a8eeff", "#387ca8", time);
      drawTexturedBevelPanel(ctx, W * 0.44, riverY - 2, W * 0.12, 36, {
        baseColor: "#875634",
        textureId: "oak_wood",
        radius: 3
      });

      drawTexturedBevelPanel(ctx, W * 0.21, H * 0.19, W * 0.58, H * 0.61, {
        baseColor: "#6e6878",
        textureId: "watercolor_paper",
        textureAlpha: 0.26,
        radius: 6
      });
    },

    renderLayer6(rc) {
      const { W, H } = rc;
      const riverY = H * 0.53;
      rc.drawScanlineReflection(riverY, 26, 0.24, 1.3, (rCtx) => {
        rCtx.fillStyle = "#8f857b";
        rCtx.fillRect(W * 0.09 - 16, riverY - 30, 32, 30);
        rCtx.fillRect(W * 0.91 - 16, riverY - 30, 32, 30);
      });
    },

    renderLayer7(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const teamScores = st.teamScores;
      const totalPts = Math.max(1, Object.values(teamScores).reduce((a, b) => a + b, 0));

      drawStorybookFactionKeep(ctx, rc, W * 0.09, H * 0.37, SQUAD_COLORS.crimson, Math.min(1, (teamScores.crimson || 1) / 6), time);
      drawStorybookFactionKeep(ctx, rc, W * 0.91, H * 0.37, SQUAD_COLORS.cobalt, Math.min(1, (teamScores.cobalt || 1) / 6), time);
      drawStorybookFactionKeep(ctx, rc, W * 0.09, H * 0.77, SQUAD_COLORS.emerald, Math.min(1, (teamScores.emerald || 1) / 6), time);
      drawStorybookFactionKeep(ctx, rc, W * 0.91, H * 0.77, SQUAD_COLORS.gold, Math.min(1, (teamScores.gold || 1) / 6), time);

      const tiles = st.tiles;
      const hexR = Math.min(W / 16.5, H / 12.2);
      const dx = hexR * 1.84;
      const dy = hexR * 1.56;
      const originX = W * 0.5 - dx * 2.25;
      const originY = H * 0.27;

      const computedHexes = [];
      for (let idx = 0; idx < 25; idx += 1) {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const cx = originX + col * dx + (row % 2 === 1 ? dx * 0.5 : 0);
        const cy = originY + row * dy;
        computedHexes.push({ id: idx, x: cx, y: cy, r: hexR });

        const tile = tiles[idx] || { id: idx, owner: "", kind: "plain", shield: 0 };
        const sq = tile.owner ? SQUAD_COLORS[tile.owner] : null;
        const fill = sq ? sq.fill : tile.kind === "shrine" ? "#8c5824" : "#3a405c";
        const hi = sq ? sq.hi : tile.kind === "shrine" ? "#fae287" : "#6c769c";
        const shade = sq ? sq.shade : "#23263b";
        const pulseBorder =
          st.actionActive && !st.actionResolved && Math.floor(time * 6 + idx) % 2 === 0 ? "#fcf4dc" : "#241d36";

        drawGouacheHex(ctx, cx, cy, hexR - 1, fill, hi, shade, pulseBorder);

        if (tile.kind === "shrine") {
          ctx.fillStyle = "#fae287";
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, Math.PI * 2);
          ctx.fill();
          rc.addLight(cx, cy, hexR * 1.3, "#ffd54a", 0.45, 0.08);
        } else if (tile.kind === "watchtower" || tile.kind === "hq") {
          ctx.fillStyle = "#fcf4dc";
          ctx.fillRect(cx - 2.5, cy - 4, 5, 8);
        }

        if (!rc.isPreview && Number(tile.shield) > 1 && ctx.__hiDpiQueue) {
          ctx.__hiDpiQueue.push({
            kind: "callout",
            x: cx,
            y: cy,
            text: `S${tile.shield}`,
            color: "#fff0a6",
            scale: 0.75
          });
        }
      }
      if (!rc.isPreview && typeof onHexLayout === "function") {
        onHexLayout(computedHexes);
      }

      // Arcing Flaming Boulders & Arrow Volleys
      for (const v of st.volleys) {
        const u = Math.min(1, v.t / v.dur);
        const vx = v.x0 + (v.x1 - v.x0) * u;
        const vy = v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 58;
        ctx.fillStyle = "#f78e2c";
        ctx.beginPath();
        ctx.arc(vx, vy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fcf4dc";
        ctx.beginPath();
        ctx.arc(vx, vy, 2, 0, Math.PI * 2);
        ctx.fill();
        rc.addLight(vx, vy, 26, v.color, 0.78, 0.1);
      }

      if (rc.isPreview) return;

      let barX = W * 0.18;
      const barW = W * 0.64;
      ctx.fillStyle = "#1e1a30";
      ctx.fillRect(barX - 2, 8, barW + 4, 16);
      for (const sqId of ["crimson", "cobalt", "gold", "emerald"]) {
        const segW = (Math.max(0, teamScores[sqId] || 0) / totalPts) * barW;
        if (segW > 0) {
          ctx.fillStyle = SQUAD_COLORS[sqId].fill;
          ctx.fillRect(barX, 10, segW, 12);
          barX += segW;
        }
      }

      const mySq = SQUAD_COLORS[st.mySquad] || SQUAD_COLORS.crimson;
      drawBevelBar(
        ctx,
        W * 0.24,
        H - 54,
        W * 0.52,
        16,
        (teamScores[st.mySquad] || 1) / totalPts,
        mySq.hi,
        mySq.fill,
        `YOUR BANNER (${mySq.name}): ${teamScores[st.mySquad] || 0} TILES`
      );
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      drawForegroundFrame(ctx, W, H, time, "ferns");
    }
  };
}

export function createMpTerritorySceneRenderer() {
  const demoOwners = [
    "crimson", "crimson", "", "cobalt", "cobalt",
    "crimson", "", "gold", "", "cobalt",
    "", "crimson", "gold", "cobalt", "",
    "emerald", "", "emerald", "", "gold",
    "emerald", "emerald", "", "gold", "gold"
  ];
  const demoTiles = demoOwners.map((owner, id) => ({
    id,
    owner,
    kind: id === 12 ? "shrine" : id === 0 || id === 4 || id === 20 || id === 24 ? "watchtower" : "plain",
    shield: 1
  }));
  return drawTerritoryLayers(() => {
    const t = typeof performance !== "undefined" ? performance.now() / 1000 : 1;
    return {
      teamScores: { crimson: 5, cobalt: 4, gold: 5, emerald: 4 },
      tiles: demoTiles,
      mySquad: "crimson",
      actionActive: false,
      actionResolved: false,
      volleys: [
        {
          x0: 44,
          y0: 120,
          x1: 240,
          y1: 180,
          color: "#ff7b39",
          t: (t * 0.9) % 0.65,
          dur: 0.65
        }
      ]
    };
  });
}

export function createTerritoryArena({ controlsEl, audio, loop, initialState, me }) {
  mpSprites.preloadArena("mp_territory");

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

  function renderControls() {
    controlsEl.innerHTML = "";
    if (!actionActive || actionResolved) return;

    const sq = SQUAD_COLORS[mySquadId()] || SQUAD_COLORS.crimson;

    const tag = document.createElement("span");
    tag.className = "mp-hud-pill";
    tag.style.borderColor = sq.hi;
    tag.style.color = sq.hi;
    tag.textContent = `SQUAD: ${sq.name} - TAP A HEX ON MAP!`;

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
    const pos = hexCenters[tileId] || { x: Math.round(width * 0.5), y: Math.round(height * 0.5) };
    const sqKey = mySquadId();
    const sq = SQUAD_COLORS[sqKey] || SQUAD_COLORS.crimson;
    const src = towerAnchor(sqKey, width, height);

    volleys.push({
      x0: src.x,
      y0: src.y - 18,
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

    loop.vfx?.burstSparks(pos.x, pos.y, 18, { color: sq.fill, color2: "#ffd54a", speed: 210 });
    loop.vfx?.burstDebris(pos.x, pos.y, 10, { color: "#9aa5bd", color2: sq.hi, speed: 180 });
    loop.vfx?.spawnShockwave(pos.x, pos.y, { color: sq.hi, endSize: 56, maxLife: 0.42 });

    controlsEl.innerHTML = "";
    setTimeout(() => {
      actionActive = false;
      onActionComplete?.({ tile_id: tileId, action_type: actionMode });
    }, 360);
  }

  const layers = drawTerritoryLayers(
    () => ({
      teamScores: state?.arena?.team_scores || { crimson: 1, cobalt: 1, gold: 1, emerald: 1 },
      tiles: state?.arena?.tiles || [],
      mySquad: mySquadId(),
      actionActive,
      actionResolved,
      volleys
    }),
    (nextHexes) => {
      hexCenters = nextHexes;
    }
  );

  return {
    ...layers,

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
        if (d < bestDist && d <= hc.r * 1.18) {
          bestDist = d;
          bestId = hc.id;
        }
      }
      if (bestId >= 0) {
        deployTile(bestId);
      }
    },

    update(dt, _t, w, h) {
      volleys = volleys.filter((v) => {
        v.t += dt;
        return v.t < v.dur;
      });
      if (Math.random() < dt * 0.45) {
        const keys = ["crimson", "cobalt", "emerald", "gold"];
        const a = towerAnchor(keys[Math.floor(Math.random() * 4)], w, h);
        const b = { x: Math.round(w * (0.35 + Math.random() * 0.3)), y: Math.round(h * (0.3 + Math.random() * 0.36)) };
        volleys.push({ x0: a.x, y0: a.y - 16, x1: b.x, y1: b.y, color: "#ffd54a", t: 0, dur: 0.65 });
      }
    },

    destroy() {
      if (autoTimer) clearTimeout(autoTimer);
    }
  };
}
