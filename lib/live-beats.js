// Shared 4-Beat Anti-Boring Orchestration Layer for ALL 50 LIVE Room Modes
// Beat 1 Calm Read (+ optional pre-choice) -> Beat 2 iPad Action Toy / Recovery Chore ->
// Beat 3 Simultaneous Projector Climax -> Beat 4 Swing Twist & Post-Match Medallions.
// Stored inside mode_state.beats so it flows through existing D1 phase_meta_json (zero schema change).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module. British English copy.

export const BEAT_PACING = Object.freeze({
  fast_arcade: Object.freeze({ id: "fast_arcade", label: "Fast Arcade", toyMs: 4500, choreMs: 6000 }),
  calm_guided: Object.freeze({ id: "calm_guided", label: "Calm Guided", toyMs: 8000, choreMs: 10000 })
});

export const BEAT_TOY_BONUS_MIN = 0.1; // 10% of points_base at zero precision
export const BEAT_TOY_BONUS_MAX = 0.2; // 20% of points_base at perfect precision
export const BEAT_CHORE_RATIO = 0.27; // ~25-30% momentum for wrong-answer recovery chores
export const BEAT_SHIELD_CHORE_RATIO = 0.35;
export const BEAT_BOLD_PENALTY_RATIO = 0.25;
// Missed Bold (2x) bets cap the recovery chore at 12% so -25% + 12% = -13% stays strictly net-negative
// (even if a Freeze Shield were somehow present). Safe miss + chore = +27%, so Bold is always the riskier call.
export const BEAT_BOLD_CHORE_RATIO = 0.12;
export const BEAT_ACTION_GRACE_MS = 8000;
export const BEAT_SHIELD_CHARGES = 2;

import { MODE_BEAT_SPECS } from "../public/live/ui/mode-beat-specs.js";
import { applyCoreBeatEffect } from "./live-modes.js";

export { MODE_BEAT_SPECS };

export const MEDALLION_DEFS = Object.freeze([
  Object.freeze({ id: "zero_mistake_ace", title: "Zero-Mistake Ace", desc: "Every scored answer correct." }),
  Object.freeze({ id: "sharpest_sniper", title: "Sharpest Sniper", desc: "Fastest average correct answer." }),
  Object.freeze({ id: "comeback_star", title: "Comeback Star", desc: "Biggest climb in the final rounds." }),
  Object.freeze({ id: "biggest_risk_taker", title: "Biggest Risk-Taker", desc: "Most bold plays and risky moves." }),
  Object.freeze({ id: "clutch_saviour", title: "Clutch Saviour", desc: "Most rescues and recoveries." }),
  Object.freeze({ id: "teamwork_anchor", title: "Teamwork Anchor", desc: "Most Beat 2 plays for the class." })
]);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function getModeBeatSpec(modeId) {
  return MODE_BEAT_SPECS[String(modeId || "")] || MODE_BEAT_SPECS.classic;
}

export function normalizePacing(raw) {
  const k = String(raw || "").trim().toLowerCase();
  return BEAT_PACING[k] ? k : "fast_arcade";
}

export function normalizeBeatConfig(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  const hintRaw = src.show_hint_pre_reveal ?? src.showHintPreReveal;
  const truthy = (v) => v === true || v === 1 || v === "1" || v === "true" || v === "on";
  return {
    pacing: normalizePacing(src.pacing ?? src.pacing_mode),
    warmup_demo: truthy(src.warmup_demo ?? src.warmupDemo),
    // Classroom spoiler guard: default OFF so fast wrong-answerers never leak the answer before Beat 3 reveal.
    show_hint_pre_reveal: truthy(hintRaw)
  };
}

function pushBeatEvent(modeState, type, payload, nowMs) {
  const nextSeq = (Number(modeState.event_seq) || 0) + 1;
  modeState.event_seq = nextSeq;
  const list = Array.isArray(modeState.events) ? modeState.events : [];
  list.push({ seq: nextSeq, type, ts: nowMs, ...payload });
  if (list.length > 36) list.splice(0, list.length - 36);
  modeState.events = list;
}

