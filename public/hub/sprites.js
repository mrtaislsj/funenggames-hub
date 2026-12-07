import { renderStudentModel, renderMiniAvatar } from "./sprites-student.js";
import { RASTER_ITEMS } from "./item-manifest.js";
import { CUSTOM_SPRITES_PART1 } from "./sprites-custom-1.js";
import { CUSTOM_SPRITES_PART2 } from "./sprites-custom-2.js";

const CUSTOM_SPRITES = {
  ...CUSTOM_SPRITES_PART1,
  ...CUSTOM_SPRITES_PART2
};

export { renderStudentModel, renderMiniAvatar, RASTER_ITEMS, CUSTOM_SPRITES };

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderItemSprite(itemId, { name = "", tier = 1 } = {}) {
  const tierClass = tier >= 6 ? "holo-tier-6" : tier === 5 ? "holo-tier-5" : tier === 4 ? "holo-tier-4" : "";
  const raster = RASTER_ITEMS[itemId];

  if (raster) {
    const safeAlt = escapeAttr(name || itemId);
    const safeSrc = escapeAttr(raster.src);
    if (raster.kind === "sprite-anim") {
      return `
        <div class="sprite-stage stage-anim ${tierClass}">
          <div class="stage-aura"></div>
          <img class="sprite-img-anim" src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />
          <div class="stage-sheen"></div>
        </div>`;
    }
    if (raster.kind === "cutout") {
      return `
        <div class="sprite-stage stage-cutout ${tierClass}">
          <div class="stage-aura"></div>
          <img class="sprite-img-cutout" src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />
          <div class="stage-sheen"></div>
        </div>`;
    }
    const extraBadge =
      itemId === "capybara"
        ? `<span class="photo-fx-badge spr-bob" title="Tangerine on head!">🍊</span>`
        : itemId === "electric_eel"
          ? `<span class="photo-fx-badge spr-flicker">⚡</span>`
          : "";
    return `
      <div class="sprite-stage stage-photo ${tierClass}">
        <img class="sprite-img-photo" src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />
        <div class="stage-vignette"></div>
        <div class="stage-sheen"></div>
        ${extraBadge}
      </div>`;
  }

  const customFn = CUSTOM_SPRITES[itemId];
  if (customFn) {
    return `
      <div class="sprite-stage stage-custom ${tierClass}">
        <div class="stage-aura"></div>
        ${customFn()}
        <div class="stage-sheen"></div>
      </div>`;
  }

  return `
    <div class="sprite-stage stage-custom">
      <svg viewBox="0 0 120 120" class="item-svg">
        <rect x="22" y="22" width="76" height="76" rx="16" fill="#1e293b" stroke="#00f0ff" stroke-width="2.5"/>
        <text x="60" y="68" text-anchor="middle" font-size="28" fill="#fde047">✦</text>
      </svg>
    </div>`;
}
