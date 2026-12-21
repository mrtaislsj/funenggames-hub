// Build a Snowman Together - 3 Interactive 32-Bit Mini-Activities
// Each Builder Action pairs 1 easy Hub question with 1 brisk, joyful 32-bit pixel mini-activity:
//  1. Snowball Slope Roll ("slope_roll"): Tap/steer left-right to gather powder drifts & dodge roots/rocks.
//  2. Ice & Wood Craft Bench ("craft_bench"): Tap glowing rhythm chisel rings to carve buttons, nose & lantern.
//  3. Snow-Cannon & Lantern Toss ("snow_cannon"): Time angle & power to lob snow-packs onto upper tiers!
// Touch, mouse & keyboard friendly on classroom 4:3 iPads and desktop projectors.
// Strictly ZERO emojis and ZERO SVG.

import {
  drawDitheredOval,
  drawPixelLine,
  drawShadedPixelSphere,
  fillDitheredBand,
  SM_PALETTE
} from "../engine/sm-palette.js";

export const SNOWMAN_MINIGAMES = Object.freeze([
  Object.freeze({
    id: "slope_roll",
    title: "Snowball Slope Roll",
    shortLabel: "Slope Roll",
    instruction: "Tap Left / Right (or drag) to roll through sparkling powder drifts and dodge rocks!"
  }),
  Object.freeze({
    id: "craft_bench",
    title: "Ice & Wood Craft Bench",
    shortLabel: "Craft Bench",
    instruction: "Tap each glowing chisel target when the frost ring aligns to carve snowman gear!"
  }),
  Object.freeze({
    id: "snow_cannon",
    title: "Snow-Cannon & Lantern Toss",
    shortLabel: "Snow-Cannon",
    instruction: "Tap LAUNCH when the power bar enters the golden zone to pack upper tiers!"
  })
]);

const SNOWBALL_RAMP = [
  SM_PALETTE.snowDeepShadow,
  SM_PALETTE.snowShadow,
  SM_PALETTE.snowMid,
  SM_PALETTE.snowBright,
  SM_PALETTE.snowCreamHi
];

export class SnowmanMinigameRunner {
  constructor(canvas, { audio, onStatusText, onComplete } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio || null;
    this.onStatusText = onStatusText || null;
    this.onComplete = onComplete || null;

    this.w = 240;
    this.h = 132;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    if (this.ctx) this.ctx.imageSmoothingEnabled = false;

    this.mode = "slope_roll";
    this.running = false;
    this.rafId = null;
    this.lastMs = 0;
    this.elapsed = 0;
    this.finished = false;
    this.state = null;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._boundLoop = this._loop.bind(this);
  }

  start(mode = "slope_roll") {
    this.stop();
    this.mode = SNOWMAN_MINIGAMES.some((m) => m.id === mode) ? mode : "slope_roll";
    this.elapsed = 0;
    this.finished = false;
    this.state = this._initModeState(this.mode);
    this.running = true;
    this.lastMs = performance.now();

    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("keydown", this._onKeyDown);

    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("keydown", this._onKeyDown);
  }

  nudgeSlope(dir) {
    if (!this.running || this.mode !== "slope_roll" || !this.state) return;
    this.state.targetX = Math.max(24, Math.min(this.w - 24, this.state.targetX + dir * 32));
    this.audio?.playSnowCrunch();
  }

  triggerPrimaryAction() {
    if (!this.running || !this.state) return;
    if (this.mode === "snow_cannon") {
      this._fireCannonShot();
    } else if (this.mode === "craft_bench") {
      this._strikeNextChiselMark(null, null);
    }
  }

