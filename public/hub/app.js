import { initNeonBackground } from "./bg-canvas.js";
import { createArcadeAudio } from "./audio-fx.js";

const ENGLISH_CLASS_CATEGORIES = ["All", "4A", "3A", "Tools"];
const ENGLISH_TRACK_CATEGORIES = ["All Tracks", "Exam Revision", "Grammar & Tenses", "Vocabulary", "Tools"];
const SCIHUM_CATEGORIES = ["全部", "人文", "科學"];
const SHOP_FILTERS = [
  { id: "all", label: "All Gear" },
  { id: "avatar", label: "Avatars" },
  { id: "frame", label: "Neon Frames" },
  { id: "title", label: "Titles" },
  { id: "badge", label: "Dex Badges" }
];

const TRACK_NEON_CLASSES = {
  "Exam Revision": "neon-exam",
  "Grammar & Tenses": "neon-grammar",
  Vocabulary: "neon-vocab",
  "人文": "neon-hum",
  "科學": "neon-sci",
  Tools: "neon-tools"
};

const bg = initNeonBackground("neonBgCanvas");
const audio = createArcadeAudio();

const state = {
  user: null,
  games: [],
  comingSoon: [],
  shopItems: [],
  ownedIds: [],
  dailyQuestFolder: null,
  activeSubject: null,
  activeClass: "All",
  activeTrack: "All Tracks",
  activeSciHumFilter: "全部",
  activeView: "home",
  activeShopFilter: "all",
  adminClassFilter: "All",
  leaderboard: null,
  adminOverview: null
};

let bannerTimer = null;

function syncControlButtons() {
  const sfxBtn = document.getElementById("soundToggleBtn");
  if (sfxBtn) {
    sfxBtn.textContent = audio.isMuted() ? "🔇 Muted" : "🔊 SFX";
  }
  const fxOn = bg.isEnabled();
  document.body.classList.toggle("fx-off", !fxOn);
  const fxBtn = document.getElementById("fxToggleBtn");
  if (fxBtn) {
    fxBtn.textContent = fxOn ? "✨ FX On" : "✨ FX Off";
  }
}

function showBanner(msg, autoHide = true) {
  const el = document.getElementById("hubAlert");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(bannerTimer);
  if (autoHide) {
    bannerTimer = setTimeout(() => el.classList.add("hidden"), 5200);
  }
}

function getSafeNextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.startsWith("/api/")) {
    return null;
  }
  try {
    const parsed = new URL(next, window.location.origin);
    if (parsed.origin !== window.location.origin || parsed.pathname.startsWith("//") || parsed.pathname.startsWith("/api/")) {
      return null;
    }
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return null;
  }
}

function findShopItem(id) {
  return state.shopItems.find((item) => item.id === id);
}

function isAdminUser() {
  return (state.user?.role || "").toLowerCase() === "admin";
}

function isClass3Student() {
  if (isAdminUser()) return false;
  return /^3/i.test((state.user?.class || "").trim());
}

function renderWelcomeHud() {
  const u = state.user;
  if (!u) return;
  document.getElementById("userName").textContent = u.display_name || u.login_id || "Player";
  document.getElementById("userClass").textContent = u.class || "Staff";
  document.getElementById("userPoints").textContent = (u.points ?? 0).toLocaleString();
  document.getElementById("userStreak").textContent = u.streak_days ?? 0;

  const isAdmin = isAdminUser();
  document.getElementById("adminBadge").classList.toggle("hidden", !isAdmin);
  document.getElementById("teacherNavBtn").classList.toggle("hidden", !isAdmin);

  const avatarItem = findShopItem(u.equipped_avatar);
  const frameItem = findShopItem(u.equipped_frame);
  const titleItem = findShopItem(u.equipped_title);
  const avatarBox = document.getElementById("avatarBox");
  avatarBox.textContent = avatarItem?.icon || "🕹️";
  avatarBox.className = `avatar-box ${frameItem?.cssClass || "frame-none"}`;
  document.getElementById("userTitlePill").textContent = `⚡ ${titleItem?.badgeText || "Arcade Explorer"}`;
}

