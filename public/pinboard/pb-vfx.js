// Object-Pooled Particle, Camera Rig & Spring-Physics Juice Engine for Class Pinboard
// Pre-allocates 680 particles + 32 shockwave rings for zero-GC 60-120 FPS performance on iPads.
// Supports trauma micro-shake, smooth spotlight pan/zoom, and damped spring squash-and-stretch.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export const MAX_POOLED_PARTICLES = 680;
export const MAX_SHOCKWAVES = 32;

const CONFETTI_PALETTE = [
  "#fde047",
  "#fb7185",
  "#38bdf8",
  "#4ade80",
  "#c084fc",
  "#fb923c",
  "#2dd4bf"
];

const REACTION_PALETTES = {
  star: ["#fde047", "#f59e0b", "#fef9c3", "#fbbf24"],
  applause: ["#38bdf8", "#22d3ee", "#bae6fd", "#818cf8"],
  lightbulb: ["#fef08a", "#fde047", "#67e8f9", "#ffffff"],
  heart: ["#fb7185", "#f43f5e", "#fda4af", "#f472b6"]
};

export class CameraRig {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.zoom = 1;

    this.targetX = 0;
    this.targetY = 0;
    this.targetZoom = 1;

    this.minZoom = 0.45;
    this.maxZoom = 2.35;

    this.minX = -2200;
    this.maxX = 2200;
    this.minY = -1500;
    this.maxY = 1500;

    this.trauma = 0;
    this.shakeTime = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.shakeRoll = 0;
  }

  addTrauma(amount = 0.22) {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  panByScreenDelta(dx, dy) {
    const inv = 1 / Math.max(0.2, this.zoom);
    this.x -= dx * inv;
    this.y -= dy * inv;
    this.targetX = this.x;
    this.targetY = this.y;
    this._clampBounds();
  }

  zoomAtScreenPoint(nextZoom, screenX, screenY, viewW, viewH) {
    const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, nextZoom));
    const before = this.screenToWorld(screenX, screenY, viewW, viewH);
    this.zoom = clamped;
    this.targetZoom = clamped;
    const after = this.screenToWorld(screenX, screenY, viewW, viewH);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
    this.targetX = this.x;
    this.targetY = this.y;
    this._clampBounds();
  }

  setTargetZoom(nextZoom) {
    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, nextZoom));
  }

  focusOnWorldPoint(wx, wy, zoom = 1.28) {
    this.targetX = wx;
    this.targetY = wy;
    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    this._clampBounds();
  }

  setBounds(boardRect) {
    if (!boardRect) return;
    const padX = 520;
    const padTop = 560;
    const padBottom = 460;
    this.minX = Math.min(-2200, boardRect.x - padX);
    this.maxX = Math.max(2200, boardRect.x + boardRect.w + padX);
    this.minY = Math.min(-1500, boardRect.y - padTop);
    this.maxY = Math.max(1500, boardRect.y + boardRect.h + padBottom);
    this._clampBounds();
  }

  frameTopOfBoard(boardRect, viewH = 800, { instant = false } = {}) {
    if (!boardRect) return;
    const topHudMargin = 136;
    const desiredZoom = 1;
    const topY = boardRect.y - 16 + (viewH * 0.5 - topHudMargin) / desiredZoom;
    this.targetX = 0;
    this.targetY = topY;
    this.targetZoom = desiredZoom;
    if (instant) {
      this.x = this.targetX;
      this.y = this.targetY;
      this.zoom = this.targetZoom;
    }
    this._clampBounds();
  }

  resetView(boardRect = null, viewH = 800) {
    if (boardRect) {
      this.frameTopOfBoard(boardRect, viewH);
      return;
    }
    this.targetX = 0;
    this.targetY = 0;
    this.targetZoom = 1;
    this._clampBounds();
  }

  _clampBounds() {
    this.x = Math.max(this.minX, Math.min(this.maxX, this.x));
    this.y = Math.max(this.minY, Math.min(this.maxY, this.y));
    this.targetX = Math.max(this.minX, Math.min(this.maxX, this.targetX));
    this.targetY = Math.max(this.minY, Math.min(this.maxY, this.targetY));
  }

  update(dt) {
    const lerpRate = 1 - Math.exp(-9.5 * dt);
    this.x += (this.targetX - this.x) * lerpRate;
    this.y += (this.targetY - this.y) * lerpRate;
    this.zoom += (this.targetZoom - this.zoom) * lerpRate;

    if (this.trauma > 0.0005) {
      this.shakeTime += dt * 42;
      const intensity = this.trauma * this.trauma;
      this.shakeOffsetX =
        (Math.sin(this.shakeTime * 1.13) * 0.65 + Math.cos(this.shakeTime * 2.41) * 0.35) * 14 * intensity;
      this.shakeOffsetY =
        (Math.cos(this.shakeTime * 1.37) * 0.65 + Math.sin(this.shakeTime * 2.19) * 0.35) * 12 * intensity;
      this.shakeRoll = Math.sin(this.shakeTime * 1.77) * 0.014 * intensity;
      this.trauma = Math.max(0, this.trauma - dt * 2.35);
    } else {
      this.trauma = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeRoll = 0;
    }
  }

  screenToWorld(sx, sy, viewW, viewH) {
    const cx = viewW * 0.5 + this.shakeOffsetX;
    const cy = viewH * 0.5 + this.shakeOffsetY;
    return {
      x: (sx - cx) / this.zoom + this.x,
      y: (sy - cy) / this.zoom + this.y
    };
  }

  worldToScreen(wx, wy, viewW, viewH) {
    const cx = viewW * 0.5 + this.shakeOffsetX;
    const cy = viewH * 0.5 + this.shakeOffsetY;
    return {
      x: (wx - this.x) * this.zoom + cx,
      y: (wy - this.y) * this.zoom + cy
    };
  }

  applyToContext(ctx, viewW, viewH) {
    ctx.translate(viewW * 0.5 + this.shakeOffsetX, viewH * 0.5 + this.shakeOffsetY);
    if (this.shakeRoll !== 0) ctx.rotate(this.shakeRoll);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}