  _initModeState(mode) {
    if (mode === "slope_roll") {
      const items = [];
      for (let i = 0; i < 12; i += 1) {
        items.push({
          x: 28 + ((i * 53 + 17) % (this.w - 56)),
          y: -18 - i * 32,
          isPowder: i % 3 !== 2,
          hit: false
        });
      }
      return {
        duration: 5.8,
        ballX: this.w >> 1,
        targetX: this.w >> 1,
        ballRadius: 7,
        collected: 0,
        bumps: 0,
        items
      };
    }

    if (mode === "craft_bench") {
      const marks = [
        { x: 54, y: 58, phase: 0, done: false, quality: 0 },
        { x: 102, y: 44, phase: 0.55, done: false, quality: 0 },
        { x: 146, y: 66, phase: 1.1, done: false, quality: 0 },
        { x: 188, y: 52, phase: 1.65, done: false, quality: 0 }
      ];
      return {
        duration: 6.4,
        marks,
        sparks: [],
        carvedCount: 0
      };
    }

    // snow_cannon
    return {
      duration: 7.0,
      shotsLeft: 2,
      shotsHit: 0,
      gaugePhase: 0,
      shot: null,
      targets: [
        { x: 172, y: 46, lit: false },
        { x: 204, y: 68, lit: false }
      ]
    };
  }

