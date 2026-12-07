/**
 * ANALOG DARKROOM: 1988 — WORLD SKYLINES & MONUMENTS GAME ENGINE
 * Connects the 20 English Grammar Questions -> Split-Prism Viewfinder Lock ->
 * Hold-to-Agitate Developer Tray -> 6-Tier World Landmarks Contact Sheet Dex.
 */
class AnalogDarkroomGame {
  constructor() {
    this.storageKey = "analog_darkroom_world_landmarks_v1";
    this.dexSave = this.loadDexSave();

    this.audio = new DarkroomAudio();
    this.renderer = new DarkroomRenderer(document.getElementById("stage-canvas"));

    this.questions = [];
    this.qIndex = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.firstTryCount = 0;
    this.currentQWrongAttempts = 0;
    this.phase = "VIEWFINDER";

    this.targetPhoto = null;
    this.isNewDiscovery = false;
    this.isPressingAgitate = false;
    this.needlePos = 0.14;
    this.needleVel = 0;
    this.devProgress = 0;
    this.sweetTime = 0;
    this.totalDevTime = 0;
    this.currentGrade = "S";

    this.aspectMode = "auto";
    this.activeDexFilter = "ALL";
    this.nextUnlockTimer = null;

    this.bindDOM();
    this.startNewRoll();
    this.startLoop();
  }