function publicSpec(modeId) {
  const s = getModeBeatSpec(modeId);
  return {
    verb: s.verb,
    hook: s.hook,
    prechoice: s.prechoice ? [...s.prechoice] : [],
    toy: {
      kind: s.toy.kind,
      label: s.toy.label,
      prompt: s.toy.prompt,
      choices: s.toy.choices.map((x) => ({ ...x })),
      toyMs: s.toy.toyMs ? { ...s.toy.toyMs } : null
    },
    chore: { id: s.chore.id, gesture: s.chore.gesture || "tap", label: s.chore.label, prompt: s.chore.prompt, taps: s.chore.taps },
    swing: { at: s.swing.at, label: s.swing.label }
  };
}

export function ensureBeatState(modeState, config = null) {
  if (!modeState || typeof modeState !== "object") return null;
  const cfg = normalizeBeatConfig(config || modeState.beats?.config || {});
  if (!modeState.beats || typeof modeState.beats !== "object") {
    modeState.beats = {
      config: cfg,
      spec: publicSpec(modeState.mode_id),
      round: -1,
      total_items: 0,
      demo_round: false,
      swing_active: false,
      swing_label: "",
      pending: {},
      prechoice: {},
      shields_left: {},
      round_actions: [],
      resolved_for: -1,
      rank_snap: null,
      stats: {},
      medallions: []
    };
  } else {
    if (config) modeState.beats.config = cfg;
    modeState.beats.spec = publicSpec(modeState.mode_id);
  }
  return modeState.beats;
}

function statFor(beats, loginKey) {
  if (!beats.stats[loginKey]) {
    beats.stats[loginKey] = { answered: 0, correct: 0, correct_ms: 0, toys: 0, chores: 0, rescues: 0, bold: 0 };
  }
  return beats.stats[loginKey];
}

export function noteBeatRound(modeState, { itemIndex = 0, totalItems = 1, isScored = true, nowMs = Date.now() } = {}) {
  const beats = ensureBeatState(modeState);
  if (!beats) return null;
  const s = getModeBeatSpec(modeState.mode_id);
  const total = Math.max(1, Number(totalItems) || 1);
  const idx = Math.max(0, Number(itemIndex) || 0);
  const wasSwing = Boolean(beats.swing_active);
  const firstVisit = beats.round !== idx;
  beats.round = idx;
  beats.total_items = total;
  beats.round_actions = [];
  beats.prechoice = {};
  if (firstVisit && beats.first_scored_index === undefined && isScored) {
    beats.first_scored_index = idx;
  }
  beats.demo_round = Boolean(beats.config?.warmup_demo && isScored && beats.first_scored_index === idx);

  const final3 = total >= 4 && idx >= total - 3;
  const midgame = total >= 3 && idx >= Math.floor(total / 2);
  beats.swing_active = s.swing.at === "midgame" ? midgame : final3;
  beats.swing_label = beats.swing_active ? s.swing.label : "";

  if (beats.swing_active && !wasSwing) {
    pushBeatEvent(modeState, "swing_twist", { label: s.swing.label, round_index: idx }, nowMs);
  }
  return beats;
}

export function applyPrechoice(modeState, loginKey, rawChoice, { itemIndex = 0, nowMs = Date.now() } = {}) {
  const beats = ensureBeatState(modeState);
  const s = getModeBeatSpec(modeState?.mode_id);
  const choice = String(rawChoice || "").trim().toLowerCase();
  if (!beats || !s.prechoice || !s.prechoice.includes(choice)) {
    return { ok: false, status: 400, error: "That pre-choice is not available in this mode." };
  }
  if (beats.pending[loginKey]?.item === itemIndex) {
    return { ok: false, status: 400, error: "Pre-choices lock once your answer is in." };
  }
  if (choice === "shield") {
    const left = beats.shields_left[loginKey] ?? BEAT_SHIELD_CHARGES;
    if (left <= 0) return { ok: false, status: 400, error: "No Freeze Shields left this game." };
  }
  beats.prechoice[loginKey] = choice;
  modeState.updated_ms = nowMs;
  return { ok: true, status: 200, body: { ok: true, action: "prechoice", choice } };
}

