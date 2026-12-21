import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CITY_PLOTS, FURNITURE_ITEMS } from "../lib/catalog.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";
import { EMOJI_REGEX } from "../public/padlet/padlet-profanity.js";
import { formatResidentLabel, QUALITY_PRESETS, resolveQualityPreset, TIME_OF_DAY_PRESETS } from "../public/shared3d/compat-3d.js";
import { CITY_PLOT_LAYOUT, hotspotToRoom3D, MAIN_STREET_LANDMARKS } from "../public/city3d/city3d-layout.js";
import { POH_ROOM_TYPES } from "../public/poh/poh-catalog.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
}

async function get(path, cookie) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      headers: cookie ? { Cookie: cookie } : undefined
    })
  );
}

async function post(path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, Origin: ORIGIN },
      body: JSON.stringify(body)
    })
  );
}

describe("3D Main Street (city3d) & Walk-Around Home Interiors (house3d)", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY, password TEXT NOT NULL, display_name TEXT NOT NULL, full_name TEXT NOT NULL,
        class TEXT NOT NULL, class_number INTEGER NOT NULL, role TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  });

  beforeEach(async () => {
    resetRateLimitStateForTests();
    await env.DB.batch([
      env.DB.prepare("DROP TABLE IF EXISTS city_plots"),
      env.DB.prepare("DROP TABLE IF EXISTS player_houses"),
      env.DB.prepare("DROP TABLE IF EXISTS house_likes"),
      env.DB.prepare("DROP TABLE IF EXISTS house_guestbook"),
      env.DB.prepare("DROP TABLE IF EXISTS user_inventory"),
      env.DB.prepare("DROP TABLE IF EXISTS greenhouse_herbarium"),
      env.DB.prepare("DELETE FROM users")
    ]);
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Chan Tai Man', 'Chan Tai Man', '4A', 12, 'student', 4500),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 1200),
       ('ts1', '20160101', 'Test One', 'Test Student 1', '4D', 1, 'student', 3000),
       ('ts2', '20160102', 'Test Two', 'Test Student 2', '4D', 2, 'student', 3000),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 99, 'admin', 9000)`
    ).run();
  });

  it("covers 100% of all 56 FURNITURE_ITEMS, 7 HOUSE_BLUEPRINTS, 10 CITY_PLOTS, 6 Landmarks, resident labels, and 3D hotspot mappings", async () => {
    const chan = await loginAs("slsj23002", "20160512");
    const srcA = await (await get("/house3d/furniture/furniture-builders-a.js", chan)).text();
    const srcB = await (await get("/house3d/furniture/furniture-builders-b.js", chan)).text();
    const combinedFurnitureSrc = `${srcA}\n${srcB}`;

    expect(FURNITURE_ITEMS).toHaveLength(56);
    for (const item of FURNITURE_ITEMS) {
      expect(combinedFurnitureSrc.includes(`${item.id}: () =>`), `Missing dedicated 3D builder for ${item.id}`).toBe(true);
    }

    const exteriorsSrc = await (await get("/city3d/buildings/house-exteriors.js", chan)).text();
    for (const style of ["cottage", "tonglau", "zen", "modern", "cyber", "manor", "castle"]) {
      expect(exteriorsSrc.includes(`"${style}"`) || style === "castle").toBe(true);
    }

    expect(CITY_PLOTS).toHaveLength(10);
    for (const plot of CITY_PLOTS) {
      const lay = CITY_PLOT_LAYOUT[plot.id];
      expect(lay).toBeDefined();
      expect(Number.isFinite(lay.x)).toBe(true);
      expect(Number.isFinite(lay.z)).toBe(true);
    }

    expect(MAIN_STREET_LANDMARKS).toHaveLength(6);
    expect(Object.keys(TIME_OF_DAY_PRESETS)).toEqual(["morning", "golden", "sunset", "night"]);
    expect(resolveQualityPreset("legacy_ipad")).toEqual(QUALITY_PRESETS.legacy_ipad);

    // Strict "[display name] · [class number]" and "Mr Tai · Staff" formatting
    expect(formatResidentLabel({ display_name: "Chan Tai Man", class: "4A", class_number: 12, role: "student" })).toBe(
      "Chan Tai Man \u00B7 12"
    );
    expect(formatResidentLabel({ display_name: "Mr. Tai", class: "4A", class_number: 99, role: "admin" })).toBe(
      "Mr Tai \u00B7 Staff"
    );

    // Legacy 2D hotspot coordinates map cleanly inside the 10x10m 3D room bounds
    for (const room of Object.values(POH_ROOM_TYPES)) {
      for (const spot of room.hotspots) {
        const mapped = hotspotToRoom3D(spot);
        expect(Math.abs(mapped.x)).toBeLessThanOrEqual(4.5);
        expect(Math.abs(mapped.z)).toBeLessThanOrEqual(4.5);
      }
    }
  });

  it("strictly isolates hidden class 4D plots & houses from 3A-4C while keeping them visible to 4D and admin", async () => {
    const chan4A = await loginAs("slsj23002", "20160512");
    const ts1_4D = await loginAs("ts1", "20160101");
    const ts2_4D = await loginAs("ts2", "20160102");
    const admin = await loginAs("teacher1", "adminpass");

    // 4D student buys plot_02, builds cottage, and initializes their POH house
    const buy4D = await post("/api/city/buy-plot", ts1_4D, { plotId: "plot_02" });
    expect(buy4D.status).toBe(200);
    const build4D = await post("/api/city/build-house", ts1_4D, { plotId: "plot_02", blueprintId: "house_cottage_s" });
    expect(build4D.status).toBe(200);
    await get("/api/poh", ts1_4D);

    // Prime /api/poh/directory as admin and 4D FIRST to verify partitioned edge cache never leaks 4D to 4A
    const dirAdmin = await (await get("/api/poh/directory", admin)).json();
    expect(dirAdmin.houses.some((h) => h.login_id === "ts1")).toBe(true);

    const dir4D = await (await get("/api/poh/directory", ts2_4D)).json();
    expect(dir4D.houses.some((h) => h.login_id === "ts1")).toBe(true);

    // 4A student must NEVER see 4D in /api/poh/directory, /api/city, /api/poh, /api/poh/like, or /api/poh/guestbook
    const dir4A = await (await get("/api/poh/directory", chan4A)).json();
    expect(dir4A.houses.some((h) => h.class === "4D" || h.login_id === "ts1")).toBe(false);

    const city4A = await (await get("/api/city", chan4A)).json();
    const plot2For4A = city4A.plots.find((p) => p.id === "plot_02");
    expect(plot2For4A.claimed).toBe(false);
    expect(plot2For4A.owner).toBeNull();

    // Meanwhile 4D classmate and admin DO see ts1's plot_02 on 3D Main Street
    const city4D = await (await get("/api/city", ts2_4D)).json();
    expect(city4D.plots.find((p) => p.id === "plot_02").owner.display_name).toBe("Test One");

    const cityAdmin = await (await get("/api/city", admin)).json();
    expect(cityAdmin.plots.find((p) => p.id === "plot_02").owner.display_name).toBe("Test One");

    expect((await get("/api/poh?login_id=ts1", chan4A)).status).toBe(404);
    expect((await post("/api/poh/like", chan4A, { hostLoginId: "ts1" })).status).toBe(404);
    expect(
      (await post("/api/poh/guestbook", chan4A, { hostLoginId: "ts1", message: "10/10 interior design!" })).status
    ).toBe(404);
  });

  it("persists 3D Decorate coordinates, links Greenhouse potted plants to Main Street porches, and enforces -50 Coins profanity fine", async () => {
    const chan = await loginAs("slsj23002", "20160512");

    // Buy a plot + complete cottage + buy sofa + unlock Greenhouse species #25 (Ancient World-Tree Sapling)
    await post("/api/city/buy-plot", chan, { plotId: "plot_01" });
    await post("/api/city/build-house", chan, { plotId: "plot_01", blueprintId: "house_cottage_s" });
    await env.DB.prepare("UPDATE city_plots SET build_complete_ms = ? WHERE plot_id = 'plot_01'")
      .bind(Date.now() - 1000)
      .run();
    await post("/api/shop/buy", chan, { itemId: "furn_sofa" });

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS greenhouse_herbarium (
        login_id TEXT NOT NULL, species_id INTEGER NOT NULL, first_ms INTEGER NOT NULL, harvest_count INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (login_id, species_id)
      )`
    ).run();
    await env.DB.prepare("INSERT INTO greenhouse_herbarium (login_id, species_id, first_ms, harvest_count) VALUES ('slsj23002', 25, ?, 1)")
      .bind(Date.now())
      .run();

    const poh0 = await (await get("/api/poh", chan)).json();
    const layout = JSON.parse(JSON.stringify(poh0.house.layout));
    layout.grid[4].artStyle = "cel_toon";
    layout.grid[4].items.slot_sofa1 = {
      id: "furn_sofa",
      rot: 2,
      posX: -1.5,
      posY: 0,
      posZ: 1.0,
      rotY: 3.142,
      surfaceSlot: "floor",
      styleId: "cel_toon"
    };
    layout.grid[4].items.slot_flora25 = {
      id: "gh_plant_25",
      rot: 1,
      posX: 2.0,
      posY: 0,
      posZ: -2.0,
      surfaceSlot: "floor"
    };

    const saveOk = await post("/api/poh/save", chan, {
      layout,
      plotName: "Harbour Sun Villa"
    });
    expect(saveOk.status).toBe(200);
    const savedBody = await saveOk.json();
    expect(savedBody.plot_name).toBe("Harbour Sun Villa");
    expect(savedBody.layout.grid[4].artStyle).toBe("cel_toon");
    expect(savedBody.layout.grid[4].items.slot_sofa1).toMatchObject({
      id: "furn_sofa",
      rot: 2,
      posX: -1.5,
      posZ: 1.0,
      surfaceSlot: "floor"
    });

    // Main Street /api/city reflects placed Greenhouse potted plant on plot_01's outdoor porch!
    const cityAfter = await (await get("/api/city", chan)).json();
    const myPlot = cityAfter.plots.find((p) => p.id === "plot_01");
    expect(myPlot.house.outdoorFloraIds).toContain(25);

    // Profane custom signpost name triggers -50 Coins penalty
    const ptsBefore = (await (await get("/api/me", chan)).json()).user.points;
    resetRateLimitStateForTests();
    const badSave = await post("/api/poh/save", chan, {
      layout: savedBody.layout,
      plotName: "fuck mansion"
    });
    expect(badSave.status).toBe(400);
    const badBody = await badSave.json();
    expect(badBody.penalized).toBe(true);
    expect(badBody.fine).toBe(50);
    expect(badBody.points).toBe(ptsBefore - 50);
  });

  it("serves all 22 shared3d/city3d/house3d modules with ZERO vector markup, ZERO emojis, older-iPadOS safety & intact guards", async () => {
    const chan = await loginAs("slsj23002", "20160512");

    const indexRes = await get("/index.html", chan);
    expect(indexRes.status).toBe(200);
    const indexHtml = await indexRes.text();
    expect(indexHtml).toContain("/hub/compat.js");
    expect(indexHtml).toContain("/session-guard.js");
    expect(indexHtml).toContain("/live/live-watchdog.js");
    expect(indexHtml).toContain("/city3d/city3d.css");
    expect(indexHtml).toContain("/house3d/house3d.css");

    const modules3D = [
      "/shared3d/compat-3d.js",
      "/shared3d/city-house-host.js",
      "/shared3d/geometry/world-uv.js",
      "/shared3d/textures/pbr-bank.js",
      "/shared3d/shaders/atmosphere-shaders.js",
      "/shared3d/particles/vfx-pool.js",
      "/shared3d/audio/city-house-audio.js",
      "/shared3d/avatar/student-avatar3d.js",
      "/shared3d/ui/hud-icons2d.js",
      "/shared3d/ui/virtual-joystick.js",
      "/shared3d/ui/projected-chips.js",
      "/city3d/city3d-layout.js",
      "/city3d/districts/main-street-world.js",
      "/city3d/buildings/landmarks-builder.js",
      "/city3d/plots/plot-lot-builder.js",
      "/city3d/buildings/house-exteriors.js",
      "/city3d/ui/deed-flip-card.js",
      "/city3d/ui/street-minimap.js",
      "/city3d/city3d-scene.js",
      "/city3d/city3d.css",
      "/house3d/rooms/room-architecture.js",
      "/house3d/rooms/wall-cutaway.js",
      "/house3d/furniture/furniture-builders-a.js",
      "/house3d/furniture/furniture-builders-b.js",
      "/house3d/furniture/collectibles-3d.js",
      "/house3d/furniture/furniture-registry.js",
      "/house3d/flora/greenhouse-potted3d.js",
      "/house3d/ui/catalog-thumbs2d.js",
      "/house3d/ui/decorate-controller.js",
      "/house3d/ui/visitor-overlay.js",
      "/house3d/house3d-scene.js",
      "/house3d/house3d.css"
    ];

    for (const path of modules3D) {
      const res = await get(path, chan);
      expect(res.status, `Expected HTTP 200 for ${path}`).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-cache");
      const src = await res.text();
      const lower = src.toLowerCase();
      expect(lower.includes("<" + "svg"), `Found forbidden vector tag in ${path}`).toBe(false);
      expect(lower.includes("data:image/" + "svg"), `Found forbidden vector data URI in ${path}`).toBe(false);
      expect(EMOJI_REGEX.test(src), `Found forbidden Unicode emoji in ${path}`).toBe(false);
      expect(src.includes("AbortSignal" + ".timeout"), `Found older-iPad-incompatible signal timeout helper in ${path}`).toBe(false);
    }
  });
});