  loadDexSave() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("LocalStorage unavailable:", e);
    }
    return { unlocked: {} };
  }

  saveDex() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.dexSave));
    } catch (e) {
      console.warn("Could not save Dex:", e);
    }
  }

  bindDOM() {
    const btnAspect = document.getElementById("btn-aspect");
    btnAspect.addEventListener("click", () => {
      const shell = document.getElementById("game-shell");
      const label = document.getElementById("aspect-label");
      shell.classList.remove("aspect-auto", "force-4-3", "force-3-4");

      if (this.aspectMode === "auto") {
        this.aspectMode = "4-3";
        shell.classList.add("force-4-3");
        label.textContent = "4:3";
      } else if (this.aspectMode === "4-3") {
        this.aspectMode = "3-4";
        shell.classList.add("force-3-4");
        label.textContent = "3:4";
      } else {
        this.aspectMode = "auto";
        shell.classList.add("aspect-auto");
        label.textContent = "AUTO";
      }
      setTimeout(() => this.renderer.resize(), 60);
    });

    document.getElementById("btn-audio").addEventListener("click", () => {
      const isOn = this.audio.toggleMute();
      document.getElementById("audio-icon").textContent = isOn ? "🔊" : "🔇";
    });

    document.getElementById("btn-dex").addEventListener("click", () => this.openDexModal());
    document.getElementById("btn-open-dex-end").addEventListener("click", () => this.openDexModal());
    document.getElementById("btn-close-dex").addEventListener("click", () => {
      document.getElementById("dex-modal").classList.add("hidden");
    });
    document.getElementById("btn-close-loupe").addEventListener("click", () => {
      document.getElementById("dex-loupe").classList.add("hidden");
    });

    document.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        this.activeDexFilter = chip.dataset.filter;
        this.renderDexGrid();
      });
    });

    document.getElementById("btn-close-feedback").addEventListener("click", () => {
      document.getElementById("feedback-drawer").classList.add("hidden");
    });

    const btnAgitate = document.getElementById("btn-agitate");
    const startPress = (e) => {
      if (e) e.preventDefault();
      if (this.phase !== "DEVELOPING") return;
      this.isPressingAgitate = true;
      btnAgitate.classList.add("pressing");
      this.audio.playTraySlosh(0.85);
    };
    const endPress = () => {
      this.isPressingAgitate = false;
      btnAgitate.classList.remove("pressing");
    };

    btnAgitate.addEventListener("mousedown", startPress);
    window.addEventListener("mouseup", endPress);
    btnAgitate.addEventListener("touchstart", startPress, { passive: false });
    window.addEventListener("touchend", endPress);

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && this.phase === "DEVELOPING") {
        startPress(e);
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") endPress();
    });

    document.getElementById("btn-next-frame").addEventListener("click", () => {
      if (this.phase !== "REVEALED") return;
      this.qIndex++;
      if (this.qIndex >= this.questions.length) {
        this.showSummary();
      } else {
        this.loadQuestionFrame();
      }
    });

    document.getElementById("btn-restart-roll").addEventListener("click", () => {
      this.startNewRoll();
    });
  }

  startNewRoll() {
    this.questions = [...QUESTION_BANK].sort(() => Math.random() - 0.5);
    this.qIndex = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.firstTryCount = 0;
    this.updateTopHUD();
    this.loadQuestionFrame();
  }

  rollTargetLandmark(difficulty = 1) {
    const streakBoost = Math.min(this.streak * 1.6, 14);
    const diffBoost = (difficulty - 1) * 3.5;
    const totalBonus = streakBoost + diffBoost;

    const weightedPool = CITY_PHOTOS.map((photo) => {
      const baseW = RARITY_TIERS[photo.rarity].weight;
      let w = baseW;
      if (photo.rarity === "MYTHIC") w += totalBonus * 0.45;
      else if (photo.rarity === "EPIC") w += totalBonus * 0.7;
      else if (photo.rarity === "SUPER RARE") w += totalBonus * 0.9;
      else if (photo.rarity === "RARE") w += totalBonus * 0.6;
      else if (photo.rarity === "COMMON") w = Math.max(12, baseW - totalBonus * 1.1);

      if (!this.dexSave.unlocked[photo.id]) w *= 1.35;
      return { photo, weight: w };
    });

    const sum = weightedPool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * sum;
    for (const item of weightedPool) {
      r -= item.weight;
      if (r <= 0) return item.photo;
    }
    return CITY_PHOTOS[0];
  }

  loadQuestionFrame() {
    this.phase = "VIEWFINDER";
    this.currentQWrongAttempts = 0;
    const q = this.questions[this.qIndex];
    this.targetPhoto = this.rollTargetLandmark(q.difficulty);

    this.switchControlView("panel-question");
    document.getElementById("feedback-drawer").classList.add("hidden");

    this.updateTopHUD();
    document.getElementById("badge-stage").textContent = "STAGE 1 • SPLIT-PRISM FOCUS";
    document.getElementById("badge-film").textContent = this.targetPhoto.film.toUpperCase();
    document.getElementById("badge-camera").textContent = this.targetPhoto.exif;

    const bonusPct = Math.round(Math.min(this.streak * 1.6, 14) + (q.difficulty - 1) * 3.5);
    document.getElementById("badge-luck").textContent =
      bonusPct > 0 ? `RARE ODDS: +${bonusPct}%` : "RARE ODDS: BASE";

    document.getElementById("q-part-badge").textContent = q.typeLabel;
    document.getElementById("q-diff-badge").textContent =
      q.difficulty === 3 ? "★★★ HIGH CONTRAST" : q.difficulty === 2 ? "★★ MEDIUM" : "★ STANDARD";

    const formattedPrompt = q.prompt.replace(/______/g, '<span class="q-blank">______</span>');
    document.getElementById("q-prompt-text").innerHTML = formattedPrompt;

    const grid = document.getElementById("options-grid");
    grid.innerHTML = "";
    const keys = ["A", "B", "C", "D"];

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "opt-btn";
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span>${optText}</span>`;
      btn.addEventListener("mouseenter", () => this.audio.playHoverTick());
      btn.addEventListener("click", () => this.handleOptionSelect(idx, btn));
      grid.appendChild(btn);
    });

    this.renderer.setState("VIEWFINDER", this.targetPhoto, { focusAmount: 0.24 });
  }

  handleOptionSelect(selectedIndex, btnEl) {
    if (this.phase !== "VIEWFINDER") return;
    this.audio.init();
    const q = this.questions[this.qIndex];

    if (selectedIndex === q.answer) {
      btnEl.classList.add("opt-correct");
      document.querySelectorAll(".opt-btn").forEach((b) => (b.disabled = true));
      document.getElementById("feedback-drawer").classList.add("hidden");

      if (this.currentQWrongAttempts === 0) {
        this.firstTryCount++;
        this.streak++;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      }
      this.updateTopHUD();

      this.audio.playShutterSnap();
      this.renderer.setState("VIEWFINDER", this.targetPhoto, { focusAmount: 1.0, flash: true });

      setTimeout(() => {
        this.enterDeveloperStage();
      }, 580);
    } else {
      this.currentQWrongAttempts++;
      this.streak = 0;
      this.updateTopHUD();

      btnEl.classList.add("opt-wrong");
      btnEl.disabled = true;
      this.audio.playErrorBuzz();

      const panel = document.getElementById("control-panel");
      panel.classList.remove("shake-error");
      void panel.offsetWidth;
      panel.classList.add("shake-error");

      document.getElementById("feedback-text").textContent = q.explanation;
      document.getElementById("feedback-drawer").classList.remove("hidden");
    }
  }

  enterDeveloperStage() {
    this.phase = "DEVELOPING";
    this.isPressingAgitate = false;
    this.needlePos = 0.18;
    this.needleVel = 0;
    this.devProgress = 0;
    this.sweetTime = 0;
    this.totalDevTime = 0;

    this.switchControlView("panel-darkroom");
    document.getElementById("badge-stage").textContent = "STAGE 2 • CHEMICAL DEVELOPER BATH";
    document.getElementById("dev-bar-fill").style.width = "0%";
    document.getElementById("dev-percent-text").textContent = "0%";

    this.renderer.setState("DEVELOPING", this.targetPhoto, {
      devProgress: 0,
      agitationSpeed: 0
    });
  }

  updateDeveloperPhysics(dt) {
    if (this.phase !== "DEVELOPING") return;

    this.totalDevTime += dt;

    const accel = this.isPressingAgitate ? 1.55 : -1.15;
    this.needleVel += accel * dt;
    this.needleVel *= 0.92;
    this.needlePos = Math.max(0.04, Math.min(0.96, this.needlePos + this.needleVel * dt));

    if (this.isPressingAgitate) {
      this.audio.playTraySlosh(this.needlePos);
    }

    const inSweetSpot = this.needlePos >= 0.42 && this.needlePos <= 0.70;
    if (inSweetSpot) {
      this.sweetTime += dt;
      this.devProgress += dt * 0.44;
    } else {
      this.devProgress += dt * 0.14;
    }

    const needleEl = document.getElementById("agitation-needle");
    needleEl.style.left = `${(this.needlePos * 100).toFixed(1)}%`;
    needleEl.style.background = inSweetSpot ? "#39ff88" : "#ffffff";

    const pct = Math.min(100, Math.round(this.devProgress * 100));
    document.getElementById("dev-bar-fill").style.width = `${pct}%`;
    document.getElementById("dev-percent-text").textContent = `${pct}%`;

    this.renderer.setState("DEVELOPING", this.targetPhoto, {
      devProgress: Math.min(1, this.devProgress),
      agitationSpeed: this.needlePos
    });

    if (this.devProgress >= 1.0) {
      this.completeDevelopment();
    }
  }

  completeDevelopment() {
    this.phase = "REVEALED";
    this.isPressingAgitate = false;
    document.getElementById("btn-agitate").classList.remove("pressing");

    const ratio = this.totalDevTime > 0 ? this.sweetTime / this.totalDevTime : 0.5;
    if (ratio >= 0.68) this.currentGrade = "SSS+";
    else if (ratio >= 0.52) this.currentGrade = "SS";
    else if (ratio >= 0.35) this.currentGrade = "S";
    else this.currentGrade = "A";

    const pid = this.targetPhoto.id;
    const prev = this.dexSave.unlocked[pid];
    this.isNewDiscovery = !prev;

    const gradeRank = { "A": 1, "S": 2, "SS": 3, "SSS+": 4 };
    if (!prev) {
      this.dexSave.unlocked[pid] = { count: 1, bestGrade: this.currentGrade };
    } else {
      prev.count += 1;
      if ((gradeRank[this.currentGrade] || 0) > (gradeRank[prev.bestGrade] || 0)) {
        prev.bestGrade = this.currentGrade;
      }
    }
    this.saveDex();
    this.updateTopHUD();

    const rarityMeta = RARITY_TIERS[this.targetPhoto.rarity];
    this.audio.playRevealFanfare(rarityMeta.fanfareLevel);

    this.renderer.setState("REVEALED", this.targetPhoto, {
      flash: true,
      gradeLabel: this.currentGrade
    });

    this.switchControlView("panel-reveal");
    document.getElementById("badge-stage").textContent = "STAGE 3 • ARCHIVAL PRINT READY";

    const rPill = document.getElementById("reveal-rarity");
    rPill.textContent = this.targetPhoto.rarity;
    rPill.className = `rarity-pill ${rarityMeta.cssClass}`;

    document.getElementById("reveal-grade").textContent = `GRADE ${this.currentGrade}`;
    const newTag = document.getElementById("reveal-new-tag");
    newTag.textContent = this.isNewDiscovery ? "NEW LANDMARK!" : `PRINT #${this.dexSave.unlocked[pid].count}`;

    document.getElementById("reveal-title").textContent = this.targetPhoto.title;
    document.getElementById("reveal-location").textContent = `📍 ${this.targetPhoto.location}`;
    document.getElementById("reveal-desc").textContent = this.targetPhoto.desc;
    document.getElementById("reveal-film").textContent = this.targetPhoto.film;
    document.getElementById("reveal-count").textContent =
      `Print #${this.dexSave.unlocked[pid].count} (Best: ${this.dexSave.unlocked[pid].bestGrade})`;

    // Anti-misclick buffer: briefly lock Next button for 650ms after reveal
    const nextBtn = document.getElementById("btn-next-frame");
    const finalLabel =
      this.qIndex + 1 >= this.questions.length
        ? "FINISH ROLL & VIEW SUMMARY →"
        : "ADVANCE FILM TO NEXT FRAME →";

    if (this.nextUnlockTimer) clearTimeout(this.nextUnlockTimer);
    nextBtn.disabled = true;
    nextBtn.textContent = "PRINT DEVELOPED...";
    this.nextUnlockTimer = setTimeout(() => {
      nextBtn.disabled = false;
      nextBtn.textContent = finalLabel;
    }, 650);
  }

  showSummary() {
    this.phase = "SUMMARY";
    this.switchControlView("panel-summary");
    const acc = Math.round((this.firstTryCount / this.questions.length) * 100);
    const unlockedCount = Object.keys(this.dexSave.unlocked).length;

    document.getElementById("sum-accuracy").textContent = `${acc}%`;
    document.getElementById("sum-streak").textContent = `x${this.bestStreak}`;
    document.getElementById("sum-dex").textContent = `${unlockedCount} / ${CITY_PHOTOS.length}`;
  }

  openDexModal() {
    document.getElementById("dex-modal").classList.remove("hidden");
    document.getElementById("dex-loupe").classList.add("hidden");
    this.renderDexGrid();
  }

  renderDexGrid() {
    const unlockedCount = Object.keys(this.dexSave.unlocked).length;
    document.getElementById("dex-subtitle").textContent =
      `Collected ${unlockedCount} of ${CITY_PHOTOS.length} Famous Skylines & Monuments Around the World`;

    const grid = document.getElementById("dex-grid");
    grid.innerHTML = "";

    const filtered = CITY_PHOTOS.filter(
      (p) => this.activeDexFilter === "ALL" || p.rarity === this.activeDexFilter
    );

    filtered.forEach((photo) => {
      const record = this.dexSave.unlocked[photo.id];
      const rarityMeta = RARITY_TIERS[photo.rarity];
      const card = document.createElement("div");
      card.className = `dex-card ${record ? "unlocked" : "locked"}`;
      if (record) {
        card.style.borderColor = rarityMeta.color;
      }

      const thumbDiv = document.createElement("div");
      thumbDiv.className = "dex-thumb-wrap";

      const frameBadge = document.createElement("span");
      frameBadge.className = "dex-frame-num";
      frameBadge.textContent = `#${photo.frameCode}`;
      thumbDiv.appendChild(frameBadge);

      if (record) {
        const img = document.createElement("img");
        img.src = this.renderer.getThumbnail(photo.id);
        img.alt = photo.title;
        thumbDiv.appendChild(img);
      } else {
        const lockSpan = document.createElement("span");
        lockSpan.style.fontFamily = "'JetBrains Mono', monospace";
        lockSpan.style.fontSize = "0.68rem";
        lockSpan.style.color = "#64748b";
        lockSpan.textContent = "UNEXPOSED";
        thumbDiv.appendChild(lockSpan);
      }

      const titleEl = document.createElement("div");
      titleEl.className = "dex-card-title";
      titleEl.textContent = record ? photo.title : `??? (${photo.location.split("•")[1]?.trim() || "World"})`;

      const subEl = document.createElement("div");
      subEl.className = "dex-card-sub";
      subEl.innerHTML = `<span style="color:${rarityMeta.color}">${photo.rarity}</span><span>${record ? `x${record.count} • ${record.bestGrade}` : "LOCKED"}</span>`;

      card.appendChild(thumbDiv);
      card.appendChild(titleEl);
      card.appendChild(subEl);

      if (record) {
        card.addEventListener("click", () => this.openLoupe(photo, record));
      }

      grid.appendChild(card);
    });
  }

  openLoupe(photo, record) {
    const rarityMeta = RARITY_TIERS[photo.rarity];
    const loupe = document.getElementById("dex-loupe");
    loupe.classList.remove("hidden");

    document.getElementById("loupe-img").src = this.renderer.getThumbnail(photo.id);
    const rEl = document.getElementById("loupe-rarity");
    rEl.textContent = photo.rarity;
    rEl.className = `rarity-pill ${rarityMeta.cssClass}`;

    document.getElementById("loupe-grade").textContent = `BEST: ${record.bestGrade}`;
    document.getElementById("loupe-prints").textContent = `PRINTS: ${record.count}`;
    document.getElementById("loupe-title").textContent = `${photo.frameCode} — ${photo.title}`;
    document.getElementById("loupe-region").textContent = `📍 ${photo.location}`;
    document.getElementById("loupe-desc").textContent = photo.desc;
    document.getElementById("loupe-exif").textContent = `${photo.film} • ${photo.exif}`;
  }

  switchControlView(activeId) {
    document.querySelectorAll(".control-view").forEach((el) => el.classList.remove("active"));
    document.getElementById(activeId).classList.add("active");
  }

  updateTopHUD() {
    const currentNum = Math.min(this.qIndex + 1, this.questions.length);
    document.getElementById("hud-frame").textContent =
      `${String(currentNum).padStart(2, "0")}/${this.questions.length}`;
    document.getElementById("hud-streak").textContent = `x${this.streak}`;

    const unlockedCount = Object.keys(this.dexSave.unlocked).length;
    document.getElementById("hud-dex-count").textContent = `${unlockedCount}/${CITY_PHOTOS.length}`;
  }

  startLoop() {
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      this.updateDeveloperPhysics(dt);
      this.renderer.update(dt);
      this.renderer.render();

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.darkroomGame = new AnalogDarkroomGame();
});
