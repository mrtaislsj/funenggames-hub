// SalvageStore.js - Career Persistence (Credits, Submersible Upgrades, XP, Accessibility) & Hub Sync
// Strict Zero-SVG, Zero-Emoji module

import { applyUpgradePurchase, normalizeUpgrades } from "./SubmersibleMath.js";

const DB_NAME = "AbyssalSalvageDB";
const STORE_NAME = "captain_career";
const LS_KEY = "abyssal_salvage_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  credits: 0,
  divesCleared: 0,
  bestGrade: "",
  bestDepth: 400,
  upgrades: {
    hull: 1,
    floodlights: 1,
    sonar: 1
  },
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  completedDives: {}
};

export class SalvageStore {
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
          upgrades: normalizeUpgrades(saved?.upgrades || this.profile.upgrades)
        };
      }
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    const nextUpgrades = patch.upgrades ? normalizeUpgrades(patch.upgrades) : normalizeUpgrades(this.profile.upgrades);
    this.profile = {
      ...this.profile,
      ...patch,
      upgrades: nextUpgrades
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

  async buyUpgrade(trackId) {
    const res = applyUpgradePurchase(this.profile.upgrades, this.profile.credits, trackId);
    if (!res.ok) return res;
    await this.save({
      credits: res.credits,
      upgrades: res.upgrades
    });
    return res;
  }

  async syncHubPoints(coinsEarned, diveId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `abyssal-salvage-${diveId || "dive"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Abyssal Salvage Dive Completed",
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
            game: "abyssal-salvage",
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
