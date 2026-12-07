/* ==========================================================================
   js/renderer.js — 7-Biome HTML5 Canvas Arena, Boss Sprites, FX & Hitsplats
   --------------------------------------------------------------------------
   Biomes:
     crypt (Bloodveld) · crandor (Elvarg) · cove (Kraken) · wilderness (Chaos)
     abyss (Abyssal Sire) · bandos (General Graardor) · volcano (TzTok-Jad)
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  class ArenaRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.w = 720;
      this.h = 450;
      this.dpr = 1;
      this.time = 0;

      this.mode = "wave"; // 'wave' | 'boss'
      this.biome = "crypt";
      this.waveTier = 1;
      this.bossDef = null;
      this.battle = null;
      this.player = null;
      this.equippedCape = null;

      this.bossImgs = {};
      this.particles = [];
      this.projectiles = [];
      this.hitsplats = [];
      this.xpDrops = [];
      this.banners = [];
      this.shatterPieces = [];

      this.shake = 0;
      this.flash = { color: "#ffffff", alpha: 0 };

      this.heroAnim = { lunge: 0, jump: 0, hurt: 0, specType: null, specT: 0, eatT: 0 };
      this.bossAnim = { lunge: 0, hurt: 0, roarT: 0, deadT: 0, dead: false, enterT: 0 };

      this.ambientSeeds = [];
      for (let i = 0; i < 46; i++) {
        this.ambientSeeds.push({
          x: Math.random(),
          y: Math.random(),
          s: 0.4 + Math.random() * 1.5,
          sp: 0.04 + Math.random() * 0.14,
          ph: Math.random() * Math.PI * 2
        });
      }

      this.preloadBosses();
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    preloadBosses() {
      if (G.BossSprites) G.BossSprites.preload();
      (G.Combat ? G.Combat.BOSSES : []).forEach((b) => {
        if (G.BossSprites) {
          this.bossImgs[b.id] = G.BossSprites.image(b.id, b.sprite);
        } else {
          const im = new Image();
          im.src = b.sprite;
          this.bossImgs[b.id] = im;
        }
      });
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.round(rect.width);
      this.h = Math.round(rect.height);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
    }

    setWaveScene(tier, nextBossDef, player, capeId) {
      this.mode = "wave";
      this.waveTier = tier || 1;
      this.bossDef = nextBossDef || null;
      this.biome = nextBossDef ? nextBossDef.biome : "crypt";
      this.battle = null;
      this.player = player;
      this.equippedCape = capeId || null;
      this.projectiles.length = 0;
      this.shatterPieces.length = 0;
      this.bossAnim.dead = false;
    }

    setBossScene(bossDef, battle, player, capeId) {
      this.mode = "boss";
      this.bossDef = bossDef;
      this.biome = bossDef.biome;
      this.battle = battle;
      this.player = player;
      this.equippedCape = capeId || null;
      this.projectiles.length = 0;
      this.hitsplats.length = 0;
      this.shatterPieces.length = 0;
      this.bossAnim = { lunge: 0, hurt: 0, roarT: 0, deadT: 0, dead: false, enterT: 1.0 };
      this.heroAnim = { lunge: 0, jump: 0, hurt: 0, specType: null, specT: 0, eatT: 0 };
      this.addShake(bossDef.id === "tztok_jad" ? 14 : 7);
      if (bossDef.id === "tztok_jad") this.addFlash("#ff551a", 0.35);
    }

    addShake(amount) {
      this.shake = Math.min(20, Math.max(this.shake, amount));
    }

    addFlash(color, alpha) {
      this.flash = { color, alpha: Math.max(this.flash.alpha, alpha || 0.25) };
    }

    heroPos() {
      return { x: this.w * 0.23, y: this.h * 0.74 };
    }

    bossPos() {
      return { x: this.w * 0.73, y: this.h * 0.72 };
    }

    spawnHitsplat(target, value, kind) {
      const base = target === "boss" ? this.bossPos() : this.heroPos();
      const spreadX = (Math.random() - 0.5) * 44;
      const spreadY = -58 - Math.random() * 44;
      this.hitsplats.push({
        x: base.x + spreadX,
        y: base.y + spreadY,
        vy: -16,
        value,
        kind: kind || (value > 0 ? "dmg" : "miss"),
        t: 0,
        dur: 1.15
      });
    }

    spawnXpDrop(xp, iconId, label) {
      if (xp <= 0 && !label) return;
      this.xpDrops.push({
        xp,
        iconId: iconId || "attack",
        label: label || "",
        y: this.h * 0.26,
        t: 0,
        dur: 1.85
      });
    }

    spawnBanner(text, subtext, color) {
      this.banners.push({ text, subtext: subtext || "", color: color || "#ffd24a", t: 0, dur: 2.2 });
    }

    triggerPlayerAttack(ev) {
      this.heroAnim.lunge = 1;
      if (ev.spec === "ags") {
        this.heroAnim.jump = 1;
        this.heroAnim.specType = "ags";
        this.heroAnim.specT = 0.75;
        this.addShake(11);
        this.addFlash("#ffe27a", 0.28);
      } else if (ev.spec === "claws") {
        this.heroAnim.specType = "claws";
        this.heroAnim.specT = 0.65;
        this.addShake(10);
        this.addFlash("#ff5238", 0.24);
      } else if (ev.spec === "whip") {
        this.heroAnim.specType = "whip";
        this.heroAnim.specT = 0.55;
        this.addShake(7);
      } else if (ev.spec === "dds") {
        this.heroAnim.specType = "dds";
        this.heroAnim.specT = 0.55;
        this.addShake(6);
      }

      const bp = this.bossPos();
      ev.hits.forEach((h, idx) => {
        setTimeout(() => {
          this.spawnHitsplat("boss", h, h > 0 ? "dmg" : "miss");
          if (h > 0) {
            this.bossAnim.hurt = 1;
            this.burst(bp.x - 18, bp.y - 70, ev.spec ? "#ffd55a" : "#ff5238", ev.spec ? 16 : 9);
          }
        }, idx * 95);
      });

      if (ev.total > 0) this.spawnXpDrop(ev.total * 4, ev.spec ? "spec" : "attack");
      if (ev.heal > 0) this.spawnHitsplat("hero", ev.heal, "heal");
    }

    triggerBossAttack(ev) {
      const hp = this.heroPos();
      const bp = this.bossPos();
      const fx = ev.attack.fx;
      this.bossAnim.lunge = 1;

      if (fx === "fire") {
        this.spawnStream(bp.x - 60, bp.y - 95, hp.x + 12, hp.y - 50, ["#ff551a", "#ffae2b", "#ffe96b"], 36);
        this.addFlash("#ff6a1a", 0.22);
      } else if (fx === "ice") {
        this.spawnStream(bp.x - 60, bp.y - 95, hp.x + 12, hp.y - 50, ["#56b8ff", "#aef0ff", "#ffffff"], 30);
        this.addFlash("#79d2ff", 0.2);
      } else if (fx === "poison") {
        this.spawnStream(bp.x - 60, bp.y - 95, hp.x + 12, hp.y - 50, ["#2ecc40", "#7bed55", "#1b7a2a"], 28);
        this.addFlash("#3fd14a", 0.18);
      } else if (fx === "magic" || fx === "chaos" || fx === "hex") {
        const cols = fx === "hex" ? ["#5ef27a", "#b8ffcb"] : fx === "chaos" ? ["#b15cff", "#ff77b9", "#6bc5ff"] : ["#4fa8ff", "#9cd3ff"];
        this.projectiles.push({ x0: bp.x - 50, y0: bp.y - 80, x1: hp.x + 8, y1: hp.y - 54, cols, t: 0, dur: 0.24 });
      } else if (fx === "arrow" || fx === "shockwave") {
        const cols = fx === "shockwave" ? ["#d9934c", "#ffe39c", "#9c5628"] : ["#6ee07a", "#d2ffbe"];
        this.spawnStream(bp.x - 45, bp.y - 55, hp.x + 8, hp.y - 34, cols, fx === "shockwave" ? 30 : 16);
        if (fx === "shockwave") this.addShake(11);
      } else if (fx === "smash" || fx === "slam" || fx === "roar") {
        this.addShake(fx === "smash" ? 13 : 9);
        this.burst(hp.x + 10, hp.y - 45, "#ff7847", 20);
      } else {
        this.burst(hp.x + 10, hp.y - 48, "#ff4b3e", 12);
      }

      if (ev.missed) {
        this.spawnHitsplat("hero", 0, "miss");
      } else if (ev.prayed && ev.dmg === 0) {
        this.spawnHitsplat("hero", 0, "block");
      } else {
        this.spawnHitsplat("hero", ev.dmg, ev.dmg > 0 ? "dmg" : "miss");
        if (ev.dmg > 0) {
          this.heroAnim.hurt = 1;
          this.addShake(Math.min(16, 4 + ev.dmg * 0.22));
        }
      }
    }

    triggerBossHeal(amount) {
      const bp = this.bossPos();
      this.spawnHitsplat("boss", amount, "heal");
      this.burst(bp.x, bp.y - 80, "#5ef275", 16);
    }

    triggerBossDeath() {
      const bp = this.bossPos();
      this.bossAnim.dead = true;
      this.bossAnim.deadT = 0;
      this.addShake(16);
      this.addFlash("#ffd966", 0.35);
      for (let i = 0; i < 68; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * 220;
        this.shatterPieces.push({
          x: bp.x + (Math.random() - 0.5) * 90,
          y: bp.y - 70 + (Math.random() - 0.5) * 100,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 95,
          sz: 4 + Math.random() * 9,
          col: ["#ffd24a", "#ff6a2a", "#9e9484", "#4a4339"][i % 4],
          t: 0,
          dur: 1.2 + Math.random() * 0.6
        });
      }
    }

    spawnStream(x0, y0, x1, y1, colors, count) {
      for (let i = 0; i < count; i++) {
        const f = i / count;
        this.particles.push({
          x: x0 + (x1 - x0) * f * 0.35 + (Math.random() - 0.5) * 14,
          y: y0 + (y1 - y0) * f * 0.35 + (Math.random() - 0.5) * 14,
          vx: (x1 - x0) * (1.8 + Math.random() * 0.7) + (Math.random() - 0.5) * 45,
          vy: (y1 - y0) * (1.8 + Math.random() * 0.7) + (Math.random() - 0.5) * 45,
          r: 5 + Math.random() * 9,
          col: colors[i % colors.length],
          t: 0,
          dur: 0.34 + Math.random() * 0.22
        });
      }
    }

    burst(x, y, col, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 40 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 25,
          r: 3 + Math.random() * 5,
          col,
          t: 0,
          dur: 0.35 + Math.random() * 0.25
        });
      }
    }

    render(dt) {
      dt = Math.min(dt || 0.016, 0.1);
      this.time += dt;
      this.updateAnims(dt);

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      if (this.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * this.shake * 1.4, (Math.random() - 0.5) * this.shake * 1.4);
        this.shake *= Math.pow(0.06, dt);
      } else {
        this.shake = 0;
      }

      this.drawBiome(ctx);
      this.drawAmbient(ctx);

      if (this.mode === "wave") {
        this.drawWaveCamp(ctx);
        this.drawHero(ctx);
      } else {
        if (this.battle && this.battle.boss.enraged && this.bossDef && this.bossDef.minions) {
          this.drawMinions(ctx);
        }
        this.drawHero(ctx);
        this.drawBoss(ctx);
        this.drawSpecOverlay(ctx);
      }

      this.drawProjectiles(ctx, dt);
      this.drawParticles(ctx, dt);
      this.drawShatter(ctx, dt);
      this.drawHitsplats(ctx, dt);
      this.drawXpDrops(ctx, dt);
      this.drawBanners(ctx, dt);

      if (this.flash.alpha > 0.01) {
        ctx.fillStyle = this.flash.color;
        ctx.globalAlpha = this.flash.alpha;
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.globalAlpha = 1;
        this.flash.alpha *= Math.pow(0.03, dt);
      }

      ctx.restore();
    }

    updateAnims(dt) {
      const h = this.heroAnim;
      const b = this.bossAnim;
      h.lunge = Math.max(0, h.lunge - dt * 3.4);
      h.jump = Math.max(0, h.jump - dt * 1.8);
      h.hurt = Math.max(0, h.hurt - dt * 4.2);
      h.specT = Math.max(0, h.specT - dt);
      h.eatT = Math.max(0, h.eatT - dt * 2.5);
      b.lunge = Math.max(0, b.lunge - dt * 3.1);
      b.hurt = Math.max(0, b.hurt - dt * 4.5);
      b.enterT = Math.max(0, b.enterT - dt * 1.6);
      if (b.dead) b.deadT += dt;
    }

    drawBiome(ctx) {
      const w = this.w;
      const h = this.h;
      const horizon = h * 0.62;
      const pal = {
        crypt: { sky0: "#120c10", sky1: "#2d1a22", ground0: "#241d20", ground1: "#120e10", accent: "#c9384a", rock: "#1d1519" },
        crandor: { sky0: "#1a110d", sky1: "#4a1e12", ground0: "#2b2019", ground1: "#17110d", accent: "#e85d1a", rock: "#261b15" },
        cove: { sky0: "#07151b", sky1: "#123845", ground0: "#0e2b36", ground1: "#07171f", accent: "#28b8c9", rock: "#0b222b" },
        wilderness: { sky0: "#0d0f18", sky1: "#23283d", ground0: "#1c1f29", ground1: "#0f1117", accent: "#7c6cf0", rock: "#171a24" },
        abyss: { sky0: "#140608", sky1: "#3b1016", ground0: "#291014", ground1: "#120709", accent: "#e03448", rock: "#210a0d" },
        bandos: { sky0: "#14160f", sky1: "#2f3322", ground0: "#26281c", ground1: "#13140e", accent: "#b89b3c", rock: "#1d1f15" },
        volcano: { sky0: "#170604", sky1: "#571608", ground0: "#24120d", ground1: "#0e0604", accent: "#ff6614", rock: "#1d0c08" }
      }[this.biome] || { sky0: "#1a1510", sky1: "#3a2d20", ground0: "#2a2118", ground1: "#14100c", accent: "#d99b26", rock: "#201912" };

      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, pal.sky0);
      sky.addColorStop(1, pal.sky1);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizon + 2);

      // Silhouette mountains / cavern arches
      ctx.fillStyle = pal.rock;
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      const peaks = [0, 0.12, 0.24, 0.39, 0.53, 0.68, 0.84, 1];
      const heights = [0.36, 0.22, 0.33, 0.18, 0.31, 0.16, 0.28, 0.35];
      peaks.forEach((px, i) => ctx.lineTo(px * w, horizon - heights[i] * h));
      ctx.lineTo(w, horizon);
      ctx.closePath();
      ctx.fill();

      // Floor
      const grd = ctx.createLinearGradient(0, horizon, 0, h);
      grd.addColorStop(0, pal.ground0);
      grd.addColorStop(1, pal.ground1);
      ctx.fillStyle = grd;
      ctx.fillRect(0, horizon, w, h - horizon);

      if (this.biome === "cove") {
        // Swirling turquoise whirlpool rings around Kraken
        const bp = this.bossPos();
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const rad = 52 + ((this.time * 28 + k * 34) % 96);
          ctx.strokeStyle = `rgba(74, 219, 232, ${Math.max(0, 0.45 - rad / 220)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(bp.x, bp.y + 8, rad, rad * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (this.biome === "crandor" || this.biome === "abyss" || this.biome === "volcano") {
        // Surging lava / abyssal fissures
        const pulse = 0.68 + 0.32 * Math.sin(this.time * (this.biome === "volcano" ? 4.0 : 2.4));
        ctx.save();
        ctx.globalAlpha = (this.biome === "volcano" ? 0.65 : 0.45) * pulse;
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.ellipse(w * 0.52, horizon + 12, w * 0.46, this.biome === "volcano" ? 13 : 9, 0, 0, Math.PI * 2);
        ctx.fill();
        if (this.biome === "volcano") {
          // Glowing magma veins cracking across Fight Cave floor
          ctx.strokeStyle = "#ffae2b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(w * 0.15, h * 0.86);
          ctx.lineTo(w * 0.36, h * 0.78);
          ctx.lineTo(w * 0.62, h * 0.88);
          ctx.lineTo(w * 0.85, h * 0.75);
          ctx.stroke();
        }
        ctx.restore();
      } else if (this.biome === "wilderness") {
        [0.14, 0.38, 0.64, 0.88].forEach((ox, idx) => {
          const bx = w * ox;
          const bh = 62 + (idx % 2) * 18;
          ctx.fillStyle = "#252938";
          ctx.beginPath();
          ctx.moveTo(bx - 12, horizon + 6);
          ctx.lineTo(bx - 8, horizon - bh);
          ctx.lineTo(bx, horizon - bh - 14);
          ctx.lineTo(bx + 8, horizon - bh);
          ctx.lineTo(bx + 12, horizon + 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(140, 125, 255, ${0.35 + 0.25 * Math.sin(this.time * 3 + idx)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx, horizon - bh + 8);
          ctx.lineTo(bx, horizon - 8);
          ctx.stroke();
        });
      } else if (this.biome === "bandos" || this.biome === "crypt") {
        [0.14, 0.5, 0.86].forEach((cx, idx) => {
          const px = w * cx;
          ctx.fillStyle = this.biome === "crypt" ? "#292026" : "#2c2e22";
          ctx.fillRect(px - 14, h * 0.14, 28, horizon - h * 0.14 + 6);
          const flick = 4 * Math.sin(this.time * 9 + idx * 2);
          const fg = ctx.createRadialGradient(px, h * 0.34, 2, px, h * 0.34, 26 + flick);
          fg.addColorStop(0, this.biome === "crypt" ? "rgba(255, 160, 160, 0.85)" : "rgba(255, 232, 130, 0.9)");
          fg.addColorStop(0.5, this.biome === "crypt" ? "rgba(190, 40, 60, 0.45)" : "rgba(235, 118, 30, 0.45)");
          fg.addColorStop(1, "rgba(235, 118, 30, 0)");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(px, h * 0.34, 28, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.strokeStyle = "rgba(255, 235, 190, 0.06)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.76, w * 0.41, h * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawAmbient(ctx) {
      const col =
        this.biome === "cove"
          ? "rgba(110, 232, 245, 0.42)"
          : this.biome === "wilderness"
          ? "rgba(162, 145, 255, 0.45)"
          : this.biome === "volcano"
          ? "rgba(255, 165, 55, 0.65)"
          : "rgba(255, 132, 52, 0.48)";
      ctx.fillStyle = col;
      this.ambientSeeds.forEach((p) => {
        const y = (((p.y - this.time * p.sp) % 1) + 1) % 1;
        const x = (p.x + Math.sin(this.time * 1.2 + p.ph) * 0.02 + 1) % 1;
        ctx.beginPath();
        ctx.arc(x * this.w, y * this.h * 0.88, p.s * 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawWaveCamp(ctx) {
      const cx = this.w * 0.56;
      const cy = this.h * 0.73;
      const gx = this.w * 0.77;
      const gy = this.h * 0.67;

      ctx.save();
      const portalGlow = ctx.createRadialGradient(gx, gy - 38, 6, gx, gy - 38, 68);
      portalGlow.addColorStop(0, "rgba(255, 196, 77, 0.42)");
      portalGlow.addColorStop(1, "rgba(255, 110, 30, 0)");
      ctx.fillStyle = portalGlow;
      ctx.beginPath();
      ctx.arc(gx, gy - 38, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#5b5142";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(gx, gy - 26, 38, Math.PI, 0);
      ctx.moveTo(gx - 38, gy - 26);
      ctx.lineTo(gx - 38, gy + 18);
      ctx.moveTo(gx + 38, gy - 26);
      ctx.lineTo(gx + 38, gy + 18);
      ctx.stroke();

      if (this.bossDef && this.bossImgs[this.bossDef.id] && this.bossImgs[this.bossDef.id].complete) {
        const im = this.bossImgs[this.bossDef.id] || (G.BossSprites && G.BossSprites.image(this.bossDef.id, this.bossDef.sprite));
        const scale = Math.min(76 / im.width, 76 / im.height);
        ctx.globalAlpha = 0.45 + 0.1 * Math.sin(this.time * 2.2);
        ctx.drawImage(im, gx - (im.width * scale) / 2, gy - 28 - (im.height * scale) / 2, im.width * scale, im.height * scale);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = "#4d3119";
      ctx.fillRect(cx - 18, cy + 4, 36, 6);
      const fl = 4 * Math.sin(this.time * 11);
      const fg = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 36);
      fg.addColorStop(0, "rgba(255, 240, 150, 0.95)");
      fg.addColorStop(0.45, "rgba(255, 128, 32, 0.65)");
      fg.addColorStop(1, "rgba(255, 90, 20, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffbe3b";
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 5);
      ctx.quadraticCurveTo(cx - 4, cy - 22 - fl, cx, cy - 26 - fl);
      ctx.quadraticCurveTo(cx + 6, cy - 20 + fl * 0.5, cx + 11, cy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawHero(ctx) {
      const base = this.heroPos();
      const h = this.heroAnim;
      const bob = Math.sin(this.time * 3.2) * 2.5;
      const lungeX = Math.sin(h.lunge * Math.PI) * 58;
      const jumpY = Math.sin(h.jump * Math.PI) * 56;
      const x = base.x + lungeX;
      const y = base.y + bob - jumpY;

      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.ellipse(x, base.y + 8, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cape
      const capeCols =
        this.equippedCape === "fire"
          ? ["#d94414", "#ffe054"]
          : this.equippedCape === "bandos"
          ? ["#7d2918", "#ff9429"]
          : this.equippedCape === "obsidian"
          ? ["#1c1716", "#d94126"]
          : ["#3a2d22", "#6e563f"];
      ctx.fillStyle = capeCols[0];
      ctx.strokeStyle = capeCols[1];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 62);
      ctx.lineTo(x - 26 - Math.sin(this.time * 4) * 3, y - 6);
      ctx.lineTo(x - 6, y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#5a6069";
      ctx.strokeStyle = "#0f0f12";
      ctx.lineWidth = 2;
      ctx.fillRect(x - 11, y - 28, 9, 26);
      ctx.strokeRect(x - 11, y - 28, 9, 26);
      ctx.fillRect(x + 2, y - 28, 9, 26);
      ctx.strokeRect(x + 2, y - 28, 9, 26);

      ctx.fillStyle = "#3b2c20";
      ctx.fillRect(x - 12, y - 5, 12, 7);
      ctx.fillRect(x + 2, y - 5, 12, 7);

      const torsoTint = h.hurt > 0 ? "#c93b2b" : this.battle && this.battle.s.poison ? "#4d7850" : "#78808c";
      ctx.fillStyle = torsoTint;
      ctx.beginPath();
      ctx.roundRect(x - 15, y - 64, 30, 38, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#c9a24b";
      ctx.fillRect(x - 3, y - 60, 6, 28);

      ctx.fillStyle = "#b5432a";
      ctx.strokeStyle = "#e0b858";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 58);
      ctx.lineTo(x - 6, y - 58);
      ctx.lineTo(x - 6, y - 38);
      ctx.lineTo(x - 13, y - 28);
      ctx.lineTo(x - 20, y - 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#dc382c";
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 86);
      ctx.quadraticCurveTo(x - 18, y - 96, x - 14, y - 76);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = h.hurt > 0 ? "#d94c3d" : "#8b94a3";
      ctx.strokeStyle = "#0f0f12";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 12, y - 84, 24, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#14161a";
      ctx.fillRect(x - 6, y - 75, 14, 4);

      const wepId =
        this.battle && this.battle.s.disarmed
          ? "fists"
          : this.player
          ? this.player.weaponId
          : "wooden_sword";
      const wImg = G.Icons ? G.Icons.image(wepId) : null;
      if (wImg && wImg.complete && wImg.naturalWidth > 0) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const swingAng = -0.35 + Math.sin(h.lunge * Math.PI) * 1.25;
        ctx.translate(x + 15, y - 48);
        ctx.rotate(swingAng);
        ctx.drawImage(wImg, -6, -34, 42, 42);
        ctx.restore();
      }

      if (this.battle && this.battle.s.frozen > 0) {
        ctx.fillStyle = "rgba(130, 220, 255, 0.38)";
        ctx.strokeStyle = "rgba(210, 248, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 24, y + 4);
        ctx.lineTo(x - 18, y - 74);
        ctx.lineTo(x + 2, y - 92);
        ctx.lineTo(x + 22, y - 70);
        ctx.lineTo(x + 24, y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (this.battle && this.battle.s.prayer) {
        const pDef = G.Combat.PRAYERS[this.battle.s.prayer];
        const pImg = pDef && G.Icons ? G.Icons.image(pDef.icon) : null;
        const py = y - 116 + Math.sin(this.time * 4) * 2;
        ctx.fillStyle = "rgba(255, 244, 190, 0.22)";
        ctx.beginPath();
        ctx.arc(x, py, 20, 0, Math.PI * 2);
        ctx.fill();
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(pImg, x - 17, py - 17, 34, 34);
          ctx.imageSmoothingEnabled = true;
        }
      }

      if (this.mode === "boss" && this.player) {
        this.drawMiniBar(ctx, x, y - 94, 54, 6, this.player.hp, this.player.maxHp);
      }

      ctx.restore();
    }

    drawBoss(ctx) {
      if (!this.bossDef || (this.bossAnim.dead && this.bossAnim.deadT > 0.35)) return;
      const base = this.bossPos();
      const b = this.bossAnim;
      const battle = this.battle;
      const im = this.bossImgs[this.bossDef.id] || (G.BossSprites && G.BossSprites.image(this.bossDef.id, this.bossDef.sprite));

      const hover =
        this.bossDef.id === "chaos_elemental"
          ? Math.sin(this.time * 2.8) * 9
          : this.bossDef.id === "kraken"
          ? Math.sin(this.time * 2.4) * 5
          : Math.sin(this.time * 2.2) * 3.2;
      const lungeX = -Math.sin(b.lunge * Math.PI) * 64;
      const enterOffset = b.enterT * 90;
      // TzTok-Jad rears slightly upward on Magic Fireball wind-up!
      const tp = battle ? battle.telegraphProgress() : null;
      const jadRear =
        this.bossDef.id === "tztok_jad" && tp && tp.attack.style === "magic" ? Math.sin(tp.p * Math.PI) * 24 : 0;

      const x = base.x + lungeX + enterOffset;
      const y = base.y + hover - jadRear;

      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.52)";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 12, 76, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      if (battle && battle.boss.enraged) {
        const rg = ctx.createRadialGradient(x, y - 82, 12, x, y - 82, 130);
        rg.addColorStop(0, "rgba(255, 72, 28, 0.45)");
        rg.addColorStop(1, "rgba(255, 40, 10, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y - 82, 130, 0, Math.PI * 2);
        ctx.fill();
      }

      if (tp) {
        const st = G.Combat.STYLES[tp.attack.style];
        ctx.save();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 3.8;
        ctx.globalAlpha = 0.55 + 0.42 * tp.p;
        ctx.beginPath();
        ctx.ellipse(base.x, base.y + 10, 84 * (1.25 - 0.35 * tp.p), 22 * (1.25 - 0.35 * tp.p), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (im && im.complete && im.naturalWidth > 0) {
        const isBig = this.bossDef.id === "tztok_jad" || this.bossDef.id === "graardor" || this.bossDef.id === "abyssal_sire";
        const maxBoxW = Math.min(this.w * (isBig ? 0.42 : 0.38), isBig ? 305 : 270);
        const maxBoxH = Math.min(this.h * (isBig ? 0.6 : 0.54), isBig ? 265 : 235);
        const scale = Math.min(maxBoxW / im.width, maxBoxH / im.height);
        const dw = im.width * scale;
        const dh = im.height * scale;
        const liftY = this.bossDef.id === "chaos_elemental" ? 32 : 0;

        if (b.dead) ctx.globalAlpha = Math.max(0, 1 - b.deadT * 3);
        ctx.drawImage(im, x - dw / 2, y - dh - liftY + 12, dw, dh);

        if (b.hurt > 0) {
          ctx.strokeStyle = `rgba(255, 95, 70, ${b.hurt * 0.72})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y - dh * 0.48 - liftY, Math.max(dw, dh) * 0.42, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (battle) {
        const barY = Math.max(24, y - Math.min(this.h * 0.56, 238));
        this.drawMiniBar(ctx, x, barY, 112, 8, battle.boss.hp, battle.boss.maxHp);
      }

      ctx.restore();
    }

    drawMinions(ctx) {
      const minions = this.bossDef.minions || [];
      minions.forEach((m, i) => {
        const mx = this.w * (0.54 + i * 0.14);
        const my = this.h * 0.59 + Math.sin(this.time * 4 + i * 1.7) * 3;
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(mx, my + 4, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = this.bossDef.id === "tztok_jad" ? "#5c2614" : "#3c4030";
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(mx - 10, my - 30, 20, 30, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(mx, my - 36, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    drawSpecOverlay(ctx) {
      const h = this.heroAnim;
      if (h.specT <= 0) return;
      const bp = this.bossPos();
      ctx.save();
      if (h.specType === "claws") {
        ctx.strokeStyle = "#ff3b2f";
        ctx.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const oy = -110 + i * 18;
          ctx.beginPath();
          ctx.moveTo(bp.x - 54, bp.y + oy - 16);
          ctx.lineTo(bp.x + 54, bp.y + oy + 22);
          ctx.stroke();
        }
      } else if (h.specType === "ags") {
        const g = ctx.createLinearGradient(bp.x, bp.y - 210, bp.x, bp.y + 10);
        g.addColorStop(0, "rgba(255, 240, 150, 0)");
        g.addColorStop(0.5, `rgba(255, 224, 102, ${h.specT})`);
        g.addColorStop(1, "rgba(255, 170, 30, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(bp.x - 24, bp.y - 210, 48, 220);
      } else if (h.specType === "whip") {
        const hp = this.heroPos();
        ctx.strokeStyle = "#d92b4b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(hp.x + 22, hp.y - 46);
        ctx.bezierCurveTo(hp.x + 120, hp.y - 120, bp.x - 90, bp.y - 10, bp.x, bp.y - 72);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMiniBar(ctx, cx, y, w, h, cur, max) {
      const pct = Math.max(0, Math.min(1, cur / Math.max(1, max)));
      ctx.fillStyle = "rgba(18, 12, 10, 0.88)";
      ctx.fillRect(cx - w / 2 - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = "#8c1616";
      ctx.fillRect(cx - w / 2, y, w, h);
      ctx.fillStyle = "#22b838";
      ctx.fillRect(cx - w / 2, y, w * pct, h);
    }

    drawProjectiles(ctx, dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt;
        const k = Math.min(1, p.t / p.dur);
        const x = p.x0 + (p.x1 - p.x0) * k;
        const y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 32;
        ctx.save();
        const g = ctx.createRadialGradient(x, y, 2, x, y, 18);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.45, p.cols[0]);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p.t >= p.dur) this.projectiles.splice(i, 1);
      }
    }

    drawParticles(ctx, dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.t += dt;
        if (p.t >= p.dur) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const a = 1 - p.t / p.dur;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawShatter(ctx, dt) {
      for (let i = this.shatterPieces.length - 1; i >= 0; i--) {
        const s = this.shatterPieces[i];
        s.t += dt;
        if (s.t >= s.dur) {
          this.shatterPieces.splice(i, 1);
          continue;
        }
        s.vy += 280 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.save();
        ctx.globalAlpha = 1 - s.t / s.dur;
        ctx.fillStyle = s.col;
        ctx.fillRect(s.x - s.sz / 2, s.y - s.sz / 2, s.sz, s.sz);
        ctx.restore();
      }
    }

    drawHitsplats(ctx, dt) {
      for (let i = this.hitsplats.length - 1; i >= 0; i--) {
        const s = this.hitsplats[i];
        s.t += dt;
        if (s.t >= s.dur) {
          this.hitsplats.splice(i, 1);
          continue;
        }
        s.y += s.vy * dt;
        const alpha = s.t > s.dur * 0.7 ? (s.dur - s.t) / (s.dur * 0.3) : 1;
        const colors = {
          dmg: ["#b81414", "#ff4d3d"],
          miss: ["#1a4aa8", "#5da2ff"],
          poison: ["#1c7a26", "#5ee068"],
          block: ["#5a358c", "#b88cff"],
          heal: ["#167a42", "#6bf29d"]
        }[s.kind] || ["#b81414", "#ff4d3d"];

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        const r = 15;
        ctx.fillStyle = colors[0];
        ctx.strokeStyle = "#080605";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const ang = (k * Math.PI) / 6;
          const rad = k % 2 === 0 ? r : r * 0.78;
          const px = s.x + Math.cos(ang) * rad;
          const py = s.y + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const txt = s.kind === "heal" ? "+" + s.value : String(s.value);
        ctx.font = "16px 'GielinorPlain11', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#000000";
        ctx.fillText(txt, s.x + 1, s.y + 1.5);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(txt, s.x, s.y + 0.5);
        ctx.restore();
      }
    }

    drawXpDrops(ctx, dt) {
      for (let i = this.xpDrops.length - 1; i >= 0; i--) {
        const d = this.xpDrops[i];
        d.t += dt;
        if (d.t >= d.dur) {
          this.xpDrops.splice(i, 1);
          continue;
        }
        const y = d.y - d.t * 36;
        const x = this.w - 18;
        const alpha = d.t > d.dur * 0.68 ? (d.dur - d.t) / (d.dur * 0.32) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = "18px 'GielinorPlain11', monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        const label = d.label || "+" + d.xp + " XP";
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = "#000000";
        ctx.fillText(label, x + 1, y + 1);
        ctx.fillStyle = "#ffe45e";
        ctx.fillText(label, x, y);

        const ic = G.Icons ? G.Icons.image(d.iconId) : null;
        if (ic && ic.complete && ic.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(ic, x - tw - 24, y - 10, 20, 20);
          ctx.imageSmoothingEnabled = true;
        }
        ctx.restore();
      }
    }

    drawBanners(ctx, dt) {
      for (let i = this.banners.length - 1; i >= 0; i--) {
        const b = this.banners[i];
        b.t += dt;
        if (b.t >= b.dur) {
          this.banners.splice(i, 1);
          continue;
        }
        const alpha = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? (b.dur - b.t) / (0.35) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        const cy = this.h * 0.2;
        ctx.fillStyle = "rgba(18, 14, 10, 0.88)";
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        const bw = Math.min(this.w - 36, 420);
        ctx.beginPath();
        ctx.roundRect(this.w / 2 - bw / 2, cy - 28, bw, b.subtext ? 54 : 38, 6);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = "22px 'GielinorQuill8', 'GielinorPlain11', sans-serif";
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, this.w / 2, cy - (b.subtext ? 5 : -1));
        if (b.subtext) {
          ctx.font = "15px 'GielinorPlain11', sans-serif";
          ctx.fillStyle = "#e8dcc2";
          ctx.fillText(b.subtext, this.w / 2, cy + 16);
        }
        ctx.restore();
      }
    }
  }

  G.ArenaRenderer = ArenaRenderer;
})(typeof window !== "undefined" ? window : globalThis);
