// Dedicated Above-the-Fold Stage Browser for /english and /humanities.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { initNeonBackground } from "./bg-canvas.js?v=4";
import { createArcadeAudio } from "./audio-fx.js";
import { createWordwallCardIconCanvas, createWordwallController } from "./wordwall.js?v=1";
import { persistTelexSessionSnapshot } from "../inbox/inbox.js?v=3";
import { paintLivePixelIcon } from "../live/live-canvas.js?v=6";

const ENGLISH_CLASS_CATEGORIES = ["All", "P.4", "P.3"];
const ENGLISH_TRACK_CATEGORIES = [
  "All Tracks",
  "Dictation",
  "Reading",
  "Exam Revision",
  "Grammar & Tenses",
  "Vocabulary",
  "Tools"
];
const SCIHUM_CATEGORIES = ["全部", "人文", "科學"];

const TRACK_NEON_CLASSES = {
  Dictation: "neon-dictation",
  Reading: "neon-vocab",
  "Exam Revision": "neon-exam",
  "Grammar & Tenses": "neon-grammar",
  Vocabulary: "neon-vocab",
  "人文": "neon-hum",
  "科學": "neon-sci",
  Tools: "neon-tools"
};

const PIXEL_ICONS = {
  coin: {
    pal: { K: "#090d16", Y: "#fef08a", G: "#facc15", D: "#ca8a04" },
    rows: [
      "..KKKK..",
      ".KYYYYK.",
      "KYGGGGYK",
      "KYGKKGYK",
      "KYGKKGYK",
      "KYGGGGYK",
      ".KDDDDK.",
      "..KKKK.."
    ]
  },
  book: {
    pal: { K: "#061024", C: "#00f0ff", B: "#0284c7", W: "#f8fafc", Y: "#fde047" },
    rows: [
      ".KKKKKKKKKK.",
      "KCCCCCCCCCCK",
      "KCWWWWWWWWCK",
      "KCWBBBBBBWCK",
      "KCWWWWWWWWCK",
      "KCWBBBBBBWCK",
      "KCWWWWWWWWCK",
      "KCWYYYYYYWCK",
      "KCWWWWWWWWCK",
      "KBBBBBBBBBBK",
      "KCWWWWWWWWCK",
      ".KKKKKKKKKK."
    ]
  },
  globe: {
    pal: { K: "#061024", P: "#ff2a85", C: "#38bdf8", G: "#34d399", Y: "#fde047" },
    rows: [
      "...KKKKKK...",
      ".KKCCCCCCKK.",
      "KCCGGGCCCCCK",
      "KCGGGGGCCGGK",
      "KCCGGGCCCGGK",
      "KCCCCCCCCGGK",
      "KCCGGCCCCCCK",
      "KCCGGGGCCCCK",
      "KCCCGGGCCCCK",
      ".KKCCCCCCKK.",
      "...KKYYKK...",
      "..KKKKKKKK.."
    ]
  }
};

function paintPixelIcon(canvas, kind) {
  if (!canvas) return;
  const spec = PIXEL_ICONS[kind] || PIXEL_ICONS.coin;
  const rows = spec.rows.length;
  const cols = spec.rows[0]?.length || 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sx = canvas.width / cols;
  const sy = canvas.height / rows;
  for (let y = 0; y < rows; y += 1) {
    const row = spec.rows[y];
    for (let x = 0; x < cols; x += 1) {
      const hex = spec.pal[row[x]];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
    }
  }
}

export function detectActiveSubject(pathname = window.location.pathname, search = window.location.search) {
  const path = String(pathname || "").toLowerCase();
  if (path === "/humanities" || path === "/humanities/") {
    return "人文科學";
  }
  if (path === "/english" || path === "/english/") {
    return "English";
  }
  const subjParam = (new URLSearchParams(search || "").get("subject") || "").trim().toLowerCase();
  if (subjParam === "humanities" || subjParam === "scihum" || subjParam === "人文科學") {
    return "人文科學";
  }
  return "English";
}

