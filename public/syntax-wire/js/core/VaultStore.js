// VaultStore.js - Operative Career Persistence (XP, Grades, Accessibility) & FunEngHub Coin Sync
// Strict Zero-SVG, Zero-Emoji module

const DB_NAME = "SyntaxWireVaultDB";
const STORE_NAME = "operative_career";
const LS_KEY = "syntax_wire_v1";

export const OPERATIVE_RANKS = [
  { minXp: 0, title: "CADET CUTTER" },
  { minXp: 400, title: "CIPHER TECH" },
  { minXp: 1000, title: "VAULT SPECIALIST" },
  { minXp: 2000, title: "CHIEF DEFUSER" },
  { minXp: 3500, title: "PHANTOM DIRECTOR" }
];

export function getOperativeRank(xp = 0) {
  const val = Math.max(0, Number(xp) || 0);
  let current = OPERATIVE_RANKS[0].title;
  for (const r of OPERATIVE_RANKS) {
    if (val >= r.minXp) current = r.title;
  }
  return current;
}

const DEFAULT_PROFILE = {
  xp: 0,
  totalCoinsSynced: 0,
  missionsCleared: 0,
  bestGrade: "",
  bestScore: 0,
  bestStreak: 0,
  preferredDifficulty: "operative",
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  sectorGrades: {}
};

export class VaultStore {
  constructor() {
    this.profile = { ...DEFAULT_PROFILE, sectorGrades: {} };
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
            sectorGrades: { ...(parsed?.sectorGrades || {}) }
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
          sectorGrades: { ...(this.profile.sectorGrades || {}), ...(saved?.sectorGrades || {}) }
        };
      }
    } catch (_) {
      this.db = null;
    }
    return this.profile;
  }

  async save(patch = {}) {
    this.profile = {
      ...this.profile,
      ...patch,
      sectorGrades: {
        ...(this.profile.sectorGrades || {}),
        ...(patch.sectorGrades || {})
      }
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

  async syncHubPoints(coinsEarned, missionId = "full-vault", score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false, points: 0 };
      const runId = `syntax-wire-${missionId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;

      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Syntax Wire: Bomb Defusal Completed",
          kind: "complete"
        });
        return {
          synced: !!(data && data.ok !== false),
          awarded: data?.awarded ?? clampedPoints,
          totalPoints: data?.points ?? null,
          data
        };
      }

      if (typeof fetch === "function") {
        const res = await fetch("/api/points", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            game: "syntax-wire",
            points: clampedPoints,
            score: Math.max(0, Math.round(Number(score) || 0)),
            runId,
            kind: "complete"
          })
        });
        if (!res.ok) return { synced: false, points: clampedPoints };
        let payload = null;
        try {
          payload = await res.json();
        } catch (_) {}
        return {
          synced: true,
          awarded: payload?.awarded ?? clampedPoints,
          totalPoints: payload?.points ?? null,
          data: payload
        };
      }

      return { synced: false, points: clampedPoints };
    } catch (_) {
      return { synced: false, points: 0 };
    }
  }
}
