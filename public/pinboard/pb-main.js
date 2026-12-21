// Standalone /pinboard Page Controller (v2)
// Coordinates PinboardStageRenderer, PinboardAudioEngine, All 9 Layout Modes, Saved Boards & Exports,
// 60fps Compact Cassette Voice Recorder & Note Player, 4:3 Touch Sketch Pad, Add Picture Pipeline,
// Post Reveals, Teacher Approval Queue, Cloze Sentence Starters, Target Vocab, Comment Presets,
// Peer Proofreading Slips (+3 Coins), 3-Sticker Dot Voting, Mastery Seal (+10 Coins + Seed),
// Forced Class Session Redirect, 4D Isolation, and the -50 Coins Profanity Fine Buzzer.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { checkPadletContent, KIND_LANGUAGE_WARNING } from "/padlet/padlet-profanity.js?v=2";
import { PinboardAudioEngine } from "./pb-audio.js?v=2";
import { PinboardStageRenderer } from "./pb-stage.js?v=4";
import { PINBOARD_THEME_CATALOG, getThemeMeta } from "./pb-themes.js?v=2";
import {
  CARD_COLOR_SWATCHES,
  FASTENER_CATALOG,
  NOTE_FORMAT_CATALOG,
  REACTION_STAMPS,
  drawAnimatedCassetteTape,
  formatAuthorPlate,
  paintPinboardIcon
} from "./pb-notes.js?v=3";
import {
  MAP_PRESET_CATALOG,
  PINBOARD_MODE_CATALOG,
  getEffectiveSections,
  normalizeModeId
} from "./pb-modes.js?v=4";

const REGULAR_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
const ALL_ADMIN_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
const SAFE_PICTURE_TOPICS = [
  "Animals",
  "Hong Kong",
  "Delicious Food",
  "Primary School",
  "Sunny Weather",
  "Sports",
  "Nature Park",
  "Outer Space"
];
const DEFAULT_COMMENT_PRESETS = [
  "Great use of target vocabulary!",
  "Clear and well-organized idea!",
  "Check your past-tense verb!",
  "I agree because...",
  "Interesting detail!"
];
const SKETCH_INKS = [
  { hex: "#0f172a", label: "Midnight Ink" },
  { hex: "#e11d48", label: "Crimson Marker" },
  { hex: "#0284c7", label: "Cobalt Pen" },
  { hex: "#059669", label: "Emerald Brush" },
  { hex: "#d97706", label: "Amber Ochre" },
  { hex: "#7c3aed", label: "Royal Violet" }
];
const SKETCH_SIZES = [
  { px: 3, label: "Fine" },
  { px: 6, label: "Med" },
  { px: 11, label: "Bold" }
];
const MAX_VOICE_SECONDS = 8.0;

const audio = new PinboardAudioEngine();
const canvas = document.getElementById("pbStageCanvas");

const state = {
  user: null,
  isAdmin: false,
  userClass: "4A",
  boards: [],
  boardId: 0,
  board: null,
  posts: [],
  pendingPosts: [],
  pendingComments: [],
  checklist: null,
  vocabCoverage: { usedCount: 0, totalCount: 0, usedWords: [] },
  unrevealedCount: 0,
  remainingDots: 3,
  activeSession: null,
  activeSessionsList: [],
  wasInForcedStudentSession: false,
  returningToHub: false,

  // Teacher drawer state
  selectedClasses: new Set(["4A"]),
  selectedThemeId: "cork_studio",

  // Mode tools state
  linkToolActive: false,
  connectorStyle: "string",
  mapPickReturnToComposer: false,

  // Composer draft state
  editingPostId: 0,
  draftSectionIndex: 0,
  draftFormat: "classic_sticky",
  draftColor: CARD_COLOR_SWATCHES[0].hex,
  draftFastener: "pin_ruby",
  draftMediaType: "none", // "none" | "picture" | "sketch" | "voice"
  draftImageUrl: "",
  draftImageThumbUrl: "",
  draftImageLabel: "",
  draftAudioUrl: "",
  draftAudioPeaks: [],
  draftAudioDuration: 0,
  draftMapX: 0.5,
  draftMapY: 0.5,
  userManuallyPickedFormat: false,
  activeStarterText: "",
  clozeParts: [],
  clozeValues: [],
  activeClozeSlotIdx: -1,

  // Sketch pad state
  sketchInk: SKETCH_INKS[0].hex,
  sketchSize: SKETCH_SIZES[1].px,
  sketchStrokes: [],
  activeSketchStroke: null,

  // Cassette voice recorder deck state
  cassette: {
    modalOpen: false,
    mode: "idle", // "idle" | "recording" | "ready" | "playing"
    reelAngle: 0.35,
    elapsedSec: 0,
    durationSec: 0,
    liveLevel: 0,
    liveBars: new Array(20).fill(0.14),
    peakBuckets: [],
    finalPeaks: [],
    audioDataUrl: "",
    mediaStream: null,
    mediaRecorder: null,
    chunks: [],
    analyser: null,
    analyserBuf: null,
    sourceNode: null,
    previewAudio: null,
    recStartMs: 0,
    lastFrameTs: 0,
    rafId: 0
  },

  // Board / Inspector voice playback state
  playingPostId: 0,
  boardAudioEl: null,
  boardAudioRaf: 0,

  // Inspector state
  inspectedPostId: 0,

  penaltyTimer: null,
  pollTimer: null
};

const stage = new PinboardStageRenderer(canvas, {
  onZoomChanged(zoom) {
    const el = document.getElementById("pbZoomReadout");
    if (el) el.textContent = `${Math.round(zoom * 100)}%`;
  },
  onNotePickup() {
    audio.playPickup();
  },
  onNoteMoved(post, posX, posY, newSection) {
    audio.playDrop();
    void persistNotePosition(post.id, posX, posY, newSection);
  },
  onReact(post, stampType) {
    audio.playReaction(stampType);
    void submitStampReaction(post.id, stampType);
  },
  onToggleLike(post) {
    audio.playReaction("heart");
    void togglePostLike(post.id);
  },
  onToggleDotVote(post) {
    void togglePostDotVote(post.id);
  },
  onToggleAudioPlay(post) {
    toggleBoardPostAudio(post);
  },
  onRevealCard(post) {
    if (!state.isAdmin) return;
    void revealBoardPosts({ postId: post.id });
  },
  onToggleSpotlight(post) {
    if (!state.isAdmin || !state.board) return;
    const nextId = state.board.spotlight_post_id === post.id ? 0 : post.id;
    void updateTeacherSpotlight(nextId);
  },
  onAddSection() {
    if (!state.isAdmin) return;
    void promptAndAddSectionColumn();
  },
  onAddNoteToSection(sectionIndex) {
    audio.playUiClick();
    openComposer({ sectionIndex });
  },
  onConnectorSourcePicked() {
    audio.playUiClick();
    showToast("Source note selected — tap a second note to draw a directional connector.");
  },
  onConnectNotes(fromId, toId, style) {
    audio.playPinNote("paperclip");
    void toggleBoardConnector(fromId, toId, style);
  },
  onMapLocationPicked(mapX, mapY) {
    audio.playPinNote("pin_cobalt");
    state.draftMapX = mapX;
    state.draftMapY = mapY;
    document.getElementById("pbMapPickBanner").hidden = true;
    updateMapCoordsReadout();
    if (state.mapPickReturnToComposer) {
      state.mapPickReturnToComposer = false;
      document.getElementById("pbComposerModal").hidden = false;
    }
  },
  onMapPinSelected() {
    audio.playUiClick();
  },
  onSelectNote(post) {
    audio.playUiClick();
    openNoteInspector(post.id);
  }
});

function showToast(msg, durationMs = 3400) {
  const wrap = document.getElementById("pbToasts");
  if (!wrap) return;
  const item = document.createElement("div");
  item.className = "pb-toast";
  item.textContent = String(msg || "");
  wrap.appendChild(item);
  setTimeout(() => {
    item.remove();
  }, durationMs);
}

function triggerProfanityPenaltyAlert(data) {
  audio.playProfanityBuzzer();
  stage.vfx.camera.addTrauma(0.68);
  document.body.classList.remove("pb-crimson-shake");
  void document.body.offsetWidth;
  document.body.classList.add("pb-crimson-shake");

  const banner = document.getElementById("pbPenaltyBanner");
  const msgEl = document.getElementById("pbPenaltyMessage");
  const amtEl = document.getElementById("pbPenaltyAmount");
  const coins = Number(data?.penaltyCoins) || 50;
  if (msgEl) {
    msgEl.textContent =
      data?.error || "Inappropriate language or emoji is not allowed on Class Pinboard. Incident logged.";
  }
  if (amtEl) {
    amtEl.textContent = `-${coins} COINS`;
  }
  if (banner) {
    banner.hidden = false;
  }
  if (state.penaltyTimer) clearTimeout(state.penaltyTimer);
  state.penaltyTimer = setTimeout(() => {
    if (banner) banner.hidden = true;
    document.body.classList.remove("pb-crimson-shake");
  }, 6500);
}

function checkApiPenalty(res) {
  if (res?.data?.penalized) {
    triggerProfanityPenaltyAlert(res.data);
    return true;
  }
  return false;
}

function paintAllStaticIcons() {
  paintPinboardIcon(
    document.getElementById("pbMuteIconCanvas"),
    audio.muted ? "speaker_off" : "speaker_on",
    "#f8fafc",
    "#38bdf8"
  );
  paintPinboardIcon(document.getElementById("pbTeacherBtnCanvas"), "teacher_sliders", "#04101d", "#0284c7");
  paintPinboardIcon(document.getElementById("pbNewNoteIconCanvas"), "plus_note", "#0f172a", "#d97706");
  paintPinboardIcon(document.getElementById("pbDockCameraCanvas"), "camera", "#04101d", "#f8fafc");
  paintPinboardIcon(document.getElementById("pbDockSketchCanvas"), "sketch_brush", "#022c22", "#fef3c7");
  paintPinboardIcon(document.getElementById("pbDockVoiceCanvas"), "mic_cassette", "#fff7ed", "#fde68a");
  paintPinboardIcon(document.getElementById("pbModalCameraCanvas"), "camera", "#04101d", "#f8fafc");
  paintPinboardIcon(document.getElementById("pbModalSketchCanvas"), "sketch_brush", "#022c22", "#fef3c7");
  paintPinboardIcon(document.getElementById("pbModalVoiceCanvas"), "mic_cassette", "#fff7ed", "#fde68a");
  paintPinboardIcon(document.getElementById("pbPicModalCameraCanvas"), "camera", "#38bdf8", "#f8fafc");
  paintPinboardIcon(document.getElementById("pbSketchModalIconCanvas"), "sketch_brush", "#34d399", "#fde68a");
  paintPinboardIcon(document.getElementById("pbVoiceModalIconCanvas"), "mic_cassette", "#fb923c", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbAttachedVoiceCanvas"), "mic_cassette", "#fb923c", "#34d399");
  paintPinboardIcon(document.getElementById("pbInspectorCassetteIcon"), "mic_cassette", "#34d399", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbClearSpotCanvas"), "spotlight", "#fde047", "#f59e0b");
  paintPinboardIcon(document.getElementById("pbResetViewCanvas"), "reset_compass", "#f8fafc", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbDrawerBeaconCanvas"), "broadcast_beacon", "#f8fafc", "#34d399");
  paintPinboardIcon(document.getElementById("pbUploadTrayCanvas"), "upload_tray", "#022c22", "#10b981");
  paintPinboardIcon(document.getElementById("pbFrozenLockCanvas"), "lock", "#bae6fd", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbRevealEyeCanvas"), "eye_reveal", "#fef3c7", "#f59e0b");
  paintPinboardIcon(document.getElementById("pbLinkNotesCanvas"), "connector_link", "#f8fafc", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbExportPngIconCanvas"), "download_poster", "#022c22", "#065f46");
}

async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({ ok: false, error: "Unexpected server response." }));
  return { status: res.status, ok: res.ok && data?.ok !== false, data };
}

/* =========================================================
   9 PINBOARD MODES, 14 THEMES & TEACHER CONTROLS BUILDERS
   ========================================================= */
function buildModeSelectors() {
  const strip = document.getElementById("pbModeStrip");
  if (strip) {
    strip.innerHTML = "";
    for (const m of PINBOARD_MODE_CATALOG) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-mode-pill";
      btn.dataset.modeId = m.id;
      btn.textContent = m.label;
      btn.title = `${m.label}: ${m.desc}`;
      btn.addEventListener("click", () => {
        if (!state.isAdmin) {
          showToast(`Current board layout: ${m.label} (${m.desc})`);
          return;
        }
        if (!state.boardId) {
          const sel = document.getElementById("pbTeacherModeSelect");
          if (sel) sel.value = m.id;
          syncModeDependentDrawerUi(m.id);
          return;
        }
        audio.playThemeSwitch();
        void quickPatchCurrentBoard({ layoutType: m.id }, `Switched layout to ${m.label}`);
      });
      strip.appendChild(btn);
    }
  }

  const drawerModeSel = document.getElementById("pbTeacherModeSelect");
  if (drawerModeSel) {
    drawerModeSel.innerHTML = "";
    for (const m of PINBOARD_MODE_CATALOG) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = `${m.label} — ${m.desc}`;
      drawerModeSel.appendChild(opt);
    }
    drawerModeSel.addEventListener("change", () => {
      syncModeDependentDrawerUi(drawerModeSel.value);
    });
  }

  const mapSel = document.getElementById("pbMapPresetSelect");
  if (mapSel) {
    mapSel.innerHTML = "";
    for (const mp of MAP_PRESET_CATALOG) {
      const opt = document.createElement("option");
      opt.value = mp.id;
      opt.textContent = mp.label;
      mapSel.appendChild(opt);
    }
  }
}

function syncModeDependentDrawerUi(modeId) {
  const mode = normalizeModeId(modeId);
  const secToggleWrap = document.getElementById("pbSectionsToggleWrap");
  const secCheck = document.getElementById("pbSectionsEnabledCheck");
  const secEditor = document.getElementById("pbSectionsEditorWrap");
  const mapWrap = document.getElementById("pbMapSettingsWrap");

  if (mode === "wall" || mode === "freeform") {
    if (secCheck) {
      secCheck.checked = false;
      secCheck.disabled = true;
    }
    if (secToggleWrap) secToggleWrap.style.opacity = "0.5";
    if (secEditor) secEditor.hidden = true;
  } else if (mode === "columns") {
    if (secCheck) {
      secCheck.checked = true;
      secCheck.disabled = true;
    }
    if (secToggleWrap) secToggleWrap.style.opacity = "0.85";
    if (secEditor) secEditor.hidden = false;
  } else {
    if (secCheck) secCheck.disabled = false;
    if (secToggleWrap) secToggleWrap.style.opacity = "1";
    if (secEditor) secEditor.hidden = !secCheck?.checked;
  }

  if (mapWrap) {
    mapWrap.hidden = mode !== "map";
  }
}

function buildThemeSelectors() {
  const quickSel = document.getElementById("pbThemeQuickSelect");
  if (quickSel) {
    quickSel.innerHTML = "";
    const statGroup = document.createElement("optgroup");
    statGroup.label = "Static Studio Surfaces (7)";
    const animGroup = document.createElement("optgroup");
    animGroup.label = "Live-Animated Canvas Worlds (7)";

    for (const t of PINBOARD_THEME_CATALOG) {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = t.label;
      if (t.category === "animated") animGroup.appendChild(opt);
      else statGroup.appendChild(opt);
    }
    quickSel.appendChild(statGroup);
    quickSel.appendChild(animGroup);

    quickSel.addEventListener("change", () => {
      const nextTheme = quickSel.value;
      audio.playThemeSwitch();
      stage.setTheme(nextTheme);
      state.selectedThemeId = nextTheme;
      syncTeacherThemeSelectionUi();

      if (state.isAdmin && state.boardId > 0) {
        void persistTeacherThemeChange(nextTheme);
      } else {
        showToast(`Local preview: ${getThemeMeta(nextTheme).label}`);
      }
    });
  }

  const grid = document.getElementById("pbTeacherThemeGrid");
  if (grid) {
    grid.innerHTML = "";
    for (const t of PINBOARD_THEME_CATALOG) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-theme-card";
      btn.dataset.themeId = t.id;

      const sw = document.createElement("span");
      sw.className = "pb-theme-swatch";
      sw.style.background = t.swatch;

      const labelWrap = document.createElement("span");
      labelWrap.textContent = t.category === "animated" ? `${t.label} [Live]` : t.label;

      btn.appendChild(sw);
      btn.appendChild(labelWrap);
      btn.addEventListener("click", () => {
        audio.playThemeSwitch();
        state.selectedThemeId = t.id;
        stage.setTheme(t.id);
        if (quickSel) quickSel.value = t.id;
        syncTeacherThemeSelectionUi();
        if (state.isAdmin && state.boardId > 0) {
          void persistTeacherThemeChange(t.id);
        }
      });
      grid.appendChild(btn);
    }
    syncTeacherThemeSelectionUi();
  }
}

function syncTeacherThemeSelectionUi() {
  const cards = document.querySelectorAll("#pbTeacherThemeGrid .pb-theme-card");
  cards.forEach((c) => {
    c.classList.toggle("is-selected", c.dataset.themeId === state.selectedThemeId);
  });
}

