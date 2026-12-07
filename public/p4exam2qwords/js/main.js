/* ==========================================================================
   DETECTIVE NOIR '49: RAIN CITY — MAIN ENGINE BOOTSTRAP & 60 FPS LOOP
   Wires 5-Pass Offscreen Canvas Renderer, Procedural Jazz/Foley, StateMachine,
   Magnifier Pointer Inputs, Keyboard Shortcuts & Dual-Aspect Responsive UX
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  const LOGICAL_W = 1280;
  const LOGICAL_H = 960;

  let canvas, ctx, neonCanvas, neonCtx;
  let lastTime = 0;
  let elapsed = 0;
  let audioUnlocked = false;
  let isMuted = false;

  const dom = {};

  function cacheDom() {
    dom.canvas = document.getElementById('noir-canvas');
    dom.screenTitle = document.getElementById('screen-title');
    dom.screenCaseIntro = document.getElementById('screen-case-intro');
    dom.screenCaseCleared = document.getElementById('screen-case-cleared');
    dom.screenBadgeRevoked = document.getElementById('screen-badge-revoked');

    dom.btnModeClassroom = document.getElementById('btn-mode-classroom');
    dom.btnModeHardboiled = document.getElementById('btn-mode-hardboiled');
    dom.btnStartGame = document.getElementById('btn-start-game');
    dom.btnResumeGame = document.getElementById('btn-resume-game');

    dom.introActLabel = document.getElementById('intro-act-label');
    dom.introCaseTitle = document.getElementById('intro-case-title');
    dom.introLocation = document.getElementById('intro-location');
    dom.introBriefing = document.getElementById('intro-briefing');
    dom.introSuspects = document.getElementById('intro-suspects');
    dom.btnEnterCase = document.getElementById('btn-enter-case');

    dom.btnQuickInspect = document.getElementById('btn-quick-inspect');
    dom.btnDeskLocateClue = document.getElementById('btn-desk-locate-clue');

    dom.btnRetryHardboiled = document.getElementById('btn-retry-hardboiled');
    dom.btnSwitchClassroom = document.getElementById('btn-switch-classroom');

    dom.btnAudio = document.getElementById('btn-audio');
    dom.audioIcon = document.getElementById('audio-icon');
    dom.audioLabel = document.getElementById('audio-label');
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    Noir49.NoirJazzEngine.unlock();
    Noir49.NoirJazzEngine.setMuted(isMuted);
    Noir49.FoleyEngine.setMuted(isMuted);
    Noir49.FoleyEngine.startRainLoop();
  }

  function updateAudioButton() {
    dom.audioIcon.textContent = isMuted ? '✕' : '♪';
    dom.audioLabel.textContent = isMuted ? 'MUTED' : 'JAZZ ON';
  }

  function toggleAudio() {
    unlockAudio();
    isMuted = !isMuted;
    Noir49.NoirJazzEngine.setMuted(isMuted);
    Noir49.FoleyEngine.setMuted(isMuted);
    Noir49.SaveManager.save({ audioMuted: isMuted });
    updateAudioButton();
  }

  function canvasPointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches.length ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H
    };
  }

  function bindEvents() {
    // Mode selector buttons
    dom.btnModeClassroom.addEventListener('click', function () {
      Noir49.StateMachine.setMode('classroom');
    });
    dom.btnModeHardboiled.addEventListener('click', function () {
      Noir49.StateMachine.setMode('hardboiled');
    });

    // Start / Resume Campaign
    dom.btnStartGame.addEventListener('click', function () {
      unlockAudio();
      dom.screenTitle.hidden = true;
      Noir49.StateMachine.startNewCampaign(Noir49.StateMachine.mode);
    });

    dom.btnResumeGame.addEventListener('click', function () {
      unlockAudio();
      dom.screenTitle.hidden = true;
      Noir49.StateMachine.resumeSavedCampaign();
    });

    // Enter Case from Briefing Dossier
    dom.btnEnterCase.addEventListener('click', function () {
      unlockAudio();
      dom.screenCaseIntro.hidden = true;
      Noir49.StateMachine.beginCurrentCase();
    });

    // Magnifier Accessibility / Quick Inspect Triggers
    dom.btnQuickInspect.addEventListener('click', function () {
      unlockAudio();
      Noir49.StateMachine.triggerMagnifierClueFound();
    });

    dom.btnDeskLocateClue.addEventListener('click', function () {
      unlockAudio();
      const q = Noir49.StateMachine.activeQuestion;
      if (q && q.hotspot) {
        Noir49.DeskFX.setPointer(q.hotspot.x * LOGICAL_W, q.hotspot.y * LOGICAL_H);
      }
      Noir49.StateMachine.triggerMagnifierClueFound();
    });

    // Hardboiled Badge Revoked controls
    dom.btnRetryHardboiled.addEventListener('click', function () {
      unlockAudio();
      dom.screenBadgeRevoked.hidden = true;
      Noir49.StateMachine.startNewCampaign('hardboiled');
    });

    dom.btnSwitchClassroom.addEventListener('click', function () {
      unlockAudio();
      dom.screenBadgeRevoked.hidden = true;
      Noir49.StateMachine.switchToClassroomAfterRevoke();
    });

    // Audio toggle
    dom.btnAudio.addEventListener('click', toggleAudio);

    // Canvas Pointer & Touch Interactions for Magnifier
    const handlePointerMove = function (e) {
      if (Noir49.StateMachine.state !== Noir49.STATES.MAGNIFIER) return;
      const pt = canvasPointFromEvent(e);
      Noir49.DeskFX.setPointer(pt.x, pt.y);
      const q = Noir49.StateMachine.activeQuestion;
      const hovering = Noir49.DeskFX.isNearClue(q, LOGICAL_W, LOGICAL_H);
      Noir49.InterrogationUI.setMagnifierHovering(hovering, q && q.clueName);
    };

    const handlePointerClick = function (e) {
      unlockAudio();
      if (Noir49.StateMachine.state !== Noir49.STATES.MAGNIFIER) return;
      const pt = canvasPointFromEvent(e);
      Noir49.DeskFX.setPointer(pt.x, pt.y);
      const q = Noir49.StateMachine.activeQuestion;
      if (Noir49.DeskFX.isNearClue(q, LOGICAL_W, LOGICAL_H)) {
        Noir49.StateMachine.triggerMagnifierClueFound();
      }
    };

    canvas.addEventListener('mousemove', handlePointerMove);
    canvas.addEventListener('click', handlePointerClick);
    canvas.addEventListener('touchmove', function (e) {
      if (Noir49.StateMachine.state === Noir49.STATES.MAGNIFIER) {
        handlePointerMove(e);
      }
    }, { passive: true });
    canvas.addEventListener('touchstart', function (e) {
      if (Noir49.StateMachine.state === Noir49.STATES.MAGNIFIER) {
        handlePointerClick(e);
      }
    }, { passive: true });

    // PC Keyboard Shortcuts: 1-4 / A-D to select card, Enter/Space to advance, C = Caseboard, M = Mute
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (key === 'escape' && Noir49.CaseboardUI.isOpen) {
        Noir49.CaseboardUI.close();
        return;
      }

      if (key === 'c' && Noir49.StateMachine.state !== Noir49.STATES.TITLE) {
        if (Noir49.CaseboardUI.isOpen) Noir49.CaseboardUI.close();
        else Noir49.CaseboardUI.open('corkboard');
        return;
      }

      if (key === 'm') {
        toggleAudio();
        return;
      }

      if (Noir49.CaseboardUI.isOpen) return;

      const sm = Noir49.StateMachine;
      if (sm.state === Noir49.STATES.INTERROGATION) {
        if (sm.questionResolved && (key === 'enter' || key === ' ')) {
          e.preventDefault();
          sm.advanceAfterSolve();
          return;
        }
        const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        if (key in keyMap) {
          const idx = keyMap[key];
          const cardBtn = Noir49.InterrogationUI.els.cards[idx];
          if (cardBtn && !cardBtn.disabled) {
            unlockAudio();
            sm.submitChoice(idx);
          }
        }
      }
    });
  }

  function wireStateMachine() {
    const sm = Noir49.StateMachine;

    sm.subscribe(function (event, payload) {
      if (event === 'modeChanged') {
        const isHard = payload.mode === 'hardboiled';
        dom.btnModeClassroom.classList.toggle('active', !isHard);
        dom.btnModeHardboiled.classList.toggle('active', isHard);
        document.body.classList.toggle('mode-hardboiled', isHard);
        document.body.classList.toggle('mode-classroom', !isHard);
      }

      if (event === 'stateChanged' && payload.state === Noir49.STATES.CASE_INTRO) {
        const c = payload.caseData;
        Noir49.NoirJazzEngine.setAct(c.id);
        Noir49.FilmPostFX.resetCamera();
        dom.screenCaseIntro.hidden = false;
        dom.introActLabel.textContent = 'CASE FILE NO. 0' + c.id + ' • ' + c.tierLabel;
        dom.introCaseTitle.textContent = c.title.toUpperCase();
        dom.introLocation.textContent = c.location;
        dom.introBriefing.textContent = c.briefing;

        dom.introSuspects.innerHTML = '';
        c.suspects.forEach(function (name) {
          const span = document.createElement('span');
          span.className = 'suspect-pill';
          span.textContent = name;
          dom.introSuspects.appendChild(span);
        });
      }

      if (event === 'questionLoaded') {
        const q = payload.question;
        Noir49.NoirJazzEngine.setAct(q.caseId);
        Noir49.FilmPostFX.resetCamera();
        Noir49.PortraitRig.setSuspect(q.suspectId, 'TELEGRAPH');
        Noir49.InterrogationUI.updateHud(sm);

        canvas.classList.toggle('magnifier-active', payload.state === Noir49.STATES.MAGNIFIER);

        if (payload.state === Noir49.STATES.MAGNIFIER) {
          Noir49.InterrogationUI.renderMagnifierMode(q);
        } else {
          Noir49.InterrogationUI.renderInterrogationMode(q);
        }
      }

      if (event === 'magnifierFound') {
        canvas.classList.remove('magnifier-active');
        Noir49.DeskFX.triggerFlashbulb();
        Noir49.FoleyEngine.playFlashbulbPop();
        Noir49.InterrogationUI.renderInterrogationMode(payload.question);
      }

      if (event === 'answerCorrect') {
        Noir49.PortraitRig.setState('EXPOSED');
        Noir49.FilmPostFX.triggerContradictionPunch();
        Noir49.DeskFX.triggerFlashbulb();
        Noir49.FoleyEngine.playContradictionSting();
        Noir49.InterrogationUI.updateHud(sm);
        Noir49.InterrogationUI.showCorrectOutcome(payload);
      }

      if (event === 'answerWrong') {
        Noir49.FilmPostFX.triggerWrongShake();
        Noir49.FoleyEngine.playBlooperTrumpet();
        Noir49.InterrogationUI.updateHud(sm);
        Noir49.InterrogationUI.showWrongOutcome(payload);
      }

      if (event === 'badgeRevoked') {
        dom.screenBadgeRevoked.hidden = false;
      }

      if (event === 'caseCleared') {
        Noir49.FilmPostFX.resetCamera();
        Noir49.InterrogationUI.hideFeedbackDrawer();
        Noir49.FoleyEngine.playFlashbulbPop();
        Noir49.DebriefUI.showCaseCleared(payload);
      }

      if (event === 'debriefReady') {
        Noir49.FilmPostFX.resetCamera();
        Noir49.FoleyEngine.playFlashbulbPop();
        Noir49.DebriefUI.showNewspaperFinale(payload);
      }
    });
  }

  /**
   * 60 FPS 5-Pass Multi-Layer Noir Composite Pipeline
   */
  function frameLoop(now) {
    const deltaSec = (now - lastTime) / 1000;
    const rawDt = Number.isFinite(deltaSec) && deltaSec > 0 ? Math.min(0.05, deltaSec) : 0.016;
    lastTime = now;

    const sm = Noir49.StateMachine;
    const caseData = sm.getCurrentCase();
    const biome = (caseData && caseData.biome) || 'lounge';

    // Hitstop check (120ms dramatic freeze on CONTRADICTION!)
    const frozen = Noir49.FilmPostFX.update(rawDt);
    const dt = frozen ? 0 : rawDt;
    elapsed += dt;

    Noir49.RainLighting.update(dt, LOGICAL_W, LOGICAL_H, biome);
    Noir49.PortraitRig.update(dt);
    Noir49.DeskFX.update(dt, LOGICAL_W, LOGICAL_H);

    // Gentle camera drift
    const camX = Math.sin(elapsed * 0.35) * 24;

    ctx.save();
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Apply Dutch-Angle Camera Zoom + Micro Shake
    Noir49.FilmPostFX.applyCameraTransform(ctx, LOGICAL_W, LOGICAL_H);

    // PASS 1: 4-Layer Parallax Noir Cityscape & Red Neon Sign Engine
    Noir49.CityRenderer.render(
      ctx,
      neonCtx,
      LOGICAL_W,
      LOGICAL_H,
      caseData,
      elapsed,
      camX,
      Noir49.RainLighting.lightningFlash
    );

    // PASS 2: Wet Asphalt Puddle Reflection Buffer
    Noir49.RainLighting.renderPuddleReflections(ctx, neonCanvas, LOGICAL_W, LOGICAL_H, elapsed);

    // PASS 3: Atmospheric Rain, Puddle Splashes, Steam & Lightning
    Noir49.RainLighting.renderAtmosphere(ctx, LOGICAL_W, LOGICAL_H, biome);

    // SCENE CONTENT: Magnifier Crime Scene OR Live Articulated Suspect Interrogation
    if (sm.state === Noir49.STATES.MAGNIFIER && sm.activeQuestion) {
      Noir49.DeskFX.renderMagnifier(ctx, LOGICAL_W, LOGICAL_H, sm.activeQuestion, elapsed);
    } else if (
      sm.state === Noir49.STATES.INTERROGATION ||
      sm.state === Noir49.STATES.CASE_CLEARED
    ) {
      // Subtle dark interrogation booth vignette behind suspect
      ctx.fillStyle = 'rgba(7, 8, 12, 0.44)';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // PASS 4 (Back): Venetian Blind Shadows & Swinging Pendulum Lamp
      Noir49.RainLighting.renderInterrogationLighting(
        ctx,
        LOGICAL_W,
        LOGICAL_H,
        elapsed,
        Noir49.PortraitRig.exposedTimer
      );

      // Live Articulated L.A. Noire Suspect Rig
      Noir49.PortraitRig.render(ctx, LOGICAL_W, LOGICAL_H, elapsed);
    }

    // Foreground Dust Motes & Flashbulb Bloom
    Noir49.DeskFX.renderForegroundFX(ctx, LOGICAL_W, LOGICAL_H);

    ctx.restore();

    // PASS 5: 35mm Celluloid Film Grain, Scratches & Lens Vignette
    Noir49.FilmPostFX.renderFilmOverlay(ctx, LOGICAL_W, LOGICAL_H, elapsed);

    requestAnimationFrame(frameLoop);
  }

  function bootstrap() {
    cacheDom();

    canvas = dom.canvas;
    ctx = canvas.getContext('2d');

    neonCanvas = document.createElement('canvas');
    neonCanvas.width = LOGICAL_W;
    neonCanvas.height = LOGICAL_H;
    neonCtx = neonCanvas.getContext('2d');

    // Initialize Rendering & UI subsystems
    Noir49.QuestionEngine.initCampaign();
    Noir49.RainLighting.init(LOGICAL_W, LOGICAL_H);
    Noir49.DeskFX.init(LOGICAL_W, LOGICAL_H);
    Noir49.FilmPostFX.init();
    Noir49.InterrogationUI.init();
    Noir49.CaseboardUI.init();
    Noir49.DebriefUI.init();

    // Restore persisted user preferences & check for resumable run
    const saved = Noir49.SaveManager.load();
    isMuted = Boolean(saved.audioMuted);
    updateAudioButton();
    Noir49.StateMachine.setMode(saved.mode || 'classroom');

    if (Noir49.SaveManager.hasResumableRun()) {
      dom.btnResumeGame.hidden = false;
    }

    // Optional MIDI probe (graceful no-op if absent)
    Noir49.MidiBridge.probeOptionalTrack('assets/audio/noir-theme.mid');

    wireStateMachine();
    bindEvents();

    lastTime = performance.now();
    requestAnimationFrame(frameLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
