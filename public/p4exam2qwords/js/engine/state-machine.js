/* ==========================================================================
   DETECTIVE NOIR '49 — GAME STATE MACHINE
   States: TITLE -> CASE_INTRO -> MAGNIFIER -> INTERROGATION -> CASE_CLEARED -> DEBRIEF
           (+ BADGE_REVOKED in Hardboiled Ironman Mode)
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  const STATES = {
    TITLE: 'TITLE',
    CASE_INTRO: 'CASE_INTRO',
    MAGNIFIER: 'MAGNIFIER',
    INTERROGATION: 'INTERROGATION',
    CASE_CLEARED: 'CASE_CLEARED',
    DEBRIEF: 'DEBRIEF',
    BADGE_REVOKED: 'BADGE_REVOKED'
  };

  Noir49.STATES = STATES;

  Noir49.StateMachine = {
    state: STATES.TITLE,
    mode: 'classroom', // 'classroom' | 'hardboiled'
    currentIndex: 0,
    currentCaseId: 1,
    activeQuestion: null,

    // Tracking & scoring
    solvedIds: [],
    cleanIds: [],      // Questions cracked on first try
    mistakeIds: [],    // Questions where at least 1 wrong card was slammed
    wrongAttemptsOnCurrent: 0,
    caseStars: { 1: 5, 2: 5, 3: 5 },
    strikesUsed: 0,
    maxStrikes: 3,
    streak: 0,
    bestStreak: 0,
    magnifierFound: false,
    questionResolved: false,

    _listeners: [],

    subscribe: function (fn) {
      this._listeners.push(fn);
    },

    emit: function (event, payload) {
      for (let i = 0; i < this._listeners.length; i++) {
        try {
          this._listeners[i](event, payload, this);
        } catch (err) {
          console.error('[Noir49 StateMachine]', err);
        }
      }
    },

    setMode: function (mode) {
      this.mode = mode === 'hardboiled' ? 'hardboiled' : 'classroom';
      Noir49.SaveManager.save({ mode: this.mode });
      this.emit('modeChanged', { mode: this.mode });
    },

    startNewCampaign: function (mode) {
      if (mode) this.mode = mode;
      Noir49.QuestionEngine.initCampaign();

      this.currentIndex = 0;
      this.currentCaseId = 1;
      this.solvedIds = [];
      this.cleanIds = [];
      this.mistakeIds = [];
      this.wrongAttemptsOnCurrent = 0;
      this.caseStars = { 1: 5, 2: 5, 3: 5 };
      this.strikesUsed = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.magnifierFound = false;
      this.questionResolved = false;

      Noir49.SaveManager.clearProgress();
      this.enterCaseIntro(1);
    },

    resumeSavedCampaign: function () {
      const saved = Noir49.SaveManager.load();
      if (!saved.inProgress) {
        this.startNewCampaign(this.mode);
        return;
      }
      Noir49.QuestionEngine.initCampaign();
      const p = saved.inProgress;
      this.mode = p.mode || 'classroom';
      this.currentIndex = p.currentIndex || 0;
      this.currentCaseId = p.currentCaseId || 1;
      this.solvedIds = Array.isArray(p.solvedIds) ? p.solvedIds.slice() : [];
      this.cleanIds = Array.isArray(p.cleanIds) ? p.cleanIds.slice() : [];
      this.mistakeIds = Array.isArray(p.mistakeIds) ? p.mistakeIds.slice() : [];
      this.caseStars = Object.assign({ 1: 5, 2: 5, 3: 5 }, p.caseStars || {});
      this.strikesUsed = p.strikesUsed || 0;
      this.streak = p.streak || 0;
      this.bestStreak = p.bestStreak || 0;
      this.wrongAttemptsOnCurrent = 0;
      this.questionResolved = false;

      this.loadQuestionAt(this.currentIndex);
    },

    persistSnapshot: function () {
      Noir49.SaveManager.saveProgress({
        mode: this.mode,
        currentIndex: this.currentIndex,
        currentCaseId: this.currentCaseId,
        solvedIds: this.solvedIds,
        cleanIds: this.cleanIds,
        mistakeIds: this.mistakeIds,
        caseStars: this.caseStars,
        strikesUsed: this.strikesUsed,
        streak: this.streak,
        bestStreak: this.bestStreak
      });
    },

    getCurrentCase: function () {
      return Noir49.CASES.find(function (c) {
        return c.id === this.currentCaseId;
      }, this) || Noir49.CASES[0];
    },

    enterCaseIntro: function (caseId) {
      this.currentCaseId = caseId;
      this.state = STATES.CASE_INTRO;
      this.emit('stateChanged', {
        state: this.state,
        caseData: this.getCurrentCase()
      });
    },

    beginCurrentCase: function () {
      this.loadQuestionAt(this.currentIndex);
    },

    loadQuestionAt: function (index) {
      const prepared = Noir49.QuestionEngine.prepareQuestion(index);
      if (!prepared) {
        this.enterDebrief();
        return;
      }

      this.currentIndex = index;
      this.currentCaseId = prepared.caseId;
      this.activeQuestion = prepared;
      this.wrongAttemptsOnCurrent = 0;
      this.questionResolved = false;
      this.magnifierFound = prepared.mode !== 'magnifier';

      this.state = prepared.mode === 'magnifier' ? STATES.MAGNIFIER : STATES.INTERROGATION;
      this.persistSnapshot();

      this.emit('questionLoaded', {
        state: this.state,
        question: prepared,
        caseData: this.getCurrentCase()
      });
    },

    triggerMagnifierClueFound: function () {
      if (this.state !== STATES.MAGNIFIER || this.magnifierFound) return;
      this.magnifierFound = true;
      this.state = STATES.INTERROGATION;
      this.emit('magnifierFound', {
        state: this.state,
        question: this.activeQuestion
      });
    },

    submitChoice: function (optionIndex) {
      if (this.state !== STATES.INTERROGATION || this.questionResolved || !this.activeQuestion) {
        return;
      }

      const q = this.activeQuestion;
      const chosen = q.options[optionIndex];
      if (!chosen) return;

      if (chosen.isCorrect) {
        this.questionResolved = true;
        if (this.solvedIds.indexOf(q.id) === -1) {
          this.solvedIds.push(q.id);
        }
        if (this.wrongAttemptsOnCurrent === 0) {
          if (this.cleanIds.indexOf(q.id) === -1) this.cleanIds.push(q.id);
          this.streak += 1;
          if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        } else {
          this.streak = 0;
        }

        this.persistSnapshot();

        this.emit('answerCorrect', {
          optionIndex: optionIndex,
          question: q,
          wasClean: this.wrongAttemptsOnCurrent === 0,
          streak: this.streak
        });
      } else {
        this.wrongAttemptsOnCurrent += 1;
        this.streak = 0;
        if (this.mistakeIds.indexOf(q.id) === -1) {
          this.mistakeIds.push(q.id);
        }

        // Deduct star in current case (min 1 star in Classroom mode)
        if (this.caseStars[q.caseId] > 1) {
          this.caseStars[q.caseId] -= 1;
        }

        let badgeRevoked = false;
        if (this.mode === 'hardboiled') {
          this.strikesUsed += 1;
          if (this.strikesUsed >= this.maxStrikes) {
            badgeRevoked = true;
          }
        }

        this.persistSnapshot();

        this.emit('answerWrong', {
          optionIndex: optionIndex,
          question: q,
          blooper: Noir49.getRandomBlooper(),
          caseStars: this.caseStars[q.caseId],
          strikesUsed: this.strikesUsed,
          badgeRevoked: badgeRevoked
        });

        if (badgeRevoked) {
          this.state = STATES.BADGE_REVOKED;
          this.emit('badgeRevoked', {
            strikesUsed: this.strikesUsed,
            solvedCount: this.solvedIds.length
          });
        }
      }
    },

    switchToClassroomAfterRevoke: function () {
      this.mode = 'classroom';
      this.strikesUsed = 0;
      this.state = STATES.INTERROGATION;
      this.persistSnapshot();
      this.emit('modeChanged', { mode: 'classroom' });
      this.loadQuestionAt(this.currentIndex);
    },

    advanceAfterSolve: function () {
      if (!this.questionResolved) return;

      const nextIndex = this.currentIndex + 1;
      const total = Noir49.QuestionEngine.getTotalCount();
      const finishedCaseId = this.currentCaseId;

      if (nextIndex >= total) {
        this.currentIndex = total;
        this.enterCaseCleared(finishedCaseId, true);
        return;
      }

      const nextQ = Noir49.QuestionEngine.getByIndex(nextIndex);
      this.currentIndex = nextIndex;

      if (nextQ.caseId !== finishedCaseId) {
        this.enterCaseCleared(finishedCaseId, false);
      } else {
        this.loadQuestionAt(nextIndex);
      }
    },

    enterCaseCleared: function (caseId, isFinalCase) {
      this.state = STATES.CASE_CLEARED;
      const caseQuestions = Noir49.QuestionEngine.getByCaseId(caseId);
      const cleanInCase = caseQuestions.filter(function (q) {
        return this.cleanIds.indexOf(q.id) !== -1;
      }, this).length;

      const caseData = Noir49.CASES.find(function (c) {
        return c.id === caseId;
      }) || Noir49.CASES[0];

      this.emit('caseCleared', {
        caseData: caseData,
        isFinalCase: isFinalCase,
        stars: this.caseStars[caseId] || 5,
        cleanCount: cleanInCase,
        totalInCase: caseQuestions.length
      });
    },

    proceedFromCaseCleared: function () {
      const total = Noir49.QuestionEngine.getTotalCount();
      if (this.currentIndex >= total) {
        this.enterDebrief();
      } else {
        const nextQ = Noir49.QuestionEngine.getByIndex(this.currentIndex);
        this.enterCaseIntro(nextQ.caseId);
      }
    },

    enterDebrief: function () {
      this.state = STATES.DEBRIEF;
      const total = Noir49.QuestionEngine.getTotalCount();
      const cleanCount = this.cleanIds.length;
      const accuracy = total > 0 ? cleanCount / total : 0;

      const tier = Noir49.NEWSPAPER_TIERS.find(function (t) {
        return accuracy >= t.minAccuracy;
      }) || Noir49.NEWSPAPER_TIERS[Noir49.NEWSPAPER_TIERS.length - 1];

      const summary = {
        total: total,
        cleanCount: cleanCount,
        accuracy: accuracy,
        bestStreak: this.bestStreak,
        mode: this.mode,
        caseStars: Object.assign({}, this.caseStars),
        mistakeIds: this.mistakeIds.slice(),
        tier: tier
      };

      Noir49.SaveManager.saveBestRun(summary);
      Noir49.SaveManager.clearProgress();

      this.emit('debriefReady', summary);
    }
  };
})(window);
