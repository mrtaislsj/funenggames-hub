/* ==========================================================================
   js/question-engine.js — Proofreading Tokenizer + 6-Tier Shuffler
   --------------------------------------------------------------------------
   1. Parses [[wrong word(s)]] inside each sentence into clean word tokens
      where speaker prefixes ("Grandma:", "A:", "Waiter:", etc.) are non-
      tappable badges and every real word is a tappable tile.
   2. Multi-word errors (e.g. "more bigger", "the expensivest", "I’d liked")
      tag all constituent words with isError: true — tapping ANY word of the
      error phrase succeeds and highlights the full phrase!
   3. Buckets into 6 ascending waves (5 questions each), shuffles strictly
      within each wave, and shuffles A/B/C/D choices on every draw.
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  const LETTERS = ["A", "B", "C", "D"];
  const TIER_NAMES = {
    1: "Wave I · Initiate",
    2: "Wave II · Apprentice",
    3: "Wave III · Adept",
    4: "Wave IV · Veteran",
    5: "Wave V · Master",
    6: "Wave VI · Grandmaster"
  };

  function fisherYates(arr, rng) {
    const a = arr.slice();
    const rand = rng || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function normaliseAnswer(answer, choices) {
    if (typeof answer === "number") return answer;
    if (typeof answer === "string") {
      const up = answer.trim().toUpperCase();
      const idx = LETTERS.indexOf(up);
      if (idx >= 0) return idx;
      const byText = choices.indexOf(answer);
      if (byText >= 0) return byText;
    }
    return 0;
  }

  /**
   * Tokenize a sentence containing a single [[...]] target span into:
   *   {
   *     tokens: [{ text, leadPunct, core, trailPunct, isSpeaker, isError, groupId }],
   *     errorText: string,
   *     plainSentence: string
   *   }
   */
  function tokenizeSentence(raw) {
    const m = raw.match(/\[\[([^\]]+)\]\]/);
    const errorText = m ? m[1] : "";
    const parts = raw.split(/(\[\[[^\]]+\]\])/);
    const tokens = [];
    let idx = 0;

    parts.forEach((seg) => {
      if (!seg) return;
      const isErrBlock = seg.startsWith("[[") && seg.endsWith("]]");
      let content = isErrBlock ? seg.slice(2, -2) : seg;
      // Attach punctuation immediately following [[...]] (no leading space) to the previous token
      if (!isErrBlock && tokens.length > 0 && !/^\s/.test(content)) {
        const leadAttach = content.match(/^([,.?!:;"”'’)\]]+)([\s\S]*)$/);
        if (leadAttach) {
          tokens[tokens.length - 1].trailPunct += leadAttach[1];
          tokens[tokens.length - 1].text += leadAttach[1];
          content = leadAttach[2];
        }
      }
      // Split on whitespace, preserving double-space dialogue break cue
      const rawWords = content.trim().split(/\s+/).filter(Boolean);
      rawWords.forEach((w) => {
        // Detect speaker tag like "Grandma:", "Waiter:", "A:", "B:", "Mandy:", "Bob:", "Sue:"
        const isSpeaker = !isErrBlock && /^[A-Za-z]+:$/.test(w);
        if (isSpeaker) {
          tokens.push({
            index: idx++,
            text: w,
            leadPunct: "",
            core: w,
            trailPunct: "",
            isSpeaker: true,
            isError: false
          });
          return;
        }
        // Separate leading/trailing punctuation cleanly (keep $500, B-, No., I’d, wasn’t intact!)
        const pm = w.match(/^([("“'‘]*)([\s\S]*?)([,.?!:;"”'’]*)$/);
        const leadPunct = pm ? pm[1] : "";
        let core = pm ? pm[2] : w;
        let trailPunct = pm ? pm[3] : "";
        // Keep "No." intact when abbreviation
        if (core === "No" && trailPunct === ".") {
          core = "No.";
          trailPunct = "";
        }
        tokens.push({
          index: idx++,
          text: w,
          leadPunct,
          core: core || w,
          trailPunct,
          isSpeaker: false,
          isError: isErrBlock
        });
      });
    });

    const plainSentence = raw.replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\s{2,}/g, "  ");
    return { tokens, errorText, plainSentence };
  }

  function buildDeck(rawQuestions, rng) {
    const src = rawQuestions || G.QUESTIONS || [];
    const tiers = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    src.forEach((q, i) => {
      const choices = (q.choices || []).map(String);
      const d = Number(q.difficulty);
      const tier = d >= 1 && d <= 6 ? d : Math.min(6, Math.floor(i / 5) + 1);
      const parsed = tokenizeSentence(q.sentence || "");
      const ansIdx = normaliseAnswer(q.answer, choices);

      tiers[tier].push({
        id: q.id != null ? q.id : i + 1,
        difficulty: tier,
        sentence: q.sentence,
        plainSentence: parsed.plainSentence,
        tokens: parsed.tokens,
        errorText: parsed.errorText,
        choices,
        answerIndex: ansIdx,
        explanation: q.explanation || ""
      });
    });

    const deck = [];
    [1, 2, 3, 4, 5, 6].forEach((t) => {
      fisherYates(tiers[t], rng).forEach((q) => {
        const order = fisherYates(
          q.choices.map((_, idx) => idx),
          rng
        );
        const shuffledChoices = order.map((idx) => q.choices[idx]);
        const newAnsIdx = order.indexOf(q.answerIndex);
        deck.push(
          Object.assign({}, q, {
            choices: shuffledChoices,
            answerIndex: newAnsIdx,
            answerLetter: LETTERS[newAnsIdx],
            correctText: q.choices[q.answerIndex]
          })
        );
      });
    });

    return deck;
  }

  G.QuestionEngine = {
    LETTERS,
    TIER_NAMES,
    fisherYates,
    tokenizeSentence,
    buildDeck
  };
})(typeof window !== "undefined" ? window : globalThis);
