// Live Multi-Style Selector Preview Manager (DioramaPreviewManager)
// Renders all 50 LIVE Room modes and all 5 Multiplayer Mode B presets directly from
// their actual 10-layer StageRenderKit pipeline (160x90 integer buffer for PIXEL_HD2D;
// capped DPR <= 1.5 native high-DPI thumbnail for PAINTERLY, PAPERCRAFT, DIORAMA, NOIR, NEON).
// Uses IntersectionObserver + pooled live preview workers so offscreen cards consume ZERO CPU/GPU.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { PREVIEW_H, PREVIEW_W, StageRenderer } from "./live-stage.js?v=5";
import { registerAllLiveModeRenderers } from "./modes/index.js?v=5";
import { createMpBossRaidSceneRenderer } from "../mp/arenas/arena-boss-raid.js?v=5";
import { createMpGrandPrixSceneRenderer } from "../mp/arenas/arena-grand-prix.js?v=5";
import { createMpGoldRushSceneRenderer } from "../mp/arenas/arena-gold-rush.js?v=5";
import { createMpTerritorySceneRenderer } from "../mp/arenas/arena-territory.js?v=5";
import { createMpPetArenaSceneRenderer } from "../mp/arenas/arena-pet-arena.js?v=5";

const DEMO_PLAYERS = Object.freeze([
  { login_id: "p1", display_name: "ALEX", class_number: 4, score: 1450, streak: 4, team: "A", role_class: "striker" },
  { login_id: "p2", display_name: "MAYA", class_number: 11, score: 1320, streak: 3, team: "B", role_class: "tank" },
  { login_id: "p3", display_name: "LIAM", class_number: 18, score: 1180, streak: 2, team: "A", role_class: "medic" },
  { login_id: "p4", display_name: "ZOE", class_number: 23, score: 1060, streak: 1, team: "B", role_class: "striker" }
]);

function registerAllPreviewRenderers(stage) {
  registerAllLiveModeRenderers(stage);
  stage.registerModes({
    mp_boss_raid: createMpBossRaidSceneRenderer(),
    mp_grand_prix: createMpGrandPrixSceneRenderer(),
    mp_gold_rush: createMpGoldRushSceneRenderer(),
    mp_territory: createMpTerritorySceneRenderer(),
    mp_pet_arena: createMpPetArenaSceneRenderer()
  });
}

export function buildDemoPreviewSnapshot(sceneId, t) {
  const waveA = Math.sin(t * 1.7);
  const waveB = Math.cos(t * 1.5);
  const cyc = (t * 0.45) % 1;
  const modeState = {
    mode_id: sceneId,
    // Existing 17 modes
    rope_pos: Math.round(waveA * 44),
    hp_a: 78,
    hp_b: 62,
    loaded_a: 3,
    loaded_b: 2,
    flaming_a: 2,
    flaming_b: 1,
    finish_dist: 100,
    boats: [
      { id: "A", name: "RED", dist: Math.round(48 + waveA * 18), sync_wave: waveA > 0 },
      { id: "B", name: "BLUE", dist: Math.round(44 + waveB * 16), sync_wave: waveB > 0.3 }
    ],
    score_a: 360,
    score_b: 310,
    charge_a: Math.round(58 + waveA * 34),
    charge_b: Math.round(52 + waveB * 32),
    plates_a: 3,
    plates_b: 2,
    tier_a: 4,
    tier_b: 3,
    progress_a: 3,
    progress_b: 2,
    potions_a: 3,
    potions_b: 2,
    fill_a: Math.round(62 + waveA * 28),
    fill_b: Math.round(48 + waveB * 26),
    slime_a: 0,
    slime_b: waveB < -0.5 ? 1 : 0,
    boss_id: "kbd",
    boss_name: "King Black Dragon",
    boss_hp: 780,
    boss_max_hp: 1200,
    room_hp: 245,
    room_max_hp: 300,
    boss_phase: 2,
    boost_pct: Math.round(72 + waveA * 20),
    target_pct: 75,
    gems: 600,
    track_branch: waveA >= -0.1 ? "canyon" : "safe",
    deck_level: 3,
    lift_y: Math.round(52 + waveA * 10),
    lava_y: Math.round(20 + waveB * 6),
    current_pct: 76,
    crate_height: Math.round(44 + waveA * 16),
    beam_hp: Math.round(48 + waveB * 26),
    crates_saved: 3,
    station_hp: 88,
    locks: 5,
    incoming: 6,
    meteors_shattered: 14,
    tickets_cleared: 5,
    ticket_target: 8,
    bowl_progress: 6,
    bowl_goal: 8,
    golden_tips: 2,
    tile_by_player: { p1: 0, p2: 1, p3: 2, p4: 3 },
    safe_tiles: [],
    altitudes: { p1: 82, p2: 64, p3: 48, p4: 34 },
    crown_holder: "p1",
    balloons: { p1: 78, p2: 64, p3: 50, p4: 38 },
    storm_y: 22,
    // Batch A & Batch B shared preview drivers
    mirror_a: 4,
    mirror_b: 3,
    splitter_a: waveA > 0,
    domino_a: Math.max(3, Math.min(12, Math.round(7 + waveA * 4))),
    domino_b: Math.max(2, Math.min(12, Math.round(6 + waveB * 4))),
    mass_a: 68 + waveA * 18,
    mass_b: 60 + waveB * 16,
    wall_a: 3,
    wall_b: 2,
    fold_a: Math.max(2, Math.min(11, Math.round(7 + waveA * 3))),
    fold_b: Math.max(2, Math.min(11, Math.round(5 + waveB * 3))),
    pearl_pos: waveA * 38,
    magnet_a: 64 + waveA * 20,
    magnet_b: 54 + waveB * 18,
    tilt_deg: waveA * 16,
    kite_a: 74 + waveA * 14,
    kite_b: 66 + waveB * 14,
    rings_locked: 3,
    alarm_pct: 34 + Math.round(cyc * 28),
    beam_wattage: 78 + Math.round(waveA * 16),
    districts_lit: 4,
    depth_m: 640 + Math.round(cyc * 200),
    sections_awake: 4,
    food_progress: 68 + Math.round(waveA * 18),
    camo_match: 82 + Math.round(waveA * 14),
    grip_psi: 78 + Math.round(waveA * 18),
    claw_dropping: waveA > 0.35,
    multiball: 4,
    floors_a: 6,
    floors_b: 5,
    mosaic_revealed: 0.62 + waveA * 0.16,
    fuse_holder: waveA >= 0 ? "p1" : "p2",
    top_bid: 240,
    stocks: { alpha: 128 + waveA * 22, beta: 112 + waveB * 18, gamma: 96 - waveA * 14, delta: 142 + waveB * 24 }
  };

  return {
    server_now_ms: Date.now(),
    room: {
      game_mode: sceneId,
      phase: "question",
      phase_started_ms: Date.now() - 4000,
      mode_state: modeState
    },
    item: {
      time_limit: 20
    },
    players: DEMO_PLAYERS
  };
}

