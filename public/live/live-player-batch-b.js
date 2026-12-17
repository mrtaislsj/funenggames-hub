// Lightweight 4:3 iPad visualViewport-Safe Controller Deltas for Batch B Extended Modes (38-50)
// Passes extra actions & inputs strictly via backward-compatible `mode_payload` JSON.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

const BATCH_B_SET = new Set([
  "neon_turf",
  "signal_breach",
  "skyline_stack",
  "high_stakes_vault",
  "meteor_rush",
  "pixel_mosaic",
  "double_agent",
  "hivemind_outlier",
  "bluff_bounty",
  "hot_potato",
  "blind_auction",
  "crowd_stock",
  "kitchen_relay"
]);

export function isClientBatchBMode(modeId) {
  return BATCH_B_SET.has(String(modeId || "").toLowerCase());
}

export function getBatchBStripSignature(gm, ms, myLoginLower) {
  if (!isClientBatchBMode(gm)) return "";
  return [
    gm,
    ms?.cells_by_player?.[myLoginLower] || 0,
    ms?.drop_ready?.[myLoginLower] ? "drop1" : "drop0",
    ms?.wager_by_player?.[myLoginLower] || 1,
    ms?.reflex_ready?.[myLoginLower] ? "gem1" : "gem0",
    ms?.vote_open ? "vote1" : "vote0",
    ms?.stance_by_player?.[myLoginLower] || "conform",
    ms?.pantry_unlocked?.[myLoginLower] ? "pan1" : "pan0",
    ms?.cipher_progress || 0,
    ms?.top_bid || 0
  ].join(":");
}

