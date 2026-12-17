// Teacher Live Deck Builder (All 13 Formats), Kid-Safe Image Search & 1-Click Pinboard Converter
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { LIVE_THEME_LIST, LiveVisualTokens, mountInteractivePinCanvas } from "./live-canvas.js?v=6";
import { mountMpPublisherPanel } from "../mp/mp-reports.js?v=4";

export const ITEM_TYPE_CATALOG = Object.freeze([
  { id: "quiz", group: "Test Knowledge (Scored)", label: "1. Multiple-Choice Quiz (2-6)" },
  { id: "true_false", group: "Test Knowledge (Scored)", label: "2. True or False" },
  { id: "type_answer", group: "Test Knowledge (Scored)", label: "3. Type Short Answer (<=20c)" },
  { id: "puzzle", group: "Test Knowledge (Scored)", label: "4. Puzzle Order (3-4 Tiles)" },
  { id: "slider", group: "Test Knowledge (Scored)", label: "5. Number Slider (+/- Margin)" },
  { id: "pin_answer", group: "Test Knowledge (Scored)", label: "6. Pin Answer on Image" },
  { id: "poll", group: "Collect Opinions (Non-Scored)", label: "7. Live Poll (Bar Chart)" },
  { id: "word_cloud", group: "Collect Opinions (Non-Scored)", label: "8. Dynamic Word Cloud" },
  { id: "brainstorm", group: "Collect Opinions (Non-Scored)", label: "9. Brainstorm + 2-Vote Round" },
  { id: "drop_pin", group: "Collect Opinions (Non-Scored)", label: "10. Drop Pin on Image" },
  { id: "open_ended", group: "Collect Opinions (Non-Scored)", label: "11. Open-Ended + Spotlight" },
  { id: "scale_nps", group: "Collect Opinions (Non-Scored)", label: "12. Numerical Scale / NPS" },
  { id: "slide", group: "Slides (Non-Scoring)", label: "13. Teaching Slide (Text/Image/Video)" }
]);

export function createDefaultItem(type = "quiz", idx = 1) {
  const base = {
    id: `item_${Date.now()}_${idx}`,
    type,
    prompt: "",
    image_url: "",
    time_limit: 20,
    points_base: 1000
  };

  if (type === "quiz") {
    return {
      ...base,
      prompt: "Choose the correct past tense verb:",
      options: ["go", "went", "gone", "going"],
      correct_indices: [1],
      multi_select: false
    };
  }
  if (type === "true_false") {
    return {
      ...base,
      prompt: "We use 'an' before words starting with a vowel sound.",
      options: ["True", "False"],
      correct_index: 0
    };
  }
  if (type === "type_answer") {
    return {
      ...base,
      prompt: "Type the plural form of 'child':",
      acceptable_answers: ["children"],
      time_limit: 25
    };
  }
  if (type === "puzzle") {
    return {
      ...base,
      prompt: "Arrange the words into a correct English sentence:",
      items: ["Yesterday", "we visited", "the Space Museum", "in Tsim Sha Tsui."],
      time_limit: 30
    };
  }
  if (type === "slider") {
    return {
      ...base,
      prompt: "How many minutes are in 2 hours?",
      min: 0,
      max: 200,
      step: 5,
      target_value: 120,
      margin: 5,
      unit: "min",
      time_limit: 20
    };
  }
  if (type === "pin_answer") {
    return {
      ...base,
      prompt: "Tap the target area on the picture:",
      target: { x: 0.5, y: 0.5, radius: 0.14 },
      time_limit: 25
    };
  }
  if (type === "poll") {
    return {
      ...base,
      prompt: "Which English activity do you enjoy most?",
      options: ["Reading Stories", "Role-Play Speaking", "Arcade Quests", "Writing Comics"],
      points_base: 0,
      time_limit: 25
    };
  }
  if (type === "word_cloud") {
    return {
      ...base,
      prompt: "Type ONE rich adjective to describe a festival!",
      points_base: 0,
      time_limit: 30
    };
  }
  if (type === "brainstorm") {
    return {
      ...base,
      prompt: "Share one way we can keep our school green and clean:",
      points_base: 0,
      time_limit: 45
    };
  }
  if (type === "drop_pin") {
    return {
      ...base,
      prompt: "Drop your pin on the place you would love to explore!",
      points_base: 0,
      time_limit: 30
    };
  }
  if (type === "open_ended") {
    return {
      ...base,
      prompt: "Write one complete sentence using 'although':",
      points_base: 0,
      time_limit: 45
    };
  }
  if (type === "scale_nps") {
    return {
      ...base,
      prompt: "How confident do you feel about today's grammar topic?",
      scale_type: "1_5",
      min: 1,
      max: 5,
      low_label: "Need Help",
      high_label: "Super Confident",
      points_base: 0,
      time_limit: 20
    };
  }
  return {
    ...base,
    type: "slide",
    title: "Key Grammar Reminder",
    prompt: "Key Grammar Reminder",
    body_text: "Look at the time marker first before choosing Present, Past, or Future tense!",
    video_url: "",
    points_base: 0,
    time_limit: 0
  };
}

export function build13FormatShowcaseDeck() {
  return {
    title: "SLSJ 13-Format Interactive Showcase",
    grade_tag: "P3-P4",
    items: ITEM_TYPE_CATALOG.map((entry, i) => createDefaultItem(entry.id, i + 1))
  };
}

const BULK_TYPE_ALIASES = Object.freeze({
  quiz: "quiz",
  mc: "quiz",
  mcq: "quiz",
  "multiple-choice": "quiz",
  multiple_choice: "quiz",
  true_false: "true_false",
  tf: "true_false",
  "true/false": "true_false",
  truefalse: "true_false",
  boolean: "true_false",
  type_answer: "type_answer",
  type: "type_answer",
  short: "type_answer",
  short_answer: "type_answer",
  fill: "type_answer",
  text: "type_answer",
  puzzle: "puzzle",
  order: "puzzle",
  arrange: "puzzle",
  sequence: "puzzle",
  slider: "slider",
  number: "slider",
  poll: "poll",
  word_cloud: "word_cloud",
  wordcloud: "word_cloud",
  cloud: "word_cloud",
  brainstorm: "brainstorm",
  open_ended: "open_ended",
  open: "open_ended",
  slide: "slide"
});

function resolveBulkTypeAlias(raw) {
  const key = String(raw || "").trim().toLowerCase().replace(/\s+/g, "_");
  return BULK_TYPE_ALIASES[key] || "";
}

