// Backend State Machines for Batch B — 13 Extended Kahoot-Style, Social Deduction & Strategy Modes
// Modes 38-50: Backward-compatible mode_payload extensions over standard D1 Live Room endpoints.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export const BATCH_B_MODES = Object.freeze({
  neon_turf: {
    id: "neon_turf",
    name: "Neon Turf",
    category: "team",
    batch: "B",
    pipeline: "PIXEL_HD2D",
    icon: "turf",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 4,
    supportsTeamCount: true,
    teamNames: ["Crimson Grid", "Cyan Grid", "Gold Grid", "Emerald Grid"],
    teamColors: ["#d9264e", "#3c84f5", "#f7c631", "#1fb879"],
    palette: ["#3c84f5", "#d9264e", "#0d0b1c"],
    tagline: "Spend earned Energy Cells to claim city-grid hexes and surround rival clusters!"
  },
  signal_breach: {
    id: "signal_breach",
    name: "Signal Breach",
    category: "coop",
    batch: "B",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "signal",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#20a4c9", "#d9385a", "#0a0e1a"],
    tagline: "Call out geometric cipher glyphs to teammates to hold the Firewall Shield against glitch breach!"
  },
  skyline_stack: {
    id: "skyline_stack",
    name: "Skyline Stack",
    category: "team",
    batch: "B",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "crane",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 2,
    teamNames: ["Apex Tower", "Zenith Tower"],
    teamColors: ["#e84a5f", "#2b7de0"],
    palette: ["#c98a32", "#2b7de0", "#141829"],
    tagline: "Tap to drop swaying crane floors cleanly onto your team's glass-and-steel skyscraper!"
  },
  high_stakes_vault: {
    id: "high_stakes_vault",
    name: "High-Stakes Vault",
    category: "solo",
    batch: "B",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    icon: "wager",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#e8b44c", "#c94a38", "#1e1526"],
    tagline: "Wager Safe 1x, Bold 2x, or All-In 3x confidence to climb the cut-paper pyramid vault!"
  },
  meteor_rush: {
    id: "meteor_rush",
    name: "Meteor Rush",
    category: "solo",
    batch: "B",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "meteor",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#14c2e8", "#f02e7e", "#0b091e"],
    tagline: "Fuel starships with answers and tap crystal gems during 5s reflex bursts!"
  },
  pixel_mosaic: {
    id: "pixel_mosaic",
    name: "Pixel Mosaic",
    category: "coop",
    batch: "B",
    pipeline: "PIXEL_HD2D",
    icon: "mosaic",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f7c631", "#3c84f5", "#0d0b1c"],
    tagline: "Zero-stress warm-up: every answer pops mystery tiles to unveil hidden pixel art!"
  },
  double_agent: {
    id: "double_agent",
    name: "Double Agent",
    category: "extended",
    batch: "B",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "agent",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#d9385a", "#20a4c9", "#0a0e1a"],
    tagline: "Expose secret Reactor Moles during 15s emergency spotlight votes before core sabotage!"
  },
  hivemind_outlier: {
    id: "hivemind_outlier",
    name: "Hivemind vs. Outlier",
    category: "extended",
    batch: "B",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "hivemind",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#14c2e8", "#fad02c", "#0b091e"],
    tagline: "Toggle Conform (+100 top pick) or Outlier (+300 under 10% pick) on live holo-polls!"
  },
  bluff_bounty: {
    id: "bluff_bounty",
    name: "Bluff & Bounty",
    category: "extended",
    batch: "B",
    pipeline: "PAPERCRAFT_SHADOWTHEATER",
    icon: "bluff",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#c94a38", "#e8b44c", "#1e1526"],
    tagline: "Craft decoy parchment dossiers and wager coins on wax-seal truth reveals!"
  },
  hot_potato: {
    id: "hot_potato",
    name: "Hot Potato Circuit",
    category: "extended",
    batch: "B",
    pipeline: "NEON_HYPER_ARCADE",
    icon: "potato",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#f02e7e", "#fad02c", "#0b091e"],
    tagline: "Answer fast to pass the glowing digital fuse across the neon circuit board!"
  },
  blind_auction: {
    id: "blind_auction",
    name: "Blind Auction House",
    category: "extended",
    batch: "B",
    pipeline: "BRUSHED_TACTILE_DIORAMA",
    icon: "auction",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#c98a32", "#e84a5f", "#141829"],
    tagline: "Bid +10, +50, or All-In blind on mystery velvet auction crates under the gavel!"
  },
  crowd_stock: {
    id: "crowd_stock",
    name: "Crowd Stock Exchange",
    category: "extended",
    batch: "B",
    pipeline: "CINEMATIC_NOIR_VOLUMETRIC",
    icon: "stock",
    defaultTeams: 0,
    minTeams: 0,
    maxTeams: 0,
    palette: ["#20a4c9", "#9de0be", "#0a0e1a"],
    tagline: "Buy, Sell, or Hold Alpha/Beta/Gamma/Delta tickers surging off live squad accuracy!"
  },
  kitchen_relay: {
    id: "kitchen_relay",
    name: "Kitchen Relay",
    category: "team",
    batch: "B",
    pipeline: "PIXEL_HD2D",
    icon: "kitchen",
    defaultTeams: 2,
    minTeams: 2,
    maxTeams: 4,
    supportsTeamCount: true,
    teamNames: ["Red Diner", "Blue Diner", "Gold Diner", "Green Diner"],
    teamColors: ["#d9264e", "#3c84f5", "#f7c631", "#1fb879"],
    palette: ["#f7c631", "#d9264e", "#0d0b1c"],
    tagline: "Unlock your pantry and tap your squad's oversized ingredient step in exact recipe order!"
  }
});

