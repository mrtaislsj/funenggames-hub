// Standalone /pinboard Page Controller, Session Sync, Composer & Kid-Safe Picture Pipeline
// Coordinates PinboardStageRenderer, PinboardAudioEngine, Teacher Session Force-Redirect,
// 14 Static/Animated Themes, 12 Tactile 2.5D Card Formats, and 4D Isolation.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { checkPadletContent, KIND_LANGUAGE_WARNING } from "/padlet/padlet-profanity.js?v=1";
import { PinboardAudioEngine } from "./pb-audio.js?v=1";
import { PinboardStageRenderer } from "./pb-stage.js?v=1";
import { PINBOARD_THEME_CATALOG, getThemeMeta } from "./pb-themes.js?v=1";
import {
  CARD_COLOR_SWATCHES,
  FASTENER_CATALOG,
  NOTE_FORMAT_CATALOG,
  REACTION_STAMPS,
  formatAuthorPlate,
  paintPinboardIcon
} from "./pb-notes.js?v=1";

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
const GUIDED_PRAISE = [
  "Good sentence!",
  "Nice picture!",
  "Great idea!",
  "Well written!"
];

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
  activeSession: null,
  activeSessionsList: [],
  wasInForcedStudentSession: false,
  returningToHub: false,

  // Teacher drawer state
  selectedClasses: new Set(["4A"]),
  selectedThemeId: "cork_studio",

  // Composer state
  draftFormat: "classic_sticky",
  draftColor: CARD_COLOR_SWATCHES[0].hex,
  draftFastener: "pin_ruby",
  draftImageUrl: "",
  draftImageThumbUrl: "",
  draftImageLabel: "",
  userManuallyPickedFormat: false,

  // Inspector state
  inspectedPostId: 0,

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
  onNoteMoved(post, posX, posY) {
    audio.playDrop();
    void persistNotePosition(post.id, posX, posY);
  },
  onReact(post, stampType) {
    audio.playReaction(stampType);
    void submitStampReaction(post.id, stampType);
  },
  onToggleSpotlight(post) {
    if (!state.isAdmin || !state.board) return;
    const nextId = state.board.spotlight_post_id === post.id ? 0 : post.id;
    void updateTeacherSpotlight(nextId);
  },
  onSelectNote(post) {
    audio.playUiClick();
    openNoteInspector(post.id);
  }
});

function showToast(msg, durationMs = 3200) {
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
  paintPinboardIcon(document.getElementById("pbModalCameraCanvas"), "camera", "#04101d", "#f8fafc");
  paintPinboardIcon(document.getElementById("pbPicModalCameraCanvas"), "camera", "#38bdf8", "#f8fafc");
  paintPinboardIcon(document.getElementById("pbClearSpotCanvas"), "spotlight", "#fde047", "#f59e0b");
  paintPinboardIcon(document.getElementById("pbResetViewCanvas"), "reset_compass", "#f8fafc", "#38bdf8");
  paintPinboardIcon(document.getElementById("pbDrawerBeaconCanvas"), "broadcast_beacon", "#f8fafc", "#34d399");
  paintPinboardIcon(document.getElementById("pbUploadTrayCanvas"), "upload_tray", "#022c22", "#10b981");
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
    quickSel.append(statGroup, animGroup);

    quickSel.addEventListener("change", () => {
      const nextTheme = quickSel.value;
      audio.playThemeSwitch();
      stage.setTheme(nextTheme);
      state.selectedThemeId = nextTheme;
      syncTeacherThemeSelectionUi();
      if (state.isAdmin && state.boardId > 0) {
        void syncThemeToBoard(nextTheme);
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
      sw.style.background = `linear-gradient(135deg, ${t.swatch[0]} 0%, ${t.swatch[1]} 60%, ${t.swatch[2]} 100%)`;

      const lbl = document.createElement("span");
      lbl.textContent = t.label;

      btn.append(sw, lbl);
      btn.addEventListener("click", () => {
        audio.playThemeSwitch();
        state.selectedThemeId = t.id;
        stage.setTheme(t.id);
        if (quickSel) quickSel.value = t.id;
        syncTeacherThemeSelectionUi();
        if (state.isAdmin && state.boardId > 0) {
          void syncThemeToBoard(t.id);
        }
      });
      grid.appendChild(btn);
    }
  }
}

function syncTeacherThemeSelectionUi() {
  document.querySelectorAll("#pbTeacherThemeGrid .pb-theme-card").forEach((el) => {
    el.classList.toggle("is-selected", el.dataset.themeId === state.selectedThemeId);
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
        // Strict 4D isolation: selecting 4D isolates it from 3A-4C
        state.selectedClasses.clear();
        state.selectedClasses.add("4D");
      } else {
        state.selectedClasses.delete("4D");
        if (state.selectedClasses.has(cls) && state.selectedClasses.size > 1) {
          state.selectedClasses.delete(cls);
        } else {
          state.selectedClasses.add(cls);
        }
      }
      syncClassToggleUi();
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
    syncClassToggleUi();
  });

  document.getElementById("pbClearClassesBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    const first = Array.from(state.selectedClasses)[0] || "4A";
    state.selectedClasses = new Set([first]);
    syncClassToggleUi();
  });

  syncClassToggleUi();
}

