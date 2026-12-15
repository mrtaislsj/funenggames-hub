// AppraisalStageCanvas.js - 32-Bit HD-2D Grand Auction Hall Parallax & Massive Panoramic Forensic Desk Stage
// Strict Zero-SVG, Zero-Emoji module

export class AppraisalStageCanvas {
  constructor(galleryCanvas, stageCanvas) {
    this.galleryCanvas = galleryCanvas;
    this.gCtx = galleryCanvas ? galleryCanvas.getContext("2d") : null;
    this.stageCanvas = stageCanvas;
    this.sCtx = stageCanvas ? stageCanvas.getContext("2d") : null;

    this.atelierCanvas = null;
    this.reducedMotion = false;

    this.state = {
      beat: "gift_study",
      velvetOpen: false,
      directTf: false,
      uvActive: false,
      xrayActive: false,
      cooldownActive: false,
      credibility: 100,
      streak: 0
    };

    this.gavelAnim = 0;
    this.eurekaAnim = 0;
    this.recoilAnim = 0;
    this.claspSlide = 0;

    this.motes = Array.from({ length: 64 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: (((i % 7) - 3) * 0.004),
      vy: -0.006 - (i % 5) * 0.003,
      size: 1.5 + (i % 3) * 1.1,
      phase: i * 0.65
    }));

