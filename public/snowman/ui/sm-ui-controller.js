// Build a Snowman Together - Stationary High-Contrast DOM UI Plane Controller
// All readable text (10-Coin CSS 3D Admission Ticket, Coin balance, Hub game "From:" source badge,
// verbatim question prompt, A/B/C/D choices, supportive wrong-answer explanation + 1 retry / partial pack,
// 32-bit mini-activity workbench, Stage % progress bar, "[display name] · [class number]" leaderboard,
// and 2D Canvas Class Snowman Gallery) renders on a crisp native-DPR DOM plane strictly above the pixel canvas.
// Strictly ZERO emojis and ZERO SVG. British English student-facing text.

import {
  getDefaultQuestionModeForClass,
  SnowmanQuestionDeck
} from "../data/sm-hub-questions.js";
import {
  SNOWMAN_ACTIONS_PER_PASS,
  SNOWMAN_STAGES,
  SNOWMAN_THEME_BY_ID,
  SNOWMAN_THEMES
} from "../data/sm-themes.js";
import { SNOWMAN_MINIGAMES, SnowmanMinigameRunner } from "../minigames/sm-minigames.js";
import { paintSnowmanNavIcon, paintSnowmanUiIcon } from "../sprites/sm-ui-icons.js";
import { renderSnowmanGallery } from "./sm-gallery.js";

const CHOICE_LETTERS = ["A", "B", "C", "D"];

export class SnowmanUiController {
  constructor(rootEl, { audio, onAdmit, onContribute, onNewRound, onSwitchClass, onClose } = {}) {
    this.rootEl = rootEl;
    this.audio = audio || null;
    this.onAdmit = onAdmit;
    this.onContribute = onContribute;
    this.onNewRound = onNewRound;
    this.onSwitchClass = onSwitchClass;
    this.onClose = onClose;

    this.snapshot = null;
    this.activeTab = "plaza"; // "plaza" | "gallery"
    this.questionMode = "mix"; // "p3" | "mix"
    this.questionModeInitialized = false;
    this.deck = new SnowmanQuestionDeck("mix");

    this.selectedMinigameId = "slope_roll";
    this.minigameIndexCursor = 0;

    // Action flow state: "idle" | "question" | "minigame" | "submitting"
    this.flowPhase = "idle";
    this.currentQuestion = null;
    this.wrongAttempts = 0;
    this.disabledChoices = new Set();
    this.questionOutcome = null; // { correct: boolean, retriedCorrect: boolean }
    this.errorText = "";
    this.busyAdmit = false;
    this.coopBannerTimer = null;
    this.minigameRunner = null;

    this.els = {};
    this._buildDomSkeleton();
  }

