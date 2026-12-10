// ShiftSelect.js — Specialty Selection, Ward Case Picker, Med-Bay Gear & Live 32-Bit Inspection Stage
import { SPECIALTIES, MED_GEAR, getRankForXp } from "../core/ClinicalMath.js";
import { getMedSpriteCanvas } from "../sprites/med-sprites.js";

export class ShiftSelect {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render({ wards, selectedWardId, selectedSpecialty, profile, onSelectSpecialty, onSelectWard, onInspectSprite, onStartShift }) {
    this.rootEl.textContent = "";
    const rank = getRankForXp(profile.xp || 0);

    // Left column: Specialties + Unlockable Med-Bay Gear
    const leftCol = document.createElement("div");
    leftCol.className = "panel-box";

    const h1 = document.createElement("h2");
    h1.className = "panel-heading";
    h1.textContent = "1. SELECT MEDICAL SPECIALTY";
    leftCol.appendChild(h1);

    const specGrid = document.createElement("div");
    specGrid.className = "specialty-grid";
    for (const spec of Object.values(SPECIALTIES)) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `specialty-card${selectedSpecialty === spec.id ? " selected" : ""}`;
      card.dataset.specialty = spec.id;

      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 96;
      c.className = "ward-thumb";
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getMedSpriteCanvas(spec.id), 0, 0, 96, 96);

      const title = document.createElement("h4");
      title.textContent = spec.name;
      const role = document.createElement("div");
      role.style.fontFamily = "var(--font-mono)";
      role.style.fontSize = "0.7rem";
      role.style.color = "var(--bio-cyan)";
      role.textContent = spec.role;
      const desc = document.createElement("p");
      desc.textContent = spec.perk;

      card.append(c, title, role, desc);
      card.addEventListener("click", () => onSelectSpecialty(spec.id));
      specGrid.appendChild(card);
    }
    leftCol.appendChild(specGrid);

    // Career Rank & Unlockable Med-Bay Gear
    const hGear = document.createElement("h2");
    hGear.className = "panel-heading";
    hGear.style.marginTop = "18px";
    hGear.textContent = `MED-BAY GEAR · RANK: ${rank.name.toUpperCase()} (${profile.xp || 0} XP)`;
    leftCol.appendChild(hGear);

    const gearGrid = document.createElement("div");
    gearGrid.className = "gear-grid";
    for (const g of MED_GEAR) {
      const unlocked = (profile.xp || 0) >= g.unlockXp;
      const card = document.createElement("div");
      card.className = `gear-card${unlocked ? " unlocked" : ""}`;
      card.title = "Click to inspect 32-bit live animation";

      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getMedSpriteCanvas(g.id), 0, 0, 96, 96);

      const name = document.createElement("strong");
      name.style.fontSize = "0.8rem";
      name.textContent = g.name;
      const st = document.createElement("span");
      st.style.fontFamily = "var(--font-mono)";
      st.style.fontSize = "0.68rem";
      st.style.color = unlocked ? "var(--bio-emerald)" : "var(--bio-amber)";
      st.textContent = unlocked ? "EQUIPPED" : `UNLOCK AT ${g.unlockXp} XP`;

      card.append(c, name, st);
      card.addEventListener("click", () => onInspectSprite(g.id, g.name, g.desc));
      gearGrid.appendChild(card);
    }
    leftCol.appendChild(gearGrid);

    // Right column: Ward Case Selection & Launch
    const rightCol = document.createElement("div");
    rightCol.className = "panel-box";

    const h2 = document.createElement("h2");
    h2.className = "panel-heading";
    h2.textContent = "2. SELECT CLINICAL WARD CASE";
    rightCol.appendChild(h2);

    const wardList = document.createElement("div");
    wardList.className = "ward-list";
    for (const w of wards) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `ward-card${selectedWardId === w.id ? " selected" : ""}`;
      card.dataset.wardId = w.id;

      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 96;
      c.className = "ward-thumb";
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getMedSpriteCanvas(w.id), 0, 0, 96, 96);
      c.addEventListener("click", (e) => {
        e.stopPropagation();
        onInspectSprite(w.id, w.title, w.brief);
      });

      const info = document.createElement("div");
      info.style.flex = "1";
      const wt = document.createElement("div");
      wt.style.fontWeight = "800";
      wt.style.fontSize = "0.96rem";
      wt.textContent = w.title;
      const wm = document.createElement("div");
      wm.style.fontFamily = "var(--font-mono)";
      wm.style.fontSize = "0.72rem";
      wm.style.color = "var(--bio-cyan)";
      wm.style.margin = "3px 0";
      const best = profile.completedWards?.[w.id];
      wm.textContent = `${w.questions.length} QUERIES · ${w.difficulty}${best ? ` · BEST GRADE: ${best}` : ""}`;
      const wb = document.createElement("div");
      wb.style.fontSize = "0.8rem";
      wb.style.color = "var(--ink-muted)";
      wb.textContent = w.brief;
      info.append(wt, wm, wb);

      card.append(c, info);
      card.addEventListener("click", () => onSelectWard(w.id));
      wardList.appendChild(card);
    }
    rightCol.appendChild(wardList);

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "10px";
    actions.style.marginTop = "16px";

    const startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.id = "launchShiftBtn";
    startBtn.className = "clinical-btn emerald";
    startBtn.style.flex = "1";
    startBtn.textContent = "BEGIN CLINICAL SHIFT";
    startBtn.addEventListener("click", onStartShift);

    const studioLink = document.createElement("a");
    studioLink.href = "./studio/triage-studio.html";
    studioLink.className = "clinical-btn";
    studioLink.style.textDecoration = "none";
    studioLink.textContent = "EDUCATOR TRIAGE STUDIO";

    actions.append(startBtn, studioLink);
    rightCol.appendChild(actions);

    this.rootEl.append(leftCol, rightCol);
  }
}
