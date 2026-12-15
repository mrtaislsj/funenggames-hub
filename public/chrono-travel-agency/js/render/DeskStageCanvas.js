// DeskStageCanvas.js - Interactive 32-Bit Temporal Service Counter, Sliding Portraits, Boarding Pass & Brass Stamp
// Strictly Pure Canvas 2D - Zero vector markup, Zero pictographs

import { drawBrassStampTool, drawTravelerPortrait } from "./ChronoSpriteAtlas.js";

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class DeskStageCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }

    this.client = null;
    this.patienceSec = 20;
    this.maxPatienceSec = 20;
    this.urgency = "calm";
    this.tipCombo = 0;
    this.comboMultiplier = 1;
    this.dailyTips = 0;
    this.reducedMotion = false;

    // Animations
    this.slideStartSec = 0;
    this.slideDuration = 0.52;
    this.currentTimeSec = 0;

    this.stampState = null; // { status: 'CLEARED'|'PARADOX'|'EXPIRED', startSec, tipEarned, filledAnswer }
    this.flyingCoins = [];
  }

  setClient(client, timeSec = 0) {
    this.client = client;
    this.slideStartSec = timeSec;
    this.stampState = null;
  }

  updateTelemetry({ patienceSec, maxPatienceSec, urgency, tipCombo, comboMultiplier, dailyTips, reducedMotion }) {
    if (typeof patienceSec === "number") this.patienceSec = patienceSec;
    if (typeof maxPatienceSec === "number") this.maxPatienceSec = maxPatienceSec;
    if (urgency) this.urgency = urgency;
    if (typeof tipCombo === "number") this.tipCombo = tipCombo;
    if (typeof comboMultiplier === "number") this.comboMultiplier = comboMultiplier;
    if (typeof dailyTips === "number") this.dailyTips = dailyTips;
    if (typeof reducedMotion === "boolean") this.reducedMotion = reducedMotion;
  }

  triggerStamp({ status, tipEarned = 0, filledAnswer = "" }, timeSec = 0) {
    this.stampState = {
      status,
      tipEarned,
      filledAnswer,
      startSec: timeSec
    };

    if (status === "CLEARED" && !this.reducedMotion) {
      const coinCount = Math.min(8, Math.max(3, Math.ceil(tipEarned / 25)));
      for (let i = 0; i < coinCount; i++) {
        this.flyingCoins.push({
          startSec: timeSec + 0.14 + i * 0.05,
          dur: 0.55,
          fromX: 470 + (Math.random() - 0.5) * 40,
          fromY: 195 + (Math.random() - 0.5) * 20,
          arcH: 45 + Math.random() * 35,
          toX: 706,
          toY: 168
        });
      }
    }
  }

  render(timeSec) {
    if (!this.ctx) return;
    this.currentTimeSec = timeSec;
    const ctx = this.ctx;
    const W = 780;
    const H = 380;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    this._drawTerminalBackdrop(ctx, W, H, timeSec);
    this._drawClientWindowAndPortrait(ctx, timeSec);
    this._drawPatienceChronometer(ctx, timeSec);
    this._drawCounterSurface(ctx, W, H);
    this._drawBoardingPassAndStamp(ctx, timeSec);
    this._drawPneumaticTipJar(ctx, timeSec);
    this._drawFlyingCoins(ctx, timeSec);
  }

  _drawTerminalBackdrop(ctx, W, H, timeSec) {
    // Rich grand station interior wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
    wallGrad.addColorStop(0, "#0c1428");
    wallGrad.addColorStop(0.7, "#14203d");
    wallGrad.addColorStop(1, "#0b1120");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // Art Deco Vertical Brass Moulding Ribs
    ctx.fillStyle = "rgba(244, 197, 83, 0.12)";
    for (let x = 28; x < W; x += 92) {
      ctx.fillRect(x, 0, 3, 285);
      ctx.fillRect(x + 6, 0, 1, 285);
    }

    // Split-Flap Mechanical Departure Header Board (Top Center-Right)
    const boardX = 292;
    const boardY = 14;
    const boardW = 368;
    const boardH = 44;
    ctx.fillStyle = "#080c17";
    ctx.fillRect(boardX, boardY, boardW, boardH);
    ctx.strokeStyle = "#c79434";
    ctx.lineWidth = 2;
    ctx.strokeRect(boardX + 1, boardY + 1, boardW - 2, boardH - 2);

    // Flap divider line
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    ctx.fillRect(boardX + 4, boardY + 22, boardW - 8, 1);

    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.fillStyle = "#ffe17d";
    const flight = this.client ? this.client.flightCode : "CHR-000";
    const era = this.client ? this.client.eraDestination : "AWAITING TRAVELER";
    ctx.fillText(`GATE: ${flight} // ${era}`, boardX + 12, boardY + 18);

    ctx.font = "bold 11px 'Courier New', monospace";
    if (this.stampState?.status === "CLEARED") {
      ctx.fillStyle = "#2ee59d";
      ctx.fillText("STATUS: TIMELINE VERIFIED -- CLEARED TO BOARD", boardX + 12, boardY + 36);
    } else if (this.stampState?.status === "PARADOX") {
      ctx.fillStyle = "#ff5c7c";
      ctx.fillText("STATUS: PARADOX DETECTED -- ITINERARY HOLD", boardX + 12, boardY + 36);
    } else if (this.stampState?.status === "EXPIRED") {
      ctx.fillStyle = "#ff9f2e";
      ctx.fillText("STATUS: CLIENT PATIENCE EXPIRED -- GATE HOLD", boardX + 12, boardY + 36);
    } else {
      ctx.fillStyle = "#3de8ff";
      ctx.fillText("STATUS: PROOFREAD ITINERARY RULE TO STAMP PASS", boardX + 12, boardY + 36);
    }
  }

  _drawClientWindowAndPortrait(ctx, timeSec) {
    // Left Temporal Arrival Gate Arch (x: 24..266, y: 54..286)
    const gx = 24;
    const gy = 54;
    const gw = 242;
    const gh = 232;

    // Brass Deco Gate Frame
    ctx.fillStyle = "#7a5313";
    ctx.fillRect(gx - 4, gy - 4, gw + 8, gh + 8);
    ctx.fillStyle = "#f4c553";
    ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
    ctx.fillStyle = "#081122";
    ctx.fillRect(gx + 2, gy + 2, gw - 4, gh - 4);

    // Glowing Temporal Portal Vortex inside the arch
    const portalPulse = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(timeSec * 3.2);
    const portalGrad = ctx.createRadialGradient(
      gx + gw / 2,
      gy + gh * 0.52,
      12,
      gx + gw / 2,
      gy + gh * 0.52,
      115
    );
    if (this.stampState?.status === "PARADOX") {
      portalGrad.addColorStop(0, "rgba(255, 77, 109, 0.34)");
      portalGrad.addColorStop(1, "rgba(18, 10, 26, 0.95)");
    } else {
      portalGrad.addColorStop(0, `rgba(61, 232, 255, ${(0.22 + portalPulse * 0.12).toFixed(2)})`);
      portalGrad.addColorStop(0.6, "rgba(24, 62, 110, 0.45)");
      portalGrad.addColorStop(1, "rgba(8, 15, 32, 0.96)");
    }
    ctx.fillStyle = portalGrad;
    ctx.fillRect(gx + 4, gy + 4, gw - 8, gh - 8);

    // Horizontal pixel portal scanlines
    ctx.fillStyle = "rgba(61, 232, 255, 0.08)";
    for (let sy = gy + 8; sy < gy + gh - 8; sy += 6) {
      ctx.fillRect(gx + 6, sy, gw - 12, 2);
    }

    // Clip to gate window so portrait slides cleanly onto counter
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx + 4, gy + 4, gw - 8, gh - 8);
    ctx.clip();

    if (this.client) {
      const elapsed = Math.max(0, timeSec - this.slideStartSec);
      const rawT = this.reducedMotion ? 1 : Math.min(1, elapsed / this.slideDuration);
      const eased = easeOutBack(rawT);
      const startX = gx - 165;
      const targetX = gx + 44;
      const portraitX = Math.round(startX + (targetX - startX) * eased);
      const portraitY = gy + 36;

      let mood = "neutral";
      if (this.stampState?.status === "CLEARED") {
        mood = "happy";
      } else if (this.stampState?.status === "PARADOX" || this.stampState?.status === "EXPIRED") {
        mood = "worried";
      } else if (this.urgency === "critical") {
        mood = "hurried";
      }

      // Draw 32-bit character at 3.5x crisp pixel scale (44*3.5 = 154px wide)
      drawTravelerPortrait(ctx, portraitX, portraitY, 3.5, this.client, mood, this.reducedMotion ? 0 : timeSec);

      // Crimson paradox glitch slices on wrong answer
      if (this.stampState?.status === "PARADOX" && !this.reducedMotion) {
        const glitchAge = timeSec - this.stampState.startSec;
        if (glitchAge < 0.55) {
          ctx.fillStyle = "rgba(255, 77, 109, 0.38)";
          ctx.fillRect(gx + 10, gy + 70 + Math.sin(timeSec * 40) * 20, gw - 20, 8);
          ctx.fillStyle = "rgba(61, 232, 255, 0.32)";
          ctx.fillRect(gx + 18, gy + 130 - Math.cos(timeSec * 35) * 18, gw - 36, 5);
        }
      }
    }
    ctx.restore();

    // Nameplate brass plaque at base of window
    ctx.fillStyle = "#1a1204";
    ctx.fillRect(gx + 18, gy + gh - 26, gw - 36, 22);
    ctx.strokeStyle = "#f4c553";
    ctx.lineWidth = 2;
    ctx.strokeRect(gx + 18, gy + gh - 26, gw - 36, 22);
    ctx.font = "bold 11px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = "#ffe17d";
    ctx.textAlign = "center";
    ctx.fillText(this.client ? this.client.clientName.toUpperCase() : "COUNTER STANDBY", gx + gw / 2, gy + gh - 11);
    ctx.textAlign = "left";
  }

  _drawPatienceChronometer(ctx, timeSec) {
    // Diegetic Brass Patience Gauge above Left Window (x: 24..266, y: 14..44)
    const x = 24;
    const y = 14;
    const w = 242;
    const h = 30;

    ctx.fillStyle = "#090f1e";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = this.urgency === "critical" ? "#ff4d6d" : "#c79434";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    const ratio = this.maxPatienceSec > 0
      ? Math.max(0, Math.min(1, this.patienceSec / this.maxPatienceSec))
      : 1;

    ctx.font = "bold 10px 'Courier New', monospace";
    ctx.fillStyle = "#b9c5df";
    ctx.fillText("PATIENCE", x + 8, y + 19);

    const barX = x + 70;
    const barY = y + 8;
    const barW = 112;
    const barH = 14;
    ctx.fillStyle = "#04070f";
    ctx.fillRect(barX, barY, barW, barH);

    // Segmented 32-bit pixel bar
    const totalSegs = 14;
    const activeSegs = Math.ceil(ratio * totalSegs);
    let segColor = "#2ee59d";
    if (this.urgency === "critical") {
      const blink = !this.reducedMotion && Math.sin(timeSec * 14) > 0;
      segColor = blink ? "#ff859d" : "#ff3358";
    } else if (this.urgency === "hurried") {
      segColor = "#ffad33";
    }

    for (let i = 0; i < totalSegs; i++) {
      const sx = barX + 2 + i * 7.8;
      ctx.fillStyle = i < activeSegs ? segColor : "#16213b";
      ctx.fillRect(Math.round(sx), barY + 2, 6, barH - 4);
    }

    ctx.fillStyle = this.urgency === "critical" ? "#ff859d" : "#ffe17d";
    ctx.textAlign = "right";
    ctx.fillText(`${this.patienceSec.toFixed(1)}S`, x + w - 8, y + 19);
    ctx.textAlign = "left";
  }

  _drawCounterSurface(ctx, W, H) {
    // Foreground Polished Mahogany & Brass Service Desk (y: 286..380)
    const deskY = 286;
    ctx.fillStyle = "#ffe17d";
    ctx.fillRect(0, deskY, W, 3);
    ctx.fillStyle = "#b88224";
    ctx.fillRect(0, deskY + 3, W, 5);

    const woodGrad = ctx.createLinearGradient(0, deskY + 8, 0, H);
    woodGrad.addColorStop(0, "#3b1d16");
    woodGrad.addColorStop(0.35, "#2a130e");
    woodGrad.addColorStop(1, "#160907");
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, deskY + 8, W, H - deskY - 8);

    // Green leather desk blotter mat under the boarding pass
    ctx.fillStyle = "#0d362b";
    ctx.fillRect(284, deskY + 12, 384, 72);
    ctx.strokeStyle = "#c79434";
    ctx.lineWidth = 2;
    ctx.strokeRect(284, deskY + 12, 384, 72);

    // Concierge Brass Service Bell on left corner of desk
    ctx.fillStyle = "#5c3d0c";
    ctx.fillRect(226, deskY + 42, 38, 6);
    ctx.fillStyle = "#d49624";
    ctx.fillRect(230, deskY + 30, 30, 12);
    ctx.fillStyle = "#ffe17d";
    ctx.fillRect(234, deskY + 24, 22, 8);
    ctx.fillRect(243, deskY + 19, 4, 5);
  }

  _drawBoardingPassAndStamp(ctx, timeSec) {
    // 32-Bit Temporal Boarding Pass Ticket Card (x: 292..658, y: 74..274)
    const tx = 292;
    const ty = 74;
    const tw = 366;
    const th = 200;

    // Ticket drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(tx + 6, ty + 8, tw, th);

    // Cream parchment ticket body
    ctx.fillStyle = "#f5ebd4";
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = "#b88224";
    ctx.lineWidth = 3;
    ctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);

    // Ticket Navy & Gold Header Strip
    ctx.fillStyle = "#162447";
    ctx.fillRect(tx + 3, ty + 3, tw - 6, 32);
    ctx.fillStyle = "#f4c553";
    ctx.fillRect(tx + 3, ty + 35, tw - 6, 3);

    ctx.font = "bold 12px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = "#ffe17d";
    ctx.fillText("CHRONO-TRAVEL BOARDING PASS", tx + 14, ty + 23);

    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.fillStyle = "#3de8ff";
    ctx.textAlign = "right";
    ctx.fillText(this.client ? this.client.flightCode : "CHR-000", tx + tw - 14, ty + 23);
    ctx.textAlign = "left";

    // Perforated stub line on right side of ticket
    const stubX = tx + 258;
    ctx.fillStyle = "#b88224";
    for (let py = ty + 42; py < ty + th - 8; py += 8) {
      ctx.fillRect(stubX, py, 2, 4);
    }

    // Passenger & Destination Metadata
    ctx.font = "bold 10px 'Courier New', monospace";
    ctx.fillStyle = "#6b5635";
    ctx.fillText("PASSENGER", tx + 14, ty + 54);
    ctx.fillText("DESTINATION ERA", tx + 132, ty + 54);

    ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = "#162038";
    ctx.fillText(this.client ? this.client.clientName : "---", tx + 14, ty + 71);
    ctx.fillText(this.client ? this.client.eraDestination : "---", tx + 132, ty + 71);

    // Divider rule
    ctx.fillStyle = "#d9c8a3";
    ctx.fillRect(tx + 14, ty + 80, 232, 2);

    // Itinerary Rule Preview on Ticket
    ctx.font = "bold 10px 'Courier New', monospace";
    ctx.fillStyle = "#7a5313";
    ctx.fillText("TIMELINE ITINERARY CLAUSE:", tx + 14, ty + 96);

    const rawSentence = this.client ? this.client.sentence.replace(/\n/g, " ") : "";
    const filledWord = this.stampState?.filledAnswer
      ? `[ ${this.stampState.filledAnswer.toUpperCase()} ]`
      : "[ ______ ]";
    const preview = rawSentence.replace("______", filledWord);

    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillStyle = "#1b2642";
    this._wrapTicketText(ctx, preview, tx + 14, ty + 114, 232, 16, 3);

    // Pixel Barcode at bottom of ticket
    const bcY = ty + 168;
    for (let bx = tx + 14; bx < tx + 195; bx += 5) {
      const wBar = ((bx * 7) % 3) + 1;
      ctx.fillStyle = "#1c253b";
      ctx.fillRect(bx, bcY, wBar, 18);
    }

    // Right Stub: Official Clearance Stamp Target Box
    const boxX = stubX + 12;
    const boxY = ty + 50;
    const boxW = 84;
    const boxH = 128;
    ctx.strokeStyle = "#c79434";
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.font = "bold 9px 'Courier New', monospace";
    ctx.fillStyle = "#8a6d3b";
    ctx.textAlign = "center";
    ctx.fillText("CONCIERGE", boxX + boxW / 2, boxY + 16);
    ctx.fillText("SEAL HERE", boxX + boxW / 2, boxY + 27);
    ctx.textAlign = "left";

    // Render Inked Seal once stamp impacts (elapsed >= 0.30s or reducedMotion)
    if (this.stampState) {
      const elapsed = Math.max(0, timeSec - this.stampState.startSec);
      const slamT = this.reducedMotion ? 1 : Math.min(1, elapsed / 0.62);

      if (slamT >= 0.32) {
        this._drawInkedSeal(ctx, boxX + boxW / 2, boxY + 76, this.stampState.status);
      }
      if (!this.reducedMotion && slamT < 1) {
        drawBrassStampTool(ctx, boxX + boxW / 2, boxY + 86, slamT);
      }
    }
  }

  _drawInkedSeal(ctx, cx, cy, status) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);

    const isCleared = status === "CLEARED";
    const inkMain = isCleared ? "#0e7a52" : "#b81d3a";
    const inkBright = isCleared ? "#17a872" : "#e02447";
    const label = isCleared ? "CLEARED" : status === "EXPIRED" ? "EXPIRED" : "PARADOX";

    ctx.fillStyle = isCleared ? "rgba(23, 168, 114, 0.16)" : "rgba(224, 36, 71, 0.16)";
    ctx.fillRect(-40, -24, 80, 48);

    ctx.strokeStyle = inkMain;
    ctx.lineWidth = 3;
    ctx.strokeRect(-40, -24, 80, 48);
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1;
    ctx.strokeRect(-36, -20, 72, 40);

    ctx.font = "900 13px 'Courier New', monospace";
    ctx.fillStyle = inkMain;
    ctx.textAlign = "center";
    ctx.fillText(label, 0, 4);

    ctx.font = "bold 8px 'Courier New', monospace";
    ctx.fillText(isCleared ? "TIMELINE OK" : "HOLD PASS", 0, 15);
    ctx.restore();
    ctx.textAlign = "left";
  }

  _drawPneumaticTipJar(ctx, timeSec) {
    // Far-Right Pneumatic Brass Tip Tube & Combo Gauge (x: 676..760, y: 54..286)
    const jx = 680;
    const jy = 56;
    const jw = 76;
    const jh = 228;

    // Brass top & bottom caps
    ctx.fillStyle = "#b88224";
    ctx.fillRect(jx - 3, jy, jw + 6, 16);
    ctx.fillStyle = "#ffe17d";
    ctx.fillRect(jx, jy + 2, jw, 4);

    // Glass pneumatic cylinder
    ctx.fillStyle = "rgba(12, 26, 48, 0.88)";
    ctx.fillRect(jx + 4, jy + 16, jw - 8, jh - 32);
    ctx.strokeStyle = "#5688b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(jx + 4, jy + 16, jw - 8, jh - 32);

    // Stacked 32-bit Gold Tip Coins inside cylinder
    const maxVisualCoins = 18;
    const coinStacks = Math.min(maxVisualCoins, Math.floor(this.dailyTips / 45) + (this.dailyTips > 0 ? 1 : 0));
    for (let i = 0; i < coinStacks; i++) {
      const cy = jy + jh - 26 - i * 9;
      ctx.fillStyle = "#b88224";
      ctx.fillRect(jx + 12, cy, jw - 24, 7);
      ctx.fillStyle = "#ffe17d";
      ctx.fillRect(jx + 14, cy + 1, jw - 28, 3);
    }

    // Glass specular highlight streak
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(jx + 10, jy + 20, 5, jh - 40);

    // Bottom brass pedestal
    ctx.fillStyle = "#b88224";
    ctx.fillRect(jx - 4, jy + jh - 16, jw + 8, 16);

    // Combo Multiplier Badge Plate at top of tube
    const pulse = !this.reducedMotion && this.comboMultiplier >= 3 ? Math.sin(timeSec * 6) * 2 : 0;
    ctx.fillStyle = this.comboMultiplier >= 3 ? "#0f4232" : "#1a1408";
    ctx.fillRect(jx - 2, jy + 24, jw + 4, 38);
    ctx.strokeStyle = this.comboMultiplier >= 3 ? "#2ee59d" : "#ffe17d";
    ctx.lineWidth = 2;
    ctx.strokeRect(jx - 2, jy + 24, jw + 4, 38);

    ctx.textAlign = "center";
    ctx.font = "bold 9px 'Courier New', monospace";
    ctx.fillStyle = "#b9c5df";
    ctx.fillText("TIP COMBO", jx + jw / 2, jy + 37);

    ctx.font = `900 ${Math.round(16 + pulse * 0.4)}px 'Trebuchet MS', sans-serif`;
    ctx.fillStyle = this.comboMultiplier >= 3 ? "#2ee59d" : "#ffe17d";
    ctx.fillText(`${this.comboMultiplier}X`, jx + jw / 2, jy + 56);

    // Daily Tips readout at bottom plaque
    ctx.fillStyle = "#161004";
    ctx.fillRect(jx - 2, jy + jh - 40, jw + 4, 22);
    ctx.strokeStyle = "#f4c553";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(jx - 2, jy + jh - 40, jw + 4, 22);
    ctx.font = "bold 10px 'Courier New', monospace";
    ctx.fillStyle = "#ffe17d";
    ctx.fillText(`${this.dailyTips}G`, jx + jw / 2, jy + jh - 25);
    ctx.textAlign = "left";
  }

  _drawFlyingCoins(ctx, timeSec) {
    if (this.flyingCoins.length === 0) return;
    const active = [];
    for (const c of this.flyingCoins) {
      if (timeSec < c.startSec) {
        active.push(c);
        continue;
      }
      const t = (timeSec - c.startSec) / c.dur;
      if (t >= 1) continue;
      active.push(c);

      const x = c.fromX + (c.toX - c.fromX) * t;
      const y = c.fromY + (c.toY - c.fromY) * t - Math.sin(t * Math.PI) * c.arcH;
      ctx.fillStyle = "#d49624";
      ctx.fillRect(Math.round(x - 6), Math.round(y - 6), 12, 12);
      ctx.fillStyle = "#ffe17d";
      ctx.fillRect(Math.round(x - 4), Math.round(y - 4), 8, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x - 3), Math.round(y - 3), 2, 2);
    }
    this.flyingCoins = active;
  }

  _wrapTicketText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(" ");
    let line = "";
    let lineIdx = 0;
    for (let n = 0; n < words.length; n++) {
      const testLine = line ? `${line} ${words[n]}` : words[n];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineIdx * lineHeight);
        line = words[n];
        lineIdx += 1;
        if (lineIdx >= maxLines - 1) {
          // Last allowed line
        }
      } else {
        line = testLine;
      }
    }
    if (line && lineIdx < maxLines) {
      ctx.fillText(line, x, y + lineIdx * lineHeight);
    }
  }
}
