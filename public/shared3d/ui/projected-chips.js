// Distance-Culled, Vertically De-Overlapped 3D-to-DOM Sign Chip Projector
// Ensures street plot tags, owner nameplates, and landmark signs remain crisp, stationary,
// high-contrast, and never pile into overlapping blobs on classroom projectors or 4:3 iPads.
// Zero vector markup, zero emojis.

import * as THREE from "three";

export class ProjectedChipLayer {
  constructor(container) {
    this.root = document.createElement("div");
    this.root.className = "ch3d-chip-layer";
    if (container) container.appendChild(this.root);

    this.items = new Map();
    this._projVec = new THREE.Vector3();
  }

  clear() {
    this.items.clear();
    this.root.innerHTML = "";
  }

  /**
   * Registers or updates a projected DOM sign chip.
   * item: { id, worldPos: THREE.Vector3, kicker, title, badge, tone, priority, maxDist, onClick }
   */
  upsertChip(item) {
    let rec = this.items.get(item.id);
    if (!rec) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ch3d-sign-chip";
      const kickerEl = document.createElement("span");
      kickerEl.className = "ch3d-chip-kicker";
      const titleEl = document.createElement("span");
      titleEl.className = "ch3d-chip-title";
      const actionEl = document.createElement("span");
      actionEl.className = "ch3d-chip-action";
      btn.append(kickerEl, titleEl, actionEl);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (typeof rec.onClick === "function") rec.onClick(rec.id);
      });
      this.root.appendChild(btn);
      rec = {
        id: item.id,
        el: btn,
        kickerEl,
        titleEl,
        actionEl,
        worldPos: new THREE.Vector3(),
        priority: 0,
        maxDist: 62,
        visibleFilter: true,
        onClick: null
      };
      this.items.set(item.id, rec);
    }

    rec.worldPos.copy(item.worldPos);
    rec.priority = item.priority || 0;
    rec.maxDist = item.maxDist || 64;
    rec.visibleFilter = item.visible !== false;
    rec.onClick = item.onClick || null;

    const nextTone = item.tone || "default";
    if (rec.tone !== nextTone) {
      rec.tone = nextTone;
      rec.el.dataset.tone = nextTone;
    }
    const nextSelected = Boolean(item.selected);
    if (rec.selected !== nextSelected) {
      rec.selected = nextSelected;
      rec.el.classList.toggle("is-selected", nextSelected);
    }
    if (rec.kickerText !== (item.kicker || "")) {
      rec.kickerText = item.kicker || "";
      rec.kickerEl.textContent = rec.kickerText;
      rec.kickerEl.style.display = rec.kickerText ? "block" : "none";
    }
    if (rec.titleText !== (item.title || "")) {
      rec.titleText = item.title || "";
      rec.titleEl.textContent = rec.titleText;
    }
    if (rec.actionText !== (item.action || "")) {
      rec.actionText = item.action || "";
      rec.actionEl.textContent = rec.actionText;
      rec.actionEl.style.display = rec.actionText ? "inline-block" : "none";
    }
  }

  update(camera, viewportWidth, viewportHeight, maxVisible = 8) {
    if (!camera || viewportWidth <= 0 || viewportHeight <= 0) return;

    const candidates = [];
    for (const rec of this.items.values()) {
      if (!rec.visibleFilter) {
        rec.el.style.display = "none";
        continue;
      }
      const dist = camera.position.distanceTo(rec.worldPos);
      if (dist > rec.maxDist && !rec.selected) {
        rec.el.style.display = "none";
        continue;
      }
      this._projVec.copy(rec.worldPos).project(camera);
      if (this._projVec.z > 0.995 || this._projVec.z < -1.0) {
        rec.el.style.display = "none";
        continue;
      }
      const sx = (this._projVec.x * 0.5 + 0.5) * viewportWidth;
      const sy = (-this._projVec.y * 0.5 + 0.5) * viewportHeight;
      if (sx < -60 || sx > viewportWidth + 60 || sy < 44 || sy > viewportHeight - 36) {
        rec.el.style.display = "none";
        continue;
      }
      const score = (rec.selected ? 1000 : 0) + rec.priority * 40 - dist;
      candidates.push({ rec, sx, sy, dist, score });
    }

    candidates.sort((a, b) => b.score - a.score);
    const active = candidates.slice(0, Math.max(3, maxVisible));
    const hidden = candidates.slice(Math.max(3, maxVisible));
    for (let i = 0; i < hidden.length; i += 1) {
      hidden[i].rec.el.style.display = "none";
    }

    // Screen-space vertical collision de-overlap (sort bottom-to-top so lower signs hold anchor)
    active.sort((a, b) => b.sy - a.sy);
    const placedBoxes = [];
    const chipHalfW = 86;
    const chipH = 44;

    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      let targetX = Math.max(92, Math.min(viewportWidth - 92, c.sx));
      let targetY = c.sy;

      for (let pass = 0; pass < 4; pass += 1) {
        let collided = false;
        for (let j = 0; j < placedBoxes.length; j += 1) {
          const b = placedBoxes[j];
          if (Math.abs(targetX - b.x) < chipHalfW * 1.78 && Math.abs(targetY - b.y) < chipH) {
            targetY = b.y - chipH - 4;
            collided = true;
          }
        }
        if (!collided) break;
      }
      targetY = Math.max(54, Math.min(viewportHeight - 44, targetY));
      placedBoxes.push({ x: targetX, y: targetY });

      const fade = c.rec.selected ? 1 : Math.max(0.58, Math.min(1, 1.18 - c.dist / c.rec.maxDist));
      const scale = c.rec.selected ? 1.03 : Math.max(0.88, Math.min(1.0, 1.08 - c.dist * 0.0032));
      const el = c.rec.el;
      el.style.display = "flex";
      el.style.opacity = fade.toFixed(2);
      el.style.transform = `translate3d(${Math.round(targetX)}px, ${Math.round(targetY)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
      el.style.zIndex = String(c.rec.selected ? 35 : Math.max(10, 30 - i));
    }
  }

  dispose() {
    this.clear();
    if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
  }
}
