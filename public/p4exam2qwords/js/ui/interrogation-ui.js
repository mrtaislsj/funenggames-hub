/* ==========================================================================
   DETECTIVE NOIR '49 — INTERROGATION UI, TYPEWRITER ENGINE & MANILA DECK
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  Noir49.InterrogationUI = {
    els: {},
    typeTimer: null,
    stampTimer: null,
    isTyping: false,
    fullLeadText: '',

    init: function () {
      this.els = {
        viewport: document.getElementById('noir-viewport'),
        phoneSlot: document.getElementById('phone-testimony-slot'),
        hudBar: document.getElementById('hud-bar'),
        hudCaseBadge: document.getElementById('hud-case-badge'),
        hudCaseTitle: document.getElementById('hud-case-title'),
        hudProgress: document.getElementById('hud-progress'),
        hudRating: document.getElementById('hud-rating'),
        hudStrikes: document.getElementById('hud-strikes'),
        caseboardCount: document.getElementById('caseboard-count'),

        magnifierHud: document.getElementById('magnifier-hud'),
        magnifierInstruction: document.getElementById('magnifier-instruction'),
        btnQuickInspect: document.getElementById('btn-quick-inspect'),
        deskMagnifierPanel: document.getElementById('desk-magnifier-panel'),
        magnifierDeskCopy: document.getElementById('magnifier-desk-copy'),

        testimonyBar: document.getElementById('testimony-bar'),
        speakerName: document.getElementById('speaker-name'),
        speakerRole: document.getElementById('speaker-role'),
        tellIndicator: document.getElementById('tell-indicator'),
        dialogueLead: document.getElementById('dialogue-lead'),
        questionTag: document.getElementById('question-tag'),
        questionText: document.getElementById('question-text'),

        deskPromptHint: document.getElementById('desk-prompt-hint'),
        deskStreakBadge: document.getElementById('desk-streak-badge'),
        deskScoreBadge: document.getElementById('desk-score-badge'),

        evidenceDeck: document.getElementById('evidence-deck'),
        cards: Array.prototype.slice.call(document.querySelectorAll('.evidence-card')),

        feedbackDrawer: document.getElementById('feedback-drawer'),
        feedbackTag: document.getElementById('feedback-tag'),
        feedbackBlooper: document.getElementById('feedback-blooper'),
        feedbackExplanation: document.getElementById('feedback-explanation'),
        btnFeedbackAction: document.getElementById('btn-feedback-action'),

        stampOverlay: document.getElementById('stamp-overlay'),
        stampMark: document.getElementById('stamp-mark')
      };

      const self = this;
      this.els.cards.forEach(function (cardBtn) {
        cardBtn.addEventListener('click', function () {
          if (cardBtn.disabled) return;
          const idx = Number(cardBtn.getAttribute('data-index'));
          Noir49.StateMachine.submitChoice(idx);
        });
      });

      this.els.btnFeedbackAction.addEventListener('click', function () {
        if (Noir49.StateMachine.questionResolved) {
          Noir49.StateMachine.advanceAfterSolve();
        } else {
          // Dismiss wrong-pick note so player can pick another Manila Evidence Card
          self.hideFeedbackDrawer();
        }
      });

      this.syncResponsiveTestimonyMount();
      window.addEventListener('resize', function () {
        self.syncResponsiveTestimonyMount();
      });
    },

    syncResponsiveTestimonyMount: function () {
      const isPhoneLayout =
        window.innerWidth <= 720 || window.innerWidth / Math.max(1, window.innerHeight) <= 0.8;
      const bar = this.els.testimonyBar;
      if (!bar) return;

      if (isPhoneLayout && bar.parentNode !== this.els.phoneSlot) {
        this.els.phoneSlot.appendChild(bar);
      } else if (!isPhoneLayout && bar.parentNode !== this.els.viewport) {
        this.els.viewport.appendChild(bar);
      }
    },

    updateHud: function (sm) {
      const caseData = sm.getCurrentCase();
      const total = Noir49.QuestionEngine.getTotalCount();
      const leadNum = Math.min(sm.currentIndex + 1, total);

      this.els.hudBar.hidden = false;
      this.els.hudCaseBadge.textContent = caseData.roman;
      this.els.hudCaseTitle.textContent = caseData.title.toUpperCase();
      this.els.hudProgress.textContent = 'LEAD ' + leadNum + ' / ' + total;
      this.els.caseboardCount.textContent = String(sm.solvedIds.length);
      this.els.deskScoreBadge.textContent = 'CRACKED: ' + sm.solvedIds.length + ' / ' + total;

      if (sm.streak >= 2) {
        this.els.deskStreakBadge.hidden = false;
        this.els.deskStreakBadge.textContent = 'STREAK ×' + sm.streak;
      } else {
        this.els.deskStreakBadge.hidden = true;
      }

      // 5-Star Rating display
      const stars = sm.caseStars[caseData.id] || 5;
      const starEls = this.els.hudRating.querySelectorAll('.star');
      for (let i = 0; i < starEls.length; i++) {
        starEls[i].classList.toggle('filled', i < stars);
      }

      // Hardboiled 3-Strike Indicator
      if (sm.mode === 'hardboiled') {
        this.els.hudStrikes.hidden = false;
        const pips = this.els.hudStrikes.querySelectorAll('.strike-pip');
        for (let p = 0; p < pips.length; p++) {
          pips[p].classList.toggle('used', p < sm.strikesUsed);
        }
      } else {
        this.els.hudStrikes.hidden = true;
      }
    },

    renderQuestionPrompt: function (promptText, filledAnswer) {
      const safe = escapeHtml(promptText);
      if (safe.indexOf('______') !== -1) {
        if (filledAnswer) {
          return safe.replace(
            '______',
            '<span class="question-blank filled-correct">' + escapeHtml(filledAnswer) + '</span>'
          );
        }
        return safe.replace('______', '<span class="question-blank">______</span>');
      }
      return safe;
    },

    startTypewriter: function (text) {
      if (this.typeTimer) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
      }
      this.fullLeadText = text || '';
      this.els.dialogueLead.textContent = '';
      this.isTyping = true;

      if (Noir49.PortraitRig) Noir49.PortraitRig.setSpeaking(true);

      let pos = 0;
      const self = this;
      this.typeTimer = setInterval(function () {
        pos += 2;
        if (pos >= self.fullLeadText.length) {
          self.els.dialogueLead.textContent = self.fullLeadText;
          self.stopTypewriter();
        } else {
          self.els.dialogueLead.textContent = self.fullLeadText.slice(0, pos);
          if (pos % 6 === 0 && Noir49.FoleyEngine) {
            Noir49.FoleyEngine.playTypewriterClick();
          }
        }
      }, 24);
    },

    stopTypewriter: function () {
      if (this.typeTimer) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
      }
      this.isTyping = false;
      if (Noir49.PortraitRig) Noir49.PortraitRig.setSpeaking(false);
    },

    renderMagnifierMode: function (q) {
      this.hideFeedbackDrawer();
      this.els.testimonyBar.hidden = true;
      this.els.evidenceDeck.hidden = true;
      this.els.magnifierHud.hidden = false;
      this.els.btnQuickInspect.hidden = true;
      this.els.deskMagnifierPanel.hidden = false;

      this.els.magnifierInstruction.textContent =
        'SWEEP AMBER LAMP OVER SCENE TO LOCATE: ' + (q.clueName || 'EVIDENCE').toUpperCase();
      this.els.magnifierDeskCopy.textContent =
        q.leadLine + ' Hover or tap the glowing evidence above to examine it.';
      this.els.deskPromptHint.textContent =
        'CRIME SCENE INSPECTION • LEAD ' + q.id + ' OF ' + Noir49.QuestionEngine.getTotalCount();
    },

    setMagnifierHovering: function (isHovering, clueName) {
      if (this.els.magnifierHud.hidden) return;
      this.els.btnQuickInspect.hidden = !isHovering;
      if (isHovering && clueName) {
        this.els.btnQuickInspect.textContent = 'INSPECT: ' + clueName.toUpperCase() + ' ▸';
      }
    },

    renderInterrogationMode: function (q) {
      this.hideFeedbackDrawer();
      this.els.magnifierHud.hidden = true;
      this.els.deskMagnifierPanel.hidden = true;
      this.els.testimonyBar.hidden = false;
      this.els.testimonyBar.classList.remove('is-contradiction');
      this.els.evidenceDeck.hidden = false;

      const suspect = Noir49.CHARACTERS[q.suspectId] || Noir49.CHARACTERS.sal;
      this.els.speakerName.textContent =
        q.mode === 'magnifier' ? 'PHYSICAL EVIDENCE: ' + q.clueName : suspect.name;
      this.els.speakerRole.textContent =
        q.mode === 'magnifier' ? 'CRIME SCENE EXHIBIT' : suspect.role;
      this.els.tellIndicator.hidden = q.mode === 'magnifier';

      this.els.questionTag.textContent =
        q.mode === 'magnifier' ? 'EXHIBIT #' + q.id : 'TESTIMONY #' + q.id;
      this.els.questionText.innerHTML = this.renderQuestionPrompt(q.prompt, null);

      this.startTypewriter(q.leadLine);

      // Populate 4 shuffled Manila Evidence Cards
      this.els.evidenceDeck.classList.toggle('deck-wide', Boolean(q.useWideLayout));
      this.els.deskPromptHint.textContent =
        'SLAM THE EVIDENCE CARD THAT COMPLETES THE QUESTION (KEYS 1–4)';

      for (let i = 0; i < this.els.cards.length; i++) {
        const btn = this.els.cards[i];
        const opt = q.options[i];
        btn.disabled = false;
        btn.classList.remove('is-correct', 'is-wrong');
        btn.querySelector('.card-corner-letter').textContent = opt.label;
        btn.querySelector('.card-body-text').textContent = opt.text;
        btn.querySelector('.card-stamp-badge').textContent = '';
      }
    },

    showCorrectOutcome: function (payload) {
      const q = payload.question;
      const idx = payload.optionIndex;
      const suspect = Noir49.CHARACTERS[q.suspectId] || Noir49.CHARACTERS.sal;

      this.stopTypewriter();
      this.els.testimonyBar.classList.add('is-contradiction');
      this.els.questionText.innerHTML = this.renderQuestionPrompt(q.prompt, q.answer);
      this.els.dialogueLead.textContent =
        q.mode === 'magnifier'
          ? 'Exhibit logged and pinned to the Caseboard with crimson yarn.'
          : suspect.crackedLine;

      // Disable all cards and stamp the winning card
      for (let i = 0; i < this.els.cards.length; i++) {
        this.els.cards[i].disabled = true;
      }
      const winCard = this.els.cards[idx];
      if (winCard) {
        winCard.classList.add('is-correct');
        winCard.querySelector('.card-stamp-badge').textContent = 'CONTRADICTION!';
      }

      this.triggerCenterStamp('CONTRADICTION!');

      // Show Red Ink Margin confirmation with grammar study note
      this.els.feedbackDrawer.hidden = false;
      this.els.feedbackDrawer.classList.add('is-success');
      this.els.feedbackTag.textContent = payload.wasClean ? '★ CLEAN CRACK' : 'CASE LOGGED';
      this.els.feedbackBlooper.textContent = 'Polaroid pinned to Caseboard.';
      this.els.feedbackExplanation.innerHTML = q.explanation;

      const isLastInCase =
        Noir49.StateMachine.currentIndex + 1 >= Noir49.QuestionEngine.getTotalCount() ||
        Noir49.QuestionEngine.getByIndex(Noir49.StateMachine.currentIndex + 1).caseId !== q.caseId;

      this.els.btnFeedbackAction.textContent = isLastInCase
        ? 'CLOSE CASE FILE ▸'
        : 'NEXT LEAD ▸';
    },

    showWrongOutcome: function (payload) {
      const idx = payload.optionIndex;
      const card = this.els.cards[idx];
      if (card) {
        card.disabled = true;
        card.classList.add('is-wrong');
        card.querySelector('.card-stamp-badge').textContent = 'FALSE LEAD';
      }

      if (payload.badgeRevoked) return;

      this.els.feedbackDrawer.hidden = false;
      this.els.feedbackDrawer.classList.remove('is-success');
      this.els.feedbackTag.textContent = 'NOIR BLOOPER • MARGIN CLUE';
      this.els.feedbackBlooper.textContent = '“' + payload.blooper + '”';
      this.els.feedbackExplanation.innerHTML =
        '<strong>Study Hint:</strong> ' + payload.question.explanation;
      this.els.btnFeedbackAction.textContent = 'PICK CORRECT CARD ▸';
    },

    hideFeedbackDrawer: function () {
      if (this.els.feedbackDrawer) {
        this.els.feedbackDrawer.hidden = true;
      }
    },

    triggerCenterStamp: function (label) {
      if (this.stampTimer) clearTimeout(this.stampTimer);
      const overlay = this.els.stampOverlay;
      const mark = this.els.stampMark;
      mark.textContent = label || 'CONTRADICTION!';
      overlay.hidden = false;
      // Restart CSS stamp slam animation cleanly
      mark.style.animation = 'none';
      void mark.offsetWidth;
      mark.style.animation = '';

      this.stampTimer = setTimeout(function () {
        overlay.hidden = true;
      }, 720);
    }
  };
})(window);
