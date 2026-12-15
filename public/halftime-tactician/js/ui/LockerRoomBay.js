// LockerRoomBay.js - View 1: Halftime Locker Room, 32-Bit Pitch Preview & 4-Athlete Squad Recruitment Bay
// Strict Zero-SVG, Zero-Emoji module

import {
  ROSTER_ATHLETES,
  getCoachRank,
  getNextUpgradeCost,
  normalizeRoster
} from "../core/RosterMath.js";
import { createPixelIcon, drawAthletePortrait } from "../render/TacticianSpriteAtlas.js";

export class LockerRoomBay {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(profile, matchData, handlers = {}) {
    if (!this.rootEl) return null;
    const roster = normalizeRoster(profile?.roster);
    const credits = profile?.credits || 0;
    const xp = profile?.xp || 0;
    const rank = getCoachRank(xp);
    const bestGrade = profile?.bestGrade || "--";
    const matchesCleared = profile?.matchesCleared || 0;

    this.rootEl.innerHTML = "";

    // Hero Halftime Briefing + Live 32-Bit Stadium Pitch Showcase
    const hero = document.createElement("section");
    hero.className = "tactical-card locker-hero-grid";

    const briefing = document.createElement("div");
    briefing.className = "locker-briefing-col";
    briefing.innerHTML = `
      <div class="halftime-alert-pill">HALFTIME DEFICIT: ${matchData.homeTeam.code} ${matchData.homeTeam.halftimeScore} - ${matchData.awayTeam.halftimeScore} ${matchData.awayTeam.code}</div>
      <h2 class="locker-headline">CHAMPIONSHIP 2ND-HALF GAME PLAN</h2>
      <p class="locker-lead">
        You are the Head Strategist for <strong>${matchData.homeTeam.name}</strong>. Read the P.3 scouting letter
        (<em>${matchData.title}</em>), tap the proving evidence sentence to blow the Whistle Lock off your clipboard,
        and chain first-tap streaks to activate your athletes' RPG traits!
      </p>
      <div class="career-stat-row">
        <span class="stat-chip">COACH RANK: <strong>${rank.title.toUpperCase()}</strong></span>
        <span class="stat-chip">MATCHES WON: <strong>${matchesCleared}</strong></span>
        <span class="stat-chip">BEST GRADE: <strong>${bestGrade}</strong></span>
        <span class="stat-chip gold-chip">CREDITS: <strong>${credits} CR</strong></span>
      </div>
      <div class="rule-callout-strip">
        <span><strong>Q1-Q7:</strong> Tap proving sentence to unlock play-calls</span>
        <span><strong>Q8-Q9 (TRUE/FALSE):</strong> Auto-unlocked (no evidence tap needed)</span>
        <span><strong>ANTI-SPAM:</strong> Wrong taps burn Timeouts + Clock &amp; trigger 2s Crowd Boo</span>
      </div>
    `;

    const ctaRow = document.createElement("div");
    ctaRow.className = "locker-cta-row";
    const kickBtn = document.createElement("button");
    kickBtn.type = "button";
    kickBtn.id = "btnKickoffMatch";
    kickBtn.className = "stadium-btn kickoff-cta";
    kickBtn.appendChild(createPixelIcon("whistle", 20));
    const kickLabel = document.createElement("span");
    kickLabel.textContent = "KICK OFF 2ND HALF // ENTER TACTICAL DESK";
    kickBtn.appendChild(kickLabel);
    kickBtn.addEventListener("click", () => {
      if (typeof handlers.onKickoff === "function") handlers.onKickoff();
    });
    ctaRow.appendChild(kickBtn);
    briefing.appendChild(ctaRow);

    const previewCol = document.createElement("div");
    previewCol.className = "locker-preview-col";
    const previewFrame = document.createElement("div");
    previewFrame.className = "locker-canvas-frame";
    const previewCanvas = document.createElement("canvas");
    previewCanvas.id = "lockerPreviewCanvas";
    previewCanvas.width = 560;
    previewCanvas.height = 224;
    previewFrame.appendChild(previewCanvas);

