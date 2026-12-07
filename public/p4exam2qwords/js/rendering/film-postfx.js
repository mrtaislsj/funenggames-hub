/* ==========================================================================
   DETECTIVE NOIR '49 — PASS 5: 35mm FILM GRAIN, SCRATCHES, VIGNETTE,
   DUTCH-ANGLE CAMERA PUNCH-IN & 120ms CONTRADICTION HITSTOP
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.FilmPostFX = {
    grainCanvas: null,
    zoom: 1.0,
    targetZoom: 1.0,
    dutchAngle: 0,
    targetDutch: 0,
    shakeTime: 0,
    hitstopTimer: 0,

    init: function () {
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const gctx = c.getContext('2d');
      const img = gctx.createImageData(size, size);
      const data = img.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 28;
      }
      gctx.putImageData(img, 0, 0);
      this.grainCanvas = c;
    },

    triggerContradictionPunch: function () {
      this.hitstopTimer = 0.12; // 120ms dramatic freeze
      this.targetZoom = 1.15;
      this.targetDutch = 0.036; // ~2.1 deg Dutch angle tilt
      this.shakeTime = 0.32;
    },

    triggerWrongShake: function () {
      this.shakeTime = 0.22;
      this.targetZoom = 1.03;
      this.targetDutch = -0.015;
      const self = this;
      setTimeout(function () {
        self.resetCamera();
      }, 280);
    },

    resetCamera: function () {
      this.targetZoom = 1.0;
      this.targetDutch = 0;
    },

    update: function (dt) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        return true; // signal brief hitstop freeze
      }
      this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 8);
      this.dutchAngle += (this.targetDutch - this.dutchAngle) * Math.min(1, dt * 8);
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      return false;
    },

    applyCameraTransform: function (ctx, w, h) {
      const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * 14 * this.shakeTime : 0;
      const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * 10 * this.shakeTime : 0;

      ctx.translate(w * 0.5 + sx, h * 0.5 + sy);
      ctx.rotate(this.dutchAngle);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-w * 0.5, -h * 0.5);
    },

    renderFilmOverlay: function (ctx, w, h, t) {
      // Pre-computed 35mm luminance grain tiled with random offset
      if (this.grainCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.34;
        const ox = Math.floor(Math.random() * 256);
        const oy = Math.floor(Math.random() * 256);
        for (let x = -ox; x < w; x += 256) {
          for (let y = -oy; y < h; y += 256) {
            ctx.drawImage(this.grainCanvas, x, y);
          }
        }
        ctx.restore();
      }

      // Faint vertical celluloid hairline scratch
      if (Math.sin(t * 19.7) > 0.72) {
        const sx = ((t * 137) % 1) * w;
        ctx.save();
        ctx.strokeStyle = 'rgba(235, 238, 245, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (Math.random() - 0.5) * 3, h);
        ctx.stroke();
        ctx.restore();
      }

      // Cinematic Silver-Gelatin Vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }
  };
})(window);
