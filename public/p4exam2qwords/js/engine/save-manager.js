/* ==========================================================================
   DETECTIVE NOIR '49 — SAVE MANAGER (localStorage Persistence)
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});
  const STORAGE_KEY = 'detective_noir_49_rain_city_v1';

  const DEFAULT_DATA = {
    audioMuted: false,
    mode: 'classroom',
    inProgress: null,
    bestRun: null
  };

  Noir49.SaveManager = {
    load: function () {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return Object.assign({}, DEFAULT_DATA);
        const parsed = JSON.parse(raw);
        return Object.assign({}, DEFAULT_DATA, parsed);
      } catch (err) {
        return Object.assign({}, DEFAULT_DATA);
      }
    },

    save: function (patch) {
      try {
        const current = this.load();
        const next = Object.assign({}, current, patch);
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      } catch (err) {
        return null;
      }
    },

    saveProgress: function (snapshot) {
      return this.save({ inProgress: snapshot });
    },

    clearProgress: function () {
      return this.save({ inProgress: null });
    },

    saveBestRun: function (summary) {
      const current = this.load();
      if (!current.bestRun || summary.cleanCount >= current.bestRun.cleanCount) {
        this.save({ bestRun: summary });
      }
    },

    hasResumableRun: function () {
      const data = this.load();
      return Boolean(
        data.inProgress &&
          typeof data.inProgress.currentIndex === 'number' &&
          data.inProgress.currentIndex > 0 &&
          data.inProgress.currentIndex < Noir49.QUESTION_BANK.length
      );
    }
  };
})(window);
