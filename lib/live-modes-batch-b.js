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
  const playerCount = Math.max(0, Number(ctx.playerCount) || 0);

  // Per-round Batch B maps are overwritten every round so D1 phase_meta_json stays compact.
  if (modeId === "bluff_bounty") modeState.cloche_picks = {};
  if (modeId === "hivemind_outlier") modeState.stance_by_player = {};
  if (modeId === "crowd_stock") modeState.portfolio_by_player = {};
  if (modeId === "meteor_rush") {
    modeState.gems_by_player = {};
    modeState.fuel_by_player = capPlayerMap(modeState.fuel_by_player, 60);
  }
  if (modeId === "hot_potato") modeState.deflect_by_player = {};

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
    syncDoubleAgentBots(modeState, playerCount, itemIndex);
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
      const botMode = Array.isArray(modeState.bot_suspects) && modeState.bot_suspects.length > 0;
      if (!botMode && modeState.moles.length === 0 && loginKey.endsWith("2")) {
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
        const roster = (Array.isArray(modeState.active_roster) ? modeState.active_roster : []).filter((r) => r.k !== loginKey);
        const wanted = String(mp.pass_target || "");
        const match = roster.find((r) => r.n === wanted) || roster[0] || null;
        modeState.fuse_holder = match ? match.n : modeState.fuse_holder || displayName;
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
    const wanted = String(mp.target || "").slice(0, 24);
    const roster = (Array.isArray(modeState.active_roster) ? modeState.active_roster : []).filter((r) => r.k !== loginKey);
    // Active-player safeguard: only connected, active classmates can receive the fuse.
    const match = roster.find((r) => r.n === wanted) || roster[0] || null;
    const target = match ? match.n : modeState.fuse_holder || displayName;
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
  } else if (modeId === "hot_potato") {
    // Safely reassign a stale holder (dropped iPad) to an active classmate; never write a null holder.
    const players = Array.isArray(_ctx.players) ? _ctx.players : [];
    const active = activeRosterFromPlayers(players, nowMs);
    if (active.length) modeState.active_roster = active;
    const roster = Array.isArray(modeState.active_roster) ? modeState.active_roster : [];
    const holder = String(modeState.fuse_holder || "");
    if (roster.length && (!holder || !roster.some((r) => r.n === holder))) {
      const idx = (Number(_ctx.itemIndex) || 0) % roster.length;
      modeState.fuse_holder = roster[idx].n;
      pushModeEvent(modeState, "fuse_holder_reassigned", { to: modeState.fuse_holder }, nowMs);
    }
    if (!modeState.fuse_holder) modeState.fuse_holder = "FUSE CORE";
    modeState.singed = Array.isArray(modeState.singed) ? modeState.singed.slice(-11) : [];
    modeState.singed.push(modeState.fuse_holder);
    pushModeEvent(modeState, "potato_overload", { victim: modeState.fuse_holder }, nowMs);
  }
  return modeState;
}

// ---------- Phase 3B Batch B helpers & Beat 2 effects ----------

export const BATCH_B_ACTIVE_WINDOW_MS = 90000;
export const DOUBLE_AGENT_BOTS = Object.freeze(["BOT ALPHA", "BOT BETA"]);

function capPlayerMap(map, max = 60) {
  const src = map && typeof map === "object" ? map : {};
  const keys = Object.keys(src);
  if (keys.length <= max) return src;
  const out = {};
  for (const k of keys.slice(keys.length - max)) out[k] = src[k];
  return out;
}

// Compact active roster [{ k: loginKey, n: displayName }] of players seen inside the active window.
export function activeRosterFromPlayers(players = [], nowMs = Date.now(), windowMs = BATCH_B_ACTIVE_WINDOW_MS) {
  const out = [];
  for (const p of Array.isArray(players) ? players : []) {
    const k = String(p?.login_id || "").trim().toLowerCase();
    if (!k) continue;
    const seen = Number(p?.last_seen_ms);
    if (Number.isFinite(seen) && seen > 0 && nowMs - seen > windowMs) continue;
    out.push({ k, n: String(p.display_name || p.login_id).slice(0, 24) });
    if (out.length >= 40) break;
  }
  return out.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
}