function renderSubjectChooser() {
  const btnEng = document.getElementById("btnSubjectEnglish");
  const btnSci = document.getElementById("btnSubjectSciHum");
  const is3A = isClass3Student();
  const isAdmin = isAdminUser();

  btnEng.classList.toggle("active", state.activeSubject === "English");
  btnSci.classList.toggle("active", state.activeSubject === "人文科學");

  document.getElementById("subEnglishDesc").textContent = is3A
    ? "3A Grammar, Proofreading & Vocabulary Stages"
    : "3A & 4A Grammar, Proofreading & Vocabulary Stages";
  document.getElementById("subSciHumDesc").textContent = is3A
    ? "4A 人文及科學專題（只限 4A 班）"
    : "4A 人文及科學專題挑戰";

  const engGames = state.games.filter(
    (g) => g.subject === "English" && (!is3A || g.classLevel === "3A") && (g.accessible !== false || isAdmin)
  );
  const engCleared = engGames.filter((g) => g.completed).length;
  const engPct = engGames.length > 0 ? Math.round((engCleared / engGames.length) * 100) : 0;
  document.getElementById("engMeterFill").style.width = `${engPct}%`;
  document.getElementById("engMeterText").textContent = `${engCleared} / ${engGames.length} Cleared`;

  const sciGames = state.games.filter((g) => g.subject === "人文科學");
  const sciCleared = sciGames.filter((g) => g.completed).length;
  const sciPct = !is3A && sciGames.length > 0 ? Math.round((sciCleared / sciGames.length) * 100) : 0;
  document.getElementById("sciMeterFill").style.width = `${sciPct}%`;
  document.getElementById("sciMeterText").textContent = is3A
    ? "🔒 4A Exclusive"
    : `${sciCleared} / ${sciGames.length} Cleared`;

  document.getElementById("engEnterChip").textContent =
    state.activeSubject === "English" ? "● ACTIVE ZONE" : "ENTER ZONE ▸";
  document.getElementById("sciEnterChip").textContent =
    state.activeSubject === "人文科學" ? "● ACTIVE ZONE" : is3A ? "🔒 4A ZONE" : "ENTER ZONE ▸";

  document.getElementById("subjectGamesArea").classList.toggle("hidden", !state.activeSubject);
}

function selectSubject(subject) {
  state.activeSubject = subject;
  if (subject === "English") {
    if (isClass3Student()) {
      state.activeClass = "3A";
    }
    state.activeTrack = "All Tracks";
  } else if (subject === "人文科學") {
    state.activeSciHumFilter = "全部";
  }
  renderSubjectChooser();
  renderHomeFilters();
  renderGames();
}

function renderSpotlights() {
  const wrap = document.getElementById("spotlights");
  wrap.innerHTML = "";
  const isAdmin = isAdminUser();
  const pinnedGames = state.games.filter(
    (g) => g.pinned && (g.accessible !== false || isAdmin) && (!g.locked || isAdmin)
  );
  const dailyGame = state.games.find(
    (g) => g.folder === state.dailyQuestFolder && (g.accessible !== false || isAdmin)
  );

  if (pinnedGames.length > 0) {
    const firstPinned = pinnedGames[0];
    const card = document.createElement("div");
    card.className = "spotlight-card";
    const info = document.createElement("div");
    const kicker = document.createElement("span");
    kicker.className = "spotlight-kicker display-font";
    kicker.style.color = "var(--neon-cyan)";
    kicker.textContent = "📌 TEACHER'S PICK · TODAY'S LESSON";
    const title = document.createElement("strong");
    title.style.fontSize = "17px";
    title.textContent = firstPinned.title;
    const sub = document.createElement("div");
    sub.style.fontSize = "13px";
    sub.style.color = "var(--text-soft)";
    sub.style.marginTop = "3px";
    sub.textContent =
      pinnedGames.length > 1
        ? `${firstPinned.desc} (+${pinnedGames.length - 1} more pinned)`
        : firstPinned.desc;
    info.append(kicker, title, sub);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "LAUNCH LESSON ▸";
    btn.addEventListener("pointerenter", () => audio.play("hover"));
    btn.addEventListener("click", () => {
      audio.play("portal");
      window.location.assign(`/${firstPinned.folder}/`);
    });
    card.append(info, btn);
    wrap.appendChild(card);
  }

  if (dailyGame) {
    const card = document.createElement("div");
    card.className = "spotlight-card daily";
    const info = document.createElement("div");
    const kicker = document.createElement("span");
    kicker.className = "spotlight-kicker display-font";
    kicker.style.color = "var(--neon-gold)";
    kicker.textContent = "⚡ DAILY NEON QUEST · 2× COINS TODAY";
    const title = document.createElement("strong");
    title.style.fontSize = "17px";
    title.textContent = dailyGame.title;
    const sub = document.createElement("div");
    sub.style.fontSize = "13px";
    sub.style.color = "#fef08a";
    sub.style.marginTop = "3px";
    sub.textContent = `${dailyGame.desc} — First clear today awards double points!`;
    info.append(kicker, title, sub);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-gold";
    btn.textContent = "PLAY 2× QUEST ▸";
    btn.addEventListener("pointerenter", () => audio.play("hover"));
    btn.addEventListener("click", () => {
      audio.play("portal");
      window.location.assign(`/${dailyGame.folder}/`);
    });
    card.append(info, btn);
    wrap.appendChild(card);
  }
}

