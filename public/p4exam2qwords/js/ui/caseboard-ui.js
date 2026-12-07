/* ==========================================================================
   DETECTIVE NOIR '49 — INTERACTIVE CORKBOARD CASEBOARD & RED DETECTIVE YARN
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.CaseboardUI = {
    els: {},
    isOpen: false,

    init: function () {
      this.els = {
        modal: document.getElementById('caseboard-modal'),
        btnOpen: document.getElementById('btn-caseboard'),
        btnClose: document.getElementById('btn-close-caseboard'),
        tabCorkboard: document.getElementById('tab-corkboard'),
        tabNotebook: document.getElementById('tab-notebook'),
        panelCorkboard: document.getElementById('panel-corkboard'),
        panelNotebook: document.getElementById('panel-notebook'),
        polaroidsWrap: document.getElementById('caseboard-polaroids'),
        yarnSvg: document.getElementById('caseboard-yarn-svg'),
        notebookList: document.getElementById('notebook-list')
      };

      const self = this;
      this.els.btnOpen.addEventListener('click', function () {
        self.open('corkboard');
      });
      this.els.btnClose.addEventListener('click', function () {
        self.close();
      });
      this.els.modal.addEventListener('click', function (e) {
        if (e.target === self.els.modal) self.close();
      });
      this.els.tabCorkboard.addEventListener('click', function () {
        self.switchTab('corkboard');
      });
      this.els.tabNotebook.addEventListener('click', function () {
        self.switchTab('notebook');
      });
      window.addEventListener('resize', function () {
        if (self.isOpen) self.drawRedYarn();
      });
    },

    open: function (defaultTab) {
      this.isOpen = true;
      this.els.modal.hidden = false;
      this.renderBoard();
      this.renderNotebook();
      this.switchTab(defaultTab || 'corkboard');
    },

    close: function () {
      this.isOpen = false;
      this.els.modal.hidden = true;
    },

    switchTab: function (tab) {
      const showCork = tab !== 'notebook';
      this.els.tabCorkboard.classList.toggle('active', showCork);
      this.els.tabNotebook.classList.toggle('active', !showCork);
      this.els.panelCorkboard.hidden = !showCork;
      this.els.panelNotebook.hidden = showCork;
      if (showCork) {
        const self = this;
        requestAnimationFrame(function () {
          self.drawRedYarn();
        });
      }
    },

    renderBoard: function () {
      const sm = Noir49.StateMachine;
      const container = this.els.polaroidsWrap;
      container.innerHTML = '';

      Noir49.CASES.forEach(function (caseData) {
        const group = document.createElement('div');
        group.className = 'caseboard-act-group';

        const banner = document.createElement('div');
        banner.className = 'caseboard-act-banner';
        banner.textContent = caseData.roman + ' — ' + caseData.title.toUpperCase() + ' (' + caseData.tierLabel + ')';
        group.appendChild(banner);

        const row = document.createElement('div');
        row.className = 'caseboard-row';

        const qs = Noir49.QuestionEngine.getByCaseId(caseData.id);
        qs.forEach(function (q) {
          const solved = sm.solvedIds.indexOf(q.id) !== -1;
          const card = document.createElement('div');
          card.className = 'polaroid-card' + (solved ? ' solved' : ' locked');
          card.setAttribute('data-qid', String(q.id));

          const shortAnswer = q.answer.length > 16 ? 'WHICH PAIR' : q.answer.toUpperCase();

          card.innerHTML =
            '<span class="polaroid-pin" aria-hidden="true"></span>' +
            '<div class="polaroid-photo">' +
            '<span class="polaroid-lead-num">LEAD #' + q.id + '</span>' +
            '<span class="polaroid-answer-word">' + (solved ? shortAnswer : 'UNSOLVED') + '</span>' +
            '</div>' +
            '<div class="polaroid-caption">' +
            (solved ? q.polaroidCaption : 'Crack this testimony to pin the Polaroid.') +
            '</div>';

          row.appendChild(card);
        });

        group.appendChild(row);
        container.appendChild(group);
      });
    },

    drawRedYarn: function () {
      const svg = this.els.yarnSvg;
      const wrap = this.els.panelCorkboard;
      if (!svg || !wrap || wrap.hidden) return;

      const wrapRect = wrap.getBoundingClientRect();
      const fullW = Math.max(wrap.scrollWidth, wrapRect.width);
      const fullH = Math.max(wrap.scrollHeight, wrapRect.height);
      svg.setAttribute('width', String(fullW));
      svg.setAttribute('height', String(fullH));
      svg.setAttribute('viewBox', '0 0 ' + fullW + ' ' + fullH);
      svg.innerHTML = '';

      const solvedCards = Array.prototype.slice.call(
        this.els.polaroidsWrap.querySelectorAll('.polaroid-card.solved')
      );
      if (solvedCards.length < 2) return;

      const points = solvedCards.map(function (el) {
        const r = el.getBoundingClientRect();
        return {
          x: r.left - wrapRect.left + wrap.scrollLeft + r.width * 0.5,
          y: r.top - wrapRect.top + wrap.scrollTop + 2
        };
      });

      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5 + 10; // Slight natural gravity sag in yarn

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M ' + p1.x + ' ' + p1.y + ' Q ' + mx + ' ' + my + ' ' + p2.x + ' ' + p2.y);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', '#e01b36');
        path.setAttribute('stroke-width', '2.4');
        path.setAttribute('stroke-opacity', '0.88');
        svg.appendChild(path);
      }
    },

    renderNotebook: function () {
      const sm = Noir49.StateMachine;
      const list = this.els.notebookList;
      list.innerHTML = '';

      const all = Noir49.QuestionEngine.getAll();
      const solved = all.filter(function (q) {
        return sm.solvedIds.indexOf(q.id) !== -1;
      });

      if (!solved.length) {
        list.innerHTML =
          '<div class="notebook-entry"><div class="notebook-q">No leads logged yet.</div><div class="notebook-exp">Crack testimonies on the desk to fill your detective grammar notebook.</div></div>';
        return;
      }

      solved.forEach(function (q) {
        const hadMistake = sm.mistakeIds.indexOf(q.id) !== -1;
        const div = document.createElement('div');
        div.className = 'notebook-entry' + (hadMistake ? ' had-mistake' : '');
        div.innerHTML =
          '<div class="notebook-q">Lead #' + q.id + ' — ' + q.prompt + '</div>' +
          '<div class="notebook-ans">' +
          (hadMistake ? 'REVIEWED • ' : '★ CLEAN CRACK • ') +
          'ANSWER: ' + q.answer +
          '</div>' +
          '<div class="notebook-exp">' + q.explanation + '</div>';
        list.appendChild(div);
      });
    }
  };
})(window);
