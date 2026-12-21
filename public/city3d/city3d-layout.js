// Pure Spatial Layout & Landmark Manifest for 3D Main Street & 3D Home Rooms
// Pure data + pure math only (no DOM, no THREE) so both Vitest/Worker and 3D Scenes import it cleanly.
// Zero vector markup, zero emojis.

export const CITY_PLOT_LAYOUT = Object.freeze({
  plot_01: { x: -39.0, z: -13.6, rotY: 0, padW: 8.6, padD: 7.8, doorZ: -8.6 },
  plot_02: { x: -27.5, z: -13.6, rotY: 0, padW: 8.6, padD: 7.8, doorZ: -8.6 },
  plot_03: { x: -16.0, z: -13.6, rotY: 0, padW: 9.0, padD: 8.0, doorZ: -8.6 },
  plot_04: { x: 15.5, z: -13.6, rotY: 0, padW: 9.0, padD: 8.0, doorZ: -8.6 },
  plot_05: { x: 28.0, z: -14.2, rotY: 0, padW: 10.6, padD: 8.8, doorZ: -8.8 },
  plot_06: { x: -38.5, z: 14.2, rotY: Math.PI, padW: 10.6, padD: 8.8, doorZ: 8.8 },
  plot_07: { x: -25.0, z: 14.2, rotY: Math.PI, padW: 10.8, padD: 8.8, doorZ: 8.8 },
  plot_08: { x: 14.5, z: 15.0, rotY: Math.PI, padW: 12.2, padD: 9.8, doorZ: 9.0 },
  plot_09: { x: 28.8, z: 15.0, rotY: Math.PI, padW: 12.4, padD: 9.8, doorZ: 9.0 },
  plot_10: { x: 45.2, z: 15.8, rotY: Math.PI, padW: 15.2, padD: 11.2, doorZ: 9.2 }
});

export const MAIN_STREET_LANDMARKS = Object.freeze([
  {
    id: "landmark_arcade",
    name: "Town Arcade Hall",
    subtitle: "English Quests & Stages",
    actionLabel: "ENTER ARCADE",
    routeType: "view",
    routeTarget: "home",
    x: -53.5,
    z: 0,
    rotY: Math.PI * 0.5,
    signHeight: 8.2
  },
  {
    id: "landmark_greenhouse",
    name: "Skyline Greenhouse",
    subtitle: "100 Botanical Species",
    actionLabel: "OPEN CONSERVATORY",
    routeType: "href",
    routeTarget: "/greenhouse.html",
    featureKey: "greenhouse",
    x: -0.5,
    z: -22.8,
    rotY: 0,
    signHeight: 7.4
  },
  {
    id: "landmark_shop",
    name: "Grand Furniture & Mega Shop",
    subtitle: "56 Home Items & Collectibles",
    actionLabel: "BROWSE SHOP",
    routeType: "view",
    routeTarget: "shop",
    x: 43.2,
    z: -14.5,
    rotY: 0,
    signHeight: 6.8
  },
  {
    id: "landmark_pinboard",
    name: "Class Bulletin Pinboard",
    subtitle: "Class Notes & Showcase",
    actionLabel: "VIEW PINBOARD",
    routeType: "href",
    routeTarget: "/pinboard",
    featureKey: "padlet",
    x: -6.2,
    z: 10.6,
    rotY: Math.PI,
    signHeight: 4.5
  },
  {
    id: "landmark_colosseum",
    name: "Past Tense Colosseum",
    subtitle: "Grammar Arena Trials",
    actionLabel: "ENTER COLOSSEUM",
    routeType: "href",
    routeTarget: "/past-trial.html",
    x: -51.5,
    z: -14.6,
    rotY: 0.22,
    signHeight: 6.6
  },
  {
    id: "landmark_playground",
    name: "Class Playground Archway",
    subtitle: "3D Multiplayer Park",
    actionLabel: "VISIT PLAYGROUND",
    routeType: "href",
    routeTarget: "/playground.html",
    featureKey: "playground",
    x: -51.5,
    z: 14.8,
    rotY: -2.92,
    signHeight: 6.4
  }
]);

export function hotspotToRoom3D(hotspot) {
  const gx = Number(hotspot?.gx ?? 2.5);
  const gy = Number(hotspot?.gy ?? 2.5);
  return {
    x: Math.round(((gx - 2.5) * 1.68) * 100) / 100,
    z: Math.round(((gy - 2.5) * 1.68) * 100) / 100,
    rotY: ((Number(hotspot?.defaultRot || 0) % 4) * Math.PI) * 0.5
  };
}
