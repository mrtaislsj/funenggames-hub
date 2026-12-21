// Build a Snowman Together - Articulated 8-Frame 32-Bit Live Classmate Builders & Snowball Arcs
// Renders active classmates gathered around the plaza snowman, running/rolling/tossing snowballs,
// cheering on stage unlocks, and firing cyan Co-Op Sync beams when working within 10s!
// Strictly ZERO emojis and ZERO SVG.

import {
  drawDitheredOval,
  drawPixelLine,
  drawShadedPixelSphere,
  SM_PALETTE
} from "../engine/sm-palette.js";

const PARKA_THEMES = [
  { coat: SM_PALETTE.crimsonCloth, hi: SM_PALETTE.crimsonHi, hat: SM_PALETTE.royalCloth, scarf: SM_PALETTE.amberBright },
  { coat: SM_PALETTE.royalCloth, hi: SM_PALETTE.royalHi, hat: SM_PALETTE.crimsonCloth, scarf: SM_PALETTE.auroraMint },
  { coat: SM_PALETTE.plumCloth, hi: SM_PALETTE.plumHi, hat: SM_PALETTE.amberMid, scarf: SM_PALETTE.snowCreamHi },
  { coat: SM_PALETTE.pineLight, hi: SM_PALETTE.auroraEmerald, hat: SM_PALETTE.emberOrange, scarf: SM_PALETTE.amberCore },
  { coat: SM_PALETTE.amberDeep, hi: SM_PALETTE.amberBright, hat: SM_PALETTE.royalCloth, scarf: SM_PALETTE.crimsonHi }
];

const SKIN_TONES = ["#f5cba7", "#eab68f", "#d99f78", "#f2d1b3"];

function hashId(str) {
  let h = 2166136261;
  const s = String(str || "builder");
  for (let i = 0; i < s.length; i += 1) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  }
  return h;
}

export class SnowmanBuildersDirector {
  constructor() {
    this.actors = new Map();
    this.projectiles = [];
    this.syncBeams = [];
  }

  /**
   * Syncs live builders from /api/snowman/state into smooth plaza positions around the snowman.
   */
  syncBuilders(activeBuilders = [], snowmanX = 165, snowmanBaseY = 210) {
    const seen = new Set();
    const list = activeBuilders.slice(0, 10);

    for (let i = 0; i < list.length; i += 1) {
      const b = list[i];
      const key = String(b.loginId || `b_${i}`).toLowerCase();
      seen.add(key);

      // Arrange builders in a natural crescent left and right of the snowman
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const targetX = Math.round(snowmanX + side * (46 + tier * 20));
      const targetY = Math.round(snowmanBaseY + 6 + (tier % 2) * 9 - (i === 0 ? 2 : 0));

      let actor = this.actors.get(key);
      if (!actor) {
        const h = hashId(key);
        actor = {
          key,
          loginId: b.loginId,
          label: b.label,
          isSelf: Boolean(b.isSelf),
          style: PARKA_THEMES[h % PARKA_THEMES.length],
          skin: SKIN_TONES[(h >> 3) % SKIN_TONES.length],
          x: targetX + side * 24,
          y: targetY,
          targetX,
          targetY,
          facing: -side,
          pose: "idle",
          poseTimer: 0,
          phase: (h % 100) / 15
        };
        this.actors.set(key, actor);
      } else {
        actor.label = b.label;
        actor.isSelf = Boolean(b.isSelf);
        actor.targetX = targetX;
        actor.targetY = targetY;
        actor.facing = targetX < snowmanX ? 1 : -1;
      }
    }

    for (const key of this.actors.keys()) {
      if (!seen.has(key)) {
        this.actors.delete(key);
      }
    }
  }