function parseDelimitedGrid(text, delimiter) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const s = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function resolveQuizCorrectIndices(rawAnswer, options, inlineStarIndices = []) {
  const indices = new Set(inlineStarIndices);
  const tokens = String(rawAnswer || "")
    .split(/[,;|/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  for (const tok of tokens) {
    const upper = tok.toUpperCase().replace(/^[(\[]|[)\].]$/g, "");
    if (/^[A-F]$/.test(upper)) {
      const idx = upper.charCodeAt(0) - 65;
      if (idx >= 0 && idx < options.length) {
        indices.add(idx);
        continue;
      }
    }
    if (/^[1-6]$/.test(upper)) {
      const idx = Number(upper) - 1;
      if (idx >= 0 && idx < options.length) {
        indices.add(idx);
        continue;
      }
    }
    const exactIdx = options.findIndex((o) => o.toLowerCase() === tok.toLowerCase());
    if (exactIdx !== -1) {
      indices.add(exactIdx);
    }
  }
  if (indices.size === 0) indices.add(0);
  return [...indices].sort((a, b) => a - b);
}

function clampTimeLimit(raw, fallback = 20) {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.max(5, Math.min(180, n));
}

function parseSpreadsheetRowsToItems(rows) {
  const items = [];
  const warnings = [];
  if (!rows.length) return { items, warnings };

  let startIdx = 0;
  let layout = "auto"; // "slsj" | "kahoot" | "auto"
  const firstLower = rows[0].map((c) => c.toLowerCase());
  if (
    firstLower.some((c) => c.includes("question") || c === "prompt") &&
    (firstLower.some((c) => c.includes("option") || c.includes("answer") || c === "type") || rows[0].length >= 3)
  ) {
    startIdx = 1;
    if (firstLower[0] === "type" || firstLower[0] === "format") {
      layout = "slsj";
    } else if (firstLower.some((c) => c.includes("answer 1")) && firstLower.some((c) => c.includes("time"))) {
      layout = "kahoot";
    }
  }

  for (let r = startIdx; r < rows.length; r += 1) {
    const cols = rows[r];
    if (!cols || cols.every((c) => !c)) continue;
    if (cols[0].startsWith("#")) continue;

    let itemType = "";
    let rest = cols;
    const maybeType = resolveBulkTypeAlias(cols[0]);
    if (layout === "slsj" || maybeType) {
      itemType = maybeType || "quiz";
      rest = cols.slice(1);
    } else if (layout === "kahoot") {
      // Kahoot columns: Question, Answer 1, Answer 2, Answer 3, Answer 4, Time limit, Correct answer(s)
      const prompt = (cols[0] || "").slice(0, 220);
      if (!prompt) continue;
      const rawOpts = [cols[1], cols[2], cols[3], cols[4]].map((c) => String(c || "").trim()).filter(Boolean);
      const timeLimit = clampTimeLimit(cols[5], 20);
      const correctRaw = cols[6] || "1";
      if (rawOpts.length < 2) {
        warnings.push(`Row ${r + 1}: Skipped (needs at least 2 answer choices).`);
        continue;
      }
      const correctIndices = resolveQuizCorrectIndices(correctRaw, rawOpts);
      items.push({
        id: `bulk_${Date.now()}_${items.length + 1}`,
        type: "quiz",
        prompt,
        image_url: "",
        options: rawOpts.slice(0, 6).map((o) => o.slice(0, 90)),
        correct_indices: correctIndices,
        multi_select: correctIndices.length > 1,
        time_limit: timeLimit,
        points_base: 1000
      });
      continue;
    } else {
      itemType = "quiz";
      rest = cols;
    }

    const prompt = String(rest[0] || "").trim().slice(0, 220);
    if (!prompt) {
      warnings.push(`Row ${r + 1}: Skipped (empty question prompt).`);
      continue;
    }

    const id = `bulk_${Date.now()}_${items.length + 1}`;

    if (itemType === "true_false") {
      // Columns: Prompt, [OptionA, OptionB, ...] Correct (True/False), [TimeLimit]
      const tail = rest.slice(1).filter(Boolean);
      let ansToken = tail[0] || "True";
      let timeVal = tail[1];
      if (tail.length >= 3 && /^(true|false)$/i.test(tail[0]) && /^(true|false)$/i.test(tail[1])) {
        ansToken = tail[2];
        timeVal = tail[3];
      }
      const isFalse = /^(false|f|no|2|b)$/i.test(String(ansToken).trim());
      items.push({
        id,
        type: "true_false",
        prompt,
        image_url: "",
        options: ["True", "False"],
        correct_index: isFalse ? 1 : 0,
        time_limit: clampTimeLimit(timeVal, 20),
        points_base: 1000
      });
      continue;
    }

    if (itemType === "type_answer") {
      // Supported layouts:
      // 1) Type, Question, AcceptableAnswers (pipe/semicolon separated), [TimeLimit]
      // 2) Template 8-col: Type, Question, OptA..OptD (empty), CorrectAnswer (col 5), [TimeLimit (col 6)]
      let rawAns = rest[1] || "";
      let timeVal = rest[2];
      if (!rawAns && rest.length >= 9) {
        rawAns = rest[7] || "";
        timeVal = rest[8];
      } else if (!rawAns && rest.length >= 6) {
        rawAns = rest[5] || "";
        timeVal = rest[6];
      }
      const acceptable = String(rawAns || "")
        .split(/[|;]+/)
        .map((a) => a.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 6);
      if (acceptable.length === 0) {
        warnings.push(`Row ${r + 1}: Skipped type_answer (missing acceptable answer).`);
        continue;
      }
      items.push({
        id,
        type: "type_answer",
        prompt,
        image_url: "",
        acceptable_answers: acceptable,
        time_limit: clampTimeLimit(timeVal, 25),
        points_base: 1000
      });
      continue;
    }

    if (itemType === "puzzle") {
      // Tiles either across Option A..D columns or pipe-separated in col 1
      let tiles = [];
      let timeVal = 30;
      if (rest[1] && rest[1].includes("|") && !rest[2]) {
        tiles = rest[1].split("|").map((t) => t.trim()).filter(Boolean);
        timeVal = clampTimeLimit(rest[2], 30);
      } else {
        const candidateCols = rest.slice(1, 5).map((t) => String(t || "").trim()).filter(Boolean);
        tiles = candidateCols;
        timeVal = clampTimeLimit(rest.length >= 9 ? rest[8] || rest[7] : rest[6] || rest[5], 30);
      }
      if (tiles.length < 3) {
        warnings.push(`Row ${r + 1}: Skipped puzzle (needs 3 to 4 tiles in order).`);
        continue;
      }
      items.push({
        id,
        type: "puzzle",
        prompt,
        image_url: "",
        items: tiles.slice(0, 4).map((t) => t.slice(0, 80)),
        time_limit: timeVal,
        points_base: 1000
      });
      continue;
    }

    if (itemType === "slider") {
      // Prompt, Target, Margin, Min, Max, [OptE, OptF], Unit, Time
      if (rest.length >= 7 && Number.isFinite(Number(rest[1]))) {
        const target = Number(rest[1]);
        const margin = Number.isFinite(Number(rest[2])) && rest[2] !== "" ? Math.max(0, Number(rest[2])) : 5;
        const min = Number.isFinite(Number(rest[3])) && rest[3] !== "" ? Number(rest[3]) : Math.min(0, Math.floor(target - margin * 4));
        const max = Number.isFinite(Number(rest[4])) && rest[4] !== "" ? Number(rest[4]) : Math.max(100, Math.ceil(target + margin * 4));
        const unitCell = rest.length >= 9 ? rest[7] : rest[5];
        const timeCell = rest.length >= 9 ? rest[8] : rest[6];
        items.push({
          id,
          type: "slider",
          prompt,
          image_url: "",
          min,
          max,
          step: 1,
          target_value: target,
          margin,
          unit: String(unitCell || "").slice(0, 16),
          time_limit: clampTimeLimit(timeCell, 20),
          points_base: 1000
        });
        continue;
      }
      const nums = rest.slice(1).filter((c) => c !== "");
      const target = Number(nums[0]);
      if (!Number.isFinite(target)) {
        warnings.push(`Row ${r + 1}: Skipped slider (missing numeric target value).`);
        continue;
      }
      const margin = Number.isFinite(Number(nums[1])) ? Math.max(0, Number(nums[1])) : 5;
      const min = Number.isFinite(Number(nums[2])) ? Number(nums[2]) : Math.min(0, Math.floor(target - margin * 4));
      const max = Number.isFinite(Number(nums[3])) ? Number(nums[3]) : Math.max(100, Math.ceil(target + margin * 4));
      items.push({
        id,
        type: "slider",
        prompt,
        image_url: "",
        min,
        max,
        step: 1,
        target_value: target,
        margin,
        unit: String(nums[4] || "").slice(0, 16),
        time_limit: clampTimeLimit(nums[5], 20),
        points_base: 1000
      });
      continue;
    }

    if (itemType === "poll") {
      const optEnd = rest.length >= 9 ? 7 : 5;
      const opts = rest.slice(1, optEnd).map((o) => String(o || "").trim()).filter(Boolean);
      const cleanOpts = opts.filter((o) => !/^\d+$/.test(o) || opts.length <= 2).slice(0, 6);
      if (cleanOpts.length < 2) {
        warnings.push(`Row ${r + 1}: Skipped poll (needs at least 2 options).`);
        continue;
      }
      const pollTime = rest.length >= 9 ? rest[8] || rest[7] : rest[6] || rest[5];
      items.push({
        id,
        type: "poll",
        prompt,
        image_url: "",
        options: cleanOpts.map((o) => o.slice(0, 90)),
        time_limit: clampTimeLimit(pollTime, 25),
        points_base: 0
      });
      continue;
    }

    if (itemType === "word_cloud" || itemType === "brainstorm" || itemType === "open_ended") {
      const defTime = itemType === "word_cloud" ? 30 : 45;
      const lastNum = [...rest.slice(1)].reverse().find((c) => /^\d+$/.test(String(c || "").trim()));
      items.push({
        id,
        type: itemType,
        prompt,
        image_url: "",
        time_limit: clampTimeLimit(lastNum, defTime),
        points_base: 0
      });
      continue;
    }

    if (itemType === "slide") {
      const bodyTxt = rest.slice(1).find((c) => Boolean(String(c || "").trim())) || "";
      items.push({
        id,
        type: "slide",
        title: prompt.slice(0, 130),
        prompt: prompt.slice(0, 130),
        body_text: String(bodyTxt).slice(0, 600),
        image_url: "",
        video_url: "",
        time_limit: 0,
        points_base: 0
      });
      continue;
    }

    // Default: Multiple-Choice Quiz
    // Supports standard 8-column row (Prompt, OptA, OptB, OptC, OptD, Correct, Time)
    // OR compact row (Prompt, OptA, OptB, [OptC..], Correct, [Time])
    let optCells = [];
    let correctRaw = "";
    let timeRaw = "";

    if (rest.length >= 9) {
      // Extended 10-column shape: Prompt (0), OptA..OptF (1..6), Correct (7), Time (8)
      optCells = rest.slice(1, 7);
      correctRaw = rest[7] || "";
      timeRaw = rest[8] || "";
    } else if (rest.length >= 6) {
      // Template shape: Prompt (0), OptA..OptD (1..4), Correct (5), Time (6)
      optCells = rest.slice(1, 5);
      correctRaw = rest[5] || "";
      timeRaw = rest[6] || "";
    } else {
      const nonEmpty = rest.slice(1).filter((c) => c !== "");
      if (nonEmpty.length >= 2 && /^\d+$/.test(nonEmpty[nonEmpty.length - 1]) && Number(nonEmpty[nonEmpty.length - 1]) >= 5) {
        timeRaw = nonEmpty.pop();
      }
      const hasStar = nonEmpty.some((c) => c.trim().startsWith("*"));
      if (!hasStar && nonEmpty.length >= 3) {
        correctRaw = nonEmpty.pop();
      }
      optCells = nonEmpty;
    }

    const starIndices = [];
    const cleanOpts = [];
    optCells.forEach((rawOpt) => {
      let txt = String(rawOpt || "").trim();
      if (!txt) return;
      if (txt.startsWith("*")) {
        txt = txt.slice(1).trim();
        if (txt) starIndices.push(cleanOpts.length);
      }
      if (txt) cleanOpts.push(txt.slice(0, 90));
    });

    if (cleanOpts.length < 2) {
      warnings.push(`Row ${r + 1}: Skipped quiz (needs at least 2 options).`);
      continue;
    }

    const correctIndices = resolveQuizCorrectIndices(correctRaw, cleanOpts, starIndices);
    items.push({
      id,
      type: "quiz",
      prompt,
      image_url: "",
      options: cleanOpts.slice(0, 6),
      correct_indices: correctIndices,
      multi_select: correctIndices.length > 1,
      time_limit: clampTimeLimit(timeRaw, 20),
      points_base: 1000
    });
  }

  return { items, warnings };
}

function parsePlainTextBlocksToItems(rawText) {
  const items = [];
  const warnings = [];
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return { items, warnings };

  // Split by blank lines; if single giant block with numbered Qs, split before numbered headers
  let blocks = normalized.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 1 && /\n(?=(?:Q\d+|Question\s+\d+|\d+[.)])\s)/i.test(blocks[0])) {
    blocks = blocks[0].split(/\n(?=(?:Q\d+|Question\s+\d+|\d+[.)])\s)/i).map((b) => b.trim()).filter(Boolean);
  }

  blocks.forEach((block, bIdx) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;

    let head = lines[0].replace(/^(?:Q\d+\s*[:.)]\s*|Question\s+\d+\s*[:.)]\s*|\d+\s*[.)]\s*)/i, "").trim();
    let explicitType = "";
    const tagMatch = /^\[([a-z0-9_/\-\s]+)\]\s*(.*)$/i.exec(head);
    if (tagMatch) {
      explicitType = resolveBulkTypeAlias(tagMatch[1]);
      head = tagMatch[2].trim();
    }

    const id = `bulk_${Date.now()}_${items.length + 1}`;
    let answerLineVal = "";
    let timeLimitVal = "";
    const bodyLines = [];

    for (let i = 1; i < lines.length; i += 1) {
      const ln = lines[i];
      const ansMatch = /^(?:answer|ans|correct(?:\s+answer)?)\s*[:=]\s*(.+)$/i.exec(ln);
      if (ansMatch) {
        answerLineVal = ansMatch[1].trim();
        continue;
      }
      const timeMatch = /^(?:time(?:\s+limit)?)\s*[:=]\s*(\d+)/i.exec(ln);
      if (timeMatch) {
        timeLimitVal = timeMatch[1];
        continue;
      }
      bodyLines.push(ln);
    }

    if (!head) {
      warnings.push(`Block ${bIdx + 1}: Skipped (missing question prompt).`);
      return;
    }

    if (explicitType === "slide") {
      items.push({
        id,
        type: "slide",
        title: head.slice(0, 130),
        prompt: head.slice(0, 130),
        body_text: bodyLines.join("\n").slice(0, 600),
        image_url: "",
        video_url: "",
        time_limit: 0,
        points_base: 0
      });
      return;
    }

    if (explicitType === "word_cloud" || explicitType === "brainstorm" || explicitType === "open_ended") {
      items.push({
        id,
        type: explicitType,
        prompt: head.slice(0, 220),
        image_url: "",
        time_limit: clampTimeLimit(timeLimitVal, explicitType === "word_cloud" ? 30 : 45),
        points_base: 0
      });
      return;
    }

    if (explicitType === "puzzle") {
      const tiles =
        bodyLines.length === 1 && bodyLines[0].includes("|")
          ? bodyLines[0].split("|").map((t) => t.trim()).filter(Boolean)
          : bodyLines.map((l) => l.replace(/^(?:[-*]|\d+[.)])\s*/, "").trim()).filter(Boolean);
      if (tiles.length < 3) {
        warnings.push(`Block ${bIdx + 1}: Skipped puzzle (needs 3 to 4 ordered tiles).`);
        return;
      }
      items.push({
        id,
        type: "puzzle",
        prompt: head.slice(0, 220),
        image_url: "",
        items: tiles.slice(0, 4).map((t) => t.slice(0, 80)),
        time_limit: clampTimeLimit(timeLimitVal, 30),
        points_base: 1000
      });
      return;
    }

    // Extract A) / B) / - / * option lines if present
    const starIndices = [];
    const options = [];
    bodyLines.forEach((ln) => {
      let s = ln;
      let starred = false;
      if (s.startsWith("*")) {
        starred = true;
        s = s.slice(1).trim();
      }
      const optMatch = /^(?:[(\[]?[A-Fa-f1-6][)\].:-]\s*|-\s+)(.+)$/.exec(s);
      let txt = optMatch ? optMatch[1].trim() : s;
      if (txt.startsWith("*")) {
        starred = true;
        txt = txt.slice(1).trim();
      }
      if (txt.endsWith(" *")) {
        starred = true;
        txt = txt.slice(0, -2).trim();
      }
      if (txt) {
        if (starred) starIndices.push(options.length);
        options.push(txt.slice(0, 90));
      }
    });

    if (explicitType === "poll") {
      if (options.length < 2) {
        warnings.push(`Block ${bIdx + 1}: Skipped poll (needs at least 2 options).`);
        return;
      }
      items.push({
        id,
        type: "poll",
        prompt: head.slice(0, 220),
        image_url: "",
        options: options.slice(0, 6),
        time_limit: clampTimeLimit(timeLimitVal, 25),
        points_base: 0
      });
      return;
    }

    // True / False detection
    const isTfExplicit = explicitType === "true_false" || /^true\s+or\s+false\s*[:\-]/i.test(head);
    const isTfAnswerOnly = options.length === 0 && /^(true|false|t|f)$/i.test(answerLineVal);
    const isTfTwoOpts =
      options.length === 2 &&
      options.every((o) => /^(true|false)$/i.test(o)) &&
      explicitType !== "quiz";
    if (isTfExplicit || isTfAnswerOnly || isTfTwoOpts) {
      const cleanPrompt = head.replace(/^true\s+or\s+false\s*[:\-]\s*/i, "").trim() || head;
      let isFalse = /^(false|f|2|b)$/i.test(answerLineVal);
      if (!answerLineVal && starIndices.length > 0) {
        const starredText = options[starIndices[0]] || "";
        isFalse = /^false$/i.test(starredText);
      }
      items.push({
        id,
        type: "true_false",
        prompt: cleanPrompt.slice(0, 220),
        image_url: "",
        options: ["True", "False"],
        correct_index: isFalse ? 1 : 0,
        time_limit: clampTimeLimit(timeLimitVal, 20),
        points_base: 1000
      });
      return;
    }

    // Short / Type Answer detection
    if (explicitType === "type_answer" || (options.length === 0 && answerLineVal)) {
      const acceptable = String(answerLineVal || bodyLines[0] || "")
        .split(/[|;]+/)
        .map((a) => a.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 6);
      if (acceptable.length === 0) {
        warnings.push(`Block ${bIdx + 1}: Skipped short answer (missing Answer: ...).`);
        return;
      }
      items.push({
        id,
        type: "type_answer",
        prompt: head.slice(0, 220),
        image_url: "",
        acceptable_answers: acceptable,
        time_limit: clampTimeLimit(timeLimitVal, 25),
        points_base: 1000
      });
      return;
    }

    // Multiple-Choice Quiz
    if (options.length >= 2) {
      const correctIndices = resolveQuizCorrectIndices(answerLineVal, options, starIndices);
      items.push({
        id,
        type: "quiz",
        prompt: head.slice(0, 220),
        image_url: "",
        options: options.slice(0, 6),
        correct_indices: correctIndices,
        multi_select: correctIndices.length > 1,
        time_limit: clampTimeLimit(timeLimitVal, 20),
        points_base: 1000
      });
      return;
    }

    warnings.push(`Block ${bIdx + 1}: Skipped ("${head.slice(0, 40)}..." needs choices or Answer: line).`);
  });

  return { items, warnings };
}