function renderHomeFilters() {
  const classBar = document.getElementById("classTabBar");
  const trackBar = document.getElementById("trackTabBar");
  classBar.innerHTML = "";
  trackBar.innerHTML = "";
  if (!state.activeSubject) return;

  if (state.activeSubject === "人文科學") {
    trackBar.classList.add("hidden");
    SCIHUM_CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab${cat === state.activeSciHumFilter ? " active" : ""}`;
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        audio.play("click");
        state.activeSciHumFilter = cat;
        renderHomeFilters();
        renderGames();
      });
      classBar.appendChild(btn);
    });
    return;
  }

  trackBar.classList.remove("hidden");
  const classTabs = isClass3Student() ? ["3A"] : ENGLISH_CLASS_CATEGORIES;
  classTabs.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${cat === state.activeClass ? " active" : ""}`;
    btn.textContent = cat === "All" ? "All (4A & 3A)" : cat;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeClass = cat;
      renderHomeFilters();
      renderGames();
    });
    classBar.appendChild(btn);
  });

  const trackTabs = isClass3Student()
    ? ["All Tracks", "Exam Revision", "Grammar & Tenses", "Vocabulary"]
    : ENGLISH_TRACK_CATEGORIES;
  trackTabs.forEach((track) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab track-tab${track === state.activeTrack ? " active" : ""}`;
    btn.textContent = track;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeTrack = track;
      renderHomeFilters();
      renderGames();
    });
    trackBar.appendChild(btn);
  });
}

function renderGames() {
  const csGrid = document.getElementById("comingSoonGrid");
  csGrid.innerHTML = "";
  state.comingSoon.forEach((item) => {
    const card = document.createElement("div");
    card.className = "roadmap-card";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = `${item.tag} · ${item.track}`;
    const h4 = document.createElement("h4");
    h4.textContent = item.title;
    const p = document.createElement("p");
    p.textContent = item.desc;
    card.append(tag, h4, p);
    csGrid.appendChild(card);
  });

  if (!state.activeSubject) return;

  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const isAdmin = isAdminUser();

  // Preserve exact curriculum catalog ordering — filter only, never re-sort
  const filtered = state.games.filter((g) => {
    if (g.subject !== state.activeSubject) return false;
    if (state.activeSubject === "English") {
      if (isClass3Student() && g.classLevel !== "3A") return false;
      const matchClass = state.activeClass === "All" || g.tag === state.activeClass;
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

  const grid = document.getElementById("gameGrid");
  grid.innerHTML = "";

  if (state.activeSubject === "人文科學" && isClass3Student()) {
    const notice = document.createElement("div");
    notice.className = "banner-alert";
    notice.style.gridColumn = "1 / -1";
    notice.textContent = "🔒 Class 3A 同學只可遊玩 3A 遊戲，人文科學 4A 遊戲只限 4A 班開放。";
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

  filtered.forEach((g, idx) => {
    const restrictedForStudent = g.accessible === false && !isAdmin;
    const lockedForStudent = (g.locked || restrictedForStudent) && !isAdmin;
    const neonTrackClass = TRACK_NEON_CLASSES[g.track] || TRACK_NEON_CLASSES[g.tag] || "";

    const card = document.createElement("a");
    card.className = [
      "card",
      neonTrackClass,
      g.isDailyQuest ? "daily-card" : "",
      g.pinned ? "pinned-card" : "",
      lockedForStudent ? "locked" : ""
    ]
      .filter(Boolean)
      .join(" ");
    card.href = lockedForStudent ? "#" : `/${g.folder}/`;

    if (lockedForStudent) {
      card.addEventListener("click", (e) => {
        e.preventDefault();
        audio.play("error");
        showBanner(
          restrictedForStudent
            ? `🔒 "${g.title}" is only available for Class 4A.`
            : `🔒 "${g.title}" is currently locked by your teacher.`
        );
      });
    } else {
      card.addEventListener("pointerenter", () => audio.play("hover"));
      card.addEventListener("click", () => audio.play("click"));
    }

    const top = document.createElement("div");

    const stageRow = document.createElement("div");
    stageRow.className = "card-stage-row display-font";
    const stageNum = document.createElement("span");
    stageNum.textContent = `STAGE ${String(idx + 1).padStart(2, "0")}`;
    const stageLed = document.createElement("span");
    if (lockedForStudent) {
      stageLed.style.color = "var(--neon-red)";
      stageLed.textContent = "● LOCKED";
    } else if (g.completed) {
      stageLed.style.color = "var(--neon-green)";
      stageLed.textContent = "● CLEARED";
    } else {
      stageLed.style.color = "var(--neon-cyan)";
      stageLed.textContent = "● READY";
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

    if (g.pinned) {
      const pinTag = document.createElement("span");
      pinTag.className = "tag pinned";
      pinTag.textContent = "📌 PINNED";
      badges.appendChild(pinTag);
    }
    if (g.isDailyQuest) {
      const dqTag = document.createElement("span");
      dqTag.className = "tag daily";
      dqTag.textContent = "⚡ 2× DAILY";
      badges.appendChild(dqTag);
    }
    if (restrictedForStudent) {
      const restrictTag = document.createElement("span");
      restrictTag.className = "tag locked";
      restrictTag.textContent = "🔒 4A ONLY";
      badges.appendChild(restrictTag);
    } else if (g.locked) {
      const lockTag = document.createElement("span");
      lockTag.className = "tag locked";
      lockTag.textContent = isAdmin ? "🔒 LOCKED (ADMIN)" : "🔒 LOCKED";
      badges.appendChild(lockTag);
    }

    const title = document.createElement("h3");
    title.textContent = g.title;
    const desc = document.createElement("p");
    desc.textContent = g.desc;
    top.append(stageRow, badges, title, desc);

    const footer = document.createElement("div");
    footer.className = "card-footer";
    const status = document.createElement("span");
    if (g.completed) {
      status.className = "cleared-badge";
      status.textContent = `✓ Cleared (${g.plays}×)`;
    } else {
      status.textContent = g.plays > 0 ? `Played ${g.plays}×` : "Insert Coin";
    }

    const rightWrap = document.createElement("span");
    if (g.bestScore > 0) {
      rightWrap.className = "best-badge";
      rightWrap.textContent = `Best: ${g.bestScore.toLocaleString()}`;
    } else if (!lockedForStudent) {
      rightWrap.className = "play-prompt display-font";
      rightWrap.textContent = "LAUNCH ▸";
    }
    footer.append(status, rightWrap);

    card.append(top, footer);
    grid.appendChild(card);
  });
}

function renderShop() {
  const filterBar = document.getElementById("shopFilterBar");
  filterBar.innerHTML = "";
  SHOP_FILTERS.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${f.id === state.activeShopFilter ? " active" : ""}`;
    btn.textContent = f.label;
    btn.addEventListener("click", () => {
      audio.play("click");
      state.activeShopFilter = f.id;
      renderShop();
    });
    filterBar.appendChild(btn);
  });

  const grid = document.getElementById("shopGrid");
  grid.innerHTML = "";
  const items = state.shopItems.filter(
    (item) => state.activeShopFilter === "all" || item.type === state.activeShopFilter
  );
  const userPts = state.user?.points ?? 0;

  items.forEach((item) => {
    const owned = state.ownedIds.includes(item.id);
    const equipped =
      (item.type === "avatar" && state.user?.equipped_avatar === item.id) ||
      (item.type === "frame" && state.user?.equipped_frame === item.id) ||
      (item.type === "title" && state.user?.equipped_title === item.id);

    const card = document.createElement("div");
    card.className = `shop-card${owned ? " owned" : ""}`;
    card.addEventListener("pointerenter", () => audio.play("hover"));

    const top = document.createElement("div");
    const icon = document.createElement("div");
    icon.className = "shop-icon";
    icon.textContent = item.icon;
    const typeTag = document.createElement("span");
    typeTag.className = "tag";
    typeTag.style.marginTop = "10px";
    typeTag.textContent = item.type.toUpperCase();
    const name = document.createElement("h3");
    name.style.margin = "9px 0 5px";
    name.textContent = item.name;
    const desc = document.createElement("p");
    desc.style.margin = "0";
    desc.style.color = "var(--text-soft)";
    desc.style.fontSize = "13px";
    desc.textContent = item.desc;
    top.append(icon, typeTag, name, desc);

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    if (!owned) {
      actionBtn.className = "btn-gold";
      actionBtn.textContent = `Unlock · 🪙 ${item.price}`;
      actionBtn.disabled = userPts < item.price;
      actionBtn.addEventListener("click", () => buyItem(item.id));
    } else if (item.type === "badge") {
      actionBtn.className = "btn-ghost";
      actionBtn.disabled = true;
      actionBtn.textContent = "✓ On Trophy Shelf";
    } else if (equipped) {
      actionBtn.className = "btn-green";
      actionBtn.disabled = true;
      actionBtn.textContent = "✓ Equipped";
    } else {
      actionBtn.className = "btn-ghost";
      actionBtn.textContent = "Equip Gear";
      actionBtn.addEventListener("click", () => equipItem(item.id));
    }

    card.append(top, actionBtn);
    grid.appendChild(card);
  });
}