function syncClassToggleUi() {
  document.querySelectorAll("#pbClassToggleGrid .pb-class-toggle").forEach((btn) => {
    btn.classList.toggle("is-selected", state.selectedClasses.has(btn.dataset.cls));
  });
}

function buildComposerControls() {
  const fmtGrid = document.getElementById("pbFormatGrid");
  if (fmtGrid) {
    fmtGrid.innerHTML = "";
    for (const fmt of NOTE_FORMAT_CATALOG) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip";
      chip.dataset.formatId = fmt.id;
      chip.textContent = fmt.label;
      chip.addEventListener("click", () => {
        audio.playUiClick();
        state.draftFormat = fmt.id;
        state.userManuallyPickedFormat = true;
        syncComposerSelectionUi();
      });
      fmtGrid.appendChild(chip);
    }
  }

  const colorRow = document.getElementById("pbColorSwatchRow");
  if (colorRow) {
    colorRow.innerHTML = "";
    for (const sw of CARD_COLOR_SWATCHES) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "pb-color-dot";
      dot.style.background = sw.hex;
      dot.title = sw.label;
      dot.dataset.hex = sw.hex;
      dot.setAttribute("aria-label", sw.label);
      dot.addEventListener("click", () => {
        audio.playUiClick();
        state.draftColor = sw.hex;
        syncComposerSelectionUi();
      });
      colorRow.appendChild(dot);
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

  const textarea = document.getElementById("pbNoteTextarea");
  const warnBox = document.getElementById("pbComposerWarning");
  textarea?.addEventListener("input", () => {
    const check = checkPadletContent(textarea.value, { checkEmoji: true });
    if (!check.ok && textarea.value.trim()) {
      warnBox.textContent = KIND_LANGUAGE_WARNING;
      warnBox.hidden = false;
    } else {
      warnBox.hidden = true;
    }
  });

  syncComposerSelectionUi();
}

function syncComposerSelectionUi() {
  document.querySelectorAll("#pbFormatGrid .pb-choice-chip").forEach((el) => {
    el.classList.toggle("is-selected", el.dataset.formatId === state.draftFormat);
  });
  document.querySelectorAll("#pbColorSwatchRow .pb-color-dot").forEach((el) => {
    el.classList.toggle("is-selected", el.dataset.hex === state.draftColor);
  });
  const fastSel = document.getElementById("pbFastenerSelect");
  if (fastSel) fastSel.value = state.draftFastener;

  const picBox = document.getElementById("pbAttachedPictureBox");
  const picImg = document.getElementById("pbAttachedPreviewImg");
  const picLbl = document.getElementById("pbAttachedPreviewLabel");
  if (picBox) {
    if (state.draftImageUrl) {
      picBox.hidden = false;
      if (picImg) picImg.src = state.draftImageThumbUrl || state.draftImageUrl;
      if (picLbl) picLbl.textContent = state.draftImageLabel || "Kid-safe picture attached";
    } else {
      picBox.hidden = true;
    }
  }
}

