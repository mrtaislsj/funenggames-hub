// Build a Snowman Together - Completed Class Snowman Gallery & CSS 3D Plaques
// Renders completed class snowmen (is_completed = 1) using lightweight 2D Canvas thumbnails
// and strict "[display name] · [class number]" / "Mr Tai · Staff" top-builder plaques.
// Strictly ZERO emojis and ZERO SVG.

import { SNOWMAN_THEME_BY_ID } from "../data/sm-themes.js";
import { paintGallerySnowmanThumbnail } from "../sprites/sm-ui-icons.js";

function formatShortHkDate(ms) {
  if (!ms || !Number.isFinite(Number(ms))) return "Completed";
  const d = new Date(Number(ms) + 8 * 3600 * 1000);
  const day = d.getUTCDate();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${months[d.getUTCMonth()] || "Dec"}`;
}

export function renderSnowmanGallery(container, galleryItems = []) {
  if (!container) return;
  container.textContent = "";

  if (!galleryItems || galleryItems.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sm-frosted-card";
    empty.style.textAlign = "center";
    empty.style.color = "#c8dcf7";
    empty.style.fontSize = "13.5px";
    empty.style.fontWeight = "700";
    empty.textContent =
      "No completed snowmen in your class gallery yet. Reach 100% together to immortalise your first Class Snowman here!";
    container.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "sm-gallery-grid";

  for (const item of galleryItems) {
    const scene = document.createElement("div");
    scene.className = "sm-plaque-scene";

    const card = document.createElement("article");
    card.className = "sm-gallery-card";

    const thumb = document.createElement("canvas");
    thumb.className = "sm-gallery-thumb";
    thumb.setAttribute("aria-hidden", "true");
    paintGallerySnowmanThumbnail(thumb, item.theme, item.roundNumber);
    card.appendChild(thumb);

    const themeMeta = SNOWMAN_THEME_BY_ID[item.theme] || SNOWMAN_THEME_BY_ID.classic_tophat;
    const title = document.createElement("div");
    title.className = "sm-gallery-title";
    title.textContent = `Round #${item.roundNumber} · ${themeMeta.name}`;
    card.appendChild(title);

    const meta1 = document.createElement("div");
    meta1.className = "sm-gallery-meta";
    meta1.textContent = `Lead: ${item.topBuilderLabel || "Class Team"}`;
    card.appendChild(meta1);

    const meta2 = document.createElement("div");
    meta2.className = "sm-gallery-meta";
    meta2.textContent = `${item.builderCount || 1} builders · ${formatShortHkDate(item.completedMs)}`;
    card.appendChild(meta2);

    scene.appendChild(card);
    grid.appendChild(scene);
  }

  container.appendChild(grid);
}
