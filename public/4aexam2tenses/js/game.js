// Hoenn League Championship Controller
// Features: 6 Random Squads (+10% Shiny/Weather Trio), Party Swapping, Explanation-First Flow, Punishing HP & Fainting

class HoennLeagueEngine {
  constructor() {
    this.gfx = new GBAPixelEngine();
    this.questions = [];
    this.qIdx = 0;

    this.squadName = "";
    this.party = [];
    this.activeIdx = 0;
    this.enemy = null;
    this.chamber = null;

    this.streak = 0;
    this.maxStreak = 0;
    this.firstTryHits = 0;
    this.expPercent = 18;
    this.eliminated = new Set();
    this.locked = false;
    this.forcedSwitch = false;
    this.pendingCallback = null;

    this.save = this.loadSave();
    this.bindEvents();
    this.rollSquad();
    this.refreshDexCounters();
  }

  loadSave() {
    try {
      const raw = localStorage.getItem("emerald_hoenn_league_v2");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { seen: {}, shinies: {}, wins: 0, bestStreak: 0 };
  }

  persistSave() {
    try {
      localStorage.setItem("emerald_hoenn_league_v2", JSON.stringify(this.save));
    } catch (e) {}
    this.refreshDexCounters();
  }

  registerSpecies(spKey, isShiny = false) {
    this.save.seen[spKey] = (this.save.seen[spKey] || 0) + 1;
    if (isShiny) this.save.shinies[spKey] = true;
    this.persistSave();
  }

  refreshDexCounters() {
    const total = Object.keys(SPECIES_DB).length;
    const seen = Object.keys(this.save.seen).length;
    document.getElementById("hud-dex").textContent = `${seen}/${total}`;
  }

  // Randomly assigns 1 of 6 balanced Hoenn squads + 10% rare Shiny Ace or Weather Trio guest slot
  rollSquad() {
    const base = PLAYER_SQUADS[Math.floor(Math.random() * PLAYER_SQUADS.length)];
    this.squadName = base.name;

    this.party = base.members.map((m) => {
      const maxHp = 142 + Math.floor((m.level - 50) * 2);
      return {
        species: m.species,
        level: m.level,
        moves: [...m.moves],
        isShiny: false,
        hp: maxHp,
        maxHp
      };
    });

    // 10% Special Rare Roll: Shiny Ace OR Weather Trio Legend (Rayquaza / Kyogre / Groudon)
    const rareRoll = Math.random();
    if (rareRoll < 0.05) {
      const legend = WEATHER_TRIO_GUESTS[Math.floor(Math.random() * WEATHER_TRIO_GUESTS.length)];
      const maxHp = 168;
      this.party[2] = {
        species: legend.species,
        level: legend.level,
        moves: [...legend.moves],
        isShiny: Math.random() < 0.25,
        hp: maxHp,
        maxHp
      };
      this.squadName += " + LEGEND!";
    } else if (rareRoll < 0.12) {
      const shinySlot = Math.floor(Math.random() * 3);
      this.party[shinySlot].isShiny = true;
      this.squadName += " ★ SHINY ACE!";
    }

    this.renderStartSquadCards();
  }

  renderStartSquadCards() {
    document.getElementById("squad-title-lbl").textContent = `SQUAD: ${this.squadName}`;
    const row = document.getElementById("squad-cards-row");
    row.innerHTML = "";

    this.party.forEach((mon) => {
      const sp = SPECIES_DB[mon.species];
      const card = document.createElement("div");
      card.className = `squad-poke-card ${mon.isShiny ? "shiny" : ""}`;

      const spr = this.gfx.getSpeciesCanvas(mon.species, false, mon.isShiny);
      const c = document.createElement("canvas");
      c.width = spr.width;
      c.height = spr.height;
      c.getContext("2d").drawImage(spr, 0, 0);

      card.appendChild(c);
      card.insertAdjacentHTML(
        "beforeend",
        `<div class="sp-card-name">${sp.name}${mon.isShiny ? " ★" : ""}</div>
         <div class="sp-card-moves">${mon.moves.join(" · ")}</div>`
      );
      row.appendChild(card);
    });
  }

  beginLeagueRun() {
    gbaAudio.init();
    gbaAudio.playBlip();

    const randomize = document.getElementById("chk-randomize").checked;
    this.questions = [...QUESTION_BANK];
    if (randomize) {
      for (let i = this.questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.questions[i], this.questions[j]] = [this.questions[j], this.questions[i]];
      }
    }

    this.party.forEach((m) => this.registerSpecies(m.species, m.isShiny));

    this.qIdx = 0;
    this.activeIdx = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.firstTryHits = 0;
    this.expPercent = 18;

    document.getElementById("start-modal").classList.add("hidden");
    document.getElementById("endgame-modal").classList.add("hidden");

    this.startEncounter(0, true);
  }

