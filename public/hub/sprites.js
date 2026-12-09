import {
  createAnimatedStudentCanvas,
  renderMiniAvatar,
  renderStudentModel,
  renderWardrobePreview
} from "./sprites-student.js";
import { RASTER_ITEMS } from "./item-manifest.js";
import { getFurnitureDataUrl, renderFurnitureSprite } from "./city-renderer.js";
import { ShopSprites } from "../shop-sprites.js?v=3";

export {
  createAnimatedStudentCanvas,
  getFurnitureDataUrl,
  renderFurnitureSprite,
  renderMiniAvatar,
  renderStudentModel,
  renderWardrobePreview,
  RASTER_ITEMS,
  ShopSprites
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
  const useCanvas32 = ShopSprites.shouldUseCanvasSprite(itemId);
  const resolvedSrc = useCanvas32 ? ShopSprites.getDataUrl(itemId) : entry?.src || ShopSprites.getDataUrl(itemId);

  const isMegaBig = tier >= 6 || itemId === "cosmic_kirby";
  if (resolvedSrc) {
    const safeSrc = escapeAttr(resolvedSrc);
    const isAnimGif = !useCanvas32 && entry?.kind === "sprite-anim";
    const imgClass = (isAnimGif ? "sprite-img-anim" : "sprite-img-pixel") + (isMegaBig ? " sprite-mega-big" : "");
    const pixelAttr = useCanvas32 ? ` data-pixelize-item="${escapeAttr(itemId)}"` : "";
    const imgAttrs = isAnimGif ? 'decoding="auto"' : 'loading="lazy" decoding="async"';
    return `
      <div class="sprite-stage ${tierClass}${isMegaBig ? " stage-mega-big" : ""}">
        <div class="stage-aura"></div>
        <img class="${imgClass}" src="${safeSrc}" alt="${safeAlt}"${pixelAttr} ${imgAttrs} />
        <div class="stage-sheen"></div>
      </div>`;
  }

  return `
    <div class="sprite-stage">
      <span style="font-size:32px;">✦</span>
    </div>`;
}
