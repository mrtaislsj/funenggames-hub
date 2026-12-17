// Arena 4: Four-Banner Kingdom Siege (mp_territory) — HD-2D 10-Layer 32-Bit Pixel-Art Overhaul
// Four-Banner Kingdom Conquest Map: Bayer golden-dawn highland sky, parallax mountain ridges,
// pine/oak forest line, golden god-rays & autumn leaves, 4 corner tiled ashlar/mossy Heraldic Keeps
// with 6-frame billowing war banners, sparkling 6-frame caustic river bisecting the valley with
// scanline tower reflections, crisp pixel-beveled 5x5 tactical hex siege map, and arcing fire volleys.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBevelBar,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelMountainRidge,
  drawPixelSprite,
  drawVolumetricLightShafts,
  fillTiledRect
} from "../mp-canvas.js?v=4";
import { drawPixelCloudBank, drawPixelTree } from "../../live/live-pixel-atlas.js?v=4";
import { drawForegroundFrame } from "../../live/live-stage.js?v=4";
import { mpSprites } from "../mp-sprites.js";

const SQUAD_COLORS = Object.freeze({
  crimson: { fill: "#c92a3b", hi: "#ff7a88", shade: "#781726", name: "CRIMSON" },
  cobalt: { fill: "#2968c9", hi: "#7ab3ff", shade: "#183b78", name: "COBALT" },
  gold: { fill: "#d4881c", hi: "#ffe07d", shade: "#7a490d", name: "GOLD" },
  emerald: { fill: "#23944d", hi: "#75e89d", shade: "#13522b", name: "EMERALD" }
});

function towerAnchor(squadId, w, h) {
  if (squadId === "crimson") return { x: Math.round(w * 0.09), y: Math.round(h * 0.37) };
  if (squadId === "cobalt") return { x: Math.round(w * 0.91), y: Math.round(h * 0.37) };
  if (squadId === "emerald") return { x: Math.round(w * 0.09), y: Math.round(h * 0.77) };
  return { x: Math.round(w * 0.91), y: Math.round(h * 0.77) };
}

function drawPixelBevelHex(ctx, cx, cy, r, fill, hiColor, shadeColor, borderCol) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const ir = Math.max(6, Math.round(r));

  // Pixel-stepped flat-top hexagonal scanline fill (crisp integer rows, zero blurred anti-alias vectors)
  for (let dy = -ir; dy <= ir; dy += 1) {
    const ady = Math.abs(dy);
    let halfW = ir;
    if (ady > Math.floor(ir * 0.5)) {
      const rem = (ady - ir * 0.5) / (ir * 0.5);
      halfW = Math.max(2, Math.round(ir * (1 - rem * 0.58)));
    }
    // Outer 1px chromatic ink border
    ctx.fillStyle = "#0d0b1c";
    ctx.fillRect(ix - halfW - 1, iy + dy, halfW * 2 + 2, 1);

    // Highlight / body / shadow bevel ramp
    if (dy <= -ir + 2) ctx.fillStyle = borderCol || hiColor;
    else if (dy >= ir - 2) ctx.fillStyle = shadeColor;
    else ctx.fillStyle = fill;
    ctx.fillRect(ix - halfW, iy + dy, halfW * 2, 1);
  }
  // Rim highlight pixel dot
  ctx.fillStyle = hiColor;
  ctx.fillRect(ix - Math.round(ir * 0.45), iy - ir + 2, Math.round(ir * 0.9), 1);
}

