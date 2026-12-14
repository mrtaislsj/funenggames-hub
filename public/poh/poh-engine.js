// 60fps 2.5D Isometric POH Canvas Engine, Depth Sorter, Particles & Chibi AI (ZERO SVG)
import { drawStudentFrame } from "../hub/sprites-student.js";
import { POH_ROOM_TYPES } from "./poh-catalog.js";
import {
  drawIsometricRoomBackdrop,
  drawPohHotspotPedestal,
  drawPohItem,
  isoToScreen
} from "./poh-sprites.js";

const LOGICAL_W = 860;
const LOGICAL_H = 470;
const ORIGIN_X = 430;
const ORIGIN_Y = 178;

export class PohEngine {
  constructor(canvas, audio, { onHotspotSelect, onRoomStep } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.canvas.width = LOGICAL_W;
    this.canvas.height = LOGICAL_H;
    this.audio = audio;
    this.onHotspotSelect = onHotspotSelect || (() => {});
    this.onRoomStep = onRoomStep || (() => {});

    this.buildMode = false;
    this.selectedHotspotId = null;
    this.layout = null;
    this.hostLook = null;
    this.itemCatalog = {};

    // Offscreen 96x128 student sprite buffer for crisp chibi compositing
    this.avatarBuf = document.createElement("canvas");
    this.avatarBuf.width = 96;
    this.avatarBuf.height = 128;
    this.avatarCtx = this.avatarBuf.getContext("2d");

    // Autonomous Chibi Avatar State Machine
    this.avatar = {
      gx: 2.5,
      gy: 2.9,
      targetGx: 2.5,
      targetGy: 2.9,
      targetHotspotId: null,
      state: "IDLE", // IDLE | WALK | INTERACT
      timer: 40,
      interactingItemId: null,
      speech: "",
      speechTimer: 0
    };

    this.particles = [];
    this.roamingPets = new Map();
    this.roamRoomSignature = "";
    this.tick = 0;
    this.rafId = null;
    this.lastFrameMs = 0;

    this._bindCanvasInput();
  }

  setSceneData({ layout, hostLook, itemCatalog }) {
    this.layout = layout;
    this.hostLook = hostLook;
    this.itemCatalog = itemCatalog || {};
  }

  setBuildMode(enabled) {
    this.buildMode = Boolean(enabled);
    if (this.buildMode) {
      this.avatar.state = "IDLE";
      this.avatar.interactingItemId = null;
    }
  }

  setSelectedHotspot(id) {
    this.selectedHotspotId = id;
  }

  getActiveCell() {
    if (!this.layout || !Array.isArray(this.layout.grid)) return null;
    return this.layout.grid[this.layout.activeCell ?? 4] || this.layout.grid[4];
  }

  getActiveRoomDef() {
    const cell = this.getActiveCell();
    return POH_ROOM_TYPES[cell?.type] || POH_ROOM_TYPES.parlour;
  }

  getNeighbors() {
    if (!this.layout || !Array.isArray(this.layout.grid)) return {};
    const idx = this.layout.activeCell ?? 4;
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    return {
      north: row > 0 && this.layout.grid[(row - 1) * 3 + col] ? (row - 1) * 3 + col : null,
      south: row < 2 && this.layout.grid[(row + 1) * 3 + col] ? (row + 1) * 3 + col : null,
      west: col > 0 && this.layout.grid[row * 3 + (col - 1)] ? row * 3 + (col - 1) : null,
      east: col < 2 && this.layout.grid[row * 3 + (col + 1)] ? row * 3 + (col + 1) : null
    };
  }

