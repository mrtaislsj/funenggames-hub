// Core Game State Machine, Hard-Question Rarity Boost & Persistent 31-Entry Pokédex
class PokeSnapGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.spriteEngine = new SpriteEngine();
    this.audio = new AudioEngine();
    this.vfx = new VFXEngine(this.canvas, this.spriteEngine);

    this.STORAGE_KEY = "pokesnap_16bit_dex_v1";
    this.dexSave = this._loadDex();

    this.questionOrder = [];
    this.questionPtr = 0;
    this.spotCount = 0;
    this.streak = 0;
    this.lastHighTierTime = -99;

    this.currentQuestion = null;
    this.currentCreature = null;
    this.phase = "QUIZ_SCAN"; // QUIZ_SCAN | FOCUS_READY | REVIEW_DONE

    this.selectedDexCode = "008";
    this.activeFilter = "all";
    this.lastFrameTime = performance.now();

    this._bindUI();
    this._nextSpot();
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
    } catch {
      // Ignore storage quota issues
    }
  }

  _bindUI() {
    document.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.index);
        this._handleAnswer(idx);
      });
    });

    document.getElementById("btn-snap").addEventListener("click", () => this._handleSnapPhoto());
    document.getElementById("btn-next").addEventListener("click", () => this._nextSpot());

    document.getElementById("btn-mute").addEventListener("click", () => {
      const muted = this.audio.toggleMute();
      document.getElementById("btn-mute").textContent = muted ? "🔇" : "🔊";
    });

    document.getElementById("volume-slider").addEventListener("input", (e) => {
      this.audio.unlock();
      this.audio.setVolume(Number(e.target.value) / 100);
    });

    document.getElementById("btn-reveal-cry").addEventListener("click", () => {
      if (this.currentCreature) this.audio.playCreatureCry(this.currentCreature.cry);
    });

    document.getElementById("btn-continue").addEventListener("click", () => {
      document.getElementById("photo-modal").classList.add("hidden");
    });

    document.getElementById("btn-open-dex").addEventListener("click", () => this._openPokedex());
    document.getElementById("btn-close-dex").addEventListener("click", () => {
      document.getElementById("pokedex-modal").classList.add("hidden");
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeFilter = btn.dataset.filter;
        this._renderPokedexGrid();
      });
    });

    document.getElementById("btn-detail-cry").addEventListener("click", () => {
      const entry = POKEMON_ROSTER.find((p) => p.code === this.selectedDexCode);
      if (entry && this.dexSave[entry.code]) {
        this.audio.playCreatureCry(entry.cry);
      }
    });
  }

  _drawNextQuestion() {
    if (this.questionPtr >= this.questionOrder.length) {
      this.questionOrder = QUESTION_BANK.map((_, i) => i);
      for (let i = this.questionOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.questionOrder[i], this.questionOrder[j]] = [this.questionOrder[j], this.questionOrder[i]];
      }
      this.questionPtr = 0;
    }
    return QUESTION_BANK[this.questionOrder[this.questionPtr++]];
  }

  _rollEncounter(difficulty) {
    const isHard = difficulty === "hard";
    const preventBackToBackUltra = (this.spotCount - this.lastHighTierTime) <= 1;

    const hardMultipliers = {
      1: 0.45,
      2: 0.85,
      3: 1.8,
      4: 2.6,
      5: 3.4,
      6: 4.2,
      7: 4.5
    };

    const weights = POKEMON_ROSTER.map((entry) => {
      const tierInfo = RARITY_TIERS[entry.tier];
      const tierMembers = POKEMON_ROSTER.filter((p) => p.tier === entry.tier).length;
      let w = tierInfo.weight / tierMembers;

      if (isHard) {
        w *= hardMultipliers[entry.tier] || 1;
      }
      if (preventBackToBackUltra && entry.tier >= 5) {
        w *= 0.1;
      }
      return w;
    });

    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < POKEMON_ROSTER.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        if (POKEMON_ROSTER[i].tier >= 5) this.lastHighTierTime = this.spotCount;
        return POKEMON_ROSTER[i];
      }
    }
    return POKEMON_ROSTER[0];
  }

  _nextSpot() {
    this.spotCount++;
    this.phase = "QUIZ_SCAN";
    this.currentQuestion = this._drawNextQuestion();
    this.currentCreature = this._rollEncounter(this.currentQuestion.difficulty);

    this.vfx.setEncounter(this.currentCreature, this.currentQuestion.difficulty === "hard");
    if (this.spotCount > 1) this.audio.playRustle();

    this._updateHUD();
    this._renderQuestion();
  }

  _renderQuestion() {
    const q = this.currentQuestion;
    const biomeCfg = BIOME_CONFIG[this.currentCreature.biome];
    const isHard = q.difficulty === "hard";

    document.getElementById("vf-biome-tag").textContent = biomeCfg.name;
    document.getElementById("vf-status-text").textContent = isHard
      ? "★ RARE SIGNAL DETECTED IN COVER!"
      : "SOMETHING IS MOVING IN COVER...";
    document.getElementById("vf-timing-badge").classList.add("hidden");

    document.getElementById("q-number").textContent = `SPOT #${this.spotCount}`;
    const diffBadge = document.getElementById("q-difficulty");
    diffBadge.textContent = isHard ? "★ RARE LURE PROMPT (BOOSTED ODDS)" : "STANDARD LURE";
    diffBadge.classList.toggle("hard", isHard);

    const promptEl = document.getElementById("question-text");
    if (q.highlight && q.prompt.includes(q.highlight)) {
      promptEl.innerHTML = q.prompt.replace(
        q.highlight,
        `<span class="hl">${q.highlight}</span>`
      );
    } else {
      promptEl.textContent = q.prompt;
    }

    const hasLongOptions = q.options.some((opt) => opt.length > 26);
    const grid = document.getElementById("options-grid");
    grid.classList.toggle("long-options", hasLongOptions);

    const optionBtns = document.querySelectorAll(".option-btn");
    optionBtns.forEach((btn, idx) => {
      btn.disabled = false;
      btn.classList.remove("correct", "wrong");
      btn.querySelector(".opt-label").textContent = q.options[idx];
    });

    document.getElementById("explanation-box").classList.add("hidden");
    document.getElementById("btn-snap").disabled = true;
    document.getElementById("btn-next").disabled = true;
  }

  _handleAnswer(selectedIndex) {
    if (this.phase !== "QUIZ_SCAN") return;
    this.audio.unlock();

    const q = this.currentQuestion;
    const optionBtns = document.querySelectorAll(".option-btn");
    optionBtns.forEach((b) => (b.disabled = true));

    if (selectedIndex === q.answer) {
      optionBtns[selectedIndex].classList.add("correct");
      this.streak++;
      this.audio.setStreak(this.streak);
      this.audio.playLockOn(this.currentCreature.tier);

      setTimeout(() => {
        this.audio.playCreatureCry(this.currentCreature.cry);
      }, 220);

      this.phase = "FOCUS_READY";
      this.vfx.revealCreature();

      document.getElementById("vf-status-text").textContent =
        this.currentCreature.tier === 7
          ? "✨ A STARLIGHT VISITOR APPEARED! ✨"
          : `WILD ${this.currentCreature.name.toUpperCase()} APPEARED!`;

      document.getElementById("vf-timing-badge").classList.remove("hidden");
      document.getElementById("btn-snap").disabled = false;
      document.getElementById("btn-next").disabled = true;
      this._updateHUD();
    } else {
      optionBtns[selectedIndex].classList.add("wrong");
      optionBtns[q.answer].classList.add("correct");
      this.streak = 0;
      this.audio.setStreak(0);
      this.audio.playWrong();

      this.phase = "REVIEW_DONE";
      document.getElementById("vf-status-text").textContent = "IT SLIPPED BACK INTO COVER!";
      document.getElementById("explanation-title").textContent = "Field Note:";
      document.getElementById("explanation-text").textContent = q.explanation;
      document.getElementById("explanation-box").classList.remove("hidden");

      document.getElementById("btn-snap").disabled = true;
      document.getElementById("btn-next").disabled = false;
      this._updateHUD();
    }
  }

  _handleSnapPhoto() {
    if (this.phase !== "FOCUS_READY") return;
    this.phase = "REVIEW_DONE";

    const accuracy = this.vfx.getFocusAccuracy();
    const tierInfo = RARITY_TIERS[this.currentCreature.tier];

    this.vfx.triggerHitStop(0.07);
    this.audio.playShutterAndReveal(this.currentCreature.tier);

    const flash = document.getElementById("flash-overlay");
    flash.classList.remove("active");
    void flash.offsetWidth;
    flash.classList.add("active");

    const poseScore = Math.round(780 + Math.random() * 220);
    const timingScore = Math.round(accuracy * 1200);
    const streakBonus = this.streak * 75;
    const totalScore = Math.round((poseScore + timingScore + streakBonus) * tierInfo.multiplier);

    let grade = "B";
    if (accuracy >= 0.94) grade = "SSS+";
    else if (accuracy >= 0.85) grade = "SS";
    else if (accuracy >= 0.72) grade = "S";
    else if (accuracy >= 0.55) grade = "A";

    const code = this.currentCreature.code;
    const isNew = !this.dexSave[code];
    const prev = this.dexSave[code] || { count: 0, bestScore: 0, bestGrade: "B" };
    const gradeRank = { "B": 1, "A": 2, "S": 3, "SS": 4, "SSS+": 5 };

    this.dexSave[code] = {
      count: prev.count + 1,
      bestScore: Math.max(prev.bestScore, totalScore),
      bestGrade: gradeRank[grade] >= gradeRank[prev.bestGrade] ? grade : prev.bestGrade
    };
    this._saveDex();
    this._updateHUD();
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("funeng:complete", {
          detail: {
            source: isNew ? "New snapshot!" : "Snapshot",
            score: totalScore,
            points: isNew ? 10 : 5,
            cooldownMs: 1000
          }
        })
      );
    }

    document.getElementById("vf-timing-badge").classList.add("hidden");
    document.getElementById("btn-snap").disabled = true;
    document.getElementById("btn-next").disabled = false;

    setTimeout(() => {
      const polaroidCanvas = document.getElementById("polaroid-canvas");
      this.vfx.capturePolaroidSnapshot(polaroidCanvas);

      const card = document.getElementById("polaroid-card");
      card.classList.toggle("tier-cosmic", this.currentCreature.tier === 7);

      document.getElementById("reveal-dex-no").textContent = `#${this.currentCreature.code}`;
      const badge = document.getElementById("reveal-rarity");
      badge.textContent = tierInfo.name;
      badge.className = `rarity-badge tier-${this.currentCreature.tier}`;

      document.getElementById("reveal-new-tag").classList.toggle("hidden", !isNew);
      document.getElementById("grade-stamp").textContent = grade;
      document.getElementById("reveal-name").textContent = this.currentCreature.name.toUpperCase();
      document.getElementById("reveal-score").textContent = `${totalScore.toLocaleString()} PTS`;
      document.getElementById("reveal-breakdown").textContent =
        `Pose: ${poseScore} • Timing: ${timingScore} • ${tierInfo.name} ×${tierInfo.multiplier}`;
      document.getElementById("reveal-notes").textContent = this.currentCreature.notes;

      document.getElementById("photo-modal").classList.remove("hidden");
    }, 140);
  }

  _updateHUD() {
    const caughtCount = Object.keys(this.dexSave).length;
    document.getElementById("hud-dex-count").textContent = caughtCount;
    document.getElementById("hud-streak").textContent = `x${this.streak}`;
  }

  _openPokedex() {
    const caughtCount = Object.keys(this.dexSave).length;
    document.getElementById("dex-modal-count").textContent = caughtCount;
    this._renderPokedexGrid();
    this._selectDexEntry(this.selectedDexCode);
    document.getElementById("pokedex-modal").classList.remove("hidden");
  }

  _renderPokedexGrid() {
    const grid = document.getElementById("dex-grid");
    grid.innerHTML = "";

    const filtered = POKEMON_ROSTER.filter((entry) => {
      const caught = Boolean(this.dexSave[entry.code]);
      if (this.activeFilter === "caught") return caught;
      if (this.activeFilter === "rare") return entry.tier === 4 || entry.tier === 5;
      if (this.activeFilter === "mythical") return entry.tier >= 6;
      return true;
    });

    filtered.forEach((entry) => {
      const caught = Boolean(this.dexSave[entry.code]);
      const slot = document.createElement("div");
      slot.className = `dex-slot ${caught ? "caught" : ""} t${entry.tier} ${entry.code === this.selectedDexCode ? "selected" : ""}`;

      const c = document.createElement("canvas");
      c.width = 76;
      c.height = 76;
      this._drawPreviewSprite(c, entry, caught, 0);

      const no = document.createElement("span");
      no.className = "slot-no";
      no.textContent = `#${entry.code}`;

      const name = document.createElement("span");
      name.className = "slot-name";
      name.textContent = caught ? entry.name : "???";

      slot.append(c, no, name);
      slot.addEventListener("click", () => {
        this.selectedDexCode = entry.code;
        document.querySelectorAll(".dex-slot").forEach((s) => s.classList.remove("selected"));
        slot.classList.add("selected");
        this._selectDexEntry(entry.code);
        if (caught) this.audio.playCreatureCry(entry.cry);
      });

      grid.appendChild(slot);
    });
  }

  _selectDexEntry(code) {
    const entry = POKEMON_ROSTER.find((p) => p.code === code) || POKEMON_ROSTER[0];
    const record = this.dexSave[entry.code];
    const caught = Boolean(record);
    const tierInfo = RARITY_TIERS[entry.tier];

    document.getElementById("detail-no").textContent = `#${entry.code}`;
    const rBadge = document.getElementById("detail-rarity");
    rBadge.textContent = tierInfo.name;
    rBadge.className = `rarity-badge tier-${entry.tier}`;

    document.getElementById("detail-name").textContent = caught ? entry.name.toUpperCase() : "UNDISCOVERED";
    document.getElementById("detail-title").textContent = caught
      ? entry.title
      : `Habitat Clue: ${BIOME_CONFIG[entry.biome].name}`;

    document.getElementById("detail-count").textContent = caught ? record.count : 0;
    document.getElementById("detail-best").textContent = caught ? record.bestScore.toLocaleString() : 0;
    document.getElementById("detail-grade").textContent = caught ? record.bestGrade : "-";

    document.getElementById("detail-notes").textContent = caught
      ? entry.notes
      : "Keep answering research questions to lure this rare entry into your camera viewfinder!";

    document.getElementById("btn-detail-cry").classList.toggle("hidden", !caught);
  }

  _drawPreviewSprite(canvas, entry, caught, timeSec) {
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const sprite = this.spriteEngine.getSprite(entry.code, caught);
    if (!sprite) return;

    const maxDim = Math.max(sprite.width, sprite.height);
    const scale = Math.max(1, Math.floor((canvas.width * 0.78) / maxDim));
    const bob = caught ? Math.sin(timeSec * 4) * 3 : 0;

    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;
    const dx = Math.round((canvas.width - drawW) / 2);
    const dy = Math.round((canvas.height - drawH) / 2 + bob);

    ctx.drawImage(sprite, dx, dy, drawW, drawH);
  }

  _startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.vfx.update(dt);
      this.vfx.render();

      if (!document.getElementById("pokedex-modal").classList.contains("hidden")) {
        const entry = POKEMON_ROSTER.find((p) => p.code === this.selectedDexCode);
        if (entry) {
          this._drawPreviewSprite(
            document.getElementById("detail-canvas"),
            entry,
            Boolean(this.dexSave[entry.code]),
            now / 1000
          );
        }
      }

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.game = new PokeSnapGame();
});
