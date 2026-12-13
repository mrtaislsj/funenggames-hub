import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { EMOJI_REGEX, containsUnicodeEmoji } from "../public/padlet/padlet-profanity.js";
import {
  FISHING_CONFIG,
  FISHING_LOCATIONS,
  FISHING_RARITIES,
  FISHING_RODS
} from "../lib/fishing-catalog.js";
import {
  LINE_NODE_COUNT,
  ROD_NODE_COUNT,
  STAGE_W,
  WAVE_NODE_COUNT,
  computeBallisticCastPlan,
  computeDynamicLinePoints,
  createFishingPhysicsWorld,
  createWaveMesh,
  solveTwoBoneIK
} from "../public/hub/fishing-physics.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function fetchStaticText(path) {
  const res = await exports.default.fetch(new Request(`${ORIGIN}${path}`));
  expect(res.status).toBe(200);
  return res.text();
}

describe("Fishing Zone 32-Bit Physics, Casting, Bite Choreography & Hygiene", () => {
  it("enforces zero Unicode emojis and zero <svg> elements across all new/modified Fishing modules", async () => {
    const modulePaths = [
      "/hub/fishing-zone.js",
      "/hub/fishing-physics.js",
      "/hub/fishing-renderer.js",
      "/hub/fishing-audio.js"
    ];

    for (const modPath of modulePaths) {
      const src = await fetchStaticText(modPath);
      expect(src.length).toBeGreaterThan(200);
      expect(containsUnicodeEmoji(src), `Emoji detected in ${modPath}`).toBe(false);
      expect(EMOJI_REGEX.test(src), `Pictograph detected in ${modPath}`).toBe(false);
      expect(/<\s*svg\b/i.test(src), `Forbidden <svg> tag in ${modPath}`).toBe(false);
    }

    // Verify synced fishing.mid binary asset is served cleanly
    const midiRes = await exports.default.fetch(new Request(`${ORIGIN}/hub/assets/audio/fishing.mid`));
    expect(midiRes.status).toBe(200);
    const midiBuf = await midiRes.arrayBuffer();
    expect(midiBuf.byteLength).toBeGreaterThan(10000);
    const header = new Uint8Array(midiBuf, 0, 4);
    // Standard MIDI File "MThd" magic bytes
    expect(Array.from(header)).toEqual([0x4d, 0x54, 0x68, 0x64]);
  });

  it("propagates and damps impulses stably across the 80-node 1D spring-damper wave mesh", () => {
    const mesh = createWaveMesh();
    expect(mesh.nodeCount).toBe(WAVE_NODE_COUNT);
    expect(WAVE_NODE_COUNT).toBe(80);

    mesh.disturb(0.5, 16, 3);
    expect(mesh.velocities[40]).toBeGreaterThan(10);
    expect(mesh.heights[10]).toBe(0);

    // Advance 25 frames (~0.4s) and verify waves propagate outward to neighbors
    for (let i = 0; i < 25; i += 1) {
      mesh.step(1 / 60);
    }
    let nonZeroNeighbors = 0;
    for (let idx = 20; idx <= 60; idx += 1) {
      expect(Number.isFinite(mesh.heights[idx])).toBe(true);
      if (Math.abs(mesh.heights[idx]) > 0.001) nonZeroNeighbors += 1;
    }
    expect(nonZeroNeighbors).toBeGreaterThan(15);

    // Advance 4 seconds and verify spring-damper energy decays toward calm equilibrium
    for (let i = 0; i < 240; i += 1) {
      mesh.step(1 / 60);
    }
    const maxResidual = Math.max(...Array.from(mesh.heights, (h) => Math.abs(h)));
    expect(maxResidual).toBeLessThan(0.5);
  });

  it("solves 2-bone analytical inverse kinematics without NaN or over-extension", () => {
    // Reachable target
    const arm1 = solveTwoBoneIK(58, 125, 68, 130, 10.5, 10.5, 1);
    const d1 = Math.hypot(arm1.elbow.x - arm1.shoulder.x, arm1.elbow.y - arm1.shoulder.y);
    const d2 = Math.hypot(arm1.hand.x - arm1.elbow.x, arm1.hand.y - arm1.elbow.y);
    expect(d1).toBeCloseTo(10.5, 2);
    expect(d2).toBeCloseTo(10.5, 2);
    expect(arm1.hand.x).toBeCloseTo(68, 2);
    expect(arm1.hand.y).toBeCloseTo(130, 2);

    // Out-of-reach target clamps cleanly to max arm span
    const armFar = solveTwoBoneIK(58, 125, 200, 125, 10.5, 10.5, 1);
    const span = Math.hypot(armFar.hand.x - armFar.shoulder.x, armFar.hand.y - armFar.shoulder.y);
    expect(Number.isFinite(armFar.elbow.x)).toBe(true);
    expect(span).toBeLessThanOrEqual(21);
  });

  it("executes the full Wind-Up -> Whip Snap -> Unfurling Flight -> Splashdown line casting sequence", () => {
    const events = [];
    const world = createFishingPhysicsWorld({
      onWindup: () => events.push("windup"),
      onCastWhoosh: (p, tier) => events.push(`whoosh:${tier}:${p > 0.2}`),
      onSplashdown: () => events.push("splashdown")
    });

    world.configureLoadout({
      location: FISHING_LOCATIONS[0],
      rod: FISHING_RODS[2] // Tier 3 Celestial Starlight Rod
    });

    expect(world.state.rodState.nodes.length).toBe(ROD_NODE_COUNT);
    expect(ROD_NODE_COUNT).toBe(12);

    // 1. Hold Cast to wind up & generate live trajectory arc
    expect(world.beginCastCharge()).toBe(true);
    expect(world.state.phase).toBe("charging");
    for (let i = 0; i < 20; i += 1) {
      world.step(1 / 60);
    }
    expect(world.state.castPlan).toBeTruthy();
    expect(world.state.castPlan.arcPoints.length).toBeGreaterThan(10);
    // Angler pulls rod back over shoulder during wind-up
    expect(world.state.rodState.baseAngle).toBeLessThan(-1.0);

    // 2. Release cast -> enters Whip Snap -> launches Ballistic Flight with 18-node unfurling line & Tier 3 star sparks
    expect(world.releaseCast()).toBe(true);
    expect(world.state.phase).toBe("whip");

    let sawFlying = false;
    let sawAerialWave = false;
    for (let i = 0; i < 80; i += 1) {
      world.step(1 / 60);
      if (world.state.phase === "flying") {
        sawFlying = true;
        expect(world.state.linePoints.length).toBe(LINE_NODE_COUNT);
        const midPt = world.state.linePoints[Math.floor(LINE_NODE_COUNT / 2)];
        const chordMidY = (world.state.rodState.tip.y + world.state.floatY) * 0.5;
        if (Math.abs(midPt.y - chordMidY) > 1.5) {
          sawAerialWave = true;
        }
      }
      if (world.state.phase === "waiting") break;
    }

    expect(sawFlying).toBe(true);
    expect(sawAerialWave).toBe(true);
    expect(world.state.phase).toBe("waiting");
    // Splashdown spawns crown droplets + 3 concentric surface ripples + wave mesh disturbance + Tier 3 star sparks
    expect(world.state.droplets.length).toBeGreaterThanOrEqual(12);
    expect(world.state.ripples.length).toBeGreaterThanOrEqual(3);
    expect(world.state.starSparks.length).toBeGreaterThan(0);
    expect(events).toContain("windup");
    expect(events).toContain("whoosh:3:true");
    expect(events).toContain("splashdown");

    // Quick-tap cast (< 150ms hold) also plays auto-windup backswing before whipping
    world.resetToIdle();
    world.beginCastCharge();
    world.step(0.03);
    world.releaseCast();
    expect(world.state.phase).toBe("auto_windup");
  });

  it("progresses through all 4 bite stages (Approach -> Nibble -> Dip -> Strike HIT! with 45ms hit-stop) and rod-synced battle + 0.35x breach", () => {
    const stagesSeen = new Set();
    let strikeCount = 0;
    let breachStarted = false;
    let breachDone = false;

    const world = createFishingPhysicsWorld({
      onRequestBite: () => {
        world.setPendingBite({
          fishId: "fish_mystic_test",
          rarity: FISHING_RARITIES.mystical
        });
      },
      onNibble: () => stagesSeen.add("nibble_sfx"),
      onDip: () => stagesSeen.add("dip_sfx"),
      onStrike: () => {
        strikeCount += 1;
      },
      onBreachStart: () => {
        breachStarted = true;
      },
      onBreachComplete: () => {
        breachDone = true;
      }
    });

    const tier2Rod = FISHING_RODS[1]; // Iso Carbon Pro 540: +6% zone, 87% thrash
    world.configureLoadout({
      location: FISHING_LOCATIONS[3],
      rod: tier2Rod
    });

    // Quick-tap cast through to splashdown
    world.beginCastCharge();
    world.step(0.02);
    world.releaseCast();

    let hitStopObserved = false;
    for (let frame = 0; frame < 420; frame += 1) {
      world.step(1 / 60);
      stagesSeen.add(world.state.phase);
      if (world.state.hitStopTimer > 0) {
        hitStopObserved = true;
        expect(world.state.hitStopTimer).toBeLessThanOrEqual(0.045);
        expect(world.state.hitBadgeTimer).toBeGreaterThan(0.5);
      }
      if (world.state.phase === "reeling") break;
    }

    expect(stagesSeen.has("waiting")).toBe(true);
    expect(stagesSeen.has("approach")).toBe(true);
    expect(stagesSeen.has("nibble")).toBe(true);
    expect(stagesSeen.has("nibble_sfx")).toBe(true);
    expect(stagesSeen.has("dip")).toBe(true);
    expect(stagesSeen.has("dip_sfx")).toBe(true);
    expect(stagesSeen.has("strike")).toBe(true);
    expect(strikeCount).toBe(1);
    expect(hitStopObserved).toBe(true);
    expect(world.state.phase).toBe("reeling");

    // Verify rod modifiers sync directly with tension gauge width (+6%) and thrash speed (87%)
    expect(world.state.zoneWidth).toBe(FISHING_RARITIES.mystical.zoneWidth + tier2Rod.zoneBonus);
    expect(world.state.zoneSpeed).toBeCloseTo(FISHING_RARITIES.mystical.zoneSpeed * tier2Rod.speedControl, 4);

    // Simulate skilled feathering keeping needle inside green zone until 100% catch -> 0.35x Slow-Motion Breach!
    for (let frame = 0; frame < 600; frame += 1) {
      const predictedPos = world.state.markerPos + world.state.markerVel * 0.16;
      world.setHoldingReel(predictedPos < world.state.zoneCenter);
      world.step(1 / 60);
      if (world.state.phase === "breaching") {
        expect(world.state.timeScale).toBeCloseTo(0.35, 3);
        expect(world.state.breachFish.active).toBe(true);
        break;
      }
    }
    expect(breachStarted).toBe(true);
    expect(world.state.phase).toBe("breaching");

    // Finish slow-motion breach leap
    for (let frame = 0; frame < 80; frame += 1) {
      world.step(1 / 60);
      if (breachDone) break;
    }
    expect(breachDone).toBe(true);
    expect(world.state.timeScale).toBe(1.0);
  });

  it("preserves all 5 biomes, 3 Mega Store rod tiers, 40-Coin admission, and 70 exclusive species catalog invariants", () => {
    expect(FISHING_CONFIG.admissionCoins).toBe(40);
    expect(FISHING_CONFIG.totalSpecies).toBe(70);
    expect(FISHING_LOCATIONS.length).toBe(5);
    expect(FISHING_RODS.length).toBe(3);

    const plan = computeBallisticCastPlan(80, 95, 0.8, 148);
    expect(plan.landingX).toBeGreaterThan(STAGE_W * 0.65);
    const catenary = computeDynamicLinePoints({
      x0: 80,
      y0: 95,
      x1: plan.landingX,
      y1: plan.landingY,
      phase: "waiting",
      time: 1.0
    });
    expect(catenary.length).toBe(LINE_NODE_COUNT);
  });

  it("preserves full D1 persistence across rod purchase, 40-Coin 1:30 admission, biome switch, bite, catch, and Profile Fish Display", async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        display_name TEXT NOT NULL,
        full_name TEXT NOT NULL,
        class TEXT NOT NULL,
        class_number INTEGER NOT NULL,
        role TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();

    await env.DB.prepare(
      `INSERT OR REPLACE INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES ('fish_tester', '20160505', 'Angler Kid', 'Angler Kid', '4A', 9, 'student', 200)`
    ).run();

    const loginRes = await exports.default.fetch(
      new Request(`${ORIGIN}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: "fish_tester", password: "20160505" })
      })
    );
    expect(loginRes.status).toBe(200);
    const cookie = loginRes.headers.get("Set-Cookie").split(";")[0];

    const postJson = async (path, body) => {
      const r = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          method: "POST",
          headers: { Cookie: cookie, "Content-Type": "application/json" },
          body: JSON.stringify(body)
        })
      );
      return { status: r.status, data: await r.json() };
    };

    // 1. Buy Tier 1 Jade Bamboo Splitter (40 coins)
    const buy = await postJson("/api/shop/buy", { itemId: "rod_bamboo" });
    expect(buy.status).toBe(200);
    expect(buy.data.ok).toBe(true);

    // 2. Pay 40-Coin admission to enter 1:30 session
    const enter = await postJson("/api/fishing/enter", {
      locationId: "loc_emerald_creek",
      rodId: "rod_bamboo"
    });
    expect(enter.status).toBe(200);
    expect(enter.data.ok).toBe(true);
    expect(enter.data.chargedCoins).toBe(40);
    expect(enter.data.activeSession.locationId).toBe("loc_emerald_creek");

    // 3. Switch mid-session to Starlight Coral Grotto
    const loadout = await postJson("/api/fishing/loadout", {
      locationId: "loc_abyssal_lagoon",
      rodId: "rod_bamboo"
    });
    expect(loadout.status).toBe(200);
    expect(loadout.data.activeSession.locationId).toBe("loc_abyssal_lagoon");

    // 4. Trigger bite & complete catch -> verify persisted to 70-species Fish Display
    const bite = await postJson("/api/fishing/bite", {});
    expect(bite.status).toBe(200);
    expect(bite.data.ok).toBe(true);
    expect(bite.data.bite.rarity).toBeTruthy();

    const caught = await postJson("/api/fishing/catch", { escaped: false });
    expect(caught.status).toBe(200);
    expect(caught.data.ok).toBe(true);
    expect(caught.data.escaped).toBe(false);
    expect(caught.data.fishDisplay.uniqueCount).toBe(1);
    expect(caught.data.fishDisplay.totalSpecies).toBe(70);

    // 5. Finish session cleanly
    const fin = await postJson("/api/fishing/finish", {});
    expect(fin.status).toBe(200);
    expect(fin.data.fishDisplay.uniqueCount).toBe(1);
  });
});
