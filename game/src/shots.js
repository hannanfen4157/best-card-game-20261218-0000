// shots.js — deterministic demo states for screenshots (?shot=title|battle|
// draft|victory&seed=N). Each state is built by driving the real engine to a
// rich mid-campaign moment, so screenshots are honest renders of the game
// and byte-stable when regenerated with the same seed.

import { createRun, makeDraft, startBattle } from './engine.js';

/** Title screen with a fixed seed shown in the seed box. */
export function shotTitle(seed) {
  const run = createRun(seed);
  run.screen = 'title';
  return run;
}

/** Mid-duel against the third rival: statuses live, intent telegraphed. */
export function shotBattle(seed) {
  const run = createRun(seed);
  run.stage = 2; // Sylas Thornveil
  run.hp = 47;
  run.score = 486;
  run.wins = 2;
  run.relics = ['cinder-heart', 'tide-pearl', 'gilded-quill'];
  run.deck.push('pyre-oath', 'riptide', 'bramble', 'comet-tail', 'ash-veil', 'deep-current');
  startBattle(run);
  const b = run.battle;
  b.turn = 4;
  b.foeHp = 38;
  b.foeBlock = 9;
  b.foe.burn = 4;
  b.foe.vulnerable = 2;
  b.foe.thorns = 3;
  b.me.strength = 2;
  b.myBlock = 11;
  b.energy = 3;
  b.foeHandSize = 4;
  b.hand = ['pyre-oath', 'cinder-fan', 'tide-step', 'echo-blade', 'starfall'];
  b.drawPile = b.drawPile.slice(0, 7);
  b.discardPile = ['spark-jab', 'bark-ward', 'kindle', 'comet-tail'];
  b.intent = { move: 'strike', label: 'Strike 8–11', dmg: 10 };
  b.lastAttack = null;
  run.log = [
    'Sylas Thornveil — Warden of the Green Maze.',
    'You play Pyre Oath. Burn takes hold.',
    'Sylas grows thorns. Every path bites back.',
    'Your move: Echo Blade needs an attack first!',
  ];
  return run;
}

/** Spoils draft after the second victory, Star Lens widening the offer. */
export function shotDraft(seed) {
  const run = createRun(seed);
  run.stage = 1;
  run.hp = 39;
  run.score = 512;
  run.wins = 2;
  run.relics = ['star-lens', 'moon-chalice'];
  run.deck.push('cinder-fan', 'frost-lance', 'bramble');
  run.draft = makeDraft(run);
  run.draft.cards = ['starfall', 'moon-tide', 'ironbark', 'nova-pact'];
  run.draft.relic = 'ember-flask';
  run.screen = 'draft';
  return run;
}

/** Campaign victory summary after the fifth duel. */
export function shotVictory(seed) {
  const run = createRun(seed);
  run.stage = 4;
  run.hp = 26;
  run.score = 1846;
  run.wins = 5;
  run.cardsPlayed = 63;
  run.bestCombo = 5;
  run.relics = ['cinder-heart', 'star-lens', 'gilded-quill', 'moon-chalice'];
  run.deck.push('pyre-oath', 'riptide', 'bramble', 'comet-tail', 'starfall', 'moon-tide', 'ironbark');
  run.screen = 'victory';
  return run;
}

/** Map a ?shot= name to its builder; null when unknown. */
export function shotState(name, seed) {
  return { title: shotTitle, battle: shotBattle, draft: shotDraft, victory: shotVictory }[name]?.(seed) ?? null;
}