function buildTeacherClassSelector() {
  const grid = document.getElementById("pbClassToggleGrid");
  if (!grid) return;
  grid.innerHTML = "";

  for (const cls of ALL_ADMIN_CLASSES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pb-class-toggle${cls === "4D" ? " is-4d" : ""}`;
    btn.dataset.cls = cls;
    btn.textContent = cls === "4D" ? "4D [ISO]" : cls;
    btn.addEventListener("click", () => {
      audio.playUiClick();
      if (cls === "4D") {
        state.selectedClasses = new Set(["4D"]);
      } else {
        state.selectedClasses.delete("4D");
        if (state.selectedClasses.has(cls) && state.selectedClasses.size > 1) {
          state.selectedClasses.delete(cls);
        } else {
          state.selectedClasses.add(cls);
        }
      }
      syncClassToggleButtons();
      if (state.selectedClasses.size === 1) {
        const onlyCls = Array.from(state.selectedClasses)[0];
        void switchBoardForClass(onlyCls);
      }
    });
    grid.appendChild(btn);
  }

  document.getElementById("pbSelectAllRegularBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.selectedClasses = new Set(REGULAR_CLASSES);
    syncClassToggleButtons();
  });

  document.getElementById("pbClearClassesBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    const first = Array.from(state.selectedClasses)[0] || "4A";
    state.selectedClasses = new Set([first]);
    syncClassToggleButtons();
  });

  syncClassToggleButtons();
}

function syncClassToggleButtons() {
  document.querySelectorAll("#pbClassToggleGrid .pb-class-toggle").forEach((btn) => {
    btn.classList.toggle("is-selected", state.selectedClasses.has(btn.dataset.cls));
  });
}

function collectTeacherDrawerSettingsPayload() {
  const title = (document.getElementById("pbSessionTitleInput")?.value || "").trim();
  const promptText = (document.getElementById("pbSessionPromptInput")?.value || "").trim();
  const layoutType = normalizeModeId(document.getElementById("pbTeacherModeSelect")?.value || "wall");
  const sectionsEnabled = Boolean(document.getElementById("pbSectionsEnabledCheck")?.checked);
  const rawSections = (document.getElementById("pbSectionsListInput")?.value || "")
    .split(/[,|\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const mapPreset = document.getElementById("pbMapPresetSelect")?.value || "hk_kowloon";
  const mapImageUrl = (document.getElementById("pbCustomMapUrlInput")?.value || "").trim();
  const sentenceStarters = parseSentenceStarters(document.getElementById("pbTeacherStartersInput")?.value || "");
  const targetVocab = (document.getElementById("pbTeacherVocabInput")?.value || "")
    .split(/[,|\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const postRevealMode = Boolean(document.getElementById("pbPostRevealCheck")?.checked);
  const requireApproval = Boolean(document.getElementById("pbRequireApprovalCheck")?.checked);
  const isFrozen = Boolean(document.getElementById("pbFreezeBoardCheck")?.checked);
  const anonymousMode = Boolean(document.getElementById("pbAnonymousModeCheck")?.checked);
  const dotVotingEnabled = Boolean(document.getElementById("pbDotVotingCheck")?.checked);
  const allowLikes = Boolean(document.getElementById("pbAllowLikesCheck")?.checked);
  const allowComments = Boolean(document.getElementById("pbAllowCommentsCheck")?.checked);
  const commentMode = document.getElementById("pbCommentModeSelect")?.value || "presets_only";
  const commentPresets = (document.getElementById("pbCommentPresetsInput")?.value || "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    title: title || state.board?.title || "Class Pinboard",
    promptText,
    themeId: state.selectedThemeId,
    layoutType,
    sectionsEnabled,
    sections: rawSections,
    mapPreset,
    mapImageUrl,
    sentenceStarters,
    targetVocab,
    postRevealMode,
    requireApproval,
    isFrozen,
    anonymousMode,
    dotVotingEnabled,
    allowLikes,
    allowComments,
    commentMode,
    commentPresets: commentPresets.length > 0 ? commentPresets : DEFAULT_COMMENT_PRESETS
  };
}

function populateTeacherDrawerFromBoard(b) {
  if (!state.isAdmin || !b) return;
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = v;
  };
  const setChk = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.checked = Boolean(v);
  };

  setVal("pbSessionTitleInput", b.title || "");
  setVal("pbSessionPromptInput", b.prompt_text || "");
  const mode = normalizeModeId(b.layout_type);
  setVal("pbTeacherModeSelect", mode);
  setChk("pbSectionsEnabledCheck", Number(b.sections_enabled) === 1 || mode === "columns");
  const secList = Array.isArray(b.sections) && b.sections.length > 0 ? b.sections : b.columns || [];
  setVal("pbSectionsListInput", secList.join(", "));
  setVal("pbMapPresetSelect", b.map_preset || "hk_kowloon");
  setVal("pbCustomMapUrlInput", b.map_image_url || "");
  setVal("pbTeacherStartersInput", parseSentenceStarters(b.starters).join(", "));
  setVal("pbTeacherVocabInput", (b.vocab || []).join(", "));
  setChk("pbPostRevealCheck", Number(b.post_reveal_mode) === 1 || Number(b.mystery_reveal) === 1);
  setChk("pbRequireApprovalCheck", Number(b.require_post_approval) === 1);
  setChk("pbFreezeBoardCheck", Number(b.is_frozen) === 1);
  setChk("pbAnonymousModeCheck", Number(b.anonymous_mode) === 1);
  setChk("pbDotVotingCheck", Number(b.dot_voting_enabled) === 1);
  setChk("pbAllowLikesCheck", Number(b.allow_likes) !== 0);
  setChk("pbAllowCommentsCheck", Number(b.allow_comments) !== 0);
  setVal("pbCommentModeSelect", b.comment_mode || "presets_only");
  const presets = Array.isArray(b.comment_presets) && b.comment_presets.length > 0 ? b.comment_presets : DEFAULT_COMMENT_PRESETS;
  setVal("pbCommentPresetsInput", presets.join("\n"));
  syncModeDependentDrawerUi(mode);
}

/* =========================================================
   COMPOSER, CLOZE SENTENCE STARTERS & LIVE TARGET VOCAB
   ========================================================= */
function buildComposerControls() {
  const fmtGrid = document.getElementById("pbFormatGrid");
  if (fmtGrid) {
    fmtGrid.innerHTML = "";
    for (const fmt of NOTE_FORMAT_CATALOG) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-choice-chip";
      btn.dataset.formatId = fmt.id;
      btn.textContent = fmt.label;
      btn.addEventListener("click", () => {
        audio.playUiClick();
        state.draftFormat = fmt.id;
        state.userManuallyPickedFormat = true;
        syncComposerSelectionUi();
      });
      fmtGrid.appendChild(btn);
    }
  }

  const swatchRow = document.getElementById("pbColorSwatchRow");
  if (swatchRow) {
    swatchRow.innerHTML = "";
    for (const sw of CARD_COLOR_SWATCHES) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "pb-color-dot";
      dot.style.background = sw.hex;
      dot.title = sw.label;
      dot.setAttribute("aria-label", sw.label);
      dot.dataset.hex = sw.hex;
      dot.addEventListener("click", () => {
        audio.playUiClick();
        state.draftColor = sw.hex;
        syncComposerSelectionUi();
      });
      swatchRow.appendChild(dot);
    }
  }

  const fastSel = document.getElementById("pbFastenerSelect");
  if (fastSel) {
    fastSel.innerHTML = "";
    for (const f of FASTENER_CATALOG) {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = f.label;
      fastSel.appendChild(opt);
    }
    fastSel.addEventListener("change", () => {
      state.draftFastener = fastSel.value;
    });
  }

  const ta = document.getElementById("pbNoteTextarea");
  const titleIn = document.getElementById("pbComposerTitleInput");
  const onDraftTextChanged = () => {
    const bodyVal = ta?.value || "";
    const titleVal = titleIn?.value || "";
    const counterEl = document.getElementById("pbCharCounter");
    if (counterEl) counterEl.textContent = `${bodyVal.length} / 600`;

    // Cloze blank jumper button visibility
    const nextBlankBtn = document.getElementById("pbNextClozeBlankBtn");
    if (nextBlankBtn) {
      nextBlankBtn.hidden = !/_{2,}/.test(bodyVal);
    }

    // Live Target Vocabulary matching & Vocab Star Ready badge
    updateComposerVocabHighlight(`${titleVal} ${bodyVal}`);

    // Non-blocking classroom language heads-up (actual -50 Coins penalty enforced on server submit)
    const warn = document.getElementById("pbComposerWarning");
    if (warn) {
      const checkA = bodyVal.trim() ? checkPadletContent(bodyVal, { checkEmoji: true }) : { ok: true };
      const checkB = titleVal.trim() ? checkPadletContent(titleVal, { checkEmoji: true }) : { ok: true };
      if (!checkA.ok || !checkB.ok) {
        warn.textContent = state.isAdmin
          ? KIND_LANGUAGE_WARNING
          : "Warning: Inappropriate words or emojis are blocked and deduct 50 Coins if submitted!";
        warn.hidden = false;
      } else {
        warn.hidden = true;
      }
    }
  };

  ta?.addEventListener("input", onDraftTextChanged);
  titleIn?.addEventListener("input", onDraftTextChanged);

  document.getElementById("pbNextClozeBlankBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    if (state.clozeValues.length > 0 && !document.getElementById("pbClozeBuilderBox")?.hidden) {
      focusNextClozeSlot();
    } else {
      jumpToNextClozeBlank(ta);
    }
  });

  document.getElementById("pbClearClozeBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    resetClozeBuilder({ clearTextarea: true });
    ta?.focus();
  });
}

function parseSentenceStarters(input) {
  const rawItems = Array.isArray(input) ? input : [input];
  const seen = new Set();
  const out = [];
  for (const item of rawItems) {
    for (const part of String(item || "").split(/[,\n]+/)) {
      const clean = part.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function parseStarterCloze(starterText) {
  const raw = String(starterText || "");
  const parts = raw.split(/_{2,}/g);
  return {
    parts,
    slotCount: Math.max(0, parts.length - 1)
  };
}

function renderStarterChipContent(container, starterText) {
  container.innerHTML = "";
  const { parts, slotCount } = parseStarterCloze(starterText);
  if (slotCount === 0) {
    container.textContent = starterText;
    return;
  }
  parts.forEach((part, idx) => {
    if (part) {
      const txt = document.createElement("span");
      txt.textContent = part;
      container.appendChild(txt);
    }
    if (idx < slotCount) {
      const pill = document.createElement("span");
      pill.className = "pb-cloze-pill";
      pill.textContent = "___";
      container.appendChild(pill);
    }
  });
}

function syncClozeSlotWidth(inputEl) {
  if (!inputEl) return;
  const len = Math.max(6, (inputEl.value || "").length + 2);
  inputEl.style.width = `${Math.min(28, len)}ch`;
}

function syncClozeToTextarea() {
  const ta = document.getElementById("pbNoteTextarea");
  if (!ta || state.clozeParts.length === 0) return;
  let built = "";
  for (let i = 0; i < state.clozeParts.length; i++) {
    built += state.clozeParts[i];
    if (i < state.clozeValues.length) {
      const val = String(state.clozeValues[i] || "").trim();
      built += val ? val : "___";
    }
  }
  ta.value = built;
  ta.dispatchEvent(new Event("input"));
}

function setActiveClozeSlot(idx, { focus = false } = {}) {
  state.activeClozeSlotIdx = idx;
  const inputs = document.querySelectorAll("#pbClozeSentence .pb-cloze-slot-input");
  inputs.forEach((el, i) => {
    el.classList.toggle("is-active", i === idx);
    if (focus && i === idx) {
      el.focus();
      el.select();
    }
  });
}

function focusNextClozeSlot(fromIdx = state.activeClozeSlotIdx) {
  const count = state.clozeValues.length;
  if (count === 0) return false;
  for (let step = 1; step <= count; step++) {
    const candidate = (fromIdx + step + count) % count;
    if (!String(state.clozeValues[candidate] || "").trim()) {
      setActiveClozeSlot(candidate, { focus: true });
      return true;
    }
  }
  const next = (fromIdx + 1 + count) % count;
  setActiveClozeSlot(next, { focus: true });
  return true;
}

function resetClozeBuilder({ clearTextarea = false } = {}) {
  state.activeStarterText = "";
  state.clozeParts = [];
  state.clozeValues = [];
  state.activeClozeSlotIdx = -1;
  const box = document.getElementById("pbClozeBuilderBox");
  const sentenceEl = document.getElementById("pbClozeSentence");
  if (box) box.hidden = true;
  if (sentenceEl) sentenceEl.innerHTML = "";
  document.querySelectorAll("#pbStartersRow .pb-starter-chip").forEach((c) => c.classList.remove("is-selected"));
  if (clearTextarea) {
    const ta = document.getElementById("pbNoteTextarea");
    if (ta) {
      ta.value = "";
      ta.dispatchEvent(new Event("input"));
    }
  }
}

function activateStarterInComposer(starterText, { focusSlot = true } = {}) {
  const ta = document.getElementById("pbNoteTextarea");
  if (!ta) return;
  const st = String(starterText || "").trim();
  if (!st) return;

  state.activeStarterText = st;
  document.querySelectorAll("#pbStartersRow .pb-starter-chip").forEach((c) => {
    c.classList.toggle("is-selected", c.dataset.starterText === st);
  });

  const { parts, slotCount } = parseStarterCloze(st);
  const box = document.getElementById("pbClozeBuilderBox");
  const sentenceEl = document.getElementById("pbClozeSentence");

  if (slotCount > 0 && box && sentenceEl) {
    state.clozeParts = parts;
    state.clozeValues = Array(slotCount).fill("");
    state.activeClozeSlotIdx = 0;

    sentenceEl.innerHTML = "";
    parts.forEach((part, idx) => {
      if (part) {
        const span = document.createElement("span");
        span.textContent = part;
        sentenceEl.appendChild(span);
      }
      if (idx < slotCount) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "pb-cloze-slot-input";
        input.placeholder = `blank ${idx + 1}`;
        input.autocomplete = "off";
        input.dataset.slotIndex = String(idx);
        input.setAttribute("aria-label", `Cloze blank ${idx + 1}`);

        input.addEventListener("focus", () => {
          setActiveClozeSlot(idx, { focus: false });
        });
        input.addEventListener("click", () => {
          setActiveClozeSlot(idx, { focus: false });
        });
        input.addEventListener("input", () => {
          state.clozeValues[idx] = input.value;
          input.classList.toggle("is-filled", Boolean(input.value.trim()));
          syncClozeSlotWidth(input);
          syncClozeToTextarea();
        });
        input.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            if (idx < slotCount - 1) {
              setActiveClozeSlot(idx + 1, { focus: true });
            } else {
              ta.focus();
            }
          }
        });

        sentenceEl.appendChild(input);
      }
    });

    box.hidden = false;
    syncClozeToTextarea();
    setActiveClozeSlot(0, { focus: focusSlot });
    return;
  }

  // Starter without cloze slots
  state.clozeParts = [];
  state.clozeValues = [];
  state.activeClozeSlotIdx = -1;
  if (box) box.hidden = true;
  if (sentenceEl) sentenceEl.innerHTML = "";
  if (!ta.value.trim()) {
    ta.value = `${st} `;
  } else {
    ta.value = `${ta.value.trim()} ${st} `;
  }
  ta.dispatchEvent(new Event("input"));
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}

function jumpToNextClozeBlank(textarea, startOffset = null) {
  if (!textarea) return;
  const text = textarea.value || "";
  const from = startOffset !== null ? startOffset : textarea.selectionEnd || 0;
  const rx = /_{2,}/g;
  rx.lastIndex = from;
  let match = rx.exec(text);
  if (!match && from > 0) {
    rx.lastIndex = 0;
    match = rx.exec(text);
  }
  if (match) {
    textarea.focus();
    textarea.setSelectionRange(match.index, match.index + match[0].length);
  } else {
    textarea.focus();
  }
}

function findMatchedVocabWords(text, vocabList = []) {
  const lower = String(text || "").toLowerCase();
  if (!lower.trim() || !Array.isArray(vocabList)) return [];
  const matched = [];
  for (const raw of vocabList) {
    const w = String(raw || "").trim();
    if (!w) continue;
    const escaped = w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = /^[a-z0-9\s'-]+$/i.test(w) ? new RegExp(`\\b${escaped}\\b`, "i") : new RegExp(escaped, "i");
    if (rx.test(lower)) matched.push(w);
  }
  return matched;
}

function updateComposerVocabHighlight(combinedText) {
  const vocab = Array.isArray(state.board?.vocab) ? state.board.vocab : [];
  const matched = findMatchedVocabWords(combinedText, vocab);
  const matchedLower = new Set(matched.map((w) => w.toLowerCase()));

  document.querySelectorAll("#pbComposerVocabRow .pb-choice-chip").forEach((chip) => {
    const word = String(chip.dataset.vocabWord || "").toLowerCase();
    chip.classList.toggle("is-selected", matchedLower.has(word));
  });

  const starBadge = document.getElementById("pbVocabStarBadge");
  if (starBadge) {
    starBadge.hidden = matched.length === 0;
  }
}

function updateMapCoordsReadout() {
  const el = document.getElementById("pbMapCoordsReadout");
  if (el) {
    el.textContent = `Pin at (${Math.round(state.draftMapX * 100)}%, ${Math.round(state.draftMapY * 100)}%)`;
  }
}

function syncComposerSelectionUi() {
  document.querySelectorAll("#pbFormatGrid .pb-choice-chip").forEach((b) => {
    b.classList.toggle("is-selected", b.dataset.formatId === state.draftFormat);
  });
  document.querySelectorAll("#pbColorSwatchRow .pb-color-dot").forEach((d) => {
    d.classList.toggle("is-selected", d.dataset.hex === state.draftColor);
  });
  const fastSel = document.getElementById("pbFastenerSelect");
  if (fastSel) fastSel.value = state.draftFastener;

  const attBox = document.getElementById("pbAttachedPictureBox");
  const attImg = document.getElementById("pbAttachedPreviewImg");
  const attLbl = document.getElementById("pbAttachedPreviewLabel");
  if (state.draftImageUrl) {
    attImg.src = state.draftImageThumbUrl || state.draftImageUrl;
    attLbl.textContent =
      state.draftImageLabel || (state.draftMediaType === "sketch" ? "4:3 Studio Sketch attached" : "Picture attached");
    attBox.hidden = false;
  } else {
    attBox.hidden = true;
    attImg.removeAttribute("src");
  }

  const voiceBox = document.getElementById("pbAttachedVoiceBox");
  const voiceLbl = document.getElementById("pbAttachedVoiceLabel");
  if (state.draftAudioUrl) {
    voiceBox.hidden = false;
    voiceLbl.textContent = `Cassette Voice Clip (${state.draftAudioDuration.toFixed(1)}s) attached`;
  } else {
    voiceBox.hidden = true;
  }
}

function openComposer({ openMediaModal = "", sectionIndex = null, editPost = null, initialStarter = "" } = {}) {
  if (!state.boardId) {
    showToast(
      state.isAdmin
        ? "Create or select a board in Teacher Controls first."
        : "No active Pinboard is open for your class yet."
    );
    return;
  }
  if (!state.isAdmin && (state.board?.status !== "open" || Number(state.board?.is_frozen) === 1)) {
    showToast("This pinboard is currently frozen or locked by your teacher.");
    return;
  }

  const isEditing = Boolean(editPost && editPost.id);
  state.editingPostId = isEditing ? Number(editPost.id) : 0;

  const headingEl = document.getElementById("pbComposerHeading");
  const submitLabel = document.getElementById("pbSubmitNoteLabel");
  if (headingEl) headingEl.textContent = isEditing ? "Edit Sticky Note" : "Pin a Sticky Note";
  if (submitLabel) submitLabel.textContent = "Done";

  if (isEditing) {
    state.userManuallyPickedFormat = true;
    state.draftFormat = editPost.note_format || "classic_sticky";
    state.draftColor = editPost.card_color || CARD_COLOR_SWATCHES[0].hex;
    state.draftFastener = editPost.fastener_type || FASTENER_CATALOG[0].id;
    state.draftMediaType = editPost.media_type || "none";
    state.draftImageUrl = editPost.image_url || "";
    state.draftImageThumbUrl = editPost.image_thumb_url || editPost.image_url || "";
    state.draftImageLabel =
      editPost.media_type === "sketch" ? "Attached Sketch" : editPost.image_url ? "Attached Picture" : "";
    state.draftAudioUrl = editPost.audio_url || "";
    state.draftAudioPeaks = Array.isArray(editPost.audio_peaks) ? editPost.audio_peaks : [];
    state.draftAudioDuration = 0;
    state.draftMapX = Number.isFinite(Number(editPost.map_x)) ? Number(editPost.map_x) : 0.5;
    state.draftMapY = Number.isFinite(Number(editPost.map_y)) ? Number(editPost.map_y) : 0.5;
  } else {
    state.userManuallyPickedFormat = false;
    state.draftFormat = state.isAdmin ? "holo_vip" : "classic_sticky";
    state.draftColor = CARD_COLOR_SWATCHES[0].hex;
    state.draftFastener = FASTENER_CATALOG[Math.floor(Math.random() * FASTENER_CATALOG.length)].id;
    state.draftMediaType = "none";
    state.draftImageUrl = "";
    state.draftImageThumbUrl = "";
    state.draftImageLabel = "";
    state.draftAudioUrl = "";
    state.draftAudioPeaks = [];
    state.draftAudioDuration = 0;
    state.draftMapX = Number((0.28 + Math.random() * 0.44).toFixed(3));
    state.draftMapY = Number((0.26 + Math.random() * 0.46).toFixed(3));
  }

  const ta = document.getElementById("pbNoteTextarea");
  const titleIn = document.getElementById("pbComposerTitleInput");
  const mapLbl = document.getElementById("pbMapLabelInput");
  if (ta) ta.value = isEditing ? editPost.body_text || "" : "";
  if (titleIn) titleIn.value = isEditing ? editPost.title_text || "" : "";
  if (mapLbl) mapLbl.value = isEditing ? editPost.map_label || "" : "";
  document.getElementById("pbComposerWarning").hidden = true;
  document.getElementById("pbVocabStarBadge").hidden = true;
  document.getElementById("pbNextClozeBlankBtn").hidden = true;
  resetClozeBuilder({ clearTextarea: false });
  document.getElementById("pbCharCounter").textContent = `${(ta?.value || "").length} / 600`;
  if (isEditing && ta) {
    ta.dispatchEvent(new Event("input"));
  }

  // Section / Column selector (circle check-box radio buttons)
  const colWrap = document.getElementById("pbColumnPickerWrap");
  const colGroup = document.getElementById("pbComposerColumnGroup");
  const sections = getEffectiveSections(state.board);
  const resolvedSectionArg =
    sectionIndex !== null && sectionIndex !== undefined
      ? sectionIndex
      : isEditing
        ? Number(editPost.section_index ?? editPost.column_index ?? 0)
        : null;
  if (sections.length > 0 && colGroup) {
    const initialIdx =
      resolvedSectionArg !== null && resolvedSectionArg !== undefined && Number.isInteger(Number(resolvedSectionArg))
        ? Math.max(0, Math.min(sections.length - 1, Number(resolvedSectionArg)))
        : 0;
    state.draftSectionIndex = initialIdx;
    colGroup.innerHTML = "";
    sections.forEach((secName, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-section-radio";
      btn.setAttribute("role", "radio");
      btn.dataset.sectionIndex = String(idx);
      const isSelected = idx === initialIdx;
      btn.classList.toggle("is-selected", isSelected);
      btn.setAttribute("aria-checked", isSelected ? "true" : "false");

      const circle = document.createElement("span");
      circle.className = "pb-circle-check";
      circle.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.className = "pb-section-radio-label";
      label.textContent = secName;

      btn.appendChild(circle);
      btn.appendChild(label);

      btn.addEventListener("click", () => {
        audio.playUiClick();
        state.draftSectionIndex = idx;
        for (const el of colGroup.querySelectorAll(".pb-section-radio")) {
          const active = Number(el.dataset.sectionIndex) === idx;
          el.classList.toggle("is-selected", active);
          el.setAttribute("aria-checked", active ? "true" : "false");
        }
      });

      colGroup.appendChild(btn);
    });
    colWrap.hidden = false;
  } else {
    state.draftSectionIndex = 0;
    if (colWrap) colWrap.hidden = true;
  }

  // Map mode coordinates box
  const mode = normalizeModeId(state.board?.layout_type);
  const mapWrap = document.getElementById("pbComposerMapWrap");
  if (mapWrap) {
    mapWrap.hidden = mode !== "map";
    updateMapCoordsReadout();
  }

  // Sentence Starters with tappable buttons & interactive cloze slots
  const startersWrap = document.getElementById("pbStartersWrap");
  const startersRow = document.getElementById("pbStartersRow");
  const starters = parseSentenceStarters(state.board?.starters);
  if (starters.length > 0) {
    startersRow.innerHTML = "";
    for (const st of starters) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip pb-starter-chip";
      chip.dataset.starterText = st;
      renderStarterChipContent(chip, st);
      chip.addEventListener("click", () => {
        audio.playUiClick();
        activateStarterInComposer(st, { focusSlot: true });
      });
      startersRow.appendChild(chip);
    }
    startersWrap.hidden = false;
  } else {
    startersWrap.hidden = true;
  }

  // Target Vocabulary chips in Composer
  const vocabWrap = document.getElementById("pbComposerVocabWrap");
  const vocabRow = document.getElementById("pbComposerVocabRow");
  const vocab = Array.isArray(state.board?.vocab) ? state.board.vocab : [];
  if (vocab.length > 0) {
    vocabRow.innerHTML = "";
    for (const word of vocab) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip";
      chip.dataset.vocabWord = word;
      chip.textContent = word;
      chip.addEventListener("click", () => {
        audio.playUiClick();
        const clozeBox = document.getElementById("pbClozeBuilderBox");
        if (clozeBox && !clozeBox.hidden && state.clozeValues.length > 0) {
          let targetIdx = state.activeClozeSlotIdx;
          if (targetIdx < 0 || targetIdx >= state.clozeValues.length) {
            targetIdx = state.clozeValues.findIndex((v) => !String(v || "").trim());
            if (targetIdx < 0) targetIdx = 0;
          }
          const slotInput = document.querySelector(`#pbClozeSentence .pb-cloze-slot-input[data-slot-index="${targetIdx}"]`);
          if (slotInput) {
            slotInput.value = word;
            state.clozeValues[targetIdx] = word;
            slotInput.classList.add("is-filled");
            syncClozeSlotWidth(slotInput);
            syncClozeToTextarea();
            const nextEmptyIdx = state.clozeValues.findIndex((v, i) => i > targetIdx && !String(v || "").trim());
            const wrapEmptyIdx = nextEmptyIdx >= 0 ? nextEmptyIdx : state.clozeValues.findIndex((v) => !String(v || "").trim());
            if (wrapEmptyIdx >= 0) {
              setActiveClozeSlot(wrapEmptyIdx, { focus: true });
            } else {
              setActiveClozeSlot(targetIdx, { focus: false });
            }
            return;
          }
        }
        // Replace currently selected ___ blank if highlighted, otherwise insert word cleanly
        const selStart = ta.selectionStart || 0;
        const selEnd = ta.selectionEnd || 0;
        const selected = ta.value.slice(selStart, selEnd);
        if (/^_{2,}$/.test(selected)) {
          ta.value = `${ta.value.slice(0, selStart)}${word}${ta.value.slice(selEnd)}`;
          ta.dispatchEvent(new Event("input"));
          jumpToNextClozeBlank(ta, selStart + word.length);
        } else {
          const pad = ta.value && !ta.value.endsWith(" ") ? " " : "";
          ta.value = `${ta.value}${pad}${word} `;
          ta.dispatchEvent(new Event("input"));
          ta.focus();
        }
      });
      vocabRow.appendChild(chip);
    }
    vocabWrap.hidden = false;
  } else {
    vocabWrap.hidden = true;
  }

  syncComposerSelectionUi();
  document.getElementById("pbComposerModal").hidden = false;

  if (initialStarter && !isEditing) {
    activateStarterInComposer(initialStarter, { focusSlot: true });
  }

  if (openMediaModal === "picture") {
    openPictureModal();
  } else if (openMediaModal === "sketch") {
    openSketchModal();
  } else if (openMediaModal === "voice") {
    openVoiceModal();
  } else {
    setTimeout(() => ta?.focus(), 40);
  }
}