// Applies Beat 1 pre-choice stakes to the base answer scoring. Returns adjusted values.
export function applyPrechoiceScoring(modeState, loginKey, { isScored, isCorrect, pointsAwarded, pointsBase, prevStreak, nextStreak }) {
  const beats = modeState?.beats;
  const choice = beats?.prechoice?.[loginKey] || "safe";
  const out = { pointsAwarded, nextStreak, choice, penalty: 0 };
  if (!beats || !isScored) return out;
  const st = statFor(beats, loginKey);
  if (choice === "bold") {
    st.bold += 1;
    if (isCorrect) {
      out.pointsAwarded = pointsAwarded * 2;
    } else {
      out.penalty = Math.round((Number(pointsBase) || 0) * BEAT_BOLD_PENALTY_RATIO);
    }
  } else if (choice === "shield") {
    const left = beats.shields_left[loginKey] ?? BEAT_SHIELD_CHARGES;
    if (!isCorrect && left > 0) {
      beats.shields_left[loginKey] = left - 1;
      out.nextStreak = Number(prevStreak) || 0;
    }
  }
  return out;
}

export function recordBeatAnswer(modeState, { loginKey, itemIndex = 0, isScored = true, isCorrect = false, pointsBase = 1000, elapsedMs = 0, nowMs = Date.now() } = {}) {
  const beats = ensureBeatState(modeState);
  if (!beats || !loginKey) return null;
  const pacingKey = beats.config?.pacing === "calm_guided" ? "calm_guided" : "fast_arcade";
  const pacing = BEAT_PACING[pacingKey] || BEAT_PACING.fast_arcade;
  const spec = getModeBeatSpec(modeState.mode_id);
  const customToyMs = Number(spec?.toy?.toyMs?.[pacingKey]) || 0;
  const st = statFor(beats, loginKey);
  const branch = !isScored || isCorrect ? "toy" : "recovery";
  if (isScored) {
    st.answered += 1;
    if (isCorrect) {
      st.correct += 1;
      st.correct_ms += Math.max(0, Number(elapsedMs) || 0);
    }
  }
  const windowMs = branch === "toy" ? (customToyMs > 0 ? customToyMs : pacing.toyMs) : pacing.choreMs;
  beats.pending[loginKey] = {
    item: itemIndex,
    branch,
    base: Math.max(0, Number(pointsBase) || 0),
    shielded: beats.prechoice?.[loginKey] === "shield" && !isCorrect,
    bold_missed: Boolean(isScored && !isCorrect && beats.prechoice?.[loginKey] === "bold"),
    window_ms: windowMs,
    answered_ms: nowMs,
    done: false
  };
  return { branch, windowMs };
}

