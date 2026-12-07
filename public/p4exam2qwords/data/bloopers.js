/* ==========================================================================
   DETECTIVE NOIR '49 — DRY-HUMOR 1949 DETECTIVE INNER-MONOLOGUE BLOOPERS
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.BLOOPERS = [
    'I slammed my own parking ticket on the table like I’d cracked the Lindbergh case. Even the rain outside looked embarrassed.',
    'The suspect blinked twice, took a slow sip of coffee, and quietly slid my wrong evidence card back across the oak.',
    'Somewhere in the alley, a stray cat sighed in disappointment at my deduction.',
    'I pointed dramatically at the wrong word. The swinging desk lamp stopped swinging just to judge me.',
    'If guesswork paid five cents a blunder, I’d own the entire Blue Moon Jazz Lounge by midnight.',
    'My fedora slipped over my eyes—which frankly matched how blindly I picked that card.',
    'The neon sign outside buzzed a sympathetic flat note. Back to the Red Ink margin notes.',
    'I yelled "Aha!" with full cinema bravado. Unfortunately, my evidence card said "Oops."',
    'Even the typewriter ribbon jammed out of sheer second-hand awkwardness.',
    'That clue didn’t fit the lock—it barely belonged on the same block. Check the answer clue closely!',
    'The suspect’s eyebrow rose so high it nearly knocked their hat off. Better check the red ink note.',
    'I tried bluffing like a downtown card shark, except I was holding a library receipt.',
    'Rain City has a million stories, and that pick was definitely a typo in one of them.',
    'My trenchcoat collar popped dramatically, but my grammar radar needed a quick tune-up.',
    'A foghorn groaned across the harbor, sounding suspiciously like "try again, pal."',
    'I tossed the card down with pure 1949 swagger. Gravity respected the throw; logic did not.',
    'Note to self: read speaker B’s answer before slamming the Manila folder.',
    'The precinct Chief just felt a disturbance in the case files from six blocks away.',
    'That hunch had more holes than a Pier 14 fishing net. Read the margin clue and strike back!',
    'The cigarette smoke curled into a neat little question mark above my own head.',
    'Even the brass paperclip tried to jump off that evidence card before it hit the desk.',
    'Close only counts in horseshoes and midnight jazz solos—not Question Words.',
    'I gave the suspect my sternest Bogart stare. They handed me a grammar handbook.',
    'The clocktower gears paused for half a beat, waiting for a sharper deduction.',
    'Well, that cleared up one thing: which evidence card NOT to pin on the corkboard.',
    'A hardboiled detective admits a bad hunch, reads the red ink, and nails the next strike.'
  ];

  Noir49.getRandomBlooper = function () {
    const idx = Math.floor(Math.random() * Noir49.BLOOPERS.length);
    return Noir49.BLOOPERS[idx];
  };
})(window);