  startEncounter(index, showBanner = false) {
    this.qIdx = index;
    this.eliminated.clear();
    this.locked = false;

    const totalQ = this.questions.length;
    const perChamber = Math.ceil(totalQ / LEAGUE_CHAMBERS.length);
    const chIdx = Math.min(LEAGUE_CHAMBERS.length - 1, Math.floor(index / perChamber));
    const slot = index % perChamber;

    const prevChamber = this.chamber;
    this.chamber = LEAGUE_CHAMBERS[chIdx];

    // Intermission Heal (+45 HP to surviving party members) when entering a new Elite Four / Champion chamber!
    if (prevChamber && prevChamber !== this.chamber) {
      this.party.forEach((m) => {
        if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + 45);
      });
    }

    // Switch to Champion Wallace music in Chamber 5
    const desiredTrack = chIdx === LEAGUE_CHAMBERS.length - 1 ? "champion" : "elite4";
    if (!gbaAudio.bgmTimer || gbaAudio.track !== desiredTrack) {
      gbaAudio.startBGM(desiredTrack);
    }

    const template = this.chamber.team[slot % this.chamber.team.length];
    const enemyShiny = Math.random() < 0.08;
    const enemyMaxHp = 110 + template.level;
    this.enemy = {
      species: template.species,
      level: template.level,
      gender: template.gender || "♂",
      title: template.title || null,
      isShiny: enemyShiny,
      hp: enemyMaxHp,
      maxHp: enemyMaxHp
    };

    const alreadySeen = !!this.save.seen[this.enemy.species];
    this.registerSpecies(this.enemy.species, this.enemy.isShiny);

    const activeMon = this.party[this.activeIdx];
    this.gfx.setArenaTheme(this.chamber.arenaTheme);
    this.gfx.setCombatants(activeMon, this.enemy);

    const enemySp = SPECIES_DB[this.enemy.species];
    gbaAudio.playCry(enemySp.pitch, this.enemy.isShiny);

    if (showBanner || prevChamber !== this.chamber) {
      this.showBossIntro(this.chamber);
    }

    document.getElementById("chamber-tag").textContent =
      `CHAMBER ${this.chamber.chamberNum}/5: ${this.chamber.bossName}`;
    document.getElementById("q-counter-tag").textContent = `Q ${index + 1}/${totalQ}`;
    document.getElementById("enemy-caught-ball").style.visibility = alreadySeen ? "visible" : "hidden";

