/* ==========================================================================
   DETECTIVE NOIR '49 — CASE CLOSED SCREEN & 1949 NEWSPAPER FRONT PAGE FINALE
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.DebriefUI = {
    els: {},

    init: function () {
      this.els = {
        screenCaseCleared: document.getElementById('screen-case-cleared'),
        clearedActLabel: document.getElementById('cleared-act-label'),
        clearedCaseTitle: document.getElementById('cleared-case-title'),
        clearedStars: document.getElementById('cleared-stars'),
        clearedSummary: document.getElementById('cleared-summary'),
        clearedCleanCount: document.getElementById('cleared-clean-count'),
        clearedCluesCount: document.getElementById('cleared-clues-count'),
        btnNextCase: document.getElementById('btn-next-case'),
        btnBoardBetween: document.getElementById('btn-inspect-board-between'),

        debriefModal: document.getElementById('debrief-modal'),
        newsKicker: document.getElementById('news-kicker'),
        newsHeadline: document.getElementById('news-headline'),
        newsPhotoCanvas: document.getElementById('news-photo-canvas'),
        newsArticleCopy: document.getElementById('news-article-copy'),
        newsRank: document.getElementById('news-rank'),
        newsStars: document.getElementById('news-stars'),
        newsAccuracy: document.getElementById('news-accuracy'),
        newsStreak: document.getElementById('news-streak'),
        newsMode: document.getElementById('news-mode'),
        newsMissedSummary: document.getElementById('news-missed-summary'),
        newsStudyGrid: document.getElementById('news-study-grid'),
        btnNewsBoard: document.getElementById('btn-news-open-board'),
        btnNewsReplay: document.getElementById('btn-news-replay')
      };

      const self = this;
      this.els.btnNextCase.addEventListener('click', function () {
        self.els.screenCaseCleared.hidden = true;
        Noir49.StateMachine.proceedFromCaseCleared();
      });

      this.els.btnBoardBetween.addEventListener('click', function () {
        Noir49.CaseboardUI.open('corkboard');
      });

      this.els.btnNewsBoard.addEventListener('click', function () {
        Noir49.CaseboardUI.open('notebook');
      });

      this.els.btnNewsReplay.addEventListener('click', function () {
        self.els.debriefModal.hidden = true;
        Noir49.StateMachine.startNewCampaign(Noir49.StateMachine.mode);
      });
    },

    showCaseCleared: function (data) {
      this.els.screenCaseCleared.hidden = false;
      this.els.clearedActLabel.textContent = data.caseData.roman + ' COMPLETE';
      this.els.clearedCaseTitle.textContent = data.caseData.title.toUpperCase();

      let starStr = '';
      for (let i = 0; i < 5; i++) {
        starStr += i < data.stars ? '★' : '☆';
      }
      this.els.clearedStars.textContent = starStr;
      this.els.clearedSummary.textContent = data.caseData.clearedSummary;
      this.els.clearedCleanCount.textContent = data.cleanCount + ' / ' + data.totalInCase;
      this.els.clearedCluesCount.textContent = String(Noir49.StateMachine.solvedIds.length);
      this.els.btnNextCase.textContent = data.caseData.nextButtonLabel;
    },

    showNewspaperFinale: function (summary) {
      this.els.screenCaseCleared.hidden = true;
      this.els.debriefModal.hidden = false;

      const pct = Math.round(summary.accuracy * 100);
      this.els.newsKicker.textContent = summary.tier.kicker;
      this.els.newsHeadline.textContent = summary.tier.headline;
      this.els.newsArticleCopy.textContent = summary.tier.article;

      this.els.newsRank.textContent = summary.tier.rank;
      this.els.newsStars.textContent = summary.tier.stars;
      this.els.newsAccuracy.textContent =
        summary.cleanCount + ' / ' + summary.total + ' (' + pct + '%)';
      this.els.newsStreak.textContent = summary.bestStreak + ' IN A ROW';
      this.els.newsMode.textContent =
        summary.mode === 'hardboiled' ? 'HARDBOILED IRONMAN' : '5-STAR DETECTIVE';

      const missedCount = summary.mistakeIds.length;
      this.els.newsMissedSummary.textContent =
        missedCount === 0
          ? 'FLAWLESS NIGHT — 0 FALSE LEADS!'
          : missedCount + ' LEAD(S) MARKED IN RED FOR REVIEW';

      this.paintHalftonePressPhoto(summary.tier.stars);
      this.renderStudyArchive(summary.mistakeIds);
    },

    renderStudyArchive: function (mistakeIds) {
      const grid = this.els.newsStudyGrid;
      grid.innerHTML = '';
      const all = Noir49.QuestionEngine.getAll();

      all.forEach(function (q) {
        const missed = mistakeIds.indexOf(q.id) !== -1;
        const item = document.createElement('div');
        item.className = 'news-study-item' + (missed ? ' missed' : '');
        item.innerHTML =
          '<strong>#' + q.id + ' • ' + q.answer + '</strong>' +
          (missed ? ' <em>(Review)</em>' : '') +
          '<br />' + q.explanation;
        grid.appendChild(item);
      });
    },

    paintHalftonePressPhoto: function (starsStr) {
      const canvas = this.els.newsPhotoCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;

      // Monochrome dawn skyline backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#14151a');
      sky.addColorStop(0.55, '#595d66');
      sky.addColorStop(1, '#1a1b20');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Clocktower silhouette
      ctx.fillStyle = '#0e0f13';
      ctx.fillRect(28, 70, 56, 170);
      ctx.fillRect(92, 95, 48, 145);
      ctx.fillRect(272, 42, 74, 198);
      ctx.fillRect(352, 86, 56, 154);

      // Glowing Clockface
      ctx.fillStyle = '#e8e4d8';
      ctx.beginPath();
      ctx.arc(309, 90, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(309, 90);
      ctx.lineTo(309, 75);
      ctx.moveTo(309, 90);
      ctx.lineTo(320, 90);
      ctx.stroke();

      // Detective Fedora & Trenchcoat Silhouette in foreground
      ctx.fillStyle = '#090a0d';
      ctx.beginPath();
      ctx.moveTo(118, h);
      ctx.quadraticCurveTo(132, 166, 184, 156);
      ctx.quadraticCurveTo(236, 166, 250, h);
      ctx.closePath();
      ctx.fill();
      // Head + Fedora
      ctx.beginPath();
      ctx.arc(184, 134, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(184, 118, 44, 9, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(160, 92, 48, 26);

      // Subtle newspaper halftone dot grid
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let y = 4; y < h; y += 6) {
        for (let x = 4; x < w; x += 6) {
          ctx.fillRect(x, y, 2, 2);
        }
      }

      // Red "CASE CLOSED" Press Stamp in corner
      ctx.save();
      ctx.translate(w - 94, h - 42);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#d92638';
      ctx.lineWidth = 3;
      ctx.strokeRect(-72, -22, 144, 44);
      ctx.fillStyle = '#d92638';
      ctx.font = '700 18px "Oswald", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CASE CLOSED ' + starsStr, 0, 1);
      ctx.restore();
    }
  };
})(window);