// Handles universal Beat 2 actions. Returns null when the action is not a beat action.
export function applyBeatAction(modeState, player, payload = {}, room = {}, nowMs = Date.now()) {
  const action = String(payload.action || "").trim().toLowerCase();
  if (action !== "beat2_toy" && action !== "recovery_chore" && action !== "prechoice") return null;
  const beats = ensureBeatState(modeState);
  const loginKey = String(player?.login_id || "").toLowerCase();
  const displayName = String(player?.display_name || player?.login_id || "Player");
  const currentIndex = Number(room.current_index) || 0;
  const phase = String(room.phase || "");

  if (action === "prechoice") {
    if (phase !== "question") return { ok: false, status: 400, error: "Pre-choices are only open while reading." };
    const mp = payload.mode_payload && typeof payload.mode_payload === "object" ? payload.mode_payload : payload;
    return applyPrechoice(modeState, loginKey, mp.choice, { itemIndex: currentIndex, nowMs });
  }

  const pend = beats.pending[loginKey];
  if (!pend || pend.item !== currentIndex) {
    return { ok: false, status: 400, error: "Answer the current question to unlock your action." };
  }
  if (pend.done) return { ok: false, status: 400, error: "You already played this round's action." };
  const inGrace = phase === "reveal" && nowMs - (Number(room.phase_started_ms) || 0) <= BEAT_ACTION_GRACE_MS;
  if (phase !== "question" && !inGrace) {
    return { ok: false, status: 400, error: "The action window has closed." };
  }
  const expectBranch = action === "beat2_toy" ? "toy" : "recovery";
  if (pend.branch !== expectBranch) {
    return { ok: false, status: 400, error: expectBranch === "toy" ? "Action toys unlock on correct answers." : "Recovery chores are for a missed answer." };
  }

  const s = getModeBeatSpec(modeState.mode_id);
  const mp = payload.mode_payload && typeof payload.mode_payload === "object" ? payload.mode_payload : {};
  const st = statFor(beats, loginKey);
  const swingMult = beats.swing_active ? 2 : 1;
  let scoreDelta = 0;
  let detail = {};

  if (expectBranch === "toy") {
    const ids = s.toy.choices.map((x) => x.id);
    let choice = String(mp.choice || "").trim().toLowerCase();
    if (ids.length > 0 && !ids.includes(choice)) {
      return { ok: false, status: 400, error: "Pick one of the action options." };
    }
    if (ids.length === 0) choice = s.toy.kind;
    let sequence = [];
    if (s.toy.kind === "sequence" && Array.isArray(mp.sequence)) {
      sequence = mp.sequence.map((x) => String(x || "").toLowerCase()).filter((x) => ids.includes(x)).slice(0, 4);
    }
    const precision = clamp(Number(mp.precision) || 0, 0, 1);
    const ratio = BEAT_TOY_BONUS_MIN + (BEAT_TOY_BONUS_MAX - BEAT_TOY_BONUS_MIN) * precision;
    scoreDelta = Math.round(pend.base * ratio * swingMult);
    st.toys += 1;
    if (s.rescue && (ids.length === 0 || /rescue|revive|cable/.test(choice))) st.rescues += 1;
    detail = { choice, precision: Number(precision.toFixed(2)), sequence };
  } else {
    const taps = clamp(Math.round(Number(mp.taps) || 0), 0, 12);
    const gestureDone = mp.completed === true || Number(mp.progress) >= 1;
    if (!gestureDone && taps < s.chore.taps) {
      return { ok: false, status: 400, error: `Finish the chore (${s.chore.label}) to claim your bonus.` };
    }
    // Bold miss always caps at 12% (overrides any shield bonus) so a missed Bold bet never nets positive.
    const ratio = pend.bold_missed ? BEAT_BOLD_CHORE_RATIO : pend.shielded ? BEAT_SHIELD_CHORE_RATIO : BEAT_CHORE_RATIO;
    scoreDelta = Math.round(pend.base * ratio);
    st.chores += 1;
    st.rescues += 1;
    detail = { chore: s.chore.id, gesture: s.chore.gesture || "tap", taps: Math.max(taps, s.chore.taps) };
  }

  pend.done = true;
  applyCoreBeatEffect(modeState, {
    player,
    branch: expectBranch,
    detail,
    payload: mp,
    swing: Boolean(beats.swing_active),
    nowMs
  });
  const entry = { player: displayName, team: player?.team_id || "", kind: expectBranch, ...detail, delta: scoreDelta };
  beats.round_actions.push(entry);
  if (beats.round_actions.length > 60) beats.round_actions.splice(0, beats.round_actions.length - 60);
  modeState.updated_ms = nowMs;
  pushBeatEvent(modeState, expectBranch === "toy" ? "beat2_toy" : "beat2_recovery", entry, nowMs);

  return {
    ok: true,
    status: 200,
    scoreDelta,
    body: { ok: true, action, score_delta: scoreDelta, swing: beats.swing_active, ...detail }
  };
}