function drawPixelHeraldicKeep(ctx, rc, x, y, sq, intactRatio, t) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const tw = 34;
  const th = 56;
  const topY = iy - Math.round(th * 0.5);

  drawDitheredShadow(ctx, ix, topY + th + 2, 42, 9);
  fillTiledRect(ctx, "ashlar_brick", ix - Math.round(tw * 0.5), topY, tw, th, {
    topTrim: "#b8c7d9",
    borderInk: true
  });
  fillTiledRect(ctx, "mossy_ruins", ix - Math.round(tw * 0.5), topY + th - 18, tw, 18, {
    borderInk: true
  });

  // Arched gatehouse slit
  ctx.fillStyle = "#0d0b1c";
  ctx.fillRect(ix - 5, topY + th - 15, 10, 15);
  ctx.fillStyle = "#ffa842";
  ctx.fillRect(ix - 2, topY + 14, 4, 6);

  // Destructible crenellated stone merlons
  const crenels = Math.max(1, Math.round(intactRatio * 3));
  for (let c = 0; c < crenels; c += 1) {
    const mx = ix - Math.round(tw * 0.5) + c * 12;
    fillTiledRect(ctx, "ashlar_brick", mx, topY - 7, 9, 8, {
      topTrim: "#dce6f2",
      borderInk: true
    });
  }

  // 6-frame fluttering heraldic silk banner above keep
  ctx.fillStyle = "#dce6f2";
  ctx.fillRect(ix - 1, topY - 30, 2, 24);
  drawPixelBanner(ctx, ix + 1, topY - 29, 16, 20, sq.fill, sq.hi, t + ix * 0.02);
  rc.addLight(ix, topY + 12, 44, sq.fill, 0.42, 0.06);
}

const VALLEY_SKY = ["#123154", "#28587b", "#c97b3e", "#e8b464"];