export function isBatchBMode(modeId) {
  return Object.prototype.hasOwnProperty.call(BATCH_B_MODES, modeId);
}

const KITCHEN_RECIPE = ["BUN", "PATTY", "CHEESE", "TOMATO"];
const CIPHER_GLYPHS = ["DELTA", "RING", "DIAMOND", "CROSS", "HEX", "STAR"];

export function initBatchBModeState(modeId, base) {
  switch (modeId) {
    case "neon_turf":
      return {
        ...base,
        cells_by_player: {},
        turf_grid: Array.from({ length: 16 }, (_, i) => (i === 0 ? "A" : i === 15 ? "B" : ""))
      };
    case "signal_breach":
      return {
        ...base,
        firewall_hp: 80,
        cipher_target: ["DELTA", "DIAMOND", "HEX"],
        cipher_progress: 0,
        callers: []
      };
    case "skyline_stack":
      return { ...base, floors_a: 1, floors_b: 1, drop_ready: {}, wind_active: false };
    case "high_stakes_vault":
      return { ...base, floor_by_player: {}, wager_by_player: {} };
    case "meteor_rush":
      return { ...base, fuel_by_player: {}, reflex_ready: {} };
    case "pixel_mosaic":
      return { ...base, tiles_popped: 0, total_tiles: 64, mosaic_revealed: 0 };
    case "double_agent":
      return { ...base, reactor_stability: 75, moles: [], votes: {}, vote_open: false, ejected: [] };
    case "hivemind_outlier":
      return { ...base, stance_by_player: {}, choice_counts: [0, 0, 0, 0] };
    case "bluff_bounty":
      return { ...base, decoys: [], bets_by_player: {}, bounty_pool: 100 };
    case "hot_potato":
      return { ...base, fuse_holder: "", fuse_charge: 20, passes: 0, singed: [] };
    case "blind_auction":
      return { ...base, crate_tier: 1, bids_by_player: {}, top_bid: 0, top_bidder: "", crate_prize: "2X SCORE BUFF" };
    case "crowd_stock":
      return {
        ...base,
        stocks: { alpha: 100, beta: 100, gamma: 100, delta: 100 },
        portfolio_by_player: {},
        headline: "MARKET OPEN: ALPHA & DELTA SURGING ON HIGH ACCURACY"
      };
    case "kitchen_relay":
      return {
        ...base,
        recipe: KITCHEN_RECIPE,
        step_by_team: { A: 0, B: 0, C: 0, D: 0 },
        dishes_by_team: { A: 0, B: 0, C: 0, D: 0 },
        pantry_unlocked: {}
      };
    default:
      return base;
  }
}

