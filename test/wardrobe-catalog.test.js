import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_WARDROBE,
  getWardrobeRarity,
  WARDROBE_BY_ID,
  WARDROBE_ITEMS,
  WARDROBE_SLOTS
} from "../lib/wardrobe-catalog.js";
import {
  buyShopItem,
  ensureHubTables,
  equipShopItem,
  getUserProfile,
  saveWardrobeStyles
} from "../lib/db.js";

describe("wardrobe catalog expansion & 16-slot persistence", () => {
  beforeAll(async () => {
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
  });

  beforeEach(async () => {
    await env.DB.batch([
      env.DB.prepare("DROP TABLE IF EXISTS user_profiles"),
      env.DB.prepare("DROP TABLE IF EXISTS user_inventory"),
      env.DB.prepare("DROP TABLE IF EXISTS item_stock")
    ]);
    await env.DB.prepare("DELETE FROM users").run();
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES ('slsj23009', '20160512', 'Hero', 'Hero Chan', '4A', 9, 'student', 5000)`
    ).run();
  });

  it("defines all 16 slots with at least 30 unique items per category and valid themes/rarities", () => {
    expect(WARDROBE_SLOTS).toEqual([
      "hair",
      "head",
      "torso",
      "legs",
      "shoes",
      "waist",
      "full_outfit",
      "gloves",
      "neck",
      "eyewear",
      "facewear",
      "rings",
      "cape",
      "handheld",
      "shoulder",
      "aura"
    ]);
    expect(WARDROBE_ITEMS.length).toBeGreaterThanOrEqual(480);

    const seenIds = new Set();
    const validGroups = new Set(["clothing", "accessory", "flair", "hair"]);
    const validThemes = new Set(["medieval", "magic", "modern"]);
    const validRarities = new Set(["common", "uncommon", "rare", "epic", "legendary"]);
    const slotCounts = Object.fromEntries(WARDROBE_SLOTS.map((s) => [s, 0]));
    const themeCounts = { medieval: 0, magic: 0, modern: 0 };

    for (const item of WARDROBE_ITEMS) {
      expect(seenIds.has(item.id)).toBe(false);
      seenIds.add(item.id);
      expect(WARDROBE_SLOTS).toContain(item.slot);
      expect(validGroups.has(item.group)).toBe(true);
      expect(validThemes.has(item.theme)).toBe(true);
      expect(validRarities.has(item.rarity)).toBe(true);
      expect(item.rarity).toBe(getWardrobeRarity(item));
      expect(Number.isInteger(item.price) && item.price >= 0).toBe(true);
      slotCounts[item.slot] += 1;
      themeCounts[item.theme] += 1;
    }

    for (const slot of WARDROBE_SLOTS) {
      expect(slotCounts[slot]).toBeGreaterThanOrEqual(30);
      const defId = DEFAULT_WARDROBE[slot];
      expect(defId).toBeTruthy();
      const defItem = WARDROBE_BY_ID[defId];
      expect(defItem).toBeDefined();
      expect(defItem.slot).toBe(slot);
      expect(defItem.isDefault).toBe(true);
      expect(defItem.price).toBe(0);
    }

    expect(themeCounts.medieval).toBeGreaterThanOrEqual(120);
    expect(themeCounts.magic).toBeGreaterThanOrEqual(120);
  });

  it("buys, equips, and customizes items across all 5 new slots in D1 without clobbering full_outfit on waist", async () => {
    await ensureHubTables(env.DB);
    const user = { login_id: "slsj23009", role: "student" };

    const newSlotTargets = [
      { slot: "waist", id: "waist_potion_bandolier", field: "equipped_waist" },
      { slot: "facewear", id: "face_arcane_runes", field: "equipped_facewear" },
      { slot: "handheld", id: "hand_broadsword", field: "equipped_handheld" },
      { slot: "shoulder", id: "shoulder_royal_falcon", field: "equipped_shoulder" },
      { slot: "aura", id: "aura_mana_vortex", field: "equipped_aura" }
    ];

    for (const t of newSlotTargets) {
      const buyRes = await buyShopItem(env.DB, user, t.id);
      expect(buyRes.status).toBe(200);
      expect(buyRes.body.equipped[t.field]).toBe(t.id);
      expect(buyRes.body.equipped.equipped_outfit).toBe("outfit_uniform");
    }

    const unequipRes = await equipShopItem(env.DB, user, { slot: "waist", itemId: null });
    expect(unequipRes.status).toBe(200);
    expect(unequipRes.body.equipped.equipped_waist).toBe("waist_none");

    const reequipRes = await equipShopItem(env.DB, user, { itemId: "waist_potion_bandolier" });
    expect(reequipRes.status).toBe(200);
    expect(reequipRes.body.equipped.equipped_waist).toBe("waist_potion_bandolier");
    expect(reequipRes.body.equipped.equipped_outfit).toBe("outfit_uniform");

    const torsoBuy = await buyShopItem(env.DB, user, "torso_heraldic_surcoat");
    expect(torsoBuy.status).toBe(200);
    expect(torsoBuy.body.equipped.equipped_outfit).toBe("outfit_custom");

    const styleRes = await saveWardrobeStyles(env.DB, user, {
      waist: { color: "gold", pattern: "stars" },
      handheld: { color: "cobalt", pattern: "solid" },
      aura: { color: "violet", pattern: "solid" }
    });
    expect(styleRes.status).toBe(200);

    const profile = await getUserProfile(env.DB, user.login_id);
    expect(profile.equipped_waist).toBe("waist_potion_bandolier");
    expect(profile.equipped_facewear).toBe("face_arcane_runes");
    expect(profile.equipped_handheld).toBe("hand_broadsword");
    expect(profile.equipped_shoulder).toBe("shoulder_royal_falcon");
    expect(profile.equipped_aura).toBe("aura_mana_vortex");
    expect(profile.wardrobe_styles.waist).toEqual({ color: "gold", pattern: "stars" });
    expect(profile.wardrobe_styles.handheld).toEqual({ color: "cobalt", pattern: "solid" });
    expect(profile.wardrobe_styles.aura).toEqual({ color: "violet", pattern: "solid" });
  });
});