function closeComposer() {
  state.editingPostId = 0;
  document.getElementById("pbComposerModal").hidden = true;
}

/* =========================================================
   KID-SAFE CLIENT-SIDE IMAGE VALIDATION, RESIZE & UPLOAD
   ========================================================= */
function validateAndCompressImageFile(file, maxDim = 920, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No image file selected."));
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      reject(new Error("Please select a JPG, PNG, or WebP picture."));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error("Picture file is too large (max 12 MB before compression)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid or corrupted image file."));
      img.onload = () => {
        if (img.naturalWidth < 16 || img.naturalHeight < 16) {
          reject(new Error("Picture dimensions are too small."));
          return;
        }
        let targetW = img.naturalWidth;
        let targetH = img.naturalHeight;
        if (targetW > maxDim || targetH > maxDim) {
          if (targetW >= targetH) {
            targetH = Math.round((targetH / targetW) * maxDim);
            targetW = maxDim;
          } else {
            targetW = Math.round((targetW / targetH) * maxDim);
            targetH = maxDim;
          }
        }

        const off = document.createElement("canvas");
        off.width = targetW;
        off.height = targetH;
        const octx = off.getContext("2d");
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, targetW, targetH);
        octx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = off.toDataURL("image/jpeg", quality);
        if (dataUrl.length > 340_000) {
          dataUrl = off.toDataURL("image/jpeg", 0.68);
        }
        if (dataUrl.length > 360_000) {
          const smaller = document.createElement("canvas");
          smaller.width = Math.round(targetW * 0.72);
          smaller.height = Math.round(targetH * 0.72);
          const sctx = smaller.getContext("2d");
          sctx.fillStyle = "#ffffff";
          sctx.fillRect(0, 0, smaller.width, smaller.height);
          sctx.drawImage(off, 0, 0, smaller.width, smaller.height);
          dataUrl = smaller.toDataURL("image/jpeg", 0.68);
        }

        resolve({ dataUrl, width: targetW, height: targetH });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function attachPictureToDraft(imageUrl, thumbUrl, label) {
  state.draftMediaType = "picture";
  state.draftImageUrl = imageUrl;
  state.draftImageThumbUrl = thumbUrl || imageUrl;
  state.draftImageLabel = label || "Picture attached";
  if (!state.userManuallyPickedFormat) {
    state.draftFormat = "polaroid_frame";
  }
  audio.playCameraShutter();
  syncComposerSelectionUi();
  closePictureModal();
}

function openPictureModal() {
  document.getElementById("pbPictureModal").hidden = false;
  const grid = document.getElementById("pbImgResultsGrid");
  if (grid && grid.children.length === 0) {
    void runSafeImageSearch("Hong Kong");
  }
}

function closePictureModal() {
  document.getElementById("pbPictureModal").hidden = true;
}

async function runSafeImageSearch(query) {
  const q = String(query || "").trim();
  const statusEl = document.getElementById("pbImgSearchStatus");
  const grid = document.getElementById("pbImgResultsGrid");
  if (!q || !grid) return;

  const cleanCheck = checkPadletContent(q, { checkEmoji: true });
  if (!cleanCheck.ok) {
    statusEl.textContent = "Please search with safe, school-appropriate words only.";
    return;
  }

  statusEl.textContent = `Searching safe educational pictures for "${q}"...`;
  grid.innerHTML = "";

  const { ok, data } = await apiJson(`/api/padlet/image-search?q=${encodeURIComponent(q)}`);
  if (!ok) {
    statusEl.textContent = data?.error || "Could not search pictures right now.";
    return;
  }

  const results = Array.isArray(data.results) ? data.results : [];
  if (results.length === 0) {
    statusEl.textContent = "No pictures found for that word. Try another safe topic.";
    return;
  }

  statusEl.textContent = `Tap a picture below to attach it to your note (${results.length} found):`;
  for (const item of results) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "pb-img-tile";

    const img = document.createElement("img");
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.src = item.thumbUrl || item.imageUrl || item.fullUrl;
    img.alt = item.title || q;

    const cap = document.createElement("span");
    cap.textContent = String(item.title || q).slice(0, 36);

    tile.appendChild(img);
    tile.appendChild(cap);
    tile.addEventListener("click", () => {
      attachPictureToDraft(
        item.imageUrl || item.fullUrl || item.thumbUrl,
        item.thumbUrl || item.imageUrl || item.fullUrl,
        item.title || q
      );
    });
    grid.appendChild(tile);
  }
}

function buildPictureModal() {
  const chipsWrap = document.getElementById("pbSafeTopicChips");
  if (chipsWrap) {
    chipsWrap.innerHTML = "";
    for (const topic of SAFE_PICTURE_TOPICS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-choice-chip";
      btn.textContent = topic;
      btn.addEventListener("click", () => {
        audio.playUiClick();
        const inp = document.getElementById("pbImgSearchInput");
        if (inp) inp.value = topic;
        void runSafeImageSearch(topic);
      });
      chipsWrap.appendChild(btn);
    }
  }

  document.getElementById("pbImgSearchForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("pbImgSearchInput")?.value || "";
    void runSafeImageSearch(q);
  });

  const fileInput = document.getElementById("pbFileUploadInput");
  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    const statusEl = document.getElementById("pbImgSearchStatus");
    if (statusEl) statusEl.textContent = "Validating & compressing your photo...";
    try {
      const { dataUrl } = await validateAndCompressImageFile(file);
      attachPictureToDraft(dataUrl, dataUrl, file.name.slice(0, 36));
      if (statusEl) statusEl.textContent = "Photo attached.";
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not process photo.";
      if (statusEl) statusEl.textContent = msg;
      showToast(msg);
    }
  });
}

/* =========================================================
   4:3 TOUCH SKETCHBOOK PAD STUDIO (ADD SKETCH)
   ========================================================= */
