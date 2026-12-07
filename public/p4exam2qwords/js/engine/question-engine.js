/* ==========================================================================
   DETECTIVE NOIR '49 — QUESTION ENGINE
   - Preserves the user's Easy → Hard progression (Q1–Q25 across Cases 1–3)
   - Randomizes A / B / C / D answer positions every single time a scene loads
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  function fisherYatesShuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  Noir49.QuestionEngine = {
    _orderedQuestions: [],

    /**
     * Build the ordered campaign list sorted strictly Easy -> Hard (Q1 -> Q25).
     */
    initCampaign: function () {
      const bank = (Noir49.QUESTION_BANK || []).slice();
      bank.sort(function (a, b) {
        if (a.difficulty !== b.difficulty) return a.difficulty - b.difficulty;
        return a.id - b.id;
      });
      this._orderedQuestions = bank;
      return this._orderedQuestions;
    },

    getAll: function () {
      if (!this._orderedQuestions.length) this.initCampaign();
      return this._orderedQuestions;
    },

    getTotalCount: function () {
      return this.getAll().length;
    },

    getByIndex: function (index) {
      const list = this.getAll();
      return list[index] || null;
    },

    getByCaseId: function (caseId) {
      return this.getAll().filter(function (q) {
        return q.caseId === caseId;
      });
    },

    /**
     * Prepares a live playable instance of question[index] with freshly
     * randomized A / B / C / D options every single time it is called.
     */
    prepareQuestion: function (index) {
      const base = this.getByIndex(index);
      if (!base) return null;

      const taggedOptions = base.options.map(function (text) {
        return {
          text: text,
          isCorrect: text === base.answer
        };
      });

      const shuffled = fisherYatesShuffle(taggedOptions);
      const labels = ['A', 'B', 'C', 'D'];
      let correctIndex = 0;

      const renderedOptions = shuffled.map(function (item, idx) {
        if (item.isCorrect) correctIndex = idx;
        return {
          label: labels[idx],
          text: item.text,
          isCorrect: item.isCorrect
        };
      });

      const maxOptionLen = renderedOptions.reduce(function (max, opt) {
        return Math.max(max, opt.text.length);
      }, 0);

      return {
        index: index,
        base: base,
        id: base.id,
        caseId: base.caseId,
        difficulty: base.difficulty,
        mode: base.mode,
        suspectId: base.suspectId,
        clueName: base.clueName || '',
        clueIcon: base.clueIcon || '',
        hotspot: base.hotspot || { x: 0.5, y: 0.6 },
        leadLine: base.leadLine,
        prompt: base.prompt,
        answer: base.answer,
        explanation: base.explanation,
        polaroidCaption: base.polaroidCaption,
        options: renderedOptions,
        correctIndex: correctIndex,
        useWideLayout: maxOptionLen > 24
      };
    }
  };
})(window);
