// Core Game State Machine: Strictly Easy->Hard 25-Spot Expedition, Endless Safari,
// Retry Missed, Shiny Hunting, Interactive Field Tools & Full Keyboard Support
class PokeSnapGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.spriteEngine = new SpriteEngine();
    this.audio = new AudioEngine();
    this.vfx = new VFXEngine(this.canvas, this.spriteEngine);

    this.STORAGE_KEY = "pokesnap_qwords_dex_v1";
    this.dexSave = this._loadDex();

    this.polaroid = new PolaroidStudio(this.audio);
    this.pokedexUI = new PokedexUI(this.spriteEngine, this.audio, () => this.dexSave);
    this.reportUI = new ReportUI(this.audio);

    // Campaign / Mode State
    this.mode = "EXPEDITION"; // EXPEDITION | RETRY_MISSED | SAFARI
    this.queue = [];
    this.queueIdx = 0;
    this.spotResults = Array(QUESTION_BANK.length).fill(null); // null | 'pass' | 'miss'
    this.missedIndices = [];
    this.skillStats = {};
    this.runCaptures = [];
    this.runScore = 0;
    this.newEntriesThisRun = 0;

    // Live Encounter State
    this.spotCount = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lastBiome = null;
    this.lastCreatureCode = null;
    this.lastHighTierSpot = -99;
    this.safariTargetBiome = null; // null = follow question biome, or user-selected biome

    this.currentQuestion = null;
    this.currentQuestionIndex = 0;
    this.currentCreature = null;
    this.currentBiome = "forest";
    this.currentIsShiny = false;
    this.phase = "QUIZ_SCAN"; // QUIZ_SCAN | FOCUS_READY | REVIEW_DONE

    this.cluesEnabled = true;
    this.toastTimer = null;
    this.lastFrameTime = performance.now();

    this._buildRouteRail();
    this._bindUI();
    this._bindKeyboard();
    this.polaroid.updateAlbumBadge();
    this.startExpedition();
    this._startLoop();
  }

  _loadDex() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveDex() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.dexSave));
    } catch {}
  }

  _buildRouteRail() {
    const rail = document.getElementById("route-zones");
    rail.innerHTML = "";
    BIOME_ORDER.forEach((bKey) => {
      const cfg = BIOME_CONFIG[bKey];
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "zone-chip";
      chip.dataset.biome = bKey;
      chip.title = `${cfg.name} (Spots ${cfg.spotRange[0]}–${cfg.spotRange[1]})`;

      const [start, end] = cfg.spotRange;
      let dotsHtml = `<span class="zone-dots">`;
      for (let s = start; s <= end; s++) {
        dotsHtml += `<span class="spot-dot" data-spot="${s - 1}"></span>`;
      }
      dotsHtml += `</span>`;

      chip.innerHTML = `<span>${cfg.zoneNo}. ${cfg.shortName}</span>${dotsHtml}`;
      chip.addEventListener("click", () => {
        if (this.mode === "SAFARI") {
          this.safariTargetBiome = bKey;
          this.showToast(`🧭 Fast-traveled to ${cfg.name}!`);
          this._nextSpot();
        } else {
          this.showToast(`Zone ${cfg.zoneNo}: ${cfg.name} (Spots #${start}–#${end})`);
        }
      });
      rail.appendChild(chip);
    });
  }

  _updateRouteRail() {
    const chips = document.querySelectorAll(".zone-chip");
    chips.forEach((chip) => {
      const bKey = chip.dataset.biome;
      const cfg = BIOME_CONFIG[bKey];
      const [start, end] = cfg.spotRange;
      chip.classList.toggle("active", bKey === this.currentBiome);
      chip.classList.toggle("clickable", this.mode === "SAFARI");

      let allDone = true;
      for (let s = start - 1; s < end; s++) {
        const dot = chip.querySelector(`.spot-dot[data-spot="${s}"]`);
        if (!dot) continue;
        dot.classList.remove("current", "pass", "miss");
        if (this.mode === "EXPEDITION" && s === this.currentQuestionIndex) {
          dot.classList.add("current");
        }
        if (this.spotResults[s] === "pass") dot.classList.add("pass");
        else if (this.spotResults[s] === "miss") dot.classList.add("miss");
        else allDone = false;
      }
      chip.classList.toggle("completed", this.mode === "EXPEDITION" && allDone && bKey !== this.currentBiome);
    });

    const modePill = document.getElementById("route-mode-pill");
    if (this.mode === "EXPEDITION") {
      modePill.textContent = `EXPEDITION ${Math.min(this.queueIdx, QUESTION_BANK.length)}/${QUESTION_BANK.length}`;
    } else if (this.mode === "RETRY_MISSED") {
      modePill.textContent = `RETRY ${this.queueIdx}/${this.queue.length}`;
    } else {
      modePill.textContent = `SAFARI • SPOT #${this.spotCount}`;
    }
  }

  _bindUI() {
    document.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._handleAnswer(Number(btn.dataset.index));
      });
    });

    document.getElementById("btn-snap").addEventListener("click", () => this._handleSnapPhoto());
    document.getElementById("btn-next").addEventListener("click", () => this._handleAdvance());

    // Clicking directly on the Viewfinder canvas during FOCUS_READY snaps the photo!
    this.canvas.addEventListener("click", () => {
      if (this.phase === "FOCUS_READY") {
        this._handleSnapPhoto();
      }
    });

    // Interactive Field Tools (Berry & Zoom)
    document.getElementById("btn-berry").addEventListener("click", (e) => {
      e.stopPropagation();
      if (this.vfx.tossBerry()) {
        this.audio.playBerryToss();
        document.getElementById("btn-berry").disabled = true;
        this.showToast("🍎 Golden Berry tossed! Focus ring slowed + Pose Bonus!");
      }
    });

    document.getElementById("btn-zoom").addEventListener("click", (e) => {
      e.stopPropagation();
      const zoomed = this.vfx.toggleZoom();
      this.audio.playZoomClick(zoomed);
      const zBtn = document.getElementById("btn-zoom");
      zBtn.classList.toggle("active", zoomed);
      zBtn.textContent = zoomed ? "🔭 1.35×" : "🔭 1.0×";
    });

    // Clue Highlight Toggle
    document.getElementById("btn-toggle-clues").addEventListener("click", () => {
      this.cluesEnabled = !this.cluesEnabled;
      document.body.classList.toggle("clues-off", !this.cluesEnabled);
      const btn = document.getElementById("btn-toggle-clues");
      btn.classList.toggle("active", this.cluesEnabled);
      btn.textContent = this.cluesEnabled ? "💡 CLUES: ON" : "💡 CLUES: OFF";
    });

    // Audio Controls
    document.getElementById("btn-mute").addEventListener("click", () => {
      const muted = this.audio.toggleMute();
      document.getElementById("btn-mute").textContent = muted ? "🔇" : "🔊";
    });

    document.getElementById("volume-slider").addEventListener("input", (e) => {
      this.audio.unlock();
      this.audio.setVolume(Number(e.target.value) / 100);
    });

    // Polaroid Modal Actions
    document.getElementById("btn-reveal-cry").addEventListener("click", () => {
      if (this.currentCreature) this.audio.playCreatureCry(this.currentCreature);
    });

    document.getElementById("btn-continue").addEventListener("click", () => {
      document.getElementById("photo-modal").classList.add("hidden");
    });
  }

  _bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      // Close modals with Escape
      if (e.key === "Escape") {
        ["photo-modal", "pokedex-modal", "album-modal", "guide-modal", "report-modal"].forEach((id) => {
          document.getElementById(id).classList.add("hidden");
        });
        return;
      }

      const anyModalOpen = ["pokedex-modal", "album-modal", "guide-modal", "report-modal"].some(
        (id) => !document.getElementById(id).classList.contains("hidden")
      );
      if (anyModalOpen) return;

      const photoOpen = !document.getElementById("photo-modal").classList.contains("hidden");
      if (photoOpen) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          document.getElementById("photo-modal").classList.add("hidden");
        }
        return;
      }

      const k = e.key.toLowerCase();
      if (this.phase === "QUIZ_SCAN") {
        const map = { "1": 0, "a": 0, "2": 1, "b": 1, "3": 2, "c": 2, "4": 3, "d": 3 };
        if (map[k] !== undefined) {
          e.preventDefault();
          this._handleAnswer(map[k]);
        }
      } else if (this.phase === "FOCUS_READY") {
        if (e.key === " ") {
          e.preventDefault();
          this._handleSnapPhoto();
        } else if (k === "b") {
          document.getElementById("btn-berry").click();
        } else if (k === "z") {
          document.getElementById("btn-zoom").click();
        }
      } else if (this.phase === "REVIEW_DONE") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this._handleAdvance();
        }
      }
    });
  }

  // Starts the 25-Question Easy-to-Hard Campaign strictly in order 1 -> 25!
  startExpedition() {
    this.mode = "EXPEDITION";
    this.queue = QUESTION_BANK.map((_, i) => i); // STRICT EASY -> HARD ORDER!
    this.queueIdx = 0;
    this.spotResults = Array(QUESTION_BANK.length).fill(null);
    this.missedIndices = [];
    this.skillStats = {};
    this.runCaptures = [];
    this.runScore = 0;
    this.newEntriesThisRun = 0;
    this.spotCount = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lastBiome = null;
    this.safariTargetBiome = null;

    this._nextSpot();
  }

  startRetryMissed() {
    if (this.missedIndices.length === 0) {
      this.startExpedition();
      return;
    }
    this.mode = "RETRY_MISSED";
    this.queue = [...this.missedIndices].sort((a, b) => a - b);
    this.queueIdx = 0;
    this.missedIndices = [];
    this.skillStats = {};
    this.runCaptures = [];
    this.runScore = 0;
    this.newEntriesThisRun = 0;
    this.lastBiome = null;
    this.showToast("🔁 Retrying missed Question Words spots!");
    this._nextSpot();
  }

  startEndlessSafari() {
    this.mode = "SAFARI";
    this.queue = this._shuffledIndices();
    this.queueIdx = 0;
    this.safariTargetBiome = null;
    this.showToast("🌿 Endless Safari Mode! Click any Zone in the top rail to fast-travel!");
    this._nextSpot();
  }

  _shuffledIndices() {
    const arr = QUESTION_BANK.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  _rollEncounter(biomeKey, difficulty) {
    const biomeCfg = BIOME_CONFIG[biomeKey] || BIOME_CONFIG.forest;
    const isBoss = difficulty === "boss";

    // Boss finale guarantees Tier 5, 6, or 7 Apex Encounter!
    let pool = POKEMON_ROSTER.filter((p) => {
      if (isBoss) return p.tier >= 5;
      return p.biome === biomeKey || p.tier >= 6;
    });
    if (pool.length === 0) pool = POKEMON_ROSTER;

    const diffMult = {
      easy:   { 1: 1.4, 2: 1.25, 3: 0.75, 4: 0.35, 5: 0.12, 6: 0.08, 7: 0.05 },
      normal: { 1: 1.1, 2: 1.2,  3: 1.15, 4: 0.75, 5: 0.35, 6: 0.2,  7: 0.1  },
      medium: { 1: 0.6, 2: 0.95, 3: 1.4,  4: 1.45, 5: 0.85, 6: 0.55, 7: 0.25 },
      hard:   { 1: 0.2, 2: 0.45, 3: 1.15, 4: 2.2,  5: 2.4,  6: 2.0,  7: 0.9  },
      master: { 1: 0.05,2: 0.18, 3: 0.65, 4: 1.9,  5: 3.5,  6: 3.5,  7: 2.1  },
      boss:   { 1: 0,   2: 0,    3: 0,    4: 0,    5: 1.6,  6: 1.4,  7: 0.45 }
    }[difficulty] || {};

    const streakBoost = 1 + Math.min(this.streak, 10) * 0.1;
    const preventDoubleApex = !isBoss && (this.spotCount - this.lastHighTierSpot) <= 1;

    const weights = pool.map((entry) => {
      const tierInfo = RARITY_TIERS[entry.tier];
      const sameTierCount = pool.filter((p) => p.tier === entry.tier).length || 1;
      let w = (tierInfo.weight / sameTierCount) * (biomeCfg.tierBias[entry.tier] || 1) * (diffMult[entry.tier] || 1);

      // Prefer creatures native to the biome over wandering mythicals
      if (entry.biome !== biomeKey && !isBoss) w *= 0.22;

      // Reward high streaks with rarer wildlife!
      if (entry.tier >= 4) w *= streakBoost;

      // Slight uncaptured Pokédex discovery luck boost!
      if (!this.dexSave[entry.code]) w *= 1.38;

      // Avoid immediate back-to-back identical species
      if (entry.code === this.lastCreatureCode) w *= 0.12;
      if (preventDoubleApex && entry.tier >= 5) w *= 0.15;

      return Math.max(0.01, w);
    });

    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let chosen = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosen = pool[i];
        break;
      }
    }

    if (chosen.tier >= 5) this.lastHighTierSpot = this.spotCount;
    this.lastCreatureCode = chosen.code;

    // Roll Shiny odds (base 4.5%, boosted by streak & rare lures!)
    let shinyChance = 0.045;
    if (this.streak >= 3) shinyChance += Math.min(0.08, (this.streak - 2) * 0.015);
    if (difficulty === "master" || difficulty === "boss") shinyChance += 0.045;
    const isShiny = Math.random() < shinyChance;

    return { entry: chosen, isShiny };
  }

  _nextSpot() {
    if (this.mode === "SAFARI" && this.queueIdx >= this.queue.length) {
      this.queue = this._shuffledIndices();
      this.queueIdx = 0;
    }

    if (this.queueIdx >= this.queue.length) {
      this._openReport();
      return;
    }

    this.spotCount++;
    this.phase = "QUIZ_SCAN";
    this.currentQuestionIndex = this.queue[this.queueIdx++];
    this.currentQuestion = QUESTION_BANK[this.currentQuestionIndex];

    const biomeKey = (this.mode === "SAFARI" && this.safariTargetBiome)
      ? this.safariTargetBiome
      : this.currentQuestion.biome;

    this.currentBiome = biomeKey;
    const rolled = this._rollEncounter(biomeKey, this.currentQuestion.difficulty);
    this.currentCreature = rolled.entry;
    this.currentIsShiny = rolled.isShiny;

    // Apply Dynamic Biome Theme & Adaptive Soundtrack
    document.body.dataset.biome = biomeKey;
    this.audio.setBiome(biomeKey);
    this.vfx.setEncounter(this.currentCreature, biomeKey, this.currentQuestion.difficulty, this.currentIsShiny);

    if (this.lastBiome !== biomeKey) {
      this._showZoneBanner(biomeKey, this.currentQuestion.difficulty === "boss");
      if (this.spotCount > 1) this.audio.playZoneTransition();
      this.lastBiome = biomeKey;
    } else if (this.spotCount > 1) {
      this.audio.playRustle(biomeKey);
    }

    this._resetFieldTools();
    this._updateHUD();
    this._updateRouteRail();
    this._renderQuestion();
  }

  _showZoneBanner(biomeKey, isBoss = false) {
    const cfg = BIOME_CONFIG[biomeKey];
    const banner = document.getElementById("zone-banner");
    document.getElementById("zb-kicker").textContent = isBoss
      ? "✦ EXPEDITION FINALE ✦"
      : `ZONE ${cfg.zoneNo} // ${cfg.lureLabel}`;
    document.getElementById("zb-title").textContent = cfg.name;
    document.getElementById("zb-sub").textContent = cfg.subtitle;

    banner.classList.remove("show");
    void banner.offsetWidth;
    banner.classList.add("show");
  }

  _resetFieldTools() {
    document.getElementById("vf-tools").classList.add("hidden");
    const berryBtn = document.getElementById("btn-berry");
    berryBtn.disabled = false;
    const zoomBtn = document.getElementById("btn-zoom");
    zoomBtn.classList.remove("active");
    zoomBtn.textContent = "🔭 1.0×";
  }

  _renderQuestion() {
    const q = this.currentQuestion;
    const biomeCfg = BIOME_CONFIG[this.currentBiome];
    const diff = q.difficulty;

    document.getElementById("vf-biome-label").textContent = biomeCfg.name;
    const statusEl = document.getElementById("vf-status-text");
    statusEl.className = "status-text";
    if (diff === "boss") {
      statusEl.textContent = "✦ APEX LEGENDARY SIGNAL AT THE SUMMIT!";
      statusEl.classList.add("boss-alert");
    } else if (diff === "hard" || diff === "master") {
      statusEl.textContent = "★ RARE SIGNAL DETECTED IN COVER!";
    } else {
      statusEl.textContent = "SOMETHING IS MOVING IN COVER...";
    }
    document.getElementById("vf-timing-badge").classList.add("hidden");

    // Question Meta Bar
    const spotLabel = this.mode === "EXPEDITION"
      ? `SPOT #${q.id} / ${QUESTION_BANK.length}`
      : `SPOT #${this.spotCount} (Q${q.id})`;
    document.getElementById("q-number").textContent = spotLabel;

    const diffMeta = {
      easy:   { text: "LEVEL 1 • EASY",                cls: "" },
      normal: { text: "LEVEL 2 • STANDARD+",           cls: "" },
      medium: { text: "LEVEL 3 • MEDIUM LURE",         cls: "medium" },
      hard:   { text: "★ LEVEL 4 • RARE LURE BOOST",   cls: "hard" },
      master: { text: "★★ LEVEL 5 • LEGENDARY LURE",   cls: "master" },
      boss:   { text: "✦ FINAL BOSS • APEX ENCOUNTER", cls: "boss" }
    }[diff] || { text: "STANDARD LURE", cls: "" };

    const diffBadge = document.getElementById("q-difficulty");
    diffBadge.textContent = diffMeta.text;
    diffBadge.className = `diff-badge ${diffMeta.cls}`;

    const qBox = document.getElementById("question-box");
    qBox.classList.toggle("boss-box", Boolean(q.isBoss));

    // Render Dialogue or Boss Title
    const dlg = document.getElementById("dialogue-container");
    if (q.isBoss) {
      dlg.innerHTML = `<p class="boss-prompt-title">🏆 Final Challenge: ${q.promptTitle.replace("CORRECT", '<span class="hl">CORRECT</span>')}</p>`;
    } else {
      const formattedA = q.lineA.replace("______", `<span id="active-blank" class="blank-slot">______</span>`);
      const formattedB = (q.highlight && q.lineB.includes(q.highlight))
        ? q.lineB.replace(q.highlight, `<span class="hl">${q.highlight}</span>`)
        : q.lineB;

      // Also highlight clue if it appears in lineA (e.g. "apples or oranges")
      const finalA = (q.highlight && formattedA.includes(q.highlight))
        ? formattedA.replace(q.highlight, `<span class="hl">${q.highlight}</span>`)
        : formattedA;

      dlg.innerHTML = `
        <div class="dialogue-row"><span class="speaker-tag sp-a">A</span><span class="dialogue-line">${finalA}</span></div>
        <div class="dialogue-row"><span class="speaker-tag sp-b">B</span><span class="dialogue-line">${formattedB}</span></div>
      `;
    }

    // Render 4 Options
    const grid = document.getElementById("options-grid");
    grid.classList.toggle("boss-options", Boolean(q.isBoss));

    const optionBtns = document.querySelectorAll(".option-btn");
    optionBtns.forEach((btn, idx) => {
      btn.disabled = false;
      btn.classList.remove("correct", "wrong");
      const labelEl = btn.querySelector(".opt-label");
      const opt = q.options[idx];
      if (q.isBoss && typeof opt === "object") {
        labelEl.innerHTML = `
          <div class="boss-opt-lines">
            <span><strong>A:</strong> ${opt.a}</span>
            <span><strong>B:</strong> ${opt.b}</span>
          </div>
        `;
      } else {
        labelEl.textContent = opt;
      }
    });

    document.getElementById("explanation-box").classList.add("hidden");
    document.getElementById("btn-snap").disabled = true;

    const nextBtn = document.getElementById("btn-next");
    nextBtn.disabled = true;
    nextBtn.classList.remove("finish-mode");
    nextBtn.innerHTML = `NEXT SPOT ▶ <span class="kbd-hint">ENTER</span>`;

    this._updateFocusMeter(0, false);
  }

  _handleAnswer(selectedIndex) {
    if (this.phase !== "QUIZ_SCAN") return;
    this.audio.unlock();

    const q = this.currentQuestion;
    const optionBtns = document.querySelectorAll(".option-btn");
    optionBtns.forEach((b) => (b.disabled = true));

    // Track per-skill analytics
    if (!this.skillStats[q.skill]) this.skillStats[q.skill] = { correct: 0, total: 0 };
    this.skillStats[q.skill].total++;

    const blankEl = document.getElementById("active-blank");
    const correctLabel = q.isBoss ? "" : q.options[q.answer];

    if (selectedIndex === q.answer) {
      optionBtns[selectedIndex].classList.add("correct");
      if (blankEl) {
        blankEl.textContent = correctLabel;
        blankEl.classList.add("filled-correct");
      }

      this.skillStats[q.skill].correct++;
      if (this.mode === "EXPEDITION") this.spotResults[this.currentQuestionIndex] = "pass";

      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      this.audio.setStreak(this.streak);
      this.audio.playLockOn(this.currentCreature.tier, this.currentIsShiny);

      setTimeout(() => {
        this.audio.playCreatureCry(this.currentCreature);
      }, 240);

      this.phase = "FOCUS_READY";
      this.vfx.revealCreature();

      const statusEl = document.getElementById("vf-status-text");
      statusEl.className = "status-text";
      if (this.currentCreature.tier === 7) {
        statusEl.textContent = "✨ A COSMIC STARLIGHT VISITOR APPEARED! ✨";
        statusEl.classList.add("boss-alert");
      } else if (this.currentIsShiny) {
        statusEl.textContent = `✨ RARE SHINY ${this.currentCreature.name.toUpperCase()} APPEARED! ✨`;
        statusEl.classList.add("shiny-alert");
      } else {
        statusEl.textContent = `WILD ${this.currentCreature.name.toUpperCase()} APPEARED!`;
      }

      document.getElementById("vf-timing-badge").classList.remove("hidden");
      document.getElementById("vf-tools").classList.remove("hidden");
      document.getElementById("btn-snap").disabled = false;
      document.getElementById("btn-next").disabled = true;

      this._updateHUD();
      this._updateRouteRail();
    } else {
      optionBtns[selectedIndex].classList.add("wrong");
      optionBtns[q.answer].classList.add("correct");
      if (blankEl) {
        blankEl.textContent = correctLabel;
        blankEl.classList.add("filled-reveal");
      }

      if (this.mode === "EXPEDITION") this.spotResults[this.currentQuestionIndex] = "miss";
      if (!this.missedIndices.includes(this.currentQuestionIndex)) {
        this.missedIndices.push(this.currentQuestionIndex);
      }

      this.streak = 0;
      this.audio.setStreak(0);
      this.audio.playWrong();

      this.phase = "REVIEW_DONE";
      const statusEl = document.getElementById("vf-status-text");
      statusEl.className = "status-text";
      statusEl.textContent = "IT SLIPPED BACK INTO COVER!";

      this._showExplanation(q, false);

      document.getElementById("btn-snap").disabled = true;
      this._enableAdvanceButton();
      this._updateHUD();
      this._updateRouteRail();
    }
  }

  _showExplanation(q, isSuccess) {
    const box = document.getElementById("explanation-box");
    box.classList.remove("hidden", "success-note");
    if (isSuccess) box.classList.add("success-note");
    document.getElementById("explanation-pill").textContent = isSuccess
      ? `✓ ${q.skill.toUpperCase()}`
      : `FIELD NOTE • ${q.skill.toUpperCase()}`;
    document.getElementById("explanation-text").textContent = q.explanation;
  }

  _enableAdvanceButton() {
    const nextBtn = document.getElementById("btn-next");
    nextBtn.disabled = false;
    const isEndOfRun = (this.mode === "EXPEDITION" || this.mode === "RETRY_MISSED") && this.queueIdx >= this.queue.length;
    if (isEndOfRun) {
      nextBtn.classList.add("finish-mode");
      nextBtn.innerHTML = `🏆 EXPEDITION REPORT <span class="kbd-hint">ENTER</span>`;
    } else {
      nextBtn.classList.remove("finish-mode");
      nextBtn.innerHTML = `NEXT SPOT ▶ <span class="kbd-hint">ENTER</span>`;
    }
  }

  _handleSnapPhoto() {
    if (this.phase !== "FOCUS_READY") return;
    this.phase = "REVIEW_DONE";

    const accuracy = this.vfx.getFocusAccuracy();
    const berryUsed = this.vfx.berryBoosted;
    const zoomed = this.vfx.zoomed;
    const tierInfo = RARITY_TIERS[this.currentCreature.tier];

    this.vfx.triggerHitStop(0.075);
    this.audio.playShutterAndReveal(this.currentCreature.tier, this.currentIsShiny);

    // Mechanical Shutter Curtain + Xenon Flash
    const curtain = document.getElementById("shutter-curtain");
    curtain.classList.remove("snap");
    void curtain.offsetWidth;
    curtain.classList.add("snap");

    const flash = document.getElementById("flash-overlay");
    flash.classList.remove("active");
    void flash.offsetWidth;
    flash.classList.add("active");

    // 5-Axis Professor Photo Score
    const poseScore = Math.round(780 + Math.random() * 220 + (berryUsed ? 250 : 0));
    const timingScore = Math.round(accuracy * 1250);
    const bonusScore = this.streak * 80 + (zoomed ? 120 : 0);
    const effectiveMult = tierInfo.multiplier * (this.currentIsShiny ? 1.75 : 1.0);
    const totalScore = Math.round((poseScore + timingScore + bonusScore) * effectiveMult);

    let grade = "B";
    if (accuracy >= 0.93 || (accuracy >= 0.87 && berryUsed)) grade = "SSS+";
    else if (accuracy >= 0.84) grade = "SS";
    else if (accuracy >= 0.72) grade = "S";
    else if (accuracy >= 0.56) grade = "A";

    const code = this.currentCreature.code;
    const prev = this.dexSave[code] || { count: 0, bestScore: 0, bestGrade: "B", shinyCaught: false };
    const isNew = !this.dexSave[code];
    const gradeRank = { "B": 1, "A": 2, "S": 3, "SS": 4, "SSS+": 5 };

    if (isNew) this.newEntriesThisRun++;
    this.runScore += totalScore;

    this.dexSave[code] = {
      count: prev.count + 1,
      bestScore: Math.max(prev.bestScore, totalScore),
      bestGrade: gradeRank[grade] >= gradeRank[prev.bestGrade] ? grade : prev.bestGrade,
      shinyCaught: prev.shinyCaught || this.currentIsShiny
    };
    this._saveDex();
    this._updateHUD();

    document.getElementById("vf-timing-badge").classList.add("hidden");
    document.getElementById("vf-tools").classList.add("hidden");
    document.getElementById("btn-snap").disabled = true;
    this._showExplanation(this.currentQuestion, true);
    this._enableAdvanceButton();

    setTimeout(() => {
      const polaroidCanvas = document.getElementById("polaroid-canvas");
      this.vfx.capturePolaroidSnapshot(polaroidCanvas);

      let dataUrl = null;
      let isFallbackThumb = false;
      try {
        dataUrl = polaroidCanvas.toDataURL("image/jpeg", 0.88);
      } catch {
        // Browser file:// origin taints canvas export; fall back to clean sprite thumbnail for Album/Report
        isFallbackThumb = true;
        if (code === "060") {
          const kirbyCanvas = this.spriteEngine.getStaticSprite("060", true, this.currentIsShiny);
          dataUrl = kirbyCanvas ? kirbyCanvas.toDataURL("image/png") : "";
        } else {
          dataUrl = `assets/pokemon/${code}${this.currentIsShiny ? "_shiny" : ""}.png`;
        }
      }

      const capture = {
        entry: this.currentCreature,
        isShiny: this.currentIsShiny,
        isNew,
        biomeKey: this.currentBiome,
        accuracy,
        zoomed,
        berryUsed,
        grade,
        scoreData: { poseScore, timingScore, bonusScore, effectiveMult, totalScore },
        dataUrl,
        isFallbackThumb
      };
      this.runCaptures.push(capture);
      this.polaroid.presentCapture(capture);
    }, 155);
  }

  _handleAdvance() {
    if (this.phase !== "REVIEW_DONE") return;
    if ((this.mode === "EXPEDITION" || this.mode === "RETRY_MISSED") && this.queueIdx >= this.queue.length) {
      this._openReport();
    } else {
      this._nextSpot();
    }
  }

  _openReport() {
    const total = this.queue.length;
    const correctCount = Object.values(this.skillStats).reduce((s, v) => s + v.correct, 0);
    this.reportUI.openExpeditionReport(
      {
        totalQuestions: total,
        correctCount,
        runScore: this.runScore,
        bestStreak: this.bestStreak,
        newEntriesCount: this.newEntriesThisRun,
        skillStats: this.skillStats,
        runCaptures: this.runCaptures,
        missedIndices: this.missedIndices
      },
      {
        onRetryMissed: () => this.startRetryMissed(),
        onStartSafari: () => this.startEndlessSafari(),
        onRestartExpedition: () => this.startExpedition()
      }
    );
  }

  _updateHUD() {
    const caughtCount = Object.keys(this.dexSave).length;
    const shinyCount = Object.values(this.dexSave).filter((r) => r.shinyCaught).length;
    document.getElementById("hud-dex-count").textContent = caughtCount;
    document.getElementById("hud-dex-total").textContent = POKEMON_ROSTER.length;
    document.getElementById("hud-shiny-count").textContent = shinyCount;
    document.getElementById("hud-streak").textContent = `x${this.streak}`;
    document.getElementById("hud-score").textContent = this.runScore.toLocaleString();

    const streakPill = document.getElementById("streak-pill");
    streakPill.classList.toggle("hot", this.streak >= 3 && this.streak < 6);
    streakPill.classList.toggle("blazing", this.streak >= 6);
  }

  _updateFocusMeter(quality, active) {
    const fill = document.getElementById("focus-meter-fill");
    const label = document.getElementById("focus-meter-label");
    if (!fill || !label) return;
    if (!active) {
      fill.style.width = "0%";
      label.textContent = "AWAITING SUBJECT";
      label.classList.remove("sweet");
      return;
    }
    const pct = Math.round(quality * 100);
    fill.style.width = `${pct}%`;
    if (quality >= 0.84) {
      label.textContent = "★ GOLD SWEET SPOT — SNAP! ★";
      label.classList.add("sweet");
    } else if (quality >= 0.65) {
      label.textContent = `FOCUS LOCK: ${pct}% (GREAT)`;
      label.classList.remove("sweet");
    } else {
      label.textContent = `TRACKING FOCUS: ${pct}%`;
      label.classList.remove("sweet");
    }
  }

  showToast(message) {
    const el = document.getElementById("toast-banner");
    el.textContent = message;
    el.classList.add("visible");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove("visible"), 2600);
  }

  _startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.vfx.update(dt);
      this.vfx.render(true);

      if (this.phase === "FOCUS_READY") {
        this._updateFocusMeter(this.vfx.focusQuality, true);
      }

      if (this.pokedexUI.isOpen()) {
        this.pokedexUI.renderDetailFrame(now / 1000);
      }

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.game = new PokeSnapGame();
});
