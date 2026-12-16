// Complete Class Pinboard (Padlet-Style Collaborative Wall) Controller
// Distinct Student iPad Layout vs. Teacher Command Layout, 4 Board Layouts, Mystery Reveal,
// 6s Edge-Cached Near-Live Sync + 0ms Local Updates, Safari/Shop Pet Badges,
// Writing Scaffolds, Tired-Word Alert, Word Wizard, Spotlight Projector, and 50-Coin Penalty Modal.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { parseEquippedPokemonId } from "../safari/safari-roster.js";
import { ShopSprites } from "../shop-sprites.js?v=5";
import {
  computeWordCloudStats,
  createPadletIconCanvas,
  renderNoteStylePreviewCanvas,
  renderWordCloudCanvas
} from "./padlet-icons.js?v=1";
import { createPadletImagePicker } from "./padlet-image-picker.js?v=1";
import { createPadletMinigameModal } from "./padlet-minigame.js?v=1";
import { exportPadletBoardHandout } from "./padlet-export.js?v=1";
import {
  checkPadletContent,
  KIND_LANGUAGE_WARNING,
  PENALTY_ERROR_MESSAGE
} from "./padlet-profanity.js?v=2";

const PADLET_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C"];
const PADLET_ADMIN_CLASSES = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
const GUIDED_PRAISE_CHIPS = [
  "Good sentence!",
  "Nice picture!",
  "Great idea!",
  "Well written!"
];
const PASTEL_COLORS = ["#fff9c4", "#fce7f3", "#e0f2fe", "#dcfce7", "#ede9fe", "#ffedd5"];
const NOTE_STYLE_META = [
  { id: "pastel", label: "Classic Pastel (Free)" },
  { id: "pixel_notebook", label: "Pixel Notebook" },
  { id: "rune_parchment", label: "Rune Parchment" },
  { id: "neon_arcade", label: "Neon Arcade" },
  { id: "safari_grass", label: "Safari Grass" },
  { id: "royal_scroll", label: "Royal Scroll" }
];

const TIRED_WORD_UPGRADES = {
  good: ["wonderful", "brilliant", "fantastic"],
  nice: ["cheerful", "generous", "peaceful"],
  happy: ["cheerful", "delighted", "thrilled"],
  sad: ["miserable", "exhausted"],
  big: ["enormous", "gigantic", "magnificent"],
  small: ["tiny"],
  fun: ["exciting", "fascinating", "hilarious"],
  bad: ["miserable", "furious"],
  very: ["enormous", "exhausted", "delicious", "crowded"]
};

const RICH_WORD_SUGGESTIONS = [
  "exciting",
  "delicious",
  "crowded",
  "cheerful",
  "enormous",
  "fascinating",
  "exhausted",
  "wonderful"
];

const POLL_INTERVAL_MS = 6000;

function isStaffRole(user) {
  const r = String(user?.role || "").toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeIconButton(iconName, labelText, className, onClick, iconScale = 1) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className;
  if (iconName) {
    btn.appendChild(createPadletIconCanvas(iconName, iconScale));
  }
  if (labelText) {
    const span = document.createElement("span");
    span.textContent = labelText;
    btn.appendChild(span);
  }
  if (typeof onClick === "function") {
    btn.addEventListener("click", onClick);
  }
  return btn;
}

function formatClassNumberBadge(cls, num) {
  const cleanCls = String(cls || "").trim();
  if (num !== null && num !== undefined && String(num).trim() !== "") {
    return `${cleanCls} No. ${String(num).padStart(2, "0")}`;
  }
  return cleanCls || "Class";
}