function drawTerritoryLayers(ctxState, onHexLayout = null) {
  return {
    renderLayer0(rc) {
      const { ctx, W, H, tension } = rc;
      rc.setAmbient("#141a29", 0.18);
      drawBayerBackdrop(ctx, W, H, VALLEY_SKY, tension);
    },

    renderLayer1(rc) {
      const { ctx, W, H, time } = rc;
      drawPixelCloudBank(ctx, W, Math.round(H * 0.14), time, "#ffe7a3", "#d49a6a", "#785240", 4.5);
      drawPixelMountainRidge(ctx, W, Math.round(H * 0.31), 38, 1.9, "#2d3b59", "#4f6287", 0);
    },

    renderLayer2(rc) {
      const { ctx, W, H, time } = rc;
      const ridgeY = Math.round(H * 0.33);
      fillTiledRect(ctx, "lush_grass", 0, ridgeY - 6, W, 16, {
        topTrim: "#75d96c",
        borderInk: true
      });
      // Pine & oak treeline along distant valley ridge
      for (let i = 0; i < 11; i += 1) {
        const tx = Math.round(18 + i * (W / 10.6));
        drawPixelTree(ctx, tx, ridgeY, i % 2 === 0 ? "pine" : "oak", 0.85, Math.sin(time * 2 + i) * 1.4);
      }
    },

    renderLayer3(rc) {
      const { ctx, W, H, time, dt, vfx } = rc;
      drawVolumetricLightShafts(ctx, W, H, time, { count: 4, color: "#fff0a6", alpha: 0.13 });
      if (Math.random() < dt * (rc.isPreview ? 5 : 10)) {
        vfx.spawnWeather(W, H, "leaves", 1);
      }
    },

    renderLayer4(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      // Distant stone aqueduct arches behind valley river
      for (let ax = 120; ax < W - 120; ax += 44) {
        fillTiledRect(ctx, "mossy_ruins", ax, Math.round(H * 0.27), 12, 22, {
          topTrim: "#9cb09c",
          borderInk: true
        });
      }
      // Cheering garrison pixel knights beside upper keeps
      const f6 = Math.floor(time * 7) % 6;
      drawPixelSprite(ctx, "knight_striker", f6, Math.round(W * 0.16), Math.round(H * 0.39), 2, false);
      drawPixelSprite(ctx, "knight_tank", (f6 + 2) % 6, Math.round(W * 0.84), Math.round(H * 0.39), 2, true);
      void st;
    },

    renderLayer5(rc) {
      const { ctx, W, H, time } = rc;
      const meadowY = Math.round(H * 0.32);
      // Tiled lush emerald valley meadow
      fillTiledRect(ctx, "lush_grass", 0, meadowY, W, H - meadowY, {
        topTrim: "#6be072",
        borderInk: true
      });

      // Sparkling 6-frame caustic river bisecting the valley + timber crossing bridge
      const riverY = Math.round(H * 0.52);
      fillTiledRect(ctx, "caustic_water", 0, riverY, W, 32, {
        frame: Math.floor(time * 6) % 6,
        topTrim: "#8cf2ff",
        borderInk: true
      });
      fillTiledRect(ctx, "wood_grain", Math.round(W * 0.44), riverY - 2, Math.round(W * 0.12), 36, {
        topTrim: "#e0a96d",
        borderInk: true
      });

      // Raised granite cobble tactical war-map dais in center valley
      fillTiledRect(
        ctx,
        "granite_cobble",
        Math.round(W * 0.21),
        Math.round(H * 0.19),
        Math.round(W * 0.58),
        Math.round(H * 0.61),
        {
          topTrim: "#9aa5bd",
          borderInk: true
        }
      );
    },

    renderLayer6(rc) {
      const { W, H } = rc;
      const riverY = Math.round(H * 0.53);
      // Scanline-rippled river reflection of flanking heraldic keeps
      rc.drawScanlineReflection(riverY, 26, 0.26, 1.5, (rCtx) => {
        fillTiledRect(rCtx, "ashlar_brick", Math.round(W * 0.09) - 16, riverY - 30, 32, 30);
        fillTiledRect(rCtx, "ashlar_brick", Math.round(W * 0.91) - 16, riverY - 30, 32, 30);
      });
    },

    renderLayer7(rc) {
      const { ctx, W, H, time } = rc;
      const st = ctxState();
      const teamScores = st.teamScores;
      const totalPts = Math.max(1, Object.values(teamScores).reduce((a, b) => a + b, 0));

      // Four Rival Heraldic Banner Keeps
      drawPixelHeraldicKeep(ctx, rc, W * 0.09, H * 0.37, SQUAD_COLORS.crimson, Math.min(1, (teamScores.crimson || 1) / 6), time);
      drawPixelHeraldicKeep(ctx, rc, W * 0.91, H * 0.37, SQUAD_COLORS.cobalt, Math.min(1, (teamScores.cobalt || 1) / 6), time);
      drawPixelHeraldicKeep(ctx, rc, W * 0.09, H * 0.77, SQUAD_COLORS.emerald, Math.min(1, (teamScores.emerald || 1) / 6), time);
      drawPixelHeraldicKeep(ctx, rc, W * 0.91, H * 0.77, SQUAD_COLORS.gold, Math.min(1, (teamScores.gold || 1) / 6), time);

      // 5x5 Offset Hexagonal Siege Map (pixel-beveled hexes)
      const tiles = st.tiles;
      const hexR = Math.round(Math.min(W / 16.5, H / 12.2));
      const dx = Math.round(hexR * 1.84);
      const dy = Math.round(hexR * 1.56);
      const originX = Math.round(W * 0.5 - dx * 2.25);
      const originY = Math.round(H * 0.27);

      const computedHexes = [];
      for (let idx = 0; idx < 25; idx += 1) {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const cx = originX + col * dx + (row % 2 === 1 ? Math.round(dx * 0.5) : 0);
        const cy = originY + row * dy;
        computedHexes.push({ id: idx, x: cx, y: cy, r: hexR });

        const tile = tiles[idx] || { id: idx, owner: "", kind: "plain", shield: 0 };
        const sq = tile.owner ? SQUAD_COLORS[tile.owner] : null;
        const fill = sq ? sq.fill : tile.kind === "shrine" ? "#5c3412" : "#222942";
        const hi = sq ? sq.hi : tile.kind === "shrine" ? "#ffd54a" : "#4d5a80";
        const shade = sq ? sq.shade : "#141829";
        const pulseBorder =
          st.actionActive && !st.actionResolved && (Math.floor(time * 6 + idx) % 2 === 0) ? "#fff0a6" : hi;

        drawPixelBevelHex(ctx, cx, cy, hexR - 1, fill, hi, shade, pulseBorder);

        if (tile.kind === "shrine") {
          mpSprites.drawSprite(ctx, "coin_shrine", cx, cy - 1, hexR, hexR, { fallbackKey: "coin_shrine" });
          rc.addLight(cx, cy, hexR * 1.3, "#ffd54a", 0.45, 0.08);
        } else if (tile.kind === "watchtower" || tile.kind === "hq") {
          mpSprites.drawSprite(ctx, "stone_watchtower", cx, cy - 1, hexR, hexR, { fallbackKey: "stone_watchtower" });
        }

        if (!rc.isPreview && Number(tile.shield) > 1) {
          drawPixelCallout(ctx, cx, cy + Math.round(hexR * 0.45), `S${tile.shield}`, "#fff0a6", 0.8);
        }
      }
      if (!rc.isPreview && typeof onHexLayout === "function") {
        onHexLayout(computedHexes);
      }

      // Flying Parabolic Flaming Siege Volleys
      for (const v of st.volleys) {
        const u = Math.min(1, v.t / v.dur);
        const vx = Math.round(v.x0 + (v.x1 - v.x0) * u);
        const vy = Math.round(v.y0 + (v.y1 - v.y0) * u - Math.sin(u * Math.PI) * 58);
        ctx.fillStyle = "#0d0b1c";
        ctx.fillRect(vx - 4, vy - 4, 8, 8);
        ctx.fillStyle = "#ff7b39";
        ctx.fillRect(vx - 3, vy - 3, 6, 6);
        ctx.fillStyle = "#fff0a6";
        ctx.fillRect(vx - 1, vy - 2, 3, 3);
        rc.addLight(vx, vy, 26, v.color, 0.78, 0.1);
      }

      if (rc.isPreview) return;

      // Top 4-Squad Territory Strip
      let barX = Math.round(W * 0.18);
      const barW = Math.round(W * 0.64);
      ctx.fillStyle = "#0d0b1c";
      ctx.fillRect(barX - 2, 8, barW + 4, 16);
      for (const sqId of ["crimson", "cobalt", "gold", "emerald"]) {
        const segW = Math.round((Math.max(0, teamScores[sqId] || 0) / totalPts) * barW);
        if (segW > 0) {
          ctx.fillStyle = SQUAD_COLORS[sqId].fill;
          ctx.fillRect(barX, 10, segW, 12);
          ctx.fillStyle = SQUAD_COLORS[sqId].hi;
          ctx.fillRect(barX, 10, segW, 3);
          barX += segW;
        }
      }

      const mySq = SQUAD_COLORS[st.mySquad] || SQUAD_COLORS.crimson;
      drawBevelBar(
        ctx,
        Math.round(W * 0.24),
        H - 54,
        Math.round(W * 0.52),
        16,
        (teamScores[st.mySquad] || 1) / totalPts,
        mySq.hi,
        mySq.fill,
        `YOUR BANNER (${mySq.name}): ${teamScores[st.mySquad] || 0} TILES`
      );
    },

    renderLayer8(rc) {
      const { ctx, W, H, time } = rc;
      drawForegroundFrame(ctx, W, H, "#0e1714");
      // Foreground swaying valley ferns in lower corners
      const sway = Math.round(Math.sin(time * 2.4) * 2);
      ctx.fillStyle = "#112419";
      for (let f = 0; f < 4; f += 1) {
        ctx.fillRect(8 + f * 7 + sway, H - 18 - f * 3, 5, 18 + f * 3);
        ctx.fillRect(W - 14 - f * 7 - sway, H - 18 - f * 3, 5, 18 + f * 3);
      }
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
