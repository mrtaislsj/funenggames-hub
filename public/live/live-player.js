// Student iPad Touch Console for LIVE Whole-Class Interactive System (Mode A)
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import {
  createChoiceShapeCanvas,
  createCompanionElement,
  createLiveAudioController,
  createLivePixelIconCanvas,
  mountInteractivePinCanvas,
  mountInteractiveSliderCanvas,
  paintLivePixelIcon
} from "./live-canvas.js";

const SCORED_TYPES = new Set([
  "quiz",
  "true_false",
  "type_answer",
  "puzzle",
  "slider",
  "pin_answer"
]);

export function createLivePlayerController({
  container,
  user,
  headerActionsEl,
  headerPinEl,
  onThemeChanged,
  onLiveActiveChanged,
  onPointsChanged,
  onNotify
}) {
  const audio = createLiveAudioController();

  const state = {
    pin: "",
    joined: false,
    joining: false,
    submitting: false,
    snapshot: null,
    stageRenderKey: "",
    antiMashTimer: null
  };

  let pollTimer = null;

  function notify(msg) {
    if (typeof onNotify === "function") onNotify(msg);
  }

  function showPenaltyModal(messageText) {
    audio.play("penalty");
    const existing = document.getElementById("livePenaltyModal");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "livePenaltyModal";
    backdrop.className = "live-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const card = document.createElement("div");
    card.className = "live-penalty-modal-card";

    const warnIcon = createLivePixelIconCanvas("warning", 4);
    const title = document.createElement("div");
    title.style.fontFamily = "Orbitron, sans-serif";
    title.style.fontSize = "13px";
    title.style.fontWeight = "900";
    title.style.letterSpacing = "0.09em";
    title.style.color = "#fca5a5";
    title.textContent = "LIVE CLASSROOM RULE VIOLATION";

    const lines = document.createElement("p");
    lines.className = "live-penalty-modal-lines";
    lines.textContent =
      messageText || "You tried to post bad things.\nPenalty: a 50-coin fine.";

    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "live-btn live-btn-danger";
    dismiss.style.minWidth = "180px";
    dismiss.textContent = "I Understand";
    dismiss.addEventListener("click", () => backdrop.remove());

    card.append(warnIcon, title, lines, dismiss);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function renderHeader() {
    if (headerPinEl) {
      if (state.pin) {
        headerPinEl.classList.remove("hidden");
        headerPinEl.textContent = `PIN: ${state.pin}`;
      } else {
        headerPinEl.classList.add("hidden");
      }
    }
    if (!headerActionsEl) return;
    headerActionsEl.innerHTML = "";

    if (state.snapshot?.my_player) {
      const scoreChip = document.createElement("span");
      scoreChip.className = "live-brand-pill";
      scoreChip.style.borderColor = "#fde047";
      scoreChip.style.color = "#fde047";
      const mp = state.snapshot.my_player;
      scoreChip.textContent = `${mp.score} PTS${mp.streak >= 2 ? ` | ${mp.streak}x` : ""}`;
      headerActionsEl.appendChild(scoreChip);
    }

    const sfxBtn = document.createElement("button");
    sfxBtn.type = "button";
    sfxBtn.className = "live-btn";
    const sfxIcon = createLivePixelIconCanvas(audio.isEnabled() ? "audio_on" : "audio_off", 2);
    sfxBtn.appendChild(sfxIcon);
    sfxBtn.addEventListener("click", () => {
      const on = audio.toggle();
      paintLivePixelIcon(sfxIcon, on ? "audio_on" : "audio_off", 2);
    });
    headerActionsEl.appendChild(sfxBtn);

    // Only show exit to Hub button when no active lock is holding the student in the Live session
    const roomStatus = state.snapshot?.room?.status;
    if (!state.joined || roomStatus === "ended" || state.snapshot?.is_kicked) {
      const hubLink = document.createElement("a");
      hubLink.href = "/";
      hubLink.className = "live-btn";
      hubLink.style.textDecoration = "none";
      hubLink.textContent = "Back to Hub";
      headerActionsEl.appendChild(hubLink);
    }
  }

  function renderPinJoinForm(errorMessage = "") {
    renderHeader();
    container.innerHTML = "";
    const panel = document.createElement("div");
    panel.className = "live-panel";
    panel.style.maxWidth = "460px";
    panel.style.margin = "28px auto";
    panel.style.textAlign = "center";

    panel.innerHTML = `
      <h1 style="margin:0 0 8px; font-family:Orbitron,sans-serif; font-size:22px;">JOIN LIVE CLASSROOM</h1>
      <p style="margin:0 0 16px; font-size:13.5px; color:var(--live-muted);">
        Enter the 6-digit Room PIN shown on your teacher's projector screen, or wait for automatic session start.
      </p>
      <form data-join-form="1" style="display:flex; flex-direction:column; gap:12px;">
        <input type="text" inputmode="numeric" pattern="\\d{6}" maxlength="6" class="live-input"
          style="text-align:center; font-family:Orbitron,monospace; font-size:26px; letter-spacing:0.18em;"
          placeholder="000000" name="pin" required />
        <button type="submit" class="live-btn live-btn-success" style="font-size:16px; padding:12px;">
          ENTER LIVE ROOM
        </button>
      </form>
      <div data-join-err="1" style="margin-top:10px; font-size:13px; font-weight:800; color:#fca5a5;"></div>
    `;

    const errEl = panel.querySelector("[data-join-err]");
    if (errorMessage) errEl.textContent = errorMessage;

    const form = panel.querySelector("[data-join-form]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const pin = form.elements.pin.value.trim();
      joinRoomByPin(pin);
    });

    container.appendChild(panel);
  }

  async function joinRoomByPin(pin) {
    if (state.joining) return;
    const cleanPin = String(pin || "").trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      renderPinJoinForm("Please enter a valid 6-digit Room PIN.");
      return;
    }
    state.joining = true;
    try {
      const res = await fetch("/api/live/join", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: cleanPin })
      });
      const data = await res.json();
      state.joining = false;
      if (!res.ok || !data.ok) {
        renderPinJoinForm(data?.error || "Could not join Live room.");
        return;
      }
      state.pin = cleanPin;
      state.joined = true;
      state.stageRenderKey = "";
      if (data.theme_id && typeof onThemeChanged === "function") {
        onThemeChanged(data.theme_id);
      }
      if (typeof onLiveActiveChanged === "function") onLiveActiveChanged(true);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("pin", cleanPin);
      window.history.replaceState({}, "", nextUrl.toString());
      audio.play("join");
      startPolling();
    } catch {
      state.joining = false;
      renderPinJoinForm("Network error while joining room.");
    }
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (state.antiMashTimer) {
      clearTimeout(state.antiMashTimer);
      state.antiMashTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollStateOnce();
    // Strictly 1.2s polling, pausing automatically when document.hidden is true
    pollTimer = setInterval(() => {
      if (!document.hidden) {
        pollStateOnce();
      }
    }, 1200);
  }

  function handleVisibilityChange() {
    if (!document.hidden && state.joined && state.pin) {
      pollStateOnce();
    }
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);

  async function pollStateOnce() {
    if (!state.pin) return;
    try {
      const res = await fetch(`/api/live/state?pin=${encodeURIComponent(state.pin)}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return;

      const prevPhase = state.snapshot?.room?.phase;
      state.snapshot = data;

      if (data.room?.theme_id && typeof onThemeChanged === "function") {
        onThemeChanged(data.room.theme_id);
      }
      if (typeof onLiveActiveChanged === "function") {
        onLiveActiveChanged(data.room?.status !== "ended");
      }

      if (prevPhase && prevPhase !== data.room.phase) {
        if (data.room.phase === "reveal") audio.play("reveal");
        else if (data.room.phase === "podium") audio.play("podium");
      }

      renderHeader();

      // Build a stage render key that NEVER clobbers active student text/slider/puzzle input mid-question!
      const voteKey = data.room.phase === "voting" ? (data.my_votes || []).join(",") + ":" + (data.aggregates?.ideas?.length || 0) : "";
      const nextStageKey = [
        data.is_kicked ? "kicked" : "ok",
        data.room.status,
        data.room.phase,
        data.room.current_index,
        data.room.mirror_on_ipad,
        data.my_answer?.locked_in ? "locked" : "open",
        voteKey,
        data.my_reward ? data.my_reward.total_coins : ""
      ].join("|");

      if (nextStageKey !== state.stageRenderKey) {
        state.stageRenderKey = nextStageKey;
        renderPlayerStage();
      }
    } catch {
      // Ignore transient offline hiccup
    }
  }

  async function submitAnswer(answerPayload) {
    if (state.submitting || !state.pin || !state.snapshot?.room) return;
    state.submitting = true;
    try {
      const res = await fetch("/api/live/answer", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: state.pin,
          item_index: state.snapshot.room.current_index,
          answer: answerPayload
        })
      });
      const data = await res.json();
      state.submitting = false;

      if (!res.ok || !data.ok) {
        if (data?.penalized || data?.fine === 50) {
          if (typeof data.points === "number" && typeof onPointsChanged === "function") {
            onPointsChanged(data.points);
          }
          showPenaltyModal(data.error);
          return;
        }
        notify(data?.error || "Could not submit answer.");
        if (data?.alreadyAnswered || data?.staleItem || data?.closed) {
          pollStateOnce();
        }
        return;
      }

      audio.play("lock");
      await pollStateOnce();
    } catch {
      state.submitting = false;
      notify("Network error sending answer.");
    }
  }

  async function castBrainstormVote(targetLoginId) {
    if (!state.pin) return;
    try {
      const res = await fetch("/api/live/vote", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: state.pin, target_login_id: targetLoginId })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data?.error || "Could not record vote.");
        return;
      }
      audio.play("lock");
      await pollStateOnce();
    } catch {
      notify("Network error while voting.");
    }
  }

  function renderPlayerStage() {
    if (state.antiMashTimer) {
      clearTimeout(state.antiMashTimer);
      state.antiMashTimer = null;
    }
    container.innerHTML = "";
    const snap = state.snapshot;
    if (!snap?.room) return;

    if (snap.is_kicked) {
      try {
        sessionStorage.setItem("live_kicked_pin", String(snap.room.pin || ""));
      } catch {}
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.innerHTML = `
        <h2 style="font-family:Orbitron,sans-serif; color:#fca5a5;">REMOVED FROM LIVE ROOM</h2>
        <p style="color:var(--live-muted);">Your teacher removed you from this session.</p>
        <a href="/" class="live-btn live-btn-primary" style="text-decoration:none;">Return to Hub</a>
      `;
      container.appendChild(box);
      return;
    }

    const { room, item, my_player: myPlayer, my_answer: myAnswer } = snap;
    const petId = myPlayer?.pet_id || user?.equipped_pet || "";

    // LOBBY WAITING STAGE
    if (room.phase === "lobby") {
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.padding = "32px 20px";
      const petEl = createCompanionElement(petId, 76);
      box.appendChild(petEl);
      const info = document.createElement("div");
      info.innerHTML = `
        <h2 style="margin:12px 0 6px; font-family:Orbitron,sans-serif; color:#86efac;">YOU ARE IN!</h2>
        <div style="font-size:18px; font-weight:900;">${escapeHtml(
          myPlayer?.pin_label || user?.class || ""
        )} — ${escapeHtml(myPlayer?.display_name || user?.display_name || "Player")}</div>
        <p style="color:var(--live-muted); font-size:14px; margin-top:10px;">
          Eyes on the projector! Waiting for your teacher to start <strong>${escapeHtml(room.set_title)}</strong>...
        </p>
      `;
      box.appendChild(info);
      container.appendChild(box);
      return;
    }

    // PODIUM / FINAL PERSONALIZED REWARDS STAGE
    if (room.phase === "podium" || room.phase === "ended") {
      const rw = snap.my_reward;
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.maxWidth = "560px";
      box.style.margin = "12px auto";

      const trophyName =
        rw?.rank === 1 ? "trophy_1" : rw?.rank === 2 ? "trophy_2" : rw?.rank === 3 ? "trophy_3" : "coin";
      box.appendChild(createLivePixelIconCanvas(trophyName, 5));

      const rankNum = rw?.rank || myPlayer?.rank || "-";
      const totalPts = rw?.score ?? myPlayer?.score ?? 0;

      const summary = document.createElement("div");
      summary.innerHTML = `
        <h2 style="margin:10px 0 4px; font-family:Orbitron,sans-serif; color:#fde047;">
          RANK #${escapeHtml(rankNum)} — ${escapeHtml(totalPts)} PTS
        </h2>
      `;

      if (rw) {
        summary.innerHTML += `
          <div style="margin:14px 0; padding:14px; border-radius:10px; background:rgba(6,11,26,0.85); border:2px solid #4ade80; text-align:left;">
            <div style="font-family:Orbitron,sans-serif; font-size:13px; color:#86efac; margin-bottom:8px;">
              YOUR LIVE SESSION REWARDS CREDITED
            </div>
            <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:6px;">
              <span>Performance Reward (${rw.correct_count}/${rw.scored_items_count} correct):</span>
              <strong>+${rw.perf_coins} Coins &amp; +${rw.perf_coins} Bonds</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-weight:800; margin-bottom:10px;">
              <span>${escapeHtml(rw.bonus_label || "Podium / Active Bonus")}:</span>
              <strong>+${rw.bonus_coins} Coins &amp; +${rw.bonus_coins} Bonds</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding-top:8px; border-top:1.5px dashed rgba(148,163,184,0.4); font-size:16px; color:#fde047; font-weight:900;">
              <span>TOTAL EARNED:</span>
              <span>+${rw.total_coins} COINS &amp; +${rw.total_bonds} DEFEND! BONDS</span>
            </div>
          </div>
        `;
      }

      if (room.status === "ended") {
        summary.innerHTML += `
          <a href="/" class="live-btn live-btn-success" style="text-decoration:none; font-size:15px; padding:12px 22px;">
            SESSION ENDED — RETURN TO ARCADE HUB
          </a>
        `;
      } else {
        summary.innerHTML += `
          <div style="font-size:13px; color:var(--live-muted); font-weight:800;">
            Reviewing Top Questions on the Projector... Your teacher will unlock the Hub shortly!
          </div>
        `;
      }
      box.appendChild(summary);
      container.appendChild(box);
      return;
    }

    // LEADERBOARD STAGE ON IPAD
    if (room.phase === "leaderboard") {
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.padding = "28px 18px";
      box.appendChild(createCompanionElement(petId, 72));
      const d = document.createElement("div");
      d.innerHTML = `
        <h2 style="margin:12px 0 4px; font-family:Orbitron,sans-serif; color:#fde047;">
          CURRENT RANK: #${escapeHtml(myPlayer?.rank || "-")}
        </h2>
        <div style="font-size:18px; font-weight:900;">${escapeHtml(myPlayer?.score || 0)} Points</div>
        <div style="font-size:13px; color:var(--live-muted); margin-top:8px;">Get ready for the next item!</div>
      `;
      box.appendChild(d);
      container.appendChild(box);
      return;
    }

    if (!item) return;

    // SLIDE INTERLUDE STAGE ("Eyes on the Big Screen!" + equipped Safari Pokemon)
    if (item.type === "slide" || room.phase === "slide") {
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.padding = "34px 20px";
      box.appendChild(createCompanionElement(petId, 96));
      const txt = document.createElement("div");
      txt.innerHTML = `
        <h2 style="margin:14px 0 6px; font-family:Orbitron,sans-serif; color:var(--live-accent);">
          EYES ON THE BIG SCREEN!
        </h2>
        <div style="font-size:17px; font-weight:900;">${escapeHtml(item.title || item.prompt || "Lesson Slide")}</div>
        <p style="font-size:13.5px; color:var(--live-muted); margin-top:8px;">
          Listen carefully — the next interactive challenge is coming right up!
        </p>
      `;
      box.appendChild(txt);
      container.appendChild(box);
      return;
    }

    // REVEAL STAGE ON IPAD
    if (room.phase === "reveal") {
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.padding = "28px 18px";

      const isScored = SCORED_TYPES.has(item.type);
      if (!myAnswer) {
        box.appendChild(createLivePixelIconCanvas("clock", 4));
        const d = document.createElement("div");
        d.innerHTML = `<h2 style="font-family:Orbitron,sans-serif; color:#94a3b8;">TIME UP</h2>
          <p style="color:var(--live-muted);">No response submitted for this item. Stay ready for the next one!</p>`;
        box.appendChild(d);
      } else if (isScored) {
        const ok = Boolean(myAnswer.is_correct);
        box.appendChild(createLivePixelIconCanvas(ok ? "check" : "cross", 4));
        const d = document.createElement("div");
        d.innerHTML = `
          <h2 style="margin:10px 0 4px; font-family:Orbitron,sans-serif; color:${ok ? "#4ade80" : "#f87171"};">
            ${ok ? `CORRECT! +${myAnswer.points_awarded || 0} PTS` : "NOT QUITE!"}
          </h2>
          <div style="font-size:15px; font-weight:800; color:var(--live-muted);">
            Total Score: ${myPlayer?.score || 0} pts ${
              (myPlayer?.streak || 0) >= 2 ? `| ${myPlayer.streak}x Streak!` : ""
            }
          </div>
        `;
        box.appendChild(d);
      } else {
        box.appendChild(createLivePixelIconCanvas("check", 4));
        const d = document.createElement("div");
        d.innerHTML = `<h2 style="font-family:Orbitron,sans-serif; color:#38bdf8;">RESPONSE SHARED!</h2>
          <p style="color:var(--live-muted);">Check out the class results on the projector screen.</p>`;
        box.appendChild(d);
      }
      container.appendChild(box);
      return;
    }

    // BRAINSTORM PHASE 2: CLASS VOTING (UP TO 2 VOTES)
    if (room.phase === "voting" && item.type === "brainstorm") {
      const myVotes = Array.isArray(snap.my_votes) ? snap.my_votes : [];
      const ideas = snap.aggregates?.ideas || [];
      const votesLeft = Math.max(0, 2 - myVotes.length);

      const panel = document.createElement("div");
      panel.className = "live-panel";
      panel.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <strong style="font-family:Orbitron,sans-serif;">VOTE FOR TOP CLASS IDEAS</strong>
          <span class="live-brand-pill" style="border-color:#fde047; color:#fde047;">
            VOTES LEFT: ${votesLeft} / 2
          </span>
        </div>
      `;

      const wall = document.createElement("div");
      wall.className = "live-cards-wall";
      ideas.forEach((idea) => {
        const voted = myVotes.some((v) => String(v).toLowerCase() === String(idea.id).toLowerCase());
        const card = document.createElement("button");
        card.type = "button";
        card.className = `live-idea-card ${voted ? "is-voted" : ""}`;
        card.style.textAlign = "left";
        card.style.cursor = "pointer";
        card.innerHTML = `
          ${idea.group ? `<div style="font-size:11px; font-weight:900; color:var(--live-accent);">${escapeHtml(idea.group)}</div>` : ""}
          <div class="live-idea-text">${escapeHtml(idea.text)}</div>
          <div class="live-idea-meta">
            <span>${voted ? "[VOTED - TAP TO UNDO]" : "[TAP TO VOTE]"}</span>
            <strong>${idea.votes_count}</strong>
          </div>
        `;
        card.addEventListener("click", () => castBrainstormVote(idea.id));
        wall.appendChild(card);
      });
      panel.appendChild(wall);
      container.appendChild(panel);
      return;
    }

    // ALREADY LOCKED IN FOR CURRENT QUESTION
    if (myAnswer?.locked_in) {
      const box = document.createElement("div");
      box.className = "live-panel";
      box.style.textAlign = "center";
      box.style.padding = "32px 20px";
      box.appendChild(createCompanionElement(petId, 72));
      const d = document.createElement("div");
      d.innerHTML = `
        <h2 style="margin:12px 0 6px; font-family:Orbitron,sans-serif; color:#38bdf8;">ANSWER LOCKED IN!</h2>
        <p style="color:var(--live-muted); font-size:14px;">
          Waiting for classmates to finish before reveal...
        </p>
      `;
      box.appendChild(d);
      container.appendChild(box);
      return;
    }

    // ACTIVE INTERACTIVE QUESTION INPUT STAGE
    // Header prompt card (respects mirror_on_ipad)
    const headCard = document.createElement("div");
    headCard.className = "live-panel";
    headCard.style.padding = "14px 16px";
    headCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:900; color:var(--live-accent); letter-spacing:0.08em; text-transform:uppercase;">
        ITEM ${room.current_index + 1} / ${room.total_items} — ${escapeHtml(item.type.replace("_", " "))}
      </div>
      <div style="font-size:18px; font-weight:900; margin-top:4px;">
        ${
          item.mirrored && item.prompt
            ? escapeHtml(item.prompt)
            : "Look at the Big Classroom Screen for the Question!"
        }
      </div>
    `;
    if (item.mirrored && item.image_url && item.type !== "pin_answer" && item.type !== "drop_pin") {
      const imgWrap = document.createElement("div");
      imgWrap.className = "live-stage-media";
      const img = document.createElement("img");
      img.src = item.image_url;
      img.style.maxHeight = "190px";
      img.alt = "";
      imgWrap.appendChild(img);
      headCard.appendChild(imgWrap);
    }
    container.appendChild(headCard);

    // 1.2-Second Anti-Mash Guard on Scored Formats
    const serverOffsetMs = (Number(snap.server_now_ms) || Date.now()) - Date.now();
    const elapsedMs = Date.now() + serverOffsetMs - (Number(room.phase_started_ms) || 0);
    const guardRemainingMs = SCORED_TYPES.has(item.type) ? Math.max(0, 1250 - elapsedMs) : 0;

    const inputWrap = document.createElement("div");
    inputWrap.className = "live-panel";

    if (guardRemainingMs > 40) {
      const guardBanner = document.createElement("div");
      guardBanner.style.padding = "10px";
      guardBanner.style.marginBottom = "10px";
      guardBanner.style.borderRadius = "8px";
      guardBanner.style.background = "rgba(234, 179, 8, 0.2)";
      guardBanner.style.border = "1.5px solid #fde047";
      guardBanner.style.textAlign = "center";
      guardBanner.style.fontWeight = "900";
      guardBanner.style.fontSize = "13px";
      guardBanner.style.color = "#fef08a";
      guardBanner.textContent = "READ CAREFULLY... UNLOCKING CONTROLS (1.2s)";
      inputWrap.appendChild(guardBanner);
      inputWrap.style.pointerEvents = "none";
      inputWrap.style.opacity = "0.65";

      state.antiMashTimer = setTimeout(() => {
        guardBanner.remove();
        inputWrap.style.pointerEvents = "";
        inputWrap.style.opacity = "";
      }, guardRemainingMs);
    }

    renderInputControlForItem(item, inputWrap);
    container.appendChild(inputWrap);
  }

  function renderInputControlForItem(item, hostEl) {
    if (item.type === "quiz" || item.type === "poll") {
      const multi = item.type === "quiz" && Boolean(item.multi_select);
      const selected = new Set();

      if (multi) {
        const note = document.createElement("div");
        note.style.fontSize = "13px";
        note.style.fontWeight = "800";
        note.style.color = "#fde047";
        note.style.marginBottom = "10px";
        note.textContent = "MULTI-SELECT: Tap all correct options, then tap Lock In Answer!";
        hostEl.appendChild(note);
      }

      const grid = document.createElement("div");
      grid.className = "live-options-grid";
      (item.options || []).forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `live-choice-btn live-choice-${idx % 6}`;
        btn.appendChild(createChoiceShapeCanvas(idx, 36));
        const span = document.createElement("span");
        span.textContent = item.mirrored ? optText : `Option ${idx + 1}`;
        btn.appendChild(span);

        btn.addEventListener("click", () => {
          if (!multi) {
            if (item.type === "poll") submitAnswer({ index: idx });
            else submitAnswer({ selected: [idx] });
            return;
          }
          if (selected.has(idx)) selected.delete(idx);
          else selected.add(idx);
          btn.classList.toggle("is-selected", selected.has(idx));
        });
        grid.appendChild(btn);
      });
      hostEl.appendChild(grid);

      if (multi) {
        const subBtn = document.createElement("button");
        subBtn.type = "button";
        subBtn.className = "live-btn live-btn-success";
        subBtn.style.width = "100%";
        subBtn.style.marginTop = "12px";
        subBtn.style.padding = "14px";
        subBtn.style.fontSize = "16px";
        subBtn.textContent = "Lock In Selected Options";
        subBtn.addEventListener("click", () => {
          if (selected.size === 0) {
            notify("Select at least one option first.");
            return;
          }
          submitAnswer({ selected: [...selected].sort((a, b) => a - b) });
        });
        hostEl.appendChild(subBtn);
      }
      return;
    }

    if (item.type === "true_false") {
      const grid = document.createElement("div");
      grid.className = "live-options-grid";
      [
        { label: "True", idx: 0, cls: "live-choice-3", icon: "check" },
        { label: "False", idx: 1, cls: "live-choice-0", icon: "cross" }
      ].forEach((spec) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `live-choice-btn ${spec.cls}`;
        btn.style.minHeight = "110px";
        btn.style.fontSize = "26px";
        btn.appendChild(createLivePixelIconCanvas(spec.icon, 3));
        const sp = document.createElement("span");
        sp.textContent = spec.label;
        btn.appendChild(sp);
        btn.addEventListener("click", () => submitAnswer({ index: spec.idx }));
        grid.appendChild(btn);
      });
      hostEl.appendChild(grid);
      return;
    }

    if (
      item.type === "type_answer" ||
      item.type === "word_cloud" ||
      item.type === "brainstorm" ||
      item.type === "open_ended"
    ) {
      const maxLen =
        item.type === "type_answer"
          ? 20
          : item.type === "word_cloud"
            ? 25
            : item.type === "brainstorm"
              ? 120
              : 200;

      const form = document.createElement("form");
      form.style.display = "flex";
      form.style.flexDirection = "column";
      form.style.gap = "10px";

      const isMultiline = maxLen > 30;
      const inputEl = document.createElement(isMultiline ? "textarea" : "input");
      if (isMultiline) {
        inputEl.rows = 3;
        inputEl.className = "live-textarea";
      } else {
        inputEl.type = "text";
        inputEl.className = "live-input";
        inputEl.style.fontSize = "20px";
      }
      inputEl.maxLength = maxLen;
      inputEl.placeholder = `Type your response (max ${maxLen} chars, kind words only, no emojis)...`;

      const countEl = document.createElement("div");
      countEl.style.fontSize = "12px";
      countEl.style.textAlign = "right";
      countEl.style.color = "var(--live-muted)";
      countEl.textContent = `0 / ${maxLen}`;
      inputEl.addEventListener("input", () => {
        countEl.textContent = `${inputEl.value.length} / ${maxLen}`;
      });

      const sub = document.createElement("button");
      sub.type = "submit";
      sub.className = "live-btn live-btn-success";
      sub.style.padding = "13px";
      sub.style.fontSize = "16px";
      sub.textContent = "Submit Response";

      form.append(inputEl, countEl, sub);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const txt = inputEl.value.trim();
        if (!txt) return;
        submitAnswer({ text: txt });
      });
      hostEl.appendChild(form);
      return;
    }

    if (item.type === "puzzle") {
      const tiles = (item.shuffled_items || item.items || []).slice();
      let swapIdx = null;

      const help = document.createElement("div");
      help.style.fontSize = "13px";
      help.style.color = "var(--live-muted)";
      help.style.marginBottom = "10px";
      help.textContent = "Tap two tiles to swap them, or use the Up / Down arrows, then tap Submit Order:";
      hostEl.appendChild(help);

      const listEl = document.createElement("div");
      listEl.className = "live-puzzle-list";
      hostEl.appendChild(listEl);

      function paintTiles() {
        listEl.innerHTML = "";
        tiles.forEach((txt, idx) => {
          const row = document.createElement("div");
          row.className = `live-puzzle-tile ${swapIdx === idx ? "is-swap-active" : ""}`;

          const lbl = document.createElement("span");
          lbl.style.flex = "1";
          lbl.textContent = `${idx + 1}. ${txt}`;
          lbl.addEventListener("click", () => {
            if (swapIdx === null) {
              swapIdx = idx;
            } else if (swapIdx === idx) {
              swapIdx = null;
            } else {
              const tmp = tiles[swapIdx];
              tiles[swapIdx] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
            }
            paintTiles();
          });

          const arrows = document.createElement("div");
          arrows.style.display = "flex";
          arrows.style.gap = "6px";

          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "live-btn";
          upBtn.style.padding = "5px 8px";
          upBtn.disabled = idx === 0;
          upBtn.appendChild(createLivePixelIconCanvas("arrow_up", 2));
          upBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (idx > 0) {
              const tmp = tiles[idx - 1];
              tiles[idx - 1] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
              paintTiles();
            }
          });

          const dnBtn = document.createElement("button");
          dnBtn.type = "button";
          dnBtn.className = "live-btn";
          dnBtn.style.padding = "5px 8px";
          dnBtn.disabled = idx === tiles.length - 1;
          dnBtn.appendChild(createLivePixelIconCanvas("arrow_down", 2));
          dnBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (idx < tiles.length - 1) {
              const tmp = tiles[idx + 1];
              tiles[idx + 1] = tiles[idx];
              tiles[idx] = tmp;
              swapIdx = null;
              paintTiles();
            }
          });

          arrows.append(upBtn, dnBtn);
          row.append(lbl, arrows);
          listEl.appendChild(row);
        });
      }
      paintTiles();

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success";
      sub.style.width = "100%";
      sub.style.marginTop = "12px";
      sub.style.padding = "14px";
      sub.style.fontSize = "16px";
      sub.textContent = "Lock In Tile Order";
      sub.addEventListener("click", () => submitAnswer({ order: tiles.slice() }));
      hostEl.appendChild(sub);
      return;
    }

    if (item.type === "slider") {
      const sliderHost = document.createElement("div");
      sliderHost.style.display = "flex";
      sliderHost.style.justifyContent = "center";
      const ctrl = mountInteractiveSliderCanvas(sliderHost, {
        min: item.min,
        max: item.max,
        step: item.step,
        unit: item.unit,
        disabled: false
      });
      hostEl.appendChild(sliderHost);

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success";
      sub.style.width = "100%";
      sub.style.marginTop = "12px";
      sub.style.padding = "14px";
      sub.style.fontSize = "16px";
      sub.textContent = "Lock In Slider Value";
      sub.addEventListener("click", () => submitAnswer({ value: ctrl.getValue() }));
      hostEl.appendChild(sub);
      return;
    }

    if (item.type === "pin_answer" || item.type === "drop_pin") {
      const pinHost = document.createElement("div");
      pinHost.style.display = "flex";
      pinHost.style.justifyContent = "center";
      let chosen = null;

      const sub = document.createElement("button");
      sub.type = "button";
      sub.className = "live-btn live-btn-success";
      sub.style.width = "100%";
      sub.style.marginTop = "12px";
      sub.style.padding = "14px";
      sub.style.fontSize = "16px";
      sub.disabled = true;
      sub.textContent = "Tap the Image Above to Place Your Pin";

      mountInteractivePinCanvas(pinHost, {
        imageUrl: item.image_url,
        interactive: true,
        onSelect: (pt) => {
          chosen = pt;
          sub.disabled = false;
          sub.textContent = "Confirm & Drop Pin";
        }
      });

      sub.addEventListener("click", () => {
        if (!chosen) return;
        submitAnswer({ x: chosen.x, y: chosen.y });
      });

      hostEl.append(pinHost, sub);
      return;
    }

    if (item.type === "scale_nps") {
      const ends = document.createElement("div");
      ends.style.display = "flex";
      ends.style.justifyContent = "space-between";
      ends.style.fontSize = "13px";
      ends.style.fontWeight = "800";
      ends.style.color = "var(--live-muted)";
      ends.style.marginBottom = "12px";
      ends.innerHTML = `<span>${item.min}: ${escapeHtml(item.low_label)}</span><span>${item.max}: ${escapeHtml(
        item.high_label
      )}</span>`;
      hostEl.appendChild(ends);

      const row = document.createElement("div");
      row.className = "live-scale-row";
      for (let v = item.min; v <= item.max; v += 1) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "live-scale-btn";
        b.textContent = String(v);
        b.addEventListener("click", () => submitAnswer({ value: v }));
        row.appendChild(b);
      }
      hostEl.appendChild(row);
    }
  }

  return {
    async mount(initialPin = "") {
      if (initialPin && /^\d{6}$/.test(initialPin)) {
        await joinRoomByPin(initialPin);
        return;
      }
      // Check if an active Live session already targets this student's class
      try {
        const res = await fetch("/api/live/active", { credentials: "same-origin" });
        const data = await res.json();
        if (data?.active && data?.room?.pin) {
          await joinRoomByPin(data.room.pin);
          return;
        }
      } catch {
        // Fall through to manual PIN entry
      }
      renderPinJoinForm();
    },
    destroy() {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