  _buildDomSkeleton() {
    this.rootEl.textContent = "";

    const shell = document.createElement("div");
    shell.className = "sm-modal-shell";

    // 1. Stationary Header Bar
    const topbar = document.createElement("header");
    topbar.className = "sm-topbar";

    const topLeft = document.createElement("div");
    topLeft.className = "sm-topbar-left";

    const crestBox = document.createElement("div");
    crestBox.className = "sm-crest-box";
    const crestCvs = document.createElement("canvas");
    crestCvs.className = "sm-pixel-icon";
    crestCvs.style.width = "24px";
    crestCvs.style.height = "24px";
    crestCvs.setAttribute("aria-hidden", "true");
    paintSnowmanNavIcon(crestCvs);
    crestBox.appendChild(crestCvs);

    const titleWrap = document.createElement("div");
    titleWrap.className = "sm-title-wrap";
    const h2 = document.createElement("h2");
    h2.id = "smModalTitle";
    h2.className = "sm-modal-title";
    h2.textContent = "Build a Snowman Together";
    const sub = document.createElement("div");
    sub.className = "sm-modal-sub";
    sub.textContent = "Alpine Winter Plaza · Loading class board...";
    titleWrap.append(h2, sub);
    topLeft.append(crestBox, titleWrap);

    const topRight = document.createElement("div");
    topRight.className = "sm-topbar-right";

    // Admin-only class switcher
    const classSelect = document.createElement("select");
    classSelect.className = "sm-class-select hidden";
    classSelect.setAttribute("aria-label", "Select Class Snowman Board");
    classSelect.addEventListener("change", () => {
      this.audio?.playSnowCrunch();
      if (this.onSwitchClass) this.onSwitchClass(classSelect.value);
    });

    // Grade Question Difficulty Switch (Easy P.3 vs P.3 + P.4 Mix)
    const modeGroup = document.createElement("div");
    modeGroup.className = "sm-pill-group";
    modeGroup.setAttribute("role", "group");
    modeGroup.setAttribute("aria-label", "Question Pool Difficulty");

    const btnModeP3 = document.createElement("button");
    btnModeP3.type = "button";
    btnModeP3.className = "sm-pill-btn";
    btnModeP3.textContent = "Easy P.3";
    btnModeP3.addEventListener("click", () => this._setQuestionMode("p3"));

    const btnModeMix = document.createElement("button");
    btnModeMix.type = "button";
    btnModeMix.className = "sm-pill-btn active";
    btnModeMix.textContent = "P.3 + P.4 Mix";
    btnModeMix.addEventListener("click", () => this._setQuestionMode("mix"));
    modeGroup.append(btnModeP3, btnModeMix);

    // View Switch (Plaza Workbench vs Class Gallery)
    const tabGroup = document.createElement("div");
    tabGroup.className = "sm-pill-group";
    const btnTabPlaza = document.createElement("button");
    btnTabPlaza.type = "button";
    btnTabPlaza.className = "sm-pill-btn active";
    btnTabPlaza.textContent = "Plaza";
    btnTabPlaza.addEventListener("click", () => this._setTab("plaza"));

    const btnTabGallery = document.createElement("button");
    btnTabGallery.type = "button";
    btnTabGallery.className = "sm-pill-btn";
    btnTabGallery.textContent = "Gallery (0)";
    btnTabGallery.addEventListener("click", () => this._setTab("gallery"));
    tabGroup.append(btnTabPlaza, btnTabGallery);

    // Coin Balance Pill
    const coinPill = document.createElement("div");
    coinPill.className = "sm-coin-pill";
    const coinIcon = document.createElement("canvas");
    coinIcon.className = "sm-pixel-icon";
    coinIcon.style.width = "16px";
    coinIcon.style.height = "16px";
    coinIcon.setAttribute("aria-hidden", "true");
    paintSnowmanUiIcon(coinIcon, "coin");
    const coinVal = document.createElement("span");
    coinVal.textContent = "0 Coins";
    coinPill.append(coinIcon, coinVal);

    // Procedural Web Audio Mute + Volume Slider
    const audioBox = document.createElement("div");
    audioBox.className = "sm-audio-controls";
    const muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.className = "sm-icon-btn";
    muteBtn.title = "Toggle Winter Foley Audio";
    muteBtn.setAttribute("aria-label", "Toggle Winter Foley Audio");
    const muteCvs = document.createElement("canvas");
    muteCvs.className = "sm-pixel-icon";
    muteCvs.style.width = "16px";
    muteCvs.style.height = "16px";
    paintSnowmanUiIcon(muteCvs, "sound_on");
    muteBtn.appendChild(muteCvs);
    muteBtn.addEventListener("click", () => {
      if (!this.audio) return;
      const muted = this.audio.toggleMute();
      paintSnowmanUiIcon(muteCvs, muted ? "sound_off" : "sound_on");
      if (!muted) this.audio.playChiselClink(true);
    });

    const volSlider = document.createElement("input");
    volSlider.type = "range";
    volSlider.className = "sm-vol-slider";
    volSlider.min = "0";
    volSlider.max = "100";
    volSlider.value = "72";
    volSlider.setAttribute("aria-label", "Snowman audio volume");
    volSlider.addEventListener("input", () => {
      if (!this.audio) return;
      const v = Number(volSlider.value) / 100;
      this.audio.setVolume(v);
      if (v > 0 && this.audio.muted) {
        this.audio.setMuted(false);
        paintSnowmanUiIcon(muteCvs, "sound_on");
      }
    });
    audioBox.append(muteBtn, volSlider);

    // Close Button
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sm-close-btn";
    closeBtn.id = "smModalCloseBtn";
    closeBtn.setAttribute("aria-label", "Close Build a Snowman Together");
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
      if (this.onClose) this.onClose();
    });

    topRight.append(classSelect, modeGroup, tabGroup, coinPill, audioBox, closeBtn);
    topbar.append(topLeft, topRight);

    // 2. Stage Progress Strip
    const stageBar = document.createElement("div");
    stageBar.className = "sm-stage-bar";

    const stageInfo = document.createElement("div");
    stageInfo.className = "sm-stage-info";
    const stageBadge = document.createElement("span");
    stageBadge.className = "sm-stage-badge";
    stageBadge.textContent = "STAGE 1 / 7";
    const stageTitle = document.createElement("span");
    stageTitle.className = "sm-stage-title";
    stageTitle.textContent = "Rolled Snow Foundation";
    stageInfo.append(stageBadge, stageTitle);

    const progWrap = document.createElement("div");
    progWrap.className = "sm-progress-wrap";
    const progTrack = document.createElement("div");
    progTrack.className = "sm-progress-track";
    const progFill = document.createElement("div");
    progFill.className = "sm-progress-fill";
    progFill.style.width = "0%";
    progTrack.appendChild(progFill);
    const progPct = document.createElement("span");
    progPct.className = "sm-progress-pct";
    progPct.textContent = "0% (0/420)";
    progWrap.append(progTrack, progPct);

    const pipsWrap = document.createElement("div");
    pipsWrap.className = "sm-actions-pips";
    stageBar.append(stageInfo, progWrap, pipsWrap);

    // 3. Split Main Stage (Left Unobstructed Diorama Safe Window + Right Stationary UI Dock)
    const mainBody = document.createElement("div");
    mainBody.className = "sm-main-body";

    const dioramaPane = document.createElement("div");
    dioramaPane.className = "sm-diorama-pane";

    const pixelCanvas = document.createElement("canvas");
    pixelCanvas.className = "sm-pixel-canvas";
    pixelCanvas.id = "smDioramaCanvas";

    const nameplatesLayer = document.createElement("div");
    nameplatesLayer.className = "sm-nameplates-layer";

    const coopBanner = document.createElement("div");
    coopBanner.className = "sm-coop-banner hidden";
    coopBanner.setAttribute("role", "status");
    coopBanner.setAttribute("aria-live", "polite");

    const feedStrip = document.createElement("div");
    feedStrip.className = "sm-feed-strip";

    dioramaPane.append(pixelCanvas, nameplatesLayer, coopBanner, feedStrip);

    const uiDock = document.createElement("aside");
    uiDock.className = "sm-ui-dock";
    uiDock.setAttribute("aria-label", "Snowman Builder Workbench");

    const errorBanner = document.createElement("div");
    errorBanner.className = "sm-error-banner hidden";

    const workbenchSlot = document.createElement("div");
    const leaderboardSlot = document.createElement("div");
    const gallerySlot = document.createElement("div");
    gallerySlot.className = "hidden";

    uiDock.append(errorBanner, workbenchSlot, leaderboardSlot, gallerySlot);
    mainBody.append(dioramaPane, uiDock);
    shell.append(topbar, stageBar, mainBody);
    this.rootEl.appendChild(shell);

    this.els = {
      shell,
      sub,
      classSelect,
      btnModeP3,
      btnModeMix,
      btnTabPlaza,
      btnTabGallery,
      coinVal,
      closeBtn,
      stageBadge,
      stageTitle,
      progFill,
      progPct,
      pipsWrap,
      dioramaPane,
      pixelCanvas,
      nameplatesLayer,
      coopBanner,
      feedStrip,
      uiDock,
      errorBanner,
      workbenchSlot,
      leaderboardSlot,
      gallerySlot
    };
  }

  getDioramaCanvas() {
    return this.els.pixelCanvas;
  }

  getDioramaRect() {
    return this.els.dioramaPane.getBoundingClientRect();
  }

  showError(msg = "") {
    this.errorText = String(msg || "").trim();
    if (!this.errorText) {
      this.els.errorBanner.classList.add("hidden");
      this.els.errorBanner.textContent = "";
    } else {
      this.els.errorBanner.textContent = this.errorText;
      this.els.errorBanner.classList.remove("hidden");
    }
  }

  showCoopBanner(text, durationMs = 3400) {
    if (this.coopBannerTimer) clearTimeout(this.coopBannerTimer);
    this.els.coopBanner.textContent = text;
    this.els.coopBanner.classList.remove("hidden");
    this.coopBannerTimer = setTimeout(() => {
      this.els.coopBanner.classList.add("hidden");
    }, durationMs);
  }

  _setQuestionMode(mode) {
    this.questionMode = mode === "p3" ? "p3" : "mix";
    this.deck.setMode(this.questionMode);
    this.els.btnModeP3.classList.toggle("active", this.questionMode === "p3");
    this.els.btnModeMix.classList.toggle("active", this.questionMode === "mix");
    this.audio?.playSnowCrunch();
    if (this.flowPhase === "question" && this.wrongAttempts === 0) {
      this._drawNextQuestionCard();
    }
  }

  _setTab(tab) {
    this.activeTab = tab === "gallery" ? "gallery" : "plaza";
    this.els.btnTabPlaza.classList.toggle("active", this.activeTab === "plaza");
    this.els.btnTabGallery.classList.toggle("active", this.activeTab === "gallery");
    const isGallery = this.activeTab === "gallery";
    this.els.workbenchSlot.classList.toggle("hidden", isGallery);
    this.els.leaderboardSlot.classList.toggle("hidden", isGallery);
    this.els.gallerySlot.classList.toggle("hidden", !isGallery);
    this.audio?.playSnowCrunch();
    if (isGallery && this.snapshot) {
      renderSnowmanGallery(this.els.gallerySlot, this.snapshot.gallery || []);
    }
  }

  updateOverheadNameplates(anchors = []) {
    const layer = this.els.nameplatesLayer;
    if (!layer) return;
    layer.textContent = "";
    for (const a of anchors) {
      const chip = document.createElement("div");
      chip.className = a.isSelf ? "sm-builder-chip self" : "sm-builder-chip";
      chip.style.left = `${(a.nx * 100).toFixed(1)}%`;
      chip.style.top = `${(a.ny * 100).toFixed(1)}%`;
      chip.textContent = a.label;
      layer.appendChild(chip);
    }
  }

  applySnapshot(snapshot, { preserveActiveAction = true } = {}) {
    if (!snapshot || !snapshot.board) return;
    this.snapshot = snapshot;

    // Auto-default grade question difficulty once based on student's class (3A-3D -> Easy P.3; 4A-4D/staff -> Mix)
    if (!this.questionModeInitialized) {
      this.questionModeInitialized = true;
      const defaultMode = getDefaultQuestionModeForClass(snapshot.user?.className || snapshot.className);
      this.questionMode = defaultMode;
      this.deck.setMode(defaultMode);
      this.els.btnModeP3.classList.toggle("active", defaultMode === "p3");
      this.els.btnModeMix.classList.toggle("active", defaultMode === "mix");
    }

    const { board, user } = snapshot;
    const themeMeta = SNOWMAN_THEME_BY_ID[board.theme] || SNOWMAN_THEME_BY_ID.classic_tophat;
    const stageMeta = SNOWMAN_STAGES[Math.max(0, Math.min(6, (board.stageIndex || 1) - 1))];

    this.els.sub.textContent = `Class ${snapshot.className === "staff" ? "Staff" : snapshot.className} · Round #${board.roundNumber} · ${themeMeta.name}`;
    this.els.coinVal.textContent = `${user?.coins ?? 0} Coins`;
    this.els.btnTabGallery.textContent = `Gallery (${(snapshot.gallery || []).length})`;

    // Admin class selector
    const avail = snapshot.availableClasses || [];
    if (avail.length > 1) {
      this.els.classSelect.classList.remove("hidden");
      if (this.els.classSelect.options.length !== avail.length) {
        this.els.classSelect.textContent = "";
        for (const cls of avail) {
          const opt = document.createElement("option");
          opt.value = cls;
          opt.textContent = cls === "4D" ? "Class 4D [Hidden]" : cls === "staff" ? "Staff Plaza" : `Class ${cls}`;
          this.els.classSelect.appendChild(opt);
        }
      }
      this.els.classSelect.value = snapshot.className;
    } else {
      this.els.classSelect.classList.add("hidden");
    }

    // Stage progress strip
    this.els.stageBadge.textContent = `STAGE ${board.stageIndex} / 7`;
    this.els.stageTitle.textContent = `${stageMeta.title} — ${stageMeta.desc}`;
    this.els.progFill.style.width = `${Math.min(100, board.progressPct || 0)}%`;
    this.els.progPct.textContent = `${Math.round(board.progressPct || 0)}% (${board.progressPoints}/${board.targetPoints})`;

    // 5 Builder Action pips
    const actionsLeft = Number(user?.actionsRemaining) || 0;
    this.els.pipsWrap.textContent = "";
    const pipLabel = document.createElement("span");
    pipLabel.textContent = `Actions (${actionsLeft}/${SNOWMAN_ACTIONS_PER_PASS}):`;
    this.els.pipsWrap.appendChild(pipLabel);
    for (let i = 0; i < SNOWMAN_ACTIONS_PER_PASS; i += 1) {
      const pip = document.createElement("span");
      pip.className = i < actionsLeft ? "sm-pip filled" : "sm-pip";
      this.els.pipsWrap.appendChild(pip);
    }

    // Live feed pills in lower-left of diorama
    this.els.feedStrip.textContent = "";
    for (const item of (snapshot.recentFeed || []).slice(0, 3)) {
      const pill = document.createElement("span");
      pill.className = item.coopSync ? "sm-feed-pill sync" : "sm-feed-pill";
      pill.textContent = item.coopSync
        ? `${item.label} +${item.pointsAdded} pts [CO-OP SYNC!]`
        : `${item.label} +${item.pointsAdded} pts`;
      this.els.feedStrip.appendChild(pill);
    }

    // Render leaderboard
    this._renderLeaderboard(snapshot.contributors || []);
    if (this.activeTab === "gallery") {
      renderSnowmanGallery(this.els.gallerySlot, snapshot.gallery || []);
    }

    // Do not interrupt an in-progress question or mini-activity during a background 4s co-op poll
    if (
      preserveActiveAction &&
      !board.isCompleted &&
      actionsLeft > 0 &&
      (this.flowPhase === "question" || this.flowPhase === "minigame" || this.flowPhase === "submitting")
    ) {
      return;
    }

    if (board.isCompleted) {
      this._stopMinigame();
      this.flowPhase = "idle";
      this._renderFinaleCard(snapshot);
    } else if (actionsLeft <= 0) {
      this._stopMinigame();
      this.flowPhase = "idle";
      this._renderAdmissionTicketCard(snapshot);
    } else if (this.flowPhase === "idle") {
      this._startNextActionQuestion();
    }
  }

  /* ----------------------------------------------------------------------- */
  /* State 1: CSS 3D 10-Coin Admission Ticket                                */
  /* ----------------------------------------------------------------------- */
  _renderAdmissionTicketCard(snapshot) {
    const slot = this.els.workbenchSlot;
    slot.textContent = "";

    const user = snapshot.user || {};
    const isFree = Boolean(user.isAdmin || user.admissionCost === 0);

    const scene = document.createElement("div");
    scene.className = "sm-ticket-scene";

    const card3d = document.createElement("div");
    card3d.className = "sm-ticket-3d";

    const front = document.createElement("div");
    front.className = "sm-ticket-face";

    const kicker = document.createElement("div");
    kicker.className = "sm-ticket-kicker";
    const kLeft = document.createElement("span");
    kLeft.textContent = "ALPINE PLAZA BUILDER PASS";
    const kIcon = document.createElement("canvas");
    kIcon.className = "sm-pixel-icon";
    kIcon.style.width = "20px";
    kIcon.style.height = "16px";
    paintSnowmanUiIcon(kIcon, "ticket");
    kicker.append(kLeft, kIcon);

    const heading = document.createElement("h3");
    heading.className = "sm-ticket-heading";
    heading.textContent = isFree ? "Teacher Free Builder Pass" : "10-Coin Snowman Admission Ticket";

    const desc = document.createElement("p");
    desc.className = "sm-ticket-desc";
    desc.textContent =
      "Includes 5 Builder Actions with familiar class review questions and 3 winter mini-activities. Reach 100% together for 15-30 Coins, 5-10 DEFEND! Bonds, a 50% Greenhouse Seed roll, and a House Snowman Trophy!";

    const admitBtn = document.createElement("button");
    admitBtn.type = "button";
    admitBtn.className = "sm-admit-btn";
    admitBtn.disabled = this.busyAdmit;
    admitBtn.textContent = isFree
      ? "STAMP TEACHER PASS (FREE · 5 ACTIONS)"
      : "GET 5 BUILDER ACTIONS (10 COINS)";

    admitBtn.addEventListener("click", async () => {
      if (this.busyAdmit || !this.onAdmit) return;
      this.busyAdmit = true;
      this.showError("");
      admitBtn.disabled = true;
      admitBtn.textContent = "STAMPING PASS...";
      this.audio?.playCoinClatter();

      const ok = await this.onAdmit();
      this.busyAdmit = false;
      if (ok) {
        card3d.classList.add("flipped");
        this.deck.resetPassMemory();
        setTimeout(() => {
          if (this.snapshot && (this.snapshot.user?.actionsRemaining || 0) > 0) {
            this._startNextActionQuestion();
          }
        }, 560);
      } else {
        admitBtn.disabled = false;
        admitBtn.textContent = isFree
          ? "STAMP TEACHER PASS (FREE · 5 ACTIONS)"
          : "GET 5 BUILDER ACTIONS (10 COINS)";
      }
    });

    front.append(kicker, heading, desc, admitBtn);

    const back = document.createElement("div");
    back.className = "sm-ticket-face sm-ticket-back";
    const backTitle = document.createElement("h3");
    backTitle.className = "sm-ticket-heading";
    backTitle.style.color = "#7ef7d4";
    backTitle.textContent = "PASS STAMPED — 5 ACTIONS READY!";
    const backSub = document.createElement("p");
    backSub.className = "sm-ticket-desc";
    backSub.style.margin = "0";
    backSub.textContent = "Stepping onto the snowy plaza...";
    back.append(backTitle, backSub);

    card3d.append(front, back);
    scene.appendChild(card3d);
    slot.appendChild(scene);
  }

  /* ----------------------------------------------------------------------- */
  /* State 2: Verbatim Easy Hub Game Question + Supportive Retry / Fallback  */
  /* ----------------------------------------------------------------------- */
  _startNextActionQuestion() {
    this._stopMinigame();
    this.flowPhase = "question";
    this.wrongAttempts = 0;
    this.disabledChoices.clear();
    this.questionOutcome = null;
    this.selectedMinigameId = SNOWMAN_MINIGAMES[this.minigameIndexCursor % SNOWMAN_MINIGAMES.length].id;
    this.minigameIndexCursor += 1;
    this._drawNextQuestionCard();
  }

  _drawNextQuestionCard() {
    this.currentQuestion = this.deck.drawNext();
    this._renderQuestionCard();
  }

  _renderQuestionCard(feedbackState = null) {
    const slot = this.els.workbenchSlot;
    slot.textContent = "";
    const q = this.currentQuestion;
    if (!q) return;

    const card = document.createElement("div");
    card.className = "sm-frosted-card";

    // Mini-activity selector tabs at top of workbench so students can pick their favourite winter craft!
    const picker = document.createElement("div");
    picker.className = "sm-mg-picker";
    for (const mg of SNOWMAN_MINIGAMES) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = mg.id === this.selectedMinigameId ? "sm-mg-tab active" : "sm-mg-tab";
      const ic = document.createElement("canvas");
      ic.className = "sm-pixel-icon";
      ic.style.width = "18px";
      ic.style.height = "18px";
      paintSnowmanUiIcon(ic, mg.id);
      const lbl = document.createElement("span");
      lbl.textContent = mg.shortLabel;
      tab.append(ic, lbl);
      tab.addEventListener("click", () => {
        this.selectedMinigameId = mg.id;
        this.audio?.playSnowCrunch();
        this._renderQuestionCard(feedbackState);
      });
      picker.appendChild(tab);
    }
    card.appendChild(picker);

    // Familiar Hub Game Source Badge ("From: ...") + Topic
    const qHead = document.createElement("div");
    qHead.className = "sm-q-header";
    const srcChip = document.createElement("span");
    srcChip.className = "sm-source-chip";
    const sfIcon = document.createElement("canvas");
    sfIcon.className = "sm-pixel-icon";
    sfIcon.style.width = "14px";
    sfIcon.style.height = "14px";
    paintSnowmanUiIcon(sfIcon, "snowflake");
    const srcTxt = document.createElement("span");
    srcTxt.textContent = q.sourceBadge;
    srcChip.append(sfIcon, srcTxt);

    const topicEl = document.createElement("span");
    topicEl.className = "sm-topic-tag";
    topicEl.textContent = `${q.grade} · ${q.topic}`;
    qHead.append(srcChip, topicEl);
    card.appendChild(qHead);

    // High-contrast verbatim question prompt
    const promptEl = document.createElement("p");
    promptEl.className = "sm-q-prompt";
    promptEl.textContent = q.prompt;
    card.appendChild(promptEl);

    // Crisp A/B/C/D buttons
    const grid = document.createElement("div");
    grid.className = "sm-options-grid";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sm-opt-btn";
      const isDisabled = this.disabledChoices.has(idx) || Boolean(feedbackState?.locked);
      btn.disabled = isDisabled;

      if (feedbackState?.showCorrect && idx === q.answerIndex) {
        btn.classList.add("correct");
      } else if (this.disabledChoices.has(idx)) {
        btn.classList.add("hinted");
      }

      const keyBox = document.createElement("span");
      keyBox.className = "sm-opt-key";
      keyBox.textContent = CHOICE_LETTERS[idx] || String(idx + 1);
      const txtSpan = document.createElement("span");
      txtSpan.textContent = optText;
      btn.append(keyBox, txtSpan);

      btn.addEventListener("click", () => this._handleChoicePicked(idx));
      grid.appendChild(btn);
    });
    card.appendChild(grid);

    // Supportive explanation / retry / partial-effort fallback card
    if (feedbackState) {
      const fb = document.createElement("div");
      fb.className = feedbackState.isCorrect ? "sm-feedback-box good" : "sm-feedback-box";
      const fbText = document.createElement("div");
      fbText.textContent = feedbackState.message;
      fb.appendChild(fbText);

      if (feedbackState.actions && feedbackState.actions.length > 0) {
        const actRow = document.createElement("div");
        actRow.className = "sm-feedback-actions";
        for (const act of feedbackState.actions) {
          const ab = document.createElement("button");
          ab.type = "button";
          ab.className = act.secondary ? "sm-action-btn secondary" : "sm-action-btn";
          ab.textContent = act.label;
          ab.addEventListener("click", act.onClick);
          actRow.appendChild(ab);
        }
        fb.appendChild(actRow);
      }
      card.appendChild(fb);
    }

    slot.appendChild(card);
  }

  _handleChoicePicked(choiceIdx) {
    const q = this.currentQuestion;
    if (!q || this.flowPhase !== "question") return;

    if (choiceIdx === q.answerIndex) {
      this.audio?.playAnswerRight();
      this.questionOutcome = {
        correct: true,
        retriedCorrect: this.wrongAttempts > 0
      };
      this._renderQuestionCard({
        isCorrect: true,
        showCorrect: true,
        locked: true,
        message: `Spot on! ${q.explanation} Launching ${
          SNOWMAN_MINIGAMES.find((m) => m.id === this.selectedMinigameId)?.title || "Mini-Activity"
        }...`
      });
      setTimeout(() => {
        if (this.flowPhase === "question") {
          this._launchMinigameStage();
        }
      }, 650);
      return;
    }

    // Supportive wrong-answer handling: zero shame, show original explanation, allow 1 retry or ~50% partial snow-pack!
    this.audio?.playAnswerGentleHint();
    this.wrongAttempts += 1;
    this.disabledChoices.add(choiceIdx);

    if (this.wrongAttempts === 1) {
      this._renderQuestionCard({
        isCorrect: false,
        showCorrect: false,
        locked: false,
        message: `Helpful Hint: ${q.explanation}`,
        actions: [
          {
            label: "Try Another Choice",
            secondary: false,
            onClick: () => {
              this._renderQuestionCard({
                isCorrect: false,
                showCorrect: false,
                locked: false,
                message: `Hint: ${q.explanation}`
              });
            }
          },
          {
            label: "Pack Snow Anyway (~50% Effort)",
            secondary: true,
            onClick: () => {
              this.questionOutcome = { correct: false, retriedCorrect: false };
              this._launchMinigameStage();
            }
          }
        ]
      });
    } else {
      // After 1 retry, reveal correct answer kindly and let student proceed with partial effort snow-pack!
      this.questionOutcome = { correct: false, retriedCorrect: false };
      this._renderQuestionCard({
        isCorrect: false,
        showCorrect: true,
        locked: true,
        message: `Good effort! Correct answer: "${q.correctText}". ${q.explanation}`,
        actions: [
          {
            label: "Continue to Mini-Activity (~50% Effort Pack)",
            secondary: false,
            onClick: () => this._launchMinigameStage()
          }
        ]
      });
    }
  }

  /* ----------------------------------------------------------------------- */
  /* State 3: Interactive 32-Bit Mini-Activity Stage                         */
  /* ----------------------------------------------------------------------- */
  _launchMinigameStage() {
    this._stopMinigame();
    this.flowPhase = "minigame";
    const slot = this.els.workbenchSlot;
    slot.textContent = "";

    const mgMeta =
      SNOWMAN_MINIGAMES.find((m) => m.id === this.selectedMinigameId) || SNOWMAN_MINIGAMES[0];

    const card = document.createElement("div");
    card.className = "sm-frosted-card";

    const head = document.createElement("div");
    head.className = "sm-q-header";
    const chip = document.createElement("span");
    chip.className = "sm-source-chip";
    chip.textContent = mgMeta.title;
    const statusSpan = document.createElement("span");
    statusSpan.className = "sm-topic-tag";
    statusSpan.textContent = "Ready!";
    head.append(chip, statusSpan);

    const instr = document.createElement("p");
    instr.className = "sm-ticket-desc";
    instr.style.marginBottom = "8px";
    instr.textContent = mgMeta.instruction;

    const wrap = document.createElement("div");
    wrap.className = "sm-mg-canvas-wrap";
    const cvs = document.createElement("canvas");
    cvs.className = "sm-mg-canvas";
    wrap.appendChild(cvs);

    const ctrls = document.createElement("div");
    ctrls.className = "sm-mg-controls";

    this.minigameRunner = new SnowmanMinigameRunner(cvs, {
      audio: this.audio,
      onStatusText: (txt) => {
        statusSpan.textContent = txt;
      },
      onComplete: ({ minigameId, scoreRatio }) => {
        void this._submitCompletedAction(minigameId, scoreRatio);
      }
    });

    if (mgMeta.id === "slope_roll") {
      const btnLeft = document.createElement("button");
      btnLeft.type = "button";
      btnLeft.className = "sm-mg-ctrl-btn";
      btnLeft.textContent = "< Steer Left";
      btnLeft.addEventListener("click", () => this.minigameRunner?.nudgeSlope(-1));

      const btnRight = document.createElement("button");
      btnRight.type = "button";
      btnRight.className = "sm-mg-ctrl-btn";
      btnRight.textContent = "Steer Right >";
      btnRight.addEventListener("click", () => this.minigameRunner?.nudgeSlope(1));
      ctrls.append(btnLeft, btnRight);
    } else {
      const btnAct = document.createElement("button");
      btnAct.type = "button";
      btnAct.className = "sm-mg-ctrl-btn";
      btnAct.textContent = mgMeta.id === "craft_bench" ? "CHISEL NEXT MARK" : "LAUNCH SNOW-PACK!";
      btnAct.addEventListener("click", () => this.minigameRunner?.triggerPrimaryAction());
      ctrls.appendChild(btnAct);
    }

    card.append(head, instr, wrap, ctrls);
    slot.appendChild(card);

    this.minigameRunner.start(mgMeta.id);
  }

  _stopMinigame() {
    if (this.minigameRunner) {
      this.minigameRunner.stop();
      this.minigameRunner = null;
    }
  }

  async _submitCompletedAction(minigameId, scoreRatio) {
    this.flowPhase = "submitting";
    const slot = this.els.workbenchSlot;
    slot.textContent = "";
    const waitCard = document.createElement("div");
    waitCard.className = "sm-frosted-card";
    waitCard.style.textAlign = "center";
    waitCard.style.fontWeight = "800";
    waitCard.textContent = "Packing snow onto your Class Snowman...";
    slot.appendChild(waitCard);

    if (!this.onContribute) return;
    const outcome = this.questionOutcome || { correct: true, retriedCorrect: false };
    const res = await this.onContribute({
      minigameId,
      minigameScore: scoreRatio,
      questionId: this.currentQuestion?.id || "",
      questionCorrect: outcome.correct,
      retriedCorrect: outcome.retriedCorrect
    });

    this.flowPhase = "idle";
    if (res && this.snapshot) {
      if ((this.snapshot.user?.actionsRemaining || 0) > 0 && !this.snapshot.board?.isCompleted) {
        this._startNextActionQuestion();
      } else {
        this.applySnapshot(this.snapshot, { preserveActiveAction: false });
      }
    }
  }

  /* ----------------------------------------------------------------------- */
  /* State 4: Stage 7 (100%) Grand Starlight Awakening Finale & Next Round   */
  /* ----------------------------------------------------------------------- */
  _renderFinaleCard(snapshot) {
    const slot = this.els.workbenchSlot;
    slot.textContent = "";

    const card = document.createElement("div");
    card.className = "sm-frosted-card";
    card.style.borderColor = "#ffd166";

    const head = document.createElement("div");
    head.className = "sm-ticket-kicker";
    const spanTxt = document.createElement("span");
    spanTxt.textContent = "100% COMPLETE · GRAND STARLIGHT AWAKENING!";
    const trIcon = document.createElement("canvas");
    trIcon.className = "sm-pixel-icon";
    trIcon.style.width = "18px";
    trIcon.style.height = "18px";
    paintSnowmanUiIcon(trIcon, "trophy");
    head.append(spanTxt, trIcon);

    const title = document.createElement("h3");
    title.className = "sm-ticket-heading";
    title.textContent = `${snapshot.board.title} Awakened!`;

    const reward = snapshot.user?.myFinaleReward;
    const desc = document.createElement("p");
    desc.className = "sm-ticket-desc";
    if (reward) {
      const seedPart = reward.seedLabel
        ? ` + 1 ${reward.seedLabel} (Greenhouse)`
        : "";
      desc.textContent = `Your Finale Rewards: +${reward.coins} Coins, +${reward.bonds} DEFEND! Bonds${seedPart}, and the Snowman Trophy unlocked in your House inventory!`;
    } else {
      desc.textContent =
        "Your class completed this giant snowman together! Start the next winter theme below to earn your own Finale Coins, Bonds, Greenhouse Seed roll, and House Snowman Trophy!";
    }

    const themeLabel = document.createElement("div");
    themeLabel.className = "sm-section-head";
    themeLabel.textContent = "Choose Next Class Snowman Theme";

    const themeSelect = document.createElement("select");
    themeSelect.className = "sm-class-select";
    themeSelect.style.width = "100%";
    themeSelect.style.marginBottom = "10px";
    for (const th of SNOWMAN_THEMES) {
      const opt = document.createElement("option");
      opt.value = th.id;
      opt.textContent = `${th.name} — ${th.subtitle}`;
      if (th.id !== snapshot.board.theme && !themeSelect.value) {
        opt.selected = true;
      }
      themeSelect.appendChild(opt);
    }

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "sm-admit-btn";
    nextBtn.textContent = "START NEW CLASS SNOWMAN ROUND";
    nextBtn.addEventListener("click", async () => {
      if (!this.onNewRound) return;
      nextBtn.disabled = true;
      nextBtn.textContent = "PREPARING FRESH SNOW...";
      await this.onNewRound(themeSelect.value);
    });

    card.append(head, title, desc, themeLabel, themeSelect, nextBtn);
    slot.appendChild(card);
  }

  /* ----------------------------------------------------------------------- */
  /* Contributor Leaderboard ("[display name] · [class number]")             */
  /* ----------------------------------------------------------------------- */
  _renderLeaderboard(contributors = []) {
    const slot = this.els.leaderboardSlot;
    slot.textContent = "";

    const card = document.createElement("div");
    card.className = "sm-frosted-card";

    const head = document.createElement("div");
    head.className = "sm-section-head";
    const hLeft = document.createElement("span");
    hLeft.textContent = "Class Snowman Builders";
    const hRight = document.createElement("span");
    hRight.textContent = `${contributors.length} Active`;
    head.append(hLeft, hRight);
    card.appendChild(head);

    if (contributors.length === 0) {
      const empty = document.createElement("div");
      empty.style.fontSize = "13px";
      empty.style.color = "#b8d2f2";
      empty.style.fontWeight = "700";
      empty.textContent = "Be the first builder in your class to pack snow onto this round!";
      card.appendChild(empty);
    } else {
      const list = document.createElement("div");
      list.className = "sm-contrib-list";
      for (const c of contributors.slice(0, 12)) {
        const row = document.createElement("div");
        row.className = "sm-contrib-row";
        const left = document.createElement("span");
        const rnk = document.createElement("span");
        rnk.className = "sm-contrib-rank";
        rnk.textContent = `#${c.rank}`;
        const nm = document.createElement("span");
        nm.textContent = c.label;
        left.append(rnk, nm);

        const right = document.createElement("span");
        right.className = "sm-contrib-pts";
        right.textContent =
          c.syncCount > 0 ? `+${c.totalPoints} pts (${c.syncCount} Sync)` : `+${c.totalPoints} pts`;
        row.append(left, right);
        list.appendChild(row);
      }
      card.appendChild(list);
    }

    slot.appendChild(card);
  }

  dispose() {
    this._stopMinigame();
    if (this.coopBannerTimer) {
      clearTimeout(this.coopBannerTimer);
      this.coopBannerTimer = null;
    }
  }
}