export class NoteSpringBank {
  constructor() {
    this.map = new Map();
  }

  ensure(postId, targetX, targetY, baseRotDeg = 0, { faceDown = false, scaleW = 1 } = {}) {
    let s = this.map.get(postId);
    const targetFlip = faceDown ? 0 : 1;
    if (!s) {
      s = {
        x: targetX,
        y: targetY,
        vx: 0,
        vy: 0,
        targetX,
        targetY,
        baseRot: (baseRotDeg * Math.PI) / 180,
        swingAngle: 0,
        swingVel: 0,
        scaleX: 0.65,
        scaleY: 1.28,
        velScaleX: 0,
        velScaleY: 0,
        targetScaleX: 1,
        targetScaleY: 1,
        widthMult: scaleW,
        widthVel: 0,
        targetWidthMult: scaleW,
        flip: targetFlip,
        flipVel: 0,
        targetFlip,
        heartPulse: { s: 1, v: 0 },
        dotPulse: { s: 1, v: 0 },
        lift: 0.4,
        liftVel: 0,
        targetLift: 0,
        dragging: false,
        stampSprings: {
          star: { s: 1, v: 0 },
          applause: { s: 1, v: 0 },
          lightbulb: { s: 1, v: 0 },
          heart: { s: 1, v: 0 }
        }
      };
      this.map.set(postId, s);
    } else {
      if (!s.dragging) {
        s.targetX = targetX;
        s.targetY = targetY;
        s.baseRot = (baseRotDeg * Math.PI) / 180;
      }
      s.targetWidthMult = scaleW;
      if (s.targetFlip !== targetFlip) {
        s.targetFlip = targetFlip;
        // Pop lift during 2.5D card flip reveal
        s.liftVel += 3.8;
        s.velScaleY += 1.6;
      }
    }
    return s;
  }

  onPickup(postId) {
    const s = this.map.get(postId);
    if (!s) return;
    s.dragging = true;
    s.targetLift = 1;
    s.targetScaleX = 1.045;
    s.targetScaleY = 1.045;
    s.velScaleX += 2.6;
    s.velScaleY -= 1.8;
  }

  onDragMove(postId, worldX, worldY, deltaX) {
    const s = this.map.get(postId);
    if (!s) return;
    s.targetX = worldX;
    s.targetY = worldY;
    s.x = worldX;
    s.y = worldY;
    s.swingVel += Math.max(-0.45, Math.min(0.45, deltaX * 0.012));
  }

  onDrop(postId) {
    const s = this.map.get(postId);
    if (!s) return;
    s.dragging = false;
    s.targetLift = 0;
    s.targetScaleX = 1;
    s.targetScaleY = 1;
    // Tactile squash-and-stretch on impact
    s.scaleX = 1.095;
    s.scaleY = 0.905;
    s.velScaleX = 0.8;
    s.velScaleY = -0.8;
  }