  _canvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.w;
    const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.h;
    return { x: sx, y: sy };
  }

  _handlePointerDown(e) {
    if (!this.running || !this.state) return;
    const pt = this._canvasCoords(e);

    if (this.mode === "slope_roll") {
      this.state.targetX = Math.max(22, Math.min(this.w - 22, pt.x));
      this.audio?.playSnowCrunch();
      return;
    }

    if (this.mode === "craft_bench") {
      this._strikeNextChiselMark(pt.x, pt.y);
      return;
    }

    if (this.mode === "snow_cannon") {
      this._fireCannonShot();
    }
  }

  _handlePointerMove(e) {
    if (!this.running || this.mode !== "slope_roll" || !this.state) return;
    if (e.buttons > 0 || e.pointerType === "touch") {
      const pt = this._canvasCoords(e);
      this.state.targetX = Math.max(22, Math.min(this.w - 22, pt.x));
    }
  }

  _handleKeyDown(e) {
    if (!this.running || !this.state) return;
    if (this.mode === "slope_roll") {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        this.nudgeSlope(-1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        this.nudgeSlope(1);
      }
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      this.triggerPrimaryAction();
    }
  }

  _strikeNextChiselMark(px, py) {
    const st = this.state;
    if (!st) return;
    let best = null;
    let bestDist = 9999;

    for (const m of st.marks) {
      if (m.done) continue;
      if (px === null || py === null) {
        best = m;
        bestDist = 0;
        break;
      }
      const d = Math.hypot(m.x - px, m.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }

    if (!best || bestDist > 42) return;
    const ringScale = 0.5 + 0.5 * Math.sin(this.elapsed * 4.2 + best.phase);
    const isGreat = ringScale < 0.45;
    best.done = true;
    best.quality = isGreat ? 1.0 : 0.78;
    st.carvedCount += 1;
    this.audio?.playChiselClink(isGreat);

    for (let s = 0; s < 10; s += 1) {
      const ang = Math.random() * Math.PI * 2;
      st.sparks.push({
        x: best.x,
        y: best.y,
        vx: Math.cos(ang) * 42,
        vy: Math.sin(ang) * 42 - 14,
        ttl: 0.35
      });
    }

    if (st.carvedCount >= st.marks.length) {
      const avg = st.marks.reduce((acc, m) => acc + m.quality, 0) / st.marks.length;
      this._finish(Math.max(0.65, Math.min(1, avg)));
    }
  }

  _fireCannonShot() {
    const st = this.state;
    if (!st || st.shot || st.shotsLeft <= 0) return;

    const power = 0.5 + 0.5 * Math.sin(st.gaugePhase);
    // Sweet spot around 0.62..0.92
    const inSweetSpot = power >= 0.56 && power <= 0.95;
    const targetIdx = st.targets[0].lit ? 1 : 0;
    const tgt = st.targets[targetIdx] || st.targets[0];

    st.shotsLeft -= 1;
    st.shot = {
      x0: 36,
      y0: 96,
      x1: inSweetSpot ? tgt.x : tgt.x - 24,
      y1: inSweetSpot ? tgt.y : tgt.y + 22,
      targetIdx,
      hit: inSweetSpot,
      age: 0,
      duration: 0.52
    };
    this.audio?.playSnowCrunch();
  }

  _finish(scoreRatio) {
    if (this.finished) return;
    this.finished = true;
    this.stop();
    const cleanScore = Math.max(0.45, Math.min(1, Number(scoreRatio) || 0.75));
    if (this.onComplete) {
      this.onComplete({ minigameId: this.mode, scoreRatio: cleanScore });
    }
  }

  _loop(nowMs) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._boundLoop);
    const dt = Math.max(0.001, Math.min(0.05, (nowMs - this.lastMs) / 1000));
    this.lastMs = nowMs;
    this.elapsed += dt;

    if (this.mode === "slope_roll") {
      this._updateSlopeRoll(dt);
      this._drawSlopeRoll();
    } else if (this.mode === "craft_bench") {
      this._updateCraftBench(dt);
      this._drawCraftBench();
    } else {
      this._updateSnowCannon(dt);
      this._drawSnowCannon();
    }
  }

  /* ----------------------------------------------------------------------- */
  /* 1. Snowball Slope Roll                                                  */
  /* ----------------------------------------------------------------------- */
  _updateSlopeRoll(dt) {
    const st = this.state;
    st.ballX += (st.targetX - st.ballX) * Math.min(1, dt * 10);
    const speedY = 74;

    for (const it of st.items) {
      it.y += speedY * dt;
      if (!it.hit && Math.abs(it.y - 98) < 12 && Math.abs(it.x - st.ballX) < st.ballRadius + 9) {
        it.hit = true;
        if (it.isPowder) {
          st.collected += 1;
          st.ballRadius = Math.min(13, st.ballRadius + 0.8);
          this.audio?.playSnowCrunch();
        } else {
          st.bumps += 1;
          st.ballRadius = Math.max(6, st.ballRadius - 0.5);
          this.audio?.playSnowballSplat();
        }
      }
    }

    if (this.onStatusText) {
      const left = Math.max(0, Math.ceil(st.duration - this.elapsed));
      this.onStatusText(`Powder Gathered: ${st.collected}  |  ${left}s`);
    }

    if (this.elapsed >= st.duration) {
      const ratio = Math.min(1, 0.55 + st.collected * 0.08 - st.bumps * 0.05);
      this._finish(ratio);
    }
  }

  _drawSlopeRoll() {
    const ctx = this.ctx;
    const st = this.state;
    fillDitheredBand(ctx, 0, 0, this.w, 30, SM_PALETTE.skyCobaltMid, SM_PALETTE.snowLight);
    ctx.fillStyle = SM_PALETTE.snowBright;
    ctx.fillRect(0, 28, this.w, this.h - 28);

    // Scrolling diagonal ski-slope contour lines
    const scroll = Math.floor(this.elapsed * 74) % 24;
    ctx.fillStyle = SM_PALETTE.snowMid;
    for (let y = 32 + scroll; y < this.h; y += 24) {
      ctx.fillRect(16, y, this.w - 32, 1);
    }

    // Pine borders along left & right edges
    ctx.fillStyle = SM_PALETTE.pineDark;
    ctx.fillRect(0, 24, 10, this.h - 24);
    ctx.fillRect(this.w - 10, 24, 10, this.h - 24);

    // Powder drifts & rocks
    for (const it of st.items) {
      if (it.hit || it.y < 24 || it.y > this.h + 8) continue;
      const ix = Math.round(it.x);
      const iy = Math.round(it.y);
      if (it.isPowder) {
        drawShadedPixelSphere(ctx, ix, iy, 5, [SM_PALETTE.iceCyan, SM_PALETTE.snowBright, SM_PALETTE.snowCreamHi]);
      } else {
        drawShadedPixelSphere(ctx, ix, iy, 5, [SM_PALETTE.stoneDark, SM_PALETTE.stoneShadow, SM_PALETTE.stoneLight]);
      }
    }

    // Rolling player snowball
    const bx = Math.round(st.ballX);
    const by = 98;
    drawDitheredOval(ctx, bx + 2, by + Math.round(st.ballRadius) - 1, Math.round(st.ballRadius), 3, SM_PALETTE.snowShadow);
    drawShadedPixelSphere(ctx, bx, by, st.ballRadius, SNOWBALL_RAMP);
  }

  /* ----------------------------------------------------------------------- */
  /* 2. Ice & Wood Craft Bench                                               */
  /* ----------------------------------------------------------------------- */
  _updateCraftBench(dt) {
    const st = this.state;
    for (let i = st.sparks.length - 1; i >= 0; i -= 1) {
      const sp = st.sparks[i];
      sp.ttl -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.ttl <= 0) st.sparks.splice(i, 1);
    }

    if (this.onStatusText) {
      this.onStatusText(`Chisel Marks Carved: ${st.carvedCount} / ${st.marks.length}`);
    }

    if (this.elapsed >= st.duration) {
      const ratio = 0.55 + (st.carvedCount / st.marks.length) * 0.45;
      this._finish(ratio);
    }
  }

  _drawCraftBench() {
    const ctx = this.ctx;
    const st = this.state;
    fillDitheredBand(ctx, 0, 0, this.w, this.h, SM_PALETTE.woodDeep, SM_PALETTE.woodDark);

    // Sculpted alpine ice block resting on timber workbench
    ctx.fillStyle = SM_PALETTE.woodMid;
    ctx.fillRect(16, 20, this.w - 32, this.h - 36);
    ctx.fillStyle = SM_PALETTE.snowDeepShadow;
    ctx.fillRect(30, 26, this.w - 60, this.h - 52);
    ctx.fillStyle = SM_PALETTE.snowLight;
    ctx.fillRect(32, 28, this.w - 64, this.h - 56);
    ctx.fillStyle = SM_PALETTE.iceCyan;
    ctx.fillRect(34, 30, this.w - 68, 4);

    for (const m of st.marks) {
      if (m.done) {
        // Carved starlight gem / coal button
        drawShadedPixelSphere(ctx, m.x, m.y, 5, [SM_PALETTE.amberDeep, SM_PALETTE.amberBright, SM_PALETTE.amberCore]);
        continue;
      }
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4.2 + m.phase);
      const rOuter = 6 + Math.round(pulse * 7);

      // Pulsing frost timing ring
      ctx.fillStyle = pulse < 0.45 ? SM_PALETTE.auroraEmerald : SM_PALETTE.syncCyan;
      ctx.fillRect(m.x - rOuter, m.y, 2, 1);
      ctx.fillRect(m.x + rOuter - 1, m.y, 2, 1);
      ctx.fillRect(m.x, m.y - rOuter, 1, 2);
      ctx.fillRect(m.x, m.y + rOuter - 1, 1, 2);

      // Target cross
      ctx.fillStyle = SM_PALETTE.inkNight;
      ctx.fillRect(m.x - 4, m.y - 1, 9, 3);
      ctx.fillRect(m.x - 1, m.y - 4, 3, 9);
      ctx.fillStyle = SM_PALETTE.amberCore;
      ctx.fillRect(m.x - 1, m.y - 1, 3, 3);
    }

    for (const sp of st.sparks) {
      ctx.fillStyle = SM_PALETTE.iceCyan;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
    }
  }

  /* ----------------------------------------------------------------------- */
  /* 3. Snow-Cannon & Lantern Toss                                           */
  /* ----------------------------------------------------------------------- */
  _updateSnowCannon(dt) {
    const st = this.state;
    st.gaugePhase += dt * 4.3;

    if (st.shot) {
      st.shot.age += dt;
      if (st.shot.age >= st.shot.duration) {
        if (st.shot.hit) {
          st.shotsHit += 1;
          if (st.targets[st.shot.targetIdx]) st.targets[st.shot.targetIdx].lit = true;
          this.audio?.playChiselClink(true);
        } else {
          this.audio?.playSnowballSplat();
        }
        st.shot = null;
        if (st.shotsLeft <= 0 || st.shotsHit >= 2) {
          const ratio = 0.6 + st.shotsHit * 0.2;
          this._finish(ratio);
          return;
        }
      }
    }

    if (this.onStatusText) {
      this.onStatusText(`Lantern Targets Lit: ${st.shotsHit} / 2  |  Tap Canvas or LAUNCH`);
    }

    if (this.elapsed >= st.duration) {
      this._finish(0.6 + st.shotsHit * 0.2);
    }
  }

  _drawSnowCannon() {
    const ctx = this.ctx;
    const st = this.state;
    fillDitheredBand(ctx, 0, 0, this.w, 88, SM_PALETTE.inkNight, SM_PALETTE.inkSlate);
    ctx.fillStyle = SM_PALETTE.snowMid;
    ctx.fillRect(0, 88, this.w, this.h - 88);

    // Brass & timber snow-cannon on left
    ctx.fillStyle = SM_PALETTE.woodDark;
    ctx.fillRect(16, 98, 22, 10);
    drawPixelLine(ctx, 22, 98, 42, 84, SM_PALETTE.royalCloth, 5);
    drawPixelLine(ctx, 22, 97, 42, 83, SM_PALETTE.amberBright, 2);

    // Floating plaza ice-lantern targets on right
    for (const t of st.targets) {
      ctx.fillStyle = SM_PALETTE.ironMid;
      ctx.fillRect(t.x - 6, t.y - 8, 12, 16);
      ctx.fillStyle = t.lit ? SM_PALETTE.amberCore : SM_PALETTE.iceCyan;
      ctx.fillRect(t.x - 4, t.y - 6, 8, 12);
      if (t.lit) {
        ctx.fillStyle = SM_PALETTE.auroraEmerald;
        ctx.fillRect(t.x - 2, t.y - 11, 4, 2);
      }
    }

    // Flying snow-pack projectile
    if (st.shot) {
      const p = Math.min(1, st.shot.age / st.shot.duration);
      const sx = Math.round(st.shot.x0 + (st.shot.x1 - st.shot.x0) * p);
      const sy = Math.round(st.shot.y0 + (st.shot.y1 - st.shot.y0) * p - Math.sin(p * Math.PI) * 32);
      drawShadedPixelSphere(ctx, sx, sy, 4, SNOWBALL_RAMP);
    }

    // Bottom Power Meter Bar with Golden Sweet-Spot Zone
    const barX = 18;
    const barY = 114;
    const barW = this.w - 36;
    ctx.fillStyle = SM_PALETTE.inkDeep;
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 10);
    // Golden sweet-spot zone (56%..95%)
    const sweetX = barX + Math.round(barW * 0.56);
    const sweetW = Math.round(barW * 0.39);
    ctx.fillStyle = SM_PALETTE.amberBright;
    ctx.fillRect(sweetX, barY, sweetW, 8);

    const power = 0.5 + 0.5 * Math.sin(st.gaugePhase);
    const fillW = Math.max(2, Math.round(barW * power));
    ctx.fillStyle = power >= 0.56 && power <= 0.95 ? SM_PALETTE.auroraEmerald : SM_PALETTE.syncCyan;
    ctx.fillRect(barX, barY + 2, fillW, 4);
  }
}