export function resolveBeatRound(modeState, { itemIndex = 0, players = [], totalItems = 0, nowMs = Date.now() } = {}) {
  const beats = ensureBeatState(modeState);
  if (!beats || beats.resolved_for === itemIndex) return beats;
  beats.resolved_for = itemIndex;
  const acts = beats.round_actions || [];
  const toyCounts = {};
  let chores = 0;
  for (const a of acts) {
    if (a.kind === "toy") toyCounts[a.choice] = (toyCounts[a.choice] || 0) + 1;
    else chores += 1;
  }
  pushBeatEvent(
    modeState,
    "beat3_climax",
    {
      round_index: itemIndex,
      toys: acts.filter((a) => a.kind === "toy").length,
      chores,
      toy_counts: toyCounts,
      swing: Boolean(beats.swing_active),
      headline: acts.length ? `${acts.length} classmates powered the climax!` : "Steady round!"
    },
    nowMs
  );
  // Snapshot ranks right before the final-3 window so Comeback Star can be measured.
  const total = Number(totalItems) || beats.total_items || 0;
  if (total >= 4 && itemIndex === total - 4 && Array.isArray(players)) {
    const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    beats.rank_snap = {};
    sorted.forEach((p, i) => {
      beats.rank_snap[String(p.login_id || "").toLowerCase()] = i + 1;
    });
  }
  return beats;
}

export function computeMedallions(modeState, players = []) {
  const beats = ensureBeatState(modeState);
  if (!beats) return [];
  const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const finalRank = {};
  sorted.forEach((p, i) => {
    finalRank[String(p.login_id || "").toLowerCase()] = i + 1;
  });
  const nameOf = (lk) => {
    const p = sorted.find((x) => String(x.login_id || "").toLowerCase() === lk);
    return p ? String(p.display_name || p.login_id) : lk;
  };
  const stats = beats.stats || {};
  const used = new Set();
  const awards = [];

  function pick(def, scorer, minScore = 1) {
    const scan = (allowUsed) => {
      let best = null;
      let bestVal = -Infinity;
      for (const lk of Object.keys(finalRank)) {
        if (!allowUsed && used.has(lk)) continue;
        const v = scorer(lk, stats[lk] || {});
        if (!Number.isFinite(v) || v < minScore) continue;
        if (v > bestVal || (v === bestVal && best && finalRank[lk] < finalRank[best])) {
          best = lk;
          bestVal = v;
        }
      }
      return best;
    };
    // Prefer spreading medallions across different students; fall back to repeat winners.
    const best = scan(false) || scan(true);
    if (best) {
      used.add(best);
      awards.push({ id: def.id, title: def.title, desc: def.desc, login_id: best, display_name: nameOf(best) });
    }
  }

  const byId = Object.fromEntries(MEDALLION_DEFS.map((d) => [d.id, d]));
  pick(byId.zero_mistake_ace, (_lk, s) => (s.answered >= 2 && s.correct === s.answered ? s.correct : -1), 2);
  pick(byId.sharpest_sniper, (_lk, s) => (s.correct > 0 ? 100000 - s.correct_ms / s.correct : -1), 0);
  pick(byId.comeback_star, (lk) => (beats.rank_snap && beats.rank_snap[lk] ? beats.rank_snap[lk] - finalRank[lk] : -1), 1);
  pick(byId.biggest_risk_taker, (_lk, s) => s.bold || 0, 1);
  pick(byId.clutch_saviour, (_lk, s) => s.rescues || 0, 1);
  pick(byId.teamwork_anchor, (_lk, s) => (s.toys || 0) + (s.chores || 0), 1);
  beats.medallions = awards;
  return awards;
}

// Strip other students' private beat data (pending branches, pre-choices) before sending to a student.
export function sanitizeBeatsForStudent(beats, myLoginKey) {
  if (!beats || typeof beats !== "object") return beats;
  const mk = String(myLoginKey || "").toLowerCase();
  return {
    config: beats.config,
    spec: beats.spec,
    round: beats.round,
    total_items: beats.total_items,
    demo_round: beats.demo_round,
    swing_active: beats.swing_active,
    swing_label: beats.swing_label,
    my_pending: beats.pending?.[mk] || null,
    my_prechoice: beats.prechoice?.[mk] || "",
    my_shields_left: beats.shields_left?.[mk] ?? BEAT_SHIELD_CHARGES,
    round_actions: [],
    medallions: (beats.medallions || []).map((m) => ({
      id: m.id,
      title: m.title,
      desc: m.desc,
      display_name: m.display_name,
      is_me: String(m.login_id || "").toLowerCase() === mk
    }))
  };
}
