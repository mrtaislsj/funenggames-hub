/* ==========================================================================
   DETECTIVE NOIR '49 — THREE ESCALATING CASES, BIOMES & NEWSPAPER HEADLINES
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.CASES = [
    {
      id: 1,
      roman: 'CASE I',
      tierLabel: 'EASY TIER • LEADS 1–8',
      title: 'The Crimson Saxophone',
      biome: 'lounge',
      location: 'BLUE MOON JAZZ LOUNGE — 11:42 PM',
      neonSigns: [
        { text: 'BLUE MOON', x: 0.14, y: 0.17, scale: 1.0, brokenIndex: 2 },
        { text: 'JAZZ', x: 0.77, y: 0.24, scale: 0.85, brokenIndex: -1 }
      ],
      briefing:
        'A stolen gilded saxophone, three smoky alibis, and rain hammering the Blue Moon marquee. Warm up your detective instincts by spotting the exact Question Word behind every clue and testimony.',
      clearedSummary:
        'Sal’s ledger, Velvet’s locket, and Artie’s horn all point west toward the midnight docks. The red yarn stretches straight to Pier 14.',
      suspects: ['Sal "Two-Notes" Moretti', 'Velvet Vance', 'Artie Reed'],
      nextButtonLabel: 'HEAD TO PIER 14 ▸'
    },
    {
      id: 2,
      roman: 'CASE II',
      tierLabel: 'MEDIUM TIER • LEADS 9–17',
      title: 'Fog Over Pier 14',
      biome: 'pier',
      location: 'MIDNIGHT HARBOR DOCKS — 1:18 AM',
      neonSigns: [
        { text: 'PIER 14', x: 0.16, y: 0.18, scale: 1.05, brokenIndex: 5 },
        { text: 'CUSTOMS', x: 0.72, y: 0.22, scale: 0.8, brokenIndex: 3 }
      ],
      briefing:
        'Harbor fog swallows the cranes as red neon bleeds across oil-slick water. Dockworkers and clerks are hiding cargo manifests—watch closely for Which, Whose, How, and How many.',
      clearedSummary:
        'Mack’s manifests and Evelyn’s stamped logbooks expose a mole inside the precinct—and a midnight rendezvous beneath the Rain City Clocktower.',
      suspects: ['Mack "Anchors" Callahan', 'Evelyn Cross', 'Silas Gray'],
      nextButtonLabel: 'STORM THE CLOCKTOWER ▸'
    },
    {
      id: 3,
      roman: 'CASE III',
      tierLabel: 'HARD TIER • LEADS 18–25',
      title: 'The Clocktower Syndicate',
      biome: 'clocktower',
      location: 'GOTHIC CLOCKTOWER APEX — 2:55 AM',
      neonSigns: [
        { text: 'SYNDICATE', x: 0.13, y: 0.16, scale: 0.96, brokenIndex: 4 },
        { text: 'HOTEL NOIR', x: 0.71, y: 0.23, scale: 0.76, brokenIndex: 6 }
      ],
      briefing:
        'Strobe lightning illuminates colossal turning gears above Rain City. Unmask precinct mole Inspector Thorne, then face Victor Sterling ("The Puppeteer") in a high-stakes finale testing Whose vs. Who’s and countable traps.',
      clearedSummary:
        'The gears grind to a halt at dawn. Every red string on the corkboard snaps cleanly into place—Victor Sterling’s Syndicate is finished.',
      suspects: ['Inspector Thorne', 'Victor Sterling ("The Puppeteer")'],
      nextButtonLabel: 'PRINT FRONT PAGE FINALE ▸'
    }
  ];

  Noir49.NEWSPAPER_TIERS = [
    {
      minAccuracy: 0.92,
      rank: 'S-RANK • FIVE-STAR DETECTIVE',
      stars: '★★★★★',
      kicker: 'SPECIAL LATE EDITION • PERFECT DEDUCTION',
      headline: 'FIVE-STAR DETECTIVE CRACKS CLOCKTOWER SYNDICATE!',
      article:
        'RAIN CITY — Rain finally cleared over the harbor at dawn as Rain City’s sharpest detective dismantled the notorious Clocktower Syndicate in a single night. Armed with razor-sharp mastery of Question Words, the investigator exposed every contradiction from the Blue Moon Jazz Lounge to the belfry apex without breaking stride.'
    },
    {
      minAccuracy: 0.76,
      rank: 'A-RANK • HARDBOILED GUMSHOE',
      stars: '★★★★☆',
      kicker: 'EXTRA EDITION • SYNDICATE FALLS',
      headline: 'HARDBOILED SLEUTH BREAKS RAIN CITY RING BY DAWN!',
      article:
        'RAIN CITY — After a tense night of smoky booths, fogbound piers, and thunderous cross-examinations, Victor Sterling was led from the Clocktower in handcuffs. Precinct captains praised the detective’s steady nerve and keen ear for Who, Whose, Which, and How many under pressure.'
    },
    {
      minAccuracy: 0.56,
      rank: 'B-RANK • RAIN CITY INVESTIGATOR',
      stars: '★★★☆☆',
      kicker: 'MORNING CHRONICLE • CASE CLOSED',
      headline: 'PERSISTENT DETECTIVE CLOSES ALL THREE NIGHT CASES!',
      article:
        'RAIN CITY — A few false leads and dry-humored detours could not stop Rain City’s midnight investigator from piecing together the conspiracy. Review the Red Ink Grammar Archive below to turn every tricky distinction—especially Whose vs. Who’s—into pure five-star instinct.'
    },
    {
      minAccuracy: 0,
      rank: 'C-RANK • ROOKIE BEAT SLEUTH',
      stars: '★★☆☆☆',
      kicker: 'PRECINCT BULLETIN • CASE SOLVED',
      headline: 'GRITTY ROOKIE OUTLASTS THE STORM TO NAB STERLING!',
      article:
        'RAIN CITY — The trenchcoat took a beating and the notebook ran low on red ink, yet every suspect eventually cracked before sunrise. Study the Caseboard margin notes below and hit the streets again—the answers reshuffle every night shift!'
    }
  ];
})(window);