async function buyItem(itemId) {
  audio.play("click");
  const res = await fetch("/api/shop/buy", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not purchase item.");
    return;
  }
  audio.play("coin");
  state.user.points = data.points;
  state.ownedIds = data.ownedIds;
  Object.assign(state.user, data.equipped);
  renderWelcomeHud();
  renderShop();
  showBanner(`🎉 Unlocked "${data.purchased.name}"!`);
}

async function equipItem(itemId) {
  audio.play("click");
  const res = await fetch("/api/shop/equip", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not equip item.");
    return;
  }
  Object.assign(state.user, data.equipped);
  renderWelcomeHud();
  renderShop();
}

function renderProfileShelf() {
  const box = document.getElementById("profileSummaryBox");
  const accessibleGames = isClass3Student()
    ? state.games.filter((g) => g.classLevel === "3A")
    : state.games;
  const clearedCount = accessibleGames.filter((g) => g.completed).length;
  const badges = state.shopItems.filter((item) => item.type === "badge");
  const unlockedBadgesCount = badges.filter((b) => state.ownedIds.includes(b.id)).length;
  box.innerHTML = "";

  const h3 = document.createElement("h3");
  h3.className = "display-font";
  h3.textContent = "PLAYER CAREER STATS";
  const stats = document.createElement("div");
  stats.style.display = "flex";
  stats.style.gap = "20px";
  stats.style.flexWrap = "wrap";
  stats.style.fontWeight = "800";

  const makeStat = (label, valText, color) => {
    const span = document.createElement("span");
    span.textContent = `${label}: `;
    const strong = document.createElement("strong");
    strong.style.color = color;
    strong.textContent = valText;
    span.appendChild(strong);
    return span;
  };

  stats.append(
    makeStat("🎮 Stages Cleared", `${clearedCount} / ${accessibleGames.length}`, "var(--neon-green)"),
    makeStat("🏅 Dex Badges", `${unlockedBadgesCount} / ${badges.length}`, "var(--neon-gold)"),
    makeStat("🔥 Login Streak", `${state.user?.streak_days ?? 0} days`, "#fdba74")
  );
  box.append(h3, stats);

  const grid = document.getElementById("trophyShelfGrid");
  grid.innerHTML = "";
  badges.forEach((b) => {
    const unlocked = state.ownedIds.includes(b.id);
    const card = document.createElement("div");
    card.className = `shelf-item${unlocked ? " unlocked" : " locked-badge"}`;
    const icon = document.createElement("div");
    icon.style.fontSize = "42px";
    icon.textContent = unlocked ? b.icon : "❔";
    const name = document.createElement("div");
    name.style.fontWeight = "900";
    name.style.marginTop = "10px";
    name.textContent = unlocked ? b.name : "Locked Dex Card";
    const desc = document.createElement("div");
    desc.style.fontSize = "12.5px";
    desc.style.color = "var(--text-muted)";
    desc.style.marginTop = "4px";
    desc.textContent = unlocked ? b.desc : `Unlock in Shop (🪙 ${b.price} pts)`;
    card.append(icon, name, desc);
    grid.appendChild(card);
  });
}