let _sharedScratchStage = null;

function ensureScratchStage() {
  if (!_sharedScratchStage && typeof document !== "undefined") {
    const cvs = document.createElement("canvas");
    cvs.width = PREVIEW_W;
    cvs.height = PREVIEW_H;
    _sharedScratchStage = new StageRenderer(cvs, { isPreview: true, aspect: "16:9" });
    registerAllPreviewRenderers(_sharedScratchStage);
  }
  return _sharedScratchStage;
}

export function renderDioramaScene(ctx, w, h, sceneId, t = 0) {
  const scratch = ensureScratchStage();
  if (!scratch) return;

  scratch.time = t;
  scratch.setMode(sceneId);
  scratch.resize();
  scratch.updateSnapshot(buildDemoPreviewSnapshot(sceneId, t));
  scratch.renderSingleFrame(0.016);

  const isPix = Boolean(scratch.pipeline?.isPixel);
  ctx.save();
  ctx.imageSmoothingEnabled = !isPix;
  ctx.drawImage(scratch.canvas, 0, 0, w, h);
  ctx.restore();
}

const MAX_ACTIVE_WORKERS = 14;

export class DioramaPreviewManager {
  constructor() {
    this.items = new Map();
    this.workerPool = [];
    this.visibleCount = 0;
    this.rafId = 0;
    this.lastTs = 0;
    this.time = 0;
    this.destroyed = false;

    this._tickBound = (now) => this._onFrame(now);
    this._onVisibilityChange = () => {
      if (this.destroyed) return;
      if (typeof document !== "undefined" && document.hidden) {
        this._stopLoop();
      } else if (this.visibleCount > 0) {
        this._startLoop();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }

    if (typeof IntersectionObserver === "function") {
      this.observer = new IntersectionObserver(
        (entries) => {
          if (this.destroyed) return;
          for (const entry of entries) {
            const rec = this.items.get(entry.target);
            if (!rec) continue;
            const nextVis = Boolean(entry.isIntersecting && entry.intersectionRatio > 0.03);
            if (rec.visible !== nextVis) {
              rec.visible = nextVis;
              this.visibleCount += nextVis ? 1 : -1;
              if (!nextVis && rec.stage) {
                this._releaseWorker(rec);
              }
            }
          }
          this.visibleCount = Math.max(0, this.visibleCount);
          if (this.visibleCount > 0 && (typeof document === "undefined" || !document.hidden)) {
            this._startLoop();
          } else {
            this._stopLoop();
          }
        },
        { threshold: [0, 0.04, 0.2] }
      );
    } else {
      this.observer = null;
    }
  }

  _acquireWorker(rec) {
    if (rec.stage) return rec.stage;
    let worker = this.workerPool.pop() || null;
    if (!worker) {
      const offCvs = document.createElement("canvas");
      offCvs.width = PREVIEW_W;
      offCvs.height = PREVIEW_H;
      worker = new StageRenderer(offCvs, { isPreview: true, aspect: "16:9" });
      registerAllPreviewRenderers(worker);
    }
    worker.setMode(rec.sceneId);
    worker.resize();
    this._syncTargetCanvasSizing(rec.canvas, worker);
    rec.stage = worker;
    return worker;
  }

  _releaseWorker(rec) {
    if (!rec.stage) return;
    rec.stage.vfx.reset();
    if (this.workerPool.length < MAX_ACTIVE_WORKERS) {
      this.workerPool.push(rec.stage);
    } else {
      rec.stage.stop();
    }
    rec.stage = null;
  }

  _syncTargetCanvasSizing(canvas, stage) {
    const isPix = Boolean(stage.pipeline?.isPixel);
    const tw = stage.canvas.width || PREVIEW_W;
    const th = stage.canvas.height || PREVIEW_H;
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    if (canvas.style) {
      canvas.style.imageRendering = isPix ? "pixelated" : "auto";
    }
  }

  _paintFromScratch(canvas, sceneId, t = 0.6) {
    const scratch = ensureScratchStage();
    if (!scratch) return;
    scratch.time = t;
    scratch.setMode(sceneId);
    scratch.resize();
    scratch.updateSnapshot(buildDemoPreviewSnapshot(sceneId, t));
    scratch.renderSingleFrame(0.024);
    this._syncTargetCanvasSizing(canvas, scratch);
    const out = canvas.getContext("2d", { alpha: false });
    if (out) {
      out.imageSmoothingEnabled = !scratch.pipeline?.isPixel;
      out.drawImage(scratch.canvas, 0, 0, canvas.width, canvas.height);
    }
  }

  register(canvas, sceneId = "classic") {
    if (!canvas || this.destroyed) return;
    if (this.items.has(canvas)) {
      const existing = this.items.get(canvas);
      existing.sceneId = sceneId;
      if (existing.stage) {
        existing.stage.setMode(sceneId);
        existing.stage.resize();
        this._syncTargetCanvasSizing(canvas, existing.stage);
      }
      this._paintFromScratch(canvas, sceneId, this.time || 0.6);
      return;
    }

    this._paintFromScratch(canvas, sceneId, 0.6);

    const rec = {
      canvas,
      ctx: canvas.getContext("2d", { alpha: false }),
      stage: null,
      sceneId,
      visible: !this.observer
    };
    this.items.set(canvas, rec);

    if (this.observer) {
      this.observer.observe(canvas);
    } else {
      this.visibleCount += 1;
      this._startLoop();
    }
  }

  _startLoop() {
    if (this.rafId || this.destroyed) return;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this._tickBound);
  }

