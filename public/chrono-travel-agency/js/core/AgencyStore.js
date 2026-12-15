// AgencyStore.js - Concierge Career Persistence & FunEngHub Coin Integration
// Zero vector markup, Zero pictographs

const DB_NAME = "ChronoTravelAgencyDB";
const STORE_NAME = "concierge_career";
const LS_KEY = "chrono_travel_agency_v1";

export const CONCIERGE_RANKS = [
  { minXp: 0, title: "TRAINEE CLERK" },
  { minXp: 450, title: "TIMELINE AGENT" },
  { minXp: 1100, title: "SENIOR CONCIERGE" },
  { minXp: 2200, title: "CHRONO DIRECTOR" },
  { minXp: 3800, title: "GRAND TEMPORALIST" }
];

export function getConciergeRank(xp = 0) {
  const val = Math.max(0, Number(xp) || 0);
  let title = CONCIERGE_RANKS[0].title;
  for (const rank of CONCIERGE_RANKS) {
    if (val >= rank.minXp) title = rank.title;
  }
  return title;
}

const DEFAULT_PROFILE = {
  xp: 0,
  totalCoinsSynced: 0,
  shiftsCompleted: 0,
  totalClientsCleared: 0,
  bestGrade: "",
  bestScore: 0,
  bestTipCombo: 0,
  preferredDifficulty: "agent",
  muted: false,
  fontScale: 1,
  hyperlegible: false,
  highContrast: false,
  reducedMotion: false,
  shiftGrades: {}
};

export class AgencyStore {
  constructor() {
    this.profile = { ...DEFAULT_PROFILE, shiftGrades: {} };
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
            shiftGrades: { ...(parsed?.shiftGrades || {}) }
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
        const getReq = tx.objectStore(STORE_NAME).get("profile");
        getReq.onsuccess = () => resolve(getReq.result || null);
        getReq.onerror = () => resolve(null);
      });
      if (saved) {
        this.profile = {
          ...DEFAULT_PROFILE,
          ...this.profile,
          ...saved,
          shiftGrades: { ...(this.profile.shiftGrades || {}), ...(saved?.shiftGrades || {}) }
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
      shiftGrades: {
        ...(this.profile.shiftGrades || {}),
        ...(patch.shiftGrades || {})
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

  async syncHubPoints(coinsEarned, shiftId = "full-shift", score = 0) {
    try {
      const clampedPoints = Math.max(1, Math.min(100, Math.round(Number(coinsEarned) || 0)));
      if (!clampedPoints) return { synced: false, points: 0 };

      const runId = `chrono-travel-agency-${shiftId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const g = typeof window !== "undefined" ? window : null;
      const hub = g?.FunEngHub;

      if (hub && typeof hub.awardPoints === "function") {
        const data = await hub.awardPoints({
          points: clampedPoints,
          score: Math.max(0, Math.round(Number(score) || 0)),
          runId,
          reason: "Chrono-Travel Agency Shift Completed",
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
            game: "chrono-travel-agency",
            points: clampedPoints,
            score: Math.max(0, Math.round(Number(score) || 0)),
            runId,
            kind: "complete"
          })
        });
        if (!res.ok) return { synced: false, points: clampedPoints };
        const data = await res.json();
        return {
          synced: !!(data && data.ok !== false),
          awarded: data?.awarded ?? clampedPoints,
          totalPoints: data?.points ?? null,
          data
        };
      }

      return { synced: false, points: clampedPoints };
    } catch (_) {
      return { synced: false, points: 0 };
    }
  }
}