    this.updateHUD();
    this.renderQuestionAndFightMenu();
  }

  showBossIntro(chamber) {
    const banner = document.getElementById("boss-intro-banner");
    const portrait = document.getElementById("boss-portrait-canvas");
    this.gfx.drawBossPortrait(portrait, chamber.bossName, chamber.bossColor);

    document.getElementById("boss-role-lbl").textContent = chamber.role;
    document.getElementById("boss-name-lbl").textContent = chamber.bossName;
    document.getElementById("boss-quote-lbl").textContent = `"${chamber.quote}"`;
    banner.classList.remove("hidden");

    setTimeout(() => banner.classList.add("hidden"), 2000);
  }

  updateHUD() {
    const activeMon = this.party[this.activeIdx];
    const playerSp = SPECIES_DB[activeMon.species];
    const enemySp = SPECIES_DB[this.enemy.species];

    // Enemy Status Box
    document.getElementById("enemy-name").textContent =
      (this.enemy.title || enemySp.name) + (this.enemy.isShiny ? " ★" : "");
    const eGen = document.getElementById("enemy-gender");
    eGen.textContent = this.enemy.gender;
    eGen.className = `mon-gender ${this.enemy.gender === "♀" ? "female" : "male"}`;
    document.getElementById("enemy-lvl").textContent = `Lv${this.enemy.level}`;
    this.setBarVisual("enemy-hp-bar", this.enemy.hp, this.enemy.maxHp);

    // Player Status Box
    document.getElementById("player-name").textContent =
      playerSp.name + (activeMon.isShiny ? " ★" : "");
    document.getElementById("player-lvl").textContent = `Lv${activeMon.level}`;
    this.setBarVisual("player-hp-bar", activeMon.hp, activeMon.maxHp);

    const curStr = String(Math.max(0, activeMon.hp)).padStart(3, " ");
    document.getElementById("player-hp-nums").textContent = `${curStr}/ ${activeMon.maxHp}`;
    document.getElementById("player-exp-bar").style.width = `${this.expPercent}%`;

    // Low-HP Red Zone Alarm
    const hpRatio = activeMon.hp / activeMon.maxHp;
    gbaAudio.setLowHpAlarm(activeMon.hp > 0 && hpRatio <= 0.25);

    // Party Poké Ball Icons
    const ballsRow = document.getElementById("player-party-balls");
    ballsRow.innerHTML = this.party
      .map((m) => `<span class="p-ball ${m.hp <= 0 ? "fainted" : "alive"}"></span>`)
      .join("");

    const aliveCount = this.party.filter((m) => m.hp > 0).length;
    document.getElementById("party-alive-count").textContent = `${aliveCount}/${this.party.length}`;
    document.getElementById("hud-streak").textContent = `×${this.streak}`;
  }

  setBarVisual(elId, current, max) {
    const el = document.getElementById(elId);
    const pct = Math.max(0, Math.min(100, (current / max) * 100));
    el.style.width = `${pct}%`;
    el.className = "hp-bar-inner";
    if (pct > 50) el.classList.add("green");
    else if (pct > 22) el.classList.add("yellow");
    else el.classList.add("red");
  }

  renderQuestionAndFightMenu() {
    const q = this.questions[this.qIdx];
    const activeMon = this.party[this.activeIdx];
    const activeSp = SPECIES_DB[activeMon.species];
    const enemySp = SPECIES_DB[this.enemy.species];

    document.getElementById("q-topic-label").textContent =
      `Q${this.qIdx + 1} · ${q.topic.toUpperCase()}`;

    document.getElementById("dialogue-text").innerHTML =
      q.prompt.replace(/______/g, `<span class="q-blank">______</span>`);

    // Switch Fight grid to 1-column stack when options are full sentences (Q23-Q25)
    const longest = Math.max(...Object.values(q.options).map((s) => s.length));
    const grid = document.getElementById("fight-grid");
    grid.classList.toggle("single-col", longest > 32);

    let hasSuper = false;
    ["A", "B", "C", "D"].forEach((letter, idx) => {
      const btn = grid.querySelector(`[data-opt="${letter}"]`);
      const wordEl = document.getElementById(`opt-word-${letter}`);
      const subEl = document.getElementById(`opt-sub-${letter}`);

      const isElim = this.eliminated.has(letter);
      btn.disabled = isElim;
      btn.classList.toggle("eliminated", isElim);

      wordEl.textContent = q.options[letter];

      const mvName = activeMon.moves[idx];
      const mvInfo = MOVES_DB[mvName] || { type: "normal", vfx: "impact" };
      const eff = getTypeEffectiveness(mvInfo.type, enemySp.types);
      if (eff >= 2) hasSuper = true;

      subEl.className = `opt-move-sub ${eff >= 2 ? "super-eff" : ""}`;
      subEl.textContent = `${mvName.toUpperCase()} · ${mvInfo.type.toUpperCase()}${eff >= 2 ? " (2×!)" : ""}`;
    });

    document.getElementById("q-eff-hint").textContent = hasSuper
      ? `${activeSp.name}: 2× SUPER READY!`
      : `TAP PARTY TO SWAP`;
  }

  onSelectOption(letter) {
    if (this.locked || this.eliminated.has(letter)) return;
    this.locked = true;

    const q = this.questions[this.qIdx];
    const isRight = letter === q.answer;
    const idx = ["A", "B", "C", "D"].indexOf(letter);
    const activeMon = this.party[this.activeIdx];
    const mvName = activeMon.moves[idx];
    const mvInfo = MOVES_DB[mvName] || { type: "normal", vfx: "impact" };
    const enemySp = SPECIES_DB[this.enemy.species];
    const eff = getTypeEffectiveness(mvInfo.type, enemySp.types);

    if (isRight) {
      gbaAudio.playAnswerRight();
      if (this.eliminated.size === 0) this.firstTryHits++;
      this.streak++;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      if (this.streak > this.save.bestStreak) {
        this.save.bestStreak = this.streak;
        this.persistSave();
      }
      this.updateHUD();

      // 1. SHOW EXPLANATION FIRST (Before Battle Animation!)
      this.openExplanationModal({
        isRight: true,
        chosenLetter: letter,
        chosenText: q.options[letter],
        correctLetter: q.answer,
        correctText: q.options[q.answer],
        explanation: q.explanation,
        moveName: mvName,
        onProceed: () => this.runPlayerAttackAnimation(mvName, mvInfo, eff)
      });
    } else {
      gbaAudio.playAnswerWrong();
      this.eliminated.add(letter);
      this.streak = 0;
      this.updateHUD();

      // 1. SHOW EXPLANATION FIRST (Before Enemy Counterattack Animation!)
      this.openExplanationModal({
        isRight: false,
        chosenLetter: letter,
        chosenText: q.options[letter],
        correctLetter: q.answer,
        correctText: q.options[q.answer],
        explanation: q.explanation,
        moveName: mvName,
        onProceed: () => this.runEnemyCounterAnimation()
      });
    }
  }

  openExplanationModal({
    isRight,
    chosenLetter,
    chosenText,
    correctLetter,
    correctText,
    explanation,
    moveName,
    onProceed
  }) {
    const modal = document.getElementById("explanation-modal");
    const banner = document.getElementById("exp-banner");
    const icon = document.getElementById("exp-badge-icon");
    const head = document.getElementById("exp-headline");
    const sub = document.getElementById("exp-subline");
    const wrongRow = document.getElementById("exp-wrong-row");
    const userAns = document.getElementById("exp-user-ans");
    const rightAns = document.getElementById("exp-right-ans");
    const ruleText = document.getElementById("exp-rule-text");
    const btn = document.getElementById("btn-continue-battle");

    banner.className = `exp-banner ${isRight ? "correct" : "wrong"}`;
    icon.textContent = isRight ? "✓" : "!";
    head.textContent = isRight
      ? `${moveName.toUpperCase()} LOCKED ON!`
      : `ATTACK MISSED! ENEMY COUNTERING!`;
    sub.textContent = isRight
      ? "Review the grammar rule, then unleash your attack!"
      : "Study the rule below before taking enemy damage!";

    if (isRight) {
      wrongRow.classList.add("hidden");
    } else {
      wrongRow.classList.remove("hidden");
      userAns.textContent = `${chosenLetter}: ${chosenText}`;
    }

    rightAns.textContent = `${correctLetter}: ${correctText}`;
    ruleText.textContent = explanation;

    btn.className = `gba-big-btn ${isRight ? "gold-btn" : "danger-btn"}`;
    btn.textContent = isRight
      ? `▶ UNLEASH ${moveName.toUpperCase()}!`
      : `▶ BRACE FOR ENEMY ATTACK!`;

    this.pendingCallback = onProceed;
    modal.classList.remove("hidden");
  }

  confirmExplanation() {
    const modal = document.getElementById("explanation-modal");
    if (modal.classList.contains("hidden")) return;
    gbaAudio.playBlip();
    modal.classList.add("hidden");

    const fn = this.pendingCallback;
    this.pendingCallback = null;
    if (fn) fn();
  }

  // 2A. Player Attack Animation -> Enemy Faints -> Next Question
  runPlayerAttackAnimation(mvName, mvInfo, eff) {
    const activeMon = this.party[this.activeIdx];
    const activeSp = SPECIES_DB[activeMon.species];
    const enemySp = SPECIES_DB[this.enemy.species];

    const effMsg = eff >= 2 ? " It's super effective!" : "";
    document.getElementById("dialogue-text").innerHTML =
      `${activeSp.name} used ${mvName.toUpperCase()}!${effMsg}`;

    gbaAudio.playMoveSFX(mvInfo.vfx, eff);

    this.gfx.playMoveAnimation(
      mvInfo.vfx,
      true,
      () => {
        const stage = document.getElementById("arena-stage");
        stage.classList.add("arena-shake");
        setTimeout(() => stage.classList.remove("arena-shake"), 380);
        this.enemy.hp = 0;
        this.expPercent = Math.min(100, this.expPercent + 22);
        if (this.expPercent >= 100) {
          this.expPercent = 15;
          activeMon.level++;
        }
        this.updateHUD();
      },
      () => {
        document.getElementById("dialogue-text").innerHTML =
          `Foe ${enemySp.name} fainted!`;
        gbaAudio.playFaint();
        this.gfx.animateFaint(true, () => {
          setTimeout(() => {
            if (this.qIdx + 1 < this.questions.length) {
              this.startEncounter(this.qIdx + 1, false);
            } else {
              this.triggerVictoryHallOfFame();
            }
          }, 420);
        });
      }
    );
  }

  // 2B. Enemy Counterattack Animation -> Player Takes Damage -> Possible Faint / Wipeout
  runEnemyCounterAnimation() {
    const activeMon = this.party[this.activeIdx];
    const playerSp = SPECIES_DB[activeMon.species];
    const enemySp = SPECIES_DB[this.enemy.species];
    const enemyMv = enemySp.enemyMove || "Crunch";
    const mvInfo = MOVES_DB[enemyMv] || { type: "dark", vfx: "bite" };
    const eff = getTypeEffectiveness(mvInfo.type, playerSp.types);

    // Damage calculation: ~55 base, 75 if Super Effective, 40 if resisted (3 hits KO a Pokémon)
    const dmg = eff >= 2 ? 75 : eff < 1 ? 40 : 55;

    document.getElementById("dialogue-text").innerHTML =
      `${playerSp.name}'s attack missed! Foe ${enemySp.name} used ${enemyMv.toUpperCase()}!`;

    gbaAudio.playMoveSFX(mvInfo.vfx, eff);

    this.gfx.playMoveAnimation(
      mvInfo.vfx,
      false,
      () => {
        const stage = document.getElementById("arena-stage");
        stage.classList.add("arena-shake");
        setTimeout(() => stage.classList.remove("arena-shake"), 380);

        activeMon.hp = Math.max(0, activeMon.hp - dmg);
        this.updateHUD();
      },
      () => {
        if (activeMon.hp <= 0) {
          // Active Pokémon Died!
          document.getElementById("dialogue-text").innerHTML =
            `${playerSp.name} fainted!`;
          gbaAudio.playFaint();

          this.gfx.animateFaint(false, () => {
            const survivors = this.party.filter((m) => m.hp > 0);
            if (survivors.length === 0) {
              this.triggerPartyWipeout();
            } else {
              // Force player to send out a surviving Pokémon to retry the question!
              this.forcedSwitch = true;
              this.openPartyScreen(true);
            }
          });
        } else {
          // Survived! Retry same question
          this.locked = false;
          this.renderQuestionAndFightMenu();
        }
      }
    );
  }

  openPartyScreen(isForced = false) {
    if (this.locked && !isForced) return;
    gbaAudio.playBlip();

    document.getElementById("btn-close-party").classList.toggle("hidden", isForced);
    document.getElementById("party-modal-title").textContent = isForced
      ? "POKÉMON FAINTED! CHOOSE NEXT:"
      : "HOENN SQUAD (TAP TO SEND OUT)";

    const container = document.getElementById("party-slots-container");
    container.innerHTML = "";
    const enemySp = SPECIES_DB[this.enemy.species];

    this.party.forEach((mon, idx) => {
      const sp = SPECIES_DB[mon.species];
      const isDead = mon.hp <= 0;
      const isActive = idx === this.activeIdx && !isDead;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `party-slot-btn ${isActive ? "active" : ""} ${isDead ? "dead" : ""}`;
      btn.disabled = isDead;

      const spr = this.gfx.getSpeciesCanvas(mon.species, false, mon.isShiny);
      const c = document.createElement("canvas");
      c.width = spr.width;
      c.height = spr.height;
      c.getContext("2d").drawImage(spr, 0, 0);

      const movesSummary = mon.moves
        .map((m) => {
          const eff = getTypeEffectiveness(MOVES_DB[m].type, enemySp.types);
          return `${m}${eff >= 2 ? " (2×!)" : ""}`;
        })
        .join(" · ");

      const left = document.createElement("div");
      left.className = "party-slot-left";
      left.appendChild(c);
      left.insertAdjacentHTML(
        "beforeend",
        `<div>
          <div style="font-family:var(--font-pixel-header);font-size:11px;">
            ${sp.name}${mon.isShiny ? " ★" : ""} Lv${mon.level}
          </div>
          <div style="font-family:var(--font-readable);font-size:14px;font-weight:800;color:#1b6644;margin:2px 0;">
            HP: ${mon.hp} / ${mon.maxHp}
          </div>
          <div style="font-family:var(--font-readable);font-size:12px;font-weight:700;color:#435950;">
            ${movesSummary}
          </div>
        </div>`
      );

      const tag = document.createElement("span");
      tag.className = `px-badge ${isDead ? "btn-close" : isActive ? "badge-emerald" : "badge-blue"}`;
      tag.textContent = isDead ? "FAINTED" : isActive ? "ACTIVE" : "SEND OUT";

      btn.appendChild(left);
      btn.appendChild(tag);

      btn.addEventListener("click", () => {
        if (isDead) return;
        this.activeIdx = idx;
        this.gfx.setCombatants(this.party[idx], this.enemy);
        gbaAudio.playCry(sp.pitch, mon.isShiny);
        this.updateHUD();

        this.forcedSwitch = false;
        this.locked = false;
        document.getElementById("party-modal").classList.add("hidden");
        this.renderQuestionAndFightMenu();
      });

      container.appendChild(btn);
    });

    document.getElementById("party-modal").classList.remove("hidden");
  }

  openDexScreen() {
    gbaAudio.playBlip();
    const keys = Object.keys(SPECIES_DB);
    const seenCount = Object.keys(this.save.seen).length;
    const shinyCount = Object.keys(this.save.shinies).length;

    document.getElementById("dex-summary-strip").innerHTML = `
      <span>SEEN: ${seenCount}/${keys.length}</span>
      <span>SHINIES: ${shinyCount} ★</span>
      <span>CHAMPIONSHIPS: ${this.save.wins} 🏆</span>
      <span>BEST STREAK: ×${this.save.bestStreak}</span>
    `;

    const grid = document.getElementById("dex-cards-grid");
    grid.innerHTML = "";

    keys.forEach((k) => {
      const sp = SPECIES_DB[k];
      const count = this.save.seen[k] || 0;
      const isShiny = !!this.save.shinies[k];

      const card = document.createElement("div");
      card.className = `dex-item ${count > 0 ? "seen" : ""} ${isShiny ? "shiny" : ""}`;

      const spr = this.gfx.getSpeciesCanvas(k, false, isShiny);
      const c = document.createElement("canvas");
      c.width = spr.width;
      c.height = spr.height;
      c.getContext("2d").drawImage(spr, 0, 0);

      card.appendChild(c);
      card.insertAdjacentHTML(
        "beforeend",
        `<div class="dex-item-lbl">${count > 0 ? sp.name : "???"}${isShiny ? " ★" : ""}</div>`
      );
      grid.appendChild(card);
    });

    document.getElementById("dex-modal").classList.remove("hidden");
  }

  triggerVictoryHallOfFame() {
    this.save.wins++;
    this.persistSave();
    gbaAudio.playVictoryFanfare();

    const pct = Math.round((this.firstTryHits / this.questions.length) * 100);
    document.getElementById("endgame-ribbon").textContent = "🏆 HOENN HALL OF FAME 🏆";
    document.getElementById("endgame-title").textContent = "HOENN LEAGUE CHAMPION!";
    document.getElementById("endgame-desc").innerHTML =
      `You defeated all <strong>4 Elite Four Masters</strong> &amp; <strong>Champion Wallace</strong>!<br/>` +
      `First-Try Accuracy: <strong>${this.firstTryHits}/${this.questions.length} (${pct}%)</strong> · ` +
      `Best Streak: <strong>×${this.maxStreak}</strong>`;

    this.populateEndgameSquad();
    document.getElementById("endgame-modal").classList.remove("hidden");
  }

  triggerPartyWipeout() {
    gbaAudio.stopBGM();
    gbaAudio.setLowHpAlarm(false);
    gbaAudio.playAnswerWrong();

    document.getElementById("endgame-ribbon").textContent = "✖ ALL POKÉMON FAINTED ✖";
    document.getElementById("endgame-title").textContent = "OUT OF USABLE POKÉMON!";
    document.getElementById("endgame-desc").innerHTML =
      `Your squad fell at <strong>Question ${this.qIdx + 1}/${this.questions.length}</strong> ` +
      `against <strong>${this.chamber.bossName}</strong>.<br/>` +
      `Tip: Tap <strong>PARTY</strong> to switch into <strong>2× Super Effective</strong> moves!`;

    this.populateEndgameSquad();
    document.getElementById("endgame-modal").classList.remove("hidden");
  }

  populateEndgameSquad() {
    const row = document.getElementById("endgame-squad-row");
    row.innerHTML = "";
    this.party.forEach((mon) => {
      const sp = SPECIES_DB[mon.species];
      const card = document.createElement("div");
      card.className = `squad-poke-card ${mon.isShiny ? "shiny" : ""}`;
      const spr = this.gfx.getSpeciesCanvas(mon.species, false, mon.isShiny);
      const c = document.createElement("canvas");
      c.width = spr.width;
      c.height = spr.height;
      c.getContext("2d").drawImage(spr, 0, 0);
      card.appendChild(c);
      card.insertAdjacentHTML(
        "beforeend",
        `<div class="sp-card-name">${sp.name}${mon.isShiny ? " ★" : ""}</div>
         <div class="sp-card-moves">Lv${mon.level} · HP ${mon.hp}/${mon.maxHp}</div>`
      );
      row.appendChild(card);
    });
  }

  bindEvents() {
    document.getElementById("btn-reroll").addEventListener("click", () => {
      gbaAudio.playBlip();
      this.rollSquad();
    });

    document.getElementById("btn-begin-league").addEventListener("click", () => {
      this.beginLeagueRun();
    });

    document.getElementById("btn-restart-run").addEventListener("click", () => {
      gbaAudio.playBlip();
      this.rollSquad();
      document.getElementById("endgame-modal").classList.add("hidden");
      document.getElementById("start-modal").classList.remove("hidden");
    });

    document.querySelectorAll(".fight-opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.onSelectOption(btn.dataset.opt));
    });

    document.getElementById("btn-continue-battle").addEventListener("click", () => {
      this.confirmExplanation();
    });

    document.getElementById("btn-party").addEventListener("click", () => {
      this.openPartyScreen(false);
    });

    document.getElementById("btn-close-party").addEventListener("click", () => {
      if (!this.forcedSwitch) {
        document.getElementById("party-modal").classList.add("hidden");
      }
    });

    document.getElementById("btn-dex").addEventListener("click", () => {
      this.openDexScreen();
    });

    document.getElementById("btn-close-dex").addEventListener("click", () => {
      document.getElementById("dex-modal").classList.add("hidden");
    });

    document.getElementById("btn-sound").addEventListener("click", (e) => {
      const muted = gbaAudio.toggleMute();
      e.currentTarget.textContent = muted ? "🔇" : "🔊";
    });

    document.getElementById("btn-fullscreen").addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    window.addEventListener("keydown", (e) => {
      if (!document.getElementById("explanation-modal").classList.contains("hidden")) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.confirmExplanation();
        }
        return;
      }
      const map = { a: "A", b: "B", c: "C", d: "D", "1": "A", "2": "B", "3": "C", "4": "D" };
      const opt = map[e.key.toLowerCase()];
      if (opt && document.getElementById("start-modal").classList.contains("hidden")) {
        this.onSelectOption(opt);
      }
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.hoennLeague = new HoennLeagueEngine();
});