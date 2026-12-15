// StadiumStageCanvas.js - 60fps 32-Bit HD-2D Championship Stadium Parallax & Panoramic Tactical Pitch Renderer
// Strict Zero-SVG, Zero-Emoji module

const FORMATIONS = {
  wing_sweep: {
    home: [[135, 138], [245, 108], [92, 174], [210, 192]],
    away: [[375, 122], [430, 154], [468, 185], [536, 152]],
    route: [[135, 138], [245, 108], [410, 106], [545, 146]]
  },
  fast_break: {
    home: [[155, 155], [295, 126], [105, 185], [250, 186]],
    away: [[360, 145], [440, 128], [452, 182], [538, 154]],
    route: [[155, 155], [295, 126], [465, 144], [548, 150]]
  },
  screen_press: {
    home: [[180, 144], [288, 168], [116, 162], [246, 118]],
    away: [[348, 138], [412, 168], [476, 142], [540, 155]],
    route: [[180, 144], [246, 118], [395, 118], [545, 148]]
  },
  through_ball: {
    home: [[170, 156], [312, 150], [104, 148], [238, 194]],
    away: [[366, 124], [372, 182], [468, 152], [540, 152]],
    route: [[170, 156], [312, 150], [455, 150], [550, 150]]
  },
  pick_roll: {
    home: [[200, 132], [278, 148], [122, 172], [262, 188]],
    away: [[336, 144], [418, 132], [442, 178], [538, 154]],
    route: [[200, 132], [278, 148], [380, 182], [546, 154]]
  },
  red_zone: {
    home: [[235, 152], [356, 122], [148, 166], [332, 188]],
    away: [[398, 132], [428, 174], [488, 148], [542, 152]],
    route: [[235, 152], [356, 122], [475, 136], [550, 150]]
  },
  overlap_run: {
    home: [[168, 166], [282, 194], [112, 142], [242, 122]],
    away: [[364, 136], [415, 178], [478, 160], [540, 152]],
    route: [[168, 166], [282, 194], [446, 192], [546, 156]]
  },
  var_press: {
    home: [[212, 148], [344, 136], [136, 174], [308, 184]],
    away: [[388, 128], [422, 172], [486, 146], [542, 152]],
    route: [[212, 148], [344, 136], [462, 152], [550, 150]]
  },
  championship_dagger: {
    home: [[242, 150], [382, 146], [164, 174], [340, 114]],
    away: [[406, 126], [416, 178], [492, 150], [544, 152]],
    route: [[242, 150], [340, 114], [468, 138], [552, 150]]
  }
};

