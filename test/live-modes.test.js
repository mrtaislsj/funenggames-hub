import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { containsUnicodeEmoji } from "../public/padlet/padlet-profanity.js";
import {
  LIVE_BOSS_ROSTER,
  LIVE_GAME_MODES,
  LIVE_GAME_MODE_IDS,
  controlLiveRoom,
  createLiveRoom,
  getSharedLiveStateSnapshot,
  joinLiveRoom,
  personalizeLiveState,
  saveLiveQuestionSet,
  submitLiveAnswer,
  submitLiveModeAction
} from "../lib/live.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";
import {
  CLIENT_BOSS_ROSTER,
  CLIENT_GAME_MODE_LIST,
  registerAllLiveModeRenderers
} from "../public/live/modes/index.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
}

async function apiSend(method, path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: ORIGIN,
        ...(cookie ? { Cookie: cookie } : {})
      },
      body: JSON.stringify(body)
    })
  );
}

const TEACHER = { login_id: "teacher1", display_name: "Mr Tai", class: "4A", role: "admin" };
const STU1 = { login_id: "s1", display_name: "Alice", class: "4A", class_number: 1, role: "student" };
const STU2 = { login_id: "s2", display_name: "Bob", class: "4A", class_number: 2, role: "student" };
const STU3 = { login_id: "s3", display_name: "Charlie", class: "4A", class_number: 3, role: "student" };
const STU4 = { login_id: "s4", display_name: "Diana", class: "4A", class_number: 4, role: "student" };

function buildQuizDeck(count = 6) {
  return {
    title: "LIVE 16-Mode Arena Deck",
    grade_tag: "P4",
    items: Array.from({ length: count }, (_, i) => ({
      id: `q${i + 1}`,
      type: "quiz",
      prompt: `Question ${i + 1}: Pick option A`,
      options: ["Correct A", "Wrong B", "Wrong C", "Wrong D"],
      correct_indices: [0],
      time_limit: 20,
      points_base: 1000
    }))
  };
}