function buildSketchPadModal() {
  const inkRow = document.getElementById("pbSketchInkRow");
  if (inkRow) {
    inkRow.innerHTML = "";
    for (const ink of SKETCH_INKS) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "pb-ink-swatch";
      sw.style.background = ink.hex;
      sw.title = ink.label;
      sw.dataset.hex = ink.hex;
      sw.addEventListener("click", () => {
        audio.playUiClick();
        state.sketchInk = ink.hex;
        syncSketchToolbarUi();
      });
      inkRow.appendChild(sw);
    }
  }

  const sizeRow = document.getElementById("pbSketchSizeRow");
  if (sizeRow) {
    sizeRow.innerHTML = "";
    for (const sz of SKETCH_SIZES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-brush-btn";
      btn.dataset.px = String(sz.px);
      btn.textContent = sz.label;
      btn.addEventListener("click", () => {
        audio.playUiClick();
        state.sketchSize = sz.px;
        syncSketchToolbarUi();
      });
      sizeRow.appendChild(btn);
    }
  }

  const pad = document.getElementById("pbSketchPadCanvas");
  if (pad) {
    const getPadCoords = (e) => {
      const rect = pad.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 480;
      const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 360;
      return [Math.max(0, Math.min(480, sx)), Math.max(0, Math.min(360, sy))];
    };

    pad.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      pad.setPointerCapture?.(e.pointerId);
      const pt = getPadCoords(e);
      state.activeSketchStroke = {
        color: state.sketchInk,
        width: state.sketchSize,
        points: [pt]
      };
      state.sketchStrokes.push(state.activeSketchStroke);
      redrawSketchPad();
    });

    pad.addEventListener("pointermove", (e) => {
      if (!state.activeSketchStroke) return;
      state.activeSketchStroke.points.push(getPadCoords(e));
      redrawSketchPad();
    });

    const finishStroke = () => {
      state.activeSketchStroke = null;
    };
    pad.addEventListener("pointerup", finishStroke);
    pad.addEventListener("pointercancel", finishStroke);
  }

  document.getElementById("pbSketchUndoBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.sketchStrokes.pop();
    redrawSketchPad();
  });

  document.getElementById("pbSketchClearBtn")?.addEventListener("click", () => {
    audio.playDeleteDust();
    state.sketchStrokes = [];
    redrawSketchPad();
  });

  document.getElementById("pbAttachSketchBtn")?.addEventListener("click", () => {
    if (state.sketchStrokes.length === 0) {
      showToast("Draw a quick sketch on the pad before attaching!");
      return;
    }
    const padEl = document.getElementById("pbSketchPadCanvas");
    const dataUrl = padEl.toDataURL("image/jpeg", 0.86);
    state.draftMediaType = "sketch";
    state.draftImageUrl = dataUrl;
    state.draftImageThumbUrl = dataUrl;
    state.draftImageLabel = "4:3 Studio Sketch attached";
    if (!state.userManuallyPickedFormat) {
      state.draftFormat = "torn_notebook";
    }
    audio.playPinNote("tape_striped");
    syncComposerSelectionUi();
    closeSketchModal();
  });

  document.getElementById("pbCloseSketchModalBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    closeSketchModal();
  });

  syncSketchToolbarUi();
  redrawSketchPad();
}

function syncSketchToolbarUi() {
  document.querySelectorAll("#pbSketchInkRow .pb-ink-swatch").forEach((b) => {
    b.classList.toggle("is-selected", b.dataset.hex === state.sketchInk);
  });
  document.querySelectorAll("#pbSketchSizeRow .pb-brush-btn").forEach((b) => {
    b.classList.toggle("is-selected", Number(b.dataset.px) === state.sketchSize);
  });
}

function redrawSketchPad() {
  const pad = document.getElementById("pbSketchPadCanvas");
  if (!pad) return;
  const ctx = pad.getContext("2d");
  const w = 480;
  const h = 360;

  // Warm sketchbook cream paper with subtle classroom grid lines
  ctx.fillStyle = "#fcfaf2";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.lineWidth = 1;
  for (let y = 28; y < h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(244, 63, 94, 0.25)";
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(38, h);
  ctx.stroke();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const st of state.sketchStrokes) {
    if (!st.points || st.points.length === 0) continue;
    ctx.strokeStyle = st.color;
    ctx.fillStyle = st.color;
    ctx.lineWidth = st.width;
    if (st.points.length === 1) {
      ctx.beginPath();
      ctx.arc(st.points[0][0], st.points[0][1], st.width * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(st.points[0][0], st.points[0][1]);
      for (let i = 1; i < st.points.length; i += 1) {
        ctx.lineTo(st.points[i][0], st.points[i][1]);
      }
      ctx.stroke();
    }
  }
}

function openSketchModal() {
  document.getElementById("pbSketchModal").hidden = false;
  redrawSketchPad();
}

function closeSketchModal() {
  document.getElementById("pbSketchModal").hidden = true;
}

/* =========================================================
   COMPACT CASSETTE ANIMATION VOICE RECORDER (ADD VOICE)
   ========================================================= */
function pickSupportedAudioMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus"
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder.isTypeSupported !== "function" || MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return "";
}

function buildVoiceCassetteModal() {
  document.getElementById("pbCassetteRecBtn")?.addEventListener("click", () => {
    void startCassetteRecording();
  });
  document.getElementById("pbCassetteStopBtn")?.addEventListener("click", () => {
    stopCassetteDeck();
  });
  document.getElementById("pbCassettePlayBtn")?.addEventListener("click", () => {
    playCassettePreview();
  });
  document.getElementById("pbCassetteClearBtn")?.addEventListener("click", () => {
    clearCassetteRecording();
  });
  document.getElementById("pbAttachVoiceBtn")?.addEventListener("click", () => {
    attachCassetteToDraft();
  });
  document.getElementById("pbCloseVoiceModalBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    closeVoiceModal();
  });
}

function syncCassetteButtonsUi() {
  const c = state.cassette;
  const recBtn = document.getElementById("pbCassetteRecBtn");
  const stopBtn = document.getElementById("pbCassetteStopBtn");
  const playBtn = document.getElementById("pbCassettePlayBtn");
  const clearBtn = document.getElementById("pbCassetteClearBtn");
  const attachBtn = document.getElementById("pbAttachVoiceBtn");

  const isBusy = c.mode === "recording" || c.mode === "playing";
  const hasTape = Boolean(c.audioDataUrl);

  if (recBtn) {
    recBtn.disabled = isBusy;
    recBtn.classList.toggle("is-depressed", c.mode === "recording");
  }
  if (stopBtn) {
    stopBtn.disabled = !isBusy;
  }
  if (playBtn) {
    playBtn.disabled = isBusy || !hasTape;
    playBtn.classList.toggle("is-depressed", c.mode === "playing");
  }
  if (clearBtn) {
    clearBtn.disabled = isBusy || !hasTape;
  }
  if (attachBtn) {
    attachBtn.disabled = isBusy || !hasTape;
  }
}

function setCassetteStatus(msg) {
  const el = document.getElementById("pbCassetteStatusText");
  if (el) el.textContent = msg;
}

function openVoiceModal() {
  const c = state.cassette;
  c.modalOpen = true;
  document.getElementById("pbVoiceModal").hidden = false;
  syncCassetteButtonsUi();
  c.lastFrameTs = performance.now();
  if (!c.rafId) {
    c.rafId = requestAnimationFrame((ts) => tickCassetteRecorderCanvas(ts));
  }
}

function closeVoiceModal() {
  const c = state.cassette;
  stopCassetteDeck({ silent: true });
  c.modalOpen = false;
  if (c.rafId) {
    cancelAnimationFrame(c.rafId);
    c.rafId = 0;
  }
  document.getElementById("pbVoiceModal").hidden = true;
}

function releaseCassetteMicStream() {
  const c = state.cassette;
  if (c.sourceNode) {
    try { c.sourceNode.disconnect(); } catch {}
    c.sourceNode = null;
  }
  c.analyser = null;
  if (c.mediaStream) {
    c.mediaStream.getTracks().forEach((tr) => tr.stop());
    c.mediaStream = null;
  }
}

async function startCassetteRecording() {
  const c = state.cassette;
  if (c.mode === "recording") return;
  stopBoardPostAudio();

  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    setCassetteStatus("Microphone recording is not supported in this browser.");
    showToast("Microphone recording is not available on this device.");
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    c.mediaStream = stream;
    c.chunks = [];
    c.peakBuckets = [];
    c.finalPeaks = [];
    c.audioDataUrl = "";
    c.elapsedSec = 0;
    c.durationSec = 0;
    c.recStartMs = performance.now();

    // Connect live Web Audio AnalyserNode for real-time dancing cassette equalizer bars & VU meters
    const actx = audio._ensureContext();
    if (actx) {
      if (actx.state === "suspended") await actx.resume().catch(() => {});
      c.sourceNode = actx.createMediaStreamSource(stream);
      c.analyser = actx.createAnalyser();
      c.analyser.fftSize = 256;
      c.analyser.smoothingTimeConstant = 0.72;
      c.analyserBuf = new Uint8Array(c.analyser.fftSize);
      c.sourceNode.connect(c.analyser);
    }

    const mimeType = pickSupportedAudioMime();
    const recOpts = mimeType
      ? { mimeType, audioBitsPerSecond: 32000 }
      : { audioBitsPerSecond: 32000 };
    const recorder = new MediaRecorder(stream, recOpts);
    c.mediaRecorder = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) c.chunks.push(ev.data);
    };

    recorder.onstop = () => {
      releaseCassetteMicStream();
      const recordedDuration = Math.max(0.4, Math.min(MAX_VOICE_SECONDS, (performance.now() - c.recStartMs) / 1000));
      c.durationSec = recordedDuration;
      c.finalPeaks = downsamplePeakBuckets(c.peakBuckets, 24);

      const blob = new Blob(c.chunks, { type: recorder.mimeType || "audio/webm" });
      const reader = new FileReader();
      reader.onloadend = () => {
        const resultStr = String(reader.result || "");
        if (resultStr.length > 550_000) {
          c.mode = "idle";
          c.audioDataUrl = "";
          setCassetteStatus("Voice clip exceeded size limit — please record a crisp 8-second clip.");
        } else {
          c.audioDataUrl = resultStr;
          c.mode = "ready";
          setCassetteStatus(`Tape ready (${c.durationSec.toFixed(1)}s recorded) — press PLAY to audition or Attach Cassette.`);
        }
        syncCassetteButtonsUi();
      };
      reader.readAsDataURL(blob);
    };

    audio.playCassetteClunk("engage");
    recorder.start(120);
    c.mode = "recording";
    setCassetteStatus("RECORDING ON TAPE — speak your English sentence clearly (8.0s max)...");
    syncCassetteButtonsUi();
  } catch {
    releaseCassetteMicStream();
    c.mode = "idle";
    setCassetteStatus("Microphone permission was denied. Allow microphone access to record a cassette clip.");
    syncCassetteButtonsUi();
  }
}

function downsamplePeakBuckets(raw, targetLen = 24) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return new Array(targetLen).fill(0.28);
  }
  const out = [];
  for (let i = 0; i < targetLen; i += 1) {
    const start = Math.floor((i / targetLen) * raw.length);
    const end = Math.max(start + 1, Math.floor(((i + 1) / targetLen) * raw.length));
    let maxVal = 0.1;
    for (let j = start; j < end && j < raw.length; j += 1) {
      if (raw[j] > maxVal) maxVal = raw[j];
    }
    out.push(Number(Math.min(1, Math.max(0.1, maxVal)).toFixed(3)));
  }
  return out;
}

function stopCassetteDeck({ silent = false } = {}) {
  const c = state.cassette;
  if (c.mode === "recording" && c.mediaRecorder && c.mediaRecorder.state !== "inactive") {
    if (!silent) audio.playCassetteClunk("stop");
    c.mediaRecorder.stop();
    return;
  }
  if (c.mode === "playing" && c.previewAudio) {
    if (!silent) audio.playCassetteClunk("stop");
    c.previewAudio.pause();
    c.previewAudio.currentTime = 0;
    c.mode = c.audioDataUrl ? "ready" : "idle";
    c.elapsedSec = 0;
    syncCassetteButtonsUi();
  }
}

function playCassettePreview() {
  const c = state.cassette;
  if (!c.audioDataUrl) return;
  stopBoardPostAudio();
  if (c.previewAudio) {
    c.previewAudio.pause();
  }
  const el = new Audio(c.audioDataUrl);
  c.previewAudio = el;
  audio.playCassetteClunk("engage");
  c.mode = "playing";
  c.elapsedSec = 0;
  setCassetteStatus("PLAYING CASSETTE PREVIEW — reels spinning...");
  syncCassetteButtonsUi();

  el.onended = () => {
    audio.playCassetteClunk("stop");
    c.mode = "ready";
    c.elapsedSec = c.durationSec;
    setCassetteStatus(`Tape ready (${c.durationSec.toFixed(1)}s) — click Attach Cassette to pin it to your note.`);
    syncCassetteButtonsUi();
  };
  el.onerror = () => {
    c.mode = "ready";
    syncCassetteButtonsUi();
  };
  el.play().catch(() => {
    c.mode = "ready";
    syncCassetteButtonsUi();
  });
}

function clearCassetteRecording() {
  const c = state.cassette;
  stopCassetteDeck({ silent: true });
  audio.playCassetteClunk("stop");
  c.audioDataUrl = "";
  c.finalPeaks = [];
  c.peakBuckets = [];
  c.elapsedSec = 0;
  c.durationSec = 0;
  c.mode = "idle";
  setCassetteStatus("Cassette cleared — press REC 8s to record a fresh voice clip.");
  syncCassetteButtonsUi();
}

function attachCassetteToDraft() {
  const c = state.cassette;
  if (!c.audioDataUrl) return;
  state.draftAudioUrl = c.audioDataUrl;
  state.draftAudioPeaks = c.finalPeaks.length > 0 ? [...c.finalPeaks] : new Array(24).fill(0.32);
  state.draftAudioDuration = c.durationSec || 4.0;
  if (!state.draftImageUrl) {
    state.draftMediaType = "voice";
  }
  audio.playCassetteClunk("engage");
  syncComposerSelectionUi();
  closeVoiceModal();
}

function tickCassetteRecorderCanvas(ts) {
  const c = state.cassette;
  if (!c.modalOpen) {
    c.rafId = 0;
    return;
  }
  const dt = Math.min(0.05, Math.max(0.001, (ts - (c.lastFrameTs || ts)) / 1000));
  c.lastFrameTs = ts;

  let progress = 0;
  let activePeaks = c.finalPeaks;

  if (c.mode === "recording") {
    c.elapsedSec = Math.min(MAX_VOICE_SECONDS, (ts - c.recStartMs) / 1000);
    progress = c.elapsedSec / MAX_VOICE_SECONDS;
    c.reelAngle += dt * 4.8;

    // Sample live microphone waveform RMS & equalizer bars
    if (c.analyser && c.analyserBuf) {
      c.analyser.getByteTimeDomainData(c.analyserBuf);
      let sumSq = 0;
      const step = Math.max(1, Math.floor(c.analyserBuf.length / 20));
      for (let i = 0; i < 20; i += 1) {
        const sample = (c.analyserBuf[i * step] - 128) / 128;
        const amp = Math.min(1, Math.abs(sample) * 3.2 + 0.1);
        c.liveBars[i] = c.liveBars[i] * 0.55 + amp * 0.45;
      }
      for (let i = 0; i < c.analyserBuf.length; i += 1) {
        const v = (c.analyserBuf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / c.analyserBuf.length);
      const normPeak = Math.min(1, Math.max(0.1, rms * 4.4));
      c.liveLevel = c.liveLevel * 0.6 + normPeak * 0.4;
      c.peakBuckets.push(normPeak);
    } else {
      c.liveLevel = 0.35 + 0.25 * Math.abs(Math.sin(ts * 0.009));
      for (let i = 0; i < 20; i += 1) {
        c.liveBars[i] = 0.2 + 0.6 * Math.abs(Math.sin(ts * 0.012 + i * 0.6));
      }
      c.peakBuckets.push(c.liveLevel);
    }
    activePeaks = c.liveBars;

    if (c.elapsedSec >= MAX_VOICE_SECONDS) {
      stopCassetteDeck();
    }
  } else if (c.mode === "playing" && c.previewAudio) {
    const dur = Number.isFinite(c.previewAudio.duration) && c.previewAudio.duration > 0
      ? c.previewAudio.duration
      : Math.max(0.5, c.durationSec);
    c.elapsedSec = Math.min(dur, c.previewAudio.currentTime || 0);
    progress = Math.min(1, c.elapsedSec / dur);
    c.reelAngle += dt * 4.6;
    const pIdx = c.finalPeaks.length > 0 ? Math.min(c.finalPeaks.length - 1, Math.floor(progress * c.finalPeaks.length)) : 0;
    c.liveLevel = c.finalPeaks[pIdx] || 0.45;
  } else if (c.mode === "ready") {
    progress = Math.min(1, c.durationSec / MAX_VOICE_SECONDS);
    c.liveLevel *= 0.88;
  } else {
    c.liveLevel *= 0.88;
  }

  renderCassetteDeckCanvas(progress, activePeaks);
  c.rafId = requestAnimationFrame((nextTs) => tickCassetteRecorderCanvas(nextTs));
}

function renderCassetteDeckCanvas(progress, activePeaks) {
  const cv = document.getElementById("pbCassetteRecorderCanvas");
  if (!cv) return;
  const c = state.cassette;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = 420;
  const cssH = 252;
  if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) {
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(cssH * dpr);
  }
  const ctx = cv.getContext("2d");
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Brushed dark-titanium cassette deck bay
  const bayGrad = ctx.createLinearGradient(0, 0, 0, cssH);
  bayGrad.addColorStop(0, "#0f172a");
  bayGrad.addColorStop(1, "#050811");
  ctx.fillStyle = bayGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, cssW, cssH, 12);
  ctx.fill();

  // Dual L / R Studio LED VU Peak Meters along bottom of deck bay
  const vuY = cssH - 22;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("VU LEVEL", 18, vuY + 5);

  const segCount = 18;
  const segStartX = 76;
  const segW = 14;
  const segGap = 4;
  const activeSegs = Math.round(c.liveLevel * segCount);
  for (let i = 0; i < segCount; i += 1) {
    const lit = (c.mode === "recording" || c.mode === "playing") && i < activeSegs;
    const segColor = i >= 14 ? "#f43f5e" : i >= 10 ? "#fbbf24" : "#34d399";
    ctx.fillStyle = lit ? segColor : "rgba(51, 65, 85, 0.55)";
    ctx.beginPath();
    ctx.roundRect(segStartX + i * (segW + segGap), vuY, segW, 10, 2);
    ctx.fill();
  }

  // Render the full-detail 2.5D Compact Cassette with spinning splined hubs & dynamic tape spooling!
  const totalDur = c.mode === "recording" ? MAX_VOICE_SECONDS : c.durationSec || MAX_VOICE_SECONDS;
  const shownTime = c.mode === "recording" || c.mode === "playing" ? c.elapsedSec : c.durationSec;
  const timeText = `${shownTime.toFixed(1)}s / ${totalDur.toFixed(1)}s`;
  const titleText =
    c.mode === "recording"
      ? "REC · CLASS VOICE TAPE"
      : c.mode === "playing"
        ? "PLAY · CLASS VOICE TAPE"
        : c.mode === "ready"
          ? "READY · VOICE MEMO"
          : "INSERTED · C-08 STUDIO";

  drawAnimatedCassetteTape(ctx, {
    x: 24,
    y: 12,
    w: cssW - 48,
    h: 206,
    reelAngle: c.reelAngle,
    progress,
    mode: c.mode,
    peaks: activePeaks,
    labelTitle: titleText,
    timeText,
    compact: false
  });

  ctx.restore();
}

