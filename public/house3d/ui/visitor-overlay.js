// Classmate Visitor HUD, Preset Safe Guestbook Drawer & Estate Directory Modal
// Strictly enforces "[display name] · [class number]" ("Mr Tai · Staff") and safe preset greetings.
// Zero vector markup, zero emojis.

import { formatResidentLabel } from "../../shared3d/compat-3d.js";
import { createHudIconCanvas } from "../../shared3d/ui/hud-icons2d.js";
import { POH_GUESTBOOK_PRESETS } from "../../poh/poh-catalog.js";

export class VisitorAndDirectoryOverlay {
  constructor(uiRoot, handlers = {}) {
    this.uiRoot = uiRoot;
    this.handlers = handlers;

    this.visitorBar = document.createElement("div");
    this.visitorBar.className = "h3d-visitor-bar hidden";

    this.modalBackdrop = document.createElement("div");
    this.modalBackdrop.className = "ch3d-deed-backdrop hidden";
    this.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === this.modalBackdrop) this.closeModal();
    });
    this.modalCard = document.createElement("div");
    this.modalCard.className = "h3d-modal-card";
    this.modalBackdrop.appendChild(this.modalCard);

    this.uiRoot.append(this.visitorBar, this.modalBackdrop);
    this._directoryList = [];
  }

  closeModal() {
    this.modalBackdrop.classList.add("hidden");
    this.modalCard.innerHTML = "";
  }

  updateBar({ isOwner, host, house, directoryList = [] }) {
    this._directoryList = directoryList;
    this._host = host;
    this._house = house;
    this._isOwner = isOwner;

    this.visitorBar.innerHTML = "";
    this.visitorBar.classList.remove("hidden");

    const waveBtn = document.createElement("button");
    waveBtn.type = "button";
    waveBtn.className = "ch3d-pill-btn";
    waveBtn.append(createHudIconCanvas("wave", 15), document.createTextNode("Wave"));
    waveBtn.addEventListener("click", () => {
      if (typeof this.handlers.onWave === "function") this.handlers.onWave();
    });
    this.visitorBar.appendChild(waveBtn);

    if (!isOwner) {
      const likeBtn = document.createElement("button");
      likeBtn.type = "button";
      likeBtn.className = `ch3d-pill-btn${house?.viewerLiked ? " is-active" : ""}`;
      likeBtn.append(
        createHudIconCanvas("heart", 15),
        document.createTextNode(`Like (${Number(house?.likes_count || 0)})`)
      );
      likeBtn.addEventListener("click", () => {
        if (typeof this.handlers.onLike === "function") this.handlers.onLike();
      });
      this.visitorBar.appendChild(likeBtn);
    }

    const gbBtn = document.createElement("button");
    gbBtn.type = "button";
    gbBtn.className = "ch3d-pill-btn";
    gbBtn.textContent = `Guestbook (${(house?.guestbook || []).length})`;
    gbBtn.addEventListener("click", () => this.openGuestbookModal());
    this.visitorBar.appendChild(gbBtn);

    const dirBtn = document.createElement("button");
    dirBtn.type = "button";
    dirBtn.className = "ch3d-pill-btn";
    dirBtn.textContent = "Visit Classmates";
    dirBtn.addEventListener("click", () => {
      if (typeof this.handlers.onRequestDirectory === "function") {
        this.handlers.onRequestDirectory((rows) => {
          this._directoryList = rows;
          this.openDirectoryModal();
        });
      }
    });
    this.visitorBar.appendChild(dirBtn);

    if (!isOwner) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "ch3d-pill-btn";
      nextBtn.textContent = "Next House";
      nextBtn.addEventListener("click", () => {
        if (typeof this.handlers.onNextHouse === "function") this.handlers.onNextHouse();
      });
      this.visitorBar.appendChild(nextBtn);
    }
  }

  openGuestbookModal() {
    this.modalCard.innerHTML = "";
    const hostLabel = formatResidentLabel(this._host);
    const head = document.createElement("div");
    head.className = "ch3d-deed-header";
    head.innerHTML = `<div><div class="ch3d-deed-kicker">CLASSROOM-SAFE GUESTBOOK</div><h3 class="ch3d-deed-title">${hostLabel}</h3></div>`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ch3d-deed-close";
    closeBtn.textContent = "CLOSE";
    closeBtn.addEventListener("click", () => this.closeModal());
    head.appendChild(closeBtn);
    this.modalCard.appendChild(head);

    if (!this._isOwner) {
      const presetWrap = document.createElement("div");
      presetWrap.className = "h3d-swatch-row";
      presetWrap.style.marginBottom = "12px";
      for (const msg of POH_GUESTBOOK_PRESETS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ch3d-btn ch3d-btn-gold ch3d-btn-compact";
        b.textContent = msg;
        b.addEventListener("click", () => {
          if (typeof this.handlers.onSignGuestbook === "function") {
            this.handlers.onSignGuestbook(msg);
          }
        });
        presetWrap.appendChild(b);
      }
      this.modalCard.appendChild(presetWrap);
    }

    const list = document.createElement("div");
    list.className = "h3d-guestbook-entries";
    const entries = this._house?.guestbook || [];
    if (entries.length === 0) {
      list.innerHTML = `<div class="h3d-empty-hint">No guestbook notes yet — be the first to leave a greeting!</div>`;
    } else {
      for (const row of entries) {
        const item = document.createElement("div");
        item.className = "h3d-gb-row";
        const sender = row.visitor_class ? `${row.visitor_name} \u00B7 ${row.visitor_class}` : row.visitor_name;
        item.innerHTML = `<strong>${sender}</strong><span>${row.message}</span>`;
        list.appendChild(item);
      }
    }
    this.modalCard.appendChild(list);
    this.modalBackdrop.classList.remove("hidden");
  }

  openDirectoryModal() {
    this.modalCard.innerHTML = "";
    const head = document.createElement("div");
    head.className = "ch3d-deed-header";
    head.innerHTML = `<div><div class="ch3d-deed-kicker">3D ESTATE DIRECTORY</div><h3 class="ch3d-deed-title">Visit Classmate Homes</h3></div>`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ch3d-deed-close";
    closeBtn.textContent = "CLOSE";
    closeBtn.addEventListener("click", () => this.closeModal());
    head.appendChild(closeBtn);
    this.modalCard.appendChild(head);

    const list = document.createElement("div");
    list.className = "h3d-directory-list";
    for (const h of this._directoryList) {
      const row = document.createElement("div");
      row.className = "ch3d-bp-item";
      const label = formatResidentLabel(h);
      const meta = document.createElement("div");
      meta.className = "ch3d-bp-meta";
      meta.innerHTML = `<strong>${label}${h.isSelf ? " (My House)" : ""}</strong><span>${h.plot_name} \u00B7 Luxury ${h.luxury_score} \u00B7 ${h.rooms_count} Rooms</span>`;

      const visitBtn = document.createElement("button");
      visitBtn.type = "button";
      visitBtn.className = "ch3d-btn ch3d-btn-gold ch3d-btn-compact";
      visitBtn.textContent = h.isSelf ? "ENTER MINE" : "VISIT";
      visitBtn.addEventListener("click", () => {
        this.closeModal();
        if (typeof this.handlers.onVisitTarget === "function") {
          this.handlers.onVisitTarget(h.isSelf ? "" : h.login_id);
        }
      });
      row.append(meta, visitBtn);
      list.appendChild(row);
    }
    this.modalCard.appendChild(list);
    this.modalBackdrop.classList.remove("hidden");
  }

  dispose() {
    if (this.visitorBar.parentNode) this.visitorBar.parentNode.removeChild(this.visitorBar);
    if (this.modalBackdrop.parentNode) this.modalBackdrop.parentNode.removeChild(this.modalBackdrop);
  }
}
