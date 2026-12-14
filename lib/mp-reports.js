// Backend Analytics & Review Deck Synthesis for Mode B: Self-Paced Multiplayer Game Room
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  LIVE_ADMIN_CLASSES,
  formatCorrectAnswerDisplay,
  isStaffUser,
  saveLiveQuestionSet,
  stripEmojiChars
} from "./live.js";
import { ensureMpTables, extractScoredItemsFromSetRow } from "./mp.js";

function computeMedian(numbers) {
  if (!numbers || numbers.length === 0) return 0;
  const sorted = numbers.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function resolveMasteryTier(accPct) {
  if (accPct < 60) return { tier: "needs_support", label: "Needs Support (<60%)" };
  if (accPct < 85) return { tier: "developing", label: "Developing (60-84%)" };
  return { tier: "mastery", label: "Mastery (>=85%)" };
}

export async function getMpReports(db, user, { classFilter = "", configId = null, pin = "" } = {}) {
  await ensureMpTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const reqClass = String(classFilter || "").trim().toUpperCase();
  const normClass = LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : "";
  const reqConfigId = configId && Number.isInteger(Number(configId)) && Number(configId) > 0 ? Number(configId) : null;
  const reqPin = String(pin || "").trim().toUpperCase();

  const [cfgRes, roomRes, setRes] = await Promise.all([
    db.prepare("SELECT id, title, game_id, track, class_filter, set_id, is_open FROM mp_open_configs ORDER BY id DESC LIMIT 100").all(),
    db.prepare("SELECT * FROM mp_rooms ORDER BY created_ms DESC LIMIT 200").all(),
    db.prepare("SELECT id, title, grade_tag, items_json FROM live_question_sets ORDER BY id DESC LIMIT 200").all()
  ]);

  const setById = new Map();
  for (const s of setRes?.results || []) {
    const scoredItems = extractScoredItemsFromSetRow(s);
    setById.set(Number(s.id), {
      id: Number(s.id),
      title: String(s.title || "Untitled Deck"),
      grade_tag: String(s.grade_tag || "P3-P4"),
      scoredItems
    });
  }

  const allRooms = roomRes?.results || [];
  const filteredRooms = allRooms.filter((r) => {
    const rCls = String(r.class_name || "").trim().toUpperCase();
    if (reqPin && String(r.pin).toUpperCase() !== reqPin) return false;
    if (reqConfigId && Number(r.config_id) !== reqConfigId) return false;
    if (normClass) {
      if (rCls !== normClass) return false;
    } else if (!reqPin && !reqConfigId) {
      // Strict 4D isolation: exclude hidden 4D from default All Classes rollups
      if (rCls === "4D") return false;
    }
    return true;
  });

  const matchingPins = new Set(filteredRooms.map((r) => String(r.pin)));
  const roomByPin = new Map(filteredRooms.map((r) => [String(r.pin), r]));

  const [playersRes, answersRes] = await Promise.all([
    db
      .prepare(
        `SELECT pin, login_id, display_name, class_name, class_number, score, correct_count, answered_count,
                streak, best_streak, total_time_ms, avg_time_ms, coins_awarded, bonds_awarded
         FROM mp_players
         ORDER BY joined_ms ASC`
      )
      .all(),
    db
      .prepare(
        `SELECT id, pin, config_id, set_id, item_index, item_id, login_id, class_name,
                answer_text, is_correct, response_ms, points_awarded, answered_ms
         FROM mp_answers
         ORDER BY answered_ms ASC, id ASC`
      )
      .all()
  ]);

  const players = (playersRes?.results || []).filter((p) => matchingPins.has(String(p.pin)));
  const answers = (answersRes?.results || []).filter((a) => matchingPins.has(String(a.pin)));

  // Overview KPIs
  const playedRooms = filteredRooms.filter((r) => r.status !== "lobby" || answers.some((a) => a.pin === r.pin));
  const distinctStudents = new Set();
  let totalAnswered = 0;
  let totalCorrect = 0;
  const responseTimes = [];
  let completionSum = 0;
  let completionCount = 0;

  const studentAgg = new Map();
  const classAgg = new Map();

  function ensureClassAgg(clsName) {
    const cls = clsName || "Unassigned";
    if (!classAgg.has(cls)) {
      classAgg.set(cls, {
        class_name: cls,
        rooms_set: new Set(),
        students_set: new Set(),
        answered_count: 0,
        correct_count: 0,
        total_time_ms: 0,
        coins_awarded: 0,
        bonds_awarded: 0
      });
    }
    return classAgg.get(cls);
  }

  for (const p of players) {
    const loginKey = String(p.login_id).toLowerCase();
    const cls = String(p.class_name || "").trim().toUpperCase() || "Unassigned";
    if (Number(p.answered_count) > 0) {
      distinctStudents.add(loginKey);
    }

    const room = roomByPin.get(String(p.pin));
    const setMeta = room ? setById.get(Number(room.set_id)) : null;
    const deckCount = setMeta?.scoredItems?.length || 0;
    if (deckCount > 0 && Number(p.answered_count) > 0) {
      completionSum += Math.min(1, Number(p.answered_count) / deckCount) * 100;
      completionCount += 1;
    }

    const cAgg = ensureClassAgg(cls);
    cAgg.rooms_set.add(String(p.pin));
    cAgg.students_set.add(loginKey);
    cAgg.answered_count += Number(p.answered_count) || 0;
    cAgg.correct_count += Number(p.correct_count) || 0;
    cAgg.total_time_ms += Number(p.total_time_ms) || 0;
    cAgg.coins_awarded += Number(p.coins_awarded) || 0;
    cAgg.bonds_awarded += Number(p.bonds_awarded) || 0;

    if (!studentAgg.has(loginKey)) {
      studentAgg.set(loginKey, {
        login_id: String(p.login_id),
        display_name: String(p.display_name || p.login_id),
        class_name: cls,
        class_number: Number(p.class_number) || 0,
        rooms_set: new Set(),
        answered_count: 0,
        correct_count: 0,
        best_streak: 0,
        total_time_ms: 0,
        coins_awarded: 0,
        bonds_awarded: 0,
        answers_log: []
      });
    }
    const agg = studentAgg.get(loginKey);
    agg.rooms_set.add(String(p.pin));
    agg.answered_count += Number(p.answered_count) || 0;
    agg.correct_count += Number(p.correct_count) || 0;
    agg.best_streak = Math.max(agg.best_streak, Number(p.best_streak) || 0);
    agg.total_time_ms += Number(p.total_time_ms) || 0;
    agg.coins_awarded += Number(p.coins_awarded) || 0;
    agg.bonds_awarded += Number(p.bonds_awarded) || 0;
  }

  // Question-by-Question Item Aggregation (Overall & Per-Class)
  const itemAgg = new Map();
  const classItemAgg = new Map();

  for (const a of answers) {
    const isCorr = Number(a.is_correct) === 1;
    const respMs = Number(a.response_ms) || 0;
    totalAnswered += 1;
    if (isCorr) totalCorrect += 1;
    if (respMs > 0) responseTimes.push(respMs);

    const setMeta = setById.get(Number(a.set_id));
    const itemIdx = Number(a.item_index) || 0;
    const item = setMeta?.scoredItems?.[itemIdx] || null;
    const prompt = item ? item.prompt : `Question #${itemIdx + 1}`;
    const correctDisplay = item ? formatCorrectAnswerDisplay(item) : "";
    const setTitle = setMeta?.title || `Deck #${a.set_id}`;

    const loginKey = String(a.login_id).toLowerCase();
    const sAgg = studentAgg.get(loginKey);
    const cls = String(a.class_name || sAgg?.class_name || "").trim().toUpperCase() || "Unassigned";
    if (sAgg) {
      sAgg.answers_log.push({
        pin: String(a.pin),
        set_id: Number(a.set_id),
        set_title: setTitle,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: item?.type || "quiz",
        prompt,
        answer_text: String(a.answer_text || ""),
        correct_display: correctDisplay,
        is_correct: isCorr,
        points_awarded: Number(a.points_awarded) || 0,
        response_sec: Number((respMs / 1000).toFixed(1)),
        answered_ms: Number(a.answered_ms) || 0
      });
    }

    const itemKey = `${a.set_id}:${itemIdx}`;
    if (!itemAgg.has(itemKey)) {
      itemAgg.set(itemKey, {
        key: itemKey,
        set_id: Number(a.set_id),
        set_title: setTitle,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: item?.type || "quiz",
        prompt,
        correct_display: correctDisplay,
        raw_item: item,
        attempts: 0,
        correct_count: 0,
        total_time_ms: 0,
        wrong_counts: new Map()
      });
    }
    const ia = itemAgg.get(itemKey);
    ia.attempts += 1;
    if (isCorr) {
      ia.correct_count += 1;
    } else {
      const wrongTxt = String(a.answer_text || "(blank)").trim() || "(blank)";
      ia.wrong_counts.set(wrongTxt, (ia.wrong_counts.get(wrongTxt) || 0) + 1);
    }
    ia.total_time_ms += respMs;

    const ciKey = `${cls}:${itemKey}`;
    if (!classItemAgg.has(ciKey)) {
      classItemAgg.set(ciKey, {
        class_name: cls,
        set_id: Number(a.set_id),
        set_title: setTitle,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: item?.type || "quiz",
        prompt,
        correct_display: correctDisplay,
        attempts: 0,
        correct_count: 0,
        total_time_ms: 0
      });
    }
    const cia = classItemAgg.get(ciKey);
    cia.attempts += 1;
    if (isCorr) cia.correct_count += 1;
    cia.total_time_ms += respMs;
  }

  const avgAccuracyPct = totalAnswered > 0 ? Number(((totalCorrect / totalAnswered) * 100).toFixed(1)) : 0;
  const medianMs = computeMedian(responseTimes);
  const deckCompletionPct = completionCount > 0 ? Number((completionSum / completionCount).toFixed(1)) : 0;

  const students = [...studentAgg.values()]
    .map((s) => {
      const acc = s.answered_count > 0 ? Number(((s.correct_count / s.answered_count) * 100).toFixed(1)) : 0;
      const mastery = resolveMasteryTier(acc);
      return {
        login_id: s.login_id,
        display_name: s.display_name,
        class_name: s.class_name,
        class_number: s.class_number,
        rooms_played: s.rooms_set.size,
        answered_count: s.answered_count,
        correct_count: s.correct_count,
        accuracy_pct: acc,
        best_streak: s.best_streak,
        avg_response_sec: s.answered_count > 0 ? Number((s.total_time_ms / s.answered_count / 1000).toFixed(1)) : 0,
        coins_awarded: s.coins_awarded,
        bonds_awarded: s.bonds_awarded,
        mastery_tier: mastery.tier,
        mastery_label: mastery.label,
        answers_log: s.answers_log
      };
    })
    .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.answered_count - a.answered_count || a.display_name.localeCompare(b.display_name));

  // Weakest-first item analysis
  const items = [...itemAgg.values()]
    .map((ia) => {
      const acc = ia.attempts > 0 ? Number(((ia.correct_count / ia.attempts) * 100).toFixed(1)) : 0;
      const wrongTotal = Math.max(1, ia.attempts - ia.correct_count);
      const commonWrong = [...ia.wrong_counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([text, count]) => ({
          text,
          count,
          pct: Math.round((count / wrongTotal) * 100)
        }));
      return {
        set_id: ia.set_id,
        set_title: ia.set_title,
        item_index: ia.item_index,
        item_type: ia.item_type,
        prompt: ia.prompt,
        correct_display: ia.correct_display,
        attempts: ia.attempts,
        correct_count: ia.correct_count,
        accuracy_pct: acc,
        avg_response_sec: ia.attempts > 0 ? Number((ia.total_time_ms / ia.attempts / 1000).toFixed(1)) : 0,
        below_70: ia.attempts > 0 && acc < 70,
        common_wrong_answers: commonWrong
      };
    })
    .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.attempts - a.attempts);

  const classSummary = [...classAgg.values()]
    .map((c) => ({
      class_name: c.class_name,
      rooms_played: c.rooms_set.size,
      students_count: c.students_set.size,
      answered_count: c.answered_count,
      correct_count: c.correct_count,
      accuracy_pct: c.answered_count > 0 ? Number(((c.correct_count / c.answered_count) * 100).toFixed(1)) : 0,
      avg_response_sec: c.answered_count > 0 ? Number((c.total_time_ms / c.answered_count / 1000).toFixed(1)) : 0,
      coins_awarded: c.coins_awarded,
      bonds_awarded: c.bonds_awarded
    }))
    .sort((a, b) => a.class_name.localeCompare(b.class_name));

  const classItems = [...classItemAgg.values()]
    .map((ci) => ({
      class_name: ci.class_name,
      set_id: ci.set_id,
      set_title: ci.set_title,
      item_index: ci.item_index,
      question_number: ci.question_number,
      item_type: ci.item_type,
      prompt: ci.prompt,
      correct_display: ci.correct_display,
      attempts: ci.attempts,
      correct_count: ci.correct_count,
      accuracy_pct: ci.attempts > 0 ? Number(((ci.correct_count / ci.attempts) * 100).toFixed(1)) : 0,
      avg_response_sec: ci.attempts > 0 ? Number((ci.total_time_ms / ci.attempts / 1000).toFixed(1)) : 0
    }))
    .sort((a, b) => a.class_name.localeCompare(b.class_name) || a.set_id - b.set_id || a.item_index - b.item_index);

  return {
    status: 200,
    body: {
      ok: true,
      mode: "mp",
      filters: {
        class_filter: normClass || "ALL",
        config_id: reqConfigId,
        pin: reqPin
      },
      overview: {
        total_rooms: playedRooms.length,
        participating_students: distinctStudents.size,
        total_answers: totalAnswered,
        avg_accuracy_pct: avgAccuracyPct,
        median_response_ms: medianMs,
        median_response_sec: Number((medianMs / 1000).toFixed(1)),
        deck_completion_pct: deckCompletionPct
      },
      class_summary: classSummary,
      class_items: classItems,
      students,
      items,
      available_configs: (cfgRes?.results || []).map((c) => ({
        id: Number(c.id),
        title: String(c.title || ""),
        game_id: String(c.game_id || ""),
        class_filter: String(c.class_filter || ""),
        is_open: Number(c.is_open) === 1
      })),
      recent_rooms: allRooms
        .filter((r) => (normClass ? String(r.class_name).toUpperCase() === normClass : true))
        .slice(0, 40)
        .map((r) => ({
          pin: String(r.pin),
          title: String(r.title || ""),
          class_name: String(r.class_name || ""),
          game_id: String(r.game_id || ""),
          status: String(r.status || ""),
          created_ms: Number(r.created_ms) || 0
        }))
    }
  };
}