export function mountBatchBPlayerControls({
  hostEl,
  gameMode,
  snapshot,
  myLoginLower,
  audio,
  setPendingModePayload,
  sendModeAction
}) {
  if (!hostEl || !isClientBatchBMode(gameMode)) return false;
  const ms = snapshot?.room?.mode_state || {};
  const players = Array.isArray(snapshot?.players) ? snapshot.players : [];

  const bar = document.createElement("div");
  bar.className = "live-player-mode-bar";
  bar.style.display = "flex";
  bar.style.flexWrap = "wrap";
  bar.style.alignItems = "center";
  bar.style.gap = "6px";

  const makeChipBtn = (label, onClick, active = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `live-class-btn ${active ? "is-active" : ""}`;
    b.style.padding = "5px 9px";
    b.style.fontSize = "11px";
    b.textContent = label;
    b.addEventListener("click", () => {
      audio?.play("lock_in");
      onClick(b);
    });
    return b;
  };

  const makeTag = (text, color = "#fde047") => {
    const s = document.createElement("span");
    s.className = "live-team-badge";
    s.style.borderColor = color;
    s.style.color = color;
    s.style.fontSize = "10.5px";
    s.textContent = text;
    return s;
  };

  if (gameMode === "neon_turf") {
    const cells = Number(ms.cells_by_player?.[myLoginLower]) || 0;
    bar.appendChild(makeTag(`CELLS: ${cells}`));
    [0, 5, 6, 9, 10, 15].forEach((hx) => {
      bar.appendChild(
        makeChipBtn(`HEX #${hx + 1}`, () => {
          setPendingModePayload({ hex_index: hx });
          if (cells > 0) sendModeAction({ action: "claim_hex", mode_payload: { hex_index: hx } });
        })
      );
    });
  } else if (gameMode === "signal_breach") {
    bar.appendChild(makeTag(`CIPHER ${(ms.cipher_progress || 0) + 1}/3`));
    ["DELTA", "RING", "DIAMOND", "CROSS", "HEX"].forEach((g) => {
      bar.appendChild(
        makeChipBtn(g, () => sendModeAction({ action: "tap_cipher", mode_payload: { glyph: g } }))
      );
    });
  } else if (gameMode === "skyline_stack") {
    const ready = Boolean(ms.drop_ready?.[myLoginLower]);
    bar.appendChild(makeTag(ready ? "CRANE FLOOR READY!" : "ANSWER TO ARM CRANE"));
    if (ready) {
      bar.appendChild(
        makeChipBtn("DROP FLOOR NOW!", () => {
          const precision = 0.72 + Math.abs(Math.sin(performance.now() * 0.0025)) * 0.28;
          sendModeAction({ action: "drop_floor", mode_payload: { precision: Number(precision.toFixed(2)) } });
        }, true)
      );
    }
  } else if (gameMode === "high_stakes_vault") {
    const curWager = Number(ms.wager_by_player?.[myLoginLower]) || 1;
    bar.appendChild(makeTag("WAGER:"));
    [
      { w: 1, lbl: "SAFE 1X" },
      { w: 2, lbl: "BOLD 2X" },
      { w: 3, lbl: "ALL-IN 3X" }
    ].forEach((opt) => {
      bar.appendChild(
        makeChipBtn(
          opt.lbl,
          () => {
            setPendingModePayload({ wager: opt.w });
            sendModeAction({ action: "set_wager", mode_payload: { wager: opt.w } });
          },
          curWager === opt.w
        )
      );
    });
  } else if (gameMode === "meteor_rush") {
    const fuel = Number(ms.fuel_by_player?.[myLoginLower]) || 0;
    bar.appendChild(makeTag(`BOOST FUEL: ${fuel}`));
    bar.appendChild(
      makeChipBtn("TAP CRYSTAL GEM (+12)", () => sendModeAction({ action: "tap_gem", mode_payload: { gems: 1 } }), true)
    );
  } else if (gameMode === "pixel_mosaic") {
    const pct = Math.round((Number(ms.mosaic_revealed) || 0) * 100);
    bar.appendChild(makeTag(`ZERO-TIMER WARM-UP // MOSAIC ${pct}% UNVEILED`, "#38bdf8"));
  } else if (gameMode === "double_agent") {
    if (ms.is_my_mole) {
      bar.appendChild(makeTag("ROLE: SECRET MOLE", "#f43f5e"));
    } else {
      bar.appendChild(makeTag("SPOTLIGHT VOTE:"));
    }
    players.slice(0, 5).forEach((p) => {
      const name = p.display_name || p.login_id || "Agent";
      bar.appendChild(
        makeChipBtn(`VOTE ${name.slice(0, 8)}`, () =>
          sendModeAction({ action: "vote_suspect", mode_payload: { suspect: name } })
        )
      );
    });
  } else if (gameMode === "hivemind_outlier") {
    const cur = ms.stance_by_player?.[myLoginLower] || "conform";
    bar.appendChild(makeTag("STANCE:"));
    [
      { id: "conform", lbl: "CONFORM (+100 #1)" },
      { id: "outlier", lbl: "OUTLIER (+300 <10%)" }
    ].forEach((st) => {
      bar.appendChild(
        makeChipBtn(
          st.lbl,
          () => {
            setPendingModePayload({ stance: st.id });
            sendModeAction({ action: "set_stance", mode_payload: { stance: st.id } });
          },
          cur === st.id
        )
      );
    });
  } else if (gameMode === "bluff_bounty") {
    const inp = document.createElement("input");
    inp.type = "text";
    inp.maxLength = 48;
    inp.placeholder = "Type decoy bluff...";
    inp.style.padding = "4px 8px";
    inp.style.borderRadius = "6px";
    inp.style.border = "1px solid rgba(250,204,21,0.5)";
    inp.style.background = "rgba(15,23,42,0.9)";
    inp.style.color = "#f8fafc";
    inp.style.fontSize = "11.5px";
    inp.style.width = "140px";
    bar.appendChild(inp);
    bar.appendChild(
      makeChipBtn("FILE BLUFF", () => {
        if (inp.value.trim()) {
          sendModeAction({ action: "submit_bluff", mode_payload: { bluff_text: inp.value.trim() } });
          inp.value = "";
        }
      })
    );
    bar.appendChild(
      makeChipBtn("BET 50G", () => sendModeAction({ action: "place_bet", mode_payload: { bet: 50 } }))
    );
  } else if (gameMode === "hot_potato") {
    bar.appendChild(makeTag(`HOLDER: ${(ms.fuse_holder || "CIRCUIT").slice(0, 10)}`, "#fb7185"));
    const targets = players.length ? players.slice(0, 3) : [{ display_name: "NODE B" }];
    targets.forEach((p) => {
      const tName = p.display_name || p.login_id || "NODE";
      bar.appendChild(
        makeChipBtn(`PASS -> ${tName.slice(0, 7)}`, () => {
          setPendingModePayload({ pass_target: tName });
          sendModeAction({ action: "pass_fuse", mode_payload: { target: tName } });
        })
      );
    });
  } else if (gameMode === "blind_auction") {
    bar.appendChild(makeTag(`HIGH BID: ${ms.top_bid || 0}G`));
    [
      { bid: 10, lbl: "+10 BID" },
      { bid: 50, lbl: "+50 BID" },
      { bid: 150, lbl: "ALL-IN" }
    ].forEach((b) => {
      bar.appendChild(
        makeChipBtn(b.lbl, () => {
          setPendingModePayload({ bid: b.bid });
          sendModeAction({ action: "place_bid", mode_payload: { bid: b.bid } });
        })
      );
    });
  } else if (gameMode === "crowd_stock") {
    ["ALPHA", "BETA", "GAMMA", "DELTA"].forEach((tk) => {
      bar.appendChild(
        makeChipBtn(`BUY ${tk}`, () => {
          setPendingModePayload({ ticker: tk.toLowerCase(), trade: "buy" });
          sendModeAction({ action: "trade_stock", mode_payload: { ticker: tk.toLowerCase(), trade: "buy" } });
        })
      );
    });
    bar.appendChild(
      makeChipBtn("SELL", () =>
        sendModeAction({ action: "trade_stock", mode_payload: { ticker: "alpha", trade: "sell" } })
      )
    );
  } else if (gameMode === "kitchen_relay") {
    const hash = Array.from(myLoginLower || "a").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const steps = ["BUN", "PATTY", "CHEESE", "TOMATO"];
    const myIng = steps[hash % steps.length];
    const unlocked = Boolean(ms.pantry_unlocked?.[myLoginLower]);
    bar.appendChild(makeTag(unlocked ? "PANTRY UNLOCKED!" : "ANSWER TO UNLOCK PANTRY"));
    bar.appendChild(
      makeChipBtn(
        `SERVE [${myIng}]`,
        () => sendModeAction({ action: "tap_ingredient", mode_payload: { ingredient: myIng } }),
        unlocked
      )
    );
  }

  hostEl.appendChild(bar);
  return true;
}
