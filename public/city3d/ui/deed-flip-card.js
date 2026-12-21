// Hardware-Accelerated CSS 3D Property Deed & House Showcase Flip-Card Overlay
// Uses crisp 2D Canvas architectural previews & wax seals (zero extra WebGL contexts, zero vector markup, zero emojis).

import { formatResidentLabel } from "../../shared3d/compat-3d.js";
import { createHudIconCanvas } from "../../shared3d/ui/hud-icons2d.js";

const HOUSE_SIZE_RANK = { small: 1, medium: 2, large: 3, mansion: 4 };

function formatRemainingTime(ms) {
  const sec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m remaining`;
  return `${Math.max(1, m)}m remaining`;
}

function paint2DArchitecturalPreview(canvas, styleKey = "for_sale", sizeKey = "small") {
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const w = 180;
  const h = 104;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(dpr, dpr);

  // Soft sky & lawn backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (styleKey === "cyber") {
    sky.addColorStop(0, "#192142");
    sky.addColorStop(1, "#303d6e");
  } else {
    sky.addColorStop(0, "#cde7fa");
    sky.addColorStop(1, "#f5ead6");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Manicured turf ground
  ctx.fillStyle = "#5c9658";
  ctx.fillRect(0, 76, w, 28);
  ctx.fillStyle = "#dfd3be";
  ctx.fillRect(74, 76, 32, 28);

  if (styleKey === "for_sale") {
    // Staked lot + A-frame sign
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 66, 124, 18);
    ctx.fillStyle = "#7a4928";
    for (const sx of [28, 152]) {
      ctx.fillRect(sx - 2, 54, 5, 22);
    }
    ctx.fillStyle = "#faf1dc";
    ctx.fillRect(66, 40, 48, 28);
    ctx.fillStyle = "#c94038";
    ctx.fillRect(68, 42, 44, 9);
    ctx.fillStyle = "#243046";
    ctx.font = "700 9px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(sizeKey.toUpperCase(), 90, 61);
  } else if (styleKey === "building") {
    ctx.fillStyle = "#b55239";
    ctx.fillRect(54, 46, 72, 32);
    ctx.strokeStyle = "#c48c46";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 34, 84, 44);
    ctx.strokeStyle = "#e8a82e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(138, 76);
    ctx.lineTo(138, 20);
    ctx.lineTo(88, 20);
    ctx.stroke();
  } else {
    const palettes = {
      cottage: { wall: "#efe2cc", roof: "#c86446", trim: "#6e4427" },
      tonglau: { wall: "#cbe2c8", roof: "#a84e38", trim: "#385249" },
      zen: { wall: "#f4ebd9", roof: "#3d4959", trim: "#73482a" },
      modern: { wall: "#f1f5f9", roof: "#7c5032", trim: "#38bdf8" },
      cyber: { wall: "#232f52", roof: "#2cd8e8", trim: "#f25ca2" },
      manor: { wall: "#ebe0cf", roof: "#8f4534", trim: "#386b48" },
      castle: { wall: "#dce3ed", roof: "#345494", trim: "#eab308" }
    };
    const p = palettes[styleKey] || palettes.cottage;
    ctx.fillStyle = p.wall;
    ctx.fillRect(46, 38, 88, 40);
    ctx.fillStyle = p.roof;
    ctx.beginPath();
    ctx.moveTo(38, 40);
    ctx.lineTo(90, 16);
    ctx.lineTo(142, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.trim;
    ctx.fillRect(81, 54, 18, 24);
    ctx.fillStyle = "#ffd984";
    ctx.fillRect(56, 48, 15, 14);
    ctx.fillRect(109, 48, 15, 14);
  }

  ctx.restore();
}

export class PropertyDeedFlipCard {
  constructor(parentEl, handlers = {}) {
    this.handlers = handlers;
    this.backdrop = document.createElement("div");
    this.backdrop.className = "ch3d-deed-backdrop hidden";
    this.backdrop.addEventListener("click", (e) => {
      if (e.target === this.backdrop) this.close();
    });

    this.sceneWrap = document.createElement("div");
    this.sceneWrap.className = "ch3d-deed-scene";

    this.cardEl = document.createElement("div");
    this.cardEl.className = "ch3d-deed-card";

    this.frontEl = document.createElement("div");
    this.frontEl.className = "ch3d-deed-face ch3d-deed-front";
    this.backEl = document.createElement("div");
    this.backEl.className = "ch3d-deed-face ch3d-deed-back";

    this.cardEl.append(this.frontEl, this.backEl);
    this.sceneWrap.appendChild(this.cardEl);
    this.backdrop.appendChild(this.sceneWrap);
    if (parentEl) parentEl.appendChild(this.backdrop);

    this.currentPlot = null;
    this.flipped = false;
  }

  setFlipped(nextFlipped) {
    this.flipped = Boolean(nextFlipped);
    this.cardEl.classList.toggle("is-flipped", this.flipped);
    if (typeof this.handlers.onFlipSound === "function") this.handlers.onFlipSound();
  }

  close() {
    this.backdrop.classList.add("hidden");
    this.currentPlot = null;
    this.flipped = false;
    this.cardEl.classList.remove("is-flipped");
  }

  open(plot, cityState, userPoints = 0) {
    if (!plot) return;
    this.currentPlot = plot;
    this.flipped = false;
    this.cardEl.classList.remove("is-flipped");
    this.frontEl.innerHTML = "";
    this.backEl.innerHTML = "";

    const isMine = Boolean(plot.owner?.isSelf);
    const blueprints = cityState?.blueprints || [];

    if (!plot.claimed) {
      this._renderForSaleFaces(plot, cityState, userPoints);
    } else {
      this._renderOwnedFaces(plot, blueprints, userPoints, isMine);
    }

    this.backdrop.classList.remove("hidden");
  }

  _buildCloseHeader(kickerText, titleText) {
    const row = document.createElement("div");
    row.className = "ch3d-deed-header";
    const left = document.createElement("div");
    const kicker = document.createElement("div");
    kicker.className = "ch3d-deed-kicker";
    kicker.textContent = kickerText;
    const title = document.createElement("h3");
    title.className = "ch3d-deed-title";
    title.textContent = titleText;
    left.append(kicker, title);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ch3d-deed-close";
    closeBtn.textContent = "CLOSE";
    closeBtn.addEventListener("click", () => this.close());
    row.append(left, closeBtn);
    return row;
  }

  _renderForSaleFaces(plot, cityState, userPoints) {
    const canAfford = userPoints >= plot.price;
    const myCount = cityState?.myPlotCount ?? 0;
    const maxPlots = cityState?.maxPlotsPerStudent ?? 2;
    const atCap = myCount >= maxPlots;

    // FRONT: Official Municipal Land Deed Preview
    this.frontEl.appendChild(this._buildCloseHeader(`LOT #${plot.number} \u00B7 AVAILABLE DEED`, plot.address));

    const heroRow = document.createElement("div");
    heroRow.className = "ch3d-deed-hero";
    const prevCanvas = document.createElement("canvas");
    prevCanvas.className = "ch3d-deed-preview-canvas";
    paint2DArchitecturalPreview(prevCanvas, "for_sale", plot.size);

    const specs = document.createElement("div");
    specs.className = "ch3d-deed-specs";
    specs.innerHTML = `
      <div class="ch3d-spec-line"><span>District</span><strong>${plot.district}</strong></div>
      <div class="ch3d-spec-line"><span>Lot Tier</span><strong>${plot.size.toUpperCase()} (${plot.dims})</strong></div>
      <div class="ch3d-spec-line"><span>Deed Price</span><strong>${plot.price.toLocaleString()} Coins</strong></div>
      <div class="ch3d-spec-line"><span>Your Balance</span><strong>${userPoints.toLocaleString()} Coins</strong></div>
    `;
    heroRow.append(prevCanvas, specs);
    this.frontEl.appendChild(heroRow);

    const actions = document.createElement("div");
    actions.className = "ch3d-deed-actions";

    const flipBtn = document.createElement("button");
    flipBtn.type = "button";
    flipBtn.className = "ch3d-btn ch3d-btn-secondary";
    flipBtn.textContent = "FLIP DEED TERMS";
    flipBtn.addEventListener("click", () => this.setFlipped(true));

    const buyBtn = document.createElement("button");
    buyBtn.type = "button";
    buyBtn.className = "ch3d-btn ch3d-btn-gold";
    buyBtn.disabled = !canAfford || atCap;
    buyBtn.appendChild(createHudIconCanvas("coin", 16, "#1c2434", "#1c2434"));
    const buyLbl = document.createElement("span");
    buyLbl.textContent = atCap
      ? `MAX ${maxPlots} PLOTS OWNED`
      : canAfford
        ? `PURCHASE PLOT (${plot.price.toLocaleString()} COINS)`
        : `NEED ${(plot.price - userPoints).toLocaleString()} MORE COINS`;
    buyBtn.appendChild(buyLbl);
    buyBtn.addEventListener("click", () => {
      if (typeof this.handlers.onBuyPlot === "function") {
        this.handlers.onBuyPlot(plot.id);
      }
    });

    actions.append(flipBtn, buyBtn);
    this.frontEl.appendChild(actions);

    // BACK: Zoning Perks, Compatible House Tiers & Official Purchase Seal
    this.backEl.appendChild(this._buildCloseHeader("ZONING & ARCHITECTURAL COVENANT", `${plot.address} (${plot.dims})`));

    const rank = HOUSE_SIZE_RANK[plot.size] || 1;
    const fitList = (cityState?.blueprints || [])
      .filter((bp) => (HOUSE_SIZE_RANK[bp.size] || 1) <= rank)
      .map((bp) => bp.name)
      .join(" \u00B7 ");

    const terms = document.createElement("div");
    terms.className = "ch3d-deed-terms";
    terms.innerHTML = `
      <p><strong>Permitted Blueprints:</strong> ${fitList || "Starter Cottages & Townhouses"}</p>
      <p><strong>Plot Quota:</strong> You currently hold <strong>${myCount} / ${maxPlots}</strong> Main Street deeds.</p>
      <p><strong>Interior Estate Link:</strong> Connects directly to your 3D Walk-Around Home & Skyline Greenhouse botanical collection.</p>
    `;
    this.backEl.appendChild(terms);

    const backActions = document.createElement("div");
    backActions.className = "ch3d-deed-actions";
    const backFlip = document.createElement("button");
    backFlip.type = "button";
    backFlip.className = "ch3d-btn ch3d-btn-secondary";
    backFlip.textContent = "BACK TO FRONT";
    backFlip.addEventListener("click", () => this.setFlipped(false));

    const sealBtn = document.createElement("button");
    sealBtn.type = "button";
    sealBtn.className = "ch3d-btn ch3d-btn-gold";
    sealBtn.disabled = !canAfford || atCap;
    sealBtn.textContent = atCap ? "PLOT LIMIT REACHED" : `SIGN & BUY (${plot.price.toLocaleString()} COINS)`;
    sealBtn.addEventListener("click", () => {
      if (typeof this.handlers.onBuyPlot === "function") {
        this.handlers.onBuyPlot(plot.id);
      }
    });

    backActions.append(backFlip, sealBtn);
    this.backEl.appendChild(backActions);
  }

  _renderOwnedFaces(plot, blueprints, userPoints, isMine) {
    const ownerLabel = formatResidentLabel(plot.owner);
    const house = plot.house;
    const styleKey = !house ? "for_sale" : house.status === "building" ? "building" : house.style;

    this.frontEl.appendChild(
      this._buildCloseHeader(
        isMine ? `YOUR DEED \u00B7 LOT #${plot.number}` : `RESIDENT ESTATE \u00B7 LOT #${plot.number}`,
        plot.address
      )
    );

    const heroRow = document.createElement("div");
    heroRow.className = "ch3d-deed-hero";
    const prevCanvas = document.createElement("canvas");
    prevCanvas.className = "ch3d-deed-preview-canvas";
    paint2DArchitecturalPreview(prevCanvas, styleKey, plot.size);

    const statusLabel = !house
      ? "Owned Empty Lot (Ready to Build)"
      : house.status === "building"
        ? `Under Construction (${formatRemainingTime(house.remainingMs)})`
        : `${house.name} (${house.slots} Room Slots)`;

    const specs = document.createElement("div");
    specs.className = "ch3d-deed-specs";
    specs.innerHTML = `
      <div class="ch3d-spec-line"><span>Owner</span><strong>${ownerLabel}</strong></div>
      <div class="ch3d-spec-line"><span>Lot Size</span><strong>${plot.size.toUpperCase()} (${plot.dims})</strong></div>
      <div class="ch3d-spec-line"><span>Structure</span><strong>${statusLabel}</strong></div>
    `;
    heroRow.append(prevCanvas, specs);
    this.frontEl.appendChild(heroRow);

    const actions = document.createElement("div");
    actions.className = "ch3d-deed-actions";

    if (isMine) {
      const enterBtn = document.createElement("button");
      enterBtn.type = "button";
      enterBtn.className = "ch3d-btn ch3d-btn-gold";
      enterBtn.appendChild(createHudIconCanvas("home", 16, "#1c2434", "#1c2434"));
      const lbl = document.createElement("span");
      lbl.textContent = "ENTER MY 3D HOUSE";
      enterBtn.appendChild(lbl);
      enterBtn.addEventListener("click", () => {
        this.close();
        if (typeof this.handlers.onEnterOwnHouse === "function") this.handlers.onEnterOwnHouse(plot);
      });
      actions.appendChild(enterBtn);

      if (!house || house.status === "complete") {
        const buildFlipBtn = document.createElement("button");
        buildFlipBtn.type = "button";
        buildFlipBtn.className = "ch3d-btn ch3d-btn-secondary";
        buildFlipBtn.textContent = house ? "REBUILD EXTERIOR STYLE" : "CHOOSE HOUSE BLUEPRINT";
        buildFlipBtn.addEventListener("click", () => this.setFlipped(true));
        actions.appendChild(buildFlipBtn);
      }
    } else {
      const visitBtn = document.createElement("button");
      visitBtn.type = "button";
      visitBtn.className = "ch3d-btn ch3d-btn-gold";
      visitBtn.appendChild(createHudIconCanvas("home", 16, "#1c2434", "#1c2434"));
      const lbl = document.createElement("span");
      lbl.textContent = "VISIT 3D HOUSE";
      visitBtn.appendChild(lbl);
      visitBtn.addEventListener("click", () => {
        this.close();
        if (typeof this.handlers.onVisitHouse === "function") this.handlers.onVisitHouse(plot);
      });
      actions.appendChild(visitBtn);

      const profBtn = document.createElement("button");
      profBtn.type = "button";
      profBtn.className = "ch3d-btn ch3d-btn-secondary";
      profBtn.textContent = "VIEW PROFILE";
      profBtn.addEventListener("click", () => {
        this.close();
        if (typeof this.handlers.onOpenProfile === "function") {
          this.handlers.onOpenProfile(plot.owner.class, plot.owner.class_number);
        }
      });
      actions.appendChild(profBtn);
    }
    this.frontEl.appendChild(actions);

    // BACK FACE (for owner): Interactive 7-Blueprint Selector with 2D Canvas Previews
    this.backEl.appendChild(this._buildCloseHeader("ARCHITECTURAL BLUEPRINT CATALOG", `${plot.address} (${plot.size.toUpperCase()} LOT)`));

    const bpGrid = document.createElement("div");
    bpGrid.className = "ch3d-blueprint-list";
    const plotRank = HOUSE_SIZE_RANK[plot.size] || 1;
    const eligible = blueprints.filter((bp) => (HOUSE_SIZE_RANK[bp.size] || 1) <= plotRank);

    for (const bp of eligible) {
      const row = document.createElement("div");
      row.className = "ch3d-bp-item";
      const thumb = document.createElement("canvas");
      paint2DArchitecturalPreview(thumb, bp.style, bp.size);
      thumb.style.width = "84px";
      thumb.style.height = "48px";

      const meta = document.createElement("div");
      meta.className = "ch3d-bp-meta";
      meta.innerHTML = `<strong>${bp.name}</strong><span>${bp.size.toUpperCase()} \u00B7 ${bp.price.toLocaleString()} Coins</span>`;

      const buildBtn = document.createElement("button");
      buildBtn.type = "button";
      buildBtn.className = "ch3d-btn ch3d-btn-gold ch3d-btn-compact";
      const isCurrent = house?.blueprintId === bp.id;
      buildBtn.disabled = isCurrent || userPoints < bp.price || house?.status === "building";
      buildBtn.textContent = isCurrent ? "ACTIVE" : userPoints >= bp.price ? "BUILD" : "COINS LOW";
      buildBtn.addEventListener("click", () => {
        if (typeof this.handlers.onBuildHouse === "function") {
          this.handlers.onBuildHouse(plot.id, bp.id);
        }
      });

      row.append(thumb, meta, buildBtn);
      bpGrid.appendChild(row);
    }
    this.backEl.appendChild(bpGrid);

    const backFoot = document.createElement("div");
    backFoot.className = "ch3d-deed-actions";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "ch3d-btn ch3d-btn-secondary";
    backBtn.textContent = "BACK TO DEED";
    backBtn.addEventListener("click", () => this.setFlipped(false));
    backFoot.appendChild(backBtn);
    this.backEl.appendChild(backFoot);
  }

  dispose() {
    if (this.backdrop.parentNode) this.backdrop.parentNode.removeChild(this.backdrop);
  }
}