  triggerStampBounce(postId, reactionType) {
    const s = this.map.get(postId);
    if (!s) return;
    if (reactionType === "like_heart") {
      s.heartPulse.s = 1.48;
      s.heartPulse.v = 3.5;
    } else if (reactionType === "dot_vote") {
      s.dotPulse.s = 1.45;
      s.dotPulse.v = 3.2;
    } else {
      const sp = s.stampSprings[reactionType];
      if (sp) {
        sp.s = 1.42;
        sp.v = 3.2;
      }
    }
    s.velScaleX += 1.4;
    s.velScaleY -= 1.2;
  }

  prune(activeIdsSet) {
    for (const key of this.map.keys()) {
      if (!activeIdsSet.has(key)) this.map.delete(key);
    }
  }

  update(dt) {
    const posStiff = 210;
    const posDamp = 22;
    const scaleStiff = 320;
    const scaleDamp = 19;
    const swingStiff = 165;
    const swingDamp = 14;

    for (const s of this.map.values()) {
      if (!s.dragging) {
        const ax = (s.targetX - s.x) * posStiff - s.vx * posDamp;
        const ay = (s.targetY - s.y) * posStiff - s.vy * posDamp;
        s.vx += ax * dt;
        s.vy += ay * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      const asx = (s.targetScaleX - s.scaleX) * scaleStiff - s.velScaleX * scaleDamp;
      const asy = (s.targetScaleY - s.scaleY) * scaleStiff - s.velScaleY * scaleDamp;
      s.velScaleX += asx * dt;
      s.velScaleY += asy * dt;
      s.scaleX += s.velScaleX * dt;
      s.scaleY += s.velScaleY * dt;

      const al = (s.targetLift - s.lift) * 240 - s.liftVel * 22;
      s.liftVel += al * dt;
      s.lift = Math.max(0, Math.min(1.35, s.lift + s.liftVel * dt));

      const asw = -s.swingAngle * swingStiff - s.swingVel * swingDamp;
      s.swingVel += asw * dt;
      s.swingAngle = Math.max(-0.28, Math.min(0.28, s.swingAngle + s.swingVel * dt));

      const aw = (s.targetWidthMult - s.widthMult) * 220 - s.widthVel * 20;
      s.widthVel += aw * dt;
      s.widthMult = Math.max(0.5, Math.min(2.2, s.widthMult + s.widthVel * dt));

      const af = (s.targetFlip - s.flip) * 185 - s.flipVel * 17;
      s.flipVel += af * dt;
      s.flip = Math.max(-0.08, Math.min(1.08, s.flip + s.flipVel * dt));

      const ahp = (1 - s.heartPulse.s) * 340 - s.heartPulse.v * 18;
      s.heartPulse.v += ahp * dt;
      s.heartPulse.s += s.heartPulse.v * dt;

      const adp = (1 - s.dotPulse.s) * 340 - s.dotPulse.v * 18;
      s.dotPulse.v += adp * dt;
      s.dotPulse.s += s.dotPulse.v * dt;

      for (const sp of Object.values(s.stampSprings)) {
        const asp = (1 - sp.s) * 340 - sp.v * 18;
        sp.v += asp * dt;
        sp.s += sp.v * dt;
      }
    }
  }
}

export class VFXEngine {
  constructor() {
    this.camera = new CameraRig();
    this.springs = new NoteSpringBank();

    // Object pool of 680 particles (zero allocations during frame loop)
    this.pool = Array.from({ length: MAX_POOLED_PARTICLES }, () => ({
      active: false,
      kind: "confetti", // confetti | star | dust | mote | spark
      space: "world", // world | screen
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      gravity: 0,
      drag: 0.98,
      size: 6,
      sizeEnd: 2,
      rot: 0,
      vrot: 0,
      tumble: 0,
      vtumble: 0,
      alpha: 1,
      life: 0,
      maxLife: 1,
      color: "#fde047",
      glow: false
    }));
    this.cursor = 0;
    this.activeCount = 0;

    // Object pool of 32 shockwave rings
    this.shockwaves = Array.from({ length: MAX_SHOCKWAVES }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 180,
      lineWidth: 4,
      life: 0,
      maxLife: 0.55,
      color: "#fde047",
      glow: true
    }));
    this.shockCursor = 0;

