// Cross-Exam Chronicles — 60fps 16-Bit HTML5 Canvas Courtroom Stage (ZERO SVG)
import { drawPixelCharacter } from "./PixelArtEngine.js";

export class StageCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    // Authentic 16-bit virtual pixel resolution (16:9 widescreen SNES/GBA)
    this.vw = 320;
    this.vh = 180;
    this.canvas.width = this.vw;
    this.canvas.height = this.vh;
    this.ctx.imageSmoothingEnabled = false;

    this.witness = "grandpa";
    this.witnessPose = "idle"; // idle | smirk | shocked
    this.judgePose = "idle";   // idle | gavel
    this.defensePose = "idle"; // idle | objection
    this.lighting = "standard"; // standard | press | cornered | zone | mistrial
    this.isTalking = false;
    this.poseResetTimer = 0;

    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.cameraShake = 0;

    this.rafId = null;
    this.lastTs = 0;
    this.elapsed = 0;
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.elapsed += dt;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  setWitness(who) {
    this.witness = who || "grandpa";
    this.witnessPose = "idle";
  }

  setLighting(mode) {
    this.lighting = mode || "standard";
  }

  setTalking(flag) {
    this.isTalking = flag;
  }

  triggerShieldBreak(label = "EVIDENCE LOCKED!") {
    this.witnessPose = "shocked";
    this.defensePose = "objection";
    this.poseResetTimer = 1.6;
    this.cameraShake = 6;
    this.shockwaves.push({ x: 160, y: 105, r: 6, maxR: 75, color: "#ffd659", alpha: 1 });

    // Crystalline shield shatter shards
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.25;
      const spd = 40 + Math.random() * 85;
      this.particles.push({
        x: 160 + (Math.random() - 0.5) * 26,
        y: 95 + (Math.random() - 0.5) * 26,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 25,
        size: Math.random() > 0.5 ? 3 : 2,
        color: i % 2 === 0 ? "#80e5ff" : "#ffd659",
        life: 0.7 + Math.random() * 0.45,
        gravity: 160
      });
    }
    this.spawnFloatingText(label, 160, 56, "#ffd659");
  }

  triggerRebuttalHit(damage, isCrit = false) {
    this.witnessPose = "shocked";
    this.defensePose = "objection";
    this.poseResetTimer = 1.8;
    this.cameraShake = isCrit ? 9 : 6;
    this.shockwaves.push({
      x: 160,
      y: 95,
      r: 8,
      maxR: isCrit ? 110 : 80,
      color: isCrit ? "#ff5252" : "#ffd659",
      alpha: 1
    });

    for (let i = 0; i < (isCrit ? 34 : 20); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x: 160,
        y: 92,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: isCrit ? 3 : 2,
        color: i % 3 === 0 ? "#ff6b6b" : i % 3 === 1 ? "#ffd659" : "#ffffff",
        life: 0.65 + Math.random() * 0.4,
        gravity: 190
      });
    }
    this.spawnFloatingText(isCrit ? `CRIT! -${damage}` : `-${damage}`, 160, 50, isCrit ? "#ff6b6b" : "#fff0a8");
  }

  triggerTrapSmirk(hpLost) {
    this.witnessPose = "smirk";
    this.judgePose = "gavel";
    this.poseResetTimer = 1.5;
    this.cameraShake = 5;
    this.shockwaves.push({ x: 56, y: 100, r: 4, maxR: 48, color: "#ff5252", alpha: 1 });
    this.spawnFloatingText(`-${hpLost} HP`, 58, 56, "#ff6b6b");
  }

  triggerGavelSlam() {
    this.judgePose = "gavel";
    this.poseResetTimer = 1.4;
    this.cameraShake = 8;
    this.shockwaves.push({ x: 56, y: 98, r: 6, maxR: 62, color: "#ffd659", alpha: 1 });
    this.spawnFloatingText("ORDER!", 58, 52, "#ffd659");
  }

  spawnFloatingText(text, x, y, color = "#ffd659") {
    this.floatingTexts.push({ text, x, y, vy: -22, color, life: 1.3 });
  }

  update(dt) {
    if (this.poseResetTimer > 0) {
      this.poseResetTimer -= dt;
      if (this.poseResetTimer <= 0) {
        this.witnessPose = "idle";
        this.judgePose = "idle";
        this.defensePose = "idle";
      }
    }

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 22);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += dt * 210;
      s.alpha = Math.max(0, 1 - s.r / s.maxR);
      if (s.r >= s.maxR) this.shockwaves.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.cameraShake > 0.2) {
      const sx = Math.round((Math.random() - 0.5) * this.cameraShake);
      const sy = Math.round((Math.random() - 0.5) * this.cameraShake);
      ctx.translate(sx, sy);
    }

    this._drawCourtroomBackdrop(ctx);

    // Background Judge on left bench
    drawPixelCharacter(ctx, "judge", 54, 126, this.judgePose, this.elapsed, false);
    this._drawJudgeDesk(ctx);

    // Center Witness at the oak witness stand
    drawPixelCharacter(ctx, this.witness, 160, 152, this.witnessPose, this.elapsed, this.isTalking);
    this._drawWitnessStand(ctx);

    // Defense Attorney silhouette/rig on right corner
    drawPixelCharacter(ctx, "defense", 272, 158, this.defensePose, this.elapsed, false);
    this._drawDefenseDesk(ctx);

    // Dynamic Lighting Atmosphere Overlay
    this._drawLightingFX(ctx);

    // Shockwaves
    for (const s of this.shockwaves) {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(s.x), Math.round(s.y), Math.round(s.r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Pixel Particles
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // Floating Pixel Combat Text
    ctx.font = "bold 9px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    for (const f of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.fillStyle = "#000000";
      ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawCourtroomBackdrop(ctx) {
    // Upper mahogany plaster wall
    ctx.fillStyle = "#2b170e";
    ctx.fillRect(0, 0, this.vw, this.vh);

    // Arched leaded courtroom windows
    const winX = [104, 192];
    for (const wx of winX) {
      ctx.fillStyle = "#140b07";
      ctx.fillRect(wx - 2, 10, 38, 66);
      ctx.fillStyle = this.lighting === "press" ? "#1d4a8a" : this.lighting === "cornered" ? "#7a1d24" : "#5e7a99";
      ctx.fillRect(wx, 12, 34, 62);
      // Warm sunpane glow
      ctx.fillStyle = this.lighting === "press" ? "#58a6ff" : this.lighting === "cornered" ? "#ff9e5e" : "#ffe099";
      ctx.globalAlpha = 0.35;
      ctx.fillRect(wx + 2, 14, 30, 56);
      ctx.globalAlpha = 1;
      // Window muntins
      ctx.fillStyle = "#24130a";
      ctx.fillRect(wx + 16, 12, 2, 62);
      ctx.fillRect(wx, 34, 34, 2);
      ctx.fillRect(wx, 54, 34, 2);
    }

    // Diagonal volumetric 16-bit sunbeams
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = this.lighting === "press" ? "#7cc4ff" : "#ffe599";
    ctx.beginPath();
    ctx.moveTo(106, 12);
    ctx.lineTo(138, 12);
    ctx.lineTo(190, 180);
    ctx.lineTo(132, 180);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Carved mahogany wall wainscoting panels
    ctx.fillStyle = "#3d2214";
    ctx.fillRect(0, 76, this.vw, 104);
    ctx.fillStyle = "#5c341f";
    ctx.fillRect(0, 76, this.vw, 3);
    ctx.fillStyle = "#170c07";
    ctx.fillRect(0, 79, this.vw, 2);

    for (let pxX = 8; pxX < this.vw; pxX += 32) {
      ctx.fillStyle = "#29150c";
      ctx.fillRect(pxX, 85, 24, 42);
      ctx.fillStyle = "#4d2b19";
      ctx.fillRect(pxX + 2, 87, 20, 38);
    }

    // Brass crest on center wall
    ctx.fillStyle = "#8c5e12";
    ctx.fillRect(150, 22, 20, 22);
    ctx.fillStyle = "#ffd659";
    ctx.fillRect(152, 24, 16, 18);
    ctx.fillStyle = "#5c341f";
    ctx.fillRect(155, 27, 10, 12);
    ctx.fillStyle = "#ffd659";
    ctx.fillRect(159, 29, 2, 8);
    ctx.fillRect(156, 32, 8, 2);
  }

  _drawJudgeDesk(ctx) {
    ctx.fillStyle = "#120905";
    ctx.fillRect(12, 120, 86, 60);
    ctx.fillStyle = "#4f2a17";
    ctx.fillRect(14, 122, 82, 58);
    ctx.fillStyle = "#7a4427";
    ctx.fillRect(12, 120, 86, 5);
    ctx.fillStyle = "#d4a024";
    ctx.fillRect(24, 130, 62, 2);
  }

  _drawWitnessStand(ctx) {
    // Classic carved oak witness stand foreground
    ctx.fillStyle = "#120905";
    ctx.fillRect(102, 146, 116, 34);
    ctx.fillStyle = "#5e331c";
    ctx.fillRect(104, 148, 112, 32);
    ctx.fillStyle = "#8a502f";
    ctx.fillRect(100, 145, 120, 5);
    // Brass rail & emblem
    ctx.fillStyle = "#ffd659";
    ctx.fillRect(114, 156, 92, 2);
    ctx.fillStyle = "#d4a024";
    ctx.fillRect(150, 161, 20, 12);
    ctx.fillStyle = "#2b160c";
    ctx.fillRect(152, 163, 16, 8);
  }

  _drawDefenseDesk(ctx) {
    ctx.fillStyle = "#0f0805";
    ctx.fillRect(234, 152, 86, 28);
    ctx.fillStyle = "#3b2012";
    ctx.fillRect(236, 154, 84, 26);
    ctx.fillStyle = "#6e3e23";
    ctx.fillRect(234, 152, 86, 4);
    // Paper evidence stack on defense desk
    ctx.fillStyle = "#f6eedc";
    ctx.fillRect(244, 148, 16, 4);
    ctx.fillStyle = "#d4a024";
    ctx.fillRect(246, 149, 10, 1);
  }

  _drawLightingFX(ctx) {
    if (this.lighting === "press") {
      // Cool blue spotlight cone on witness
      ctx.fillStyle = "rgba(10, 28, 64, 0.35)";
      ctx.fillRect(0, 0, this.vw, this.vh);
      ctx.fillStyle = "rgba(88, 166, 255, 0.16)";
      ctx.beginPath();
      ctx.moveTo(125, 0);
      ctx.lineTo(195, 0);
      ctx.lineTo(225, 180);
      ctx.lineTo(95, 180);
      ctx.closePath();
      ctx.fill();
    } else if (this.lighting === "cornered") {
      // High-contrast crimson & gold climax rim
      const pulse = 0.12 + Math.sin(this.elapsed * 6) * 0.05;
      ctx.fillStyle = `rgba(210, 28, 44, ${pulse})`;
      ctx.fillRect(0, 0, this.vw, this.vh);
    } else if (this.lighting === "zone") {
      const pulse = 0.14 + Math.sin(this.elapsed * 5) * 0.06;
      ctx.fillStyle = `rgba(255, 214, 89, ${pulse})`;
      ctx.fillRect(0, 0, this.vw, this.vh);
    } else if (this.lighting === "mistrial") {
      const pulse = 0.18 + Math.sin(this.elapsed * 8) * 0.1;
      ctx.fillStyle = `rgba(190, 15, 25, ${pulse})`;
      ctx.fillRect(0, 0, this.vw, this.vh);
    }
  }
}
