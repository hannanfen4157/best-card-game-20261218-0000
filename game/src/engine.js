// engine.js — pure rules of Emberfall Accord. No DOM, no timers: every public
// function takes a state object, mutates it, and appends human-readable events
// to state.log. main.js renders; the node test-suite drives whole campaigns.

import { CARD_BY_ID, DRAFT_POOL, RELIC_BY_ID, RIVALS, STARTER_DECK } from './cards.js';
import { makeRng, sample } from './rng.js';

export const PLAYER_MAX_HP = 72;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;

const freshStatuses = () => ({ burn: 0, weak: 0, vulnerable: 0, strength: 0, thorns: 0 });

/** Start a fresh campaign run from a seed (number or string). */
export function createRun(seed = Date.now()) {
  return {
    seed: String(seed),
    rng: makeRng(seed),
    screen: 'title', // title | battle | draft | victory | defeat | help
    stage: 0, // index into RIVALS
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    deck: [...STARTER_DECK],
    relics: [],
    score: 0,
    wins: 0,
    cardsPlayed: 0,
    bestCombo: 0,
    battle: null,
    draft: null,
    log: [],
  };
}

export const currentRival = (run) => RIVALS[Math.min(run.stage, RIVALS.length - 1)];
export const hasRelic = (run, id) => run.relics.includes(id);

/** Begin the duel against the current rival; shuffles the player's deck. */
export function startBattle(run) {
  const rival = currentRival(run);
  const drawPile = run.rng.shuffle([...run.deck]);
  run.battle = {
    rival,
    foeHp: rival.hp,
    foeMaxHp: rival.hp,
    foeBlock: 0,
    foe: freshStatuses(),
    me: freshStatuses(),
    myBlock: 0,
    energy: BASE_ENERGY,
    turn: 1,
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    foeHandSize: 4,
    intent: null,
    lastAttack: null,
    retainHand: false,
    playedThisTurn: 0,
    over: false,
  };
  if (hasRelic(run, 'cinder-heart')) run.battle.myBlock += 6;
  if (hasRelic(run, 'thorn-crown')) run.battle.me.thorns += 3;
  if (hasRelic(run, 'ember-flask')) run.battle.foe.burn += 4;
  run.screen = 'battle';
  run.log = [`${rival.name} — ${rival.title}. “${rival.quote}”`];
  beginPlayerTurn(run, true);
  return run.battle;
}

