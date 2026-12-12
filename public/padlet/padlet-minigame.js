// Instant Board Mini-Games for Class Pinboard (>= 4 approved notes)
// 1. Match Picture to Sentence
// 2. Guess Who Wrote It?
// 3. Fill in the Missing Target Word
// Awards +10 Coins & +10 DEFEND! Bonds once per board.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createPadletIconCanvas } from "./padlet-icons.js?v=1";

const FALLBACK_WORD_BANK = [
  "exciting",
  "delicious",
  "crowded",
  "cheerful",
  "enormous",
  "wonderful",
  "peaceful",
  "colourful",
  "yesterday",
  "together",
  "school",
  "morning",
  "library",
  "harbour",
  "mountain"
];

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function formatAuthorLabel(post) {
  const cls = post.author_class || "";
  const num =
    post.author_class_number !== null && post.author_class_number !== undefined && String(post.author_class_number).trim() !== ""
      ? `No. ${String(post.author_class_number).padStart(2, "0")}`
      : "";
  const name = post.author_display_name || "Classmate";
  return [cls, num, name].filter(Boolean).join(" ");
}

function buildPictureMatchQuestions(posts) {
  const withImg = posts.filter((p) => p.image_url && p.body_text && !p.sealed);
  const pool = withImg.length >= 2 ? withImg : posts.filter((p) => p.body_text && !p.sealed);
  const picked = shuffle(pool).slice(0, Math.min(5, pool.length));

  return picked.map((target) => {
    const distractors = shuffle(
      posts.filter((p) => p.id !== target.id && p.body_text && p.body_text !== target.body_text)
    )
      .slice(0, 3)
      .map((p) => p.body_text.slice(0, 120));

    const fillers = [
      "We visited the sunny park after school together.",
      "My favourite snack in Hong Kong is warm egg waffles.",
      "Our class worked carefully on the English challenge."
    ];
    for (const f of fillers) {
      if (distractors.length >= 3) break;
      if (!distractors.includes(f) && f !== target.body_text.slice(0, 120)) distractors.push(f);
    }

    const answer = target.body_text.slice(0, 120);
    const options = shuffle([answer, ...distractors.slice(0, 3)]);
    return {
      prompt: target.image_url
        ? "Match this classmate's picture to the sentence they wrote:"
        : `Match ${formatAuthorLabel(target)}'s note clue to the full sentence:`,
      imageUrl: target.image_url || "",
      clueTag: target.image_url ? "" : `Clue: ${formatAuthorLabel(target)}`,
      options,
      answer
    };
  });
}

function buildGuessAuthorQuestions(posts, className = "4A") {
  const valid = posts.filter((p) => p.body_text && !p.sealed);
  const allAuthors = Array.from(new Set(valid.map((p) => formatAuthorLabel(p))));
  const fallbackAuthors = [
    `${className} No. 03`,
    `${className} No. 09`,
    `${className} No. 16`,
    `${className} No. 24`
  ];

  return shuffle(valid)
    .slice(0, Math.min(5, valid.length))
    .map((target) => {
      const answer = formatAuthorLabel(target);
      const others = shuffle(allAuthors.filter((a) => a !== answer));
      for (const fa of fallbackAuthors) {
        if (others.length >= 3) break;
        if (fa !== answer && !others.includes(fa)) others.push(fa);
      }
      return {
        prompt: "Guess Who Wrote This Sticky Note?",
        quote: target.body_text,
        imageUrl: target.image_url || "",
        options: shuffle([answer, ...others.slice(0, 3)]),
        answer
      };
    });
}