  /**
   * Triggers a snowball toss arc (and optional dual Co-Op Sync beam!) onto the giant snowman.
   */
  triggerContributionArc({ loginId, targetX, targetY, coopSync = false }) {
    const key = String(loginId || "").toLowerCase();
    let actor = this.actors.get(key);
    if (!actor && this.actors.size > 0) {
      actor = this.actors.values().next().value;
    }

    const startX = actor ? actor.x : targetX - 54;
    const startY = actor ? actor.y - 12 : targetY + 18;
    if (actor) {
      actor.pose = "toss";
      actor.poseTimer = 0.85;
    }

    this.projectiles.push({
      x0: startX,
      y0: startY,
      x1: targetX,
      y1: targetY,
      age: 0,
      duration: 0.52,
      coopSync
    });

    if (coopSync) {
      // Find a second classmate builder to launch a synchronized dual arc + cyan beam!
      let partner = null;
      for (const candidate of this.actors.values()) {
        if (!actor || candidate.key !== actor.key) {
          partner = candidate;
          break;
        }
      }
      const px0 = partner ? partner.x : targetX + 56;
      const py0 = partner ? partner.y - 12 : targetY + 16;
      if (partner) {
        partner.pose = "toss";
        partner.poseTimer = 0.85;
      }
      this.projectiles.push({
        x0: px0,
        y0: py0,
        x1: targetX,
        y1: targetY - 4,
        age: 0.05,
        duration: 0.52,
        coopSync: true
      });
      this.syncBeams.push({
        ax: startX,
        ay: startY - 2,
        bx: px0,
        by: py0 - 2,
        tx: targetX,
        ty: targetY,
        age: 0,
        ttl: 1.05
      });
    }
  }

  triggerAllCheer(duration = 2.0) {
    for (const actor of this.actors.values()) {
      actor.pose = "cheer";
      actor.poseTimer = duration;
    }
  }

