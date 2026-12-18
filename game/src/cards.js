// cards.js — the card pool, relics and rival duelists of Emberfall Accord.
// Four suits (factions), each told apart by colour AND shape: Ember (flame),
// Tide (wave), Thorn (leaf) and Star (spark). Effects are data; engine.js
// interprets them, so new cards never need new code paths.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', hue: '#ff7a3c', deep: '#7a2408', tag: 'Burn and burst' },
  tide:  { name: 'Tide',  glyph: '≈', hue: '#3cb8ff', deep: '#0a3d63', tag: 'Draw and flow' },
  thorn: { name: 'Thorn', glyph: '✦', hue: '#5fd35f', deep: '#14532d', tag: 'Ward and growth' },
  star:  { name: 'Star',  glyph: '★', hue: '#c792ff', deep: '#3b1d63', tag: 'Fate and echoes' },
};

// fx vocabulary: dmg, hits, block, draw, energy, heal, burn, frost, weak,
// vulnerable, strength, thorns, echo (repeat last attack), purge (clear own
// debuffs), exhaustSelf, retain (keep hand), gold.
export const CARDS = [
  // --- starter deck cards (rarity: basic) ---
  { id: 'spark-jab',   name: 'Spark Jab',    suit: 'ember', cost: 1, type: 'attack', rarity: 'basic',  fx: { dmg: 6 }, text: 'Deal 6 damage.' },
  { id: 'kindle',      name: 'Kindle',       suit: 'ember', cost: 1, type: 'skill',  rarity: 'basic',  fx: { burn: 3 }, text: 'Apply 3 Burn.' },
  { id: 'tide-step',   name: 'Tide Step',    suit: 'tide',  cost: 1, type: 'skill',  rarity: 'basic',  fx: { block: 5, draw: 1 }, text: 'Gain 5 Ward. Draw 1.' },
  { id: 'bark-ward',   name: 'Bark Ward',    suit: 'thorn', cost: 1, type: 'skill',  rarity: 'basic',  fx: { block: 8 }, text: 'Gain 8 Ward.' },
  { id: 'star-peek',   name: 'Star Peek',    suit: 'star',  cost: 0, type: 'skill',  rarity: 'basic',  fx: { draw: 1 }, text: 'Draw 1 card.' },
  // --- ember: burn and burst ---
  { id: 'cinder-fan',  name: 'Cinder Fan',   suit: 'ember', cost: 1, type: 'attack', rarity: 'common', fx: { dmg: 4, hits: 2 }, text: 'Deal 4 damage twice.' },
  { id: 'pyre-oath',   name: 'Pyre Oath',    suit: 'ember', cost: 2, type: 'attack', rarity: 'rare',   fx: { dmg: 14, burn: 4 }, text: 'Deal 14 damage. Apply 4 Burn.' },
  { id: 'ash-veil',    name: 'Ash Veil',     suit: 'ember', cost: 1, type: 'skill',  rarity: 'common', fx: { block: 6, weak: 2 }, text: 'Gain 6 Ward. Apply 2 Frostbite.' },
  { id: 'wildfire',    name: 'Wildfire',     suit: 'ember', cost: 2, type: 'power',  rarity: 'rare',   fx: { strength: 2 }, text: 'Gain 2 Might for this duel.' },
  { id: 'ember-dart',  name: 'Ember Dart',   suit: 'ember', cost: 0, type: 'attack', rarity: 'common', fx: { dmg: 3, burn: 1 }, text: 'Deal 3 damage. Apply 1 Burn.' },
  { id: 'magma-fist',  name: 'Magma Fist',   suit: 'ember', cost: 3, type: 'attack', rarity: 'rare',   fx: { dmg: 22 }, text: 'Deal 22 damage.' },
  // --- tide: draw and flow ---
  { id: 'riptide',     name: 'Riptide',      suit: 'tide',  cost: 2, type: 'attack', rarity: 'common', fx: { dmg: 9, draw: 1 }, text: 'Deal 9 damage. Draw 1.' },
  { id: 'deep-current',name: 'Deep Current', suit: 'tide',  cost: 1, type: 'skill',  rarity: 'common', fx: { draw: 2 }, text: 'Draw 2 cards.' },
  { id: 'moon-tide',   name: 'Moon Tide',    suit: 'tide',  cost: 2, type: 'skill',  rarity: 'rare',   fx: { energy: 2, draw: 2, exhaustSelf: true }, text: 'Gain 2 Energy. Draw 2. Exhaust.' },
  { id: 'frost-lance', name: 'Frost Lance',  suit: 'tide',  cost: 1, type: 'attack', rarity: 'common', fx: { dmg: 5, weak: 2 }, text: 'Deal 5 damage. Apply 2 Frostbite.' },
  { id: 'still-water', name: 'Still Water',  suit: 'tide',  cost: 1, type: 'skill',  rarity: 'common', fx: { block: 7, heal: 2 }, text: 'Gain 7 Ward. Heal 2.' },
  { id: 'undertow',    name: 'Undertow',     suit: 'tide',  cost: 2, type: 'attack', rarity: 'rare',   fx: { dmg: 7, vulnerable: 3 }, text: 'Deal 7 damage. Apply 3 Exposed.' },
  // --- thorn: ward and growth ---
  { id: 'bramble',     name: 'Bramble Lash', suit: 'thorn', cost: 1, type: 'attack', rarity: 'common', fx: { dmg: 5, thorns: 3 }, text: 'Deal 5 damage. Gain 3 Thorns.' },
  { id: 'photosynth',  name: 'Sun Feast',    suit: 'thorn', cost: 1, type: 'skill',  rarity: 'common', fx: { heal: 6, exhaustSelf: true }, text: 'Heal 6. Exhaust.' },
  { id: 'ironbark',    name: 'Ironbark',     suit: 'thorn', cost: 2, type: 'power',  rarity: 'rare',   fx: { thorns: 4, block: 6 }, text: 'Gain 4 Thorns and 6 Ward.' },
  { id: 'seed-burst',  name: 'Seed Burst',   suit: 'thorn', cost: 1, type: 'attack', rarity: 'common', fx: { dmg: 3, hits: 3 }, text: 'Deal 3 damage 3 times.' },
  { id: 'root-snare',  name: 'Root Snare',   suit: 'thorn', cost: 1, type: 'skill',  rarity: 'common', fx: { weak: 3, block: 4 }, text: 'Apply 3 Frostbite. Gain 4 Ward.' },
  { id: 'elder-oak',   name: 'Elder Oak',    suit: 'thorn', cost: 3, type: 'skill',  rarity: 'rare',   fx: { block: 18, heal: 4 }, text: 'Gain 18 Ward. Heal 4.' },
  // --- star: fate and echoes ---
  { id: 'echo-blade',  name: 'Echo Blade',   suit: 'star',  cost: 1, type: 'attack', rarity: 'rare',   fx: { echo: true }, text: 'Repeat your last attack this turn.' },
  { id: 'nova-pact',   name: 'Nova Pact',    suit: 'star',  cost: 2, type: 'attack', rarity: 'rare',   fx: { dmg: 12, vulnerable: 2 }, text: 'Deal 12 damage. Apply 2 Exposed.' },
  { id: 'comet-tail',  name: 'Comet Tail',   suit: 'star',  cost: 1, type: 'attack', rarity: 'common', fx: { dmg: 4, draw: 1 }, text: 'Deal 4 damage. Draw 1.' },
  { id: 'void-sigil',  name: 'Void Sigil',   suit: 'star',  cost: 1, type: 'skill',  rarity: 'common', fx: { purge: true, block: 5 }, text: 'Cleanse your debuffs. Gain 5 Ward.' },
  { id: 'fates-hand',  name: "Fate's Hand",  suit: 'star',  cost: 2, type: 'skill',  rarity: 'rare',   fx: { draw: 3, retain: true }, text: 'Draw 3. Keep your hand this turn.' },
  { id: 'starfall',    name: 'Starfall',     suit: 'star',  cost: 3, type: 'attack', rarity: 'rare',   fx: { dmg: 8, hits: 3, burn: 2 }, text: 'Deal 8 damage 3 times. Apply 2 Burn.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const DRAFT_POOL = CARDS.filter((c) => c.rarity !== 'basic');

export const STARTER_DECK = [
  'spark-jab', 'spark-jab', 'spark-jab', 'kindle', 'ember-dart',
  'bark-ward', 'bark-ward', 'tide-step', 'tide-step', 'star-peek',
];

// Relics: passive boons drafted between duels. `hook` names an engine event.
export const RELICS = [
  { id: 'cinder-heart', name: 'Cinder Heart', glyph: '♥', hook: 'battleStart', text: 'Start each duel with 6 Ward.' },
  { id: 'tide-pearl',   name: 'Tide Pearl',   glyph: '●', hook: 'turnStart',   text: 'Draw +1 card on your first turn.' },
  { id: 'thorn-crown',  name: 'Thorn Crown',  glyph: '♛', hook: 'battleStart', text: 'Start each duel with 3 Thorns.' },
  { id: 'star-lens',    name: 'Star Lens',    glyph: '◎', hook: 'draft',       text: 'Draft offers show 4 cards instead of 3.' },
  { id: 'ember-flask',  name: 'Ember Flask',  glyph: '⚗', hook: 'battleStart', text: 'Your foe starts with 4 Burn.' },
  { id: 'gilded-quill', name: 'Gilded Quill', glyph: '✎', hook: 'score',       text: '+25% score from every duel.' },
  { id: 'moon-chalice', name: 'Moon Chalice', glyph: '☽', hook: 'battleWin',   text: 'Heal 8 after every victory.' },
  { id: 'storm-bell',   name: 'Storm Bell',   glyph: '♪', hook: 'turnStart',   text: '+1 Energy on your first turn.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Five rival duelists up the Accord ladder. Each has a readable personality:
// an intent pattern the player can learn and counter, plus a signature move.
export const RIVALS = [
  { id: 'pip', name: 'Pip the Tinker', title: 'Keeper of the First Gate', hp: 42, suit: 'tide',
    quote: 'Mind the puddles, challenger!', pattern: ['strike', 'guard', 'strike', 'surge'],
    strike: [5, 8], guard: 7, signature: 'surge', sigText: 'Surge: strikes twice' },
  { id: 'bruna', name: 'Bruna Ashhand', title: 'Smith of the Ember Court', hp: 58, suit: 'ember',
    quote: 'My forge has never gone cold.', pattern: ['kindle', 'strike', 'guard', 'strike', 'kindle'],
    strike: [7, 10], guard: 9, signature: 'kindle', sigText: 'Kindle: sets you burning' },
  { id: 'sylas', name: 'Sylas Thornveil', title: 'Warden of the Green Maze', hp: 72, suit: 'thorn',
    quote: 'Every path here bites back.', pattern: ['guard', 'strike', 'thorns', 'strike', 'guard'],
    strike: [8, 11], guard: 13, signature: 'thorns', sigText: 'Thorns: hurts attackers' },
  { id: 'oriel', name: 'Oriel Starreader', title: 'Oracle of the Ninth Bell', hp: 88, suit: 'star',
    quote: 'I have already seen your hand.', pattern: ['expose', 'strike', 'strike', 'guard', 'nova'],
    strike: [9, 13], guard: 11, signature: 'nova', sigText: 'Nova: a heavy blast' },
  { id: 'accord', name: 'The Emberfall Accord', title: 'Voice of All Four Suits', hp: 115, suit: 'ember',
    quote: 'Four suits. One verdict.', pattern: ['kindle', 'strike', 'expose', 'guard', 'nova', 'strike'],
    strike: [10, 15], guard: 15, signature: 'nova', sigText: 'Nova: a heavy blast' },
];