    this._handleResize = () => this.resizeGallery();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._handleResize);
      this.resizeGallery();
    }
  }

  setAtelierCanvas(canvas) {
    this.atelierCanvas = canvas;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  syncState(patch = {}) {
    this.state = { ...this.state, ...patch };
  }

  triggerEureka() {
    this.eurekaAnim = 1;
  }

  triggerGavelStrike() {
    this.gavelAnim = 1;
    this.eurekaAnim = 0.85;
  }

  triggerRecoil() {
    this.recoilAnim = 1;
  }

  resizeGallery() {
    if (!this.galleryCanvas || typeof window === "undefined") return;
    this.galleryCanvas.width = Math.max(320, window.innerWidth);
    this.galleryCanvas.height = Math.max(320, window.innerHeight);
  }

  render(tSec = 0, dt = 0.016) {
    const animT = this.reducedMotion ? 0 : tSec;
    this._stepTimers(dt);
    this._renderGalleryParallax(animT, dt);
    this._renderPanoramicStage(this.sCtx, this.stageCanvas, animT, false);
    if (this.atelierCanvas) {
      this._renderPanoramicStage(
        this.atelierCanvas.getContext("2d"),
        this.atelierCanvas,
        animT,
        true
      );
    }
  }

  _stepTimers(dt) {
    const targetClasp = this.state.velvetOpen ? 1 : 0;
    this.claspSlide += (targetClasp - this.claspSlide) * Math.min(1, dt * 8);
    if (this.gavelAnim > 0) this.gavelAnim = Math.max(0, this.gavelAnim - dt * 2.1);
    if (this.eurekaAnim > 0) this.eurekaAnim = Math.max(0, this.eurekaAnim - dt * 1.3);
    if (this.recoilAnim > 0) this.recoilAnim = Math.max(0, this.recoilAnim - dt * 1.6);
  }

  _renderGalleryParallax(tSec, dt) {
    const ctx = this.gCtx;
    const c = this.galleryCanvas;
    if (!ctx || !c) return;

    const w = c.width;
    const h = c.height;

    // 1. Deep Victorian Mahogany & Damask Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1d0b12");
    bg.addColorStop(0.5, "#11060a");
    bg.addColorStop(1, "#070305");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Coffered Gallery Arches & Framed Masterwork Silhouettes
    const archCount = Math.max(3, Math.floor(w / 340));
    const archW = w / archCount;
    for (let i = 0; i < archCount; i += 1) {
      const ax = i * archW;
      ctx.strokeStyle = "rgba(181, 131, 38, 0.12)";
      ctx.lineWidth = 3;
      ctx.strokeRect(ax + 24, 52, archW - 48, h * 0.56);

      // Framed oil painting silhouette inside each arch
      const fx = ax + archW * 0.24;
      const fy = 105;
      const fw = archW * 0.52;
      const fh = Math.min(170, h * 0.22);
      ctx.fillStyle = "rgba(38, 18, 25, 0.55)";
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = "rgba(217, 164, 56, 0.22)";
      ctx.lineWidth = 4;
      ctx.strokeRect(fx, fy, fw, fh);
    }

    // 3. Royal Crimson Velvet Wing Drapes (Left & Right)
    const drapeW = Math.min(120, w * 0.09);
    const leftDrape = ctx.createLinearGradient(0, 0, drapeW, 0);
    leftDrape.addColorStop(0, "rgba(92, 16, 29, 0.72)");
    leftDrape.addColorStop(1, "rgba(46, 7, 14, 0)");
    ctx.fillStyle = leftDrape;
    ctx.fillRect(0, 0, drapeW, h);

    const rightDrape = ctx.createLinearGradient(w, 0, w - drapeW, 0);
    rightDrape.addColorStop(0, "rgba(92, 16, 29, 0.72)");
    rightDrape.addColorStop(1, "rgba(46, 7, 14, 0)");
    ctx.fillStyle = rightDrape;
    ctx.fillRect(w - drapeW, 0, drapeW, h);

    // 4. Crystal & Brass Chandeliers + Volumetric Cathedral Shafts
    const chandelierXs = [w * 0.22, w * 0.5, w * 0.78];
    for (let i = 0; i < chandelierXs.length; i += 1) {
      const cx = chandelierXs[i];
      const sway = Math.sin(tSec * 0.7 + i) * 5;
      const flicker = 0.88 + Math.sin(tSec * 5.2 + i * 2.1) * 0.12;

      // Volumetric light cone
      const cone = ctx.createRadialGradient(cx + sway, 46, 8, cx + sway, 220, 320);
      if (this.state.uvActive) {
        cone.addColorStop(0, `rgba(192, 132, 252, ${0.18 * flicker})`);
        cone.addColorStop(1, "rgba(88, 28, 135, 0)");
      } else if (this.state.xrayActive) {
        cone.addColorStop(0, `rgba(103, 232, 249, ${0.16 * flicker})`);
        cone.addColorStop(1, "rgba(8, 51, 68, 0)");
      } else {
        cone.addColorStop(0, `rgba(253, 224, 71, ${0.16 * flicker})`);
        cone.addColorStop(1, "rgba(180, 83, 9, 0)");
      }
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx + sway - 28, 20);
      ctx.lineTo(cx + sway + 28, 20);
      ctx.lineTo(cx + sway + 260, h * 0.75);
      ctx.lineTo(cx + sway - 260, h * 0.75);
      ctx.closePath();
      ctx.fill();

      // Chandelier brass stem & candles
      ctx.fillStyle = "rgba(247, 213, 116, 0.55)";
      ctx.fillRect(cx + sway - 2, 0, 4, 34);
      ctx.fillRect(cx + sway - 28, 32, 56, 4);
      for (const dx of [-24, -12, 0, 12, 24]) {
        ctx.fillStyle = "rgba(254, 249, 195, 0.8)";
        ctx.fillRect(cx + sway + dx - 1.5, 24, 3, 8);
      }
    }

    // 5. Floating 24k Gold Dust Motes
    for (const m of this.motes) {
      if (!this.reducedMotion) {
        m.x = (m.x + m.vx * dt + 1) % 1;
        m.y = (m.y + m.vy * dt + 1) % 1;
      }
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(tSec * 2.1 + m.phase));
      ctx.fillStyle = this.state.uvActive
        ? `rgba(216, 180, 254, ${alpha})`
        : this.state.xrayActive
          ? `rgba(165, 243, 252, ${alpha})`
          : `rgba(253, 224, 71, ${alpha})`;
      ctx.fillRect(Math.round(m.x * w), Math.round(m.y * h), m.size, m.size);
    }
  }

  _renderPanoramicStage(ctx, canvas, tSec, isAtelierPreview = false) {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Scale coordinate space cleanly from 680x270 master composition
    const sx = w / 680;
    const sy = h / 270;
    ctx.scale(sx, sy);

    // 1. Back Wall: Opulent Auction Vault Paneling & Velvet Curtain Alcove
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 195);
    wallGrad.addColorStop(0, "#240e16");
    wallGrad.addColorStop(0.6, "#16080d");
    wallGrad.addColorStop(1, "#0d0407");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 680, 270);

    // Wainscoting & gilded pillars
    ctx.fillStyle = "#2f141e";
    ctx.fillRect(0, 18, 680, 6);
    ctx.fillStyle = "#b58326";
    ctx.fillRect(0, 22, 680, 2);

    for (const px of [156, 496]) {
      ctx.fillStyle = "#1f0d14";
      ctx.fillRect(px, 24, 14, 162);
      ctx.fillStyle = "#9a6b19";
      ctx.fillRect(px + 2, 24, 2, 162);
      ctx.fillRect(px + 10, 24, 2, 162);
    }

    // Center crimson velvet drapery folds
    for (let x = 180; x < 488; x += 28) {
      const shade = ((x / 28) | 0) % 2 === 0 ? "#4c0d1a" : "#3a0913";
      ctx.fillStyle = shade;
      ctx.fillRect(x, 26, 28, 150);
      ctx.fillStyle = "rgba(247, 213, 116, 0.08)";
      ctx.fillRect(x + 2, 26, 3, 150);
    }

    // 2. Emerald-Baize & Inlaid Mahogany Appraisal Desk Surface
    ctx.fillStyle = "#3b170b";
    ctx.fillRect(0, 182, 680, 88);
    ctx.fillStyle = "#b58326";
    ctx.fillRect(0, 182, 680, 4);

    // Green baize felt inlay mat
    ctx.fillStyle = "#0d3b2e";
    ctx.fillRect(168, 190, 326, 70);
    ctx.fillStyle = "#115e46";
    ctx.fillRect(172, 194, 318, 62);
    ctx.strokeStyle = "#d9a438";
    ctx.lineWidth = 2;
    ctx.strokeRect(170, 192, 322, 66);

    // Overhead Articulated Brass Banker's Lamp
    ctx.fillStyle = "#78490a";
    ctx.fillRect(306, 0, 8, 28);
    ctx.fillStyle = "#15803d";
    ctx.fillRect(278, 26, 64, 14);
    ctx.fillStyle = "#f7d574";
    ctx.fillRect(274, 38, 72, 4);

    // Volumetric Desk Lamp Glow
    const lampCone = ctx.createRadialGradient(310, 44, 6, 310, 170, 195);
    if (!isAtelierPreview && this.state.uvActive) {
      lampCone.addColorStop(0, "rgba(192, 132, 252, 0.42)");
      lampCone.addColorStop(0.6, "rgba(126, 34, 206, 0.18)");
      lampCone.addColorStop(1, "rgba(59, 7, 100, 0)");
    } else if (!isAtelierPreview && this.state.xrayActive) {
      lampCone.addColorStop(0, "rgba(103, 232, 249, 0.4)");
      lampCone.addColorStop(0.6, "rgba(14, 116, 144, 0.18)");
      lampCone.addColorStop(1, "rgba(8, 51, 68, 0)");
    } else {
      lampCone.addColorStop(0, "rgba(254, 240, 138, 0.34)");
      lampCone.addColorStop(0.65, "rgba(217, 164, 56, 0.12)");
      lampCone.addColorStop(1, "rgba(120, 53, 15, 0)");
    }
    ctx.fillStyle = lampCone;
    ctx.beginPath();
    ctx.moveTo(276, 42);
    ctx.lineTo(344, 42);
    ctx.lineTo(486, 254);
    ctx.lineTo(174, 254);
    ctx.closePath();
    ctx.fill();

    // 3. Left Zone: 32-Bit Master Authenticator Portrait & Mahogany Gavel
    this._drawMasterCurator(ctx, tSec, isAtelierPreview);

    // 4. Center-Left: Illuminated Archival Provenance Manuscript Folio ("LOT #407")
    this._drawManuscriptFolio(ctx, tSec, isAtelierPreview);

    // 5. Center-Right: Animated 32-Bit Clockwork Automaton "LUCA" + Dynamic Story-Beat Props
    const activeBeat = isAtelierPreview ? "teach_jack" : this.state.beat;
    this._drawLucaAutomatonAndBeat(ctx, tSec, activeBeat, isAtelierPreview);

    // 6. Articulated Brass & Ruby Forensic Scanner Arm
    this._drawForensicArm(ctx, tSec, isAtelierPreview);

    // 7. Right Zone: Physical 32-Bit Velvet Display Vault Clasp Mechanism
    this._drawVelvetVaultMechanism(ctx, tSec, isAtelierPreview);

    ctx.restore();
  }

  _drawMasterCurator(ctx, tSec, isAtelierPreview) {
    const bob = Math.round(Math.sin(tSec * 2.2) * 2);
    const recoilX = isAtelierPreview ? 0 : Math.round(-this.recoilAnim * 7);
    const baseX = 34 + recoilX;
    const baseY = 66 + bob;

    // Golden Eureka Halo behind Curator when clue is verified
    if (!isAtelierPreview && this.eurekaAnim > 0.02) {
      ctx.fillStyle = `rgba(253, 224, 71, ${0.28 * this.eurekaAnim})`;
      ctx.beginPath();
      ctx.arc(baseX + 46, baseY + 46, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crimson Velvet Tailcoat & Gold Waistcoat
    ctx.fillStyle = "#4c0d1a";
    ctx.fillRect(baseX + 12, baseY + 64, 68, 56);
    ctx.fillStyle = "#6d1324";
    ctx.fillRect(baseX + 18, baseY + 66, 56, 52);
    // Gold waistcoat & ivory cravat
    ctx.fillStyle = "#b45309";
    ctx.fillRect(baseX + 32, baseY + 70, 28, 48);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(baseX + 39, baseY + 64, 14, 18);
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(baseX + 44, baseY + 70, 4, 6); // Ruby cravat pin

    // Head & Distinguished Silver-Templed Hair
    ctx.fillStyle = "#f3c69f";
    ctx.fillRect(baseX + 26, baseY + 24, 40, 38);
    ctx.fillStyle = "#d69e72";
    ctx.fillRect(baseX + 26, baseY + 54, 40, 8);

    // Hair
    ctx.fillStyle = "#334155";
    ctx.fillRect(baseX + 22, baseY + 14, 46, 14);
    ctx.fillRect(baseX + 22, baseY + 24, 8, 18);
    ctx.fillStyle = "#cbd5e1"; // Silver temple streak
    ctx.fillRect(baseX + 24, baseY + 26, 6, 10);
    ctx.fillRect(baseX + 58, baseY + 20, 10, 8);

    // Neat moustache
    ctx.fillStyle = "#475569";
    ctx.fillRect(baseX + 38, baseY + 49, 20, 5);

    // Eyes & Brass Monocle
    const blinking = ((tSec * 1.4) % 4.5) > 4.35;
    ctx.fillStyle = "#0f172a";
    if (blinking) {
      ctx.fillRect(baseX + 36, baseY + 38, 6, 2);
    } else {
      ctx.fillRect(baseX + 37, baseY + 36, 4, 5);
    }

    // Gleaming Brass Monocle over right eye
    ctx.fillStyle = "#f7d574";
    ctx.fillRect(baseX + 49, baseY + 32, 14, 14);
    ctx.fillStyle = this.state.cooldownActive && !isAtelierPreview ? "#fb7185" : "#38bdf8";
    ctx.fillRect(baseX + 51, baseY + 34, 10, 10);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(baseX + 52, baseY + 35, 3, 3);
    // Monocle gold chain
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(baseX + 61, baseY + 46, 2, 24);

    // White Archival Cotton Gloved Hand + Auction Gavel
    const gavelAngle = !isAtelierPreview && this.gavelAnim > 0
      ? Math.sin(this.gavelAnim * Math.PI) * 0.9
      : 0;

    ctx.save();
    ctx.translate(baseX + 76, baseY + 96);
    ctx.rotate(gavelAngle);
    // White glove
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-6, -6, 14, 12);
    // Gavel shaft & mahogany head
    ctx.fillStyle = "#b45309";
    ctx.fillRect(4, -24, 5, 22);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-4, -32, 22, 10);
    ctx.fillStyle = "#f7d574";
    ctx.fillRect(4, -32, 5, 10);
    ctx.restore();

    // Sound block on desk corner
    ctx.fillStyle = "#5c240d";
    ctx.fillRect(98, 198, 42, 10);
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(102, 196, 34, 3);

    if (!isAtelierPreview && this.gavelAnim > 0.15) {
      ctx.strokeStyle = `rgba(253, 224, 71, ${this.gavelAnim})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(119, 196, (1 - this.gavelAnim) * 32 + 6, Math.PI, 0);
      ctx.stroke();
    }
  }

  _drawManuscriptFolio(ctx, tSec) {
    const fx = 186;
    const fy = 198;

    // Crimson velvet book cradle
    ctx.fillStyle = "#6d1324";
    ctx.fillRect(fx - 4, fy + 6, 132, 42);
    ctx.fillStyle = "#f7d574";
    ctx.fillRect(fx - 4, fy + 46, 132, 3);

    // Open Double-Page Illuminated Parchment Folio
    ctx.fillStyle = "#e7cfa1";
    ctx.fillRect(fx, fy, 60, 42);
    ctx.fillStyle = "#fbf0d4";
    ctx.fillRect(fx + 62, fy, 60, 42);
    // Spine shadow
    ctx.fillStyle = "#a17c48";
    ctx.fillRect(fx + 59, fy, 4, 42);

    // Illuminated drop-cap "L" & calligraphic lines
    ctx.fillStyle = "#8f1d2c";
    ctx.fillRect(fx + 6, fy + 6, 12, 12);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(fx + 9, fy + 8, 3, 8);
    ctx.fillRect(fx + 9, fy + 14, 6, 2);

    const inkColor = this.state.uvActive
      ? "#a855f7"
      : this.state.xrayActive
        ? "#0891b2"
        : "#4b3621";
    ctx.fillStyle = inkColor;
    for (let row = 0; row < 5; row += 1) {
      const y = fy + 8 + row * 6;
      const startLeft = row < 2 ? fx + 22 : fx + 6;
      ctx.fillRect(startLeft, y, fx + 54 - startLeft, 2);
      ctx.fillRect(fx + 68, y, 46 - (row % 2) * 8, 2);
    }

    // Crimson Wax Seal with pulsing sheen
    const pulse = 0.8 + 0.2 * Math.sin(tSec * 3.2);
    ctx.fillStyle = "#be123c";
    ctx.fillRect(fx + 98, fy + 26, 14, 12);
    ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
    ctx.fillRect(fx + 103, fy + 30, 4, 4);
  }

  _drawLucaAutomatonAndBeat(ctx, tSec, beat, isAtelierPreview) {
    const pedX = 342;
    const pedY = 204;

    // Brass Turntable Pedestal
    ctx.fillStyle = "#78490a";
    ctx.fillRect(pedX, pedY + 26, 126, 12);
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(pedX + 8, pedY + 22, 110, 5);

    // 32-Bit Clockwork Automaton "LUCA"
    const hover = Math.round(Math.sin(tSec * 3.1) * 2);
    const lx = pedX + 20;
    const ly = 114 + hover;

    // Legs & Brass Boots
    ctx.fillStyle = "#64748b";
    ctx.fillRect(lx + 10, ly + 82, 8, 26);
    ctx.fillRect(lx + 26, ly + 82, 8, 26);
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(lx + 8, ly + 104, 12, 6);
    ctx.fillRect(lx + 24, ly + 104, 12, 6);

    // Torso (Brushed Steel & Brass Trim)
    ctx.fillStyle = "#475569";
    ctx.fillRect(lx + 4, ly + 40, 36, 42);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(lx + 6, ly + 42, 32, 38);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.strokeRect(lx + 6, ly + 42, 32, 38);

    // Chest Core / X-Ray Internal Clockwork Gear View
    if (!isAtelierPreview && this.state.xrayActive) {
      ctx.fillStyle = "#083344";
      ctx.fillRect(lx + 10, ly + 46, 24, 30);
      // Spinning internal X-ray gears
      ctx.save();
      ctx.translate(lx + 22, ly + 60);
      ctx.rotate(tSec * 2.5);
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(-8, -2, 16, 4);
      ctx.fillRect(-2, -8, 4, 16);
      ctx.restore();
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(lx + 12, ly + 48, 20, 22);
      ctx.fillStyle = beat === "exam_disappointed" ? "#fb7185" : "#38bdf8";
      ctx.fillRect(lx + 16, ly + 52, 12, 12);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(lx + 18, ly + 54, 4, 4);
    }

    // Head & Glowing Optical Visor + Brass Antenna
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(lx + 20, ly + 2, 4, 10);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(lx + 19, ly, 6, 4);

    ctx.fillStyle = "#64748b";
    ctx.fillRect(lx + 6, ly + 10, 32, 26);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(lx + 8, ly + 12, 28, 22);
    // Visor eyes
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(lx + 11, ly + 17, 22, 10);
    const eyeColor = this.state.uvActive ? "#d8b4fe" : "#34d399";
    ctx.fillStyle = eyeColor;
    ctx.fillRect(lx + 14, ly + 19, 5, 6);
    ctx.fillRect(lx + 25, ly + 19, 5, 6);

    // Articulated Right Arm
    const armWave = Math.round(Math.sin(tSec * 5.2) * 4);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(lx + 40, ly + 46, 14, 8);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(lx + 50, ly + 42 + armWave, 8, 8);

    // Story-Beat Specific 32-Bit Miniature Exhibits (Right of Luca: x 418..476)
    const ex = 416;
    const ey = 136;

    if (beat === "gift_study") {
      // Stack of study books + ribboned gift box
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(ex, ey + 68, 44, 10);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(ex + 4, ey + 70, 36, 6);
      ctx.fillStyle = "#15803d";
      ctx.fillRect(ex + 2, ey + 58, 42, 10);
      // Crimson gift ribbon box
      ctx.fillStyle = "#be123c";
      ctx.fillRect(ex + 8, ey + 34, 28, 24);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(ex + 20, ey + 34, 4, 24);
      ctx.fillRect(ex + 8, ey + 44, 28, 4);
    } else if (beat === "games_filter") {
      // Chess knight + bouncing basketball + crossed-out CRT monitor
      const bounce = Math.abs(Math.sin(tSec * 4.5)) * 14;
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(ex + 2, ey + 66 - bounce, 16, 16);
      ctx.fillStyle = "#7c2d12";
      ctx.fillRect(ex + 9, ey + 66 - bounce, 2, 16);
      // CRT monitor with red X
      ctx.fillStyle = "#334155";
      ctx.fillRect(ex + 22, ey + 26, 32, 26);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(ex + 25, ey + 29, 26, 18);
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex + 24, ey + 28);
      ctx.lineTo(ex + 52, ey + 50);
      ctx.moveTo(ex + 52, ey + 28);
      ctx.lineTo(ex + 24, ey + 50);
      ctx.stroke();
    } else if (beat === "tv_football") {
      // Crescent moon + retro wood-grain TV showing football pitch
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(ex + 34, ey - 16, 12, 12);
      ctx.fillStyle = "#240e16";
      ctx.fillRect(ex + 38, ey - 16, 10, 10);

      ctx.fillStyle = "#78350f";
      ctx.fillRect(ex, ey + 40, 50, 38);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(ex + 5, ey + 45, 36, 26);
      // Moving white football
      const ballX = ex + 12 + Math.round((0.5 + 0.5 * Math.sin(tSec * 3.8)) * 20);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ballX, ey + 56, 5, 5);
    } else if (beat === "quill_homework") {
      // Stacked homework sheets + rapid golden fountain quill + excitement stars
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(ex + 4, ey + 56, 40, 26);
      ctx.fillStyle = "#475569";
      for (let r = 0; r < 4; r += 1) {
        ctx.fillRect(ex + 9, ey + 61 + r * 5, 28, 2);
      }
      const qx = ex + 14 + Math.round(Math.sin(tSec * 11) * 10);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(qx, ey + 38, 4, 20);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(ex + 10, ey + 18, 5, 5);
      ctx.fillRect(ex + 34, ey + 12, 6, 6);
    } else if (beat === "music_sleep") {
      // Floating musical notes & sleep bubbles
      const floatY = Math.round(Math.sin(tSec * 2.5) * 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(ex + 8, ey + 30 + floatY, 4, 14);
      ctx.fillRect(ex + 8, ey + 28 + floatY, 12, 4);
      ctx.fillRect(ex + 18, ey + 30 + floatY, 4, 14);
      // Zzz blocks
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(ex + 32, ey + 16 - floatY, 10, 2);
      ctx.fillRect(ex + 32, ey + 24 - floatY, 10, 2);
      ctx.fillRect(ex + 36, ey + 20 - floatY, 4, 4);
    } else if (beat === "exam_disappointed") {
      // Exam paper with crimson mark & shaking-head silhouette
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(ex + 6, ey + 38, 36, 44);
      ctx.fillStyle = "#e11d48";
      ctx.fillRect(ex + 26, ey + 44, 10, 10);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(ex + 11, ey + 60, 24, 2);
      ctx.fillRect(ex + 11, ey + 67, 20, 2);
      // Shaking paternal emblem above
      const shake = Math.round(Math.sin(tSec * 6.5) * 4);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(ex + 16 + shake, ey + 10, 16, 18);
    } else if (beat === "stop_do_it") {
      // Amber STOP shield + golden pronoun link arc
      ctx.fillStyle = "#d97706";
      ctx.fillRect(ex + 10, ey + 28, 28, 28);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(ex + 20, ey + 34, 8, 16);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(ex + 4, ey + 66, 42, 14);
      ctx.fillStyle = "#7c2d12";
      ctx.fillRect(ex + 9, ey + 72, 32, 2);
    } else if (beat === "scales_truth" || beat === "scales_forgery") {
      // Grand 32-Bit Brass Balance Scales
      const tilt = Math.round(Math.sin(tSec * 2.2) * 4);
      ctx.fillStyle = "#f7d574";
      ctx.fillRect(ex + 23, ey + 20, 4, 60);
      ctx.fillRect(ex + 11, ey + 78, 28, 4);
      ctx.fillRect(ex + 3, ey + 26, 44, 4);
      // Left pan (Emerald Truth)
      ctx.fillStyle = "#10b981";
      ctx.fillRect(ex - 1, ey + 48 + tilt, 16, 6);
      // Right pan (Crimson Forgery)
      ctx.fillStyle = "#e11d48";
      ctx.fillRect(ex + 35, ey + 48 - tilt, 16, 6);
    } else {
      // teach_jack: Slate Chalkboard + Brass Pointer Wand
      ctx.fillStyle = "#78350f";
      ctx.fillRect(ex, ey + 22, 54, 42);
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(ex + 4, ey + 26, 46, 34);
      // Chalk equations / diagrams
      ctx.fillStyle = "#ecfdf5";
      ctx.fillRect(ex + 10, ey + 34, 18, 3);
      ctx.fillRect(ex + 10, ey + 43, 28, 3);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(ex + 34, ey + 33, 8, 8);
      //Luca's brass pointer wand
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(lx + 54, ly + 38, 28, 3);
    }
  }

  _drawForensicArm(ctx, tSec, isAtelierPreview) {
    const sweepX = 248 + Math.round(Math.sin(tSec * 1.15) * 48);
    const lensY = 144;

    // Articulated ceiling gantry arm
    ctx.fillStyle = "#9a6b19";
    ctx.fillRect(238, 42, 6, 34);
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(238, 74, sweepX - 234, 5);
    ctx.fillRect(sweepX, 74, 5, 62);

    // Brass & Ruby Optical Housing
    ctx.fillStyle = "#f7d574";
    ctx.fillRect(sweepX - 14, lensY - 8, 32, 12);
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(sweepX - 2, lensY - 6, 8, 6);

    // Active Spectral Scan Beam over Manuscript
    if (!isAtelierPreview && this.state.uvActive) {
      const uvGrad = ctx.createLinearGradient(0, lensY + 4, 0, 240);
      uvGrad.addColorStop(0, "rgba(192, 132, 252, 0.58)");
      uvGrad.addColorStop(1, "rgba(126, 34, 206, 0.08)");
      ctx.fillStyle = uvGrad;
      ctx.beginPath();
      ctx.moveTo(sweepX - 10, lensY + 4);
      ctx.lineTo(sweepX + 14, lensY + 4);
      ctx.lineTo(sweepX + 52, 240);
      ctx.lineTo(sweepX - 48, 240);
      ctx.closePath();
      ctx.fill();
    } else if (!isAtelierPreview && this.state.xrayActive) {
      ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
      ctx.lineWidth = 1.5;
      for (let gx = sweepX - 42; gx <= sweepX + 46; gx += 11) {
        ctx.beginPath();
        ctx.moveTo(sweepX + 2, lensY + 4);
        ctx.lineTo(gx, 240);
        ctx.stroke();
      }
      const scanRow = 160 + ((tSec * 55) % 76);
      ctx.fillStyle = "rgba(103, 232, 249, 0.68)";
      ctx.fillRect(sweepX - 44, scanRow, 92, 3);
    }
  }

  _drawVelvetVaultMechanism(ctx, tSec, isAtelierPreview) {
    const vx = 516;
    const vy = 42;
    const vw = 146;
    const vh = 204;

    // Bevelled Brass Vault Frame
    ctx.fillStyle = "#78490a";
    ctx.fillRect(vx - 4, vy - 4, vw + 8, vh + 8);
    ctx.fillStyle = "#d9a438";
    ctx.fillRect(vx - 2, vy - 2, vw + 4, vh + 4);

    // Interior Verdict Display Chamber
    ctx.fillStyle = "#122922";
    ctx.fillRect(vx + 4, vy + 4, vw - 8, vh - 8);

    // 4 Illuminated Verdict Plates inside Vault
    for (let i = 0; i < 4; i += 1) {
      const py = vy + 24 + i * 42;
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(vx + 14, py, vw - 28, 30);
      ctx.fillStyle = "#34d399";
      ctx.fillRect(vx + 18, py + 9, 12, 12);
      ctx.fillStyle = "#a7f3d0";
      ctx.fillRect(vx + 38, py + 13, 74, 4);
    }

    // Sliding Crimson Velvet Shutter Doors (retract outward as claspSlide -> 1)
    const openFrac = isAtelierPreview ? 0.5 + 0.5 * Math.sin(tSec * 1.1) : this.claspSlide;
    const halfW = (vw - 8) * 0.5;
    const curDoorW = Math.round(halfW * (1 - openFrac * 0.88));

    if (curDoorW > 2) {
      // Left velvet shutter
      ctx.fillStyle = "#6d1324";
      ctx.fillRect(vx + 4, vy + 4, curDoorW, vh - 8);
      ctx.fillStyle = "#f7d574";
      ctx.fillRect(vx + 4 + curDoorW - 4, vy + 4, 4, vh - 8);

      // Right velvet shutter
      const rx = vx + vw - 4 - curDoorW;
      ctx.fillStyle = "#6d1324";
      ctx.fillRect(rx, vy + 4, curDoorW, vh - 8);
      ctx.fillStyle = "#f7d574";
      ctx.fillRect(rx, vy + 4, 4, vh - 8);
    }

    // Center Brass Lion-Clasp Medallion when closed (or Emerald/Gold Crest at top when open)
    if (openFrac < 0.35) {
      ctx.fillStyle = "#9a6b19";
      ctx.fillRect(vx + 51, vy + 82, 44, 40);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(vx + 55, vy + 86, 36, 32);
      ctx.fillStyle = "#8f1d2c";
      ctx.fillRect(vx + 69, vy + 95, 8, 14);
    } else {
      ctx.fillStyle = this.state.directTf ? "#f59e0b" : "#10b981";
      ctx.fillRect(vx + 42, vy + 6, 62, 12);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(vx + 48, vy + 10, 50, 4);
    }
  }
}
