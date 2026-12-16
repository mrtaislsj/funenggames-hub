import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import {
  PAST_TRIAL_CAMPAIGN,
  deletePastTrialSchool,
  ensurePastTrialTables,
  evaluatePerformanceTier,
  exportPastTrialCsv,
  formatTrialNameplate,
  getPastTrialHubSummary,
  getPastTrialLeaderboard,
  resetPastTrialTablesCache,
  submitPastTrialRun,
  upsertPastTrialSchool
} from "../lib/past-trial.js";
import { TrialModeSession } from "../public/past-trial/pt-modes.js";
import { VERB_BANK, buildQuestion, checkAnswer } from "../public/past-trial/pt-verbs.js";

function seqRng(values) {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v;
  };
}

async function seedUsersTable(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      login_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      full_name TEXT,
      class TEXT,
      class_number TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      points INTEGER NOT NULL DEFAULT 0
    )`),
    db.prepare("DELETE FROM users"),
    db
      .prepare("INSERT INTO users (login_id, display_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?)")
      .bind("s4a01", "Chan Tai Man", "4A", "12", "student", 100),
    db
      .prepare("INSERT INTO users (login_id, display_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?)")
      .bind("s3a01", "Lam Siu Ming", "3A", "5", "student", 50),
    db
      .prepare("INSERT INTO users (login_id, display_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?)")
      .bind("ts1", "Test FourD", "4D", "1", "student", 0),
    db
      .prepare("INSERT INTO users (login_id, display_name, class, class_number, role, points) VALUES (?, ?, ?, ?, ?, ?)")
      .bind("admin1", "Mr Tai", "staff", "", "admin", 500)
  ]);
}

describe("The SLSJ Past Tense Championship — Verb Bank & Mode Rules", () => {
  it("contains 160+ unique P.3/P.4 verbs including all 30 core irregulars", () => {
    expect(VERB_BANK.length).toBeGreaterThanOrEqual(160);
    const byBase = new Map(VERB_BANK.map((v) => [v.base, v.past]));
    const required = [
      ["go", "went"],
      ["buy", "bought"],
      ["bring", "brought"],
      ["catch", "caught"],
      ["teach", "taught"],
      ["write", "wrote"],
      ["drink", "drank"],
      ["swim", "swam"],
      ["fly", "flew"],
      ["eat", "ate"],
      ["take", "took"],
      ["give", "gave"],
      ["see", "saw"],
      ["make", "made"],
      ["draw", "drew"],
      ["sing", "sang"],
      ["think", "thought"],
      ["wear", "wore"],
      ["break", "broke"],
      ["choose", "chose"],
      ["speak", "spoke"],
      ["ride", "rode"],
      ["sleep", "slept"],
      ["keep", "kept"],
      ["feel", "felt"],
      ["leave", "left"],
      ["meet", "met"],
      ["find", "found"],
      ["win", "won"],
      ["begin", "began"]
    ];
    for (const [base, past] of required) {
      expect(byBase.get(base)).toBe(past);
    }
  });

  it("generates bidirectional BASE -> PAST and PAST -> BASE questions with 4 unique MC options", () => {
    const catchVerb = VERB_BANK.find((v) => v.base === "catch");
    const fwd = buildQuestion(catchVerb, { direction: "forward", inputType: "mc", rng: seqRng([0.2, 0.7, 0.4]) });
    expect(fwd.badgeText).toBe("BASE -> PAST");
    expect(fwd.promptWord).toBe("catch");
    expect(fwd.targetWord).toBe("caught");
    expect(fwd.options).toHaveLength(4);
    expect(new Set(fwd.options).size).toBe(4);
    expect(fwd.options).toContain("caught");
    expect(checkAnswer(fwd, " CAUGHT ")).toBe(true);

    const rev = buildQuestion(catchVerb, { direction: "reverse", inputType: "type", rng: seqRng([0.5]) });
    expect(rev.badgeText).toBe("PAST -> BASE");
    expect(rev.promptWord).toBe("caught");
    expect(rev.targetWord).toBe("catch");
    expect(rev.options).toBeNull();
    expect(checkAnswer(rev, "catch")).toBe(true);
  });

  it("runs blitz_100 with multiplier charging, mistake reset, and 1.2s correction flash", () => {
    let fakeNow = 10_000;
    const session = new TrialModeSession("blitz_100", { rng: seqRng([0.1, 0.6]), nowMs: () => fakeNow });
    session.start();
    expect(session.remainingMs).toBe(100_000);
    expect(session.currentQuestion.inputType).toBe("mc");

    for (let i = 0; i < 4; i += 1) {
      fakeNow += 1200;
      const r = session.submitAnswer(session.currentQuestion.targetWord);
      expect(r.correct).toBe(true);
    }
    expect(session.multiplier).toBeGreaterThanOrEqual(2);

    // Wrong answer resets multiplier and enters 1.2s correction
    fakeNow += 1000;
    const miss = session.submitAnswer("wrongwordxyz");
    expect(miss.correct).toBe(false);
    expect(session.multiplier).toBe(1);
    expect(session.state).toBe("correction");
    expect(session.correctionTimerMs).toBe(1200);

    const t1 = session.tick(1250);
    expect(t1.events.some((e) => e.type === "correction_done")).toBe(true);
    expect(session.state).toBe("playing");
  });

  it("runs sudden_death Q1-10 MC -> Q11+ Type-In and ends immediately on first mistake", () => {
    let fakeNow = 20_000;
    const session = new TrialModeSession("sudden_death", { rng: seqRng([0.2, 0.8]), nowMs: () => fakeNow });
    session.start();
    for (let i = 1; i <= 10; i += 1) {
      expect(session.currentQuestion.inputType).toBe("mc");
      fakeNow += 1100;
      session.submitAnswer(session.currentQuestion.targetWord);
    }
    expect(session.questionIndex).toBe(11);
    expect(session.currentQuestion.inputType).toBe("type");

    fakeNow += 1500;
    const ko = session.submitAnswer("definitelywrong");
    expect(ko.finished).toBe(true);
    expect(session.state).toBe("finished");
    expect(session.bestStreak).toBe(10);
  });

  it("runs sprint_30 Q1-15 MC -> Q16-30 Type-In with +3.0s penalty per mistake", () => {
    let fakeNow = 30_000;
    const session = new TrialModeSession("sprint_30", { rng: seqRng([0.3, 0.7]), nowMs: () => fakeNow });
    session.start();
    for (let i = 1; i <= 15; i += 1) {
      expect(session.currentQuestion.inputType).toBe("mc");
      fakeNow += 1000;
      session.submitAnswer(session.currentQuestion.targetWord);
    }
    expect(session.phase).toBe(2);
    expect(session.currentQuestion.inputType).toBe("type");

    // 1 mistake adds 3000ms penalty
    fakeNow += 1000;
    const miss = session.submitAnswer("badanswer");
    expect(miss.penaltyMs).toBe(3000);
    expect(session.penaltyMs).toBe(3000);
  });
});

describe("The SLSJ Past Tense Championship — Backend Rewards, Nameplates & 4D Isolation", () => {
  beforeEach(async () => {
    resetPastTrialTablesCache();
    await seedUsersTable(env.DB);
    await ensurePastTrialTables(env.DB);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM past_trial_runs"),
      env.DB.prepare("DELETE FROM past_trial_bests"),
      env.DB.prepare("DELETE FROM past_trial_schools"),
      env.DB.prepare("DELETE FROM greenhouse_seeds")
    ]);
  });

  it("formats nameplates without No. and uses Staff for admin", () => {
    expect(formatTrialNameplate({ display_name: "Chan Tai Man", class_number: "12", class_name: "4A", role: "student" }))
      .toBe("Chan Tai Man \u00b7 12");
    expect(formatTrialNameplate({ display_name: "Mr Tai", class_name: "staff", role: "admin" }))
      .toBe("Mr Tai \u00b7 Staff");
    expect(PAST_TRIAL_CAMPAIGN.endDate).toBe("2027-01-11");
  });

  it("enforces minimum effort floor, realistic timing, and awards scaled Coins + Bonds + Seeds + PB bonus", async () => {
    const student4A = { login_id: "s4a01", display_name: "Chan Tai Man", class: "4A", class_number: "12", role: "student" };

    // Below effort floor
    const low = await submitPastTrialRun(env.DB, student4A, {
      mode_id: "blitz_100",
      score: 400,
      streak: 2,
      correct_count: 2,
      total_answered: 3,
      elapsed_ms: 8000
    });
    expect(low.status).toBe(200);
    expect(low.body.qualified).toBe(false);
    expect(low.body.rewards.coins).toBe(0);

    // Implausibly fast timing rejected
    const fast = await submitPastTrialRun(env.DB, student4A, {
      mode_id: "blitz_100",
      score: 4000,
      streak: 10,
      correct_count: 10,
      total_answered: 10,
      elapsed_ms: 500
    });
    expect(fast.status).toBe(400);

    // Champion S-Rank + New PB + guaranteed seed drop (rng returns 0.1)
    const win = await submitPastTrialRun(
      env.DB,
      student4A,
      {
        mode_id: "blitz_100",
        score: 6800,
        streak: 18,
        correct_count: 20,
        total_answered: 20,
        elapsed_ms: 48000,
        remaining_ms: 52000
      },
      { rng: seqRng([0.5, 0.5, 0.1, 0.85, 0.2]), nowMs: 1_765_850_000_000 }
    );
    expect(win.status).toBe(200);
    expect(win.body.qualified).toBe(true);
    expect(win.body.is_new_pb).toBe(true);
    expect(win.body.tier.key).toBe("champion_s");
    // Champion S-Rank (18-25) + PB (+5) => 23-30 coins
    expect(win.body.rewards.coins).toBeGreaterThanOrEqual(23);
    expect(win.body.rewards.seed).not.toBeNull();

    const seeds = await env.DB.prepare("SELECT tier, source FROM greenhouse_seeds WHERE login_id = 's4a01'").all();
    expect(seeds.results.length).toBe(1);
    expect(seeds.results[0].source).toBe("past_trial");
  });

  it("strictly isolates hidden 4D records from 3A-4C Interclass, Inter-School, and Hub summaries", async () => {
    const s4A = { login_id: "s4a01", display_name: "Chan Tai Man", class: "4A", class_number: "12", role: "student" };
    const s3A = { login_id: "s3a01", display_name: "Lam Siu Ming", class: "3A", class_number: "5", role: "student" };
    const s4D = { login_id: "ts1", display_name: "Test FourD", class: "4D", class_number: "1", role: "student" };
    const admin = { login_id: "admin1", display_name: "Mr Tai", class: "staff", role: "admin" };

    await submitPastTrialRun(env.DB, s4A, {
      mode_id: "blitz_100", score: 3200, streak: 10, correct_count: 10, total_answered: 11, elapsed_ms: 35000
    });
    await submitPastTrialRun(env.DB, s3A, {
      mode_id: "blitz_100", score: 2500, streak: 8, correct_count: 8, total_answered: 10, elapsed_ms: 32000
    });
    await submitPastTrialRun(env.DB, s4D, {
      mode_id: "blitz_100", score: 9900, streak: 25, correct_count: 25, total_answered: 25, elapsed_ms: 45000
    });

    // 4D student sees 4D in Class Campaign
    const class4D = await getPastTrialLeaderboard(env.DB, s4D, { modeId: "blitz_100", scope: "class" });
    expect(class4D.target_class).toBe("4D");
    expect(class4D.entries.map((e) => e.login_id)).toEqual(["ts1"]);

    // 4D MUST NOT leak into Interclass, P4, Inter-School, or 4A Hub summary
    const inter = await getPastTrialLeaderboard(env.DB, s4A, { modeId: "blitz_100", scope: "interclass" });
    expect(inter.entries.map((e) => e.login_id)).toEqual(["s4a01", "s3a01"]);
    expect(inter.class_cup.some((c) => c.class_name === "4D")).toBe(false);

    const school = await getPastTrialLeaderboard(env.DB, s4A, { modeId: "blitz_100", scope: "interschool" });
    expect(school.entries.map((e) => e.login_id)).toEqual(["s4a01", "s3a01"]);
    expect(school.school_cup).toHaveLength(1); // No partner schools pre-seeded
    expect(school.school_cup[0].school_name).toBe("Shek Lei St. John's");

    const hub4A = await getPastTrialHubSummary(env.DB, s4A);
    expect(hub4A.top3.map((e) => e.login_id)).toEqual(["s4a01", "s3a01"]);

    // Admin can inspect 4D in Class Campaign
    const admin4D = await getPastTrialLeaderboard(env.DB, admin, { modeId: "blitz_100", scope: "class", classFilter: "4D" });
    expect(admin4D.entries.map((e) => e.login_id)).toEqual(["ts1"]);

    // Admin school CRUD + CSV export
    const addRes = await upsertPastTrialSchool(env.DB, { school_name: "Partner Primary", short_code: "PP", blitz_avg: 2800, participants: 20 });
    expect(addRes.status).toBe(200);
    expect(addRes.body.schools).toHaveLength(1);
    const delRes = await deletePastTrialSchool(env.DB, addRes.body.schools[0].id);
    expect(delRes.status).toBe(200);
    expect(delRes.body.schools).toHaveLength(0);

    const csv = await exportPastTrialCsv(env.DB, { modeId: "blitz_100", include4D: false });
    expect(csv).toContain("Chan Tai Man \u00b7 12");
    expect(csv).not.toContain("Test FourD");
  });

  it("evaluates sudden_death tiers accurately by streak", () => {
    expect(evaluatePerformanceTier({ modeId: "sudden_death", streak: 2 }).key).toBe("practice");
    expect(evaluatePerformanceTier({ modeId: "sudden_death", streak: 5 }).key).toBe("bronze");
    expect(evaluatePerformanceTier({ modeId: "sudden_death", streak: 11 }).key).toBe("silver");
    expect(evaluatePerformanceTier({ modeId: "sudden_death", streak: 18 }).key).toBe("gold");
    expect(evaluatePerformanceTier({ modeId: "sudden_death", streak: 26 }).key).toBe("champion_s");
  });
});
