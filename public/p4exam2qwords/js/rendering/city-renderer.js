/* ==========================================================================
   DETECTIVE NOIR '49 — PASS 1: 4-LAYER PARALLAX CITYSCAPE & NEON SIGN ENGINE
   Biomes: 'lounge' (Case 1), 'pier' (Case 2), 'clocktower' (Case 3)
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  function createBuildings(seed, count, minH, maxH, minW, maxW) {
    const out = [];
    let s = seed;
    const rand = function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    let x = -60;
    for (let i = 0; i < count; i++) {
      const w = minW + rand() * (maxW - minW);
      const h = minH + rand() * (maxH - minH);
      const windows = [];
      const cols = Math.max(2, Math.floor(w / 18));
      const rows = Math.max(3, Math.floor(h / 24));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rand() < 0.22) {
            windows.push({
              rx: 6 + c * ((w - 12) / cols),
              ry: 14 + r * ((h - 24) / rows),
              warm: rand() < 0.35
            });
          }
        }
      }
      out.push({
        x: x,
        w: w,
        h: h,
        spire: rand() < 0.32 ? 18 + rand() * 44 : 0,
        windows: windows
      });
      x += w - 4 + rand() * 14;
    }
    return out;
  }

  function drawGear(ctx, cx, cy, outerR, innerR, teeth, angle, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.55;
      const a3 = a0 + step * 0.8;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();

    // Cutout hub & spokes
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.28, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      const sa = (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * innerR * 0.62, Math.sin(sa) * innerR * 0.62, innerR * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  Noir49.CityRenderer = {
    farSkyline: createBuildings(4901, 24, 150, 390, 48, 110),
    midAlley: createBuildings(4909, 14, 210, 440, 82, 160),
    trainX: -320,

    /**
     * Draw procedural glowing crimson neon sign with realistic 60Hz buzz & broken-letter flicker.
     */
    drawNeonSign: function (ctx, sign, w, h, t) {
      const x = sign.x * w;
      const y = sign.y * h;
      const fontSize = Math.round(40 * (sign.scale || 1));

      ctx.save();
      ctx.font = '700 ' + fontSize + 'px "Oswald", Impact, sans-serif';
      ctx.textBaseline = 'middle';

      // Dark metal sign backing box
      const metrics = ctx.measureText(sign.text);
      const boxW = metrics.width + 32;
      const boxH = fontSize + 24;
      ctx.fillStyle = 'rgba(8, 8, 11, 0.88)';
      ctx.strokeStyle = 'rgba(130, 32, 46, 0.55)';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 16, y - boxH / 2, boxW, boxH);
      ctx.strokeRect(x - 16, y - boxH / 2, boxW, boxH);

      // Subtle 60Hz hum + intermittent electrical flicker on broken letter
      const hum = 0.94 + Math.sin(t * 48) * 0.04;
      const brokenFlicker =
        Math.sin(t * 17.3) * Math.sin(t * 7.1) > 0.42 ? 0.14 : 0.95;

      let cursorX = x;
      for (let i = 0; i < sign.text.length; i++) {
        const ch = sign.text[i];
        const isBroken = i === sign.brokenIndex;
        const alpha = isBroken ? brokenFlicker : hum;

        // Stage 1: Outer crimson neon bloom
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.shadowColor = '#ff1e3c';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#ff1e3c';
        ctx.fillText(ch, cursorX, y);

        // Stage 2: Inner hot white-pink glass filament
        ctx.shadowBlur = 7;
        ctx.fillStyle = alpha > 0.5 ? '#ffe7eb' : '#5e1420';
        ctx.fillText(ch, cursorX, y);
        ctx.restore();

        cursorX += ctx.measureText(ch).width + 2;
      }
      ctx.restore();
    },

    renderSkyAndFarCity: function (ctx, w, h, biome, t, camX, lightningFlash) {
      // Sky gradient (monochrome film stock + storm highlight)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      if (biome === 'clocktower') {
        sky.addColorStop(0, '#07080b');
        sky.addColorStop(0.55, '#191b22');
        sky.addColorStop(1, '#2a2d36');
      } else if (biome === 'pier') {
        sky.addColorStop(0, '#06070a');
        sky.addColorStop(0.6, '#151820');
        sky.addColorStop(1, '#262b35');
      } else {
        sky.addColorStop(0, '#08090d');
        sky.addColorStop(0.6, '#181a21');
        sky.addColorStop(1, '#292c34');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Moon halo through clouds
      const moonX = w * (biome === 'pier' ? 0.52 : 0.62) - camX * 0.08;
      const moonY = h * 0.19;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 175);
      moonGlow.addColorStop(0, 'rgba(235, 238, 245, 0.24)');
      moonGlow.addColorStop(0.45, 'rgba(180, 188, 204, 0.09)');
      moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, w, h * 0.6);

      // Far Art-Deco Skyline (Layer 1)
      const horizonY = h * 0.67;
      ctx.save();
      ctx.translate(-camX * 0.14, 0);
      for (let i = 0; i < this.farSkyline.length; i++) {
        const b = this.farSkyline[i];
        const bx = b.x;
        const by = horizonY - b.h;
        ctx.fillStyle = lightningFlash > 0.15 ? '#262933' : '#111319';
        ctx.fillRect(bx, by, b.w, b.h);
        if (b.spire) {
          ctx.beginPath();
          ctx.moveTo(bx + b.w * 0.35, by);
          ctx.lineTo(bx + b.w * 0.5, by - b.spire);
          ctx.lineTo(bx + b.w * 0.65, by);
          ctx.closePath();
          ctx.fill();
        }
        // Distant windows
        for (let k = 0; k < b.windows.length; k++) {
          const win = b.windows[k];
          ctx.fillStyle = win.warm
            ? 'rgba(255, 198, 120, 0.22)'
            : 'rgba(215, 222, 235, 0.15)';
          ctx.fillRect(bx + win.rx, by + win.ry, 5, 8);
        }
      }
      ctx.restore();
    },

    renderBiomeMidground: function (ctx, w, h, biome, t, camX) {
      const horizonY = h * 0.67;

      if (biome === 'lounge') {
        // Elevated Train Trestle (Layer 2)
        const trestleY = h * 0.51;
        ctx.save();
        ctx.translate(-camX * 0.28, 0);
        ctx.fillStyle = '#0c0d11';
        ctx.fillRect(-100, trestleY, w + 300, 14);
        for (let px = -40; px < w + 240; px += 120) {
          ctx.fillRect(px, trestleY + 12, 12, horizonY - trestleY + 30);
        }

        // Passing Elevated Train with Warm Lit Windows
        this.trainX = ((t * 95) % (w + 740)) - 370;
        for (let car = 0; car < 3; car++) {
          const cx = this.trainX + car * 118;
          ctx.fillStyle = '#181a20';
          ctx.fillRect(cx, trestleY - 32, 110, 32);
          ctx.fillStyle = 'rgba(255, 190, 96, 0.72)';
          for (let wi = 0; wi < 5; wi++) {
            ctx.fillRect(cx + 10 + wi * 19, trestleY - 23, 12, 12);
          }
        }
        ctx.restore();

        // Alley Brick Buildings + Fire Escapes (Layer 3)
        ctx.save();
        ctx.translate(-camX * 0.45, 0);
        // Left alley building
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(-50, h * 0.08, 305, h * 0.66);
        // Right alley building
        ctx.fillRect(w - 275, h * 0.1, 330, h * 0.64);

        // Fire escape zig-zags
        ctx.strokeStyle = 'rgba(130, 136, 150, 0.26)';
        ctx.lineWidth = 2;
        for (let f = 0; f < 4; f++) {
          const fy = h * 0.24 + f * 72;
          ctx.strokeRect(218, fy, 52, 8);
          ctx.beginPath();
          ctx.moveTo(222, fy + 8);
          ctx.lineTo(266, fy + 72);
          ctx.stroke();
        }
        ctx.restore();
      } else if (biome === 'pier') {
        // Sweeping Volumetric Lighthouse Beam
        const lhX = w * 0.84 - camX * 0.18;
        const lhY = h * 0.34;
        const sweep = -0.35 + Math.sin(t * 0.55) * 0.28;
        ctx.save();
        ctx.translate(lhX, lhY);
        ctx.rotate(sweep);
        const beamGrad = ctx.createLinearGradient(0, 0, -w * 0.9, 0);
        beamGrad.addColorStop(0, 'rgba(245, 245, 255, 0.32)');
        beamGrad.addColorStop(0.5, 'rgba(210, 218, 232, 0.1)');
        beamGrad.addColorStop(1, 'rgba(210, 218, 232, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-w * 0.9, -110);
        ctx.lineTo(-w * 0.9, 110);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Harbor Cranes & Warehouse Silhouettes
        ctx.save();
        ctx.translate(-camX * 0.34, 0);
        ctx.fillStyle = '#0c0e13';
        ctx.fillRect(-40, h * 0.34, 240, h * 0.36);
        ctx.strokeStyle = '#1b1f29';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(230, horizonY);
        ctx.lineTo(270, h * 0.24);
        ctx.lineTo(420, h * 0.18);
        ctx.moveTo(270, h * 0.24);
        ctx.lineTo(310, horizonY);
        ctx.stroke();

        // Wooden Pier Pilings
        ctx.fillStyle = '#090a0e';
        for (let p = 0; p < 9; p++) {
          const px = 60 + p * 155;
          ctx.fillRect(px, horizonY - 22, 22, 130);
        }
        ctx.restore();
      } else {
        // Case 3: Gothic Clocktower Turning Gears & Arched Window
        const cx = w * 0.5 - camX * 0.22;
        const cy = h * 0.42;

        // Illuminated Gothic Clockface Circle behind gears
        const clockGlow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 290);
        clockGlow.addColorStop(0, 'rgba(225, 230, 242, 0.22)');
        clockGlow.addColorStop(0.65, 'rgba(130, 140, 160, 0.08)');
        clockGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = clockGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 290, 0, Math.PI * 2);
        ctx.fill();

        // Clockface outer ring & Roman tick marks
        ctx.save();
        ctx.strokeStyle = 'rgba(215, 220, 232, 0.22)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, 225, 0, Math.PI * 2);
        ctx.stroke();
        for (let m = 0; m < 12; m++) {
          const a = (m * Math.PI * 2) / 12;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
          ctx.lineTo(cx + Math.cos(a) * 222, cy + Math.sin(a) * 222);
          ctx.stroke();
        }
        ctx.restore();

        // 3 Turning Colossal Gears
        drawGear(ctx, cx - 190, cy - 45, 118, 96, 14, t * 0.16, '#0d0e13');
        drawGear(ctx, cx + 210, cy + 20, 142, 116, 16, -t * 0.12, '#0a0b10');
        drawGear(ctx, cx + 45, cy - 135, 76, 60, 10, t * 0.24, '#11131a');

        // Gothic Side Pillars
        ctx.fillStyle = '#090a0d';
        ctx.fillRect(0, 0, 110, h);
        ctx.fillRect(w - 110, 0, 110, h);
      }

      // Wet Asphalt Road / Pier Deck (Layer 4 Foreground Floor)
      const roadGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      roadGrad.addColorStop(0, '#101218');
      roadGrad.addColorStop(0.4, '#0b0c10');
      roadGrad.addColorStop(1, '#060709');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Curb / Deck Horizon Highlight
      ctx.fillStyle = 'rgba(210, 215, 228, 0.12)';
      ctx.fillRect(0, horizonY, w, 2);
    },

    /**
     * Renders the upper-scene neon signs & headlights to both the main canvas
     * and the dedicated offscreen reflection canvas for wet puddle ripples.
     */
    render: function (ctx, neonCtx, w, h, caseData, t, camX, lightningFlash) {
      const biome = (caseData && caseData.biome) || 'lounge';
      const signs = (caseData && caseData.neonSigns) || Noir49.CASES[0].neonSigns;

      this.renderSkyAndFarCity(ctx, w, h, biome, t, camX, lightningFlash);
      this.renderBiomeMidground(ctx, w, h, biome, t, camX);

      // Render Crimson Neon Signs onto main scene
      ctx.save();
      ctx.translate(-camX * 0.45, 0);
      for (let i = 0; i < signs.length; i++) {
        this.drawNeonSign(ctx, signs[i], w, h, t);
      }
      ctx.restore();

      // Mirror light sources into offscreen neon reflection buffer for Pass 2
      if (neonCtx) {
        neonCtx.clearRect(0, 0, w, h);
        neonCtx.save();
        neonCtx.translate(-camX * 0.45, 0);
        for (let i = 0; i < signs.length; i++) {
          this.drawNeonSign(neonCtx, signs[i], w, h, t);
        }
        // Subtle distant amber streetlamps for wet-asphalt reflection
        neonCtx.fillStyle = 'rgba(255, 179, 71, 0.75)';
        neonCtx.shadowColor = '#ffb347';
        neonCtx.shadowBlur = 20;
        neonCtx.beginPath();
        neonCtx.arc(w * 0.48, h * 0.48, 8, 0, Math.PI * 2);
        neonCtx.arc(w * 0.86, h * 0.5, 7, 0, Math.PI * 2);
        neonCtx.fill();
        neonCtx.restore();
      }
    }
  };
})(window);
