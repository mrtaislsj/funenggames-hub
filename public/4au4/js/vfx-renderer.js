/**
 * ANALOG DARKROOM: 1988 — HIGH-DETAIL ARCHITECTURAL SKYLINES & MONUMENTS RENDERER
 * Renders unmistakable, multi-layered architectural illustrations for all 18 world landmarks,
 * complete with structural trusswork, lit window matrices, water reflections, and SLR optics.
 */
class DarkroomRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stageMode = "VIEWFINDER"; // VIEWFINDER | DEVELOPING | REVEALED
    this.currentPhoto = CITY_PHOTOS[0];
    this.focusAmount = 0.22;
    this.flashAlpha = 0;
    this.devProgress = 0;
    this.agitationSpeed = 0;
    this.gradeLabel = "S";
    this.time = 0;
    this.thumbCache = {};

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(240, Math.floor(rect.height * dpr));
  }

  setState(mode, photo, options = {}) {
    this.stageMode = mode;
    if (photo) this.currentPhoto = photo;
    if (options.focusAmount !== undefined) this.focusAmount = options.focusAmount;
    if (options.flash) this.flashAlpha = 1.0;
    if (options.devProgress !== undefined) this.devProgress = options.devProgress;
    if (options.agitationSpeed !== undefined) this.agitationSpeed = options.agitationSpeed;
    if (options.gradeLabel) this.gradeLabel = options.gradeLabel;
  }

  update(dt) {
    this.time += dt;
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (this.stageMode === "VIEWFINDER") {
      this.renderViewfinder(ctx, w, h);
    } else if (this.stageMode === "DEVELOPING") {
      this.renderDeveloperTray(ctx, w, h);
    } else {
      this.renderDevelopedPrint(ctx, w, h);
    }

    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // =========================================================
  // STAGE 1: NIKON FE2 SPLIT-PRISM VIEWFINDER
  // =========================================================
  renderViewfinder(ctx, w, h) {
    ctx.save();
    if (this.focusAmount < 0.95) {
      ctx.filter = `blur(${Math.round((1 - this.focusAmount) * 6)}px) brightness(0.76)`;
    }
    this.drawLandmarkScene(ctx, this.currentPhoto.id, 0, 0, w, h, this.time);
    ctx.restore();

    // Subtle viewfinder optical vignette
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.24, w * 0.5, h * 0.5, w * 0.68);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Rule-of-thirds grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 3, 0); ctx.lineTo(w / 3, h);
    ctx.moveTo((w * 2) / 3, 0); ctx.lineTo((w * 2) / 3, h);
    ctx.moveTo(0, h / 3); ctx.lineTo(w, h / 3);
    ctx.moveTo(0, (h * 2) / 3); ctx.lineTo(w, (h * 2) / 3);
    ctx.stroke();

    // Corner crop brackets
    const m = Math.min(w, h) * 0.08;
    const len = Math.min(w, h) * 0.06;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len);
    ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m);
    ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len);
    ctx.stroke();

    // Center Split-Prism Focusing Circle
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.155;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const splitOffset = (1 - this.focusAmount) * 16 * Math.sin(this.time * 2.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - r, cy - r, r * 2, r);
    ctx.clip();
    this.drawLandmarkScene(ctx, this.currentPhoto.id, splitOffset, 0, w, h, this.time);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - r, cy, r * 2, r);
    ctx.clip();
    this.drawLandmarkScene(ctx, this.currentPhoto.id, -splitOffset, 0, w, h, this.time);
    ctx.restore();

    ctx.strokeStyle = this.focusAmount > 0.95 ? "#39ff88" : "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = this.focusAmount > 0.95 ? "#39ff88" : "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // =========================================================
  // STAGE 2: RED-SAFELIGHT DEVELOPER TRAY
  // =========================================================
  renderDeveloperTray(ctx, w, h) {
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.7);
    bgGrad.addColorStop(0, "#3b0914");
    bgGrad.addColorStop(1, "#0d0306");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const padX = w * 0.1;
    const padY = h * 0.11;
    const trayW = w - padX * 2;
    const trayH = h - padY * 2;

    ctx.strokeStyle = "rgba(255, 70, 105, 0.25)";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, padY, trayW, trayH);

    const rockAngle = Math.sin(this.time * (3 + this.agitationSpeed * 12)) * (0.015 + this.agitationSpeed * 0.04);
    const paperW = trayW * 0.78;
    const paperH = trayH * 0.78;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(rockAngle);

    ctx.fillStyle = "#f2ece4";
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 18;
    ctx.fillRect(-paperW / 2, -paperH / 2, paperW, paperH);
    ctx.shadowBlur = 0;

    const innerPad = Math.min(paperW, paperH) * 0.06;
    const imgW = paperW - innerPad * 2;
    const imgH = paperH - innerPad * 2;

    if (this.devProgress > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.devProgress * 1.15);
      const sat = Math.round(this.devProgress * 100);
      ctx.filter = `saturate(${sat}%) contrast(${75 + this.devProgress * 30}%)`;
      this.drawLandmarkScene(ctx, this.currentPhoto.id, -imgW / 2, -imgH / 2, imgW, imgH, this.time);
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = `rgba(255, 110, 140, ${0.14 + this.agitationSpeed * 0.25})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const waveY = padY + ((this.time * (35 + this.agitationSpeed * 140) + i * 48) % trayH);
      ctx.beginPath();
      for (let x = padX + 8; x < padX + trayW - 8; x += 14) {
        const y = waveY + Math.sin(x * 0.04 + this.time * 6 + i) * (2 + this.agitationSpeed * 6);
        if (x === padX + 8) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================
  // STAGE 3: DEVELOPED 35MM PRINT SHOWCASE
  // =========================================================
  renderDevelopedPrint(ctx, w, h) {
    ctx.fillStyle = "#0a0c12";
    ctx.fillRect(0, 0, w, h);

    const rarityInfo = RARITY_TIERS[this.currentPhoto.rarity] || RARITY_TIERS.COMMON;
    const margin = Math.min(w, h) * 0.065;
    const frameW = w - margin * 2;
    const frameH = h - margin * 2;

    ctx.save();
    ctx.shadowColor = rarityInfo.color;
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#f7f4ee";
    ctx.fillRect(margin, margin, frameW, frameH);
    ctx.restore();

    const border = Math.min(frameW, frameH) * 0.045;
    const photoX = margin + border;
    const photoY = margin + border;
    const photoW = frameW - border * 2;
    const photoH = frameH - border * 2.4;

    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    this.drawLandmarkScene(ctx, this.currentPhoto.id, photoX, photoY, photoW, photoH, this.time);

    if (rarityInfo.fanfareLevel >= 5) {
      const sweepX = ((this.time * 160) % (photoW * 2)) - photoW * 0.5;
      const holo = ctx.createLinearGradient(photoX + sweepX, photoY, photoX + sweepX + 90, photoY + photoH);
      holo.addColorStop(0, "rgba(255,255,255,0)");
      holo.addColorStop(0.5, "rgba(255,255,255,0.24)");
      holo.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = holo;
      ctx.fillRect(photoX, photoY, photoW, photoH);
    }
    ctx.restore();

    ctx.fillStyle = "#1c1f29";
    ctx.font = `700 ${Math.max(10, Math.round(border * 0.72))}px "JetBrains Mono", monospace`;
    ctx.textBaseline = "middle";
    const textY = photoY + photoH + (frameH - border - photoH) * 0.52;
    ctx.fillText(`◀ ${this.currentPhoto.frameCode}  ${this.currentPhoto.title.toUpperCase()}`, photoX, textY);

    ctx.textAlign = "right";
    ctx.fillStyle = "#b81436";
    ctx.fillText(`GRADE ${this.gradeLabel}`, photoX + photoW, textY);
    ctx.textAlign = "left";
  }

  getThumbnail(photoId) {
    if (this.thumbCache[photoId]) return this.thumbCache[photoId];
    const off = document.createElement("canvas");
    off.width = 280;
    off.height = 210;
    this.drawLandmarkScene(off.getContext("2d"), photoId, 0, 0, 280, 210, 1.5);
    const url = off.toDataURL("image/png");
    this.thumbCache[photoId] = url;
    return url;
  }

  // =========================================================
  // ARCHITECTURAL RENDERING ENGINE FOR ALL 18 WORLD LANDMARKS
  // =========================================================
  drawLandmarkScene(ctx, id, x, y, w, h, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();

    switch (id) {
      // ---------------------------------------------------------
      // 1. VICTORIA HARBOUR & BANK OF CHINA TOWER (HONG KONG)
      // ---------------------------------------------------------
      case "victoria_harbour_hk": {
        this._sky(ctx, w, h, "#040817", "#14244b");
        this._stars(ctx, w, h * 0.45, 35, t);
        // Victoria Peak ridge behind Central
        ctx.fillStyle = "#091124";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.68);
        ctx.quadraticCurveTo(w * 0.35, h * 0.34, w * 0.68, h * 0.48);
        ctx.lineTo(w, h * 0.56);
        ctx.lineTo(w, h * 0.68);
        ctx.fill();

        const base = h * 0.68;
        // Background mid-rise towers with lit window grids
        this._litBuilding(ctx, w * 0.05, base - h * 0.24, w * 0.11, h * 0.24, "#0f172a", "#38bdf8");
        this._litBuilding(ctx, w * 0.18, base - h * 0.32, w * 0.11, h * 0.32, "#111827", "#fde047");
        this._litBuilding(ctx, w * 0.45, base - h * 0.36, w * 0.09, h * 0.36, "#0f172a", "#a855f7");
        this._litBuilding(ctx, w * 0.85, base - h * 0.28, w * 0.11, h * 0.28, "#111827", "#34d399");

        // TWO IFC (Left Tall Skyscraper)
        const ifcX = w * 0.30, ifcW = w * 0.11, ifcH = h * 0.52;
        this._litBuilding(ctx, ifcX, base - ifcH, ifcW, ifcH, "#1e293b", "#e0f2fe");
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.strokeRect(ifcX, base - ifcH, ifcW, ifcH);

        // BANK OF CHINA TOWER (Center-Right Iconic X-Braced Triangular Prism)
        const bocX = w * 0.56, bocW = w * 0.13, bocH = h * 0.55;
        const bocTop = base - bocH;
        ctx.fillStyle = "#0b192c";
        ctx.fillRect(bocX, bocTop, bocW, bocH);
        // Sloped diagonal prism steps
        ctx.fillStyle = "#162d4c";
        ctx.beginPath();
        ctx.moveTo(bocX, bocTop + bocH * 0.22);
        ctx.lineTo(bocX + bocW * 0.5, bocTop);
        ctx.lineTo(bocX + bocW, bocTop + bocH * 0.14);
        ctx.lineTo(bocX + bocW, base);
        ctx.lineTo(bocX, base);
        ctx.fill();
        // Glowing White X-Bracing Trusses
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2.2;
        ctx.strokeRect(bocX, bocTop + bocH * 0.14, bocW, bocH * 0.86);
        for (let tier = 0; tier < 4; tier++) {
          const ty1 = bocTop + bocH * (0.14 + tier * 0.215);
          const ty2 = ty1 + bocH * 0.215;
          ctx.beginPath();
          ctx.moveTo(bocX, ty1); ctx.lineTo(bocX + bocW, ty2);
          ctx.moveTo(bocX + bocW, ty1); ctx.lineTo(bocX, ty2);
          ctx.stroke();
        }
        // Twin antenna spires
        ctx.beginPath();
        ctx.moveTo(bocX + bocW * 0.38, bocTop + bocH * 0.05); ctx.lineTo(bocX + bocW * 0.38, bocTop - h * 0.08);
        ctx.moveTo(bocX + bocW * 0.62, bocTop + bocH * 0.05); ctx.lineTo(bocX + bocW * 0.62, bocTop - h * 0.08);
        ctx.stroke();

        // CENTRAL PLAZA (Triangular Spire Tower)
        const cpX = w * 0.72, cpW = w * 0.09, cpH = h * 0.48;
        this._litBuilding(ctx, cpX, base - cpH, cpW, cpH, "#1e1b4b", "#facc15");
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cpX + cpW * 0.5, base - cpH);
        ctx.lineTo(cpX + cpW * 0.5, base - cpH - h * 0.09);
        ctx.stroke();

        // Victoria Harbour Reflections
        this._waterReflection(ctx, w, h, 0.68, "#050d1f", ["#38bdf8", "#facc15", "#fb7185", "#34d399"], t);

        // Star Ferry gliding across harbor
        const ferryX = ((w * 0.2 + t * 18) % (w * 0.85));
        const ferryY = h * 0.79;
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(ferryX, ferryY, w * 0.11, h * 0.025);
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ferryX - 2, ferryY + h * 0.025, w * 0.11 + 4, h * 0.015);
        break;
      }

      // ---------------------------------------------------------
      // 2. BIG BEN & WESTMINSTER BRIDGE (LONDON, UK)
      // ---------------------------------------------------------
      case "big_ben_london": {
        this._sky(ctx, w, h, "#131c36", "#64748b");
        const riverY = h * 0.72;

        // Houses of Parliament Gothic Palace wing (Left)
        const palX = w * 0.06, palW = w * 0.54, palH = h * 0.24;
        ctx.fillStyle = "#78583a";
        ctx.fillRect(palX, riverY - palH, palW, palH);
        ctx.fillStyle = "#453222";
        ctx.fillRect(palX, riverY - palH - 6, palW, 6);
        // Gothic lancet windows & mini spires
        ctx.fillStyle = "#fde047";
        for (let wx = palX + 10; wx < palX + palW - 10; wx += 14) {
          ctx.fillRect(wx, riverY - palH + 14, 5, palH * 0.65);
        }
        for (let tx = palX + 12; tx < palX + palW; tx += w * 0.13) {
          ctx.fillStyle = "#5c4028";
          ctx.beginPath();
          ctx.moveTo(tx - 4, riverY - palH - 6);
          ctx.lineTo(tx, riverY - palH - 26);
          ctx.lineTo(tx + 4, riverY - palH - 6);
          ctx.fill();
        }

        // ELIZABETH TOWER (BIG BEN) on Right
        const bx = w * 0.62, bw = w * 0.15, bTop = h * 0.22;
        // Main shaft
        ctx.fillStyle = "#9a744f";
        ctx.fillRect(bx, bTop + h * 0.12, bw, riverY - (bTop + h * 0.12));
        // Vertical Gothic ribs
        ctx.strokeStyle = "#5c4028";
        ctx.lineWidth = 1.5;
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.moveTo(bx + (bw * r) / 4, bTop + h * 0.13);
          ctx.lineTo(bx + (bw * r) / 4, riverY);
          ctx.stroke();
        }
        // Clock section box
        const clockBoxY = bTop + h * 0.03;
        const clockBoxH = h * 0.11;
        ctx.fillStyle = "#b08962";
        ctx.fillRect(bx - 3, clockBoxY, bw + 6, clockBoxH);
        // Iconic Glowing Clock Face
        const cx = bx + bw * 0.5;
        const cy = clockBoxY + clockBoxH * 0.5;
        const cr = Math.min(bw, clockBoxH) * 0.38;
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Clock hands (10:10)
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.lineTo(cx - cr * 0.5, cy - cr * 0.35);
        ctx.moveTo(cx, cy); ctx.lineTo(cx + cr * 0.6, cy - cr * 0.45);
        ctx.stroke();

        // Steep Gothic Spire & Gold Finial
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(bx - 4, clockBoxY);
        ctx.lineTo(cx, h * 0.07);
        ctx.lineTo(bx + bw + 4, clockBoxY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.07);
        ctx.lineTo(cx, h * 0.03);
        ctx.stroke();

        // River Thames + Westminster Bridge Arches
        this._waterReflection(ctx, w, h, 0.72, "#0f172a", ["#fde047", "#ef4444"], t);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, riverY - 4, w, 12);
        // Red London Double-Decker Bus crossing bridge!
        const busX = ((t * 32) % (w + 60)) - 30;
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(busX, riverY - 16, 26, 12);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(busX + 3, riverY - 14, 20, 3);
        ctx.fillRect(busX + 3, riverY - 9, 20, 3);
        break;
      }

      // ---------------------------------------------------------
      // 3. EIFFEL TOWER & CHAMP DE MARS (PARIS, FRANCE)
      // ---------------------------------------------------------
      case "eiffel_paris": {
        this._sky(ctx, w, h, "#171430", "#d97706");
        this._stars(ctx, w, h * 0.4, 25, t);
        const groundY = h * 0.78;
        const cx = w * 0.5;

        // Rotating Summit Searchlight Beam
        ctx.save();
        ctx.translate(cx, h * 0.11);
        ctx.rotate(Math.sin(t * 0.9) * 0.55);
        const beam = ctx.createLinearGradient(0, 0, w * 0.45, 0);
        beam.addColorStop(0, "rgba(254, 240, 138, 0.42)");
        beam.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(w * 0.45, -28);
        ctx.lineTo(w * 0.45, 28);
        ctx.lineTo(0, 3);
        ctx.fill();
        ctx.restore();

        // Eiffel Tower Sweeping Silhouette + X-Lattice Trusses
        ctx.strokeStyle = "#fde68a";
        ctx.fillStyle = "#291d18";
        ctx.lineWidth = 2.2;

        // Left & Right parabolic legs
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.22, groundY);
        ctx.quadraticCurveTo(cx - w * 0.08, h * 0.46, cx - w * 0.025, h * 0.15);
        ctx.lineTo(cx + w * 0.025, h * 0.15);
        ctx.quadraticCurveTo(cx + w * 0.08, h * 0.46, cx + w * 0.22, groundY);
        ctx.stroke();

        // Inner leg curves + base arch
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.14, groundY);
        ctx.quadraticCurveTo(cx - w * 0.05, h * 0.48, cx - w * 0.015, h * 0.15);
        ctx.moveTo(cx + w * 0.14, groundY);
        ctx.quadraticCurveTo(cx + w * 0.05, h * 0.48, cx + w * 0.015, h * 0.15);
        ctx.stroke();

        // Base semicircular arch
        ctx.beginPath();
        ctx.arc(cx, groundY, w * 0.11, Math.PI, 0);
        ctx.stroke();

        // 1st, 2nd & Summit Decks
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(cx - w * 0.145, h * 0.61, w * 0.29, 6);
        ctx.fillRect(cx - w * 0.085, h * 0.45, w * 0.17, 5);
        ctx.fillRect(cx - w * 0.032, h * 0.15, w * 0.064, 5);
        // Spire
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.15);
        ctx.lineTo(cx, h * 0.08);
        ctx.stroke();

        // X-Bracing crossbars up the shaft
        for (let py = h * 0.18; py < h * 0.60; py += h * 0.06) {
          const halfW = w * (0.025 + ((py - h * 0.15) / (groundY - h * 0.15)) * 0.14);
          ctx.beginPath();
          ctx.moveTo(cx - halfW, py);
          ctx.lineTo(cx + halfW, py + h * 0.06);
          ctx.moveTo(cx + halfW, py);
          ctx.lineTo(cx - halfW, py + h * 0.06);
          ctx.stroke();
        }

        // Champ de Mars foreground promenade
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 4. STATUE OF LIBERTY & MANHATTAN (NEW YORK, USA)
      // ---------------------------------------------------------
      case "statue_liberty_nyc": {
        this._sky(ctx, w, h, "#0284c7", "#fde68a");
        const waterY = h * 0.78;

        // Distant Lower Manhattan Skyline & One World Trade Center
        this._litBuilding(ctx, w * 0.04, waterY - h * 0.24, w * 0.07, h * 0.24, "#334155", "#fef08a");
        this._litBuilding(ctx, w * 0.12, waterY - h * 0.38, w * 0.08, h * 0.38, "#1e293b", "#bae6fd");
        // One WTC Spire
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.16, waterY - h * 0.38);
        ctx.lineTo(w * 0.16, waterY - h * 0.49);
        ctx.stroke();
        this._litBuilding(ctx, w * 0.22, waterY - h * 0.26, w * 0.07, h * 0.26, "#475569", "#fef08a");

        // Liberty Island Granite Pedestal (Right-Center)
        const lx = w * 0.62;
        ctx.fillStyle = "#78716c";
        ctx.fillRect(lx - w * 0.13, waterY - h * 0.07, w * 0.26, h * 0.07);
        ctx.fillStyle = "#a8a29e";
        ctx.fillRect(lx - w * 0.08, waterY - h * 0.24, w * 0.16, h * 0.17);

        // Lady Liberty Verdigris Copper-Green Statue
        const statBase = waterY - h * 0.24;
        ctx.fillStyle = "#10b981";
        // Draped robe torso
        ctx.beginPath();
        ctx.moveTo(lx - w * 0.055, statBase);
        ctx.lineTo(lx - w * 0.035, statBase - h * 0.24);
        ctx.lineTo(lx + w * 0.035, statBase - h * 0.24);
        ctx.lineTo(lx + w * 0.055, statBase);
        ctx.closePath();
        ctx.fill();
        // Head & 7-ray Crown
        const headY = statBase - h * 0.27;
        ctx.beginPath();
        ctx.arc(lx, headY, w * 0.024, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 1.6;
        for (let a = -2.4; a <= -0.7; a += 0.34) {
          ctx.beginPath();
          ctx.moveTo(lx + Math.cos(a) * w * 0.022, headY + Math.sin(a) * w * 0.022);
          ctx.lineTo(lx + Math.cos(a) * w * 0.045, headY + Math.sin(a) * w * 0.045);
          ctx.stroke();
        }
        // Raised right arm + Blazing Golden Torch
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lx + w * 0.025, statBase - h * 0.22);
        ctx.lineTo(lx + w * 0.065, statBase - h * 0.36);
        ctx.stroke();
        // Torch flame glow
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(lx + w * 0.065, statBase - h * 0.38, 7, 0, Math.PI * 2);
        ctx.fill();

        this._waterReflection(ctx, w, h, 0.78, "#0369a1", ["#bae6fd", "#facc15"], t);
        break;
      }

      // ---------------------------------------------------------
      // 5. THE COLOSSEUM AT GOLDEN HOUR (ROME, ITALY)
      // ---------------------------------------------------------
      case "colosseum_rome": {
        this._sky(ctx, w, h, "#1e1b4b", "#f97316");
        const groundY = h * 0.76;
        ctx.fillStyle = "#292524";
        ctx.fillRect(0, groundY, w, h - groundY);

        // Travertine Amphitheater Silhouette with Iconic Stepped Right Rim
        const leftX = w * 0.14, rightX = w * 0.86, topY = h * 0.34;
        ctx.fillStyle = "#d6b88d";
        ctx.beginPath();
        ctx.moveTo(leftX, groundY);
        ctx.lineTo(leftX, topY);
        ctx.lineTo(w * 0.56, topY);
        ctx.lineTo(w * 0.62, topY + h * 0.11);
        ctx.lineTo(rightX, topY + h * 0.11);
        ctx.lineTo(rightX, groundY);
        ctx.closePath();
        ctx.fill();

        // 3 Tiers of Roman Arches with Warm Interior Uplighting
        for (let row = 0; row < 3; row++) {
          const ay = topY + h * (0.05 + row * 0.13);
          const maxColX = row === 0 ? w * 0.54 : rightX - 18;
          for (let ax = leftX + 14; ax < maxColX; ax += 22) {
            ctx.fillStyle = "#451a03";
            ctx.beginPath();
            ctx.arc(ax + 6, ay + 8, 6, Math.PI, 0);
            ctx.rect(ax, ay + 8, 12, h * 0.075);
            ctx.fill();
            // Warm amber inner glow
            ctx.fillStyle = "rgba(251, 191, 36, 0.55)";
            ctx.fillRect(ax + 2, ay + 9, 8, h * 0.065);
          }
        }
        break;
      }

      // ---------------------------------------------------------
      // 6. SYDNEY OPERA HOUSE & HARBOUR BRIDGE (AUSTRALIA)
      // ---------------------------------------------------------
      case "sydney_opera_harbour": {
        this._sky(ctx, w, h, "#090d24", "#1d4ed8");
        this._stars(ctx, w, h * 0.45, 30, t);
        const waterY = h * 0.70;

        // Sydney Harbour Bridge Steel Arch in Background Left
        const bStart = w * 0.04, bEnd = w * 0.62;
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc((bStart + bEnd) * 0.5, waterY, (bEnd - bStart) * 0.5, Math.PI, 0);
        ctx.stroke();
        // Bridge deck + vertical hangers
        ctx.fillStyle = "#475569";
        ctx.fillRect(bStart, waterY - h * 0.12, bEnd - bStart, 5);
        ctx.lineWidth = 1.2;
        for (let hx = bStart + 16; hx < bEnd - 16; hx += 14) {
          const dx = hx - (bStart + bEnd) * 0.5;
          const rad = (bEnd - bStart) * 0.5;
          const archY = waterY - Math.sqrt(Math.max(0, rad * rad - dx * dx));
          ctx.beginPath();
          ctx.moveTo(hx, archY);
          ctx.lineTo(hx, waterY - h * 0.12);
          ctx.stroke();
        }

        // Sydney Opera House White Overlapping Sails (Foreground Right)
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(w * 0.36, waterY - h * 0.05, w * 0.58, h * 0.05);

        const sails = [
          { x: 0.42, w: 0.14, h: 0.22 },
          { x: 0.50, w: 0.16, h: 0.28 },
          { x: 0.59, w: 0.14, h: 0.20 },
          { x: 0.72, w: 0.13, h: 0.21 },
          { x: 0.80, w: 0.12, h: 0.16 }
        ];
        sails.forEach((s) => {
          const sx = w * s.x, sw = w * s.w, sh = h * s.h, sy = waterY - h * 0.05;
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + sw * 0.25, sy - sh * 0.85, sx + sw, sy - sh);
          ctx.quadraticCurveTo(sx + sw * 0.88, sy - sh * 0.3, sx + sw * 0.72, sy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        this._waterReflection(ctx, w, h, 0.70, "#0c1e3e", ["#f8fafc", "#38bdf8", "#fde047"], t);
        break;
      }

      // ---------------------------------------------------------
      // 7. GOLDEN GATE BRIDGE IN FOG (SAN FRANCISCO, USA)
      // ---------------------------------------------------------
      case "golden_gate_sf": {
        this._sky(ctx, w, h, "#1e1b4b", "#fb7185");
        const waterY = h * 0.78;
        const deckY = h * 0.62;
        const t1X = w * 0.28, t2X = w * 0.74, towerTop = h * 0.18;

        // International Orange Main Suspension Cables
        ctx.strokeStyle = "#ea580c";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, deckY);
        ctx.quadraticCurveTo(t1X * 0.5, deckY - h * 0.06, t1X, towerTop);
        ctx.quadraticCurveTo((t1X + t2X) * 0.5, deckY - h * 0.04, t2X, towerTop);
        ctx.quadraticCurveTo((t2X + w) * 0.5, deckY - h * 0.06, w, deckY);
        ctx.stroke();

        // Vertical Suspender Ropes
        ctx.lineWidth = 1;
        for (let sx = w * 0.06; sx < w * 0.94; sx += 12) {
          ctx.beginPath();
          ctx.moveTo(sx, deckY);
          ctx.lineTo(sx, deckY - h * 0.15);
          ctx.stroke();
        }

        // Two Art Deco Towers
        [t1X, t2X].forEach((tx) => {
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(tx - 8, towerTop, 16, waterY - towerTop);
          ctx.fillStyle = "#ea580c";
          for (let bar = 0; bar < 4; bar++) {
            ctx.fillRect(tx - 10, towerTop + bar * (h * 0.1), 20, 5);
          }
        });

        // Bridge Roadway Deck + Headlight Streaks
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(0, deckY, w, 7);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(w * 0.1, deckY + 1, w * 0.8, 2);

        this._waterReflection(ctx, w, h, 0.78, "#0f172a", ["#ea580c", "#fda4af"], t);

        // Drifting Coastal Fog Banks
        for (let f = 0; f < 5; f++) {
          const fx = ((w * f * 0.25 + t * 14) % (w + 120)) - 60;
          ctx.fillStyle = "rgba(241, 245, 249, 0.28)";
          ctx.beginPath();
          ctx.ellipse(fx, h * (0.56 + (f % 2) * 0.1), w * 0.24, h * 0.07, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      // ---------------------------------------------------------
      // 8. BRANDENBURG GATE BLUE HOUR (BERLIN, GERMANY)
      // ---------------------------------------------------------
      case "brandenburg_berlin": {
        this._sky(ctx, w, h, "#090d26", "#1d4ed8");
        const groundY = h * 0.78;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, groundY, w, h - groundY);

        const gx = w * 0.18, gw = w * 0.64, topY = h * 0.36;
        // Entablature roof beam
        ctx.fillStyle = "#d6b88d";
        ctx.fillRect(gx - 8, topY, gw + 16, h * 0.09);
        ctx.fillStyle = "#b89668";
        ctx.fillRect(gx + gw * 0.26, topY - h * 0.05, gw * 0.48, h * 0.05);

        // 6 Neoclassical Doric Columns with Warm Uplighting
        for (let c = 0; c < 6; c++) {
          const colX = gx + (c * (gw - 16)) / 5;
          ctx.fillStyle = "#e7cfa8";
          ctx.fillRect(colX, topY + h * 0.09, 16, groundY - (topY + h * 0.09));
          // Amber uplight cone
          const glow = ctx.createLinearGradient(0, groundY, 0, topY + h * 0.09);
          glow.addColorStop(0, "rgba(251, 191, 36, 0.5)");
          glow.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(colX - 3, topY + h * 0.09, 22, groundY - (topY + h * 0.09));
        }

        // Bronze Quadriga Chariot Silhouette on Top
        const qx = w * 0.5, qy = topY - h * 0.05;
        ctx.fillStyle = "#10b981";
        ctx.fillRect(qx - w * 0.09, qy - h * 0.05, w * 0.18, h * 0.05);
        ctx.beginPath();
        ctx.arc(qx, qy - h * 0.08, 7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      // ---------------------------------------------------------
      // 9. TAJ MAHAL & REFLECTING POOL (AGRA, INDIA)
      // ---------------------------------------------------------
      case "taj_mahal_agra": {
        this._sky(ctx, w, h, "#fbcfe8", "#fde68a");
        const plinthY = h * 0.62;
        const cx = w * 0.5;

        // Marble Plinth
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(w * 0.16, plinthY, w * 0.68, h * 0.06);

        // Main Ivory Marble Mausoleum + Central Pishtaq Arch
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - w * 0.18, plinthY - h * 0.22, w * 0.36, h * 0.22);
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.arc(cx, plinthY - h * 0.09, w * 0.065, Math.PI, 0);
        ctx.rect(cx - w * 0.065, plinthY - h * 0.09, w * 0.13, h * 0.09);
        ctx.fill();

        // Iconic Bulbous Onion Dome + Gold Finial
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.1, plinthY - h * 0.22);
        ctx.bezierCurveTo(cx - w * 0.14, plinthY - h * 0.34, cx - w * 0.04, plinthY - h * 0.42, cx, plinthY - h * 0.46);
        ctx.bezierCurveTo(cx + w * 0.04, plinthY - h * 0.42, cx + w * 0.14, plinthY - h * 0.34, cx + w * 0.1, plinthY - h * 0.22);
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, plinthY - h * 0.46);
        ctx.lineTo(cx, plinthY - h * 0.52);
        ctx.stroke();

        // 4 Flanking White Minarets
        [0.19, 0.28, 0.72, 0.81].forEach((mx) => {
          ctx.fillStyle = "#f1f5f9";
          ctx.fillRect(w * mx - 4, plinthY - h * 0.32, 8, h * 0.32);
          ctx.beginPath();
          ctx.arc(w * mx, plinthY - h * 0.33, 5, 0, Math.PI * 2);
          ctx.fill();
        });

        // Charbagh Gardens + Center Reflecting Pool
        ctx.fillStyle = "#15803d";
        ctx.fillRect(0, plinthY + h * 0.06, w, h);
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.07, plinthY + h * 0.06);
        ctx.lineTo(cx + w * 0.07, plinthY + h * 0.06);
        ctx.lineTo(cx + w * 0.14, h);
        ctx.lineTo(cx - w * 0.14, h);
        ctx.fill();
        break;
      }

      // ---------------------------------------------------------
      // 10. TOKYO SKYTREE & SUMIDA RIVER (TOKYO, JAPAN)
      // ---------------------------------------------------------
      case "tokyo_skytree_sumida": {
        this._sky(ctx, w, h, "#060818", "#1e1b4b");
        this._stars(ctx, w, h * 0.5, 35, t);
        const waterY = h * 0.74;
        const sx = w * 0.44;

        // Tokyo Skytree Tripod Lattice Mast
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.11, waterY);
        ctx.quadraticCurveTo(sx - w * 0.03, h * 0.42, sx - w * 0.012, h * 0.16);
        ctx.moveTo(sx + w * 0.11, waterY);
        ctx.quadraticCurveTo(sx + w * 0.03, h * 0.42, sx + w * 0.012, h * 0.16);
        ctx.stroke();
        // Gain tower spire
        ctx.strokeStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(sx, h * 0.16);
        ctx.lineTo(sx, h * 0.05);
        ctx.stroke();

        // Tembo Deck (350m) & Tembo Galleria (450m) Glowing Rings
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(sx - w * 0.055, h * 0.40, w * 0.11, 8);
        ctx.fillStyle = "#e879f9";
        ctx.fillRect(sx - w * 0.035, h * 0.27, w * 0.07, 6);

        // Asahi Beer Hall & Golden Flame on Right
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(w * 0.68, waterY - h * 0.16, w * 0.16, h * 0.16);
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.ellipse(w * 0.76, waterY - h * 0.20, w * 0.09, h * 0.035, -0.2, 0, Math.PI * 2);
        ctx.fill();

        this._waterReflection(ctx, w, h, 0.74, "#090d24", ["#c084fc", "#38bdf8", "#facc15"], t);
        break;
      }

      // ---------------------------------------------------------
      // 11. SPACE NEEDLE & MT. RAINIER (SEATTLE, USA)
      // ---------------------------------------------------------
      case "space_needle_seattle": {
        this._sky(ctx, w, h, "#1e1b4b", "#f472b6");
        // Snow-capped Mt. Rainier in background
        ctx.fillStyle = "#312e81";
        ctx.beginPath();
        ctx.moveTo(w * 0.25, h * 0.78);
        ctx.lineTo(w * 0.66, h * 0.44);
        ctx.lineTo(w * 0.76, h * 0.45);
        ctx.lineTo(w, h * 0.78);
        ctx.fill();
        ctx.fillStyle = "#fce7f3";
        ctx.beginPath();
        ctx.moveTo(w * 0.66, h * 0.44);
        ctx.lineTo(w * 0.76, h * 0.45);
        ctx.lineTo(w * 0.83, h * 0.56);
        ctx.lineTo(w * 0.58, h * 0.56);
        ctx.fill();

        // Space Needle Hourglass Steel Legs + Flying Saucer Halo
        const nx = w * 0.34, groundY = h * 0.84, saucerY = h * 0.28;
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nx - w * 0.08, groundY);
        ctx.quadraticCurveTo(nx - w * 0.015, h * 0.52, nx - w * 0.04, saucerY);
        ctx.moveTo(nx + w * 0.08, groundY);
        ctx.quadraticCurveTo(nx + w * 0.015, h * 0.52, nx + w * 0.04, saucerY);
        ctx.stroke();

        // Saucer observation deck
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.ellipse(nx, saucerY, w * 0.13, h * 0.032, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(nx - w * 0.09, saucerY - 4, w * 0.18, 4);
        // Crimson Needle Spire
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nx, saucerY - h * 0.03);
        ctx.lineTo(nx, h * 0.10);
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 12. MARINA BAY SANDS & SKYPARK (SINGAPORE)
      // ---------------------------------------------------------
      case "marina_bay_singapore": {
        this._sky(ctx, w, h, "#080c24", "#1e3a8a");
        const waterY = h * 0.72;

        // 3 Sloped Glass Hotel Towers
        [0.36, 0.52, 0.68].forEach((tx) => {
          this._litBuilding(ctx, w * tx, waterY - h * 0.44, w * 0.10, h * 0.44, "#1e293b", "#7dd3fc");
        });

        // Iconic Cantilevered SkyPark Boat Deck on Top!
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(w * 0.24, waterY - h * 0.45);
        ctx.lineTo(w * 0.80, waterY - h * 0.45);
        ctx.lineTo(w * 0.78, waterY - h * 0.42);
        ctx.lineTo(w * 0.28, waterY - h * 0.42);
        ctx.closePath();
        ctx.fill();

        // Lotus-petal ArtScience Museum on Lower Left
        ctx.fillStyle = "#f1f5f9";
        for (let p = -2; p <= 2; p++) {
          ctx.beginPath();
          ctx.ellipse(w * 0.18 + p * 7, waterY - h * 0.06, 5, h * 0.07, p * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }

        this._waterReflection(ctx, w, h, 0.72, "#061229", ["#7dd3fc", "#f8fafc", "#a855f7"], t);
        break;
      }

      // ---------------------------------------------------------
      // 13. ST. BASIL'S CATHEDRAL AT NIGHT (MOSCOW, RUSSIA)
      // ---------------------------------------------------------
      case "st_basils_moscow": {
        this._sky(ctx, w, h, "#050714", "#1e1b4b");
        this._stars(ctx, w, h * 0.45, 30, t);
        const groundY = h * 0.78;
        const cx = w * 0.5;

        // Red-brick cathedral base & central tented spire
        ctx.fillStyle = "#b91c1c";
        ctx.fillRect(w * 0.22, groundY - h * 0.22, w * 0.56, h * 0.22);
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.07, groundY - h * 0.22);
        ctx.lineTo(cx, h * 0.12);
        ctx.lineTo(cx + w * 0.07, groundY - h * 0.22);
        ctx.fill();
        // Gold top cupola
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(cx, h * 0.11, 7, 0, Math.PI * 2);
        ctx.fill();

        // Colorful Swirling Onion Domes!
        const domes = [
          { x: 0.27, y: 0.48, r: 0.06, c1: "#ef4444", c2: "#ffffff" },
          { x: 0.38, y: 0.40, r: 0.075, c1: "#10b981", c2: "#facc15" },
          { x: 0.62, y: 0.40, r: 0.075, c1: "#3b82f6", c2: "#facc15" },
          { x: 0.73, y: 0.48, r: 0.06, c1: "#a855f7", c2: "#ffffff" }
        ];
        domes.forEach((d) => {
          const dx = w * d.x, dy = h * d.y, dr = w * d.r;
          ctx.fillStyle = d.c1;
          ctx.beginPath();
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = d.c2;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(dx, dy, dr * 0.62, 0, Math.PI * 2);
          ctx.stroke();
        });

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 14. PETRONAS TWIN TOWERS (KUALA LUMPUR, MALAYSIA)
      // ---------------------------------------------------------
      case "petronas_kl": {
        this._sky(ctx, w, h, "#05091a", "#172554");
        this._stars(ctx, w, h * 0.45, 30, t);
        const groundY = h * 0.80;

        // Twin 88-Story Stepped Steel Towers
        [0.34, 0.56].forEach((tx) => {
          const tw = w * 0.10;
          this._litBuilding(ctx, w * tx, groundY - h * 0.52, tw, h * 0.52, "#334155", "#e0f2fe");
          this._litBuilding(ctx, w * tx + tw * 0.16, groundY - h * 0.62, tw * 0.68, h * 0.10, "#475569", "#ffffff");
          // Tall pinnacle spire
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(w * tx + tw * 0.5, groundY - h * 0.62);
          ctx.lineTo(w * tx + tw * 0.5, groundY - h * 0.72);
          ctx.stroke();
        });

        // Illuminated Double-Decker Skybridge at Mid-Height!
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(w * 0.44, groundY - h * 0.34, w * 0.12, 8);

        ctx.fillStyle = "#090d1f";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 15. BURJ KHALIFA & DUBAI FOUNTAIN (DUBAI, UAE)
      // ---------------------------------------------------------
      case "burj_khalifa_dubai": {
        this._sky(ctx, w, h, "#030614", "#1e1b4b");
        this._stars(ctx, w, h * 0.55, 45, t);
        const groundY = h * 0.78;
        const cx = w * 0.5;

        // Flanking Downtown Dubai Towers
        this._litBuilding(ctx, w * 0.22, groundY - h * 0.26, w * 0.09, h * 0.26, "#1e293b", "#fde047");
        this._litBuilding(ctx, w * 0.69, groundY - h * 0.28, w * 0.09, h * 0.28, "#1e293b", "#38bdf8");

        // Burj Khalifa Stepped Y-Shaped Megatower (828m)
        const tiers = [
          { w: 0.15, h: 0.22 },
          { w: 0.11, h: 0.36 },
          { w: 0.075, h: 0.50 },
          { w: 0.045, h: 0.62 },
          { w: 0.02, h: 0.70 }
        ];
        tiers.forEach((tier) => {
          const tw = w * tier.w, th = h * tier.h;
          ctx.fillStyle = "#334155";
          ctx.fillRect(cx - tw * 0.5, groundY - th, tw, th);
          // Sparkling LED vertical strips
          ctx.fillStyle = "#7dd3fc";
          ctx.fillRect(cx - tw * 0.25, groundY - th + 4, 2, th - 4);
          ctx.fillRect(cx + tw * 0.25, groundY - th + 4, 2, th - 4);
        });
        // Needle Spire
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, groundY - h * 0.70);
        ctx.lineTo(cx, h * 0.03);
        ctx.stroke();

        // Illuminated Dubai Fountain Water Arcs
        this._waterReflection(ctx, w, h, 0.78, "#071329", ["#7dd3fc", "#fef08a"], t);
        ctx.strokeStyle = "rgba(224, 242, 254, 0.8)";
        ctx.lineWidth = 2;
        for (let f = -3; f <= 3; f++) {
          const fh = h * (0.07 + Math.abs(Math.sin(t * 3 + f)) * 0.06);
          ctx.beginPath();
          ctx.moveTo(cx + f * 24, groundY);
          ctx.lineTo(cx + f * 24, groundY - fh);
          ctx.stroke();
        }
        break;
      }

      // ---------------------------------------------------------
      // 16. LA SAGRADA FAMILIA DUSK (BARCELONA, SPAIN)
      // ---------------------------------------------------------
      case "sagrada_familia_barcelona": {
        this._sky(ctx, w, h, "#2e1065", "#f59e0b");
        const groundY = h * 0.80;
        const cx = w * 0.5;

        // Stone Nave & Facade
        ctx.fillStyle = "#b48a5a";
        ctx.fillRect(w * 0.24, groundY - h * 0.26, w * 0.52, h * 0.26);

        // 8 Soaring Organic Stone Bell Towers with Golden Finials
        const spires = [0.27, 0.34, 0.41, 0.47, 0.53, 0.59, 0.66, 0.73];
        spires.forEach((sx, idx) => {
          const isInner = idx >= 2 && idx <= 5;
          const spH = h * (isInner ? 0.62 : 0.48);
          ctx.fillStyle = isInner ? "#c99e6b" : "#9c7244";
          ctx.beginPath();
          ctx.moveTo(w * sx - 9, groundY);
          ctx.lineTo(w * sx - 3, groundY - spH);
          ctx.lineTo(w * sx + 3, groundY - spH);
          ctx.lineTo(w * sx + 9, groundY);
          ctx.fill();
          // Gold finial cross
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(w * sx, groundY - spH - 4, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        // Glowing Kaleidoscopic Stained-Glass Rose Windows
        ctx.fillStyle = "#ec4899";
        ctx.beginPath();
        ctx.arc(cx, groundY - h * 0.14, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(cx, groundY - h * 0.14, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#1c1917";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 17. 1988 TOKYO TOWER & COMET NIGHT (TOKYO, JAPAN)
      // ---------------------------------------------------------
      case "shibuya_neo_1988": {
        this._sky(ctx, w, h, "#050314", "#2e1065");
        this._stars(ctx, w, h * 0.55, 45, t);
        const groundY = h * 0.78;

        // Blazing Emerald-and-Gold Comet
        const cGrad = ctx.createLinearGradient(w * 0.16, h * 0.24, w * 0.86, h * 0.08);
        cGrad.addColorStop(0, "#39ff88");
        cGrad.addColorStop(1, "rgba(57, 255, 136, 0)");
        ctx.strokeStyle = cGrad;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(w * 0.18, h * 0.23);
        ctx.lineTo(w * 0.86, h * 0.08);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(w * 0.18, h * 0.23, 6, 0, Math.PI * 2);
        ctx.fill();

        // Shinjuku Skyscrapers
        this._litBuilding(ctx, w * 0.08, groundY - h * 0.34, w * 0.12, h * 0.34, "#111827", "#38bdf8");
        this._litBuilding(ctx, w * 0.76, groundY - h * 0.38, w * 0.14, h * 0.38, "#111827", "#f472b6");

        // International Orange Tokyo Tower
        const tx = w * 0.5;
        ctx.strokeStyle = "#ff5500";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx - w * 0.15, groundY);
        ctx.lineTo(tx - w * 0.03, h * 0.34);
        ctx.lineTo(tx, h * 0.12);
        ctx.lineTo(tx + w * 0.03, h * 0.34);
        ctx.lineTo(tx + w * 0.15, groundY);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(tx - w * 0.06, h * 0.46, w * 0.12, 8);
        ctx.fillRect(tx - w * 0.035, h * 0.28, w * 0.07, 6);

        ctx.fillStyle = "#090d1f";
        ctx.fillRect(0, groundY, w, h - groundY);
        break;
      }

      // ---------------------------------------------------------
      // 18. GREAT PYRAMIDS OF GIZA & MILKY WAY (EGYPT)
      // ---------------------------------------------------------
      case "giza_pyramids_milkyway":
      default: {
        this._sky(ctx, w, h, "#020617", "#1e1b4b");
        // Diagonal Milky Way Galactic Core Glow
        ctx.save();
        ctx.translate(w * 0.5, h * 0.32);
        ctx.rotate(-0.42);
        const mw = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.55);
        mw.addColorStop(0, "rgba(253, 224, 71, 0.35)");
        mw.addColorStop(0.45, "rgba(168, 85, 247, 0.25)");
        mw.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = mw;
        ctx.fillRect(-w * 0.6, -h * 0.18, w * 1.2, h * 0.36);
        ctx.restore();
        this._stars(ctx, w, h * 0.65, 70, t);

        const sandY = h * 0.72;
        // 3D Faceted Limestone Pyramids (Khufu, Khafre, Menkaure)
        this._drawPyramid(ctx, w * 0.34, sandY, w * 0.42, h * 0.38);
        this._drawPyramid(ctx, w * 0.64, sandY + 4, w * 0.32, h * 0.29);
        this._drawPyramid(ctx, w * 0.84, sandY + 8, w * 0.18, h * 0.16);

        // Desert Sand Dunes
        ctx.fillStyle = "#78350f";
        ctx.fillRect(0, sandY, w, h - sandY);

        // Great Sphinx Silhouette on Foreground Right
        const sx = w * 0.72, sy = sandY + h * 0.14;
        ctx.fillStyle = "#451a03";
        ctx.fillRect(sx - w * 0.10, sy - h * 0.05, w * 0.18, h * 0.05);
        ctx.beginPath();
        ctx.arc(sx - w * 0.08, sy - h * 0.08, 10, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  // =========================================================
  // ARCHITECTURAL HELPER PRIMITIVES
  // =========================================================
  _sky(ctx, w, h, topCol, botCol) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, topCol);
    g.addColorStop(1, botCol);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  _stars(ctx, w, maxH, count, t) {
    for (let i = 0; i < count; i++) {
      const sx = (i * 97) % w;
      const sy = (i * 53) % maxH;
      const twinkle = 0.45 + 0.55 * Math.sin(t * 2.5 + i);
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle})`;
      ctx.fillRect(sx, sy, (i % 2) + 1.2, (i % 2) + 1.2);
    }
  }

  _litBuilding(ctx, x, y, w, h, bodyCol, winCol) {
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = winCol;
    const cols = Math.max(2, Math.floor(w / 8));
    const rows = Math.max(3, Math.floor(h / 10));
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * 7 + c * 3) % 3 !== 0) {
          ctx.globalAlpha = 0.75;
          ctx.fillRect(x + 3 + c * ((w - 4) / cols), y + r * (h / rows), 3, 4);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  _waterReflection(ctx, w, h, topRatio, waterCol, rippleCols, t) {
    const wy = h * topRatio;
    ctx.fillStyle = waterCol;
    ctx.fillRect(0, wy, w, h - wy);
    for (let i = 0; i < 20; i++) {
      const ry = wy + ((i / 20) * (h - wy));
      const rx = w * (0.12 + ((i * 0.19) % 0.76)) + Math.sin(t * 2.2 + i) * 10;
      ctx.fillStyle = rippleCols[i % rippleCols.length];
      ctx.globalAlpha = 0.45;
      ctx.fillRect(rx, ry, w * (0.08 + (i % 4) * 0.03), 2.5);
    }
    ctx.globalAlpha = 1;
  }

  _drawPyramid(ctx, cx, baseY, width, height) {
    // Sun/Moonlit Left Facet
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.5, baseY);
    ctx.lineTo(cx, baseY - height);
    ctx.lineTo(cx + width * 0.12, baseY);
    ctx.closePath();
    ctx.fill();

    // Shadowed Right Facet
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.moveTo(cx + width * 0.12, baseY);
    ctx.lineTo(cx, baseY - height);
    ctx.lineTo(cx + width * 0.5, baseY);
    ctx.closePath();
    ctx.fill();
  }
}