describe("LIVE Room 16 Game Modes — State Machine, Actions & Hard Constraints", () => {
  let deckId = 0;

  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    resetRateLimitStateForTests();
    for (const t of [
      "score_logs",
      "login_attempts",
      "user_profiles",
      "class_warfare",
      "class_warfare_logs",
      "class_warfare_contributors",
      "class_warfare_seasons",
      "live_question_sets",
      "live_rooms",
      "live_players",
      "live_answers",
      "live_votes"
    ]) {
      try {
        await env.DB.prepare(`DELETE FROM ${t}`).run();
      } catch {
        // Table not created yet
      }
    }
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500),
       ('s1', 'pass1', 'Alice', 'Alice Chan', '4A', 1, 'student', 100),
       ('s2', 'pass2', 'Bob', 'Bob Lee', '4A', 2, 'student', 100),
       ('s3', 'pass3', 'Charlie', 'Charlie Wong', '4A', 3, 'student', 100),
       ('s4', 'pass4', 'Diana', 'Diana Ho', '4A', 4, 'student', 100)`
    ).run();

    const saved = await saveLiveQuestionSet(env.DB, TEACHER, buildQuizDeck(12), 1_000_000);
    expect(saved.status).toBe(200);
    deckId = saved.body.set.id;
  });

  it("enforces zero Unicode emojis, zero SVGs, zero pure black/white shading, 10-layer contract, and serves all 50 mode assets", async () => {
    expect(LIVE_GAME_MODE_IDS.length).toBe(50); // 17 core + 20 Batch A + 13 Batch B
    expect(CLIENT_GAME_MODE_LIST.length).toBe(50);
    expect(CLIENT_GAME_MODE_LIST.map((m) => m.id)).toEqual(LIVE_GAME_MODE_IDS);
    expect(LIVE_BOSS_ROSTER.length).toBeGreaterThanOrEqual(5);
    expect(CLIENT_BOSS_ROSTER.length).toBe(LIVE_BOSS_ROSTER.length);

    const serialized = JSON.stringify({
      LIVE_GAME_MODES,
      LIVE_BOSS_ROSTER,
      CLIENT_GAME_MODE_LIST,
      CLIENT_BOSS_ROSTER
    });
    expect(containsUnicodeEmoji(serialized)).toBe(false);

    const validPipelines = [
      "PIXEL_HD2D",
      "PAINTERLY_STORYBOOK",
      "PAPERCRAFT_SHADOWTHEATER",
      "BRUSHED_TACTILE_DIORAMA",
      "CINEMATIC_NOIR_VOLUMETRIC",
      "NEON_HYPER_ARCADE"
    ];
    const validEngines = [
      "ENGINE_A_THREE_3D",
      "ENGINE_B_PIXI_GPU2D",
      "ENGINE_C_WEBGL2_SHADER",
      "ENGINE_D_PIXEL_HD2D",
      "ENGINE_E_CANVAS_ART",
      "ENGINE_F_CSS3D_HYBRID"
    ];
    const validEngineBadges = ["3D", "GPU 2D", "GLSL", "HD-2D", "ART 2D", "CSS 3D"];
    const validReadabilitySurfaces = ["dark-frosted", "warm-parchment"];
    const validPills = ["PIXEL", "PAINTERLY", "PAPERCRAFT", "DIORAMA", "NOIR", "NEON"];
    const validRoles = ["TEAM VS. TEAM", "CO-OP", "SOLO", "EXTENDED"];

    const registeredModes = {};
    registerAllLiveModeRenderers({
      registerModes(map) {
        Object.assign(registeredModes, map);
      }
    });
    expect(Object.keys(registeredModes).sort()).toEqual([...LIVE_GAME_MODE_IDS].sort());

    const engineCounts = {};
    for (const mode of CLIENT_GAME_MODE_LIST) {
      expect(validPipelines).toContain(mode.pipeline);
      expect(validPipelines).toContain(mode.artStyle);
      expect(validEngines).toContain(mode.engine);
      expect(validEngines).toContain(mode.fallbackEngine);
      expect(validEngineBadges).toContain(mode.engineBadge);
      expect(validReadabilitySurfaces).toContain(mode.readabilitySurface);
      expect(mode.modulePath).toBe(`/live/modes/${mode.id}/index.js`);
      expect(validPills).toContain(mode.stylePill);
      expect(validRoles).toContain(mode.rolePill);

      engineCounts[mode.engine] = (engineCounts[mode.engine] || 0) + 1;

      const renderer = registeredModes[mode.id];
      expect(renderer, `Missing renderer for ${mode.id}`).toBeTruthy();
      expect(renderer.pipeline).toBe(mode.pipeline);
      expect(renderer.engine).toBe(mode.engine);
      expect(renderer.readabilitySurface).toBe(mode.readabilitySurface);
      if (mode.engine === "ENGINE_A_THREE_3D") {
        expect(typeof renderer.setup3D, `3D mode ${mode.id} missing setup3D`).toBe("function");
        expect(typeof renderer.update3D, `3D mode ${mode.id} missing update3D`).toBe("function");
      } else if (mode.engine === "ENGINE_C_WEBGL2_SHADER") {
        expect(typeof renderer.fragmentShaderBody, `GLSL mode ${mode.id} missing fragmentShaderBody`).toBe("string");
      } else if (mode.engine === "ENGINE_F_CSS3D_HYBRID") {
        expect(typeof renderer.setupCss3D, `CSS3D mode ${mode.id} missing setupCss3D`).toBe("function");
        expect(typeof renderer.updateCss3D, `CSS3D mode ${mode.id} missing updateCss3D`).toBe("function");
      }
      for (let layer = 0; layer <= 9; layer += 1) {
        expect(
          typeof renderer[`renderLayer${layer}`],
          `Mode ${mode.id} missing renderLayer${layer}`
        ).toBe("function");
      }
    }
    // Every single one of the 6 engines must be actively deployed across the 50 LIVE modes
    for (const eng of validEngines) {
      expect(engineCounts[eng] || 0, `Engine ${eng} has 0 assigned LIVE modes`).toBeGreaterThanOrEqual(5);
    }

    const dedicatedLiveModeAssets = LIVE_GAME_MODE_IDS.map((id) => `/live/modes/${id}/index.js`);
    const dedicatedMpArenaAssets = [
      "/mp/arenas/mp_boss_raid/index.js",
      "/mp/arenas/mp_grand_prix/index.js",
      "/mp/arenas/mp_gold_rush/index.js",
      "/mp/arenas/mp_territory/index.js",
      "/mp/arenas/mp_pet_arena/index.js",
      "/mp/arenas/arena-boss-raid.js",
      "/mp/arenas/arena-grand-prix.js",
      "/mp/arenas/arena-gold-rush.js",
      "/mp/arenas/arena-territory.js",
      "/mp/arenas/arena-pet-arena.js"
    ];
    const engineInfraAssets = [
      "/live/textures/pbr-baker.js",
      "/live/shaders/volumetric-glsl.js",
      "/live/audio/foley-synth.js",
      "/live/engines/three-kit.js",
      "/live/engines/readability-plane.js",
      "/live/engines/engine-three-3d.js",
      "/live/engines/engine-pixi-gpu2d.js",
      "/live/engines/engine-webgl-shader.js",
      "/live/engines/engine-pixel-hd2d.js",
      "/live/engines/engine-canvas-art.js",
      "/live/engines/engine-css3d-hybrid.js",
      "/live/engines/multi-render-host.js",
      "/live/ui/mode-beat-specs.js",
      "/live/ui/toy-kit.js",
      "/live/ui/beat-orchestrator.js",
      "/live/ui/medallions.js"
    ];
    const bespoke50ToyAssets = LIVE_GAME_MODE_IDS.map((id) => `/live/modes/${id}/toy.js`);
    const newTextAssets = [
      "/live.html",
      "/mp.html",
      "/live/live.css",
      "/mp/mp.css",
      "/live/render-kit/palettes.js",
      "/live/render-kit/textures.js",
      "/live/render-kit/pipelines.js",
      "/live/live-pixel-atlas.js",
      "/live/live-diorama-preview.js",
      "/live/live-audio.js",
      "/live/live-vfx.js",
      "/live/live-stage.js",
      "/live/live-host.js",
      "/live/live-player.js",
      "/live/live-player-batch-b.js",
      "/live/modes/index.js",
      ...engineInfraAssets,
      ...dedicatedLiveModeAssets,
      ...bespoke50ToyAssets,
      ...dedicatedMpArenaAssets
    ];
    const strictPaletteAssets = new Set([
      "/live/render-kit/palettes.js",
      "/live/render-kit/textures.js",
      "/live/render-kit/pipelines.js",
      "/live/live-vfx.js",
      "/live/live-stage.js",
      ...engineInfraAssets,
      ...dedicatedLiveModeAssets,
      ...bespoke50ToyAssets,
      ...dedicatedMpArenaAssets
    ]);
    const svgPattern = new RegExp("<\\s*/?\\s*s" + "vg\\b|image/s" + "vg\\+xml", "i");
    const pureBwPattern = /['"]#(?:000000|ffffff|000|fff)['"]/i;
    const teacherCookie = await loginAs("teacher1", "adminpass");
    for (const path of newTextAssets) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, { headers: { Cookie: teacherCookie } })
      );
      expect(res.status, `Expected 200 for ${path}`).toBe(200);
      const src = await res.text();
      expect(src.length).toBeGreaterThan(150);
      expect(containsUnicodeEmoji(src), `Emoji found in ${path}`).toBe(false);
      expect(svgPattern.test(src), `SVG found in ${path}`).toBe(false);
      if (strictPaletteAssets.has(path)) {
        expect(pureBwPattern.test(src), `Pure #000/#fff literal found in ${path}`).toBe(false);
      }
    }

    for (const boss of LIVE_BOSS_ROSTER) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${boss.sprite}`, { headers: { Cookie: teacherCookie } })
      );
      expect(res.status, `Expected 200 for boss sprite ${boss.sprite}`).toBe(200);
      const buf = await res.arrayBuffer();
      expect(buf.byteLength).toBeGreaterThan(1000);
    }
  });

  it("Tug-of-War Arena: balances teams, pulls rope, arms Mega Yank at 3-streak, and fires /api/live/action burst", async () => {
    const teacherCookie = await loginAs("teacher1", "adminpass");
    const s1Cookie = await loginAs("s1", "pass1");

    const created = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "tug_of_war" }, 1_000_000);
    const pin = created.body.pin;
    expect(created.body.game_mode).toBe("tug_of_war");

    const j1 = await joinLiveRoom(env.DB, STU1, { pin }, 1_000_100);
    const j2 = await joinLiveRoom(env.DB, STU2, { pin }, 1_000_200);
    expect(j1.body.team_id).toBe("A");
    expect(j2.body.team_id).toBe("B");

    // Cannot Mega Yank before 3-streak
    const earlyYank = await apiSend("POST", "/api/live/action", s1Cookie, { pin, action: "mega_yank" });
    expect(earlyYank.status).toBe(400);

    // Hit 3 consecutive correct answers for s1 (Team A)
    let t = 1_010_000;
    for (let q = 0; q < 3; q += 1) {
      await controlLiveRoom(env.DB, TEACHER, { pin, action: q === 0 ? "start" : "next" }, t);
      const ans = await submitLiveAnswer(env.DB, STU1, { pin, item_index: q, answer: { selected: [0] } }, t + 2000);
      expect(ans.status).toBe(200);
      if (q === 2) {
        expect(ans.body.mode_feedback?.megaYankReady).toBe(true);
      }
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "reveal" }, t + 5000);
      t += 10_000;
    }

    // Fire Mega Yank over HTTP /api/live/action
    const yankRes = await apiSend("POST", "/api/live/action", s1Cookie, { pin, action: "mega_yank" });
    expect(yankRes.status).toBe(200);
    const yankJson = await yankRes.json();
    expect(yankJson.ok).toBe(true);
    expect(yankJson.rope_pos).toBeLessThan(-30);

    // Consumed charge cannot be fired twice
    const dupYank = await apiSend("POST", "/api/live/action", s1Cookie, { pin, action: "mega_yank" });
    expect(dupYank.status).toBe(400);
    expect(teacherCookie).toBeTruthy();
  });

  it("Trebuchet Siege: queues flaming 2x boulders, launches volley on reveal, and enforces 3s soot reload lock", async () => {
    const created = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "trebuchet_siege" }, 2_000_000);
    const pin = created.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 2_000_100); // Team A (Red Keep)
    await joinLiveRoom(env.DB, STU2, { pin }, 2_000_200); // Team B (Blue Keep)

    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 2_010_000);
    // STU1 answers fast (<50% timer) -> flaming boulder (24 dmg)
    const fastHit = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [0] } }, 2_012_000);
    expect(fastHit.body.mode_feedback?.boulderLoaded).toBe("flaming");

    // STU2 answers wrong -> soot misfire + 3s reload lock on item 1
    const misfire = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [1] } }, 2_013_000);
    expect(misfire.body.mode_feedback?.sootMisfire).toBe(true);

    await controlLiveRoom(env.DB, TEACHER, { pin, action: "reveal" }, 2_016_000);
    let snap = await getSharedLiveStateSnapshot(env.DB, pin, 2_016_100);
    expect(snap.room.mode_state.keeps.B.wall_hp).toBe(96); // 120 - 24

    // Advance to Question 2 (index 1): STU2 is soot-locked for first 3 seconds!
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "next" }, 2_020_000);
    const blockedBySoot = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 1, answer: { selected: [0] } }, 2_022_000);
    expect(blockedBySoot.status).toBe(400);
    expect(blockedBySoot.body.sootLocked).toBe(true);

    // After 3 seconds, STU2 reload completes and answer succeeds
    const afterReload = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 1, answer: { selected: [0] } }, 2_023_500);
    expect(afterReload.status).toBe(200);
  });

  it("Boss Raid: supports OSRS boss selection, class selection, Medic heals, and 5s Tank shield telegraph blocking", async () => {
    const created = await createLiveRoom(
      env.DB,
      TEACHER,
      { set_id: deckId, game_mode: "boss_raid", boss_id: "jad" },
      3_000_000
    );
    const pin = created.body.pin;
    expect(created.body.mode_state.boss_id).toBe("jad");
    expect(created.body.mode_state.boss_name).toBe("TzTok-Jad");

    await joinLiveRoom(env.DB, STU1, { pin }, 3_000_100);
    await joinLiveRoom(env.DB, STU2, { pin }, 3_000_200);

    await submitLiveModeAction(env.DB, STU1, { pin, action: "select_class", role_class: "tank" }, 3_000_300);
    await submitLiveModeAction(env.DB, STU2, { pin, action: "select_class", role_class: "medic" }, 3_000_400);

    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 3_010_000);
    // STU1 gets wrong first so room takes 8 damage, then STU2 (Medic) heals +20 (clamped to max) & damages Jad
    await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [2] } }, 3_012_000);
    await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [0] } }, 3_012_500);

    // Reveal starts the 5-second TzTok-Jad attack telegraph!
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "reveal" }, 3_015_000);
    let snap = await getSharedLiveStateSnapshot(env.DB, pin, 3_015_100);
    expect(snap.room.mode_state.telegraph.active).toBe(true);
    const needed = snap.room.mode_state.telegraph.target_taps;

    // Tank mashes shield_tap to block the wipe
    const tap1 = await submitLiveModeAction(env.DB, STU1, { pin, action: "shield_tap", taps: 4 }, 3_016_000);
    expect(tap1.status).toBe(200);
    const tap2 = await submitLiveModeAction(env.DB, STU1, { pin, action: "shield_tap", taps: needed }, 3_016_500);
    expect(tap2.body.blocked).toBe(true);

    snap = await getSharedLiveStateSnapshot(env.DB, pin, 3_017_000);
    expect(snap.room.mode_state.telegraph.blocked).toBe(true);
    expect(snap.room.mode_state.room_hp).toBe(300);
  });

  it("Potion Cauldron: drops Sour Slime on early (<3.2s) wrong answer and requires 2 correct teammate hits to clear", async () => {
    const created = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "potion_cauldron" }, 4_000_000);
    const pin = created.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 4_000_100); // A
    await joinLiveRoom(env.DB, STU2, { pin }, 4_000_200); // B
    await joinLiveRoom(env.DB, STU3, { pin }, 4_000_300); // A

    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 4_010_000);
    // STU1 guesses wrong at 1.5s -> drops Sour Slime (slime_blocks = 2)
    const earlyWrong = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [1] } }, 4_011_500);
    expect(earlyWrong.body.mode_feedback?.sourSlimeDropped).toBe(true);

    // STU3 answers right -> clears 1 slime block (fill remains 0)
    await submitLiveAnswer(env.DB, STU3, { pin, item_index: 0, answer: { selected: [0] } }, 4_013_000);
    let snap = await getSharedLiveStateSnapshot(env.DB, pin, 4_013_100);
    expect(snap.room.mode_state.cauldrons.A.slime_blocks).toBe(1);
    expect(snap.room.mode_state.cauldrons.A.fill).toBe(0);

    // Next round: STU1 answers right (clears final slime), STU3 answers right (+10% fill!)
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "next" }, 4_020_000);
    await submitLiveAnswer(env.DB, STU1, { pin, item_index: 1, answer: { selected: [0] } }, 4_022_000);
    await submitLiveAnswer(env.DB, STU3, { pin, item_index: 1, answer: { selected: [0] } }, 4_022_500);
    snap = await getSharedLiveStateSnapshot(env.DB, pin, 4_023_000);
    expect(snap.room.mode_state.cauldrons.A.slime_blocks).toBe(0);
    expect(snap.room.mode_state.cauldrons.A.fill).toBe(10);
  });

  it("verifies Dragon Boat (4 teams + Sync Wave), Pegboard, Reactor, Mecha, Co-Op thresholds & Solo modes", async () => {
    // 1. Dragon Boat 4-team auto-balance + Sync Wave
    const dbRoom = await createLiveRoom(
      env.DB,
      TEACHER,
      { set_id: deckId, game_mode: "dragon_boat", team_count: 4 },
      5_000_000
    );
    const dbPin = dbRoom.body.pin;
    const teams = [];
    for (const s of [STU1, STU2, STU3, STU4]) {
      const jr = await joinLiveRoom(env.DB, s, { pin: dbPin }, 5_000_100);
      teams.push(jr.body.team_id);
    }
    expect(teams).toEqual(["A", "B", "C", "D"]);
    await controlLiveRoom(env.DB, TEACHER, { pin: dbPin, action: "start" }, 5_010_000);
    await submitLiveAnswer(env.DB, STU1, { pin: dbPin, item_index: 0, answer: { selected: [0] } }, 5_012_000); // 100% of Team A -> Sync Wave!
    await submitLiveAnswer(env.DB, STU2, { pin: dbPin, item_index: 0, answer: { selected: [1] } }, 5_012_000); // Caught a crab!
    await controlLiveRoom(env.DB, TEACHER, { pin: dbPin, action: "reveal" }, 5_015_000);
    const dbSnap = await getSharedLiveStateSnapshot(env.DB, dbPin, 5_015_100);
    expect(dbSnap.room.mode_state.lanes.A.sync_waves).toBe(1);
    expect(dbSnap.room.mode_state.lanes.B.crab_drag).toBe(1);

    // 2. Gravity Pegboard, Reactor Overload & Mecha Hangar quick mechanics verification
    for (const gm of [
      "gravity_pegboard",
      "reactor_overload",
      "mecha_hangar",
      "minecart_switchback",
      "lava_shaft",
      "ufo_tractor_snap",
      "orbital_meteor",
      "ramen_rush",
      "laser_floor",
      "crown_island",
      "sky_dock_balloon"
    ]) {
      const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: gm, keepPreviousOpen: true }, 6_000_000);
      expect(r.status).toBe(200);
      const pin = r.body.pin;
      await joinLiveRoom(env.DB, STU1, { pin }, 6_000_100);
      await joinLiveRoom(env.DB, STU2, { pin }, 6_000_200);
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 6_010_000);
      const a1 = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [0] } }, 6_012_000);
      expect(a1.status).toBe(200);
      expect(a1.body.auto_revealed).toBe(false);

      // In Laser Floor, student personalized snapshot mid-question must NOT leak safe_tiles or other students' tiles
      if (gm === "laser_floor") {
        const midSnap = await getSharedLiveStateSnapshot(env.DB, pin, 6_012_500);
        const studentView = personalizeLiveState(midSnap, STU1);
        expect(studentView.body.room.mode_state.safe_tiles).toEqual([]);
        expect(Object.keys(studentView.body.room.mode_state.tile_by_player)).toEqual(["s1"]);
      }

      // Final participant answering immediately reveals the answer and resolves the round
      const a2 = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [1] } }, 6_016_000);
      expect(a2.status).toBe(200);
      expect(a2.body.auto_revealed).toBe(true);

      const postSnap = await getSharedLiveStateSnapshot(env.DB, pin, 6_016_100);
      expect(postSnap.room.phase).toBe("reveal");
      expect(postSnap.room.mode_state.round_resolved_for).toBe(0);
    }
  });

  it("executes all 20 Batch A live-quiz modes end-to-end with anti-spam hooks and round resolution", async () => {
    const batchAModes = [
      "prism_relay",
      "neon_domino",
      "cyber_sumo",
      "sandcastle_tide",
      "torch_relay",
      "origami_fold",
      "shadowbox_puppet",
      "scrap_magnet",
      "grand_seesaw",
      "kite_duel",
      "clockwork_vault",
      "lighthouse_fog",
      "blackout_skyline",
      "abyssal_flare",
      "midnight_orchestra",
      "ant_picnic",
      "chameleon_stealth",
      "mega_claw",
      "pinball_fever",
      "spin_top_royale"
    ];

    let ts = 7_000_000;
    for (const gm of batchAModes) {
      const created = await createLiveRoom(
        env.DB,
        TEACHER,
        { set_id: deckId, game_mode: gm, keepPreviousOpen: true },
        ts
      );
      expect(created.status, `Failed create for ${gm}`).toBe(200);
      const pin = created.body.pin;

      await joinLiveRoom(env.DB, STU1, { pin }, ts + 100);
      await joinLiveRoom(env.DB, STU2, { pin }, ts + 200);
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, ts + 1000);

      // STU1 answers fast & correct (1.4s elapsed >= 1.2s guard); STU2 answers fast & wrong (1.7s elapsed < 2s)
      const hit = await submitLiveAnswer(
        env.DB,
        STU1,
        { pin, item_index: 0, answer: { selected: [0] } },
        ts + 2400
      );
      expect(hit.status, `Fast hit failed for ${gm}`).toBe(200);

      const miss = await submitLiveAnswer(
        env.DB,
        STU2,
        { pin, item_index: 0, answer: { selected: [1] } },
        ts + 2700
      );
      expect(miss.status, `Miss failed for ${gm}`).toBe(200);
      expect(miss.body.auto_revealed).toBe(true);

      const postSnap = await getSharedLiveStateSnapshot(env.DB, pin, ts + 2300);
      expect(postSnap.room.phase).toBe("reveal");
      expect(postSnap.room.mode_state.round_resolved_for).toBe(0);
      if (gm === "sandcastle_tide") {
        expect(postSnap.room.mode_state.crabs_b).toBeGreaterThanOrEqual(1);
      }
      if (gm === "midnight_orchestra") {
        expect(postSnap.room.mode_state.sections_awake).toBeGreaterThanOrEqual(1);
      }
      ts += 20_000;
    }
  });

  it("executes all 13 Batch B extended strategy & social modes with mode_payload, /api/live/action, and mole sanitization", async () => {
    const s1Cookie = await loginAs("s1", "pass1");
    const batchBModes = [
      "neon_turf",
      "signal_breach",
      "skyline_stack",
      "high_stakes_vault",
      "meteor_rush",
      "pixel_mosaic",
      "double_agent",
      "hivemind_outlier",
      "bluff_bounty",
      "hot_potato",
      "blind_auction",
      "crowd_stock",
      "kitchen_relay"
    ];

    let ts = 8_000_000;
    for (const gm of batchBModes) {
      resetRateLimitStateForTests();
      const baseNow = Date.now();
      const created = await createLiveRoom(
        env.DB,
        TEACHER,
        { set_id: deckId, game_mode: gm, keepPreviousOpen: true },
        baseNow - 2000
      );
      expect(created.status, `Failed create for ${gm}`).toBe(200);
      const pin = created.body.pin;

      await joinLiveRoom(env.DB, STU1, { pin }, baseNow - 1900);
      await joinLiveRoom(env.DB, STU2, { pin }, baseNow - 1800);
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, baseNow - 1600);

      // Submit answer with backward-compatible mode_payload over HTTP /api/live/answer
      const ansRes = await apiSend("POST", "/api/live/answer", s1Cookie, {
        pin,
        item_index: 0,
        answer: { selected: [0] },
        mode_payload: {
          wager: 3,
          stance: "outlier",
          ticker: "alpha",
          trade: "buy"
        }
      });
      expect(ansRes.status, `HTTP /api/live/answer failed for ${gm}`).toBe(200);

      // Verify secret mole list sanitization for non-host students in double_agent
      if (gm === "double_agent") {
        const snap = await getSharedLiveStateSnapshot(env.DB, pin, baseNow);
        snap.room.mode_state.moles = ["s2"];
        const stu1View = personalizeLiveState(snap, STU1);
        const stu2View = personalizeLiveState(snap, STU2);
        const hostView = personalizeLiveState(snap, TEACHER);
        expect(stu1View.body.room.mode_state.moles).toEqual([]);
        expect(stu1View.body.room.mode_state.is_my_mole).toBe(false);
        expect(stu2View.body.room.mode_state.moles).toEqual([]);
        expect(stu2View.body.room.mode_state.is_my_mole).toBe(true);
        expect(hostView.body.room.mode_state.moles).toEqual(["s2"]);
      }

      // Exercise representative Batch B lightweight mode actions over HTTP /api/live/action
      const actionByMode = {
        neon_turf: { action: "claim_hex", mode_payload: { hex_index: 10 } },
        signal_breach: { action: "tap_cipher", mode_payload: { glyph: "TRI" } },
        skyline_stack: { action: "drop_floor", mode_payload: { precision: 0.94 } },
        high_stakes_vault: { action: "set_wager", mode_payload: { wager: 3 } },
        meteor_rush: { action: "tap_gem", mode_payload: { gems: 1 } },
        double_agent: { action: "vote_suspect", mode_payload: { suspect: "Bob" } },
        hivemind_outlier: { action: "set_stance", mode_payload: { stance: "outlier" } },
        bluff_bounty: { action: "submit_bluff", mode_payload: { bluff_text: "Decoy answer" } },
        hot_potato: { action: "pass_fuse", mode_payload: { target: "Bob" } },
        blind_auction: { action: "place_bid", mode_payload: { bid: 50 } },
        crowd_stock: { action: "trade_stock", mode_payload: { ticker: "beta", trade: "buy" } },
        kitchen_relay: { action: "tap_ingredient", mode_payload: { ingredient: "BUN" } }
      };
      if (actionByMode[gm]) {
        const actRes = await apiSend("POST", "/api/live/action", s1Cookie, {
          pin,
          ...actionByMode[gm]
        });
        expect(actRes.status, `Action failed for ${gm}`).toBe(200);
      }

      // Second student finishes round -> auto-reveal & resolve
      const a2 = await submitLiveAnswer(
        env.DB,
        STU2,
        { pin, item_index: 0, answer: { selected: [1] } },
        baseNow + 200
      );
      expect(a2.status).toBe(200);
      expect(a2.body.auto_revealed).toBe(true);
      ts += 20_000;
    }
  });
});
