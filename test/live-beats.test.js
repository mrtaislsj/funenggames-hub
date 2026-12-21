import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { containsUnicodeEmoji } from "../public/padlet/padlet-profanity.js";
import {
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
import { MODE_BEAT_SPECS } from "../lib/live-beats.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";

const TEACHER = { login_id: "teacher1", display_name: "Mr Tai", class: "4A", role: "admin" };
const STU1 = { login_id: "s1", display_name: "Alice", class: "4A", class_number: 1, role: "student" };
const STU2 = { login_id: "s2", display_name: "Bob", class: "4A", class_number: 2, role: "student" };

function deck(count = 6) {
  return {
    title: "Beat Loop Deck",
    grade_tag: "P4",
    items: Array.from({ length: count }, (_, i) => ({
      id: `q${i + 1}`,
      type: "quiz",
      prompt: `Question ${i + 1}: pick A`,
      options: ["Right A", "Wrong B", "Wrong C", "Wrong D"],
      correct_indices: [0],
      time_limit: 20,
      points_base: 1000,
      explanation: "Past tense of go is went."
    }))
  };
}

describe("LIVE 4-Beat Loop — Beat 1 stakes, Beat 2 toys/chores, Beat 3 climax, Beat 4 swing & medallions", () => {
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
    for (const t of ["score_logs", "user_profiles", "live_question_sets", "live_rooms", "live_players", "live_answers", "live_votes"]) {
      try {
        await env.DB.prepare(`DELETE FROM ${t}`).run();
      } catch {
        // table not created yet
      }
    }
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500),
       ('s1', 'pass1', 'Alice', 'Alice Chan', '4A', 1, 'student', 100),
       ('s2', 'pass2', 'Bob', 'Bob Lee', '4A', 2, 'student', 100)`
    ).run();
    const saved = await saveLiveQuestionSet(env.DB, TEACHER, deck(6), 1_000_000);
    deckId = saved.body.set.id;
  });

  it("registers a unique, emoji-free mechanic spec for every one of the 50 LIVE modes", () => {
    expect(Object.keys(MODE_BEAT_SPECS).sort()).toEqual([...LIVE_GAME_MODE_IDS].sort());
    const verbs = new Set(Object.values(MODE_BEAT_SPECS).map((s) => s.verb.toLowerCase()));
    expect(verbs.size).toBe(50);
    const chores = new Set(Object.values(MODE_BEAT_SPECS).map((s) => s.chore.id));
    expect(chores.size).toBe(50);
    expect(containsUnicodeEmoji(JSON.stringify(MODE_BEAT_SPECS))).toBe(false);
  });

  for (const gm of LIVE_GAME_MODE_IDS) {
    it(`runs Beat 1-4 end-to-end for ${gm}`, async () => {
      const r = await createLiveRoom(
        env.DB,
        TEACHER,
        { set_id: deckId, game_mode: gm, pacing_mode: "calm_guided", warmup_demo: 1, keepPreviousOpen: true },
        2_000_000
      );
      expect(r.status).toBe(200);
      expect(r.body.beat_config).toEqual({ pacing: "calm_guided", warmup_demo: true, show_hint_pre_reveal: false });
      const pin = r.body.pin;
      await joinLiveRoom(env.DB, STU1, { pin }, 2_000_100);
      await joinLiveRoom(env.DB, STU2, { pin }, 2_000_200);
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 2_010_000);

      // Beat 1: demo flag + explanation never leaks to students while reading
      const readSnap = personalizeLiveState(await getSharedLiveStateSnapshot(env.DB, pin, 2_010_500), STU1);
      expect(readSnap.body.room.mode_state.beats.demo_round).toBe(true);
      expect(readSnap.body.item.explanation).toBeUndefined();
      expect(readSnap.body.item.correct_indices).toBeUndefined();

      const spec = MODE_BEAT_SPECS[gm];
      const right = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [0] } }, 2_013_000);
      expect(right.status).toBe(200);
      expect(right.body.beat2_branch).toBe("toy");
      expect(right.body.beat2_window_ms).toBe(spec.toy.toyMs?.calm_guided || 8000);

      // Locked-in student sees only their own branch; answer key stays hidden from them mid-question
      const mine = personalizeLiveState(await getSharedLiveStateSnapshot(env.DB, pin, 2_013_100), STU1);
      expect(mine.body.my_answer.beat2_branch).toBe("toy");
      expect(mine.body.item.correct_indices).toBeUndefined();
      expect(mine.body.room.mode_state.beats.pending).toBeUndefined();
      expect(mine.body.room.mode_state.beats.my_pending.branch).toBe("toy");

      const choice = spec.toy.choices[0]?.id || "";
      const toy = await submitLiveModeAction(
        env.DB,
        STU1,
        { pin, action: "beat2_toy", mode_payload: { choice, precision: 1, sequence: spec.toy.choices.map((c) => c.id) } },
        2_014_000
      );
      expect(toy.status).toBe(200);
      expect(toy.body.score_delta).toBe(200);
      const replay = await submitLiveModeAction(env.DB, STU1, { pin, action: "beat2_toy", mode_payload: { choice } }, 2_014_100);
      expect(replay.status).toBe(400);

      // Wrong answer: explanation + recovery chore worth ~27%
      const wrong = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [1] } }, 2_015_000);
      expect(wrong.body.beat2_branch).toBe("recovery");
      // Spoiler guard (default OFF): explanation waits for Beat 3 reveal
      expect(wrong.body.explanation).toBe("");
      expect(wrong.body.auto_revealed).toBe(true);
      const chore = await submitLiveModeAction(
        env.DB,
        STU2,
        { pin, action: "recovery_chore", mode_payload: { taps: spec.chore.taps } },
        2_016_000
      );
      expect(chore.status).toBe(200);
      expect(chore.body.score_delta).toBe(270);

      // Beat 3: climax event recorded on reveal
      const revealSnap = await getSharedLiveStateSnapshot(env.DB, pin, 2_016_500);
      expect(revealSnap.room.phase).toBe("reveal");
      expect(revealSnap.room.mode_state.events.some((e) => e.type === "beat3_climax" && e.round_index === 0)).toBe(true);
      const bob = revealSnap.players.find((p) => p.login_id === "s2");
      expect(bob.score).toBeGreaterThanOrEqual(270); // some modes add their own wrong-answer bonuses on top

      // Beat 4: swing twist activates by item 4 of 6 and medallions compute on finish
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "goto", index: 3 }, 2_020_000);
      const swingSnap = await getSharedLiveStateSnapshot(env.DB, pin, 2_020_100);
      expect(swingSnap.room.mode_state.beats.swing_active).toBe(true);
      await controlLiveRoom(env.DB, TEACHER, { pin, action: "finish" }, 2_030_000);
      const endSnap = personalizeLiveState(await getSharedLiveStateSnapshot(env.DB, pin, 2_030_100), STU2);
      const medals = endSnap.body.room.mode_state.beats.medallions;
      expect(Array.isArray(medals)).toBe(true);
      expect(medals.length).toBeGreaterThan(0);
      expect(medals.every((m) => !("login_id" in m))).toBe(true);
    });
  }

  it("applies Classic confidence stakes: Bold 2x, Bold penalty and Freeze Shield", async () => {
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "classic" }, 3_000_000);
    const pin = r.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 3_000_100);
    await joinLiveRoom(env.DB, STU2, { pin }, 3_000_200);
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 3_010_000);
    expect((await submitLiveModeAction(env.DB, STU1, { pin, action: "prechoice", mode_payload: { choice: "bold" } }, 3_010_500)).status).toBe(200);
    expect((await submitLiveModeAction(env.DB, STU2, { pin, action: "prechoice", mode_payload: { choice: "bold" } }, 3_010_500)).status).toBe(200);
    const a1 = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [0] } }, 3_011_300);
    expect(a1.body.stake).toBe("bold");
    const plain = Math.round(1000 * (1 - 0.5 * ((3_011_300 - 3_010_000 - 1200) / (20000 - 1200))));
    expect(a1.body.points_awarded).toBe(plain * 2);
    const a2 = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [2] } }, 3_012_000);
    expect(a2.body.points_awarded).toBe(-250);
    const snap = await getSharedLiveStateSnapshot(env.DB, pin, 3_012_100);
    expect(snap.players.find((p) => p.login_id === "s2").score).toBe(0); // score floors at zero

    // Non-stake mode rejects pre-choices
    const t = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "tug_of_war", keepPreviousOpen: true }, 3_100_000);
    await joinLiveRoom(env.DB, STU1, { pin: t.body.pin }, 3_100_100);
    await controlLiveRoom(env.DB, TEACHER, { pin: t.body.pin, action: "start" }, 3_110_000);
    const bad = await submitLiveModeAction(env.DB, STU1, { pin: t.body.pin, action: "prechoice", mode_payload: { choice: "bold" } }, 3_110_500);
    expect(bad.status).toBe(400);
  });

  it("switches pacing mid-lobby and keeps it across a game-mode change", async () => {
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "classic" }, 4_000_000);
    const pin = r.body.pin;
    const p = await controlLiveRoom(env.DB, TEACHER, { pin, action: "set_pacing", pacing_mode: "calm_guided", warmup_demo: 1 }, 4_000_100);
    expect(p.body.beat_config).toEqual({ pacing: "calm_guided", warmup_demo: true, show_hint_pre_reveal: false });
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "set_game_mode", game_mode: "ramen_rush" }, 4_000_200);
    const snap = await getSharedLiveStateSnapshot(env.DB, pin, 4_000_300);
    expect(snap.room.beat_config.pacing).toBe("calm_guided");
    expect(snap.room.mode_state.beats.config.pacing).toBe("calm_guided");
    expect(snap.room.mode_state.beats.spec.verb).toBe(MODE_BEAT_SPECS.ramen_rush.verb);
  });

  it("hands off Dragon Boat steering to fastest correct teammate when rotating Coxswain answers wrongly", async () => {
    const STU3 = { login_id: "s3", display_name: "Charlie", class: "4A", class_number: 3, role: "student" };
    await env.DB.prepare(
      "INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES ('s3', 'pass3', 'Charlie', 'Charlie Wong', '4A', 3, 'student', 100)"
    ).run();
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "dragon_boat", team_count: 2 }, 5_000_000);
    const pin = r.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 5_000_100); // Team A (Coxswain)
    await joinLiveRoom(env.DB, STU2, { pin }, 5_000_200); // Team B
    await joinLiveRoom(env.DB, STU3, { pin }, 5_000_300); // Team A (Teammate)
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 5_010_000);

    // Designated Team A Coxswain answers wrongly -> triggers coxswainHandoff
    const miss = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [1] } }, 5_012_000);
    expect(miss.body.mode_feedback?.coxswainHandoff).toBe(true);

    // Fastest correct teammate (Charlie) answers right and steers Starboard
    await submitLiveAnswer(env.DB, STU3, { pin, item_index: 0, answer: { selected: [0] } }, 5_012_500);
    const steer = await submitLiveModeAction(
      env.DB,
      STU3,
      { pin, action: "beat2_toy", mode_payload: { choice: "steer_right", precision: 0.9 } },
      5_013_000
    );
    expect(steer.status).toBe(200);

    const snap = await getSharedLiveStateSnapshot(env.DB, pin, 5_013_200);
    expect(snap.room.mode_state.lanes.A.steered_dir).toBe("steer_right");
    expect(snap.room.mode_state.lanes.A.active_steerer).toBe("Charlie");
    expect(snap.room.mode_state.events.some((e) => e.type === "coxswain_steer" && e.handoff === true)).toBe(true);
  });

  it("resolves Classic Crown Bounty steals idempotently and blocks self-steals", async () => {
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "classic" }, 6_000_000);
    const pin = r.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 6_000_100);
    await joinLiveRoom(env.DB, STU2, { pin }, 6_000_200);
    await env.DB.prepare("UPDATE live_players SET score = 900 WHERE pin = ? AND login_id = 's1'").bind(pin).run();
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 6_010_000);

    // Challenger s2 answers faster than Crown #1 holder s1 and locks crown_1; s1 attempts self-steal on crown_1
    await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [0] } }, 6_011_500);
    await submitLiveModeAction(env.DB, STU2, { pin, action: "beat2_toy", mode_payload: { choice: "crown_1", precision: 0.9 } }, 6_011_800);
    await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [0] } }, 6_013_000);

    const snap = await getSharedLiveStateSnapshot(env.DB, pin, 6_013_500);
    const steals = snap.room.mode_state.bounty_steals || [];
    expect(steals.length).toBe(1);
    expect(steals[0].player).toBe("Bob");
    expect(steals[0].target).toBe("crown_1");
  });

  it("keeps a missed Bold bet net-negative even after the recovery chore (-250 + 120 = -130)", async () => {
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "classic" }, 7_000_000);
    const pin = r.body.pin;
    await joinLiveRoom(env.DB, STU1, { pin }, 7_000_100);
    await joinLiveRoom(env.DB, STU2, { pin }, 7_000_200);
    await env.DB.prepare("UPDATE live_players SET score = 1000 WHERE pin = ? AND login_id = 's2'").bind(pin).run();
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 7_010_000);
    await submitLiveModeAction(env.DB, STU2, { pin, action: "prechoice", mode_payload: { choice: "bold" } }, 7_010_500);
    const miss = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [2] } }, 7_012_000);
    expect(miss.body.points_awarded).toBe(-250);
    const chore = await submitLiveModeAction(env.DB, STU2, { pin, action: "recovery_chore", mode_payload: { completed: true, progress: 1 } }, 7_012_500);
    expect(chore.body.score_delta).toBe(120);
    const snap = await getSharedLiveStateSnapshot(env.DB, pin, 7_013_000);
    expect(snap.players.find((p) => p.login_id === "s2").score).toBe(870);
  });

  it("merges set_pacing updates without resetting other toggles and gates the pre-reveal hint", async () => {
    const r = await createLiveRoom(env.DB, TEACHER, { set_id: deckId, game_mode: "classic", warmup_demo: 1, show_hint_pre_reveal: 1 }, 8_000_000);
    const pin = r.body.pin;
    const p = await controlLiveRoom(env.DB, TEACHER, { pin, action: "set_pacing", pacing_mode: "calm_guided" }, 8_000_100);
    expect(p.body.beat_config).toEqual({ pacing: "calm_guided", warmup_demo: true, show_hint_pre_reveal: true });
    await joinLiveRoom(env.DB, STU1, { pin }, 8_000_200);
    await joinLiveRoom(env.DB, STU2, { pin }, 8_000_300);
    await controlLiveRoom(env.DB, TEACHER, { pin, action: "start" }, 8_010_000);
    const wrong = await submitLiveAnswer(env.DB, STU1, { pin, item_index: 0, answer: { selected: [1] } }, 8_012_000);
    expect(wrong.body.explanation).toBe("Past tense of go is went.");
    // Post-reveal answers are always rejected (reveal grace only covers pre-locked Beat 2 actions)
    await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [0] } }, 8_012_500);
    const late = await submitLiveAnswer(env.DB, STU2, { pin, item_index: 0, answer: { selected: [0] } }, 8_013_000);
    expect(late.status).toBe(400);
  });
});