/* =========================================================
   LIVE BOARD MINIATURE CASSETTE PLAYBACK (60FPS REELS)
   ========================================================= */
function stopBoardPostAudio() {
  if (state.boardAudioRaf) {
    cancelAnimationFrame(state.boardAudioRaf);
    state.boardAudioRaf = 0;
  }
  if (state.boardAudioEl) {
    state.boardAudioEl.pause();
    state.boardAudioEl = null;
  }
  state.playingPostId = 0;
  stage.setPlayingAudioState(0, 0);
  syncInspectorVoiceButton();
}

function toggleBoardPostAudio(post) {
  if (!post?.audio_url) return;
  if (state.playingPostId === post.id) {
    audio.playCassetteClunk("stop");
    stopBoardPostAudio();
    return;
  }

  stopBoardPostAudio();
  audio.playCassetteClunk("engage");
  const el = new Audio(post.audio_url);
  state.boardAudioEl = el;
  state.playingPostId = post.id;
  stage.setPlayingAudioState(post.id, 0);
  syncInspectorVoiceButton();

  const updateProgress = () => {
    if (!state.boardAudioEl || state.playingPostId !== post.id) return;
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 6;
    const prog = Math.min(1, (el.currentTime || 0) / dur);
    stage.setPlayingAudioState(post.id, prog);
    state.boardAudioRaf = requestAnimationFrame(updateProgress);
  };

  el.onended = () => {
    audio.playCassetteClunk("stop");
    stopBoardPostAudio();
  };
  el.onerror = () => {
    stopBoardPostAudio();
    showToast("Could not play voice cassette clip.");
  };
  el.play()
    .then(() => {
      state.boardAudioRaf = requestAnimationFrame(updateProgress);
    })
    .catch(() => {
      stopBoardPostAudio();
    });
}

function syncInspectorVoiceButton() {
  const btn = document.getElementById("pbInspectorPlayVoiceBtn");
  if (!btn) return;
  const isPlayingThis = state.playingPostId > 0 && state.playingPostId === state.inspectedPostId;
  btn.textContent = isPlayingThis ? "Stop Tape" : "Play Tape";
}

/* =========================================================
   BOARD MUTATIONS: POST, REACTIONS, REVEALS, SLIPS & VOTES
   ========================================================= */
async function submitNewNote() {
  if (!state.boardId) return;
  const ta = document.getElementById("pbNoteTextarea");
  const titleIn = document.getElementById("pbComposerTitleInput");
  const mapLblIn = document.getElementById("pbMapLabelInput");
  const bodyText = String(ta?.value || "").trim();
  const titleText = String(titleIn?.value || "").trim();
  const mapLabel = String(mapLblIn?.value || "").trim();

  if (!bodyText) {
    showToast("Write your English sentence before pinning to the board.");
    ta?.focus();
    return;
  }

  // Admins get a polite client-side block; students submit through to the server so -50 Coins profanity rule executes!
  if (state.isAdmin) {
    if (
      !checkPadletContent(bodyText, { checkEmoji: true }).ok ||
      (titleText && !checkPadletContent(titleText, { checkEmoji: true }).ok)
    ) {
      const warn = document.getElementById("pbComposerWarning");
      warn.textContent = KIND_LANGUAGE_WARNING;
      warn.hidden = false;
      return;
    }
  }

  const submitBtn = document.getElementById("pbSubmitNoteBtn");
  submitBtn.disabled = true;

  const isEditing = state.editingPostId > 0;
  const editingId = state.editingPostId;
  const slot = stage.getNextOpenSlot();
  const sectionIndex = !document.getElementById("pbColumnPickerWrap").hidden ? Number(state.draftSectionIndex || 0) : 0;

  const res = await apiJson("/api/padlet/post", {
    method: isEditing ? "PUT" : "POST",
    body: JSON.stringify({
      ...(isEditing ? { postId: editingId } : {}),
      boardId: state.boardId,
      sectionIndex,
      columnIndex: sectionIndex,
      titleText,
      bodyText,
      cardColor: state.draftColor,
      noteFormat: state.draftFormat,
      fastenerType: state.draftFastener,
      mediaType: state.draftMediaType,
      imageUrl: state.draftImageUrl,
      imageThumbUrl: state.draftImageThumbUrl,
      audioUrl: state.draftAudioUrl,
      audioPeaks: state.draftAudioPeaks,
      posX: slot.x,
      posY: slot.y,
      mapX: state.draftMapX,
      mapY: state.draftMapY,
      mapLabel
    })
  });

  submitBtn.disabled = false;

  if (!res.ok) {
    if (checkApiPenalty(res)) {
      return;
    }
    showToast(res.data?.error || (isEditing ? "Could not save changes." : "Could not pin note."));
    return;
  }

  audio.playPinNote(state.draftFastener);
  closeComposer();

  if (isEditing) {
    showToast(
      res.data?.requiresApproval
        ? "Updated note sent to your teacher's Approval Queue."
        : "Sticky note updated."
    );
    await loadBoardSnapshot(state.boardId, { sync: true });
    return;
  }

  const newPostId = Number(res.data?.post?.id || 0);
  const rewards = [];
  if (res.data?.coinsAwarded > 0) rewards.push(`+${res.data.coinsAwarded} Coins`);
  if (res.data?.vocabBonusAwarded > 0) rewards.push(`Vocab Star +${res.data.vocabBonusAwarded}`);
  const rewardSuffix = rewards.length > 0 ? ` (${rewards.join(", ")})` : "";

  if (res.data?.requiresApproval) {
    showToast("Note sent to your teacher's Approval Queue.");
  } else if (Number(state.board?.post_reveal_mode) === 1 && !state.isAdmin) {
    showToast(`Note pinned face-down for Post Reveal${rewardSuffix}`);
  } else {
    showToast(`Pinned to board${rewardSuffix}`);
  }

  await loadBoardSnapshot(state.boardId, { celebrateNewIds: newPostId ? [newPostId] : [], sync: true });
}

async function persistNotePosition(postId, posX, posY, sectionIndex = null) {
  const payload = { postId, posX, posY };
  if (sectionIndex !== null && sectionIndex !== undefined) {
    payload.sectionIndex = sectionIndex;
  }
  await apiJson("/api/pinboard/note-layout", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function submitStampReaction(postId, reactionType) {
  const { ok, data } = await apiJson("/api/pinboard/react", {
    method: "POST",
    body: JSON.stringify({ postId, reactionType })
  });
  if (!ok) {
    showToast(data?.error || "Could not add reaction.");
    return;
  }

  const post = state.posts.find((p) => p.id === postId);
  if (post && data.reactions) {
    post.reactions = data.reactions;
    post.myReactions = data.myReactions || [];
    if (state.inspectedPostId === postId) renderInspectorStamps(post);
  }
}

async function togglePostLike(postId) {
  const { ok, data } = await apiJson("/api/padlet/like", {
    method: "POST",
    body: JSON.stringify({ postId })
  });
  if (!ok) {
    showToast(data?.error || "Heart ratings are turned off on this board.");
    return;
  }
  const post = state.posts.find((p) => p.id === postId);
  if (post) {
    post.likedByMe = Boolean(data.liked);
    post.likes_count = Number(data.likesCount) || 0;
    if (state.inspectedPostId === postId) openNoteInspector(postId);
  }
}

async function togglePostDotVote(postId) {
  const { ok, data } = await apiJson("/api/pinboard/dot-vote", {
    method: "POST",
    body: JSON.stringify({ postId })
  });
  if (!ok) {
    showToast(data?.error || "Could not place Gold Foil Sticker.");
    return;
  }
  audio.playDotSticker();
  state.remainingDots = Number(data.remainingDots ?? state.remainingDots);
  const post = state.posts.find((p) => p.id === postId);
  if (post) {
    post.dot_votes_count = Number(data.dotVotesCount) || 0;
    post.my_dot_votes = post.my_dot_votes > 0 ? 0 : 1;
  }
  updateClassroomSubbarUi();
  if (state.inspectedPostId === postId) openNoteInspector(postId);
}

async function revealBoardPosts({ postId = 0, revealAll = false } = {}) {
  if (!state.isAdmin || !state.boardId) return;
  const { ok, data } = await apiJson("/api/pinboard/reveal", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      postId: postId || undefined,
      revealAll
    })
  });
  if (!ok) {
    showToast(data?.error || "Could not reveal card.");
    return;
  }
  audio.playCardFlip();
  const flippedIds = revealAll
    ? state.posts.filter((p) => p.face_down).map((p) => p.id)
    : postId
      ? [postId]
      : [];
  await loadBoardSnapshot(state.boardId, { celebrateFlipIds: flippedIds, sync: true });
  if (state.inspectedPostId > 0) openNoteInspector(state.inspectedPostId);
}

async function toggleMasterySealOnPost(postId) {
  if (!state.isAdmin) return;
  const { ok, data } = await apiJson("/api/pinboard/mastery-seal", {
    method: "POST",
    body: JSON.stringify({ postId })
  });
  if (!ok) {
    showToast(data?.error || "Could not toggle Mastery Seal.");
    return;
  }
  if (data.isMasterySeal) {
    audio.playMasterySeal();
    const seedMsg = data.seedDrop?.seedName ? ` + Skyline Greenhouse Seed (${data.seedDrop.seedName})!` : "!";
    showToast(`Mastery Seal awarded (+10 Coins${seedMsg})`);
  } else {
    audio.playUiClick();
    showToast("Mastery Seal removed.");
  }
  await loadBoardSnapshot(state.boardId, { celebrateFlipIds: data.isMasterySeal ? [postId] : [], sync: true });
  if (state.inspectedPostId === postId) openNoteInspector(postId);
}

async function submitProofreadSlip(postId, originalText, suggestedText) {
  const res = await apiJson("/api/pinboard/proofread", {
    method: "POST",
    body: JSON.stringify({
      action: "create",
      postId,
      originalText,
      suggestedText
    })
  });
  if (!res.ok) {
    if (checkApiPenalty(res)) return;
    showToast(res.data?.error || "Could not attach correction slip.");
    return;
  }
  audio.playPinNote("tape_dots");
  document.getElementById("pbSlipOrigInput").value = "";
  document.getElementById("pbSlipSuggInput").value = "";
  showToast("Peer Proofreading Slip attached!");
  await loadBoardSnapshot(state.boardId, { sync: true });
  if (state.inspectedPostId === postId) openNoteInspector(postId);
}

async function resolveProofreadSlip(slipId, action) {
  const { ok, data } = await apiJson("/api/pinboard/proofread", {
    method: "POST",
    body: JSON.stringify({ action, slipId })
  });
  if (!ok) {
    showToast(data?.error || "Could not update proofreading slip.");
    return;
  }
  if (action === "accept") {
    audio.playProofreadStamp();
    showToast("Correction accepted — note updated with Green Check Stamp (+3 Coins to proofreader)!");
  } else {
    audio.playUiClick();
    showToast("Correction slip dismissed.");
  }
  await loadBoardSnapshot(state.boardId, { sync: true });
  if (state.inspectedPostId) openNoteInspector(state.inspectedPostId);
}

async function toggleBoardConnector(fromId, toId, style) {
  if (!state.boardId) return;
  const res = await apiJson("/api/pinboard/connectors", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      action: "toggle",
      fromId,
      toId,
      style
    })
  });
  if (!res.ok) {
    if (checkApiPenalty(res)) return;
    showToast(res.data?.error || "Could not link notes.");
    return;
  }
  await loadBoardSnapshot(state.boardId, { sync: true });
}

async function clearAllBoardConnectors() {
  if (!state.isAdmin || !state.boardId) return;
  const { ok } = await apiJson("/api/pinboard/connectors", {
    method: "POST",
    body: JSON.stringify({ boardId: state.boardId, action: "clear" })
  });
  if (ok) {
    audio.playDeleteDust();
    showToast("Cleared all Freeform connectors.");
    await loadBoardSnapshot(state.boardId, { sync: true });
  }
}

async function promptAndAddSectionColumn() {
  if (!state.isAdmin || !state.board) return;
  const current = getEffectiveSections(state.board);
  const nextDefault = `Section ${current.length + 1}`;
  const rawName = window.prompt("New Section / Column Title:", nextDefault);
  if (!rawName || !rawName.trim()) return;
  const cleanName = rawName.trim().slice(0, 36);
  if (!checkPadletContent(cleanName, { checkEmoji: true }).ok) {
    showToast(KIND_LANGUAGE_WARNING);
    return;
  }
  const updated = [...current, cleanName];
  await quickPatchCurrentBoard(
    { sectionsEnabled: true, sections: updated },
    `Added section "${cleanName}"`
  );
}

async function updateTeacherSpotlight(postId) {
  if (!state.isAdmin || !state.boardId) return;
  const { ok, data } = await apiJson("/api/pinboard/session/spotlight", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      className: state.board?.class_name || "",
      postId
    })
  });
  if (!ok) {
    showToast(data?.error || "Could not update spotlight.");
    return;
  }
  if (postId > 0) {
    audio.playSpotlight();
    showToast("Spotlighting student note for class discussion.");
  } else {
    audio.playUiClick();
  }
  if (state.board) {
    state.board.spotlight_post_id = data.spotlightPostId || 0;
  }
  const clearSpotBtn = document.getElementById("pbClearSpotlightBtn");
  if (clearSpotBtn) clearSpotBtn.hidden = !(state.isAdmin && data.spotlightPostId > 0);
  stage.syncBoardData({ board: state.board, posts: state.posts, isAdmin: state.isAdmin });
  if (state.inspectedPostId) openNoteInspector(state.inspectedPostId);
}

/* =========================================================
   NOTE INSPECTOR DRAWER (PROOFREADING, PRESETS, MASTERY)
   ========================================================= */