    const previewCap = document.createElement("div");
    previewCap.className = "locker-canvas-caption";
    previewCap.textContent = "LIVE 32-BIT STADIUM FLOODLIGHT PITCH // SQUAD FORMATION FEED";
    previewCol.appendChild(previewFrame);
    previewCol.appendChild(previewCap);

    hero.appendChild(briefing);
    hero.appendChild(previewCol);
    this.rootEl.appendChild(hero);

    // 4-Athlete Squad Roster & Streak Trait Upgrade Bay
    const rosterSection = document.createElement("section");
    rosterSection.className = "locker-roster-section";
    const sectionHeader = document.createElement("div");
    sectionHeader.className = "section-header-bar";
    sectionHeader.innerHTML = `
      <h3 class="section-title">CHAMPIONSHIP ATHLETE ROSTER // READING-STREAK RPG TRAITS</h3>
      <span class="section-sub">Earn Match Credits from second-half comebacks to recruit and level up your squad</span>
    `;
    rosterSection.appendChild(sectionHeader);

    const grid = document.createElement("div");
    grid.className = "athlete-roster-grid";

    for (const athlete of ROSTER_ATHLETES) {
      const lv = roster[athlete.id] || 0;
      const nextCost = getNextUpgradeCost(roster, athlete.id);
      const canAfford = nextCost !== null && credits >= nextCost;

      const card = document.createElement("article");
      card.className = `tactical-card athlete-card ${lv === 0 ? "athlete-benched" : "athlete-active"}`;
      card.style.setProperty("--athlete-accent", athlete.accent);

      const topRow = document.createElement("div");
      topRow.className = "athlete-card-top";

      const portraitCanvas = document.createElement("canvas");
      portraitCanvas.width = 64;
      portraitCanvas.height = 64;
      portraitCanvas.className = "athlete-portrait-canvas";
      drawAthletePortrait(portraitCanvas, athlete.id, lv, lv >= 2);

      const meta = document.createElement("div");
      meta.className = "athlete-meta";
      meta.innerHTML = `
        <div class="athlete-role-line">
          <span class="jersey-tag">#${athlete.number}</span>
          <span class="role-tag">${athlete.role}</span>
          <span class="lv-tag">${lv === 0 ? "FREE AGENT" : `LV ${lv} / ${athlete.maxLevel}`}</span>
        </div>
        <h4 class="athlete-name">${athlete.name}</h4>
        <div class="trait-badge">TRAIT: ${athlete.traitName}</div>
      `;

      topRow.appendChild(portraitCanvas);
      topRow.appendChild(meta);
      card.appendChild(topRow);

      const desc = document.createElement("p");
      desc.className = "athlete-summary";
      desc.textContent = athlete.tiers[lv] || athlete.summary;
      card.appendChild(desc);

      if (nextCost !== null) {
        const nextPreview = document.createElement("div");
        nextPreview.className = "athlete-next-tier";
        nextPreview.textContent = `NEXT -> ${athlete.tiers[lv + 1]}`;
        card.appendChild(nextPreview);
      }

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = `stadium-btn upgrade-btn ${canAfford ? "can-afford" : ""}`;
      if (nextCost === null) {
        upBtn.disabled = true;
        upBtn.textContent = "MAX CHAMPIONSHIP TIER";
      } else {
        upBtn.disabled = !canAfford;
        upBtn.textContent = lv === 0
          ? `RECRUIT TO SQUAD (${nextCost} CR)`
          : `UPGRADE TO LV ${lv + 1} (${nextCost} CR)`;
        upBtn.addEventListener("click", () => {
          if (typeof handlers.onUpgradeAthlete === "function") {
            handlers.onUpgradeAthlete(athlete.id);
          }
        });
      }
      card.appendChild(upBtn);
      grid.appendChild(card);
    }

    rosterSection.appendChild(grid);
    this.rootEl.appendChild(rosterSection);

    return previewCanvas;
  }
}