  _stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _onFrame(now) {
    if (this.destroyed) return;
    if ((typeof document !== "undefined" && document.hidden) || this.visibleCount <= 0) {
      this.rafId = 0;
      return;
    }
    const dt = Math.max(0.001, Math.min(0.05, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.time += dt;

    let activeAssigned = 0;
    for (const rec of this.items.values()) {
      if (!rec.visible) continue;
      if (activeAssigned < MAX_ACTIVE_WORKERS) {
        const worker = this._acquireWorker(rec);
        worker.updateSnapshot(buildDemoPreviewSnapshot(rec.sceneId, this.time));
        worker.renderSingleFrame(dt);
        this._syncTargetCanvasSizing(rec.canvas, worker);
        if (rec.ctx) {
          rec.ctx.imageSmoothingEnabled = !worker.pipeline?.isPixel;
          rec.ctx.drawImage(worker.canvas, 0, 0, rec.canvas.width, rec.canvas.height);
        }
        activeAssigned += 1;
      } else {
        // Fallback round-robin update if >14 cards happen to be visible on an ultrawide 4K monitor
        this._paintFromScratch(rec.canvas, rec.sceneId, this.time);
      }
    }

    this.rafId = requestAnimationFrame(this._tickBound);
  }

  destroy() {
    this.destroyed = true;
    this._stopLoop();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    for (const rec of this.items.values()) {
      if (rec.stage) {
        rec.stage.stop();
        rec.stage = null;
      }
    }
    for (const w of this.workerPool) {
      w.stop();
    }
    this.workerPool.length = 0;
    this.items.clear();
  }
}