    // Persistent Layer 4 ambient foreground motes
    this.ambientMotes = Array.from({ length: 48 }, (_, i) => ({
      nx: ((i * 73) % 100) / 100,
      ny: ((i * 41) % 100) / 100,
      r: 1.2 + (i % 5) * 0.65,
      speedX: -8 + (i % 7) * 2.6,
      speedY: -12 - (i % 6) * 3.4,
      phase: i * 0.85
    }));
  }

  _allocParticle() {
    for (let i = 0; i < MAX_POOLED_PARTICLES; i += 1) {
      const idx = (this.cursor + i) % MAX_POOLED_PARTICLES;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % MAX_POOLED_PARTICLES;
        p.active = true;
        return p;
      }
    }
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_POOLED_PARTICLES;
    p.active = true;
    return p;
  }

  spawnShockwave(x, y, color = "#fde047", maxRadius = 190, duration = 0.55, lineWidth = 4.5) {
    const sw = this.shockwaves[this.shockCursor];
    this.shockCursor = (this.shockCursor + 1) % MAX_SHOCKWAVES;
    sw.active = true;
    sw.x = x;
    sw.y = y;
    sw.radius = 12;
    sw.maxRadius = maxRadius;
    sw.lineWidth = lineWidth;
    sw.life = 0;
    sw.maxLife = duration;
    sw.color = color;
    sw.glow = true;
  }

  burstConfetti(x, y, count = 56, palette = CONFETTI_PALETTE) {
    for (let i = 0; i < count; i += 1) {
      const p = this._allocParticle();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 110 + Math.random() * 290;
      p.kind = "confetti";
      p.space = "world";
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 110;
      p.gravity = 420;
      p.drag = 0.965;
      p.size = 5 + Math.random() * 5.5;
      p.sizeEnd = p.size * 0.85;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 11;
      p.tumble = Math.random() * Math.PI * 2;
      p.vtumble = 6 + Math.random() * 10;
      p.life = 0;
      p.maxLife = 0.85 + Math.random() * 0.65;
      p.alpha = 1;
      p.color = palette[i % palette.length];
      p.glow = i % 4 === 0;
    }
    this.spawnShockwave(x, y, "#fde047", 175, 0.48, 3.5);
  }

  burstSpotlightStars(x, y, count = 64) {
    const colors = ["#fef08a", "#fde047", "#f59e0b", "#ffffff", "#38bdf8"];
    for (let i = 0; i < count; i += 1) {
      const p = this._allocParticle();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 90 + Math.random() * 260;
      p.kind = i % 3 === 0 ? "spark" : "star";
      p.space = "world";
      p.x = x + (Math.random() - 0.5) * 40;
      p.y = y + (Math.random() - 0.5) * 30;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 40;
      p.gravity = -25;
      p.drag = 0.955;
      p.size = 6 + Math.random() * 7;
      p.sizeEnd = 1;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 5;
      p.tumble = 0;
      p.vtumble = 0;
      p.life = 0;
      p.maxLife = 0.9 + Math.random() * 0.7;
      p.alpha = 1;
      p.color = colors[i % colors.length];
      p.glow = true;
    }
    this.spawnShockwave(x, y, "#fde047", 290, 0.72, 6);
    this.spawnShockwave(x, y, "#ffffff", 190, 0.45, 3);
    this.camera.addTrauma(0.24);
  }

  burstReaction(x, y, reactionType = "star") {
    const pal = REACTION_PALETTES[reactionType] || REACTION_PALETTES.star;
    const count = 34;
    for (let i = 0; i < count; i += 1) {
      const p = this._allocParticle();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 75 + Math.random() * 185;
      p.kind = i % 2 === 0 ? "star" : "spark";
      p.space = "world";
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 45;
      p.gravity = 120;
      p.drag = 0.95;
      p.size = 4.5 + Math.random() * 4.5;
      p.sizeEnd = 1;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 7;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.4;
      p.alpha = 1;
      p.color = pal[i % pal.length];
      p.glow = true;
    }
    this.spawnShockwave(x, y, pal[0], 125, 0.42, 3.5);
    this.camera.addTrauma(0.11);
  }

  puffDust(x, y, color = "rgba(241, 229, 209, 0.85)", count = 22) {
    for (let i = 0; i < count; i += 1) {
      const p = this._allocParticle();
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 115;
      p.kind = "dust";
      p.space = "world";
      p.x = x + (Math.random() - 0.5) * 36;
      p.y = y + (Math.random() - 0.5) * 24;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 18;
      p.gravity = -22;
      p.drag = 0.93;
      p.size = 7 + Math.random() * 11;
      p.sizeEnd = p.size * 1.85;
      p.rot = 0;
      p.vrot = 0;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.32;
      p.alpha = 0.55;
      p.color = color;
      p.glow = false;
    }
  }

  update(dt, viewW, viewH) {
    this.camera.update(dt);
    this.springs.update(dt);

    let liveCount = 0;
    const dragStep = Math.min(1, dt * 60);
    for (let i = 0; i < MAX_POOLED_PARTICLES; i += 1) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      liveCount += 1;
      const d = Math.pow(p.drag, dragStep);
      p.vx *= d;
      p.vy = p.vy * d + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.tumble += p.vtumble * dt;
    }
    this.activeCount = liveCount;

    for (let i = 0; i < MAX_SHOCKWAVES; i += 1) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.active = false;
        continue;
      }
      const t = sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      sw.radius = 12 + (sw.maxRadius - 12) * ease;
    }

    if (viewW > 0 && viewH > 0) {
      for (const m of this.ambientMotes) {
        m.nx = (m.nx + (m.speedX * dt) / viewW + 1) % 1;
        m.ny = (m.ny + (m.speedY * dt) / viewH + 1) % 1;
      }
    }
  }

  drawWorldParticles(ctx) {
    for (let i = 0; i < MAX_SHOCKWAVES; i += 1) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      const t = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - t * 0.7));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < MAX_POOLED_PARTICLES; i += 1) {
      const p = this.pool[i];
      if (!p.active || p.space !== "world") continue;
      const t = p.life / p.maxLife;
      const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      const size = p.size + (p.sizeEnd - p.size) * t;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * fade));

      if (p.kind === "confetti") {
        ctx.rotate(p.rot);
        const squash = Math.max(0.18, Math.abs(Math.cos(p.tumble)));
        ctx.fillStyle = p.color;
        ctx.fillRect(-size * 0.7, -size * 0.42 * squash, size * 1.4, size * 0.84 * squash);
      } else if (p.kind === "star") {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        drawFourPointStar(ctx, 0, 0, size, size * 0.36);
      } else if (p.kind === "spark") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, size * 0.48), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "dust") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawWorldGlow(glowCtx, scaleX, scaleY, viewW, viewH) {
    for (let i = 0; i < MAX_SHOCKWAVES; i += 1) {
      const sw = this.shockwaves[i];
      if (!sw.active || !sw.glow) continue;
      const t = sw.life / sw.maxLife;
      const sc = this.camera.worldToScreen(sw.x, sw.y, viewW, viewH);
      glowCtx.save();
      glowCtx.globalAlpha = Math.max(0, (1 - t) * 0.65);
      glowCtx.strokeStyle = sw.color;
      glowCtx.lineWidth = Math.max(1.5, sw.lineWidth * this.camera.zoom * scaleX * 1.4);
      glowCtx.beginPath();
      glowCtx.arc(sc.x * scaleX, sc.y * scaleY, sw.radius * this.camera.zoom * scaleX, 0, Math.PI * 2);
      glowCtx.stroke();
      glowCtx.restore();
    }

    for (let i = 0; i < MAX_POOLED_PARTICLES; i += 1) {
      const p = this.pool[i];
      if (!p.active || !p.glow) continue;
      const t = p.life / p.maxLife;
      const sc = this.camera.worldToScreen(p.x, p.y, viewW, viewH);
      const r = Math.max(2, p.size * this.camera.zoom * scaleX * 1.35);
      glowCtx.save();
      glowCtx.globalAlpha = Math.max(0, (1 - t) * 0.72);
      glowCtx.fillStyle = p.color;
      glowCtx.beginPath();
      glowCtx.arc(sc.x * scaleX, sc.y * scaleY, r, 0, Math.PI * 2);
      glowCtx.fill();
      glowCtx.restore();
    }
  }

  drawAmbientForeground(ctx, viewW, viewH, time, moteColor = "rgba(255, 248, 220, 0.34)") {
    ctx.save();
    ctx.fillStyle = moteColor;
    for (const m of this.ambientMotes) {
      const pulse = 0.45 + 0.55 * Math.sin(time * 1.9 + m.phase);
      ctx.globalAlpha = pulse * 0.42;
      ctx.beginPath();
      ctx.arc(m.nx * viewW, m.ny * viewH, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFourPointStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