export function prepareBatchBModeRound(modeState, ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const itemIndex = Number(ctx.itemIndex) || 0;

  if (modeId === "signal_breach") {
    modeState.cipher_target = [
      CIPHER_GLYPHS[itemIndex % CIPHER_GLYPHS.length],
      CIPHER_GLYPHS[(itemIndex + 2) % CIPHER_GLYPHS.length],
      CIPHER_GLYPHS[(itemIndex + 4) % CIPHER_GLYPHS.length]
    ];
    modeState.cipher_progress = 0;
  } else if (modeId === "double_agent") {
    modeState.vote_open = itemIndex > 0 && itemIndex % 2 === 1;
    modeState.votes = {};
  } else if (modeId === "hivemind_outlier") {
    modeState.choice_counts = [0, 0, 0, 0];
  } else if (modeId === "blind_auction") {
    const prizes = ["2X SCORE BUFF", "AEGIS SHIELD", "SWAP WITH #1", "+250 BONUS COINS"];
    modeState.crate_tier = (itemIndex % 3) + 1;
    modeState.crate_prize = prizes[itemIndex % prizes.length];
    modeState.bids_by_player = {};
    modeState.top_bid = 0;
    modeState.top_bidder = "";
  }
  pushModeEvent(modeState, "batch_b_round_ready", { round_index: itemIndex }, nowMs);
  return modeState;
}