async function loadLeaderboard() {
  const res = await fetch("/api/leaderboard", { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) return;
  state.leaderboard = data;
  state.user.points = data.userPoints;
  renderWelcomeHud();
  renderLeaderboard();
}

function renderLeaderboard() {
  const data = state.leaderboard;
  if (!data) return;

  const battleCard = document.getElementById("classBattleCard");
  const { total3A, count3A, total4A, count4A } = data.classBattle || {
    total3A: 0,
    count3A: 0,
    total4A: 0,
    count4A: 0
  };
  const sum = total3A + total4A;
  const pct3 = sum > 0 ? Math.round((total3A / sum) * 100) : 50;
  const pct4 = 100 - pct3;

  battleCard.innerHTML = "";
  const bTitle = document.createElement("div");
  bTitle.className = "pixel-font";
  bTitle.style.fontSize = "12px";
  bTitle.style.color = "var(--neon-gold)";
  bTitle.style.marginBottom = "12px";
  bTitle.textContent = "⚔️ 3A VS 4A NEON CLASS BATTLE";

  const labels = document.createElement("div");
  labels.className = "battle-labels";
  const l3 = document.createElement("span");
  l3.style.color = "var(--neon-cyan)";
  l3.textContent = `${total3A > total4A ? "👑 " : ""}Class 3A (${count3A} players): ${total3A.toLocaleString()} pts (${pct3}%)`;
  const l4 = document.createElement("span");
  l4.style.color = "var(--neon-pink)";
  l4.textContent = `${total4A > total3A ? "👑 " : ""}Class 4A (${count4A} players): ${total4A.toLocaleString()} pts (${pct4}%)`;
  labels.append(l3, l4);

  const track = document.createElement("div");
  track.className = "battle-bar-track";
  const fill3 = document.createElement("div");
  fill3.className = "battle-fill-3a";
  fill3.style.width = `${pct3}%`;
  const fill4 = document.createElement("div");
  fill4.className = "battle-fill-4a";
  fill4.style.width = `${pct4}%`;
  track.append(fill3, fill4);
  battleCard.append(bTitle, labels, track);

  const cols = document.getElementById("leaderboardCols");
  cols.innerHTML = "";
  const PODIUM = ["🥇", "🥈", "🥉"];

  const makeTopBox = (title, rows) => {
    const box = document.createElement("div");
    box.className = "panel-box";
    const h3 = document.createElement("h3");
    h3.className = "display-font";
    h3.textContent = title;
    const list = document.createElement("div");
    list.className = "rank-list";
    if (!rows || rows.length === 0) {
      const empty = document.createElement("div");
      empty.style.color = "var(--text-muted)";
      empty.textContent = "No scores yet.";
      list.appendChild(empty);
    } else {
      rows.forEach((entry, idx) => {
        const row = document.createElement("div");
        row.className = `rank-row${entry.isSelf ? " self" : ""}`;
        const left = document.createElement("span");
        const av = findShopItem(entry.equipped_avatar)?.icon || "🕹️";
        const rankBadge = PODIUM[idx] || `#${idx + 1}`;
        left.textContent = `${rankBadge} ${av} ${entry.display_name} (${entry.class})`;
        const right = document.createElement("strong");
        right.style.color = "var(--neon-gold)";
        right.textContent = `${(entry.points ?? 0).toLocaleString()} pts`;
        row.append(left, right);
        list.appendChild(row);
      });
    }
    box.append(h3, list);
    return box;
  };
  cols.append(makeTopBox("⚡ CLASS 3A TOP 10", data.class3ATop), makeTopBox("🔥 CLASS 4A TOP 10", data.class4ATop));

  const recent = document.getElementById("recentScoresList");
  recent.innerHTML = "";
  if (!data.recentScores || data.recentScores.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "var(--text-muted)";
    empty.textContent = "Play any game stage to start earning neon coins!";
    recent.appendChild(empty);
  } else {
    const gameMap = Object.fromEntries(state.games.map((g) => [g.folder, g.title]));
    data.recentScores.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "rank-row";
      const left = document.createElement("span");
      left.textContent = `${gameMap[entry.game] || entry.game}${entry.score > 0 ? ` (Score: ${entry.score.toLocaleString()})` : ""}`;
      const right = document.createElement("strong");
      right.style.color = entry.points_awarded >= 0 ? "var(--neon-green)" : "var(--neon-red)";
      right.textContent = `${entry.points_awarded >= 0 ? "+" : ""}${entry.points_awarded} pts`;
      row.append(left, right);
      recent.appendChild(row);
    });
  }
}