export function formatCardUnitHeader(g) {
  if (!g) return "STAGE";
  if (g.unitHeader) return String(g.unitHeader);
  const title = String(g.title || "");
  const folder = String(g.folder || "");
  const hay = `${title} ${folder}`;
  const lvl = String(g.classLevel || g.tag || "P.4").toUpperCase();

  if (g.subject === "人文科學") {
    const uMatch = hay.match(/u\s*(\d+)/i);
    return uMatch ? `${lvl} · ${g.tag} U${uMatch[1]}` : `${lvl} · ${g.tag}`;
  }

  const multiUnit = title.match(/\bunits\s*(\d+\s*[-–]\s*\d+)/i) || folder.match(/(?:4a|3a)u(\d+-\d+)/i);
  if (multiUnit) {
    return `${lvl} · UNITS ${multiUnit[1].replace(/\s+/g, "").replace("-", "–")}`;
  }

  const singleUnit =
    title.match(/\b(?:unit|u)\s*(\d+)\b/i) ||
    folder.match(/(?:4a|3a)(?:spacetown)?u(\d+)/i);
  if (singleUnit) {
    return `${lvl} · UNIT ${singleUnit[1]}`;
  }

  if (g.track === "Dictation") {
    return `${g.tag || lvl} · DICTATION`;
  }

  const examMatch = hay.match(/\bexam\s*(\d+)\b/i);
  if (examMatch) {
    return `${lvl} · EXAM ${examMatch[1]}`;
  }

  if (g.track === "Tools") {
    return "ALL · TOOLS";
  }

  const trackLabel =
    g.track === "Grammar & Tenses"
      ? "GRAMMAR"
      : g.track === "Exam Revision"
        ? "EXAM REV"
        : String(g.track || "STAGE").toUpperCase();
  return `${g.tag || lvl} · ${trackLabel}`;
}

function getClientStageUnitKey(g) {
  if (!g) return "";
  const hay = `${g.title || ""} ${g.folder || ""}`;
  const unitMatch =
    hay.match(/\b(?:units?|u)\s*(\d+(?:\s*[-–]\s*\d+)?)\b/i) ||
    String(g.folder || "").match(/(?:4a|3a)u(\d+(?:-\d+)?)/i);
  const lvl = String(g.classLevel || g.tag || "").toUpperCase();
  if (unitMatch) {
    return `${lvl}:UNIT_${unitMatch[1].replace(/\s+/g, "").replace("–", "-")}`;
  }
  const examMatch = hay.match(/\bexam\s*(\d+)\b/i);
  if (examMatch) return `${lvl}:EXAM_${examMatch[1]}`;
  const dictMatch = hay.match(/\bdictation\s*(\d+)\b/i);
  if (dictMatch) return `${lvl}:DICT_${dictMatch[1]}`;
  return `${lvl}:FOLDER_${g.folder}`;
}

const state = {
  user: null,
  games: [],
  dailyQuestFolder: null,
  activeSubject: detectActiveSubject(),
  activeClass: "All",
  activeTrack: "All Tracks",
  activeSciHumFilter: "全部",
  hideCleared: false,
  liveSession: null
};

initNeonBackground("neonBgCanvas");
const audio = createArcadeAudio();

const wordwall = createWordwallController({
  getUser: () => state.user,
  playSound: (name) => audio.play(name),
  onClaimSuccess: (game, data) => {
    if (typeof data?.points === "number" && state.user) {
      state.user.points = data.points;
    }
    const target = state.games.find((item) => item.folder === game.folder) || game;
    target.wordwallClaimedToday = true;
    if (!data?.alreadyClaimed) {
      target.completed = true;
      target.plays = Number.isFinite(Number(data?.plays)) ? Number(data.plays) : (target.plays || 0) + 1;
      target.bestScore = Math.max(target.bestScore || 0, Number(data?.bestScore ?? data?.pointsAwarded ?? 0));
    }
    renderTopHeader();
    renderStageCards();
  }
});

let bannerTimer = null;
function showBanner(message) {
  const el = document.getElementById("stagesAlert");
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    el.classList.add("hidden");
  }, 5200);
}

function isAdminUser() {
  const role = String(state.user?.role || "").trim().toLowerCase();
  const cls = String(state.user?.class || "").trim().toLowerCase();
  return role === "admin" || role === "teacher" || cls === "staff";
}

function isClass3Student() {
  if (isAdminUser()) return false;
  return /^3/i.test(String(state.user?.class || "").trim());
}

function isLockedByActiveLiveSession() {
  return Boolean(
    state.user &&
      !isAdminUser() &&
      state.liveSession?.active &&
      state.liveSession?.room?.pin
  );
}

function navigateToLiveStage() {
  const pin = state.liveSession?.active ? state.liveSession?.room?.pin : "";
  if (pin) {
    window.location.href = `/live.html?pin=${encodeURIComponent(pin)}`;
    return;
  }
  window.location.href = "/live.html";
}

