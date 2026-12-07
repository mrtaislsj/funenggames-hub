/* ==========================================================================
   DETECTIVE NOIR '49 — PROCEDURAL L.A. NOIRE CHARACTER RIG & TELLS
   Articulated 60 FPS Vector Portrait: Breathing, Collar-Tug, Lip-Sync,
   Darting Pupils, Blink/Flutter, Temple Sweat Drops & Cigarette Smoke
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.PortraitRig = {
    state: 'COMPOSED', // 'COMPOSED' | 'TELEGRAPH' | 'EXPOSED'
    suspectId: 'sal',
    speaking: false,
    exposedTimer: 0,
    recoil: 0,
    blinkTimer: 2.5,
    blinkAmount: 0,
    pupilTargetX: 0,
    pupilX: 0,
    pupilTimer: 1.4,
    sweatDrops: [
      { y: 0, active: false, speed: 34 },
      { y: 0, active: false, speed: 26 }
    ],

    setSuspect: function (suspectId, initialState) {
      this.suspectId = suspectId || 'sal';
      this.state = initialState || 'TELEGRAPH';
      this.exposedTimer = 0;
      this.recoil = 0;
    },

    setState: function (newState) {
      this.state = newState;
      if (newState === 'EXPOSED') {
        this.exposedTimer = 1.0;
        this.recoil = 1.0;
      }
    },

    setSpeaking: function (isSpeaking) {
      this.speaking = Boolean(isSpeaking);
    },

    update: function (dt) {
      // Blinking (calm slow blink vs rapid nervous flutter in TELEGRAPH)
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkAmount = 1;
        this.blinkTimer =
          this.state === 'TELEGRAPH'
            ? 0.9 + Math.random() * 1.4
            : 2.4 + Math.random() * 2.8;
      }
      if (this.blinkAmount > 0) {
        this.blinkAmount = Math.max(0, this.blinkAmount - dt * 8.5);
      }

      // Darting pupils in TELEGRAPH state
      this.pupilTimer -= dt;
      if (this.pupilTimer <= 0) {
        if (this.state === 'TELEGRAPH') {
          const choices = [-6.5, 6.5, -5, 5, 0];
          this.pupilTargetX = choices[Math.floor(Math.random() * choices.length)];
          this.pupilTimer = 0.65 + Math.random() * 1.1;
        } else if (this.state === 'EXPOSED') {
          this.pupilTargetX = 0;
          this.pupilTimer = 1.0;
        } else {
          this.pupilTargetX = (Math.random() - 0.5) * 2.2;
          this.pupilTimer = 1.8 + Math.random() * 2.0;
        }
      }
      this.pupilX += (this.pupilTargetX - this.pupilX) * Math.min(1, dt * 10);

      // Sweat droplets sliding down temple during TELEGRAPH or EXPOSED
      const sweating = this.state === 'TELEGRAPH' || this.state === 'EXPOSED';
      for (let i = 0; i < this.sweatDrops.length; i++) {
        const s = this.sweatDrops[i];
        if (!s.active && sweating && Math.random() < dt * (i === 0 ? 0.6 : 0.35)) {
          s.active = true;
          s.y = -48 - i * 10;
        }
        if (s.active) {
          s.y += s.speed * dt;
          if (s.y > 42) s.active = false;
        }
      }

      // Recoil & crimson backlight decay
      if (this.recoil > 0) {
        this.recoil = Math.max(0, this.recoil - dt * 2.2);
      }
      if (this.state === 'EXPOSED') {
        this.exposedTimer = Math.min(1, this.exposedTimer + dt * 2.0);
      } else {
        this.exposedTimer = Math.max(0, this.exposedTimer - dt * 2.4);
      }
    },

    render: function (ctx, w, h, t) {
      const profile = Noir49.CHARACTERS[this.suspectId] || Noir49.CHARACTERS.sal;
      const cx = w * 0.5;
      const baseY = h * 0.51;

      // Subtle breathing & recoil transform
      const breathY = Math.sin(t * 2.1) * 3.5;
      const nervousJitter = this.state === 'TELEGRAPH' ? Math.sin(t * 16) * 0.65 : 0;
      const recoilY = this.recoil * 16;
      const collarTug =
        this.state === 'TELEGRAPH' ? Math.max(0, Math.sin(t * 1.7) - 0.65) * 24 : 0;

      ctx.save();
      ctx.translate(cx + nervousJitter, baseY + breathY + recoilY);

      // ================================================================
      // LAYER 1: TRENCHCOAT SHOULDERS & CHEST
      // ================================================================
      ctx.save();
      ctx.fillStyle = profile.coatShade;
      ctx.beginPath();
      ctx.moveTo(-225, 290);
      ctx.quadraticCurveTo(-205, 118, -88, 92);
      ctx.lineTo(88, 92);
      ctx.quadraticCurveTo(205, 118, 225, 290);
      ctx.closePath();
      ctx.fill();

      // Dramatic rim-light on left shoulder (silver or crimson when exposed)
      ctx.strokeStyle =
        this.exposedTimer > 0.2
          ? 'rgba(255, 30, 60, ' + (0.4 + this.exposedTimer * 0.5).toFixed(2) + ')'
          : 'rgba(235, 238, 245, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-215, 270);
      ctx.quadraticCurveTo(-198, 120, -86, 94);
      ctx.stroke();

      // Coat lapels & shirt V
      ctx.fillStyle = '#0c0d11';
      ctx.beginPath();
      ctx.moveTo(-78, 94);
      ctx.lineTo(-14, 215);
      ctx.lineTo(-102, 185);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(78, 94);
      ctx.lineTo(14, 215);
      ctx.lineTo(102, 185);
      ctx.closePath();
      ctx.fill();

      // Crisp monochrome dress shirt & tie/collar
      ctx.fillStyle = '#d9d8d2';
      ctx.beginPath();
      ctx.moveTo(-38, 92);
      ctx.lineTo(38, 92);
      ctx.lineTo(0, 198);
      ctx.closePath();
      ctx.fill();

      if (profile.collarStyle === 'suit-tie' || profile.collarStyle === 'precinct-coat') {
        ctx.fillStyle = '#111216';
        ctx.beginPath();
        ctx.moveTo(-10, 108);
        ctx.lineTo(10, 108);
        ctx.lineTo(14, 186);
        ctx.lineTo(0, 206);
        ctx.lineTo(-14, 186);
        ctx.closePath();
        ctx.fill();
      } else if (profile.collarStyle === 'fur-stole') {
        ctx.fillStyle = '#313038';
        ctx.beginPath();
        ctx.ellipse(0, 114, 96, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Precinct badge glint for Inspector Thorne
      if (profile.id === 'thorne') {
        ctx.fillStyle = '#e7cf98';
        ctx.beginPath();
        ctx.arc(62, 148, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#473618';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // ================================================================
      // LAYER 2: NECK & COLLAR-TUG TELL
      // ================================================================
      ctx.fillStyle = '#9e9c95';
      ctx.fillRect(-30, 42, 60, 62);
      // Chin cast shadow on neck
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 56, 36, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated collar tug hand silhouette during nervous tell
      if (collarTug > 1.5) {
        ctx.save();
        ctx.translate(38 + collarTug * 0.4, 104 - collarTug * 0.5);
        ctx.fillStyle = profile.skinTone;
        ctx.beginPath();
        ctx.roundRect(-14, -8, 28, 16, 6);
        ctx.fill();
        ctx.restore();
      }

      // ================================================================
      // LAYER 3: HEAD SCULPT & SIN CITY CHIAROSCURO LIGHTING
      // ================================================================
      const jw = 78 * (profile.jawWidth || 1);
      ctx.save();
      ctx.translate(0, -48);

      // Back hair silhouette for female characters
      if (profile.hair === 'noir-waves' || profile.hair === 'bob') {
        ctx.fillStyle = '#141419';
        ctx.beginPath();
        ctx.ellipse(0, 6, jw + 26, 106, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ears
      ctx.fillStyle = '#b4b1a9';
      ctx.beginPath();
      ctx.ellipse(-jw - 4, 8, 11, 22, -0.1, 0, Math.PI * 2);
      ctx.ellipse(jw + 4, 8, 11, 22, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Head base shape
      ctx.fillStyle = profile.skinTone;
      ctx.beginPath();
      ctx.moveTo(-jw, -34);
      ctx.quadraticCurveTo(-jw - 2, -104, 0, -108);
      ctx.quadraticCurveTo(jw + 2, -104, jw, -34);
      ctx.quadraticCurveTo(jw * 0.94, 58, 0, 96);
      ctx.quadraticCurveTo(-jw * 0.94, 58, -jw, -34);
      ctx.closePath();
      ctx.fill();

      // Dramatic Noir Half-Shadow Split (Right half of face carved in shadow)
      ctx.save();
      ctx.clip();
      const shadowGrad = ctx.createLinearGradient(-jw * 0.2, 0, jw, 0);
      shadowGrad.addColorStop(0, 'rgba(10, 11, 15, 0)');
      shadowGrad.addColorStop(0.42, 'rgba(10, 11, 15, 0.34)');
      shadowGrad.addColorStop(0.8, 'rgba(8, 9, 12, 0.72)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(-jw, -120, jw * 2.2, 240);

      // Cheekbone contour shadow
      ctx.fillStyle = 'rgba(12, 13, 18, 0.2)';
      ctx.beginPath();
      ctx.ellipse(-jw * 0.52, 26, 20, 32, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Nose bridge & shadow
      ctx.strokeStyle = 'rgba(18, 19, 24, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-2, -18);
      ctx.lineTo(-6, 22);
      ctx.lineTo(8, 26);
      ctx.stroke();

      // ================================================================
      // LAYER 4: EYES (INDEPENDENT SCLERA, DARTING PUPILS, BLINK/FLUTTER)
      // ================================================================
      const eyeY = -12;
      const eyeOffsets = [-31, 31];
      const eyeOpenH = this.state === 'EXPOSED' ? 14 : 10.5 * (1 - this.blinkAmount);

      for (let e = 0; e < 2; e++) {
        const ex = eyeOffsets[e];
        // Eye socket shadow
        ctx.fillStyle = 'rgba(12, 13, 18, 0.32)';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 21, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        if (eyeOpenH > 1.2) {
          // Sclera
          ctx.fillStyle = '#f2f1ec';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 16, eyeOpenH, 0, 0, Math.PI * 2);
          ctx.fill();

          // Iris & Pupil (darting!)
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 16, eyeOpenH, 0, 0, Math.PI * 2);
          ctx.clip();

          const px = ex + this.pupilX;
          ctx.fillStyle = '#181a20';
          ctx.beginPath();
          ctx.arc(px, eyeY, this.state === 'EXPOSED' ? 5.2 : 6.6, 0, Math.PI * 2);
          ctx.fill();

          // Specular catchlight from overhead lamp
          ctx.fillStyle = '#fff5e0';
          ctx.beginPath();
          ctx.arc(px - 2.2, eyeY - 2.2, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Crisp upper eyelid lash line
        ctx.strokeStyle = '#101116';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex - 17, eyeY);
        ctx.quadraticCurveTo(ex, eyeY - eyeOpenH - 2, ex + 17, eyeY);
        ctx.stroke();
      }

      // ================================================================
      // LAYER 5: EXPRESSIVE EYEBROWS
      // ================================================================
      const browTilt =
        this.state === 'EXPOSED'
          ? -9
          : this.state === 'TELEGRAPH'
          ? 5 + Math.sin(t * 10) * 2
          : 1;
      ctx.strokeStyle = '#16171d';
      ctx.lineWidth = profile.browThickness || 4.8;
      ctx.lineCap = 'round';
      // Left brow
      ctx.beginPath();
      ctx.moveTo(-50, eyeY - 20 + (this.state === 'EXPOSED' ? -6 : 0));
      ctx.quadraticCurveTo(-31, eyeY - 26 + browTilt * 0.4, -13, eyeY - 19 + browTilt);
      ctx.stroke();
      // Right brow
      ctx.beginPath();
      ctx.moveTo(13, eyeY - 19 + browTilt);
      ctx.quadraticCurveTo(31, eyeY - 26 - browTilt * 0.2, 50, eyeY - 20);
      ctx.stroke();

      // ================================================================
      // LAYER 6: MOUTH & LIVE SYLLABLE LIP-SYNC
      // ================================================================
      const mouthY = 50;
      const lipOpen = this.speaking
        ? 4 + Math.abs(Math.sin(t * 21) * Math.cos(t * 9.5)) * 12
        : this.state === 'EXPOSED'
        ? 11
        : 1.5;

      ctx.fillStyle = '#1a1618';
      ctx.beginPath();
      ctx.ellipse(0, mouthY, this.state === 'EXPOSED' ? 19 : 22, lipOpen, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lip outline / subtle noir grin or grimace
      ctx.strokeStyle = '#252124';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-23, mouthY);
      ctx.quadraticCurveTo(0, mouthY + (this.state === 'EXPOSED' ? -7 : 3), 23, mouthY);
      ctx.stroke();

      // Facial Hair variations
      if (profile.facialHair === 'pencil') {
        ctx.strokeStyle = '#14151a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-24, mouthY - 11);
        ctx.lineTo(-4, mouthY - 14);
        ctx.moveTo(4, mouthY - 14);
        ctx.lineTo(24, mouthY - 11);
        ctx.stroke();
      } else if (profile.facialHair === 'mustache') {
        ctx.fillStyle = '#24262e';
        ctx.beginPath();
        ctx.ellipse(0, mouthY - 11, 26, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (profile.facialHair === 'vandyke' || profile.facialHair === 'goatee') {
        ctx.fillStyle = '#181920';
        ctx.beginPath();
        ctx.moveTo(-14, mouthY + 14);
        ctx.lineTo(14, mouthY + 14);
        ctx.lineTo(0, mouthY + 34);
        ctx.closePath();
        ctx.fill();
      }

      // Glasses / Monocle
      if (profile.glasses === 'round') {
        ctx.strokeStyle = '#2b2d36';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-31, eyeY, 20, 0, Math.PI * 2);
        ctx.arc(31, eyeY, 20, 0, Math.PI * 2);
        ctx.moveTo(-11, eyeY);
        ctx.lineTo(11, eyeY);
        ctx.stroke();
      } else if (profile.glasses === 'cat-eye') {
        ctx.strokeStyle = '#191a20';
        ctx.lineWidth = 3;
        ctx.strokeRect(-51, eyeY - 12, 38, 22);
        ctx.strokeRect(13, eyeY - 12, 38, 22);
        ctx.beginPath();
        ctx.moveTo(-13, eyeY - 3);
        ctx.lineTo(13, eyeY - 3);
        ctx.stroke();
      } else if (profile.glasses === 'monocle') {
        ctx.strokeStyle = '#e6cf96';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(31, eyeY, 21, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(52, eyeY + 4);
        ctx.quadraticCurveTo(60, 48, 48, 96);
        ctx.stroke();
      }

      // ================================================================
      // LAYER 7: TEMPLE SWEAT BEAD EMITTER (TELEGRAPH TELL)
      // ================================================================
      for (let i = 0; i < this.sweatDrops.length; i++) {
        const s = this.sweatDrops[i];
        if (!s.active) continue;
        const sx = -jw + 14 + i * 11;
        ctx.fillStyle = 'rgba(245, 248, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(sx, s.y - 6);
        ctx.quadraticCurveTo(sx + 5, s.y + 3, sx, s.y + 7);
        ctx.quadraticCurveTo(sx - 5, s.y + 3, sx, s.y - 6);
        ctx.fill();
      }

      // ================================================================
      // LAYER 8: HATS / HAIR SILHOUETTES
      // ================================================================
      this.drawHeadgear(ctx, profile, jw);

      // ================================================================
      // LAYER 9: CIGARETTE & RISING TRANSLUCENT SMOKE RIBBON
      // ================================================================
      if (profile.smoke) {
        ctx.save();
        ctx.translate(22, mouthY + 2);
        ctx.rotate(0.18);
        ctx.fillStyle = '#ece9e0';
        ctx.fillRect(0, -2.5, 36, 5);
        // Warm Tungsten Ember Glow
        ctx.fillStyle = '#ff6a2b';
        ctx.shadowColor = '#ffb347';
        ctx.shadowBlur = 12;
        ctx.fillRect(34, -2.5, 5, 5);
        ctx.restore();

        // Rising smoke curl
        ctx.save();
        ctx.strokeStyle = 'rgba(225, 230, 240, 0.22)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const sx0 = 58;
        const sy0 = mouthY + 7;
        ctx.moveTo(sx0, sy0);
        for (let step = 1; step <= 8; step++) {
          const sy = sy0 - step * 26;
          const sx = sx0 + Math.sin(t * 2.4 + step * 0.85) * (8 + step * 3.2);
          ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end head translate
      ctx.restore(); // end character root
    },

    drawHeadgear: function (ctx, profile, jw) {
      ctx.save();
      if (profile.hat === 'fedora' || profile.hat === 'homburg') {
        // Crown
        ctx.fillStyle = '#121318';
        ctx.beginPath();
        ctx.moveTo(-jw * 0.92, -62);
        ctx.lineTo(-jw * 0.72, -138);
        ctx.quadraticCurveTo(0, -124, jw * 0.72, -138);
        ctx.lineTo(jw * 0.92, -62);
        ctx.closePath();
        ctx.fill();

        // Hatband
        ctx.fillStyle = profile.hat === 'homburg' ? '#6a1220' : '#2c2f3a';
        ctx.fillRect(-jw * 0.88, -76, jw * 1.76, 14);

        // Swept Fedora Brim casting eye shadow
        ctx.fillStyle = '#0d0e12';
        ctx.beginPath();
        ctx.ellipse(0, -60, jw * 1.56, 22, -0.05, 0, Math.PI * 2);
        ctx.fill();
      } else if (profile.hat === 'captain' || profile.hat === 'police-visor') {
        ctx.fillStyle = '#11141c';
        ctx.beginPath();
        ctx.moveTo(-jw * 0.95, -62);
        ctx.lineTo(-jw * 1.08, -118);
        ctx.quadraticCurveTo(0, -138, jw * 1.08, -118);
        ctx.lineTo(jw * 0.95, -62);
        ctx.closePath();
        ctx.fill();
        // Glossy visor bill
        ctx.fillStyle = '#07080b';
        ctx.beginPath();
        ctx.ellipse(0, -60, jw * 1.15, 16, 0, 0, Math.PI);
        ctx.fill();
        // Cap badge
        ctx.fillStyle = '#e4cc92';
        ctx.beginPath();
        ctx.arc(0, -88, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (profile.hat === 'beret') {
        ctx.fillStyle = '#15171d';
        ctx.beginPath();
        ctx.ellipse(-10, -88, jw * 1.12, 34, -0.18, 0, Math.PI * 2);
        ctx.fill();
      } else if (profile.hat === 'beanie') {
        ctx.fillStyle = '#1d2028';
        ctx.beginPath();
        ctx.arc(0, -64, jw * 0.98, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#14161c';
        ctx.fillRect(-jw * 1.0, -74, jw * 2.0, 20);
      } else if (profile.hat === 'pillbox' || profile.hat === 'fascinator') {
        ctx.fillStyle = '#181920';
        ctx.beginPath();
        ctx.roundRect(-42, -124, 84, 34, 8);
        ctx.fill();
        // Crimson feather accent for Velvet Vance
        if (profile.hat === 'fascinator') {
          ctx.strokeStyle = '#ff1e3c';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(28, -112);
          ctx.quadraticCurveTo(72, -148, 86, -118);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  };
})(window);