function openComposer({ openPictureFirst = false } = {}) {
  if (state.board && state.board.status !== "open" && !state.isAdmin) {
    showToast("This pinboard is currently locked by your teacher.");
    return;
  }
  state.draftFormat = state.draftImageUrl
    ? "polaroid_frame"
    : state.isAdmin
      ? "holo_vip"
      : "classic_sticky";
  state.userManuallyPickedFormat = false;

  const colWrap = document.getElementById("pbColumnPickerWrap");
  const colSel = document.getElementById("pbComposerColumnSelect");
  if (
    colWrap &&
    colSel &&
    state.board &&
    (state.board.layout_type === "split_2" || state.board.layout_type === "columns") &&
    Array.isArray(state.board.columns) &&
    state.board.columns.length >= 2
  ) {
    colSel.innerHTML = "";
    state.board.columns.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = c;
      colSel.appendChild(opt);
    });
    colWrap.hidden = false;
  } else if (colWrap) {
    colWrap.hidden = true;
  }

  const startersWrap = document.getElementById("pbStartersWrap");
  const startersRow = document.getElementById("pbStartersRow");
  if (startersWrap && startersRow && Array.isArray(state.board?.starters) && state.board.starters.length > 0) {
    startersRow.innerHTML = "";
    for (const st of state.board.starters) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip";
      chip.textContent = st;
      chip.addEventListener("click", () => {
        const ta = document.getElementById("pbNoteTextarea");
        if (ta) {
          ta.value = ta.value ? `${ta.value.trim()} ${st} ` : `${st} `;
          ta.focus();
        }
      });
      startersRow.appendChild(chip);
    }
    startersWrap.hidden = false;
  } else if (startersWrap) {
    startersWrap.hidden = true;
  }

  syncComposerSelectionUi();
  document.getElementById("pbComposerModal").hidden = false;
  if (openPictureFirst) {
    openPictureModal();
  } else {
    document.getElementById("pbNoteTextarea")?.focus();
  }
}

function closeComposer() {
  document.getElementById("pbComposerModal").hidden = true;
}

// Kid-Safe Client-Side Image Validation, Resize & JPEG Compression Pipeline
async function compressAndValidateImageFile(file) {
  if (!file) throw new Error("No image selected.");
  const mime = String(file.type || "").toLowerCase();
  if (mime.includes("svg") || /\.svg$/i.test(file.name || "")) {
    throw new Error("SVG files are not permitted. Please choose a JPG, PNG, or WebP photo.");
  }
  if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(mime)) {
    throw new Error("Please select a standard JPG, PNG, or WebP picture.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Picture file is too large (maximum 12 MB).");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Invalid or corrupted image file."));
    el.src = dataUrl;
  });

  if (img.naturalWidth < 16 || img.naturalHeight < 16) {
    throw new Error("Picture dimensions are too small.");
  }

  const maxSide = 620;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const outW = Math.max(16, Math.round(img.naturalWidth * scale));
  const outH = Math.max(16, Math.round(img.naturalHeight * scale));

  const workCanvas = document.createElement("canvas");
  workCanvas.width = outW;
  workCanvas.height = outH;
  const wctx = workCanvas.getContext("2d");
  wctx.fillStyle = "#ffffff";
  wctx.fillRect(0, 0, outW, outH);
  wctx.drawImage(img, 0, 0, outW, outH);

  let quality = 0.82;
  let compressed = workCanvas.toDataURL("image/jpeg", quality);
  while (compressed.length > 155000 && quality > 0.45) {
    quality -= 0.12;
    compressed = workCanvas.toDataURL("image/jpeg", quality);
  }
  if (compressed.length > 175000) {
    throw new Error("Picture is too detailed to compress safely. Please try a smaller photo.");
  }
  return compressed;
}

function attachPictureToDraft({ imageUrl, thumbUrl, label }) {
  state.draftImageUrl = imageUrl;
  state.draftImageThumbUrl = thumbUrl || imageUrl;
  state.draftImageLabel = label || "Attached classroom picture";
  if (!state.userManuallyPickedFormat) {
    state.draftFormat = "polaroid_frame";
  }
  audio.playCameraShutter();
  syncComposerSelectionUi();
  closePictureModal();
  if (document.getElementById("pbComposerModal").hidden) {
    openComposer({ openPictureFirst: false });
  }
}

function buildPictureModal() {
  const topicsWrap = document.getElementById("pbSafeTopicChips");
  if (topicsWrap) {
    topicsWrap.innerHTML = "";
    for (const topic of SAFE_PICTURE_TOPICS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip";
      chip.textContent = topic;
      chip.addEventListener("click", () => {
        const inp = document.getElementById("pbImgSearchInput");
        if (inp) inp.value = topic;
        void runKidSafeImageSearch(topic);
      });
      topicsWrap.appendChild(chip);
    }
  }

  document.getElementById("pbImgSearchForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("pbImgSearchInput")?.value || "";
    void runKidSafeImageSearch(q);
  });

  const fileInput = document.getElementById("pbFileUploadInput");
  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    const statusEl = document.getElementById("pbImgSearchStatus");
    if (statusEl) statusEl.textContent = "Validating and compressing photo...";
    try {
      const compressedDataUrl = await compressAndValidateImageFile(file);
      const cleanName = String(file.name || "Photo").replace(/\.[^.]+$/, "").slice(0, 40);
      attachPictureToDraft({
        imageUrl: compressedDataUrl,
        thumbUrl: compressedDataUrl,
        label: `Photo: ${cleanName}`
      });
    } catch (err) {
      showToast(err?.message || "Could not attach photo.");
      if (statusEl) statusEl.textContent = err?.message || "Could not attach photo.";
    }
  });
}

