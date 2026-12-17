// Homepage Teacher Inbox, Top-Bar Badge, Notification Toast & Admin Oversight Console
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

const POLL_INTERVAL_MS = 25000;
const CLASSES_LIST = ["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"];
const SESSION_USER_CACHE_KEY = "funeng_telex_user";
const TOAST_DISMISSED_KEY = "funeng_inbox_dismissed_v1";

const HKT_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Hong_Kong",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
});

export function formatHktDateTime(ms) {
  const ts = Number(ms);
  if (!Number.isFinite(ts) || ts <= 0) return "--";
  const parts = HKT_FORMATTER.formatToParts(new Date(ts));
  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  return `${map.day || "01"} ${map.month || "Jan"} ${map.year || "2026"}, ${map.hour || "00"}:${map.minute || "00"}`;
}

// 32-bit crisp pixel-art icon renderer (<canvas> with imageSmoothingEnabled = false, zero SVG/emojis)
const PIXEL_GRIDS = {
  envelope_unread: {
    pal: { K: "#090d16", G: "#f59e0b", Y: "#fef08a", W: "#fffbeb", S: "#b45309", R: "#ef4444" },
    rows: [
      "............",
      ".KKKKKKKKKK.",
      "KYYYYYYYYYYK",
      "KYKWWWWWWKYK",
      "KWWKWWWWKWWK",
      "KWWWKWWKWWWK",
      "KWWWWKKWWWWK",
      "KWWWWWWWWWWK",
      "KSSSSSSSSSSK",
      ".KKKKKKKKKK.",
      ".........RRR",
      ".........RRR"
    ]
  },
  envelope_read: {
    pal: { K: "#090d16", B: "#38bdf8", C: "#bae6fd", W: "#e2e8f0", S: "#64748b" },
    rows: [
      ".....KK.....",
      "...KKCCKK...",
      ".KKCCCCCCKK.",
      "KWWWWWWWWWWK",
      "KWKWWWWWWKWK",
      "KWWKWWWWKWWK",
      "KWWWKWWKWWWK",
      "KWWWWKKWWWWK",
      "KSSSSSSSSSSK",
      ".KKKKKKKKKK.",
      "............",
      "............"
    ]
  },
  telex: {
    pal: { K: "#090d16", P: "#f6f0dc", T: "#334155", C: "#d8cfb8", D: "#8f846c", G: "#22c55e", R: "#ef4444" },
    rows: [
      "..KKKKKKKK..",
      "..KPPPPPPK..",
      "..KPTTTTPK..",
      "..KPPPPPPK..",
      ".KKKKKKKKKK.",
      "KCCCCCCCCCCK",
      "KCGRCCCCCCCK",
      "KDDDDDDDDDDK",
      "KCCCCCCCCCCK",
      "KDDDDDDDDDDK",
      ".KKKKKKKKKK.",
      "............"
    ]
  },
  bell: {
    pal: { K: "#090d16", Y: "#fef08a", G: "#f59e0b", D: "#b45309" },
    rows: [
      ".....KK.....",
      "....KYYK....",
      "...KYYYYK...",
      "..KYYGGYYK..",
      "..KYGGGGYK..",
      "..KYGGGGYK..",
      ".KYYGGGGYYK.",
      "KGGGGGGGGGGK",
      "KDDDDDDDDDDK",
      ".KKKKKKKKKK.",
      "....KDDK....",
      ".....KK....."
    ]
  },
  reply_open: {
    pal: { K: "#090d16", G: "#4ade80", L: "#bbf7d0" },
    rows: [
      "............",
      "..KKKKKKKK..",
      ".KLLLLLLLLK.",
      ".KLGGGGGGGK.",
      ".KLGGGGGGGK.",
      ".KLGGGGGGGK.",
      "..KKKKGGGGK.",
      "....KKGGKK..",
      "...KKGKK....",
      "..KKKK......",
      "............",
      "............"
    ]
  },
  lock_closed: {
    pal: { K: "#090d16", S: "#94a3b8", L: "#cbd5e1", D: "#475569" },
    rows: [
      "....KKKK....",
      "...KLLLLK...",
      "...KL..LK...",
      "...KL..LK...",
      "..KKKKKKKK..",
      ".KSSSSSSSSK.",
      ".KSLLLLLLSK.",
      ".KSLDDDDLSK.",
      ".KSSSSSSSSK.",
      "..KKKKKKKK..",
      "............",
      "............"
    ]
  },
  compose: {
    pal: { K: "#090d16", C: "#38bdf8", W: "#f8fafc", Y: "#fbbf24", D: "#0284c7" },
    rows: [
      "........KK..",
      ".......KYYK.",
      "......KYYYK.",
      ".....KCCCCK.",
      "....KCCCCK..",
      "...KCCCCK...",
      "..KCCCCK....",
      ".KWWCCK.....",
      ".KWWWK......",
      "KKKK........",
      ".DDDDDDDDDD.",
      "............"
    ]
  },
  trash: {
    pal: { K: "#090d16", R: "#f87171", D: "#b91c1c", L: "#fecaca" },
    rows: [
      "....KKKK....",
      ".KKKKKKKKKK.",
      ".KLLLLLLLLK.",
      "..KKKKKKKK..",
      "..KRRRRRRK..",
      "..KRKRRKRK..",
      "..KRKRRKRK..",
      "..KRKRRKRK..",
      "..KRKRRKRK..",
      "..KDDDDDDK..",
      "...KKKKKK...",
      "............"
    ]
  }
};

export function createInboxPixelCanvas(iconName, scale = 2) {
  const spec = PIXEL_GRIDS[iconName] || PIXEL_GRIDS.telex;
  const cvs = document.createElement("canvas");
  cvs.width = 12 * scale;
  cvs.height = 12 * scale;
  cvs.className = "inbox-pixel-canvas";
  cvs.setAttribute("aria-hidden", "true");
  drawInboxPixelCanvas(cvs, iconName, scale);
  return cvs;
}