function openNoteInspector(postId) {
  const post = state.posts.find((p) => p.id === postId);
  if (!post || post.sealed) return;
  state.inspectedPostId = postId;

  document.getElementById("pbInspectorAuthor").textContent = formatAuthorPlate(post);

  const editBtn = document.getElementById("pbInspectorEditBtn");
  if (editBtn) {
    const canEdit =
      state.isAdmin ||
      (Boolean(post.isOwn) && state.board?.status === "open" && Number(state.board?.is_frozen) !== 1);
    editBtn.hidden = !canEdit;
  }

  // Meta badges row
  const metaRow = document.getElementById("pbInspectorMetaRow");
  if (metaRow) {
    metaRow.innerHTML = "";
    const addBadge = (txt, bg) => {
      const sp = document.createElement("span");
      sp.style.cssText = `padding:2px 8px; border-radius:999px; font-size:11px; font-weight:800; background:${bg};`;
      sp.textContent = txt;
      metaRow.appendChild(sp);
    };
    if (post.is_mastery_seal) addBadge("MASTERY SEAL (+10 COINS)", "rgba(245,158,11,0.28)");
    if (post.is_golden_pin) addBadge("GOLDEN PIN", "rgba(251,191,36,0.22)");
    if (post.face_down) addBadge("FACE-DOWN TO CLASS", "rgba(56,189,248,0.25)");
    if (post.proofread_accepted_count > 0) {
      addBadge(`PROOFREAD CHECK x${post.proofread_accepted_count}`, "rgba(16,185,129,0.25)");
    }
    if (post.map_label) addBadge(`MAP: ${post.map_label}`, "rgba(14,165,233,0.24)");
    if (Array.isArray(post.matched_vocab) && post.matched_vocab.length > 0) {
      addBadge(`VOCAB: ${post.matched_vocab.join(", ")}`, "rgba(234,179,8,0.24)");
    }
  }

  // Visual attachment
  const imgWrap = document.getElementById("pbInspectorImageWrap");
  const imgEl = document.getElementById("pbInspectorImage");
  if (post.image_url) {
    imgEl.src = post.image_url;
    imgWrap.hidden = false;
  } else {
    imgWrap.hidden = true;
    imgEl.removeAttribute("src");
  }

  // Cassette voice clip
  const voiceWrap = document.getElementById("pbInspectorVoiceWrap");
  if (voiceWrap) {
    voiceWrap.hidden = !post.audio_url;
    syncInspectorVoiceButton();
  }

  // Title & Sentence
  const titleEl = document.getElementById("pbInspectorTitle");
  if (titleEl) {
    if (post.title_text) {
      titleEl.textContent = post.title_text;
      titleEl.hidden = false;
    } else {
      titleEl.hidden = true;
    }
  }
  document.getElementById("pbInspectorBody").textContent = post.body_text || "";

  // Teacher Action Bar
  const adminBar = document.getElementById("pbInspectorAdminBar");
  adminBar.hidden = !state.isAdmin;
  if (state.isAdmin) {
    const revBtn = document.getElementById("pbInspectorRevealBtn");
    if (revBtn) {
      revBtn.hidden = !(Number(state.board?.post_reveal_mode) === 1 || post.face_down);
      revBtn.textContent = post.face_down ? "Flip Face-Up" : "Flip Face-Down";
    }
    const masBtn = document.getElementById("pbInspectorMasteryBtn");
    if (masBtn) {
      masBtn.textContent = post.is_mastery_seal ? "Remove Mastery Seal" : "Mastery Seal (+10 + Seed)";
    }
    document.getElementById("pbInspectorSpotlightBtn").textContent =
      state.board?.spotlight_post_id === post.id ? "Remove Spotlight" : "Spotlight";
    document.getElementById("pbInspectorGoldenBtn").textContent =
      post.is_golden_pin ? "Remove Golden Pin" : "Golden Pin";
  }

  // Heart Likes & 3-Sticker Dot Voting buttons
  const likeBtn = document.getElementById("pbInspectorLikeBtn");
  if (likeBtn) {
    const likesAllowed = Number(state.board?.allow_likes) !== 0;
    likeBtn.hidden = !likesAllowed;
    likeBtn.textContent = `${post.likedByMe ? "Liked" : "Heart Like"} (${post.likes_count || 0})`;
    likeBtn.classList.toggle("pb-btn-danger", Boolean(post.likedByMe));
  }
  const dotBtn = document.getElementById("pbInspectorDotVoteBtn");
  if (dotBtn) {
    const dotsOn = Number(state.board?.dot_voting_enabled) === 1;
    dotBtn.hidden = !dotsOn;
    dotBtn.textContent = `${post.my_dot_votes > 0 ? "Peel Gold Sticker" : "Place Gold Sticker"} (${post.dot_votes_count || 0})`;
  }

  renderInspectorStamps(post);
  renderInspectorProofreadSlips(post);
  renderInspectorComments(post);

  document.getElementById("pbInspectorDrawer").hidden = false;
}

