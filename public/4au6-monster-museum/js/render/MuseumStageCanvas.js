// Monster Museum: Fossil Restorers -- 60 FPS 16-Bit Museum Gallery Stage Canvas
// Renders Stardew/Pokemon-style museum gallery, volumetric sunbeams, dust motes,
// Solo 4-Wing diorama pedestal, 2-6P Competitive Curator's Showcase pedestals,
// parabolic fossil flight, golden dust bursts, glue splats, and VIP donor arrivals.
// Zero SVGs, zero external images, strictly printable ASCII.

import { pickVisitorQuip } from "../data/showcaseCatalog.js";

export class MuseumStageCanvas {
  constructor(canvas, atlas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.atlas = atlas;

    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.reducedMotion = false;
    this.hitStopMs = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.dustMotes = this._initDustMotes(54);
    this.visitors = this._initVisitors();
    this.particles = [];
    this.floatingBanners = [];
    this.flights = [];
    this.vipWalkers = [];
    this.cameraFlashes = [];
    this.banditBlast = null;
    this.curatorMood = "idle"; // idle | cheer | panic
    this.curatorMoodTimer = 0;
    this.quipSeed = 0;

    this.stateProvider = null;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  setStateProvider(fn) {
    this.stateProvider = fn;
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.cssWidth = w;
    this.cssHeight = h;
    this.dpr = dpr;
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener("resize", this._onResize);
  }

  _initDustMotes(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.3) * 0.015,
        vy: -0.006 - Math.random() * 0.012,
        size: Math.random() < 0.35 ? 3 : 2,
        phase: Math.random() * Math.PI * 2
      });
    }
    return out;
  }

  _initVisitors() {
    return [
      { id: "visitor_0", xFrac: 0.14, dir: 1, speed: 0.032, bobPhase: 0.4, quip: "", quipTimer: 0, jumpTimer: 0 },
      { id: "visitor_1", xFrac: 0.78, dir: -1, speed: 0.026, bobPhase: 2.1, quip: "", quipTimer: 0, jumpTimer: 0 },
      { id: "visitor_2", xFrac: 0.31, dir: 1, speed: 0.022, bobPhase: 4.3, quip: "", quipTimer: 0, jumpTimer: 0 }
    ];
  }

  triggerVisitorReaction(kind = "gold", withFlash = true) {
    this.quipSeed += 1;
    const count = kind === "fever" || kind === "goofy" ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const v = this.visitors[(this.quipSeed + i) % this.visitors.length];
      if (!v) continue;
      v.quip = pickVisitorQuip(kind, this.quipSeed + i * 3);
      v.quipTimer = 2.4;
      v.jumpTimer = 0.75;
      if (withFlash && !this.reducedMotion) {
        const w = this.cssWidth || 800;
        const h = this.cssHeight || 300;
        this.cameraFlashes.push({
          x: Math.round(v.xFrac * w),
          y: Math.round(h - 30),
          life: 0.22,
          maxLife: 0.22
        });
      }
    }
  }

  setCuratorMood(mood = "idle", duration = 1.4) {
    this.curatorMood = mood;
    this.curatorMoodTimer = duration;
  }

  triggerBanditFoiled() {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 300;
    const startX = Math.round(w * 0.67);
    const startY = Math.round(h * 0.52);
    this.banditBlast = {
      x: startX,
      y: startY,
      vx: 260,
      vy: -240,
      rot: 0,
      life: 1.1,
      maxLife: 1.1
    };
    this._spawnGoldenDustBurst(startX, startY, 28);
    this.addFloatingBanner(startX, startY - 34, "BANDIT FOILED!", "#ff6b81");
  }

  triggerAmberShower() {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 300;
    this._spawnCoinShower(w * 0.5, h * 0.42, 34);
  }

  _spawnGoldenDustBurst(x, y, count = 64) {
    if (this.reducedMotion) count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 60 + Math.random() * 190;
      this.particles.push({
        kind: "gold",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        gravity: 220,
        size: Math.random() < 0.35 ? 5 : 3,
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
        color: i % 3 === 0 ? "#fff6c7" : i % 3 === 1 ? "#ffd257" : "#5ef2ff"
      });
    }
    this.particles.push({
      kind: "ring",
      x,
      y,
      radius: 10,
      maxRadius: 95,
      life: 0.45,
      maxLife: 0.45,
      color: "#ffe38f"
    });
  }

  _spawnPlasterPuff(x, y) {
    const count = this.reducedMotion ? 8 : 26;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 90;
      this.particles.push({
        kind: "plaster",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        gravity: 110,
        size: 4,
        life: 0.5 + Math.random() * 0.35,
        maxLife: 0.85,
        color: i % 2 === 0 ? "#f0e7d5" : "#b8a78c"
      });
    }
  }

  _spawnGlueSplat(x, y) {
    const count = this.reducedMotion ? 10 : 38;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 165;
      this.particles.push({
        kind: "glue",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 340,
        size: Math.random() < 0.4 ? 6 : 4,
        life: 0.65 + Math.random() * 0.4,
        maxLife: 1.05,
        color: i % 3 === 0 ? "#fff8e3" : i % 3 === 1 ? "#e6dbb9" : "#ffd257"
      });
    }
  }

  _spawnCoinShower(x, y, count = 24) {
    if (this.reducedMotion) count = 8;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: "coin",
        x: x + (Math.random() - 0.5) * 32,
        y: y - 10,
        vx: (Math.random() - 0.5) * 120,
        vy: -120 - Math.random() * 120,
        gravity: 360,
        size: 5,
        life: 0.85 + Math.random() * 0.35,
        maxLife: 1.2,
        color: i % 2 === 0 ? "#ffd859" : "#fff5b8"
      });
    }
  }

  addFloatingBanner(x, y, text, color = "#ffe38f") {
    this.floatingBanners.push({
      x,
      y,
      text,
      color,
      life: 1.5,
      maxLife: 1.5
    });
  }

  _getTargetCoords(view, targetPlayerId) {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 300;
    if (!view || view.mode !== "multiplayer" || !Array.isArray(view.players) || view.players.length === 0) {
      return { x: w * 0.5, y: h * 0.54 };
    }
    const idx = Math.max(0, view.players.findIndex((p) => p.id === targetPlayerId));
    const count = view.players.length;
    const margin = 44;
    const usable = Math.max(200, w - margin * 2);
    const slotW = usable / count;
    const cx = margin + slotW * (idx + 0.5);
    const cy = h * 0.54;
    return { x: cx, y: cy };
  }

  triggerMountFlight(opts, onImpact) {
    const view = this.stateProvider ? this.stateProvider() : null;
    const target = this._getTargetCoords(view, opts.targetPlayerId);
    const startX = (this.cssWidth || 800) * 0.5;
    const startY = (this.cssHeight || 300) - 18;

    if (this.reducedMotion) {
      if (opts.correct) {
        this._spawnGoldenDustBurst(target.x, target.y - 12);
        this.addFloatingBanner(target.x, target.y - 46, opts.bannerText || "FOSSIL RESTORED!", "#ffe38f");
      } else if (opts.goofyPartId) {
        this._spawnGlueSplat(target.x, target.y - 12);
        this.addFloatingBanner(target.x, target.y - 46, opts.bannerText || "GLUED!", "#ff8fa3");
      } else {
        this._spawnPlasterPuff(target.x, target.y - 12);
        this.addFloatingBanner(target.x, target.y - 46, "PLASTER PATCHED", "#e6dcc8");
      }
      if (onImpact) onImpact();
      return;
    }

    this.flights.push({
      startX,
      startY,
      endX: target.x,
      endY: target.y - 10,
      progress: 0,
      duration: 0.48,
      correct: Boolean(opts.correct),
      isMultiplayer: Boolean(opts.isMultiplayer),
      goofyPartId: opts.goofyPartId || null,
      bannerText: opts.bannerText || "",
      onImpact
    });
  }

  triggerVipArrival(playerId, donor) {
    const view = this.stateProvider ? this.stateProvider() : null;
    const target = this._getTargetCoords(view, playerId);
    this._spawnCoinShower(target.x, target.y - 18, 28);
    this.addFloatingBanner(target.x, target.y - 68, `${donor.name}: +${donor.bonusPoints} PTS!`, donor.accent || "#ffe38f");
    this.vipWalkers.push({
      donorId: donor.id,
      x: target.x + 28,
      y: target.y + 20,
      life: 3.4,
      maxLife: 3.4
    });
  }

  update(dt) {
    if (this.hitStopMs > 0) {
      this.hitStopMs -= dt * 1000;
      return;
    }
    this.elapsed += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.curatorMoodTimer > 0) {
      this.curatorMoodTimer -= dt;
      if (this.curatorMoodTimer <= 0) this.curatorMood = "idle";
    }

    // Wandering museum visitors
    for (const v of this.visitors) {
      if (!this.reducedMotion) {
        v.xFrac += v.dir * v.speed * dt;
        if (v.xFrac > 0.91) {
          v.xFrac = 0.91;
          v.dir = -1;
        } else if (v.xFrac < 0.09) {
          v.xFrac = 0.09;
          v.dir = 1;
        }
      }
      if (v.quipTimer > 0) v.quipTimer = Math.max(0, v.quipTimer - dt);
      if (v.jumpTimer > 0) v.jumpTimer = Math.max(0, v.jumpTimer - dt);
    }

    // Camera flashes
    for (let i = this.cameraFlashes.length - 1; i >= 0; i--) {
      this.cameraFlashes[i].life -= dt;
      if (this.cameraFlashes[i].life <= 0) this.cameraFlashes.splice(i, 1);
    }

    // Bandit blast-off animation
    if (this.banditBlast) {
      this.banditBlast.life -= dt;
      this.banditBlast.x += this.banditBlast.vx * dt;
      this.banditBlast.y += this.banditBlast.vy * dt;
      this.banditBlast.vy += 120 * dt;
      this.banditBlast.rot += 14 * dt;
      if (this.banditBlast.life <= 0) this.banditBlast = null;
    }

    // Dust motes
    for (const m of this.dustMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
      if (m.x > 1.05) m.x = -0.05;
      if (m.x < -0.05) m.x = 1.05;
    }

    // Parabolic flights
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.progress += dt / f.duration;
      if (f.progress >= 1) {
        this.flights.splice(i, 1);
        this.hitStopMs = 42;
        this.shakeTime = 0.18;
        this.shakeIntensity = f.correct ? 3.5 : 5;
        if (f.correct) {
          this._spawnGoldenDustBurst(f.endX, f.endY);
          this.addFloatingBanner(f.endX, f.endY - 38, f.bannerText || "FOSSIL MOUNTED!", "#ffe38f");
        } else if (f.goofyPartId) {
          this._spawnGlueSplat(f.endX, f.endY);
          this.addFloatingBanner(f.endX, f.endY - 38, f.bannerText || "GOOFY GLUE SPLAT!", "#ff8fa3");
        } else {
          this._spawnPlasterPuff(f.endX, f.endY);
          this.addFloatingBanner(f.endX, f.endY - 38, "PLASTER PATCH", "#e6dcc8");
        }
        if (f.onImpact) f.onImpact();
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === "ring") {
        const ratio = 1 - p.life / p.maxLife;
        p.radius = 10 + (p.maxRadius - 10) * ratio;
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    // Floating banners
    for (let i = this.floatingBanners.length - 1; i >= 0; i--) {
      const b = this.floatingBanners[i];
      b.life -= dt;
      b.y -= 26 * dt;
      if (b.life <= 0) this.floatingBanners.splice(i, 1);
    }

    // VIP walkers
    for (let i = this.vipWalkers.length - 1; i >= 0; i--) {
      this.vipWalkers[i].life -= dt;
      if (this.vipWalkers[i].life <= 0) this.vipWalkers.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 300;
    const dpr = this.dpr || 1;
    const view = this.stateProvider ? this.stateProvider() : null;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    if (this.shakeTime > 0 && !this.reducedMotion) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.18);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    const pal = view?.wing?.palette || {
      wallTop: "#2c1b18",
      wallMid: "#472922",
      wainscot: "#5e3628",
      trim: "#d4a24c",
      accent: "#5ef2ff",
      velvet: "#6d1d30",
      beam: "rgba(255, 224, 150, 0.14)"
    };

    this._renderGalleryBackdrop(ctx, w, h, pal);
    if (view?.feverActive) {
      this._renderFeverSpotlights(ctx, w, h);
    }

    if (view?.mode === "multiplayer" && Array.isArray(view.players) && view.players.length > 0) {
      this._renderMultiplayerShowcase(ctx, w, h, view, pal);
    } else {
      this._renderSoloDiorama(ctx, w, h, view, pal);
    }

    this._renderFieldEventActor(ctx, w, h, view);
    this._renderSunbeamsAndDust(ctx, w, h, pal);
    this._renderVisitors(ctx, w, h, view);
    this._renderVipWalkers(ctx);
    this._renderFlights(ctx);
    this._renderParticles(ctx);
    this._renderCameraFlashes(ctx);
    this._renderFloatingBanners(ctx);

    ctx.restore();
  }

  _renderGalleryBackdrop(ctx, w, h, pal) {
    const wallH = Math.floor(h * 0.68);
    // Upper stone/plaster gallery wall
    const grad = ctx.createLinearGradient(0, 0, 0, wallH);
    grad.addColorStop(0, pal.wallTop);
    grad.addColorStop(1, pal.wallMid);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, wallH);

    // Arched clerestory windows
    const winCount = w > 720 ? 4 : 3;
    const spacing = w / (winCount + 1);
    for (let i = 1; i <= winCount; i++) {
      const wx = Math.round(spacing * i - 24);
      const wy = 18;
      ctx.fillStyle = "#161113";
      ctx.fillRect(wx - 3, wy - 3, 54, 62);
      ctx.fillStyle = "#a5d8e6";
      ctx.fillRect(wx, wy, 48, 56);
      ctx.fillStyle = "#d9f6ff";
      ctx.fillRect(wx + 4, wy + 4, 18, 22);
      ctx.fillRect(wx + 26, wy + 4, 18, 22);
      // Window mullions
      ctx.fillStyle = pal.trim;
      ctx.fillRect(wx + 22, wy, 4, 56);
      ctx.fillRect(wx, wy + 28, 48, 4);
    }

    // Mahogany wainscoting
    const wainY = Math.floor(wallH * 0.62);
    ctx.fillStyle = pal.wainscot;
    ctx.fillRect(0, wainY, w, wallH - wainY);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, wainY, w, 4);
    // Vertical wainscot ribs
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let x = 24; x < w; x += 48) {
      ctx.fillRect(x, wainY + 6, 4, wallH - wainY - 8);
    }

    // Polished checkerboard marble museum floor
    const floorH = h - wallH;
    const tileW = 28;
    const tileH = 14;
    for (let row = 0; row * tileH < floorH; row++) {
      for (let col = 0; col * tileW < w; col++) {
        const even = (row + col) % 2 === 0;
        ctx.fillStyle = even ? "#3f332c" : "#2d231e";
        ctx.fillRect(col * tileW, wallH + row * tileH, tileW, tileH);
      }
    }
    // Warm floor trim border
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, wallH - 2, w, 4);

    // Hanging museum brass wall lanterns
    for (let lx = 68; lx < w - 50; lx += Math.max(210, Math.floor(w / 3))) {
      const flicker = this.reducedMotion ? 1 : 0.86 + Math.sin(this.elapsed * 7 + lx) * 0.14;
      ctx.fillStyle = `rgba(255, 200, 90, ${0.18 * flicker})`;
      ctx.beginPath();
      ctx.arc(lx, wainY - 8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2b1b16";
      ctx.fillRect(lx - 4, wainY - 18, 8, 12);
      ctx.fillStyle = "#ffe38f";
      ctx.fillRect(lx - 2, wainY - 15, 4, 7);
    }
  }

  _renderSoloDiorama(ctx, w, h, view, pal) {
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.52);
    const pedW = Math.min(240, Math.round(w * 0.42));

    // Side curio glass display cases (unlocked progressively)
    const layerStates = view?.layerStates || [];
    const restoredCount = layerStates.filter((s) => s !== "none").length;
    if (w >= 540) {
      this._drawCurioCase(ctx, Math.round(w * 0.17), cy + 16, restoredCount >= 1, pal, "AMMONITE");
      this._drawCurioCase(ctx, Math.round(w * 0.83), cy + 16, restoredCount >= 3, pal, "AMBER");
    }

    // Velvet rope stanchions flanking main pedestal
    this._drawStanchion(ctx, cx - pedW * 0.62, cy + 44, cx - pedW * 0.42, cy + 44, pal);
    this._drawStanchion(ctx, cx + pedW * 0.42, cy + 44, cx + pedW * 0.62, cy + 44, pal);

    // Grand Marble & Velvet Center Pedestal
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(cx - pedW / 2 - 6, cy + 54, pedW + 12, 12);

    ctx.fillStyle = "#8a7c66";
    ctx.fillRect(cx - pedW / 2, cy + 28, pedW, 30);
    ctx.fillStyle = "#b8a88d";
    ctx.fillRect(cx - pedW / 2 - 4, cy + 24, pedW + 8, 8);
    // Velvet top runner
    ctx.fillStyle = pal.velvet;
    ctx.fillRect(cx - pedW / 2 + 8, cy + 26, pedW - 16, 8);
    // Brass plaque on pedestal front
    ctx.fillStyle = pal.trim;
    ctx.fillRect(cx - 46, cy + 38, 92, 14);
    ctx.fillStyle = "#2b1c10";
    ctx.fillRect(cx - 43, cy + 40, 86, 10);

    // Draw the multi-layer exhibit (+ any glued Solo goofy parts!)
    const exhibitId = view?.wing?.exhibitId || "clockwork_trex";
    const scale = h > 270 ? 2.4 : 2.0;
    const completed = Boolean(view?.wingCompleted);
    const goofyParts = Array.isArray(view?.goofyParts) ? view.goofyParts : [];
    this.atlas.drawExhibit(ctx, exhibitId, cx, cy - 6, {
      scale,
      layerStates,
      goofyParts,
      t: this.elapsed,
      completed
    });

    // Curator Avatar standing next to the pedestal with expressive mood reactions
    const avatarSpr = this.atlas.getAvatar(view?.avatarId || "diggs");
    let avBob = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 3.2) * 2);
    let avShakeX = 0;
    if (!this.reducedMotion) {
      if (this.curatorMood === "cheer" || view?.feverActive) {
        avBob = -Math.abs(Math.round(Math.sin(this.elapsed * 12) * 7));
      } else if (this.curatorMood === "panic") {
        avShakeX = Math.round(Math.sin(this.elapsed * 36) * 3);
      }
    }
    const avX = cx - pedW / 2 - 38 + avShakeX;
    const avY = cy + 24 + avBob;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(cx - pedW / 2 - 34, cy + 54, 24, 6);
    if (view?.feverActive) {
      ctx.fillStyle = "rgba(255, 227, 143, 0.28)";
      ctx.beginPath();
      ctx.arc(avX + 16, avY + 16, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(avatarSpr, avX, avY, 32, 32);
    if (this.curatorMood === "panic") {
      ctx.fillStyle = "#ff6b81";
      ctx.font = "bold 11px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("?!", avX + 16, avY - 4);
    } else if (this.curatorMood === "cheer") {
      ctx.fillStyle = "#ffe38f";
      ctx.font = "bold 11px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("!", avX + 16, avY - 4);
    }

    // Plaque label
    ctx.fillStyle = "#ffe8a3";
    ctx.font = "bold 9px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText((view?.wing?.exhibitName || "EXHIBIT").slice(0, 22).toUpperCase(), cx, cy + 48);
  }

  _drawCurioCase(ctx, x, y, lit, pal, label) {
    ctx.fillStyle = "#3a2219";
    ctx.fillRect(x - 24, y - 24, 48, 56);
    ctx.fillStyle = lit ? "rgba(94, 242, 255, 0.16)" : "rgba(255,255,255,0.06)";
    ctx.fillRect(x - 20, y - 20, 40, 34);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 24, y - 24, 48, 56);
    if (lit) {
      const icon = this.atlas.getIcon(label === "AMBER" ? "crown" : "fossil_slab");
      ctx.drawImage(icon, x - 11, y - 13, 22, 20);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x - 8, y - 8, 16, 12);
    }
  }

  _drawStanchion(ctx, x1, y1, x2, y2, pal) {
    ctx.fillStyle = pal.trim;
    ctx.fillRect(x1 - 3, y1 - 16, 6, 20);
    ctx.fillRect(x2 - 3, y2 - 16, 6, 20);
    ctx.strokeStyle = pal.velvet;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 11);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 2, x2, y2 - 11);
    ctx.stroke();
  }

  _renderMultiplayerShowcase(ctx, w, h, view, pal) {
    const players = view.players.slice(0, 6);
    const count = players.length;
    const margin = 36;
    const usable = Math.max(220, w - margin * 2);
    const slotW = usable / count;
    const cy = Math.round(h * 0.54);
    const pedW = Math.min(114, Math.max(58, Math.floor(slotW - 14)));
    const scale = count >= 5 ? 1.15 : count >= 4 ? 1.3 : 1.5;

    players.forEach((p, idx) => {
      const cx = Math.round(margin + slotW * (idx + 0.5));
      const isMe = p.id === view.myPlayerId;
      const isActiveTurn = view.activeTurnPlayerId ? p.id === view.activeTurnPlayerId : isMe;

      // Active pedestal spotlight
      if (isActiveTurn) {
        ctx.fillStyle = "rgba(255, 227, 143, 0.14)";
        ctx.fillRect(cx - pedW / 2 - 6, 14, pedW + 12, h - 22);
        ctx.strokeStyle = "#ffe38f";
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - pedW / 2 - 6, 14, pedW + 12, h - 22);
      }

      // Pedestal
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(cx - pedW / 2 - 2, cy + 40, pedW + 4, 8);
      ctx.fillStyle = isMe ? "#63513e" : "#54473a";
      ctx.fillRect(cx - pedW / 2, cy + 18, pedW, 24);
      ctx.fillStyle = isMe ? "#d4a24c" : "#9c8a72";
      ctx.fillRect(cx - pedW / 2 - 2, cy + 16, pedW + 4, 5);

      const meta = p.meta || {};
      const mountedCount = Number(meta.mountedCount) || 0;
      const goofyParts = Array.isArray(meta.goofyParts) ? meta.goofyParts : [];
      const exhibitId = meta.exhibitId || view?.wing?.exhibitId || "clockwork_trex";
      const layerStates = [];
      for (let i = 0; i < 6; i++) {
        layerStates.push(i < mountedCount ? "gold" : "none");
      }

      this.atlas.drawExhibit(ctx, exhibitId, cx, cy - 2, {
        scale,
        layerStates,
        goofyParts,
        t: this.elapsed + idx * 0.7,
        completed: mountedCount >= 6
      });

      // Mini curator avatar next to pedestal
      const avSpr = this.atlas.getAvatar(meta.avatarId || "diggs");
      ctx.drawImage(avSpr, cx - pedW / 2 - 4, cy + 12, 22, 22);

      // VIP Donor badge if player attracted donors
      const donorCount = Number(meta.vipDonors) || 0;
      if (donorCount > 0) {
        const donorSpr = this.atlas.getDonor("aurelia");
        const clapBob = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 6 + idx) * 1.5);
        ctx.drawImage(donorSpr, cx + pedW / 2 - 16, cy + 12 + clapBob, 20, 20);
      }

      // Nameplate & Score
      ctx.fillStyle = isMe ? "#ffe38f" : "#f5ecd7";
      ctx.font = "bold 10px Courier New, monospace";
      ctx.textAlign = "center";
      const label = (p.name || "Curator").slice(0, count >= 5 ? 8 : 11);
      ctx.fillText(label, cx, cy + 54);

      ctx.fillStyle = "#5ef2ff";
      ctx.font = "bold 9px Courier New, monospace";
      const streakTxt = p.streak >= 2 ? ` | ${p.streak}x` : "";
      ctx.fillText(`${p.score || 0}pt${streakTxt}`, cx, cy + 65);
    });
  }

  _renderSunbeamsAndDust(ctx, w, h, pal) {
    const pulse = this.reducedMotion ? 1 : 0.78 + 0.22 * Math.sin(this.elapsed * 0.9);
    ctx.save();
    ctx.fillStyle = pal.beam || "rgba(255, 224, 150, 0.14)";
    ctx.globalAlpha = pulse;
    const beamCount = w > 720 ? 4 : 3;
    const spacing = w / (beamCount + 1);
    for (let i = 1; i <= beamCount; i++) {
      const bx = spacing * i;
      ctx.beginPath();
      ctx.moveTo(bx - 22, 16);
      ctx.lineTo(bx + 22, 16);
      ctx.lineTo(bx + 92, h);
      ctx.lineTo(bx + 18, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating dust motes
    if (this.reducedMotion) return;
    for (const m of this.dustMotes) {
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.2 + m.phase));
      ctx.fillStyle = `rgba(255, 240, 195, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(m.x * w), Math.round(m.y * h), m.size, m.size);
    }
  }

  _renderFeverSpotlights(ctx, w, h) {
    ctx.save();
    const sweep1 = this.reducedMotion ? 0.35 : 0.5 + Math.sin(this.elapsed * 2.1) * 0.32;
    const sweep2 = this.reducedMotion ? 0.65 : 0.5 - Math.sin(this.elapsed * 1.7 + 1.1) * 0.32;
    const cones = [
      { topX: w * 0.2, botX: w * sweep1, color: "rgba(255, 210, 87, 0.16)" },
      { topX: w * 0.8, botX: w * sweep2, color: "rgba(94, 242, 255, 0.15)" }
    ];
    for (const c of cones) {
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(c.topX - 10, 0);
      ctx.lineTo(c.topX + 10, 0);
      ctx.lineTo(c.botX + 68, h);
      ctx.lineTo(c.botX - 68, h);
      ctx.closePath();
      ctx.fill();
    }
    // Pulsing golden border glow
    ctx.strokeStyle = "rgba(255, 227, 143, 0.55)";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.restore();
  }

  _renderFieldEventActor(ctx, w, h, view) {
    // Blasting bandit takes priority if recently foiled
    if (this.banditBlast) {
      const b = this.banditBlast;
      const spr = this.atlas.getActor("bandit");
      ctx.save();
      ctx.translate(Math.round(b.x), Math.round(b.y));
      ctx.rotate(b.rot);
      ctx.drawImage(spr, -16, -16, 32, 32);
      ctx.restore();
      return;
    }

    const ev = view?.activeEvent;
    if (!ev) return;

    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.52);

    if (ev.id === "amber_surge") {
      const spr = this.atlas.getActor("amber_crystal");
      const bob = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 4.5) * 5);
      const ax = cx;
      const ay = Math.max(32, cy - 68 + bob);
      ctx.save();
      ctx.fillStyle = "rgba(255, 210, 87, 0.25)";
      ctx.beginPath();
      ctx.arc(ax, ay + 12, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(spr, ax - 14, ay - 2, 28, 28);
      ctx.restore();
    } else if (ev.id === "fossil_bandit") {
      const spr = this.atlas.getActor("bandit");
      const creep = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 3.4) * 14);
      const bx = Math.min(w - 46, cx + 112 + creep);
      const by = cy + 20 + (this.reducedMotion ? 0 : Math.round(Math.abs(Math.sin(this.elapsed * 7)) * 3));
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(bx + 4, cy + 52, 24, 5);
      ctx.drawImage(spr, bx, by, 32, 32);
      ctx.fillStyle = "#ff6b81";
      ctx.font = "bold 9px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("BANDIT!", bx + 16, by - 4);
    } else if (ev.id === "critic_visit") {
      const spr = this.atlas.getActor("critic");
      const bob = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 2.5) * 1.5);
      const rx = Math.min(w - 46, cx + 118);
      const ry = cy + 22 + bob;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(rx + 4, cy + 52, 24, 5);
      ctx.drawImage(spr, rx, ry, 32, 32);
      ctx.fillStyle = "#e2c4ff";
      ctx.font = "bold 9px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("CRITIC", rx + 16, ry - 4);
    }
  }

  _renderVisitors(ctx, w, h, view) {
    if (view?.mode === "multiplayer" && (view.players || []).length >= 5) {
      // Keep bottom area uncluttered for 5-6P nameplates
      return;
    }
    const baseY = h - 30;
    for (const v of this.visitors) {
      const vx = Math.round(v.xFrac * w);
      const jump = v.jumpTimer > 0 && !this.reducedMotion
        ? -Math.abs(Math.round(Math.sin(this.elapsed * 16) * 7))
        : (this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 5 + v.bobPhase) * 1.2));
      const vy = baseY + jump;
      const spr = this.atlas.getActor(v.id);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(vx - 8, h - 7, 16, 4);
      ctx.drawImage(spr, vx - 12, vy, 24, 24);

      if (v.quipTimer > 0 && v.quip) {
        ctx.save();
        ctx.font = "bold 9px Courier New, monospace";
        const tw = Math.max(46, ctx.measureText(v.quip).width + 12);
        const bx = Math.max(6, Math.min(w - tw - 6, Math.round(vx - tw / 2)));
        const by = vy - 18;
        ctx.fillStyle = "#fff7e0";
        ctx.fillRect(bx, by, tw, 15);
        ctx.strokeStyle = "#2b1912";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, tw, 15);
        ctx.fillStyle = "#1b120e";
        ctx.textAlign = "center";
        ctx.fillText(v.quip, bx + tw / 2, by + 11);
        ctx.restore();
      }
    }
  }

  _renderCameraFlashes(ctx) {
    for (const fl of this.cameraFlashes) {
      const alpha = Math.max(0, fl.life / fl.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 18 * (1.2 - alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderVipWalkers(ctx) {
    for (const v of this.vipWalkers) {
      const spr = this.atlas.getDonor(v.donorId);
      const bob = this.reducedMotion ? 0 : Math.round(Math.sin(this.elapsed * 8) * 2);
      ctx.drawImage(spr, Math.round(v.x), Math.round(v.y + bob), 28, 28);
    }
  }

  _renderFlights(ctx) {
    for (const f of this.flights) {
      const t = Math.min(1, f.progress);
      const x = f.startX + (f.endX - f.startX) * t;
      const arc = Math.sin(t * Math.PI) * 78;
      const y = f.startY + (f.endY - f.startY) * t - arc;
      if (f.goofyPartId && !f.correct) {
        const spr = this.atlas.getGoofyPart(f.goofyPartId);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * Math.PI * 2);
        ctx.drawImage(spr, -16, -16, 32, 32);
        ctx.restore();
      } else {
        const spr = this.atlas.getIcon(f.correct ? "fossil_slab" : "plaster_roll");
        ctx.drawImage(spr, Math.round(x - 13), Math.round(y - 12), 26, 24);
      }
    }
  }

  _renderParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
      ctx.restore();
    }
  }

  _renderFloatingBanners(ctx) {
    for (const b of this.floatingBanners) {
      const alpha = Math.max(0, Math.min(1, b.life / 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold 12px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#16100d";
      ctx.fillText(b.text, Math.round(b.x) + 1, Math.round(b.y) + 1);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, Math.round(b.x), Math.round(b.y));
      ctx.restore();
    }
  }
}
