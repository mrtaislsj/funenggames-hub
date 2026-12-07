import { renderStudentModel, renderMiniAvatar } from "./sprites-student.js";
import { VEHICLE_SPRITES } from "./sprites-vehicles.js";
import { PET_SPRITES } from "./sprites-pets.js";
import { GADGET_SPRITES } from "./sprites-gadgets.js";

const ALL_SPRITES = {
  ...VEHICLE_SPRITES,
  ...PET_SPRITES,
  ...GADGET_SPRITES
};

export { renderStudentModel, renderMiniAvatar };

export function renderItemSprite(itemId) {
  const fn = ALL_SPRITES[itemId];
  if (fn) return fn();
  return `
    <svg viewBox="0 0 120 120" class="item-svg">
      <rect x="22" y="22" width="76" height="76" rx="16" fill="#1e293b" stroke="#00f0ff" stroke-width="2.5"/>
      <text x="60" y="68" text-anchor="middle" font-size="28" fill="#fde047">✦</text>
    </svg>`;
}