// Small-room safeguard: with < 4 active players, two clearly labelled bot suspects join the tribunal
// (one may secretly be the mole) so a real student mole is never immediately obvious.
export function syncDoubleAgentBots(modeState, activeCount = 0, itemIndex = 0) {
  if (!modeState || modeState.mode_id !== "double_agent") return;
  const n = Math.max(0, Number(activeCount) || 0);
  modeState.moles = Array.isArray(modeState.moles) ? modeState.moles : [];
  if (n > 0 && n < 4) {
    modeState.bot_suspects = [...DOUBLE_AGENT_BOTS];
    modeState.bot_mode = true;
    const hasRealMole = modeState.moles.some((m) => !String(m).startsWith("bot_"));
    if (!hasRealMole && !modeState.moles.length) {
      modeState.moles = [Number(itemIndex) % 2 === 0 ? "bot_alpha" : "bot_beta"];
    }
  } else {
    modeState.bot_suspects = [];
    modeState.bot_mode = false;
    modeState.moles = modeState.moles.filter((m) => !String(m).startsWith("bot_"));
  }
}

function botKeyFor(name) {
  return "bot_" + String(name || "").replace(/^BOT\s+/i, "").trim().toLowerCase();
}

function claimBatchBBeat2Slot(modeState, loginKey) {
  const lk = String(loginKey || "").trim().toLowerCase();
  if (!lk) return true;
  const roundKey = Number(modeState.beats?.round ?? modeState.round_index ?? 0);
  if (modeState.beat2_applied_round !== roundKey) {
    modeState.beat2_applied_round = roundKey;
    modeState.beat2_applied_players = {};
  }
  modeState.beat2_applied_players = modeState.beat2_applied_players || {};
  if (modeState.beat2_applied_players[lk]) return false;
  if (Object.keys(modeState.beat2_applied_players).length < 80) modeState.beat2_applied_players[lk] = 1;
  return true;
}

function defaultPushBatchBEvent(modeState, type, payload, nowMs) {
  const nextSeq = (Number(modeState.event_seq) || 0) + 1;
  modeState.event_seq = nextSeq;
  const list = Array.isArray(modeState.events) ? modeState.events : [];
  list.push({ seq: nextSeq, type, ts: nowMs, ...payload });
  if (list.length > 36) list.splice(0, list.length - 36);
  modeState.events = list;
}

// Blind Auction bid cap: never above the student's real score; 0-score students get a +10 starter chip.
export function capBlindBid(choice, score) {
  const real = Math.max(0, Math.floor(Number(score) || 0));
  const ceiling = Math.max(10, real);
  const ask = choice === "all_in" ? ceiling : choice === "bid_100" ? 100 : choice === "bid_50" ? 50 : 10;
  return Math.max(10, Math.min(ask, ceiling));
}

const MIMIC_SEED = [0, 0, 1, 0, 1, 0, 0, 1];

