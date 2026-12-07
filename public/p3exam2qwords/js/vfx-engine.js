// 60fps High-End HTML5 Canvas Engine: 6 Biomes, Parallax SLR Pan, Optical Zoom,
// Multi-Frame Gen V Animated Sprites, Shiny Starbursts, Berry Toss & Clean Polaroid Capture
class VFXEngine {
  constructor(canvas, spriteEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sprites = spriteEngine;

    this.W = canvas.width;  // 960
    this.H = canvas.height; // 540

    this.time = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;

    // Encounter state
    this.currentBiome = "forest";
    this.currentEntry = null;
    this.isShiny = false;
    this.lureTier = "normal"; // normal | medium | hard | master | boss
    this.revealed = false;
    this.emergeProgress = 0;
    this.exclamationTimer = 0;
    this.shinyBurstTimer = 0;

    // Focus timing ring
    this.focusPhase = 0;
    this.focusQuality = 0;

    // Interactive SLR controls: Parallax Pan + Optical Zoom + Berry Toss
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.panX = 0;
    this.panY = 0;
    this.zoomed = false;
    this.zoomFactor = 1.0;

    // Berry toss state
    this.berry = null;
    this.berryHappyTimer = 0;
    this.berryBoosted = false;
    this.hearts = [];

    // Particles & shooting stars
    this.particles = [];
    this.burstParticles = [];
    this.shootingStar = null;

    this._initParticles();
    this._bindPointerParallax();
  }