  update(dt, particles, onImpact) {
    for (const actor of this.actors.values()) {
      const dx = actor.targetX - actor.x;
      const dy = actor.targetY - actor.y;
      if (Math.abs(dx) > 1.2 || Math.abs(dy) > 1.2) {
        actor.x += dx * Math.min(1, dt * 4.5);
        actor.y += dy * Math.min(1, dt * 4.5);
        if (actor.poseTimer <= 0) actor.pose = "run";
      } else if (actor.pose === "run" && actor.poseTimer <= 0) {
        actor.pose = "idle";
      }

      if (actor.poseTimer > 0) {
        actor.poseTimer -= dt;
        if (actor.poseTimer <= 0) {
          actor.pose = "idle";
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.age += dt;
      if (p.age >= p.duration) {
        if (particles) {
          particles.spawnSnowBurst(p.x1, p.y1, p.coopSync ? 44 : 28, p.coopSync);
        }
        if (onImpact) onImpact(p);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.syncBeams.length - 1; i >= 0; i -= 1) {
      this.syncBeams[i].age += dt;
      if (this.syncBeams[i].age >= this.syncBeams[i].ttl) {
        this.syncBeams.splice(i, 1);
      }
    }
  }

  drawShadows(ctx) {
    for (const actor of this.actors.values()) {
      drawDitheredOval(ctx, Math.round(actor.x), Math.round(actor.y + 1), 8, 3, SM_PALETTE.inkViolet, SM_PALETTE.snowShadow);
    }
  }

  drawActorsAndProjectiles(ctx, bloomCtx, timeSec, stageIndex) {
    const sorted = Array.from(this.actors.values()).sort((a, b) => a.y - b.y);

    for (const actor of sorted) {
      const ax = Math.round(actor.x);
      const ay = Math.round(actor.y);
      const f = actor.facing >= 0 ? 1 : -1;
      const animFrame = Math.floor((timeSec + actor.phase) * 8) % 8;

      const isCheer = stageIndex >= 7 || actor.pose === "cheer";
      const isRun = actor.pose === "run";
      const isToss = actor.pose === "toss";

      const hopY = isCheer
        ? -Math.abs(Math.round(Math.sin((timeSec + actor.phase) * 9) * 4))
        : isRun
          ? -(animFrame % 2)
          : 0;

      // Boots & articulated 8-frame stride
      const legStride = isRun ? (animFrame < 4 ? 2 : -2) : 0;
      ctx.fillStyle = SM_PALETTE.woodDeep;
      ctx.fillRect(ax - 3 + legStride, ay - 3 + hopY, 3, 3);
      ctx.fillRect(ax + 1 - legStride, ay - 3 + hopY, 3, 3);

      // Winter trousers
      ctx.fillStyle = SM_PALETTE.inkSlate;
      ctx.fillRect(ax - 3, ay - 7 + hopY, 7, 4);

      // Padded winter parka torso
      ctx.fillStyle = actor.style.coat;
      ctx.fillRect(ax - 5, ay - 15 + hopY, 10, 8);
      ctx.fillStyle = actor.style.hi;
      ctx.fillRect(ax - 4, ay - 15 + hopY, 3, 7);

      // Scarf collar
      ctx.fillStyle = actor.style.scarf;
      ctx.fillRect(ax - 4, ay - 16 + hopY, 8, 2);

      // Articulated arms (raised on cheer/toss, carrying snowball on idle/run)
      const armRaise = isCheer || isToss ? -5 : 0;
      ctx.fillStyle = actor.style.coat;
      ctx.fillRect(ax - 7, ay - 14 + hopY + armRaise, 2, 5);
      ctx.fillRect(ax + 5, ay - 14 + hopY + armRaise, 2, 5);

      // Held mini snowball when preparing next pack
      if (!isCheer && !isToss && animFrame % 4 < 3) {
        ctx.fillStyle = SM_PALETTE.snowCreamHi;
        ctx.fillRect(ax + f * 5 - 1, ay - 13 + hopY, 3, 3);
      }

      // Head & face
      ctx.fillStyle = actor.skin;
      ctx.fillRect(ax - 3, ay - 21 + hopY, 7, 5);
      ctx.fillStyle = SM_PALETTE.inkDeep;
      ctx.fillRect(ax + (f > 0 ? 1 : -2), ay - 19 + hopY, 1, 1);

      // Knitted bobble hat + cream pom-pom
      ctx.fillStyle = actor.style.hat;
      ctx.fillRect(ax - 4, ay - 24 + hopY, 9, 3);
      ctx.fillStyle = SM_PALETTE.snowCreamHi;
      ctx.fillRect(ax - 1, ay - 26 + hopY, 3, 2);

      // Subtle golden ring beneath self player
      if (actor.isSelf) {
        ctx.fillStyle = SM_PALETTE.amberBright;
        ctx.fillRect(ax - 4, ay + 2, 9, 1);
      }
    }

    // Cyan Co-Op Sync energy beams
    for (const bm of this.syncBeams) {
      const pulse = Math.sin(bm.age * 24) > 0 ? SM_PALETTE.syncCyan : SM_PALETTE.auroraMint;
      drawPixelLine(ctx, bm.ax, bm.ay, bm.tx, bm.ty, pulse, 1);
      drawPixelLine(ctx, bm.bx, bm.by, bm.tx, bm.ty, pulse, 1);
      if (bloomCtx) {
        drawPixelLine(bloomCtx, bm.ax >> 2, bm.ay >> 2, bm.tx >> 2, bm.ty >> 2, SM_PALETTE.syncCyan, 1);
        drawPixelLine(bloomCtx, bm.bx >> 2, bm.by >> 2, bm.tx >> 2, bm.ty >> 2, SM_PALETTE.syncCyan, 1);
      }
    }

    // Arcing 32-bit snowballs flying onto the snowman
    const ballRamp = [SM_PALETTE.snowShadow, SM_PALETTE.snowMid, SM_PALETTE.snowBright, SM_PALETTE.snowCreamHi];
    for (const p of this.projectiles) {
      const t = Math.max(0, Math.min(1, p.age / p.duration));
      const bx = Math.round(p.x0 + (p.x1 - p.x0) * t);
      const arc = Math.sin(t * Math.PI) * 34;
      const by = Math.round(p.y0 + (p.y1 - p.y0) * t - arc);
      drawShadedPixelSphere(ctx, bx, by, p.coopSync ? 5 : 4, ballRamp, p.coopSync ? SM_PALETTE.syncCyan : null);
      if (p.coopSync && bloomCtx) {
        bloomCtx.fillStyle = SM_PALETTE.syncCyan;
        bloomCtx.fillRect(bx >> 2, by >> 2, 2, 2);
      }
    }
  }

  /**
   * Returns normalized 0..1 screen anchor positions for crisp DOM overhead nameplates
   * ("[display name] · [class number]") so text NEVER blurs inside the low-res pixel buffer.
   */
  getOverheadAnchors(bufferW, bufferH) {
    const out = [];
    for (const actor of this.actors.values()) {
      out.push({
        loginId: actor.loginId,
        label: actor.label,
        isSelf: actor.isSelf,
        nx: Math.max(0.06, Math.min(0.94, actor.x / Math.max(1, bufferW))),
        ny: Math.max(0.12, Math.min(0.92, (actor.y - 29) / Math.max(1, bufferH)))
      });
    }
    return out;
  }
}
