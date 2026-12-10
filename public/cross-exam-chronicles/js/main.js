// Cross-Exam Chronicles — Main Bootstrapper, FunEngGames-Hub Bridge & Multiplayer Wiring
import { CASE_01_GRANDPARENTS } from "../cases/case_01_grandparents.js";
import { CourtroomFSM } from "./core/CourtroomFSM.js";
import { StorageManager } from "./core/StorageManager.js";
import { HubAdapter } from "./net/HubAdapter.js";
import { MultiplayerClient } from "./net/MultiplayerClient.js";
import { mountIcon } from "./render/PixelArtEngine.js";
import { StageCanvas } from "./render/StageCanvas.js";
import { DocumentParser } from "./render/DocumentParser.js";
import { CutInFX } from "./render/CutInFX.js";
import { MidiPlayer } from "./audio/MidiPlayer.js";
import { VoiceSynth } from "./audio/VoiceSynth.js";
import { SkillBar } from "./ui/SkillBar.js";
import { CaseSelect } from "./ui/CaseSelect.js";
import { DossierReport } from "./ui/DossierReport.js";

class CrossExamApp {
  constructor() {
    this.caseData = CASE_01_GRANDPARENTS;
    this.storage = new StorageManager();
    this.hub = new HubAdapter();
    this.mp = new MultiplayerClient(this.hub);
    this.fsm = new CourtroomFSM(this.caseData);

    this.audioCtx = null;
    this.midiPlayer = new MidiPlayer();
    this.voiceSynth = new VoiceSynth();
    this.audioBooted = false;

    this.typewriterTimer = null;
    this.lockoutInterval = null;
    this.rereadInterval = null;
    this.docFontScale = 1.0;

    this._initElements();
    this._mountPixelIcons();
    this._initRenderers();
    this._initUI();
    this._bindFSMEvents();
    this._bindMultiplayerEvents();
    this._bindControls();

    // Detect funenggames-hub session (/api/me) then display Loadout / Multiplayer Lobby
    this.hub.init().finally(() => {
      this.caseSelect.show();
    });
  }

  _initElements() {
    this.el = {
      hpFill: document.getElementById("hp-fill"),
      armorOverlay: document.getElementById("armor-overlay"),
      hpText: document.getElementById("hp-text"),
      streakBadge: document.getElementById("streak-badge"),
      xpBadge: document.getElementById("xp-badge"),
      mpScoreboard: document.getElementById("mp-scoreboard"),
      mpRoomPill: document.getElementById("mp-room-pill"),
      mpPlayersStrip: document.getElementById("mp-players-strip"),
      witnessNameTag: document.getElementById("witness-name-tag"),
      composureFill: document.getElementById("composure-fill"),
      speakerPlate: document.getElementById("speaker-plate"),
      dialogueText: document.getElementById("dialogue-text"),
      phaseIndicator: document.getElementById("phase-indicator"),
      classIndicator: document.getElementById("class-indicator"),
      qPartBadge: document.getElementById("q-part-badge"),
      qProgress: document.getElementById("q-progress"),
      questionPrompt: document.getElementById("question-prompt"),
      mcOptionsList: document.getElementById("mc-options-list"),
      mcLockOverlay: document.getElementById("mc-lock-overlay"),
      mcLockHeadline: document.getElementById("mc-lock-headline"),
      mcLockSub: document.getElementById("mc-lock-sub"),
      evidenceBanner: document.getElementById("evidence-banner"),
      evidenceInstruction: document.getElementById("evidence-instruction"),
      exhibitChips: document.getElementById("exhibit-chips"),
      gavelOverlay: document.getElementById("gavel-lockout-overlay"),
      gavelCountdown: document.getElementById("gavel-countdown"),
      rereadBanner: document.getElementById("reread-gate-banner"),
      rereadTimer: document.getElementById("reread-timer"),
      explanationBar: document.getElementById("explanation-bar"),
      explanationText: document.getElementById("explanation-text"),
      btnNextQuestion: document.getElementById("btn-next-question"),
      btnMusicToggle: document.getElementById("btn-music-toggle"),
      musicLabel: document.getElementById("music-label"),
      toast: document.getElementById("floating-toast")
    };
  }

