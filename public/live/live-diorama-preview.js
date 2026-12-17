// Live 160x90 HD-2D 32-Bit Pixel-Art Selector Preview Manager (DioramaPreviewManager)
// Renders every LIVE Room mode (17 modes) and every Multiplayer Mode B preset (5 arenas)
// directly from the actual 10-layer StageRenderer (Pixel32Engine) onto a crisp 160x90 integer buffer.
// Features IntersectionObserver offscreen pausing, document.hidden auto-pause, DPR <= 2, and dt <= 0.05.
// Strictly ZERO Unicode emojis, ZERO SVG elements, and ZERO pure #000000 / #FFFFFF lazy shading.

import { PREVIEW_H, PREVIEW_W, StageRenderer } from "./live-stage.js?v=3";
import { registerAllLiveModeRenderers } from "./modes/index.js?v=3";
import { createMpBossRaidSceneRenderer } from "../mp/arenas/arena-boss-raid.js?v=3";
import { createMpGrandPrixSceneRenderer } from "../mp/arenas/arena-grand-prix.js?v=3";
import { createMpGoldRushSceneRenderer } from "../mp/arenas/arena-gold-rush.js?v=3";
import { createMpTerritorySceneRenderer } from "../mp/arenas/arena-territory.js?v=3";
import { createMpPetArenaSceneRenderer } from "../mp/arenas/arena-pet-arena.js?v=3";

const DEMO_PLAYERS = Object.freeze([
  { login_id: "p1", display_name: "ALEX", score: 1450, streak: 4, team: "A", role_class: "striker" },
  { login_id: "p2", display_name: "MAYA", score: 1320, streak: 3, team: "B", role_class: "tank" },
  { login_id: "p3", display_name: "LIAM", score: 1180, streak: 2, team: "A", role_class: "medic" },
  { login_id: "p4", display_name: "ZOE", score: 1060, streak: 1, team: "B", role_class: "striker" }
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

function buildDemoPreviewSnapshot(sceneId, t) {
  const waveA = Math.sin(t * 1.7);
  const waveB = Math.cos(t * 1.5);
  const modeState = {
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
    storm_y: 22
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

export function renderDioramaScene(ctx, w, h, sceneId, t = 0) {
  if (!_sharedScratchStage && typeof document !== "undefined") {
    const cvs = document.createElement("canvas");
    cvs.width = PREVIEW_W;
    cvs.height = PREVIEW_H;
    _sharedScratchStage = new StageRenderer(cvs, { isPreview: true, aspect: "16:9" });
    registerAllPreviewRenderers(_sharedScratchStage);
  }
  if (!_sharedScratchStage) return;

  _sharedScratchStage.time = t;
  _sharedScratchStage.setMode(sceneId);
  _sharedScratchStage.updateSnapshot(buildDemoPreviewSnapshot(sceneId, t));
  _sharedScratchStage.renderSingleFrame(0.016);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(_sharedScratchStage.canvas, 0, 0, w, h);
  ctx.restore();
}

export class DioramaPreviewManager {
  constructor() {
    this.items = new Map();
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
            const nextVis = Boolean(entry.isIntersecting && entry.intersectionRatio > 0.04);
            if (rec.visible !== nextVis) {
              rec.visible = nextVis;
              this.visibleCount += nextVis ? 1 : -1;
            }
          }
          this.visibleCount = Math.max(0, this.visibleCount);
          if (this.visibleCount > 0 && (typeof document === "undefined" || !document.hidden)) {
            this._startLoop();
          } else {
            this._stopLoop();
          }
        },
        { threshold: [0, 0.05, 0.25] }
      );
    } else {
      this.observer = null;
    }
  }

  register(canvas, sceneId = "classic") {
    if (!canvas || this.destroyed) return;
    if (this.items.has(canvas)) {
      const existing = this.items.get(canvas);
      existing.sceneId = sceneId;
      existing.stage.setMode(sceneId);
      existing.stage.updateSnapshot(buildDemoPreviewSnapshot(sceneId, this.time));
      existing.stage.renderSingleFrame(0.016);
      return;
    }

    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    const stage = new StageRenderer(canvas, { isPreview: true, aspect: "16:9" });
    registerAllPreviewRenderers(stage);
    stage.resize();
    stage.setMode(sceneId);

    // Pre-warm subtle weather particles so the initial hero frame is already alive
    stage.updateSnapshot(buildDemoPreviewSnapshot(sceneId, 0.6));
    stage.renderSingleFrame(0.032);
    stage.renderSingleFrame(0.032);

    const rec = {
      canvas,
      stage,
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

    for (const rec of this.items.values()) {
      if (rec.visible) {
        rec.stage.updateSnapshot(buildDemoPreviewSnapshot(rec.sceneId, this.time));
        rec.stage.renderSingleFrame(dt);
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
      rec.stage.stop();
    }
    this.items.clear();
    this.visibleCount = 0;
  }
}