async function loadAdminOverview() {
  const res = await fetch("/api/admin/overview", { credentials: "same-origin", cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !data.ok) return;
  state.adminOverview = data;
  renderTeacherPanel();
}

function renderTeacherPanel() {
  const data = state.adminOverview;
  if (!data) return;

  // Numeric sort by class then class_number (1, 2, 3, ..., 10, 11, 20)
  const sortedStudents = data.students.slice().sort((a, b) => {
    const clsCmp = String(a.class || "").localeCompare(String(b.class || ""));
    if (clsCmp !== 0) return clsCmp;
    const na =
      a.class_number != null && String(a.class_number).trim() !== ""
        ? Number(a.class_number)
        : Number.MAX_SAFE_INTEGER;
    const nb =
      b.class_number != null && String(b.class_number).trim() !== ""
        ? Number(b.class_number)
        : Number.MAX_SAFE_INTEGER;
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return String(a.display_name || "").localeCompare(String(b.display_name || ""));
  });

  const select = document.getElementById("adminStudentSelect");
  const prevVal = select.value;
  select.innerHTML = "";
  sortedStudents.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s.login_id;
    const numPart = s.class_number != null ? ` #${s.class_number}` : "";
    opt.textContent = `${s.class || "—"}${numPart} ${s.display_name || s.login_id} (${s.points ?? 0} pts)`;
    select.appendChild(opt);
  });
  if (prevVal) select.value = prevVal;

  const gamesBody = document.getElementById("adminGamesBody");
  gamesBody.innerHTML = "";
  data.games.forEach((g) => {
    const tr = document.createElement("tr");
    const tdTitle = document.createElement("td");
    tdTitle.textContent = g.title;
    const tdClass = document.createElement("td");
    tdClass.textContent = g.tag;
    const tdTrack = document.createElement("td");
    tdTrack.textContent = g.track;

    const tdPin = document.createElement("td");
    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = `mini-btn ${g.pinned ? "btn-green" : "btn-ghost"}`;
    pinBtn.textContent = g.pinned ? "📌 Pinned" : "Pin";
    pinBtn.addEventListener("click", () => toggleGameSetting(g.folder, { pinned: !g.pinned }));
    tdPin.appendChild(pinBtn);

    const tdLock = document.createElement("td");
    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = `mini-btn ${g.locked ? "btn-red" : "btn-ghost"}`;
    lockBtn.textContent = g.locked ? "🔒 Locked" : "Unlocked";
    lockBtn.addEventListener("click", () => toggleGameSetting(g.folder, { locked: !g.locked }));
    tdLock.appendChild(lockBtn);

    tr.append(tdTitle, tdClass, tdTrack, tdPin, tdLock);
    gamesBody.appendChild(tr);
  });

  const progressByStudent = new Map();
  data.progress.forEach((p) => {
    const key = p.login_id.toLowerCase();
    if (!progressByStudent.has(key)) progressByStudent.set(key, []);
    progressByStudent.get(key).push(p);
  });

  const students = sortedStudents.filter((s) => {
    if (state.adminClassFilter === "All") return true;
    return (s.class || "").toUpperCase().startsWith(state.adminClassFilter);
  });

  document.getElementById("adminSummaryText").textContent = `Showing ${students.length} students · ${data.games.filter((g) => g.pinned).length} pinned · ${data.games.filter((g) => g.locked).length} locked.`;

  const gameTitles = Object.fromEntries(data.games.map((g) => [g.folder, g.title]));
  const tbody = document.getElementById("adminStudentsBody");
  tbody.innerHTML = "";
  students.forEach((s) => {
    const list = progressByStudent.get(s.login_id.toLowerCase()) || [];
    const cleared = list.filter((p) => p.completed_count > 0).length;
    const topPlayed = list
      .slice()
      .sort((a, b) => b.best_score - a.best_score || b.play_count - a.play_count)
      .slice(0, 3)
      .map((p) => `${gameTitles[p.game] || p.game}${p.best_score > 0 ? ` (${p.best_score})` : ""}`)
      .join(", ");

    const tr = document.createElement("tr");
    [
      s.class || "—",
      s.class_number ?? "—",
      s.display_name || s.login_id,
      `${s.points ?? 0} pts`,
      `${s.streak_days ?? 0}d`,
      `${cleared} / ${data.games.length}`,
      topPlayed || "—"
    ].forEach((val) => {
      const td = document.createElement("td");
      td.textContent = String(val);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

async function toggleGameSetting(game, patch) {
  audio.play("click");
  const res = await fetch("/api/admin/game-setting", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ game, ...patch })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Could not update game setting.");
    return;
  }
  await Promise.all([loadHubData(), loadAdminOverview()]);
}

async function runAdminPoints(payload) {
  audio.play("click");
  const res = await fetch("/api/admin/points", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    audio.play("error");
    showBanner(data.error || "Failed to update points.");
    return;
  }
  audio.play("coin");
  showBanner("Updated student points.");
  await loadAdminOverview();
}

function switchView(view) {
  if (view === "home" && state.activeView === "home" && state.activeSubject) {
    state.activeSubject = null;
    renderSubjectChooser();
  }
  state.activeView = view;
  document.querySelectorAll("#mainNav .nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  ["home", "shop", "leaderboard", "profile", "teacher"].forEach((v) => {
    document.getElementById(`view-${v}`).classList.toggle("hidden", v !== view);
  });
  if (view === "shop") renderShop();
  if (view === "profile") renderProfileShelf();
  if (view === "leaderboard") loadLeaderboard();
  if (view === "teacher") loadAdminOverview();
}

function showLogin() {
  document.getElementById("loadingView").classList.add("hidden");
  document.getElementById("hubView").classList.add("hidden");
  document.getElementById("loginForm").classList.remove("hidden");
  const params = new URLSearchParams(window.location.search);
  const lockedGame = params.get("locked");
  const restrictedGame = params.get("restricted");
  const notice = document.getElementById("loginNotice");
  if (lockedGame) {
    notice.textContent = `🔒 "${lockedGame}" is currently locked by your teacher.`;
    notice.classList.remove("hidden");
  } else if (restrictedGame) {
    notice.textContent = `🔒 "${restrictedGame}" is only available for Class 4A.`;
    notice.classList.remove("hidden");
  }
}

async function loadHubData() {
  const res = await fetch("/api/hub", { credentials: "same-origin", cache: "no-store" });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok || !data?.ok || !data?.user) {
    return { ok: false, error: data?.error || `Hub error (${res.status})` };
  }

  const firstLoad = !state.user;
  state.user = data.user;
  state.games = data.games || [];
  state.comingSoon = data.comingSoon || [];
  state.shopItems = data.shopItems || [];
  state.ownedIds = data.ownedIds || [];
  state.dailyQuestFolder = data.dailyQuestFolder;

  if (firstLoad) {
    const cls = (state.user.class || "").trim();
    if ((state.user.role || "").toLowerCase() === "admin") {
      state.activeClass = "All";
    } else if (/^3/i.test(cls)) {
      state.activeClass = "3A";
    } else if (/^4/i.test(cls)) {
      state.activeClass = "4A";
    } else {
      state.activeClass = "All";
    }
  }

  document.getElementById("loadingView").classList.add("hidden");
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("hubView").classList.remove("hidden");

  renderWelcomeHud();
  renderSubjectChooser();
  renderSpotlights();
  renderHomeFilters();
  renderGames();

  if (data.streakAwardedToday > 0) {
    audio.play("coin");
    showBanner(`🔥 Daily Login Bonus! +${data.streakAwardedToday} pts added (${state.user.streak_days}-day streak)!`);
  }

  const params = new URLSearchParams(window.location.search);
  const lockedParam = params.get("locked");
  const restrictedParam = params.get("restricted");
  if (lockedParam) {
    showBanner(`🔒 "${lockedParam}" is currently locked by your teacher.`);
  } else if (restrictedParam) {
    showBanner(`🔒 "${restrictedParam}" is only available for Class 4A.`);
  }
  return { ok: true };
}

