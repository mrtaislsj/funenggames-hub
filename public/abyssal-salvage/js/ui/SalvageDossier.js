// SalvageDossier.js - View 3: Post-Dive Salvage Audit Dossier & Upgrade Return CTA
// Strict Zero-SVG, Zero-Emoji module

import { createPixelIcon } from "../render/AbyssalSpriteAtlas.js";

export class SalvageDossier {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(report, profile, { onReturnDrydock, onReplayDive }) {
    if (!this.rootEl || !report) return;
    this.rootEl.textContent = "";

    const card = document.createElement("section");
    card.className = "brass-panel audit-dossier-card";

    const topRow = document.createElement("div");
    topRow.className = "audit-hero-row";

    const leftCluster = document.createElement("div");
    leftCluster.className = "icon-title-row";
    leftCluster.appendChild(createPixelIcon("trophy", 36));
    const titleWrap = document.createElement("div");
    const over = document.createElement("div");
    over.className = "cyan-tag";
    over.textContent = `EXPEDITION COMPLETE // MAX DEPTH ${report.maxDepthMeters}M`;
    const title = document.createElement("h2");
    title.className = "audit-main-title";
    title.textContent = `SALVAGE RECOVERED: "${report.diveTitle}"`;
    titleWrap.append(over, title);
    leftCluster.appendChild(titleWrap);

    const gradeSeal = document.createElement("div");
    gradeSeal.className = `grade-seal grade-${report.grade.toLowerCase()}`;
    gradeSeal.textContent = `GRADE ${report.grade}`;
    topRow.append(leftCluster, gradeSeal);
    card.appendChild(topRow);

    // 4 Telemetry Summary Stat Tiles
    const statsGrid = document.createElement("div");
    statsGrid.className = "audit-stats-grid";
    const stats = [
      ["credit", "SALVAGE CREDITS", `+${report.creditsEarned} CR (TOTAL: ${profile.credits} CR)`],
      ["trophy", "HUB ARCADE COINS", `+${report.coinsEarned} COINS SYNCED`],
      ["check", "FIRST-TRY ACCURACY", `${report.firstTryMcCount} / ${report.totalQuestions} STAGES`],
      ["o2", "RESERVES AT SURFACE", `O2 ${report.oxygenRemaining}% // BAT ${report.batteryRemaining}%`]
    ];
    for (const [ic, label, val] of stats) {
      const tile = document.createElement("div");
      tile.className = "audit-stat-tile";
      const lRow = document.createElement("div");
      lRow.className = "icon-title-row";
      lRow.appendChild(createPixelIcon(ic, 18));
      const lSpan = document.createElement("span");
      lSpan.className = "audit-stat-label";
      lSpan.textContent = label;
      lRow.appendChild(lSpan);
      const vDiv = document.createElement("div");
      vDiv.className = "audit-stat-value";
      vDiv.textContent = val;
      tile.append(lRow, vDiv);
      statsGrid.appendChild(tile);
    }
    card.appendChild(statsGrid);

    // Stage-by-Stage Expedition Log Review
    const logHeading = document.createElement("h3");
    logHeading.className = "audit-section-heading";
    logHeading.textContent = "STAGE-BY-STAGE SONAR VERIFICATION LOG";
    card.appendChild(logHeading);

    const logList = document.createElement("div");
    logList.className = "audit-log-list";
    for (const entry of report.questionLogs) {
      const row = document.createElement("div");
      row.className = "audit-log-row";
      const badge = document.createElement("span");
      badge.className = `audit-q-badge${entry.firstTryMc ? " clean" : ""}`;
      badge.textContent = `Q${entry.qNum} // ${entry.depthMeters}M`;
      const body = document.createElement("div");
      body.className = "audit-q-copy";
      const meta = document.createElement("div");
      meta.className = "audit-q-meta";
      meta.textContent = `${entry.skill.toUpperCase()} · +${entry.credits} CR · ${entry.firstTryMc ? "FIRST-TRY CLEAR" : "RECOVERED"}`;
      const exp = document.createElement("div");
      exp.className = "audit-q-exp";
      exp.textContent = entry.explanation;
      body.append(meta, exp);
      row.append(badge, body);
      logList.appendChild(row);
    }
    card.appendChild(logList);

    // Action Bar
    const actions = document.createElement("div");
    actions.className = "audit-actions-row";

    const drydockBtn = document.createElement("button");
    drydockBtn.type = "button";
    drydockBtn.className = "abyssal-btn launch-cta";
    drydockBtn.appendChild(createPixelIcon("hull", 18));
    const dTxt = document.createElement("span");
    dTxt.textContent = "RETURN TO DRYDOCK & UPGRADE SUBMERSIBLE";
    drydockBtn.appendChild(dTxt);
    drydockBtn.addEventListener("click", () => onReturnDrydock());

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "abyssal-btn";
    replayBtn.appendChild(createPixelIcon("sonar", 18));
    const rTxt = document.createElement("span");
    rTxt.textContent = "DIVE AGAIN";
    replayBtn.appendChild(rTxt);
    replayBtn.addEventListener("click", () => onReplayDive());

    actions.append(drydockBtn, replayBtn);
    card.appendChild(actions);

    this.rootEl.appendChild(card);
  }
}