function renderInspectorStamps(post) {
  const row = document.getElementById("pbInspectorStamps");
  if (!row) return;
  row.innerHTML = "";
  const reactions = post.reactions || {};
  const mySet = new Set(post.myReactions || []);

  for (const st of REACTION_STAMPS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pb-choice-chip${mySet.has(st.id) ? " is-selected" : ""}`;
    btn.textContent = `${st.label} (${Number(reactions[st.id] || 0)})`;
    btn.addEventListener("click", () => {
      audio.playReaction(st.id);
      stage.vfx.springs.triggerStampBounce(post.id, st.id);
      void submitStampReaction(post.id, st.id);
    });
    row.appendChild(btn);
  }
}

function renderInspectorProofreadSlips(post) {
  const list = document.getElementById("pbInspectorSlipsList");
  const form = document.getElementById("pbProofreadForm");
  if (!list) return;
  list.innerHTML = "";

  const frozenForStudent = !state.isAdmin && Number(state.board?.is_frozen) === 1;
  if (form) form.hidden = frozenForStudent;

  const slips = Array.isArray(post.slips) ? post.slips : [];
  if (slips.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "12px";
    empty.style.color = "var(--pb-muted)";
    empty.textContent = "No proofreading slips yet. Suggest a helpful spelling or grammar improvement below.";
    list.appendChild(empty);
    return;
  }

  const canResolve = state.isAdmin || (post.isOwn && !frozenForStudent);
  for (const sl of slips) {
    if (sl.status === "dismissed") continue;
    const card = document.createElement("div");
    card.className = `pb-slip-card${sl.status === "accepted" ? " is-accepted" : ""}`;

    const author = document.createElement("div");
    author.className = "pb-comment-author";
    author.textContent = `${sl.author_tag || "Classmate"}${sl.status === "accepted" ? " · ACCEPTED (+3 COINS)" : ""}`;

    const diff = document.createElement("div");
    diff.className = "pb-slip-diff";
    if (sl.original_text) {
      const origSpan = document.createElement("span");
      origSpan.className = "pb-slip-orig";
      origSpan.textContent = sl.original_text;
      diff.appendChild(origSpan);
    }
    const arrow = document.createTextNode(" -> ");
    const suggSpan = document.createElement("span");
    suggSpan.className = "pb-slip-sugg";
    suggSpan.textContent = sl.suggested_text;
    diff.appendChild(arrow);
    diff.appendChild(suggSpan);

    card.appendChild(author);
    card.appendChild(diff);

    if (sl.status === "open" && canResolve) {
      const btnRow = document.createElement("div");
      btnRow.style.cssText = "display:flex; gap:6px; margin-top:4px;";
      const accBtn = document.createElement("button");
      accBtn.type = "button";
      accBtn.className = "pb-btn pb-btn-small pb-btn-emerald";
      accBtn.textContent = "Accept (+3 Coins)";
      accBtn.addEventListener("click", () => {
        void resolveProofreadSlip(sl.id, "accept");
      });

      const disBtn = document.createElement("button");
      disBtn.type = "button";
      disBtn.className = "pb-btn pb-btn-small";
      disBtn.textContent = "Dismiss";
      disBtn.addEventListener("click", () => {
        void resolveProofreadSlip(sl.id, "dismiss");
      });

      btnRow.appendChild(accBtn);
      btnRow.appendChild(disBtn);
      card.appendChild(btnRow);
    }
    list.appendChild(card);
  }
}

function renderInspectorComments(post) {
  const section = document.getElementById("pbInspectorCommentsSection");
  const list = document.getElementById("pbInspectorComments");
  const chipsRow = document.getElementById("pbPraiseChipsRow");
  const form = document.getElementById("pbCommentForm");
  if (!list || !section) return;

  const allowComments = Number(state.board?.allow_comments) !== 0;
  section.hidden = !allowComments && !state.isAdmin;

  list.innerHTML = "";
  const comments = Array.isArray(post.comments) ? post.comments : [];
  if (comments.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "12px";
    empty.style.color = "var(--pb-muted)";
    empty.textContent = "No replies yet. Tap a preset below to encourage your classmate.";
    list.appendChild(empty);
  } else {
    for (const c of comments) {
      const card = document.createElement("div");
      card.className = "pb-comment-card";

      const author = document.createElement("div");
      author.className = "pb-comment-author";
      author.textContent =
        c.author_tag ||
        formatAuthorPlate({
          author_display_name: c.author_display_name,
          author_class_number: c.author_class_number,
          author_role: c.author_role
        });

      const txt = document.createElement("div");
      txt.className = "pb-comment-text";
      txt.textContent = c.body_text;

      card.appendChild(author);
      card.appendChild(txt);
      list.appendChild(card);
    }
  }

  // Teacher-curated Comment Presets
  const frozenForStudent = !state.isAdmin && Number(state.board?.is_frozen) === 1;
  const presets =
    Array.isArray(state.board?.comment_presets) && state.board.comment_presets.length > 0
      ? state.board.comment_presets
      : DEFAULT_COMMENT_PRESETS;
  if (chipsRow) {
    chipsRow.innerHTML = "";
    if (!frozenForStudent && allowComments) {
      for (const preset of presets) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "pb-choice-chip";
        chip.textContent = preset;
        chip.addEventListener("click", () => {
          void submitCommentOnInspected(preset);
        });
        chipsRow.appendChild(chip);
      }
    }
  }

  // Free-text comment input only shown if comment_mode === 'presets_plus_text' or teacher
  if (form) {
    const freeTextAllowed = state.isAdmin || state.board?.comment_mode === "presets_plus_text";
    form.hidden = frozenForStudent || !allowComments || !freeTextAllowed;
  }
}

async function submitCommentOnInspected(text) {
  if (!state.inspectedPostId) return;
  const clean = String(text || "").trim();
  if (!clean) return;

  if (state.isAdmin && !checkPadletContent(clean, { checkEmoji: true }).ok) {
    showToast(KIND_LANGUAGE_WARNING);
    return;
  }

  const res = await apiJson("/api/padlet/comment", {
    method: "POST",
    body: JSON.stringify({ postId: state.inspectedPostId, bodyText: clean })
  });
  if (!res.ok) {
    if (checkApiPenalty(res)) return;
    showToast(res.data?.error || "Could not post reply.");
    return;
  }

  audio.playUiClick();
  const inp = document.getElementById("pbCommentInput");
  if (inp) inp.value = "";
  showToast(res.data?.requiresApproval ? "Comment sent to teacher for approval." : "Comment posted.");
  await loadBoardSnapshot(state.boardId, { sync: true });
  if (state.inspectedPostId) openNoteInspector(state.inspectedPostId);
}

/* =========================================================
   TEACHER SAVED BOARDS, EXPORTS, SESSIONS & MODERATION
   ========================================================= */
async function quickPatchCurrentBoard(partialPayload, toastMessage = "") {
  if (!state.isAdmin || !state.boardId) return false;
  const { ok, data } = await apiJson(`/api/pinboard/boards/${state.boardId}`, {
    method: "PATCH",
    body: JSON.stringify(partialPayload)
  });
  if (!ok) {
    showToast(data?.error || "Could not update board settings.");
    return false;
  }
  if (toastMessage) showToast(toastMessage);
  await loadBoardSnapshot(state.boardId, { sync: true });
  return true;
}

async function persistTeacherThemeChange(themeId) {
  if (!state.isAdmin || !state.boardId) return;
  await apiJson(`/api/pinboard/boards/${state.boardId}`, {
    method: "PATCH",
    body: JSON.stringify({ themeId })
  });
  if (state.activeSession) {
    await apiJson("/api/pinboard/session/start", {
      method: "POST",
      body: JSON.stringify({
        classes: [state.board.class_name],
        boardId: state.boardId,
        themeId
      })
    });
  }
  showToast(`Board theme synced: ${getThemeMeta(themeId).label}`);
}

async function createNewSavedBoard() {
  if (!state.isAdmin) return;
  const classes = Array.from(state.selectedClasses);
  if (classes.length === 0) {
    showToast("Select at least one target class first.");
    return;
  }
  const spec = collectTeacherDrawerSettingsPayload();
  const { ok, data } = await apiJson("/api/pinboard/boards", {
    method: "POST",
    body: JSON.stringify({
      ...spec,
      classes
    })
  });
  if (!ok) {
    showToast(data?.error || "Could not create board.");
    return;
  }
  audio.playPinNote("pin_brass");
  const newBoard = data.board || data.boards?.[0];
  showToast(`Created board "${newBoard?.title || spec.title}" (${classes.join(", ")})`);
  await refreshBoardsList(classes.length === 1 ? classes[0] : "");
  if (newBoard?.id) {
    await loadBoardSnapshot(newBoard.id, { sync: true });
  }
}

async function saveCurrentBoardSettings() {
  if (!state.isAdmin) return;
  if (!state.boardId) {
    await createNewSavedBoard();
    return;
  }
  const spec = collectTeacherDrawerSettingsPayload();
  const ok = await quickPatchCurrentBoard(spec, "Saved board settings.");
  if (ok) {
    audio.playUiClick();
    await refreshBoardsList();
  }
}

async function duplicateCurrentBoard() {
  if (!state.isAdmin || !state.boardId) {
    showToast("Load a board first before duplicating.");
    return;
  }
  const targetCls = Array.from(state.selectedClasses)[0] || state.board?.class_name || "4A";
  const { ok, data } = await apiJson("/api/pinboard/boards/duplicate", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      targetClass: targetCls,
      copyApprovedPosts: false
    })
  });
  if (!ok) {
    showToast(data?.error || "Could not duplicate board.");
    return;
  }
  audio.playPinNote("pin_emerald");
  showToast(`Duplicated board for ${targetCls}: "${data.board?.title}"`);
  await refreshBoardsList();
  if (data.board?.id) {
    await loadBoardSnapshot(data.board.id, { sync: true });
  }
}

async function toggleArchiveCurrentBoard() {
  if (!state.isAdmin || !state.boardId || !state.board) return;
  const nextStatus = state.board.status === "open" ? "locked" : "open";
  const label = nextStatus === "locked" ? "Board archived (read-only for students)." : "Board reopened for student posts.";
  await quickPatchCurrentBoard({ status: nextStatus }, label);
  await refreshBoardsList();
}

async function deleteCurrentBoard() {
  if (!state.isAdmin || !state.boardId || !state.board) {
    showToast("Load a board first before deleting.");
    return;
  }
  const boardTitle = state.board.title || "this board";
  const boardClass = state.board.class_name || "";
  const okConfirm = window.confirm(
    `Permanently delete "${boardTitle}" (${boardClass}) and all of its notes, reactions, and comments? This cannot be undone.`
  );
  if (!okConfirm) return;

  const delId = state.boardId;
  const { ok, data } = await apiJson(`/api/pinboard/boards/${delId}`, {
    method: "DELETE"
  });
  if (!ok) {
    showToast(data?.error || "Could not delete board.");
    return;
  }

  audio.playDeleteDust();
  stopBoardPostAudio();
  document.getElementById("pbInspectorDrawer").hidden = true;
  state.inspectedPostId = 0;
  showToast(`Deleted board "${boardTitle}" (${boardClass}).`);

  const boards = await refreshBoardsList();
  await refreshActiveSessionsForAdmin();
  if (boards.length > 0) {
    await loadBoardSnapshot(boards[0].id, { sync: true });
  } else {
    state.boardId = 0;
    state.board = null;
    state.posts = [];
    state.pendingPosts = [];
    state.pendingComments = [];
    updateBoardHeaderUi(Array.from(state.selectedClasses)[0] || "4A");
    updateClassroomSubbarUi();
    renderModerationQueue();
    stage.syncBoardData({ board: { theme_id: state.selectedThemeId, layout_type: "wall" }, posts: [], isAdmin: state.isAdmin });
  }
}

function exportHighDpiPngPoster() {
  if (!state.board) {
    showToast("Load a board before exporting a PNG poster.");
    return;
  }
  audio.playCameraShutter();
  const dataUrl = stage.exportHighDpiPosterDataUrl();
  const slug = `${state.board.class_name || "class"}-${state.board.title || "pinboard"}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${slug || "pinboard"}-poster.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast("Exported High-DPI Gazette PNG Poster.");
}

function exportBoardCsvTranscript() {
  if (!state.board) {
    showToast("Load a board before exporting CSV.");
    return;
  }
  audio.playUiClick();
  const sections = getEffectiveSections(state.board);
  const escCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "Class",
    "Author",
    "Section",
    "Title",
    "Sentence",
    "Matched Target Vocab",
    "Media Type",
    "Map Location",
    "Heart Likes",
    "Dot Stickers",
    "Mastery Seal",
    "Proofread Checks",
    "Status",
    "Created ISO"
  ];
  const rows = [headers.map(escCsv).join(",")];
  for (const p of state.posts) {
    const secName = sections.length > 0 ? sections[Math.min(sections.length - 1, p.section_index || 0)] || "" : "";
    rows.push(
      [
        state.board.class_name,
        formatAuthorPlate(p),
        secName,
        p.title_text || "",
        p.body_text || "",
        (p.matched_vocab || []).join("; "),
        p.media_type || "none",
        p.map_label || "",
        p.likes_count || 0,
        p.dot_votes_count || 0,
        p.is_mastery_seal ? "Yes" : "No",
        p.proofread_accepted_count || 0,
        p.status || "approved",
        p.created_ms ? new Date(p.created_ms).toISOString() : ""
      ]
        .map(escCsv)
        .join(",")
    );
  }
  const csvBlob = new Blob([`\ufeff${rows.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const blobUrl = URL.createObjectURL(csvBlob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = `${(state.board.class_name || "class").toLowerCase()}-pinboard-transcript.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  showToast("Exported CSV Transcript.");
}

async function exportBoardToLiveQuizDeck() {
  if (!state.isAdmin || !state.boardId) {
    showToast("Load an active board with approved notes first.");
    return;
  }
  const { ok, data } = await apiJson("/api/pinboard/export-quiz", {
    method: "POST",
    body: JSON.stringify({ boardId: state.boardId })
  });
  if (!ok) {
    showToast(data?.error || "Could not build Quiz Deck.");
    return;
  }
  audio.playMasterySeal();
  const qCount = data.set?.question_count || data.set?.items?.length || 0;
  showToast(`Saved Quiz Deck "${data.set?.title || "Pinboard Quiz"}" (${qCount} questions) to LIVE!`);
}

async function startTeacherPinboardSession() {
  if (!state.isAdmin) return;
  const classes = Array.from(state.selectedClasses);
  if (classes.length === 0) {
    showToast("Select at least one target class first.");
    return;
  }

  const spec = collectTeacherDrawerSettingsPayload();
  if (!checkPadletContent(spec.title, { checkEmoji: true }).ok || !checkPadletContent(spec.promptText, { checkEmoji: true }).ok) {
    showToast(KIND_LANGUAGE_WARNING);
    return;
  }

  if (state.boardId > 0 && classes.length === 1 && state.board?.class_name === classes[0]) {
    await apiJson(`/api/pinboard/boards/${state.boardId}`, {
      method: "PATCH",
      body: JSON.stringify(spec)
    });
  }

  const btn = document.getElementById("pbStartSessionBtn");
  btn.disabled = true;

  const { ok, data } = await apiJson("/api/pinboard/session/start", {
    method: "POST",
    body: JSON.stringify({
      classes,
      boardId: classes.length === 1 ? state.boardId : 0,
      ...spec
    })
  });

  btn.disabled = false;

  if (!ok) {
    showToast(data?.error || "Could not start Class Pinboard session.");
    return;
  }

  audio.playSessionBell("start");
  showToast(`Class Pinboard live for ${classes.join(", ")} — students are being redirected now.`);

  const firstSession = Array.isArray(data.sessions) ? data.sessions[0] : null;
  await refreshBoardsList(classes.length === 1 ? classes[0] : "");
  if (firstSession?.board_id) {
    await loadBoardSnapshot(firstSession.board_id, { sync: true });
  }
  await refreshActiveSessionsForAdmin();
}

async function endTeacherPinboardSession() {
  if (!state.isAdmin) return;
  const classes = Array.from(state.selectedClasses);
  const btn = document.getElementById("pbEndSessionBtn");
  btn.disabled = true;

  const { ok, data } = await apiJson("/api/pinboard/session/end", {
    method: "POST",
    body: JSON.stringify({
      classes,
      allRegular: classes.length >= REGULAR_CLASSES.length && !classes.includes("4D")
    })
  });

  btn.disabled = false;
  if (!ok) {
    showToast(data?.error || "Could not end Pinboard session.");
    return;
  }

  audio.playSessionBell("end");
  showToast(`Ended Pinboard session for ${(data.endedClasses || classes).join(", ")} — students returned to Main Hub.`);
  await refreshActiveSessionsForAdmin();
  if (state.boardId > 0) {
    await loadBoardSnapshot(state.boardId, { sync: true });
  }
}

async function refreshActiveSessionsForAdmin() {
  if (!state.isAdmin) return;
  const { ok, data } = await apiJson("/api/pinboard/session/active");
  if (!ok) return;
  state.activeSessionsList = Array.isArray(data.sessions) ? data.sessions : [];

  const summary = document.getElementById("pbActiveSessionsSummary");
  const badge = document.getElementById("pbSessionLiveBadge");
  const badgeTxt = document.getElementById("pbSessionLiveText");

  if (state.activeSessionsList.length > 0) {
    const activeCls = state.activeSessionsList.map((s) => s.class_name).join(", ");
    if (summary) summary.textContent = `Active forced-redirect session(s): ${activeCls}`;
    if (badge) badge.hidden = false;
    if (badgeTxt) badgeTxt.textContent = `LIVE: ${activeCls}`;
  } else {
    if (summary) summary.textContent = "No forced-redirect class sessions currently running.";
    if (badge) badge.hidden = true;
  }
}

function renderModerationQueue() {
  if (!state.isAdmin) return;
  const list = document.getElementById("pbModerationList");
  const badge = document.getElementById("pbQueueBadge");
  const approveAllBtn = document.getElementById("pbApproveAllBtn");
  const rosterTxt = document.getElementById("pbRosterProgressText");
  if (!list) return;

  if (rosterTxt) {
    if (state.checklist && state.checklist.totalStudents > 0) {
      rosterTxt.textContent = `Class participation: ${state.checklist.postedCount} / ${state.checklist.totalStudents} students posted.`;
    } else {
      rosterTxt.textContent = "";
    }
  }

  const pendingPosts = state.pendingPosts || [];
  const pendingComments = state.pendingComments || [];
  const total = pendingPosts.length + pendingComments.length;

  if (badge) {
    badge.textContent = String(total);
    badge.hidden = total === 0;
  }
  if (approveAllBtn) {
    approveAllBtn.hidden = total === 0;
  }

  list.innerHTML = "";
  if (total === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "12px";
    empty.style.color = "var(--pb-muted)";
    empty.textContent = "All student notes and replies are reviewed.";
    list.appendChild(empty);
    return;
  }

  for (const p of pendingPosts) {
    const card = document.createElement("div");
    card.className = "pb-queue-card";

    const head = document.createElement("div");
    head.className = "pb-comment-author";
    const mediaTag =
      p.media_type === "sketch"
        ? " [SKETCH]"
        : p.image_url || p.image_thumb_url
          ? " [PHOTO]"
          : p.audio_url
            ? " [VOICE]"
            : "";
    head.textContent = `[NOTE${mediaTag}] ${formatAuthorPlate(p)}`;

    const body = document.createElement("div");
    body.className = "pb-comment-text";
    body.textContent = p.title_text ? `${p.title_text}: ${p.body_text}` : p.body_text;

    const previewSrc = p.image_url || p.image_thumb_url || "";
    let imgWrap = null;
    if (previewSrc) {
      imgWrap = document.createElement("div");
      imgWrap.className = "pb-queue-img-wrap";

      const img = document.createElement("img");
      img.className = "pb-queue-img";
      img.src = previewSrc;
      img.alt = p.media_type === "sketch" ? "Student sketch preview" : "Student picture preview";
      img.title = "Click to zoom preview";
      img.loading = "lazy";
      img.addEventListener("click", () => {
        img.classList.toggle("is-expanded");
      });

      imgWrap.appendChild(img);
    }

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "6px";

    const appBtn = document.createElement("button");
    appBtn.type = "button";
    appBtn.className = "pb-btn pb-btn-small pb-btn-emerald";
    appBtn.textContent = "Approve";
    appBtn.addEventListener("click", async () => {
      appBtn.disabled = true;
      rejBtn.disabled = true;
      const ok = await moderateItem({ action: "approve", postId: p.id });
      if (!ok) {
        appBtn.disabled = false;
        rejBtn.disabled = false;
      }
    });

    const rejBtn = document.createElement("button");
    rejBtn.type = "button";
    rejBtn.className = "pb-btn pb-btn-small pb-btn-danger";
    rejBtn.textContent = "Reject";
    rejBtn.addEventListener("click", async () => {
      appBtn.disabled = true;
      rejBtn.disabled = true;
      const ok = await moderateItem({ action: "reject", postId: p.id });
      if (!ok) {
        appBtn.disabled = false;
        rejBtn.disabled = false;
      }
    });

    actions.appendChild(appBtn);
    actions.appendChild(rejBtn);
    card.appendChild(head);
    card.appendChild(body);
    if (imgWrap) card.appendChild(imgWrap);
    card.appendChild(actions);
    list.appendChild(card);
  }

  for (const c of pendingComments) {
    const card = document.createElement("div");
    card.className = "pb-queue-card";

    const head = document.createElement("div");
    head.className = "pb-comment-author";
    head.textContent = `[REPLY] ${c.author_display_name}`;

    const body = document.createElement("div");
    body.className = "pb-comment-text";
    body.textContent = c.body_text;

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "6px";

    const appBtn = document.createElement("button");
    appBtn.type = "button";
    appBtn.className = "pb-btn pb-btn-small pb-btn-emerald";
    appBtn.textContent = "Approve";
    appBtn.addEventListener("click", () => {
      void moderateItem({ action: "approve_comment", commentId: c.id });
    });

    const rejBtn = document.createElement("button");
    rejBtn.type = "button";
    rejBtn.className = "pb-btn pb-btn-small pb-btn-danger";
    rejBtn.textContent = "Delete";
    rejBtn.addEventListener("click", () => {
      void moderateItem({ action: "delete_comment", commentId: c.id });
    });

    actions.appendChild(appBtn);
    actions.appendChild(rejBtn);
    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(actions);
    list.appendChild(card);
  }
}

async function moderateItem(payload) {
  const { ok, data } = await apiJson("/api/padlet/moderate", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  if (!ok) {
    showToast(data?.error || "Moderation action failed.");
    return false;
  }
  if (String(payload.action).startsWith("delete") || String(payload.action).startsWith("reject")) {
    audio.playDeleteDust();
    if (payload.postId === state.inspectedPostId) {
      document.getElementById("pbInspectorDrawer").hidden = true;
      state.inspectedPostId = 0;
    }
  } else {
    audio.playPinNote("pin_brass");
  }
  await loadBoardSnapshot(state.boardId, { sync: true });
  return true;
}

/* =========================================================
   BOARD LOADING, SUB-HUD SYNC & STUDENT AUTO-RETURN
   ========================================================= */
function handleStudentSessionReturnToHub() {
  if (state.isAdmin || state.returningToHub) return;
  state.returningToHub = true;
  stopBoardPostAudio();
  audio.playSessionBell("end");
  showToast("Your teacher ended the Pinboard session — returning to Main Hub...");
  setTimeout(() => {
    window.location.href = "/";
  }, 650);
}

async function refreshBoardsList(preferredClass = "") {
  const qs = state.isAdmin && preferredClass ? `?class=${encodeURIComponent(preferredClass)}` : "";
  const { ok, data } = await apiJson(`/api/pinboard/boards${qs}`);
  if (!ok) return [];
  state.boards = Array.isArray(data.boards) ? data.boards : [];

  const boardSel = document.getElementById("pbBoardSelect");
  if (boardSel) {
    if (state.boards.length > 1 || state.isAdmin) {
      boardSel.innerHTML = "";
      for (const b of state.boards) {
        const opt = document.createElement("option");
        opt.value = String(b.id);
        const statusTag = b.status !== "open" ? ` (${b.status.toUpperCase()})` : "";
        opt.textContent = `[${b.class_name}] ${b.title}${statusTag}`;
        boardSel.appendChild(opt);
      }
      boardSel.hidden = state.boards.length === 0;
      if (state.boardId > 0) boardSel.value = String(state.boardId);
    } else {
      boardSel.hidden = true;
    }
  }
  return state.boards;
}

async function switchBoardForClass(cls) {
  const boards = await refreshBoardsList(cls);
  const match = boards.find((b) => String(b.class_name).toUpperCase() === cls.toUpperCase());
  if (match) {
    await loadBoardSnapshot(match.id);
  } else {
    state.boardId = 0;
    state.board = null;
    state.posts = [];
    updateBoardHeaderUi(cls);
    updateClassroomSubbarUi();
    stage.syncBoardData({ board: { theme_id: state.selectedThemeId, layout_type: "wall" }, posts: [], isAdmin: state.isAdmin });
  }
}

function updateBoardHeaderUi(fallbackClass = "") {
  const titleEl = document.getElementById("pbBoardTitle");
  const chipEl = document.getElementById("pbClassChip");
  const promptEl = document.getElementById("pbBoardPrompt");
  const quickSel = document.getElementById("pbThemeQuickSelect");

  const b = state.board;
  const cls = b?.class_name || fallbackClass || state.userClass || "4A";
  if (titleEl) titleEl.textContent = b?.title || `${cls} Class Pinboard`;
  if (chipEl) {
    chipEl.textContent = cls;
    chipEl.classList.toggle("is-hidden-4d", cls.toUpperCase() === "4D");
  }
  if (promptEl) {
    promptEl.textContent =
      b?.prompt_text ||
      (state.isAdmin
        ? "Open Teacher Controls to configure 9 modes, pacing reveals, vocab, or start a class session."
        : "Tap New Note, Add Picture, Add Sketch, or Add Voice below to pin your work.");
  }

  if (b?.theme_id) {
    const meta = getThemeMeta(b.theme_id);
    if (quickSel) quickSel.value = meta.id;
    state.selectedThemeId = meta.id;
    syncTeacherThemeSelectionUi();
  }

  const clearSpotBtn = document.getElementById("pbClearSpotlightBtn");
  if (clearSpotBtn) clearSpotBtn.hidden = !(state.isAdmin && Number(b?.spotlight_post_id) > 0);
}

function updateClassroomSubbarUi() {
  const b = state.board;
  const mode = normalizeModeId(b?.layout_type);

  // 1. 9-Mode strip active state
  document.querySelectorAll("#pbModeStrip .pb-mode-pill").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.modeId === mode);
  });

  // 2a. Sentence Starters HUD Ribbon (tappable buttons that open composer with cloze slots)
  const startersHud = document.getElementById("pbStartersHud");
  const startersHudList = document.getElementById("pbStartersHudList");
  const startersList = parseSentenceStarters(b?.starters);
  if (startersHud && startersHudList && startersList.length > 0) {
    startersHudList.innerHTML = "";
    for (const st of startersList) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pb-starter-hud-btn";
      renderStarterChipContent(btn, st);
      btn.addEventListener("click", () => {
        audio.playUiClick();
        openComposer({ initialStarter: st });
      });
      startersHudList.appendChild(btn);
    }
    startersHud.hidden = false;
  } else if (startersHud) {
    startersHud.hidden = true;
  }

  // 2b. Target Vocabulary HUD Ribbon
  const vocabHud = document.getElementById("pbVocabHud");
  const vocabWordsEl = document.getElementById("pbVocabHudWords");
  const covTxt = document.getElementById("pbVocabCoverageText");
  const vocabList = Array.isArray(b?.vocab) ? b.vocab : [];
  if (vocabHud && vocabWordsEl && vocabList.length > 0) {
    const usedSet = new Set((state.vocabCoverage?.usedWords || []).map((w) => String(w).toLowerCase()));
    vocabWordsEl.innerHTML = "";
    for (const word of vocabList) {
      const pill = document.createElement("span");
      pill.className = `pb-vocab-word${usedSet.has(word.toLowerCase()) ? " is-used" : ""}`;
      pill.textContent = word;
      vocabWordsEl.appendChild(pill);
    }
    if (covTxt) {
      covTxt.textContent = `${state.vocabCoverage?.usedCount || 0}/${vocabList.length} covered`;
    }
    vocabHud.hidden = false;
  } else if (vocabHud) {
    vocabHud.hidden = true;
  }

  // 3. Pacing & Voting Badges
  const frozenBadge = document.getElementById("pbFrozenBadge");
  if (frozenBadge) frozenBadge.hidden = Number(b?.is_frozen) !== 1;

  const revealPill = document.getElementById("pbRevealStatusPill");
  const revealTxt = document.getElementById("pbRevealStatusText");
  const revealAllBtn = document.getElementById("pbHudRevealAllBtn");
  const revealOn = Number(b?.post_reveal_mode) === 1 || Number(b?.mystery_reveal) === 1 || state.unrevealedCount > 0;
  if (revealPill) {
    revealPill.hidden = !revealOn;
    if (revealTxt) {
      revealTxt.textContent =
        state.unrevealedCount > 0 ? `SEALED CARDS: ${state.unrevealedCount}` : "POST REVEAL ON";
    }
    if (revealAllBtn) {
      revealAllBtn.hidden = !(state.isAdmin && state.unrevealedCount > 0);
    }
  }

  const anonBadge = document.getElementById("pbAnonBadge");
  if (anonBadge) anonBadge.hidden = Number(b?.anonymous_mode) !== 1;

  const dotsPill = document.getElementById("pbDotsHudPill");
  const dotsTxt = document.getElementById("pbDotsHudText");
  if (dotsPill) {
    dotsPill.hidden = Number(b?.dot_voting_enabled) !== 1;
    if (dotsTxt) dotsTxt.textContent = `STICKERS: ${state.remainingDots}/3 LEFT`;
  }

  // 4. Contextual Mode Toolbars (Freeform, Timeline/Rows, Columns)
  const freeformTools = document.getElementById("pbFreeformTools");
  if (freeformTools) {
    freeformTools.hidden = mode !== "freeform";
    if (mode !== "freeform" && state.linkToolActive) {
      state.linkToolActive = false;
      stage.setLinkTool(false);
    }
    document.getElementById("pbClearConnectorsBtn").hidden = !(
      state.isAdmin && Array.isArray(b?.connectors) && b.connectors.length > 0
    );
  }

  const timelineTools = document.getElementById("pbTimelineTools");
  if (timelineTools) {
    timelineTools.hidden = !(mode === "timeline" || mode === "rows");
  }

  const quickAddSec = document.getElementById("pbQuickAddSectionBtn");
  if (quickAddSec) {
    quickAddSec.hidden = !(state.isAdmin && (mode === "columns" || Number(b?.sections_enabled) === 1));
  }

  // Disable student creation buttons when board is frozen
  const studentLocked = !state.isAdmin && (Number(b?.is_frozen) === 1 || b?.status !== "open");
  for (const btnId of ["pbNewNoteBtn", "pbDockAddPictureBtn", "pbDockAddSketchBtn", "pbDockAddVoiceBtn"]) {
    const el = document.getElementById(btnId);
    if (el) el.disabled = Boolean(b && studentLocked);
  }
}