export function applyBatchBBeatEffect(
  modeState,
  { player = null, branch = "toy", detail = {}, payload = {}, swing = false, nowMs = Date.now() } = {},
  pushModeEvent = defaultPushBatchBEvent
) {
  if (!modeState || typeof modeState !== "object") return { applied: false };
  const modeId = String(modeState.mode_id || "");
  if (!isBatchBMode(modeId)) return { applied: false };
  const loginKey = String(player?.login_id || "").trim().toLowerCase();
  if (!claimBatchBBeat2Slot(modeState, loginKey)) return { applied: false, duplicate: true };

  const emit = typeof pushModeEvent === "function" ? pushModeEvent : defaultPushBatchBEvent;
  const displayName = String(player?.display_name || player?.login_id || "Player").slice(0, 24);
  const teamId = ["A", "B", "C", "D"].includes(player?.team_id) ? player.team_id : "A";
  const choice = String(detail?.choice || "").toLowerCase();
  const prec = clamp(Number(detail?.precision) || 0, 0, 1);
  const mult = swing ? 2 : 1;
  const mp = payload && typeof payload === "object" ? payload : {};
  const isToy = branch === "toy";

  switch (modeId) {
    case "neon_turf": {
      if (!Array.isArray(modeState.turf_grid)) modeState.turf_grid = new Array(16).fill("");
      if (isToy) {
        const parsed = Number(choice.replace("hex_", ""));
        const hexIdx = clamp(Number.isFinite(parsed) && parsed >= 1 ? parsed - 1 : 0, 0, 15);
        const before = modeState.turf_grid.filter((c) => c === teamId).length;
        claimTurfHex(modeState, teamId, hexIdx, nowMs, emit);
        const after = modeState.turf_grid.filter((c) => c === teamId).length;
        const flipped = Math.max(0, after - before - 1);
        if (flipped > 0) emit(modeState, "turf_cluster_flipped", { team: teamId, flipped }, nowMs);
        if (swing && (hexIdx === 5 || hexIdx === 6 || hexIdx === 9 || hexIdx === 10)) {
          modeState.nexus_by_team = modeState.nexus_by_team || {};
          modeState.nexus_by_team[teamId] = (Number(modeState.nexus_by_team[teamId]) || 0) + 1;
          emit(modeState, "turf_nexus_charged", { team: teamId }, nowMs);
        }
      } else {
        modeState.fortified_by_team = modeState.fortified_by_team || {};
        modeState.fortified_by_team[teamId] = Math.min(6, (Number(modeState.fortified_by_team[teamId]) || 0) + 1);
        emit(modeState, "turf_border_fortified", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "signal_breach": {
      if (isToy) {
        const target = Array.isArray(modeState.cipher_target) ? modeState.cipher_target.map((g) => String(g).toLowerCase()) : [];
        const seq = Array.isArray(detail?.sequence) ? detail.sequence : [];
        let exact = 0;
        for (let i = 0; i < Math.min(seq.length, target.length); i += 1) if (seq[i] === target[i]) exact += 1;
        const gain = Math.round((4 + exact * 4 + prec * 4) * mult);
        modeState.firewall_hp = clamp((Number(modeState.firewall_hp) || 80) + gain, 0, 100);
        emit(modeState, exact >= 3 ? "cipher_sealed" : "cipher_step", { player: displayName, exact, firewall_hp: modeState.firewall_hp }, nowMs);
      } else {
        modeState.firewall_hp = clamp((Number(modeState.firewall_hp) || 80) + 4, 0, 100);
        emit(modeState, "firewall_static_scrubbed", { player: displayName }, nowMs);
      }
      break;
    }

    case "skyline_stack": {
      const key = teamId === "B" ? "floors_b" : "floors_a";
      const swayKey = teamId === "B" ? "sway_b" : "sway_a";
      if (isToy) {
        const centred = prec >= 0.75;
        modeState[key] = (Number(modeState[key]) || 1) + (centred ? 2 : 1);
        const offset = Number(mp.offset);
        const swayAdd = Number.isFinite(offset) ? clamp(offset, -1, 1) * 9 : (1 - prec) * 8;
        modeState[swayKey] = clamp(Number(((Number(modeState[swayKey]) || 0) * 0.6 + swayAdd).toFixed(1)), -18, 18);
        if (modeState.drop_ready) delete modeState.drop_ready[loginKey];
        emit(modeState, "skyscraper_drop", { team: teamId, floors: modeState[key], centered: centred, sway: modeState[swayKey] }, nowMs);
      } else {
        modeState[swayKey] = Number(((Number(modeState[swayKey]) || 0) * 0.4).toFixed(1));
        emit(modeState, "skyline_brace_tensioned", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    case "high_stakes_vault": {
      modeState.unbanked_loot = capPlayerMap(modeState.unbanked_loot, 60);
      modeState.banked_gold = capPlayerMap(modeState.banked_gold, 60);
      const loot = Number(modeState.unbanked_loot[loginKey]) || 0;
      if (isToy) {
        if (choice === "bank") {
          modeState.banked_gold[loginKey] = (Number(modeState.banked_gold[loginKey]) || 0) + loot + 10;
          modeState.unbanked_loot[loginKey] = 0;
          emit(modeState, "vault_gold_banked", { player: displayName, banked: modeState.banked_gold[loginKey] }, nowMs);
        } else {
          const roundIdx = Number(modeState.beats?.round ?? 0);
          const seed = (roundIdx + loginKey.length) % MIMIC_SEED.length;
          const mimic = MIMIC_SEED[seed] === 1 && prec < 0.9;
          if (mimic) {
            // Mimic only eats unbanked chest loot; earned quiz points are never touched.
            modeState.unbanked_loot[loginKey] = 0;
            emit(modeState, "vault_mimic_snap", { player: displayName, lost: loot }, nowMs);
          } else {
            const factor = swing ? 3 : 2;
            modeState.unbanked_loot[loginKey] = Math.min(5000, Math.max(10, loot) * factor);
            emit(modeState, "vault_chest_cracked", { player: displayName, loot: modeState.unbanked_loot[loginKey], factor }, nowMs);
          }
        }
      } else {
        modeState.unbanked_loot[loginKey] = loot + 5;
        emit(modeState, "vault_key_polished", { player: displayName }, nowMs);
      }
      break;
    }

    case "meteor_rush": {
      modeState.fuel_by_player = capPlayerMap(modeState.fuel_by_player, 60);
      modeState.gems_by_player = modeState.gems_by_player || {};
      if (isToy) {
        const gems = clamp(Math.round(Number(mp.gems) || prec * 8), 0, 12);
        modeState.gems_by_player[loginKey] = gems;
        modeState.fuel_by_player[loginKey] = (Number(modeState.fuel_by_player[loginKey]) || 0) + Math.round((6 + gems * 3) * mult);
        emit(modeState, "gem_collected", { player: displayName, gems }, nowMs);
      } else {
        modeState.fuel_by_player[loginKey] = (Number(modeState.fuel_by_player[loginKey]) || 0) + 10;
        emit(modeState, "starship_fuel", { player: displayName, fuel: modeState.fuel_by_player[loginKey] }, nowMs);
      }
      break;
    }

    case "pixel_mosaic": {
      const total = Number(modeState.total_tiles) || 64;
      const add = isToy ? Math.round((2 + prec * 2) * mult) : 1;
      modeState.tiles_popped = clamp((Number(modeState.tiles_popped) || 0) + add, 0, total);
      modeState.mosaic_revealed = Number((modeState.tiles_popped / total).toFixed(2));
      if (isToy) modeState.last_swatch = ["coral", "saffron", "jade", "cobalt", "plum"].includes(choice) ? choice : "coral";
      emit(modeState, isToy ? "mosaic_swatch_stamped" : "mosaic_outline_sketched", { player: displayName, swatch: modeState.last_swatch || "", mosaic_revealed: modeState.mosaic_revealed }, nowMs);
      if (modeState.tiles_popped >= total && !modeState.climax_winner) {
        modeState.climax_winner = "coop_win";
        modeState.climax_reason = "100% of the Mystery Pixel Mosaic Canvas unveiled!";
      }
      break;
    }

    case "double_agent": {
      modeState.votes = modeState.votes || {};
      if (isToy) {
        if (choice === "fix_core") {
          modeState.reactor_stability = clamp((Number(modeState.reactor_stability) || 75) + Math.round((5 + prec * 5) * mult), 0, 100);
          emit(modeState, "reactor_core_fixed", { player: displayName, stability: modeState.reactor_stability }, nowMs);
        } else if (choice === "scan") {
          modeState.scans = Math.min(99, (Number(modeState.scans) || 0) + 1);
          emit(modeState, "room_scanned", { player: displayName }, nowMs);
        } else {
          const bots = Array.isArray(modeState.bot_suspects) ? modeState.bot_suspects : [];
          const raw = String(mp.target_suspect || mp.suspect || "").trim().slice(0, 24);
          const suspect = raw || bots[0] || "";
          modeState.votes[loginKey] = suspect;
          const suspectKey = bots.includes(suspect) ? botKeyFor(suspect) : suspect.toLowerCase();
          const moles = Array.isArray(modeState.moles) ? modeState.moles : [];
          const caught = Boolean(suspect) && moles.includes(suspectKey);
          if (caught) modeState.reactor_stability = clamp((Number(modeState.reactor_stability) || 75) + 10, 0, 100);
          emit(modeState, "spotlight_accuse", { voter: displayName, suspect, bot: bots.includes(suspect), caught }, nowMs);
        }
      } else {
        modeState.reactor_stability = clamp((Number(modeState.reactor_stability) || 75) + 3, 0, 100);
        emit(modeState, "security_badge_stamped", { player: displayName }, nowMs);
      }
      break;
    }

    case "hivemind_outlier": {
      modeState.stance_by_player = modeState.stance_by_player || {};
      if (isToy) {
        modeState.stance_by_player[loginKey] = choice === "outlier" ? "outlier" : "conform";
        emit(modeState, "hive_stance_locked", { player: displayName, stance: modeState.stance_by_player[loginKey] }, nowMs);
      } else {
        emit(modeState, "hive_scanner_tuned", { player: displayName }, nowMs);
      }
      break;
    }

    case "bluff_bounty": {
      modeState.cloche_picks = modeState.cloche_picks || {};
      if (isToy) {
        const pick = ["golden_feast", "pepper_trap", "swap_seat"].includes(choice) ? choice : "golden_feast";
        modeState.cloche_picks[loginKey] = pick;
        if (pick === "golden_feast") modeState.bounty_pool = (Number(modeState.bounty_pool) || 100) + 15 * mult;
        else if (pick === "pepper_trap") modeState.bounty_pool = Math.max(50, (Number(modeState.bounty_pool) || 100) - 10);
        emit(modeState, "cloche_lifted", { player: displayName, pick, bounty_pool: modeState.bounty_pool }, nowMs);
      } else {
        modeState.bounty_pool = (Number(modeState.bounty_pool) || 100) + 5;
        emit(modeState, "tea_kettle_poured", { player: displayName }, nowMs);
      }
      break;
    }

    case "hot_potato": {
      modeState.deflect_by_player = modeState.deflect_by_player || {};
      if (isToy) {
        const roster = (Array.isArray(modeState.active_roster) ? modeState.active_roster : []).filter((r) => r && r.k);
        const others = roster.filter((r) => r.k !== loginKey);
        if (choice === "deflect" || others.length === 0) {
          // Empty-target fallback: self-cool + deflect, never a null holder.
          modeState.deflect_by_player[loginKey] = 1;
          modeState.fuse_charge = clamp((Number(modeState.fuse_charge) || 20) - 12, 0, 100);
          if (!modeState.fuse_holder) modeState.fuse_holder = displayName;
          emit(modeState, others.length === 0 && choice !== "deflect" ? "fuse_self_cooled" : "fuse_deflect_armed", { player: displayName }, nowMs);
        } else {
          const circle = roster.some((r) => r.k === loginKey) ? roster : [...roster, { k: loginKey, n: displayName }].sort((a, b) => (a.k < b.k ? -1 : 1));
          const me = circle.findIndex((r) => r.k === loginKey);
          let idx = choice === "pass_left" ? me - 1 : me + 1;
          idx = (idx + circle.length) % circle.length;
          if (circle[idx].k === loginKey) idx = (idx + 1) % circle.length;
          const target = circle[idx];
          modeState.fuse_holder = target.n || "FUSE CORE";
          modeState.passes = (Number(modeState.passes) || 0) + 1;
          modeState.fuse_charge = clamp((Number(modeState.fuse_charge) || 20) + 8, 0, 100);
          emit(modeState, "potato_passed", { from: displayName, to: modeState.fuse_holder }, nowMs);
        }
      } else {
        modeState.fuse_charge = clamp((Number(modeState.fuse_charge) || 20) - 10, 0, 100);
        emit(modeState, "fuse_wire_cooled", { player: displayName, fuse_charge: modeState.fuse_charge }, nowMs);
      }
      break;
    }

    case "blind_auction": {
      if (isToy) {
        const bid = capBlindBid(choice, player?.score);
        placeBlindBid(modeState, loginKey, displayName, bid, nowMs, emit);
      } else {
        modeState.peeked_tier = Number(modeState.crate_tier) || 1;
        emit(modeState, "auction_seal_peeked", { player: displayName, tier: modeState.peeked_tier }, nowMs);
      }
      break;
    }

    case "crowd_stock": {
      modeState.stocks = modeState.stocks || { alpha: 100, beta: 100, gamma: 100, delta: 100 };
      modeState.portfolio_by_player = modeState.portfolio_by_player || {};
      if (isToy) {
        const m = /^(buy|short)_(alpha|beta|gamma|delta)$/.exec(choice);
        const ticker = m ? m[2] : "alpha";
        const dir = m && m[1] === "short" ? "down" : "up";
        const move = Math.round((3 + prec * 4) * mult) * (dir === "up" ? 1 : -1);
        modeState.stocks[ticker] = clamp((Number(modeState.stocks[ticker]) || 100) + move, 25, 260);
        modeState.portfolio_by_player[loginKey] = { ticker, bet: dir };
        emit(modeState, "stock_trade", { player: displayName, ticker, bet: dir, price: modeState.stocks[ticker] }, nowMs);
      } else {
        emit(modeState, "market_bell_rung", { player: displayName }, nowMs);
      }
      break;
    }

    case "kitchen_relay": {
      modeState.step_by_team = modeState.step_by_team || { A: 0, B: 0, C: 0, D: 0 };
      modeState.dishes_by_team = modeState.dishes_by_team || { A: 0, B: 0, C: 0, D: 0 };
      if (isToy) {
        const seq = Array.isArray(detail?.sequence) && detail.sequence.length ? detail.sequence.slice(0, 2) : [choice || "chop"];
        const steps = Math.min(2, seq.length) * mult;
        const next = (Number(modeState.step_by_team[teamId]) || 0) + steps;
        if (next >= 4) {
          modeState.dishes_by_team[teamId] = (Number(modeState.dishes_by_team[teamId]) || 0) + 1;
          modeState.step_by_team[teamId] = next % 4;
          emit(modeState, "diner_order_served", { team: teamId, dishes: modeState.dishes_by_team[teamId] }, nowMs);
        } else {
          modeState.step_by_team[teamId] = next;
          emit(modeState, "diner_belt_step", { team: teamId, steps: seq, step: next }, nowMs);
        }
      } else {
        emit(modeState, "diner_tray_scrubbed", { team: teamId, player: displayName }, nowMs);
      }
      break;
    }

    default:
      break;
  }
  return { applied: true };
}
