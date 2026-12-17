// Shared HD-2D 32-Bit Pixel Engine Barrel Export
// Reusable across /spell, LIVE Whole-Class Stage, and Mode B Multiplayer Arenas.

export {
  CAMPAIGN_PALETTES,
  PALETTE_64,
  PixelAtlas32,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawBayerSplitBackdrop,
  drawCrtMicroLines,
  drawDitheredHalo,
  drawDitheredShadow,
  drawPixelBanner,
  drawPixelCallout,
  drawPixelCrowdWave,
  drawPixelGear,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect,
  getPixelSprite,
  getPixelTile,
  prebakeAllPixelAssets
} from "./PixelAtlas32.js?v=2";

export {
  POOL_CAPACITY,
  PixelVFX,
  Spring1D,
  VFXEngine,
  computeSquashStretch
} from "./PixelVFX.js?v=2";

export {
  LiveAudioEngine,
  getSharedAudioEngine,
  paintAudioMuteCanvas
} from "./LiveAudioEngine.js";

export {
  HOST_H,
  HOST_W,
  IPAD_H,
  IPAD_W,
  PREVIEW_H,
  PREVIEW_W,
  Pixel32Engine,
  PreviewStageManager,
  StageRenderer,
  clampDisplayDpr,
  clampFrameDt,
  drawPixelGaugeBar,
  drawRaidStudentAvatar,
  formatClassNameplate
} from "./Pixel32Engine.js?v=2";
