// Standalone /safari Page Bootstrapper (mirrors /live and /pinboard standalone architecture)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { createSafariIconCanvas, createSafariZoneController } from "./safari-ui.js?v=3";

function syncSafeViewportHeight() {
  const vv = window.visualViewport;
  const safeH = vv ? Math.max(320, Math.round(vv.height)) : window.innerHeight;
  document.documentElement.style.setProperty("--safe-vh", `${safeH}px`);
}
syncSafeViewportHeight();
window.addEventListener("resize", syncSafeViewportHeight);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncSafeViewportHeight);
}

function paintCanvasIcon(targetId, kind) {
  const target = document.getElementById(targetId);
  if (!target) return;
  const icon = createSafariIconCanvas(kind, 2);
  target.width = icon.width;
  target.height = icon.height;
  const ctx = target.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(icon, 0, 0);
}

paintCanvasIcon("safariPageBallIcon", "safariball");
paintCanvasIcon("safariPageCoinIcon", "coin");

const toastEl = document.getElementById("safariPageToast");
let toastTimer = null;
function showToast(msg) {
  if (!toastEl || !msg) return;
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 4000);
}

function updateCoinsHud(pts) {
  const el = document.getElementById("safariPageCoinsVal");
  if (el) el.textContent = `${Number(pts || 0)} Coins`;
}

function renderStatusPanel(root, message, { showLogin = false, showRetry = false } = {}) {
  root.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "safari-page-loading";
  const box = document.createElement("div");
  box.className = "safari-page-error-card";
  const text = document.createElement("div");
  text.textContent = message;
  box.appendChild(text);

  if (showLogin) {
    const link = document.createElement("a");
    link.href = "/";
    link.className = "btn-gold safari-page-cta-link";
    link.textContent = "Go to Login";
    box.appendChild(link);
  }
  if (showRetry) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-green";
    btn.textContent = "Retry";
    btn.addEventListener("click", () => window.location.reload());
    box.appendChild(btn);
  }
  wrap.appendChild(box);
  root.appendChild(wrap);
}

async function bootSafariPage() {
  const root = document.getElementById("safariRoot");
  if (!root) return;

  try {
    const res = await fetch("/api/me?full=1", { credentials: "same-origin", cache: "no-store" });
    if (res.status === 401) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/?next=${next}`);
      return;
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data?.user) {
      renderStatusPanel(root, "Please sign in from the Arcade Hub first.", { showLogin: true });
      return;
    }

    let currentUser = data.user;
    let currentDex = data.safariDex || null;
    window.__arcadeUser = currentUser;

    const roleLower = String(currentUser.role || "").toLowerCase();
    const isStaff = roleLower === "admin" || roleLower === "teacher" || String(currentUser.class || "").toLowerCase() === "staff";

    if (!isStaff && data.classLocks?.features?.safari) {
      window.location.replace("/?locked=safari");
      return;
    }

    const userTag = document.getElementById("safariPageUserTag");
    if (userTag) {
      userTag.textContent = isStaff
        ? `STAFF: ${currentUser.display_name || currentUser.login_id}`
        : `${currentUser.class || ""}${currentUser.class_number ? ` No. ${currentUser.class_number}` : ""} — ${currentUser.display_name || currentUser.login_id}`;
    }
    updateCoinsHud(currentUser.points);

    const safariCtrl = createSafariZoneController({
      container: root,
      getUser: () => currentUser,
      getHudPoints: () => currentUser?.points ?? 0,
      getSafariDex: () => currentDex,
      onPointsChanged: (pts) => {
        if (currentUser) currentUser.points = pts;
        updateCoinsHud(pts);
      },
      onSafariDexChanged: (dex) => {
        if (dex) currentDex = dex;
      },
      onEquipProfilePokemon: async (token) => {
        const r = await fetch("/api/shop/equip", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: token })
        });
        const d = await r.json().catch(() => ({ ok: false }));
        if (!r.ok || !d?.ok) {
          showToast(d?.error || "Could not equip companion.");
          return;
        }
        if (d.equipped) Object.assign(currentUser, d.equipped);
      },
      onAddPokemonToMenagerie: async (token) => {
        const r = await fetch("/api/poh/menagerie", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: token })
        });
        const d = await r.json().catch(() => ({ ok: false }));
        if (!r.ok || !d?.ok) {
          showToast(d?.error || "Could not place Pokemon into POH Menagerie.");
          return;
        }
        showToast(`${d.displayName} is now roaming your POH ${d.roomName} (${d.spotLabel})!`);
      },
      onOpenProfilePokedex: () => {
        window.location.href = "/?view=profile&tab=pokedex";
      },
      onNotify: showToast
    });

    safariCtrl.mount();
    window.addEventListener("pagehide", () => safariCtrl.unmount());
  } catch {
    renderStatusPanel(root, "Connection error loading Safari Zone.", { showRetry: true });
  }
}

bootSafariPage();
