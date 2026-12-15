// FlightAuditDossier.js - Post-Shift Flight Audit, Promotion Stripes Summary & Hub Sync Dossier
// Strict Zero-SVG, Zero-Emoji module

import { drawPromotionStripes } from "../render/StarportSpriteAtlas.js";

export class FlightAuditDossier {
  constructor({ container, onReplayShift, onReturnHub }) {
    this.container = container;
    this.onReplayShift = onReplayShift;
    this.onReturnHub = onReturnHub;
  }

  render({ audit, rankInfo, promoted, hubSynced }) {
    if (!this.container || !audit) return;
    this.container.innerHTML = "";

    const card = document.createElement("section");
    card.className = "orbital-panel audit-card";

    const headRow = document.createElement("div");
    headRow.style.display = "flex";
    headRow.style.flexWrap = "wrap";
    headRow.style.alignItems = "center";
    headRow.style.justifyContent = "space-between";
    headRow.style.gap = "12px";

    const titleWrap = document.createElement("div");
    const kicker = document.createElement("div");
    kicker.className = "hub-kicker";
    kicker.textContent = promoted
      ? "PROMOTION EARNED // NEW TOWER 9 CLEARANCE STRIPE UNLOCKED!"
      : "ORBITAL DISPATCH SHIFT COMPLETE // FLIGHT AUDIT LOGGED";
    const h2 = document.createElement("h2");
    h2.className = "hub-headline";
    h2.textContent = `SHIFT RATING: GRADE ${audit.grade} // ${rankInfo.title}`;
    titleWrap.appendChild(kicker);
    titleWrap.appendChild(h2);

    const stripePlate = document.createElement("canvas");
    stripePlate.width = 92;
    stripePlate.height = 30;
    stripePlate.className = "pixel-icon";
    drawPromotionStripes(stripePlate, rankInfo.stripes);

    headRow.appendChild(titleWrap);
    headRow.appendChild(stripePlate);
    card.appendChild(headRow);

    // Metrics Summary
    const grid = document.createElement("div");
    grid.className = "audit-summary-grid";
    const stats = [
      ["FIRST-TRY CLEARANCES", `${audit.firstTryCount}/${audit.totalQuestions}`],
      ["SAFETY RATING", `${audit.safetyRating}%`],
      ["FINAL CONGESTION", `${audit.airspaceCongestion}%`],
      ["SHIPS DIVERTED", String(audit.diversions)],
      ["CREDITS EARNED", `+${audit.creditsEarned} CR`],
      ["CAREER XP", `+${audit.xpEarned} XP`],
      ["HUB REWARD", hubSynced ? `+${audit.hubPointsEarned} PTS SYNCED` : `+${audit.hubPointsEarned} PTS`]
    ];

    for (const [label, val] of stats) {
      const box = document.createElement("div");
      box.className = "audit-stat-box";
      const l = document.createElement("div");
      l.className = "audit-stat-label";
      l.textContent = label;
      const v = document.createElement("div");
      v.className = "audit-stat-val";
      v.textContent = val;
      box.appendChild(l);
      box.appendChild(v);
      grid.appendChild(box);
    }
    card.appendChild(grid);

    // Flight Log Breakdown
    const logList = document.createElement("div");
    logList.className = "audit-log-list";
    for (const item of audit.flightLogs) {
      const row = document.createElement("div");
      row.className = "audit-log-item";
      const top = document.createElement("div");
      top.style.fontFamily = "var(--font-mono)";
      top.style.fontSize = "0.73rem";
      top.style.color = "var(--text-cyan)";
      top.textContent = `Q${item.number} :: ${item.callsign} ${item.firstTry ? "[FIRST-TRY]" : "[RECOVERED]"}`;
      const body = document.createElement("div");
      body.style.marginTop = "3px";
      body.textContent = `${item.prompt} -> ${item.chosenAnswer}`;
      row.appendChild(top);
      row.appendChild(body);
      logList.appendChild(row);
    }
    card.appendChild(logList);

    // Actions
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "12px";

    const hubBtn = document.createElement("button");
    hubBtn.type = "button";
    hubBtn.className = "tower-btn launch-cta";
    hubBtn.textContent = "RETURN TO TOWER DECK & UPGRADE SYSTEMS";
    hubBtn.addEventListener("click", () => {
      if (typeof this.onReturnHub === "function") this.onReturnHub();
    });

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "tower-btn";
    replayBtn.textContent = "FLY ANOTHER DISPATCH SHIFT";
    replayBtn.addEventListener("click", () => {
      if (typeof this.onReplayShift === "function") this.onReplayShift();
    });

    actions.appendChild(hubBtn);
    actions.appendChild(replayBtn);
    card.appendChild(actions);

    this.container.appendChild(card);
  }
}
