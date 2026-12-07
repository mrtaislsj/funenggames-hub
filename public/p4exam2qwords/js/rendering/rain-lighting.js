/* ==========================================================================
   DETECTIVE NOIR '49 — PASS 2, 3 & 4: PUDDLE REFLECTIONS, RAIN, VENETIAN BLINDS
   & SWINGING PENDULUM INTERROGATION LAMP
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  const RAIN_COUNT = 260;
  const SPLASH_COUNT = 28;
  const STEAM_COUNT = 16;

  Noir49.RainLighting = {
    drops: [],
    splashes: [],
    steam: [],
    lightningFlash: 0,
    nextLightningIn: 4.5,

    init: function (w, h) {
      this.drops = [];
      for (let i = 0; i < RAIN_COUNT; i++) {
        const layer = i < 90 ? 0 : i < 190 ? 1 : 2;
        this.drops.push({
          x: Math.random() * (w + 260) - 130,
          y: Math.random() * h,
          len: layer === 0 ? 14 : layer === 1 ? 24 : 36,
          speed: layer === 0 ? 480 : layer === 1 ? 760 : 1080,
          alpha: layer === 0 ? 0.16 : layer === 1 ? 0.28 : 0.42,
          width: layer === 2 ? 1.6 : 1.0
        });
      }

      this.splashes = [];
      for (let i = 0; i < SPLASH_COUNT; i++) {
        this.splashes.push({
          x: Math.random() * w,
          y: h * (0.69 + Math.random() * 0.26),
          phase: Math.random(),
          maxR: 7 + Math.random() * 14
        });
      }

      this.steam = [];
      for (let i = 0; i < STEAM_COUNT; i++) {
        this.steam.push({
          x: w * (0.1 + Math.random() * 0.8),
          y: h * (0.58 + Math.random() * 0.35),
          r: 36 + Math.random() * 68,
          vy: 14 + Math.random() * 20,
          drift: (Math.random() - 0.5) * 14,
          alpha: 0.03 + Math.random() * 0.05
        });
      }
    },

    triggerLightning: function (strength) {
      this.lightningFlash = Math.max(this.lightningFlash, strength || 0.88);
    },

    update: function (dt, w, h, biome) {
      // Rain streaks
      for (let i = 0; i < this.drops.length; i++) {
        const d = this.drops[i];
        d.x -= d.speed * 0.17 * dt;
        d.y += d.speed * dt;
        if (d.y > h + 40) {
          d.y = -40 - Math.random() * 80;
          d.x = Math.random() * (w + 300) - 60;
        }
      }

      // Puddle impact rings
      for (let i = 0; i < this.splashes.length; i++) {
        const s = this.splashes[i];
        s.phase += dt * 1.9;
        if (s.phase >= 1) {
          s.phase = 0;
          s.x = Math.random() * w;
          s.y = h * (0.69 + Math.random() * 0.26);
        }
      }

      // Steam & harbor fog plumes
      for (let i = 0; i < this.steam.length; i++) {
        const p = this.steam[i];
        p.y -= p.vy * dt;
        p.x += (p.drift + (biome === 'pier' ? 14 : 4)) * dt;
        if (p.y < h * 0.24 || p.x > w + 120) {
          p.y = h * (0.72 + Math.random() * 0.25);
          p.x = Math.random() * w;
        }
      }

      // Case 3 dramatic lightning cadence
      if (biome === 'clocktower') {
        this.nextLightningIn -= dt;
        if (this.nextLightningIn <= 0) {
          this.triggerLightning(0.72 + Math.random() * 0.28);
          this.nextLightningIn = 5.5 + Math.random() * 7.5;
          if (Noir49.FoleyEngine && Noir49.StateMachine && Noir49.StateMachine.state !== Noir49.STATES.TITLE) {
            Noir49.FoleyEngine.playThunder();
          }
        }
      }

      if (this.lightningFlash > 0.005) {
        this.lightningFlash *= Math.pow(0.015, dt);
      } else {
        this.lightningFlash = 0;
      }
    },

    /**
     * Pass 2: Wet Asphalt Puddle Reflections with Per-Scanline Sine Ripple Displacement.
     */
    renderPuddleReflections: function (ctx, neonCanvas, w, h, t) {
      if (!neonCanvas) return;
      const horizonY = Math.floor(h * 0.67);

      ctx.save();
      // Clip to organic wet asphalt puddles
      ctx.beginPath();
      ctx.ellipse(w * 0.24, h * 0.8, w * 0.22, h * 0.095, -0.04, 0, Math.PI * 2);
      ctx.ellipse(w * 0.74, h * 0.82, w * 0.25, h * 0.105, 0.03, 0, Math.PI * 2);
      ctx.ellipse(w * 0.5, h * 0.9, w * 0.34, h * 0.08, 0, 0, Math.PI * 2);
      ctx.clip();

      // Dark slick sheen base inside puddles
      ctx.fillStyle = 'rgba(20, 22, 30, 0.65)';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Slice-flipped reflection with animated horizontal sine ripple
      const sliceH = 6;
      ctx.globalAlpha = 0.52;
      for (let dy = horizonY; dy < h; dy += sliceH) {
        const distFromHorizon = dy - horizonY;
        const srcY = Math.max(0, Math.min(horizonY - sliceH, horizonY - distFromHorizon * 1.65));
        const rippleX = Math.sin(dy * 0.14 + t * 6.5) * (3 + distFromHorizon * 0.03);
        ctx.drawImage(neonCanvas, 0, srcY, w, sliceH, rippleX, dy, w, sliceH + 1);
      }
      ctx.restore();
    },

    /**
     * Pass 3: Steam/Fog, 3-Layer Diagonal Rain, Puddle Splashes & Lightning Exposure.
     */
    renderAtmosphere: function (ctx, w, h, biome) {
      // Rising sewer steam & harbor fog
      ctx.save();
      for (let i = 0; i < this.steam.length; i++) {
        const p = this.steam[i];
        const boost = biome === 'pier' ? 2.1 : 1.0;
        const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r * boost);
        grad.addColorStop(0, 'rgba(205, 212, 226, ' + (p.alpha * boost).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(205, 212, 226, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * boost, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Puddle raindrop ripple ellipses
      ctx.save();
      for (let i = 0; i < this.splashes.length; i++) {
        const s = this.splashes[i];
        const r = s.phase * s.maxR;
        ctx.strokeStyle = 'rgba(215, 220, 232, ' + ((1 - s.phase) * 0.28).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3-Layer Diagonal Wind-Slanted Rain Streaks
      ctx.save();
      for (let i = 0; i < this.drops.length; i++) {
        const d = this.drops[i];
        ctx.strokeStyle = 'rgba(220, 226, 238, ' + d.alpha + ')';
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.17, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();

      // Case 3 Thunderclap Exposure Flash
      if (this.lightningFlash > 0.02) {
        ctx.save();
        ctx.fillStyle = 'rgba(244, 248, 255, ' + (this.lightningFlash * 0.42).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    },

    /**
     * Pass 4: Venetian Blind Diagonal Shadows + Swinging Pendulum Interrogation Lamp
     * (+ Crimson Backlight Surge when Suspect is Exposed!)
     */
    renderInterrogationLighting: function (ctx, w, h, t, exposedAmount) {
      const swingAngle = Math.sin(t * 1.15) * 0.11;
      const lampX = w * 0.5 + Math.sin(swingAngle) * 160;
      const lampY = 58;

      ctx.save();

      // Hard-edged diagonal Venetian Blind Shadows across upper walls
      ctx.fillStyle = 'rgba(4, 5, 8, 0.38)';
      ctx.save();
      ctx.translate(w * 0.15, 0);
      ctx.rotate(-0.22);
      for (let y = -120; y < h * 0.9; y += 44) {
        ctx.fillRect(-160, y, w * 1.35, 19);
      }
      ctx.restore();

      // Crimson Accusation Backlight Surge on CONTRADICTION!
      if (exposedAmount > 0.01) {
        const redGlow = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.45, 420);
        redGlow.addColorStop(0, 'rgba(255, 30, 60, ' + (exposedAmount * 0.55).toFixed(3) + ')');
        redGlow.addColorStop(0.55, 'rgba(180, 14, 38, ' + (exposedAmount * 0.25).toFixed(3) + ')');
        redGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = redGlow;
        ctx.fillRect(0, 0, w, h);
      }

      // Swinging Overhead Tungsten Lamp Cone
      const coneGrad = ctx.createRadialGradient(lampX, lampY + 22, 16, lampX, h * 0.56, 480);
      coneGrad.addColorStop(0, 'rgba(255, 198, 118, 0.32)');
      coneGrad.addColorStop(0.42, 'rgba(255, 179, 71, 0.12)');
      coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(lampX - 28, lampY + 12);
      ctx.lineTo(lampX + 28, lampY + 12);
      ctx.lineTo(lampX + 430, h);
      ctx.lineTo(lampX - 430, h);
      ctx.closePath();
      ctx.fill();

      // Hanging lamp cord & metal shade
      ctx.strokeStyle = '#1b1d24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(lampX, lampY);
      ctx.stroke();

      ctx.fillStyle = '#121318';
      ctx.beginPath();
      ctx.moveTo(lampX - 46, lampY + 18);
      ctx.quadraticCurveTo(lampX, lampY - 12, lampX + 46, lampY + 18);
      ctx.closePath();
      ctx.fill();

      // Glowing amber tungsten bulb filament
      ctx.fillStyle = '#ffe5b4';
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(lampX, lampY + 18, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };
})(window);