function syncDailyQuestAvoidPinned() {
  const isAdmin = isAdminUser();
  const pinnedGames = state.games.filter(
    (g) => g.pinned && (g.accessible !== false || isAdmin) && (!g.locked || isAdmin)
  );
  if (pinnedGames.length === 0) return;
  const pinnedFolders = new Set(pinnedGames.map((g) => g.folder));
  const pinnedUnits = new Set(pinnedGames.map((g) => getClientStageUnitKey(g)));
  const dailyGame = state.games.find(
    (g) => g.folder === state.dailyQuestFolder && (g.accessible !== false || isAdmin)
  );
  if (
    dailyGame &&
    (pinnedFolders.has(dailyGame.folder) || pinnedUnits.has(getClientStageUnitKey(dailyGame)))
  ) {
    const targetLvl = isClass3Student() ? "3A" : "4A";
    const altPool = state.games.filter(
      (g) =>
        g.track !== "Tools" &&
        !g.isWordwall &&
        (g.accessible !== false || isAdmin) &&
        (!g.locked || isAdmin) &&
        (!g.classLevel || g.classLevel === targetLvl) &&
        !pinnedFolders.has(g.folder) &&
        !pinnedUnits.has(getClientStageUnitKey(g))
    );
    const replacement = altPool.find((g) => !g.completed) || altPool[0];
    if (replacement) {
      state.dailyQuestFolder = replacement.folder;
      state.games.forEach((g) => {
        g.isDailyQuest = g.folder === replacement.folder;
      });
    }
  }
}

function renderTopHeader() {
  const isHum = state.activeSubject === "人文科學";
  document.body.classList.toggle("subject-humanities", isHum);
  document.title = isHum
    ? "SLSJ English Arcade — 人文科學專題挑戰"
    : "SLSJ English Arcade — English Stages";

  paintPixelIcon(document.getElementById("stagesSubjectIcon"), isHum ? "globe" : "book");
  paintPixelIcon(document.getElementById("stagesCoinIcon"), "coin");

  const titleEl = document.getElementById("stagesPageTitle");
  if (titleEl) {
    titleEl.textContent = isHum
      ? "人文科學專題挑戰"
      : "English Stages · Grammar, Proofreading, Vocabulary & Dictation";
  }

  const engSwitch = document.getElementById("switchEnglishLink");
  const humSwitch = document.getElementById("switchHumanitiesLink");
  engSwitch?.classList.toggle("active-eng", !isHum);
  humSwitch?.classList.toggle("active-hum", isHum);

  const u = state.user;
  const is3A = isClass3Student();
  const isAdmin = isAdminUser();

  if (u) {
    const rawClass = String(u.class || "").trim();
    const rawNum = u.class_number != null ? String(u.class_number).trim() : "";
    const isStaffMeta =
      isAdmin ||
      rawClass.toLowerCase() === "staff" ||
      rawClass.toLowerCase() === "admin" ||
      rawNum.toLowerCase() === "admin";

    document.getElementById("stagesUserName").textContent = u.display_name || u.login_id || "Player";
    document.getElementById("stagesUserClass").textContent = isStaffMeta
      ? "Staff"
      : `${rawClass || "Student"}${rawNum ? ` No. ${rawNum}` : ""}`;
    document.getElementById("stagesUserPoints").textContent = Number(u.points ?? 0).toLocaleString();
    document.getElementById("stagesAdminBadge")?.classList.toggle("hidden", !isAdmin);
  }

  const clearedEl = document.getElementById("stagesClearedPill");
  if (clearedEl) {
    if (isHum) {
      const sciGames = state.games.filter((g) => g.subject === "人文科學");
      const sciCleared = sciGames.filter((g) => g.completed).length;
      clearedEl.textContent = is3A ? "4A Exclusive" : `${sciCleared} / ${sciGames.length} Cleared`;
    } else {
      const engGames = state.games.filter(
        (g) => g.subject === "English" && (!is3A || g.classLevel === "3A") && (g.accessible !== false || isAdmin)
      );
      const engCleared = engGames.filter((g) => g.completed).length;
      clearedEl.textContent = `${engCleared} / ${engGames.length} Cleared`;
    }
  }
}

