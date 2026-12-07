/**
 * AQUA-LINE SUNSET '88 — Pseudo-3D OutRun Highway & Scenic Landmark Renderer
 * Renders all 5 authentic 東京湾アクアライン zones at 60fps with retina DPR crispness,
 * responsive projection for both 4:3 iPad/PC and vertical phones, 4-lane gantry portals,
 * Nitro speed-lines, Tokyo Bay reflections, Mt. Fuji, Umihotaru, Undersea Tunnel,
 * Haneda planes, Rainbow Bridge, Tokyo Tower, Shinjuku Neon, and Fireworks!
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  const LANE_LETTERS = ["A", "B", "C", "D"];
  const LANE_CENTERS = [-0.75, -0.25, 0.25, 0.75]; // Normalized across road half-width (-1..1)

  class HighwayRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 960;
      this.height = 460;
      this.dpr = 1;

      // Persistent visual particle pools (nitro sparks, speedlines, fireworks, stars)
      this.stars = [];
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.48,
          r: 0.7 + Math.random() * 1.5,
          twinkle: Math.random() * Math.PI * 2
        });
      }

      this.ships = [
        { x: 0.22, dir: 1, speed: 0.0045, scale: 0.9 },
        { x: 0.78, dir: -1, speed: 0.0032, scale: 0.65 }
      ];

      this.planes = [
        { x: 0.12, y: 0.16, vx: 0.028, vy: 0.006, blink: 0 },
        { x: 0.85, y: 0.11, vx: -0.022, vy: 0.004, blink: 1.5 }
      ];

      this.fireworks = [];
      this.fireworkTimer = 0;
      this.nitroSparks = [];
      this.floatingCallouts = [];

      // Cached road projection metrics for direct lane tap hit-testing
      this.lastHorizonY = 190;
      this.lastRoadBottomHalfW = 420;
      this.lastRoadTopHalfW = 52;
      this.lastCenterX = 480;
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.floor(rect.width);
      this.height = Math.floor(rect.height);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /**
     * Converts a pointer click/tap on the canvas into a lane index (0=A, 1=B, 2=C, 3=D)
     * so students can effortlessly tap any highway lane directly!
     */
    getLaneFromPoint(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (y < this.lastHorizonY - 35) return -1;

      const t = Math.max(0.05, Math.min(1, (y - this.lastHorizonY) / (this.height - this.lastHorizonY)));
      const halfW = this.lastRoadTopHalfW + (this.lastRoadBottomHalfW - this.lastRoadTopHalfW) * t;
      const rel = (x - this.lastCenterX) / Math.max(40, halfW);
      // Generous outer shoulder snap so tapping slightly outside lane A or D still picks A or D!
      const clamped = Math.max(-1, Math.min(0.999, rel));
      return Math.floor((clamped + 1) * 2); // 0..3
    }

    spawnCallout(text, subText, color, decayRate) {
      this.floatingCallouts.push({
        text: text,
        subText: subText || "",
        color: color || "#00f0ff",
        life: 1.0,
        decay: decayRate || 0.72,
        yOffset: 0
      });
    }

    spawnNitroBurst(carX, carY, color) {
      for (let i = 0; i < 26; i++) {
        this.nitroSparks.push({
          x: carX + (Math.random() - 0.5) * 60,
          y: carY - 12 + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 260,
          vy: 70 + Math.random() * 210,
          size: 2.5 + Math.random() * 4.5,
          color: i % 2 === 0 ? color : "#ffffff",
          life: 1
        });
      }
    }

    spawnFirework(audioEngine) {
      const colors = ["#ff2e97", "#00f0ff", "#ffd166", "#38f9d7", "#ff6b4a", "#c084fc"];
      const col = colors[Math.floor(Math.random() * colors.length)];
      const cx = this.width * (0.14 + Math.random() * 0.72);
      const cy = this.height * (0.10 + Math.random() * 0.30);
      const particles = [];
      const count = 28;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const spd = 45 + Math.random() * 110;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          color: i % 3 === 0 ? "#ffffff" : col
        });
      }
      this.fireworks.push(particles);
      if (audioEngine) audioEngine.playFireworkPop();
    }

    updateAmbient(dt, state, audioEngine) {
      // Container ships gliding across Tokyo Bay
      for (let i = 0; i < this.ships.length; i++) {
        const s = this.ships[i];
        s.x += s.dir * s.speed * dt;
        if (s.x > 1.15) s.x = -0.15;
        if (s.x < -0.15) s.x = 1.15;
      }

      // Haneda airliners gliding across twilight sky
      for (let i = 0; i < this.planes.length; i++) {
        const p = this.planes[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x > 1.2 || p.x < -0.2 || p.y > 0.36) {
          p.x = p.vx > 0 ? -0.1 : 1.1;
          p.y = 0.08 + Math.random() * 0.14;
        }
      }

      // Nitro sparks
      for (let i = this.nitroSparks.length - 1; i >= 0; i--) {
        const sp = this.nitroSparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt * 1.9;
        if (sp.life <= 0) this.nitroSparks.splice(i, 1);
      }

      // Floating callouts
      for (let i = this.floatingCallouts.length - 1; i >= 0; i--) {
        const c = this.floatingCallouts[i];
        c.yOffset -= dt * 42;
        c.life -= dt * (c.decay || 0.72);
        if (c.life <= 0) this.floatingCallouts.splice(i, 1);
      }

      // Finale fireworks!
      if (state.zoneId === "finale") {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.spawnFirework(audioEngine);
          this.fireworkTimer = 0.65 + Math.random() * 0.55;
        }
      }
      for (let f = this.fireworks.length - 1; f >= 0; f--) {
        const group = this.fireworks[f];
        let alive = false;
        for (let i = 0; i < group.length; i++) {
          const p = group[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 65 * dt;
          p.vx *= 0.975;
          p.life -= dt * 0.9;
          if (p.life > 0) alive = true;
        }
        if (!alive) this.fireworks.splice(f, 1);
      }
    }

    /**
     * Master 60fps draw routine for the entire Aqua-Line highway viewport.
     */
    render(state, crashAnimator) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const isCompact = w < 560;
      const horizonY = Math.floor(h * (isCompact ? 0.39 : 0.42));
      const centerX = w * 0.5;
      const roadBottomHalfW = Math.min(w * 0.49, isCompact ? w * 0.48 : w * 0.44);
      const roadTopHalfW = Math.max(30, roadBottomHalfW * 0.13);

      this.lastHorizonY = horizonY;
      this.lastRoadBottomHalfW = roadBottomHalfW;
      this.lastRoadTopHalfW = roadTopHalfW;
      this.lastCenterX = centerX;

      const kin = crashAnimator ? crashAnimator.getKinematics() : { shakeX: 0, shakeY: 0, spinAngle: 0, bounceY: 0, carScaleBoost: 1 };

      ctx.save();
      ctx.translate(kin.shakeX, kin.shakeY);

      const zoneId = state.zoneId;
      const isTunnel = zoneId === "tunnel";

      // 1. SKY & DISTANT TOKYO BAY SCENERY (or dark undersea tunnel ceiling!)
      if (isTunnel) {
        this._drawTunnelBackdrop(ctx, w, h, horizonY, state);
      } else {
        this._drawSkyAndLandmarks(ctx, w, h, horizonY, state);
      }

      // 2. PSEUDO-3D 4-LANE AQUA-LINE HIGHWAY SURFACE
      this._drawHighwayRoad(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state, isTunnel);

      // 3. TUNNEL CEILING RIBS & SODIUM LAMPS OR BRIDGE PYLONS / RAINBOW BRIDGE ARCHES
      if (isTunnel) {
        this._drawTunnelArches(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state);
      } else if (zoneId === "umihotaru") {
        this._drawUmihotaruDeck(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state);
      } else if (zoneId === "bridge_start" || zoneId === "bridge_approach") {
        this._drawAquaBridgePylons(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state);
      } else if (zoneId === "bayshore") {
        this._drawRainbowBridgeArches(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state);
      } else if (zoneId === "finale") {
        this._drawFinishArch(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state);
      }

      // 4. OVERHEAD 4-LANE HIGHWAY GANTRY SIGNS ([A] | [B] | [C] | [D])
      if (state.gantryVisible && state.gantryZ > 0.04 && state.gantryZ < 1.18) {
        this._drawGantryAndObstacle(ctx, w, h, horizonY, centerX, roadTopHalfW, roadBottomHalfW, state, crashAnimator);
      }

      // 5. NITRO EXHAUST SPARKS BEHIND CAR
      this._drawNitroSparks(ctx);

      // 6. PLAYER'S CHOSEN 1980s SUPERCAR!
      const carZ = 0.87; // Road plane depth where car drives
      const carY = horizonY + (h - horizonY) * carZ;
      const carRoadHalfW = roadTopHalfW + (roadBottomHalfW - roadTopHalfW) * carZ;
      const carNormX = -0.75 + (state.carLanePos / 3) * 1.5; // Maps lane 0..3 -> -0.75..+0.75
      const carCurveOffset = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - carZ, 2);
      const carX = centerX + carCurveOffset + carNormX * carRoadHalfW;
      const baseCarScale = (isCompact ? 0.68 : 0.98) * (w / (isCompact ? 400 : 940));
      const finalCarScale = Math.max(0.58, Math.min(1.18, baseCarScale)) * kin.carScaleBoost;

      // Save impact point reference for crash triggers
      this.lastCarScreenX = carX;
      this.lastCarScreenY = carY;

      NS.drawCar(ctx, state.car, carX, carY, {
        scale: finalCarScale,
        steer: state.carSteerVisual,
        nitro: state.nitroLevel,
        braking: state.phase === "crash",
        time: state.time,
        speedNorm: Math.min(1, state.speedKmh / 330),
        spinAngle: kin.spinAngle,
        bounceY: kin.bounceY,
        underglowColor: isTunnel ? "#ff9f1c" : (zoneId === "bayshore" || zoneId === "finale" ? "#00f0ff" : null)
      });

      // 7. ANIME 300+ KM/H NITRO SPEED LINES!
      if (state.nitroLevel > 0.12) {
        this._drawSpeedLines(ctx, w, h, state.nitroLevel, state.time, state.car.flameOuter);
      }

      // 8. FULL-SCREEN COMEDIC OBSTACLE CRASH EFFECTS (noodles, VHS glitch, soda cans, Shiba bubble, etc.)
      if (crashAnimator && crashAnimator.active) {
        crashAnimator.drawForegroundEffects(ctx, w, h);
      }

      // 9. FLOATING SCORE / CHECKPOINT CALLOUTS
      this._drawFloatingCallouts(ctx, w, h);

      // 10. IN-CANVAS EXPRESSWAY SIGN & RETRO DIGITAL SPEEDOMETER
      this._drawInCanvasHud(ctx, w, h, state, isCompact);

      ctx.restore();
    }

    // =========================================================================
    // SKY, SUNSET, MT. FUJI, TOKYO BAY, SHIPS, UMIHOTARU, HANEDA, TOKYO TOWER
    // =========================================================================
    _drawSkyAndLandmarks(ctx, w, h, horizonY, state) {
      const z = state.zoneId;
      const t = state.time;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);

      if (z === "bridge_start") {
        // Warm glowing 1988 OutRun golden-magenta sunset!
        skyGrad.addColorStop(0, "#150a30");
        skyGrad.addColorStop(0.32, "#59195e");
        skyGrad.addColorStop(0.65, "#c9386b");
        skyGrad.addColorStop(0.88, "#ff6e48");
        skyGrad.addColorStop(1, "#ffd166");
      } else if (z === "bridge_approach" || z === "umihotaru") {
        // Deeper coral-violet twilight approaching Umihotaru!
        skyGrad.addColorStop(0, "#0b0824");
        skyGrad.addColorStop(0.35, "#3b1354");
        skyGrad.addColorStop(0.70, "#9e2a6b");
        skyGrad.addColorStop(0.92, "#ef5b5b");
        skyGrad.addColorStop(1, "#ffae52");
      } else if (z === "bayshore") {
        // Sparkling Haneda & Rainbow Bridge electric indigo twilight!
        skyGrad.addColorStop(0, "#040717");
        skyGrad.addColorStop(0.42, "#0f1942");
        skyGrad.addColorStop(0.76, "#2c225c");
        skyGrad.addColorStop(1, "#8c2d6e");
      } else {
        // Finale: Shinjuku Neon & Tokyo Tower Midnight City Pop Glow!
        skyGrad.addColorStop(0, "#030512");
        skyGrad.addColorStop(0.45, "#0d1236");
        skyGrad.addColorStop(0.82, "#2f1754");
        skyGrad.addColorStop(1, "#a82468");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Twinkling stars (subtle at sunset, brilliant at twilight/Tokyo!)
      const starOpacity = z === "bridge_start" ? 0.25 : (z === "bridge_approach" ? 0.45 : 0.92);
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        const tw = 0.45 + 0.55 * Math.sin(t * 2.6 + st.twinkle);
        ctx.fillStyle = "rgba(255, 250, 240, " + (starOpacity * tw) + ")";
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * horizonY * 1.9, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // OutRun Sliced Sunset Sun (Zones 1A & 1B & Umihotaru!)
      if (z === "bridge_start" || z === "bridge_approach" || z === "umihotaru") {
        const sunR = Math.min(w, h) * 0.16;
        const sunX = w * 0.52;
        const sunY = horizonY - sunR * (z === "bridge_start" ? 0.52 : 0.26);

        // Warm atmospheric sunset halo
        const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.5);
        halo.addColorStop(0, "rgba(255, 210, 102, 0.55)");
        halo.addColorStop(0.5, "rgba(255, 92, 114, 0.22)");
        halo.addColorStop(1, "rgba(255, 92, 114, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Retro sliced sun disc clipped above horizon
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, horizonY);
        ctx.clip();

        const sunG = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
        sunG.addColorStop(0, "#fff49c");
        sunG.addColorStop(0.45, "#ff9e44");
        sunG.addColorStop(1, "#ff2e7a");
        ctx.fillStyle = sunG;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();

        // Iconic 80s City Pop horizontal sun scan-cuts in lower half
        ctx.fillStyle = z === "bridge_start" ? "#ff774e" : "#c83b69";
        for (let s = 0; s < 5; s++) {
          const sliceY = sunY + sunR * (0.14 + s * 0.16);
          const sliceH = 1.6 + s * 1.1;
          ctx.fillRect(sunX - sunR - 2, sliceY, sunR * 2 + 4, sliceH);
        }
        ctx.restore();

        // Iconic Distant 富士山 (Mt. Fuji) Silhouette on the left horizon!
        this._drawMtFuji(ctx, w * 0.22, horizonY, Math.min(w * 0.26, 220), horizonY * 0.42);

        // Growing 海ほたる (Umihotaru) Floating Island Cruise Deck on right horizon in 1B!
        if (z === "bridge_approach" || z === "umihotaru") {
          const islandScale = z === "umihotaru" ? 1.45 : (0.55 + ((state.questionIndex - 5) / 5) * 0.55);
          this._drawDistantUmihotaru(ctx, w * 0.72, horizonY, islandScale, t);
        }
      }

      // Haneda Airliners + Odaiba Ferris Wheel + Distant Rainbow Bridge + Tokyo Tower in Zone 3!
      if (z === "bayshore") {
        this._drawHanedaAndSkyline(ctx, w, horizonY, t);
        this._drawTokyoTower(ctx, w * 0.62, horizonY, 0.55, t);
      }

      // Grand Finale Panorama: Glowing 東京タワー + 新宿ネオン Skyscrapers + Fireworks!
      if (z === "finale") {
        this._drawShinjukuNeonSkyline(ctx, w, horizonY, t);
        this._drawTokyoTower(ctx, w * 0.50, horizonY, 1.12, t);
        this._drawFireworks(ctx);
      }

      // SHIMMERING TOKYO BAY WATER (flanking both sides of the elevated highway!)
      const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      if (z === "bridge_start" || z === "bridge_approach" || z === "umihotaru") {
        waterGrad.addColorStop(0, "#7a2356");
        waterGrad.addColorStop(0.28, "#291445");
        waterGrad.addColorStop(1, "#0b0921");
      } else {
        waterGrad.addColorStop(0, "#141d48");
        waterGrad.addColorStop(0.35, "#09102b");
        waterGrad.addColorStop(1, "#040714");
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Shimmering water light ripples across Tokyo Bay!
      ctx.save();
      const shimmerCol = (z === "bayshore" || z === "finale") ? "rgba(0, 240, 255, " : "rgba(255, 198, 108, ";
      for (let i = 0; i < 24; i++) {
        const depth = (i + ((t * 1.6) % 1)) / 24;
        const wy = horizonY + Math.pow(depth, 1.8) * (h - horizonY) * 0.85;
        const rw = 24 + depth * 110;
        const waveShift = Math.sin(t * 2.5 + i * 1.4) * (16 + depth * 28);
        ctx.fillStyle = shimmerCol + (0.34 - depth * 0.24) + ")";
        ctx.fillRect(w * 0.52 - rw * 0.5 + waveShift, wy, rw, 1.5 + depth * 2.5);
        // Side neon reflections in Tokyo twilight
        if (z === "bayshore" || z === "finale") {
          ctx.fillStyle = "rgba(255, 46, 151, " + (0.22 - depth * 0.15) + ")";
          ctx.fillRect(w * 0.14 + waveShift * 0.6, wy, rw * 0.65, 1.5 + depth * 1.5);
          ctx.fillRect(w * 0.82 - waveShift * 0.6, wy, rw * 0.65, 1.5 + depth * 1.5);
        }
      }
      ctx.restore();

      // Gliding Container Ships on Tokyo Bay during Sunset Bridge zones!
      if (z === "bridge_start" || z === "bridge_approach") {
        for (let i = 0; i < this.ships.length; i++) {
          const sh = this.ships[i];
          const sx = sh.x * w;
          const sy = horizonY + 8 + i * 12;
          this._drawContainerShip(ctx, sx, sy, sh.scale * (w < 560 ? 0.68 : 1), sh.dir, t);
        }
      }
    }

    _drawMtFuji(ctx, cx, baseY, width, height) {
      ctx.save();
      // Main iconic symmetrical volcanic cone
      const fg = ctx.createLinearGradient(cx, baseY - height, cx, baseY);
      fg.addColorStop(0, "#41245c");
      fg.addColorStop(0.55, "#2b1647");
      fg.addColorStop(1, "#1c0f36");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.72, baseY);
      ctx.quadraticCurveTo(cx - width * 0.28, baseY - height * 0.35, cx - width * 0.11, baseY - height);
      ctx.lineTo(cx + width * 0.11, baseY - height);
      ctx.quadraticCurveTo(cx + width * 0.28, baseY - height * 0.35, cx + width * 0.72, baseY);
      ctx.closePath();
      ctx.fill();

      // Sunset-pink illuminated snowcap!
      const snowG = ctx.createLinearGradient(cx, baseY - height, cx, baseY - height * 0.56);
      snowG.addColorStop(0, "#ffe4ec");
      snowG.addColorStop(1, "#ff99b8");
      ctx.fillStyle = snowG;
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.11, baseY - height);
      ctx.lineTo(cx + width * 0.11, baseY - height);
      ctx.lineTo(cx + width * 0.23, baseY - height * 0.62);
      ctx.lineTo(cx + width * 0.10, baseY - height * 0.70);
      ctx.lineTo(cx + width * 0.02, baseY - height * 0.58);
      ctx.lineTo(cx - width * 0.08, baseY - height * 0.70);
      ctx.lineTo(cx - width * 0.22, baseY - height * 0.63);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawContainerShip(ctx, x, y, sc, dir, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc * dir, sc);
      // Hull
      ctx.fillStyle = "#141024";
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-48, -9);
      ctx.lineTo(44, -9);
      ctx.lineTo(38, 0);
      ctx.closePath();
      ctx.fill();
      // Bridge tower
      ctx.fillStyle = "#2b2042";
      ctx.fillRect(-34, -22, 12, 13);
      // Colorful container stacks
      const cCols = ["#e63946", "#00b4d8", "#f4a261", "#2a9d8f"];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cCols[i % cCols.length];
        ctx.fillRect(-16 + i * 13, -16, 11, 7);
      }
      // Glowing cabin window lights
      ctx.fillStyle = Math.sin(t * 4) > 0 ? "#ffd166" : "#fffbeb";
      ctx.fillRect(-31, -19, 6, 2.5);
      ctx.restore();
    }

    _drawDistantUmihotaru(ctx, cx, baseY, sc, t) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(sc, sc);
      // Iconic cruise-ship shaped floating island silhouette!
      ctx.fillStyle = "#191536";
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.lineTo(-56, -16);
      ctx.lineTo(48, -16);
      ctx.lineTo(66, -4);
      ctx.lineTo(60, 0);
      ctx.closePath();
      ctx.fill();
      // Upper neon-lit observation decks
      ctx.fillStyle = "#262052";
      ctx.fillRect(-38, -28, 72, 12);
      ctx.fillRect(-18, -37, 36, 9);
      // Glowing neon deck strips
      ctx.fillStyle = "#00f0ff";
      ctx.fillRect(-52, -13, 98, 2.5);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-34, -24, 64, 2.5);
      // Lighthouse/beacon twinkle
      if (Math.floor(t * 4) % 2 === 0) {
        ctx.fillStyle = "#ff2e97";
        ctx.beginPath();
        ctx.arc(0, -40, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawHanedaAndSkyline(ctx, w, horizonY, t) {
      // Distant Tokyo waterfront skyscrapers
      ctx.fillStyle = "#0a102b";
      const buildings = [
        [0.04, 28, 42], [0.09, 22, 60], [0.14, 30, 36], [0.22, 24, 52],
        [0.72, 26, 48], [0.78, 32, 74], [0.85, 24, 54], [0.91, 28, 66]
      ];
      buildings.forEach(function (b) {
        const bx = b[0] * w;
        const bw = b[1];
        const bh = b[2];
        ctx.fillStyle = "#0b112c";
        ctx.fillRect(bx, horizonY - bh, bw, bh);
        // Sparkling office windows
        ctx.fillStyle = "rgba(255, 224, 130, 0.55)";
        for (let wy = horizonY - bh + 6; wy < horizonY - 6; wy += 8) {
          for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
            if ((Math.floor(wx + wy) % 3) !== 0) {
              ctx.fillRect(wx, wy, 3, 4);
            }
          }
        }
      });

      // Glowing Odaiba Ferris Wheel on left waterfront!
      const fx = w * 0.29;
      const fy = horizonY - 34;
      const fr = 24;
      ctx.save();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ff2e97";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = t * 0.4 + (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr);
        ctx.stroke();
      }
      ctx.restore();

      // Animated Haneda Airport Airliners with blinking wingtip strobes!
      for (let i = 0; i < this.planes.length; i++) {
        const p = this.planes[i];
        const px = p.x * w;
        const py = p.y * horizonY * 1.4;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(p.vx > 0 ? 1 : -1, 1);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(-10, -1.5, 20, 3);
        ctx.beginPath();
        ctx.moveTo(-2, -1.5);
        ctx.lineTo(-8, -7);
        ctx.lineTo(2, -1.5);
        ctx.fill();
        // Blinking strobe light
        const strobe = Math.sin(t * 9 + p.blink) > 0.3;
        ctx.fillStyle = strobe ? "#ff2e63" : "#38f9d7";
        ctx.beginPath();
        ctx.arc(0, 0, strobe ? 2.8 : 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawShinjukuNeonSkyline(ctx, w, horizonY, t) {
      // Rich 1988 Shinjuku City Pop skyline with glowing kanji neon billboards!
      const towers = [
        { x: 0.03, w: 48, h: 125, neon: "新宿", col: "#ff2e97" },
        { x: 0.11, w: 42, h: 155, neon: "88", col: "#00f0ff" },
        { x: 0.19, w: 54, h: 110, neon: "東京", col: "#ffd166" },
        { x: 0.29, w: 40, h: 138, neon: "珈琲", col: "#38f9d7" },
        { x: 0.65, w: 46, h: 142, neon: "音盤", col: "#ff2e97" },
        { x: 0.74, w: 56, h: 162, neon: "夜景", col: "#00f0ff" },
        { x: 0.84, w: 44, h: 122, neon: "湾岸", col: "#ffd166" },
        { x: 0.92, w: 48, h: 136, neon: "夢", col: "#c084fc" }
      ];
      const scaleH = Math.min(1, horizonY / 190);
      towers.forEach(function (tw, idx) {
        const bx = tw.x * w;
        const bw = tw.w * (w < 560 ? 0.65 : 1);
        const bh = tw.h * scaleH;
        ctx.fillStyle = idx % 2 === 0 ? "#0c102e" : "#14143a";
        ctx.fillRect(bx, horizonY - bh, bw, bh);
        // Lit windows grid
        ctx.fillStyle = "rgba(255, 228, 150, 0.5)";
        for (let wy = horizonY - bh + 8; wy < horizonY - 8; wy += 9) {
          for (let wx = bx + 5; wx < bx + bw - 6; wx += 8) {
            if (((wx + wy + idx) % 5) !== 0) {
              ctx.fillRect(wx, wy, 4, 4.5);
            }
          }
        }
        // Vertical City Pop neon kanji sign!
        const pulse = 0.8 + Math.sin(t * 4 + idx) * 0.2;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = tw.col;
        ctx.lineWidth = 1.6;
        ctx.fillStyle = "rgba(8, 10, 26, 0.85)";
        ctx.fillRect(bx + bw * 0.25, horizonY - bh + 12, 18, 36);
        ctx.strokeRect(bx + bw * 0.25, horizonY - bh + 12, 18, 36);
        ctx.fillStyle = tw.col;
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(tw.neon.charAt(0), bx + bw * 0.25 + 9, horizonY - bh + 27);
        if (tw.neon.length > 1) {
          ctx.fillText(tw.neon.charAt(1), bx + bw * 0.25 + 9, horizonY - bh + 42);
        }
        ctx.restore();
      });
    }

    _drawTokyoTower(ctx, cx, baseY, sc, t) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(sc, sc);

      // Warm iconic vermilion-orange aura around 東京タワー!
      const aura = ctx.createRadialGradient(0, -85, 8, 0, -85, 115);
      aura.addColorStop(0, "rgba(255, 102, 42, 0.55)");
      aura.addColorStop(0.6, "rgba(255, 46, 151, 0.16)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -85, 115, 0, Math.PI * 2);
      ctx.fill();

      // Tower silhouette lattice legs & alternating red-orange/white bands!
      const h = 152;
      ctx.lineWidth = 3.2;
      // Left & right sweeping curved tower legs
      ctx.strokeStyle = "#ff4e26";
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.quadraticCurveTo(-15, -55, -3.5, -h);
      ctx.moveTo(36, 0);
      ctx.quadraticCurveTo(15, -55, 3.5, -h);
      ctx.stroke();

      // Arch base cutaway
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI, 0);
      ctx.stroke();

      // Alternating illuminated white & red-orange horizontal truss bands
      const bands = [
        [-22, 24, "#ffffff"], [-42, 18, "#ff4e26"], [-62, 14, "#ffffff"],
        [-84, 11, "#ff4e26"], [-104, 8, "#ffffff"], [-124, 6, "#ff4e26"]
      ];
      bands.forEach(function (b) {
        ctx.strokeStyle = b[2];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-b[1], b[0]);
        ctx.lineTo(b[1], b[0]);
        ctx.stroke();
      });

      // Main Observation Deck & Top Deck glowing warmly!
      ctx.fillStyle = "#ffe599";
      ctx.fillRect(-16, -68, 32, 9);
      ctx.fillRect(-9, -112, 18, 7);

      // Spire antenna + blinking red aircraft warning beacon
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(0, -h - 22);
      ctx.stroke();
      if (Math.sin(t * 6) > -0.2) {
        ctx.fillStyle = "#ff1e42";
        ctx.beginPath();
        ctx.arc(0, -h - 23, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFireworks(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let f = 0; f < this.fireworks.length; f++) {
        const group = this.fireworks[f];
        for (let i = 0; i < group.length; i++) {
          const p = group[i];
          if (p.life <= 0) continue;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2 + p.life * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // =========================================================================
    // UNDERSEA TUNNEL BACKDROP & ARCHED SODIUM LAMPS (海底トンネル)
    // =========================================================================
    _drawTunnelBackdrop(ctx, w, h, horizonY, state) {
      // Deep sleek undersea concrete ceiling & walls
      const bg = ctx.createRadialGradient(w * 0.5, horizonY + 10, 12, w * 0.5, horizonY, w * 0.72);
      bg.addColorStop(0, "#3b2314"); // Distant warm orange sodium glow at vanishing point!
      bg.addColorStop(0.28, "#1b1724");
      bg.addColorStop(1, "#080912");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle glowing vanishing tunnel mouth ahead
      const glow = ctx.createRadialGradient(w * 0.5, horizonY + 4, 4, w * 0.5, horizonY + 4, 92);
      glow.addColorStop(0, "rgba(255, 168, 56, 0.55)");
      glow.addColorStop(1, "rgba(255, 168, 56, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(w * 0.5, horizonY + 4, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawTunnelArches(ctx, w, h, horizonY, centerX, topHW, botHW, state) {
      // 9 whipping curved concrete tunnel ribs + glowing orange sodium ceiling lights!
      const ribCount = 9;
      const scroll = (state.distance * 0.14) % 1;

      for (let i = 0; i < ribCount; i++) {
        const linear = (i + scroll) / ribCount;
        const z = Math.pow(linear, 2.05); // Perspective depth 0 (far) -> 1 (near)
        if (z < 0.03) continue;

        const yBase = horizonY + (h - horizonY) * z;
        const halfW = topHW + (botHW - topHW) * z;
        const curveX = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z, 2);
        const cx = centerX + curveX;
        const archR = halfW * 1.18;

        // Concrete structural tunnel arch rib
        ctx.save();
        ctx.strokeStyle = "rgba(42, 47, 68, " + (0.28 + z * 0.65) + ")";
        ctx.lineWidth = Math.max(2, 18 * z);
        ctx.beginPath();
        ctx.arc(cx, yBase - halfW * 0.14, archR, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();

        // Warm glowing orange sodium ceiling lamp whipping overhead!
        const lampY = yBase - halfW * 0.14 - archR * 0.94;
        const lampW = Math.max(10, 56 * z);
        const lampH = Math.max(3, 10 * z);

        // Sodium amber light halo
        ctx.globalCompositeOperation = "lighter";
        const lg = ctx.createRadialGradient(cx, lampY, 2, cx, lampY, lampW * 1.65);
        lg.addColorStop(0, "rgba(255, 185, 72, " + (0.55 * z + 0.15) + ")");
        lg.addColorStop(1, "rgba(255, 115, 20, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(cx, lampY, lampW * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Bright orange lamp bulb bar
        ctx.fillStyle = "#ffd180";
        ctx.fillRect(cx - lampW * 0.5, lampY - lampH * 0.5, lampW, lampH);

        // Emergency exit glowing green wall plaque (`非常口`) on alternating ribs!
        if (i % 3 === 0 && z > 0.18) {
          const signX = cx + halfW * 1.08;
          const signY = yBase - halfW * 0.26;
          const sw = Math.max(8, 22 * z);
          const sh = Math.max(5, 12 * z);
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = "#10b981";
          ctx.fillRect(signX - sw * 0.5, signY - sh * 0.5, sw, sh);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(signX - sw * 0.25, signY - sh * 0.25, sw * 0.5, sh * 0.5);
        }
        ctx.restore();
      }
    }

    // =========================================================================
    // PSEUDO-3D 4-LANE HIGHWAY ROAD SURFACE
    // =========================================================================
    _drawHighwayRoad(ctx, w, h, horizonY, centerX, topHW, botHW, state, isTunnel) {
      const strips = 68;
      const roadH = h - horizonY;
      const stripeScroll = state.distance * 0.55;

      for (let i = 0; i < strips; i++) {
        const z1 = Math.pow(i / strips, 1.85);
        const z2 = Math.pow((i + 1) / strips, 1.85);
        const y1 = horizonY + roadH * z1;
        const y2 = horizonY + roadH * z2 + 0.9; // slight overlap eliminates hairline seams

        const hw1 = topHW + (botHW - topHW) * z1;
        const hw2 = topHW + (botHW - topHW) * z2;

        const c1 = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z1, 2);
        const c2 = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z2, 2);
        const x1 = centerX + c1;
        const x2 = centerX + c2;

        // Alternating road band index for crisp high-speed depth perception
        const band = Math.floor((1 / Math.max(0.035, z2)) * 2.2 + stripeScroll) % 2 === 0;

        // Outer concrete bridge deck / shoulder edge
        const deckW1 = hw1 * 1.13;
        const deckW2 = hw2 * 1.13;
        ctx.fillStyle = isTunnel
          ? (band ? "#25293d" : "#1d2030")
          : (band ? "#3a3654" : "#2d2945");
        ctx.beginPath();
        ctx.moveTo(x1 - deckW1, y1);
        ctx.lineTo(x1 + deckW1, y1);
        ctx.lineTo(x2 + deckW2, y2);
        ctx.lineTo(x2 - deckW2, y2);
        ctx.closePath();
        ctx.fill();

        // Alternating OutRun curb rumble stripes (cyan/pink in night, red/white on sunset bridge, amber/dark in tunnel)
        const curbW1 = hw1 * 1.045;
        const curbW2 = hw2 * 1.045;
        if (isTunnel) {
          ctx.fillStyle = band ? "#ff9f1c" : "#181a24";
        } else if (state.zoneId === "bayshore" || state.zoneId === "finale") {
          ctx.fillStyle = band ? "#00f0ff" : "#ff2e97";
        } else {
          ctx.fillStyle = band ? "#ff3b6b" : "#f8fafc";
        }
        ctx.beginPath();
        ctx.moveTo(x1 - curbW1, y1);
        ctx.lineTo(x1 + curbW1, y1);
        ctx.lineTo(x2 + curbW2, y2);
        ctx.lineTo(x2 - curbW2, y2);
        ctx.closePath();
        ctx.fill();

        // Main 4-lane glossy asphalt highway surface
        ctx.fillStyle = isTunnel
          ? (band ? "#1d1a26" : "#171420")
          : (band ? "#231e36" : "#1b172b");
        ctx.beginPath();
        ctx.moveTo(x1 - hw1, y1);
        ctx.lineTo(x1 + hw1, y1);
        ctx.lineTo(x2 + hw2, y2);
        ctx.lineTo(x2 - hw2, y2);
        ctx.closePath();
        ctx.fill();

        // Subtle luminous target-lane guide illumination (highlights active lane 0..3!)
        const laneIdx = state.targetLane;
        const lLeftNorm = -1 + laneIdx * 0.5;
        const lRightNorm = lLeftNorm + 0.5;
        ctx.fillStyle = state.nitroLevel > 0.2
          ? "rgba(0, 240, 255, " + (0.14 + z2 * 0.16) + ")"
          : "rgba(56, 249, 215, " + (0.06 + z2 * 0.11) + ")";
        ctx.beginPath();
        ctx.moveTo(x1 + hw1 * lLeftNorm, y1);
        ctx.lineTo(x1 + hw1 * lRightNorm, y1);
        ctx.lineTo(x2 + hw2 * lRightNorm, y2);
        ctx.lineTo(x2 + hw2 * lLeftNorm, y2);
        ctx.closePath();
        ctx.fill();

        // 3 interior lane dividers creating 4 crisp wide lanes ([A] | [B] | [C] | [D])
        if (band) {
          const dividerNorms = [-0.5, 0, 0.5];
          ctx.fillStyle = isTunnel ? "rgba(255, 196, 102, 0.72)" : "rgba(248, 250, 252, 0.72)";
          for (let d = 0; d < 3; d++) {
            const dn = dividerNorms[d];
            const lw1 = Math.max(1, hw1 * 0.015);
            const lw2 = Math.max(1.5, hw2 * 0.015);
            ctx.beginPath();
            ctx.moveTo(x1 + hw1 * dn - lw1, y1);
            ctx.lineTo(x1 + hw1 * dn + lw1, y1);
            ctx.lineTo(x2 + hw2 * dn + lw2, y2);
            ctx.lineTo(x2 + hw2 * dn - lw2, y2);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Painted glowing highway lane letters ("A", "B", "C", "D") on the road near bottom
      // so students can tap ANY lane effortlessly!
      const labelZ = 0.73;
      const labelY = horizonY + roadH * labelZ;
      const labelHW = topHW + (botHW - topHW) * labelZ;
      const labelCurve = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - labelZ, 2);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const fontSize = Math.max(14, Math.min(24, Math.floor(labelHW * 0.075)));
      ctx.font = "900 " + fontSize + "px 'Trebuchet MS', sans-serif";
      for (let i = 0; i < 4; i++) {
        const lx = centerX + labelCurve + LANE_CENTERS[i] * labelHW;
        const isSel = i === state.targetLane;
        const isTried = state.triedWrongLanes && state.triedWrongLanes.indexOf(i) !== -1;
        ctx.fillStyle = isTried
          ? "rgba(255, 68, 102, 0.45)"
          : (isSel ? "rgba(56, 249, 215, 0.65)" : "rgba(255, 255, 255, 0.22)");
        ctx.fillText(LANE_LETTERS[i], lx, labelY);
      }
      ctx.restore();
    }

    // =========================================================================
    // SCENIC ROADSIDE STRUCTURES (Bridge Pylons, Umihotaru, Rainbow Bridge, Finish)
    // =========================================================================
    _drawAquaBridgePylons(ctx, w, h, horizonY, centerX, topHW, botHW, state) {
      const postCount = 6;
      const scroll = (state.distance * 0.08) % 1;
      for (let i = 0; i < postCount; i++) {
        const linear = (i + scroll) / postCount;
        const z = Math.pow(linear, 2.1);
        if (z < 0.04) continue;
        const y = horizonY + (h - horizonY) * z;
        const hw = topHW + (botHW - topHW) * z;
        const cx = centerX + Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z, 2);
        const poleH = 22 + z * 115;

        // Sleek elevated Aqua-Bridge streetlamps on both guardrails!
        [-1, 1].forEach(function (side) {
          const px = cx + side * hw * 1.13;
          ctx.strokeStyle = "rgba(215, 224, 245, " + (0.35 + z * 0.6) + ")";
          ctx.lineWidth = Math.max(1.5, 4.5 * z);
          ctx.beginPath();
          ctx.moveTo(px, y);
          ctx.lineTo(px, y - poleH);
          ctx.lineTo(px - side * (8 + z * 20), y - poleH - 3 * z);
          ctx.stroke();

          // Warm sodium sunset streetlight orb
          ctx.fillStyle = "#ffe599";
          ctx.beginPath();
          ctx.arc(px - side * (8 + z * 20), y - poleH - 2 * z, Math.max(1.8, 4.5 * z), 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    _drawUmihotaruDeck(ctx, w, h, horizonY, centerX, topHW, botHW, state) {
      // Glowing Neon Floating Island Checkpoint Arch & Turbo Pad!
      const z = Math.min(1.05, Math.max(0.15, state.umihotaruZ || 0.55));
      const y = horizonY + (h - horizonY) * z;
      const hw = topHW + (botHW - topHW) * z;
      const cx = centerX;

      // Glowing Cyan/Gold Turbo Chevron Pad across all 4 lanes!
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(0, 240, 255, 0.45)";
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.95, y);
      ctx.lineTo(cx + hw * 0.95, y);
      ctx.lineTo(cx + hw * 0.85, y - 24 * z);
      ctx.lineTo(cx - hw * 0.85, y - 24 * z);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Overhead Neon Umihotaru PA Cruise Arch!
      const archH = 145 * z;
      ctx.save();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = Math.max(3, 8 * z);
      ctx.beginPath();
      ctx.moveTo(cx - hw * 1.15, y);
      ctx.lineTo(cx - hw * 1.15, y - archH);
      ctx.lineTo(cx + hw * 1.15, y - archH);
      ctx.lineTo(cx + hw * 1.15, y);
      ctx.stroke();

      // Illuminated Umihotaru Signboard
      const bw = hw * 1.75;
      const bh = Math.max(24, 48 * z);
      ctx.fillStyle = "rgba(10, 18, 44, 0.92)";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = Math.max(2, 3.5 * z);
      ctx.fillRect(cx - bw * 0.5, y - archH - bh * 0.4, bw, bh);
      ctx.strokeRect(cx - bw * 0.5, y - archH - bh * 0.4, bw, bh);

      ctx.fillStyle = "#ffd166";
      ctx.font = "900 " + Math.max(12, Math.floor(24 * z)) + "px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("海ほたる PA · MIDWAY CLEAR!", cx, y - archH + bh * 0.1);
      ctx.restore();
    }

    _drawRainbowBridgeArches(ctx, w, h, horizonY, centerX, topHW, botHW, state) {
      // Iconic white illuminated Rainbow Bridge suspension towers & glowing rainbow cables!
      const count = 4;
      const scroll = (state.distance * 0.05) % 1;
      for (let i = 0; i < count; i++) {
        const linear = (i + scroll) / count;
        const z = Math.pow(linear, 2.15);
        if (z < 0.05) continue;
        const y = horizonY + (h - horizonY) * z;
        const hw = topHW + (botHW - topHW) * z;
        const cx = centerX + Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z, 2);
        const towerH = 42 + z * 190;

        ctx.save();
        // Twin white illuminated bridge towers
        ctx.strokeStyle = "rgba(235, 245, 255, " + (0.3 + z * 0.65) + ")";
        ctx.lineWidth = Math.max(2.5, 9 * z);
        ctx.beginPath();
        ctx.moveTo(cx - hw * 1.15, y);
        ctx.lineTo(cx - hw * 1.15, y - towerH);
        ctx.moveTo(cx + hw * 1.15, y);
        ctx.lineTo(cx + hw * 1.15, y - towerH);
        // Crossbeam
        ctx.moveTo(cx - hw * 1.15, y - towerH * 0.85);
        ctx.lineTo(cx + hw * 1.15, y - towerH * 0.85);
        ctx.stroke();

        // Rainbow LED accent dots across the crossbeam!
        const rCols = ["#ff2e97", "#ff9f1c", "#ffd166", "#38f9d7", "#00f0ff"];
        for (let r = 0; r < 5; r++) {
          const rx = cx - hw * 0.8 + (r / 4) * (hw * 1.6);
          ctx.fillStyle = rCols[r];
          ctx.beginPath();
          ctx.arc(rx, y - towerH * 0.85, Math.max(1.8, 4.2 * z), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawFinishArch(ctx, w, h, horizonY, centerX, topHW, botHW, state) {
      const z = 0.42;
      const y = horizonY + (h - horizonY) * z;
      const hw = topHW + (botHW - topHW) * z;
      const archH = 115 * z + 28;
      ctx.save();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(centerX - hw * 1.12, y);
      ctx.lineTo(centerX - hw * 1.12, y - archH);
      ctx.lineTo(centerX + hw * 1.12, y - archH);
      ctx.lineTo(centerX + hw * 1.12, y);
      ctx.stroke();

      ctx.fillStyle = "rgba(15, 10, 35, 0.92)";
      ctx.fillRect(centerX - hw * 0.95, y - archH - 18, hw * 1.9, 34);
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(centerX - hw * 0.95, y - archH - 18, hw * 1.9, 34);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 16px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("東京到着 · FINISH!", centerX, y - archH - 1);
      ctx.restore();
    }

    // =========================================================================
    // GIANT OVERHEAD AQUA-LINE HIGHWAY GANTRY SIGNS ([A] | [B] | [C] | [D])
    // =========================================================================
    _drawGantryAndObstacle(ctx, w, h, horizonY, centerX, topHW, botHW, state, crashAnimator) {
      const z = state.gantryZ;
      const roadH = h - horizonY;
      const yBase = horizonY + roadH * z;
      const hw = topHW + (botHW - topHW) * z;
      const curveX = Math.sin(state.roadCurvePhase) * state.roadCurveAmp * Math.pow(1 - z, 2);
      const cx = centerX + curveX;

      const pillarH = Math.max(52, 165 * z);
      const trussY = yBase - pillarH;

      // 1. If a comedic obstacle is revealed behind a wrong lane sign, draw it ON the road!
      if (state.revealedObstacle && state.revealedObstacleLane >= 0) {
        const obsX = cx + LANE_CENTERS[state.revealedObstacleLane] * hw;
        const obsScale = Math.max(0.28, z * (w < 560 ? 0.72 : 1.05));
        const obsCrashTime = crashAnimator && crashAnimator.active ? crashAnimator.elapsed : 0;
        if (crashAnimator) {
          crashAnimator.drawObstacleSprite(ctx, state.revealedObstacle.id, obsX, yBase + 4, obsScale, obsCrashTime);
        }
      }

      // 2. Steel Expressway Overhead Truss Frame
      ctx.save();
      const steelW = Math.max(3, 10 * z);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = Math.max(1, 1.8 * z);

      // Left & right support pillars
      ctx.fillRect(cx - hw * 1.12 - steelW * 0.5, trussY, steelW, pillarH);
      ctx.fillRect(cx + hw * 1.12 - steelW * 0.5, trussY, steelW, pillarH);

      // Horizontal overhead girder truss
      const trussH = Math.max(6, 15 * z);
      ctx.fillRect(cx - hw * 1.14, trussY, hw * 2.28, trussH);
      ctx.strokeRect(cx - hw * 1.14, trussY, hw * 2.28, trussH);

      // 3. Four Giant Glowing Aqua-Line Overhead Lane Signs ([A], [B], [C], [D])!
      const signW = hw * 0.44;
      const signH = Math.max(22, 54 * z);
      const signY = trussY - signH * 0.12;

      for (let i = 0; i < 4; i++) {
        const sx = cx + LANE_CENTERS[i] * hw;
        const isSelected = i === state.targetLane;
        const isTriedWrong = state.triedWrongLanes && state.triedWrongLanes.indexOf(i) !== -1;
        const isClearFlash = state.gantryResult === "correct" && i === state.committedLane;
        const isCrashFlash = state.gantryResult === "wrong" && i === state.committedLane;

        // Authentic Japanese Expressway Dark Emerald Signboard -> flashes Cyan on Clear, Red on Crash!
        let bgCol = "#064e3b";
        let borderCol = "#a7f3d0";
        let textCol = "#ffffff";

        if (isClearFlash) {
          bgCol = "#00c8ff";
          borderCol = "#ffffff";
          textCol = "#031524";
        } else if (isCrashFlash || isTriedWrong) {
          bgCol = "#7f1d1d";
          borderCol = "#ff4d6d";
          textCol = "#fecdd3";
        } else if (isSelected) {
          bgCol = "#047857";
          borderCol = "#38f9d7";
          textCol = "#ffffff";
        }

        // Glow halo behind selected or clear sign
        if (isSelected || isClearFlash || isCrashFlash) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = isCrashFlash ? "rgba(255, 46, 99, 0.35)" : "rgba(0, 240, 255, 0.32)";
          ctx.fillRect(sx - signW * 0.54, signY - signH * 0.08, signW * 1.08, signH * 1.16);
          ctx.restore();
        }

        // Main signboard box
        ctx.fillStyle = bgCol;
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = Math.max(1.5, (isSelected ? 3.5 : 2.0) * z);
        ctx.beginPath();
        ctx.roundRect(sx - signW * 0.5, signY, signW, signH, Math.max(3, 6 * z));
        ctx.fill();
        ctx.stroke();

        // Bold Lane Letter (A / B / C / D) + Status Glyph
        ctx.fillStyle = textCol;
        ctx.font = "900 " + Math.max(13, Math.floor(30 * z)) + "px 'Trebuchet MS', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const label = isClearFlash ? "○" : (isTriedWrong ? "✕" : LANE_LETTERS[i]);
        ctx.fillText(label, sx, signY + signH * 0.45);

        // Downward Japanese expressway lane arrow underneath letter
        if (z > 0.25) {
          ctx.fillStyle = isSelected ? "#ffd166" : "rgba(255,255,255,0.75)";
          const ay = signY + signH * 0.82;
          const as = Math.max(3, 6.5 * z);
          ctx.beginPath();
          ctx.moveTo(sx - as, ay - as * 0.5);
          ctx.lineTo(sx + as, ay - as * 0.5);
          ctx.lineTo(sx, ay + as * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // =========================================================================
    // NITRO SPARKS, SPEED LINES, CALLOUTS & IN-CANVAS COCKPIT HUD
    // =========================================================================
    _drawNitroSparks(ctx) {
      if (!this.nitroSparks.length) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.nitroSparks.length; i++) {
        const sp = this.nitroSparks[i];
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSpeedLines(ctx, w, h, nitro, time, accentColor) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cx = w * 0.5;
      const cy = h * 0.42;
      const lineCount = 26;
      for (let i = 0; i < lineCount; i++) {
        const ang = (i / lineCount) * Math.PI * 2 + Math.sin(time * 2 + i) * 0.05;
        const pulse = ((time * 8 + i * 0.37) % 1);
        const r1 = Math.min(w, h) * (0.28 + pulse * 0.2);
        const r2 = Math.max(w, h) * 0.85;
        ctx.strokeStyle = i % 2 === 0 ? accentColor : "#ffffff";
        ctx.globalAlpha = nitro * 0.42 * (1 - pulse * 0.5);
        ctx.lineWidth = 1.5 + nitro * 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawFloatingCallouts(ctx, w, h) {
      for (let i = 0; i < this.floatingCallouts.length; i++) {
        const c = this.floatingCallouts[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life * 1.4));
        ctx.translate(w * 0.5, h * 0.34 + c.yOffset);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 32px 'Trebuchet MS', 'Noto Sans TC', sans-serif";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#080b18";
        ctx.strokeText(c.text, 0, 0);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, 0, 0);
        if (c.subText) {
          ctx.font = "800 16px 'Noto Sans TC', sans-serif";
          ctx.lineWidth = 4;
          ctx.strokeText(c.subText, 0, 30);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(c.subText, 0, 30);
        }
        ctx.restore();
      }
    }

    _drawInCanvasHud(ctx, w, h, state, isCompact) {
      // Top-Left Authentic Japanese Expressway Kanji Location Sign (auto-sized via measureText!)
      const pad = isCompact ? 8 : 12;
      ctx.save();
      const titleFont = "900 " + (isCompact ? 12 : 15) + "px 'Noto Sans TC', 'Hiragino Kaku Gothic Pro', sans-serif";
      const subFont = "bold " + (isCompact ? 9.5 : 11) + "px 'Noto Sans TC', monospace";
      const textStartOffset = isCompact ? 38 : 44;

      ctx.font = titleFont;
      const wTitle = ctx.measureText(state.zoneNameJp).width;
      ctx.font = subFont;
      const wSub = ctx.measureText(state.zoneSubJp).width;

      const minSignW = isCompact ? 164 : 216;
      const signW = Math.min(w - pad * 2 - 120, Math.max(minSignW, Math.ceil(Math.max(wTitle, wSub) + textStartOffset + 14)));
      const signH = isCompact ? 40 : 48;
      ctx.fillStyle = "rgba(6, 78, 59, 0.88)";
      ctx.strokeStyle = "#e2f7ef";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad, pad, signW, signH, 6);
      ctx.fill();
      ctx.stroke();

      // Tiny Expressway Route Badge (`CA`)
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.roundRect(pad + 6, pad + 6, isCompact ? 26 : 30, signH - 12, 4);
      ctx.fill();
      ctx.fillStyle = "#0b132b";
      ctx.font = "900 " + (isCompact ? 11 : 12) + "px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CA", pad + 6 + (isCompact ? 13 : 15), pad + signH * 0.5);

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = titleFont;
      ctx.fillText(state.zoneNameJp, pad + textStartOffset, pad + (isCompact ? 15 : 17));
      ctx.fillStyle = "#a7f3d0";
      ctx.font = subFont;
      ctx.fillText(state.zoneSubJp, pad + textStartOffset, pad + (isCompact ? 30 : 35));

      // Top-Right Tunnel Echo Indicator when inside 海底トンネル!
      if (state.zoneId === "tunnel") {
        const tw = isCompact ? 104 : 138;
        ctx.fillStyle = "rgba(24, 18, 36, 0.82)";
        ctx.strokeStyle = "#ff9f1c";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(w - pad - tw, pad, tw, 28, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffd166";
        ctx.font = "bold " + (isCompact ? 10 : 12) + "px monospace";
        ctx.textAlign = "center";
        ctx.fillText("水深60m · ECHO", w - pad - tw * 0.5, pad + 14.5);
      }

      // Bottom-Right 1988 Retro Digital LED Speedometer (`KM/H`)!
      const spdW = isCompact ? 96 : 126;
      const spdH = isCompact ? 46 : 56;
      const sx = w - pad - spdW;
      const sy = h - pad - spdH;

      ctx.fillStyle = "rgba(8, 12, 28, 0.82)";
      ctx.strokeStyle = state.nitroLevel > 0.2 ? "#00f0ff" : "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx, sy, spdW, spdH, 8);
      ctx.fill();
      ctx.stroke();

      // RPM segmented LED bar
      const segs = 12;
      const litSegs = Math.min(segs, Math.round((state.speedKmh / 340) * segs));
      const barW = (spdW - 16) / segs;
      for (let i = 0; i < segs; i++) {
        ctx.fillStyle = i < litSegs
          ? (i >= 9 ? "#ff2e97" : (i >= 6 ? "#ffd166" : "#38f9d7"))
          : "rgba(255,255,255,0.12)";
        ctx.fillRect(sx + 8 + i * barW, sy + 7, barW - 2, 5);
      }

      // Crisp speed digits
      ctx.textAlign = "right";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = state.nitroLevel > 0.2 ? "#00f0ff" : "#ffffff";
      ctx.font = "900 " + (isCompact ? 21 : 27) + "px 'Courier New', monospace";
      ctx.fillText(String(Math.round(state.speedKmh)), sx + spdW - (isCompact ? 34 : 42), sy + spdH - 10);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold " + (isCompact ? 9 : 11) + "px monospace";
      ctx.fillText("KM/H", sx + spdW - 7, sy + spdH - 11);

      ctx.restore();
    }
  }

  NS.HighwayRenderer = HighwayRenderer;
})(window.AquaLine);
