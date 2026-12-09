import {
  createAnimatedStudentCanvas,
  renderMiniAvatar,
  renderStudentModel,
  renderWardrobePreview
} from "./sprites-student.js";
import { RASTER_ITEMS } from "./item-manifest.js";
import { getFurnitureDataUrl, renderFurnitureSprite } from "./city-renderer.js";

export {
  createAnimatedStudentCanvas,
  getFurnitureDataUrl,
  renderFurnitureSprite,
  renderMiniAvatar,
  renderStudentModel,
  renderWardrobePreview,
  RASTER_ITEMS
};

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderItemSprite(itemId, { name = "", tier = 1 } = {}) {
  if (String(itemId || "").startsWith("furn_")) {
    return renderFurnitureSprite(itemId, name);
  }
  const tierClass =
    tier >= 7
      ? "holo-tier-7"
      : tier === 6
        ? "holo-tier-6"
        : tier === 5
          ? "holo-tier-5"
          : tier === 4
            ? "holo-tier-4"
            : "";
  const entry = RASTER_ITEMS[itemId];
  const safeAlt = escapeAttr(name || itemId);

  const isMegaBig = tier >= 6 || itemId === "cosmic_kirby";
  if (entry) {
    const safeSrc = escapeAttr(entry.src);
    const imgClass = (entry.kind === "sprite-anim" ? "sprite-img-anim" : "sprite-img-pixel") + (isMegaBig ? " sprite-mega-big" : "");
    return `
      <div class="sprite-stage ${tierClass}${isMegaBig ? " stage-mega-big" : ""}">
        <div class="stage-aura"></div>
        <img class="${imgClass}" src="${safeSrc}" alt="${safeAlt}" loading="lazy" decoding="async" />
        <div class="stage-sheen"></div>
      </div>`;
  }

  return `
    <div class="sprite-stage">
      <span style="font-size:32px;">✦</span>
    </div>`;
}