export function applyBatchBModeAnswer(modeState, ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const loginKey = String(ctx.loginId || "").toLowerCase();
  const displayName = String(ctx.displayName || ctx.loginId || "Player");
  const teamId = ["A", "B", "C", "D"].includes(ctx.teamId) ? ctx.teamId : "A";
  const isCorrect = Boolean(ctx.isCorrect);
  const streak = Number(ctx.nextStreak) || 0;
  const sel = clamp(Number(ctx.selectedIndex) || 0, 0, 3);
  const mp = ctx.modePayload && typeof ctx.modePayload === "object" ? ctx.modePayload : {};

  let bonusPoints = 0;

  switch (modeId) {
    case "neon_turf": {
      modeState.cells_by_player = modeState.cells_by_player || {};
      if (isCorrect) {
        modeState.cells_by_player[loginKey] = (Number(modeState.cells_by_player[loginKey]) || 0) + 1;
        if (Number.isInteger(Number(mp.hex_index))) {
          claimTurfHex(modeState, teamId, clamp(Number(mp.hex_index), 0, 15), nowMs, pushModeEvent);
        } else {
          pushModeEvent(modeState, "turf_cell_earned", { team: teamId, player: displayName }, nowMs);
        }
      }
      break;
    }

    case "signal_breach": {
      modeState.firewall_hp = clamp((Number(modeState.firewall_hp) || 80) + (isCorrect ? 7 : -9), 0, 100);
      pushModeEvent(modeState, isCorrect ? "firewall_boost" : "virus_glitch", { firewall_hp: modeState.firewall_hp }, nowMs);
      if (modeState.firewall_hp <= 0 && !modeState.climax_winner) {
        modeState.climax_winner = "coop_loss";
        modeState.climax_reason = "Glitch Virus breached the Firewall Shield!";
      }
      break;
    }

    case "skyline_stack": {
      modeState.drop_ready = modeState.drop_ready || {};
      if (isCorrect) {
        modeState.drop_ready[loginKey] = true;
        if (streak >= 3) modeState.wind_active = true;
        pushModeEvent(modeState, "crane_floor_ready", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "high_stakes_vault": {
      modeState.floor_by_player = modeState.floor_by_player || {};
      modeState.wager_by_player = modeState.wager_by_player || {};
      const wager = [1, 2, 3].includes(Number(mp.wager))
        ? Number(mp.wager)
        : Number(modeState.wager_by_player[loginKey]) || 1;
      modeState.wager_by_player[loginKey] = wager;
      const curFloor = Number(modeState.floor_by_player[loginKey]) || 1;
      if (isCorrect) {
        modeState.floor_by_player[loginKey] = clamp(curFloor + wager, 1, 15);
        bonusPoints += (wager - 1) * 65;
        pushModeEvent(modeState, "vault_climb", { player: displayName, floor: modeState.floor_by_player[loginKey], wager }, nowMs);
      } else {
        modeState.floor_by_player[loginKey] = clamp(curFloor - (wager > 1 ? wager - 1 : 0), 1, 15);
        pushModeEvent(modeState, "seal_crumble", { player: displayName, wager }, nowMs);
      }
      break;
    }

    case "meteor_rush": {
      modeState.fuel_by_player = modeState.fuel_by_player || {};
      modeState.reflex_ready = modeState.reflex_ready || {};
      if (isCorrect) {
        modeState.fuel_by_player[loginKey] = (Number(modeState.fuel_by_player[loginKey]) || 0) + 20;
        if (streak > 0 && streak % 3 === 0) {
          modeState.reflex_ready[loginKey] = true;
        }
        pushModeEvent(modeState, "starship_fuel", { player: displayName, fuel: modeState.fuel_by_player[loginKey] }, nowMs);
      }
      break;
    }

    case "pixel_mosaic": {
      const add = isCorrect ? 4 : 1;
      modeState.tiles_popped = clamp((Number(modeState.tiles_popped) || 0) + add, 0, modeState.total_tiles || 64);
      modeState.mosaic_revealed = Number((modeState.tiles_popped / (modeState.total_tiles || 64)).toFixed(2));
      pushModeEvent(modeState, "mosaic_tile_pop", { mosaic_revealed: modeState.mosaic_revealed }, nowMs);
      if (modeState.tiles_popped >= (modeState.total_tiles || 64) && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "100% of the Mystery Pixel Mosaic Canvas unveiled!";
      }
      break;
    }

    case "double_agent": {
      if (!Array.isArray(modeState.moles)) modeState.moles = [];
      if (modeState.moles.length === 0 && loginKey.endsWith("2")) {
        modeState.moles.push(loginKey);
      }
      const isMole = modeState.moles.includes(loginKey);
      if (isCorrect) {
        modeState.reactor_stability = clamp((Number(modeState.reactor_stability) || 75) + 5, 0, 100);
      } else {
        modeState.reactor_stability = clamp((Number(modeState.reactor_stability) || 75) - (isMole ? 9 : 4), 0, 100);
        if (isMole) bonusPoints += 45;
      }
      pushModeEvent(modeState, "reactor_flux", { stability: modeState.reactor_stability }, nowMs);
      break;
    }

    case "hivemind_outlier": {
      modeState.stance_by_player = modeState.stance_by_player || {};
      if (mp.stance === "conform" || mp.stance === "outlier") {
        modeState.stance_by_player[loginKey] = mp.stance;
      }
      modeState.choice_counts = modeState.choice_counts || [0, 0, 0, 0];
      modeState.choice_counts[sel] = (Number(modeState.choice_counts[sel]) || 0) + 1;
      pushModeEvent(modeState, "poll_morph", { choice_counts: modeState.choice_counts }, nowMs);
      break;
    }

    case "bluff_bounty": {
      if (isCorrect) {
        bonusPoints += 40;
        pushModeEvent(modeState, "wax_seal_truth", { player: displayName }, nowMs);
      } else {
        modeState.bounty_pool = (Number(modeState.bounty_pool) || 100) + 25;
        pushModeEvent(modeState, "bluff_steal", { bounty_pool: modeState.bounty_pool }, nowMs);
      }
      break;
    }

    case "hot_potato": {
      if (isCorrect) {
        modeState.passes = (Number(modeState.passes) || 0) + 1;
        modeState.fuse_holder = String(mp.pass_target || "NEXT CIRCUIT NODE");
        modeState.fuse_charge = clamp((Number(modeState.fuse_charge) || 20) + 12, 0, 100);
        bonusPoints += 30;
        pushModeEvent(modeState, "potato_passed", { from: displayName, to: modeState.fuse_holder }, nowMs);
      } else {
        modeState.fuse_holder = displayName;
      }
      break;
    }

    case "blind_auction": {
      if (isCorrect) bonusPoints += 35;
      if (Number(mp.bid) > 0) {
        placeBlindBid(modeState, loginKey, displayName, Number(mp.bid), nowMs, pushModeEvent);
      }
      break;
    }

    case "crowd_stock": {
      const keys = ["alpha", "beta", "gamma", "delta"];
      const ticker = keys.includes(String(mp.ticker || "").toLowerCase())
        ? String(mp.ticker).toLowerCase()
        : keys[sel % 4];
      const delta = isCorrect ? 9 : -7;
      modeState.stocks = modeState.stocks || { alpha: 100, beta: 100, gamma: 100, delta: 100 };
      modeState.stocks[ticker] = clamp((Number(modeState.stocks[ticker]) || 100) + delta, 25, 260);
      modeState.headline = `${ticker.toUpperCase()} ${delta > 0 ? "SURGES" : "DIPS"} TO $${modeState.stocks[ticker]}`;
      pushModeEvent(modeState, "stock_tick", { ticker, price: modeState.stocks[ticker] }, nowMs);
      break;
    }

    case "kitchen_relay": {
      modeState.pantry_unlocked = modeState.pantry_unlocked || {};
      if (isCorrect) {
        modeState.pantry_unlocked[loginKey] = true;
        pushModeEvent(modeState, "pantry_unlocked", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    default:
      break;
  }

  return {
    bonusPoints,
    modeFeedback: { mode_id: modeId, bonus_points: bonusPoints }
  };
}

function claimTurfHex(modeState, teamId, hexIdx, nowMs, pushModeEvent) {
  const grid = Array.isArray(modeState.turf_grid) ? modeState.turf_grid : new Array(16).fill("");
  grid[hexIdx] = teamId;
  // Surround-capture check: any orthogonal internal tile flanked on both horizontal & vertical sides flips!
  for (let i = 0; i < 16; i += 1) {
    if (grid[i] && grid[i] !== teamId) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const left = c === 0 || grid[i - 1] === teamId;
      const right = c === 3 || grid[i + 1] === teamId;
      const up = r === 0 || grid[i - 4] === teamId;
      const down = r === 3 || grid[i + 4] === teamId;
      if (left && right && up && down) {
        grid[i] = teamId;
      }
    }
  }
  modeState.turf_grid = grid;
  pushModeEvent(modeState, "turf_hex_claimed", { team: teamId, hex_index: hexIdx }, nowMs);
}

function placeBlindBid(modeState, loginKey, displayName, rawBid, nowMs, pushModeEvent) {
  const bid = clamp(Math.round(Number(rawBid) || 10), 10, 500);
  modeState.bids_by_player = modeState.bids_by_player || {};
  const nextTotal = (Number(modeState.bids_by_player[loginKey]) || 0) + bid;
  modeState.bids_by_player[loginKey] = nextTotal;
  if (nextTotal > (Number(modeState.top_bid) || 0)) {
    modeState.top_bid = nextTotal;
    modeState.top_bidder = displayName;
  }
  pushModeEvent(modeState, "auction_bid", { player: displayName, bid: nextTotal }, nowMs);
}

export function applyBatchBModeAction(modeState, player, payload = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  const mp = payload.mode_payload && typeof payload.mode_payload === "object" ? payload.mode_payload : payload;
  const action = String(payload.action || mp.action || "").trim().toLowerCase();
  const loginKey = String(player?.login_id || "").toLowerCase();
  const displayName = String(player?.display_name || player?.login_id || "Player");
  const teamId = ["A", "B", "C", "D"].includes(player?.team_id) ? player.team_id : "A";

  if (modeId === "neon_turf" && action === "claim_hex") {
    const cells = Number(modeState.cells_by_player?.[loginKey]) || 0;
    if (cells <= 0) return { ok: false, status: 400, error: "Answer correctly to earn an Energy Cell first!" };
    modeState.cells_by_player[loginKey] = cells - 1;
    const hexIdx = clamp(Math.round(Number(mp.hex_index) || 0), 0, 15);
    claimTurfHex(modeState, teamId, hexIdx, nowMs, pushModeEvent);
    return { ok: true, status: 200, body: { ok: true, action, hex_index: hexIdx } };
  }

  if (modeId === "signal_breach" && action === "tap_cipher") {
    const glyph = String(mp.glyph || "").toUpperCase();
    const expected = modeState.cipher_target?.[modeState.cipher_progress || 0];
    if (glyph && glyph === expected) {
      modeState.cipher_progress = (Number(modeState.cipher_progress) || 0) + 1;
      if (modeState.cipher_progress >= (modeState.cipher_target?.length || 3)) {
        modeState.cipher_progress = 0;
        modeState.firewall_hp = clamp((Number(modeState.firewall_hp) || 80) + 18, 0, 100);
        pushModeEvent(modeState, "cipher_sealed", { firewall_hp: modeState.firewall_hp }, nowMs);
      } else {
        pushModeEvent(modeState, "cipher_step", { progress: modeState.cipher_progress }, nowMs);
      }
    } else {
      modeState.firewall_hp = clamp((Number(modeState.firewall_hp) || 80) - 5, 0, 100);
    }
    return { ok: true, status: 200, body: { ok: true, action, firewall_hp: modeState.firewall_hp } };
  }

  if (modeId === "skyline_stack" && action === "drop_floor") {
    const precision = clamp(Number(mp.precision) || 0.85, 0.2, 1);
    const key = teamId === "B" ? "floors_b" : "floors_a";
    modeState[key] = (Number(modeState[key]) || 1) + (precision > 0.82 ? 2 : 1);
    if (modeState.drop_ready) modeState.drop_ready[loginKey] = false;
    pushModeEvent(modeState, "skyscraper_drop", { team: teamId, floors: modeState[key], centered: precision > 0.82 }, nowMs);
    return { ok: true, status: 200, body: { ok: true, action, floors: modeState[key] } };
  }

  if (modeId === "high_stakes_vault" && action === "set_wager") {
    const wager = [1, 2, 3].includes(Number(mp.wager)) ? Number(mp.wager) : 1;
    modeState.wager_by_player = modeState.wager_by_player || {};
    modeState.wager_by_player[loginKey] = wager;
    return { ok: true, status: 200, body: { ok: true, action, wager } };
  }

  if (modeId === "meteor_rush" && action === "tap_gem") {
    modeState.fuel_by_player = modeState.fuel_by_player || {};
    modeState.fuel_by_player[loginKey] = (Number(modeState.fuel_by_player[loginKey]) || 0) + 12;
    pushModeEvent(modeState, "gem_collected", { player: displayName }, nowMs);
    return { ok: true, status: 200, body: { ok: true, action, fuel: modeState.fuel_by_player[loginKey] } };
  }

  if (modeId === "double_agent" && action === "vote_suspect") {
    const suspect = String(mp.suspect || "").trim();
    modeState.votes = modeState.votes || {};
    modeState.votes[loginKey] = suspect;
    pushModeEvent(modeState, "spotlight_accuse", { voter: displayName, suspect }, nowMs);
    return { ok: true, status: 200, body: { ok: true, action, suspect } };
  }

  if (modeId === "hivemind_outlier" && action === "set_stance") {
    const stance = mp.stance === "outlier" ? "outlier" : "conform";
    modeState.stance_by_player = modeState.stance_by_player || {};
    modeState.stance_by_player[loginKey] = stance;
    return { ok: true, status: 200, body: { ok: true, action, stance } };
  }

  if (modeId === "bluff_bounty" && (action === "submit_bluff" || action === "place_bet")) {
    if (action === "submit_bluff") {
      const txt = String(mp.bluff_text || "").trim().slice(0, 64);
      if (txt) {
        modeState.decoys = Array.isArray(modeState.decoys) ? modeState.decoys.slice(-5) : [];
        modeState.decoys.push({ author: displayName, text: txt });
        pushModeEvent(modeState, "dossier_filed", { author: displayName }, nowMs);
      }
    } else {
      modeState.bets_by_player = modeState.bets_by_player || {};
      modeState.bets_by_player[loginKey] = clamp(Number(mp.bet) || 25, 10, 200);
    }
    return { ok: true, status: 200, body: { ok: true, action } };
  }

  if (modeId === "hot_potato" && action === "pass_fuse") {
    const target = String(mp.target || "RIVAL NODE").slice(0, 24);
    modeState.fuse_holder = target;
    modeState.passes = (Number(modeState.passes) || 0) + 1;
    pushModeEvent(modeState, "potato_passed", { from: displayName, to: target }, nowMs);
    return { ok: true, status: 200, body: { ok: true, action, fuse_holder: target } };
  }

  if (modeId === "blind_auction" && action === "place_bid") {
    placeBlindBid(modeState, loginKey, displayName, Number(mp.bid) || 10, nowMs, pushModeEvent);
    return { ok: true, status: 200, body: { ok: true, action, top_bid: modeState.top_bid } };
  }

  if (modeId === "crowd_stock" && action === "trade_stock") {
    const ticker = ["alpha", "beta", "gamma", "delta"].includes(String(mp.ticker || "").toLowerCase())
      ? String(mp.ticker).toLowerCase()
      : "alpha";
    const trade = ["buy", "sell", "hold"].includes(String(mp.trade || "").toLowerCase())
      ? String(mp.trade).toLowerCase()
      : "buy";
    modeState.portfolio_by_player = modeState.portfolio_by_player || {};
    modeState.portfolio_by_player[loginKey] = { ticker, trade };
    if (trade !== "hold") {
      modeState.stocks[ticker] = clamp((Number(modeState.stocks[ticker]) || 100) + (trade === "buy" ? 4 : -4), 25, 260);
    }
    pushModeEvent(modeState, "stock_trade", { ticker, trade, price: modeState.stocks[ticker] }, nowMs);
    return { ok: true, status: 200, body: { ok: true, action, ticker, trade, price: modeState.stocks[ticker] } };
  }

  if (modeId === "kitchen_relay" && action === "tap_ingredient") {
    const ing = String(mp.ingredient || "").toUpperCase();
    const curStep = Number(modeState.step_by_team?.[teamId]) || 0;
    const expected = KITCHEN_RECIPE[curStep % KITCHEN_RECIPE.length];
    if (ing === expected) {
      const nextStep = curStep + 1;
      modeState.step_by_team[teamId] = nextStep % KITCHEN_RECIPE.length;
      if (nextStep >= KITCHEN_RECIPE.length) {
        modeState.dishes_by_team[teamId] = (Number(modeState.dishes_by_team[teamId]) || 0) + 1;
        pushModeEvent(modeState, "dish_plated", { team: teamId, dishes: modeState.dishes_by_team[teamId] }, nowMs);
      } else {
        pushModeEvent(modeState, "ingredient_stacked", { team: teamId, ingredient: ing }, nowMs);
      }
    } else {
      modeState.step_by_team[teamId] = 0;
      pushModeEvent(modeState, "kitchen_soot", { team: teamId }, nowMs);
    }
    return { ok: true, status: 200, body: { ok: true, action, step: modeState.step_by_team[teamId] } };
  }

  return { ok: false, status: 400, error: `Unsupported action '${action}' for mode '${modeId}'.` };
}

export function resolveBatchBModeRound(modeState, _ctx = {}, nowMs = Date.now(), pushModeEvent) {
  const modeId = modeState.mode_id;
  if (modeId === "blind_auction" && modeState.top_bidder) {
    pushModeEvent(modeState, "auction_crate_open", { winner: modeState.top_bidder, prize: modeState.crate_prize, bid: modeState.top_bid }, nowMs);
  } else if (modeId === "hot_potato" && modeState.fuse_holder) {
    modeState.singed = Array.isArray(modeState.singed) ? modeState.singed : [];
    modeState.singed.push(modeState.fuse_holder);
    pushModeEvent(modeState, "potato_overload", { victim: modeState.fuse_holder }, nowMs);
  }
  return modeState;
}
