/**
 * Limited Exclusive Christmas Jumbled Words Catalog
 * -------------------------------------------------
 * Available immediately for ALL students until 1 Jan 2027 (HK Time).
 * Each word solved awards 2 coins.
 */

export const XMAS_JUMBLE_CONFIG = {
  expiresAtMs: Date.parse("2027-01-01T00:00:00+08:00"),
  coinsPerWord: 2,
  dailyCoinCap: 60,
  assetVersion: 2
};

export const XMAS_JUMBLE_WORDS = [
  { id: "candy_cane", word: "candy cane", hint: "Red-and-white striped peppermint Christmas sweet!", image: "/hub/assets/xmas/word_candy_cane.png?v=2" },
  { id: "bells", word: "bells", hint: "Golden chimes that jingle brightly at Christmas!", image: "/hub/assets/xmas/word_bells.png?v=2" },
  { id: "bauble", word: "bauble", hint: "Shiny round ornament hanging on a Christmas tree!", image: "/hub/assets/xmas/word_bauble.png?v=2" },
  { id: "ornaments", word: "ornaments", hint: "Colorful decorations hung on Christmas branches!", image: "/hub/assets/xmas/word_ornaments.png?v=2" },
  { id: "candles", word: "candles", hint: "Warm glowing wax lights for Christmas Eve!", image: "/hub/assets/xmas/word_candles.png?v=2" },
  { id: "bow_wreath", word: "bow wreath", hint: "Evergreen ring with a red ribbon hung on the door!", image: "/hub/assets/xmas/word_bow_wreath.png?v=2" },
  { id: "presents", word: "presents", hint: "Wrapped Christmas gifts waiting under the tree!", image: "/hub/assets/xmas/word_presents.png?v=2" },
  { id: "christmas_tree", word: "Christmas tree", hint: "Tall evergreen tree covered in twinkling decorations!", image: "/hub/assets/xmas/word_christmas_tree.png?v=2" },
  { id: "gingerbread_man", word: "gingerbread man", hint: "Spiced cookie baked in the shape of a little person!", image: "/hub/assets/xmas/word_gingerbread_man.png?v=2" },
  { id: "snow_globe", word: "snow globe", hint: "Glass dome filled with swirling snowflakes when shaken!", image: "/hub/assets/xmas/word_snow_globe.png?v=2" },
  { id: "star", word: "star", hint: "Bright golden five-pointed topper on the tree!", image: "/hub/assets/xmas/word_star.png?v=2" },
  { id: "santas_hat", word: "Santa's hat", hint: "Red fluffy cap with white trim worn by Santa Claus!", image: "/hub/assets/xmas/word_santas_hat.png?v=2" },
  { id: "stockings", word: "stockings", hint: "Long festive socks hung up for Christmas treats!", image: "/hub/assets/xmas/word_stockings.png?v=2" },
  { id: "jesus", word: "Jesus", hint: "The baby born in Bethlehem celebrated at Christmas!", image: "/hub/assets/xmas/word_jesus.png?v=2" },
  { id: "lights", word: "lights", hint: "Twinkling colorful fairy bulbs glowing in the night!", image: "/hub/assets/xmas/word_lights.png?v=2" }
];

export const XMAS_JUMBLE_WORD_BY_ID = Object.fromEntries(XMAS_JUMBLE_WORDS.map((w) => [w.id, w]));

export function isXmasJumbleActive(nowMs = Date.now()) {
  return nowMs < XMAS_JUMBLE_CONFIG.expiresAtMs;
}

export function normalizeJumbleLetters(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}
