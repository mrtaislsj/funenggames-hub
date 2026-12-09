/**
 * Limited Exclusive Christmas Jumbled Words Game
 * ----------------------------------------------
 * - Available immediately for all students until 1 Jan 2027
 * - 15 Christmas words (2 coins per word solved)
 * - Drag-and-drop OR tap-to-move / tap-to-swap alphabet tiles
 * - 32-bit Christmas village PNG backdrop + 16-bit word art + live 32-bit snow & light particle pass
 */

let audioCtx = null;
function playJingle(kind = "place") {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    if (!audioCtx) return;

    const note = (freq, dur, delay = 0, type = "triangle", vol = 0.075) => {
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    if (kind === "place") {
      note(660, 0.08, 0, "sine", 0.06);
    } else if (kind === "remove") {
      note(440, 0.08, 0, "sine", 0.05);
    } else if (kind === "shuffle") {
      note(523, 0.06, 0, "triangle", 0.05);
      note(659, 0.07, 0.05, "triangle", 0.05);
    } else if (kind === "success") {
      // Jingle Bells festive motif!
      [659.25, 659.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        note(f, i === 4 ? 0.34 : 0.14, i * 0.095, "triangle", 0.085);
      });
    } else if (kind === "grand") {
      // Grand festive finale chord fanfare when all 15 words are solved!
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
        note(f, 0.45, i * 0.075, "triangle", 0.095);
      });
    }
  } catch {
    // ignore audio restrictions
  }
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createXmasJumbleController(options) {
  const { container, getConfig, onPointsChanged, onNotify } = options;

  let disposed = true;
  let rafId = null;
  let lastTs = 0;

  let roundId = `r-${Date.now().toString(36)}`;
  let deck = [];
  let wordIndex = 0;
  let solvedIds = new Set();
  let roundCoins = 0;
  let celebratedAllDone = false;

  // Tile model for current word
  let slots = []; // array of { type: "letter", tile: { id, ch } | null } | { type: "fixed", ch: " " | "'" }
  let bank = []; // array of { id, ch }
  let selectedSlotIdx = null;
  let solvedCurrent = false;
  let dragPayload = null; // { from: "bank" | "slot", idx }

  // 32-bit canvas backdrop & live ambient particle pass
  const bgImg = new Image();
  bgImg.src = "/hub/assets/xmas/xmas_bg.png?v=1";
  const snow = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random() * 480,
    y: Math.random() * 260,
    vy: 14 + Math.random() * 24,
    phase: Math.random() * Math.PI * 2,
    size: i % 3 === 0 ? 3 : 2,
    color: i % 6 === 0 ? "#fef08a" : "#ffffff"
  }));
  let bursts = [];

  function spawnCelebrationBurst() {
    const cols = ["#fde047", "#4ade80", "#fb7185", "#38bdf8", "#ffffff"];
    for (let i = 0; i < 32; i += 1) {
      const ang = (i / 32) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 45 + Math.random() * 95;
      bursts.push({
        x: 240,
        y: 120,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        color: cols[i % cols.length]
      });
    }
  }

  function launchMassiveConfetti() {
    document.getElementById("xmasMassiveConfetti")?.remove();
    const cvs = document.createElement("canvas");
    cvs.id = "xmasMassiveConfetti";
    cvs.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999;";
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
    document.body.appendChild(cvs);
    const ctx = cvs.getContext("2d");

    const COLORS = ["#ef4444", "#fde047", "#4ade80", "#38bdf8", "#f472b6", "#c084fc", "#ffffff"];
    const pieces = [];
    const W = cvs.width;
    const H = cvs.height;

    // 320 pieces launched from left cannon, right cannon & top rain curtain!
    for (let i = 0; i < 320; i += 1) {
      const mode = i % 3;
      const sx = mode === 0 ? W * 0.15 : mode === 1 ? W * 0.85 : Math.random() * W;
      const sy = mode === 2 ? -20 - Math.random() * 140 : H * 0.72;
      const vx = mode === 0 ? 140 + Math.random() * 340 : mode === 1 ? -140 - Math.random() * 340 : (Math.random() - 0.5) * 220;
      const vy = mode === 2 ? 90 + Math.random() * 160 : -460 - Math.random() * 440;
      pieces.push({
        x: sx,
        y: sy,
        vx,
        vy,
        w: 7 + Math.random() * 7,
        h: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 11,
        color: COLORS[i % COLORS.length]
      });
    }

    const startMs = performance.now();
    let prev = startMs;
    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const age = (now - startMs) / 1000;
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      const alpha = age > 3.6 ? Math.max(0, 1 - (age - 3.6) / 1.4) : 1;
      ctx.globalAlpha = alpha;

      for (const p of pieces) {
        p.vy += 420 * dt;
        p.vx *= Math.pow(0.88, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.4 + 0.6 * Math.abs(Math.cos(p.rot * 2))));
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      if (age < 5.0) {
        requestAnimationFrame(tick);
      } else {
        cvs.remove();
      }
    }
    requestAnimationFrame(tick);
  }

  function initDeck(resetRound = false) {
    const cfg = getConfig?.();
    const words = cfg?.words || [];
    if (resetRound || deck.length === 0) {
      roundId = `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      deck = words.slice();
      wordIndex = 0;
      solvedIds = new Set();
      roundCoins = 0;
      celebratedAllDone = false;
    }
    loadWordAt(wordIndex);
  }

  function loadWordAt(idx) {
    if (!deck.length) return;
    wordIndex = Math.max(0, Math.min(deck.length - 1, idx));
    const entry = deck[wordIndex];
    solvedCurrent = false;
    selectedSlotIdx = null;

    slots = [];
    const letters = [];
    for (let i = 0; i < entry.word.length; i += 1) {
      const ch = entry.word[i];
      if (/[a-zA-Z]/.test(ch)) {
        slots.push({ type: "letter", tile: null });
        letters.push({ id: `t-${i}-${ch}`, ch: ch.toUpperCase() });
      } else {
        slots.push({ type: "fixed", ch });
      }
    }

    // Ensure shuffled order differs from solution when possible
    let shuffled = shuffleArray(letters);
    if (letters.length > 2 && shuffled.map((t) => t.ch).join("") === letters.map((t) => t.ch).join("")) {
      shuffled = shuffled.slice(1).concat(shuffled[0]);
    }
    bank = shuffled;
    render();
  }

  function currentAttemptString() {
    return slots
      .map((s) => (s.type === "fixed" ? s.ch : s.tile ? s.tile.ch : ""))
      .join("");
  }

  function allLetterSlotsFilled() {
    return slots.every((s) => s.type === "fixed" || s.tile !== null);
  }

  async function checkWordSolved() {
    if (solvedCurrent || !allLetterSlotsFilled()) return;
    const entry = deck[wordIndex];
    const expected = entry.word.toLowerCase().replace(/[^a-z]/g, "");
    const actual = currentAttemptString()
      .toLowerCase()
      .replace(/[^a-z]/g, "");

    if (actual !== expected) return;

    solvedCurrent = true;
    solvedIds.add(entry.id);
    const completedAllNow = solvedIds.size >= deck.length && deck.length > 0;
    if (completedAllNow && !celebratedAllDone) {
      celebratedAllDone = true;
      playJingle("grand");
      spawnCelebrationBurst();
      launchMassiveConfetti();
    } else {
      playJingle("success");
      spawnCelebrationBurst();
    }
    render();

    try {
      const res = await fetch("/api/xmas-jumble/solve", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wordId: entry.id, attempt: currentAttemptString(), roundId })
      });
      if (res.status === 401) {
        window.location.replace("/?timed_out=1");
        return;
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        if (typeof data.points === "number") onPointsChanged?.(data.points);
        if (data.coinsAwarded > 0) {
          roundCoins += data.coinsAwarded;
          onNotify?.(`🎄 Spelled "${entry.word}"! +🪙 ${data.coinsAwarded} coins!`);
        } else if (data.capped) {
          onNotify?.(`🎄 Great spelling "${entry.word}"! (Daily Christmas coin limit reached!)`);
        }
        render();
      }
    } catch {
      // Non-fatal
    }
  }

  function placeBankTile(bankIdx, targetSlotIdx = null) {
    if (solvedCurrent) return;
    const tile = bank[bankIdx];
    if (!tile) return;

    let slotIdx = targetSlotIdx;
    if (slotIdx === null || slots[slotIdx]?.type !== "letter") {
      slotIdx = slots.findIndex((s) => s.type === "letter" && !s.tile);
    }
    if (slotIdx === -1) return;

    bank.splice(bankIdx, 1);
    if (slots[slotIdx].tile) {
      bank.push(slots[slotIdx].tile);
    }
    slots[slotIdx].tile = tile;
    selectedSlotIdx = null;
    playJingle("place");
    render();
    checkWordSolved();
  }

  function moveOrSwapSlot(fromIdx, toIdx) {
    if (solvedCurrent || fromIdx === toIdx) return;
    if (slots[fromIdx]?.type !== "letter" || slots[toIdx]?.type !== "letter") return;
    const tmp = slots[toIdx].tile;
    slots[toIdx].tile = slots[fromIdx].tile;
    slots[fromIdx].tile = tmp;
    selectedSlotIdx = null;
    playJingle("place");
    render();
    checkWordSolved();
  }

  function returnSlotToBank(slotIdx) {
    if (solvedCurrent) return;
    const slot = slots[slotIdx];
    if (!slot || slot.type !== "letter" || !slot.tile) return;
    bank.push(slot.tile);
    slot.tile = null;
    selectedSlotIdx = null;
    playJingle("remove");
    render();
  }

  function stepFrame(ts) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - (lastTs || ts)) / 1000));
    lastTs = ts;

    const cvs = container.querySelector("#xmasJumbleCanvas");
    if (cvs) {
      const ctx = cvs.getContext("2d");
      const W = cvs.width;
      const H = cvs.height;
      ctx.imageSmoothingEnabled = false;
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, W, H);
      } else {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, W, H);
      }

      const t = ts / 1000;
      // Flickering Christmas tree fairy lights & star glow on the right tree
      const treeLights = [
        [436, 94, "#fef08a", 12],
        [426, 134, "#ef4444", 7],
        [446, 146, "#38bdf8", 7],
        [418, 168, "#fde047", 7],
        [452, 174, "#f472b6", 7]
      ];
      treeLights.forEach(([lx, ly, col, rad], idx) => {
        const pulse = 0.25 + 0.45 * (Math.sin(t * 4.2 + idx * 1.4) * 0.5 + 0.5);
        ctx.fillStyle = col;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      });

      // Live 32-bit drifting winter snowfall ambient pass
      snow.forEach((s) => {
        s.y += s.vy * dt;
        s.x += Math.sin(t * 1.5 + s.phase) * 14 * dt;
        if (s.y > H + 4) {
          s.y = -4;
          s.x = Math.random() * W;
        }
        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.45 + 0.45 * (Math.sin(t * 3 + s.phase) * 0.5 + 0.5);
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
      });

      // Celebration sparkle burst when a word is solved
      bursts = bursts.filter((b) => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 120 * dt;
        b.life -= dt;
        if (b.life <= 0) return false;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
        ctx.fillRect(Math.floor(b.x), Math.floor(b.y), 4, 4);
        return true;
      });
      ctx.globalAlpha = 1;
    }

    rafId = requestAnimationFrame(stepFrame);
  }

  function render() {
    if (!container) return;
    const cfg = getConfig?.();
    if (!cfg || !cfg.active) {
      container.innerHTML = `<div class="panel-box" style="text-align:center;"><h3>🎄 This Limited Christmas Event has ended!</h3></div>`;
      return;
    }
    const entry = deck[wordIndex];
    if (!entry) return;

    const allDone = solvedIds.size >= deck.length;

    container.innerHTML = `
      <div class="xmas-jumble-shell">
        <div class="xmas-jumble-banner">
          <div>
            <span class="pill-cyan">🎄 LIMITED EXCLUSIVE · UNTIL 1 JAN 2027</span>
            <h2 class="display-font" style="margin:6px 0 3px;">CHRISTMAS JUMBLED WORDS</h2>
            <p class="xmas-sub">Move or drag the scrambled alphabet tiles into the right order! Every Christmas word spelled correctly earns <strong>🪙 +2 Coins</strong>.</p>
          </div>
          <div class="xmas-score-pills">
            <span class="tag">🎄 Words: <strong>${solvedIds.size} / ${deck.length}</strong></span>
            <span class="tag daily">🪙 Earned This Round: <strong>+${roundCoins}</strong></span>
          </div>
        </div>

        <div class="xmas-stage-card">
          <div class="xmas-canvas-wrap">
            <canvas id="xmasJumbleCanvas" width="480" height="260" class="xmas-bg-canvas"></canvas>
            <div class="xmas-word-overlay">
              <img src="${esc(entry.image)}" alt="${esc(entry.word)}" class="xmas-word-sprite" />
              <div class="xmas-word-meta">
                <span class="tag">WORD ${wordIndex + 1} OF ${deck.length} · 🪙 +2 COINS</span>
                <p class="xmas-word-hint">${esc(entry.hint)}</p>
              </div>
            </div>
          </div>

          <div class="xmas-slots-area">
            <div class="xmas-area-label">
              ${
                solvedCurrent
                  ? `<strong style="color:#4ade80;">🎉 CORRECT! "${esc(entry.word)}" (+2 Coins!)</strong>`
                  : `<span>Arrange the letters below (drag tiles or tap to move/swap):</span>`
              }
            </div>
            <div class="xmas-slots-row" id="xmasSlotsRow">
              ${slots
                .map((s, idx) => {
                  if (s.type === "fixed") {
                    if (s.ch === " ") return `<span class="xmas-word-space"></span>`;
                    return `<span class="xmas-fixed-char">${esc(s.ch)}</span>`;
                  }
                  const filled = Boolean(s.tile);
                  const isSel = selectedSlotIdx === idx;
                  return `
                  <button type="button"
                    class="xmas-slot-tile${filled ? " filled" : ""}${isSel ? " selected" : ""}${solvedCurrent ? " solved" : ""}"
                    data-slot-idx="${idx}"
                    ${filled && !solvedCurrent ? 'draggable="true"' : ""}>
                    ${filled ? esc(s.tile.ch) : ""}
                  </button>
                `;
                })
                .join("")}
            </div>
          </div>

          <div class="xmas-bank-area">
            <div class="xmas-area-label"><span>Jumbled Alphabet Tiles:</span></div>
            <div class="xmas-bank-row" id="xmasBankRow">
              ${
                bank.length === 0
                  ? `<span style="color:var(--text-muted); font-size:12.5px;">${solvedCurrent ? "All letters placed perfectly! ✨" : "All tiles placed — tap any two answer tiles to swap them!"}</span>`
                  : bank
                      .map(
                        (tile, bIdx) => `
                        <button type="button" class="xmas-bank-tile" data-bank-idx="${bIdx}" draggable="true">
                          ${esc(tile.ch)}
                        </button>
                      `
                      )
                      .join("")
              }
            </div>
          </div>

          <div class="xmas-controls-row">
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="xmasShuffleBtn" class="btn-ghost mini-btn" ${solvedCurrent ? "disabled" : ""}>🔀 Shuffle Letters</button>
              <button type="button" id="xmasClearBtn" class="btn-ghost mini-btn" ${solvedCurrent ? "disabled" : ""}>↩️ Clear Row</button>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="xmasPrevBtn" class="btn-ghost mini-btn" ${wordIndex <= 0 ? "disabled" : ""}>◀ Prev</button>
              ${
                wordIndex < deck.length - 1
                  ? `<button type="button" id="xmasNextBtn" class="${solvedCurrent ? "btn-green" : "btn-gold"} mini-btn">${solvedCurrent ? "Next Word ▸" : "Skip ▸"}</button>`
                  : `<button type="button" id="xmasNewRoundBtn" class="btn-green mini-btn">${allDone ? "🎉 Play New Round!" : "🔄 Restart Round"}</button>`
              }
            </div>
          </div>

          <div class="xmas-word-pills">
            ${deck
              .map(
                (w, idx) => `
                <button type="button" class="xmas-dot-btn${idx === wordIndex ? " current" : ""}${solvedIds.has(w.id) ? " done" : ""}" data-jump-word="${idx}" aria-label="Word ${idx + 1}">
                  ${solvedIds.has(w.id) ? "✓" : idx + 1}
                </button>
              `
              )
              .join("")}
          </div>
          ${
            allDone
              ? `
              <div class="xmas-all-done-banner">
                <strong>🎊 MERRY CHRISTMAS! ALL 15 WORDS COMPLETED!</strong>
                <span>Amazing spelling! You completed every Christmas word this round!</span>
              </div>
            `
              : ""
          }
        </div>
      </div>
    `;

    // Click & Drag-and-Drop handlers for Bank Tiles
    container.querySelectorAll("[data-bank-idx]").forEach((btn) => {
      const bIdx = Number(btn.dataset.bankIdx);
      btn.addEventListener("click", () => placeBankTile(bIdx, selectedSlotIdx));
      btn.addEventListener("dragstart", (e) => {
        dragPayload = { from: "bank", idx: bIdx };
        e.dataTransfer?.setData("text/plain", `bank:${bIdx}`);
      });
    });

    // Click & Drag-and-Drop handlers for Answer Slots (tap to swap / return, drag to move/swap!)
    container.querySelectorAll("[data-slot-idx]").forEach((btn) => {
      const sIdx = Number(btn.dataset.slotIdx);
      btn.addEventListener("click", () => {
        if (solvedCurrent) return;
        const slot = slots[sIdx];
        if (selectedSlotIdx === null) {
          if (slot.tile) {
            selectedSlotIdx = sIdx;
            render();
          }
        } else if (selectedSlotIdx === sIdx) {
          // Tapping the same selected tile returns it back to the jumbled bank
          returnSlotToBank(sIdx);
        } else {
          // Tapping another slot swaps or moves the tile there!
          moveOrSwapSlot(selectedSlotIdx, sIdx);
        }
      });
      btn.addEventListener("dragstart", (e) => {
        if (!slots[sIdx]?.tile) return;
        dragPayload = { from: "slot", idx: sIdx };
        e.dataTransfer?.setData("text/plain", `slot:${sIdx}`);
      });
      btn.addEventListener("dragover", (e) => {
        if (!solvedCurrent) e.preventDefault();
      });
      btn.addEventListener("drop", (e) => {
        e.preventDefault();
        if (!dragPayload || solvedCurrent) return;
        if (dragPayload.from === "bank") {
          placeBankTile(dragPayload.idx, sIdx);
        } else if (dragPayload.from === "slot") {
          moveOrSwapSlot(dragPayload.idx, sIdx);
        }
        dragPayload = null;
      });
    });

    const bankRow = container.querySelector("#xmasBankRow");
    bankRow?.addEventListener("dragover", (e) => {
      if (dragPayload?.from === "slot" && !solvedCurrent) e.preventDefault();
    });
    bankRow?.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragPayload?.from === "slot") {
        returnSlotToBank(dragPayload.idx);
      }
      dragPayload = null;
    });

    container.querySelector("#xmasShuffleBtn")?.addEventListener("click", () => {
      bank = shuffleArray(bank);
      playJingle("shuffle");
      render();
    });
    container.querySelector("#xmasClearBtn")?.addEventListener("click", () => {
      slots.forEach((s) => {
        if (s.type === "letter" && s.tile) {
          bank.push(s.tile);
          s.tile = null;
        }
      });
      selectedSlotIdx = null;
      playJingle("remove");
      render();
    });
    container.querySelector("#xmasPrevBtn")?.addEventListener("click", () => loadWordAt(wordIndex - 1));
    container.querySelector("#xmasNextBtn")?.addEventListener("click", () => loadWordAt(wordIndex + 1));
    container.querySelector("#xmasNewRoundBtn")?.addEventListener("click", () => initDeck(true));
    container.querySelectorAll("[data-jump-word]").forEach((btn) => {
      btn.addEventListener("click", () => loadWordAt(Number(btn.dataset.jumpWord)));
    });
  }

  return {
    mount() {
      disposed = false;
      initDeck(false);
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepFrame);
    },
    unmount() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}
