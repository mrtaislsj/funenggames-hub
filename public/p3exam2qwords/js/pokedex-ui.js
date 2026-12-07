// 60-Entry Illustrated Pokédex Modal with Live Gen V Animated Preview, Biome/Rarity Filters & Shiny Toggle
class PokedexUI {
  constructor(spriteEngine, audioEngine, getDexSave) {
    this.spriteEngine = spriteEngine;
    this.audio = audioEngine;
    this.getDexSave = getDexSave;

    this.selectedCode = "011"; // Pikachu default highlight
    this.activeFilter = "all";
    this.viewingShiny = false;

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById("btn-open-dex").addEventListener("click", () => this.open());
    document.getElementById("btn-close-dex").addEventListener("click", () => this.close());

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeFilter = btn.dataset.filter;
        this.renderGrid();
      });
    });

    document.getElementById("btn-detail-cry").addEventListener("click", () => {
      const entry = POKEMON_ROSTER.find((p) => p.code === this.selectedCode);
      const save = this.getDexSave();
      if (entry && save[entry.code]) {
        this.audio.playCreatureCry(entry);
      }
    });

    document.getElementById("btn-detail-shiny").addEventListener("click", () => {
      const save = this.getDexSave();
      const rec = save[this.selectedCode];
      if (rec && rec.shinyCaught) {
        this.viewingShiny = !this.viewingShiny;
        this._updateShinyToggleBtn(rec);
        this.spriteEngine.ensureSheetLoaded(this.selectedCode, this.viewingShiny);
        if (this.viewingShiny) this.audio.playShinySparkle();
      }
    });
  }

  open() {
    const save = this.getDexSave();
    const caughtCount = Object.keys(save).length;
    const shinyCount = Object.values(save).filter((r) => r.shinyCaught).length;
    const total = POKEMON_ROSTER.length;

    document.getElementById("dex-modal-count").textContent = caughtCount;
    document.getElementById("dex-modal-total").textContent = total;
    document.getElementById("dex-modal-shiny").textContent = shinyCount;
    document.getElementById("dex-progress-fill").style.width = `${Math.round((caughtCount / total) * 100)}%`;

    this.renderGrid();
    this.selectEntry(this.selectedCode);
    document.getElementById("pokedex-modal").classList.remove("hidden");
  }

  close() {
    document.getElementById("pokedex-modal").classList.add("hidden");
  }

  isOpen() {
    return !document.getElementById("pokedex-modal").classList.contains("hidden");
  }

  renderGrid() {
    const grid = document.getElementById("dex-grid");
    grid.innerHTML = "";
    const save = this.getDexSave();

    const filtered = POKEMON_ROSTER.filter((entry) => {
      const rec = save[entry.code];
      const caught = Boolean(rec);
      const f = this.activeFilter;
      if (f === "caught") return caught;
      if (f === "shiny") return Boolean(rec && rec.shinyCaught);
      if (f === "rare") return entry.tier === 4;
      if (f === "legendary") return entry.tier >= 5;
      if (BIOME_CONFIG[f]) return entry.biome === f;
      return true;
    });

    filtered.forEach((entry) => {
      const rec = save[entry.code];
      const caught = Boolean(rec);
      const hasShiny = Boolean(rec && rec.shinyCaught);

      const slot = document.createElement("div");
      slot.className = `dex-slot ${caught ? "caught" : ""} t${entry.tier} ${entry.code === this.selectedCode ? "selected" : ""}`;

      if (hasShiny) {
        const pip = document.createElement("span");
        pip.className = "slot-shiny-pip";
        pip.textContent = "✨";
        pip.title = "Shiny Photographed!";
        slot.appendChild(pip);
      }

      const c = document.createElement("canvas");
      c.width = 72;
      c.height = 72;
      this._drawStaticThumb(c, entry, caught, hasShiny);

      const no = document.createElement("span");
      no.className = "slot-no";
      no.textContent = `#${entry.code}`;

      const name = document.createElement("span");
      name.className = "slot-name";
      name.textContent = caught ? entry.name : "???";

      slot.append(c, no, name);
      slot.addEventListener("click", () => {
        this.selectedCode = entry.code;
        document.querySelectorAll(".dex-slot").forEach((s) => s.classList.remove("selected"));
        slot.classList.add("selected");
        this.selectEntry(entry.code);
        if (caught) this.audio.playCreatureCry(entry);
      });

      grid.appendChild(slot);
    });
  }

  selectEntry(code) {
    const entry = POKEMON_ROSTER.find((p) => p.code === code) || POKEMON_ROSTER[0];
    this.selectedCode = entry.code;
    const save = this.getDexSave();
    const rec = save[entry.code];
    const caught = Boolean(rec);
    const tierInfo = RARITY_TIERS[entry.tier];
    const biomeCfg = BIOME_CONFIG[entry.biome];

    this.viewingShiny = Boolean(rec && rec.shinyCaught && this.viewingShiny);
    if (caught) {
      this.spriteEngine.ensureSheetLoaded(entry.code, false);
      if (rec.shinyCaught) this.spriteEngine.ensureSheetLoaded(entry.code, true);
    }

    document.getElementById("detail-no").textContent = `#${entry.code}`;
    const rBadge = document.getElementById("detail-rarity");
    rBadge.textContent = tierInfo.name;
    rBadge.className = `rarity-badge tier-${entry.tier}`;

    document.getElementById("detail-name").textContent = caught ? entry.name.toUpperCase() : "UNDISCOVERED";
    document.getElementById("detail-title").textContent = caught
      ? `${entry.title} • ${biomeCfg.shortName}`
      : `Habitat Clue: ${biomeCfg.name}`;

    // Render Type Pills
    const typesWrap = document.getElementById("detail-types");
    typesWrap.innerHTML = "";
    if (caught && entry.types) {
      entry.types.forEach((t) => {
        const pill = document.createElement("span");
        pill.className = "type-pill";
        pill.textContent = t;
        pill.style.background = TYPE_COLORS[t] || "#94a3b8";
        typesWrap.appendChild(pill);
      });
    }

    document.getElementById("detail-count").textContent = caught ? rec.count : 0;
    document.getElementById("detail-best").textContent = caught ? rec.bestScore.toLocaleString() : 0;
    document.getElementById("detail-grade").textContent = caught ? rec.bestGrade : "-";

    document.getElementById("detail-notes").textContent = caught
      ? entry.notes
      : "Keep exploring habitats and answering Question Words prompts to lure this wild entry into your lens!";

    document.getElementById("btn-detail-cry").classList.toggle("hidden", !caught);
    this._updateShinyToggleBtn(rec);
  }

  _updateShinyToggleBtn(rec) {
    const btn = document.getElementById("btn-detail-shiny");
    const hasShiny = Boolean(rec && rec.shinyCaught);
    btn.classList.toggle("hidden", !hasShiny);
    btn.textContent = this.viewingShiny ? "✨ VIEW NORMAL" : "✨ VIEW SHINY";
  }

  _drawStaticThumb(canvas, entry, caught, showShiny) {
    const draw = () => {
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const sprite = this.spriteEngine.getStaticSprite(entry.code, caught, showShiny);
      if (!sprite) return false;
      const sw = sprite.naturalWidth || sprite.width;
      const sh = sprite.naturalHeight || sprite.height;
      if (!sw || !sh) return false;

      const scale = Math.min((canvas.width * 0.82) / sw, (canvas.height * 0.82) / sh);
      const dw = Math.round(sw * scale);
      const dh = Math.round(sh * scale);
      ctx.drawImage(sprite, Math.round((canvas.width - dw) / 2), Math.round((canvas.height - dh) / 2), dw, dh);
      return true;
    };

    if (!draw()) {
      let tries = 0;
      const retry = setInterval(() => {
        tries++;
        if (draw() || tries > 25) clearInterval(retry);
      }, 120);
    }
  }

  // Called every frame while Pokédex modal is open to animate the selected Pokémon!
  renderDetailFrame(timeSec) {
    if (!this.isOpen()) return;
    const canvas = document.getElementById("detail-canvas");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const entry = POKEMON_ROSTER.find((p) => p.code === this.selectedCode);
    if (!entry) return;
    const save = this.getDexSave();
    const rec = save[entry.code];
    const caught = Boolean(rec);

    if (!caught) {
      const sil = this.spriteEngine.getStaticSprite(entry.code, false, false);
      if (!sil) return;
      const scale = Math.min((canvas.width * 0.78) / sil.width, (canvas.height * 0.78) / sil.height);
      const dw = Math.round(sil.width * scale);
      const dh = Math.round(sil.height * scale);
      ctx.drawImage(sil, Math.round((canvas.width - dw) / 2), Math.round((canvas.height - dh) / 2), dw, dh);
      return;
    }

    const frame = this.spriteEngine.getAnimatedFrame(entry.code, this.viewingShiny, timeSec);
    if (!frame || !frame.image) return;
    const scale = Math.min((canvas.width * 0.84) / frame.sw, (canvas.height * 0.84) / frame.sh);
    const dw = Math.round(frame.sw * scale);
    const dh = Math.round(frame.sh * scale);
    const bob = Math.sin(timeSec * 3.5) * 2;
    ctx.drawImage(
      frame.image,
      frame.sx, frame.sy, frame.sw, frame.sh,
      Math.round((canvas.width - dw) / 2), Math.round((canvas.height - dh) / 2 + bob), dw, dh
    );
  }
}
