// 60fps HTML5 Canvas Renderer: Biomes, Animated Creatures, Focus Ring & Polaroid Capture
class VFXEngine {
  constructor(canvas, spriteEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sprites = spriteEngine;

    this.time = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;

    this.currentEntry = null;
    this.isHardPrompt = false;
    this.revealed = false;
    this.emergeProgress = 0;
    this.exclamationTimer = 0;

    this.focusPhase = 0;
    this.focusQuality = 0;

    this.particles = Array.from({ length: 44 }, () => this._spawnParticle(true));
    this.burstParticles = [];
  }

  setEncounter(entry, isHardPrompt = false) {
    this.currentEntry = entry;
    this.isHardPrompt = isHardPrompt;
    this.revealed = false;
    this.emergeProgress = 0;
    this.exclamationTimer = 0;
    this.focusPhase = 0;
    this.burstParticles = [];
    this.particles = Array.from({ length: 46 }, () => this._spawnParticle(true));
  }

  revealCreature() {
    this.revealed = true;
    this.emergeProgress = 0.01;
    this.exclamationTimer = 1.4;
    this.shakeTimer = 0.24;

    const color = this.currentEntry ? this.currentEntry.aura : "#fde047";
    const count = this.currentEntry && this.currentEntry.tier >= 5 ? 42 : 28;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 75 + Math.random() * 155;
      this.burstParticles.push({
        x: 400,
        y: 280,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        size: 3 + Math.floor(Math.random() * 4),
        life: 0.7 + Math.random() * 0.4,
        maxLife: 1.1,
        color: i % 3 === 0 ? "#ffffff" : color
      });
    }
  }

  triggerHitStop(duration = 0.065) {
    this.hitStopTimer = duration;
  }

  getFocusAccuracy() {
    const ringRatio = 0.5 + 0.5 * Math.sin(this.focusPhase);
    const dist = Math.abs(ringRatio - 0.85);
    return Math.max(0.25, Math.min(1.0, 1.0 - dist * 1.65));
  }

  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.exclamationTimer > 0) this.exclamationTimer -= dt;

    if (this.revealed) {
      if (this.emergeProgress < 1) {
        this.emergeProgress = Math.min(1, this.emergeProgress + dt * 3.4);
      }
      const tierSpeed = this.currentEntry ? 2.6 + this.currentEntry.tier * 0.22 : 2.8;
      this.focusPhase += dt * tierSpeed;
      this.focusQuality = this.getFocusAccuracy();
    }

    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 3;
      if (p.y < -10 || p.y > 490 || p.x < -10 || p.x > 810) {
        Object.assign(p, this._spawnParticle(false));
      }
    });

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 180 * dt;
      b.life -= dt;
      if (b.life <= 0) this.burstParticles.splice(i, 1);
    }
  }

  _spawnParticle(randomY) {
    const biome = this.currentEntry ? this.currentEntry.biome : "forest";
    return {
      x: Math.random() * 800,
      y: randomY ? Math.random() * 480 : (biome === "ruins" ? 485 : -5),
      vx: (Math.random() - 0.5) * 24,
      vy: biome === "ruins" ? -(20 + Math.random() * 35) : (12 + Math.random() * 24),
      size: 2 + Math.floor(Math.random() * 3),
      phase: Math.random() * Math.PI * 2
    };
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const biome = this.currentEntry ? this.currentEntry.biome : "forest";
    this._drawBiomeBackground(ctx, biome);
    this._drawAmbientAtmosphere(ctx, biome);

    if (this.currentEntry) {
      if (!this.revealed) {
        this._drawRustlingCover(ctx, biome);
      } else {
        this._drawAnimatedCreature(ctx, this.currentEntry);
      }
    }

    this._drawForegroundCover(ctx, biome);
    this._drawBurstParticles(ctx);
    this._drawViewfinderHUD(ctx);

    ctx.restore();
  }

  _drawBiomeBackground(ctx, biome) {
    if (this.sprites.bgLoaded[biome] && this.sprites.backgrounds[biome]) {
      ctx.drawImage(this.sprites.backgrounds[biome], 0, 0, 800, 480);
      return;
    }

    const palettes = {
      forest: { sky1: "#1e3a2f", sky2: "#4ade80", ground1: "#166534", ground2: "#14532d", rock: "#475569" },
      river:  { sky1: "#0c4a6e", sky2: "#7dd3fc", ground1: "#0369a1", ground2: "#15803d", rock: "#64748b" },
      ruins:  { sky1: "#2e1065", sky2: "#c084fc", ground1: "#3b0764", ground2: "#1e1b4b", rock: "#52525b" },
      summit: { sky1: "#090d16", sky2: "#312e81", ground1: "#1e1b4b", ground2: "#3b0764", rock: "#6366f1" }
    };
    const pal = palettes[biome] || palettes.forest;

    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, pal.sky1);
    grad.addColorStop(1, pal.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 480);

    ctx.fillStyle = pal.ground2;
    for (let x = 0; x < 800; x += 40) {
      const h = 90 + Math.sin(x * 0.015) * 35;
      ctx.fillRect(x, 300 - h, 42, h + 180);
    }

    ctx.fillStyle = pal.ground1;
    ctx.fillRect(0, 305, 800, 175);

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(400, 362, 118, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.rock;
    ctx.beginPath();
    ctx.ellipse(400, 356, 110, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAmbientAtmosphere(ctx, biome) {
    ctx.save();
    if (biome === "forest") {
      ctx.fillStyle = "rgba(254, 249, 195, 0.08)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(140 + i * 190, 0);
        ctx.lineTo(230 + i * 190, 0);
        ctx.lineTo(390 + i * 190, 480);
        ctx.lineTo(260 + i * 190, 480);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biome === "river") {
      ctx.fillStyle = "rgba(186, 230, 253, 0.25)";
      for (let i = 0; i < 12; i++) {
        const wy = 335 + i * 11;
        const wx = ((this.time * 28 + i * 73) % 760) + 20;
        ctx.fillRect(wx, wy, 36 + (i % 3) * 14, 3);
      }
    } else if (biome === "summit") {
      ctx.fillStyle = "rgba(52, 211, 153, 0.11)";
      ctx.beginPath();
      ctx.moveTo(0, 95);
      for (let x = 0; x <= 800; x += 25) {
        ctx.lineTo(x, 85 + Math.sin(x * 0.012 + this.time * 1.4) * 26);
      }
      ctx.lineTo(800, 145);
      ctx.lineTo(0, 145);
      ctx.closePath();
      ctx.fill();
    }

    const moteColors = {
      forest: "#fef08a",
      river: "#bae6fd",
      ruins: "#e879f9",
      summit: "#f9a8d4"
    };
    ctx.fillStyle = moteColors[biome] || "#ffffff";
    this.particles.forEach((p) => {
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(p.phase);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    });
    ctx.restore();
  }

  _drawRustlingCover(ctx, biome) {
    const cx = 400;
    const cy = 342;
    const rustle = Math.sin(this.time * (this.isHardPrompt ? 18 : 14)) * 5;

    ctx.save();
    ctx.translate(cx + rustle, cy);

    if (this.isHardPrompt) {
      const pulse = 44 + Math.sin(this.time * 7) * 8;
      ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 6, pulse, pulse * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (biome === "river") {
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 4;
      const r = 34 + Math.sin(this.time * 8) * 10;
      ctx.beginPath();
      ctx.ellipse(0, 8, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const bushColors = biome === "ruins" ? ["#581c87", "#7e22ce", "#a855f7"] : ["#14532d", "#15803d", "#22c55e"];
      [[-24, 4, 24], [24, 4, 24], [0, -6, 30]].forEach(([bx, by, br], idx) => {
        ctx.fillStyle = bushColors[idx];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const bob = Math.sin(this.time * 5) * 6;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-16, -68 + bob, 32, 32);
    ctx.strokeStyle = this.isHardPrompt ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 3;
    ctx.strokeRect(-16, -68 + bob, 32, 32);
    ctx.fillStyle = this.isHardPrompt ? "#fde047" : "#7dd3fc";
    ctx.font = "900 22px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(this.isHardPrompt ? "★" : "?", 0, -45 + bob);
    ctx.restore();
  }

  _drawAnimatedCreature(ctx, entry) {
    const sprite = this.sprites.getSprite(entry.code, true);
    if (!sprite) return;

    const baseX = 400;
    const groundY = 352;

    const p = this.emergeProgress;
    const emergeJump = p < 1 ? Math.sin(p * Math.PI) * 65 : 0;

    let offsetX = 0;
    let offsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let tilt = 0;

    if (entry.moveType === "hop") {
      const cycle = (this.time * 2.4) % (Math.PI * 2);
      const jump = Math.max(0, Math.sin(cycle));
      offsetY = -jump * 24;
      scaleY = 1 + jump * 0.08 - (jump === 0 ? Math.sin(this.time * 6) * 0.03 : 0);
      scaleX = 1 / scaleY;
    } else if (entry.moveType === "float") {
      offsetY = -28 + Math.sin(this.time * 3.1) * 14;
      offsetX = Math.sin(this.time * 1.7) * 18;
      tilt = Math.sin(this.time * 2.2) * 0.06;
    } else if (entry.moveType === "warpstar") {
      offsetY = -34 + Math.sin(this.time * 3.6) * 16;
      offsetX = Math.sin(this.time * 1.8) * 28;
      tilt = Math.cos(this.time * 1.8) * 0.11;
    } else if (entry.moveType === "swim") {
      offsetY = -4 + Math.sin(this.time * 3.5) * 6;
      offsetX = Math.sin(this.time * 1.6) * 20;
      scaleX = 1 + Math.sin(this.time * 4) * 0.04;
    } else if (entry.moveType === "prowl") {
      offsetX = Math.sin(this.time * 2.0) * 14;
      scaleY = 1 + Math.sin(this.time * 5) * 0.04;
      scaleX = 1 / scaleY;
    } else {
      scaleY = 1 + Math.sin(this.time * 3.2) * 0.05;
      scaleX = 1 - Math.sin(this.time * 3.2) * 0.03;
    }

    const finalX = baseX + offsetX;
    const finalY = groundY + offsetY - emergeJump;

    ctx.save();
    const shadowScale = Math.max(0.55, 1 - Math.abs(offsetY - emergeJump) / 140);
    ctx.fillStyle = "rgba(4, 8, 18, 0.52)";
    ctx.beginPath();
    ctx.ellipse(finalX, groundY + 4, 46 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    const glowRadius = 64 + Math.sin(this.time * 5) * 10;
    const grad = ctx.createRadialGradient(finalX, finalY - 45, 8, finalX, finalY - 45, glowRadius);
    grad.addColorStop(0, entry.aura + "66");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(finalX, finalY - 45, glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(Math.round(finalX), Math.round(finalY));
    ctx.rotate(tilt);
    ctx.scale(entry.scale * scaleX, entry.scale * scaleY);
    ctx.drawImage(sprite, -sprite.width / 2, -sprite.height);
    ctx.restore();

    if (entry.tier >= 6) {
      for (let i = 0; i < 4; i++) {
        const a = this.time * 3.5 + (i * Math.PI) / 2;
        const sx = finalX + Math.cos(a) * 68;
        const sy = finalY - 52 + Math.sin(a) * 26;
        ctx.fillStyle = i % 2 === 0 ? "#fef08a" : "#ffffff";
        ctx.fillRect(Math.round(sx) - 3, Math.round(sy) - 1, 7, 3);
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 3, 7);
      }
    }

    if (this.exclamationTimer > 0) {
      const popY = finalY - sprite.height * entry.scale - 28;
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(finalX - 14, popY - 26, 28, 28);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(finalX - 14, popY - 26, 28, 28);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 20px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillText("!", finalX, popY - 5);
      ctx.restore();
    }
  }

  _drawForegroundCover(ctx, biome) {
    ctx.save();
    const sway = Math.sin(this.time * 2.6) * 4;
    if (biome === "forest" || biome === "river") {
      const blades = [275, 292, 310, 488, 506, 524];
      blades.forEach((bx, i) => {
        ctx.fillStyle = i % 2 === 0 ? "#15803d" : "#22c55e";
        ctx.beginPath();
        ctx.moveTo(bx, 376);
        ctx.lineTo(bx + 7, 376);
        ctx.lineTo(bx + 4 + sway, 352 - (i % 2) * 8);
        ctx.closePath();
        ctx.fill();
      });
    } else if (biome === "summit") {
      [[285, 376, "#38bdf8"], [515, 376, "#f472b6"]].forEach(([cx, cy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx, cy - 22);
        ctx.lineTo(cx + 8, cy);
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

  _drawViewfinderHUD(ctx) {
    ctx.save();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.5;
    [266, 533].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, 438);
      ctx.stroke();
    });
    [160, 320].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(736, y);
      ctx.stroke();
    });

    ctx.strokeStyle = this.isHardPrompt ? "rgba(253, 224, 71, 0.9)" : "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 4;
    const bLen = 28;
    const left = 64, right = 736, top = 46, bottom = 434;

    ctx.beginPath(); ctx.moveTo(left, top + bLen); ctx.lineTo(left, top); ctx.lineTo(left + bLen, top); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(right - bLen, top); ctx.lineTo(right, top); ctx.lineTo(right, top + bLen); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, bottom - bLen); ctx.lineTo(left, bottom); ctx.lineTo(left + bLen, bottom); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(right - bLen, bottom); ctx.lineTo(right, bottom); ctx.lineTo(right, bottom - bLen); ctx.stroke();

    if (this.revealed) {
      const ringRatio = 0.5 + 0.5 * Math.sin(this.focusPhase);
      const radius = 128 - ringRatio * 58;
      const isSweetSpot = this.focusQuality >= 0.82;

      ctx.strokeStyle = isSweetSpot ? "#fde047" : "rgba(251, 191, 36, 0.65)";
      ctx.lineWidth = isSweetSpot ? 6 : 3.5;
      ctx.beginPath();
      ctx.arc(400, 275, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(400, 275, 79, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  capturePolaroidSnapshot(targetCanvas) {
    const tctx = targetCanvas.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(this.canvas, 180, 85, 440, 310, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}
