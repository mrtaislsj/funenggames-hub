// Backend Analytics for LIVE Whole-Class Interactive System (Mode A)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import {
  LIVE_ADMIN_CLASSES,
  SCORED_ITEM_TYPES,
  ensureLiveTables,
  formatCorrectAnswerDisplay,
  isStaffUser,
  parseClassFilterList,
  sanitizeLiveItem
} from "./live.js";

const SCORED_TYPE_SET = new Set(SCORED_ITEM_TYPES);

function safeParseJson(raw, fallback) {
  if (raw !== null && typeof raw === "object") return raw;
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function resolveMasteryTier(accPct) {
  if (accPct < 60) return { tier: "needs_support", label: "Needs Support (<60%)" };
  if (accPct < 85) return { tier: "developing", label: "Developing (60-84%)" };
  return { tier: "mastery", label: "Mastery (>=85%)" };
}

function formatLiveAnswerText(item, rawAnswerJson) {
  const ans = safeParseJson(rawAnswerJson, {});
  if (!ans || typeof ans !== "object") return String(rawAnswerJson || "");
  const type = item?.type || "";

  if (type === "quiz" && Array.isArray(ans.selected)) {
    const opts = Array.isArray(item?.options) ? item.options : [];
    return ans.selected
      .map((idx) => (opts[idx] !== undefined ? String(opts[idx]) : `Option ${Number(idx) + 1}`))
      .join("; ");
  }
  if ((type === "true_false" || type === "poll") && ans.index !== undefined) {
    const idx = Number(ans.index);
    const opts = Array.isArray(item?.options) ? item.options : type === "true_false" ? ["True", "False"] : [];
    return opts[idx] !== undefined ? String(opts[idx]) : String(idx);
  }
  if (type === "puzzle" && Array.isArray(ans.order)) {
    const list = Array.isArray(item?.items) ? item.items : [];
    return ans.order
      .map((idx) => (list[idx] !== undefined ? String(list[idx]) : String(idx)))
      .join(" -> ");
  }
  if ((type === "slider" || type === "scale") && ans.value !== undefined) {
    return String(ans.value);
  }
  if (type === "pin" && ans.x !== undefined && ans.y !== undefined) {
    return `(${Number(ans.x).toFixed(2)}, ${Number(ans.y).toFixed(2)})`;
  }
  if (type === "brainstorm") {
    const title = String(ans.title || "").trim();
    const text = String(ans.text || "").trim();
    if (title && text) return `${title}: ${text}`;
    return title || text;
  }
  if (ans.text !== undefined) {
    return String(ans.text || "");
  }
  if (ans.value !== undefined) {
    return String(ans.value);
  }
  return JSON.stringify(ans);
}

export async function getLiveReports(db, user, { classFilter = "", setId = null, pin = "" } = {}) {
  await ensureLiveTables(db);
  if (!isStaffUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const reqClass = String(classFilter || "").trim().toUpperCase();
  const normClass = LIVE_ADMIN_CLASSES.includes(reqClass) ? reqClass : "";
  const reqSetId = setId && Number.isInteger(Number(setId)) && Number(setId) > 0 ? Number(setId) : null;
  const reqPin = String(pin || "").trim().toUpperCase();

  const [setRes, roomRes, playerRes, answerRes, userMetaRes] = await Promise.all([
    db.prepare("SELECT id, title, grade_tag, items_json, created_ms FROM live_question_sets ORDER BY created_ms DESC LIMIT 200").all(),
    db.prepare("SELECT pin, mode, class_filter, host_login_id, set_id, status, created_ms FROM live_rooms ORDER BY created_ms DESC LIMIT 200").all(),
    db
      .prepare(
        `SELECT pin, login_id, display_name, class_name, score, streak, progress_step, last_seen_ms
         FROM live_players
         ORDER BY last_seen_ms ASC`
      )
      .all(),
    db
      .prepare(
        `SELECT pin, item_index, login_id, answer_json, is_correct, points_awarded, votes_count, answered_ms
         FROM live_answers
         ORDER BY answered_ms ASC`
      )
      .all(),
    db
      .prepare("SELECT login_id, class_number FROM users")
      .all()
      .catch(() => ({ results: [] }))
  ]);

  const classNumByLogin = new Map();
  for (const u of userMetaRes?.results || []) {
    classNumByLogin.set(String(u.login_id || "").toLowerCase(), Number(u.class_number) || 0);
  }

  const setById = new Map();
  for (const s of setRes?.results || []) {
    const rawItems = safeParseJson(s.items_json, []);
    const items = Array.isArray(rawItems)
      ? rawItems.map((raw, idx) => sanitizeLiveItem(raw, idx)).filter(Boolean)
      : [];
    const scoredCount = items.filter((it) => SCORED_TYPE_SET.has(it.type)).length;
    setById.set(Number(s.id), {
      id: Number(s.id),
      title: String(s.title || "Untitled Deck"),
      grade_tag: String(s.grade_tag || "P3-P4"),
      items,
      scoredCount
    });
  }

  const allRooms = roomRes?.results || [];
  const filteredRooms = allRooms.filter((r) => {
    if (reqPin && String(r.pin).toUpperCase() !== reqPin) return false;
    if (reqSetId && Number(r.set_id) !== reqSetId) return false;
    const targets = parseClassFilterList(r.class_filter);
    if (!normClass && !reqPin) {
      // Strict 4D isolation for default All Classes rollup
      if (targets.length === 1 && targets[0] === "4D") return false;
    }
    if (normClass && targets.length > 0 && !targets.includes(normClass)) {
      return false;
    }
    return true;
  });

  const matchingPins = new Set(filteredRooms.map((r) => String(r.pin)));
  const roomByPin = new Map(filteredRooms.map((r) => [String(r.pin), r]));

  const players = (playerRes?.results || []).filter((p) => {
    if (!matchingPins.has(String(p.pin))) return false;
    const pCls = String(p.class_name || "").trim().toUpperCase();
    if (normClass) return pCls === normClass;
    if (!reqPin && pCls === "4D") return false;
    return true;
  });

  const playerMapByPinLogin = new Map();
  for (const p of players) {
    playerMapByPinLogin.set(`${p.pin}:${String(p.login_id).toLowerCase()}`, p);
  }

  const answers = (answerRes?.results || []).filter((a) => {
    if (!matchingPins.has(String(a.pin))) return false;
    const pKey = `${a.pin}:${String(a.login_id).toLowerCase()}`;
    return playerMapByPinLogin.has(pKey);
  });

  const distinctStudents = new Set();
  const studentAgg = new Map();
  const classAgg = new Map();
  const itemAgg = new Map();
  const classItemAgg = new Map();

  let totalAnswered = 0;
  let totalScoredAnswered = 0;
  let totalCorrect = 0;
  let completionSum = 0;
  let completionCount = 0;

  function ensureClassAgg(clsName) {
    const cls = clsName || "Unassigned";
    if (!classAgg.has(cls)) {
      classAgg.set(cls, {
        class_name: cls,
        rooms_set: new Set(),
        students_set: new Set(),
        answered_count: 0,
        scored_answered_count: 0,
        correct_count: 0,
        total_points: 0
      });
    }
    return classAgg.get(cls);
  }

  for (const p of players) {
    const loginKey = String(p.login_id).toLowerCase();
    const cls = String(p.class_name || "").trim().toUpperCase() || "Unassigned";
    const room = roomByPin.get(String(p.pin));
    const setMeta = room ? setById.get(Number(room.set_id)) : null;
    const totalDeckItems = setMeta?.items?.length || 0;
    const prog = Number(p.progress_step) || 0;
    if (totalDeckItems > 0 && prog > 0) {
      completionSum += Math.min(1, prog / totalDeckItems) * 100;
      completionCount += 1;
    }

    const cAgg = ensureClassAgg(cls);
    cAgg.rooms_set.add(String(p.pin));
    cAgg.students_set.add(loginKey);

    if (!studentAgg.has(loginKey)) {
      studentAgg.set(loginKey, {
        login_id: String(p.login_id),
        display_name: String(p.display_name || p.login_id),
        class_name: cls,
        class_number: classNumByLogin.get(loginKey) || 0,
        rooms_set: new Set(),
        answered_count: 0,
        scored_answered_count: 0,
        correct_count: 0,
        total_points: 0,
        best_streak: 0,
        answers_log: []
      });
    }
    const sAgg = studentAgg.get(loginKey);
    sAgg.rooms_set.add(String(p.pin));
    sAgg.best_streak = Math.max(sAgg.best_streak, Number(p.streak) || 0);
  }

  for (const a of answers) {
    const pinStr = String(a.pin);
    const loginKey = String(a.login_id).toLowerCase();
    const player = playerMapByPinLogin.get(`${pinStr}:${loginKey}`);
    const room = roomByPin.get(pinStr);
    const setIdNum = Number(room?.set_id || 0);
    const setMeta = setById.get(setIdNum) || null;
    const itemIdx = Number(a.item_index) || 0;
    const item = setMeta?.items?.[itemIdx] || null;
    const itemType = item?.type || "quiz";
    const isScored = SCORED_TYPE_SET.has(itemType);
    const isCorr = Number(a.is_correct) === 1;
    const pts = Number(a.points_awarded) || 0;
    const prompt = item?.prompt || `Question #${itemIdx + 1}`;
    const answerText = formatLiveAnswerText(item, a.answer_json);
    const correctDisplay = item && isScored ? formatCorrectAnswerDisplay(item) : "";
    const cls = String(player?.class_name || "").trim().toUpperCase() || "Unassigned";

    distinctStudents.add(loginKey);
    totalAnswered += 1;
    if (isScored) {
      totalScoredAnswered += 1;
      if (isCorr) totalCorrect += 1;
    }

    const sAgg = studentAgg.get(loginKey);
    if (sAgg) {
      sAgg.answered_count += 1;
      if (isScored) {
        sAgg.scored_answered_count += 1;
        if (isCorr) sAgg.correct_count += 1;
      }
      sAgg.total_points += pts;
      sAgg.answers_log.push({
        pin: pinStr,
        set_id: setIdNum,
        set_title: setMeta?.title || `Deck #${setIdNum}`,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: itemType,
        is_scored: isScored,
        prompt,
        answer_text: answerText,
        correct_display: correctDisplay,
        is_correct: isScored ? isCorr : null,
        points_awarded: pts,
        answered_ms: Number(a.answered_ms) || 0
      });
    }

    const cAgg = ensureClassAgg(cls);
    cAgg.answered_count += 1;
    if (isScored) {
      cAgg.scored_answered_count += 1;
      if (isCorr) cAgg.correct_count += 1;
    }
    cAgg.total_points += pts;

    const itemKey = `${setIdNum}:${itemIdx}`;
    if (!itemAgg.has(itemKey)) {
      itemAgg.set(itemKey, {
        key: itemKey,
        set_id: setIdNum,
        set_title: setMeta?.title || `Deck #${setIdNum}`,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: itemType,
        is_scored: isScored,
        prompt,
        correct_display: correctDisplay,
        attempts: 0,
        correct_count: 0,
        wrong_counts: new Map()
      });
    }
    const ia = itemAgg.get(itemKey);
    ia.attempts += 1;
    if (isScored) {
      if (isCorr) {
        ia.correct_count += 1;
      } else {
        const wrongTxt = String(answerText || "(blank)").trim() || "(blank)";
        ia.wrong_counts.set(wrongTxt, (ia.wrong_counts.get(wrongTxt) || 0) + 1);
      }
    }

    const ciKey = `${cls}:${itemKey}`;
    if (!classItemAgg.has(ciKey)) {
      classItemAgg.set(ciKey, {
        class_name: cls,
        set_id: setIdNum,
        set_title: setMeta?.title || `Deck #${setIdNum}`,
        item_index: itemIdx,
        question_number: itemIdx + 1,
        item_type: itemType,
        is_scored: isScored,
        prompt,
        correct_display: correctDisplay,
        attempts: 0,
        correct_count: 0
      });
    }
    const cia = classItemAgg.get(ciKey);
    cia.attempts += 1;
    if (isScored && isCorr) {
      cia.correct_count += 1;
    }
  }

  const playedRooms = filteredRooms.filter((r) => r.status !== "lobby" || answers.some((a) => a.pin === r.pin));
  const avgAccuracyPct = totalScoredAnswered > 0 ? Number(((totalCorrect / totalScoredAnswered) * 100).toFixed(1)) : 0;
  const deckCompletionPct = completionCount > 0 ? Number((completionSum / completionCount).toFixed(1)) : 0;

  const classSummary = [...classAgg.values()]
    .map((c) => ({
      class_name: c.class_name,
      rooms_played: c.rooms_set.size,
      students_count: c.students_set.size,
      answered_count: c.answered_count,
      scored_answered_count: c.scored_answered_count,
      correct_count: c.correct_count,
      accuracy_pct: c.scored_answered_count > 0 ? Number(((c.correct_count / c.scored_answered_count) * 100).toFixed(1)) : 0,
      avg_points: c.students_set.size > 0 ? Math.round(c.total_points / c.students_set.size) : 0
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
      is_scored: ci.is_scored,
      prompt: ci.prompt,
      correct_display: ci.correct_display,
      attempts: ci.attempts,
      correct_count: ci.correct_count,
      accuracy_pct: ci.is_scored && ci.attempts > 0 ? Number(((ci.correct_count / ci.attempts) * 100).toFixed(1)) : null
    }))
    .sort((a, b) => a.class_name.localeCompare(b.class_name) || a.set_id - b.set_id || a.item_index - b.item_index);

  const students = [...studentAgg.values()]
    .map((s) => {
      const acc = s.scored_answered_count > 0 ? Number(((s.correct_count / s.scored_answered_count) * 100).toFixed(1)) : 0;
      const mastery = resolveMasteryTier(acc);
      return {
        login_id: s.login_id,
        display_name: s.display_name,
        class_name: s.class_name,
        class_number: s.class_number,
        rooms_played: s.rooms_set.size,
        answered_count: s.answered_count,
        scored_answered_count: s.scored_answered_count,
        correct_count: s.correct_count,
        accuracy_pct: acc,
        total_points: s.total_points,
        best_streak: s.best_streak,
        mastery_tier: mastery.tier,
        mastery_label: s.scored_answered_count > 0 ? mastery.label : "Unscored / Opinion",
        answers_log: s.answers_log.sort((a, b) => a.set_id - b.set_id || a.item_index - b.item_index || a.answered_ms - b.answered_ms)
      };
    })
    .sort((a, b) => a.class_name.localeCompare(b.class_name) || a.class_number - b.class_number || a.display_name.localeCompare(b.display_name));

  const items = [...itemAgg.values()]
    .map((ia) => {
      const acc = ia.is_scored && ia.attempts > 0 ? Number(((ia.correct_count / ia.attempts) * 100).toFixed(1)) : 0;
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
        question_number: ia.question_number,
        item_type: ia.item_type,
        is_scored: ia.is_scored,
        prompt: ia.prompt,
        correct_display: ia.correct_display,
        attempts: ia.attempts,
        correct_count: ia.correct_count,
        accuracy_pct: ia.is_scored ? acc : null,
        below_70: ia.is_scored && ia.attempts > 0 && acc < 70,
        common_wrong_answers: commonWrong
      };
    })
    .sort((a, b) => {
      const aAcc = a.accuracy_pct === null ? 999 : a.accuracy_pct;
      const bAcc = b.accuracy_pct === null ? 999 : b.accuracy_pct;
      return aAcc - bAcc || b.attempts - a.attempts;
    });

  return {
    status: 200,
    body: {
      ok: true,
      mode: "live",
      filters: {
        class_filter: normClass || "ALL",
        set_id: reqSetId,
        pin: reqPin
      },
      overview: {
        total_rooms: playedRooms.length,
        participating_students: distinctStudents.size,
        total_answers: totalAnswered,
        scored_answers: totalScoredAnswered,
        avg_accuracy_pct: avgAccuracyPct,
        deck_completion_pct: deckCompletionPct
      },
      class_summary: classSummary,
      class_items: classItems,
      students,
      items,
      available_sets: [...setById.values()].map((s) => ({
        id: s.id,
        title: s.title,
        grade_tag: s.grade_tag,
        item_count: s.items.length,
        scored_count: s.scoredCount
      })),
      recent_rooms: allRooms.slice(0, 40).map((r) => ({
        pin: String(r.pin),
        set_id: Number(r.set_id),
        title: setById.get(Number(r.set_id))?.title || `Deck #${r.set_id}`,
        class_filter: String(r.class_filter || ""),
        status: String(r.status || ""),
        created_ms: Number(r.created_ms) || 0
      }))
    }
  };
}
