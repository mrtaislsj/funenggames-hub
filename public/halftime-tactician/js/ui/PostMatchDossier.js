// PostMatchDossier.js - View 3: Post-Match Championship Box Score & Play-by-Play Audit
// Strict Zero-SVG, Zero-Emoji module

import { getCoachRank } from "../core/RosterMath.js";
import { createPixelIcon } from "../render/TacticianSpriteAtlas.js";

export class PostMatchDossier {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(report, profile, handlers = {}) {
    if (!this.rootEl || !report) return;
    const rank = getCoachRank(profile?.xp || 0);

    this.rootEl.innerHTML = "";

    const card = document.createElement("section");
    card.className = "tactical-card boxscore-card";

    const banner = document.createElement("div");
    banner.className = "boxscore-hero-banner";

    const trophyWrap = document.createElement("div");
    trophyWrap.className = "boxscore-trophy-badge";
    trophyWrap.appendChild(createPixelIcon("trophy", 44));

    const titleWrap = document.createElement("div");
    titleWrap.className = "boxscore-title-col";
    titleWrap.innerHTML = `
      <div class="boxscore-kicker">${
        report.comebackWon ? "CHAMPIONSHIP COMEBACK VICTORY!" : "FINAL WHISTLE // SECOND HALF COMPLETE"
      }</div>
      <h2 class="boxscore-final-score">UND ${report.homeScore}  -  ${report.awayScore} RVL</h2>
      <div class="boxscore-sub">P.3 READING DOSSIER: ${report.matchTitle.toUpperCase()} // COACH RANK: ${rank.title.toUpperCase()}</div>
    `;

    const gradeBadge = document.createElement("div");
    gradeBadge.className = `grade-emblem grade-${report.grade.toLowerCase()}`;
    gradeBadge.innerHTML = `
      <span class="grade-caption">GRADE</span>
      <strong class="grade-letter">${report.grade}</strong>
    `;

    banner.appendChild(trophyWrap);
    banner.appendChild(titleWrap);
    banner.appendChild(gradeBadge);
    card.appendChild(banner);

    // Key Telemetry Summary Metrics
    const metricsGrid = document.createElement("div");
    metricsGrid.className = "boxscore-metrics-grid";
    const metrics = [
      { label: "CLEAN 1ST-TRY PLAYS", val: `${report.firstTryPlayClears} / ${report.totalPlays}` },
      { label: "BEST READING STREAK", val: `${report.bestAnswerStreak}X` },
      { label: "PLAYMAKER SPLITS", val: `${report.playmakerActivations}` },
      { label: "MATCH CREDITS EARNED", val: `+${report.creditsEarned} CR` },
      { label: "COACH XP EARNED", val: `+${report.xpEarned} XP` },
      { label: "HUB POINTS AWARDED", val: `+${report.coinsEarned} PTS` }
    ];
    for (const m of metrics) {
      const box = document.createElement("div");
      box.className = "metric-tile";
      box.innerHTML = `
        <span class="metric-label">${m.label}</span>
        <strong class="metric-value">${m.val}</strong>
      `;
      metricsGrid.appendChild(box);
    }
    card.appendChild(metricsGrid);

    // Play-by-Play Transcript Recap
    const tableWrap = document.createElement("div");
    tableWrap.className = "boxscore-log-list";
    for (const row of report.playLogs) {
      const item = document.createElement("div");
      item.className = "playlog-row";
      item.innerHTML = `
        <span class="playlog-num">Q${row.number}</span>
        <div class="playlog-body">
          <div class="playlog-q">${row.prompt}</div>
          <div class="playlog-a">ANSWER: <strong>${row.chosenOption}</strong></div>
        </div>
        <span class="playlog-pts">+${row.pointsScored} PTS ${row.cleanPlay ? "// CLEAN" : ""}</span>
      `;
      tableWrap.appendChild(item);
    }
    card.appendChild(tableWrap);

    // Action Buttons
    const actions = document.createElement("div");
    actions.className = "boxscore-actions";

    const btnLocker = document.createElement("button");
    btnLocker.type = "button";
    btnLocker.className = "stadium-btn kickoff-cta";
    btnLocker.textContent = "RETURN TO LOCKER ROOM (UPGRADE ATHLETE ROSTER)";
    btnLocker.addEventListener("click", () => {
      if (typeof handlers.onReturnLocker === "function") handlers.onReturnLocker();
    });

    const btnReplay = document.createElement("button");
    btnReplay.type = "button";
    btnReplay.className = "stadium-btn";
    btnReplay.textContent = "REPLAY CHAMPIONSHIP 2ND HALF";
    btnReplay.addEventListener("click", () => {
      if (typeof handlers.onReplayMatch === "function") handlers.onReplayMatch();
    });

    actions.appendChild(btnLocker);
    actions.appendChild(btnReplay);
    card.appendChild(actions);

    this.rootEl.appendChild(card);
  }
}
