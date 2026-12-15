// BotanistStore.js - Career Persistence (Seed Credits, Heirloom Seeds, Biomes, Upgrades) & Hub Sync
// Strict Zero-SVG, Zero-Emoji module

import { applyUpgradePurchase, normalizeUpgrades } from "./BotanistMath.js";

const DB_NAME = "WastelandBotanistDB";
const STORE_NAME = "botanist_career";
const LS_KEY = "wasteland_botanist_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  credits: 0,
  harvestsCleared: 0,
  bestGrade: "",
  bestRestorationPct: 0,
  unlockedHeirlooms: [],
  restoredBiomeIds: [],
  upgrades: {
    cistern: 1,
    mycelium: 1,
    purifier: 1
  },
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  completedExpeditions: {}
};

export class BotanistStore {
  constructor() {
    this.profile = {
      ...DEFAULT_PROFILE,
      unlockedHeirlooms: [],
      restoredBiomeIds: [],
      upgrades: { ...DEFAULT_PROFILE.upgrades },
      completedExpeditions: {}
    };
    this.db = null;
  }

  _mergeProfile(raw = {}) {
    return {
      ...DEFAULT_PROFILE,
      ...this.profile,
      ...raw,
      unlockedHeirlooms: Array.isArray(raw?.unlockedHeirlooms)
        ? Array.from(new Set(raw.unlockedHeirlooms))
        : [...this.profile.unlockedHeirlooms],
      restoredBiomeIds: Array.isArray(raw?.restoredBiomeIds)
        ? Array.from(new Set(raw.restoredBiomeIds))
        : [...this.profile.restoredBiomeIds],
      upgrades: normalizeUpgrades(raw?.upgrades || this.profile.upgrades),
      completedExpeditions: {
        ...(this.profile.completedExpeditions || {}),
        ...(raw?.completedExpeditions || {})
      }
    };
  }

  async init() {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) {
          this.profile = this._mergeProfile(JSON.parse(raw));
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
        this.profile = this._mergeProfile(saved);
      }
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    const mergedHeirlooms = patch.unlockedHeirlooms
      ? Array.from(new Set([...(this.profile.unlockedHeirlooms || []), ...patch.unlockedHeirlooms]))
      : [...(this.profile.unlockedHeirlooms || [])];
    const mergedBiomes = patch.restoredBiomeIds
      ? Array.from(new Set([...(this.profile.restoredBiomeIds || []), ...patch.restoredBiomeIds]))
      : [...(this.profile.restoredBiomeIds || [])];

    this.profile = this._mergeProfile({
      ...patch,
      unlockedHeirlooms: mergedHeirlooms,
      restoredBiomeIds: mergedBiomes,
      upgrades: patch.upgrades ? normalizeUpgrades(patch.upgrades) : normalizeUpgrades(this.profile.upgrades)
    });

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

  async syncHubPoints(coinsEarned, expeditionId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `wasteland-botanist-${expeditionId || "exp"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Wasteland Botanist Harvest Completed",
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
            game: "wasteland-botanist",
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
