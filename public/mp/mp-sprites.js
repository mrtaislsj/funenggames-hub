// Cached Repo SpriteAssetRegistry for Mode B Multiplayer
// Preloads existing OSRS dragons/weapons, Safari Zone Pokemon, Shop Pets, Vehicles & Fishing sprites,
// with automatic 32-bit pixel-matrix <canvas> fallbacks from mp-pixel-art.js.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { RASTER_ITEMS } from "../hub/item-manifest.js";
import { parseEquippedPokemonId } from "../safari/safari-roster.js";
import { getBakedPixelSprite } from "./mp-pixel-art.js?v=1";

const REPO_ASSET_PATHS = Object.freeze({
  // OSRS Bosses & Dragons (from public/4aexam2proofreading/assets/bosses/)
  elvarg: "/4aexam2proofreading/assets/bosses/elvarg.png",
  tztok_jad: "/4aexam2proofreading/assets/bosses/tztok_jad.png",
  graardor: "/4aexam2proofreading/assets/bosses/graardor.png",
  abyssal_sire: "/4aexam2proofreading/assets/bosses/abyssal_sire.png",
  chaos_elemental: "/4aexam2proofreading/assets/bosses/chaos_elemental.png",
  kraken: "/4aexam2proofreading/assets/bosses/kraken.png",

  // OSRS Weapons, Armor & Items (from public/4aexam2proofreading/assets/items/)
  ags: "/4aexam2proofreading/assets/items/ags.png",
  whip: "/4aexam2proofreading/assets/items/whip.png",
  dds: "/4aexam2proofreading/assets/items/dds.png",
  rune_scim: "/4aexam2proofreading/assets/items/rune_scim.png",
  steel_scim: "/4aexam2proofreading/assets/items/steel_scim.png",
  claws: "/4aexam2proofreading/assets/items/claws.png",
  cape_fire: "/4aexam2proofreading/assets/items/cape_fire.png",
  cape_obsidian: "/4aexam2proofreading/assets/items/cape_obsidian.png",
  chest: "/4aexam2proofreading/assets/items/chest.png",
  coins: "/4aexam2proofreading/assets/items/coins.png",
  attack: "/4aexam2proofreading/assets/items/attack.png",
  defence_icon: "/4aexam2proofreading/assets/items/defence_icon.png",
  magic_icon: "/4aexam2proofreading/assets/items/magic_icon.png",
  protect_magic: "/4aexam2proofreading/assets/items/protect_magic.png",
  spec: "/4aexam2proofreading/assets/items/spec.png",
  heart_full: "/4aexam2proofreading/assets/items/heart_full.png",
  heart_empty: "/4aexam2proofreading/assets/items/heart_empty.png",

  // Class Pets & Fishing Showcase
  class_pet_sprout: "/hub/assets/pet/stage3_sprout_knight_happy.png",
  class_pet_dragon: "/hub/assets/pet/stage4_robo_dragon_happy.png",
  class_pet_phoenix: "/hub/assets/pet/stage5_cosmic_phoenix_happy.png",
  fishing_leviathan: "/hub/assets/fishing/fish_ag_abyssal_leviathan.png",
  fishing_rod: "/hub/assets/fishing/rod_moonlight.png",

  // Default Hub Vehicles
  jesko: "/hub/assets/items/koenigsegg_jesko.png",
  mission_x: "/hub/assets/items/porsche_mission_x.png",
  shinkansen: "/hub/assets/items/shinkansen_dr.png",
  hoverboard: "/hub/assets/items/hoverboard_neo.png",
  ufo: "/hub/assets/items/mini_ufo_drone.png",
  pegasus: "/hub/assets/items/pegasus_chariot.png"
});

const ARENA_PRELOAD_LISTS = Object.freeze({
  mp_boss_raid: ["elvarg", "tztok_jad", "graardor", "ags", "whip", "dds", "rune_scim", "claws", "cape_fire", "coins"],
  mp_grand_prix: ["jesko", "mission_x", "shinkansen", "hoverboard", "ufo", "pegasus"],
  mp_gold_rush: ["chest", "coins", "fishing_leviathan", "class_pet_dragon"],
  mp_territory: ["defence_icon", "attack", "coins", "cape_fire"],
  mp_pet_arena: ["tztok_jad", "abyssal_sire", "chaos_elemental", "class_pet_dragon", "class_pet_phoenix", "spec"]
});

export class SpriteAssetRegistry {
  constructor() {
    this._cache = new Map();
    this._tintCanvas = null;
    this._tintCtx = null;
  }