  _mountPixelIcons() {
    mountIcon(document.getElementById("icon-brand"), "scales", 2);
    mountIcon(document.getElementById("icon-hp"), "shield", 2);
    mountIcon(document.getElementById("icon-music"), "music", 2);
    mountIcon(document.getElementById("icon-scroll"), "scroll", 2);
    mountIcon(document.getElementById("icon-mc-lock"), "lock", 3);
    mountIcon(document.getElementById("icon-gavel-lock"), "gavel", 4);
    mountIcon(document.getElementById("icon-focus"), "star", 2);
  }

  _initRenderers() {
    this.stage = new StageCanvas(document.getElementById("stage-canvas"));
    this.stage.start();

    this.docParser = new DocumentParser(
      document.getElementById("document-scroll-wrap"),
      document.getElementById("passage-content"),
      document.getElementById("logic-canvas"),
      (sid) => {
        this._ensureAudioStarted();
        this.fsm.handleSentenceTap(sid);
      }
    );

    this.cutIn = new CutInFX(document.getElementById("cutin-canvas"));
  }

  _initUI() {
    this.skillBar = new SkillBar(
      document.getElementById("focus-pips"),
      {
        press: document.getElementById("skill-press"),
        strike: document.getElementById("skill-strike"),
        recess: document.getElementById("skill-recess"),
        summation: document.getElementById("skill-summation")
      },
      (skillId) => {
        this._ensureAudioStarted();
        this.fsm.useSkill(skillId);
      }
    );

    this.caseSelect = new CaseSelect(
      document.getElementById("loadout-overlay"),
      this.storage,
      this.hub,
      this.mp,
      {
        onStartSolo: (classId, relicIds) => {
          this._ensureAudioStarted();
          this.mp.leaveRoom();
          this.el.mpScoreboard.classList.add("hidden");
          this.fsm.startTrial(classId, relicIds);
        },
        onStartHotseat: (playerConfigs, classId, relicIds) => {
          this._ensureAudioStarted();
          this.mp.startHotseat(playerConfigs);
          this.el.mpScoreboard.classList.remove("hidden");
          this.fsm.startTrial(classId, relicIds);
          const first = this.mp.getActiveHotseatPlayer();
          if (first) this.cutIn.play(`${first.name.toUpperCase()}'S TURN!`, "blue", 900);
        },
        onOnlineMatchReady: (classId, relicIds) => {
          this._ensureAudioStarted();
          this.el.mpScoreboard.classList.remove("hidden");
          this.fsm.startTrial(classId, relicIds);
          this.cutIn.play("COURTROOM DUEL!", "gold", 950);
        }
      }
    );

    this.dossier = new DossierReport(
      document.getElementById("dossier-overlay"),
      () => {
        this.mp.leaveRoom();
        this.el.mpScoreboard.classList.add("hidden");
        this.caseSelect.show();
      }
    );
  }