function renderFilters() {
  const classBar = document.getElementById("classTabBar");
  const trackBar = document.getElementById("trackTabBar");
  const sepEl = document.getElementById("stageToolbarSep");
  const hideClearedBtn = document.getElementById("hideClearedToggleBtn");
  if (!classBar || !trackBar) return;

  classBar.innerHTML = "";
  trackBar.innerHTML = "";
  if (hideClearedBtn) {
    hideClearedBtn.classList.toggle("active", Boolean(state.hideCleared));
    hideClearedBtn.setAttribute("aria-pressed", String(Boolean(state.hideCleared)));
  }

  if (state.activeSubject === "人文科學") {
    trackBar.classList.add("hidden");
    sepEl?.classList.add("hidden");
    SCIHUM_CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab${cat === state.activeSciHumFilter ? " active" : ""}`;
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        audio.play("click");
        state.activeSciHumFilter = cat;
        renderFilters();
        renderStageCards();
      });
      classBar.appendChild(btn);
    });
    return;
  }

  trackBar.classList.remove("hidden");
  sepEl?.classList.remove("hidden");
  const classTabs = isClass3Student() ? ["P.3"] : ENGLISH_CLASS_CATEGORIES;
  classTabs.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${cat === state.activeClass ? " active" : ""}`;
    btn.textContent = cat;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeClass = cat;
      renderFilters();
      renderStageCards();
    });
    classBar.appendChild(btn);
  });

  const trackTabs = isClass3Student()
    ? ["All Tracks", "Dictation", "Reading", "Exam Revision", "Grammar & Tenses", "Vocabulary"]
    : ENGLISH_TRACK_CATEGORIES;
  trackTabs.forEach((track) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab track-tab${track === state.activeTrack ? " active" : ""}`;
    btn.textContent = track;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeTrack = track;
      renderFilters();
      renderStageCards();
    });
    trackBar.appendChild(btn);
  });
}

function renderStageCards() {
  const grid = document.getElementById("gameGrid");
  if (!grid) return;
  const q = (document.getElementById("searchBox")?.value || "").trim().toLowerCase();
  const isAdmin = isAdminUser();

  const filtered = state.games.filter((g) => {
    if (g.subject !== state.activeSubject) return false;
    if (state.hideCleared && g.completed) return false;
    if (state.activeSubject === "English") {
      if (isClass3Student() && g.classLevel !== "3A") return false;
      const matchClass =
        state.activeClass === "All" ||
        g.tag === state.activeClass ||
        (g.track === "Tools" &&
          ((state.activeClass === "P.4" && g.classLevel === "4A") ||
            (state.activeClass === "P.3" && g.classLevel === "3A")));
      const matchTrack = state.activeTrack === "All Tracks" || g.track === state.activeTrack;
      if (!matchClass || !matchTrack) return false;
    } else {
      const matchSciHum = state.activeSciHumFilter === "全部" || g.tag === state.activeSciHumFilter;
      if (!matchSciHum) return false;
    }
    return (
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.desc.toLowerCase().includes(q) ||
      g.track.toLowerCase().includes(q) ||
      g.tag.toLowerCase().includes(q)
    );
  });

  grid.innerHTML = "";

  if (state.activeSubject === "人文科學" && isClass3Student()) {
    const notice = document.createElement("div");
    notice.className = "banner-alert";
    notice.style.gridColumn = "1 / -1";
    notice.textContent = "Class 3A 同學只可遊玩 3A 遊戲，人文科學 4A 遊戲只限 4A 班開放。";
    grid.appendChild(notice);
  }

  if (filtered.length === 0) {
    const msg = document.createElement("div");
    msg.style.color = "var(--text-muted)";
    msg.style.padding = "12px 4px";
    msg.textContent = "No games match that filter yet.";
    grid.appendChild(msg);
    return;
  }

  filtered.forEach((g) => {
    const restrictedForStudent = g.accessible === false && !isAdmin;
    const lockedByLive = isLockedByActiveLiveSession();
    const lockedForStudent = (g.locked || restrictedForStudent || lockedByLive) && !isAdmin;
    const isVisuallyLocked = Boolean(g.locked || lockedForStudent);
    const neonTrackClass = TRACK_NEON_CLASSES[g.track] || TRACK_NEON_CLASSES[g.tag] || "";
    const isWordwall = Boolean(g.isWordwall && g.embedUrl);
    const isDaily = Boolean(g.isDailyQuest || (state.dailyQuestFolder && g.folder === state.dailyQuestFolder));

    const card = document.createElement("a");
    card.className = [
      "card",
      neonTrackClass,
      isWordwall ? "wordwall-card" : "",
      isDaily ? "daily-card" : "",
      g.pinned ? "pinned-card" : "",
      lockedForStudent ? "locked" : g.locked && isAdmin ? "admin-locked" : ""
    ]
      .filter(Boolean)
      .join(" ");
    card.href = lockedForStudent || isWordwall ? "#" : `/${g.folder}/`;

    if (isDaily) {
      const dailyRibbon = document.createElement("span");
      dailyRibbon.className = "card-daily-ribbon display-font";
      dailyRibbon.textContent = "2x DAILY";
      card.appendChild(dailyRibbon);
    }

    if (lockedForStudent) {
      card.addEventListener("click", (e) => {
        e.preventDefault();
        audio.play("error");
        if (lockedByLive) {
          showBanner("LOCKED DURING LIVE SESSION — Returning to Live Room...");
          navigateToLiveStage();
          return;
        }
        showBanner(
          restrictedForStudent
            ? `"${g.title}" is only available for Class 4A.`
            : `"${g.title}" is currently locked by your teacher.`
        );
      });
    } else if (isWordwall) {
      card.addEventListener("pointerenter", () => audio.play("hover"));
      card.addEventListener("click", (e) => {
        e.preventDefault();
        audio.play("portal");
        wordwall.open(g);
      });
    } else {
      card.addEventListener("pointerenter", () => audio.play("hover"));
      card.addEventListener("click", () => audio.play("click"));
    }

    const top = document.createElement("div");
    const stageRow = document.createElement("div");
    stageRow.className = "card-stage-row display-font";
    const stageNum = document.createElement("span");
    stageNum.className = "card-unit-code";
    stageNum.textContent = formatCardUnitHeader(g);

    const stageLed = document.createElement("span");
    stageLed.className = "card-status-slot stage-led-indicator";
    const ledPip = document.createElement("span");
    ledPip.className = "stage-led-pip";
    if (isVisuallyLocked) {
      stageLed.style.color = "var(--neon-red)";
      stageLed.append(ledPip, document.createTextNode("LOCKED"));
    } else if (isWordwall && g.wordwallClaimedToday) {
      stageLed.style.color = "var(--neon-green)";
      stageLed.append(ledPip, document.createTextNode("CLAIMED TODAY"));
    } else if (g.completed) {
      stageLed.style.color = "var(--neon-green)";
      stageLed.append(ledPip, document.createTextNode("CLEARED"));
    } else {
      stageLed.style.color = "var(--neon-cyan)";
      stageLed.append(ledPip, document.createTextNode("READY"));
    }
    stageRow.append(stageNum, stageLed);

    const badges = document.createElement("div");
    badges.className = "card-badges";
    const clsTag = document.createElement("span");
    clsTag.className = "tag";
    clsTag.textContent = g.tag;
    badges.appendChild(clsTag);

    const trackTag = document.createElement("span");
    trackTag.className = "tag track";
    trackTag.textContent = g.track;
    badges.appendChild(trackTag);

    if (isWordwall) {
      const wwTag = document.createElement("span");
      wwTag.className = "tag ww-card-chip";
      wwTag.append(createWordwallCardIconCanvas(), document.createTextNode("WORDWALL"));
      badges.appendChild(wwTag);
    }

    if (g.pinned) {
      const pinTag = document.createElement("span");
      pinTag.className = "tag pinned";
      pinTag.textContent = "PINNED";
      badges.appendChild(pinTag);
    }

    if (restrictedForStudent) {
      const restrictTag = document.createElement("span");
      restrictTag.className = "tag locked";
      restrictTag.textContent = "4A ONLY";
      badges.appendChild(restrictTag);
    }

    const title = document.createElement("h3");
    title.textContent = g.title;
    const desc = document.createElement("p");
    desc.textContent = g.desc;
    top.append(stageRow, badges, title, desc);

    const footer = document.createElement("div");
    footer.className = "card-footer";
    const status = document.createElement("span");
    status.className = "card-footer-status";
    const playsCount = Math.max(g.completed ? 1 : 0, Number(g.plays) || 0);
    if (g.completed) {
      status.classList.add("cleared-badge");
      const clearedText =
        g.bestScore > 0
          ? `Cleared ${playsCount}x · Best ${g.bestScore.toLocaleString()}`
          : `Cleared ${playsCount}x`;
      status.textContent =
        isWordwall && g.wordwallClaimedToday ? `Claimed · ${clearedText}` : clearedText;
    } else if (isWordwall && g.wordwallClaimedToday) {
      status.classList.add("cleared-badge");
      status.textContent = "Claimed Today";
    } else if (g.bestScore > 0) {
      status.classList.add("best-badge");
      status.textContent =
        playsCount > 0
          ? `Played ${playsCount}x · Best ${g.bestScore.toLocaleString()}`
          : `Best ${g.bestScore.toLocaleString()}`;
    } else if (playsCount > 0) {
      status.textContent = `Played ${playsCount}x`;
    } else if (isWordwall) {
      status.textContent = "+10 to +25 Coins";
    } else {
      status.textContent = "Insert Coin";
    }

    const rightWrap = document.createElement("span");
    if (!lockedForStudent) {
      rightWrap.className = "play-prompt display-font";
      rightWrap.textContent = "LAUNCH ->";
    }
    footer.append(status, rightWrap);

    card.append(top, footer);
    grid.appendChild(card);
  });
}

function syncLiveLockoutUi() {
  const locked = isLockedByActiveLiveSession();
  document.getElementById("liveHubLockoutCard")?.classList.toggle("hidden", !locked);
  document.getElementById("stagesBrowserArea")?.classList.toggle("live-locked-section", locked);
  if (locked) {
    document.getElementById("wordwallModal")?.classList.add("hidden");
  }
  if (state.user) {
    renderStageCards();
  }
}

function switchSubjectInPlace(nextSubject, nextPath) {
  if (isLockedByActiveLiveSession()) {
    audio.play("error");
    navigateToLiveStage();
    return;
  }
  audio.play("portal");
  state.activeSubject = nextSubject;
  if (nextSubject === "English") {
    if (isClass3Student()) state.activeClass = "P.3";
    state.activeTrack = "All Tracks";
  } else {
    state.activeSciHumFilter = "全部";
  }
  if (window.location.pathname !== nextPath) {
    window.history.pushState({ subject: nextSubject }, "", nextPath);
  }
  renderTopHeader();
  renderFilters();
  renderStageCards();
}

async function bootStageBrowser() {
  paintLivePixelIcon(document.getElementById("liveHubLockCanvas"), "lock", 4);
  renderTopHeader();

  try {
    const res = await fetch("/api/hub", {
      credentials: "same-origin",
      cache: "no-store"
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data?.user) {
      const nextTarget = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/?next=${nextTarget}`);
      return;
    }

    state.user = data.user;
    window.__arcadeUser = data.user;
    persistTelexSessionSnapshot(data.user);
    state.games = Array.isArray(data.games) ? data.games : [];
    state.dailyQuestFolder = data.dailyQuestFolder || null;

    const cls = String(state.user.class || "").trim();
    if (isAdminUser()) {
      state.activeClass = "All";
    } else if (/^3/i.test(cls)) {
      state.activeClass = "P.3";
    } else if (/^4/i.test(cls)) {
      state.activeClass = "P.4";
    } else {
      state.activeClass = "All";
    }

    syncDailyQuestAvoidPinned();

    document.getElementById("stagesLoadingMsg")?.classList.add("hidden");
    document.getElementById("gameGrid")?.classList.remove("hidden");

    renderTopHeader();
    renderFilters();
    renderStageCards();

    if (!isAdminUser()) {
      window.__triggerLiveWatchdogCheck?.();
    }
  } catch {
    const loadingEl = document.getElementById("stagesLoadingMsg");
    if (loadingEl) {
      loadingEl.textContent = "NETWORK ERROR — TAP BACK TO HUB OR RELOAD PAGE.";
    }
  }
}

document.getElementById("searchBox")?.addEventListener("input", renderStageCards);

document.getElementById("hideClearedToggleBtn")?.addEventListener("click", () => {
  audio.play("click");
  state.hideCleared = !state.hideCleared;
  renderFilters();
  renderStageCards();
});

document.getElementById("switchEnglishLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  switchSubjectInPlace("English", "/english");
});

document.getElementById("switchHumanitiesLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  switchSubjectInPlace("人文科學", "/humanities");
});

window.addEventListener("popstate", () => {
  state.activeSubject = detectActiveSubject();
  renderTopHeader();
  renderFilters();
  renderStageCards();
});

document.getElementById("liveHubReturnBtn")?.addEventListener("click", (e) => {
  e.preventDefault();
  audio.play("portal");
  navigateToLiveStage();
});

if (window.__liveActiveState) {
  state.liveSession = window.__liveActiveState;
}

window.addEventListener("live:status", (e) => {
  state.liveSession = e.detail || null;
  syncLiveLockoutUi();
});

bootStageBrowser();