  _bindPointerParallax() {
    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      this.targetPanX = nx * 18;
      this.targetPanY = ny * 10;
    });
    this.canvas.addEventListener("pointerleave", () => {
      this.targetPanX = 0;
      this.targetPanY = 0;
    });
  }

  setEncounter(entry, biomeKey, lureTier = "normal", isShiny = false) {
    this.currentEntry = entry;
    this.currentBiome = biomeKey || (entry ? entry.biome : "forest");
    this.lureTier = lureTier;
    this.isShiny = isShiny;
    this.revealed = false;
    this.emergeProgress = 0;
    this.exclamationTimer = 0;
    this.shinyBurstTimer = 0;
    this.focusPhase = 0;
    this.focusQuality = 0;
    this.berry = null;
    this.berryHappyTimer = 0;
    this.berryBoosted = false;
    this.hearts = [];
    this.burstParticles = [];
    this.zoomed = false;

    if (entry) {
      this.sprites.ensureSheetLoaded(entry.code, isShiny);
    }
    this._initParticles();
  }

  toggleZoom() {
    this.zoomed = !this.zoomed;
    return this.zoomed;
  }

  tossBerry() {
    if (!this.revealed || this.berry || this.berryBoosted) return false;
    this.berry = {
      t: 0,
      duration: 0.42,
      startX: this.W * 0.22,
      startY: this.H * 0.92,
      endX: this.W * 0.5,
      endY: (BIOME_CONFIG[this.currentBiome]?.groundY || 360) - 45
    };
    return true;
  }

  revealCreature() {
    this.revealed = true;
    this.emergeProgress = 0.01;
    this.exclamationTimer = 1.45;
    this.shakeTimer = this.lureTier === "boss" || this.isShiny ? 0.34 : 0.22;
    this.shinyBurstTimer = this.isShiny ? 1.8 : 0;

    const color = this.isShiny ? "#fde047" : (this.currentEntry ? this.currentEntry.aura : "#fde047");
    const count = (this.currentEntry && this.currentEntry.tier >= 5) || this.isShiny ? 54 : 34;
    const gy = BIOME_CONFIG[this.currentBiome]?.groundY || 360;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 90 + Math.random() * 195;
      this.burstParticles.push({
        x: this.W / 2,
        y: gy - 48,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 3 + Math.floor(Math.random() * 5),
        life: 0.7 + Math.random() * 0.55,
        maxLife: 1.25,
        color: i % 3 === 0 ? "#ffffff" : (this.isShiny && i % 2 === 0 ? "#f472b6" : color)
      });
    }
  }

  triggerHitStop(duration = 0.068) {
    this.hitStopTimer = duration;
  }

  getFocusAccuracy() {
    const ringRatio = 0.5 + 0.5 * Math.sin(this.focusPhase);
    const dist = Math.abs(ringRatio - 0.86);
    return Math.max(0.25, Math.min(1.0, 1.0 - dist * 1.55));
  }

  _initParticles() {
    const count = this.currentBiome === "glacier" ? 72 : 52;
    this.particles = Array.from({ length: count }, () => this._spawnParticle(true));
  }

  _spawnParticle(randomY) {
    const b = this.currentBiome;
    const isRising = b === "volcano" || b === "ruins";
    return {
      x: Math.random() * this.W,
      y: randomY ? Math.random() * this.H : (isRising ? this.H + 8 : -8),
      vx: b === "glacier" ? (Math.random() - 0.35) * 44 : (Math.random() - 0.5) * 28,
      vy: isRising ? -(26 + Math.random() * 48) : (16 + Math.random() * 34),
      size: b === "glacier" ? 2 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 3),
      phase: Math.random() * Math.PI * 2,
      kind: Math.random() < 0.14 ? "accent" : "mote"
    };
  }

  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.exclamationTimer > 0) this.exclamationTimer = Math.max(0, this.exclamationTimer - dt);
    if (this.shinyBurstTimer > 0) this.shinyBurstTimer = Math.max(0, this.shinyBurstTimer - dt);
    if (this.berryHappyTimer > 0) this.berryHappyTimer = Math.max(0, this.berryHappyTimer - dt);

    // Smooth SLR Pan & Optical Zoom interpolation
    this.panX += (this.targetPanX - this.panX) * Math.min(1, dt * 7);
    this.panY += (this.targetPanY - this.panY) * Math.min(1, dt * 7);
    const targetZoom = this.zoomed ? 1.32 : 1.0;
    this.zoomFactor += (targetZoom - this.zoomFactor) * Math.min(1, dt * 7.5);

    if (this.revealed) {
      if (this.emergeProgress < 1) {
        this.emergeProgress = Math.min(1, this.emergeProgress + dt * 3.3);
      }
      let tierSpeed = this.currentEntry ? 2.4 + this.currentEntry.tier * 0.2 : 2.6;
      if (this.berryBoosted) tierSpeed *= 0.6; // Reward berry toss with calmer lock-on!
      this.focusPhase += dt * tierSpeed;
      this.focusQuality = this.getFocusAccuracy();
    }

    // Update berry throw arc
    if (this.berry) {
      this.berry.t += dt / this.berry.duration;
      if (this.berry.t >= 1) {
        const bx = this.berry.endX;
        const by = this.berry.endY;
        this.berry = null;
        this.berryBoosted = true;
        this.berryHappyTimer = 2.0;
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * 2 * i) / 16;
          this.burstParticles.push({
            x: bx, y: by,
            vx: Math.cos(a) * (60 + Math.random() * 80),
            vy: Math.sin(a) * (60 + Math.random() * 80) - 30,
            size: 4, life: 0.65, maxLife: 0.65,
            color: i % 2 === 0 ? "#fde047" : "#fb7185"
          });
        }
        for (let i = 0; i < 5; i++) {
          this.hearts.push({
            x: bx + (Math.random() - 0.5) * 70,
            y: by - 25 - Math.random() * 20,
            vy: -38 - Math.random() * 24,
            life: 1.4 + Math.random() * 0.4,
            maxLife: 1.8
          });
        }
      }
    }

    // Hearts float
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.y += h.vy * dt;
      h.x += Math.sin(this.time * 5 + i) * 14 * dt;
      h.life -= dt;
      if (h.life <= 0) this.hearts.splice(i, 1);
    }

    // Ambient biome particles
    this.particles.forEach((p) => {
      p.x += p.vx * dt + (this.currentBiome === "forest" && p.kind === "accent" ? Math.sin(this.time * 4 + p.phase) * 28 * dt : 0);
      p.y += p.vy * dt;
      p.phase += dt * 3.2;
      if (p.y < -15 || p.y > this.H + 15 || p.x < -15 || p.x > this.W + 15) {
        Object.assign(p, this._spawnParticle(false));
      }
    });

    // Shooting star on Summit
    if (this.currentBiome === "summit") {
      if (!this.shootingStar && Math.random() < dt * 0.35) {
        this.shootingStar = {
          x: 120 + Math.random() * 680,
          y: 25 + Math.random() * 90,
          vx: -380, vy: 145, life: 0.75
        };
      } else if (this.shootingStar) {
        this.shootingStar.x += this.shootingStar.vx * dt;
        this.shootingStar.y += this.shootingStar.vy * dt;
        this.shootingStar.life -= dt;
        if (this.shootingStar.life <= 0) this.shootingStar = null;
      }
    }

    // Burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 190 * dt;
      b.life -= dt;
      if (b.life <= 0) this.burstParticles.splice(i, 1);
    }
  }

  render(includeHUD = true) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (this.shakeTimer > 0 && includeHUD) {
      const mag = this.shakeTimer * 22;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Apply SLR Optical Zoom centered slightly above stage center
    const cx = this.W / 2;
    const cy = this.H * 0.53;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.zoomFactor, this.zoomFactor);
    ctx.translate(-cx - this.panX * 0.45, -cy - this.panY * 0.45);

    const biome = this.currentBiome;
    this._drawBiomeBackground(ctx, biome);
    this._drawAmbientAtmosphere(ctx, biome);

    // Creature & Cover plane (slight extra parallax depth!)
    ctx.save();
    ctx.translate(-this.panX * 0.3, -this.panY * 0.25);
    if (this.currentEntry) {
      if (!this.revealed) {
        this._drawRustlingCover(ctx, biome);
      } else {
        this._drawAnimatedCreature(ctx, this.currentEntry, includeHUD);
      }
    }
    this._drawBerry(ctx);
    this._drawHearts(ctx);
    ctx.restore();

    // Foreground silhouette layer (strongest parallax depth)
    ctx.save();
    ctx.translate(-this.panX * 0.65, -this.panY * 0.35);
    this._drawForegroundCover(ctx, biome);
    ctx.restore();

    this._drawBurstParticles(ctx);
    ctx.restore(); // End zoom/pan transform

    // Subtle photographic lens vignette
    this._drawLensVignette(ctx);

    if (includeHUD) {
      this._drawViewfinderHUD(ctx);
    }
    ctx.restore();
  }

  _drawBiomeBackground(ctx, biome) {
    if (this.sprites.bgLoaded[biome] && this.sprites.backgrounds[biome]) {
      const bg = this.sprites.backgrounds[biome];
      // Bleed edges slightly so parallax pan never shows black bars!
      const bleed = 26;
      ctx.drawImage(bg, -bleed, -bleed, this.W + bleed * 2, this.H + bleed * 2);
      return;
    }

    // Crisp fallback gradient while image loads
    const grad = ctx.createLinearGradient(0, 0, 0, this.H);
    grad.addColorStop(0, "#10203b");
    grad.addColorStop(1, "#070c18");
    ctx.fillStyle = grad;
    ctx.fillRect(-30, -30, this.W + 60, this.H + 60);
  }

  _drawAmbientAtmosphere(ctx, biome) {
    ctx.save();

    if (biome === "forest") {
      // Drifting sunlit volumetric beams
      ctx.fillStyle = "rgba(254, 249, 195, 0.075)";
      const drift = Math.sin(this.time * 0.6) * 20;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(150 + i * 220 + drift, 0);
        ctx.lineTo(245 + i * 220 + drift, 0);
        ctx.lineTo(430 + i * 220 + drift, this.H);
        ctx.lineTo(290 + i * 220 + drift, this.H);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biome === "river") {
      // Shimmering water surface glints
      ctx.fillStyle = "rgba(186, 230, 253, 0.28)";
      for (let i = 0; i < 14; i++) {
        const wy = 345 + i * 12;
        const wx = ((this.time * 32 + i * 87) % (this.W - 60)) + 30;
        ctx.fillRect(Math.round(wx), wy, 36 + (i % 3) * 16, 3);
      }
    } else if (biome === "volcano") {
      // Pulsing magma under-glow at bottom edge
      const pulse = 0.16 + 0.08 * Math.sin(this.time * 3.2);
      const lavaGrad = ctx.createLinearGradient(0, this.H - 130, 0, this.H);
      lavaGrad.addColorStop(0, "rgba(251, 146, 60, 0)");
      lavaGrad.addColorStop(1, `rgba(249, 115, 22, ${pulse})`);
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(0, this.H - 130, this.W, 130);
    } else if (biome === "glacier") {
      // Crisp diagonal icy sunbeams
      ctx.fillStyle = "rgba(224, 242, 254, 0.09)";
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(640 + i * 95, 0);
        ctx.lineTo(710 + i * 95, 0);
        ctx.lineTo(420 + i * 140, this.H);
        ctx.lineTo(310 + i * 140, this.H);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biome === "ruins") {
      // Drifting twilight violet haze
      const mist = ctx.createLinearGradient(0, 220, 0, this.H);
      mist.addColorStop(0, "rgba(168, 85, 247, 0)");
      mist.addColorStop(1, "rgba(88, 28, 135, 0.2)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 220, this.W, this.H - 220);
    } else if (biome === "summit") {
      // Multi-band waving Northern Lights aurora
      const bands = [
        { y: 92, col: "rgba(52, 211, 153, 0.14)", spd: 1.3 },
        { y: 122, col: "rgba(244, 114, 182, 0.11)", spd: -1.0 }
      ];
      bands.forEach((b) => {
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.moveTo(0, b.y);
        for (let x = 0; x <= this.W; x += 28) {
          ctx.lineTo(x, b.y + Math.sin(x * 0.011 + this.time * b.spd) * 24);
        }
        ctx.lineTo(this.W, b.y + 62);
        ctx.lineTo(0, b.y + 62);
        ctx.closePath();
        ctx.fill();
      });

      if (this.shootingStar) {
        const s = this.shootingStar;
        ctx.strokeStyle = "rgba(254, 249, 195, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09);
        ctx.stroke();
      }
    }

    // Particles
    const moteColors = {
      forest:  { main: "#fef08a", accent: "#f9a8d4" },
      river:   { main: "#bae6fd", accent: "#ffffff" },
      volcano: { main: "#fb923c", accent: "#fde047" },
      glacier: { main: "#ffffff", accent: "#a5f3fc" },
      ruins:   { main: "#e879f9", accent: "#c084fc" },
      summit:  { main: "#f9a8d4", accent: "#fef08a" }
    };
    const mc = moteColors[biome] || moteColors.forest;
    this.particles.forEach((p) => {
      ctx.globalAlpha = 0.32 + 0.5 * Math.abs(Math.sin(p.phase));
      ctx.fillStyle = p.kind === "accent" ? mc.accent : mc.main;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      if (biome === "forest" && p.kind === "accent") {
        // Tiny fluttering pixel butterfly!
        const flap = Math.sin(this.time * 16 + p.phase) > 0 ? 3 : 1;
        ctx.fillRect(rx - flap, ry, flap, 3);
        ctx.fillRect(rx + 1, ry, flap, 3);
      } else {
        ctx.fillRect(rx, ry, p.size, p.size);
      }
    });
    ctx.restore();
  }

  _drawRustlingCover(ctx, biome) {
    const cx = this.W / 2;
    const cy = (BIOME_CONFIG[biome]?.groundY || 360) - 8;
    const isRareLure = this.lureTier === "hard" || this.lureTier === "master" || this.lureTier === "boss";
    const rustle = Math.sin(this.time * (isRareLure ? 19 : 13.5)) * (isRareLure ? 6.5 : 4.5);

    ctx.save();
    ctx.translate(cx + rustle, cy);

    // Lure signal aura ring
    if (isRareLure) {
      const pulse = 54 + Math.sin(this.time * 7.5) * 10;
      ctx.strokeStyle = this.lureTier === "boss"
        ? "rgba(244, 114, 182, 0.85)"
        : "rgba(253, 224, 71, 0.78)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 8, pulse, pulse * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (biome === "river") {
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 4;
      const r = 40 + Math.sin(this.time * 8) * 11;
      ctx.beginPath();
      ctx.ellipse(0, 10, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (biome === "volcano") {
      // Glowing ember plume
      [[-24, 6, 22, "#7c2d12"], [24, 6, 22, "#9a3412"], [0, -4, 30, "#ea580c"]].forEach(([bx, by, br, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (biome === "glacier") {
      // Frosted snow mound & crystal gleam
      [[-26, 6, 24, "#94a3b8"], [26, 6, 24, "#cbd5e1"], [0, -5, 32, "#e0f2fe"]].forEach(([bx, by, br, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (biome === "summit") {
      // Starlight dimensional shimmer
      const rad = 36 + Math.sin(this.time * 6) * 8;
      const g = ctx.createRadialGradient(0, -10, 4, 0, -10, rad);
      g.addColorStop(0, "rgba(254, 240, 138, 0.85)");
      g.addColorStop(0.5, "rgba(244, 114, 182, 0.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -10, rad, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bushColors = biome === "ruins"
        ? ["#4c1d95", "#6d28d9", "#9333ea"]
        : ["#14532d", "#15803d", "#22c55e"];
      [[-26, 5, 26], [26, 5, 26], [0, -7, 33]].forEach(([bx, by, br], idx) => {
        ctx.fillStyle = bushColors[idx];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Floating mystery indicator
    const bob = Math.sin(this.time * 5.2) * 6;
    const isBoss = this.lureTier === "boss";
    const symbol = isBoss ? "✦" : (isRareLure ? "★" : "?");
    const borderCol = isBoss ? "#f472b6" : (isRareLure ? "#fbbf24" : "#38bdf8");
    const textCol = isBoss ? "#fbcfe8" : (isRareLure ? "#fde047" : "#7dd3fc");

    ctx.fillStyle = "#091020";
    ctx.fillRect(-18, -76 + bob, 36, 36);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3;
    ctx.strokeRect(-18, -76 + bob, 36, 36);
    ctx.fillStyle = textCol;
    ctx.font = "900 24px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(symbol, 0, -50 + bob);
    ctx.restore();
  }

  _drawAnimatedCreature(ctx, entry, includeHUD = true) {
    const frame = this.sprites.getAnimatedFrame(entry.code, this.isShiny, this.time);
    if (!frame || !frame.image) return;

    const baseX = this.W / 2;
    const groundY = BIOME_CONFIG[this.currentBiome]?.groundY || 360;

    const p = this.emergeProgress;
    const emergeJump = p < 1 ? Math.sin(p * Math.PI) * 72 : 0;
    const berryHop = this.berryHappyTimer > 0
      ? Math.abs(Math.sin(this.berryHappyTimer * 9)) * 26
      : 0;

    let offsetX = 0, offsetY = 0, scaleX = 1, scaleY = 1, tilt = 0;

    if (entry.moveType === "hop") {
      const cycle = (this.time * 2.2) % (Math.PI * 2);
      const jump = Math.max(0, Math.sin(cycle));
      offsetY = -jump * 16;
      scaleY = 1 + jump * 0.05;
      scaleX = 1 / scaleY;
    } else if (entry.moveType === "float") {
      offsetY = -28 + Math.sin(this.time * 2.8) * 14;
      offsetX = Math.sin(this.time * 1.5) * 20;
      tilt = Math.sin(this.time * 2.0) * 0.05;
    } else if (entry.moveType === "warpstar") {
      offsetY = -36 + Math.sin(this.time * 3.4) * 18;
      offsetX = Math.sin(this.time * 1.7) * 34;
      tilt = Math.cos(this.time * 1.7) * 0.12;
    } else if (entry.moveType === "swim") {
      offsetY = -4 + Math.sin(this.time * 3.2) * 6;
      offsetX = Math.sin(this.time * 1.5) * 22;
    } else if (entry.moveType === "prowl") {
      offsetX = Math.sin(this.time * 1.8) * 16;
    } else {
      scaleY = 1 + Math.sin(this.time * 2.8) * 0.03;
      scaleX = 1 - Math.sin(this.time * 2.8) * 0.02;
    }

    // Smart normalized crisp scaling so small and giant Gen V sprites all look balanced!
    const desiredH = (entry.tier >= 5 ? 210 : entry.tier === 4 ? 195 : entry.tier === 3 ? 175 : 152) * (entry.scale / 2.5);
    const rawScale = desiredH / Math.max(36, frame.sh);
    const drawScale = Math.max(1.85, Math.min(3.5, rawScale));

    const drawW = frame.sw * drawScale;
    const drawH = frame.sh * drawScale;
    const finalX = baseX + offsetX;
    const finalY = groundY + offsetY - emergeJump - berryHop;

    // Remember visual center for clean auto-framed Polaroid crops
    this.lastCreatureCenterX = finalX;
    this.lastCreatureCenterY = finalY - drawH * 0.5;

    // Ground Contact Shadow
    ctx.save();
    const shadowScale = Math.max(0.5, 1 - Math.abs(offsetY - emergeJump - berryHop) / 160);
    ctx.fillStyle = "rgba(4, 8, 18, 0.56)";
    ctx.beginPath();
    ctx.ellipse(finalX, groundY + 6, Math.max(44, drawW * 0.34) * shadowScale, 13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft Rarity / Shiny Aura
    ctx.save();
    const glowR = Math.max(76, drawH * 0.52) + Math.sin(this.time * 4.5) * 10;
    const auraColor = this.isShiny ? "#fde047" : entry.aura;
    const grad = ctx.createRadialGradient(finalX, finalY - drawH * 0.45, 10, finalX, finalY - drawH * 0.45, glowR);
    grad.addColorStop(0, auraColor + (this.isShiny || entry.tier >= 5 ? "77" : "52"));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(finalX, finalY - drawH * 0.45, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Authentic Multi-Frame Sprite!
    ctx.save();
    ctx.translate(Math.round(finalX), Math.round(finalY));
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(
      frame.image,
      frame.sx, frame.sy, frame.sw, frame.sh,
      Math.round(-drawW / 2), Math.round(-drawH), Math.round(drawW), Math.round(drawH)
    );
    ctx.restore();

    // Orbiting Sparkles for Mythical / Cosmic / Shiny!
    if (entry.tier >= 6 || this.isShiny) {
      const starCount = this.isShiny ? 6 : 4;
      for (let i = 0; i < starCount; i++) {
        const a = this.time * 3.2 + (i * Math.PI * 2) / starCount;
        const sx = finalX + Math.cos(a) * (drawW * 0.52 + 16);
        const sy = finalY - drawH * 0.52 + Math.sin(a) * 32;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#ffffff";
        ctx.fillRect(Math.round(sx) - 4, Math.round(sy) - 1, 9, 3);
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 4, 3, 9);
      }
    }

    // Twin-Ring Shiny Starburst Ring on Entry!
    if (this.shinyBurstTimer > 0) {
      const prog = 1 - this.shinyBurstTimer / 1.8;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(finalX, finalY - drawH * 0.48, 40 + prog * 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Exclamation Pop "!" (HUD only — hidden on clean Polaroid wildlife photos!)
    if (includeHUD && this.exclamationTimer > 0) {
      const popY = Math.max(58, finalY - drawH - 22);
      ctx.save();
      ctx.fillStyle = this.isShiny ? "#eab308" : "#ef4444";
      ctx.fillRect(finalX - 15, popY - 28, 30, 30);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(finalX - 15, popY - 28, 30, 30);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 22px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.isShiny ? "★" : "!", finalX, popY - 6);
      ctx.restore();
    }
  }

  _drawBerry(ctx) {
    if (!this.berry) return;
    const b = this.berry;
    const t = Math.min(1, b.t);
    const x = b.startX + (b.endX - b.startX) * t;
    const y = b.startY + (b.endY - b.startY) * t - Math.sin(t * Math.PI) * 180;
    const sz = 16 - t * 4;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(t * Math.PI * 3);
    // Cute pixel Golden/Oran Berry
    ctx.fillStyle = "#7c2d12";
    ctx.beginPath();
    ctx.arc(0, 0, sz + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(0, 0, sz, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.fillRect(-5, -6, 5, 5);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(-3, -sz - 4, 6, 5);
    ctx.restore();
  }

  _drawHearts(ctx) {
    this.hearts.forEach((h) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, h.life / h.maxLife);
      ctx.fillStyle = "#fb7185";
      ctx.font = "900 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("♥", Math.round(h.x), Math.round(h.y));
      ctx.restore();
    });
  }

  _drawForegroundCover(ctx, biome) {
    ctx.save();
    const sway = Math.sin(this.time * 2.5) * 4.5;
    if (biome === "forest" || biome === "river") {
      const blades = [305, 325, 344, 616, 636, 654];
      blades.forEach((bx, i) => {
        ctx.fillStyle = i % 2 === 0 ? "#14532d" : "#22c55e";
        ctx.beginPath();
        ctx.moveTo(bx, 415);
        ctx.lineTo(bx + 8, 415);
        ctx.lineTo(bx + 4 + sway, 386 - (i % 2) * 10);
        ctx.closePath();
        ctx.fill();
      });
    } else if (biome === "volcano") {
      [[312, 418, "#f97316"], [648, 418, "#fbbf24"]].forEach(([cx, cy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy);
        ctx.lineTo(cx, cy - 26);
        ctx.lineTo(cx + 9, cy);
        ctx.closePath();
        ctx.fill();
      });
    } else if (biome === "glacier") {
      [[308, 434, "#a5f3fc"], [652, 434, "#38bdf8"]].forEach(([cx, cy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy);
        ctx.lineTo(cx, cy - 30);
        ctx.lineTo(cx + 10, cy);
        ctx.closePath();
        ctx.fill();
      });
    } else if (biome === "summit") {
      [[316, 418, "#38bdf8"], [644, 418, "#f472b6"]].forEach(([cx, cy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy);
        ctx.lineTo(cx, cy - 28);
        ctx.lineTo(cx + 9, cy);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.restore();
  }

  _drawBurstParticles(ctx) {
    this.burstParticles.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
      ctx.restore();
    });
  }

  _drawLensVignette(ctx) {
    const vig = ctx.createRadialGradient(this.W / 2, this.H / 2, this.W * 0.28, this.W / 2, this.H / 2, this.W * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(2, 6, 16, 0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.W, this.H);
  }

  _drawViewfinderHUD(ctx) {
    ctx.save();

    // Rule-of-Thirds Optical Grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.5;
    [320, 640].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, this.H - 48); ctx.stroke();
    });
    [180, 360].forEach((y) => {
      ctx.beginPath(); ctx.moveTo(76, y); ctx.lineTo(this.W - 76, y); ctx.stroke();
    });

    // Color-Coded Lure Brackets
    const bracketCol = this.lureTier === "boss"
      ? "rgba(244, 114, 182, 0.95)"
      : (this.lureTier === "hard" || this.lureTier === "master"
        ? "rgba(253, 224, 71, 0.92)"
        : "rgba(255, 255, 255, 0.84)");

    ctx.strokeStyle = bracketCol;
    ctx.lineWidth = 4;
    const bLen = 32;
    const L = 76, R = this.W - 76, T = 50, B = this.H - 50;

    ctx.beginPath(); ctx.moveTo(L, T + bLen); ctx.lineTo(L, T); ctx.lineTo(L + bLen, T); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R - bLen, T); ctx.lineTo(R, T); ctx.lineTo(R, T + bLen); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L, B - bLen); ctx.lineTo(L, B); ctx.lineTo(L + bLen, B); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R - bLen, B); ctx.lineTo(R, B); ctx.lineTo(R, B - bLen); ctx.stroke();

    // Bottom-Left Live SLR Telemetry Readout
    ctx.fillStyle = "rgba(7, 13, 27, 0.72)";
    ctx.fillRect(L + 8, B - 28, 258, 22);
    ctx.font = "700 13px 'Courier New', monospace";
    ctx.fillStyle = this.revealed ? "#4ade80" : "#93c5fd";
    ctx.textAlign = "left";
    const focal = this.zoomed ? "135mm" : "50mm";
    const afState = this.revealed ? "AF-LOCK ●" : "AF-SCAN ○";
    ctx.fillText(`${afState}  ${focal}  f/2.8  1/500  ISO400`, L + 15, B - 13);

    // Dynamic Focus Timing Ring (when Pokémon is revealed)
    if (this.revealed) {
      const fx = this.W / 2;
      const fy = (BIOME_CONFIG[this.currentBiome]?.groundY || 360) - 72;
      const ringRatio = 0.5 + 0.5 * Math.sin(this.focusPhase);
      const radius = 148 - ringRatio * 68;
      const isSweetSpot = this.focusQuality >= 0.84;

      // Dashed Gold Sweet-Spot Target Circle
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = isSweetSpot ? "rgba(253, 224, 71, 0.95)" : "rgba(255, 255, 255, 0.48)";
      ctx.lineWidth = isSweetSpot ? 3 : 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving Live Focus Ring
      ctx.strokeStyle = isSweetSpot ? "#fde047" : "rgba(251, 191, 36, 0.7)";
      ctx.lineWidth = isSweetSpot ? 6.5 : 3.5;
      ctx.beginPath();
      ctx.arc(fx, fy, radius, 0, Math.PI * 2);
      ctx.stroke();

      if (isSweetSpot) {
        ctx.fillStyle = "#fde047";
        ctx.font = "900 13px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.fillText("★ PERFECT LOCK ★", fx, fy - 102);
      }
    }

    ctx.restore();
  }

  // Renders a clean, HUD-free high-res Polaroid photograph centered on the subject!
  capturePolaroidSnapshot(targetCanvas) {
    // Temporarily render clean frame without HUD overlays or exclamation box
    this.render(false);
    const tctx = targetCanvas.getContext("2d");
    tctx.imageSmoothingEnabled = false;

    const cropW = 580;
    const cropH = Math.round(cropW * (targetCanvas.height / targetCanvas.width));
    const focusY = this.lastCreatureCenterY || (this.H * 0.5);
    const sx = Math.round((this.W - cropW) / 2);
    const sy = Math.max(0, Math.min(this.H - cropH, Math.round(focusY - cropH * 0.5)));

    tctx.drawImage(this.canvas, sx, sy, cropW, cropH, 0, 0, targetCanvas.width, targetCanvas.height);

    // Subtle warm film-stock highlight pass
    const grad = tctx.createLinearGradient(0, 0, targetCanvas.width, targetCanvas.height);
    grad.addColorStop(0, "rgba(254, 243, 199, 0.08)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.14)");
    tctx.fillStyle = grad;
    tctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

    this.render(true);
  }
}