  _loadImage(cacheKey, primaryUrl, fallbackUrl = "", fallbackPixelKey = "companion_fallback") {
    if (this._cache.has(cacheKey)) return this._cache.get(cacheKey);
    const entry = {
      status: "loading",
      img: null,
      fallbackPixelKey
    };
    this._cache.set(cacheKey, entry);

    if (typeof Image === "undefined") {
      entry.status = "fallback";
      return entry;
    }

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      entry.status = "ready";
      entry.img = img;
    };
    img.onerror = () => {
      if (fallbackUrl && img.dataset?.triedFallback !== "1") {
        if (img.dataset) img.dataset.triedFallback = "1";
        img.src = fallbackUrl;
        return;
      }
      entry.status = "fallback";
      entry.img = null;
    };
    if (img.dataset) img.dataset.triedFallback = "0";
    img.src = primaryUrl;
    return entry;
  }

  getAsset(key) {
    if (!key) return null;
    const baked = getBakedPixelSprite(key, 3);
    if (REPO_ASSET_PATHS[key]) {
      return this._loadImage(`repo:${key}`, REPO_ASSET_PATHS[key], "", baked ? key : "companion_fallback");
    }
    if (RASTER_ITEMS[key]?.src) {
      return this._loadImage(`item:${key}`, RASTER_ITEMS[key].src, "", "companion_fallback");
    }
    if (baked) {
      return { status: "baked", img: baked, fallbackPixelKey: key };
    }
    return null;
  }

  getCompanionAsset(petId) {
    const id = String(petId || "").trim();
    if (!id) {
      return { status: "baked", img: getBakedPixelSprite("companion_fallback", 3), fallbackPixelKey: "companion_fallback" };
    }
    const safariPoke = parseEquippedPokemonId(id);
    if (safariPoke) {
      return this._loadImage(
        `poke:${id}`,
        safariPoke.urls.animUrl,
        safariPoke.urls.fallbackPngUrl,
        "companion_fallback"
      );
    }
    if (RASTER_ITEMS[id]?.src) {
      return this._loadImage(`item:${id}`, RASTER_ITEMS[id].src, "", "companion_fallback");
    }
    if (REPO_ASSET_PATHS[id]) {
      return this._loadImage(`repo:${id}`, REPO_ASSET_PATHS[id], "", "companion_fallback");
    }
    return { status: "baked", img: getBakedPixelSprite("companion_fallback", 3), fallbackPixelKey: "companion_fallback" };
  }

  getVehicleAsset(vehicleId, altMode = "kart") {
    const id = String(vehicleId || "").trim();
    if (id && RASTER_ITEMS[id]?.src) {
      return this._loadImage(`veh:${id}`, RASTER_ITEMS[id].src, "", altMode === "plane" ? "sky_plane" : "neon_kart");
    }
    const bakedKey = altMode === "plane" ? "sky_plane" : "neon_kart";
    return { status: "baked", img: getBakedPixelSprite(bakedKey, 3), fallbackPixelKey: bakedKey };
  }

  preloadArena(gameId) {
    const keys = ARENA_PRELOAD_LISTS[gameId] || [];
    for (const k of keys) this.getAsset(k);
  }

  _drawWhiteTinted(ctx, source, x, y, w, h, flipX) {
    if (!this._tintCanvas) {
      this._tintCanvas = document.createElement("canvas");
      this._tintCtx = this._tintCanvas.getContext("2d");
    }
    const tw = Math.max(8, Math.round(w));
    const th = Math.max(8, Math.round(h));
    if (this._tintCanvas.width !== tw || this._tintCanvas.height !== th) {
      this._tintCanvas.width = tw;
      this._tintCanvas.height = th;
    }
    const tctx = this._tintCtx;
    tctx.clearRect(0, 0, tw, th);
    tctx.imageSmoothingEnabled = false;
    tctx.save();
    if (flipX) {
      tctx.translate(tw, 0);
      tctx.scale(-1, 1);
    }
    tctx.drawImage(source, 0, 0, tw, th);
    tctx.globalCompositeOperation = "source-atop";
    tctx.fillStyle = "rgba(253, 246, 226, 0.9)";
    tctx.fillRect(0, 0, tw, th);
    tctx.restore();
    tctx.globalCompositeOperation = "source-over";
    ctx.drawImage(this._tintCanvas, x, y, w, h);
  }

  drawSprite(ctx, entryOrKey, cx, cy, w, h, opts = {}) {
    const entry = typeof entryOrKey === "string" ? this.getAsset(entryOrKey) : entryOrKey;
    const fallbackKey = opts.fallbackKey || entry?.fallbackPixelKey || "companion_fallback";
    const source =
      entry && (entry.status === "ready" || entry.status === "baked") && entry.img
        ? entry.img
        : getBakedPixelSprite(fallbackKey, 3);
    if (!source) return;

    const sx = opts.squashX ?? 1;
    const sy = opts.squashY ?? 1;
    const drawW = w * sx;
    const drawH = h * sy;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(cx, cy);
    if (opts.rotation) ctx.rotate(opts.rotation);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    if (opts.flashWhite) {
      this._drawWhiteTinted(ctx, source, -drawW / 2, -drawH / 2, drawW, drawH, Boolean(opts.flipX));
    } else {
      if (opts.flipX) ctx.scale(-1, 1);
      ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();
  }
}

export const mpSprites = new SpriteAssetRegistry();
