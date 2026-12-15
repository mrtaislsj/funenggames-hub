// CuratorStore.js - Career Persistence (Sovereigns, Forensic Tool Upgrades, XP, Accessibility) & Hub Sync
// Strict Zero-SVG, Zero-Emoji module

import { applyUpgradePurchase, normalizeUpgrades } from "./ForensicMath.js";

const DB_NAME = "CuratorsLoupeDB";
const STORE_NAME = "curator_career";
const LS_KEY = "curators_loupe_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  credits: 100,
  lotsAuthenticated: 0,
  bestGrade: "",
  upgrades: {
    uvLight: 1,
    xrayOverlay: 1,
    loupePrecision: 1
  },
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  completedLots: {}
};

export class CuratorStore {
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

  async recordCertificate(report) {
    const rankOrder = { S: 4, A: 3, B: 2, C: 1, "": 0 };
    const prevBest = this.profile.bestGrade || "";
    const nextBest =
      (rankOrder[report.grade] || 0) >= (rankOrder[prevBest] || 0) ? report.grade : prevBest;

    const completedLots = {
      ...(this.profile.completedLots || {}),
      [report.lotId]: {
        grade: nextBest,
        clearedAt: Date.now()
      }
    };

    return this.save({
      xp: (this.profile.xp || 0) + (report.xpEarned || 0),
      credits: (this.profile.credits || 0) + (report.creditsEarned || 0),
      lotsAuthenticated: (this.profile.lotsAuthenticated || 0) + 1,
      bestGrade: nextBest,
      completedLots
    });
  }

  async syncHubPoints(pointsEarned, lotId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(pointsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `curators-loupe-${lotId || "lot407"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "The Curator's Loupe Appraisal Sealed",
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
            game: "curators-loupe",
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