function buildHighlightedBodyFragment(text, vocabList = [], activeFilterWord = "") {
  const frag = document.createDocumentFragment();
  const raw = String(text || "");
  const words = Array.from(
    new Set(
      [...(vocabList || []), ...(activeFilterWord ? [activeFilterWord] : [])]
        .map((w) => String(w || "").trim())
        .filter((w) => w.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (words.length === 0) {
    frag.appendChild(document.createTextNode(raw));
    return frag;
  }

  const pattern = words.map((w) => `${escapeRegex(w)}(?:s|es|ed|ing|d)?`).join("|");
  const rx = new RegExp(`(\\b(?:${pattern})\\b)`, "gi");
  const parts = raw.split(rx);
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    if (i % 2 === 1) {
      const mark = document.createElement("mark");
      mark.className = "padlet-vocab-hl";
      mark.textContent = part;
      frag.appendChild(mark);
    } else {
      frag.appendChild(document.createTextNode(part));
    }
  }
  return frag;
}

function renderPerchedPetElement(petToken) {
  if (!petToken) return null;
  const wrap = document.createElement("div");
  wrap.className = "padlet-pet-perch";

  if (String(petToken).startsWith("pokemon_")) {
    const parsed = parseEquippedPokemonId(petToken);
    if (!parsed) return null;
    const img = document.createElement("img");
    img.src = parsed.urls.animUrl;
    img.alt = parsed.displayName;
    img.title = parsed.displayName;
    img.addEventListener("error", () => {
      if (img.src !== parsed.urls.staticUrl) {
        img.src = parsed.urls.staticUrl;
      } else {
        wrap.remove();
      }
    });
    wrap.appendChild(img);
    return wrap;
  }

  if (ShopSprites && typeof ShopSprites.getDataUrl === "function") {
    const dataUrl = ShopSprites.getDataUrl(petToken);
    if (dataUrl) {
      const img = document.createElement("img");
      img.src = dataUrl;
      img.alt = "Companion pet";
      wrap.appendChild(img);
      return wrap;
    }
  }
  return null;
}

export function createPadletController({
  container,
  getUser,
  getOwnedIds,
  onPointsChanged,
  onBackToHub,
  onNotify
}) {
  let mounted = false;
  let pollTimer = null;
  let activeModalCleanup = null;

  const ui = {
    viewMode: "board", // "board" | "hof"
    selectedClass: "4A",
    statusFilter: "open", // "open" | "locked" | "saved" | "all"
    boards: [],
    activeBoardId: null,
    boardData: null, // response from GET /api/padlet/board
    hofPosts: [],
    drawerOpen: true,
    drawerTab: "queue", // "queue" | "wordcloud"
    checklistOpen: false,
    studentWordCloudOpen: false,
    activeVocabHighlight: "",
    openCommentPostIds: new Set(),
    knownPostIds: new Set(),
    newlyArrivedIds: new Set(),
    triggerFlipReveal: false
  };

  const imagePicker = createPadletImagePicker({
    onSelect: (picked) => {
      if (typeof ui._onImagePicked === "function") {
        ui._onImagePicked(picked);
      }
    }
  });

  const minigameModal = createPadletMinigameModal({
    onPointsChanged,
    onClaimed: () => {
      if (ui.boardData) ui.boardData.minigameClaimed = true;
    },
    onNotify
  });

  function notify(msg) {
    if (typeof onNotify === "function" && msg) onNotify(msg);
  }

  function closeActiveModal() {
    if (typeof activeModalCleanup === "function") {
      activeModalCleanup();
      activeModalCleanup = null;
    }
  }

  function showPenaltyPopupModal(updatedPoints) {
    if (typeof updatedPoints === "number" && typeof onPointsChanged === "function") {
      onPointsChanged(updatedPoints);
    }

    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    backdrop.setAttribute("role", "alertdialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Language & Emoji Rule Penalty");

    const card = document.createElement("div");
    card.className = "padlet-modal-card padlet-penalty-card";

    card.appendChild(createPadletIconCanvas("warning_shield", 4));

    const msg = document.createElement("div");
    msg.className = "padlet-penalty-message";
    msg.textContent = PENALTY_ERROR_MESSAGE;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "padlet-btn padlet-btn-red";
    btn.style.minWidth = "180px";
    btn.style.minHeight = "46px";
    btn.textContent = "I Understand";
    btn.addEventListener("click", () => {
      backdrop.remove();
    });

    card.append(msg, btn);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    btn.focus();
  }

  function showImageZoomLightbox(imageUrl, captionText = "") {
    if (!imageUrl) return;
    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    const card = document.createElement("div");
    card.className = "padlet-modal-card";
    card.style.maxWidth = "780px";
    card.style.alignItems = "center";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";
    head.style.width = "100%";
    const t = document.createElement("h3");
    t.className = "padlet-modal-title";
    t.textContent = captionText || "Note Picture";
    const closeBtn = makeIconButton(null, "Close", "padlet-btn padlet-btn-ghost", () => backdrop.remove());
    head.append(t, closeBtn);

    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = captionText || "Note illustration";
    img.referrerPolicy = "no-referrer";
    img.style.maxWidth = "100%";
    img.style.maxHeight = "72vh";
    img.style.borderRadius = "10px";

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    card.append(head, img);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  /* ------------------------------------------------------------------------
     Polling & Visibility Lifecycle
     ------------------------------------------------------------------------ */
  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    if (!mounted || document.hidden) return;
    pollTimer = setInterval(() => {
      if (!mounted || document.hidden) return;
      if (ui.viewMode === "board" && ui.activeBoardId) {
        void fetchActiveBoard({ isPoll: true });
      }
    }, POLL_INTERVAL_MS);
  }

  function handleVisibilityChange() {
    if (!mounted) return;
    if (document.hidden) {
      stopPolling();
    } else {
      if (ui.viewMode === "board" && ui.activeBoardId) {
        void fetchActiveBoard({ isPoll: true });
      }
      startPolling();
    }
  }

  /* ------------------------------------------------------------------------
     API Data Fetching & Diffing (Scroll-Preserving)
     ------------------------------------------------------------------------ */
  async function loadBoardsList({ preserveSelection = true } = {}) {
    const user = getUser();
    if (!user) return;
    const staff = isStaffRole(user);
    const params = new URLSearchParams();
    if (staff) {
      params.set("class", ui.selectedClass);
      params.set("status", ui.statusFilter);
    }

    try {
      const res = await fetch(`/api/padlet/boards?${params.toString()}`, {
        credentials: "same-origin"
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.error) notify(data.error);
        return;
      }

      ui.boards = data.boards || [];
      const stillExists = preserveSelection && ui.boards.some((b) => b.id === ui.activeBoardId);
      if (!stillExists) {
        ui.activeBoardId = ui.boards[0]?.id || null;
        ui.knownPostIds.clear();
        ui.newlyArrivedIds.clear();
      }

      if (ui.activeBoardId) {
        await fetchActiveBoard({ isPoll: false });
      } else {
        ui.boardData = null;
        render();
      }
    } catch {
      render();
    }
  }

  async function fetchActiveBoard({ isPoll = false, forceSync = false } = {}) {
    if (!ui.activeBoardId) return;
    const requestedId = ui.activeBoardId;
    const params = new URLSearchParams({ boardId: String(requestedId) });
    if (isPoll) params.set("poll", "1");
    if (forceSync) params.set("sync", "1");

    try {
      const res = await fetch(`/api/padlet/board?${params.toString()}`, {
        credentials: "same-origin"
      });
      const data = await res.json().catch(() => null);
      if (!mounted || requestedId !== ui.activeBoardId) return;
      if (!res.ok || !data?.ok) {
        if (!isPoll && data?.error) notify(data.error);
        return;
      }

      const prevMystery = ui.boardData?.board?.mystery_reveal;
      if (prevMystery === 1 && data.board?.mystery_reveal === 0) {
        ui.triggerFlipReveal = true;
      }

      // Preserve minigameClaimed across lightweight polls
      if (isPoll && ui.boardData?.minigameClaimed) {
        data.minigameClaimed = true;
      }

      const freshIds = new Set();
      const isInitialForBoard = ui.knownPostIds.size === 0;
      for (const p of data.posts || []) {
        if (!isInitialForBoard && !ui.knownPostIds.has(p.id)) {
          freshIds.add(p.id);
        }
        ui.knownPostIds.add(p.id);
      }
      ui.newlyArrivedIds = freshIds;
      ui.boardData = data;

      render({ preserveScroll: true });
      ui.newlyArrivedIds = new Set();
      ui.triggerFlipReveal = false;
    } catch {
      // Ignore transient poll errors
    }
  }

  async function loadHallOfFame() {
    try {
      const res = await fetch("/api/padlet/hall-of-fame", { credentials: "same-origin" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        ui.hofPosts = data.posts || [];
      }
    } catch {
      ui.hofPosts = [];
    }
    render();
  }

  /* ------------------------------------------------------------------------
     0ms Optimistic Mutations + Server Reconciliation
     ------------------------------------------------------------------------ */
  async function handleToggleLike(post) {
    const wasLiked = Boolean(post.likedByMe);
    const prevCount = Number(post.likes_count || 0);

    // 0ms immediate local update
    post.likedByMe = !wasLiked;
    post.likes_count = Math.max(0, prevCount + (wasLiked ? -1 : 1));
    render({ preserveScroll: true });

    try {
      const res = await fetch("/api/padlet/like", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        post.likedByMe = data.liked;
        post.likes_count = data.likesCount;
        render({ preserveScroll: true });
      } else {
        post.likedByMe = wasLiked;
        post.likes_count = prevCount;
        render({ preserveScroll: true });
        if (data?.error) notify(data.error);
      }
    } catch {
      post.likedByMe = wasLiked;
      post.likes_count = prevCount;
      render({ preserveScroll: true });
    }
  }

  async function submitCommentOnPost(post, rawText, submitBtn = null) {
    const bodyText = String(rawText || "").trim();
    if (!bodyText) return false;
    if (submitBtn) submitBtn.disabled = true;

    const user = getUser();
    const localSafety = checkPadletContent(bodyText, { checkEmoji: true });
    let tempComment = null;

    // Only apply 0ms optimistic insert when local trilingual+emoji check passes
    if (localSafety.ok) {
      const board = ui.boardData?.board;
      const isPraise = GUIDED_PRAISE_CHIPS.includes(bodyText);
      const status =
        isStaffRole(user) || isPraise || Number(board?.require_comment_approval) === 0 ? "approved" : "pending";
      tempComment = {
        id: -Date.now(),
        post_id: post.id,
        author_display_name: user?.display_name || "Me",
        author_class_number: user?.class_number ?? null,
        body_text: bodyText,
        status,
        isOwn: true,
        created_ms: Date.now()
      };
      if (!Array.isArray(post.comments)) post.comments = [];
      post.comments.push(tempComment);
      ui.openCommentPostIds.add(post.id);
      render({ preserveScroll: true });
    }

    try {
      const res = await fetch("/api/padlet/comment", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, bodyText })
      });
      const data = await res.json().catch(() => null);

      if (data?.penalized) {
        if (tempComment) {
          post.comments = (post.comments || []).filter((c) => c !== tempComment);
          render({ preserveScroll: true });
        }
        showPenaltyPopupModal(data.points);
        return false;
      }

      if (!res.ok || !data?.ok) {
        if (tempComment) {
          post.comments = (post.comments || []).filter((c) => c !== tempComment);
          render({ preserveScroll: true });
        }
        notify(data?.error || "Could not post comment.");
        return false;
      }

      if (tempComment && data.comment) {
        Object.assign(tempComment, data.comment);
        render({ preserveScroll: true });
      }
      return true;
    } catch {
      if (tempComment) {
        post.comments = (post.comments || []).filter((c) => c !== tempComment);
        render({ preserveScroll: true });
      }
      return false;
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function runTeacherBoardPatch(patchBody) {
    const board = ui.boardData?.board;
    if (!board) return;

    // 0ms optimistic local updates for common 1-tap teacher actions
    if (patchBody.status) board.status = patchBody.status;
    if (patchBody.revealAll) {
      board.mystery_reveal = 0;
      ui.triggerFlipReveal = true;
    }
    if (patchBody.addComicRow) {
      board.comic_rows = (board.comic_rows || 1) + 1;
    }
    if (Array.isArray(patchBody.columns)) {
      board.columns = patchBody.columns;
    }
    render({ preserveScroll: true });

    try {
      const res = await fetch(`/api/padlet/boards/${board.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        if (data.board) {
          ui.boardData.board = {
            ...data.board,
            comic_rows: Math.max(data.board.comic_rows || 1, board.comic_rows || 1)
          };
        }
        await fetchActiveBoard({ isPoll: false });
      } else if (data?.error) {
        notify(data.error);
        await fetchActiveBoard({ isPoll: false });
      }
    } catch {
      notify("Network error updating board.");
    }
  }

  async function runTeacherModerate(payload) {
    const bd = ui.boardData;
    // 0ms immediate local UI updates
    if (bd) {
      if (payload.action === "approve" || payload.action === "approve_golden") {
        const idx = (bd.pendingPosts || []).findIndex((p) => p.id === payload.postId);
        if (idx >= 0) {
          const [item] = bd.pendingPosts.splice(idx, 1);
          item.status = "approved";
          if (payload.action === "approve_golden") item.is_golden_pin = 1;
          bd.posts = [item, ...(bd.posts || []).filter((p) => p.id !== item.id)];
          bd.queueCount = Math.max(0, (bd.queueCount || 1) - 1);
        }
      } else if (payload.action === "reject" || payload.action === "delete_post") {
        bd.pendingPosts = (bd.pendingPosts || []).filter((p) => p.id !== payload.postId);
        bd.posts = (bd.posts || []).filter((p) => p.id !== payload.postId);
        ui.hofPosts = (ui.hofPosts || []).filter((p) => p.id !== payload.postId);
        bd.queueCount = (bd.pendingPosts?.length || 0) + (bd.pendingComments?.length || 0);
      } else if (payload.action === "approve_all") {
        const moved = (bd.pendingPosts || []).map((p) => ({ ...p, status: "approved" }));
        bd.pendingPosts = [];
        bd.pendingComments = [];
        bd.queueCount = 0;
        bd.posts = [...moved, ...(bd.posts || [])];
      } else if (payload.action === "golden_pin") {
        const target = (bd.posts || []).find((p) => p.id === payload.postId);
        if (target) target.is_golden_pin = target.is_golden_pin ? 0 : 1;
      } else if (payload.action === "hall_of_fame") {
        const target = (bd.posts || []).find((p) => p.id === payload.postId);
        if (target) target.is_hall_of_fame = target.is_hall_of_fame ? 0 : 1;
      } else if (payload.action === "approve_comment" || payload.action === "reject_comment") {
        bd.pendingComments = (bd.pendingComments || []).filter((c) => c.id !== payload.commentId);
        bd.queueCount = (bd.pendingPosts?.length || 0) + (bd.pendingComments?.length || 0);
      }
      render({ preserveScroll: true });
    }

    try {
      const res = await fetch("/api/padlet/moderate", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        if (data.coinsAwarded > 0) {
          notify(`Awarded +${data.coinsAwarded} Coins & +${data.bondsAwarded || 0} DEFEND! Bonds!`);
        }
        if (ui.viewMode === "board") {
          await fetchActiveBoard({ isPoll: false });
        } else {
          await loadHallOfFame();
        }
      } else if (data?.error) {
        notify(data.error);
      }
    } catch {
      notify("Moderation request failed.");
    }
  }

  /* ------------------------------------------------------------------------
     Modals: Note Composer, Spotlight Projector, Word Cloud, New Board, Templates
     ------------------------------------------------------------------------ */
  function openSpotlightModal(startPostId) {
    const approved = (ui.boardData?.posts || []).filter((p) => p.status === "approved" && !p.sealed);
    if (approved.length === 0) return;
    let index = Math.max(
      0,
      approved.findIndex((p) => p.id === startPostId)
    );

    closeActiveModal();
    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";

    const card = document.createElement("div");
    card.className = "padlet-modal-card padlet-spotlight-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";
    const leftTitle = document.createElement("div");
    leftTitle.className = "padlet-row-inline";
    leftTitle.appendChild(createPadletIconCanvas("spotlight_beam", 2));
    const titleEl = document.createElement("h3");
    titleEl.className = "padlet-modal-title";
    leftTitle.appendChild(titleEl);

    const navBtns = document.createElement("div");
    navBtns.className = "padlet-row-inline";
    const prevBtn = makeIconButton("arrow_left", "Prev", "padlet-btn padlet-btn-ghost", () => {
      index = (index - 1 + approved.length) % approved.length;
      paintSlide();
    });
    const nextBtn = makeIconButton("arrow_right", "Next", "padlet-btn padlet-btn-ghost", () => {
      index = (index + 1) % approved.length;
      paintSlide();
    });
    const closeBtn = makeIconButton(null, "Close", "padlet-btn padlet-btn-red", () => closeActiveModal());
    navBtns.append(prevBtn, nextBtn, closeBtn);
    head.append(leftTitle, navBtns);

    const stageWrap = document.createElement("div");

    function paintSlide() {
      const p = approved[index];
      titleEl.textContent = `Class Spotlight (${index + 1} / ${approved.length}) — ${formatClassNumberBadge(
        p.author_class,
        p.author_class_number
      )} ${p.author_display_name || ""}`;
      stageWrap.innerHTML = "";

      const note = renderStickyNoteCard(p, { isSpotlight: true, isStaff: isStaffRole(getUser()) });
      note.classList.add("padlet-spotlight-stage");
      stageWrap.appendChild(note);
    }

    function onKey(e) {
      if (e.key === "ArrowLeft") {
        index = (index - 1 + approved.length) % approved.length;
        paintSlide();
      } else if (e.key === "ArrowRight") {
        index = (index + 1) % approved.length;
        paintSlide();
      } else if (e.key === "Escape") {
        closeActiveModal();
      }
    }

    window.addEventListener("keydown", onKey);
    activeModalCleanup = () => {
      window.removeEventListener("keydown", onKey);
      backdrop.remove();
    };

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeActiveModal();
    });

    paintSlide();
    card.append(head, stageWrap);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function openComposerModal({ presetColumn = 0, presetComicRow = 0, presetVocabWord = "" } = {}) {
    const board = ui.boardData?.board;
    const user = getUser();
    if (!board || !user) return;

    closeActiveModal();
    const ownedIds = getOwnedIds ? getOwnedIds() : [];
    let selectedStyle = user.equipped_note_style || "pastel";
    if (selectedStyle !== "pastel" && !ownedIds.includes(selectedStyle)) {
      selectedStyle = "pastel";
    }
    let selectedColor = PASTEL_COLORS[0];
    let selectedImage = null;
    let columnIndex = presetColumn;
    let comicRow = presetComicRow;

    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";

    const card = document.createElement("div");
    card.className = "padlet-modal-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";
    const titleWrap = document.createElement("div");
    titleWrap.className = "padlet-row-inline";
    titleWrap.appendChild(createPadletIconCanvas("plus_note", 2));
    const h3 = document.createElement("h3");
    h3.className = "padlet-modal-title";
    h3.textContent =
      board.layout_type === "comic_4"
        ? `Write Comic Strip #${comicRow + 1} — Panel ${columnIndex + 1} (${board.columns[columnIndex] || ""})`
        : `Write a Sticky Note — ${board.title}`;
    titleWrap.appendChild(h3);
    const closeBtn = makeIconButton(null, "Cancel", "padlet-btn padlet-btn-ghost", () => closeActiveModal());
    head.append(titleWrap, closeBtn);

    if (board.prompt_text) {
      const promptBox = document.createElement("div");
      promptBox.style.cssText =
        "background:rgba(2,132,199,0.16); border-left:4px solid #38bdf8; padding:9px 12px; border-radius:8px; font-weight:800; color:#e0f2fe;";
      promptBox.textContent = board.prompt_text;
      card.appendChild(head);
      card.appendChild(promptBox);
    } else {
      card.appendChild(head);
    }

    // Column selector for split_2 or columns
    if (board.layout_type === "split_2" || board.layout_type === "columns") {
      const laneField = document.createElement("div");
      laneField.className = "padlet-field";
      const lbl = document.createElement("label");
      lbl.textContent = "Choose Column:";
      const sel = document.createElement("select");
      sel.className = "padlet-select";
      (board.columns || []).forEach((colName, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = colName;
        if (idx === columnIndex) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => {
        columnIndex = Number(sel.value) || 0;
      });
      laneField.append(lbl, sel);
      card.appendChild(laneField);
    }

    // Sentence Starter Chips
    if (Array.isArray(board.starters) && board.starters.length > 0) {
      const stWrap = document.createElement("div");
      stWrap.className = "padlet-field";
      const lbl = document.createElement("label");
      lbl.textContent = "Tap a Sentence Starter:";
      const row = document.createElement("div");
      row.className = "padlet-chip-row";
      for (const starter of board.starters) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "padlet-chip padlet-chip-starter";
        chip.textContent = starter;
        chip.addEventListener("click", () => {
          const cur = textarea.value;
          textarea.value = cur ? `${cur.trimEnd()} ${starter} ` : `${starter} `;
          textarea.focus();
          refreshLiveScaffolds();
        });
        row.appendChild(chip);
      }
      stWrap.append(lbl, row);
      card.appendChild(stWrap);
    }

    // Target Vocabulary Chips (+5 Vocab Star tracker)
    const vocabChipEls = [];
    if (Array.isArray(board.vocab) && board.vocab.length > 0) {
      const vWrap = document.createElement("div");
      vWrap.className = "padlet-field";
      const lbl = document.createElement("label");
      lbl.textContent = "Target Vocabulary (Use 1+ word for Vocab Star +5 Coins & Bonds):";
      const row = document.createElement("div");
      row.className = "padlet-chip-row";
      for (const word of board.vocab) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "padlet-chip";
        chip.textContent = word;
        chip.addEventListener("click", () => {
          const cur = textarea.value;
          textarea.value = cur && !cur.endsWith(" ") ? `${cur} ${word}` : `${cur}${word}`;
          textarea.focus();
          refreshLiveScaffolds();
        });
        vocabChipEls.push({ word, el: chip });
        row.appendChild(chip);
      }
      vWrap.append(lbl, row);
      card.appendChild(vWrap);
    }

    const textarea = document.createElement("textarea");
    textarea.className = "padlet-textarea";
    textarea.maxLength = 600;
    textarea.placeholder = "Write your English sentences here (no emojis, kind words only)...";
    if (presetVocabWord) {
      textarea.value = `${presetVocabWord} `;
    }

    // Live Kind-Language Warning Banner
    const kindWarning = document.createElement("div");
    kindWarning.className = "padlet-kind-warning hidden";
    kindWarning.appendChild(createPadletIconCanvas("warning_shield", 1));
    const kindWarnText = document.createElement("span");
    kindWarnText.textContent = KIND_LANGUAGE_WARNING;
    kindWarning.appendChild(kindWarnText);

    // Live Tired-Word Alert & Word Wizard Upgrade Chips
    const tiredBox = document.createElement("div");
    tiredBox.className = "padlet-tired-alert hidden";

    // Live Earned Stamp Preview Row
    const liveBadgeRow = document.createElement("div");
    liveBadgeRow.className = "padlet-row-inline";

    function refreshLiveScaffolds() {
      const text = textarea.value;
      const safety = checkPadletContent(text, { checkEmoji: true });
      kindWarning.classList.toggle("hidden", safety.ok);

      let vocabHits = 0;
      for (const item of vocabChipEls) {
        const rx = new RegExp(`\\b${escapeRegex(item.word)}(?:s|es|ed|ing|d)?\\b`, "i");
        const matched = rx.test(text);
        item.el.classList.toggle("is-matched", matched);
        if (matched) vocabHits += 1;
      }

      const lowerTokens = text.toLowerCase().match(/\b[a-z]{2,}\b/g) || [];
      const tokenSet = new Set(lowerTokens);
      const foundTired = Object.keys(TIRED_WORD_UPGRADES).filter((tw) => tokenSet.has(tw));
      const hasWizard = RICH_WORD_SUGGESTIONS.some((rw) =>
        new RegExp(`\\b${escapeRegex(rw)}(?:ly|s|ed)?\\b`, "i").test(text)
      );

      liveBadgeRow.innerHTML = "";
      if (vocabHits > 0) {
        const pill = document.createElement("span");
        pill.className = "padlet-stamp-pill padlet-stamp-vocab";
        pill.appendChild(createPadletIconCanvas("vocab_star", 1));
        const sp = document.createElement("span");
        sp.textContent = "Vocab Star Ready (+5 Coins/Bonds)";
        pill.appendChild(sp);
        liveBadgeRow.appendChild(pill);
      }
      if (hasWizard) {
        const pill = document.createElement("span");
        pill.className = "padlet-stamp-pill padlet-stamp-wizard";
        pill.appendChild(createPadletIconCanvas("word_wizard", 1));
        const sp = document.createElement("span");
        sp.textContent = "Word Wizard Ready (+5 Coins/Bonds)";
        pill.appendChild(sp);
        liveBadgeRow.appendChild(pill);
      }

      if (foundTired.length > 0) {
        tiredBox.classList.remove("hidden");
        tiredBox.innerHTML = "";
        const msg = document.createElement("div");
        msg.textContent = `Tired-Word Alert (${foundTired.join(", ")}): Upgrade to a Word Wizard word for +5 bonus Coins & Bonds!`;
        const sugRow = document.createElement("div");
        sugRow.className = "padlet-chip-row";
        const suggestions = Array.from(
          new Set(foundTired.flatMap((tw) => TIRED_WORD_UPGRADES[tw] || RICH_WORD_SUGGESTIONS))
        ).slice(0, 6);

        for (const rich of suggestions) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "padlet-chip padlet-chip-wizard";
          btn.textContent = `Use "${rich}"`;
          btn.addEventListener("click", () => {
            const firstTired = foundTired[0];
            const rx = new RegExp(`\\b${escapeRegex(firstTired)}\\b`, "i");
            if (rx.test(textarea.value)) {
              textarea.value = textarea.value.replace(rx, rich);
            } else {
              textarea.value = `${textarea.value.trimEnd()} ${rich}`;
            }
            refreshLiveScaffolds();
          });
          sugRow.appendChild(btn);
        }
        tiredBox.append(msg, sugRow);
      } else {
        tiredBox.classList.add("hidden");
      }
    }

    textarea.addEventListener("input", refreshLiveScaffolds);

    // Kid-Safe Picture Attachment Row
    const imgSection = document.createElement("div");
    imgSection.className = "padlet-row-inline";
    const pickImgBtn = makeIconButton("image_frame", "Add Picture", "padlet-btn padlet-btn-ghost", () => {
      ui._onImagePicked = (picked) => {
        selectedImage = picked;
        paintImgPreview();
      };
      imagePicker.open("");
    });
    const imgPreviewBox = document.createElement("div");
    imgPreviewBox.className = "padlet-row-inline";

    function paintImgPreview() {
      imgPreviewBox.innerHTML = "";
      if (!selectedImage) return;
      const thumb = document.createElement("img");
      thumb.src = selectedImage.thumbUrl || selectedImage.imageUrl;
      thumb.alt = selectedImage.title || "Selected picture";
      thumb.referrerPolicy = "no-referrer";
      thumb.style.cssText = "height:44px; width:64px; object-fit:cover; border-radius:7px; border:1.5px solid #38bdf8;";
      const rmBtn = makeIconButton("cross_reject", "Remove", "padlet-btn padlet-btn-ghost padlet-btn-mini", () => {
        selectedImage = null;
        paintImgPreview();
      });
      imgPreviewBox.append(thumb, rmBtn);
    }
    imgSection.append(pickImgBtn, imgPreviewBox);

    // Sticky-Note Skin & Pastel Color Selector
    const styleSection = document.createElement("div");
    styleSection.className = "padlet-field";
    const styleLbl = document.createElement("label");
    styleLbl.textContent = "Note Style & Pastel Colour (Unlock special skins in Mega Shop!):";
    const skinRow = document.createElement("div");
    skinRow.className = "padlet-chip-row";

    for (const sm of NOTE_STYLE_META) {
      const unlocked = sm.id === "pastel" || ownedIds.includes(sm.id);
      if (!unlocked) continue;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `padlet-chip${selectedStyle === sm.id ? " is-matched" : ""}`;
      chip.textContent = sm.label;
      chip.addEventListener("click", () => {
        selectedStyle = sm.id;
        Array.from(skinRow.children).forEach((c) => c.classList.remove("is-matched"));
        chip.classList.add("is-matched");
        swatchRow.classList.toggle("hidden", selectedStyle !== "pastel");
      });
      skinRow.appendChild(chip);
    }

    const swatchRow = document.createElement("div");
    swatchRow.className = `padlet-swatch-row${selectedStyle !== "pastel" ? " hidden" : ""}`;
    PASTEL_COLORS.forEach((hex) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = `padlet-color-swatch${selectedColor === hex ? " active" : ""}`;
      sw.style.background = hex;
      sw.setAttribute("aria-label", `Note color ${hex}`);
      sw.addEventListener("click", () => {
        selectedColor = hex;
        Array.from(swatchRow.children).forEach((c) => c.classList.remove("active"));
        sw.classList.add("active");
      });
      swatchRow.appendChild(sw);
    });
    styleSection.append(styleLbl, skinRow, swatchRow);

    // Submit Row (disables while request is in flight to prevent double-tap duplicate fines)
    const footer = document.createElement("div");
    footer.className = "padlet-row-inline";
    footer.style.justifyContent = "flex-end";

    const submitBtn = makeIconButton("check_ok", "Pin My Note to the Wall", "padlet-btn padlet-btn-green", async () => {
      const bodyText = textarea.value.trim();
      if (!bodyText) {
        notify("Please write your sentence first!");
        return;
      }

      submitBtn.disabled = true;
      const localSafety = checkPadletContent(bodyText, { checkEmoji: true });
      let optimisticPost = null;

      // 0ms immediate local UI insertion ONLY when content is clean
      if (localSafety.ok && ui.boardData) {
        optimisticPost = {
          id: -Date.now(),
          board_id: board.id,
          comic_row: comicRow,
          column_index: columnIndex,
          author_display_name: user.display_name || user.login_id,
          author_class: user.class || board.class_name,
          author_class_number: user.class_number ?? null,
          author_pet: user.equipped_pet || "",
          author_note_style: selectedStyle,
          card_color: selectedColor,
          body_text: bodyText,
          image_url: selectedImage?.imageUrl || "",
          image_thumb_url: selectedImage?.thumbUrl || "",
          is_golden_pin: 0,
          is_hall_of_fame: 0,
          vocab_matched: 0,
          word_wizard: 0,
          status: !board.require_post_approval || isStaffRole(user) ? "approved" : "pending",
          likes_count: 0,
          likedByMe: false,
          isOwn: true,
          sealed: false,
          created_ms: Date.now(),
          comments: []
        };
        ui.boardData.posts = [optimisticPost, ...(ui.boardData.posts || [])];
        ui.boardData.myPostCount = (ui.boardData.myPostCount || 0) + 1;
        closeActiveModal();
        render({ preserveScroll: true });
      }

      try {
        const res = await fetch("/api/padlet/post", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            boardId: board.id,
            bodyText,
            cardColor: selectedColor,
            noteStyle: selectedStyle,
            columnIndex,
            comicRow,
            imageUrl: selectedImage?.imageUrl || "",
            imageThumbUrl: selectedImage?.thumbUrl || ""
          })
        });
        const data = await res.json().catch(() => null);

        if (data?.penalized) {
          closeActiveModal();
          showPenaltyPopupModal(data.points);
          return;
        }

        if (!res.ok || !data?.ok) {
          if (optimisticPost && ui.boardData) {
            ui.boardData.posts = (ui.boardData.posts || []).filter((p) => p !== optimisticPost);
            ui.boardData.myPostCount = Math.max(0, (ui.boardData.myPostCount || 1) - 1);
            render({ preserveScroll: true });
          }
          notify(data?.error || "Could not post note.");
          submitBtn.disabled = false;
          return;
        }

        if (typeof data.points === "number" && typeof onPointsChanged === "function") {
          onPointsChanged(data.points);
        }
        if (data.coinsAwarded > 0) {
          notify(`Note posted! +${data.coinsAwarded} Coins & +${data.bondsAwarded || 0} DEFEND! Bonds!`);
        } else if (data.post?.status === "pending") {
          notify("Note submitted! Waiting for teacher approval.");
        }

        if (data.post?.id) ui.knownPostIds.add(data.post.id);
        closeActiveModal();
        await fetchActiveBoard({ isPoll: false });
      } catch {
        if (optimisticPost && ui.boardData) {
          ui.boardData.posts = (ui.boardData.posts || []).filter((p) => p !== optimisticPost);
          render({ preserveScroll: true });
        }
        submitBtn.disabled = false;
        notify("Network error while posting note.");
      }
    });

    footer.appendChild(submitBtn);
    card.append(textarea, kindWarning, liveBadgeRow, tiredBox, imgSection, styleSection, footer);

    activeModalCleanup = () => backdrop.remove();
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeActiveModal();
    });

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    refreshLiveScaffolds();
    textarea.focus();
  }

  function openBoardFormModal(existingBoard = null) {
    closeActiveModal();
    const isEdit = Boolean(existingBoard);

    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    const card = document.createElement("div");
    card.className = "padlet-modal-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";
    const h3 = document.createElement("h3");
    h3.className = "padlet-modal-title";
    h3.textContent = isEdit ? `Edit Board Settings — ${existingBoard.title}` : "Create New Class Pinboard";
    const closeBtn = makeIconButton(null, "Close", "padlet-btn padlet-btn-ghost", () => closeActiveModal());
    head.append(h3, closeBtn);

    const form = document.createElement("form");
    form.style.cssText = "display:flex; flex-direction:column; gap:10px;";

    const mkField = (labelTxt, inputEl) => {
      const f = document.createElement("div");
      f.className = "padlet-field";
      const l = document.createElement("label");
      l.textContent = labelTxt;
      f.append(l, inputEl);
      return f;
    };

    const titleInput = document.createElement("input");
    titleInput.className = "padlet-input";
    titleInput.required = true;
    titleInput.maxLength = 90;
    titleInput.placeholder = "e.g. Unit 5: My Weekend Adventure";
    titleInput.value = existingBoard?.title || "";

    const promptInput = document.createElement("input");
    promptInput.className = "padlet-input";
    promptInput.maxLength = 280;
    promptInput.placeholder = "e.g. Write 2 past-tense sentences about where you went and how you felt!";
    promptInput.value = existingBoard?.prompt_text || "";

    const classSel = document.createElement("select");
    classSel.className = "padlet-select";
    classSel.style.maxWidth = "100%";
    for (const c of PADLET_ADMIN_CLASSES) {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c === "4D" ? "Class 4D [HIDDEN]" : `Class ${c}`;
      if ((existingBoard?.class_name || ui.selectedClass) === c) opt.selected = true;
      classSel.appendChild(opt);
    }
    if (!isEdit) {
      const allOpt = document.createElement("option");
      allOpt.value = "ALL";
      allOpt.textContent = "Launch Across ALL 7 Classes (3A - 4C)";
      classSel.appendChild(allOpt);
    }

    const layoutSel = document.createElement("select");
    layoutSel.className = "padlet-select";
    layoutSel.style.maxWidth = "100%";
    [
      ["wall", "1. Masonry Sticky-Note Wall"],
      ["split_2", "2. Two-Column Comparison Split"],
      ["columns", "3. Topic Bucket Columns (3-4 Lanes)"],
      ["comic_4", "4. Four-Panel Comic Strip Relay"]
    ].forEach(([val, txt]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = txt;
      if ((existingBoard?.layout_type || "wall") === val) opt.selected = true;
      layoutSel.appendChild(opt);
    });

    const themeSel = document.createElement("select");
    themeSel.className = "padlet-select";
    themeSel.style.maxWidth = "100%";
    [
      ["corkboard", "Classroom Corkboard"],
      ["chalkboard", "Green Chalkboard"],
      ["ocean", "Harbour Ocean"],
      ["arcade", "Neon Arcade Grid"]
    ].forEach(([val, txt]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = txt;
      if ((existingBoard?.theme_id || "corkboard") === val) opt.selected = true;
      themeSel.appendChild(opt);
    });

    const colsInput = document.createElement("input");
    colsInput.className = "padlet-input";
    colsInput.placeholder = "Comma-separated column headers (e.g. 50 Years Ago, Today)";
    colsInput.value = existingBoard?.columns?.join(", ") || "";

    layoutSel.addEventListener("change", () => {
      if (layoutSel.value === "split_2" && !colsInput.value.trim()) {
        colsInput.value = "50 Years Ago, Today";
      } else if (layoutSel.value === "columns" && !colsInput.value.trim()) {
        colsInput.value = "What, Where, When, Why";
      } else if (layoutSel.value === "comic_4") {
        colsInput.value = "Beginning, Next, Problem, Ending";
      }
    });

    const vocabInput = document.createElement("input");
    vocabInput.className = "padlet-input";
    vocabInput.placeholder = "Comma-separated target vocabulary (e.g. delicious, crowded, visited)";
    vocabInput.value = existingBoard?.vocab?.join(", ") || "";

    const startersInput = document.createElement("input");
    startersInput.className = "padlet-input";
    startersInput.placeholder = "Comma-separated starters (e.g. Last weekend I went to..., I felt...)";
    startersInput.value = existingBoard?.starters?.join(", ") || "";

    const maxPostsInput = document.createElement("input");
    maxPostsInput.type = "number";
    maxPostsInput.min = "0";
    maxPostsInput.max = "20";
    maxPostsInput.className = "padlet-input";
    maxPostsInput.value = String(existingBoard?.max_posts_per_student ?? 1);

    const rewardInput = document.createElement("input");
    rewardInput.type = "number";
    rewardInput.min = "0";
    rewardInput.max = "50";
    rewardInput.className = "padlet-input";
    rewardInput.value = String(existingBoard?.reward_coins ?? 10);

    const mkToggle = (txt, checked) => {
      const lbl = document.createElement("label");
      lbl.className = "padlet-row-inline";
      lbl.style.cssText = "font-size:13.5px; font-weight:800; cursor:pointer;";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      const sp = document.createElement("span");
      sp.textContent = txt;
      lbl.append(cb, sp);
      return { lbl, cb };
    };

    const mysteryTgl = mkToggle("Mystery Reveal Mode (Seal classmates' notes as envelopes until Reveal All)", Boolean(existingBoard?.mystery_reveal));
    const approvalTgl = mkToggle("Require Teacher Approval before posts appear to classmates", existingBoard ? Boolean(existingBoard.require_post_approval) : true);
    const likesTgl = mkToggle("Allow Classmate Likes", existingBoard ? Boolean(existingBoard.allow_likes) : true);
    const commentsTgl = mkToggle("Allow Guided Praise & Comments", existingBoard ? Boolean(existingBoard.allow_comments) : true);
    const commentAppTgl = mkToggle("Require Teacher Approval on typed comments", existingBoard ? Boolean(existingBoard.require_comment_approval) : true);

    const rowGrid1 = document.createElement("div");
    rowGrid1.className = "padlet-form-grid";
    if (!isEdit) rowGrid1.appendChild(mkField("Target Class", classSel));
    rowGrid1.appendChild(mkField("Board Layout", layoutSel));
    rowGrid1.appendChild(mkField("Visual Theme", themeSel));

    const rowGrid2 = document.createElement("div");
    rowGrid2.className = "padlet-form-grid";
    rowGrid2.append(
      mkField("Max Notes per Student (0 = unlimited)", maxPostsInput),
      mkField("Base Approval Reward (Coins & Bonds)", rewardInput)
    );

    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.className = "padlet-btn padlet-btn-green";
    saveBtn.textContent = isEdit ? "Save Board Settings" : "Launch Pinboard";

    form.append(
      mkField("Board Title", titleInput),
      mkField("Writing Prompt", promptInput),
      rowGrid1,
      mkField("Column / Panel Headers (comma-separated)", colsInput),
      mkField("Target Vocabulary Chips (comma-separated)", vocabInput),
      mkField("Sentence Starter Chips (comma-separated)", startersInput),
      rowGrid2,
      mysteryTgl.lbl,
      approvalTgl.lbl,
      likesTgl.lbl,
      commentsTgl.lbl,
      commentAppTgl.lbl,
      saveBtn
    );

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      saveBtn.disabled = true;
      const payload = {
        title: titleInput.value.trim(),
        promptText: promptInput.value.trim(),
        className: classSel.value,
        allClasses: classSel.value === "ALL",
        layoutType: layoutSel.value,
        themeId: themeSel.value,
        columns: colsInput.value.split(",").map((s) => s.trim()).filter(Boolean),
        vocab: vocabInput.value.split(",").map((s) => s.trim()).filter(Boolean),
        starters: startersInput.value.split(",").map((s) => s.trim()).filter(Boolean),
        maxPostsPerStudent: Number(maxPostsInput.value) || 0,
        rewardCoins: Number(rewardInput.value) || 10,
        mysteryReveal: mysteryTgl.cb.checked,
        requirePostApproval: approvalTgl.cb.checked,
        allowLikes: likesTgl.cb.checked,
        allowComments: commentsTgl.cb.checked,
        requireCommentApproval: commentAppTgl.cb.checked
      };

      try {
        const url = isEdit ? `/api/padlet/boards/${existingBoard.id}` : "/api/padlet/boards";
        const method = isEdit ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          notify(data?.error || "Could not save board.");
          saveBtn.disabled = false;
          return;
        }
        closeActiveModal();
        if (!isEdit && data.board) {
          ui.selectedClass = data.board.class_name;
          ui.statusFilter = "open";
          ui.activeBoardId = data.board.id;
        }
        await loadBoardsList({ preserveSelection: true });
        notify(isEdit ? "Board settings updated!" : "Pinboard launched!");
      } catch {
        saveBtn.disabled = false;
        notify("Network error saving board.");
      }
    });

    activeModalCleanup = () => backdrop.remove();
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeActiveModal();
    });

    card.append(head, form);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    titleInput.focus();
  }

  async function openTemplatesModal() {
    closeActiveModal();
    const backdrop = document.createElement("div");
    backdrop.className = "padlet-modal-backdrop";
    const card = document.createElement("div");
    card.className = "padlet-modal-card";

    const head = document.createElement("div");
    head.className = "padlet-modal-head";
    const titleWrap = document.createElement("div");
    titleWrap.className = "padlet-row-inline";
    titleWrap.appendChild(createPadletIconCanvas("template_stack", 2));
    const h3 = document.createElement("h3");
    h3.className = "padlet-modal-title";
    h3.textContent = "Pinboard Lesson Templates";
    titleWrap.appendChild(h3);
    const closeBtn = makeIconButton(null, "Close", "padlet-btn padlet-btn-ghost", () => closeActiveModal());
    head.append(titleWrap, closeBtn);

    const body = document.createElement("div");
    body.style.cssText = "display:flex; flex-direction:column; gap:12px;";

    // Save current active board as template
    const curBoard = ui.boardData?.board;
    if (curBoard) {
      const saveRow = document.createElement("div");
      saveRow.className = "padlet-queue-card";
      const lbl = document.createElement("div");
      lbl.style.fontWeight = "800";
      lbl.textContent = `Save Current Board ("${curBoard.title}") as Reusable Template:`;
      const row = document.createElement("div");
      row.className = "padlet-row-inline";
      const nameInput = document.createElement("input");
      nameInput.className = "padlet-input";
      nameInput.style.flex = "1";
      nameInput.value = curBoard.title;
      const saveBtn = makeIconButton("save_box", "Save Template", "padlet-btn padlet-btn-green", async () => {
        saveBtn.disabled = true;
        const res = await fetch("/api/padlet/templates", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ boardId: curBoard.id, name: nameInput.value.trim() || curBoard.title })
        });
        const data = await res.json().catch(() => null);
        saveBtn.disabled = false;
        if (res.ok && data?.ok) {
          notify("Template saved!");
          await paintTemplatesList();
        } else {
          notify(data?.error || "Could not save template.");
        }
      });
      row.append(nameInput, saveBtn);
      saveRow.append(lbl, row);
      body.appendChild(saveRow);
    }

    const listBox = document.createElement("div");
    listBox.style.cssText = "display:flex; flex-direction:column; gap:8px;";
    body.appendChild(listBox);

    async function paintTemplatesList() {
      listBox.innerHTML = "<div style='color:#94a3b8; font-weight:700;'>Loading saved templates...</div>";
      const res = await fetch("/api/padlet/templates", { credentials: "same-origin" });
      const data = await res.json().catch(() => null);
      const templates = data?.templates || [];
      listBox.innerHTML = "";
      if (templates.length === 0) {
        listBox.innerHTML =
          "<div style='color:#94a3b8; font-weight:700;'>No templates saved yet. Save any board above to reuse across classes!</div>";
        return;
      }

      for (const tpl of templates) {
        const item = document.createElement("div");
        item.className = "padlet-queue-card";
        const top = document.createElement("div");
        top.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px;";
        const nameEl = document.createElement("strong");
        nameEl.style.color = "#fef08a";
        nameEl.textContent = `${tpl.name} [${tpl.layout_type}]`;
        const delBtn = makeIconButton("trash_bin", "Delete", "padlet-btn padlet-btn-ghost padlet-btn-mini", async () => {
          await fetch("/api/padlet/templates", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "delete", templateId: tpl.id })
          });
          await paintTemplatesList();
        });
        top.append(nameEl, delBtn);

        const sub = document.createElement("div");
        sub.style.cssText = "font-size:12.5px; color:#cbd5e1;";
        sub.textContent = tpl.prompt_text || "No prompt text";

        const launchRow = document.createElement("div");
        launchRow.className = "padlet-row-inline";
        const clsSel = document.createElement("select");
        clsSel.className = "padlet-select";
        for (const c of PADLET_ADMIN_CLASSES) {
          const opt = document.createElement("option");
          opt.value = c;
          opt.textContent = c === "4D" ? "Launch in Class 4D [HIDDEN]" : `Launch in Class ${c}`;
          if (c === ui.selectedClass) opt.selected = true;
          clsSel.appendChild(opt);
        }
        const allOpt = document.createElement("option");
        allOpt.value = "ALL";
        allOpt.textContent = "Launch in ALL 7 Classes (3A - 4C)";
        clsSel.appendChild(allOpt);

        const launchBtn = makeIconButton("plus_note", "Launch Now", "padlet-btn padlet-btn-primary padlet-btn-mini", async () => {
          launchBtn.disabled = true;
          const res2 = await fetch("/api/padlet/templates", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "launch",
              templateId: tpl.id,
              className: clsSel.value,
              allClasses: clsSel.value === "ALL"
            })
          });
          const d2 = await res2.json().catch(() => null);
          launchBtn.disabled = false;
          if (res2.ok && d2?.ok) {
            closeActiveModal();
            if (d2.board) {
              ui.selectedClass = d2.board.class_name;
              ui.statusFilter = "open";
              ui.activeBoardId = d2.board.id;
            }
            await loadBoardsList({ preserveSelection: true });
            notify(`Launched "${tpl.name}" (${d2.boards?.length || 1} board created)!`);
          } else {
            notify(d2?.error || "Could not launch template.");
          }
        });

        launchRow.append(clsSel, launchBtn);
        item.append(top, sub, launchRow);
        listBox.appendChild(item);
      }
    }

    activeModalCleanup = () => backdrop.remove();
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeActiveModal();
    });

    card.append(head, body);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    void paintTemplatesList();
  }

  /* ------------------------------------------------------------------------
     Sticky-Note Card Renderer (Shared by Student, Teacher, HoF & Spotlight)
     ------------------------------------------------------------------------ */
  function renderStickyNoteCard(post, { isStaff = false, isSpotlight = false, isHofView = false } = {}) {
    const board = ui.boardData?.board;

    // Mystery Reveal Sealed Envelope State
    if (post.sealed) {
      const envCard = document.createElement("article");
      envCard.className = "padlet-card padlet-card-sealed";
      const pinWrap = document.createElement("div");
      pinWrap.className = "padlet-pinhead-wrap";
      pinWrap.appendChild(createPadletIconCanvas("pin_purple", 1));
      envCard.appendChild(pinWrap);

      const petEl = renderPerchedPetElement(post.author_pet);
      if (petEl) envCard.appendChild(petEl);

      envCard.appendChild(createPadletIconCanvas("envelope_sealed", 3));

      const numBadge = document.createElement("div");
      numBadge.className = "padlet-author-num";
      numBadge.textContent = formatClassNumberBadge(post.author_class, post.author_class_number);

      const t = document.createElement("div");
      t.className = "padlet-sealed-title";
      t.textContent = "Mystery Note Sealed";

      const s = document.createElement("div");
      s.className = "padlet-sealed-sub";
      s.textContent = "Waiting for teacher Reveal All!";

      envCard.append(numBadge, t, s);
      return envCard;
    }

    const card = document.createElement("article");
    const skin = post.author_note_style || "pastel";
    const classes = ["padlet-card"];
    if (skin !== "pastel") classes.push(`padlet-skin-${skin}`);
    if (Number(post.is_golden_pin) === 1) classes.push("is-golden-pin");
    if (ui.newlyArrivedIds.has(post.id)) classes.push("padlet-card-pop");
    if (ui.triggerFlipReveal) classes.push("padlet-envelope-flip");
    card.className = classes.join(" ");
    if (skin === "pastel") {
      card.style.background = post.card_color || "#fff9c4";
    }

    // Canvas Pinhead
    const pinColors = ["pin_red", "pin_cyan", "pin_green", "pin_purple"];
    const pinIcon = Number(post.is_golden_pin) === 1 ? "pin_gold" : pinColors[Math.abs(Number(post.id) || 0) % pinColors.length];
    const pinWrap = document.createElement("div");
    pinWrap.className = "padlet-pinhead-wrap";
    pinWrap.appendChild(createPadletIconCanvas(pinIcon, 1));
    card.appendChild(pinWrap);

    // Perched Animated Safari Pokemon / Shop Pet on top-right corner
    const petEl = renderPerchedPetElement(post.author_pet);
    if (petEl) card.appendChild(petEl);

    // Teacher Action Strip (Spotlight, Golden Pin, HoF, Del)
    if (isStaff && !isSpotlight) {
      const strip = document.createElement("div");
      strip.className = "padlet-teacher-card-strip";

      if (!isHofView) {
        strip.appendChild(
          makeIconButton("spotlight_beam", "Spotlight", "padlet-btn padlet-btn-ghost padlet-btn-mini", () =>
            openSpotlightModal(post.id)
          )
        );
      }

      const goldBtn = makeIconButton(
        "golden_pin",
        Number(post.is_golden_pin) === 1 ? "Unpin Gold" : "Golden Pin",
        `padlet-btn ${Number(post.is_golden_pin) === 1 ? "padlet-btn-gold" : "padlet-btn-ghost"} padlet-btn-mini`,
        () => runTeacherModerate({ action: "golden_pin", postId: post.id })
      );

      const hofBtn = makeIconButton(
        "hof_trophy",
        Number(post.is_hall_of_fame) === 1 ? "In HoF" : "HoF",
        `padlet-btn ${Number(post.is_hall_of_fame) === 1 ? "padlet-btn-purple" : "padlet-btn-ghost"} padlet-btn-mini`,
        () => runTeacherModerate({ action: "hall_of_fame", postId: post.id })
      );

      const delBtn = makeIconButton(
        "trash_bin",
        "Del",
        "padlet-btn padlet-btn-red padlet-btn-mini",
        () => runTeacherModerate({ action: "delete_post", postId: post.id })
      );

      strip.append(goldBtn, hofBtn, delBtn);
      card.appendChild(strip);
    }

    // Author Header Row ([display name] · [class number] or Mr Tai · Staff)
    const authorRow = document.createElement("div");
    authorRow.className = "padlet-card-author-row";
    const leftAuthor = document.createElement("div");
    const nameSpan = document.createElement("span");
    const nVal = Number(post.author_class_number);
    nameSpan.textContent =
      post.author_tag ||
      (String(post.author_role || "").toLowerCase() === "admin"
        ? `${post.author_display_name || "Mr Tai"} \u00b7 Staff`
        : Number.isInteger(nVal) && nVal > 0
          ? `${post.author_display_name || "Student"} \u00b7 ${nVal}`
          : post.author_display_name || "Student");
    leftAuthor.append(nameSpan);
    authorRow.appendChild(leftAuthor);

    if (isHofView && post.board_title) {
      const bTag = document.createElement("span");
      bTag.style.cssText = "font-size:11px; opacity:0.8;";
      bTag.textContent = post.board_title;
      authorRow.appendChild(bTag);
    }
    card.appendChild(authorRow);

    // Pending ribbon on author's own pending posts
    if (post.status === "pending") {
      const rib = document.createElement("div");
      rib.className = "padlet-pending-ribbon";
      rib.textContent = "Awaiting Teacher Approval";
      card.appendChild(rib);
    }

    // Earned Canvas Stamps Row (Golden Pin, Vocab Star, Word Wizard, Hall of Fame)
    const stampsRow = document.createElement("div");
    stampsRow.className = "padlet-stamps-row";
    if (Number(post.is_golden_pin) === 1) {
      const s = document.createElement("span");
      s.className = "padlet-stamp-pill padlet-stamp-gold";
      s.appendChild(createPadletIconCanvas("golden_pin", 1));
      const t = document.createElement("span");
      t.textContent = "Golden Pin";
      s.appendChild(t);
      stampsRow.appendChild(s);
    }
    if (Number(post.vocab_matched) === 1) {
      const s = document.createElement("span");
      s.className = "padlet-stamp-pill padlet-stamp-vocab";
      s.appendChild(createPadletIconCanvas("vocab_star", 1));
      const t = document.createElement("span");
      t.textContent = "Vocab Star";
      s.appendChild(t);
      stampsRow.appendChild(s);
    }
    if (Number(post.word_wizard) === 1) {
      const s = document.createElement("span");
      s.className = "padlet-stamp-pill padlet-stamp-wizard";
      s.appendChild(createPadletIconCanvas("word_wizard", 1));
      const t = document.createElement("span");
      t.textContent = "Word Wizard";
      s.appendChild(t);
      stampsRow.appendChild(s);
    }
    if (Number(post.is_hall_of_fame) === 1) {
      const s = document.createElement("span");
      s.className = "padlet-stamp-pill padlet-stamp-hof";
      s.appendChild(createPadletIconCanvas("hof_trophy", 1));
      const t = document.createElement("span");
      t.textContent = "Hall of Fame";
      s.appendChild(t);
      stampsRow.appendChild(s);
    }
    if (stampsRow.childNodes.length > 0) {
      card.appendChild(stampsRow);
    }

    // Kid-Safe Image (Tap to Zoom)
    if (post.image_url) {
      const imgBtn = document.createElement("button");
      imgBtn.type = "button";
      imgBtn.className = "padlet-card-img-btn";
      const img = document.createElement("img");
      img.src = isSpotlight ? post.image_url : post.image_thumb_url || post.image_url;
      img.alt = "Note illustration";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => imgBtn.remove());
      imgBtn.appendChild(img);
      imgBtn.addEventListener("click", () =>
        showImageZoomLightbox(post.image_url, `${post.author_display_name || "Student"}'s Picture`)
      );
      card.appendChild(imgBtn);
    }

    // 17px Primary-School Body Text with Highlighted Target Words
    const bodyP = document.createElement("p");
    bodyP.className = "padlet-card-body";
    bodyP.appendChild(
      buildHighlightedBodyFragment(post.body_text, board?.vocab || [], ui.activeVocabHighlight)
    );
    card.appendChild(bodyP);

    if (isSpotlight || post.status !== "approved") {
      return card;
    }

    // Footer: Like Toggle & Praise/Comment Drawer Toggle
    const allowLikes = isHofView || Number(board?.allow_likes ?? 1) === 1;
    const allowComments = !isHofView && Number(board?.allow_comments ?? 1) === 1;

    if (allowLikes || allowComments) {
      const footer = document.createElement("div");
      footer.className = "padlet-card-footer";

      if (allowLikes) {
        const likeBtn = document.createElement("button");
        likeBtn.type = "button";
        likeBtn.className = `padlet-reaction-btn${post.likedByMe ? " is-liked" : ""}`;
        likeBtn.appendChild(createPadletIconCanvas(post.likedByMe ? "heart_filled" : "heart_empty", 1));
        const cnt = document.createElement("span");
        cnt.textContent = `${Number(post.likes_count || 0)} Like${Number(post.likes_count) === 1 ? "" : "s"}`;
        likeBtn.appendChild(cnt);
        likeBtn.addEventListener("click", () => void handleToggleLike(post));
        footer.appendChild(likeBtn);
      }

      if (allowComments) {
        const commentsCount = (post.comments || []).length;
        const isOpen = ui.openCommentPostIds.has(post.id);
        const cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = "padlet-reaction-btn";
        cBtn.appendChild(createPadletIconCanvas("comment_bubble", 1));
        const sp = document.createElement("span");
        sp.textContent = commentsCount > 0 ? `Praise (${commentsCount})` : "Praise";
        cBtn.appendChild(sp);
        cBtn.addEventListener("click", () => {
          if (ui.openCommentPostIds.has(post.id)) ui.openCommentPostIds.delete(post.id);
          else ui.openCommentPostIds.add(post.id);
          render({ preserveScroll: true });
        });
        footer.appendChild(cBtn);
      }

      card.appendChild(footer);

      // Expandable Guided Praise & Comment Drawer
      if (allowComments && ui.openCommentPostIds.has(post.id)) {
        const drawer = document.createElement("div");
        drawer.className = "padlet-comments-drawer";

        for (const c of post.comments || []) {
          const cEl = document.createElement("div");
          cEl.className = "padlet-comment-item";
          const who = document.createElement("strong");
          const numTxt =
            c.author_class_number !== null && c.author_class_number !== undefined
              ? `No. ${String(c.author_class_number).padStart(2, "0")} `
              : "";
          who.textContent = `${numTxt}${c.author_display_name}: `;
          const txt = document.createElement("span");
          txt.textContent = c.body_text;
          cEl.append(who, txt);
          if (c.status === "pending") {
            const pend = document.createElement("span");
            pend.style.cssText = "margin-left:6px; font-size:10.5px; font-weight:900; color:#d97706;";
            pend.textContent = "(Pending)";
            cEl.appendChild(pend);
          }
          drawer.appendChild(cEl);
        }

        if (board?.status !== "saved") {
          const chipsWrap = document.createElement("div");
          chipsWrap.className = "padlet-praise-chips";
          for (const praiseText of GUIDED_PRAISE_CHIPS) {
            const pChip = document.createElement("button");
            pChip.type = "button";
            pChip.className = "padlet-praise-chip";
            pChip.appendChild(createPadletIconCanvas("praise_spark", 1));
            const sp = document.createElement("span");
            sp.textContent = praiseText;
            pChip.appendChild(sp);
            pChip.addEventListener("click", () => {
              void submitCommentOnPost(post, praiseText, pChip);
            });
            chipsWrap.appendChild(pChip);
          }
          drawer.appendChild(chipsWrap);

          const cWarn = document.createElement("div");
          cWarn.className = "padlet-kind-warning hidden";
          cWarn.style.fontSize = "11.5px";
          cWarn.style.padding = "5px 8px";
          cWarn.textContent = KIND_LANGUAGE_WARNING;

          const cForm = document.createElement("form");
          cForm.className = "padlet-comment-form";
          const cInput = document.createElement("input");
          cInput.type = "text";
          cInput.maxLength = 140;
          cInput.placeholder = "Write kind praise...";
          cInput.addEventListener("input", () => {
            const chk = checkPadletContent(cInput.value, { checkEmoji: true });
            cWarn.classList.toggle("hidden", chk.ok);
          });

          const cSend = document.createElement("button");
          cSend.type = "submit";
          cSend.className = "padlet-btn padlet-btn-primary padlet-btn-mini";
          cSend.textContent = "Send";

          cForm.append(cInput, cSend);
          cForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const ok = await submitCommentOnPost(post, cInput.value, cSend);
            if (ok) {
              cInput.value = "";
              cWarn.classList.add("hidden");
            }
          });
          drawer.append(cWarn, cForm);
        }

        card.appendChild(drawer);
      }
    }

    return card;
  }

  /* ------------------------------------------------------------------------
     4 Board Layout Renderers (wall, split_2, columns, comic_4)
     ------------------------------------------------------------------------ */
  function renderBoardPostsArea(board, posts, isStaff) {
    const canStudentPost =
      !isStaff &&
      board.status === "open" &&
      (board.max_posts_per_student === 0 || (ui.boardData?.myPostCount || 0) < board.max_posts_per_student);

    // Sort Golden Pins to the top row within every lane/wall
    const sorted = (posts || []).slice().sort((a, b) => {
      if (Number(b.is_golden_pin) !== Number(a.is_golden_pin)) {
        return Number(b.is_golden_pin) - Number(a.is_golden_pin);
      }
      return Number(b.created_ms || 0) - Number(a.created_ms || 0);
    });

    if (board.layout_type === "split_2" || board.layout_type === "columns") {
      const cols =
        Array.isArray(board.columns) && board.columns.length >= 2
          ? board.columns
          : board.layout_type === "split_2"
            ? ["50 Years Ago", "Today"]
            : ["What", "Where", "When", "Why"];
      const grid = document.createElement("div");
      grid.className = `padlet-columns-grid padlet-columns-${Math.min(4, Math.max(2, cols.length))}`;

      cols.forEach((colLabel, colIdx) => {
        const lane = document.createElement("section");
        lane.className = "padlet-lane";

        const head = document.createElement("div");
        head.className = "padlet-lane-head";
        const h4 = document.createElement("h4");
        h4.className = "padlet-lane-title";
        h4.textContent = colLabel;
        head.appendChild(h4);

        const rightBtns = document.createElement("div");
        rightBtns.className = "padlet-row-inline";
        if (isStaff) {
          const editColBtn = makeIconButton(null, "Rename", "padlet-btn padlet-btn-ghost padlet-btn-mini", () => {
            const nextName = window.prompt("Edit column header:", colLabel);
            if (nextName && nextName.trim()) {
              const updatedCols = cols.slice();
              updatedCols[colIdx] = nextName.trim().slice(0, 48);
              void runTeacherBoardPatch({ columns: updatedCols });
            }
          });
          rightBtns.appendChild(editColBtn);
        }
        if (canStudentPost || isStaff) {
          const addHereBtn = makeIconButton("plus_note", "Add", "padlet-btn padlet-btn-green padlet-btn-mini", () =>
            openComposerModal({ presetColumn: colIdx })
          );
          rightBtns.appendChild(addHereBtn);
        }
        head.appendChild(rightBtns);
        lane.appendChild(head);

        const colPosts = sorted.filter((p) => Number(p.column_index || 0) === colIdx);
        if (colPosts.length === 0) {
          const empty = document.createElement("div");
          empty.style.cssText = "font-size:13px; color:#cbd5e1; opacity:0.8; padding:10px 4px;";
          empty.textContent = "No notes in this column yet.";
          lane.appendChild(empty);
        } else {
          colPosts.forEach((p) => lane.appendChild(renderStickyNoteCard(p, { isStaff })));
        }

        grid.appendChild(lane);
      });

      return grid;
    }

    if (board.layout_type === "comic_4") {
      const panelNames =
        Array.isArray(board.columns) && board.columns.length === 4
          ? board.columns
          : ["Beginning", "Next", "Problem", "Ending"];
      const stack = document.createElement("div");
      stack.className = "padlet-comic-stack";

      const totalRows = Math.max(
        1,
        Number(board.comic_rows || 1),
        ...sorted.map((p) => Number(p.comic_row || 0) + 1)
      );

      for (let r = 0; r < totalRows; r += 1) {
        const rowBox = document.createElement("section");
        rowBox.className = "padlet-comic-row-box";

        const rowTitle = document.createElement("div");
        rowTitle.className = "padlet-comic-row-title";
        const spanL = document.createElement("span");
        spanL.textContent = `4-Panel Co-Op Comic Strip #${r + 1}`;
        rowTitle.appendChild(spanL);
        rowBox.appendChild(rowTitle);

        const panelsGrid = document.createElement("div");
        panelsGrid.className = "padlet-comic-panels";

        for (let cIdx = 0; cIdx < 4; cIdx += 1) {
          const slot = document.createElement("div");
          slot.className = "padlet-comic-slot";

          const tag = document.createElement("div");
          tag.className = "padlet-comic-panel-tag";
          tag.textContent = `Panel ${cIdx + 1}: ${panelNames[cIdx]}`;
          slot.appendChild(tag);

          const match = sorted.find(
            (p) => Number(p.comic_row || 0) === r && Number(p.column_index || 0) === cIdx
          );
          if (match) {
            slot.appendChild(renderStickyNoteCard(match, { isStaff }));
          } else {
            const claimBtn = document.createElement("button");
            claimBtn.type = "button";
            claimBtn.className = "padlet-comic-claim-btn";
            claimBtn.disabled = !canStudentPost && !isStaff;
            claimBtn.appendChild(createPadletIconCanvas("comic_strip", 2));
            const lbl = document.createElement("span");
            lbl.textContent =
              canStudentPost || isStaff ? `+ Claim "${panelNames[cIdx]}" Panel` : "Open Comic Panel";
            claimBtn.appendChild(lbl);
            claimBtn.addEventListener("click", () =>
              openComposerModal({ presetComicRow: r, presetColumn: cIdx })
            );
            slot.appendChild(claimBtn);
          }

          panelsGrid.appendChild(slot);
        }

        rowBox.appendChild(panelsGrid);
        stack.appendChild(rowBox);
      }

      if (isStaff) {
        const addRowWrap = document.createElement("div");
        addRowWrap.style.textAlign = "center";
        addRowWrap.appendChild(
          makeIconButton("plus_note", "+ Add Comic Row", "padlet-btn padlet-btn-gold", () =>
            runTeacherBoardPatch({ addComicRow: true })
          )
        );
        stack.appendChild(addRowWrap);
      }

      return stack;
    }

    // Default layout: Masonry/Grid Wall
    if (sorted.length === 0) {
      const empty = document.createElement("div");
      empty.className = "padlet-empty-state";
      empty.appendChild(createPadletIconCanvas("pin_gold", 3));
      const h = document.createElement("h3");
      h.style.margin = "10px 0 6px";
      h.textContent = "This Pinboard is Ready for Notes!";
      const p = document.createElement("p");
      p.style.margin = "0";
      p.textContent = isStaff
        ? "Students in this class can now tap '+ Write a Note' on their iPads."
        : "Be the first classmate to pin a sentence to the wall!";
      empty.append(h, p);
      return empty;
    }

    const wall = document.createElement("div");
    wall.className = "padlet-wall-grid";
    for (const p of sorted) {
      wall.appendChild(renderStickyNoteCard(p, { isStaff }));
    }
    return wall;
  }

  /* ------------------------------------------------------------------------
     Teacher Right Drawer (Approval Queue + Word Cloud & Tired-Word Alert)
     ------------------------------------------------------------------------ */
  function renderTeacherRightDrawer() {
    const drawer = document.createElement("aside");
    drawer.className = "padlet-right-drawer";
    const bd = ui.boardData;
    const pendingPosts = bd?.pendingPosts || [];
    const pendingComments = bd?.pendingComments || [];
    const qTotal = pendingPosts.length + pendingComments.length;

    const tabs = document.createElement("div");
    tabs.className = "padlet-drawer-tabs";

    const qTab = document.createElement("button");
    qTab.type = "button";
    qTab.className = `padlet-drawer-tab${ui.drawerTab === "queue" ? " active" : ""}`;
    qTab.textContent = `Approval Queue (${qTotal})`;
    qTab.addEventListener("click", () => {
      ui.drawerTab = "queue";
      render({ preserveScroll: true });
    });

    const wcTab = document.createElement("button");
    wcTab.type = "button";
    wcTab.className = `padlet-drawer-tab${ui.drawerTab === "wordcloud" ? " active" : ""}`;
    wcTab.textContent = "Word Cloud";
    wcTab.addEventListener("click", () => {
      ui.drawerTab = "wordcloud";
      render({ preserveScroll: true });
    });

    tabs.append(qTab, wcTab);
    drawer.appendChild(tabs);

    const body = document.createElement("div");
    body.className = "padlet-drawer-body";

    if (ui.drawerTab === "queue") {
      if (qTotal > 0 && bd?.board) {
        body.appendChild(
          makeIconButton(
            "check_ok",
            `Approve All (${qTotal})`,
            "padlet-btn padlet-btn-green",
            () => runTeacherModerate({ action: "approve_all", boardId: bd.board.id })
          )
        );
      }

      if (qTotal === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = "color:#94a3b8; font-size:13.5px; font-weight:700; text-align:center; padding:24px 8px;";
        empty.textContent = "All caught up! No pending notes or comments waiting.";
        body.appendChild(empty);
      }

      for (const p of pendingPosts) {
        const item = document.createElement("div");
        item.className = "padlet-queue-card";

        const who = document.createElement("div");
        who.style.cssText = "font-weight:900; font-size:13px; color:#fef08a;";
        who.textContent = `${formatClassNumberBadge(p.author_class, p.author_class_number)} — ${p.author_display_name}`;
        item.appendChild(who);

        if (p.image_thumb_url || p.image_url) {
          const img = document.createElement("img");
          img.src = p.image_thumb_url || p.image_url;
          img.alt = "Pending attachment";
          img.referrerPolicy = "no-referrer";
          item.appendChild(img);
        }

        const txt = document.createElement("div");
        txt.style.cssText = "font-size:14.5px; font-weight:700; line-height:1.4; color:#f8fafc;";
        txt.textContent = p.body_text;
        item.appendChild(txt);

        if (p.analysis?.matchedVocab?.length > 0 || Number(p.word_wizard) === 1) {
          const tags = document.createElement("div");
          tags.className = "padlet-stamps-row";
          if (p.analysis?.matchedVocab?.length > 0) {
            const v = document.createElement("span");
            v.className = "padlet-stamp-pill padlet-stamp-vocab";
            v.textContent = `Vocab: ${p.analysis.matchedVocab.join(", ")}`;
            tags.appendChild(v);
          }
          if (Number(p.word_wizard) === 1) {
            const w = document.createElement("span");
            w.className = "padlet-stamp-pill padlet-stamp-wizard";
            w.textContent = "Word Wizard";
            tags.appendChild(w);
          }
          item.appendChild(tags);
        }

        const btns = document.createElement("div");
        btns.className = "padlet-row-inline";
        btns.append(
          makeIconButton("check_ok", "Approve", "padlet-btn padlet-btn-green padlet-btn-mini", () =>
            runTeacherModerate({ action: "approve", postId: p.id })
          ),
          makeIconButton("golden_pin", "+ Golden Pin", "padlet-btn padlet-btn-gold padlet-btn-mini", () =>
            runTeacherModerate({ action: "approve_golden", postId: p.id })
          ),
          makeIconButton("cross_reject", "Reject", "padlet-btn padlet-btn-red padlet-btn-mini", () =>
            runTeacherModerate({ action: "reject", postId: p.id })
          )
        );
        item.appendChild(btns);
        body.appendChild(item);
      }

      if (pendingComments.length > 0) {
        const cHead = document.createElement("div");
        cHead.style.cssText = "font-size:12px; font-weight:900; color:#7dd3fc; text-transform:uppercase; margin-top:6px;";
        cHead.textContent = `Pending Comments (${pendingComments.length})`;
        body.appendChild(cHead);

        for (const c of pendingComments) {
          const cCard = document.createElement("div");
          cCard.className = "padlet-queue-card";
          const cWho = document.createElement("div");
          cWho.style.cssText = "font-size:12.5px; font-weight:900; color:#bae6fd;";
          cWho.textContent = `${c.author_display_name} commented:`;
          const cBody = document.createElement("div");
          cBody.style.cssText = "font-size:13.5px; color:#f8fafc;";
          cBody.textContent = c.body_text;
          const cBtns = document.createElement("div");
          cBtns.className = "padlet-row-inline";
          cBtns.append(
            makeIconButton("check_ok", "Approve", "padlet-btn padlet-btn-green padlet-btn-mini", () =>
              runTeacherModerate({ action: "approve_comment", commentId: c.id })
            ),
            makeIconButton("cross_reject", "Reject", "padlet-btn padlet-btn-red padlet-btn-mini", () =>
              runTeacherModerate({ action: "reject_comment", commentId: c.id })
            )
          );
          cCard.append(cWho, cBody, cBtns);
          body.appendChild(cCard);
        }
      }
    } else {
      // Word Cloud & Tired-Word Alert Tab
      const stats = computeWordCloudStats(bd?.posts || [], bd?.board?.vocab || []);
      const cvs = document.createElement("canvas");
      cvs.width = 308;
      cvs.height = 220;
      cvs.style.cssText = "width:100%; border-radius:10px;";
      renderWordCloudCanvas(cvs, stats);
      body.appendChild(cvs);

      const legend = document.createElement("div");
      legend.style.cssText = "font-size:12px; font-weight:800; color:#cbd5e1; display:flex; gap:10px; flex-wrap:wrap;";
      legend.innerHTML =
        "<span style='color:#34d399;'>Green = Target Vocab</span><span style='color:#c084fc;'>Purple = Word Wizard</span><span style='color:#fb7185;'>Coral = Tired Word</span>";
      body.appendChild(legend);

      const alertCard = document.createElement("div");
      alertCard.className = "padlet-tired-alert";
      const alertTitle = document.createElement("div");
      alertTitle.style.fontWeight = "900";
      alertTitle.textContent = "Classroom Tired-Word Alert";
      const alertBody = document.createElement("div");
      if (stats.tiredList.length === 0) {
        alertBody.textContent = "Zero tired words spotted so far! Great vocabulary choices.";
      } else {
        alertBody.textContent = `Overused tired words: ${stats.tiredList
          .map(([w, n]) => `${w} (${n}x)`)
          .join(", ")}. Challenge students to swap in Word Wizard adjectives!`;
      }
      alertCard.append(alertTitle, alertBody);
      body.appendChild(alertCard);
    }

    drawer.appendChild(body);
    return drawer;
  }

  /* ------------------------------------------------------------------------
     Main Render Dispatcher (Student iPad Layout vs Teacher Command Layout)
     ------------------------------------------------------------------------ */
  function render({ preserveScroll = false } = {}) {
    if (!container) return;
    const prevCanvas = container.querySelector(".padlet-board-canvas");
    const prevScrollTop = preserveScroll && prevCanvas ? prevCanvas.scrollTop : 0;

    const user = getUser();
    const isStaff = isStaffRole(user);
    const board = ui.boardData?.board || null;

    container.innerHTML = "";
    const shell = document.createElement("div");
    shell.className = "padlet-shell";

    if (!isStaff) {
      /* ====================================================================
         A. STUDENT IPAD LAYOUT (56px Top Nav + 48px Prompt Bar + FAB)
         ==================================================================== */
      const topBar = document.createElement("div");
      topBar.className = "padlet-student-topbar";

      const leftGroup = document.createElement("div");
      leftGroup.className = "padlet-row-inline";

      leftGroup.appendChild(
        makeIconButton("back_hub", "Back to Hub", "padlet-btn padlet-btn-ghost", () => {
          if (typeof onBackToHub === "function") onBackToHub();
        })
      );

      const clsBadge = document.createElement("span");
      clsBadge.className = "padlet-class-badge";
      clsBadge.textContent = String(user?.class || "4A").toUpperCase();
      leftGroup.appendChild(clsBadge);

      if (ui.viewMode === "board" && ui.boards.length > 0) {
        const boardSel = document.createElement("select");
        boardSel.className = "padlet-select";
        boardSel.setAttribute("aria-label", "Switch Class Pinboard");
        for (const b of ui.boards) {
          const opt = document.createElement("option");
          opt.value = String(b.id);
          opt.textContent = `${b.title}${b.status === "locked" ? " [LOCKED]" : ""}`;
          if (b.id === ui.activeBoardId) opt.selected = true;
          boardSel.appendChild(opt);
        }
        boardSel.addEventListener("change", () => {
          ui.activeBoardId = Number(boardSel.value);
          ui.knownPostIds.clear();
          void fetchActiveBoard({ isPoll: false });
        });
        leftGroup.appendChild(boardSel);
      }

      const rightGroup = document.createElement("div");
      rightGroup.className = "padlet-row-inline";

      if (ui.viewMode === "board" && board) {
        const pill = document.createElement("span");
        if (board.mystery_reveal === 1) {
          pill.className = "padlet-status-pill is-mystery";
          pill.appendChild(createPadletIconCanvas("envelope_sealed", 1));
          const sp = document.createElement("span");
          sp.textContent = "MYSTERY MODE";
          pill.appendChild(sp);
        } else if (board.status === "locked") {
          pill.className = "padlet-status-pill is-locked";
          pill.appendChild(createPadletIconCanvas("lock_closed", 1));
          const sp = document.createElement("span");
          sp.textContent = "LOCKED";
          pill.appendChild(sp);
        } else {
          pill.className = "padlet-status-pill is-open";
          pill.appendChild(createPadletIconCanvas("lock_open", 1));
          const sp = document.createElement("span");
          sp.textContent = "OPEN";
          pill.appendChild(sp);
        }
        rightGroup.appendChild(pill);

        const gameReady = Boolean(ui.boardData?.minigameReady) && board.mystery_reveal === 0;
        const gameBtn = makeIconButton(
          "minigame_pad",
          "Play Board Game",
          "padlet-btn padlet-btn-purple",
          () =>
            minigameModal.open({
              board,
              posts: ui.boardData?.posts || [],
              minigameClaimed: Boolean(ui.boardData?.minigameClaimed)
            })
        );
        gameBtn.disabled = !gameReady;
        gameBtn.title = gameReady
          ? "Play 3 interactive review games built from your class wall!"
          : "Unlocks when at least 4 notes are approved (and unsealed)";
        rightGroup.appendChild(gameBtn);
      }

      const hofToggleBtn = makeIconButton(
        "hof_trophy",
        ui.viewMode === "hof" ? "Back to Class Wall" : "School Hall of Fame",
        `padlet-btn ${ui.viewMode === "hof" ? "padlet-btn-primary" : "padlet-btn-gold"}`,
        () => {
          if (ui.viewMode === "hof") {
            ui.viewMode = "board";
            render();
          } else {
            ui.viewMode = "hof";
            void loadHallOfFame();
          }
        }
      );
      rightGroup.appendChild(hofToggleBtn);

      topBar.append(leftGroup, rightGroup);
      shell.appendChild(topBar);

      // Student Prompt & Vocab Bar (48px)
      if (ui.viewMode === "board" && board) {
        const promptBar = document.createElement("div");
        promptBar.className = "padlet-prompt-bar";

        const leftPrompt = document.createElement("div");
        leftPrompt.className = "padlet-row-inline";
        const pTxt = document.createElement("span");
        pTxt.className = "padlet-prompt-text";
        pTxt.textContent = board.prompt_text || board.title;
        leftPrompt.appendChild(pTxt);

        if (Array.isArray(board.vocab) && board.vocab.length > 0) {
          const chips = document.createElement("div");
          chips.className = "padlet-chip-row";
          for (const vw of board.vocab) {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = `padlet-chip${ui.activeVocabHighlight === vw ? " is-matched" : ""}`;
            chip.textContent = vw;
            chip.title = "Tap to highlight or write with this target word";
            chip.addEventListener("click", () => {
              ui.activeVocabHighlight = ui.activeVocabHighlight === vw ? "" : vw;
              render({ preserveScroll: true });
            });
            chips.appendChild(chip);
          }
          leftPrompt.appendChild(chips);
        }

        const wcBtn = makeIconButton(
          "cloud_words",
          ui.studentWordCloudOpen ? "Hide Word Cloud" : "Live Word Cloud",
          "padlet-btn padlet-btn-ghost padlet-btn-mini",
          () => {
            ui.studentWordCloudOpen = !ui.studentWordCloudOpen;
            render({ preserveScroll: true });
          }
        );

        promptBar.append(leftPrompt, wcBtn);
        shell.appendChild(promptBar);

        if (ui.studentWordCloudOpen) {
          const wcOverlay = document.createElement("div");
          wcOverlay.style.cssText =
            "background:#0b1329; padding:12px 16px; border-bottom:2px solid rgba(56,189,248,0.3); display:flex; align-items:center; gap:16px; flex-wrap:wrap;";
          const stats = computeWordCloudStats(ui.boardData?.posts || [], board.vocab || []);
          const cvs = document.createElement("canvas");
          cvs.width = 460;
          cvs.height = 170;
          cvs.style.cssText = "max-width:100%; border-radius:10px;";
          renderWordCloudCanvas(cvs, stats);
          wcOverlay.appendChild(cvs);
          shell.appendChild(wcOverlay);
        }
      }

      const workspace = document.createElement("div");
      workspace.className = "padlet-workspace";
      const canvasArea = document.createElement("div");
      canvasArea.className = `padlet-board-canvas padlet-theme-${board?.theme_id || "corkboard"}`;

      if (ui.viewMode === "hof") {
        if (ui.hofPosts.length === 0) {
          const empty = document.createElement("div");
          empty.className = "padlet-empty-state";
          empty.textContent = "Teachers will promote star notes from across 3A-4C into the School Hall of Fame!";
          canvasArea.appendChild(empty);
        } else {
          const grid = document.createElement("div");
          grid.className = "padlet-wall-grid";
          ui.hofPosts.forEach((p) => grid.appendChild(renderStickyNoteCard(p, { isStaff: false, isHofView: true })));
          canvasArea.appendChild(grid);
        }
      } else if (!board) {
        const empty = document.createElement("div");
        empty.className = "padlet-empty-state";
        empty.appendChild(createPadletIconCanvas("pin_cyan", 3));
        const h = document.createElement("h3");
        h.textContent = "No Active Pinboard Yet";
        const p = document.createElement("p");
        p.textContent = "Your teacher has not opened a Class Pinboard for your class yet. Check back during English lesson!";
        empty.append(h, p);
        canvasArea.appendChild(empty);
      } else {
        canvasArea.appendChild(renderBoardPostsArea(board, ui.boardData?.posts || [], false));
      }

      workspace.appendChild(canvasArea);

      // Bottom-Right Large Thumb Button (+ Write a Note)
      if (ui.viewMode === "board" && board) {
        const myCnt = Number(ui.boardData?.myPostCount || 0);
        const maxCnt = Number(board.max_posts_per_student || 0);
        const isLocked = board.status !== "open";
        const isCapped = maxCnt > 0 && myCnt >= maxCnt;

        const fab = document.createElement("button");
        fab.type = "button";
        fab.className = "padlet-fab-write";
        if (isLocked) {
          fab.disabled = true;
          fab.appendChild(createPadletIconCanvas("lock_closed", 1));
          const sp = document.createElement("span");
          sp.textContent = "Board Locked";
          fab.appendChild(sp);
        } else if (isCapped) {
          fab.disabled = true;
          fab.appendChild(createPadletIconCanvas("check_ok", 1));
          const sp = document.createElement("span");
          sp.textContent = `Posted (${myCnt}/${maxCnt})`;
          fab.appendChild(sp);
        } else {
          fab.appendChild(createPadletIconCanvas("plus_note", 1));
          const sp = document.createElement("span");
          sp.textContent = maxCnt > 0 ? `+ Write a Note (${myCnt}/${maxCnt})` : "+ Write a Note";
          fab.appendChild(sp);
          fab.addEventListener("click", () =>
            openComposerModal({ presetVocabWord: ui.activeVocabHighlight })
          );
        }
        workspace.appendChild(fab);
      }

      shell.appendChild(workspace);
    } else {
      /* ====================================================================
         B. TEACHER COMMAND LAYOUT (Row 1 Class/Lifecycle + Row 2 Live Controls + Split Drawer)
         ==================================================================== */
      const row1 = document.createElement("div");
      row1.className = "padlet-teacher-row1";

      const r1Left = document.createElement("div");
      r1Left.className = "padlet-row-inline";
      r1Left.appendChild(
        makeIconButton("back_hub", "Hub", "padlet-btn padlet-btn-ghost padlet-btn-mini", () => {
          if (typeof onBackToHub === "function") onBackToHub();
        })
      );

      const classTabs = document.createElement("div");
      classTabs.className = "padlet-class-tabs";
      for (const cls of PADLET_ADMIN_CLASSES) {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = `padlet-class-tab${ui.viewMode === "board" && ui.selectedClass === cls ? " active" : ""}`;
        tab.textContent = cls === "4D" ? "4D [HIDDEN]" : cls;
        tab.addEventListener("click", () => {
          ui.viewMode = "board";
          ui.selectedClass = cls;
          ui.checklistOpen = false;
          void loadBoardsList({ preserveSelection: false });
        });
        classTabs.appendChild(tab);
      }
      const hofTab = document.createElement("button");
      hofTab.type = "button";
      hofTab.className = `padlet-class-tab${ui.viewMode === "hof" ? " active" : ""}`;
      hofTab.textContent = "School Hall of Fame";
      hofTab.addEventListener("click", () => {
        ui.viewMode = "hof";
        void loadHallOfFame();
      });
      classTabs.appendChild(hofTab);
      r1Left.appendChild(classTabs);

      const r1Right = document.createElement("div");
      r1Right.className = "padlet-row-inline";

      if (ui.viewMode === "board") {
        const statusSel = document.createElement("select");
        statusSel.className = "padlet-select";
        [
          ["open", "Open Boards"],
          ["locked", "Locked Boards"],
          ["saved", "Saved Archive"],
          ["all", "All Statuses"]
        ].forEach(([val, lbl]) => {
          const opt = document.createElement("option");
          opt.value = val;
          opt.textContent = lbl;
          if (ui.statusFilter === val) opt.selected = true;
          statusSel.appendChild(opt);
        });
        statusSel.addEventListener("change", () => {
          ui.statusFilter = statusSel.value;
          void loadBoardsList({ preserveSelection: false });
        });
        r1Right.appendChild(statusSel);

        if (ui.boards.length > 0) {
          const boardSel = document.createElement("select");
          boardSel.className = "padlet-select";
          for (const b of ui.boards) {
            const opt = document.createElement("option");
            opt.value = String(b.id);
            const qBadge = b.pending_count > 0 ? ` (${b.pending_count} Q)` : "";
            opt.textContent = `${b.title} [${b.status.toUpperCase()}]${qBadge}`;
            if (b.id === ui.activeBoardId) opt.selected = true;
            boardSel.appendChild(opt);
          }
          boardSel.addEventListener("change", () => {
            ui.activeBoardId = Number(boardSel.value);
            ui.knownPostIds.clear();
            void fetchActiveBoard({ isPoll: false });
          });
          r1Right.appendChild(boardSel);
        }
      }

      r1Right.append(
        makeIconButton("template_stack", "Templates", "padlet-btn padlet-btn-ghost", () => void openTemplatesModal()),
        makeIconButton("plus_note", "+ New Board", "padlet-btn padlet-btn-green", () => openBoardFormModal(null))
      );

      row1.append(r1Left, r1Right);
      shell.appendChild(row1);

      // Row 2 — Live Classroom Control Ribbon (48px)
      if (ui.viewMode === "board" && board) {
        const row2 = document.createElement("div");
        row2.className = "padlet-teacher-row2";

        const r2Left = document.createElement("div");
        r2Left.className = "padlet-row-inline";

        // Submission Checklist (X / Y Posted) + Interactive Missing Numbers Popover
        const cl = ui.boardData?.checklist || { postedCount: 0, totalStudents: 0, missingStudents: [] };
        const clWrap = document.createElement("div");
        clWrap.className = "padlet-checklist-wrap";
        const clBtn = makeIconButton(
          "checklist_icon",
          `${cl.postedCount} / ${cl.totalStudents} Posted`,
          "padlet-btn padlet-btn-primary",
          () => {
            ui.checklistOpen = !ui.checklistOpen;
            render({ preserveScroll: true });
          }
        );
        clWrap.appendChild(clBtn);

        if (ui.checklistOpen) {
          const pop = document.createElement("div");
          pop.className = "padlet-checklist-popover";
          const popHead = document.createElement("div");
          popHead.style.cssText = "display:flex; justify-content:space-between; align-items:center; font-weight:900; color:#fef08a;";
          popHead.textContent = `Unfinished in ${board.class_name} (${cl.missingStudents.length} left)`;
          const xBtn = makeIconButton(null, "Close", "padlet-btn padlet-btn-ghost padlet-btn-mini", () => {
            ui.checklistOpen = false;
            render({ preserveScroll: true });
          });
          popHead.appendChild(xBtn);
          pop.appendChild(popHead);

          if (cl.missingStudents.length === 0) {
            const doneMsg = document.createElement("div");
            doneMsg.style.cssText = "margin-top:8px; color:#6ee7b7; font-weight:800; font-size:13px;";
            doneMsg.textContent = "Every student in this class has posted!";
            pop.appendChild(doneMsg);
          } else {
            const missGrid = document.createElement("div");
            missGrid.className = "padlet-missing-grid";
            for (const st of cl.missingStudents) {
              const pill = document.createElement("span");
              pill.className = "padlet-missing-pill";
              const numStr =
                st.class_number !== null && st.class_number !== undefined
                  ? `No. ${String(st.class_number).padStart(2, "0")}`
                  : "";
              pill.textContent = `${numStr} ${st.display_name || ""}`.trim();
              missGrid.appendChild(pill);
            }
            pop.appendChild(missGrid);
          }
          clWrap.appendChild(pop);
        }
        r2Left.appendChild(clWrap);

        // Teacher Add Note & Edit Board Buttons
        r2Left.append(
          makeIconButton("plus_note", "Teacher Note", "padlet-btn padlet-btn-ghost", () => openComposerModal({})),
          makeIconButton(null, "Board Settings", "padlet-btn padlet-btn-ghost", () => openBoardFormModal(board))
        );

        const r2Right = document.createElement("div");
        r2Right.className = "padlet-row-inline";

        // Freeze Wall / Reopen
        const isLocked = board.status === "locked";
        r2Right.appendChild(
          makeIconButton(
            isLocked ? "lock_open" : "lock_closed",
            isLocked ? "Reopen Wall" : "Freeze Wall",
            `padlet-btn ${isLocked ? "padlet-btn-green" : "padlet-btn-gold"}`,
            () => runTeacherBoardPatch({ status: isLocked ? "open" : "locked" })
          )
        );

        // Reveal All (Mystery Envelopes)
        if (board.mystery_reveal === 1) {
          r2Right.appendChild(
            makeIconButton("envelope_open", "Reveal All", "padlet-btn padlet-btn-purple", () =>
              runTeacherBoardPatch({ revealAll: true })
            )
          );
        }

        // Save Board (Archive)
        if (board.status !== "saved") {
          r2Right.appendChild(
            makeIconButton("save_box", "Save Board", "padlet-btn padlet-btn-ghost", () =>
              runTeacherBoardPatch({ status: "saved" })
            )
          );
        }

        // Export Printable Handout Sheet
        r2Right.appendChild(
          makeIconButton("print_sheet", "Export Sheet", "padlet-btn padlet-btn-ghost", () =>
            exportPadletBoardHandout(board, ui.boardData?.posts || [])
          )
        );

        // Play Mini-Game Preview
        if ((ui.boardData?.approvedCount || 0) >= 4) {
          r2Right.appendChild(
            makeIconButton("minigame_pad", "Mini-Games", "padlet-btn padlet-btn-purple", () =>
              minigameModal.open({ board, posts: ui.boardData?.posts || [], minigameClaimed: true })
            )
          );
        }

        // Manual Sync Now
        r2Right.appendChild(
          makeIconButton("sync_arrows", "Sync Now", "padlet-btn padlet-btn-ghost", () =>
            void fetchActiveBoard({ isPoll: false, forceSync: true })
          )
        );

        // Queue (N) Right Drawer Toggle
        const qCount = Number(ui.boardData?.queueCount || 0);
        r2Right.appendChild(
          makeIconButton(
            null,
            `Queue (${qCount})`,
            `padlet-btn ${qCount > 0 ? "padlet-btn-gold" : "padlet-btn-ghost"}`,
            () => {
              ui.drawerOpen = !ui.drawerOpen;
              render({ preserveScroll: true });
            }
          )
        );

        row2.append(r2Left, r2Right);
        shell.appendChild(row2);

        // Teacher Prompt & Vocab Strip
        const promptBar = document.createElement("div");
        promptBar.className = "padlet-prompt-bar";
        const pLeft = document.createElement("div");
        pLeft.className = "padlet-row-inline";
        const pTxt = document.createElement("span");
        pTxt.className = "padlet-prompt-text";
        pTxt.textContent = `${board.class_name} · ${board.title}${board.prompt_text ? ` — ${board.prompt_text}` : ""}`;
        pLeft.appendChild(pTxt);
        if (board.mystery_reveal === 1) {
          const mTag = document.createElement("span");
          mTag.className = "padlet-status-pill is-mystery";
          mTag.textContent = "MYSTERY ENVELOPES ACTIVE ON STUDENT IPADS";
          pLeft.appendChild(mTag);
        }
        promptBar.appendChild(pLeft);

        if (Array.isArray(board.vocab) && board.vocab.length > 0) {
          const vRow = document.createElement("div");
          vRow.className = "padlet-chip-row";
          for (const vw of board.vocab) {
            const c = document.createElement("button");
            c.type = "button";
            c.className = `padlet-chip${ui.activeVocabHighlight === vw ? " is-matched" : ""}`;
            c.textContent = vw;
            c.addEventListener("click", () => {
              ui.activeVocabHighlight = ui.activeVocabHighlight === vw ? "" : vw;
              render({ preserveScroll: true });
            });
            vRow.appendChild(c);
          }
          promptBar.appendChild(vRow);
        }
        shell.appendChild(promptBar);
      }

      // Split Workspace (72% Left/Center Pinboard + 340px Right Collapsible Drawer)
      const showDrawer = ui.viewMode === "board" && Boolean(board) && ui.drawerOpen;
      const workspace = document.createElement("div");
      workspace.className = `padlet-workspace${showDrawer ? " drawer-open" : ""}`;

      const canvasArea = document.createElement("div");
      canvasArea.className = `padlet-board-canvas padlet-theme-${board?.theme_id || "corkboard"}`;

      if (ui.viewMode === "hof") {
        if (ui.hofPosts.length === 0) {
          const empty = document.createElement("div");
          empty.className = "padlet-empty-state";
          empty.textContent = "No notes promoted to the School Hall of Fame yet. Click 'HoF' on any approved card!";
          canvasArea.appendChild(empty);
        } else {
          const grid = document.createElement("div");
          grid.className = "padlet-wall-grid";
          ui.hofPosts.forEach((p) => grid.appendChild(renderStickyNoteCard(p, { isStaff: true, isHofView: true })));
          canvasArea.appendChild(grid);
        }
      } else if (!board) {
        const empty = document.createElement("div");
        empty.className = "padlet-empty-state";
        empty.appendChild(createPadletIconCanvas("plus_note", 3));
        const h = document.createElement("h3");
        h.textContent = `No ${ui.statusFilter === "all" ? "" : ui.statusFilter.toUpperCase()} Boards for Class ${ui.selectedClass}`;
        const p = document.createElement("p");
        p.textContent = "Click '+ New Board' or 'Templates' in the top-right bar to launch a collaborative wall!";
        empty.append(h, p);
        canvasArea.appendChild(empty);
      } else {
        canvasArea.appendChild(renderBoardPostsArea(board, ui.boardData?.posts || [], true));
      }

      workspace.appendChild(canvasArea);
      if (showDrawer) {
        workspace.appendChild(renderTeacherRightDrawer());
      }
      shell.appendChild(workspace);
    }

    container.appendChild(shell);

    if (preserveScroll) {
      const nextCanvas = container.querySelector(".padlet-board-canvas");
      if (nextCanvas) nextCanvas.scrollTop = prevScrollTop;
    }
  }

  /* ------------------------------------------------------------------------
     Public Lifecycle API (mount / unmount)
     ------------------------------------------------------------------------ */
  function mount(opts = {}) {
    mounted = true;
    const user = getUser();
    if (opts.className && PADLET_ADMIN_CLASSES.includes(String(opts.className).toUpperCase())) {
      ui.selectedClass = String(opts.className).toUpperCase();
    } else if (user?.class && PADLET_ADMIN_CLASSES.includes(String(user.class).toUpperCase())) {
      ui.selectedClass = String(user.class).toUpperCase();
    }
    ui.viewMode = "board";
    document.addEventListener("visibilitychange", handleVisibilityChange);
    render();
    void loadBoardsList({ preserveSelection: true }).then(() => {
      startPolling();
    });
  }

  function unmount() {
    mounted = false;
    stopPolling();
    closeActiveModal();
    imagePicker.close();
    minigameModal.close();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  }

  return {
    mount,
    unmount
  };
}