async function restoreSession() {
  try {
    const result = await loadHubData();
    if (result.ok) {
      const nextPath = getSafeNextPath();
      if (nextPath) {
        window.location.replace(nextPath);
        return;
      }
      return;
    }
  } catch {
    // Fall back to login form
  }
  showLogin();
}

// Wire interactive controls
document.getElementById("searchBox").addEventListener("input", renderGames);

document.getElementById("subjectChooser").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-subject]");
  if (!btn) return;
  audio.play("portal");
  selectSubject(btn.dataset.subject);
});

["btnSubjectEnglish", "btnSubjectSciHum"].forEach((id) => {
  document.getElementById(id)?.addEventListener("pointerenter", () => audio.play("hover"));
});

document.getElementById("soundToggleBtn").addEventListener("click", () => {
  audio.toggleMute();
  syncControlButtons();
});

document.getElementById("fxToggleBtn").addEventListener("click", () => {
  audio.play("click");
  bg.setEnabled(!bg.isEnabled());
  syncControlButtons();
});

document.getElementById("mainNav").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-view]");
  if (!btn) return;
  audio.play("click");
  switchView(btn.dataset.view);
});

document.getElementById("adminClassFilterBar").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-admin-class]");
  if (!btn) return;
  audio.play("click");
  state.adminClassFilter = btn.dataset.adminClass;
  document.querySelectorAll("#adminClassFilterBar .tab").forEach((el) => {
    el.classList.toggle("active", el.dataset.adminClass === state.adminClassFilter);
  });
  renderTeacherPanel();
});

