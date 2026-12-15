// RosterStrip.js - Live In-Match 4-Athlete Squad Streak Strip & Analyst Tactical Tools
// Strict Zero-SVG, Zero-Emoji module

import { ROSTER_ATHLETES } from "../core/RosterMath.js";
import { createPixelIcon, drawAthletePortrait } from "../render/TacticianSpriteAtlas.js";

export class RosterStrip {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, handlers = {}) {
    if (!this.rootEl || !snapshot) return;
    const stats = snapshot.rosterStats;
    const roster = stats?.roster || { playmaker: 1, striker: 1, captain: 0, analyst: 0 };

    this.rootEl.innerHTML = "";

    const topRow = document.createElement("div");
    topRow.className = "roster-strip-grid";

    for (const athlete of ROSTER_ATHLETES) {
      const lv = roster[athlete.id] || 0;
      let statusText = "FREE AGENT";
      let charged = false;

      if (athlete.id === "playmaker") {
        if (snapshot.playmakerTriggeredThisPlay) {
          statusText = "SPLIT FIRED!";
          charged = true;
        } else {
          statusText = `1ST-TAP ${snapshot.playmakerCharge}/2`;
          charged = snapshot.playmakerCharge >= 1;
        }
      } else if (athlete.id === "striker") {
        if (snapshot.strikerActive) {
          statusText = `SURGE ${snapshot.answerStreak}X!`;
          charged = true;
        } else {
          statusText = `STREAK ${snapshot.answerStreak}/${stats.strikerStreakThreshold}`;
        }
      } else if (athlete.id === "captain") {
        if (lv >= 1) {
          statusText = `SHIELD -${Math.round((1 - stats.clockPenaltyScale) * 100)}%`;
          charged = true;
        } else {
          statusText = "LOCKER RECRUIT";
        }
      } else if (athlete.id === "analyst") {
        statusText = lv >= 1 ? `TOOLS LV ${lv}` : "STARTER SCAN";
        charged = lv >= 1;
      }

      const mini = document.createElement("div");
      mini.className = `roster-mini-card ${charged ? "mini-charged" : ""} ${lv === 0 ? "mini-benched" : ""}`;
      mini.style.setProperty("--athlete-accent", athlete.accent);

      const pCanvas = document.createElement("canvas");
      pCanvas.width = 40;
      pCanvas.height = 40;
      pCanvas.className = "mini-portrait-canvas";
      drawAthletePortrait(pCanvas, athlete.id, lv, charged);

      const info = document.createElement("div");
      info.className = "mini-athlete-info";
      info.innerHTML = `
        <div class="mini-name-line">#${athlete.number} ${athlete.role}</div>
        <div class="mini-status-line">${statusText}</div>
      `;

      mini.appendChild(pCanvas);
      mini.appendChild(info);
      topRow.appendChild(mini);
    }

    this.rootEl.appendChild(topRow);

    // Tactical Sideline Action Buttons (Analyst Film Scan, Playbook Cut, Huddle Breather)
    const toolRow = document.createElement("div");
    toolRow.className = "sideline-tools-row";

    const toolDefs = [
      {
        id: "scan",
        icon: "scan",
        label: `FILM SCAN (${snapshot.tools?.scan || 0})`,
        title: "Dim non-target paragraphs in Wendy's letter",
        disabled: (snapshot.tools?.scan || 0) <= 0 || snapshot.filmScanActive || snapshot.booLocked
      },
      {
        id: "cut",
        icon: "cut",
        label: `PLAY CUT (${snapshot.tools?.cut || 0})`,
        title: "Scratch 1 wrong play-call option (Recruit #24 Sora)",
        disabled: (snapshot.tools?.cut || 0) <= 0 || snapshot.booLocked
      },
      {
        id: "breather",
        icon: "bolt",
        label: `BREATHER (${snapshot.tools?.breather || 0})`,
        title: "Restore Play-Clock Seconds (Upgrade #24 Sora Lv 2+)",
        disabled:
          (snapshot.tools?.breather || 0) <= 0 ||
          snapshot.playClock >= snapshot.maxPlayClock ||
          snapshot.booLocked
      }
    ];

    for (const t of toolDefs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stadium-btn sideline-tool-btn";
      btn.title = t.title;
      btn.disabled = Boolean(t.disabled);
      btn.appendChild(createPixelIcon(t.icon, 15));
      const span = document.createElement("span");
      span.textContent = t.label;
      btn.appendChild(span);
      btn.addEventListener("click", () => {
        if (typeof handlers.onUseTool === "function") {
          handlers.onUseTool(t.id);
        }
      });
      toolRow.appendChild(btn);
    }

    this.rootEl.appendChild(toolRow);
  }
}