export function drawInboxPixelCanvas(cvs, iconName, scale = 2) {
  if (!cvs) return;
  const spec = PIXEL_GRIDS[iconName] || PIXEL_GRIDS.telex;
  cvs.width = 12 * scale;
  cvs.height = 12 * scale;
  const ctx = cvs.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  for (let y = 0; y < spec.rows.length; y += 1) {
    const row = spec.rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const color = spec.pal[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

export function persistTelexSessionSnapshot(user) {
  if (!user || !user.login_id) return;
  const payload = JSON.stringify({
    login_id: user.login_id,
    display_name: user.display_name || user.full_name || user.login_id,
    class: user.class || "",
    class_number: user.class_number ?? "",
    role: user.role || "student",
    points: Number(user.points ?? 0),
    saved_ms: Date.now()
  });
  try {
    sessionStorage.setItem(SESSION_USER_CACHE_KEY, payload);
  } catch {
    // ignore storage quota errors
  }
  try {
    localStorage.setItem(SESSION_USER_CACHE_KEY, payload);
  } catch {
    // ignore
  }
}

export function clearTelexSessionSnapshot() {
  try {
    sessionStorage.removeItem(SESSION_USER_CACHE_KEY);
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(SESSION_USER_CACHE_KEY);
  } catch {
    // ignore
  }
}

function loadDismissedToastMap() {
  try {
    const raw = sessionStorage.getItem(TOAST_DISMISSED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveDismissedToastMap(map) {
  try {
    sessionStorage.setItem(TOAST_DISMISSED_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function isAdminRole(user) {
  const r = String(user?.role || "").trim().toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

function audiencePillClass(targetType) {
  if (targetType === "all") return "inbox-pill inbox-pill-audience-all";
  if (targetType === "student") return "inbox-pill inbox-pill-audience-student";
  return "inbox-pill inbox-pill-audience-class";
}

export function createInboxController({
  getUser,
  getActiveView,
  onOpenAdminMessages,
  onNotify,
  playSound
} = {}) {
  const state = {
    messages: [],
    students: [],
    unreadCount: 0,
    viewerRole: "student",
    loading: false,
    loadedOnce: false,
    pollTimer: null,
    homeComposeOpen: false,
    adminFilterClass: "ALL",
    adminUnreadOnly: false,
    adminSearch: "",
    expandedThreads: new Map(), // messageId -> { loading, data }
    activeToastKey: null,
    activeToastMessage: null
  };

  const els = {
    topBtn: document.getElementById("topInboxBtn"),
    topIcon: document.getElementById("topInboxIcon"),
    topCount: document.getElementById("topInboxCount"),
    homeModal: document.getElementById("homeInboxModal"),
    homeAlertBar: document.getElementById("homeInboxAlertBar"),
    homeSection: document.getElementById("homeInboxSection"),
    toastHost: document.getElementById("inboxToastHost"),
    adminPane: document.getElementById("adminPaneMessages"),
    adminTabBadge: document.getElementById("adminMessagesTabBadge")
  };

  function openHomeModal() {
    if (els.homeModal) {
      els.homeModal.classList.remove("hidden");
    } else {
      els.homeSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function closeHomeModal() {
    els.homeModal?.classList.add("hidden");
  }

  if (els.topIcon) {
    drawInboxPixelCanvas(els.topIcon, "envelope_read", 2);
  }

  function sfx(name) {
    if (typeof playSound === "function") {
      playSound(name);
    }
  }

  function notify(msg) {
    if (typeof onNotify === "function") {
      onNotify(msg);
    }
  }

  function navigateToTelex(messageId) {
    const user = typeof getUser === "function" ? getUser() : null;
    if (user) {
      persistTelexSessionSnapshot(user);
    }
    sfx("click");
    window.location.assign(`/telex.html?id=${encodeURIComponent(String(messageId))}`);
  }

  function shouldPollNow() {
    if (document.hidden) return false;
    const user = typeof getUser === "function" ? getUser() : null;
    if (!user) return false;
    const view = typeof getActiveView === "function" ? getActiveView() : "home";
    return view === "home" || view === "teacher";
  }

  async function fetchInbox({ isPoll = false, forceStudents = false } = {}) {
    const user = typeof getUser === "function" ? getUser() : null;
    if (!user || state.loading) return;
    state.loading = true;

    try {
      const needStudents = isAdminRole(user) && (!state.students.length || forceStudents);
      const params = new URLSearchParams({
        login_id: String(user.login_id || ""),
        class: String(user.class || "")
      });
      if (isPoll && !needStudents) {
        params.set("poll", "1");
      }

      const res = await fetch(`/api/messages?${params.toString()}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        return;
      }

      state.viewerRole = data.viewerRole || (isAdminRole(user) ? "admin" : "student");
      state.messages = Array.isArray(data.messages) ? data.messages : [];
      state.unreadCount = Number(data.unreadCount) || 0;
      const studentsUpdated = Array.isArray(data.students);
      if (studentsUpdated) {
        state.students = data.students;
      }
      state.loadedOnce = true;

      renderTopBadge();
      renderHomepageInbox({ isPoll, studentsUpdated });
      if (isAdminRole(user)) {
        renderAdminMessagesPane({ isPoll, studentsUpdated });
      }
      evaluateStudentToast();
    } catch {
      // Ignore transient network hiccups during background poll
    } finally {
      state.loading = false;
    }
  }

  function renderTopBadge() {
    const count = state.unreadCount;
    if (els.topCount) {
      els.topCount.textContent = count > 99 ? "99+" : String(count);
      els.topCount.classList.toggle("hidden", count <= 0);
    }
    if (els.topBtn) {
      els.topBtn.classList.toggle("has-unread", count > 0);
      els.topBtn.title = count > 0 ? `Teacher Telex Inbox (${count} unread)` : "Teacher Telex Inbox";
      els.topBtn.setAttribute(
        "aria-label",
        count > 0 ? `Teacher Telex Inbox, ${count} unread` : "Teacher Telex Inbox"
      );
    }
    if (els.topIcon) {
      drawInboxPixelCanvas(els.topIcon, count > 0 ? "envelope_unread" : "envelope_read", 2);
    }
    if (els.adminTabBadge) {
      els.adminTabBadge.textContent = count > 0 ? ` (${count})` : "";
    }
  }

  function evaluateStudentToast() {
    const user = typeof getUser === "function" ? getUser() : null;
    if (!user || isAdminRole(user) || !els.toastHost) {
      clearToast();
      return;
    }

    const unreadList = state.messages.filter((m) => m.has_unread);
    if (!unreadList.length) {
      clearToast();
      return;
    }

    const dismissed = loadDismissedToastMap();
    const candidate = unreadList.find((m) => {
      const token = `${m.id}:${m.is_read}:${m.unread_reply_count}`;
      return !dismissed[token];
    });

    if (!candidate) {
      return;
    }

    const candidateKey = `${candidate.id}:${candidate.is_read}:${candidate.unread_reply_count}`;
    if (state.activeToastKey === candidateKey) {
      return;
    }

    state.activeToastKey = candidateKey;
    state.activeToastMessage = candidate;
    renderToast(candidate, candidateKey);
  }

  function clearToast() {
    state.activeToastKey = null;
    state.activeToastMessage = null;
    if (els.toastHost) {
      els.toastHost.innerHTML = "";
      els.toastHost.classList.add("hidden");
    }
  }

  function renderToast(msg, toastKey) {
    if (!els.toastHost) return;
    els.toastHost.innerHTML = "";
    els.toastHost.classList.remove("hidden");

    const card = document.createElement("div");
    card.className = "inbox-toast-card";
    card.setAttribute("role", "status");
    card.setAttribute("aria-live", "polite");

    const top = document.createElement("div");
    top.className = "inbox-toast-top";
    top.appendChild(createInboxPixelCanvas("bell", 2));

    const body = document.createElement("div");
    body.className = "inbox-toast-body";

    const kicker = document.createElement("div");
    kicker.className = "inbox-toast-kicker";
    kicker.textContent =
      msg.is_read === 1 && msg.unread_reply_count > 0
        ? "TELEX REPLY RECEIVED"
        : "INCOMING TEACHER TELEX";

    const title = document.createElement("div");
    title.className = "inbox-toast-title";
    title.textContent = `New Message from Teacher: ${msg.subject}`;

    const meta = document.createElement("div");
    meta.className = "inbox-toast-meta";
    meta.textContent = `From ${msg.sender_name} -- ${formatHktDateTime(msg.created_ms)} HKT`;

    body.append(kicker, title, meta);
    top.appendChild(body);

    const actions = document.createElement("div");
    actions.className = "inbox-toast-actions";

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "inbox-btn";
    dismissBtn.textContent = "Dismiss";
    dismissBtn.addEventListener("click", () => {
      const map = loadDismissedToastMap();
      map[toastKey] = 1;
      saveDismissedToastMap(map);
      clearToast();
    });

    const readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "inbox-btn inbox-btn-amber";
    readBtn.appendChild(createInboxPixelCanvas("telex", 1));
    const readSpan = document.createElement("span");
    readSpan.textContent = "Read Message";
    readBtn.appendChild(readSpan);
    readBtn.addEventListener("click", () => {
      const map = loadDismissedToastMap();
      map[toastKey] = 1;
      saveDismissedToastMap(map);
      navigateToTelex(msg.id);
    });

    actions.append(dismissBtn, readBtn);
    card.append(top, actions);
    els.toastHost.appendChild(card);
  }

  function buildComposeCard({ compact = false, onCreated } = {}) {
    const wrap = document.createElement("form");
    wrap.className = `inbox-compose-card${compact ? " inbox-compose-drawer" : ""}`;

    const head = document.createElement("div");
    head.className = "home-inbox-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "home-inbox-title-wrap";
    titleWrap.appendChild(createInboxPixelCanvas("compose", 2));
    const h3 = document.createElement("h3");
    h3.className = "home-inbox-title display-font";
    h3.textContent = "COMPOSE NEW TEACHER TELEX MESSAGE";
    titleWrap.appendChild(h3);
    head.appendChild(titleWrap);
    wrap.appendChild(head);

    const grid = document.createElement("div");
    grid.className = "inbox-compose-grid";

    // Target Type
    const targetGroup = document.createElement("div");
    targetGroup.className = "inbox-field-group";
    const targetLabel = document.createElement("label");
    targetLabel.className = "inbox-field-label";
    targetLabel.textContent = "Target Audience";
    const targetSelect = document.createElement("select");
    targetSelect.className = "inbox-select";
    [
      { val: "class", label: "Specific Class(es) (3A - 4C, 4D Hidden)" },
      { val: "all", label: "All Students (School-Wide)" },
      { val: "student", label: "Individual Student(s) (Any Class)" }
    ].forEach((opt) => {
      const o = document.createElement("option");
      o.value = opt.val;
      o.textContent = opt.label;
      targetSelect.appendChild(o);
    });
    targetGroup.append(targetLabel, targetSelect);

    // Multi-Select Class Checkbox Dropdown
    const selectedClasses = new Set(["4A"]);
    const classGroup = document.createElement("div");
    classGroup.className = "inbox-field-group";
    const classLabel = document.createElement("label");
    classLabel.className = "inbox-field-label";
    classLabel.textContent = "Select Class(es) (3A - 4C, 4D Hidden)";

    const classDd = document.createElement("div");
    classDd.className = "inbox-multi-dd";

    const classTrigger = document.createElement("button");
    classTrigger.type = "button";
    classTrigger.className = "inbox-multi-trigger";
    const classTriggerText = document.createElement("span");
    classTriggerText.className = "inbox-multi-trigger-text";
    const classCaret = document.createElement("span");
    classCaret.className = "inbox-multi-caret";
    classCaret.setAttribute("aria-hidden", "true");
    classTrigger.append(classTriggerText, classCaret);

    const classPanel = document.createElement("div");
    classPanel.className = "inbox-multi-panel hidden";

    const classToolbar = document.createElement("div");
    classToolbar.className = "inbox-multi-toolbar";
    const classAllBtn = document.createElement("button");
    classAllBtn.type = "button";
    classAllBtn.className = "inbox-multi-mini-btn";
    classAllBtn.textContent = "Select All";
    const classClearBtn = document.createElement("button");
    classClearBtn.type = "button";
    classClearBtn.className = "inbox-multi-mini-btn";
    classClearBtn.textContent = "Clear";
    classToolbar.append(classAllBtn, classClearBtn);

    const classListEl = document.createElement("div");
    classListEl.className = "inbox-multi-list";

    function renderClassChecklist() {
      const ordered = CLASSES_LIST.filter((c) => selectedClasses.has(c));
      if (!ordered.length) {
        classTriggerText.textContent = "Select one or more classes...";
      } else if (ordered.length === CLASSES_LIST.length) {
        classTriggerText.textContent = `All Classes (${ordered.length} selected)`;
      } else if (ordered.length <= 3) {
        classTriggerText.textContent = `Class ${ordered.join(", ")}`;
      } else {
        classTriggerText.textContent = `${ordered.slice(0, 3).join(", ")} +${ordered.length - 3} more (${ordered.length})`;
      }

      classListEl.innerHTML = "";
      CLASSES_LIST.forEach((cls) => {
        const checked = selectedClasses.has(cls);
        const row = document.createElement("label");
        row.className = `inbox-multi-option${checked ? " is-checked" : ""}`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = checked;
        cb.addEventListener("change", () => {
          if (cb.checked) selectedClasses.add(cls);
          else selectedClasses.delete(cls);
          renderClassChecklist();
        });
        const span = document.createElement("span");
        span.textContent = cls === "4D" ? "Class 4D [HIDDEN]" : `Class ${cls}`;
        row.append(cb, span);
        classListEl.appendChild(row);
      });
    }

    classAllBtn.addEventListener("click", () => {
      CLASSES_LIST.forEach((c) => selectedClasses.add(c));
      renderClassChecklist();
    });
    classClearBtn.addEventListener("click", () => {
      selectedClasses.clear();
      renderClassChecklist();
    });
    classTrigger.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = classPanel.classList.contains("hidden");
      studentPanel.classList.add("hidden");
      studentDd.classList.remove("open");
      classPanel.classList.toggle("hidden", !willOpen);
      classDd.classList.toggle("open", willOpen);
    });

    classPanel.append(classToolbar, classListEl);
    classDd.append(classTrigger, classPanel);
    classGroup.append(classLabel, classDd);
    renderClassChecklist();

    // Multi-Select Individual Student(s) Checkbox Dropdown (Supports Cross-Class Selection!)
    const selectedStudents = new Set();
    let studentClassTab = "ALL";
    let studentSearchQuery = "";

    const studentGroup = document.createElement("div");
    studentGroup.className = "inbox-field-group hidden";
    const studentLabel = document.createElement("label");
    studentLabel.className = "inbox-field-label";
    studentLabel.textContent = "Select Student(s) Across Any Class";

    const studentDd = document.createElement("div");
    studentDd.className = "inbox-multi-dd";

    const studentTrigger = document.createElement("button");
    studentTrigger.type = "button";
    studentTrigger.className = "inbox-multi-trigger";
    const studentTriggerText = document.createElement("span");
    studentTriggerText.className = "inbox-multi-trigger-text";
    const studentCaret = document.createElement("span");
    studentCaret.className = "inbox-multi-caret";
    studentCaret.setAttribute("aria-hidden", "true");
    studentTrigger.append(studentTriggerText, studentCaret);

    const studentPanel = document.createElement("div");
    studentPanel.className = "inbox-multi-panel hidden";

    // Cross-class filter tabs inside student dropdown (selections persist across tabs!)
    const studentTabsEl = document.createElement("div");
    studentTabsEl.className = "inbox-multi-class-tabs";

    const studentSearchInput = document.createElement("input");
    studentSearchInput.type = "search";
    studentSearchInput.className = "inbox-input";
    studentSearchInput.style.padding = "6px 9px";
    studentSearchInput.style.fontSize = "12.5px";
    studentSearchInput.placeholder = "Search student name, class, or ID...";
    studentSearchInput.addEventListener("input", () => {
      studentSearchQuery = studentSearchInput.value.trim().toLowerCase();
      renderStudentChecklist();
    });

    const studentToolbar = document.createElement("div");
    studentToolbar.className = "inbox-multi-toolbar";
    const stuSelectVisibleBtn = document.createElement("button");
    stuSelectVisibleBtn.type = "button";
    stuSelectVisibleBtn.className = "inbox-multi-mini-btn";
    stuSelectVisibleBtn.textContent = "Check Visible";
    const stuClearAllBtn = document.createElement("button");
    stuClearAllBtn.type = "button";
    stuClearAllBtn.className = "inbox-multi-mini-btn";
    stuClearAllBtn.textContent = "Clear All";
    studentToolbar.append(stuSelectVisibleBtn, stuClearAllBtn);

    const studentListEl = document.createElement("div");
    studentListEl.className = "inbox-multi-list";

    const selectedChipsEl = document.createElement("div");
    selectedChipsEl.className = "inbox-selected-chips hidden";

    function getFilteredStudents() {
      return state.students.filter((s) => {
        if (studentClassTab !== "ALL" && s.class.toUpperCase() !== studentClassTab) {
          return false;
        }
        if (!studentSearchQuery) return true;
        return (
          s.label.toLowerCase().includes(studentSearchQuery) ||
          s.login_id.toLowerCase().includes(studentSearchQuery) ||
          s.class.toLowerCase().includes(studentSearchQuery)
        );
      });
    }

    function renderStudentTabs() {
      studentTabsEl.innerHTML = "";
      ["ALL", ...CLASSES_LIST].forEach((cls) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `inbox-multi-class-tab${studentClassTab === cls ? " active" : ""}`;
        btn.textContent = cls === "ALL" ? "All" : cls;
        btn.addEventListener("click", () => {
          studentClassTab = cls;
          renderStudentTabs();
          renderStudentChecklist();
        });
        studentTabsEl.appendChild(btn);
      });
    }

    function renderStudentChecklist() {
      const selectedObjs = state.students.filter((s) => selectedStudents.has(s.login_id));
      if (!selectedObjs.length) {
        studentTriggerText.textContent = "Select students (can pick across classes)...";
      } else if (selectedObjs.length === 1) {
        studentTriggerText.textContent = `${selectedObjs[0].label} (${selectedObjs[0].login_id})`;
      } else {
        const clsSet = Array.from(new Set(selectedObjs.map((s) => s.class).filter(Boolean))).sort();
        studentTriggerText.textContent = `${selectedObjs.length} students selected (${clsSet.join(", ")})`;
      }

      // Render removable selected chips below dropdown so cross-class picks are always visible
      selectedChipsEl.innerHTML = "";
      selectedChipsEl.classList.toggle("hidden", selectedObjs.length === 0);
      selectedObjs.forEach((s) => {
        const chip = document.createElement("span");
        chip.className = "inbox-chip";
        const lbl = document.createElement("span");
        lbl.textContent = s.label;
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "inbox-chip-remove";
        rm.title = `Remove ${s.label}`;
        rm.textContent = "x";
        rm.addEventListener("click", () => {
          selectedStudents.delete(s.login_id);
          renderStudentChecklist();
        });
        chip.append(lbl, rm);
        selectedChipsEl.appendChild(chip);
      });

      const filtered = getFilteredStudents();
      studentListEl.innerHTML = "";
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "home-inbox-empty";
        empty.style.padding = "10px";
        empty.textContent = state.students.length
          ? "No students match this filter."
          : "Loading student directory...";
        studentListEl.appendChild(empty);
        return;
      }

      filtered.forEach((s) => {
        const checked = selectedStudents.has(s.login_id);
        const row = document.createElement("label");
        row.className = `inbox-multi-option${checked ? " is-checked" : ""}`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = checked;
        cb.addEventListener("change", () => {
          if (cb.checked) selectedStudents.add(s.login_id);
          else selectedStudents.delete(s.login_id);
          renderStudentChecklist();
        });
        const span = document.createElement("span");
        span.textContent = `${s.label} (${s.login_id})`;
        row.append(cb, span);
        studentListEl.appendChild(row);
      });
    }

    stuSelectVisibleBtn.addEventListener("click", () => {
      getFilteredStudents().forEach((s) => selectedStudents.add(s.login_id));
      renderStudentChecklist();
    });
    stuClearAllBtn.addEventListener("click", () => {
      selectedStudents.clear();
      renderStudentChecklist();
    });
    studentTrigger.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = studentPanel.classList.contains("hidden");
      classPanel.classList.add("hidden");
      classDd.classList.remove("open");
      studentPanel.classList.toggle("hidden", !willOpen);
      studentDd.classList.toggle("open", willOpen);
      if (willOpen) {
        renderStudentTabs();
        renderStudentChecklist();
      }
    });

    studentPanel.append(studentTabsEl, studentSearchInput, studentToolbar, studentListEl);
    studentDd.append(studentTrigger, studentPanel);
    studentGroup.append(studentLabel, studentDd, selectedChipsEl);
    renderStudentTabs();
    renderStudentChecklist();

    // Close dropdown panels when clicking outside
    wrap.addEventListener("click", (ev) => {
      if (!classDd.contains(ev.target)) {
        classPanel.classList.add("hidden");
        classDd.classList.remove("open");
      }
      if (!studentDd.contains(ev.target)) {
        studentPanel.classList.add("hidden");
        studentDd.classList.remove("open");
      }
    });

    function syncTargetVisibility() {
      const t = targetSelect.value;
      classGroup.classList.toggle("hidden", t !== "class");
      studentGroup.classList.toggle("hidden", t !== "student");
      classPanel.classList.add("hidden");
      classDd.classList.remove("open");
      studentPanel.classList.add("hidden");
      studentDd.classList.remove("open");
      if (t === "student") {
        renderStudentChecklist();
      }
    }
    targetSelect.addEventListener("change", syncTargetVisibility);

    grid.append(targetGroup, classGroup, studentGroup);
    wrap.appendChild(grid);

    // Subject
    const subjGroup = document.createElement("div");
    subjGroup.className = "inbox-field-group";
    subjGroup.style.marginBottom = "10px";
    const subjLabel = document.createElement("label");
    subjLabel.className = "inbox-field-label";
    const subjText = document.createElement("span");
    subjText.textContent = "Subject";
    const subjCounter = document.createElement("span");
    subjCounter.className = "inbox-char-counter";
    subjCounter.textContent = "0 / 120";
    subjLabel.append(subjText, subjCounter);

    const subjInput = document.createElement("input");
    subjInput.type = "text";
    subjInput.className = "inbox-input";
    subjInput.maxLength = 120;
    subjInput.required = true;
    subjInput.placeholder = "e.g. Friday English Dictation Reminder";
    subjInput.addEventListener("input", () => {
      subjCounter.textContent = `${subjInput.value.length} / 120`;
    });
    subjGroup.append(subjLabel, subjInput);
    wrap.appendChild(subjGroup);

    // Body
    const bodyGroup = document.createElement("div");
    bodyGroup.className = "inbox-field-group";
    const bodyLabel = document.createElement("label");
    bodyLabel.className = "inbox-field-label";
    const bodyTextSpan = document.createElement("span");
    bodyTextSpan.textContent = "Telex Message Body (Plain text; prints on continuous fanfold paper)";
    const bodyCounter = document.createElement("span");
    bodyCounter.className = "inbox-char-counter";
    bodyCounter.textContent = "0 / 1500";
    bodyLabel.append(bodyTextSpan, bodyCounter);

    const bodyArea = document.createElement("textarea");
    bodyArea.className = "inbox-textarea";
    bodyArea.maxLength = 1500;
    bodyArea.required = true;
    bodyArea.placeholder = "Type your announcement or question for students...";
    bodyArea.addEventListener("input", () => {
      bodyCounter.textContent = `${bodyArea.value.length} / 1500`;
    });
    bodyGroup.append(bodyLabel, bodyArea);
    wrap.appendChild(bodyGroup);

    // Allow Student Replies toggle + Submit button
    let allowReplies = true;
    const footer = document.createElement("div");
    footer.className = "inbox-toggle-row";

    const rockerBtn = document.createElement("button");
    rockerBtn.type = "button";
    rockerBtn.className = "inbox-rocker-btn is-on";
    rockerBtn.setAttribute("aria-pressed", "true");
    const track = document.createElement("span");
    track.className = "inbox-rocker-track";
    const knob = document.createElement("span");
    knob.className = "inbox-rocker-knob";
    track.appendChild(knob);
    const rockerText = document.createElement("span");
    rockerText.textContent = "Allow Student Replies: ON";
    rockerBtn.append(track, rockerText);
    rockerBtn.addEventListener("click", () => {
      allowReplies = !allowReplies;
      rockerBtn.classList.toggle("is-on", allowReplies);
      rockerBtn.setAttribute("aria-pressed", allowReplies ? "true" : "false");
      rockerText.textContent = `Allow Student Replies: ${allowReplies ? "ON" : "OFF"}`;
      sfx("click");
    });

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "inbox-btn inbox-btn-primary";
    submitBtn.appendChild(createInboxPixelCanvas("telex", 1));
    const submitLabel = document.createElement("span");
    submitLabel.textContent = "Transmit Telex Message";
    submitBtn.appendChild(submitLabel);

    footer.append(rockerBtn, submitBtn);
    wrap.appendChild(footer);

    wrap.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submitBtn.disabled) return;
      const tType = targetSelect.value;
      let targetValues = [];
      if (tType === "class") {
        targetValues = CLASSES_LIST.filter((c) => selectedClasses.has(c));
        if (!targetValues.length) {
          notify("Please check at least one class (3A - 4C).");
          return;
        }
      } else if (tType === "student") {
        targetValues = Array.from(selectedStudents);
        if (!targetValues.length) {
          notify("Please check at least one student.");
          return;
        }
      }
      submitBtn.disabled = true;
      submitLabel.textContent = "Transmitting...";
      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target_type: tType,
            target_value: targetValues[0] || "",
            target_values: targetValues,
            subject: subjInput.value.trim(),
            body_text: bodyArea.value.trim(),
            allow_replies: allowReplies ? 1 : 0
          })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          sfx("error");
          notify(data?.error || "Failed to send message.");
          return;
        }
        sfx("coin");
        subjInput.value = "";
        bodyArea.value = "";
        subjCounter.textContent = "0 / 120";
        bodyCounter.textContent = "0 / 1500";
        selectedStudents.clear();
        renderStudentChecklist();
        const sentCount = Number(data.count) || 1;
        notify(
          sentCount > 1
            ? `Telex message transmitted to ${sentCount} targets.`
            : "Telex message transmitted to student inbox."
        );
        if (typeof onCreated === "function") onCreated();
        await fetchInbox({ isPoll: false });
      } catch {
        sfx("error");
        notify("Network error while transmitting message.");
      } finally {
        submitBtn.disabled = false;
        submitLabel.textContent = "Transmit Telex Message";
      }
    });

    wrap._refreshStudents = () => {
      renderStudentChecklist();
    };
    return wrap;
  }

  function ensureHomeSlots() {
    let headHost = els.homeSection.querySelector(":scope > .home-inbox-head-slot");
    let composeHost = els.homeSection.querySelector(":scope > .home-inbox-compose-slot");
    let listHost = els.homeSection.querySelector(":scope > .home-inbox-list-slot");
    if (!headHost || !composeHost || !listHost) {
      els.homeSection.innerHTML = "";
      headHost = document.createElement("div");
      headHost.className = "home-inbox-head-slot";
      composeHost = document.createElement("div");
      composeHost.className = "home-inbox-compose-slot";
      listHost = document.createElement("div");
      listHost.className = "home-inbox-list-slot";
      els.homeSection.append(headHost, composeHost, listHost);
    }
    return { headHost, composeHost, listHost };
  }

  function renderHomeAlertBar(user) {
    if (!els.homeAlertBar) return;
    if (!user || state.unreadCount <= 0) {
      els.homeAlertBar.classList.add("hidden");
      els.homeAlertBar.innerHTML = "";
      return;
    }
    const latestUnread = state.messages.find((m) => m.has_unread) || state.messages[0] || null;
    els.homeAlertBar.innerHTML = "";
    els.homeAlertBar.classList.remove("hidden");

    const left = document.createElement("span");
    left.className = "inbox-alert-left";
    left.appendChild(createInboxPixelCanvas("envelope_unread", 1));

    const pill = document.createElement("span");
    pill.className = "inbox-pill inbox-pill-new";
    pill.textContent = `${state.unreadCount} NEW`;

    const subj = document.createElement("span");
    subj.className = "inbox-alert-subject";
    subj.textContent = latestUnread?.title ? latestUnread.title : "Unread Telex message";

    left.append(pill, subj);

    const openTag = document.createElement("span");
    openTag.className = "inbox-alert-open display-font";
    openTag.textContent = "OPEN";

    els.homeAlertBar.append(left, openTag);
  }

  function renderHomepageInbox({ isPoll = false, studentsUpdated = false } = {}) {
    const user = typeof getUser === "function" ? getUser() : null;
    renderHomeAlertBar(user);
    if (!els.homeSection) return;
    if (!user) {
      els.homeSection.classList.add("hidden");
      closeHomeModal();
      return;
    }

    const isAdmin = isAdminRole(user);
    els.homeSection.classList.remove("hidden");
    els.homeSection.classList.toggle("has-unread", state.unreadCount > 0);
    els.homeSection.classList.toggle("is-composing", Boolean(isAdmin && state.homeComposeOpen));
    const { headHost, composeHost, listHost } = ensureHomeSlots();
    headHost.innerHTML = "";

    const head = document.createElement("div");
    head.className = "home-inbox-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "home-inbox-title-wrap";
    titleWrap.appendChild(
      createInboxPixelCanvas(state.unreadCount > 0 ? "envelope_unread" : "telex", 2)
    );

    const titleEl = document.createElement("h2");
    titleEl.className = "home-inbox-title display-font";
    titleEl.textContent = "Message Inbox";

    const unreadPill = document.createElement("span");
    unreadPill.className = `inbox-pill ${state.unreadCount > 0 ? "inbox-pill-new" : "inbox-pill-read-zero"}`;
    unreadPill.textContent =
      state.unreadCount > 0 ? `${state.unreadCount} UNREAD` : `${state.messages.length} MSG`;
    titleWrap.append(titleEl, unreadPill);

    const actions = document.createElement("div");
    actions.className = "home-inbox-actions";

    const latestUnread = state.messages.find((m) => m.has_unread) || state.messages[0] || null;

    if (isAdmin) {
      const composeToggleBtn = document.createElement("button");
      composeToggleBtn.type = "button";
      composeToggleBtn.className = "inbox-btn inbox-btn-primary";
      composeToggleBtn.appendChild(createInboxPixelCanvas("compose", 1));
      const cSpan = document.createElement("span");
      cSpan.textContent = state.homeComposeOpen ? "Cancel" : "Compose";
      composeToggleBtn.appendChild(cSpan);
      composeToggleBtn.addEventListener("click", () => {
        sfx("click");
        state.homeComposeOpen = !state.homeComposeOpen;
        renderHomepageInbox();
      });

      const consoleBtn = document.createElement("button");
      consoleBtn.type = "button";
      consoleBtn.className = "inbox-btn inbox-btn-amber";
      consoleBtn.textContent = state.unreadCount > 0 ? `Console (${state.unreadCount})` : "Console";
      consoleBtn.addEventListener("click", () => {
        sfx("click");
        closeHomeModal();
        if (typeof onOpenAdminMessages === "function") {
          onOpenAdminMessages();
        }
      });

      actions.append(composeToggleBtn, consoleBtn);
    } else {
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "inbox-btn inbox-btn-primary";
      openBtn.textContent = "Open";
      openBtn.addEventListener("click", () => {
        sfx("click");
        navigateToTelex(latestUnread ? latestUnread.id : null);
      });
      actions.appendChild(openBtn);
    }

    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.className = "inbox-btn";
    refreshBtn.textContent = "Refresh";
    refreshBtn.addEventListener("click", () => {
      sfx("click");
      void fetchInbox({ isPoll: false });
    });
    actions.appendChild(refreshBtn);

    if (els.homeModal) {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "inbox-btn";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => {
        sfx("click");
        closeHomeModal();
      });
      actions.appendChild(closeBtn);
    }

    head.append(titleWrap, actions);
    headHost.appendChild(head);

    // Mount homepage compose form persistently so 25s background polls NEVER reset user input
    if (isAdmin && state.homeComposeOpen) {
      if (!composeHost.firstElementChild) {
        composeHost.appendChild(
          buildComposeCard({
            compact: true,
            onCreated: () => {
              state.homeComposeOpen = false;
              composeHost.innerHTML = "";
            }
          })
        );
      } else if (studentsUpdated && typeof composeHost.firstElementChild._refreshStudents === "function") {
        composeHost.firstElementChild._refreshStudents();
      }
    } else if (composeHost.firstElementChild) {
      composeHost.innerHTML = "";
    }

    listHost.innerHTML = "";
    const list = document.createElement("div");
    list.className = "home-inbox-list";

    if (!state.loadedOnce && state.loading) {
      const loadingDiv = document.createElement("div");
      loadingDiv.className = "home-inbox-empty";
      loadingDiv.textContent = "Checking school Telex relay...";
      list.appendChild(loadingDiv);
      listHost.appendChild(list);
      return;
    }

    if (!state.messages.length) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "home-inbox-empty";
      emptyDiv.textContent = isAdmin
        ? "No messages transmitted yet. Tap Compose to send one."
        : "No messages in your Teacher Inbox yet.";
      list.appendChild(emptyDiv);
      listHost.appendChild(list);
      return;
    }

    const previewSlice = state.messages.slice(0, 3);
    previewSlice.forEach((msg) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `inbox-msg-row${msg.has_unread ? " is-unread" : ""}`;
      row.addEventListener("click", () => navigateToTelex(msg.id));

      const left = document.createElement("div");
      left.className = "inbox-msg-left";
      left.appendChild(
        createInboxPixelCanvas(msg.has_unread ? "envelope_unread" : "envelope_read", 1)
      );

      const main = document.createElement("div");
      main.className = "inbox-msg-main";

      const subjLine = document.createElement("div");
      subjLine.className = "inbox-msg-subject-line";

      if (msg.has_unread) {
        const newPill = document.createElement("span");
        newPill.className = "inbox-pill inbox-pill-new";
        newPill.textContent = "NEW";
        subjLine.appendChild(newPill);
      }

      const subjEl = document.createElement("span");
      subjEl.className = "inbox-msg-subject";
      subjEl.textContent = msg.subject;
      subjLine.appendChild(subjEl);

      const subMeta = document.createElement("div");
      subMeta.className = "inbox-msg-compact-meta";
      const audTxt = isAdmin ? msg.target_detail || msg.audience_label : msg.audience_label;
      const replyInfo =
        msg.unread_reply_count > 0
          ? ` · ${msg.unread_reply_count} new ${Number(msg.unread_reply_count) === 1 ? "reply" : "replies"}`
          : "";
      subMeta.textContent = `${msg.sender_name}${audTxt ? ` · ${audTxt}` : ""}${replyInfo}`;

      main.append(subjLine, subMeta);
      left.appendChild(main);

      const badges = document.createElement("div");
      badges.className = "inbox-msg-badges";
      const openTag = document.createElement("span");
      openTag.className = "inbox-open-telex-tag";
      openTag.textContent = "OPEN ->";
      badges.appendChild(openTag);

      row.append(left, badges);
      list.appendChild(row);
    });

    if (state.messages.length > 3) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "inbox-view-all-btn";
      moreBtn.textContent = `View all ${state.messages.length} messages in Telex ->`;
      moreBtn.addEventListener("click", () => {
        sfx("click");
        navigateToTelex(latestUnread ? latestUnread.id : null);
      });
      list.appendChild(moreBtn);
    }

    listHost.appendChild(list);
  }

  async function toggleMessageAllowReplies(msg, btn) {
    if (btn) btn.disabled = true;
    const nextAllow = Number(msg.allow_replies) === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allow_replies: nextAllow })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        sfx("error");
        notify(data?.error || "Could not toggle reply setting.");
        return;
      }
      msg.allow_replies = nextAllow;
      sfx("click");
      notify(
        nextAllow === 1
          ? `Student replies enabled for "${msg.subject}".`
          : `Student replies locked (Announcement mode) for "${msg.subject}".`
      );
      renderHomepageInbox();
      renderAdminMessagesPane();
    } catch {
      sfx("error");
      notify("Network error updating message setting.");
    } finally {
      if (btn && btn.isConnected) btn.disabled = false;
    }
  }

  async function deleteAdminMessage(msg, btn) {
    if (!confirm(`Delete message "${msg.subject}" and all its replies permanently?`)) {
      return;
    }
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "DELETE",
        credentials: "same-origin"
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        sfx("error");
        notify(data?.error || "Could not delete message.");
        return;
      }
      sfx("click");
      state.expandedThreads.delete(msg.id);
      notify(`Deleted message "${msg.subject}".`);
      await fetchInbox({ isPoll: false });
    } catch {
      sfx("error");
      notify("Network error deleting message.");
    } finally {
      if (btn && btn.isConnected) btn.disabled = false;
    }
  }

  async function loadExpandedThread(messageId) {
    state.expandedThreads.set(messageId, { loading: true, data: null });
    renderAdminMessagesPane();
    try {
      const user = typeof getUser === "function" ? getUser() : null;
      const res = await fetch(
        `/api/messages/thread?message_id=${encodeURIComponent(String(messageId))}&login_id=${encodeURIComponent(
          String(user?.login_id || "")
        )}`,
        { credentials: "same-origin", cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        state.expandedThreads.delete(messageId);
        notify(data?.error || "Could not load message thread.");
        renderAdminMessagesPane();
        return;
      }
      state.expandedThreads.set(messageId, { loading: false, data });
      // Clear local unread counter for this message since admin opened thread
      const target = state.messages.find((m) => m.id === messageId);
      if (target && target.unread_reply_count > 0) {
        state.unreadCount = Math.max(0, state.unreadCount - target.unread_reply_count);
        target.unread_reply_count = 0;
        target.has_unread = false;
        renderTopBadge();
        renderHomepageInbox();
      }
      renderAdminMessagesPane();
    } catch {
      state.expandedThreads.delete(messageId);
      renderAdminMessagesPane();
    }
  }

  async function submitAdminInlineReply(messageId, studentLoginId, inputEl, btnEl) {
    const text = String(inputEl?.value || "").trim();
    if (!text) return;
    if (btnEl) btnEl.disabled = true;
    try {
      const res = await fetch("/api/messages/reply", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message_id: messageId,
          student_login_id: studentLoginId,
          body_text: text
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        sfx("error");
        notify(data?.error || "Could not send reply.");
        return;
      }
      sfx("coin");
      inputEl.value = "";
      await Promise.all([loadExpandedThread(messageId), fetchInbox({ isPoll: true })]);
    } catch {
      sfx("error");
      notify("Network error sending teacher reply.");
    } finally {
      if (btnEl && btnEl.isConnected) btnEl.disabled = false;
    }
  }

  function ensureAdminSlots() {
    let layout = els.adminPane.querySelector(":scope > .admin-messages-layout");
    let composeSlot = layout?.querySelector(":scope > .admin-compose-slot");
    let consoleSlot = layout?.querySelector(":scope > .admin-console-slot");
    if (!layout || !composeSlot || !consoleSlot) {
      els.adminPane.innerHTML = "";
      layout = document.createElement("div");
      layout.className = "admin-messages-layout";
      composeSlot = document.createElement("div");
      composeSlot.className = "admin-compose-slot";
      consoleSlot = document.createElement("div");
      consoleSlot.className = "admin-console-slot";
      layout.append(composeSlot, consoleSlot);
      els.adminPane.appendChild(layout);
    }
    return { composeSlot, consoleSlot };
  }

  function renderAdminMessagesPane({ isPoll = false, studentsUpdated = false } = {}) {
    if (!els.adminPane) return;
    const user = typeof getUser === "function" ? getUser() : null;
    if (!user || !isAdminRole(user)) return;

    const { composeSlot, consoleSlot } = ensureAdminSlots();

    // 1. Mount Compose New Message Card ONCE so 25s polls NEVER wipe user drafts or open dropdowns
    if (!composeSlot.firstElementChild) {
      composeSlot.appendChild(buildComposeCard({ compact: false }));
    } else if (studentsUpdated && typeof composeSlot.firstElementChild._refreshStudents === "function") {
      composeSlot.firstElementChild._refreshStudents();
    }

    // If a background poll fires while the teacher is typing in an inline reply or search box, don't interrupt focus
    const activeEl = document.activeElement;
    if (
      isPoll &&
      activeEl &&
      consoleSlot.contains(activeEl) &&
      (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")
    ) {
      return;
    }

    consoleSlot.innerHTML = "";

    // 2. All Teachers & Students Messages Console
    const consoleBox = document.createElement("div");
    consoleBox.className = "inbox-compose-card";

    const head = document.createElement("div");
    head.className = "home-inbox-head";
    const titleWrap = document.createElement("div");
    titleWrap.className = "home-inbox-title-wrap";
    titleWrap.appendChild(createInboxPixelCanvas("telex", 2));
    const titleBlock = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.className = "home-inbox-title display-font";
    h3.textContent = "ALL TEACHERS & STUDENTS MESSAGES CONSOLE";
    const sub = document.createElement("div");
    sub.className = "home-inbox-sub";
    sub.textContent =
      "Full school-wide oversight: view messages from every teacher, inspect all student threads, toggle replies, or open in Telex";
    titleBlock.append(h3, sub);
    titleWrap.appendChild(titleBlock);

    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.className = "inbox-btn";
    refreshBtn.textContent = "Refresh Messages";
    refreshBtn.addEventListener("click", () => {
      sfx("click");
      void fetchInbox({ isPoll: false, forceStudents: true });
    });
    head.append(titleWrap, refreshBtn);
    consoleBox.appendChild(head);

    // Filter toolbar
    const toolbar = document.createElement("div");
    toolbar.className = "admin-msg-toolbar";

    const filterTabs = document.createElement("div");
    filterTabs.style.cssText = "display:flex; gap:6px; flex-wrap:wrap; align-items:center;";
    ["ALL", ...CLASSES_LIST, "PERSONAL"].forEach((key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab${state.adminFilterClass === key ? " active" : ""}`;
      btn.textContent = key === "ALL" ? "All Audiences" : key === "PERSONAL" ? "Personal" : key;
      btn.addEventListener("click", () => {
        sfx("click");
        state.adminFilterClass = key;
        renderAdminMessagesPane();
      });
      filterTabs.appendChild(btn);
    });

    const unreadFilterBtn = document.createElement("button");
    unreadFilterBtn.type = "button";
    unreadFilterBtn.className = `tab${state.adminUnreadOnly ? " active" : ""}`;
    unreadFilterBtn.textContent = `Unread Replies (${state.unreadCount})`;
    unreadFilterBtn.addEventListener("click", () => {
      sfx("click");
      state.adminUnreadOnly = !state.adminUnreadOnly;
      renderAdminMessagesPane();
    });
    filterTabs.appendChild(unreadFilterBtn);

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "inbox-input";
    searchInput.style.maxWidth = "260px";
    searchInput.placeholder = "Search teacher, subject, text...";
    searchInput.value = state.adminSearch;
    searchInput.addEventListener("input", () => {
      state.adminSearch = searchInput.value;
      renderAdminMessagesPane();
    });

    toolbar.append(filterTabs, searchInput);
    consoleBox.appendChild(toolbar);

    const q = state.adminSearch.trim().toLowerCase();
    const filtered = state.messages.filter((m) => {
      if (state.adminUnreadOnly && m.unread_reply_count <= 0) return false;
      if (state.adminFilterClass === "PERSONAL" && m.target_type !== "student") return false;
      if (
        CLASSES_LIST.includes(state.adminFilterClass) &&
        !(
          m.target_type === "all" ||
          (m.target_type === "class" && m.target_value.toUpperCase() === state.adminFilterClass) ||
          (m.target_type === "student" &&
            String(m.target_detail || "").toUpperCase().includes(state.adminFilterClass))
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.subject.toLowerCase().includes(q) ||
        m.sender_name.toLowerCase().includes(q) ||
        m.body_text.toLowerCase().includes(q) ||
        String(m.target_detail || "").toLowerCase().includes(q)
      );
    });

    const listEl = document.createElement("div");
    listEl.className = "admin-msg-list";

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "home-inbox-empty";
      empty.textContent = "No messages match the current filter.";
      listEl.appendChild(empty);
    } else {
      filtered.forEach((msg) => {
        const card = document.createElement("div");
        card.className = `admin-msg-card${msg.unread_reply_count > 0 ? " has-unread" : ""}`;

        const top = document.createElement("div");
        top.className = "admin-msg-card-top";

        const info = document.createElement("div");
        info.style.flex = "1";
        info.style.minWidth = "220px";

        const subjRow = document.createElement("div");
        subjRow.className = "inbox-msg-subject-line";
        const subj = document.createElement("span");
        subj.className = "inbox-msg-subject";
        subj.textContent = msg.subject;
        subjRow.appendChild(subj);

        const meta = document.createElement("div");
        meta.className = "inbox-msg-meta";
        const sender = document.createElement("span");
        sender.className = "inbox-msg-sender";
        sender.textContent = `Sender: ${msg.sender_name} (${msg.sender_login_id})`;
        const dt = document.createElement("span");
        dt.className = "inbox-msg-date";
        dt.textContent = `${formatHktDateTime(msg.created_ms)} HKT`;
        meta.append(sender, dt);

        info.append(subjRow, meta);

        const rightPills = document.createElement("div");
        rightPills.className = "inbox-msg-badges";

        const aud = document.createElement("span");
        aud.className = audiencePillClass(msg.target_type);
        aud.textContent = msg.target_detail || msg.audience_label;

        const readPill = document.createElement("span");
        readPill.className = "inbox-pill inbox-pill-admin-stats";
        readPill.textContent = `${msg.read_count ?? 0} read`;

        const repPill = document.createElement("span");
        repPill.className = `inbox-pill inbox-pill-admin-stats${
          msg.unread_reply_count > 0 ? " has-unread" : ""
        }`;
        repPill.textContent = `Student Replies: ${msg.reply_count} (${msg.unread_reply_count} unread)`;

        rightPills.append(aud, readPill, repPill);
        top.append(info, rightPills);

        const preview = document.createElement("div");
        preview.className = "admin-msg-body-preview";
        preview.textContent = msg.body_text;

        const controls = document.createElement("div");
        controls.className = "admin-msg-controls";

        // Live Allow Replies rocker switch
        const repliesOn = Number(msg.allow_replies) === 1;
        const allowBtn = document.createElement("button");
        allowBtn.type = "button";
        allowBtn.className = `inbox-rocker-btn${repliesOn ? " is-on" : ""}`;
        const rTrack = document.createElement("span");
        rTrack.className = "inbox-rocker-track";
        const rKnob = document.createElement("span");
        rKnob.className = "inbox-rocker-knob";
        rTrack.appendChild(rKnob);
        const rLabel = document.createElement("span");
        rLabel.textContent = `Allow Replies: ${repliesOn ? "ON" : "OFF"}`;
        allowBtn.append(rTrack, rLabel);
        allowBtn.addEventListener("click", () => void toggleMessageAllowReplies(msg, allowBtn));

        // Expand threads button
        const expanded = state.expandedThreads.get(msg.id);
        const expandBtn = document.createElement("button");
        expandBtn.type = "button";
        expandBtn.className = "inbox-btn";
        expandBtn.textContent = expanded
          ? "Hide Reply Threads"
          : `Inspect Threads (${msg.reply_count})`;
        expandBtn.addEventListener("click", () => {
          sfx("click");
          if (state.expandedThreads.has(msg.id)) {
            state.expandedThreads.delete(msg.id);
            renderAdminMessagesPane();
          } else {
            void loadExpandedThread(msg.id);
          }
        });

        // Open in Telex button
        const telexBtn = document.createElement("button");
        telexBtn.type = "button";
        telexBtn.className = "inbox-btn inbox-btn-amber";
        telexBtn.appendChild(createInboxPixelCanvas("telex", 1));
        const tSpan = document.createElement("span");
        tSpan.textContent = "Open in Telex";
        telexBtn.appendChild(tSpan);
        telexBtn.addEventListener("click", () => navigateToTelex(msg.id));

        // Delete button
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "inbox-btn inbox-btn-danger";
        delBtn.appendChild(createInboxPixelCanvas("trash", 1));
        const dSpan = document.createElement("span");
        dSpan.textContent = "Delete";
        delBtn.appendChild(dSpan);
        delBtn.addEventListener("click", () => void deleteAdminMessage(msg, delBtn));

        controls.append(allowBtn, expandBtn, telexBtn, delBtn);
        card.append(top, preview, controls);

        if (expanded) {
          const drawer = document.createElement("div");
          drawer.className = "admin-thread-drawer";
          if (expanded.loading) {
            const l = document.createElement("div");
            l.className = "home-inbox-empty";
            l.textContent = "Loading student reply threads...";
            drawer.appendChild(l);
          } else {
            const threads = expanded.data?.threads || [];
            if (!threads.length) {
              const noRep = document.createElement("div");
              noRep.className = "home-inbox-empty";
              noRep.textContent = "No student replies on this message yet.";
              drawer.appendChild(noRep);
            } else {
              threads.forEach((th) => {
                const box = document.createElement("div");
                box.className = "admin-student-thread-box";

                const thHead = document.createElement("div");
                thHead.className = "admin-student-thread-head";
                const thTitle = document.createElement("span");
                thTitle.textContent = `${th.student_label} (${th.student_login_id})`;
                const thCount = document.createElement("span");
                thCount.style.color = "#94a3b8";
                thCount.textContent = `${th.replies.length} message(s) in thread`;
                thHead.append(thTitle, thCount);
                box.appendChild(thHead);

                th.replies.forEach((rep) => {
                  const item = document.createElement("div");
                  item.className = `admin-reply-item ${
                    rep.sender_role === "admin" ? "from-admin" : "from-student"
                  }`;

                  const rHead = document.createElement("div");
                  rHead.className = "admin-reply-item-head";
                  const who = document.createElement("span");
                  who.textContent =
                    rep.sender_role === "admin"
                      ? `[TEACHER] ${rep.sender_name}`
                      : `[STUDENT] ${rep.sender_name} (${rep.sender_class || th.student_class})`;
                  const when = document.createElement("span");
                  when.textContent = `${formatHktDateTime(rep.created_ms)} HKT`;
                  rHead.append(who, when);

                  const rBody = document.createElement("div");
                  rBody.textContent = rep.body_text;

                  item.append(rHead, rBody);
                  box.appendChild(item);
                });

                const form = document.createElement("form");
                form.className = "admin-inline-reply-form";
                const inp = document.createElement("input");
                inp.type = "text";
                inp.className = "inbox-input";
                inp.maxLength = 500;
                inp.placeholder = `Reply privately to ${th.student_label}...`;
                const sendBtn = document.createElement("button");
                sendBtn.type = "submit";
                sendBtn.className = "inbox-btn inbox-btn-primary";
                sendBtn.textContent = "Send Reply";
                form.append(inp, sendBtn);
                form.addEventListener("submit", (ev) => {
                  ev.preventDefault();
                  void submitAdminInlineReply(msg.id, th.student_login_id, inp, sendBtn);
                });
                box.appendChild(form);
                drawer.appendChild(box);
              });
            }
          }
          card.appendChild(drawer);
        }

        listEl.appendChild(card);
      });
    }

    consoleBox.appendChild(listEl);
    consoleSlot.appendChild(consoleBox);

    if (q) {
      const restored = consoleSlot.querySelector("input[type='search']");
      if (restored) {
        restored.focus();
        restored.setSelectionRange(q.length, q.length);
      }
    }
  }

  function startPolling() {
    stopPolling();
    state.pollTimer = setInterval(() => {
      if (!shouldPollNow()) return;
      void fetchInbox({ isPoll: true });
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && shouldPollNow()) {
      void fetchInbox({ isPoll: true });
    }
  });

  if (els.topBtn) {
    els.topBtn.addEventListener("click", () => {
      sfx("click");
      const user = typeof getUser === "function" ? getUser() : null;
      const view = typeof getActiveView === "function" ? getActiveView() : "home";
      if (isAdminRole(user) && view === "teacher" && typeof onOpenAdminMessages === "function") {
        onOpenAdminMessages();
        return;
      }
      if (els.homeModal) {
        if (els.homeModal.classList.contains("hidden")) {
          openHomeModal();
        } else {
          closeHomeModal();
        }
        return;
      }
      if (view !== "home") {
        document.getElementById("topHomeBtn")?.click();
      }
      requestAnimationFrame(() => {
        els.homeSection?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  if (els.homeAlertBar) {
    els.homeAlertBar.addEventListener("click", () => {
      sfx("click");
      openHomeModal();
    });
  }

  if (els.homeModal) {
    els.homeModal.addEventListener("click", (e) => {
      if (e.target === els.homeModal) {
        sfx("click");
        closeHomeModal();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.homeModal.classList.contains("hidden")) {
        closeHomeModal();
      }
    });
  }

  return {
    mount() {
      const user = typeof getUser === "function" ? getUser() : null;
      if (user) {
        persistTelexSessionSnapshot(user);
      }
      void fetchInbox({ isPoll: false, forceStudents: true });
      startPolling();
    },
    refresh({ forceStudents = false } = {}) {
      void fetchInbox({ isPoll: false, forceStudents });
    },
    renderAdminPane() {
      if (!state.loadedOnce || !state.students.length) {
        void fetchInbox({ isPoll: false, forceStudents: true });
      }
      renderAdminMessagesPane();
    },
    stop() {
      stopPolling();
      clearToast();
      closeHomeModal();
      clearTelexSessionSnapshot();
    }
  };
}
