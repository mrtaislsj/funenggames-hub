import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  CLASS_PET_CONFIG,
  CLASS_PET_COSTUMES,
  CLASS_PET_HABITATS,
  CLASS_PET_ITEMS,
  CLASS_PET_STAGES,
  SECRET_PET_STAGE_SPRITE
} from "../lib/pet-catalog.js";
import { resetRateLimitStateForTests } from "../lib/rate-limit.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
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

async function get(path, cookie) {
  return exports.default.fetch(new Request(`${ORIGIN}${path}`, { headers: { Cookie: cookie } }));
}

function readPngHeader(uint8) {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A, followed by IHDR length(4), 'IHDR'(4), width(4), height(4), bitDepth(1), colorType(1)
  expect(uint8[0]).toBe(0x89);
  expect(uint8[1]).toBe(0x50);
  expect(uint8[2]).toBe(0x4e);
  expect(uint8[3]).toBe(0x47);
  const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
  return {
    width: dv.getUint32(16, false),
    height: dv.getUint32(20, false),
    bitDepth: uint8[24],
    colorType: uint8[25],
    byteLength: uint8.byteLength
  };
}

describe("Class Pet 32-Bit Graphics, Zero-Emoji Discipline & Sanctuary API", () => {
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
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points) VALUES
       ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 1200),
       ('slsj23003', '20160601', 'Bob', 'Bob Lee', '3A', 5, 'student', 200),
       ('teacher1', 'adminpass', 'Mr Tai', 'Michael Tai', '4A', 0, 'admin', 500)`
    ).run();
    const cookie = await loginAs("slsj23002", "20160512");
    await get("/api/pet", cookie);
    for (const tbl of ["class_pets", "class_pet_logs", "class_pet_unlocks", "pet_weekly_care", "pet_weekly_winners"]) {
      await env.DB.prepare(`DELETE FROM ${tbl}`).run();
    }
  });

  it("serves authentic 32-bit RGBA PNG assets for all 5 evolution sheets, habitats, costumes, and pantry items", async () => {
    expect(CLASS_PET_CONFIG.assetVersion).toBe(4);

    // 1. 5 Evolution stages + 6-frame 960x160 animation sprite sheets
    for (const st of CLASS_PET_STAGES) {
      expect(st.spriteSheet).toContain("?v=4");
      const sheetRes = await exports.default.fetch(new Request(`${ORIGIN}${st.spriteSheet}`));
      expect(sheetRes.status).toBe(200);
      const sheetHdr = readPngHeader(new Uint8Array(await sheetRes.arrayBuffer()));
      expect(sheetHdr.width).toBe(960);
      expect(sheetHdr.height).toBe(160);
      expect(sheetHdr.bitDepth).toBe(8);
      expect(sheetHdr.colorType).toBe(6); // 32-bit RGBA
      expect(sheetHdr.byteLength).toBeGreaterThan(20_000);

      for (const url of [st.idleSprite, st.happySprite]) {
        const res = await exports.default.fetch(new Request(`${ORIGIN}${url}`));
        expect(res.status).toBe(200);
        const hdr = readPngHeader(new Uint8Array(await res.arrayBuffer()));
        expect(hdr.width).toBe(160);
        expect(hdr.height).toBe(160);
        expect(hdr.colorType).toBe(6);
      }
    }

    // 2. 5 Widescreen 960x540 Retina 32-bit Habitat Panoramas
    const habUrls = CLASS_PET_HABITATS.flatMap((h) => (h.soggyImage ? [h.image, h.soggyImage] : [h.image]));
    expect(habUrls).toHaveLength(5);
    for (const url of habUrls) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${url}`));
      expect(res.status).toBe(200);
      const hdr = readPngHeader(new Uint8Array(await res.arrayBuffer()));
      expect(hdr.width).toBe(960);
      expect(hdr.height).toBe(540);
      expect(hdr.byteLength).toBeGreaterThan(200_000);
    }

    // 3. 6 Pantry Items + Petting Hand + 5 Costumes
    for (const it of CLASS_PET_ITEMS) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${it.image}`));
      expect(res.status).toBe(200);
      const hdr = readPngHeader(new Uint8Array(await res.arrayBuffer()));
      expect(hdr.width).toBe(128);
      expect(hdr.height).toBe(128);
      expect(hdr.colorType).toBe(6);
      expect(hdr.byteLength).toBeGreaterThan(4_000);
    }

    for (const c of CLASS_PET_COSTUMES) {
      const url = c.image || c.previewImage;
      expect(url).toBeTruthy();
      const res = await exports.default.fetch(new Request(`${ORIGIN}${url}`));
      expect(res.status).toBe(200);
      const hdr = readPngHeader(new Uint8Array(await res.arrayBuffer()));
      expect(hdr.colorType).toBe(6);
      expect(hdr.byteLength).toBeGreaterThan(3_500);
    }

    // 4. Secret higher-level evolution badge PNG
    const secretRes = await exports.default.fetch(new Request(`${ORIGIN}${SECRET_PET_STAGE_SPRITE}`));
    expect(secretRes.status).toBe(200);
    const secretHdr = readPngHeader(new Uint8Array(await secretRes.arrayBuffer()));
    expect(secretHdr.width).toBe(160);
    expect(secretHdr.height).toBe(160);
    expect(secretHdr.colorType).toBe(6);
    expect(secretHdr.byteLength).toBeGreaterThan(10_000);
  });

  it("emits zero Unicode emojis and zero SVG markup across /api/pet state, care, piggy bank unlocks, and teacher actions", async () => {
    const aliceCookie = await loginAs("slsj23002", "20160512");
    const adminCookie = await loginAs("teacher1", "adminpass");

    const initBody = await (await get("/api/pet", aliceCookie)).json();
    expect(initBody.ok).toBe(true);
    expect(initBody.pet.stage.id).toBe("egg");
    expect(initBody.pet.mood.icon).toBeTruthy();
    expect(initBody.pet.mood.emoji).toBe("");

    // Higher-level evolutions (Lv.2 - Lv.5) must be kept completely secret when at Lv.1
    expect(initBody.pet.stage.nextStage.title).toBe("???");
    expect(initBody.stages[0].title).toBe("Mystery Egg");
    for (let s = 1; s < initBody.stages.length; s += 1) {
      expect(initBody.stages[s].isSecret).toBe(true);
      expect(initBody.stages[s].title).toBe("???");
      expect(initBody.stages[s].idleSprite).toBe(SECRET_PET_STAGE_SPRITE);
      expect(initBody.stages[s].spriteSheet).toBe("");
    }

    // Free spring water
    const waterRes = await post("/api/pet/care", aliceCookie, { itemId: "pet_water" });
    expect(waterRes.status).toBe(200);
    const waterBody = await waterRes.json();
    expect(waterBody.points).toBe(1200);
    expect(waterBody.pet.xp).toBe(2);

    // Golden Grammar Apple (120 coins, +60 XP, maxes all meters)
    const appleRes = await post("/api/pet/care", aliceCookie, { itemId: "golden_apple" });
    expect(appleRes.status).toBe(200);
    const appleBody = await appleRes.json();
    expect(appleBody.points).toBe(1080);
    expect(appleBody.pet.vitals).toEqual({ hunger: 100, happiness: 100, energy: 100 });

    // Donate 650 coins -> unlocks Pixel Sunglasses (250), HK Red Minibus Sign (500), Deep-Sea Shark Tank (600)
    const donateRes = await post("/api/pet/donate", aliceCookie, { amount: 650 });
    expect(donateRes.status).toBe(200);
    const donateBody = await donateRes.json();
    expect(donateBody.newlyUnlocked.map((u) => u.id).sort()).toEqual([
      "minibus_sign",
      "pixel_sunglasses",
      "shark_tank"
    ]);

    // Equip unlocked habitat & costume
    const equipRes = await post("/api/pet/equip", aliceCookie, {
      habitatId: "shark_tank",
      costumeId: "pixel_sunglasses"
    });
    expect(equipRes.status).toBe(200);
    const equipBody = await equipRes.json();
    expect(equipBody.pet.equippedHabitat).toBe("shark_tank");
    expect(equipBody.pet.equippedCostume).toBe("pixel_sunglasses");

    // Teacher boosts XP to evolve & crowns Best Carer
    const boostRes = await post("/api/pet/admin", adminCookie, {
      action: "boost_xp",
      className: "4A",
      amount: 150
    });
    expect(boostRes.status).toBe(200);
    const boostBody = await boostRes.json();
    expect(boostBody.pet.stage.id).toBe("blob");
    // Once evolved to Lv.2, Lv.2 is revealed while Lv.3-Lv.5 remain secret!
    expect(boostBody.stages[1].isSecret).toBeUndefined();
    expect(boostBody.stages[1].title).toBe("Baby Blob");
    expect(boostBody.stages[2].isSecret).toBe(true);
    expect(boostBody.stages[2].title).toBe("???");

    const crownRes = await post("/api/pet/admin", adminCookie, {
      action: "crown_now",
      className: "4A"
    });
    expect(crownRes.status).toBe(200);
    const finalBody = await crownRes.json();
    expect(finalBody.crownedWinner.displayName).toBe("Alice");

    // Audit entire serialized JSON response for zero Unicode emojis and zero SVG tags
    const rawJson = JSON.stringify(finalBody);
    const svgRe = new RegExp("<" + "svg\\b", "gi");
    expect([...rawJson.matchAll(/\p{Extended_Pictographic}/gu)]).toHaveLength(0);
    expect([...rawJson.matchAll(svgRe)]).toHaveLength(0);
  });
});