function openPictureModal() {
  document.getElementById("pbPictureModal").hidden = false;
  document.getElementById("pbImgSearchInput")?.focus();
}

function closePictureModal() {
  document.getElementById("pbPictureModal").hidden = true;
}

async function runKidSafeImageSearch(rawQuery) {
  const q = String(rawQuery || "").trim();
  const statusEl = document.getElementById("pbImgSearchStatus");
  const grid = document.getElementById("pbImgResultsGrid");
  if (!statusEl || !grid) return;

  if (q.length < 2) {
    statusEl.textContent = "Please enter at least 2 letters to search.";
    return;
  }
  const check = checkPadletContent(q, { checkEmoji: true });
  if (!check.ok) {
    grid.innerHTML = "";
    statusEl.textContent = KIND_LANGUAGE_WARNING;
    return;
  }

  statusEl.textContent = "Searching kid-safe educational pictures...";
  grid.innerHTML = "";

  const { ok, data } = await apiJson(`/api/padlet/image-search?q=${encodeURIComponent(q)}`);
  if (!ok) {
    statusEl.textContent = data?.error || KIND_LANGUAGE_WARNING;
    return;
  }

  const results = Array.isArray(data.results) ? data.results : [];
  if (results.length === 0) {
    statusEl.textContent = "No pictures matched that word. Try a simpler topic like 'panda' or 'tram'.";
    return;
  }

  statusEl.textContent = `Tap a picture to attach it (${results.length} safe results):`;
  for (const item of results) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "pb-img-tile";

    const img = document.createElement("img");
    img.src = item.thumbUrl || item.imageUrl;
    img.alt = item.title || q;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";

    const cap = document.createElement("span");
    cap.textContent = String(item.title || q).slice(0, 36);

    tile.append(img, cap);
    tile.addEventListener("click", () => {
      attachPictureToDraft({
        imageUrl: item.imageUrl,
        thumbUrl: item.thumbUrl || item.imageUrl,
        label: item.title || q
      });
    });
    grid.appendChild(tile);
  }
}

async function ensureWritableBoardId() {
  if (state.boardId > 0) return state.boardId;
  if (!state.isAdmin) return 0;

  const targetCls = Array.from(state.selectedClasses)[0] || "4A";
  const { ok, data } = await apiJson("/api/padlet/boards", {
    method: "POST",
    body: JSON.stringify({
      className: targetCls,
      title: `${targetCls} Class Pinboard`,
      promptText: "Share a thoughtful idea or picture with the class!",
      themeId: state.selectedThemeId,
      requirePostApproval: false
    })
  });
  if (ok && data.board?.id) {
    state.boardId = data.board.id;
    await refreshBoardsList();
    return state.boardId;
  }
  return 0;
}

