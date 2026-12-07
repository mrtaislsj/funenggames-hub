/* ==========================================================================
   DETECTIVE NOIR '49 — CRIME-SCENE AMBER MAGNIFIER, FLASHBULB & DUST MOTES
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.DeskFX = {
    pointerX: 640,
    pointerY: 480,
    pointerActive: false,
    clueHover: false,
    flashAlpha: 0,
    motes: [],

    init: function (w, h) {
      this.motes = [];
      for (let i = 0; i < 34; i++) {
        this.motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.2 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 12,
          vy: -6 - Math.random() * 14,
          alpha: 0.12 + Math.random() * 0.25
        });
      }
    },

    setPointer: function (nx, ny) {
      this.pointerX = nx;
      this.pointerY = ny;
      this.pointerActive = true;
    },

    triggerFlashbulb: function () {
      this.flashAlpha = 0.92;
    },

    update: function (dt, w, h) {
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < 0) {
          m.y = h;
          m.x = Math.random() * w;
        }
      }
      if (this.flashAlpha > 0.01) {
        this.flashAlpha *= Math.pow(0.02, dt);
      } else {
        this.flashAlpha = 0;
      }
    },

    isNearClue: function (question, w, h) {
      if (!question || !question.hotspot) return false;
      const hx = question.hotspot.x * w;
      const hy = question.hotspot.y * h;
      const dx = this.pointerX - hx;
      const dy = this.pointerY - hy;
      return Math.hypot(dx, dy) <= 118;
    },

    drawClueObject: function (ctx, x, y, icon, t, revealed) {
      ctx.save();
      ctx.translate(x, y);

      // Subtle periodic amber glint so player can spot clue cleanly
      const pulse = 0.45 + 0.55 * Math.sin(t * 4.2);
      const auraR = revealed ? 64 : 34;
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
      glow.addColorStop(0, 'rgba(255, 195, 96, ' + (revealed ? 0.65 : 0.24 * pulse).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Stylized physical noir evidence icon
      ctx.strokeStyle = revealed ? '#fff0c8' : '#b89f72';
      ctx.fillStyle = revealed ? '#ffb347' : '#6c5a3d';
      ctx.lineWidth = 2.6;

      if (icon === 'cufflink' || icon === 'watch') {
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#181410';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -10);
        ctx.moveTo(0, 0);
        ctx.lineTo(8, 4);
        ctx.stroke();
      } else if (icon === 'playbill' || icon === 'logbook') {
        ctx.rotate(-0.18);
        ctx.fillRect(-20, -24, 40, 48);
        ctx.strokeRect(-20, -24, 40, 48);
        ctx.strokeStyle = '#1a1510';
        ctx.beginPath();
        ctx.moveTo(-12, -10);
        ctx.lineTo(12, -10);
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.moveTo(-12, 10);
        ctx.lineTo(6, 10);
        ctx.stroke();
      } else if (icon === 'crate') {
        ctx.fillRect(-24, -18, 48, 36);
        ctx.strokeRect(-24, -18, 48, 36);
        ctx.beginPath();
        ctx.moveTo(-24, -18);
        ctx.lineTo(24, 18);
        ctx.moveTo(24, -18);
        ctx.lineTo(-24, 18);
        ctx.stroke();
      } else {
        // Muddy dress shoes / generic evidence tag
        ctx.beginPath();
        ctx.ellipse(-10, 4, 15, 8, -0.15, 0, Math.PI * 2);
        ctx.ellipse(14, 10, 15, 8, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Lock-on brass reticle when magnifier hovers close
      if (revealed) {
        ctx.strokeStyle = '#ffb347';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 40 + Math.sin(t * 7) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 18px "Oswald", sans-serif';
        ctx.fillStyle = '#fff3d6';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 8;
        ctx.fillText('CLICK TO INSPECT: ' + (icon || 'CLUE').toUpperCase(), 0, -52);
      }

      ctx.restore();
    },

    renderMagnifier: function (ctx, w, h, question, t) {
      if (!question || !question.hotspot) return;

      const hx = question.hotspot.x * w;
      const hy = question.hotspot.y * h;
      const mx = this.pointerActive ? this.pointerX : w * 0.5 + Math.sin(t * 0.9) * 140;
      const my = this.pointerActive ? this.pointerY : h * 0.58 + Math.cos(t * 1.1) * 45;

      this.clueHover = Math.hypot(mx - hx, my - hy) <= 118;

      // Draw clue in the rainy crime scene
      this.drawClueObject(ctx, hx, hy, question.clueIcon, t, this.clueHover);

      // Subtle atmospheric dim outside spotlight cone
      ctx.save();
      const darkOverlay = ctx.createRadialGradient(mx, my, 85, mx, my, 360);
      darkOverlay.addColorStop(0, 'rgba(255, 186, 84, 0.14)');
      darkOverlay.addColorStop(0.35, 'rgba(0, 0, 0, 0.18)');
      darkOverlay.addColorStop(1, 'rgba(4, 5, 8, 0.68)');
      ctx.fillStyle = darkOverlay;
      ctx.fillRect(0, 0, w, h);

      // Brass Magnifier Ring & Optical Lens
      ctx.beginPath();
      ctx.arc(mx, my, 88, 0, Math.PI * 2);
      ctx.strokeStyle = this.clueHover ? '#ff1e3c' : '#d6a456';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Inner glass sheen
      ctx.beginPath();
      ctx.arc(mx, my, 83, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 245, 224, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Crosshairs
      ctx.strokeStyle = 'rgba(255, 226, 170, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - 22, my);
      ctx.lineTo(mx + 22, my);
      ctx.moveTo(mx, my - 22);
      ctx.lineTo(mx, my + 22);
      ctx.stroke();

      // Handle
      ctx.strokeStyle = '#36271a';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx + 64, my + 64);
      ctx.lineTo(mx + 124, my + 124);
      ctx.stroke();
      ctx.restore();
    },

    renderForegroundFX: function (ctx, w, h) {
      // Floating dust motes inside lamp cone
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        ctx.fillStyle = 'rgba(255, 224, 166, ' + m.alpha + ')';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Flashbulb pop bloom
      if (this.flashAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 250, 236, ' + this.flashAlpha.toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  };
})(window);
