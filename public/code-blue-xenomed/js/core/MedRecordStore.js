// MedRecordStore.js — IndexedDB + localStorage Career Persistence & Hub /api/points Sync
const DB_NAME = "CodeBlueXenomedDB";
const STORE_NAME = "career";
const LS_KEY = "code_blue_xenomed_v1";

const DEFAULT_PROFILE = {
  xp: 0,
  totalCasesCleared: 0,
  bestScore: 0,
  specialty: "surgeon",
  muted: false,
  volume: 0.7,
  highContrast: false,
  hyperlegible: false,
  completedWards: {},
  history: []
};

export class MedRecordStore {
  constructor() {
    this.profile = { ...DEFAULT_PROFILE };
    this.db = null;
  }

  async init() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) this.profile = { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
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
      if (saved) this.profile = { ...DEFAULT_PROFILE, ...this.profile, ...saved };
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    this.profile = { ...this.profile, ...patch };
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.profile));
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

  async syncHubPoints(coinsEarned, wardId, score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false };
      const runId = `code-blue-xenomed-${wardId || "ward"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const hub = window.FunEngHub;
      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: wardId ? `Ward ${wardId} Cleared` : "Ward Cleared",
          kind: "complete"
        });
        return { synced: !!(data && data.ok !== false), data };
      }
      const res = await fetch("/api/points", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "code-blue-xenomed",
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          kind: "complete"
        })
      });
      return { synced: res.ok };
    } catch (_) {
      return { synced: false };
    }
  }
}
