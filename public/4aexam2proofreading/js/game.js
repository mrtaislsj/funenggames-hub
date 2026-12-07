/* ==========================================================================
   js/game.js — Trials of Gielinor: Grammar Proofreading 7-Boss Gauntlet
   --------------------------------------------------------------------------
   100% English master controller:
     • Two-step proofreading mechanic:
         Step 1 ("spot"):    Tap the wrong word(s) in the clean sentence
                             (2 taps allowed; multi-word errors match any word)
         Step 2 ("correct"): Multiple-choice correction popup (A/B/C/D shuffled)
     • 30 questions in 6 waves × 5 questions → 6 announced bosses + SURPRISE
       EXTRA BOSS 7 (TzTok-Jad) ambush immediately after Boss 6 on Q30!
     • Strict 2-Lives hardcore rule + Post-Mortem Grammar Study Scroll
     • 25% volume MIDI audio (cursed.mid waves / attack 1.mid bosses) + SFX
   ========================================================================== */
(function (root) {
  "use strict";
  const G = (root.Gielinor = root.Gielinor || {});

  const STORAGE_KEY = "gielinor_proofread_gauntlet_v1";

  const CAPES = [
    {
      id: "obsidian",
      icon: "cape_obsidian",
      name: "Abyssal Veteran Cape",
      req: "Defeat Boss 5 · Abyssal Sire"
    },
    {
      id: "bandos",
      icon: "cape_bandos",
      name: "Stronghold Champion Cape",
      req: "Defeat Boss 6 · General Graardor"
    },
    {
      id: "fire",
      icon: "cape_fire",
      name: "TzHaar Fire Cape (LEGEND)",
      req: "Defeat Secret Extra Boss 7"
    }
  ];

  class ProofreadingGauntlet {
    constructor() {
      this.save = this.loadSave();
      this.el = {};
      this.renderer = null;

      this.phase = "title"; // title | spot | correct | feedback | bossIntro | boss | death | victory
      this.deck = [];
      this.qIndex = 0;
      this.tapsLeft = 2;
      this.correctCount = 0;
      this.tierCorrect = [0, 0, 0, 0, 0, 0, 0];
      this.lives = 2;
      this.slayerXp = 0;
      this.history = []; // { q, correct, reason }
      this.bossQueue = [];
      this.currentBossEntry = null;
      this.battle = null;
      this.player = G.Combat.makePlayer();
      this.activeTab = "combat";

      this.lastFrame = performance.now();
    }

    loadSave() {
      const def = { capes: {}, seenJad: false, bestBoss: 0, bestScore: 0, runs: 0, clears: 0 };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return Object.assign(def, JSON.parse(raw));
      } catch (e) {}
      return def;
    }

    writeSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
      } catch (e) {}
    }

    bestCapeId() {
      if (this.save.capes.fire) return "fire";
      if (this.save.capes.bandos) return "bandos";
      if (this.save.capes.obsidian) return "obsidian";
      return null;
    }

    init() {
      G.Icons.preload();
      this.cacheDom();
      this.populateStaticIcons();
      this.bindEvents();

      this.renderer = new G.ArenaRenderer(this.el.canvas);
      this.renderer.setWaveScene(1, G.Combat.BOSSES[0], this.player, this.bestCapeId());

      this.renderTitleModal();
      this.updateHud();
      this.renderBackpack();
      this.renderPrayers();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    cacheDom() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        client: $("stone-client"),
        canvas: $("arena-canvas"),
        livesPill: $("lives-pill"),
        livesHearts: $("lives-hearts"),
        livesText: $("lives-text"),
        progressPill: $("progress-text"),
        xpText: $("xp-text"),
        soundBtn: $("btn-sound"),
        soundIco: $("sound-ico"),
        guideBtn: $("btn-guide"),
        locationTag: $("arena-location"),
        bossHud: $("boss-hud"),
        bossName: $("boss-name"),
        bossBadge: $("boss-diff-badge"),
        bossHpText: $("boss-hp-text"),
        bossHpFill: $("boss-hp-fill"),
        telegraph: $("telegraph-banner"),
        teleStyle: $("telegraph-style"),
        teleTitle: $("telegraph-title"),
        teleFill: $("telegraph-fill"),
        teleHint: $("telegraph-hint"),
        statusRow: $("arena-status-row"),
        hpVal: $("val-hp"),
        prayVal: $("val-pray"),
        specVal: $("val-spec"),
        hpFill: $("fill-hp"),
        prayFill: $("fill-pray"),
        specFill: $("fill-spec"),
        wepCard: $("weapon-card"),
        wepIco: $("wep-ico"),
        wepName: $("wep-name"),
        wepSub: $("wep-sub"),
        bagCount: $("bag-count"),
        tabs: document.querySelectorAll(".stone-tab"),
        panes: {
          combat: $("pane-combat"),
          bag: $("pane-bag"),
          prayer: $("pane-prayer")
        },
        btnAttack: $("btn-attack"),
        btnEat: $("btn-eat"),
        btnCombo: $("btn-combo"),
        btnPrayPot: $("btn-praypot"),
        btnSpec: $("btn-spec"),
        specBarFill: $("spec-bar-fill"),
        specBarText: $("spec-bar-text"),
        quickPrayers: $("quick-prayers"),
        bagGrid: $("backpack-grid"),
        prayerList: $("prayer-list"),
        // Proofreading Step 1
        questionDeck: $("question-deck"),
        qWaveBadge: $("q-wave-badge"),
        qStepPill: $("q-step-pill"),
        qCountdown: $("q-boss-countdown"),
        sentenceTokens: $("sentence-tokens"),
        tapHelper: $("tap-helper-text"),
        // Proofreading Step 2 MC Popup
        mcPopup: $("mc-popup-backdrop"),
        mcFoundWord: $("mc-found-word"),
        mcSentence: $("mc-popup-sentence"),
        choicesGrid: $("choices-grid"),
        // Feedback
        feedbackOverlay: $("q-feedback-overlay"),
        fbIcons: $("fb-loot-icons"),
        fbHeadline: $("fb-headline"),
        fbDetail: $("fb-detail"),
        btnNextQ: $("btn-next-q"),
        // Boss bottom deck
        combatDeck: $("combat-deck"),
        combatLog: $("combat-log"),
        bossTipsList: $("boss-tips-list"),
        // Modals
        modalBackdrop: $("modal-backdrop"),
        modalContent: $("modal-content")
      };
    }

    populateStaticIcons() {
      const set = (id, ico) => {
        const n = document.getElementById(id);
        if (n) n.innerHTML = G.Icons.html(ico);
      };
      set("brand-ico", "slayer");
      set("guide-ico", "guide");
      set("progress-ico", "scroll");
      set("xp-ico", "xp");
      set("ico-hp", "hp");
      set("ico-pray", "prayer");
      set("ico-spec", "spec");
      set("tab-ico-combat", "attack");
      set("tab-ico-bag", "backpack");
      set("tab-ico-prayer", "prayer");
      set("btn-atk-ico", "attack");
      set("btn-eat-ico", "eat");
      set("btn-combo-ico", "combo");
      set("btn-pot-ico", "prayer_potion");
      set("spec-ico", "spec");
      this.refreshSoundIcon();
    }

    refreshSoundIcon() {
      if (this.el.soundIco) {
        this.el.soundIco.innerHTML = G.Icons.html(G.Audio.muted ? "sound_off" : "sound_on");
      }
    }

    bindEvents() {
      const unlockOnce = () => {
        G.Audio.unlock();
        if (this.phase === "spot" || this.phase === "correct" || this.phase === "feedback") {
          G.Audio.playMusic("cursed");
        } else if (this.phase === "boss") {
          G.Audio.playMusic("attack");
        }
      };
      window.addEventListener("pointerdown", unlockOnce, { passive: true });
      window.addEventListener("keydown", unlockOnce);

      this.el.soundBtn.addEventListener("click", () => {
        G.Audio.unlock();
        G.Audio.toggleMute();
        this.refreshSoundIcon();
      });

      this.el.guideBtn.addEventListener("click", () => {
        G.Audio.sfx("click");
        this.showGuidePopup();
      });

      this.el.tabs.forEach((btn) => {
        btn.addEventListener("click", () => {
          G.Audio.sfx("click");
          this.switchTab(btn.dataset.tab);
        });
      });

      this.el.wepCard.addEventListener("click", () => {
        if (this.battle && this.battle.s.disarmed) this.battle.reEquip();
      });

      this.el.btnAttack.addEventListener("click", () => {
        if (!this.battle) return;
        G.Audio.sfx("click");
        this.battle.attack();
        this.updateCombatControls();
      });

      this.el.btnSpec.addEventListener("click", () => {
        if (!this.battle) return;
        this.battle.toggleSpec();
        this.updateCombatControls();
      });

      this.el.btnEat.addEventListener("click", () => {
        if (this.battle) this.battle.quickEat();
      });

      this.el.btnCombo.addEventListener("click", () => {
        if (this.battle) this.battle.comboEat();
      });

      this.el.btnPrayPot.addEventListener("click", () => {
        if (this.battle) this.battle.drinkPrayer();
      });

      this.el.btnNextQ.addEventListener("click", () => {
        G.Audio.sfx("click");
        this.advanceAfterFeedback();
      });

      window.addEventListener("keydown", (ev) => this.onKeyDown(ev));
    }

    onKeyDown(ev) {
      if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
      const k = ev.key.toUpperCase();

      if (this.phase === "correct") {
        const map = { A: 0, B: 1, C: 2, D: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
        if (map[k] != null) {
          ev.preventDefault();
          this.submitCorrection(map[k]);
        }
      } else if (this.phase === "feedback") {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this.advanceAfterFeedback();
        }
      } else if (this.phase === "boss" && this.battle) {
        if (ev.key === " ") {
          ev.preventDefault();
          this.battle.attack();
          this.updateCombatControls();
        } else if (k === "S") {
          this.battle.toggleSpec();
          this.updateCombatControls();
        } else if (k === "E") {
          this.battle.quickEat();
        } else if (k === "C") {
          this.battle.comboEat();
        } else if (k === "R") {
          if (this.battle.s.disarmed) this.battle.reEquip();
          else this.battle.drinkPrayer();
        } else if (k === "1") {
          this.battle.setPrayer("melee");
        } else if (k === "2") {
          this.battle.setPrayer("magic");
        } else if (k === "3") {
          this.battle.setPrayer("ranged");
        }
      }
    }

    switchTab(tab) {
      this.activeTab = tab;
      this.el.tabs.forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
      Object.keys(this.el.panes).forEach((k) => {
        this.el.panes[k].hidden = k !== tab;
      });
    }

    /* =====================================================================
     *  RUN START & FULL RESET
     * ===================================================================== */
    startNewRun() {
      G.Audio.unlock();
      G.Audio.sfx("click");
      this.save.runs++;
      this.writeSave();

      this.deck = G.QuestionEngine.buildDeck(G.QUESTIONS);
      this.qIndex = 0;
      this.correctCount = 0;
      this.tierCorrect = [0, 0, 0, 0, 0, 0, 0];
      this.lives = 2;
      this.slayerXp = 0;
      this.history = [];
      this.bossQueue = [];
      this.currentBossEntry = null;
      this.battle = null;
      this.player = G.Combat.makePlayer();

      this.closeModal();
      this.el.mcPopup.hidden = true;
      this.enterSpotQuestion();
    }

    /* =====================================================================
     *  STEP 1: SPOT & TAP THE WRONG WORD
     * ===================================================================== */
    enterSpotQuestion() {
      this.phase = "spot";
      this.tapsLeft = 2;

      this.el.client.classList.remove("mode-boss");
      this.el.bossHud.hidden = true;
      this.el.telegraph.hidden = true;
      this.el.statusRow.innerHTML = "";
      this.el.combatDeck.hidden = true;
      this.el.questionDeck.hidden = false;
      this.el.feedbackOverlay.hidden = true;
      this.el.mcPopup.hidden = true;

      G.Audio.playMusic("cursed");

      const q = this.deck[this.qIndex];
      const tier = Math.min(6, Math.floor(this.qIndex / 5) + 1);
      const nextBoss = G.Combat.BOSSES[tier - 1];

      this.renderer.setWaveScene(tier, nextBoss, this.player, this.bestCapeId());
      this.el.locationTag.innerHTML = `<strong>${G.QuestionEngine.TIER_NAMES[tier]}</strong> · Approaching ${nextBoss.arena}`;

      const untilBoss = 5 - (this.qIndex % 5);
      this.el.qWaveBadge.textContent = `Q${this.qIndex + 1} / ${this.deck.length} · ${G.QuestionEngine.TIER_NAMES[tier]}`;
      this.el.qStepPill.className = "q-step-pill";
      this.el.qStepPill.textContent = `Step 1: Tap the Wrong Word (2 Taps Left)`;
      this.el.qCountdown.textContent =
        untilBoss === 1
          ? `Next up: Boss ${nextBoss.order} — ${nextBoss.name}!`
          : `${untilBoss} questions until Boss ${nextBoss.order}: ${nextBoss.name}`;
      this.el.tapHelper.textContent =
        "Read the sentence carefully and tap the grammar mistake. A correction popup will appear once you spot it!";

      // Render interactive tappable word tokens
      this.el.sentenceTokens.innerHTML = "";
      q.tokens.forEach((tok) => {
        if (tok.isSpeaker) {
          const sp = document.createElement("span");
          sp.className = "speaker-tag";
          sp.textContent = tok.core;
          this.el.sentenceTokens.appendChild(sp);
          return;
        }
        if (tok.leadPunct) {
          const lp = document.createElement("span");
          lp.className = "word-punct";
          lp.textContent = tok.leadPunct;
          this.el.sentenceTokens.appendChild(lp);
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "word-chip";
        btn.dataset.idx = String(tok.index);
        btn.dataset.err = tok.isError ? "1" : "0";
        btn.textContent = tok.core;
        btn.addEventListener("click", () => this.onTapWord(tok, btn));
        this.el.sentenceTokens.appendChild(btn);

        if (tok.trailPunct) {
          const tp = document.createElement("span");
          tp.className = "word-punct";
          tp.textContent = tok.trailPunct;
          this.el.sentenceTokens.appendChild(tp);
        }
      });

      this.updateHud();
      this.renderBackpack();
      this.renderPrayers();
      this.updateCombatControls();
    }

    onTapWord(tok, btn) {
      if (this.phase !== "spot") return;
      if (btn.classList.contains("checked-ok")) return;

      if (tok.isError) {
        // Highlight all tokens belonging to this error span (handles 1-word and 2-word mistakes!)
        G.Audio.sfx("correct");
        this.el.sentenceTokens.querySelectorAll('.word-chip[data-err="1"]').forEach((el) => {
          el.classList.add("found-error");
        });
        this.openCorrectionPopup();
      } else {
        this.tapsLeft--;
        G.Audio.sfx("wrong");
        btn.classList.add("shake-bad");
        setTimeout(() => {
          btn.classList.remove("shake-bad");
          btn.classList.add("checked-ok");
          btn.disabled = true;
        }, 320);

        if (this.tapsLeft > 0) {
          this.el.qStepPill.className = "q-step-pill warn";
          this.el.qStepPill.textContent = `Not that word! (${this.tapsLeft} Tap Left)`;
          this.el.tapHelper.textContent = `"${tok.core}" looks grammatically fine — check the other words carefully!`;
        } else {
          // Out of taps → fail question, reveal mistake & tutor explanation
          this.el.sentenceTokens.querySelectorAll('.word-chip[data-err="1"]').forEach((el) => {
            el.classList.add("found-error");
          });
          this.resolveQuestionOutcome(false, "spot");
        }
      }
    }

    /* =====================================================================
     *  STEP 2: MULTIPLE-CHOICE CORRECTION POPUP
     * ===================================================================== */
    openCorrectionPopup() {
      this.phase = "correct";
      const q = this.deck[this.qIndex];

      this.el.mcFoundWord.textContent = q.errorText;
      // Show sentence with the spotted error highlighted in a red strikethrough pill
      const htmlSentence = q.sentence
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/\[\[([^\]]+)\]\]/, '<span class="mc-err-highlight">$1</span>');
      this.el.mcSentence.innerHTML = htmlSentence;

      this.el.choicesGrid.innerHTML = "";
      q.choices.forEach((choiceText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.innerHTML = `<span class="choice-key">${G.QuestionEngine.LETTERS[idx]}</span><span>${choiceText}</span>`;
        btn.addEventListener("click", () => this.submitCorrection(idx));
        this.el.choicesGrid.appendChild(btn);
      });

      this.el.mcPopup.hidden = false;
    }

    submitCorrection(pickedIdx) {
      if (this.phase !== "correct") return;
      const q = this.deck[this.qIndex];
      const isRight = pickedIdx === q.answerIndex;

      const buttons = this.el.choicesGrid.querySelectorAll(".choice-btn");
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (i === q.answerIndex) b.classList.add("correct");
        else if (i === pickedIdx && !isRight) b.classList.add("wrong");
      });

      this.phase = "feedback";
      setTimeout(() => {
        this.el.mcPopup.hidden = true;
        this.resolveQuestionOutcome(isRight, "choice");
      }, 380);
    }

    resolveQuestionOutcome(isRight, source) {
      this.phase = "feedback";
      const q = this.deck[this.qIndex];
      const tier = Math.min(6, Math.floor(this.qIndex / 5) + 1);
      this.history.push({ q, correct: isRight, source });

      if (isRight) {
        this.correctCount++;
        const prevWep = this.player.weaponId;
        const nextWep = G.Combat.weaponForCorrect(this.correctCount);
        this.player.weaponId = nextWep.id;
        const upgraded = prevWep !== nextWep.id;

        const drops = G.Combat.rollLoot(tier, this.tierCorrect[tier]++);
        const addedNames = [];
        drops.forEach((id) => {
          const res = G.Combat.Inventory.add(this.player.inventory, id);
          const def = G.Combat.ITEMS[id];
          if (res.added) addedNames.push(`${def.name} (${def.heal ? "+" + def.heal + " HP" : "+" + def.prayer + " Pray"})`);
        });

        const gainedXp = 100 * tier;
        this.slayerXp += gainedXp;
        this.renderer.spawnXpDrop(gainedXp, "slayer", `+${gainedXp} Slayer XP`);

        if (upgraded) {
          G.Audio.sfx("upgrade");
          this.renderer.spawnBanner(`WEAPON UPGRADE: ${nextWep.name}!`, `Max Hit increased to ${nextWep.maxHit}`, "#ffd24a");
        } else {
          G.Audio.sfx("loot");
        }

        const iconBoxes = drops
          .map((id) => `<div class="fb-loot-box">${G.Icons.html(id)}</div>`)
          .concat(upgraded ? [`<div class="fb-loot-box">${G.Icons.html(nextWep.id)}</div>`] : [])
          .join("");

        this.el.fbIcons.innerHTML = iconBoxes;
        this.el.fbHeadline.className = "fb-headline";
        this.el.fbHeadline.textContent = upgraded
          ? `Correct! Unlocked ${nextWep.name} (Max Hit ${nextWep.maxHit})!`
          : `Correct! Loot stocked (${this.correctCount} / ${this.qIndex + 1} accurate)`;
        this.el.fbDetail.innerHTML =
          `<div class="fb-loot-line"><strong>Loot:</strong> ${addedNames.join(", ") || "Backpack full (kept higher-tier supplies)"}</div>` +
          `<div class="fb-exp"><span class="fb-exp-fix"><span class="fb-err">${q.errorText}</span> → <span class="fb-ok">${q.correctText}</span></span> ${q.explanation}</div>`;
      } else {
        G.Audio.sfx("wrong");
        const junkId = Math.random() < 0.5 ? "burnt_shrimp" : "ashes";
        const junk = G.Combat.ITEMS[junkId];
        this.el.fbIcons.innerHTML = `<div class="fb-loot-box junk">${G.Icons.html(junkId)}</div>`;
        this.el.fbHeadline.className = "fb-headline bad";
        this.el.fbHeadline.textContent =
          source === "spot"
            ? `Missed the mistake — dropped ${junk.name} ("Nothing interesting happens.")`
            : `Wrong correction — dropped ${junk.name} ("Nothing interesting happens.")`;
        this.el.fbDetail.innerHTML =
          `<div class="fb-exp bad"><span class="fb-exp-fix"><span class="fb-err">${q.errorText}</span> → <span class="fb-ok">${q.correctText}</span></span> ${q.explanation}</div>`;
      }

      const isBossNext = (this.qIndex + 1) % 5 === 0;
      this.el.btnNextQ.textContent = isBossNext ? "Enter Boss Arena ⚔" : "Next Question ▶";
      this.el.feedbackOverlay.hidden = false;

      this.updateHud();
      this.renderBackpack();
      this.updateCombatControls();
    }

    advanceAfterFeedback() {
      if (this.phase !== "feedback") return;
      this.el.feedbackOverlay.hidden = true;
      this.qIndex++;

      if (this.qIndex % 5 === 0) {
        if (this.qIndex === 30) {
          // Q30 Finale: Boss 6 (General Graardor) -> SURPRISE EXTRA BOSS 7 (TzTok-Jad)!
          this.bossQueue = [
            { def: G.Combat.BOSSES[5], ambush: false },
            { def: G.Combat.BOSSES[6], ambush: true }
          ];
        } else {
          const bossIdx = this.qIndex / 5 - 1;
          this.bossQueue = [{ def: G.Combat.BOSSES[bossIdx], ambush: false }];
        }
        this.promptNextBossInQueue();
      } else {
        this.enterSpotQuestion();
      }
    }

    /* =====================================================================
     *  7 BOSS ENCOUNTERS (with Dramatic Surprise Extra TzTok-Jad!)
     * ===================================================================== */
    promptNextBossInQueue() {
      const next = this.bossQueue.shift();
      if (!next) {
        if (this.qIndex >= this.deck.length) {
          this.showVictoryModal();
        } else {
          this.enterSpotQuestion();
        }
        return;
      }

      this.currentBossEntry = next;
      this.phase = "bossIntro";

      const def = next.def;
      if (def.id === "tztok_jad") {
        this.save.seenJad = true;
        this.writeSave();
        G.Audio.sfx("enrage");
        this.renderer.addShake(16);
      } else {
        G.Audio.sfx("roar", { dur: 0.75 });
      }

      const wep = G.Combat.weaponById(this.player.weaponId);
      const totalHeal = G.Combat.Inventory.totalHealing(this.player.inventory);

      const bossSrc = G.BossSprites ? G.BossSprites.src(def.id, def.sprite) : def.sprite;
      this.openModal(`
        <div class="modal-kicker">${
          next.ambush
            ? "⚠ WAIT... THE GROUND IS SHAKING! SURPRISE EXTRA FINAL BOSS (NO RESTOCK!)"
            : `Boss ${def.order} of 6 · ${def.arena}`
        }</div>
        <h2 class="modal-title">${next.ambush ? "SURPRISE BOSS 7: " : ""}${def.name}</h2>
        <div class="boss-intro-hero ${next.ambush ? "ambush" : ""}">
          <img src="${bossSrc}" alt="${def.name}" />
          <div>
            <div style="margin-bottom:6px;">
              <span class="boss-diff-badge">${def.difficulty}</span>
              <span style="margin-left:8px;font-family:var(--font-retro);color:var(--gold);">HP ${def.maxHp}</span>
            </div>
            <p class="modal-lead">${
              next.ambush
                ? "You thought General Graardor was the end?! Lava erupts beneath your feet as <strong>TzTok-Jad</strong> rises from the Fight Cave! Fight immediately with your remaining HP (" +
                  this.player.hp +
                  " HP) and leftover backpack supplies (+" +
                  totalHeal +
                  " HP) to claim the legendary <strong>TzHaar Fire Cape</strong>!"
                : `Stepping into <strong>${def.arena}</strong>! Equipped: <strong>${wep.name}</strong> (Max Hit ${wep.maxHit}). Backpack supplies: <strong>+${totalHeal} HP</strong>.`
            }</p>
          </div>
        </div>
        <ul class="boss-tips-list" style="color:#e8dcc2;background:#17120d;padding:10px 14px 10px 28px;border-radius:4px;border:1px solid #524331;">
          ${def.tips.map((t) => `<li>${t}</li>`).join("")}
        </ul>
        <div class="modal-footer">
          <button type="button" class="gold-cta-btn" id="btn-begin-boss">${
            next.ambush ? "Face TzTok-Jad! ⚔" : `Fight ${def.name} ⚔`
          }</button>
        </div>
      `);

      document.getElementById("btn-begin-boss").addEventListener("click", () => {
        G.Audio.sfx("click");
        this.closeModal();
        this.beginBossBattle(next.def, next.ambush);
      });
    }

    beginBossBattle(bossDef, ambush) {
      this.phase = "boss";
      this.el.client.classList.add("mode-boss");
      this.el.questionDeck.hidden = true;
      this.el.feedbackOverlay.hidden = true;
      this.el.mcPopup.hidden = true;
      this.el.combatDeck.hidden = false;
      this.el.bossHud.hidden = false;
      this.el.bossHud.classList.remove("enraged");
      this.el.telegraph.hidden = true;
      this.el.combatLog.innerHTML = "";
      this.switchTab("combat");

      G.Audio.playMusic("attack");

      this.battle = new G.Combat.Battle(this.player, bossDef, {
        ambush: !!ambush,
        onEvent: (type, data) => this.onBattleEvent(type, data)
      });

      this.renderer.setBossScene(bossDef, this.battle, this.player, this.bestCapeId());
      this.el.locationTag.innerHTML = `<strong>${bossDef.secret ? "EXTRA BOSS 7/7" : `BOSS ${bossDef.order}/6`}</strong> · ${bossDef.arena}`;
      this.el.bossName.textContent = bossDef.name;
      this.el.bossBadge.textContent = bossDef.difficulty;
      this.el.bossTipsList.innerHTML = bossDef.tips.map((t) => `<li>${t}</li>`).join("");

      this.logCombat(
        ambush
          ? `⚠ SURPRISE AMBUSH! TzTok-Jad emerges! Flick Magic [2], Missiles [3] & Melee [1] or get obliterated!`
          : `⚔ Encountered ${bossDef.name}! Auto-attack engaged — watch the wind-up bar!`,
        ambush ? "bad" : "warn"
      );

      this.battle.attack();

      this.updateHud();
      this.renderBackpack();
      this.renderPrayers();
      this.updateCombatControls();
    }

    onBattleEvent(type, d) {
      switch (type) {
        case "log":
          this.logCombat(d.msg, d.cls || "");
          break;
        case "playerAttack":
          G.Audio.sfx(
            d.spec === "ags" ? "agsSpec" : d.spec === "claws" ? "claws" : d.spec === "whip" ? "whip" : d.spec ? "spec" : d.total > 0 ? "slash" : "miss"
          );
          this.renderer.triggerPlayerAttack(d);
          if (d.spec) this.logCombat(`★ Special Attack [${d.weapon.spec.name}] dealt ${d.total} damage!`, "good");
          break;
        case "bossPoisonTick":
          this.renderer.spawnHitsplat("boss", d.dmg, "poison");
          break;
        case "bossHeal":
          G.Audio.sfx("magic");
          this.renderer.triggerBossHeal(d.amount);
          break;
        case "telegraph":
          G.Audio.sfx("telegraph");
          this.showTelegraph(d);
          break;
        case "bossAttack":
          this.el.telegraph.hidden = true;
          G.Audio.sfx(d.prayed && d.dmg === 0 ? "block" : d.attack.fx || "playerHit");
          this.renderer.triggerBossAttack(d);
          if (d.prayed && d.raw > d.dmg) {
            this.logCombat(
              d.dmg === 0
                ? `🛡 Prayer blocked ${d.attack.name} completely!`
                : `🛡 Prayer reduced ${d.attack.name} (${d.dmg} bleed damage).`,
              "good"
            );
          } else if (!d.missed && d.dmg >= 24) {
            this.logCombat(`💥 ${d.attack.name} slammed you for ${d.dmg} HP!`, "bad");
          }
          break;
        case "minion":
          G.Audio.sfx("minion");
          if (d.dmg > 0) {
            this.renderer.spawnHitsplat("hero", d.dmg, "dmg");
            this.logCombat(`${d.minion.name} chips you for ${d.dmg} damage!`, "warn");
          }
          break;
        case "eat":
          G.Audio.sfx(d.combo ? "combo" : "eat");
          this.renderer.spawnHitsplat("hero", d.heal, "heal");
          this.logCombat(
            d.combo ? `⚡ COMBO-EAT ${d.item.name} (+${d.heal} HP with zero extra delay)!` : `Ate ${d.item.name} (+${d.heal} HP).`,
            "good"
          );
          this.renderBackpack();
          break;
        case "drink":
          G.Audio.sfx("drink");
          if (d.heal > 0) this.renderer.spawnHitsplat("hero", d.heal, "heal");
          this.logCombat(
            `Drank ${d.item.name}${d.heal ? " (+" + d.heal + " HP)" : ""}${d.pray ? " (+" + d.pray + " Prayer)" : ""}.`,
            "good"
          );
          this.renderBackpack();
          break;
        case "prayer":
          G.Audio.sfx(d.prayer ? "prayerOn" : "prayerOff");
          this.renderPrayers();
          break;
        case "freeze":
          G.Audio.sfx("freeze");
          break;
        case "disarm":
          G.Audio.sfx("disarm");
          this.updateCombatControls();
          break;
        case "rearm":
          G.Audio.sfx("rearm");
          this.logCombat(`Re-equipped ${d.weapon.name}!`, "good");
          this.updateCombatControls();
          break;
        case "scramble":
          G.Audio.sfx("scramble");
          this.renderBackpack(d.slots);
          break;
        case "unscramble":
          this.renderBackpack();
          break;
        case "enrage":
          G.Audio.sfx("enrage");
          this.el.bossHud.classList.add("enraged");
          this.renderer.spawnBanner(
            this.battle.def.id === "tztok_jad" ? "⚠ YT-HURKOT HEALERS EMERGE!" : "⚠ BOSS ENRAGED!",
            this.battle.def.id === "tztok_jad" ? "Jad is healing & attacking faster — BURST IT DOWN!" : "Attack speed increased + Minions join!",
            "#ff4b3e"
          );
          break;
        case "bossDeath":
          this.handleBossVictory();
          break;
        case "playerDeath":
          this.handlePlayerDeath();
          break;
      }
      this.updateHud();
      this.updateCombatControls();
    }

    showTelegraph(d) {
      const atk = d.attack;
      const st = d.style;
      this.el.telegraph.hidden = false;
      this.el.telegraph.style.borderColor = st.color;
      this.el.teleStyle.style.background = st.color;
      this.el.teleStyle.textContent = st.label;
      this.el.teleTitle.textContent = `${this.battle.def.name} winds up: ${atk.name}!`;

      if (this.battle.def.prayersEnabled && st.prayer) {
        const pr = G.Combat.PRAYERS[st.prayer];
        this.el.teleHint.innerHTML = `${G.Icons.html(pr.icon)} <span>Pray ${pr.short} [${pr.key}]</span>`;
      } else {
        this.el.teleHint.innerHTML = `<span>Watch HP & Eat!</span>`;
      }
    }

    logCombat(text, cls) {
      const div = document.createElement("div");
      div.className = "log-line " + (cls || "");
      div.textContent = text;
      this.el.combatLog.appendChild(div);
      while (this.el.combatLog.children.length > 40) this.el.combatLog.removeChild(this.el.combatLog.firstChild);
      this.el.combatLog.scrollTop = this.el.combatLog.scrollHeight;
    }

    handleBossVictory() {
      const def = this.battle.def;
      G.Audio.sfx("bossDeath");
      this.renderer.triggerBossDeath();
      this.el.telegraph.hidden = true;

      const bonusXp = def.order * 450;
      this.slayerXp += bonusXp;
      this.renderer.spawnXpDrop(bonusXp, "slayer", `+${bonusXp} Boss Kill`);

      let unlockedCape = null;
      if (def.id === "abyssal_sire" && !this.save.capes.obsidian) {
        this.save.capes.obsidian = true;
        unlockedCape = CAPES[0];
      } else if (def.id === "graardor" && !this.save.capes.bandos) {
        this.save.capes.bandos = true;
        unlockedCape = CAPES[1];
      } else if (def.id === "tztok_jad" && !this.save.capes.fire) {
        this.save.capes.fire = true;
        unlockedCape = CAPES[2];
      }
      this.save.bestBoss = Math.max(this.save.bestBoss, def.order);
      this.save.bestScore = Math.max(this.save.bestScore, this.correctCount);
      this.writeSave();

      if (unlockedCape) {
        G.Audio.sfx("levelup");
        this.renderer.spawnBanner(`CAPE UNLOCKED: ${unlockedCape.name}!`, unlockedCape.req, "#ffd24a");
      }

      this.player.spec = Math.min(100, this.player.spec + 25);
      const nextIsAmbush = this.bossQueue.length > 0 && this.bossQueue[0].ambush;
      if (!nextIsAmbush) {
        this.player.hp = this.player.maxHp;
        this.player.prayer = this.player.maxPrayer;
      }

      setTimeout(() => {
        this.battle = null;
        this.promptNextBossInQueue();
      }, 1700);
    }

    handlePlayerDeath() {
      G.Audio.sfx("death");
      this.el.telegraph.hidden = true;
      this.lives--;
      this.save.bestScore = Math.max(this.save.bestScore, this.correctCount);
      this.writeSave();
      this.updateHud();

      const failedBoss = this.currentBossEntry ? this.currentBossEntry.def : G.Combat.BOSSES[0];

      setTimeout(() => {
        this.phase = "death";
        if (this.lives >= 1) {
          this.openModal(`
            <div class="modal-kicker">Oh dear, you are dead! · 1 / 2 Lives Remaining</div>
            <h2 class="modal-title" style="color:#ff6b5e;">Defeated by ${failedBoss.name}!</h2>
            <p class="modal-lead">
              You lost <strong>1 Life Heart (1/2 left)</strong>.<br>
              Your answered questions and equipped weapon are preserved. You respawn at <strong>99 HP / 99 Prayer / 100% Spec</strong>
              ${!G.Combat.Inventory.hasFood(this.player.inventory) ? "(plus 2 emergency Lobsters)" : ""} to re-challenge <strong>${failedBoss.name}</strong>!
            </p>
            <div class="modal-footer">
              <button type="button" class="gold-cta-btn" id="btn-respawn-boss">Respawn & Re-challenge ${failedBoss.name} ⚔</button>
            </div>
          `);
          document.getElementById("btn-respawn-boss").addEventListener("click", () => {
            G.Audio.sfx("click");
            this.player.hp = this.player.maxHp;
            this.player.prayer = this.player.maxPrayer;
            this.player.spec = 100;
            if (!G.Combat.Inventory.hasFood(this.player.inventory)) {
              G.Combat.Inventory.add(this.player.inventory, "lobster");
              G.Combat.Inventory.add(this.player.inventory, "lobster");
            }
            this.closeModal();
            this.beginBossBattle(failedBoss, false);
          });
        } else {
          G.Audio.playMusic("cursed");
          this.openModal(`
            <div class="modal-kicker">0 / 2 Lives Left · Full Run Reset</div>
            <h2 class="modal-title" style="color:#ff6b5e;">Out of Lives — Returning to Question 1!</h2>
            <p class="modal-lead">
              Fallen at <strong>Boss ${failedBoss.order}: ${failedBoss.name}</strong> · Proofreading Score: <strong>${this.correctCount} / ${this.history.length}</strong>.
              ${
                failedBoss.id === "tztok_jad"
                  ? "<br><strong style='color:var(--gold);'>★ You conquered all 6 main bosses and reached the Secret Extra Boss TzTok-Jad! Your Stronghold Champion Cape is saved!</strong>"
                  : ""
              }
              <br>Review your grammar mistakes below before resetting back to Question 1 with freshly shuffled sentences and choices:
            </p>
            ${this.buildStudyScrollHtml(true)}
            <div class="modal-footer">
              <button type="button" class="gold-cta-btn" id="btn-full-reset">Reset to Question 1 & Retry ↻</button>
            </div>
          `);
          document.getElementById("btn-full-reset").addEventListener("click", () => this.startNewRun());
        }
      }, 650);
    }

    /* =====================================================================
     *  MODALS: TITLE (w/ SECRET BOSS 7), GUIDE, VICTORY
     * ===================================================================== */
    openModal(html) {
      this.el.modalContent.innerHTML = html;
      this.el.modalBackdrop.hidden = false;
    }

    closeModal() {
      this.el.modalBackdrop.hidden = true;
    }

    renderTitleModal() {
      this.phase = "title";
      const bossesHtml = G.Combat.BOSSES.map((b) => {
        const isSecret = b.secret && !this.save.seenJad && !this.save.capes.fire;
        const cls = b.order === 5 ? "hard" : b.order === 6 ? "veryhard" : b.order === 7 ? "secret" : "";
        const imgSrc = G.BossSprites ? G.BossSprites.src(b.id, b.sprite) : b.sprite;
        return `
          <div class="ladder-card ${cls}">
            <img src="${imgSrc}" alt="${isSecret ? "Secret Boss" : b.name}" class="${isSecret ? "hidden-sil" : ""}" />
            <strong>${b.order}. ${isSecret ? "???" : b.name}</strong>
            <span>${isSecret ? "Secret Extra Boss" : b.order === 5 ? "HARD" : b.order === 6 ? "VERY HARD" : b.order === 7 ? "NEAR IMPOSSIBLE" : b.maxHp + " HP"}</span>
          </div>`;
      }).join("");

      const capesHtml = CAPES.map((c) => {
        const unlocked = !!this.save.capes[c.id];
        return `
          <div class="cape-slot ${unlocked ? "unlocked" : "locked"}">
            ${G.Icons.html(c.icon)}
            <div>
              <strong>${c.name}</strong>
              <small>${unlocked ? "✓ Unlocked" : c.req}</small>
            </div>
          </div>`;
      }).join("");

      this.openModal(`
        <div class="modal-kicker">Trials of Gielinor · 30-Question Grammar Proofreading Gauntlet</div>
        <h1 class="modal-title">Proofreading Boss Gauntlet (7 Bosses)</h1>
        <p class="modal-lead">
          <strong>Two-Step Proofreading:</strong> First <strong>tap the wrong word</strong> in each sentence, then pick the best fix in the
          <strong>multiple-choice correction popup</strong>! Every accurate fix upgrades your weapon (Wooden Sword → Dragon Claws) and stocks your
          16-slot backpack with food & potions. Strict <strong>2 Lives (♥♥)</strong> — survive 6 escalating bosses (Boss 5 <em>Hard</em>, Boss 6
          <em>Very Hard</em>)… and brace for a <strong>near-impossible surprise extra challenger</strong> at the end!
        </p>
        <div class="ladder-strip">${bossesHtml}</div>
        <div class="cape-rack">${capesHtml}</div>
        <div class="modal-footer">
          <button type="button" class="gold-cta-btn" id="btn-start-gauntlet">Begin Proofreading Trial (Q1 / 30) ⚔</button>
        </div>
      `);

      document.getElementById("btn-start-gauntlet").addEventListener("click", () => this.startNewRun());
    }

    showGuidePopup() {
      if (this.phase === "title") return;
      const prevPhase = this.phase;
      this.openModal(`
        <div class="modal-kicker">Tactical Field Manual</div>
        <h2 class="modal-title">How to Proofread & Survive the 7 Bosses</h2>
        <ul class="boss-tips-list" style="color:#e8dcc2;font-size:13px;line-height:1.55;">
          <li><strong>Step 1 — Tap the Wrong Word:</strong> Every sentence hides 1 grammar error (sometimes 2 words like <em>more bigger</em> — tapping either word works!). You get 2 taps to spot it.</li>
          <li><strong>Step 2 — Correction Popup:</strong> Pick the right replacement (A/B/C/D) to earn authentic food, potions, and higher-tier weapons up to <strong>Dragon Claws</strong>!</li>
          <li><strong>Overhead Prayers ([1] Melee · [2] Magic · [3] Missiles):</strong> Match the colour of the boss wind-up bar before it finishes to block up to 91%–100% of lethal hits!</li>
          <li><strong>Combo-Eat ([C]):</strong> Eats a Shark/Anglerfish + Cooked Karambwan back-to-back (+38 HP instant) with zero extra attack delay!</li>
          <li><strong>Special Attack ([S]):</strong> Unlocks at 13+ correct (Dragon Dagger, Abyssal Whip, Armadyl Godsword, Dragon Claws).</li>
        </ul>
        <div class="modal-footer">
          <button type="button" class="gold-cta-btn" id="btn-close-guide">Resume Trial ▶</button>
        </div>
      `);
      document.getElementById("btn-close-guide").addEventListener("click", () => {
        G.Audio.sfx("click");
        this.closeModal();
        this.phase = prevPhase;
      });
    }

    showVictoryModal() {
      this.phase = "victory";
      this.save.clears++;
      this.save.bestScore = Math.max(this.save.bestScore, this.correctCount);
      this.writeSave();
      G.Audio.sfx("victory");
      G.Audio.playMusic("cursed");

      const capesHtml = CAPES.map(
        (c) => `
        <div class="cape-slot unlocked">
          ${G.Icons.html(c.icon)}
          <div>
            <strong>${c.name}</strong>
            <small>✓ Claimed!</small>
          </div>
        </div>`
      ).join("");

      this.openModal(`
        <div class="modal-kicker">MIRACLE CLEAR · FIRE CAPE CHAMPION!</div>
        <h1 class="modal-title">You Defeated TzTok-Jad & Conquered All 7 Bosses!</h1>
        <p class="modal-lead">
          Proofreading Accuracy: <strong>${this.correctCount} / ${this.deck.length}</strong> · Total Slayer XP: <strong>${this.slayerXp} XP</strong> · Lives Left: <strong>${this.lives} / 2</strong><br>
          You survived the near-impossible Fight Cave ambush and permanently unlocked the legendary <strong>TzHaar Fire Cape</strong>!
        </p>
        <div class="cape-rack">${capesHtml}</div>
        ${this.buildStudyScrollHtml(false)}
        <div class="modal-footer">
          <button type="button" class="gold-cta-btn" id="btn-play-again">Play Again (Fresh Shuffle) ↻</button>
        </div>
      `);
      document.getElementById("btn-play-again").addEventListener("click", () => this.startNewRun());
    }

    buildStudyScrollHtml(prioritiseMissed) {
      const missed = this.history.filter((h) => !h.correct);
      const list = prioritiseMissed && missed.length > 0 ? missed : this.history;
      if (!list.length) return "";
      const heading =
        prioritiseMissed && missed.length > 0
          ? `<div class="study-scroll-heading">📜 Post-Mortem Grammar Study Scroll (${missed.length} Missed)</div>`
          : `<div class="study-scroll-heading">📜 Complete 30-Question Grammar Review</div>`;

      return (
        heading +
        `<div class="study-scroll-list">` +
        list
          .map(
            (h) => `
          <div class="study-item ${h.correct ? "" : "missed"}">
            <div class="st-q">${h.correct ? "✓" : "✗"} Q${h.q.id}. ${h.q.plainSentence}</div>
            <div class="st-ans">Correction: <span style="color:#ff8a7d;text-decoration:line-through;">${h.q.errorText}</span> → ${h.q.correctText}</div>
            <div class="st-exp">${h.q.explanation}</div>
          </div>`
          )
          .join("") +
        `</div>`
      );
    }

    /* =====================================================================
     *  HUD, BACKPACK & PRAYER RENDERING
     * ===================================================================== */
    updateHud() {
      const p = this.player;
      this.el.livesHearts.innerHTML =
        G.Icons.html(this.lives >= 1 ? "heart_full" : "heart_empty") +
        G.Icons.html(this.lives >= 2 ? "heart_full" : "heart_empty");
      this.el.livesText.textContent = `${this.lives}/2`;
      this.el.livesPill.classList.toggle("danger", this.lives === 1);

      if (this.phase === "boss" && this.battle) {
        this.el.progressPill.textContent = this.battle.def.secret ? "EXTRA 7/7" : `Boss ${this.battle.def.order}/6`;
      } else {
        this.el.progressPill.textContent = `Q ${Math.min(this.qIndex + 1, 30)}/30`;
      }
      this.el.xpText.textContent = `${this.slayerXp} XP`;

      this.el.hpVal.textContent = `${p.hp}/${p.maxHp}`;
      this.el.prayVal.textContent = `${p.prayer}/${p.maxPrayer}`;
      this.el.specVal.textContent = `${p.spec}%`;

      this.el.hpFill.style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;
      this.el.hpFill.classList.toggle("overheal", p.hp > p.maxHp);
      this.el.prayFill.style.width = `${Math.min(100, (p.prayer / p.maxPrayer) * 100)}%`;
      this.el.specFill.style.width = `${p.spec}%`;

      const disarmed = !!(this.battle && this.battle.s.disarmed);
      const wep = disarmed ? G.Combat.FISTS : G.Combat.weaponById(p.weaponId);
      this.el.wepCard.classList.toggle("disarmed", disarmed);
      this.el.wepIco.innerHTML = G.Icons.html(wep.id);
      this.el.wepName.textContent = disarmed ? "⚠ DISARMED! Tap to Re-equip" : wep.name;
      this.el.wepSub.textContent = disarmed
        ? "Bare Fists (Max Hit 3) — Tap here or press [R]!"
        : `Max Hit ${wep.maxHit}${wep.spec ? " · Spec " + wep.spec.cost + "%" : ""}`;

      if (this.battle) {
        const b = this.battle.boss;
        this.el.bossHpText.textContent = `${b.hp} / ${b.maxHp} HP`;
        this.el.bossHpFill.style.width = `${(b.hp / b.maxHp) * 100}%`;

        const chips = [];
        if (this.battle.s.frozen > 0) chips.push(`<span class="status-chip freeze">❄ FROZEN ${this.battle.s.frozen.toFixed(1)}s</span>`);
        if (this.battle.s.poison) chips.push(`<span class="status-chip poison">☠ POISONED (-5 HP)</span>`);
        if (this.battle.s.disarmed) chips.push(`<span class="status-chip disarm">⚠ DISARMED! Tap Weapon Card</span>`);
        if (this.battle.s.scramble) chips.push(`<span class="status-chip scramble">✦ BAG SCRAMBLED</span>`);
        this.el.statusRow.innerHTML = chips.join("");
      }
    }

    updateCombatControls() {
      const inBoss = this.phase === "boss" && !!this.battle;
      const p = this.player;
      const w = inBoss ? this.battle.weapon : G.Combat.weaponById(p.weaponId);

      this.el.btnAttack.disabled = !inBoss;
      this.el.btnAttack.classList.toggle("active", !!(inBoss && this.battle.s.auto));
      this.el.btnEat.disabled = !inBoss;
      this.el.btnCombo.disabled = !inBoss;
      this.el.btnPrayPot.disabled = !inBoss;
      this.el.btnSpec.disabled = !inBoss || !w.spec;
      this.el.btnSpec.classList.toggle("queued", !!(inBoss && this.battle.s.specQueued));

      this.el.specBarFill.style.width = `${p.spec}%`;
      this.el.specBarText.textContent = w.spec
        ? inBoss && this.battle.s.specQueued
          ? `★ SPEC READY (${p.spec}%) ★`
          : `SPECIAL · ${w.spec.cost}% (${p.spec}%)`
        : `SPECIAL · ${p.spec}%`;
    }

    renderBackpack(scrambledSlots) {
      const inv = this.player.inventory;
      const count = G.Combat.Inventory.count(inv);
      this.el.bagCount.textContent = `${count}/16`;
      const scr = scrambledSlots || (this.battle && this.battle.s.scramble ? this.battle.s.scramble.slots : []);

      this.el.bagGrid.innerHTML = "";
      inv.forEach((slot, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bag-slot" + (slot ? "" : " empty") + (scr.indexOf(idx) >= 0 ? " scrambled" : "");
        if (slot) {
          const def = G.Combat.ITEMS[slot.id];
          btn.title = `${def.name} (${def.heal ? "+" + def.heal + " HP" : "+" + def.prayer + " Prayer"})`;
          btn.innerHTML =
            G.Icons.html(slot.id, "", { doses: slot.doses }) +
            (slot.doses ? `<span class="slot-dose">(${slot.doses})</span>` : "") +
            `<span class="slot-heal">${def.heal ? "+" + def.heal : "+" + def.prayer + "P"}</span>`;
          btn.addEventListener("click", () => {
            if (this.battle && this.phase === "boss") {
              this.battle.useSlot(idx);
              this.updateHud();
            }
          });
        }
        this.el.bagGrid.appendChild(btn);
      });
    }

    renderPrayers() {
      const enabled = !!(this.battle && this.battle.def.prayersEnabled);
      const active = this.battle ? this.battle.s.prayer : null;

      this.el.quickPrayers.innerHTML = "";
      this.el.prayerList.innerHTML = "";

      Object.values(G.Combat.PRAYERS).forEach((pr) => {
        const isOn = active === pr.id;
        const qb = document.createElement("button");
        qb.type = "button";
        qb.className = "pray-btn icon-only" + (isOn ? " active" : "") + (!enabled ? " locked" : "");
        qb.title = `${pr.name} [${pr.key}]`;
        qb.setAttribute("aria-label", pr.name);
        qb.innerHTML = G.Icons.html(pr.icon);
        qb.addEventListener("click", () => {
          if (this.battle) this.battle.setPrayer(pr.id);
        });
        this.el.quickPrayers.appendChild(qb);

        const card = document.createElement("button");
        card.type = "button";
        card.className = "prayer-card-btn" + (isOn ? " active" : "");
        card.innerHTML = `
          ${G.Icons.html(pr.icon)}
          <div>
            <strong>${pr.name} [Key ${pr.key}]</strong>
            <span>${enabled ? "Activate before wind-up completes to block matching attacks!" : "Unlocks starting at Boss 2 (Elvarg)"}</span>
          </div>`;
        card.addEventListener("click", () => {
          if (this.battle) this.battle.setPrayer(pr.id);
        });
        this.el.prayerList.appendChild(card);
      });
    }

    loop(now) {
      const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
      this.lastFrame = now;

      if (this.phase === "boss" && this.battle && !this.battle.over) {
        this.battle.update(dt);
        const tp = this.battle.telegraphProgress();
        if (tp) {
          this.el.teleFill.style.width = `${tp.p * 100}%`;
          this.el.teleFill.style.background = G.Combat.STYLES[tp.attack.style].color;
        }
        this.updateHud();
      }

      this.renderer.render(dt);
      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    G.App = new ProofreadingGauntlet();
    G.App.init();
  });
})(typeof window !== "undefined" ? window : globalThis);