async function loadBoardSnapshot(
  boardId,
  { celebrateNewIds = [], celebrateFlipIds = [], poll = false, sync = false } = {}
) {
  if (!boardId) return;
  const params = new URLSearchParams({ boardId: String(boardId) });
  if (poll) params.set("poll", "1");
  if (sync && state.isAdmin) params.set("sync", "1");

  const { ok, data } = await apiJson(`/api/pinboard/board?${params.toString()}`);
  if (!ok) {
    if (!poll) showToast(data?.error || "Could not load Pinboard.");
    return;
  }

  const knownIds = new Set(state.posts.map((p) => p.id));
  const prevFaceDownIds = new Set(state.posts.filter((p) => p.face_down || p.sealed).map((p) => p.id));
  const incomingPosts = Array.isArray(data.posts) ? data.posts : [];

  const newlyArrived =
    poll && state.posts.length > 0
      ? incomingPosts.filter((p) => !knownIds.has(p.id)).map((p) => p.id)
      : celebrateNewIds;

  const newlyFlipped =
    poll && prevFaceDownIds.size > 0
      ? incomingPosts.filter((p) => prevFaceDownIds.has(p.id) && !p.face_down && !p.sealed).map((p) => p.id)
      : celebrateFlipIds;

  if (poll && newlyFlipped.length > 0) {
    audio.playCardFlip();
  }

  state.boardId = data.board.id;
  state.board = data.board;
  state.posts = incomingPosts;
  state.pendingPosts = Array.isArray(data.pendingPosts) ? data.pendingPosts : [];
  state.pendingComments = Array.isArray(data.pendingComments) ? data.pendingComments : [];
  state.checklist = data.checklist || null;
  state.vocabCoverage = data.vocabCoverage || { usedCount: 0, totalCount: 0, usedWords: [] };
  state.unrevealedCount = Number(data.unrevealedCount) || 0;
  state.remainingDots = Number(data.remainingDots ?? 3);
  state.activeSession = data.activeSession || null;

  if (!state.isAdmin) {
    const liveBadge = document.getElementById("pbSessionLiveBadge");
    if (state.activeSession) {
      state.wasInForcedStudentSession = true;
      if (liveBadge) liveBadge.hidden = false;
    } else {
      if (liveBadge) liveBadge.hidden = true;
      if (state.wasInForcedStudentSession) {
        handleStudentSessionReturnToHub();
        return;
      }
    }
  } else if (!poll) {
    populateTeacherDrawerFromBoard(state.board);
  }

  const boardSel = document.getElementById("pbBoardSelect");
  if (boardSel && !boardSel.hidden) {
    boardSel.value = String(state.boardId);
  }

  updateBoardHeaderUi();
  updateClassroomSubbarUi();
  renderModerationQueue();
  stage.syncBoardData(
    { board: state.board, posts: state.posts, isAdmin: state.isAdmin },
    { celebrateNewIds: newlyArrived, celebrateFlipIds: newlyFlipped }
  );
}

/* =========================================================
   EVENT WIRING & BOOTSTRAP
   ========================================================= */
function wireHudEvents() {
  document.getElementById("pbDismissPenaltyBtn")?.addEventListener("click", () => {
    document.getElementById("pbPenaltyBanner").hidden = true;
    document.body.classList.remove("pb-crimson-shake");
  });

  document.getElementById("pbBackHubBtn")?.addEventListener("click", (e) => {
    if (!state.isAdmin && state.activeSession) {
      e.preventDefault();
      audio.playUiClick();
      showToast("Class Pinboard session is active — please stay on the board until your teacher ends the session.");
    }
  });

  const muteBtn = document.getElementById("pbMuteBtn");
  const volSlider = document.getElementById("pbVolumeSlider");
  if (volSlider) volSlider.value = String(Math.round(audio.volume * 100));

  muteBtn?.addEventListener("click", () => {
    const muted = audio.toggleMute();
    paintPinboardIcon(
      document.getElementById("pbMuteIconCanvas"),
      muted ? "speaker_off" : "speaker_on",
      "#f8fafc",
      "#38bdf8"
    );
  });

  volSlider?.addEventListener("input", () => {
    const v = Number(volSlider.value) / 100;
    audio.setVolume(v);
    paintPinboardIcon(
      document.getElementById("pbMuteIconCanvas"),
      audio.muted || v <= 0.001 ? "speaker_off" : "speaker_on",
      "#f8fafc",
      "#38bdf8"
    );
  });

  // Bottom Dock Studio Creation Triggers
  document.getElementById("pbNewNoteBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer();
  });
  document.getElementById("pbDockAddPictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer({ openMediaModal: "picture" });
  });
  document.getElementById("pbDockAddSketchBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer({ openMediaModal: "sketch" });
  });
  document.getElementById("pbDockAddVoiceBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer({ openMediaModal: "voice" });
  });

  // Composer Modal Media Triggers
  document.getElementById("pbModalAddPictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openPictureModal();
  });
  document.getElementById("pbModalAddSketchBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openSketchModal();
  });
  document.getElementById("pbModalAddVoiceBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openVoiceModal();
  });

  document.getElementById("pbRemovePictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.draftImageUrl = "";
    state.draftImageThumbUrl = "";
    state.draftImageLabel = "";
    state.draftMediaType = state.draftAudioUrl ? "voice" : "none";
    syncComposerSelectionUi();
  });

  document.getElementById("pbRemoveVoiceBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.draftAudioUrl = "";
    state.draftAudioPeaks = [];
    state.draftAudioDuration = 0;
    if (state.draftMediaType === "voice") state.draftMediaType = "none";
    syncComposerSelectionUi();
  });

  // Map Pick Location Trigger
  document.getElementById("pbPickOnMapBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.mapPickReturnToComposer = true;
    document.getElementById("pbComposerModal").hidden = true;
    document.getElementById("pbMapPickBanner").hidden = false;
    stage.setMapPickMode(true);
  });
  document.getElementById("pbCancelMapPickBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.setMapPickMode(false);
    document.getElementById("pbMapPickBanner").hidden = true;
    if (state.mapPickReturnToComposer) {
      state.mapPickReturnToComposer = false;
      document.getElementById("pbComposerModal").hidden = false;
    }
  });

  document.getElementById("pbCloseComposerBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    closeComposer();
  });
  document.getElementById("pbClosePictureModalBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    closePictureModal();
  });
  document.getElementById("pbSubmitNoteBtn")?.addEventListener("click", () => {
    void submitNewNote();
  });

  // Sub-HUD Contextual Mode Tools
  document.getElementById("pbHudRevealAllBtn")?.addEventListener("click", () => {
    void revealBoardPosts({ revealAll: true });
  });
  document.getElementById("pbQuickAddSectionBtn")?.addEventListener("click", () => {
    void promptAndAddSectionColumn();
  });
  document.getElementById("pbLinkNotesBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.linkToolActive = !state.linkToolActive;
    state.connectorStyle = document.getElementById("pbConnectorStyleSelect")?.value || "string";
    stage.setLinkTool(state.linkToolActive, state.connectorStyle);
    const btn = document.getElementById("pbLinkNotesBtn");
    const lbl = document.getElementById("pbLinkNotesLabel");
    btn?.classList.toggle("is-toggled", state.linkToolActive);
    if (lbl) lbl.textContent = state.linkToolActive ? "Linking ON" : "Link Notes";
    if (state.linkToolActive) {
      showToast("Tap a source note, then tap a target note to connect or unlink them.");
    }
  });
  document.getElementById("pbConnectorStyleSelect")?.addEventListener("change", (e) => {
    state.connectorStyle = e.target.value || "string";
    if (state.linkToolActive) stage.setLinkTool(true, state.connectorStyle);
  });
  document.getElementById("pbClearConnectorsBtn")?.addEventListener("click", () => {
    void clearAllBoardConnectors();
  });

  // Timeline / Rows Navigation Controls
  document.getElementById("pbTlStartBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.jumpTimeline("start");
  });
  document.getElementById("pbTlPrevBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.jumpTimeline("prev");
  });
  document.getElementById("pbTlNextBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.jumpTimeline("next");
  });
  document.getElementById("pbTlEndBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.jumpTimeline("end");
  });

  // Zoom & Camera Reset
  document.getElementById("pbZoomInBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    const z = Math.min(2.35, stage.vfx.camera.targetZoom * 1.2);
    stage.vfx.camera.setTargetZoom(z);
    document.getElementById("pbZoomReadout").textContent = `${Math.round(z * 100)}%`;
  });
  document.getElementById("pbZoomOutBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    const z = Math.max(0.45, stage.vfx.camera.targetZoom / 1.2);
    stage.vfx.camera.setTargetZoom(z);
    document.getElementById("pbZoomReadout").textContent = `${Math.round(z * 100)}%`;
  });
  document.getElementById("pbResetViewBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    stage.vfx.camera.resetView();
    document.getElementById("pbZoomReadout").textContent = "100%";
  });
  document.getElementById("pbClearSpotlightBtn")?.addEventListener("click", () => {
    void updateTeacherSpotlight(0);
  });

  document.getElementById("pbBoardSelect")?.addEventListener("change", (e) => {
    const nextId = Number(e.target.value) || 0;
    if (nextId > 0) {
      audio.playUiClick();
      void loadBoardSnapshot(nextId);
    }
  });

  // Teacher Studio Drawer Controls
  const teacherDrawer = document.getElementById("pbTeacherDrawer");
  document.getElementById("pbTeacherDrawerBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    teacherDrawer.hidden = !teacherDrawer.hidden;
    if (!teacherDrawer.hidden && state.board) {
      populateTeacherDrawerFromBoard(state.board);
    }
  });
  document.getElementById("pbCloseTeacherDrawerBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    teacherDrawer.hidden = true;
  });
  document.getElementById("pbSectionsEnabledCheck")?.addEventListener("change", () => {
    const mode = document.getElementById("pbTeacherModeSelect")?.value || "wall";
    syncModeDependentDrawerUi(mode);
  });
  document.getElementById("pbCustomMapFileInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const { dataUrl } = await validateAndCompressImageFile(file, 1080, 0.82);
      document.getElementById("pbCustomMapUrlInput").value = dataUrl;
      document.getElementById("pbMapPresetSelect").value = "custom";
      showToast("Custom map image compressed — click Save Board Settings to apply.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not process map image.");
    }
  });

  document.getElementById("pbCreateBoardBtn")?.addEventListener("click", () => {
    void createNewSavedBoard();
  });
  document.getElementById("pbSaveBoardSettingsBtn")?.addEventListener("click", () => {
    void saveCurrentBoardSettings();
  });
  document.getElementById("pbDuplicateBoardBtn")?.addEventListener("click", () => {
    void duplicateCurrentBoard();
  });
  document.getElementById("pbArchiveBoardBtn")?.addEventListener("click", () => {
    void toggleArchiveCurrentBoard();
  });
  document.getElementById("pbDeleteBoardBtn")?.addEventListener("click", () => {
    void deleteCurrentBoard();
  });
  document.getElementById("pbExportPngBtn")?.addEventListener("click", () => {
    exportHighDpiPngPoster();
  });
  document.getElementById("pbExportCsvBtn")?.addEventListener("click", () => {
    exportBoardCsvTranscript();
  });
  document.getElementById("pbExportQuizBtn")?.addEventListener("click", () => {
    void exportBoardToLiveQuizDeck();
  });

  document.getElementById("pbStartSessionBtn")?.addEventListener("click", () => {
    void startTeacherPinboardSession();
  });
  document.getElementById("pbEndSessionBtn")?.addEventListener("click", () => {
    void endTeacherPinboardSession();
  });
  document.getElementById("pbApproveAllBtn")?.addEventListener("click", () => {
    if (state.boardId > 0) {
      void moderateItem({ action: "approve_all", boardId: state.boardId });
    }
  });

  // Live Teacher Pacing Checkboxes -> immediate sync when a board is active
  for (const [chkId, fieldKey] of [
    ["pbPostRevealCheck", "postRevealMode"],
    ["pbRequireApprovalCheck", "requireApproval"],
    ["pbFreezeBoardCheck", "isFrozen"],
    ["pbAnonymousModeCheck", "anonymousMode"],
    ["pbDotVotingCheck", "dotVotingEnabled"],
    ["pbAllowLikesCheck", "allowLikes"],
    ["pbAllowCommentsCheck", "allowComments"]
  ]) {
    document.getElementById(chkId)?.addEventListener("change", (e) => {
      if (state.isAdmin && state.boardId > 0) {
        void quickPatchCurrentBoard({ [fieldKey]: Boolean(e.target.checked) });
      }
    });
  }
  document.getElementById("pbCommentModeSelect")?.addEventListener("change", (e) => {
    if (state.isAdmin && state.boardId > 0) {
      void quickPatchCurrentBoard({ commentMode: e.target.value });
    }
  });

  // Note Inspector Controls
  document.getElementById("pbInspectorEditBtn")?.addEventListener("click", () => {
    const post = state.posts.find((p) => p.id === state.inspectedPostId);
    if (!post) return;
    audio.playUiClick();
    document.getElementById("pbInspectorDrawer").hidden = true;
    state.inspectedPostId = 0;
    openComposer({ editPost: post });
  });
  document.getElementById("pbCloseInspectorBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    document.getElementById("pbInspectorDrawer").hidden = true;
    state.inspectedPostId = 0;
  });
  document.getElementById("pbInspectorPlayVoiceBtn")?.addEventListener("click", () => {
    const post = state.posts.find((p) => p.id === state.inspectedPostId);
    if (post) toggleBoardPostAudio(post);
  });
  document.getElementById("pbInspectorLikeBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    audio.playReaction("heart");
    void togglePostLike(state.inspectedPostId);
  });
  document.getElementById("pbInspectorDotVoteBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    void togglePostDotVote(state.inspectedPostId);
  });
  document.getElementById("pbInspectorRevealBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    void revealBoardPosts({ postId: state.inspectedPostId });
  });
  document.getElementById("pbInspectorMasteryBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    void toggleMasterySealOnPost(state.inspectedPostId);
  });
  document.getElementById("pbInspectorSpotlightBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    const next = state.board?.spotlight_post_id === state.inspectedPostId ? 0 : state.inspectedPostId;
    void updateTeacherSpotlight(next);
  });
  document.getElementById("pbInspectorGoldenBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    void moderateItem({ action: "golden_pin", postId: state.inspectedPostId });
  });
  document.getElementById("pbInspectorDeleteBtn")?.addEventListener("click", () => {
    if (!state.inspectedPostId) return;
    void moderateItem({ action: "delete_post", postId: state.inspectedPostId });
  });
  document.getElementById("pbProofreadForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.inspectedPostId) return;
    const orig = document.getElementById("pbSlipOrigInput")?.value || "";
    const sugg = document.getElementById("pbSlipSuggInput")?.value || "";
    void submitProofreadSlip(state.inspectedPostId, orig, sugg);
  });
  document.getElementById("pbCommentForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = document.getElementById("pbCommentInput")?.value || "";
    void submitCommentOnInspected(val);
  });

  // Listen to site-wide watchdog pinboard:status event for instant student return when teacher ends session
  window.addEventListener("pinboard:status", (e) => {
    if (state.isAdmin) return;
    const detail = e.detail || {};
    if (detail.active && detail.session?.board_id) {
      state.wasInForcedStudentSession = true;
      if (detail.session.board_id !== state.boardId) {
        void loadBoardSnapshot(detail.session.board_id);
      } else if (detail.session.theme_id && detail.session.theme_id !== stage.themeId) {
        stage.setTheme(detail.session.theme_id);
      }
    } else if (state.wasInForcedStudentSession && detail.active === false) {
      handleStudentSessionReturnToHub();
    }
  });
}

async function boot() {
  paintAllStaticIcons();
  buildModeSelectors();
  buildThemeSelectors();
  buildComposerControls();
  buildPictureModal();
  buildSketchPadModal();
  buildVoiceCassetteModal();
  wireHudEvents();
  stage.start();

  const me = await apiJson("/api/me");
  if (!me.ok || !me.data?.user) {
    window.location.href = "/?next=%2Fpinboard";
    return;
  }

  state.user = me.data.user;
  window.__arcadeUser = me.data.user;
  const roleStr = String(state.user.role || "").toLowerCase();
  state.isAdmin = roleStr === "admin" || roleStr === "teacher";
  state.userClass = String(state.user.class || "4A").trim().toUpperCase() || "4A";

  const params = new URLSearchParams(window.location.search);
  const reqBoardId = Number(params.get("boardId") || 0);
  const reqClass = String(params.get("class") || "").trim().toUpperCase();

  if (state.isAdmin) {
    document.getElementById("pbTeacherDrawerBtn").hidden = false;
    const initialCls = ALL_ADMIN_CLASSES.includes(reqClass) ? reqClass : "4A";
    state.selectedClasses = new Set([initialCls]);
    buildTeacherClassSelector();
    await refreshActiveSessionsForAdmin();
  } else {
    const sess = await apiJson("/api/pinboard/session/active");
    if (sess.ok && sess.data?.active && sess.data?.session?.board_id) {
      state.wasInForcedStudentSession = true;
      state.activeSession = sess.data.session;
    }
  }

  const boards = await refreshBoardsList(state.isAdmin && ALL_ADMIN_CLASSES.includes(reqClass) ? reqClass : "");
  let targetBoardId = reqBoardId;
  if (!targetBoardId && state.activeSession?.board_id) {
    targetBoardId = state.activeSession.board_id;
  }
  if (!targetBoardId && boards.length > 0) {
    targetBoardId = boards[0].id;
  }

  if (targetBoardId > 0) {
    await loadBoardSnapshot(targetBoardId);
  } else {
    updateBoardHeaderUi(state.isAdmin ? Array.from(state.selectedClasses)[0] : state.userClass);
    updateClassroomSubbarUi();
  }

  // Smooth 4.5s background board sync
  state.pollTimer = setInterval(() => {
    if (document.hidden) return;
    if (state.boardId > 0) {
      void loadBoardSnapshot(state.boardId, { poll: true });
    }
    if (state.isAdmin) {
      void refreshActiveSessionsForAdmin();
    }
  }, 4500);
}

void boot();