async function submitNewNote() {
  const ta = document.getElementById("pbNoteTextarea");
  const warnBox = document.getElementById("pbComposerWarning");
  const submitBtn = document.getElementById("pbSubmitNoteBtn");
  const bodyText = String(ta?.value || "").trim();

  if (!bodyText) {
    if (warnBox) {
      warnBox.textContent = "Please write a sentence or caption on your note before pinning.";
      warnBox.hidden = false;
    }
    return;
  }

  const check = checkPadletContent(bodyText, { checkEmoji: true });
  if (!check.ok) {
    if (warnBox) {
      warnBox.textContent = KIND_LANGUAGE_WARNING;
      warnBox.hidden = false;
    }
    return;
  }

  const boardId = await ensureWritableBoardId();
  if (!boardId) {
    showToast("No open pinboard for your class yet. Ask your teacher to start Class Pinboard!");
    return;
  }

  const colSel = document.getElementById("pbComposerColumnSelect");
  const columnIndex = colSel && !document.getElementById("pbColumnPickerWrap")?.hidden ? Number(colSel.value) || 0 : 0;
  const slot = stage.getNextOpenSlot(columnIndex);

  if (submitBtn) submitBtn.disabled = true;
  try {
    const { ok, data } = await apiJson("/api/padlet/post", {
      method: "POST",
      body: JSON.stringify({
        boardId,
        bodyText,
        noteFormat: state.draftFormat,
        fastenerType: state.draftFastener,
        cardColor: state.draftColor,
        imageUrl: state.draftImageUrl,
        imageThumbUrl: state.draftImageThumbUrl,
        columnIndex,
        posX: Math.round(slot.x),
        posY: Math.round(slot.y)
      })
    });

    if (!ok) {
      showToast(data?.error || "Could not pin note.");
      return;
    }

    audio.playPinNote(state.draftFastener);
    if (ta) ta.value = "";
    state.draftImageUrl = "";
    state.draftImageThumbUrl = "";
    state.draftImageLabel = "";
    closeComposer();

    await loadBoardSnapshot(boardId, { celebrateNewIds: data.post?.id ? [data.post.id] : [], sync: true });
    if (data.coinsAwarded > 0) {
      showToast(`Pinned to board! +${data.coinsAwarded} Coins earned!`);
    } else if (data.post?.status === "pending") {
      showToast("Note pinned! Waiting for teacher check.");
    } else {
      showToast("Note pinned to the board!");
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function persistNotePosition(postId, posX, posY) {
  const p = state.posts.find((item) => item.id === postId);
  if (p) {
    p.pos_x = posX;
    p.pos_y = posY;
  }
  await apiJson("/api/pinboard/note-layout", {
    method: "POST",
    body: JSON.stringify({ postId, posX, posY })
  });
}

async function submitStampReaction(postId, reactionType) {
  const { ok, data } = await apiJson("/api/pinboard/react", {
    method: "POST",
    body: JSON.stringify({ postId, reactionType })
  });
  if (!ok) {
    showToast(data?.error || "Could not add stamp reaction.");
    return;
  }
  const p = state.posts.find((item) => item.id === postId);
  if (p) {
    p.reactions = data.reactions;
    p.myReactions = data.myReactions;
    p.likes_count = data.likesCount;
  }
  if (state.inspectedPostId === postId) {
    renderInspectorStamps(p);
  }
}

async function updateTeacherSpotlight(postId) {
  if (!state.isAdmin || !state.boardId) return;
  const { ok, data } = await apiJson("/api/pinboard/session/spotlight", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      postId,
      themeId: stage.themeId
    })
  });
  if (!ok) {
    showToast(data?.error || "Could not update spotlight.");
    return;
  }
  if (state.board) state.board.spotlight_post_id = data.spotlightPostId;
  stage.spotlightPostId = data.spotlightPostId;
  document.getElementById("pbClearSpotlightBtn").hidden = !(state.isAdmin && data.spotlightPostId > 0);
  if (data.spotlightPostId > 0) {
    audio.playSpotlight();
    stage.focusOnPost(data.spotlightPostId, { burst: true });
    showToast("Note spotlighted for the whole class!");
  } else {
    audio.playUiClick();
    stage.vfx.camera.resetView();
    showToast("Spotlight cleared.");
  }
  if (state.inspectedPostId) {
    openNoteInspector(state.inspectedPostId);
  }
}

async function syncThemeToBoard(themeId) {
  if (!state.isAdmin || !state.boardId) return;
  await apiJson("/api/pinboard/session/spotlight", {
    method: "POST",
    body: JSON.stringify({
      boardId: state.boardId,
      themeId
    })
  });
}

