/* ==========================================================================
   DETECTIVE NOIR '49 — PROCEDURAL CHARACTER RIG PROFILES (8 CAST SUSPECTS)
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.CHARACTERS = {
    sal: {
      id: 'sal',
      name: 'Sal "Two-Notes" Moretti',
      role: 'Blue Moon Club Owner',
      hat: 'fedora',
      hair: 'slick',
      glasses: 'none',
      facialHair: 'pencil',
      smoke: true,
      jawWidth: 1.06,
      browThickness: 5.5,
      collarStyle: 'suit-tie',
      skinTone: '#d7d5ce',
      coatShade: '#1c1d22',
      crackedLine: '"Alright, alright! Take the spotlight off me—you got the question dead right!"'
    },
    velvet: {
      id: 'velvet',
      name: 'Velvet Vance',
      role: 'Blue Moon Lounge Singer',
      hat: 'fascinator',
      hair: 'noir-waves',
      glasses: 'none',
      facialHair: 'none',
      smoke: true,
      jawWidth: 0.84,
      browThickness: 3.2,
      collarStyle: 'fur-stole',
      skinTone: '#e2dfd8',
      coatShade: '#201e25',
      crackedLine: '"Sharp ears, detective. I should’ve known I couldn’t sing past that clue."'
    },
    artie: {
      id: 'artie',
      name: 'Artie Reed',
      role: 'Midnight Saxophonist',
      hat: 'beret',
      hair: 'short',
      glasses: 'round',
      facialHair: 'goatee',
      smoke: false,
      jawWidth: 0.92,
      browThickness: 4.4,
      collarStyle: 'turtleneck',
      skinTone: '#cbc8c0',
      coatShade: '#17191e',
      crackedLine: '"Whoa, cool it! You hit the right note—my whole story just went flat!"'
    },
    mack: {
      id: 'mack',
      name: 'Mack "Anchors" Callahan',
      role: 'Pier 14 Dock Foreman',
      hat: 'captain',
      hair: 'cropped',
      glasses: 'none',
      facialHair: 'stubble',
      smoke: true,
      jawWidth: 1.15,
      browThickness: 6.5,
      collarStyle: 'peacoat',
      skinTone: '#c6c3ba',
      coatShade: '#181b20',
      crackedLine: '"Blazes! You caught me red-handed under the pier lamp, flatfoot!"'
    },
    evelyn: {
      id: 'evelyn',
      name: 'Evelyn Cross',
      role: 'Harbor Customs Clerk',
      hat: 'pillbox',
      hair: 'bob',
      glasses: 'cat-eye',
      facialHair: 'none',
      smoke: false,
      jawWidth: 0.85,
      browThickness: 3.4,
      collarStyle: 'blouse-blazer',
      skinTone: '#dfdCD4',
      coatShade: '#1f2026',
      crackedLine: '"Hmph. Your grammar ledger is even stricter than harbor customs."'
    },
    silas: {
      id: 'silas',
      name: 'Silas Gray',
      role: 'Pier 14 Night Watchman',
      hat: 'beanie',
      hair: 'wispy',
      glasses: 'none',
      facialHair: 'mustache',
      smoke: false,
      jawWidth: 0.95,
      browThickness: 5.0,
      collarStyle: 'trench',
      skinTone: '#c8c6bf',
      coatShade: '#1a1c21',
      crackedLine: '"Don’t look at me! That lantern flickered—I’ll tell you everything I saw!"'
    },
    thorne: {
      id: 'thorne',
      name: 'Inspector Thorne',
      role: 'Precinct Inside Mole',
      hat: 'police-visor',
      hair: 'short',
      glasses: 'none',
      facialHair: 'jaw-shadow',
      smoke: true,
      jawWidth: 1.08,
      browThickness: 6.0,
      collarStyle: 'precinct-coat',
      skinTone: '#d0cec7',
      coatShade: '#14171d',
      crackedLine: '"Blast it—you tracked my own precinct stamp! Sterling’s waiting upstairs!"'
    },
    sterling: {
      id: 'sterling',
      name: 'Victor Sterling',
      role: 'The Puppeteer • Syndicate Chief',
      hat: 'homburg',
      hair: 'slick',
      glasses: 'monocle',
      facialHair: 'vandyke',
      smoke: true,
      jawWidth: 1.0,
      browThickness: 4.8,
      collarStyle: 'high-trench',
      skinTone: '#dad7cf',
      coatShade: '#111217',
      crackedLine: '"Impossible! Every word checked, every trap sprung—you’ve broken the Clocktower!"'
    }
  };
})(window);