function buildMissingWordQuestions(posts, vocabList = []) {
  const cleanVocab = (vocabList || []).map((v) => String(v || "").trim()).filter((v) => v.length >= 3);
  const valid = shuffle(posts.filter((p) => p.body_text && !p.sealed));
  const questions = [];

  // Collect all 4+ letter words used across the board for plausible distractors
  const boardWords = [];
  for (const p of valid) {
    const matches = p.body_text.match(/\b[a-zA-Z]{4,}\b/g) || [];
    for (const m of matches) {
      const lw = m.toLowerCase();
      if (!boardWords.includes(lw)) boardWords.push(lw);
    }
  }

  for (const post of valid) {
    if (questions.length >= 5) break;
    const text = post.body_text;
    let chosenWord = null;

    // Prefer target vocabulary words first
    for (const vw of cleanVocab) {
      const rx = new RegExp(`\\b(${vw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
      const m = rx.exec(text);
      if (m) {
        chosenWord = m[1];
        break;
      }
    }

    // Fallback to longest content word >= 4 letters
    if (!chosenWord) {
      const words = (text.match(/\b[a-zA-Z]{4,}\b/g) || []).sort((a, b) => b.length - a.length);
      if (words.length > 0) chosenWord = words[0];
    }
    if (!chosenWord) continue;

    const answer = chosenWord.toLowerCase();
    const blanked = text.replace(
      new RegExp(`\\b${chosenWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
      "[ ______ ]"
    );

    const distractorPool = shuffle([
      ...cleanVocab.map((w) => w.toLowerCase()),
      ...boardWords,
      ...FALLBACK_WORD_BANK
    ]).filter((w) => w !== answer);

    const distractors = Array.from(new Set(distractorPool)).slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(FALLBACK_WORD_BANK[distractors.length]);
    }

    questions.push({
      prompt: "Fill in the Missing Word:",
      quote: blanked,
      imageUrl: post.image_url || "",
      options: shuffle([answer, ...distractors]),
      answer
    });
  }

  return questions;
}

export function createPadletMinigameModal({ onPointsChanged, onClaimed, onNotify }) {
  let backdrop = null;

  function close() {
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
  }

  function open({ board, posts, minigameClaimed = false }) {
    close();
    const approvedPosts = (posts || []).filter((p) => p.status === "approved" && !p.sealed && p.body_text);
    if (approvedPosts.length < 4) {
      if (typeof onNotify === "function") {
        onNotify("At least 4 approved notes are needed to play the board review game.");
      }
      return;
    }

    backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Pinboard Review Mini-Games");

    const card = document.createElement("div");
    card.className = "padlet-modal-card padlet-minigame-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "padlet-row-inline";
    titleWrap.appendChild(createPadletIconCanvas("minigame_pad", 2));
    const titleEl = document.createElement("h3");
    titleEl.className = "padlet-modal-title";
    titleEl.textContent = `Board Review Games — ${board.title}`;
    titleWrap.appendChild(titleEl);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "padlet-btn padlet-btn-ghost";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", close);

    head.append(titleWrap, closeBtn);

    const body = document.createElement("div");
    body.className = "padlet-minigame-body";

    let claimedAlready = Boolean(minigameClaimed);

    function renderModeSelector() {
      body.innerHTML = "";

      const rewardBanner = document.createElement("div");
      rewardBanner.className = "padlet-minigame-reward-pill";
      rewardBanner.textContent = claimedAlready
        ? "Board reward claimed! You can replay all 3 review games for extra practice."
        : "Complete any review game on this board to earn +10 Coins and +10 DEFEND! Bonds!";

      const grid = document.createElement("div");
      grid.className = "padlet-minigame-modes";

      const modes = [
        {
          id: "picture",
          icon: "image_frame",
          title: "1. Match Picture to Sentence",
          desc: "Look at a classmate's picture or clue and match the sentence they wrote."
        },
        {
          id: "author",
          icon: "vocab_star",
          title: "2. Guess Who Wrote It?",
          desc: "Read a sticky note from your class wall and guess which classmate wrote it."
        },
        {
          id: "vocab",
          icon: "word_wizard",
          title: "3. Fill in the Missing Target Word",
          desc: "Complete your classmates' sentences by picking the missing vocabulary word."
        }
      ];

      for (const m of modes) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "padlet-minigame-mode-card";
        btn.appendChild(createPadletIconCanvas(m.icon, 2));

        const t = document.createElement("div");
        t.className = "padlet-minigame-mode-title";
        t.textContent = m.title;

        const d = document.createElement("div");
        d.className = "padlet-minigame-mode-desc";
        d.textContent = m.desc;

        btn.append(t, d);
        btn.addEventListener("click", () => startGameMode(m.id, m.title));
        grid.appendChild(btn);
      }

      body.append(rewardBanner, grid);
    }

    function startGameMode(modeId, modeTitle) {
      let questions = [];
      if (modeId === "picture") {
        questions = buildPictureMatchQuestions(approvedPosts);
      } else if (modeId === "author") {
        questions = buildGuessAuthorQuestions(approvedPosts, board.class_name);
      } else {
        questions = buildMissingWordQuestions(approvedPosts, board.vocab);
      }

      if (questions.length === 0) {
        renderModeSelector();
        return;
      }

      let idx = 0;
      let score = 0;
      let answered = false;

      function renderQuestion() {
        body.innerHTML = "";
        const q = questions[idx];
        answered = false;

        const topBar = document.createElement("div");
        topBar.className = "padlet-minigame-progress";
        const modeSpan = document.createElement("span");
        modeSpan.textContent = modeTitle;
        const countSpan = document.createElement("span");
        countSpan.textContent = `Question ${idx + 1} / ${questions.length} · Score: ${score}`;
        topBar.append(modeSpan, countSpan);

        const promptEl = document.createElement("div");
        promptEl.className = "padlet-minigame-prompt";
        promptEl.textContent = q.prompt;

        body.append(topBar, promptEl);

        if (q.imageUrl) {
          const img = document.createElement("img");
          img.src = q.imageUrl;
          img.alt = "Note picture";
          img.className = "padlet-minigame-img";
          img.referrerPolicy = "no-referrer";
          body.appendChild(img);
        }
        if (q.clueTag) {
          const clue = document.createElement("div");
          clue.className = "padlet-minigame-quote";
          clue.textContent = q.clueTag;
          body.appendChild(clue);
        }
        if (q.quote) {
          const quote = document.createElement("div");
          quote.className = "padlet-minigame-quote";
          quote.textContent = `"${q.quote}"`;
          body.appendChild(quote);
        }

        const optsWrap = document.createElement("div");
        optsWrap.className = "padlet-minigame-options";

        const feedback = document.createElement("div");
        feedback.className = "padlet-minigame-feedback hidden";

        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "padlet-btn padlet-btn-primary hidden";
        nextBtn.textContent = idx + 1 < questions.length ? "Next Question" : "See Results & Claim Reward";
        nextBtn.addEventListener("click", () => {
          idx += 1;
          if (idx < questions.length) {
            renderQuestion();
          } else {
            void renderFinishScreen(modeId, score, questions.length);
          }
        });

        q.options.forEach((optText) => {
          const optBtn = document.createElement("button");
          optBtn.type = "button";
          optBtn.className = "padlet-minigame-opt";
          optBtn.textContent = optText;
          optBtn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const correct = optText === q.answer;
            if (correct) score += 1;

            Array.from(optsWrap.children).forEach((el) => {
              el.disabled = true;
              if (el.textContent === q.answer) {
                el.classList.add("is-correct");
              } else if (el === optBtn && !correct) {
                el.classList.add("is-wrong");
              }
            });

            feedback.classList.remove("hidden");
            feedback.textContent = correct
              ? "Correct! Great reading!"
              : `Good try! Correct answer: ${q.answer}`;
            nextBtn.classList.remove("hidden");
          });
          optsWrap.appendChild(optBtn);
        });

        body.append(optsWrap, feedback, nextBtn);
      }

      renderQuestion();
    }

    async function renderFinishScreen(modeId, score, total) {
      body.innerHTML = "";
      const box = document.createElement("div");
      box.className = "padlet-minigame-finish";

      box.appendChild(createPadletIconCanvas("hof_trophy", 3));

      const scoreTitle = document.createElement("h4");
      scoreTitle.className = "padlet-modal-title";
      scoreTitle.textContent = `Round Complete! You scored ${score} / ${total}`;

      const statusMsg = document.createElement("div");
      statusMsg.className = "padlet-minigame-reward-pill";
      statusMsg.textContent = "Checking your board reward...";

      const actions = document.createElement("div");
      actions.className = "padlet-row-inline";
      const playAnotherBtn = document.createElement("button");
      playAnotherBtn.type = "button";
      playAnotherBtn.className = "padlet-btn padlet-btn-primary";
      playAnotherBtn.textContent = "Play Another Mode";
      playAnotherBtn.addEventListener("click", renderModeSelector);

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "padlet-btn padlet-btn-ghost";
      doneBtn.textContent = "Back to Pinboard";
      doneBtn.addEventListener("click", close);

      actions.append(playAnotherBtn, doneBtn);
      box.append(scoreTitle, statusMsg, actions);
      body.appendChild(box);

      try {
        const res = await fetch("/api/padlet/minigame-claim", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ boardId: board.id, gameMode: modeId, score })
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          claimedAlready = true;
          if (typeof data.points === "number" && typeof onPointsChanged === "function") {
            onPointsChanged(data.points);
          }
          if (!data.alreadyClaimed && typeof onClaimed === "function") {
            onClaimed(data);
          }
          statusMsg.textContent =
            data.message || "+10 Coins and +10 DEFEND! Bonds earned!";
        } else {
          statusMsg.textContent = data?.error || "Great practice round!";
        }
      } catch {
        statusMsg.textContent = "Great practice round!";
      }
    }

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    renderModeSelector();
    card.append(head, body);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  return { open, close };
}
