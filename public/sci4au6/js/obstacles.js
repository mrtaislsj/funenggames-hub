/**
 * AQUA-LINE SUNSET '88 — Complex Multi-Stage Comedic Obstacle Crash Engine
 * All 6 funny wrong-answer obstacles with custom procedural Canvas 2D illustrations,
 * physics particles, windshield overlays (ramen noodles, VHS glitch, police strobes,
 * soda foam, Shiba speech bubble, Kaiju bounce shockwaves), and Japanese manga SFX!
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  const OBSTACLES = [
    {
      id: "shiba",
      emoji: "🐕",
      titleJp: "柴犬大渋滞",
      titleCn: "巨型瞌睡柴犬擋路！",
      caption: "「Much traffic! Very sorry!」",
      sfxText: "ボヨン!!",
      sfxColor: "#ffd166"
    },
    {
      id: "ramen",
      emoji: "🍜",
      titleJp: "暴走ラーメン屋台",
      titleCn: "失控拉麵攤車大翻車！",
      caption: "湯麵飛濺擋風玻璃，視線全黃啦！",
      sfxText: "ズルッ!!",
      sfxColor: "#ff9f1c"
    },
    {
      id: "vending",
      emoji: "🥤",
      titleJp: "暴走自動販売機",
      titleCn: "失控販賣機汽水連發！",
      caption: "30罐冰凍氣泡飲全速發射！",
      sfxText: "プシュー!!",
      sfxColor: "#00f0ff"
    },
    {
      id: "tanuki",
      emoji: "🦝",
      titleJp: "たぬき交通機動隊",
      titleCn: "狸貓交通警察舉牌攔截！",
      caption: "「ピピーッ！此路不通，請重考！」",
      sfxText: "ピピーッ!!",
      sfxColor: "#ff2e97"
    },
    {
      id: "vhs",
      emoji: "📼",
      titleJp: "昭和VHS＆ブラウン管",
      titleCn: "80年代電視錄影帶山崩！",
      caption: "CH-03 NO SIGNAL — 畫面雪花干擾中！",
      sfxText: "バチッ!!",
      sfxColor: "#a855f7"
    },
    {
      id: "kaiju",
      emoji: "🦖",
      titleJp: "巨大怪獣パイロン",
      titleCn: "充氣怪獸雪糕筒超彈力反彈！",
      caption: "超跑被當成彈珠彈飛啦！",
      sfxText: "ボヨヨン!!",
      sfxColor: "#ff5400"
    }
  ];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  class ObstacleCrashAnimator {
    constructor() {
      this.active = false;
      this.obstacle = null;
      this.elapsed = 0;
      this.duration = 2.05; // Full exciting multi-stage animation length before explanation board
      this.originX = 0;
      this.originY = 0;
      this.particles = [];
      this.windshieldItems = [];
      this.tapeRibbons = [];
      this.shockwaves = [];
      this.lastIds = [];
    }

    /**
     * Picks a fresh comedic obstacle without repeating recent ones.
     */
    pickNextObstacle() {
      const pool = OBSTACLES.filter(function (o) {
        return this.lastIds.indexOf(o.id) === -1;
      }, this);
      const chosen = (pool.length ? pool : OBSTACLES)[Math.floor(Math.random() * (pool.length || OBSTACLES.length))];
      this.lastIds.push(chosen.id);
      if (this.lastIds.length > 3) this.lastIds.shift();
      return chosen;
    }

    /**
     * Triggers a full obstacle crash sequence at the car's lane position.
     */
    trigger(obstacle, impactX, impactY, canvasW, canvasH) {
      this.active = true;
      this.obstacle = obstacle;
      this.elapsed = 0;
      this.originX = impactX;
      this.originY = impactY;
      this.canvasW = canvasW;
      this.canvasH = canvasH;
      this.particles = [];
      this.windshieldItems = [];
      this.tapeRibbons = [];
      this.shockwaves = [];

      // Universal impact stars + tire smoke puffs
      for (let i = 0; i < 18; i++) {
        const ang = rand(0, Math.PI * 2);
        const spd = rand(120, 380);
        this.particles.push({
          kind: i % 3 === 0 ? "star" : "smoke",
          x: impactX + rand(-35, 35),
          y: impactY + rand(-25, 10),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rand(40, 120),
          size: i % 3 === 0 ? rand(10, 19) : rand(14, 34),
          rot: rand(0, Math.PI * 2),
          vrot: rand(-8, 8),
          life: 1,
          decay: rand(0.65, 1.15),
          color: i % 3 === 0 ? (i % 2 === 0 ? "#ffd166" : "#00f0ff") : "#e2e8f0"
        });
      }

      // Obstacle-specific rich physics spawns!
      if (obstacle.id === "shiba") {
        // Golden fur puffs + floating paw prints + hearts/sweat drops
        for (let i = 0; i < 24; i++) {
          const ang = rand(-Math.PI, 0);
          const spd = rand(90, 340);
          this.particles.push({
            kind: i % 4 === 0 ? "paw" : "fur",
            x: impactX + rand(-40, 40),
            y: impactY - 30 + rand(-20, 20),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            size: rand(9, 18),
            rot: rand(0, Math.PI * 2),
            vrot: rand(-6, 6),
            life: 1,
            decay: rand(0.45, 0.8),
            color: i % 2 === 0 ? "#f4a261" : "#fff1d0"
          });
        }
        this.shockwaves.push({ x: impactX, y: impactY - 25, r: 15, maxR: 230, color: "#ffd166", alpha: 1 });
      } else if (obstacle.id === "ramen") {
        // Flying ramen toppings (narutomaki fishcakes, egg halves, scallions, bowls!)
        const toppings = ["naruto", "egg", "scallion", "bowl"];
        for (let i = 0; i < 26; i++) {
          const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05);
          const spd = rand(180, 460);
          this.particles.push({
            kind: toppings[i % toppings.length],
            x: impactX + rand(-30, 30),
            y: impactY - 35,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 90,
            size: rand(12, 22),
            rot: rand(0, Math.PI * 2),
            vrot: rand(-10, 10),
            life: 1,
            decay: rand(0.42, 0.72),
            color: "#ffd166"
          });
        }
        // Splatters of thick wavy yellow noodles & broth directly onto the camera windshield!
        for (let i = 0; i < 16; i++) {
          this.windshieldItems.push({
            kind: i < 11 ? "noodle" : "broth",
            x: rand(canvasW * 0.08, canvasW * 0.92),
            y: rand(canvasH * 0.08, canvasH * 0.62),
            slideSpeed: rand(14, 38),
            length: rand(55, 135),
            amp: rand(7, 16),
            phase: rand(0, Math.PI * 2),
            rot: rand(-0.6, 0.6),
            radius: rand(18, 42),
            delay: rand(0.05, 0.25)
          });
        }
      } else if (obstacle.id === "vending") {
        // 30 fizzy bouncing 80s soda cans + pressurized spray streams!
        const canColors = ["#00f0ff", "#ff2e97", "#38f9d7", "#ffd166", "#ff5400", "#7c3aed"];
        for (let i = 0; i < 30; i++) {
          const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05);
          const spd = rand(190, 520);
          this.particles.push({
            kind: "can",
            x: impactX + rand(-28, 28),
            y: impactY - 55 + rand(-30, 20),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 110,
            size: rand(11, 17),
            rot: rand(0, Math.PI * 2),
            vrot: rand(-14, 14),
            life: 1,
            decay: rand(0.35, 0.6),
            color: canColors[i % canColors.length],
            bounces: 0
          });
        }
        // Fizzy foam bursts
        for (let i = 0; i < 24; i++) {
          this.particles.push({
            kind: "foam",
            x: impactX + rand(-35, 35),
            y: impactY - 40,
            vx: rand(-260, 260),
            vy: rand(-380, -80),
            size: rand(6, 16),
            rot: 0,
            vrot: 0,
            life: 1,
            decay: rand(0.6, 1.0),
            color: i % 2 === 0 ? "#a5f3fc" : "#ffffff"
          });
        }
      } else if (obstacle.id === "tanuki") {
        // Expanding whistle rings + traffic sparks
        for (let i = 0; i < 4; i++) {
          this.shockwaves.push({
            x: canvasW * 0.5,
            y: canvasH * 0.42,
            r: 18 + i * 26,
            maxR: 320,
            color: i % 2 === 0 ? "#ff2e97" : "#00f0ff",
            alpha: 0.95,
            delay: i * 0.14
          });
        }
      } else if (obstacle.id === "vhs") {
        // Flying VHS cassettes, CRT sparks & chaotic unwinding magnetic tape ribbons!
        for (let i = 0; i < 14; i++) {
          const ang = rand(-Math.PI * 0.9, -Math.PI * 0.1);
          const spd = rand(140, 420);
          this.particles.push({
            kind: i % 3 === 0 ? "crt" : "cassette",
            x: impactX + rand(-35, 35),
            y: impactY - 50,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 80,
            size: i % 3 === 0 ? rand(22, 30) : rand(15, 22),
            rot: rand(0, Math.PI * 2),
            vrot: rand(-9, 9),
            life: 1,
            decay: rand(0.38, 0.65),
            color: "#1e293b"
          });
        }
        for (let i = 0; i < 7; i++) {
          this.tapeRibbons.push({
            yBase: rand(canvasH * 0.15, canvasH * 0.85),
            amp: rand(18, 45),
            freq: rand(0.012, 0.028),
            speed: rand(7, 14),
            phase: rand(0, Math.PI * 2),
            width: rand(3.5, 6.5)
          });
        }
      } else if (obstacle.id === "kaiju") {
        // Giant concentric rubber shockwaves + flying mini traffic cones!
        for (let i = 0; i < 3; i++) {
          this.shockwaves.push({
            x: impactX,
            y: impactY - 40,
            r: 20,
            maxR: 280 + i * 70,
            color: i % 2 === 0 ? "#ff5400" : "#ffd166",
            alpha: 1,
            delay: i * 0.12
          });
        }
        for (let i = 0; i < 16; i++) {
          const ang = rand(-Math.PI, 0);
          const spd = rand(180, 470);
          this.particles.push({
            kind: "cone",
            x: impactX + rand(-30, 30),
            y: impactY - 30,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 100,
            size: rand(12, 20),
            rot: rand(0, Math.PI * 2),
            vrot: rand(-12, 12),
            life: 1,
            decay: rand(0.42, 0.7),
            color: "#ff5400"
          });
        }
      }
    }

    stop() {
      this.active = false;
      this.particles = [];
      this.windshieldItems = [];
      this.tapeRibbons = [];
      this.shockwaves = [];
    }

    update(dt) {
      if (!this.active) return;
      this.elapsed += dt;

      // Hit-stop micro-freeze for first 65ms for arcade punch!
      const effDt = this.elapsed < 0.065 ? dt * 0.12 : dt;
      const gravity = 640;

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * effDt;
        p.y += p.vy * effDt;
        if (p.kind !== "smoke") {
          p.vy += gravity * effDt;
        } else {
          p.vy -= 45 * effDt;
          p.size += 28 * effDt;
        }
        p.rot += p.vrot * effDt;

        // Ground bounce for soda cans, cones, and cassettes!
        if ((p.kind === "can" || p.kind === "cone" || p.kind === "cassette") && p.y > this.canvasH * 0.88) {
          p.y = this.canvasH * 0.88;
          p.vy = -Math.abs(p.vy) * 0.56;
          p.vx *= 0.82;
        }

        p.life -= p.decay * effDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = 0; i < this.windshieldItems.length; i++) {
        const w = this.windshieldItems[i];
        if (this.elapsed > w.delay) {
          w.y += w.slideSpeed * effDt;
        }
      }

      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        if (this.elapsed >= (sw.delay || 0)) {
          sw.r += 480 * effDt;
          sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
        }
      }
    }

    /**
     * Returns dynamic camera shake + 360° car spin-out kinematics for the renderer.
     */
    getKinematics() {
      if (!this.active) {
        return { shakeX: 0, shakeY: 0, spinAngle: 0, bounceY: 0, carScaleBoost: 1 };
      }
      const t = this.elapsed;
      const decay = Math.max(0, 1 - t / 1.0);
      const shakeMag = (t < 0.55 ? 16 : 6) * decay;
      const shakeX = Math.sin(t * 78) * shakeMag;
      const shakeY = Math.cos(t * 65) * shakeMag * 0.8;

      // Exciting 360° -> 720° cartoon spin-out curve
      const spinProgress = Math.min(1, t / 1.25);
      const easeOut = 1 - Math.pow(1 - spinProgress, 3);
      const spinAngle = easeOut * Math.PI * 2 * (this.obstacle && this.obstacle.id === "kaiju" ? 2 : 1);

      // Springy cartoon air bounce (extra big rubber-rebound for Inflatable Kaiju!)
      let bounceY = 0;
      let carScaleBoost = 1;
      if (this.obstacle && this.obstacle.id === "kaiju") {
        const arc = Math.sin(Math.min(1, t / 1.0) * Math.PI);
        bounceY = -arc * 88;
        carScaleBoost = 1 + arc * 0.24; // bounces towards camera!
      } else {
        const hop = Math.abs(Math.sin(t * 9.5)) * Math.max(0, 1 - t / 0.95);
        bounceY = -hop * 34;
      }

      return {
        shakeX: shakeX,
        shakeY: shakeY,
        spinAngle: spinAngle,
        bounceY: bounceY,
        carScaleBoost: carScaleBoost
      };
    }

    /**
     * Draws the obstacle character/object on the road right behind the gantry sign
     * (used both as it pops out AND during the crash impact).
     */
    drawObstacleSprite(ctx, obstacleId, x, y, scale, crashTime) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const t = crashTime || 0;
      switch (obstacleId) {
        case "shiba":
          this._drawShiba(ctx, t);
          break;
        case "ramen":
          this._drawRamenCart(ctx, t);
          break;
        case "vending":
          this._drawVendingMachine(ctx, t);
          break;
        case "tanuki":
          this._drawTanukiOfficer(ctx, t);
          break;
        case "vhs":
          this._drawVhsStack(ctx, t);
          break;
        case "kaiju":
          this._drawKaijuCone(ctx, t);
          break;
      }
      ctx.restore();
    }

    /**
     * Draws full-viewport comedic effects ON TOP of the road & supercar
     * (manga impact lines, flying toppings/cans/cones, windshield noodles, VHS static,
     * Tanuki police strobes + ticket, Shiba comic speech bubble, Japanese SFX text!).
     */
    drawForegroundEffects(ctx, w, h) {
      if (!this.active || !this.obstacle) return;
      const t = this.elapsed;
      const obs = this.obstacle;

      ctx.save();

      // 1. Anime radial impact speed-lines on hit!
      if (t < 0.72) {
        const alpha = Math.max(0, 1 - t / 0.72) * 0.52;
        ctx.save();
        ctx.translate(this.originX, this.originY - 30);
        ctx.strokeStyle = obs.sfxColor;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2 + t * 0.8;
          const r1 = 80 + (i % 3) * 28;
          const r2 = Math.max(w, h) * 0.9;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Concentric Shockwaves (Shiba boing, Tanuki whistle, Kaiju bounce)
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        if (t < (sw.delay || 0) || sw.alpha <= 0.02) continue;
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha * 0.85;
        ctx.lineWidth = 5 * sw.alpha + 1.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Obstacle-specific dramatic screen overlays!
      if (obs.id === "tanuki") {
        // Alternating Red & Blue 80s Police Patrol Strobes across the highway!
        const strobeBlue = Math.floor(t * 14) % 2 === 0;
        const grad = ctx.createRadialGradient(
          strobeBlue ? w * 0.2 : w * 0.8, h * 0.2, 20,
          w * 0.5, h * 0.5, w * 0.75
        );
        grad.addColorStop(0, strobeBlue ? "rgba(0, 180, 255, 0.34)" : "rgba(255, 25, 75, 0.36)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Foreground close-up Tanuki waving giant STOP paddle + slapping citation ticket!
        if (t > 0.14) {
          const pop = Math.min(1, (t - 0.14) / 0.18);
          const ease = 1 - Math.pow(1 - pop, 3);
          ctx.save();
          ctx.translate(w * 0.74, h * (1.05 - ease * 0.32));
          ctx.rotate(Math.sin(t * 22) * 0.09);
          this._drawStopPaddle(ctx, 1.25);
          ctx.restore();

          // Slapped neon citation stamp!
          if (t > 0.42) {
            const stampScale = Math.max(1, 1.8 - (t - 0.42) * 4.5);
            ctx.save();
            ctx.translate(w * 0.26, h * 0.34);
            ctx.rotate(-0.18);
            ctx.scale(stampScale, stampScale);
            ctx.fillStyle = "rgba(255, 46, 151, 0.92)";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 3;
            ctx.fillRect(-74, -28, 148, 56);
            ctx.strokeRect(-74, -28, 148, 56);
            ctx.fillStyle = "#ffffff";
            ctx.font = "900 18px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("違反切符", 0, -4);
            ctx.font = "bold 12px monospace";
            ctx.fillText("STOP! WRONG LANE", 0, 16);
            ctx.restore();
          }
        }
      } else if (obs.id === "ramen") {
        // Splatters of wiggly yellow ramen noodles & golden broth sliding down windshield!
        for (let i = 0; i < this.windshieldItems.length; i++) {
          const item = this.windshieldItems[i];
          if (t < item.delay) continue;
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(item.rot);
          if (item.kind === "broth") {
            ctx.fillStyle = "rgba(245, 166, 35, 0.42)";
            ctx.beginPath();
            ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
            ctx.fill();
            // Dripping broth tail
            ctx.fillRect(-item.radius * 0.22, 0, item.radius * 0.44, item.radius * 1.45);
          } else {
            // Thick wavy ramen noodle strand with glossy highlight
            ctx.lineCap = "round";
            ctx.strokeStyle = "#b45309";
            ctx.lineWidth = 7.5;
            this._traceNoodle(ctx, item.length, item.amp, item.phase + t * 2);
            ctx.stroke();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 4.6;
            this._traceNoodle(ctx, item.length, item.amp, item.phase + t * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else if (obs.id === "vhs") {
        // Authentic 1988 VHS tracking glitch bars, chromatic flash & static snow!
        const glitchIntensity = Math.max(0.18, 1 - t * 0.55);
        // Horizontal tracking tears
        ctx.fillStyle = "rgba(255, 255, 255, " + (0.14 * glitchIntensity) + ")";
        for (let b = 0; b < 9; b++) {
          const by = ((t * 320 + b * 77) % h);
          const bh = 4 + (b % 4) * 5;
          ctx.fillRect(0, by, w, bh);
        }
        // Neon magenta/cyan RGB tear bars
        ctx.fillStyle = "rgba(0, 240, 255, " + (0.18 * glitchIntensity) + ")";
        ctx.fillRect(0, ((t * 480) % h), w, 10);
        ctx.fillStyle = "rgba(255, 46, 151, " + (0.18 * glitchIntensity) + ")";
        ctx.fillRect(0, ((t * 480 + 14) % h), w, 8);

        // Flickering CRT snow specks
        ctx.fillStyle = "rgba(240, 248, 255, " + (0.35 * glitchIntensity) + ")";
        for (let s = 0; s < 95; s++) {
          ctx.fillRect(Math.random() * w, Math.random() * h, 4, 2.5);
        }

        // Unspooling brown VHS magnetic tape ribbons whipping across the highway!
        ctx.strokeStyle = "#291c18";
        for (let r = 0; r < this.tapeRibbons.length; r++) {
          const rib = this.tapeRibbons[r];
          ctx.lineWidth = rib.width;
          ctx.beginPath();
          for (let rx = 0; rx <= w; rx += 22) {
            const ry = rib.yBase + Math.sin(rx * rib.freq + t * rib.speed + rib.phase) * rib.amp;
            if (rx === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.stroke();
          // Glossy highlight along magnetic tape
          ctx.strokeStyle = "rgba(180, 140, 120, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.strokeStyle = "#291c18";
        }

        // Retro blue VCR OSD badge in top-right corner ("PLAY ▷ / NO SIGNAL")
        ctx.fillStyle = "rgba(15, 23, 66, 0.72)";
        ctx.fillRect(w - 178, 18, 162, 46);
        ctx.fillStyle = "#38f9d7";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "left";
        ctx.fillText("CH-03  VHS-HI-FI", w - 168, 37);
        ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? "#ff4d6d" : "#ffffff";
        ctx.fillText("NO SIGNAL  1988", w - 168, 55);
      } else if (obs.id === "shiba" && t > 0.16) {
        // Giant apologetic comic speech bubble ("Much traffic! Very sorry!")
        const pop = Math.min(1, (t - 0.16) / 0.16);
        ctx.save();
        const bx = Math.max(130, Math.min(w - 130, this.originX));
        const by = Math.max(82, this.originY - 148);
        ctx.translate(bx, by);
        ctx.scale(pop, pop);

        ctx.fillStyle = "#fffdf5";
        ctx.strokeStyle = "#1e1b2e";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-124, -36, 248, 66, 18);
        ctx.fill();
        ctx.stroke();
        // Tail pointer
        ctx.beginPath();
        ctx.moveTo(-12, 29);
        ctx.lineTo(0, 44);
        ctx.lineTo(14, 29);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#c2410c";
        ctx.font = "900 17px 'Trebuchet MS', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Much traffic! Very sorry!", 0, -9);
        ctx.fillStyle = "#334155";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("柴犬：唔好意思，訓著咗！", 0, 14);
        ctx.restore();
      }

      // 4. Draw all dynamic physics particles!
      for (let i = 0; i < this.particles.length; i++) {
        this._drawParticle(ctx, this.particles[i]);
      }

      // 5. Giant Anime Japanese Katakana SFX Callout (e.g. ドーン!! / ズルッ!! / ピピーッ!!)
      if (t > 0.03 && t < 1.55) {
        const pop = Math.min(1, t / 0.12);
        const fade = t > 1.15 ? Math.max(0, 1 - (t - 1.15) / 0.4) : 1;
        const sc = 0.6 + pop * 0.55 + Math.sin(t * 28) * 0.04;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(w * 0.5, h * 0.24);
        ctx.rotate(-0.08);
        ctx.scale(sc, sc);
        ctx.font = "900 44px 'Noto Sans TC', 'Hiragino Kaku Gothic Pro', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 9;
        ctx.strokeStyle = "#0b0818";
        ctx.strokeText(obs.sfxText, 0, 0);
        ctx.fillStyle = obs.sfxColor;
        ctx.fillText(obs.sfxText, 0, 0);

        // Sub-caption banner in Traditional Chinese
        ctx.font = "800 17px 'Noto Sans TC', sans-serif";
        ctx.lineWidth = 5;
        ctx.strokeText(obs.titleCn, 0, 38);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(obs.titleCn, 0, 38);
        ctx.restore();
      }

      ctx.restore();
    }

    _traceNoodle(ctx, len, amp, phase) {
      ctx.beginPath();
      for (let x = 0; x <= len; x += 6) {
        const y = Math.sin(x * 0.11 + phase) * amp;
        if (x === 0) ctx.moveTo(x - len / 2, y);
        else ctx.lineTo(x - len / 2, y);
      }
    }

    _drawParticle(ctx, p) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      switch (p.kind) {
        case "smoke":
          ctx.fillStyle = "rgba(235, 245, 255, 0.55)";
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "star":
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#090b16";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? p.size : p.size * 0.45;
            const a = (i * Math.PI) / 5;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        case "can":
          // Spinning 80s Japanese Soda Can!
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(-p.size * 0.45, -p.size * 0.72, p.size * 0.9, p.size * 1.44, 3);
          ctx.fill();
          ctx.stroke();
          // Silver rims + white diagonal stripe
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(-p.size * 0.42, -p.size * 0.72, p.size * 0.84, 3);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-p.size * 0.4, -2, p.size * 0.8, 4);
          break;
        case "foam":
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "naruto":
          // Pink-spiral Japanese narutomaki fishcake slice!
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#f472b6";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.58, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = "#ec4899";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.28, 0, Math.PI * 1.7);
          ctx.stroke();
          break;
        case "egg":
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.arc(2, 0, p.size * 0.28, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "scallion":
          ctx.strokeStyle = "#22c55e";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case "bowl":
          ctx.fillStyle = "#dc2626";
          ctx.strokeStyle = "#111827";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.72, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(-p.size * 0.65, -2, p.size * 1.3, 4);
          break;
        case "paw":
          ctx.fillStyle = "#f4a261";
          ctx.beginPath();
          ctx.arc(0, 2, p.size * 0.36, 0, Math.PI * 2);
          ctx.arc(-p.size * 0.34, -p.size * 0.25, p.size * 0.18, 0, Math.PI * 2);
          ctx.arc(0, -p.size * 0.38, p.size * 0.18, 0, Math.PI * 2);
          ctx.arc(p.size * 0.34, -p.size * 0.25, p.size * 0.18, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "fur":
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "cassette":
          ctx.fillStyle = "#18181b";
          ctx.strokeStyle = "#64748b";
          ctx.lineWidth = 1.5;
          ctx.fillRect(-p.size * 0.75, -p.size * 0.45, p.size * 1.5, p.size * 0.9);
          ctx.strokeRect(-p.size * 0.75, -p.size * 0.45, p.size * 1.5, p.size * 0.9);
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.28);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(-p.size * 0.32, p.size * 0.15, 3, 0, Math.PI * 2);
          ctx.arc(p.size * 0.32, p.size * 0.15, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "crt":
          ctx.fillStyle = "#475569";
          ctx.fillRect(-p.size * 0.65, -p.size * 0.55, p.size * 1.3, p.size * 1.1);
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(-p.size * 0.48, -p.size * 0.38, p.size * 0.82, p.size * 0.72);
          break;
        case "cone":
          ctx.fillStyle = "#ff5400";
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.75);
          ctx.lineTo(p.size * 0.55, p.size * 0.55);
          ctx.lineTo(-p.size * 0.55, p.size * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-p.size * 0.32, -p.size * 0.1, p.size * 0.64, p.size * 0.24);
          break;
      }

      ctx.restore();
    }

    // =========================================================================
    // CUSTOM PROCEDURAL SPRITES FOR ALL 6 COMEDIC OBSTACLES
    // Origin (0,0) is ground contact center-bottom. Natural width ~140px.
    // =========================================================================

    // 1. Giant Sleeping Shiba Inu
    _drawShiba(ctx, t) {
      const hit = t > 0;
      const boing = hit ? Math.sin(t * 24) * Math.exp(-t * 2.5) * 0.22 : 0;
      ctx.scale(1 + boing, 1 - boing);

      // Plump curled golden loaf body
      ctx.fillStyle = "#e08e36";
      ctx.strokeStyle = "#2b1908";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -34, 68, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream belly patch
      ctx.fillStyle = "#fff3d6";
      ctx.beginPath();
      ctx.ellipse(0, -24, 52, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curled cinnamon-roll tail
      ctx.fillStyle = "#e08e36";
      ctx.beginPath();
      ctx.arc(58, -48, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff3d6";
      ctx.beginPath();
      ctx.arc(56, -46, 8, 0, Math.PI * 2);
      ctx.fill();

      // Red collar & golden bell
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-48, -36, 44, 9);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(-26, -27, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Giant adorable Shiba head!
      ctx.save();
      ctx.translate(-34, hit ? -60 - Math.abs(Math.sin(t * 16)) * 12 : -52);
      ctx.fillStyle = "#e08e36";
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pointy Shiba ears
      [[-24, -18, -32, -40, -8, -26], [24, -18, 32, -40, 8, -26]].forEach(function (e) {
        ctx.fillStyle = "#e08e36";
        ctx.beginPath();
        ctx.moveTo(e[0], e[1]);
        ctx.lineTo(e[2], e[3]);
        ctx.lineTo(e[4], e[5]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // White Urajiro cheeks & eyebrows
      ctx.fillStyle = "#fff6e0";
      ctx.beginPath();
      ctx.ellipse(0, 8, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cute white Shiba brow dots
      ctx.beginPath();
      ctx.arc(-11, -10, 4.5, 0, Math.PI * 2);
      ctx.arc(11, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Eyes: peacefully snoozing (- -) before hit, HUGE shocked (O O) on impact!
      ctx.strokeStyle = "#1e1b2e";
      ctx.lineWidth = 3;
      if (!hit) {
        ctx.beginPath();
        ctx.moveTo(-17, -2);
        ctx.quadraticCurveTo(-11, 3, -5, -2);
        ctx.moveTo(5, -2);
        ctx.quadraticCurveTo(11, 3, 17, -2);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-11, -2, 7.5, 0, Math.PI * 2);
        ctx.arc(11, -2, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-11, -2, 3, 0, Math.PI * 2);
        ctx.arc(11, -2, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nose & mouth
      ctx.fillStyle = "#1e1b2e";
      ctx.beginPath();
      ctx.ellipse(0, 6, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hit) {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(0, 15, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating Zzz when snoozing, or giant ! shock mark on impact
      ctx.font = "900 22px sans-serif";
      ctx.textAlign = "center";
      if (!hit) {
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText("Zzz...", 18, -86);
      } else {
        ctx.fillStyle = "#ff2e97";
        ctx.fillText("!!", -34, -106);
      }
    }

    // 2. Runaway Ramen Yatai Cart
    _drawRamenCart(ctx, t) {
      if (t > 0) {
        // Flipping spinning yatai stall!
        ctx.translate(t * 75, -Math.sin(Math.min(1, t * 1.4) * Math.PI) * 75);
        ctx.rotate(t * 5.2);
      }

      // Wooden spoked cart wheels
      [-42, 42].forEach(function (wx) {
        ctx.fillStyle = "#451a03";
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(wx, -16, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Lower wooden stall counter
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#291506";
      ctx.lineWidth = 2.8;
      ctx.fillRect(-58, -56, 116, 40);
      ctx.strokeRect(-58, -56, 116, 40);

      // Slatted wood planks
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 2;
      for (let x = -44; x <= 44; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, -56);
        ctx.lineTo(x, -16);
        ctx.stroke();
      }

      // Countertop + steaming broth pot
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-64, -62, 128, 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-16, -78, 32, 18);

      // Corner canopy pillars + pitched roof
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-54, -112, 7, 52);
      ctx.fillRect(47, -112, 7, 52);
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(-68, -108);
      ctx.lineTo(0, -128);
      ctx.lineTo(68, -108);
      ctx.closePath();
      ctx.fill();

      // Iconic indigo Japanese Noren Curtain (`ラーメン`)
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(-46 + i * 24, -108, 21, 24);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(["ラ", "ー", "メ", "ン"][i], -35.5 + i * 24, -92);
      }

      // Glowing red paper chochin lanterns!
      [-56, 56].forEach(function (lx) {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.ellipse(lx, -86, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(lx - 4, -89, 8, 6);
      });
    }

    // 3. Rogue Japanese Vending Machine
    _drawVendingMachine(ctx, t) {
      if (t > 0) {
        // Shaking violently with glitch recoil!
        ctx.translate(Math.sin(t * 68) * 9, -Math.abs(Math.sin(t * 22)) * 18);
        ctx.rotate(Math.sin(t * 36) * 0.12);
      }

      // Classic white/blue Japanese drink machine chassis
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-42, -124, 84, 124, 6);
      ctx.fill();
      ctx.stroke();

      // Top red/blue City Pop header stripe
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(-39, -121, 78, 20);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("つめた〜い", 0, -107);

      // Illuminated glass drink display window
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-34, -96, 68, 46);

      // Colorful glowing drink rows inside!
      const cols = ["#00f0ff", "#ff2e97", "#ffd166", "#38f9d7", "#f97316"];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 5; c++) {
          ctx.fillStyle = cols[(c + r * 2) % cols.length];
          ctx.fillRect(-30 + c * 12.5, -91 + r * 20, 9, 13);
        }
      }

      // Angry flashing LED eyes (`ERR!`)!
      ctx.fillStyle = "#111827";
      ctx.fillRect(-34, -46, 68, 15);
      ctx.fillStyle = Math.floor(t * 16) % 2 === 0 ? "#ff1e42" : "#ffd166";
      ctx.font = "bold 11px monospace";
      ctx.fillText(t > 0 ? "!! ERR !!" : "¥100", 0, -35);

      // Bottom dispense chute shooting cans!
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-32, -24, 64, 18);
    }

    // 4. Tanuki Traffic Officer
    _drawTanukiOfficer(ctx, t) {
      const hop = t > 0 ? Math.abs(Math.sin(t * 18)) * 24 : 0;
      ctx.translate(0, -hop);

      // Fluffy striped tail peeking out
      ctx.fillStyle = "#785134";
      ctx.strokeStyle = "#1e120a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(38, -24, 24, 14, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute plump police uniform torso
      ctx.fillStyle = "#1d3557";
      ctx.beginPath();
      ctx.ellipse(0, -38, 36, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White traffic safety cross-sash & brass buttons
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-22, -62);
      ctx.lineTo(22, -16);
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(-14, -48, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Tanuki round head!
      ctx.fillStyle = "#9c6b43";
      ctx.strokeStyle = "#1e120a";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, -82, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Round tanuki ears
      [-24, 24].forEach(function (ex) {
        ctx.fillStyle = "#4a2c16";
        ctx.beginPath();
        ctx.arc(ex, -102, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Signature dark Tanuki bandit mask patches!
      ctx.fillStyle = "#3b2314";
      ctx.beginPath();
      ctx.ellipse(-13, -82, 11, 8, -0.2, 0, Math.PI * 2);
      ctx.ellipse(13, -82, 11, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Bright expressive eyes
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-12, -82, 4.5, 0, Math.PI * 2);
      ctx.arc(12, -82, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090b12";
      ctx.beginPath();
      ctx.arc(-12, -82, 2.2, 0, Math.PI * 2);
      ctx.arc(12, -82, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Snout & whistle!
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, -72, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e120a";
      ctx.beginPath();
      ctx.arc(0, -75, 4, 0, Math.PI * 2);
      ctx.fill();

      // Retro 1980s Japanese Police Visor Cap with gold star!
      ctx.fillStyle = "#0f2544";
      ctx.beginPath();
      ctx.roundRect(-26, -118, 52, 18, 6);
      ctx.fill();
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-28, -104, 56, 6);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(0, -110, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Giant waving STOP! paddle in left paw
      ctx.save();
      ctx.translate(-46, -64);
      ctx.rotate(Math.sin(t * 20) * 0.35 - 0.15);
      this._drawStopPaddle(ctx, 0.72);
      ctx.restore();

      // Glowing red LED traffic wand in right paw
      ctx.save();
      ctx.translate(42, -58);
      ctx.rotate(0.4 + Math.cos(t * 20) * 0.3);
      ctx.fillStyle = "#ff1e42";
      ctx.fillRect(-4, -34, 8, 34);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-1.5, -31, 3, 28);
      ctx.restore();
    }

    _drawStopPaddle(ctx, sc) {
      ctx.save();
      ctx.scale(sc, sc);
      // Wooden handle
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-5, 0, 10, 48);
      ctx.strokeRect(-5, 0, 10, 48);

      // Giant red octagonal STOP sign
      const r = 36;
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * r;
        const py = -34 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("STOP!", 0, -34);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("止まれ", 0, -18);
      ctx.restore();
    }

    // 5. Giant Falling VHS / CRT TV Stack
    _drawVhsStack(ctx, t) {
      const wobble = t > 0 ? Math.sin(t * 34) * 12 : 0;
      const tumble = t > 0 ? Math.min(1, t * 1.4) : 0;

      // Bottom giant chunky 1988 Sony-style CRT Television
      ctx.save();
      ctx.translate(wobble * 0.5, 0);
      ctx.rotate(-tumble * 0.25);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-48, -62, 96, 62, 6);
      ctx.fill();
      ctx.stroke();

      // Static CRT screen
      ctx.fillStyle = Math.floor(t * 20) % 2 === 0 ? "#38bdf8" : "#cbd5e1";
      ctx.beginPath();
      ctx.roundRect(-40, -54, 62, 46, 8);
      ctx.fill();
      // Knobs + speaker grille
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(33, -44, 6, 0, Math.PI * 2);
      ctx.arc(33, -28, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Middle tilted CRT monitor + bunny-ear antennas!
      ctx.save();
      ctx.translate(-wobble - tumble * 28, -66 - tumble * 18);
      ctx.rotate(tumble * 0.6 + 0.08);
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(-36, -46, 72, 46, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(-29, -39, 46, 32);
      // Rabbit ears
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.lineTo(-24, -74);
      ctx.moveTo(0, -46);
      ctx.lineTo(24, -74);
      ctx.stroke();
      ctx.restore();

      // Top stack of chunky VHS tapes
      ctx.save();
      ctx.translate(wobble + tumble * 34, -114 - tumble * 35);
      ctx.rotate(-tumble * 1.2);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#18181b" : "#1e1b4b";
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 1.6;
        ctx.fillRect(-26, -12 - i * 11, 52, 10);
        ctx.strokeRect(-26, -12 - i * 11, 52, 10);
      }
      ctx.restore();
    }

    // 6. Inflatable Kaiju Traffic Cone
    _drawKaijuCone(ctx, t) {
      // Squashes flat on first instant, then HYPER-INFLATES to 1.6x size!
      let sx = 1;
      let sy = 1;
      if (t > 0) {
        if (t < 0.14) {
          sx = 1.38;
          sy = 0.62;
        } else {
          const swell = Math.min(1, (t - 0.14) / 0.2);
          const wobble = Math.sin(t * 22) * 0.09;
          sx = 1 + swell * 0.42 + wobble;
          sy = 1 + swell * 0.42 - wobble;
        }
      }
      ctx.scale(sx, sy);

      // Heavy square rubber cone base
      ctx.fillStyle = "#c2410c";
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 3;
      ctx.fillRect(-52, -16, 104, 16);
      ctx.strokeRect(-52, -16, 104, 16);

      // Jagged glowing neon dorsal Kaiju fins along the sides!
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(-36, -34);
      ctx.lineTo(-56, -46);
      ctx.lineTo(-30, -56);
      ctx.lineTo(-48, -72);
      ctx.lineTo(-22, -78);
      ctx.lineTo(22, -78);
      ctx.lineTo(48, -72);
      ctx.lineTo(30, -56);
      ctx.lineTo(56, -46);
      ctx.lineTo(36, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Giant bright neon-orange inflatable cone body
      ctx.fillStyle = "#ff5400";
      ctx.beginPath();
      ctx.moveTo(-42, -16);
      ctx.lineTo(-14, -124);
      ctx.quadraticCurveTo(0, -134, 14, -124);
      ctx.lineTo(42, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Reflective white safety stripes across belly
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-32, -46);
      ctx.lineTo(32, -46);
      ctx.lineTo(27, -64);
      ctx.lineTo(-27, -64);
      ctx.closePath();
      ctx.fill();

      // Tiny silly waving T-Rex inflatable arms!
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.translate(side * 24, -74);
        ctx.rotate(side * (0.4 + Math.sin(t * 25) * 0.45));
        ctx.fillStyle = "#ff6d00";
        ctx.beginPath();
        ctx.ellipse(side * 14, 0, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Goofy giant Kaiju googly eyes + roaring toothy grin!
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-11, -102, 8.5, 0, Math.PI * 2);
      ctx.arc(11, -102, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#090b12";
      ctx.beginPath();
      ctx.arc(-9, -102, 3.8, 0, Math.PI * 2);
      ctx.arc(9, -102, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Toothy inflatable roar mouth
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.ellipse(0, -84, 16, t > 0 ? 11 : 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      for (let tx = -10; tx <= 10; tx += 6.5) {
        ctx.beginPath();
        ctx.moveTo(tx - 3, -90);
        ctx.lineTo(tx, -83);
        ctx.lineTo(tx + 3, -90);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  NS.OBSTACLES = OBSTACLES;
  NS.ObstacleCrashAnimator = ObstacleCrashAnimator;
})(window.AquaLine);