export class StadiumStageCanvas {
  constructor(bgCanvas, stageCanvas) {
    this.bgCanvas = bgCanvas;
    this.stageCanvas = stageCanvas;
    this.lockerCanvas = null;
    this.reducedMotion = false;
    this.running = false;
    this.rafId = null;

    this.state = {
      whistleLocked: true,
      isTrueFalse: false,
      booLocked: false,
      homeCode: "UND",
      awayCode: "RVL",
      homeScore: 14,
      awayScore: 24,
      playNumber: 1,
      formation: "wing_sweep",
      playmakerCharged: false,
      strikerActive: false,
      roster: { playmaker: 1, striker: 1, captain: 0, analyst: 0 }
    };

    this.goalAnimTimer = 0;
    this.booAnimTimer = 0;
    this.fireworks = [];

    this.crowdLights = Array.from({ length: 78 }, (_, idx) => ({
      nx: ((idx * 37) % 100) / 100,
      ny: 0.14 + (((idx * 53) % 30) / 100),
      phase: idx * 0.71,
      hue: idx % 4 === 0 ? "#00f0ff" : idx % 3 === 0 ? "#fbbf24" : "#e2e8f0"
    }));

    this.turfSparks = Array.from({ length: 34 }, (_, idx) => ({
      x: (idx * 79) % 1200,
      y: (idx * 61) % 700,
      vy: 0.25 + (idx % 5) * 0.12,
      vx: ((idx % 3) - 1) * 0.18,
      size: idx % 3 === 0 ? 3 : 2,
      color: idx % 2 === 0 ? "rgba(0, 240, 255, 0.35)" : "rgba(251, 191, 36, 0.35)"
    }));

    this._handleResize = this._handleResize.bind(this);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this._handleResize);
      this._handleResize();
    }
  }

  _handleResize() {
    if (!this.bgCanvas || typeof window === "undefined") return;
    this.bgCanvas.width = Math.max(320, window.innerWidth);
    this.bgCanvas.height = Math.max(320, window.innerHeight);
  }

  attachLockerCanvas(canvas) {
    this.lockerCanvas = canvas || null;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  syncState(snapshot) {
    if (!snapshot) return;
    this.state = {
      whistleLocked: Boolean(snapshot.whistleLocked),
      isTrueFalse: Boolean(snapshot.isTrueFalse),
      booLocked: Boolean(snapshot.booLocked),
      homeCode: snapshot.homeCode || "UND",
      awayCode: snapshot.awayCode || "RVL",
      homeScore: snapshot.homeScore ?? 14,
      awayScore: snapshot.awayScore ?? 24,
      playNumber: snapshot.playNumber || 1,
      formation: snapshot.question?.playFormation || "wing_sweep",
      playmakerCharged: (snapshot.playmakerCharge || 0) >= 1 || Boolean(snapshot.playmakerTriggeredThisPlay),
      strikerActive: Boolean(snapshot.strikerActive),
      roster: snapshot.rosterStats?.roster || this.state.roster
    };
  }

  triggerGoalBurst(isChampionship = false) {
    this.goalAnimTimer = isChampionship ? 130 : 85;
    const count = isChampionship ? 38 : 22;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 1.4 + (i % 5) * 0.55;
      this.fireworks.push({
        x: 535,
        y: 120 - (i % 3) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        life: 48 + (i % 20),
        color: i % 3 === 0 ? "#fde047" : i % 2 === 0 ? "#00f0ff" : "#34d399"
      });
    }
  }

  triggerCrowdBoo() {
    this.booAnimTimer = 75;
  }

  start() {
    if (this.running) return;
    this.running = true;
    let tick = 0;
    const loop = () => {
      if (!this.running) return;
      tick += this.reducedMotion ? 0.25 : 1;
      if (this.goalAnimTimer > 0) this.goalAnimTimer -= 1;
      if (this.booAnimTimer > 0) this.booAnimTimer -= 1;

      this._drawBackgroundParallax(tick);
      if (this.stageCanvas) {
        this._drawTacticalPitch(this.stageCanvas, tick, false);
      }
      if (this.lockerCanvas) {
        this._drawTacticalPitch(this.lockerCanvas, tick, true);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  _drawBackgroundParallax(tick) {
    const c = this.bgCanvas;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width;
    const H = c.height;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, "#020617");
    skyGrad.addColorStop(0.5, "#071326");
    skyGrad.addColorStop(1, "#031c17");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Volumetric Floodlight Beams from Left & Right Towers
    const sway = Math.sin(tick * 0.014) * 45;
    ctx.save();
    const leftBeam = ctx.createLinearGradient(0, 0, W * 0.55, H * 0.75);
    leftBeam.addColorStop(0, "rgba(0, 240, 255, 0.14)");
    leftBeam.addColorStop(1, "rgba(0, 240, 255, 0)");
    ctx.fillStyle = leftBeam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.42 + sway, H * 0.85);
    ctx.lineTo(W * 0.12 + sway, H * 0.85);
    ctx.closePath();
    ctx.fill();

    const rightBeam = ctx.createLinearGradient(W, 0, W * 0.45, H * 0.75);
    rightBeam.addColorStop(0, "rgba(251, 191, 36, 0.13)");
    rightBeam.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = rightBeam;
    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(W * 0.88 - sway, H * 0.85);
    ctx.lineTo(W * 0.56 - sway, H * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distant Stadium Bowl Tier Silhouettes + Twinkling 32-Bit Crowd Camera Flashes
    ctx.fillStyle = "rgba(8, 15, 32, 0.72)";
    ctx.fillRect(0, H * 0.14, W, H * 0.34);

    for (const light of this.crowdLights) {
      const pulse = Math.sin(tick * 0.07 + light.phase);
      if (pulse > 0.25) {
        ctx.fillStyle = pulse > 0.93 ? "#ffffff" : light.hue;
        const size = pulse > 0.93 ? 4 : 2;
        ctx.fillRect(Math.round(light.nx * W), Math.round(light.ny * H), size, size);
      }
    }

    // Floating Turf & Floodlight Motes
    for (const sp of this.turfSparks) {
      if (!this.reducedMotion) {
        sp.y -= sp.vy;
        sp.x += sp.vx;
        if (sp.y < 0) sp.y = H;
        if (sp.x < 0) sp.x = W;
        if (sp.x > W) sp.x = 0;
      }
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x % W), Math.round(sp.y % H), sp.size, sp.size);
    }
  }

  _drawTacticalPitch(canvas, tick, isLockerPreview) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width;
    const H = canvas.height;

    // 1. Upper Night-Stadium Grandstand & Floodlight Rig (y: 0..84)
    const upperGrad = ctx.createLinearGradient(0, 0, 0, 88);
    upperGrad.addColorStop(0, "#030712");
    upperGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = upperGrad;
    ctx.fillRect(0, 0, W, 88);

    // Dual 32-bit Stadium Floodlight Towers
    this._drawFloodlightRig(ctx, 36, 10, tick);
    this._drawFloodlightRig(ctx, W - 76, 10, tick);

    // 32-bit Grandstand Crowd Rows
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 38, W, 42);
    for (let cx = 12; cx < W - 12; cx += 10) {
      for (let cy = 42; cy <= 70; cy += 9) {
        const wave = Math.sin(tick * 0.08 + cx * 0.06 + cy);
        const cheering = this.goalAnimTimer > 0;
        const booing = this.booAnimTimer > 0 || this.state.booLocked;
        ctx.fillStyle = booing
          ? (wave > 0 ? "#ef4444" : "#7f1d1d")
          : cheering
            ? (wave > -0.2 ? "#fde047" : "#00f0ff")
            : (wave > 0.86 ? "#e0f2fe" : (cx + cy) % 3 === 0 ? "#1e3a8a" : "#1e293b");
        const lift = cheering && wave > 0 ? -2 : 0;
        ctx.fillRect(cx, cy + lift, 5, 5);
      }
    }

    // Center Jumbo-Tron LED Scoreboard inside the Stadium Bowl
    const jumboW = 236;
    const jumboX = Math.round((W - jumboW) / 2);
    ctx.fillStyle = "#020617";
    ctx.fillRect(jumboX, 8, jumboW, 34);
    ctx.strokeStyle = this.booAnimTimer > 0 ? "#ef4444" : this.goalAnimTimer > 0 ? "#fde047" : "#00f0ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(jumboX + 1, 9, jumboW - 2, 32);

    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    const jumboTop = isLockerPreview
      ? "HALFTIME LOCKER ROOM // 2ND HALF PREP"
      : this.goalAnimTimer > 0
        ? "GOAL SCORED // STADIUM ERUPTS!"
        : this.state.booLocked || this.booAnimTimer > 0
          ? "BAD CALL // CROWD BOOING!"
          : `CHAMPIONSHIP FINAL // PLAY 0${this.state.playNumber}`;
    ctx.fillText(jumboTop, W / 2, 21);

    ctx.font = "bold 13px monospace";
    ctx.fillStyle = "#fde047";
    ctx.fillText(
      `${this.state.homeCode} ${this.state.homeScore}  -  ${this.state.awayScore} ${this.state.awayCode}`,
      W / 2,
      36
    );

    // 2. LED Perimeter Ribbon Ad-Board (y: 78..90)
    const ribbonCol = this.state.booLocked || this.booAnimTimer > 0
      ? "#991b1b"
      : this.goalAnimTimer > 0
        ? "#b45309"
        : "#0369a1";
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 78, W, 13);
    ctx.fillStyle = ribbonCol;
    ctx.fillRect(0, 79, W, 2);
    ctx.fillRect(0, 89, W, 2);
    for (let rx = 8; rx < W; rx += 32) {
      const lit = Math.floor(tick * 0.15 + rx) % 2 === 0;
      ctx.fillStyle = this.goalAnimTimer > 0
        ? (lit ? "#fde047" : "#34d399")
        : this.state.booLocked
          ? (lit ? "#ef4444" : "#450a0a")
          : (lit ? "#00f0ff" : "#0c4a6e");
      ctx.fillRect(rx, 83, 18, 4);
    }

    // 3. Panoramic 32-Bit Mowed Emerald Championship Turf (y: 91..H)
    const pitchTop = 91;
    const pitchH = H - pitchTop;
    const stripeCount = 8;
    const stripeW = W / stripeCount;
    for (let i = 0; i < stripeCount; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#065f46" : "#047857";
      ctx.fillRect(Math.floor(i * stripeW), pitchTop, Math.ceil(stripeW) + 1, pitchH);
    }

    // Subtle horizontal turf depth shading
    const turfShade = ctx.createLinearGradient(0, pitchTop, 0, H);
    turfShade.addColorStop(0, "rgba(2, 44, 34, 0.45)");
    turfShade.addColorStop(0.5, "rgba(16, 185, 129, 0.05)");
    turfShade.addColorStop(1, "rgba(2, 24, 19, 0.55)");
    ctx.fillStyle = turfShade;
    ctx.fillRect(0, pitchTop, W, pitchH);

    // Crisp 32-Bit Chalk Pitch Markings (Perspective trapezoid, halfway line, center circle, penalty box)
    ctx.strokeStyle = "rgba(240, 253, 244, 0.62)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, pitchTop + 8);
    ctx.lineTo(W - 46, pitchTop + 8);
    ctx.lineTo(W - 14, H - 10);
    ctx.lineTo(14, H - 10);
    ctx.closePath();
    ctx.stroke();

    // Halfway line & Center Circle
    ctx.beginPath();
    ctx.moveTo(W * 0.48, pitchTop + 8);
    ctx.lineTo(W * 0.48, H - 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(W * 0.48, pitchTop + pitchH * 0.5, 46, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Right-Side Rival Penalty Area & 32-Bit Goalposts
    ctx.beginPath();
    ctx.moveTo(W - 134, pitchTop + 28);
    ctx.lineTo(W - 34, pitchTop + 28);
    ctx.lineTo(W - 20, H - 28);
    ctx.lineTo(W - 124, H - 28);
    ctx.closePath();
    ctx.stroke();

    this._drawGoalFrame(ctx, W - 44, pitchTop + 44, this.goalAnimTimer > 0);

    // 4. Holographic Tactical Playbook Route Projections on the Turf
    const form = FORMATIONS[this.state.formation] || FORMATIONS.wing_sweep;
    this._drawPlaybookRoute(ctx, form.route, tick, isLockerPreview);

    // 5. Render 32-Bit Athletes on the Pitch (Sorted by Y for proper 2.5D overlap)
    const entities = [];
    const squadColors = [
      { num: "10", primary: "#0284c7", trim: "#00f0ff", aura: this.state.playmakerCharged },
      { num: "07", primary: "#d97706", trim: "#fde047", aura: this.state.strikerActive },
      { num: "01", primary: "#059669", trim: "#6ee7b7", aura: (this.state.roster?.captain || 0) >= 1 },
      { num: "24", primary: "#7c3aed", trim: "#d8b4fe", aura: (this.state.roster?.analyst || 0) >= 1 }
    ];

    form.home.forEach(([bx, by], idx) => {
      const sprintX = this.goalAnimTimer > 0 ? Math.min(48, (90 - this.goalAnimTimer) * 0.7) : 0;
      const bob = Math.sin(tick * 0.12 + idx * 1.4) * 2;
      entities.push({
        team: "home",
        x: Math.round((bx + sprintX) * (W / 620)),
        y: Math.round((by + bob) * (H / 240)),
        ...squadColors[idx]
      });
    });

    form.away.forEach(([bx, by], idx) => {
      const scrambleY = !this.state.whistleLocked ? Math.sin(tick * 0.14 + idx * 2) * 6 : 0;
      entities.push({
        team: "away",
        x: Math.round(bx * (W / 620)),
        y: Math.round((by + scrambleY) * (H / 240)),
        num: `R${idx + 2}`,
        primary: "#991b1b",
        trim: "#fca5a5",
        aura: false
      });
    });

    entities.sort((a, b) => a.y - b.y);
    for (const ent of entities) {
      this._drawPitchAthlete(ctx, ent, tick);
    }

    // 6. Animated Golden Match Ball & Celebration Fireworks
    this._drawMatchBall(ctx, form.route, W, H, tick);
    this._updateAndDrawFireworks(ctx);
  }

  _drawFloodlightRig(ctx, x, y, tick) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 14, y + 14, 8, 26);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x, y, 36, 16);
    const shimmer = Math.sin(tick * 0.2) > 0 ? "#ffffff" : "#bae6fd";
    for (let lx = 3; lx < 33; lx += 7) {
      for (let ly = 3; ly < 13; ly += 5) {
        ctx.fillStyle = shimmer;
        ctx.fillRect(x + lx, y + ly, 5, 3);
      }
    }
  }

  _drawGoalFrame(ctx, x, y, netShaking) {
    const jitter = netShaking ? (Math.random() - 0.5) * 4 : 0;
    ctx.fillStyle = "rgba(226, 232, 240, 0.18)";
    ctx.fillRect(x + jitter, y, 22, 62);

    // Net mesh pixel grid
    ctx.fillStyle = "rgba(248, 250, 252, 0.35)";
    for (let nx = x + 4; nx < x + 22; nx += 5) {
      ctx.fillRect(Math.round(nx + jitter), y, 1, 62);
    }
    for (let ny = y + 4; ny < y + 62; ny += 6) {
      ctx.fillRect(Math.round(x + jitter), ny, 22, 1);
    }

    // Chrome goalposts
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x - 2, y - 2, 4, 66);
    ctx.fillRect(x - 2, y - 2, 24, 3);
    ctx.fillRect(x - 2, y + 61, 24, 3);
  }

  _drawPlaybookRoute(ctx, route, tick, isLockerPreview) {
    if (!route || route.length < 2) return;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const scalePt = ([px, py]) => [px * (W / 620), py * (H / 240)];
    const unlocked = isLockerPreview || !this.state.whistleLocked || this.state.isTrueFalse;

    ctx.save();
    ctx.lineWidth = unlocked ? 3 : 2;
    ctx.strokeStyle = this.state.booLocked
      ? "rgba(239, 68, 68, 0.65)"
      : unlocked
        ? "#00f0ff"
        : "rgba(251, 191, 36, 0.55)";
    ctx.setLineDash(unlocked ? [10, 5] : [5, 6]);
    ctx.lineDashOffset = -tick * (unlocked ? 0.9 : 0.35);

    ctx.beginPath();
    const [sx, sy] = scalePt(route[0]);
    ctx.moveTo(sx, sy);
    for (let i = 1; i < route.length; i += 1) {
      const [nx, ny] = scalePt(route[i]);
      ctx.lineTo(nx, ny);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Target strike zone ring at end of route
    const [tx, ty] = scalePt(route[route.length - 1]);
    const pulseR = 10 + Math.sin(tick * 0.14) * 3;
    ctx.strokeStyle = unlocked ? "#fde047" : "rgba(251, 191, 36, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tx, ty, pulseR * 1.3, pulseR * 0.75, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawPitchAthlete(ctx, ent, tick) {
    const { x, y, primary, trim, aura, team, num } = ent;

    // Turf shadow
    ctx.fillStyle = "rgba(2, 6, 23, 0.52)";
    ctx.fillRect(x - 7, y + 7, 14, 4);

    // Glowing RPG Streak Aura Ring under boots
    if (aura) {
      const pulse = Math.sin(tick * 0.18) > 0 ? trim : "#fde047";
      ctx.strokeStyle = pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 11, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Animated 32-bit pixel legs
    const stride = Math.round(Math.sin(tick * 0.18 + x) * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x - 4, y + 2 + stride, 3, 6);
    ctx.fillRect(x + 1, y + 2 - stride, 3, 6);

    // 32-bit Jersey Torso + Trim
    ctx.fillStyle = primary;
    ctx.fillRect(x - 6, y - 7, 12, 10);
    ctx.fillStyle = trim;
    ctx.fillRect(x - 6, y - 7, 12, 2);

    // Head
    ctx.fillStyle = team === "home" ? "#f1c27d" : "#cbd5e1";
    ctx.fillRect(x - 4, y - 13, 8, 6);
    ctx.fillStyle = team === "home" ? "#0f172a" : "#450a0a";
    ctx.fillRect(x - 4, y - 14, 8, 2);

    // Floating Jersey Number Pill
    if (team === "home") {
      ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
      ctx.fillRect(x - 8, y - 24, 16, 9);
      ctx.fillStyle = trim;
      ctx.font = "bold 8px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`#${num}`, x, y - 17);
    }
  }

  _drawMatchBall(ctx, route, W, H, tick) {
    if (!route || route.length < 2) return;
    let progress = 0;
    if (this.goalAnimTimer > 0) {
      progress = Math.min(1, (100 - this.goalAnimTimer) / 38);
    } else if (!this.state.whistleLocked || this.state.isTrueFalse) {
      progress = (tick * 0.012) % 0.65;
    }

    const totalSegs = route.length - 1;
    const scaled = Math.max(0, Math.min(0.999, progress)) * totalSegs;
    const segIdx = Math.floor(scaled);
    const segT = scaled - segIdx;
    const pA = route[segIdx];
    const pB = route[Math.min(route.length - 1, segIdx + 1)];

    const bx = (pA[0] + (pB[0] - pA[0]) * segT) * (W / 620);
    const by = (pA[1] + (pB[1] - pA[1]) * segT) * (H / 240) - Math.sin(segT * Math.PI) * 8;

    ctx.fillStyle = this.goalAnimTimer > 0 ? "#fde047" : "#ffffff";
    ctx.fillRect(Math.round(bx - 3), Math.round(by - 3), 6, 6);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(Math.round(bx - 1), Math.round(by - 1), 2, 2);
  }

  _updateAndDrawFireworks(ctx) {
    for (let i = this.fireworks.length - 1; i >= 0; i -= 1) {
      const f = this.fireworks[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.05;
      f.life -= 1;
      if (f.life <= 0) {
        this.fireworks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = f.color;
      ctx.fillRect(Math.round(f.x), Math.round(f.y), 4, 4);
    }
  }
}