document.getElementById("adminAwardBtn").addEventListener("click", () => {
  const loginId = document.getElementById("adminStudentSelect").value;
  const delta = Number(document.getElementById("adminDeltaInput").value);
  const reason = document.getElementById("adminReasonInput").value;
  if (!loginId) return;
  runAdminPoints({ action: "award", loginId, delta, reason });
});

document.getElementById("adminResetOneBtn").addEventListener("click", () => {
  const loginId = document.getElementById("adminStudentSelect").value;
  if (!loginId || !confirm(`Reset points for ${loginId} to 0?`)) return;
  runAdminPoints({ action: "reset_student", loginId });
});

document.getElementById("adminResetAllBtn").addEventListener("click", () => {
  if (!confirm("Reset ALL student points to 0 for a new term?")) return;
  runAdminPoints({ action: "reset_all" });
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  audio.play("click");
  const errorMsg = document.getElementById("errorMsg");
  const loginBtn = document.getElementById("loginBtn");
  errorMsg.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "AUTHENTICATING...";

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        loginId: document.getElementById("loginId").value,
        password: document.getElementById("password").value
      })
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok || !data?.ok) {
      audio.play("error");
      errorMsg.textContent = data?.error || `Login failed (${res.status}).`;
      return;
    }
    audio.play("portal");
    const nextPath = getSafeNextPath();
    if (nextPath) {
      window.location.assign(nextPath);
      return;
    }
    const hubResult = await loadHubData();
    if (!hubResult.ok) {
      audio.play("error");
      errorMsg.textContent = hubResult.error || "Unable to load arcade hub.";
    }
  } catch {
    audio.play("error");
    errorMsg.textContent = "Network error during login. Please try again.";
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "INSERT COIN · LOG IN";
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  audio.play("click");
  try {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
  } finally {
    window.location.replace("/");
  }
});

syncControlButtons();
restoreSession();