export function parseBulkQuestionsInput(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return { items: [], warnings: [], format: "empty" };

  const nonEmptyLines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const tabLines = nonEmptyLines.filter((l) => l.includes("\t"));
  if (tabLines.length >= Math.ceil(nonEmptyLines.length * 0.6)) {
    const res = parseSpreadsheetRowsToItems(parseDelimitedGrid(trimmed, "\t"));
    return { ...res, format: "tsv" };
  }

  // Detect CSV: header starts with Type/Question, or majority of lines have >= 2 commas and no A)/B) block markers
  const looksLikeBlock = nonEmptyLines.some((l) => /^(?:[A-Da-d][).]\s|Answer\s*:|Ans\s*:)/i.test(l.trim()));
  const commaRichLines = nonEmptyLines.filter((l) => (l.match(/,/g) || []).length >= 2);
  if (!looksLikeBlock && commaRichLines.length >= Math.ceil(nonEmptyLines.length * 0.6)) {
    const res = parseSpreadsheetRowsToItems(parseDelimitedGrid(trimmed, ","));
    return { ...res, format: "csv" };
  }

  const res = parsePlainTextBlocksToItems(trimmed);
  return { ...res, format: "blocks" };
}

function escapeDeckCsvCell(val) {
  let s = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    // Allow plain negative numbers in numeric slider fields while neutralizing spreadsheet formulas
    if (!/^-\d+(?:\.\d+)?$/.test(s)) s = `'${s}`;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildDeckCsv(deck) {
  const items = Array.isArray(deck?.items) ? deck.items : [];
  const maxOpts = items.reduce((acc, it) => {
    if ((it?.type === "quiz" || it?.type === "poll") && Array.isArray(it.options)) {
      return Math.max(acc, Math.min(6, it.options.length));
    }
    return acc;
  }, 4);
  const use6Cols = maxOpts > 4;
  const header = use6Cols
    ? ["Type", "Question", "Option A", "Option B", "Option C", "Option D", "Option E", "Option F", "Correct Answer", "Time Limit"]
    : ["Type", "Question", "Option A", "Option B", "Option C", "Option D", "Correct Answer", "Time Limit"];

  const letters = "ABCDEF";
  const padOpts = (arr) => {
    const count = use6Cols ? 6 : 4;
    const out = [];
    for (let i = 0; i < count; i += 1) {
      out.push(arr[i] !== undefined ? String(arr[i]) : "");
    }
    return out;
  };

  const rows = [header];
  items.forEach((it) => {
    if (!it || typeof it !== "object") return;
    const type = String(it.type || "quiz");
    const prompt = String(type === "slide" ? it.title || it.prompt || "" : it.prompt || "");
    const timeStr = String(type === "slide" ? 0 : Number(it.time_limit) || 20);

    if (type === "quiz") {
      const opts = Array.isArray(it.options) ? it.options : [];
      const corr = Array.isArray(it.correct_indices) ? it.correct_indices : [0];
      const corrStr = corr.map((idx) => letters[idx] || String(idx + 1)).join(",");
      rows.push(["quiz", prompt, ...padOpts(opts), corrStr, timeStr]);
    } else if (type === "true_false") {
      const ans = Number(it.correct_index) === 1 ? "False" : "True";
      rows.push(["true_false", prompt, ...padOpts(["True", "False"]), ans, timeStr]);
    } else if (type === "type_answer") {
      const acc = Array.isArray(it.acceptable_answers) ? it.acceptable_answers.filter(Boolean) : [];
      rows.push(["type_answer", prompt, ...padOpts([]), acc.join("|"), timeStr]);
    } else if (type === "puzzle") {
      const tiles = Array.isArray(it.items) ? it.items : [];
      rows.push(["puzzle", prompt, ...padOpts(tiles), "", timeStr]);
    } else if (type === "slider") {
      rows.push([
        "slider",
        prompt,
        ...padOpts([
          it.target_value ?? 50,
          it.margin ?? 5,
          it.min ?? 0,
          it.max ?? 100
        ]),
        String(it.unit || ""),
        timeStr
      ]);
    } else if (type === "poll") {
      const opts = Array.isArray(it.options) ? it.options : [];
      rows.push(["poll", prompt, ...padOpts(opts), "", timeStr]);
    } else if (type === "word_cloud" || type === "brainstorm" || type === "open_ended") {
      rows.push([type, prompt, ...padOpts([]), "", timeStr]);
    } else if (type === "slide") {
      rows.push(["slide", prompt, ...padOpts([it.body_text || ""]), "", "0"]);
    } else if (type === "pin_answer") {
      const t = it.target || { x: 0.5, y: 0.5, radius: 0.14 };
      rows.push(["pin_answer", prompt, ...padOpts([it.image_url || ""]), `${t.x},${t.y},${t.radius}`, timeStr]);
    } else if (type === "drop_pin") {
      rows.push(["drop_pin", prompt, ...padOpts([it.image_url || ""]), "", timeStr]);
    } else if (type === "scale_nps") {
      rows.push([
        "scale_nps",
        prompt,
        ...padOpts([it.low_label || "Low", it.high_label || "High", it.min ?? 1, it.max ?? 5]),
        String(it.scale_type || "1_5"),
        timeStr
      ]);
    }
  });

  return "\uFEFF" + rows.map((r) => r.map(escapeDeckCsvCell).join(",")).join("\r\n");
}

export function downloadDeckCsv(deck) {
  const csv = buildDeckCsv(deck);
  const rawName = String(deck?.title || "live-deck")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const filename = `${rawName || "live-deck"}.csv`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function buildBulkImportCsvTemplate() {
  const rows = [
    ["Type", "Question", "Option A", "Option B", "Option C", "Option D", "Correct Answer", "Time Limit"],
    ["quiz", "Choose the correct past tense of 'go':", "go", "went", "gone", "going", "B", "20"],
    ["quiz", "Which TWO words are reflexive pronouns?", "myself", "quickly", "ourselves", "museum", "A,C", "25"],
    ["true_false", "We use 'an' before words starting with a vowel sound.", "True", "False", "", "", "True", "20"],
    ["type_answer", "Type the plural form of 'child':", "", "", "", "", "children|kids", "25"],
    ["puzzle", "Arrange the words into a correct sentence:", "Yesterday", "we visited", "the Space Museum", "in Tsim Sha Tsui.", "", "30"],
    ["poll", "Which English activity do you enjoy most?", "Reading Stories", "Role-Play", "Arcade Quests", "Writing Comics", "", "25"],
    ["slide", "Grammar Tip: Past Continuous", "Use was/were + verb-ing for an action in progress in the past.", "", "", "", "", "0"]
  ];
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

function buildBulkImportSamplePaste() {
  return [
    "1. Choose the correct past tense of 'buy':",
    "A) buyed",
    "B) *bought",
    "C) buying",
    "D) buys",
    "",
    "2. Which TWO words are countable nouns?",
    "A) apple",
    "B) water",
    "C) sandwich",
    "D) homework",
    "Answer: A, C",
    "",
    "3. True or False: 'Themselves' is the reflexive pronoun for 'they'.",
    "Answer: True",
    "",
    "4. [Type] Type the comparative form of 'good':",
    "Answer: better",
    "",
    "5. [Puzzle] Arrange the words into a correct question:",
    "What were | you doing | at eight o'clock | last night?"
  ].join("\n");
}

export function createLiveBuilderController({
  container,
  getThemeId = null,
  onThemePreview = null,
  onSaved,
  onCancel,
  onNotify
}) {
  let state = {
    id: null,
    title: "",
    grade_tag: "P3-P4",
    items: [createDefaultItem("quiz", 1)],
    activeIndex: 0,
    saving: false
  };
  let imageSearchAborter = null;
  let pinboardPreviewAborter = null;
  let itemPreviewDebounceTimer = null;
  let editorPaneRef = null;

  function activeThemeId() {
    if (typeof getThemeId === "function") {
      return getThemeId() || LiveVisualTokens.getActiveThemeId();
    }
    return LiveVisualTokens.getActiveThemeId();
  }

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  function openImageSearchModal(onPicked) {
    const backdrop = document.createElement("div");
    backdrop.className = "live-modal-backdrop";

    const card = document.createElement("div");
    card.className = "live-panel";
    card.style.width = "min(740px, 96vw)";
    card.style.maxHeight = "86vh";
    card.style.overflowY = "auto";

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
        <strong style="font-family:var(--live-font-display); font-size:16px;">KID-SAFE CLASSROOM IMAGE SEARCH</strong>
        <button type="button" class="live-btn" data-close-img="1">Close</button>
      </div>
      <form data-img-form="1" style="display:flex; gap:8px; margin-bottom:12px;">
        <input type="text" class="live-input" name="q" placeholder="Search topic (e.g. Hong Kong tram, rainforest, volcano, map)..." required />
        <button type="submit" class="live-btn live-btn-primary">Search</button>
      </form>
      <div data-img-status="1" style="font-size:13px; color:var(--live-muted); margin-bottom:10px;">Search safe educational photos &amp; illustrations.</div>
      <div data-img-grid="1" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:10px;"></div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    const close = () => {
      if (imageSearchAborter) {
        imageSearchAborter.abort();
        imageSearchAborter = null;
      }
      backdrop.remove();
    };
    card.querySelector("[data-close-img]")?.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const form = card.querySelector("[data-img-form]");
    const statusEl = card.querySelector("[data-img-status]");
    const gridEl = card.querySelector("[data-img-grid]");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = form.elements.q.value.trim();
      if (!q) return;
      if (imageSearchAborter) imageSearchAborter.abort();
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      imageSearchAborter = controller;
      statusEl.textContent = "Searching safe classroom images...";
      gridEl.innerHTML = "";
      try {
        const res = await fetch(`/api/padlet/image-search?q=${encodeURIComponent(q)}`, {
          credentials: "same-origin",
          signal: controller ? controller.signal : undefined
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          statusEl.textContent = data.error || "Image search blocked or unavailable.";
          return;
        }
        const results = Array.isArray(data.results) ? data.results : [];
        if (results.length === 0) {
          statusEl.textContent = "No matching classroom images found. Try a simpler English noun.";
          return;
        }
        statusEl.textContent = `Tap an image below to attach (${results.length} found):`;
        results.forEach((r) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "live-btn";
          btn.style.flexDirection = "column";
          btn.style.padding = "6px";
          btn.style.height = "auto";
          const img = document.createElement("img");
          img.src = r.thumbUrl || r.imageUrl;
          img.alt = r.title || "Image";
          img.style.width = "100%";
          img.style.height = "105px";
          img.style.objectFit = "cover";
          img.style.borderRadius = "6px";
          const cap = document.createElement("span");
          cap.style.fontSize = "11px";
          cap.style.maxWidth = "100%";
          cap.style.overflow = "hidden";
          cap.style.textOverflow = "ellipsis";
          cap.style.whiteSpace = "nowrap";
          cap.textContent = r.title || "Select";
          btn.append(img, cap);
          btn.addEventListener("click", () => {
            onPicked(r.imageUrl || r.thumbUrl);
            close();
          });
          gridEl.appendChild(btn);
        });
      } catch (err) {
        if (err && err.name === "AbortError") return;
        statusEl.textContent = "Network error while searching images.";
      }
    });
  }

  function openQuickBulkImportModal() {
    const backdrop = document.createElement("div");
    backdrop.className = "live-modal-backdrop";

    const card = document.createElement("div");
    card.className = "live-panel";
    card.style.width = "min(840px, 96vw)";
    card.style.maxHeight = "88vh";
    card.style.overflowY = "auto";
    card.style.display = "flex";
    card.style.flexDirection = "column";
    card.style.gap = "10px";

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <strong style="font-family:var(--live-font-display); font-size:16px;">QUICK BULK IMPORT QUESTIONS (CSV / EXCEL / TEXT)</strong>
        <button type="button" class="live-btn" data-close-bulk="1">Close</button>
      </div>
      <div style="font-size:12.5px; color:var(--live-muted); line-height:1.45;">
        Upload a <strong>.csv</strong> spreadsheet (SLSJ Template or Kahoot table), paste rows directly from <strong>Excel / Google Sheets</strong>, or paste plain-text questions from <strong>Word / AI</strong> (mark correct choice with <code>*</code> or add <code>Answer: B</code>; use <code>[Type]</code> or <code>[Puzzle]</code> tags for other formats).
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        <button type="button" class="live-btn live-btn-gold" data-dl-template="1">Download CSV Template</button>
        <label class="live-btn live-btn-primary" style="cursor:pointer; display:inline-flex; align-items:center;">
          Upload .CSV / .TXT File
          <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" data-bulk-file="1" style="display:none;" />
        </label>
        <button type="button" class="live-btn" data-load-sample-paste="1">Insert Sample Questions</button>
        <button type="button" class="live-btn" data-clear-bulk="1">Clear</button>
      </div>
      <textarea class="live-input" data-bulk-textarea="1" rows="10" style="font-family:monospace; font-size:12.5px; line-height:1.4; resize:vertical;" placeholder="Paste Excel/Google Sheets rows, CSV lines, or numbered Q&amp;A blocks here..."></textarea>
      <div data-bulk-preview="1" style="padding:10px 12px; border-radius:10px; background:rgba(8,15,36,0.9); border:1px solid rgba(56,189,248,0.35); max-height:190px; overflow-y:auto; font-size:12.5px;">
        Paste or upload questions above to preview parsed items.
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap;">
        <button type="button" class="live-btn live-btn-primary" data-bulk-append="1" disabled>Append to Deck (0)</button>
        <button type="button" class="live-btn live-btn-success" data-bulk-replace="1" disabled>Replace Deck Items (0)</button>
      </div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    card.querySelector("[data-close-bulk]")?.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const ta = card.querySelector("[data-bulk-textarea]");
    const previewEl = card.querySelector("[data-bulk-preview]");
    const appendBtn = card.querySelector("[data-bulk-append]");
    const replaceBtn = card.querySelector("[data-bulk-replace]");
    const fileInp = card.querySelector("[data-bulk-file]");

    let parsedItems = [];

    function describeParsedItem(it, idx) {
      if (it.type === "quiz") {
        const letters = (it.correct_indices || [0]).map((i) => String.fromCharCode(65 + i)).join(",");
        return `#${idx + 1} [QUIZ] ${it.prompt} (${it.options.length} opts, Correct: ${letters})`;
      }
      if (it.type === "true_false") {
        return `#${idx + 1} [TRUE/FALSE] ${it.prompt} (Correct: ${it.correct_index === 1 ? "False" : "True"})`;
      }
      if (it.type === "type_answer") {
        return `#${idx + 1} [TYPE ANSWER] ${it.prompt} (Accepts: ${it.acceptable_answers.join(" | ")})`;
      }
      if (it.type === "puzzle") {
        return `#${idx + 1} [PUZZLE] ${it.prompt} (${it.items.join(" -> ")})`;
      }
      return `#${idx + 1} [${it.type.toUpperCase()}] ${it.prompt}`;
    }

    function updatePreview() {
      const res = parseBulkQuestionsInput(ta.value);
      parsedItems = res.items.slice(0, 60);
      const count = parsedItems.length;
      appendBtn.disabled = count === 0;
      replaceBtn.disabled = count === 0;
      appendBtn.textContent = `Append to Deck (+${count})`;
      replaceBtn.textContent = `Replace Deck Items (${count})`;

      if (!ta.value.trim()) {
        previewEl.innerHTML = "<span style='color:var(--live-muted);'>Paste or upload questions above to preview parsed items.</span>";
        return;
      }

      const scoredCount = parsedItems.filter((it) =>
        ["quiz", "true_false", "type_answer", "puzzle", "slider", "pin_answer"].includes(it.type)
      ).length;
      const fmtLabel = res.format === "tsv" ? "Spreadsheet (TSV)" : res.format === "csv" ? "CSV Table" : "Text Blocks";

      let html = `<div style="font-weight:900; color:#38bdf8; margin-bottom:6px;">
        Detected ${fmtLabel}: ${count} valid item(s) ready (${scoredCount} scored for LIVE &amp; Multiplayer)${res.items.length > 60 ? " — capped at 60 max per deck" : ""}
      </div>`;

      if (res.warnings.length > 0) {
        html += `<div style="color:#fca5a5; margin-bottom:6px;">${res.warnings.map(escapeHtml).join("<br/>")}</div>`;
      }

      html += parsedItems
        .map((it, idx) => `<div style="padding:3px 0; border-bottom:1px solid rgba(148,163,184,0.14);">${escapeHtml(describeParsedItem(it, idx))}</div>`)
        .join("");

      previewEl.innerHTML = html;
    }

    ta.addEventListener("input", updatePreview);

    card.querySelector("[data-dl-template]")?.addEventListener("click", () => {
      const csv = buildBulkImportCsvTemplate();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "slsj-live-deck-template.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    fileInp?.addEventListener("change", async () => {
      const file = fileInp.files?.[0];
      if (!file) return;
      try {
        const txt = await file.text();
        ta.value = txt;
        if (!state.title) {
          const baseName = file.name.replace(/\.(csv|tsv|txt)$/i, "").replace(/[_-]+/g, " ").trim();
          if (baseName) state.title = baseName.slice(0, 110);
        }
        updatePreview();
      } catch {
        notify("Could not read the selected file.");
      }
    });

    card.querySelector("[data-load-sample-paste]")?.addEventListener("click", () => {
      ta.value = buildBulkImportSamplePaste();
      updatePreview();
    });

    card.querySelector("[data-clear-bulk]")?.addEventListener("click", () => {
      ta.value = "";
      if (fileInp) fileInp.value = "";
      updatePreview();
    });

    function commitImport(mode) {
      if (!parsedItems.length) return;
      if (mode === "replace") {
        state.items = parsedItems.slice(0, 60);
        state.activeIndex = 0;
      } else {
        const remaining = Math.max(0, 60 - state.items.length);
        if (remaining === 0) {
          notify("Deck already has the maximum 60 items.");
          return;
        }
        const startAt = state.items.length;
        state.items = state.items.concat(parsedItems.slice(0, remaining));
        state.activeIndex = startAt;
      }
      render();
      notify(`Imported ${parsedItems.length} item(s) into the deck! Review and click 'Save Deck'.`);
      close();
    }

    appendBtn?.addEventListener("click", () => commitImport("append"));
    replaceBtn?.addEventListener("click", () => commitImport("replace"));
  }

  function openPinboardConverterModal() {
    const backdrop = document.createElement("div");
    backdrop.className = "live-modal-backdrop";

    const card = document.createElement("div");
    card.className = "live-panel";
    card.style.width = "min(660px, 96vw)";
    card.style.maxHeight = "85vh";
    card.style.overflowY = "auto";
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
        <strong style="font-family:var(--live-font-display); font-size:16px;">CONVERT CLASS PINBOARD TO LIVE DECK</strong>
        <button type="button" class="live-btn" data-close-pb="1">Close</button>
      </div>
      <p style="font-size:13px; color:var(--live-muted); margin-top:0;">
        Pick any Class Pinboard below to convert its approved student posts into an interactive Live review &amp; discussion deck in one click.
      </p>
      <div data-pb-list="1" style="display:flex; flex-direction:column; gap:8px;">Loading Class Pinboards...</div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    card.querySelector("[data-close-pb]")?.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const listEl = card.querySelector("[data-pb-list]");

    (async () => {
      try {
        const res = await fetch("/api/padlet/boards?class=ALL", { credentials: "same-origin" });
        const data = await res.json();
        const boards = Array.isArray(data?.boards) ? data.boards : [];
        if (!boards.length) {
          listEl.textContent = "No Class Pinboards found yet.";
          return;
        }
        listEl.innerHTML = "";
        boards.forEach((b) => {
          const row = document.createElement("div");
          row.style.display = "flex";
          row.style.justifyContent = "space-between";
          row.style.alignItems = "center";
          row.style.gap = "10px";
          row.style.padding = "10px 12px";
          row.style.borderRadius = "9px";
          row.style.background = "rgba(15,23,42,0.9)";
          row.style.border = "1.5px solid rgba(56,189,248,0.4)";

          const info = document.createElement("div");
          info.innerHTML = `<div style="font-weight:900;">[${escapeHtml(b.class_name)}] ${escapeHtml(b.title)}</div>
            <div style="font-size:12px; color:var(--live-muted);">${Number(b.approved_count) || 0} approved notes</div>`;

          const convBtn = document.createElement("button");
          convBtn.type = "button";
          convBtn.className = "live-btn live-btn-gold";
          convBtn.textContent = "Convert to Deck";
          convBtn.addEventListener("click", async () => {
            if (pinboardPreviewAborter) pinboardPreviewAborter.abort();
            const controller = typeof AbortController === "function" ? new AbortController() : null;
            pinboardPreviewAborter = controller;
            convBtn.disabled = true;
            convBtn.textContent = "Converting...";
            try {
              const bRes = await fetch(`/api/padlet/board?boardId=${encodeURIComponent(b.id)}&sync=1`, {
                credentials: "same-origin",
                signal: controller ? controller.signal : undefined
              });
              const bData = await bRes.json();
              const approved = (bData?.posts || []).filter((p) => p.status === "approved" && p.body_text);
              const generated = convertPinboardToItems(b, approved);
              state.title = `${b.class_name} Pinboard Live: ${b.title}`.slice(0, 110);
              state.grade_tag = b.class_name || "P3-P4";
              state.items = generated;
              state.activeIndex = 0;
              render();
              notify(`Converted ${approved.length} approved Pinboard posts into ${generated.length} Live items!`);
              close();
            } catch (err) {
              if (err && err.name === "AbortError") return;
              convBtn.disabled = false;
              convBtn.textContent = "Convert to Deck";
              notify("Could not load Pinboard posts.");
            }
          });

          row.append(info, convBtn);
          listEl.appendChild(row);
        });
      } catch {
        listEl.textContent = "Failed to fetch Class Pinboards.";
      }
    })();
  }

  function convertPinboardToItems(board, approvedPosts) {
    const items = [];
    items.push({
      id: `pb_intro_${Date.now()}`,
      type: "slide",
      title: `${board.class_name}: ${board.title}`.slice(0, 130),
      prompt: `${board.class_name}: ${board.title}`.slice(0, 130),
      body_text: (board.prompt_text || "Let's review and celebrate our Class Pinboard ideas together!").slice(0, 600),
      image_url: approvedPosts.find((p) => p.image_url)?.image_url || "",
      video_url: "",
      time_limit: 0,
      points_base: 0
    });

    const topPosts = approvedPosts.slice(0, 8);
    // Add showcase slides / quizzes from student posts
    const distinctAuthors = [...new Set(topPosts.map((p) => p.author_display_name).filter(Boolean))];
    topPosts.slice(0, 4).forEach((p, idx) => {
      const snippet = String(p.body_text || "").slice(0, 160);
      if (distinctAuthors.length >= 3) {
        const distractors = distinctAuthors.filter((a) => a !== p.author_display_name).slice(0, 3);
        const opts = [p.author_display_name, ...distractors];
        // Deterministic rotate so correct answer isn't always option 0
        const shift = idx % opts.length;
        const rotated = opts.slice(shift).concat(opts.slice(0, shift));
        const correctIdx = rotated.indexOf(p.author_display_name);
        items.push({
          id: `pb_quiz_${idx}`,
          type: "quiz",
          prompt: `Who wrote: "${snippet}"?`.slice(0, 210),
          image_url: p.image_url || "",
          options: rotated,
          correct_indices: [Math.max(0, correctIdx)],
          multi_select: false,
          time_limit: 20,
          points_base: 1000
        });
      } else {
        items.push({
          id: `pb_slide_${idx}`,
          type: "slide",
          title: `Note by ${p.author_display_name || "Classmate"}`,
          prompt: `Note by ${p.author_display_name || "Classmate"}`,
          body_text: snippet,
          image_url: p.image_url || "",
          video_url: "",
          time_limit: 0,
          points_base: 0
        });
      }
    });

    if (topPosts.length >= 2) {
      items.push({
        id: `pb_poll_${Date.now()}`,
        type: "poll",
        prompt: "Which classmate note used the most vivid English details?",
        image_url: "",
        options: topPosts.slice(0, 4).map((p) => `${p.author_display_name}: ${String(p.body_text).slice(0, 42)}`),
        time_limit: 25,
        points_base: 0
      });
    }

    items.push({
      id: `pb_wc_${Date.now()}`,
      type: "word_cloud",
      prompt: `Type ONE key vocabulary word from "${board.title}"!`.slice(0, 200),
      image_url: "",
      time_limit: 30,
      points_base: 0
    });

    items.push({
      id: `pb_brain_${Date.now()}`,
      type: "brainstorm",
      prompt: "Write one new follow-up sentence inspired by your classmates' Pinboard notes:",
      image_url: "",
      time_limit: 45,
      points_base: 0
    });

    return items;
  }

  function renderItemEditor(item, hostEl) {
    hostEl.innerHTML = "";

    // Type + Time + Points row (compact Timer input, zero overlap)
    const isScored = ["quiz", "true_false", "type_answer", "puzzle", "slider", "pin_answer"].includes(item.type);
    const hasTimer = item.type !== "slide";
    const topGrid = document.createElement("div");
    topGrid.className = `live-item-settings-row${!hasTimer ? " no-timer" : !isScored ? " no-points" : ""}`;

    const typeWrap = document.createElement("div");
    typeWrap.innerHTML = `<label class="live-field-label">Item Format (13 Types)</label>`;
    const typeSel = document.createElement("select");
    typeSel.className = "live-select";
    ITEM_TYPE_CATALOG.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = `${cat.label}`;
      if (cat.id === item.type) opt.selected = true;
      typeSel.appendChild(opt);
    });
    typeSel.addEventListener("change", () => {
      const fresh = createDefaultItem(typeSel.value, state.activeIndex + 1);
      if (item.prompt) fresh.prompt = item.prompt;
      if (item.image_url) fresh.image_url = item.image_url;
      state.items[state.activeIndex] = fresh;
      render();
    });
    typeWrap.appendChild(typeSel);
    topGrid.appendChild(typeWrap);

    if (item.type !== "slide") {
      const timeWrap = document.createElement("div");
      timeWrap.innerHTML = `<label class="live-field-label">Timer (Seconds)</label>`;
      const timeInp = document.createElement("input");
      timeInp.type = "number";
      timeInp.min = "5";
      timeInp.max = "180";
      timeInp.className = "live-input";
      timeInp.value = String(item.time_limit || 20);
      timeInp.addEventListener("input", () => {
        item.time_limit = Math.max(5, Math.min(180, Number(timeInp.value) || 20));
      });
      timeWrap.appendChild(timeInp);
      topGrid.appendChild(timeWrap);
    }

    if (["quiz", "true_false", "type_answer", "puzzle", "slider", "pin_answer"].includes(item.type)) {
      const ptsWrap = document.createElement("div");
      ptsWrap.innerHTML = `<label class="live-field-label">Points Mode</label>`;
      const ptsSel = document.createElement("select");
      ptsSel.className = "live-select";
      [
        [1000, "Standard (1000 pts)"],
        [2000, "Double Points (2000 pts)"],
        [500, "Warm-Up (500 pts)"]
      ].forEach(([val, lbl]) => {
        const opt = document.createElement("option");
        opt.value = String(val);
        opt.textContent = lbl;
        if (Number(item.points_base || 1000) === val) opt.selected = true;
        ptsSel.appendChild(opt);
      });
      ptsSel.addEventListener("change", () => {
        item.points_base = Number(ptsSel.value) || 1000;
      });
      ptsWrap.appendChild(ptsSel);
      topGrid.appendChild(ptsWrap);
    }

    hostEl.appendChild(topGrid);

    // Prompt / Slide Title
    const promptWrap = document.createElement("div");
    promptWrap.style.marginBottom = "12px";
    promptWrap.innerHTML = `<label class="live-field-label">${
      item.type === "slide" ? "Slide Headline" : "Question / Prompt Text"
    }</label>`;
    const promptInp = document.createElement("input");
    promptInp.type = "text";
    promptInp.maxLength = 220;
    promptInp.className = "live-input";
    promptInp.value = item.type === "slide" ? item.title || item.prompt || "" : item.prompt || "";
    promptInp.addEventListener("input", () => {
      item.prompt = promptInp.value;
      if (item.type === "slide") item.title = promptInp.value;
      const sideBtn = container.querySelector(`[data-item-nav="${state.activeIndex}"]`);
      if (sideBtn) sideBtn.textContent = `${state.activeIndex + 1}. [${item.type}] ${(item.prompt || "").slice(0, 22)}`;
    });
    promptWrap.appendChild(promptInp);
    hostEl.appendChild(promptWrap);

    // Image attachment bar (supported on ALL 13 types, highlighted for pin_answer / drop_pin)
    const imgWrap = document.createElement("div");
    imgWrap.style.marginBottom = "14px";
    imgWrap.innerHTML = `<label class="live-field-label">Attached Image URL ${
      item.type === "pin_answer" || item.type === "drop_pin" ? "(Required for Pin Canvas)" : "(Optional)"
    }</label>`;
    const imgRow = document.createElement("div");
    imgRow.style.display = "flex";
    imgRow.style.gap = "8px";
    imgRow.style.flexWrap = "wrap";

    const imgInp = document.createElement("input");
    imgInp.type = "url";
    imgInp.placeholder = "https://... or click Kid-Safe Image Search";
    imgInp.className = "live-input";
    imgInp.style.flex = "1 1 220px";
    imgInp.style.width = "auto";
    imgInp.value = item.image_url || "";
    imgInp.addEventListener("change", () => {
      item.image_url = imgInp.value.trim();
      render();
    });

    const searchImgBtn = document.createElement("button");
    searchImgBtn.type = "button";
    searchImgBtn.className = "live-btn live-btn-primary";
    searchImgBtn.textContent = "Kid-Safe Image Search";
    searchImgBtn.addEventListener("click", () => {
      openImageSearchModal((pickedUrl) => {
        item.image_url = pickedUrl;
        render();
      });
    });

    imgRow.append(imgInp, searchImgBtn);
    if (item.image_url) {
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "live-btn live-btn-danger";
      clearBtn.textContent = "Clear Image";
      clearBtn.addEventListener("click", () => {
        item.image_url = "";
        render();
      });
      imgRow.appendChild(clearBtn);
    }
    imgWrap.appendChild(imgRow);
    hostEl.appendChild(imgWrap);

    // Format-specific controls
    const specBox = document.createElement("div");
    specBox.style.padding = "12px";
    specBox.style.borderRadius = "10px";
    specBox.style.background = "rgba(6, 11, 26, 0.72)";
    specBox.style.border = "1.5px solid rgba(56, 189, 248, 0.3)";

    if (item.type === "quiz") {
      if (!Array.isArray(item.options)) item.options = ["Option 1", "Option 2"];
      if (!Array.isArray(item.correct_indices)) item.correct_indices = [0];

      const modeRow = document.createElement("label");
      modeRow.style.display = "inline-flex";
      modeRow.style.alignItems = "center";
      modeRow.style.gap = "8px";
      modeRow.style.fontWeight = "800";
      modeRow.style.fontSize = "13px";
      modeRow.style.marginBottom = "10px";
      const modeCb = document.createElement("input");
      modeCb.type = "checkbox";
      modeCb.checked = Boolean(item.multi_select);
      modeCb.addEventListener("change", () => {
        item.multi_select = modeCb.checked;
      });
      modeRow.append(modeCb, document.createTextNode("Require Multi-Select + Submit on iPads (when multiple answers are correct)"));
      specBox.appendChild(modeRow);

      item.options.forEach((optVal, optIdx) => {
        const curTheme = activeThemeId();
        const tok = LiveVisualTokens.getChoiceStyle(curTheme, "quiz", optIdx);
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "8px";
        row.style.marginBottom = "8px";

        const badge = document.createElement("span");
        badge.style.display = "inline-flex";
        badge.style.alignItems = "center";
        badge.style.justifyContent = "center";
        badge.style.gap = "4px";
        badge.style.padding = "4px 8px";
        badge.style.borderRadius = "8px";
        badge.style.background = `linear-gradient(180deg, ${tok.bgTop} 0%, ${tok.bgBottom} 100%)`;
        badge.style.border = `1.5px solid ${tok.border}`;
        badge.style.borderBottom = `3px solid ${tok.lip}`;
        badge.style.fontFamily = "var(--live-font-num)";
        badge.style.fontVariantNumeric = "tabular-nums";
        badge.style.fontSize = "12px";
        badge.style.fontWeight = "900";
        badge.style.color = tok.text || "#ffffff";
        badge.style.flexShrink = "0";
        badge.append(LiveVisualTokens.createChoiceEmblemCanvas(curTheme, "quiz", optIdx, 18), document.createTextNode(tok.letter));

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = item.correct_indices.includes(optIdx);
        cb.title = "Mark as Correct";
        cb.addEventListener("change", () => {
          const set = new Set(item.correct_indices);
          if (cb.checked) set.add(optIdx);
          else if (set.size > 1) set.delete(optIdx);
          else cb.checked = true;
          item.correct_indices = [...set].sort((a, b) => a - b);
          if (item.correct_indices.length > 1) item.multi_select = true;
          render();
        });

        const inp = document.createElement("input");
        inp.type = "text";
        inp.maxLength = 90;
        inp.className = "live-input";
        inp.value = optVal;
        inp.addEventListener("input", () => {
          item.options[optIdx] = inp.value;
        });

        row.append(badge, cb, inp);
        if (item.options.length > 2) {
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "live-btn live-btn-danger";
          rm.textContent = "X";
          rm.addEventListener("click", () => {
            item.options.splice(optIdx, 1);
            item.correct_indices = item.correct_indices
              .filter((i) => i !== optIdx)
              .map((i) => (i > optIdx ? i - 1 : i));
            if (item.correct_indices.length === 0) item.correct_indices = [0];
            render();
          });
          row.appendChild(rm);
        }
        specBox.appendChild(row);
      });

      if (item.options.length < 6) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "live-btn";
        addBtn.textContent = "+ Add Option (up to 6)";
        addBtn.addEventListener("click", () => {
          item.options.push(`Option ${item.options.length + 1}`);
          render();
        });
        specBox.appendChild(addBtn);
      }
    } else if (item.type === "true_false") {
      specBox.innerHTML = `<label class="live-field-label">Correct Answer (Matches Projector &amp; iPad Pads)</label>`;
      const row = document.createElement("div");
      row.style.display = "grid";
      row.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
      row.style.gap = "10px";
      [0, 1].forEach((idx) => {
        const curTheme = activeThemeId();
        const tok = LiveVisualTokens.getChoiceStyle(curTheme, "true_false", idx);
        const b = document.createElement("button");
        b.type = "button";
        const selected = Number(item.correct_index) === idx;
        b.className = `live-choice-btn ${selected ? "is-selected" : "is-dimmed"}`;
        b.style.minHeight = "60px";
        b.style.justifyContent = "center";
        LiveVisualTokens.applyChoiceButtonStyle(b, tok);
        b.append(
          LiveVisualTokens.createChoiceEmblemCanvas(curTheme, "true_false", idx, 26),
          document.createTextNode(tok.label)
        );
        b.addEventListener("click", () => {
          item.correct_index = idx;
          render();
        });
        row.appendChild(b);
      });
      specBox.appendChild(row);
    } else if (item.type === "type_answer") {
      if (!Array.isArray(item.acceptable_answers)) item.acceptable_answers = ["answer"];
      specBox.innerHTML = `<label class="live-field-label">1 to 4 Acceptable Answers (Case-Insensitive, <= 20 chars each)</label>`;
      item.acceptable_answers.forEach((ans, idx) => {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.gap = "8px";
        row.style.marginBottom = "8px";
        const inp = document.createElement("input");
        inp.type = "text";
        inp.maxLength = 20;
        inp.className = "live-input";
        inp.value = ans;
        inp.addEventListener("input", () => {
          item.acceptable_answers[idx] = inp.value;
        });
        row.appendChild(inp);
        if (item.acceptable_answers.length > 1) {
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "live-btn live-btn-danger";
          rm.textContent = "X";
          rm.addEventListener("click", () => {
            item.acceptable_answers.splice(idx, 1);
            render();
          });
          row.appendChild(rm);
        }
        specBox.appendChild(row);
      });
      if (item.acceptable_answers.length < 4) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "live-btn";
        addBtn.textContent = "+ Add Acceptable Variant (up to 4)";
        addBtn.addEventListener("click", () => {
          item.acceptable_answers.push("");
          render();
        });
        specBox.appendChild(addBtn);
      }
    } else if (item.type === "puzzle") {
      if (!Array.isArray(item.items)) item.items = ["Step 1", "Step 2", "Step 3"];
      specBox.innerHTML = `<label class="live-field-label">Enter 3 to 4 Tiles in Their CORRECT Order (iPads receive them shuffled)</label>`;
      item.items.forEach((tile, idx) => {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "8px";
        row.style.marginBottom = "8px";
        const num = LiveVisualTokens.createPuzzleBadgeElement(idx, activeThemeId());
        const inp = document.createElement("input");
        inp.type = "text";
        inp.maxLength = 80;
        inp.className = "live-input";
        inp.value = tile;
        inp.addEventListener("input", () => {
          item.items[idx] = inp.value;
        });
        row.append(num, inp);
        if (item.items.length > 3) {
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "live-btn live-btn-danger";
          rm.textContent = "X";
          rm.addEventListener("click", () => {
            item.items.splice(idx, 1);
            render();
          });
          row.appendChild(rm);
        }
        specBox.appendChild(row);
      });
      if (item.items.length < 4) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "live-btn";
        addBtn.textContent = "+ Add 4th Tile";
        addBtn.addEventListener("click", () => {
          item.items.push(`Step ${item.items.length + 1}`);
          render();
        });
        specBox.appendChild(addBtn);
      }
    } else if (item.type === "slider") {
      const fields = [
        ["min", "Min Value", item.min ?? 0],
        ["max", "Max Value", item.max ?? 100],
        ["step", "Step", item.step ?? 1],
        ["target_value", "Target Answer", item.target_value ?? 50],
        ["margin", "Allowed +/- Margin", item.margin ?? 5],
        ["unit", "Unit Label (optional)", item.unit ?? ""]
      ];
      const grid = document.createElement("div");
      grid.style.display = "grid";
      grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(140px, 1fr))";
      grid.style.gap = "10px";
      fields.forEach(([key, lbl, val]) => {
        const cell = document.createElement("div");
        cell.innerHTML = `<label class="live-field-label">${lbl}</label>`;
        const inp = document.createElement("input");
        inp.type = key === "unit" ? "text" : "number";
        inp.step = "any";
        inp.className = "live-input";
        inp.value = String(val);
        inp.addEventListener("input", () => {
          item[key] = key === "unit" ? inp.value.slice(0, 16) : Number(inp.value);
        });
        cell.appendChild(inp);
        grid.appendChild(cell);
      });
      specBox.appendChild(grid);
    } else if (item.type === "pin_answer") {
      if (!item.target) item.target = { x: 0.5, y: 0.5, radius: 0.12 };
      const help = document.createElement("div");
      help.style.fontSize = "13px";
      help.style.marginBottom = "8px";
      help.textContent = "Click anywhere on the canvas below to move the green target hitbox:";
      specBox.appendChild(help);

      const radRow = document.createElement("div");
      radRow.style.display = "flex";
      radRow.style.alignItems = "center";
      radRow.style.gap = "10px";
      radRow.style.marginBottom = "10px";
      radRow.innerHTML = `<span class="live-field-label" style="margin:0;">Target Radius:</span>`;
      const radInp = document.createElement("input");
      radInp.type = "range";
      radInp.min = "0.04";
      radInp.max = "0.35";
      radInp.step = "0.01";
      radInp.value = String(item.target.radius || 0.12);
      radRow.appendChild(radInp);
      specBox.appendChild(radRow);

      const pinHost = document.createElement("div");
      specBox.appendChild(pinHost);

      const mountTargetEditor = () => {
        mountInteractivePinCanvas(pinHost, {
          imageUrl: item.image_url,
          targetZone: item.target,
          themeId: activeThemeId(),
          interactive: true,
          onSelect: (pt) => {
            item.target.x = pt.x;
            item.target.y = pt.y;
            mountTargetEditor();
          }
        });
      };
      radInp.addEventListener("input", () => {
        item.target.radius = Number(radInp.value);
        mountTargetEditor();
      });
      mountTargetEditor();
    } else if (item.type === "poll") {
      if (!Array.isArray(item.options)) item.options = ["Choice 1", "Choice 2"];
      specBox.innerHTML = `<label class="live-field-label">Poll Choices (2 to 6, No Wrong Answer)</label>`;
      item.options.forEach((optVal, optIdx) => {
        const curTheme = activeThemeId();
        const tok = LiveVisualTokens.getChoiceStyle(curTheme, "poll", optIdx);
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "8px";
        row.style.marginBottom = "8px";

        const badge = document.createElement("span");
        badge.style.display = "inline-flex";
        badge.style.alignItems = "center";
        badge.style.gap = "4px";
        badge.style.padding = "4px 8px";
        badge.style.borderRadius = "8px";
        badge.style.background = `linear-gradient(180deg, ${tok.bgTop} 0%, ${tok.bgBottom} 100%)`;
        badge.style.border = `1.5px solid ${tok.border}`;
        badge.style.borderBottom = `3px solid ${tok.lip}`;
        badge.style.fontFamily = "var(--live-font-num)";
        badge.style.fontVariantNumeric = "tabular-nums";
        badge.style.fontSize = "12px";
        badge.style.fontWeight = "900";
        badge.style.color = tok.text || "#ffffff";
        badge.style.flexShrink = "0";
        badge.append(LiveVisualTokens.createChoiceEmblemCanvas(curTheme, "poll", optIdx, 18), document.createTextNode(tok.letter));

        const inp = document.createElement("input");
        inp.type = "text";
        inp.maxLength = 90;
        inp.className = "live-input";
        inp.value = optVal;
        inp.addEventListener("input", () => {
          item.options[optIdx] = inp.value;
        });
        row.append(badge, inp);
        if (item.options.length > 2) {
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "live-btn live-btn-danger";
          rm.textContent = "X";
          rm.addEventListener("click", () => {
            item.options.splice(optIdx, 1);
            render();
          });
          row.appendChild(rm);
        }
        specBox.appendChild(row);
      });
      if (item.options.length < 6) {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "live-btn";
        addBtn.textContent = "+ Add Poll Option";
        addBtn.addEventListener("click", () => {
          item.options.push(`Choice ${item.options.length + 1}`);
          render();
        });
        specBox.appendChild(addBtn);
      }
    } else if (item.type === "scale_nps") {
      const grid = document.createElement("div");
      grid.style.display = "grid";
      grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(160px, 1fr))";
      grid.style.gap = "10px";

      const stCell = document.createElement("div");
      stCell.innerHTML = `<label class="live-field-label">Scale Range</label>`;
      const stSel = document.createElement("select");
      stSel.className = "live-select";
      [
        ["1_5", "1 to 5 Stars / Scale"],
        ["1_10", "1 to 10 Scale"],
        ["0_10_nps", "0 to 10 NPS Score"]
      ].forEach(([v, l]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = l;
        if ((item.scale_type || "1_5") === v) o.selected = true;
        stSel.appendChild(o);
      });
      stSel.addEventListener("change", () => {
        item.scale_type = stSel.value;
        item.min = stSel.value === "0_10_nps" ? 0 : 1;
        item.max = stSel.value === "1_5" ? 5 : 10;
      });
      stCell.appendChild(stSel);

      const lowCell = document.createElement("div");
      lowCell.innerHTML = `<label class="live-field-label">Low Endpoint Label</label>`;
      const lowInp = document.createElement("input");
      lowInp.type = "text";
      lowInp.maxLength = 32;
      lowInp.className = "live-input";
      lowInp.value = item.low_label || "Low";
      lowInp.addEventListener("input", () => {
        item.low_label = lowInp.value;
      });
      lowCell.appendChild(lowInp);

      const highCell = document.createElement("div");
      highCell.innerHTML = `<label class="live-field-label">High Endpoint Label</label>`;
      const highInp = document.createElement("input");
      highInp.type = "text";
      highInp.maxLength = 32;
      highInp.className = "live-input";
      highInp.value = item.high_label || "High";
      highInp.addEventListener("input", () => {
        item.high_label = highInp.value;
      });
      highCell.appendChild(highInp);

      grid.append(stCell, lowCell, highCell);
      specBox.appendChild(grid);
    } else if (item.type === "slide") {
      const bodyWrap = document.createElement("div");
      bodyWrap.style.marginBottom = "10px";
      bodyWrap.innerHTML = `<label class="live-field-label">Slide Body Text / Teaching Points</label>`;
      const ta = document.createElement("textarea");
      ta.rows = 4;
      ta.maxLength = 800;
      ta.className = "live-textarea";
      ta.value = item.body_text || "";
      ta.addEventListener("input", () => {
        item.body_text = ta.value;
      });
      bodyWrap.appendChild(ta);

      const vidWrap = document.createElement("div");
      vidWrap.innerHTML = `<label class="live-field-label">Video URL (Optional YouTube or Direct .mp4 HTTPS URL)</label>`;
      const vidInp = document.createElement("input");
      vidInp.type = "url";
      vidInp.placeholder = "https://www.youtube.com/watch?v=... or https://.../clip.mp4";
      vidInp.className = "live-input";
      vidInp.value = item.video_url || "";
      vidInp.addEventListener("input", () => {
        item.video_url = vidInp.value.trim();
      });
      vidWrap.appendChild(vidInp);
      specBox.append(bodyWrap, vidWrap);
    } else {
      const notes = {
        word_cloud: "Students submit short words/phrases (<= 25 chars) that size dynamically by frequency on the projector Word Cloud.",
        brainstorm: "Two-phase activity: students submit ideas (<= 120 chars), you group cards on the projector, then start the 2-vote round.",
        drop_pin: "Students tap anywhere on the image above to plot their numbered class pin (e.g. 4A No. 12) live on the projector.",
        open_ended: "Students write up to 200 characters; click any card on the projector to Spotlight zoom it for the class."
      };
      specBox.textContent = notes[item.type] || "";
      specBox.style.fontSize = "13.5px";
      specBox.style.color = "var(--live-muted)";
    }

    hostEl.appendChild(specBox);
  }

  async function saveDeck() {
    if (state.saving) return;
    if (!state.title.trim()) {
      notify("Please enter a deck title before saving.");
      return;
    }
    state.saving = true;
    render();
    try {
      const res = await fetch("/api/live/sets", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: state.id,
          title: state.title.trim(),
          grade_tag: state.grade_tag.trim() || "P3-P4",
          items: state.items
        })
      });
      const data = await res.json();
      state.saving = false;
      if (!res.ok || !data.ok) {
        notify(data.error || "Could not save deck.");
        render();
        return;
      }
      notify(`Saved Live deck "${data.set.title}" (${data.set.item_count} items)!`);
      if (typeof onSaved === "function") onSaved(data.set);
    } catch {
      state.saving = false;
      notify("Network error while saving deck.");
      render();
    }
  }

  function render() {
    container.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "live-panel";

    // Top deck metadata bar
    const head = document.createElement("div");
    head.style.display = "flex";
    head.style.justifyContent = "space-between";
    head.style.alignItems = "center";
    head.style.flexWrap = "wrap";
    head.style.gap = "10px";
    head.style.marginBottom = "14px";

    head.innerHTML = `
      <div style="font-family:var(--live-font-display); font-weight:900; font-size:18px;">
        ${state.id ? "EDIT LIVE DECK" : "CREATE NEW LIVE DECK"}
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        <select class="live-select" data-builder-theme-preview="1" style="width:auto; padding:6px 10px; font-size:12.5px;" title="Preview Theme Choice Tokens & HUD"></select>
        <button type="button" class="live-btn live-btn-primary" data-bulk-import="1">Quick Bulk Import</button>
        <button type="button" class="live-btn" data-export-csv="1">Export CSV</button>
        <button type="button" class="live-btn live-btn-gold" data-pb-convert="1">Import Class Pinboard</button>
        <button type="button" class="live-btn" data-mp-publish="1">Publish to Multiplayer (Mode B)</button>
        <button type="button" class="live-btn" data-load-showcase="1">Load 13-Format Sample</button>
        <button type="button" class="live-btn" data-cancel-builder="1">Back to Host Lobby</button>
        <button type="button" class="live-btn live-btn-success" data-save-deck="1">${
          state.saving ? "Saving..." : "Save Deck"
        }</button>
      </div>
    `;
    const thmPreviewSel = head.querySelector("[data-builder-theme-preview]");
    if (thmPreviewSel) {
      const curTheme = activeThemeId();
      LIVE_THEME_LIST.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = `Preview: ${t.name}`;
        if (t.id === curTheme) opt.selected = true;
        thmPreviewSel.appendChild(opt);
      });
      thmPreviewSel.addEventListener("change", () => {
        const nextTheme = thmPreviewSel.value || "stadium";
        if (typeof onThemePreview === "function") onThemePreview(nextTheme);
        else LiveVisualTokens.applyThemeTokens(nextTheme);
        render();
      });
    }
    wrap.appendChild(head);

    const mpPublishDrawer = document.createElement("div");
    mpPublishDrawer.className = "hidden";
    mpPublishDrawer.style.marginBottom = "12px";
    mpPublishDrawer.style.padding = "12px";
    mpPublishDrawer.style.borderRadius = "12px";
    mpPublishDrawer.style.border = "2px solid rgba(34, 211, 238, 0.45)";
    mpPublishDrawer.style.background = "rgba(8, 15, 36, 0.88)";
    wrap.appendChild(mpPublishDrawer);

    head.querySelector("[data-mp-publish]")?.addEventListener("click", () => {
      if (!state.id) {
        notify("Please click 'Save Deck' first before publishing this deck to Multiplayer (Mode B).");
        return;
      }
      const isHidden = mpPublishDrawer.classList.contains("hidden");
      mpPublishDrawer.classList.toggle("hidden", !isHidden);
      if (isHidden) {
        mountMpPublisherPanel(mpPublishDrawer, {
          preselectedSetId: state.id,
          onNotify: notify
        });
      }
    });

    const metaRow = document.createElement("div");
    metaRow.className = "live-meta-row";
    metaRow.innerHTML = `
      <div>
        <label class="live-field-label">Deck Title</label>
        <input type="text" class="live-input" data-deck-title="1" maxlength="110" placeholder="e.g. P.4 Unit 5 Past Continuous & Pinboard Review" />
      </div>
      <div>
        <label class="live-field-label">Grade Tag</label>
        <input type="text" class="live-input" data-deck-grade="1" maxlength="20" placeholder="P3-P4" />
      </div>
    `;
    wrap.appendChild(metaRow);

    const titleInp = metaRow.querySelector("[data-deck-title]");
    titleInp.value = state.title;
    titleInp.addEventListener("input", () => {
      state.title = titleInp.value;
    });

    const gradeInp = metaRow.querySelector("[data-deck-grade]");
    gradeInp.value = state.grade_tag;
    gradeInp.addEventListener("input", () => {
      state.grade_tag = gradeInp.value;
    });

    // Two-column sidebar + editor
    const grid = document.createElement("div");
    grid.className = "live-builder-grid";

    const sidebar = document.createElement("div");
    sidebar.style.display = "flex";
    sidebar.style.flexDirection = "column";
    sidebar.style.gap = "6px";

    state.items.forEach((it, idx) => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.gap = "4px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.itemNav = String(idx);
      btn.className = `live-btn ${idx === state.activeIndex ? "live-btn-primary" : ""}`;
      btn.style.flex = "1";
      btn.style.justifyContent = "flex-start";
      btn.style.overflow = "hidden";
      btn.style.textOverflow = "ellipsis";
      btn.style.whiteSpace = "nowrap";
      btn.textContent = `${idx + 1}. [${it.type}] ${(it.prompt || it.title || "").slice(0, 22)}`;
      btn.addEventListener("click", () => {
        if (state.activeIndex === idx) return;
        state.activeIndex = idx;
        // Immediate visual highlight on sidebar buttons without rebuilding full builder shell
        sidebar.querySelectorAll("[data-item-nav]").forEach((navBtn) => {
          navBtn.classList.toggle("live-btn-primary", Number(navBtn.dataset.itemNav) === idx);
        });
        if (itemPreviewDebounceTimer) clearTimeout(itemPreviewDebounceTimer);
        const nextItem = state.items[idx] || state.items[0];
        if (editorPaneRef && (nextItem.image_url || nextItem.type === "pin_answer" || nextItem.type === "drop_pin")) {
          // Debounce heavy canvas/image preview mounting by 250ms when flicking rapidly through deck items
          itemPreviewDebounceTimer = setTimeout(() => {
            itemPreviewDebounceTimer = null;
            if (editorPaneRef && editorPaneRef.isConnected) {
              renderItemEditor(state.items[state.activeIndex] || state.items[0], editorPaneRef);
            }
          }, 250);
        } else if (editorPaneRef) {
          renderItemEditor(nextItem, editorPaneRef);
        } else {
          render();
        }
      });
      row.appendChild(btn);

      if (state.items.length > 1) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "live-btn live-btn-danger";
        del.style.padding = "0 9px";
        del.textContent = "X";
        del.addEventListener("click", () => {
          state.items.splice(idx, 1);
          state.activeIndex = Math.max(0, Math.min(state.activeIndex, state.items.length - 1));
          render();
        });
        row.appendChild(del);
      }
      sidebar.appendChild(row);
    });

    const addSelect = document.createElement("select");
    addSelect.className = "live-select";
    addSelect.style.marginTop = "8px";
    const placeholderOpt = document.createElement("option");
    placeholderOpt.value = "";
    placeholderOpt.textContent = "+ Add Item Format...";
    addSelect.appendChild(placeholderOpt);
    ITEM_TYPE_CATALOG.forEach((c) => {
      const o = document.createElement("option");
      o.value = c.id;
      o.textContent = `+ ${c.label}`;
      addSelect.appendChild(o);
    });
    addSelect.addEventListener("change", () => {
      if (!addSelect.value) return;
      state.items.push(createDefaultItem(addSelect.value, state.items.length + 1));
      state.activeIndex = state.items.length - 1;
      render();
    });
    sidebar.appendChild(addSelect);

    const editorPane = document.createElement("div");
    editorPaneRef = editorPane;
    const activeItem = state.items[state.activeIndex] || state.items[0];
    renderItemEditor(activeItem, editorPane);

    grid.append(sidebar, editorPane);
    wrap.appendChild(grid);
    container.appendChild(wrap);

    head.querySelector("[data-bulk-import]")?.addEventListener("click", openQuickBulkImportModal);
    head.querySelector("[data-export-csv]")?.addEventListener("click", () => {
      if (!state.items.length) {
        notify("Add at least one item before exporting CSV.");
        return;
      }
      const filename = downloadDeckCsv({
        title: state.title || "live-deck",
        grade_tag: state.grade_tag,
        items: state.items
      });
      notify(`Exported ${state.items.length} item(s) to ${filename}`);
    });
    head.querySelector("[data-pb-convert]")?.addEventListener("click", openPinboardConverterModal);
    head.querySelector("[data-load-showcase]")?.addEventListener("click", () => {
      const sample = build13FormatShowcaseDeck();
      state.title = sample.title;
      state.grade_tag = sample.grade_tag;
      state.items = sample.items;
      state.activeIndex = 0;
      render();
      notify("Loaded 13-Format Interactive Showcase Deck!");
    });
    head.querySelector("[data-cancel-builder]")?.addEventListener("click", () => {
      if (typeof onCancel === "function") onCancel();
    });
    head.querySelector("[data-save-deck]")?.addEventListener("click", saveDeck);
  }

  return {
    openNew() {
      state = {
        id: null,
        title: "",
        grade_tag: "P3-P4",
        items: [createDefaultItem("quiz", 1)],
        activeIndex: 0,
        saving: false
      };
      render();
    },
    openEdit(existingSet) {
      state = {
        id: existingSet.id,
        title: existingSet.title || "",
        grade_tag: existingSet.grade_tag || "P3-P4",
        items:
          Array.isArray(existingSet.items) && existingSet.items.length
            ? JSON.parse(JSON.stringify(existingSet.items))
            : [createDefaultItem("quiz", 1)],
        activeIndex: 0,
        saving: false
      };
      render();
    }
  };
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