async function startTeacherPinboardSession() {
  if (!state.isAdmin) return;
  const classes = Array.from(state.selectedClasses);
  if (classes.length === 0) {
    showToast("Select at least one class first.");
    return;
  }
  const title = document.getElementById("pbSessionTitleInput")?.value.trim() || "";
  const promptText = document.getElementById("pbSessionPromptInput")?.value.trim() || "";
  const requirePostApproval = Boolean(document.getElementById("pbRequireApprovalCheck")?.checked);

  const btn = document.getElementById("pbStartSessionBtn");
  if (btn) btn.disabled = true;
  try {
    const { ok, data } = await apiJson("/api/pinboard/session/start", {
      method: "POST",
      body: JSON.stringify({
        classes,
        boardId: classes.length === 1 ? state.boardId : 0,
        title,
        promptText,
        themeId: state.selectedThemeId,
        requirePostApproval
      })
    });
    if (!ok) {
      showToast(data?.error || "Could not start Pinboard session.");
      return;
    }
    audio.playSessionBell("start");
    showToast(`Started Class Pinboard for ${data.classes.join(", ")} — redirecting students!`);
    await refreshBoardsList();
    if (data.board?.id) {
      await loadBoardSnapshot(data.board.id, { sync: true });
    }
    await refreshActiveSessionsForAdmin();
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function endTeacherPinboardSession() {
  if (!state.isAdmin) return;
  const classes = Array.from(state.selectedClasses);
  const btn = document.getElementById("pbEndSessionBtn");
  if (btn) btn.disabled = true;
  try {
    const { ok, data } = await apiJson("/api/pinboard/session/end", {
      method: "POST",
      body: JSON.stringify(
        classes.length > 0 ? { classes } : state.boardId > 0 ? { boardId: state.boardId } : { all: true }
      )
    });
    if (!ok) {
      showToast(data?.error || "Could not end Pinboard session.");
      return;
    }
    audio.playSessionBell("end");
    const label = data.endedClasses?.length ? data.endedClasses.join(", ") : "selected classes";
    showToast(`Ended Pinboard session for ${label}. Students are returning to Main Hub.`);
    await refreshActiveSessionsForAdmin();
    if (state.boardId > 0) {
      await loadBoardSnapshot(state.boardId, { sync: true });
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function refreshActiveSessionsForAdmin() {
  if (!state.isAdmin) return;
  const { ok, data } = await apiJson("/api/pinboard/session/active");
  if (!ok) return;
  state.activeSessionsList = Array.isArray(data.sessions) ? data.sessions : [];
  const summary = document.getElementById("pbActiveSessionsSummary");
  const liveBadge = document.getElementById("pbSessionLiveBadge");
  const liveText = document.getElementById("pbSessionLiveText");

  if (state.activeSessionsList.length > 0) {
    const activeCls = state.activeSessionsList.map((s) => s.class_name).join(", ");
    if (summary) summary.textContent = `Active forced-redirect classes: ${activeCls}`;
    if (liveBadge) liveBadge.hidden = false;
    if (liveText) liveText.textContent = `LIVE: ${activeCls}`;
  } else {
    if (summary) summary.textContent = "No active forced-redirect sessions running.";
    if (liveBadge) liveBadge.hidden = true;
  }
}

function openNoteInspector(postId) {
  const post = state.posts.find((p) => p.id === postId);
  if (!post || post.sealed) return;
  state.inspectedPostId = post.id;

  const drawer = document.getElementById("pbInspectorDrawer");
  const authorEl = document.getElementById("pbInspectorAuthor");
  const bodyEl = document.getElementById("pbInspectorBody");
  const imgWrap = document.getElementById("pbInspectorImageWrap");
  const imgEl = document.getElementById("pbInspectorImage");
  const adminBar = document.getElementById("pbInspectorAdminBar");

  if (authorEl) authorEl.textContent = formatAuthorPlate(post);
  if (bodyEl) bodyEl.textContent = post.body_text || "";

  if (imgWrap && imgEl) {
    if (post.image_url) {
      imgEl.src = post.image_url;
      imgWrap.hidden = false;
    } else {
      imgWrap.hidden = true;
    }
  }

  if (adminBar) {
    adminBar.hidden = !state.isAdmin;
    const spotBtn = document.getElementById("pbInspectorSpotlightBtn");
    if (spotBtn) {
      spotBtn.textContent = state.board?.spotlight_post_id === post.id ? "Unspotlight" : "Spotlight Note";
    }
    const goldBtn = document.getElementById("pbInspectorGoldenBtn");
    if (goldBtn) {
      goldBtn.textContent = post.is_golden_pin ? "Remove Golden Pin" : "Golden Pin";
    }
  }

  renderInspectorStamps(post);
  renderInspectorComments(post);
  drawer.hidden = false;
}

function renderInspectorStamps(post) {
  const wrap = document.getElementById("pbInspectorStamps");
  if (!wrap || !post) return;
  wrap.innerHTML = "";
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
    wrap.appendChild(btn);
  }
}

function renderInspectorComments(post) {
  const list = document.getElementById("pbInspectorComments");
  if (!list || !post) return;
  list.innerHTML = "";
  const comments = Array.isArray(post.comments) ? post.comments : [];
  if (comments.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "12.5px";
    empty.style.color = "var(--pb-muted)";
    empty.textContent = "No replies yet. Be the first to share kind praise!";
    list.appendChild(empty);
  } else {
    for (const c of comments) {
      const card = document.createElement("div");
      card.className = "pb-comment-card";
      const au = document.createElement("div");
      au.className = "pb-comment-author";
      au.textContent = c.author_tag || formatAuthorPlate(c);
      const tx = document.createElement("div");
      tx.className = "pb-comment-text";
      tx.textContent = c.body_text;
      card.append(au, tx);
      list.appendChild(card);
    }
  }

  const chipsWrap = document.getElementById("pbPraiseChipsRow");
  if (chipsWrap && chipsWrap.childElementCount === 0) {
    for (const phrase of GUIDED_PRAISE) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pb-choice-chip";
      chip.textContent = phrase;
      chip.addEventListener("click", () => {
        void submitCommentOnInspected(phrase);
      });
      chipsWrap.appendChild(chip);
    }
  }
}

async function submitCommentOnInspected(rawText) {
  const postId = state.inspectedPostId;
  if (!postId) return;
  const text = String(rawText || "").trim();
  if (!text) return;

  const check = checkPadletContent(text, { checkEmoji: true });
  if (!check.ok) {
    showToast(KIND_LANGUAGE_WARNING);
    return;
  }

  const { ok, data } = await apiJson("/api/padlet/comment", {
    method: "POST",
    body: JSON.stringify({ postId, bodyText: text })
  });
  if (!ok) {
    showToast(data?.error || "Could not post reply.");
    return;
  }
  audio.playUiClick();
  const inp = document.getElementById("pbCommentInput");
  if (inp) inp.value = "";
  await loadBoardSnapshot(state.boardId, { sync: true });
  openNoteInspector(postId);
}

function renderModerationQueue() {
  if (!state.isAdmin) return;
  const totalPending = state.pendingPosts.length + state.pendingComments.length;
  const badge = document.getElementById("pbQueueBadge");
  if (badge) {
    badge.textContent = String(totalPending);
    badge.hidden = totalPending === 0;
  }

  const approveAllBtn = document.getElementById("pbApproveAllBtn");
  if (approveAllBtn) approveAllBtn.hidden = totalPending === 0;

  const list = document.getElementById("pbModerationList");
  if (!list) return;
  list.innerHTML = "";

  if (totalPending === 0) {
    const clean = document.createElement("div");
    clean.style.fontSize = "12.5px";
    clean.style.color = "var(--pb-muted)";
    clean.textContent = "Queue clear — no pending notes or replies.";
    list.appendChild(clean);
    return;
  }

  for (const p of state.pendingPosts) {
    const card = document.createElement("div");
    card.className = "pb-queue-card";
    const head = document.createElement("div");
    head.className = "pb-comment-author";
    head.textContent = formatAuthorPlate(p);
    const body = document.createElement("div");
    body.className = "pb-comment-text";
    body.textContent = p.body_text;
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "6px";

    const appBtn = document.createElement("button");
    appBtn.type = "button";
    appBtn.className = "pb-btn pb-btn-small pb-btn-emerald";
    appBtn.textContent = "Approve";
    appBtn.addEventListener("click", () => void moderateItem({ action: "approve", postId: p.id }));

    const rejBtn = document.createElement("button");
    rejBtn.type = "button";
    rejBtn.className = "pb-btn pb-btn-small pb-btn-danger";
    rejBtn.textContent = "Reject";
    rejBtn.addEventListener("click", () => void moderateItem({ action: "reject", postId: p.id }));

    actions.append(appBtn, rejBtn);
    card.append(head, body, actions);
    list.appendChild(card);
  }

  for (const c of state.pendingComments) {
    const card = document.createElement("div");
    card.className = "pb-queue-card";
    const head = document.createElement("div");
    head.className = "pb-comment-author";
    head.textContent = `Reply by ${formatAuthorPlate(c)}`;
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
    appBtn.addEventListener("click", () => void moderateItem({ action: "approve_comment", commentId: c.id }));

    const rejBtn = document.createElement("button");
    rejBtn.type = "button";
    rejBtn.className = "pb-btn pb-btn-small pb-btn-danger";
    rejBtn.textContent = "Delete";
    rejBtn.addEventListener("click", () => void moderateItem({ action: "reject_comment", commentId: c.id }));

    actions.append(appBtn, rejBtn);
    card.append(head, body, actions);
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
    return;
  }
  if (payload.action === "delete_post" || payload.action === "reject") {
    audio.playDeleteDust();
    if (state.inspectedPostId === payload.postId) {
      document.getElementById("pbInspectorDrawer").hidden = true;
      state.inspectedPostId = 0;
    }
  } else {
    audio.playUiClick();
  }
  if (state.boardId > 0) {
    await loadBoardSnapshot(state.boardId, { sync: true });
  }
}

function handleStudentSessionReturnToHub() {
  if (state.isAdmin || state.returningToHub) return;
  state.returningToHub = true;
  audio.playSessionBell("end");
  showToast("Your teacher ended the Pinboard session — returning to Main Hub...");
  setTimeout(() => {
    window.location.href = "/";
  }, 650);
}

async function refreshBoardsList(preferredClass = "") {
  const qs = state.isAdmin && preferredClass ? `?class=${encodeURIComponent(preferredClass)}` : "";
  const { ok, data } = await apiJson(`/api/padlet/boards${qs}`);
  if (!ok) return [];
  state.boards = Array.isArray(data.boards) ? data.boards : [];

  const boardSel = document.getElementById("pbBoardSelect");
  if (boardSel) {
    if (state.boards.length > 1 || state.isAdmin) {
      boardSel.innerHTML = "";
      for (const b of state.boards) {
        const opt = document.createElement("option");
        opt.value = String(b.id);
        opt.textContent = `[${b.class_name}] ${b.title}`;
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
    stage.syncBoardData({ board: { theme_id: state.selectedThemeId }, posts: [], isAdmin: state.isAdmin });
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
        ? "Open Teacher Controls to start a forced-redirect Class Pinboard session."
        : "Tap New Note or Add Picture below to pin your work to the board.");
  }

  if (b?.theme_id) {
    const meta = getThemeMeta(b.theme_id);
    if (quickSel) quickSel.value = meta.id;
    state.selectedThemeId = meta.id;
    syncTeacherThemeSelectionUi();
  }

  document.getElementById("pbClearSpotlightBtn").hidden = !(state.isAdmin && Number(b?.spotlight_post_id) > 0);
}

async function loadBoardSnapshot(boardId, { celebrateNewIds = [], poll = false, sync = false } = {}) {
  if (!boardId) return;
  const params = new URLSearchParams({ boardId: String(boardId) });
  if (poll) params.set("poll", "1");
  if (sync && state.isAdmin) params.set("sync", "1");

  const { ok, data } = await apiJson(`/api/padlet/board?${params.toString()}`);
  if (!ok) return;

  const knownIds = new Set(state.posts.map((p) => p.id));
  const incomingPosts = Array.isArray(data.posts) ? data.posts : [];
  const newlyArrived =
    poll && state.posts.length > 0
      ? incomingPosts.filter((p) => !knownIds.has(p.id)).map((p) => p.id)
      : celebrateNewIds;

  state.boardId = data.board.id;
  state.board = data.board;
  state.posts = incomingPosts;
  state.pendingPosts = Array.isArray(data.pendingPosts) ? data.pendingPosts : [];
  state.pendingComments = Array.isArray(data.pendingComments) ? data.pendingComments : [];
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
  }

  const boardSel = document.getElementById("pbBoardSelect");
  if (boardSel && !boardSel.hidden) {
    boardSel.value = String(state.boardId);
  }

  updateBoardHeaderUi();
  renderModerationQueue();
  stage.syncBoardData(
    { board: state.board, posts: state.posts, isAdmin: state.isAdmin },
    { celebrateNewIds: newlyArrived }
  );
}

function wireHudEvents() {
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

  document.getElementById("pbNewNoteBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer({ openPictureFirst: false });
  });

  document.getElementById("pbDockAddPictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openComposer({ openPictureFirst: true });
  });

  document.getElementById("pbModalAddPictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    openPictureModal();
  });

  document.getElementById("pbRemovePictureBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    state.draftImageUrl = "";
    state.draftImageThumbUrl = "";
    state.draftImageLabel = "";
    syncComposerSelectionUi();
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

  // Teacher Drawer Controls
  const teacherDrawer = document.getElementById("pbTeacherDrawer");
  document.getElementById("pbTeacherDrawerBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    teacherDrawer.hidden = !teacherDrawer.hidden;
  });
  document.getElementById("pbCloseTeacherDrawerBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    teacherDrawer.hidden = true;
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

  // Inspector Controls
  document.getElementById("pbCloseInspectorBtn")?.addEventListener("click", () => {
    audio.playUiClick();
    document.getElementById("pbInspectorDrawer").hidden = true;
    state.inspectedPostId = 0;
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
  buildThemeSelectors();
  buildComposerControls();
  buildPictureModal();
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
    // Check if student arrived via active forced session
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
