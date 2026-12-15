// TowerStore.js - Career Persistence (Promotion Stripes, Credits, Tower Upgrades, Accessibility) & Hub Sync
// Strict Zero-SVG, Zero-Emoji module

import { applyUpgradePurchase, getPromotionRank, normalizeUpgrades } from "./PromotionMath.js";

const DB_NAME = "StarportTower9DB";
const STORE_NAME = "controller_career";
const LS_KEY = "starport_tower_9_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  credits: 0,
  shiftsCleared: 0,
  bestGrade: "",
  bestSafety: 0,
  upgrades: {
    squelch: 1,
    radar: 1,
    clamps: 1
  },
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  completedMissions: {}
};

export class TowerStore {
  constructor() {
    this.profile = {
      ...DEFAULT_PROFILE,
      upgrades: { ...DEFAULT_PROFILE.upgrades }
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
            upgrades: normalizeUpgrades(parsed?.upgrades)
          };
        }
      }
    } catch (_) {
      // Ignore storage restrictions
    }

    if (typeof indexedDB === "undefined") return this.profile;
    try {
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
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
          upgrades: normalizeUpgrades(saved?.upgrades || this.profile.upgrades)
        };
      }
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    const nextUpgrades = patch.upgrades
      ? normalizeUpgrades(patch.upgrades)
      : normalizeUpgrades(this.profile.upgrades);
    this.profile = {
      ...this.profile,
      ...patch,
      upgrades: nextUpgrades
    };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LS_KEY, JSON.stringify(this.profile));
      }
    } catch (_) {
      // Ignore storage errors
    }
    if (this.db) {
      try {
        await new Promise((resolve) => {
          const tx = this.db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(this.profile, "profile");
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch (_) {
        // Ignore IDB errors
      }
    }
    return this.profile;
  }

  async buyUpgrade(trackId) {
    const res = applyUpgradePurchase(this.profile.upgrades, this.profile.credits, trackId);
    if (!res.ok) return res;
    await this.save({
      credits: res.credits,
      upgrades: res.upgrades
    });
    return res;
  }

  async recordCompletedShift(missionId, audit) {
    const prevRank = getPromotionRank(this.profile.xp);
    const nextXp = (Number(this.profile.xp) || 0) + (Number(audit.xpEarned) || 0);
    const nextCredits = (Number(this.profile.credits) || 0) + (Number(audit.creditsEarned) || 0);
    const nextRank = getPromotionRank(nextXp);

    const gradeRank = { S: 4, A: 3, B: 2, C: 1, "": 0 };
    const bestGrade =
      (gradeRank[audit.grade] || 0) >= (gradeRank[this.profile.bestGrade] || 0)
        ? audit.grade
        : this.profile.bestGrade;

    const completedMissions = {
      ...(this.profile.completedMissions || {}),
      [missionId]: {
        grade: audit.grade,
        safetyRating: audit.safetyRating,
        clearedAt: Date.now()
      }
    };

    await this.save({
      xp: nextXp,
      credits: nextCredits,
      shiftsCleared: (Number(this.profile.shiftsCleared) || 0) + 1,
      bestGrade,
      bestSafety: Math.max(Number(this.profile.bestSafety) || 0, Number(audit.safetyRating) || 0),
      completedMissions
    });

    return {
      promoted: nextRank.stripes > prevRank.stripes,
      prevRank,
      nextRank
    };
  }

  async syncHubPoints(pointsEarned, missionId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(pointsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `starport-tower-9-${missionId || "shift"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Starport Tower 9 Shift Completed",
          kind: "complete"
        });
        return { synced: Boolean(data && data.ok !== false), data };
      }
      if (typeof fetch === "function") {
        const res = await fetch("/api/points", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            game: "starport-tower-9",
            points: clampedPoints,
            score: Math.max(0, Math.round(Number(score) || 0)),
            runId,
            kind: "complete"
          })
        });
        if (!res.ok) return { synced: false };
        const data = await res.json();
        return { synced: Boolean(data && data.ok !== false), data };
      }
    } catch (_) {
      // Ignore offline/local mode
    }
    return { synced: false };
  }
}