  async _ensureAudioStarted() {
    if (this.audioBooted) {
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }
      if (!this.midiPlayer.isPlaying && this.midiPlayer.midi) {
        this.midiPlayer.start();
      }
      return;
    }
    this.audioBooted = true;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      this.voiceSynth.init(this.audioCtx);
      await this.midiPlayer.init(this.audioCtx);
      this.midiPlayer.setVolume(0.30); // Exact 30% volume throughout the game
      this.midiPlayer.start();
    } catch (err) {
      console.warn("Audio init deferred:", err);
    }
  }

  _bindControls() {
    this.el.btnMusicToggle.addEventListener("click", async () => {
      await this._ensureAudioStarted();
      const muted = this.midiPlayer.toggleMute();
      this.el.musicLabel.textContent = muted ? "BGM OFF" : "BGM 30%";
      this.el.btnMusicToggle.classList.toggle("active", !muted);
    });

    this.el.btnNextQuestion.addEventListener("click", () => {
      this._ensureAudioStarted();
      if (this.mp.mode === "online") {
        if (this.mp.isHost) {
          this.mp.hostAdvanceQuestion(this.caseData.questions.length);
        } else {
          this._showToast("Waiting for the Room Host to advance to the next testimony...", "default");
        }
        return;
      }

      if (this.mp.mode === "hotseat") {
        const nextIdx = this.fsm.state.questionIndex + 1;
        this.mp.advanceHotseatTurn(nextIdx);
        this.fsm.advanceToNextQuestion();
        if (nextIdx < this.caseData.questions.length) {
          const active = this.mp.getActiveHotseatPlayer();
          if (active) this.cutIn.play(`${active.name.toUpperCase()}'S TURN!`, "blue", 850);
        }
        return;
      }

      this.fsm.advanceToNextQuestion();
    });

    document.getElementById("btn-font-up").addEventListener("click", () => {
      this.docFontScale = Math.min(1.4, Number((this.docFontScale + 0.1).toFixed(2)));
      document.documentElement.style.setProperty("--doc-font-scale", String(this.docFontScale));
      this.docParser.resizeCanvas();
    });

    document.getElementById("btn-font-down").addEventListener("click", () => {
      this.docFontScale = Math.max(0.8, Number((this.docFontScale - 0.1).toFixed(2)));
      document.documentElement.style.setProperty("--doc-font-scale", String(this.docFontScale));
      this.docParser.resizeCanvas();
    });

    document.getElementById("btn-dyslexia").addEventListener("click", (e) => {
      const active = document.documentElement.getAttribute("data-dyslexia") === "true";
      document.documentElement.setAttribute("data-dyslexia", String(!active));
      e.currentTarget.classList.toggle("active", !active);
      this.docParser.resizeCanvas();
    });

    document.getElementById("btn-contrast").addEventListener("click", (e) => {
      const active = document.documentElement.getAttribute("data-contrast") === "high";
      document.documentElement.setAttribute("data-contrast", active ? "normal" : "high");
      e.currentTarget.classList.toggle("active", !active);
    });

    document.getElementById("btn-motion").addEventListener("click", (e) => {
      const active = document.documentElement.getAttribute("data-motion") === "reduced";
      document.documentElement.setAttribute("data-motion", active ? "normal" : "reduced");
      e.currentTarget.classList.toggle("active", !active);
    });

    document.getElementById("btn-loadout").addEventListener("click", () => {
      this.caseSelect.show();
    });
  }

  _bindMultiplayerEvents() {
    this.mp.on("room_updated", (room) => {
      this._renderScoreboard(room);
    });

    this.mp.on("question_synced", (qIdx) => {
      if (this.mp.mode === "online") {
        this.fsm.loadQuestion(qIdx);
      }
    });

    this.mp.on("match_finished", () => {
      if (this.mp.mode === "online" && this.fsm.state.phase !== "VERDICT") {
        this.fsm.state.phase = "VERDICT";
        this.fsm.emit("verdict", { won: this.fsm.state.hp > 0, state: this.fsm.state });
      }
    });
  }

  _renderScoreboard(room) {
    if (!room || this.mp.mode === "solo") {
      this.el.mpScoreboard.classList.add("hidden");
      return;
    }
    this.el.mpScoreboard.classList.remove("hidden");
    this.el.mpRoomPill.textContent =
      this.mp.mode === "hotseat" ? "LOCAL DUEL" : `ROOM: ${room.roomCode}`;

    const activeHotseat = this.mp.getActiveHotseatPlayer();
    const sorted = [...room.players].sort((a, b) => b.score - a.score);

    this.el.mpPlayersStrip.innerHTML = sorted
      .map((p) => {
        const isActive =
          (this.mp.mode === "hotseat" && activeHotseat && p.id === activeHotseat.id) ||
          (this.mp.mode === "online" && p.id === this.mp.myId);
        const stClass =
          p.roundStatus === "solved"
            ? "status-solved"
            : p.roundStatus === "unlocked"
            ? "status-unlocked"
            : "";
        const stLabel =
          p.roundStatus === "solved"
            ? "SOLVED"
            : p.roundStatus === "unlocked"
            ? "LOCKED"
            : p.roundStatus === "waiting"
            ? "WAIT"
            : "HUNT";
        return `
          <div class="mp-player-chip ${isActive ? "active-turn" : ""} ${stClass}">
            <strong>${p.name}</strong>
            <span class="mp-score-num">${p.score}</span>
            <span class="mp-status-tag ${p.roundStatus === "solved" ? "done" : ""}">${stLabel}</span>
          </div>
        `;
      })
      .join("");
  }

  _bindFSMEvents() {
    this.fsm.on("trial_started", (state) => {
      this.docParser.renderPassage(this.caseData, {
        showParagraphBounds: state.attorneyClass.showParagraphBounds
      });
      this.el.classIndicator.textContent = `CLASS: ${state.attorneyClass.name.toUpperCase()}`;
      this.midiPlayer.setMistrialFilter(false);
      this._updateHUD(state);
    });

    this.fsm.on("question_loaded", ({ question, state }) => {
      this.docParser.clearHighlights();
      this.docParser.applyProfilerHints(question, state.attorneyClass.profilerShimmer);
      this.docParser.updateClearedSections(state.clearedSections, state.relics.includes("highlighter"));

      this.stage.setWitness(question.witness);
      this._updateWitnessName(question.witness);
      this._updateLighting(state);
      this._updateHUD(state);

      this.el.qPartBadge.textContent = question.part;
      this.el.qProgress.textContent = `QUESTION ${question.number} / ${this.caseData.questions.length}`;
      this.el.questionPrompt.textContent = question.prompt;
      this.el.phaseIndicator.textContent = question.isFinale
        ? "PHASE IV • CLOSING SUMMATION"
        : "PHASE II • FORENSIC TEXT HUNTING";

      this.el.explanationBar.classList.add("hidden");
      this.el.rereadBanner.classList.add("hidden");

      const isTfDirect =
        String(question.skill || "").toLowerCase() === "true_false" ||
        /true\s*(or|\/)\s*false/i.test(String(question.part || "")) ||
        /which\b.*\b(statement|statements)\b.*\bis\s+(true|false)\b/i.test(String(question.prompt || ""));

      if (isTfDirect) {
        this.el.mcLockOverlay.classList.add("hidden");
      } else {
        // Keep options visible & readable while unclickable until clue(s) are tapped
        this.el.mcLockOverlay.classList.remove("hidden");
      }

      const isDual = question.evidenceType === "dual";
      this.el.mcLockHeadline.textContent = isDual
        ? "🔒 READ OPTIONS BELOW • TAP 2 CLUES TO UNLOCK"
        : "🔒 READ OPTIONS BELOW • TAP THE CLUE TO UNLOCK";
      this.el.mcLockSub.textContent = isDual
        ? "Tap TWO proving sentences in the passage on the left to connect them and enable answering."
        : "Tap the exact proving sentence in the reading passage on the left to enable answering.";

      this._renderExhibitBanner(question, []);
      if (isTfDirect) {
        this.el.evidenceInstruction.textContent =
          "TRUE / FALSE: Choose your answer directly on the right, or tap the proving sentence for +1 Focus!";
      }
      this._renderMcOptions(question, state, !isTfDirect);
      this._typeDialogue(question.witness, question.testimony);

      if (question.isFinale) {
        this.cutIn.play("CLOSING SUMMATION!", "gold", 1050);
        this.voiceSynth.playObjectionChord();
      }
    });

    this.fsm.on("hasty_warning", () => {
      this._showToast("HASTY OBJECTION! (<1.5s) Streak & Crit bonuses disabled on this turn.", "danger");
    });

    this.fsm.on("evidence_hit", ({ allFound, foundEvidence, requiredCount, gainedFocus, question, state }) => {
      const isDual = question.evidenceType === "dual";
      this.docParser.markEvidenceFound(foundEvidence, isDual);
      this._renderExhibitBanner(question, foundEvidence);
      this._updateHUD(state);

      if (gainedFocus) {
        this._showToast("+1 FOCUS CHARGE! First-tap precision!", "success");
      }

      if (!allFound) {
        this.voiceSynth.playEvidenceChime(false);
        this._typeDialogue("defense", `Exhibit A locked! (${foundEvidence.length}/${requiredCount}) Now tap the second clue to complete the Red String!`);
      } else {
        this.voiceSynth.playEvidenceChime(isDual);
        this.voiceSynth.playObjectionChord();
        this.stage.triggerShieldBreak(isDual ? "RED STRING!" : "HOLD IT!");
        this.cutIn.play(isDual ? "RED STRING!" : "HOLD IT!", isDual ? "crimson" : "blue", 900);
        this.mp.sendProgress({ roundStatus: "unlocked", scoreDelta: 25, streak: state.streak, hp: state.hp });
      }
    });

    this.fsm.on("evidence_unlocked", ({ question, state }) => {
      this.el.mcLockOverlay.classList.add("hidden");
      this.el.phaseIndicator.textContent = "PHASE III • REBUTTAL EXECUTION";
      this._renderMcOptions(question, state, false);
      document.getElementById("mc-deck-wrap").classList.add("unlock-flash");
      setTimeout(() => document.getElementById("mc-deck-wrap").classList.remove("unlock-flash"), 400);
      this._typeDialogue("defense", "Shield shattered! Now choose the legal deduction that matches our pinned evidence!");
      this._updateHUD(state);
    });

    this.fsm.on("evidence_miss", ({ sentenceId, isTrap, message, lockoutSeconds, damage, state }) => {
      this.hub.reportAnswer(false);
      this.docParser.flashWrongSentence(sentenceId, isTrap);
      this.voiceSynth.playPenaltyBuzz();
      this.stage.triggerTrapSmirk(damage.hpLost);
      this._typeDialogue(this.fsm.currentQuestion.witness, message);

      if (damage.ironcladTriggered) {
        this.cutIn.play("IRONCLAD PRECEDENT!", "gold", 1000);
        this._showToast("IRONCLAD PRECEDENT SAVED YOU AT 1 HP!", "success");
      } else if (isTrap) {
        this._showToast(`KEYWORD TRAP! -${damage.hpLost} Judge's Patience`, "danger");
      } else {
        this._showToast(`IRRELEVANT SENTENCE! -${damage.hpLost} Judge's Patience`, "danger");
      }

      if (lockoutSeconds > 0) {
        this.voiceSynth.playGavelSlam();
        this.stage.triggerGavelSlam();
        this.cutIn.play("ORDER! GAVEL LOCKOUT!", "danger", 850);
        this._startGavelLockoutUI(lockoutSeconds);
      }

      this._updateLighting(state);
      this._updateHUD(state);
    });

    this.fsm.on("rebuttal_correct", ({ optionKey, question, damage, xpGain, isCrit, fromZoneAutoSolve, state }) => {
      this.hub.reportAnswer(true);
      this.voiceSynth.playObjectionChord();
      this.stage.triggerRebuttalHit(damage, isCrit);
      this.cutIn.play(
        fromZoneAutoSolve ? "FINAL SUMMATION!" : isCrit ? "CRITICAL OBJECTION!" : "OBJECTION!",
        isCrit ? "gold" : "crimson",
        950
      );

      const roundPoints = damage + xpGain;
      if (this.mp.mode === "online") {
        this.mp.sendProgress({ roundStatus: "solved", scoreDelta: roundPoints, streak: state.streak, hp: state.hp });
      } else if (this.mp.mode === "hotseat") {
        this.mp.recordHotseatResult({ scoreDelta: roundPoints, streak: state.streak, hp: state.hp });
      }

      const btns = this.el.mcOptionsList.querySelectorAll(".mc-option");
      btns.forEach((b) => {
        b.disabled = true;
        if (b.dataset.key === optionKey) b.classList.add("correct");
      });

      this.el.explanationText.innerHTML = `<strong>PROVEN (${optionKey}):</strong> ${question.explanation} <span style="color:#ffd659;">(+${xpGain} XP)</span>`;
      if (this.mp.mode === "online" && !this.mp.isHost) {
        this.el.btnNextQuestion.textContent = "WAITING FOR HOST...";
      } else if (this.mp.mode === "online" && this.mp.isHost) {
        this.el.btnNextQuestion.textContent =
          state.questionIndex >= this.caseData.questions.length - 1 ? "END DUEL >>" : "ADVANCE ROOM >>";
      } else {
        this.el.btnNextQuestion.textContent =
          state.questionIndex >= this.caseData.questions.length - 1 ? "FINAL VERDICT >>" : "NEXT TESTIMONY >>";
      }

      this.el.explanationBar.classList.remove("hidden");
      this.el.explanationBar.scrollIntoView({ behavior: "smooth", block: "nearest" });

      this._typeDialogue("judge", `Sustained! That rebuttal deals ${damage} composure damage! Review the proof and proceed.`);
      this._updateLighting(state);
      this._updateHUD(state);
    });

    this.fsm.on("rebuttal_wrong", ({ optionKey, rereadSeconds, damage, question, state }) => {
      this.hub.reportAnswer(false);
      this.voiceSynth.playPenaltyBuzz();
      this.voiceSynth.playGavelSlam();
      this.stage.triggerTrapSmirk(damage.hpLost);
      this._renderMcOptions(question, state, false);

      if (damage.ironcladTriggered) {
        this.cutIn.play("IRONCLAD PRECEDENT!", "gold", 1000);
        this._showToast("IRONCLAD PRECEDENT SAVED YOU AT 1 HP!", "success");
      } else {
        this._showToast(`WRONG DEDUCTION! -${damage.hpLost} HP • Re-read the highlighted text!`, "danger");
      }

      this._typeDialogue("judge", "Overruled! Look back at the highlighted evidence in the passage before trying again!");
      this._startRereadGateUI(rereadSeconds, state.foundEvidence);
      this._updateLighting(state);
      this._updateHUD(state);
    });

    this.fsm.on("skill_used", (info) => {
      const { skillId, state } = info;
      this.voiceSynth.playEvidenceChime(true);

      if (skillId === "press") {
        this.docParser.applyPressDimming(info.targetParagraph);
        this.cutIn.play("PRESS THE WITNESS!", "blue", 850);
        this._showToast("Irrelevant section dimmed! Focus on the highlighted testimony.", "success");
      } else if (skillId === "strike") {
        this._renderMcOptions(this.fsm.currentQuestion, state, false);
        this.cutIn.play("MOTION TO STRIKE!", "blue", 850);
        this._showToast("Two incorrect choices struck from the record!", "success");
      } else if (skillId === "recess") {
        this.el.gavelOverlay.classList.add("hidden");
        this.cutIn.play("CALL A RECESS!", "gold", 850);
        const armorMsg = info.armorAdded > 0 ? ` +${info.armorAdded} Armor!` : "";
        this._showToast(`Restored +${info.actualHeal} HP!${armorMsg} Gavel escalation cleared.`, "success");
      } else if (skillId === "summation") {
        this.cutIn.play("ZONE MODE ACTIVE!", "gold", 950);
        this._showToast("Next valid evidence tap auto-solves the rebuttal for 3x Crit!", "success");
      }

      this._updateLighting(state);
      this._updateHUD(state);
    });

    this.fsm.on("verdict", ({ won, state }) => {
      if (won) {
        this.voiceSynth.playFanfare();
        this.cutIn.play("CASE SOLVED!", "gold", 1200);
      } else {
        this.voiceSynth.playGavelSlam();
        this.cutIn.play("MISTRIAL!", "danger", 1200);
      }

      const totalAtt = Object.values(state.skillStats).reduce((s, b) => s + b.attempts, 0);
      const totalCor = Object.values(state.skillStats).reduce((s, b) => s + b.correct, 0);
      const acc = totalAtt > 0 ? Math.round((totalCor / totalAtt) * 100) : 0;

      this.storage.recordTrial({
        caseId: this.caseData.id,
        won,
        xpEarned: state.xpEarned,
        accuracy: acc
      });

      // Award coins on funenggames-hub if hosted there!
      let placedFirst = false;
      if (this.mp.roomState && this.mp.roomState.players.length > 1) {
        const top = [...this.mp.roomState.players].sort((a, b) => b.score - a.score)[0];
        placedFirst = top && top.id === this.mp.myId;
      }
      this.hub.reportCompletion({
        won,
        score: state.xpEarned,
        accuracy: acc,
        isMultiplayer: this.mp.mode !== "solo",
        placedFirst
      });

      setTimeout(() => {
        this.dossier.show({
          won,
          caseData: this.caseData,
          state,
          rank: this.storage.getRank(),
          mpRoom: this.mp.mode !== "solo" ? this.mp.roomState : null
        });
      }, 1050);
    });
  }

  _renderExhibitBanner(question, foundIds) {
    const req = question.requiredEvidence.length;
    const done = foundIds.length >= req;

    this.el.evidenceBanner.classList.toggle("locked-evidence", done);
    if (done) {
      this.el.evidenceInstruction.textContent = "EVIDENCE PINNED! Select the matching rebuttal on the right.";
    } else if (req === 2) {
      this.el.evidenceInstruction.textContent = "DUAL-EXHIBIT: Tap TWO proving sentences to connect the Red String!";
    } else {
      this.el.evidenceInstruction.textContent = "FORENSIC HUNT: Tap the exact sentence in the passage that proves the answer!";
    }

    this.el.exhibitChips.innerHTML = "";
    for (let i = 0; i < req; i++) {
      const chip = document.createElement("span");
      chip.className = "exhibit-chip" + (i < foundIds.length ? " found" : "");
      chip.textContent = req === 2 ? `EXHIBIT ${i === 0 ? "A" : "B"}` : "PROOF";
      this.el.exhibitChips.appendChild(chip);
    }
  }

  _renderMcOptions(question, state, isLocked) {
    this.el.mcOptionsList.innerHTML = "";
    question.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "mc-option";
      btn.dataset.key = opt.key;

      const isWrong = state.wrongOptions.includes(opt.key);
      const isStruck = state.struckOptions.includes(opt.key);
      if (isWrong) btn.classList.add("wrong-disabled");
      if (isStruck) btn.classList.add("struck");
      if (isLocked && !isWrong && !isStruck) btn.classList.add("evidence-gated");

      btn.disabled = isLocked || isWrong || isStruck || this.fsm.antiSpam.isRereadLocked();

      const keyBadge = document.createElement("span");
      keyBadge.className = "mc-key";
      keyBadge.textContent = opt.key;

      const label = document.createElement("span");
      label.textContent = opt.text;

      btn.appendChild(keyBadge);
      btn.appendChild(label);

      btn.addEventListener("click", () => {
        this._ensureAudioStarted();
        this.fsm.handleMcChoice(opt.key);
      });

      this.el.mcOptionsList.appendChild(btn);
    });
  }

  _updateHUD(state) {
    const hpPct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
    this.el.hpFill.style.width = `${hpPct}%`;
    this.el.hpFill.classList.toggle("warn", state.hp <= 55 && state.hp > 25);
    this.el.hpFill.classList.toggle("danger", state.hp <= 25);

    const armorPct = Math.max(0, Math.min(35, state.armor));
    this.el.armorOverlay.style.width = `${armorPct}%`;
    this.el.hpText.textContent = state.armor > 0 ? `${state.hp}+${state.armor}` : `${state.hp}/${state.maxHp}`;

    const compPct = Math.max(0, Math.min(100, (state.composure / state.maxComposure) * 100));
    this.el.composureFill.style.width = `${compPct}%`;

    this.el.streakBadge.textContent = `STREAK ${state.streak}x`;
    this.el.streakBadge.classList.toggle("hot", state.streak >= 3);
    this.el.xpBadge.textContent = `XP ${state.xpEarned}`;

    this.skillBar.render(state);
    this.midiPlayer.setMistrialFilter(state.hp <= 25);
  }

  _updateLighting(state) {
    let mode = "standard";
    if (state.hp <= 25) mode = "mistrial";
    else if (state.zoneModeActive) mode = "zone";
    else if (state.pressActive) mode = "press";
    else if (state.streak >= 3 || (this.fsm.currentQuestion && this.fsm.currentQuestion.isFinale)) mode = "cornered";

    document.documentElement.setAttribute("data-lighting", mode);
    this.stage.setLighting(mode);
  }

  _updateWitnessName(who) {
    const names = {
      grandpa: "WITNESS: GRANDPA (1955)",
      grandma: "WITNESS: GRANDMA (1953)",
      both: "FINAL SUMMATION: GRANDPA & GRANDMA"
    };
    this.el.witnessNameTag.textContent = names[who] || "WITNESS";
  }

  _typeDialogue(speaker, text) {
    if (this.typewriterTimer) clearInterval(this.typewriterTimer);
    const labels = {
      grandpa: "GRANDPA",
      grandma: "GRANDMA",
      judge: "THE JUDGE",
      defense: "DEFENSE COUNSEL",
      both: "GRANDPA & GRANDMA"
    };
    this.el.speakerPlate.textContent = labels[speaker] || "COURT";
    this.el.speakerPlate.className = `speaker-plate ${speaker}`;
    this.el.dialogueText.textContent = "";
    this.stage.setTalking(true);

    let i = 0;
    this.typewriterTimer = setInterval(() => {
      if (i < text.length) {
        this.el.dialogueText.textContent += text[i];
        if (i % 3 === 0 && text[i] !== " ") {
          this.voiceSynth.playBlip(speaker);
        }
        i++;
      } else {
        clearInterval(this.typewriterTimer);
        this.typewriterTimer = null;
        this.stage.setTalking(false);
      }
    }, 18);
  }

  _startGavelLockoutUI(seconds) {
    if (this.lockoutInterval) clearInterval(this.lockoutInterval);
    this.el.gavelOverlay.classList.remove("hidden");
    this.el.evidenceBanner.classList.add("gavel-locked");

    const tick = () => {
      const rem = this.fsm.antiSpam.getRemainingLockoutMs();
      if (rem <= 0) {
        clearInterval(this.lockoutInterval);
        this.lockoutInterval = null;
        this.el.gavelOverlay.classList.add("hidden");
        this.el.evidenceBanner.classList.remove("gavel-locked");
      } else {
        this.el.gavelCountdown.textContent = `${(rem / 1000).toFixed(1)}s`;
      }
    };
    tick();
    this.lockoutInterval = setInterval(tick, 100);
  }

  _startRereadGateUI(seconds, foundIds) {
    if (this.rereadInterval) clearInterval(this.rereadInterval);
    this.el.rereadBanner.classList.remove("hidden");
    this.docParser.setRereadPulse(foundIds, true);

    const tick = () => {
      const rem = this.fsm.antiSpam.getRemainingRereadMs();
      if (rem <= 0) {
        clearInterval(this.rereadInterval);
        this.rereadInterval = null;
        this.el.rereadBanner.classList.add("hidden");
        this.docParser.setRereadPulse(foundIds, false);
        if (this.fsm.state.phase === "REBUTTAL") {
          this._renderMcOptions(this.fsm.currentQuestion, this.fsm.state, false);
        }
      } else {
        this.el.rereadTimer.textContent = `${(rem / 1000).toFixed(1)}s`;
      }
    };
    tick();
    this.rereadInterval = setInterval(tick, 100);
  }

  _showToast(msg, variant = "default") {
    const t = this.el.toast;
    t.textContent = msg;
    t.className = "";
    if (variant === "danger") t.classList.add("toast-danger");
    if (variant === "success") t.classList.add("toast-success");
    void t.offsetWidth;
    t.classList.add("show");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new CrossExamApp();
});