  start() {
    if (this.rafId) return;
    const loop = (ts) => {
      if (!this.canvas.isConnected) {
        this.rafId = null;
        return;
      }
      if (ts - this.lastFrameMs >= 33) {
        this.lastFrameMs = ts;
        this.tick += 1;
        this.update();
        this.render();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  commandInteractWithHotspot(spotId) {
    const roomDef = this.getActiveRoomDef();
    const spot = roomDef.hotspots.find((h) => h.id === spotId);
    if (!spot) return;
    this.avatar.targetHotspotId = spot.id;
    // Stand neatly right in front of the hotspot
    this.avatar.targetGx = Math.min(4.5, Math.max(0.5, spot.gx + 0.15));
    this.avatar.targetGy = Math.min(4.5, Math.max(0.6, spot.gy + 0.45));
    this.avatar.state = "WALK";
    this.avatar.interactingItemId = null;
  }

  spawnParticles(type, sx, sy, count = 6) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        type,
        x: sx + (Math.random() - 0.5) * 26,
        y: sy - 20 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.9 - Math.random() * 1.1,
        life: 40 + Math.floor(Math.random() * 25),
        color:
          type === "note"
            ? i % 2 === 0
              ? "#fde047"
              : "#38bdf8"
            : type === "bubble"
              ? "#67e8f9"
              : type === "holo"
                ? "#22d3ee"
                : "#f472b6"
      });
    }
  }

  update() {
    const cell = this.getActiveCell();
    const roomDef = this.getActiveRoomDef();
    if (!cell) return;

    // Ambient furniture particles (bubbles, holo motes, koi ripples)
    if (this.tick % 14 === 0) {
      for (const spot of roomDef.hotspots) {
        const placed = cell.items?.[spot.id];
        if (!placed) continue;
        const pt = isoToScreen(spot.gx, spot.gy, ORIGIN_X, ORIGIN_Y);
        if (placed.id === "furn_jellyfish_tank" || placed.id === "furn_aquarium") {
          this.spawnParticles("bubble", pt.x, pt.y - 30, 1);
        } else if (placed.id === "furn_hologram_table") {
          this.spawnParticles("holo", pt.x, pt.y - 26, 1);
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.avatar.speechTimer > 0) {
      this.avatar.speechTimer -= 1;
      if (this.avatar.speechTimer === 0) this.avatar.speech = "";
    }

    // Autonomous Safari Menagerie Roaming Pets (in Normal Mode!)
    this._syncAndStepRoamingPets(cell, roomDef);

    if (this.buildMode) return;

    // Autonomous AI State Machine
    if (this.avatar.state === "WALK") {
      const dx = this.avatar.targetGx - this.avatar.gx;
      const dy = this.avatar.targetGy - this.avatar.gy;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) {
        this.avatar.gx = this.avatar.targetGx;
        this.avatar.gy = this.avatar.targetGy;
        this._beginInteractionAtTarget(cell);
      } else {
        const step = 0.048;
        this.avatar.gx += (dx / dist) * step;
        this.avatar.gy += (dy / dist) * step;
        if (this.tick % 11 === 0) {
          this.audio?.playFootstep();
        }
      }
    } else if (this.avatar.state === "INTERACT") {
      this.avatar.timer -= 1;
      if (this.avatar.interactingItemId === "furn_piano" && this.tick % 12 === 0) {
        const pt = isoToScreen(this.avatar.gx, this.avatar.gy, ORIGIN_X, ORIGIN_Y);
        this.spawnParticles("note", pt.x, pt.y - 44, 1);
      }
      if (this.avatar.timer <= 0) {
        this.avatar.state = "IDLE";
        this.avatar.interactingItemId = null;
        this.avatar.timer = 45 + Math.floor(Math.random() * 45);
      }
    } else {
      // IDLE -> pick a new placed hotspot or cozy tile to visit
      this.avatar.timer -= 1;
      if (this.avatar.timer <= 0) {
        const placedSpots = roomDef.hotspots.filter((h) => cell.items?.[h.id]?.id);
        if (placedSpots.length > 0 && Math.random() < 0.8) {
          const pick = placedSpots[Math.floor(Math.random() * placedSpots.length)];
          this.commandInteractWithHotspot(pick.id);
        } else {
          this.avatar.targetHotspotId = null;
          this.avatar.targetGx = 1.0 + Math.random() * 3.0;
          this.avatar.targetGy = 1.2 + Math.random() * 2.8;
          this.avatar.state = "WALK";
        }
      }
    }
  }

  _syncAndStepRoamingPets(cell, roomDef) {
    if (!cell || !roomDef) return;
    const pokeSpots = [];
    for (const spot of roomDef.hotspots) {
      const id = cell.items?.[spot.id]?.id;
      if (typeof id === "string" && id.startsWith("pokemon_")) {
        pokeSpots.push({ spot, itemId: id });
      }
    }

    const sig = `${this.layout?.activeCell ?? 4}:${pokeSpots.map((p) => `${p.spot.id}=${p.itemId}`).join(",")}`;
    if (sig !== this.roamRoomSignature) {
      this.roamRoomSignature = sig;
      this.roamingPets.clear();
      pokeSpots.forEach(({ spot, itemId }, idx) => {
        this.roamingPets.set(spot.id, {
          spotId: spot.id,
          itemId,
          gx: spot.gx,
          gy: spot.gy,
          targetGx: spot.gx,
          targetGy: spot.gy,
          rot: 0,
          waitTimer: 18 + idx * 14
        });
      });
    }

    if (this.buildMode) return;

    for (const pet of this.roamingPets.values()) {
      const dx = pet.targetGx - pet.gx;
      const dy = pet.targetGy - pet.gy;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.06) {
        const spd = 0.032;
        pet.gx += (dx / dist) * spd;
        pet.gy += (dy / dist) * spd;
        pet.rot = dx - dy >= 0 ? 0 : 1;
      } else {
        pet.waitTimer -= 1;
        if (pet.waitTimer <= 0) {
          pet.targetGx = 0.85 + Math.random() * 3.3;
          pet.targetGy = 0.95 + Math.random() * 3.1;
          pet.waitTimer = 40 + Math.floor(Math.random() * 55);
        }
      }
    }
  }

  _beginInteractionAtTarget(cell) {
    const spotId = this.avatar.targetHotspotId;
    const placed = spotId ? cell.items?.[spotId] : null;
    if (!placed) {
      this.avatar.state = "IDLE";
      this.avatar.timer = 55;
      return;
    }

    const itemId = placed.id;
    const itemName = this.itemCatalog[itemId]?.name || itemId;
    this.avatar.state = "INTERACT";
    this.avatar.interactingItemId = itemId;
    this.avatar.timer = 95;

    const pt = isoToScreen(this.avatar.gx, this.avatar.gy, ORIGIN_X, ORIGIN_Y);

    if (itemId === "furn_piano") {
      this.audio?.playPianoPhrase();
      this.spawnParticles("note", pt.x, pt.y - 42, 4);
      this.avatar.speech = "♪ Playing Grand Piano!";
      this.avatar.speechTimer = 85;
    } else if (itemId === "furn_jellyfish_tank" || itemId === "furn_aquarium") {
      this.audio?.playBubbleChime();
      this.spawnParticles("bubble", pt.x, pt.y - 36, 6);
      this.avatar.speech = "So calming~ 🫧";
      this.avatar.speechTimer = 75;
    } else if (itemId === "furn_koi_bridge") {
      this.audio?.playBubbleChime();
      this.spawnParticles("bubble", pt.x, pt.y - 24, 5);
      this.avatar.speech = "Look at the Koi! 🐟";
      this.avatar.speechTimer = 75;
    } else if (itemId === "furn_hologram_table") {
      this.audio?.playHoloHum();
      this.spawnParticles("holo", pt.x, pt.y - 34, 6);
      this.avatar.speech = "Scanning galaxy! 🪐";
      this.avatar.speechTimer = 75;
    } else if (itemId.includes("saucer") || itemId.includes("ufo")) {
      this.audio?.playHoloHum();
      this.spawnParticles("holo", pt.x, pt.y - 38, 6);
      this.avatar.speech = "Ready for liftoff! 🛸";
      this.avatar.speechTimer = 75;
    } else {
      this.spawnParticles("heart", pt.x, pt.y - 36, 4);
      this.avatar.speech = `Love my ${itemName.split(" ")[0]}!`;
      this.avatar.speechTimer = 65;
    }
  }

  render() {
    const ctx = this.ctx;
    const cell = this.getActiveCell();
    if (!cell) return;

    const roomDef = this.getActiveRoomDef();
    const neighbors = this.getNeighbors();

    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
    drawIsometricRoomBackdrop(ctx, LOGICAL_W, LOGICAL_H, ORIGIN_X, ORIGIN_Y, cell, neighbors, this.tick);

    // 1. Always render flat floor rugs first
    for (const spot of roomDef.hotspots) {
      const placed = cell.items?.[spot.id];
      if (placed && placed.id === "furn_rug") {
        const pt = isoToScreen(spot.gx, spot.gy, ORIGIN_X, ORIGIN_Y);
        drawPohItem(ctx, placed.id, pt.x, pt.y, placed.rot || 0, this.tick, false);
      }
    }

    // 2. Build Mode Pedestal Grid Overlays (hidden in Normal Mode!)
    if (this.buildMode) {
      for (const spot of roomDef.hotspots) {
        const pt = isoToScreen(spot.gx, spot.gy, ORIGIN_X, ORIGIN_Y);
        const hasItem = Boolean(cell.items?.[spot.id]?.id);
        drawPohHotspotPedestal(ctx, pt.x, pt.y, spot.label, this.selectedHotspotId === spot.id, hasItem);
      }
    }

    // 3. Painter's Algorithm Depth-Sorted Drawables (3D Furniture + Chibi Avatar)
    const drawList = [];

    for (const spot of roomDef.hotspots) {
      const placed = cell.items?.[spot.id];
      if (!placed || !placed.id || placed.id === "furn_rug") continue;
      const roamer = !this.buildMode ? this.roamingPets.get(spot.id) : null;
      const drawGx = roamer ? roamer.gx : spot.gx;
      const drawGy = roamer ? roamer.gy : spot.gy;
      const drawRot = roamer ? roamer.rot : (placed.rot ?? spot.defaultRot ?? 0);
      const pt = isoToScreen(drawGx, drawGy, ORIGIN_X, ORIGIN_Y);
      const isInteracting =
        this.avatar.state === "INTERACT" && this.avatar.targetHotspotId === spot.id;
      drawList.push({
        depth: drawGx + drawGy,
        draw: () =>
          drawPohItem(
            ctx,
            placed.id,
            pt.x,
            pt.y,
            drawRot,
            this.tick,
            isInteracting,
            this.itemCatalog[placed.id]?.name || ""
          )
      });
    }

    // Chibi Avatar Drawable
    if (this.hostLook) {
      const avDepth = this.avatar.gx + this.avatar.gy + 0.05;
      drawList.push({
        depth: avDepth,
        draw: () => this._drawChibiAvatar(ctx)
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);
    for (const entry of drawList) {
      entry.draw();
    }

    // 4. Floating Particles (Notes, Bubbles, Holo Motes, Hearts)
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 20);
      ctx.fillStyle = p.color;
      if (p.type === "note") {
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(p.life % 2 === 0 ? "♪" : "♫", Math.round(p.x), Math.round(p.y));
      } else if (p.type === "bubble") {
        ctx.strokeStyle = "#cffafe";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(p.x), Math.round(p.y), 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
      }
      ctx.restore();
    }

    // 5. Crisp Pixel Speech Bubble above Chibi Avatar
    if (this.avatar.speech && this.avatar.speechTimer > 0) {
      const pt = isoToScreen(this.avatar.gx, this.avatar.gy, ORIGIN_X, ORIGIN_Y);
      this._drawSpeechBubble(ctx, pt.x, pt.y - 98, this.avatar.speech);
    }
  }

  _drawChibiAvatar(ctx) {
    const pt = isoToScreen(this.avatar.gx, this.avatar.gy, ORIGIN_X, ORIGIN_Y);
    const isWalking = this.avatar.state === "WALK";
    const walkBob = isWalking ? Math.abs(Math.sin(this.tick * 0.6)) * 4 : 0;
    const isPlayingPiano =
      this.avatar.state === "INTERACT" && this.avatar.interactingItemId === "furn_piano";

    drawStudentFrame(this.avatarCtx, {
      gender: this.hostLook.gender || "girl",
      hair: this.hostLook.equipped_hair || "hair_classic",
      head: this.hostLook.equipped_head || "head_none",
      torso: this.hostLook.equipped_torso || "torso_tee_arcade",
      legs: this.hostLook.equipped_legs || "legs_uniform_shorts",
      shoes: this.hostLook.equipped_shoes || "shoes_school_classic",
      waist: this.hostLook.equipped_waist || "waist_none",
      outfit: this.hostLook.equipped_outfit || "outfit_uniform",
      gloves: this.hostLook.equipped_gloves || "gloves_none",
      neck: this.hostLook.equipped_neck || "neck_none",
      eyewear: this.hostLook.equipped_eyewear || "eye_none",
      facewear: this.hostLook.equipped_facewear || "face_none",
      rings: this.hostLook.equipped_rings || "ring_none",
      accessory: this.hostLook.equipped_accessory || "cape_none",
      handheld: this.hostLook.equipped_handheld || "hand_none",
      shoulder: this.hostLook.equipped_shoulder || "shoulder_none",
      aura: this.hostLook.equipped_aura || "aura_none",
      wardrobeStyles: this.hostLook.wardrobe_styles || {},
      hasEmperorCrown: Boolean(this.hostLook.hasEmperorCrown),
      tick: Math.floor(this.tick / 2),
      action: isPlayingPiano ? "wave" : "idle",
      actionFrame: this.tick % 18,
      drawShadow: true
    });

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const drawW = 76;
    const drawH = 101;
    ctx.drawImage(
      this.avatarBuf,
      Math.round(pt.x - drawW / 2),
      Math.round(pt.y - drawH + 10 - walkBob),
      drawW,
      drawH
    );

    // Subtle host nameplate below avatar feet
    ctx.font = "bold 10px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(9, 13, 30, 0.78)";
    const label = `${this.hostLook.hasEmperorCrown ? "👑 " : ""}${this.hostLook.display_name || "Owner"}`;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillRect(Math.round(pt.x - tw / 2), Math.round(pt.y + 8), Math.round(tw), 16);
    ctx.fillStyle = "#fde047";
    ctx.fillText(label, Math.round(pt.x), Math.round(pt.y + 19));
    ctx.restore();
  }

  _drawSpeechBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = "bold 11px Nunito, sans-serif";
    const w = Math.max(84, ctx.measureText(text).width + 18);
    const bx = Math.round(x - w / 2);
    const by = Math.round(y - 26);

    ctx.fillStyle = "#fefce8";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.fillRect(bx, by, w, 24);
    ctx.strokeRect(bx, by, w, 24);
    // Tail
    ctx.fillStyle = "#fefce8";
    ctx.fillRect(Math.round(x - 4), by + 23, 8, 5);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.fillText(text, Math.round(x), by + 16);
    ctx.restore();
  }

  _bindCanvasInput() {
    this.canvas.addEventListener("pointerdown", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
      const sy = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;

      const cell = this.getActiveCell();
      const roomDef = this.getActiveRoomDef();
      if (!cell) return;

      // 1. Check Floor Doorways for Quick Room Switching
      const neighbors = this.getNeighbors();
      if (neighbors.south != null) {
        const sPt = isoToScreen(2.5, 4.95, ORIGIN_X, ORIGIN_Y);
        if (Math.hypot(sx - sPt.x, sy - sPt.y) < 34) {
          this.onRoomStep(neighbors.south);
          return;
        }
      }
      if (neighbors.east != null) {
        const ePt = isoToScreen(4.95, 2.5, ORIGIN_X, ORIGIN_Y);
        if (Math.hypot(sx - ePt.x, sy - ePt.y) < 34) {
          this.onRoomStep(neighbors.east);
          return;
        }
      }

      // 2. Hit-test Room Hotspots (nearest hotspot within tap radius)
      let bestSpot = null;
      let bestDist = 48;
      for (const spot of roomDef.hotspots) {
        const pt = isoToScreen(spot.gx, spot.gy, ORIGIN_X, ORIGIN_Y);
        // Offset Y slightly upward for tall furniture hit areas
        const dist = Math.hypot(sx - pt.x, sy - (pt.y - 18));
        if (dist < bestDist) {
          bestDist = dist;
          bestSpot = spot;
        }
      }

      if (bestSpot) {
        if (this.buildMode) {
          this.audio?.playRotateClick();
          this.selectedHotspotId = bestSpot.id;
          this.onHotspotSelect(bestSpot);
        } else if (cell.items?.[bestSpot.id]?.id) {
          this.commandInteractWithHotspot(bestSpot.id);
        }
      }
    });
  }
}
