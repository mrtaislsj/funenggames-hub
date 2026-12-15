// OrbitalStageCanvas.js - 60fps 32-Bit Orbital Spaceport Parallax + Twin-Bay Docking Stage Renderer
// Strict Zero-SVG, Zero-Emoji module

import { drawSpacecraft32, px } from "./StarportSpriteAtlas.js";

export class OrbitalStageCanvas {
  constructor({ parallaxCanvas, dockingCanvas }) {
    this.parallaxCanvas = parallaxCanvas;
    this.dockingCanvas = dockingCanvas;
    this.pCtx = parallaxCanvas ? parallaxCanvas.getContext("2d") : null;
    this.dCtx = dockingCanvas ? dockingCanvas.getContext("2d") : null;

    this.reducedMotion = false;
    this.time = 0;
    this.lastTs = 0;
    this.rafId = 0;

    // Live telemetry state synced from TowerFSM
    this.sceneState = {
      mode: "TOWER_HUB",
      callsign: "TOWER-9 // STANDBY",
      bayLabel: "BAY-A",
      shipClass: "HAULER",
      secondaryShipClass: "SHUTTLE",
      commsUnlocked: false,
      congestion: 0,
      safetyRating: 100,
      squelchActive: false,
      bayALocked: false,
      bayBLocked: false
    };

    // Event choreography timers
    this.actionAnim = null; // { type: 'LANDING' | 'QUARANTINE' | 'DIVERTED' | 'DUAL_LANDING', elapsed: 0, duration: 1.35 }

    this.stars = this._createStars(130);
    this.bgTraffic = this._createBgTraffic(7);

    this._handleResize = () => this.resize();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._handleResize);
      this.resize();
    }
  }

  _createStars(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: ((i * 73) % 1000) / 1000,
        y: ((i * 137) % 1000) / 1000,
        size: (i % 3) + 1,
        speed: 0.004 + (i % 4) * 0.003,
        twinkle: i * 0.9,
        color: i % 5 === 0 ? "#67e8f9" : i % 7 === 0 ? "#fde68a" : "#e2e8f0"
      });
    }
    return arr;
  }

  _createBgTraffic(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (i / count) * 1.0,
        y: 0.14 + (i % 4) * 0.11,
        speed: (i % 2 === 0 ? 1 : -1) * (0.025 + (i % 3) * 0.012),
        len: 10 + (i % 3) * 6,
        hue: i % 2 === 0 ? "#38bdf8" : "#fbbf24"
      });
    }
    return arr;
  }

  resize() {
    if (!this.parallaxCanvas || typeof window === "undefined") return;
    this.parallaxCanvas.width = Math.max(320, window.innerWidth);
    this.parallaxCanvas.height = Math.max(240, window.innerHeight);
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  syncSnapshot(snap) {
    if (!snap) return;
    const q = snap.question;
    const found = new Set(snap.foundSentenceIds || []);
    this.sceneState = {
      mode: snap.state,
      callsign: q?.callsign || "STARPORT TOWER 9",
      bayLabel: q?.bayLabel || "BAY-A",
      shipClass: q?.shipClass || "HAULER",
      secondaryShipClass: q?.secondaryShipClass || "SHUTTLE",
      commsUnlocked: Boolean(snap.commsUnlocked),
      congestion: Number(snap.congestion) || 0,
      safetyRating: Number(snap.safetyRating) || 100,
      squelchActive: Boolean(snap.squelchActive),
      isRushHour: q?.mode === "RUSH_HOUR_DUAL",
      bayALocked: found.has("bayA_s8"),
      bayBLocked: found.has("bayB_s9")
    };
  }

  triggerClearanceAnim(type = "LANDING") {
    this.actionAnim = {
      type,
      elapsed: 0,
      duration: 1.3
    };
  }

  triggerDiversionAnim() {
    this.actionAnim = {
      type: "DIVERTED",
      elapsed: 0,
      duration: 1.25
    };
  }

  start() {
    if (this.rafId) return;
    const loop = (ts) => {
      const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
      this.lastTs = ts;
      if (!this.reducedMotion) {
        this.time += dt;
      }
      if (this.actionAnim) {
        this.actionAnim.elapsed += dt;
        if (this.actionAnim.elapsed >= this.actionAnim.duration) {
          this.actionAnim = null;
        }
      }
      this.renderParallax();
      this.renderDockingStage();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  renderParallax() {
    const ctx = this.pCtx;
    if (!ctx || !this.parallaxCanvas) return;
    const w = this.parallaxCanvas.width;
    const h = this.parallaxCanvas.height;

    // Deep-space cosmic gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#020617");
    sky.addColorStop(0.55, "#07142b");
    sky.addColorStop(1, "#0b2545");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Solar-Storm Plasma Ribbons (intensify with Airspace Congestion)
    const stormAlpha = 0.1 + (this.sceneState.congestion / 100) * 0.32;
    const stormGrad = ctx.createLinearGradient(0, 0, w, h * 0.45);
    stormGrad.addColorStop(0, `rgba(6, 182, 212, ${stormAlpha * 0.7})`);
    stormGrad.addColorStop(0.5, `rgba(245, 158, 11, ${stormAlpha})`);
    stormGrad.addColorStop(1, `rgba(239, 68, 68, ${stormAlpha * 0.9})`);
    ctx.fillStyle = stormGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.08);
    for (let x = 0; x <= w; x += 64) {
      const wave = Math.sin(x * 0.006 + this.time * 1.1) * 28;
      ctx.lineTo(x, h * 0.18 + wave);
    }
    ctx.lineTo(w, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Parallax 32-bit Starfield
    for (const s of this.stars) {
      const sx = ((s.x + this.time * s.speed) % 1) * w;
      const sy = s.y * h * 0.82;
      const alpha = 0.45 + 0.55 * Math.sin(this.time * 2.4 + s.twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Curved Ringed Planet Limb across Lower Horizon
    const planetR = Math.max(w, h) * 0.95;
    const planetCx = w * 0.52;
    const planetCy = h + planetR * 0.74;

    // Planetary rings behind limb
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.ellipse(planetCx, planetCy - planetR * 0.78, planetR * 0.85, planetR * 0.14, -0.11, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.16)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(planetCx, planetCy - planetR * 0.78, planetR * 0.76, planetR * 0.11, -0.11, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Atmospheric limb bloom
    const limb = ctx.createRadialGradient(planetCx, planetCy, planetR * 0.92, planetCx, planetCy, planetR * 1.03);
    limb.addColorStop(0, "#082f49");
    limb.addColorStop(0.75, "#0284c7");
    limb.addColorStop(0.92, "rgba(56, 189, 248, 0.48)");
    limb.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = limb;
    ctx.beginPath();
    ctx.arc(planetCx, planetCy, planetR * 1.03, 0, Math.PI * 2);
    ctx.fill();

    // Distant orbital traffic lanes
    for (const tr of this.bgTraffic) {
      let tx = (tr.x + this.time * tr.speed) % 1;
      if (tx < 0) tx += 1;
      const pxX = tx * w;
      const pxY = tr.y * h;
      ctx.fillStyle = tr.hue;
      ctx.fillRect(Math.round(pxX), Math.round(pxY), tr.len, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(tr.speed > 0 ? pxX + tr.len : pxX - 2), Math.round(pxY), 2, 2);
    }
  }

  renderDockingStage() {
    const ctx = this.dCtx;
    if (!ctx || !this.dockingCanvas) return;
    ctx.imageSmoothingEnabled = false;
    const w = this.dockingCanvas.width;
    const h = this.dockingCanvas.height;

    // Viewport space backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#040b1a");
    bg.addColorStop(0.55, "#0a1933");
    bg.addColorStop(1, "#111c33");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Distant starport docking spires & nebula band
    for (let i = 0; i < 36; i++) {
      const sx = (i * 53 + Math.floor(this.time * 8)) % w;
      const sy = (i * 29) % Math.floor(h * 0.56);
      px(ctx, sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, i % 3 === 0 ? "#67e8f9" : "#cbd5e1");
    }

    // Upper orbital gantry truss
    px(ctx, 0, 0, w, 18, "#0f172a");
    px(ctx, 0, 18, w, 3, "#1e293b");
    for (let gx = 12; gx < w; gx += 44) {
      px(ctx, gx, 3, 24, 11, "#1e293b");
      const strobe = Math.sin(this.time * 4 + gx) > 0.3;
      px(ctx, gx + 10, 7, 4, 4, strobe ? "#22d3ee" : "#0e7490");
    }

    // Twin Orbital Landing Pads Deck (Perspective 32-Bit Steel Platform)
    const deckY = Math.round(h * 0.62);
    px(ctx, 0, deckY, w, h - deckY, "#0f172a");
    px(ctx, 0, deckY, w, 5, "#334155");

    // Draw Bay A (Left-Center) & Bay B (Right-Center)
    const st = this.sceneState;
    const bayAActive = st.isRushHour || st.bayLabel === "BAY-A";
    const bayBActive = st.isRushHour || st.bayLabel === "BAY-B";

    this._drawLandingPad(ctx, 44, deckY + 14, 248, 72, {
      label: "BAY-A",
      active: bayAActive,
      unlocked: st.isRushHour ? st.bayALocked || st.commsUnlocked : bayAActive && st.commsUnlocked,
      quarantined: this.actionAnim?.type === "QUARANTINE" && bayAActive,
      diverting: this.actionAnim?.type === "DIVERTED" && bayAActive
    });

    this._drawLandingPad(ctx, 356, deckY + 14, 248, 72, {
      label: "BAY-B",
      active: bayBActive,
      unlocked: st.isRushHour ? st.bayBLocked || st.commsUnlocked : bayBActive && st.commsUnlocked,
      quarantined: this.actionAnim?.type === "QUARANTINE" && bayBActive,
      diverting: this.actionAnim?.type === "DIVERTED" && bayBActive
    });

    // Spacecraft Choreography
    const anim = this.actionAnim;
    const tNorm = anim ? Math.min(1, anim.elapsed / anim.duration) : 0;

    if (st.isRushHour) {
      // Stage 11: SIMULTANEOUS TWO-SHIP MULTI-BAY RUSH HOUR!
      this._renderApproachingShip(ctx, {
        padCx: 168,
        padCy: deckY + 24,
        shipClass: st.shipClass || "HAULER",
        unlocked: st.bayALocked || st.commsUnlocked,
        anim,
        tNorm,
        phaseOffset: 0
      });
      this._renderApproachingShip(ctx, {
        padCx: 480,
        padCy: deckY + 24,
        shipClass: st.secondaryShipClass || "SHUTTLE",
        unlocked: st.bayBLocked || st.commsUnlocked,
        anim,
        tNorm,
        phaseOffset: 1.7
      });

      // Cross-bay cargo comparison laser link
      ctx.save();
      ctx.strokeStyle = st.commsUnlocked ? "rgba(52, 211, 153, 0.85)" : "rgba(251, 191, 36, 0.65)";
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(215, deckY - 22);
      ctx.lineTo(435, deckY - 22);
      ctx.stroke();
      ctx.restore();
    } else {
      const targetCx = st.bayLabel === "BAY-B" ? 480 : 168;
      this._renderApproachingShip(ctx, {
        padCx: targetCx,
        padCy: deckY + 24,
        shipClass: st.shipClass || "HAULER",
        unlocked: st.commsUnlocked,
        anim,
        tNorm,
        phaseOffset: 0
      });
    }

    // Radio Squelch Static Interference Bars on Viewport
    if (st.squelchActive) {
      for (let sy = 22; sy < h - 18; sy += 10) {
        const barAlpha = 0.14 + ((sy * 17 + Math.floor(this.time * 60)) % 20) * 0.01;
        ctx.fillStyle = `rgba(248, 113, 113, ${barAlpha})`;
        ctx.fillRect(0, sy, w, 4);
      }
    }

    // Foreground ATC Window Mullions & Telemetry Overlay Header
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Top-left & top-right HUD telemetry tags
    px(ctx, 12, 26, 208, 22, "rgba(7, 18, 38, 0.86)");
    ctx.fillStyle = "#67e8f9";
    ctx.font = "bold 11px monospace";
    ctx.fillText(st.callsign, 20, 41);

    const statusLabel = anim?.type === "DIVERTED"
      ? "WAVE-OFF // SHIP DIVERTED"
      : anim?.type === "QUARANTINE"
        ? "CONTAINMENT FIELD ACTIVE"
        : anim?.type === "LANDING" || anim?.type === "DUAL_LANDING"
          ? "TOUCHDOWN // CLAMPS LOCKED"
          : st.commsUnlocked
            ? "COMMS OPEN // READY TO CLEAR"
            : "COMMS LOCKED // SCAN MANIFEST";

    const badgeColor = anim?.type === "DIVERTED"
      ? "#ef4444"
      : st.commsUnlocked
        ? "#10b981"
        : "#f59e0b";

    px(ctx, w - 236, 26, 224, 22, "rgba(7, 18, 38, 0.88)");
    px(ctx, w - 236, 26, 5, 22, badgeColor);
    ctx.fillStyle = badgeColor;
    ctx.fillText(statusLabel, w - 224, 41);
  }

  _drawLandingPad(ctx, x, y, w, h, { label, active, unlocked, quarantined, diverting }) {
    px(ctx, x, y, w, h, active ? "#172554" : "#0f172a");
    px(ctx, x + 4, y + 4, w - 8, h - 8, "#091224");

    const borderCol = diverting
      ? "#ef4444"
      : quarantined
        ? "#f59e0b"
        : unlocked
          ? "#10b981"
          : active
            ? "#22d3ee"
            : "#334155";

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    // Animated runway approach chevrons
    const stepPhase = Math.floor(this.time * 6) % 4;
    for (let i = 0; i < 5; i++) {
      const cx = x + 22 + i * 38;
      const lit = active && ((i % 4) === stepPhase || unlocked);
      px(ctx, cx, y + 28, 18, 4, lit ? borderCol : "#1e293b");
      px(ctx, cx + 4, y + 36, 18, 4, lit ? borderCol : "#1e293b");
    }

    // Hydraulic tractor clamps left/right
    px(ctx, x - 6, y + 18, 8, 34, "#475569");
    px(ctx, x + w - 2, y + 18, 8, 34, "#475569");

    // Pad Callsign Paint
    ctx.fillStyle = active ? "#e2e8f0" : "#475569";
    ctx.font = "bold 12px monospace";
    ctx.fillText(label, x + w - 58, y + h - 12);
  }

  _renderApproachingShip(ctx, { padCx, padCy, shipClass, unlocked, anim, tNorm, phaseOffset }) {
    const hoverBob = Math.sin(this.time * 2.8 + phaseOffset) * 5;
    let shipX = padCx - 16 + Math.sin(this.time * 1.4 + phaseOffset) * 8;
    let shipY = padCy - 46 + hoverBob;
    let bankAngle = 0;
    let landed = false;
    let diverting = false;
    let quarantined = false;

    if (anim) {
      if (anim.type === "DIVERTED") {
        diverting = true;
        shipX = padCx + tNorm * 125;
        shipY = padCy - 46 - tNorm * tNorm * 95;
        bankAngle = -0.35 * tNorm;
      } else if (anim.type === "QUARANTINE") {
        quarantined = true;
        shipX = padCx;
        shipY = padCy - 28;
      } else if (anim.type === "LANDING" || anim.type === "DUAL_LANDING") {
        shipX = padCx;
        shipY = padCy - 46 + tNorm * 34;
        landed = tNorm > 0.82;
      }
    }

    // Vertical tractor / guidance beam under ship
    if (!diverting) {
      const beamGrad = ctx.createLinearGradient(0, shipY, 0, padCy + 20);
      const beamRgb = quarantined ? "245, 158, 11" : unlocked ? "16, 185, 129" : "34, 211, 238";
      beamGrad.addColorStop(0, `rgba(${beamRgb}, 0.04)`);
      beamGrad.addColorStop(1, `rgba(${beamRgb}, 0.28)`);
      ctx.fillStyle = beamGrad;
      ctx.fillRect(shipX - 34, shipY + 10, 68, Math.max(8, padCy + 16 - shipY));
    }

    drawSpacecraft32(ctx, shipX, shipY, {
      shipClass,
      scale: 2,
      thrustPhase: this.time + phaseOffset,
      bankAngle,
      diverting,
      landed,
      quarantined,
      highlightOpen: unlocked
    });
  }
}