export async function createReviewDeckFromMissed(db, user, payload = {}, nowMs = Date.now()) {
  await ensureMpTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const reportRes = await getMpReports(db, user, {
    classFilter: payload.class_filter || "",
    configId: payload.config_id || null,
    pin: payload.pin || ""
  });
  if (reportRes.status !== 200 || !reportRes.body?.ok) {
    return reportRes;
  }

  const threshold = Number(payload.threshold_pct) > 0 ? Number(payload.threshold_pct) : 70;
  const missedMeta = (reportRes.body.items || []).filter((it) => it.attempts > 0 && it.accuracy_pct < threshold);
  if (missedMeta.length === 0) {
    return {
      status: 400,
      body: { ok: false, error: `No items scored below ${threshold}% accuracy in the selected report filter.` }
    };
  }

  const setIds = [...new Set(missedMeta.map((m) => m.set_id))];
  const setItemsMap = new Map();
  for (const sid of setIds) {
    const row = await db.prepare("SELECT id, items_json FROM live_question_sets WHERE id = ?").bind(sid).first();
    if (row) {
      setItemsMap.set(sid, extractScoredItemsFromSetRow(row));
    }
  }

  const collected = [];
  const seenKeys = new Set();
  for (const m of missedMeta) {
    const k = `${m.set_id}:${m.item_index}`;
    if (seenKeys.has(k)) continue;
    seenKeys.add(k);
    const list = setItemsMap.get(m.set_id);
    const orig = list?.[m.item_index];
    if (orig) {
      collected.push({ ...orig, id: `rev_${m.set_id}_${m.item_index}` });
    }
  }

  if (collected.length === 0) {
    return { status: 400, body: { ok: false, error: "Could not locate source items for missed questions." } };
  }

  const cleanTitle =
    stripEmojiChars(payload.title || "").slice(0, 120) ||
    `Review Deck (<${threshold}% Missed - ${new Date(nowMs).toISOString().slice(0, 10)})`;

  const saveRes = await saveLiveQuestionSet(
    db,
    user,
    {
      title: cleanTitle,
      grade_tag: "Review",
      items: collected
    },
    nowMs
  );

  if (saveRes.status !== 200 || !saveRes.body?.ok) {
    return saveRes;
  }

  return {
    status: 200,
    body: {
      ok: true,
      set: saveRes.body.set,
      item_count: collected.length
    }
  };
}