/** Draw `count` cards, reshuffling the discard pile when the deck runs out. */
export function drawCards(run, count) {
  const b = run.battle;
  for (let i = 0; i < count; i++) {
    if (b.hand.length >= 10) return;
    if (b.drawPile.length === 0) {
      if (b.discardPile.length === 0) return;
      b.drawPile = run.rng.shuffle(b.discardPile);
      b.discardPile = [];
      run.log.push('Discard reshuffled into the deck.');
    }
    b.hand.push(b.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const b = run.battle;
  b.myBlock = first ? b.myBlock : 0;
  b.energy = BASE_ENERGY + (first && hasRelic(run, 'storm-bell') ? 1 : 0);
  b.playedThisTurn = 0;
  b.lastAttack = null;
  b.retainHand = false;
  tickBurn(run, 'me');
  if (checkEnd(run)) return;
  drawCards(run, HAND_SIZE + (first && hasRelic(run, 'tide-pearl') ? 1 : 0));
  b.intent = planIntent(run);
}

/** Burn ticks at the start of the victim's turn, then decays by 1. */
function tickBurn(run, who) {
  const b = run.battle;
  const st = who === 'me' ? b.me : b.foe;
  if (st.burn <= 0) return;
  const dmg = st.burn;
  st.burn = Math.max(0, st.burn - 1);
  if (who === 'me') { run.hp -= dmg; run.log.push(`Burn sears you for ${dmg}.`); }
  else { b.foeHp -= dmg; run.log.push(`Burn sears ${b.rival.name} for ${dmg}.`); }
}

/** Damage through Ward; Exposed adds 50%, Frostbite (weak) cuts 25%. */
export function dealDamage(run, target, base, sourceStatuses) {
  const b = run.battle;
  let dmg = base + (sourceStatuses?.strength ?? 0);
  if (sourceStatuses?.weak > 0) dmg = Math.floor(dmg * 0.75);
  const victim = target === 'foe' ? b.foe : b.me;
  if (victim.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  if (target === 'foe') {
    const absorbed = Math.min(b.foeBlock, dmg);
    b.foeBlock -= absorbed;
    b.foeHp -= dmg - absorbed;
  } else {
    const absorbed = Math.min(b.myBlock, dmg);
    b.myBlock -= absorbed;
    run.hp -= dmg - absorbed;
  }
  return dmg;
}

/** Can the card at hand index `i` be played right now? Returns a reason. */
export function playability(run, i) {
  const b = run.battle;
  if (!b || b.over) return { ok: false, why: 'duel over' };
  const card = CARD_BY_ID[b.hand[i]];
  if (!card) return { ok: false, why: 'no card' };
  if (card.cost > b.energy) return { ok: false, why: 'not enough Energy' };
  if (card.fx.echo && !b.lastAttack) return { ok: false, why: 'no attack to echo' };
  return { ok: true, card };
}

/** Play the card at hand index `i`. Returns true when it resolved. */
export function playCard(run, i) {
  const check = playability(run, i);
  if (!check.ok) return false;
  const b = run.battle;
  const card = check.card;
  b.hand.splice(i, 1);
  b.energy -= card.cost;
  b.playedThisTurn += 1;
  run.cardsPlayed += 1;
  run.bestCombo = Math.max(run.bestCombo, b.playedThisTurn);
  applyCardFx(run, card);
  run.log.push(`You play ${card.name}.`);
  if (card.type === 'attack' && !card.fx.echo) b.lastAttack = card;
  if (card.fx.exhaustSelf) b.exhaustPile.push(card.id);
  else b.discardPile.push(card.id);
  checkEnd(run);
  return true;
}

function applyCardFx(run, card) {
  const b = run.battle;
  const fx = card.fx;
  if (fx.echo && b.lastAttack) { applyCardFx(run, b.lastAttack); return; }
  const hits = fx.hits ?? 1;
  for (let h = 0; h < hits && fx.dmg; h++) {
    dealDamage(run, 'foe', fx.dmg, b.me);
    if (b.foe.thorns > 0) dealDamage(run, 'me', b.foe.thorns, null);
    if (b.foeHp <= 0) break;
  }
  if (fx.block) b.myBlock += fx.block;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.energy) b.energy += fx.energy;
  if (fx.burn) b.foe.burn += fx.burn;
  if (fx.weak) b.foe.weak += fx.weak;
  if (fx.vulnerable) b.foe.vulnerable += fx.vulnerable;
  if (fx.strength) b.me.strength += fx.strength;
  if (fx.thorns) b.me.thorns += fx.thorns;
  if (fx.purge) { b.me.burn = 0; b.me.weak = 0; b.me.vulnerable = 0; }
  if (fx.retain) b.retainHand = true;
  if (fx.draw) drawCards(run, fx.draw);
}

/** End the player's turn: discard, then the rival acts on its telegraphed intent. */
export function endTurn(run) {
  const b = run.battle;
  if (!b || b.over) return;
  if (!b.retainHand) { b.discardPile.push(...b.hand); b.hand = []; }
  decayStatuses(b.me);
  rivalActs(run);
  if (checkEnd(run)) return;
  decayStatuses(b.foe);
  b.turn += 1;
  b.foeHandSize = 3 + run.rng.int(3);
  beginPlayerTurn(run);
}

function decayStatuses(st) {
  st.weak = Math.max(0, st.weak - 1);
  st.vulnerable = Math.max(0, st.vulnerable - 1);
}

/** The rival's next move, telegraphed to the player before they commit. */
export function planIntent(run) {
  const b = run.battle;
  const rival = b.rival;
  const move = rival.pattern[(b.turn - 1) % rival.pattern.length];
  const [lo, hi] = rival.strike;
  const roll = () => lo + run.rng.int(hi - lo + 1);
  switch (move) {
    case 'strike': return { move, label: `Strike ${lo}–${hi}`, dmg: roll() };
    case 'surge': return { move, label: `Surge ${lo}–${hi} ×2`, dmg: roll() };
    case 'nova': return { move, label: `Nova ${hi + 6}`, dmg: hi + 6 };
    case 'guard': return { move, label: `Guard +${rival.guard}`, block: rival.guard };
    case 'kindle': return { move, label: 'Kindle: 3 Burn', burn: 3 };
    case 'thorns': return { move, label: 'Grow Thorns +3', thorns: 3 };
    case 'expose': return { move, label: 'Expose: 2 Exposed', vulnerable: 2 };
    default: return { move: 'strike', label: `Strike ${lo}–${hi}`, dmg: roll() };
  }
}

function rivalActs(run) {
  const b = run.battle;
  b.foeBlock = 0;
  tickBurn(run, 'foe');
  if (b.foeHp <= 0) return;
  const intent = b.intent ?? planIntent(run);
  const name = b.rival.name;
  if (intent.dmg) {
    const times = intent.move === 'surge' ? 2 : 1;
    for (let t = 0; t < times; t++) {
      dealDamage(run, 'me', intent.dmg, b.foe);
      if (b.me.thorns > 0) dealDamage(run, 'foe', b.me.thorns, null);
    }
    run.log.push(`${name} uses ${intent.label.split(':')[0]}.`);
  }
  if (intent.block) { b.foeBlock += intent.block; run.log.push(`${name} raises a guard.`); }
  if (intent.burn) { b.me.burn += intent.burn; run.log.push(`${name} sets you burning.`); }
  if (intent.thorns) { b.foe.thorns += intent.thorns; run.log.push(`${name} grows thorns.`); }
  if (intent.vulnerable) { b.me.vulnerable += intent.vulnerable; run.log.push(`${name} exposes your guard.`); }
}

/** Resolve duel end: score, heal, draft offers, or campaign victory/defeat. */
export function checkEnd(run) {
  const b = run.battle;
  if (!b || b.over) return b?.over ?? false;
  if (run.hp <= 0) {
    run.hp = 0;
    b.over = true;
    run.screen = 'defeat';
    run.log.push('Your light gutters out…');
    return true;
  }
  if (b.foeHp <= 0) {
    b.over = true;
    run.wins += 1;
    let gained = 120 + run.stage * 90 + Math.max(0, 30 - b.turn * 2) + run.hp;
    if (hasRelic(run, 'gilded-quill')) gained = Math.round(gained * 1.25);
    run.score += gained;
    run.log.push(`${b.rival.name} yields! +${gained} score.`);
    if (hasRelic(run, 'moon-chalice')) run.hp = Math.min(run.maxHp, run.hp + 8);
    if (run.stage >= RIVALS.length - 1) {
      run.score += 500;
      run.screen = 'victory';
    } else {
      run.draft = makeDraft(run);
      run.screen = 'draft';
    }
    return true;
  }
  return false;
}

/** Between-duel rewards: pick 1 card, 1 relic, or rest to heal. */
export function makeDraft(run) {
  const cardCount = hasRelic(run, 'star-lens') ? 4 : 3;
  const cards = sample(run.rng, DRAFT_POOL, cardCount).map((c) => c.id);
  const relicPool = Object.values(RELIC_BY_ID).filter((r) => !run.relics.includes(r.id));
  const relic = relicPool.length ? run.rng.pick(relicPool).id : null;
  return { cards, relic, heal: 18, picked: false };
}

/** Take a draft reward ('card' | 'relic' | 'heal') and advance the ladder. */
export function takeDraft(run, kind, cardId = null) {
  const d = run.draft;
  if (!d || d.picked) return false;
  if (kind === 'card' && d.cards.includes(cardId)) run.deck.push(cardId);
  else if (kind === 'relic' && d.relic) run.relics.push(d.relic);
  else if (kind === 'heal') run.hp = Math.min(run.maxHp, run.hp + d.heal);
  else return false;
  d.picked = true;
  run.stage += 1;
  startBattle(run);
  return true;
}

/** One-line summary used by the HUD and the end screens. */
export function runSummary(run) {
  return {
    score: run.score,
    wins: run.wins,
    stage: run.stage + 1,
    deckSize: run.deck.length,
    relics: run.relics.length,
    cardsPlayed: run.cardsPlayed,
    bestCombo: run.bestCombo,
  };
}
