/**
 * AQUA-LINE SUNSET '88 — Core Game Controller & Interactive State Machine
 * Handles the 1988 Supercar Showroom Garage, 4-Lane Zero-Frustration Controls
 * (Keyboard, Touch Swipe, Direct Lane Tap, Instant Option Tap), Gantry Rush,
 * Nitro Boost, Comedic Obstacle Crashes, Roadside Signboard Explanations,
 * Umihotaru Midway Checkpoint, and Tokyo Tower Finale!
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  const LANE_LETTERS = ["A", "B", "C", "D"];

  class AquaLineGame {
    constructor() {
      this.audio = new NS.AudioEngine();
      this.crashAnimator = new NS.ObstacleCrashAnimator();

      // DOM References
      this.el = {
        // Screens & Modals
        garageOverlay: document.getElementById("garage-overlay"),
        roadsideModal: document.getElementById("roadside-modal"),
        finaleModal: document.getElementById("finale-modal"),

        // Garage UI
        garageCanvas: document.getElementById("garage-canvas"),
        garageCarName: document.getElementById("garage-car-name"),
        garageCarJp: document.getElementById("garage-car-jp"),
        garageCarSub: document.getElementById("garage-car-sub"),
        garageCarBadge: document.getElementById("garage-car-badge"),
        garageCarQuip: document.getElementById("garage-car-quip"),
        garageCarPlate: document.getElementById("garage-car-plate"),
        statSpeed: document.getElementById("stat-speed"),
        statStyle: document.getElementById("stat-style"),
        statSynth: document.getElementById("stat-synth"),
        garageRail: document.getElementById("garage-rail"),
        btnGaragePrev: document.getElementById("btn-garage-prev"),
        btnGarageNext: document.getElementById("btn-garage-next"),
        btnGarageRev: document.getElementById("btn-garage-rev"),
        btnStartDrive: document.getElementById("btn-start-drive"),

        // Driving HUD
        hudZoneBadge: document.getElementById("hud-zone-badge"),
        hudQCounter: document.getElementById("hud-q-counter"),
        hudScore: document.getElementById("hud-score"),
        hudStreak: document.getElementById("hud-streak"),
        btnMute: document.getElementById("btn-mute"),
        volumeSlider: document.getElementById("volume-slider"),
        btnOpenGarage: document.getElementById("btn-open-garage"),
        routeProgressFill: document.getElementById("route-progress-fill"),
        routeCarMarker: document.getElementById("route-car-marker"),
        routeKmLabel: document.getElementById("route-km-label"),

        // Question & Answer Deck
        qDiffBadge: document.getElementById("q-diff-badge"),
        qNumLabel: document.getElementById("q-num-label"),
        qText: document.getElementById("q-text"),
        optionsContainer: document.getElementById("options-container"),
        optionBtns: Array.prototype.slice.call(document.querySelectorAll(".lane-option-btn")),
        btnBoost: document.getElementById("btn-boost"),
        selectedLaneLabel: document.getElementById("selected-lane-label"),

        // Highway Canvas
        highwayCanvas: document.getElementById("highway-canvas"),

        // Roadside Explanation Signboard
        signObstacleEmoji: document.getElementById("sign-obstacle-emoji"),
        signObstacleTitle: document.getElementById("sign-obstacle-title"),
        signObstacleSub: document.getElementById("sign-obstacle-sub"),
        signExplanationText: document.getElementById("sign-explanation-text"),
        btnRetryGate: document.getElementById("btn-retry-gate"),

        // Finale Trophy Modal
        finaleRankBadge: document.getElementById("finale-rank-badge"),
        finaleTitle: document.getElementById("finale-title"),
        finaleSubtitle: document.getElementById("finale-subtitle"),
        finaleScore: document.getElementById("finale-score"),
        finaleAccuracy: document.getElementById("finale-accuracy"),
        finaleStreak: document.getElementById("finale-streak"),
        finaleCarUsed: document.getElementById("finale-car-used"),
        btnPlayAgain: document.getElementById("btn-play-again"),
        btnFinaleGarage: document.getElementById("btn-finale-garage")
      };

      this.renderer = new NS.HighwayRenderer(this.el.highwayCanvas);
      this.garageCtx = this.el.garageCanvas.getContext("2d");

      // Core Game State
      this.screen = "garage"; // "garage" | "driving"
      this.hasActiveRun = false;
      this.selectedCarIdx = 1; // Default to iconic 1987 Testarossa (players can pick any of 8!)
      this.garageRevIntensity = 0;

      this.deck = [];
      this.questionIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.firstTryClears = 0;
      this.totalWrongHits = 0;
      this.currentQuestionHadMistake = false;

      // Driving simulation state passed to HighwayRenderer
      this.driveState = {
        time: 0,
        distance: 0,
        speedKmh: 175,
        targetSpeedKmh: 175,
        car: NS.CARS[this.selectedCarIdx],
        targetLane: 1,       // 0..3 (A..D)
        carLanePos: 1.0,     // Smooth float 0..3
        carSteerVisual: 0,   // -1..1 drift lean
        nitroLevel: 0,       // 0..1
        roadCurvePhase: 0,
        roadCurveAmp: 22,
        zoneId: "bridge_start",
        zoneNameJp: "木更津 → 海ほたる",
        zoneSubJp: "アクアブリッジ・サンセット",
        questionIndex: 0,
        phase: "cruising",   // "cruising" | "rushing" | "nitro_clear" | "crash" | "signboard" | "umihotaru" | "finale"
        phaseTimer: 0,
        gantryVisible: true,
        gantryZ: 0.44,
        gantryResult: null,  // null | "correct" | "wrong"
        committedLane: -1,
        triedWrongLanes: [],
        revealedObstacle: null,
        revealedObstacleLane: -1,
        umihotaruZ: 0.15
      };

      // Touch swipe tracking
      this.touchStartX = null;
      this.touchStartY = null;
      this.touchMoved = false;

      this.lastFrameTime = performance.now();
      this._buildGarageRail();
      this._bindEvents();
      this._updateGarageDetails(false);
      this._handleResize();

      // Start 60fps loop!
      const self = this;
      function loop(now) {
        self._tick(now);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    }

    // =========================================================================
    // GARAGE SHOWROOM SETUP
    // =========================================================================
    _buildGarageRail() {
      const rail = this.el.garageRail;
      rail.innerHTML = "";
      const self = this;
      NS.CARS.forEach(function (car, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "garage-chip" + (idx === self.selectedCarIdx ? " active" : "");
        btn.dataset.carIdx = String(idx);
        btn.innerHTML =
          '<span class="chip-swatch" style="background:' + car.bodyColor + '; box-shadow:0 0 8px ' + car.flameOuter + '"></span>' +
          '<span class="chip-meta">' +
            '<span class="chip-year">' + car.year + "</span>" +
            '<span class="chip-name">' + car.name + "</span>" +
          "</span>";
        btn.addEventListener("click", function () {
          self._selectGarageCar(idx, true);
        });
        rail.appendChild(btn);
      });
    }

    _selectGarageCar(idx, playSound) {
      const len = NS.CARS.length;
      this.selectedCarIdx = ((idx % len) + len) % len;
      this.driveState.car = NS.CARS[this.selectedCarIdx];
      this.garageRevIntensity = 0.85;
      this._updateGarageDetails(playSound);
    }

    _updateGarageDetails(playSound) {
      const car = NS.CARS[this.selectedCarIdx];
      this.el.garageCarName.textContent = car.year + " " + car.name;
      this.el.garageCarJp.textContent = car.jpTag;
      this.el.garageCarSub.textContent = car.subtitle;
      this.el.garageCarBadge.textContent = car.badge;
      this.el.garageCarBadge.style.borderColor = car.flameOuter;
      this.el.garageCarBadge.style.color = car.flameOuter;
      this.el.garageCarQuip.textContent = car.quip;
      this.el.garageCarPlate.textContent = car.plate;

      this.el.statSpeed.style.width = car.stats.speed + "%";
      this.el.statStyle.style.width = car.stats.style + "%";
      this.el.statSynth.style.width = car.stats.synth + "%";

      const chips = this.el.garageRail.querySelectorAll(".garage-chip");
      for (let i = 0; i < chips.length; i++) {
        chips[i].classList.toggle("active", i === this.selectedCarIdx);
      }

      if (this.hasActiveRun) {
        this.el.btnStartDrive.textContent = "駕駛此超跑返回賽道 ▶";
      } else {
        this.el.btnStartDrive.textContent = "出發！アクアライン START ▶";
      }

      if (playSound) {
        this.audio.playCarRev(car);
        if (this.hasActiveRun && this.screen === "driving") {
          this.audio.startEngine(car);
        }
      }
    }

    _renderGarageCanvas(dt) {
      const canvas = this.el.garageCanvas;
      const ctx = this.garageCtx;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.garageRevIntensity = Math.max(0, this.garageRevIntensity - dt * 1.45);
      const car = NS.CARS[this.selectedCarIdx];
      const t = this.driveState.time;

      // 1988 Tokyo Bay Sunset Showroom Backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#100826");
      sky.addColorStop(0.5, "#4c1759");
      sky.addColorStop(0.85, "#d63c6c");
      sky.addColorStop(1, "#ff9955");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.62);

      // Glowing Sunset Sun Disc behind showroom glass
      const sunR = Math.min(w, h) * 0.28;
      const sunX = w * 0.5;
      const sunY = h * 0.41;
      const sunG = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      sunG.addColorStop(0, "#fff29c");
      sunG.addColorStop(0.5, "#ff8c42");
      sunG.addColorStop(1, "#ff2e7a");
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Iconic 1988 OutRun horizontal sun cuts
      ctx.fillStyle = "#8a235f";
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(sunX - sunR - 2, sunY + sunR * (0.08 + i * 0.17), sunR * 2 + 4, 1.8 + i * 1.15);
      }

      // Glossy Dark Showroom Floor + Rotating Pedestal Specular Reflection!
      const floorY = h * 0.58;
      const floorG = ctx.createLinearGradient(0, floorY, 0, h);
      floorG.addColorStop(0, "#18122e");
      floorG.addColorStop(0.45, "#0d0c1f");
      floorG.addColorStop(1, "#050611");
      ctx.fillStyle = floorG;
      ctx.fillRect(0, floorY, w, h - floorY);

      // Glowing Rim-Lit Showroom Pedestal Ring
      ctx.save();
      ctx.strokeStyle = car.flameOuter;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.65 + Math.sin(t * 3) * 0.2;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.80, Math.min(w * 0.36, 190), h * 0.11, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Reflective color pool matching chosen supercar's flame palette
      const pool = ctx.createRadialGradient(w * 0.5, h * 0.80, 12, w * 0.5, h * 0.80, Math.min(w * 0.38, 200));
      pool.addColorStop(0, car.flameOuter);
      pool.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.24 + this.garageRevIntensity * 0.28;
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.80, Math.min(w * 0.38, 200), h * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw Hero Rear-View Supercar in large showroom scale!
      const carScale = Math.min(1.68, Math.max(0.95, w / 340));
      NS.drawCar(ctx, car, w * 0.5, h * 0.82, {
        scale: carScale,
        steer: Math.sin(t * 1.4) * 0.18,
        nitro: this.garageRevIntensity,
        braking: Math.sin(t * 2.1) > 0.45,
        time: t,
        speedNorm: 0.25 + this.garageRevIntensity * 0.75,
        showroom: true
      });
    }

    // =========================================================================
    // EVENT BINDINGS (KEYBOARD, SWIPE, DIRECT LANE TAP, OPTION BUTTONS)
    // =========================================================================
    _bindEvents() {
      const self = this;

      window.addEventListener("resize", function () {
        self._handleResize();
      });

      // Garage Controls
      this.el.btnGaragePrev.addEventListener("click", function () {
        self._selectGarageCar(self.selectedCarIdx - 1, true);
      });
      this.el.btnGarageNext.addEventListener("click", function () {
        self._selectGarageCar(self.selectedCarIdx + 1, true);
      });
      this.el.btnGarageRev.addEventListener("click", function () {
        self.garageRevIntensity = 1.0;
        self.audio.playCarRev(NS.CARS[self.selectedCarIdx]);
      });
      this.el.btnStartDrive.addEventListener("click", function () {
        self.startOrResumeDrive();
      });

      // Swipe left/right on garage showroom canvas to browse cars!
      let gTouchX = null;
      this.el.garageCanvas.addEventListener("pointerdown", function (e) {
        gTouchX = e.clientX;
      });
      this.el.garageCanvas.addEventListener("pointerup", function (e) {
        if (gTouchX === null) return;
        const dx = e.clientX - gTouchX;
        gTouchX = null;
        if (Math.abs(dx) > 36) {
          self._selectGarageCar(self.selectedCarIdx + (dx < 0 ? 1 : -1), true);
        } else {
          self.garageRevIntensity = 0.9;
          self.audio.playCarRev(NS.CARS[self.selectedCarIdx]);
        }
      });

      // Audio Controls (Default 30% Synthwave volume!)
      this.el.volumeSlider.value = "30";
      this.el.volumeSlider.addEventListener("input", function () {
        const val = Number(self.el.volumeSlider.value);
        self.audio.setVolume(val);
        if (val > 0 && self.audio.muted) {
          self.audio.setMuted(false);
          self.el.btnMute.textContent = "🔊";
        } else if (val === 0) {
          self.el.btnMute.textContent = "🔇";
        }
      });
      this.el.btnMute.addEventListener("click", function () {
        const isMuted = self.audio.toggleMute();
        self.el.btnMute.textContent = isMuted ? "🔇" : "🔊";
      });

      // Open Garage mid-run to swap rides anytime!
      this.el.btnOpenGarage.addEventListener("click", function () {
        if (self.driveState.phase === "crash" || self.driveState.phase === "rushing") return;
        self.openGarage();
      });

      // Option Card Direct Click -> Smoothly steers into lane & rushes through gantry!
      this.el.optionBtns.forEach(function (btn, laneIdx) {
        btn.addEventListener("click", function () {
          if (self.screen !== "driving" || self.driveState.phase !== "cruising") return;
          self.steerToLane(laneIdx, false);
          self.commitSelectedLane();
        });
      });

      // Dedicated BOOST / Commit Button (great after keyboard/swipe steering!)
      this.el.btnBoost.addEventListener("click", function () {
        if (self.screen !== "driving" || self.driveState.phase !== "cruising") return;
        self.commitSelectedLane();
      });

      // Highway Canvas Direct Lane Tap + Left/Right Swipe Steering!
      const hCanvas = this.el.highwayCanvas;
      hCanvas.addEventListener("pointerdown", function (e) {
        if (self.screen !== "driving") return;
        if (self.driveState.phase === "crash" && self.crashAnimator.elapsed > 0.55) {
          self._showRoadsideSignboard();
          return;
        }
        if (self.driveState.phase !== "cruising") return;
        self.touchStartX = e.clientX;
        self.touchStartY = e.clientY;
        self.touchMoved = false;
      });

      hCanvas.addEventListener("pointermove", function (e) {
        if (self.touchStartX === null) return;
        if (Math.abs(e.clientX - self.touchStartX) > 26) {
          self.touchMoved = true;
        }
      });

      hCanvas.addEventListener("pointerup", function (e) {
        if (self.touchStartX === null || self.screen !== "driving" || self.driveState.phase !== "cruising") {
          self.touchStartX = null;
          return;
        }
        const dx = e.clientX - self.touchStartX;
        self.touchStartX = null;

        // Horizontal swipe -> steer left or right 1 lane!
        if (self.touchMoved && Math.abs(dx) > 30) {
          const nextLane = Math.max(0, Math.min(3, self.driveState.targetLane + (dx > 0 ? 1 : -1)));
          self.steerToLane(nextLane, true);
          return;
        }

        // Direct tap on highway lane!
        const tappedLane = self.renderer.getLaneFromPoint(e.clientX, e.clientY);
        if (tappedLane >= 0 && tappedLane <= 3) {
          if (tappedLane === self.driveState.targetLane) {
            // Tapping current lane commits & blasts through!
            self.commitSelectedLane();
          } else {
            // Steer cleanly into tapped lane!
            self.steerToLane(tappedLane, true);
          }
        }
      });

      // Roadside Signboard Retry Button
      this.el.btnRetryGate.addEventListener("click", function () {
        self.dismissSignboardAndResetGate();
      });

      // Finale Buttons
      this.el.btnPlayAgain.addEventListener("click", function () {
        self.startNewRun();
      });
      this.el.btnFinaleGarage.addEventListener("click", function () {
        self.el.finaleModal.classList.add("hidden");
        self.hasActiveRun = false;
        self.openGarage();
      });

      // Full Keyboard Support (ArrowLeft/Right, A/D, 1-4, Space/Enter)
      window.addEventListener("keydown", function (e) {
        if (self.screen === "garage") {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            self._selectGarageCar(self.selectedCarIdx - 1, true);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            self._selectGarageCar(self.selectedCarIdx + 1, true);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            self.startOrResumeDrive();
          }
          return;
        }

        if (self.driveState.phase === "signboard") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            self.dismissSignboardAndResetGate();
          }
          return;
        }

        if (self.driveState.phase === "crash") {
          if ((e.key === "Enter" || e.key === " ") && self.crashAnimator.elapsed > 0.55) {
            e.preventDefault();
            self._showRoadsideSignboard();
          }
          return;
        }

        if (self.driveState.phase !== "cruising") return;

        if (e.key === "ArrowLeft") {
          e.preventDefault();
          self.steerToLane(Math.max(0, self.driveState.targetLane - 1), true);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          self.steerToLane(Math.min(3, self.driveState.targetLane + 1), true);
        } else if (e.key === "Enter" || e.key === " " || e.key === "ArrowUp") {
          e.preventDefault();
          self.commitSelectedLane();
        } else if (e.key === "1" || e.key.toLowerCase() === "a") {
          self.steerToLane(0, false);
          self.commitSelectedLane();
        } else if (e.key === "2" || e.key.toLowerCase() === "b") {
          self.steerToLane(1, false);
          self.commitSelectedLane();
        } else if (e.key === "3" || e.key.toLowerCase() === "c") {
          self.steerToLane(2, false);
          self.commitSelectedLane();
        } else if (e.key === "4" || e.key.toLowerCase() === "d") {
          self.steerToLane(3, false);
          self.commitSelectedLane();
        }
      });
    }

    _handleResize() {
      this.renderer.resize();
    }

    // =========================================================================
    // RUN LIFECYCLE
    // =========================================================================
    openGarage() {
      this.screen = "garage";
      this.el.garageOverlay.classList.remove("hidden");
      this._updateGarageDetails(false);
    }

    startOrResumeDrive() {
      this.audio.init();
      this.audio.setVolume(Number(this.el.volumeSlider.value));
      this.audio.startBgm();
      this.audio.startEngine(NS.CARS[this.selectedCarIdx]);

      this.el.garageOverlay.classList.add("hidden");
      this.screen = "driving";
      this._handleResize();

      if (!this.hasActiveRun) {
        this.startNewRun();
      } else {
        this.driveState.car = NS.CARS[this.selectedCarIdx];
        this.audio.playCarRev(this.driveState.car);
      }
    }

    startNewRun() {
      this.el.finaleModal.classList.add("hidden");
      this.el.roadsideModal.classList.add("hidden");
      this.crashAnimator.stop();

      this.deck = NS.buildSessionDeck();
      this.questionIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.firstTryClears = 0;
      this.totalWrongHits = 0;
      this.hasActiveRun = true;

      this.driveState.car = NS.CARS[this.selectedCarIdx];
      this.driveState.distance = 0;
      this.driveState.speedKmh = 175;
      this.driveState.targetSpeedKmh = 175;
      this.driveState.nitroLevel = 0;
      this.driveState.targetLane = 1;
      this.driveState.carLanePos = 1;

      this.audio.setTunnelMode(false);
      this.audio.startBgm();
      this.audio.startEngine(this.driveState.car);
      this.audio.playCarRev(this.driveState.car);

      this._loadCurrentQuestion();
    }

    _loadCurrentQuestion() {
      const q = this.deck[this.questionIndex];
      const zone = NS.getZoneForQuestion(this.questionIndex);

      this.currentQuestionHadMistake = false;
      this.driveState.questionIndex = this.questionIndex;
      this.driveState.zoneId = zone.id;
      this.driveState.zoneNameJp = zone.nameJp;
      this.driveState.zoneSubJp = zone.subJp;
      this.driveState.phase = "cruising";
      this.driveState.phaseTimer = 0;
      this.driveState.gantryVisible = true;
      this.driveState.gantryZ = 0.44;
      this.driveState.gantryResult = null;
      this.driveState.committedLane = -1;
      this.driveState.triedWrongLanes = [];
      this.driveState.revealedObstacle = null;
      this.driveState.revealedObstacleLane = -1;
      this.driveState.targetSpeedKmh = 172 + q.difficulty * 10;

      // Activate authentic 海底トンネル concrete echo reverb automatically in Zone 2!
      this.audio.setTunnelMode(!!zone.tunnelReverb);

      // Update Question UI
      this.el.qDiffBadge.textContent = q.diffMeta.code + " " + q.diffMeta.shortLabel;
      this.el.qDiffBadge.style.borderColor = q.diffMeta.color;
      this.el.qDiffBadge.style.color = q.diffMeta.color;
      this.el.qNumLabel.textContent = "GATE " + (this.questionIndex + 1) + " / " + this.deck.length;
      this.el.qText.textContent = q.prompt;

      // Populate 4 Shuffled Lane Cards (A/B/C/D)
      for (let i = 0; i < 4; i++) {
        const btn = this.el.optionBtns[i];
        const opt = q.options[i];
        const txtEl = btn.querySelector(".opt-text");
        txtEl.textContent = opt.text;
        // Slightly compact typography for extra-long choices (e.g. 6-step lifecycle) so zero overflow ever occurs!
        txtEl.classList.toggle("long-opt", opt.text.length >= 22);
        btn.classList.remove("correct-flash", "wrong-tried");
        btn.disabled = false;
      }

      this._syncSelectedLaneUI();
      this._updateTopHud();
    }

    steerToLane(laneIdx, playSound) {
      const prev = this.driveState.targetLane;
      this.driveState.targetLane = Math.max(0, Math.min(3, laneIdx));
      if (playSound && prev !== this.driveState.targetLane) {
        this.audio.playLaneSteer(this.driveState.targetLane - prev);
      }
      this._syncSelectedLaneUI();
    }

    _syncSelectedLaneUI() {
      const lane = this.driveState.targetLane;
      this.el.optionBtns.forEach(function (btn, idx) {
        btn.classList.toggle("lane-targeted", idx === lane);
      });
      this.el.selectedLaneLabel.textContent = "LANE " + LANE_LETTERS[lane];
      this.el.btnBoost.disabled = this.driveState.phase !== "cruising";
    }

    commitSelectedLane() {
      if (this.driveState.phase !== "cruising") return;
      this.audio.init();
      this.driveState.committedLane = this.driveState.targetLane;
      this.driveState.phase = "rushing";
      this.driveState.phaseTimer = 0;
      this.driveState.targetSpeedKmh = 250;
      this.el.btnBoost.disabled = true;

      // Pre-select the surprise obstacle right behind the gate if wrong!
      const q = this.deck[this.questionIndex];
      if (this.driveState.committedLane !== q.correctIndex) {
        const obs = this.crashAnimator.pickNextObstacle();
        this.driveState.revealedObstacle = obs;
        this.driveState.revealedObstacleLane = this.driveState.committedLane;
      } else {
        this.driveState.revealedObstacle = null;
        this.driveState.revealedObstacleLane = -1;
      }
    }

    _evaluateGantryImpact() {
      const q = this.deck[this.questionIndex];
      const chosen = this.driveState.committedLane;

      if (chosen === q.correctIndex) {
        // RIGHT LANE -> NITRO CLEAR!!
        this.driveState.phase = "nitro_clear";
        this.driveState.phaseTimer = 0;
        this.driveState.gantryResult = "correct";
        this.driveState.nitroLevel = 1.0;
        this.driveState.targetSpeedKmh = 328;

        if (!this.currentQuestionHadMistake) {
          this.firstTryClears++;
          this.streak++;
          if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        } else {
          this.streak = 1;
        }

        const gained = (this.currentQuestionHadMistake ? 100 : 150) + this.streak * 25;
        this.score += gained;

        this.el.optionBtns[chosen].classList.add("correct-flash");
        this.audio.playNitroClear(this.streak);
        this.renderer.spawnNitroBurst(
          this.renderer.lastCarScreenX || this.renderer.width * 0.5,
          this.renderer.lastCarScreenY || this.renderer.height * 0.85,
          this.driveState.car.flameOuter
        );
        this.renderer.spawnCallout(
          "CLEAR! +" + gained,
          this.streak >= 3 ? "🔥 " + this.streak + " COMBO · 328 KM/H NITRO!" : "⚡ NITRO BOOST 328 KM/H!",
          "#00f0ff"
        );
        this._updateTopHud();
      } else {
        // WRONG LANE -> COMEDIC OBSTACLE CRASH!!
        this.driveState.phase = "crash";
        this.driveState.phaseTimer = 0;
        this.driveState.gantryResult = "wrong";
        this.driveState.nitroLevel = 0;
        this.driveState.targetSpeedKmh = 28;
        this.driveState.speedKmh = 65;

        this.currentQuestionHadMistake = true;
        this.totalWrongHits++;
        this.streak = 0;

        if (this.driveState.triedWrongLanes.indexOf(chosen) === -1) {
          this.driveState.triedWrongLanes.push(chosen);
        }
        this.el.optionBtns[chosen].classList.add("wrong-tried");

        const obs = this.driveState.revealedObstacle || this.crashAnimator.pickNextObstacle();
        this.driveState.revealedObstacle = obs;
        this.driveState.revealedObstacleLane = chosen;

        this.crashAnimator.trigger(
          obs,
          this.renderer.lastCarScreenX || this.renderer.width * 0.5,
          this.renderer.lastCarScreenY || this.renderer.height * 0.82,
          this.renderer.width,
          this.renderer.height
        );
        this.audio.playObstacleCrash(obs.id);
        this._updateTopHud();
      }
    }

    _showRoadsideSignboard() {
      const q = this.deck[this.questionIndex];
      const obs = this.driveState.revealedObstacle || NS.OBSTACLES[0];
      this.driveState.phase = "signboard";
      this.driveState.targetSpeedKmh = 45;

      this.el.signObstacleEmoji.textContent = obs.emoji;
      this.el.signObstacleTitle.textContent = obs.titleJp + " · " + obs.titleCn;
      this.el.signObstacleSub.textContent = obs.caption;
      this.el.signExplanationText.textContent = q.explanation;

      this.el.roadsideModal.classList.remove("hidden");
    }

    dismissSignboardAndResetGate() {
      this.el.roadsideModal.classList.add("hidden");
      this.crashAnimator.stop();

      // Reset gate cleanly so student must pick the right lane to push forward!
      this.driveState.phase = "cruising";
      this.driveState.phaseTimer = 0;
      this.driveState.gantryVisible = true;
      this.driveState.gantryZ = 0.44;
      this.driveState.gantryResult = null;
      this.driveState.committedLane = -1;
      this.driveState.revealedObstacle = null;
      this.driveState.revealedObstacleLane = -1;
      this.driveState.targetSpeedKmh = 175;

      // Auto-nudge target lane away from a tried-wrong lane for extra zero-frustration polish!
      if (this.driveState.triedWrongLanes.indexOf(this.driveState.targetLane) !== -1) {
        for (let i = 0; i < 4; i++) {
          if (this.driveState.triedWrongLanes.indexOf(i) === -1) {
            this.driveState.targetLane = i;
            break;
          }
        }
      }
      this._syncSelectedLaneUI();
    }

    _advanceAfterClear() {
      // Midpoint Checkpoint Ceremony right after Q10 (index 9)!
      if (this.questionIndex === 9) {
        this.driveState.phase = "umihotaru";
        this.driveState.phaseTimer = 0;
        this.driveState.zoneId = "umihotaru";
        this.driveState.zoneNameJp = "海ほたる PA";
        this.driveState.zoneSubJp = "MIDWAY CHECKPOINT · 7.5km";
        this.driveState.gantryVisible = false;
        this.driveState.umihotaruZ = 0.14;
        this.driveState.nitroLevel = 1.0;
        this.driveState.targetSpeedKmh = 350;
        this.audio.playCheckpointFanfare();
        this.renderer.spawnCallout("海ほたる MIDWAY CLEAR!", "即將進入 海底トンネル · ECHO ON!", "#ffd166", 0.44);
        this.el.qNumLabel.textContent = "MIDWAY CLEAR";
        this.el.qText.textContent = "抵達 海ほたる PA！準備全速衝入東京灣海底トンネル！";
        this._updateTopHud();
        return;
      }

      // Grand Finale right after Q20 (index 19)!
      if (this.questionIndex >= this.deck.length - 1) {
        this._triggerFinale();
        return;
      }

      this.questionIndex++;
      this._loadCurrentQuestion();
    }

    _triggerFinale() {
      this.questionIndex = this.deck.length;
      this.driveState.phase = "finale";
      this.driveState.phaseTimer = 0;
      this.driveState.zoneId = "finale";
      this.driveState.zoneNameJp = "東京タワー / 新宿ネオン";
      this.driveState.zoneSubJp = "東京到着 · AQUA-LINE COMPLETE!";
      this.driveState.gantryVisible = false;
      this.driveState.nitroLevel = 0.7;
      this.driveState.targetSpeedKmh = 210;

      this.el.qNumLabel.textContent = "FINISH!";
      this.el.qDiffBadge.textContent = "ALL CLEAR";
      this.el.qDiffBadge.style.borderColor = "#ffd166";
      this.el.qDiffBadge.style.color = "#ffd166";
      this.el.qText.textContent = "東京到着！恭喜完成「單元三：生命的延續 — 植物的繁殖與遺傳」全部 20 題挑戰！";

      this.audio.setTunnelMode(false);
      this.audio.playFinaleFanfare();
      this.renderer.spawnFirework(this.audio);
      this._updateTopHud();

      const self = this;
      window.setTimeout(function () {
        if (self.driveState.phase !== "finale") return;
        self._openFinaleTrophyModal();
      }, 1550);
    }

    _openFinaleTrophyModal() {
      const accuracy = Math.round((this.firstTryClears / this.deck.length) * 100);
      let rank = "B";
      let rankTitle = "灣岸車神新星！";
      if (accuracy >= 95) {
        rank = "S";
        rankTitle = "傳說級アクアライン植物學大師！";
      } else if (accuracy >= 80) {
        rank = "A";
        rankTitle = "首都高極速科學王牌！";
      } else if (accuracy >= 65) {
        rank = "B";
        rankTitle = "東京灣夕陽飆風達人！";
      } else {
        rank = "C";
        rankTitle = "成功抵達東京！再挑戰一次衝向 S 級！";
      }

      const car = this.driveState.car;
      this.el.finaleRankBadge.textContent = rank;
      this.el.finaleRankBadge.dataset.rank = rank;
      this.el.finaleTitle.textContent = rankTitle;
      this.el.finaleSubtitle.textContent = "成功貫穿 木更津 → 海ほたる → 海底トンネル → 東京タワー！";
      this.el.finaleScore.textContent = this.score.toLocaleString();
      this.el.finaleAccuracy.textContent = this.firstTryClears + " / " + this.deck.length + " (" + accuracy + "%)";
      this.el.finaleStreak.textContent = "×" + this.bestStreak;
      this.el.finaleCarUsed.textContent = car.year + " " + car.name;

      this.el.finaleModal.classList.remove("hidden");
    }

    _updateTopHud() {
      const cleared = this.driveState.phase === "finale" ? this.deck.length : this.questionIndex;
      const pct = Math.min(100, Math.round((cleared / Math.max(1, this.deck.length)) * 100));
      const km = (pct / 100) * 15.1;

      this.el.hudZoneBadge.textContent = this.driveState.zoneNameJp;
      this.el.hudQCounter.textContent = Math.min(this.deck.length, cleared + (this.driveState.phase === "finale" ? 0 : 1)) + "/" + this.deck.length;
      this.el.hudScore.textContent = this.score.toLocaleString();
      this.el.hudStreak.textContent = "×" + this.streak;
      this.el.routeProgressFill.style.width = pct + "%";
      this.el.routeCarMarker.style.left = pct + "%";
      this.el.routeKmLabel.textContent = km.toFixed(1) + " / 15.1 km";
    }

    // =========================================================================
    // MAIN 60FPS ANIMATION LOOP
    // =========================================================================
    _tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.driveState.time += dt;

      if (this.screen === "garage") {
        this._renderGarageCanvas(dt);
        return;
      }

      const ds = this.driveState;

      // Smooth speed & lane drift physics!
      ds.speedKmh += (ds.targetSpeedKmh - ds.speedKmh) * Math.min(1, dt * 6.5);
      ds.distance += (ds.speedKmh / 48) * dt;
      ds.roadCurvePhase += dt * (ds.zoneId === "bayshore" ? 0.52 : 0.34);
      ds.roadCurveAmp = ds.zoneId === "tunnel" ? 14 : (ds.zoneId === "bayshore" ? 30 : 20);

      // Zero-frustration crisp smooth car steering across the 4 lanes!
      const laneDiff = ds.targetLane - ds.carLanePos;
      ds.carLanePos += laneDiff * Math.min(1, dt * 13.5);
      const targetSteer = Math.max(-1, Math.min(1, laneDiff * 2.1));
      ds.carSteerVisual += (targetSteer - ds.carSteerVisual) * Math.min(1, dt * 12);

      // Update per-car Web Audio engine pitch dynamically
      this.audio.updateEngine(Math.min(1, ds.speedKmh / 330), ds.nitroLevel);

      // Phase State Updates
      ds.phaseTimer += dt;
      if (ds.phase === "cruising") {
        // Gentle breathing idle hover for overhead gantry at clear reading distance
        ds.gantryZ = 0.43 + Math.sin(ds.time * 2.2) * 0.012;
        ds.nitroLevel = Math.max(0, ds.nitroLevel - dt * 2.4);
      } else if (ds.phase === "rushing") {
        // Thrilling 0.44s high-speed gantry rush right over the supercar!
        const rushDur = 0.44;
        const p = Math.min(1, ds.phaseTimer / rushDur);
        const ease = p * p * (1.6 - 0.6 * p);
        ds.gantryZ = 0.44 + ease * 0.43;
        ds.nitroLevel = Math.min(0.42, p * 0.42);
        if (p >= 1) {
          this._evaluateGantryImpact();
        }
      } else if (ds.phase === "nitro_clear") {
        // Gantry flashes past camera as supercar rockets at 328 KM/H!
        ds.gantryZ += dt * 1.45;
        ds.nitroLevel = Math.max(0.25, 1 - ds.phaseTimer * 0.55);
        if (Math.random() < 0.55) {
          this.renderer.spawnNitroBurst(
            this.renderer.lastCarScreenX || this.renderer.width * 0.5,
            this.renderer.lastCarScreenY || this.renderer.height * 0.85,
            ds.car.flameOuter
          );
        }
        if (ds.phaseTimer >= 1.15) {
          this._advanceAfterClear();
        }
      } else if (ds.phase === "crash") {
        this.crashAnimator.update(dt);
        if (ds.phaseTimer >= 2.0) {
          this._showRoadsideSignboard();
        }
      } else if (ds.phase === "umihotaru") {
        // Dramatic Umihotaru Floating Island Midpoint Turbo Fly-Through!
        ds.umihotaruZ += dt * 0.46;
        ds.nitroLevel = 0.9;
        if (ds.phaseTimer >= 2.25) {
          this.questionIndex++;
          this._loadCurrentQuestion();
        }
      } else if (ds.phase === "finale") {
        ds.nitroLevel = Math.max(0.15, 0.7 - ds.phaseTimer * 0.25);
        ds.targetSpeedKmh = 140;
      }

      this.renderer.updateAmbient(dt, ds, this.audio);
      this.renderer.render(ds, this.crashAnimator);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    NS.gameInstance = new AquaLineGame();
  });
})(window.AquaLine);
