// TacticianStore.js - Career Persistence (Match Credits, Roster Upgrades, XP, Accessibility) & FunEngHub Sync
// Strict Zero-SVG, Zero-Emoji module

import { applyRosterUpgrade, normalizeRoster } from "./RosterMath.js";

const DB_NAME = "HalftimeTacticianDB";
const STORE_NAME = "coach_career";
const LS_KEY = "halftime_tactician_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  credits: 0,
  matchesCleared: 0,
  bestGrade: "",
  bestMargin: 0,
  roster: {
    playmaker: 1,
    striker: 1,
    captain: 0,
    analyst: 0
  },
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  completedMatches: {}
};

export class TacticianStore {
  constructor() {
    this.profile = {
      ...DEFAULT_PROFILE,
      roster: normalizeRoster(DEFAULT_PROFILE.roster)
    };
    this.db = null;
  }

  async init() {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.profile = {
            ...DEFAULT_PROFILE,
            ...parsed,
            roster: normalizeRoster(parsed?.roster)
          };
        }
      }
    } catch (_) {}

    if (typeof indexedDB === "undefined") return this.profile;
    try {
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const saved = await new Promise((resolve) => {
        const tx = this.db.transaction(STORE_NAME, "readonly");
        const r = tx.objectStore(STORE_NAME).get("profile");
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
      if (saved) {
        this.profile = {
          ...DEFAULT_PROFILE,
          ...this.profile,
          ...saved,
          roster: normalizeRoster(saved?.roster || this.profile.roster)
        };
      }
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    const nextRoster = patch.roster ? normalizeRoster(patch.roster) : normalizeRoster(this.profile.roster);
    this.profile = {
      ...this.profile,
      ...patch,
      roster: nextRoster
    };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LS_KEY, JSON.stringify(this.profile));
      }
    } catch (_) {}
    if (this.db) {
      try {
        await new Promise((resolve) => {
          const tx = this.db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(this.profile, "profile");
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch (_) {}
    }
    return this.profile;
  }

  async upgradeAthlete(athleteId) {
    const res = applyRosterUpgrade(this.profile.roster, this.profile.credits, athleteId);
    if (!res.ok) return res;
    await this.save({
      credits: res.credits,
      roster: res.roster
    });
    return res;
  }

  async syncHubPoints(coinsEarned, matchId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `halftime-tactician-${matchId || "match"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Halftime Tactician Match Completed",
          kind: "complete"
        });
        return { synced: !!(data && data.ok !== false), data };
      }
      if (typeof fetch === "function") {
        const res = await fetch("/api/points", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            game: "halftime-tactician",
            points: clampedPoints,
            score: Math.max(0, Math.round(Number(score) || 0)),
            runId,
            kind: "complete"
          })
        });
        return { synced: res.ok };
      }
      return { synced: false };
    } catch (_) {
      return { synced: false };
    }
  }
}
