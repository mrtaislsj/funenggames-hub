// Cross-Exam Chronicles — Career Progression & Telemetry Persistence

const STORAGE_KEY = "cross_exam_chronicles_save_v1";

const RANKS = [
  { minXp: 0, title: "Junior Law Clerk" },
  { minXp: 400, title: "Defense Counsel" },
  { minXp: 1000, title: "Senior Litigator" },
  { minXp: 2000, title: "Ace Jurist" },
  { minXp: 3500, title: "Grand Arbiter of Evidence" }
];

export class StorageManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // ignore storage errors in restricted contexts
    }
    return {
      totalXp: 0,
      casesCleared: [],
      bestScore: 0,
      history: []
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage quota errors
    }
  }

  getRank(xp = this.data.totalXp) {
    let current = RANKS[0].title;
    for (const r of RANKS) {
      if (xp >= r.minXp) current = r.title;
    }
    return current;
  }

  recordTrial(summary) {
    this.data.totalXp += summary.xpEarned;
    if (summary.won && !this.data.casesCleared.includes(summary.caseId)) {
      this.data.casesCleared.push(summary.caseId);
    }
    if (summary.xpEarned > this.data.bestScore) {
      this.data.bestScore = summary.xpEarned;
    }
    this.data.history.unshift({
      date: new Date().toISOString(),
      caseId: summary.caseId,
      won: summary.won,
      xpEarned: summary.xpEarned,
      accuracy: summary.accuracy
    });
    this.data.history = this.data.history.slice(0, 20);
    this.save();
  }
}
