// render.js — every pixel of Emberfall Accord is drawn here: DOM cards with
// inline-SVG suit art, the duel table, the Accord ladder, draft offers and
// the win/loss screens. Rendering is a pure function of the run state;
// main.js owns input and re-renders after each engine step.

import { CARD_BY_ID, RELIC_BY_ID, RIVALS, SUITS } from './cards.js';
import { currentRival, playability, runSummary } from './engine.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Original suit emblems drawn as inline SVG (flame, wave, leaf, star). */
export function suitArt(suit, size = 64) {
  const { hue, deep } = SUITS[suit];
  const paths = {
    ember: `<path d="M32 4 C40 18 52 24 52 40 a20 20 0 1 1 -40 0 C12 26 24 18 32 4Z" fill="${hue}"/><path d="M32 26 C37 34 43 37 43 45 a11 11 0 1 1 -22 0 C21 37 27 33 32 26Z" fill="#ffd166"/>`,
    tide: `<path d="M4 24 q10-12 20 0 t20 0 t16 0 v10 q-8 10-16 0 t-20 0 t-20 0 Z" fill="${hue}"/><path d="M4 42 q10-12 20 0 t20 0 t16 0 v10 q-8 10-16 0 t-20 0 t-20 0Z" fill="${deep}" opacity=".85"/><circle cx="48" cy="14" r="6" fill="#bfe9ff"/>`,
    thorn: `<path d="M32 58 C14 44 10 24 16 6 C34 10 48 22 48 40 C48 52 40 58 32 58Z" fill="${hue}"/><path d="M20 52 C28 38 38 26 46 16" stroke="${deep}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    star: `<path d="M32 4 L39 25 L61 25 L43 38 L50 60 L32 47 L14 60 L21 38 L3 25 L25 25Z" fill="${hue}"/><circle cx="32" cy="32" r="6" fill="#f3e8ff"/>`,
  };
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${paths[suit]}</svg>`;
}

/** A rival portrait: hooded silhouette tinted by suit, drawn in SVG. */
export function rivalPortrait(rival, size = 120) {
  const { hue, deep } = SUITS[rival.suit];
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="${deep}"/>
    <circle cx="60" cy="60" r="56" fill="none" stroke="${hue}" stroke-width="3"/>
    <path d="M60 18 C82 30 88 52 84 76 L36 76 C32 52 38 30 60 18Z" fill="#17122b"/>
    <circle cx="48" cy="52" r="5" fill="${hue}"/><circle cx="72" cy="52" r="5" fill="${hue}"/>
    <path d="M28 108 C36 86 84 86 92 108Z" fill="${hue}" opacity=".8"/>
    <g transform="translate(44,78) scale(.5)">${suitArt(rival.suit, 64).replace(/<\/?svg[^>]*>/g, '')}</g>
  </svg>`;
}

/** One playable card face: cost gem, name, suit art, type line, rules text. */
export function cardFace(card, { playable = true, index = -1, small = false } = {}) {
  const suit = SUITS[card.suit];
  const rarity = card.rarity === 'rare' ? '★ Rare' : card.rarity === 'common' ? 'Common' : 'Starter';
  return `<button class="card suit-${card.suit} ${playable ? 'playable' : 'unplayable'} ${small ? 'small' : ''}"
      ${index >= 0 ? `data-hand="${index}"` : ''} style="--hue:${suit.hue};--deep:${suit.deep}"
      aria-label="${esc(card.name)}, cost ${card.cost}. ${esc(card.text)}">
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art">${suitArt(card.suit, small ? 44 : 62)}</span>
    <span class="card-type">${suit.glyph} ${suit.name} · ${card.type} · ${rarity}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-key">${index >= 0 && index < 9 ? index + 1 : ''}</span>
  </button>`;
}

/** A face-down card back with the Accord sigil, for the rival's hand. */
export function cardBack(small = false) {
  return `<div class="card back ${small ? 'small' : ''}" aria-hidden="true">
    <span class="back-sigil">▲≈✦★</span><span class="back-ring"></span></div>`;
}

function statusPips(st) {
  const defs = [
    ['burn', '🔥 Burn', '#ff7a3c'], ['weak', '❄ Frostbite', '#7dd3fc'],
    ['vulnerable', '◎ Exposed', '#c792ff'], ['strength', '⚔ Might', '#ffd166'],
    ['thorns', '✦ Thorns', '#5fd35f'],
  ];
  const pips = defs.filter(([k]) => st[k] > 0)
    .map(([k, label, color]) => `<span class="pip" style="--c:${color}">${label} ${st[k]}</span>`).join('');
  return pips || '<span class="pip dim">no effects</span>';
}

function hpBar(hp, max, cls) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">♥ ${hp} / ${max}</span></div>`;
}

function hud(run, best) {
  const s = runSummary(run);
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</span>`;
  }).join('');
  return `<header class="hud">
    <span class="hud-title">EMBERFALL ACCORD</span>
    <span class="hud-stat">Duel ${Math.min(s.stage, RIVALS.length)} / ${RIVALS.length}</span>
    <span class="hud-stat">Score <b>${s.score}</b></span>
    <span class="hud-stat">Best <b>${best}</b></span>
    <span class="hud-stat">Deck ${s.deckSize}</span>
    <span class="hud-relics">${relics}</span>
    <span class="hud-spacer"></span>
    <button class="hud-btn" data-action="help">? Rules</button>
    <button class="hud-btn" data-action="mute" id="mute-btn">♪ Sound</button>
  </header>`;
}

/** Title screen: hero fan of cards, the five-rival ladder, best score. */
export function renderTitle(run, best) {
  const fan = ['pyre-oath', 'moon-tide', 'elder-oak', 'starfall', 'echo-blade']
    .map((id, i) => `<div class="fan-card" style="--tilt:${(i - 2) * 9}deg;--lift:${Math.abs(i - 2) * 14}px">${cardFace(CARD_BY_ID[id])}</div>`)
    .join('');
  const ladder = RIVALS.map((r, i) => `<li class="ladder-rung">
      ${rivalPortrait(r, 44)}<span><b>${i + 1}. ${esc(r.name)}</b><small>${esc(r.title)} · ♥ ${r.hp} · ${esc(r.sigText)}</small></span>
    </li>`).join('');
  return `<section class="screen title-screen">
    <h1 class="game-title">EMBERFALL<br><span>ACCORD</span></h1>
    <p class="tagline">A campaign card duel across four suits. Build your deck,
      read each rival's intent, and climb the Accord ladder — five duels, one verdict.</p>
    <div class="fan">${fan}</div>
    <div class="title-cols">
      <div class="panel"><h2>The Accord Ladder</h2><ol class="ladder">${ladder}</ol></div>
      <div class="panel how">
        <h2>How to play</h2>
        <ul>
          <li><b>Energy:</b> 3 per turn. Cards cost 0–3 — click a card or press <kbd>1</kbd>–<kbd>9</kbd>.</li>
          <li><b>Intent:</b> your rival telegraphs their next move. Ward blocks, Frostbite weakens, Exposed amplifies, Burn ticks.</li>
          <li><b>Draft:</b> after each victory take a new card, a relic, or rest to heal.</li>
          <li><b>Score:</b> fast wins and leftover health pay more. Best score is kept on this device.</li>
        </ul>
        <p class="best-line">Best score: <b>${best}</b></p>
        <button class="big-btn" data-action="start">Begin the Accord ▶</button>
        <p class="seed-line">Run seed <input id="seed-input" value="${esc(run.seed)}" size="12" aria-label="Run seed">
          <button class="hud-btn" data-action="reseed">Use seed</button></p>
      </div>
    </div>
  </section>`;
}

/** The duel table: rival portrait + hand backs + intent, player hand, piles. */
export function renderBattle(run, best, fx = {}) {
  const b = run.battle;
  const rival = b.rival;
  const foeHand = Array.from({ length: b.foeHandSize }, () => cardBack(true)).join('');
  const hand = b.hand.map((id, i) =>
    `<div class="hand-slot" style="--tilt:${(i - (b.hand.length - 1) / 2) * 3}deg">${cardFace(CARD_BY_ID[id], { playable: playability(run, i).ok, index: i })}</div>`).join('');
  const energyPips = Array.from({ length: Math.max(3, b.energy) }, (_, i) =>
    `<span class="energy ${i < b.energy ? 'on' : ''}">◆</span>`).join('');
  const log = run.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('');
  return `${hud(run, best)}
  <section class="screen battle-screen ${fx.shake ? 'shake' : ''}">
    <div class="foe-zone">
      <div class="foe-card panel ${fx.foeHit ? 'foe-hit' : ''}">
        ${rivalPortrait(rival, 104)}
        <div class="foe-info">
          <h2>${esc(rival.name)}</h2><p class="foe-title">${esc(rival.title)}</p>
          ${hpBar(b.foeHp, b.foeMaxHp, 'foe')}
          <div class="pips">${b.foeBlock > 0 ? `<span class="pip" style="--c:#9fd8ff">🛡 Ward ${b.foeBlock}</span>` : ''}${statusPips(b.foe)}</div>
        </div>
        <div class="intent" title="What the rival will do after your turn">
          <small>NEXT MOVE</small><b>${esc(b.intent?.label ?? '—')}</b>
          <small>${esc(rival.sigText)}</small>
        </div>
      </div>
      <div class="foe-hand" aria-label="Rival hand, face down">${foeHand}</div>
    </div>
    <div class="table-mid">
      <div class="pile" title="Draw pile"><div class="pile-stack">${cardBack(true)}</div><span>Draw ${b.drawPile.length}</span></div>
      <div class="log panel">${log}</div>
      <div class="pile" title="Discard pile"><div class="pile-stack dim">${cardBack(true)}</div><span>Discard ${b.discardPile.length}</span></div>
    </div>
    <div class="player-zone">
      <div class="player-info panel">
        <h2>You — Accord Challenger</h2>
        ${hpBar(run.hp, run.maxHp, 'me')}
        <div class="pips">${b.myBlock > 0 ? `<span class="pip" style="--c:#9fd8ff">🛡 Ward ${b.myBlock}</span>` : ''}${statusPips(b.me)}</div>
        <div class="energy-row"><span>Energy</span>${energyPips}<b>${b.energy}</b></div>
        <div class="turn-line">Turn ${b.turn} · Score ${run.score}</div>
        <button class="big-btn end-turn" data-action="end-turn">End Turn ⏎</button>
      </div>
      <div class="hand">${hand || '<p class="empty-hand">Hand empty — end your turn.</p>'}</div>
    </div>
  </section>`;
}

/** Between-duel draft: three (or four) cards, a relic, or a rest. */
export function renderDraft(run, best) {
  const d = run.draft;
  const rival = currentRival(run);
  const cards = d.cards.map((id) =>
    `<div class="draft-choice"><button class="draft-pick" data-action="draft-card" data-card="${id}">${cardFace(CARD_BY_ID[id])}</button>
     <span>Add to deck</span></div>`).join('');
  const relic = d.relic ? RELIC_BY_ID[d.relic] : null;
  return `${hud(run, best)}
  <section class="screen draft-screen">
    <h1 class="screen-title">Victory — choose your spoils</h1>
    <p class="tagline">${esc(rival.name)} yields. Score <b>${run.score}</b> · ♥ ${run.hp}/${run.maxHp} ·
      deck of ${run.deck.length}. Next: <b>${esc(RIVALS[run.stage + 1]?.name ?? '')}</b>.</p>
    <div class="draft-row">${cards}</div>
    <div class="draft-alt">
      ${relic ? `<button class="panel alt-choice" data-action="draft-relic">
        <span class="relic-big">${relic.glyph}</span><b>${esc(relic.name)}</b><small>${esc(relic.text)}</small>
        <span class="alt-tag">Take the relic</span></button>` : ''}
      <button class="panel alt-choice" data-action="draft-heal">
        <span class="relic-big">✚</span><b>Rest at the ember shrine</b><small>Heal ${d.heal} health.</small>
        <span class="alt-tag">Rest &amp; heal</span></button>
    </div>
  </section>`;
}

/** Campaign victory and defeat share one summary layout. */
export function renderEnd(run, best, won) {
  const s = runSummary(run);
  const rival = currentRival(run);
  const fan = ['starfall', 'pyre-oath', 'elder-oak']
    .map((id, i) => `<div class="fan-card" style="--tilt:${(i - 1) * 10}deg;--lift:${Math.abs(i - 1) * 12}px">${cardFace(CARD_BY_ID[id])}</div>`).join('');
  return `<section class="screen end-screen ${won ? 'won' : 'lost'}">
    <h1 class="game-title ${won ? '' : 'dim'}">${won ? 'THE ACCORD<br><span>IS YOURS</span>' : 'THE EMBER<br><span>FADES</span>'}</h1>
    <p class="tagline">${won
      ? 'All five duelists yield. Four suits, one verdict — and it names you.'
      : `${esc(rival.name)} keeps the gate. Your deck falls silent at duel ${s.stage} of ${RIVALS.length}.`}</p>
    <div class="fan">${fan}</div>
    <div class="panel summary">
      <div><small>Final score</small><b>${s.score}</b></div>
      <div><small>Best score</small><b>${best}</b></div>
      <div><small>Duels won</small><b>${s.wins} / ${RIVALS.length}</b></div>
      <div><small>Cards played</small><b>${s.cardsPlayed}</b></div>
      <div><small>Best combo</small><b>${s.bestCombo} in a turn</b></div>
      <div><small>Deck / relics</small><b>${s.deckSize} / ${s.relics}</b></div>
    </div>
    <button class="big-btn" data-action="start">Play again ▶</button>
    <button class="hud-btn" data-action="title">Back to title</button>
  </section>`;
}

/** Rules overlay, toggled with ? or H. */
export function renderHelp() {
  const suits = Object.values(SUITS).map((s) =>
    `<li><span style="color:${s.hue}">${s.glyph} <b>${s.name}</b></span> — ${s.tag}</li>`).join('');
  return `<div class="overlay" data-action="help-close"><div class="panel help-panel" role="dialog" aria-label="Rules">
    <h2>Rules of the Accord</h2>
    <p>Climb five duels. Each turn you gain <b>3 Energy</b> and draw up to a hand of 5;
       unplayed cards are discarded. Your rival's <b>next move</b> is always shown —
       spend Ward and Frostbite to blunt it, Exposed and Burn to race it.</p>
    <ul>${suits}</ul>
    <ul>
      <li><b>Ward</b> absorbs damage, then fades at your next turn.</li>
      <li><b>Burn</b> ticks at the start of the victim's turn and decays.</li>
      <li><b>Frostbite</b> cuts attack damage by 25%; <b>Exposed</b> raises it by 50%.</li>
      <li><b>Thorns</b> punish every hit; <b>Might</b> adds to every attack.</li>
      <li>After each victory, draft a card, a relic, or rest. Health carries over!</li>
    </ul>
    <p>Keys: <kbd>1</kbd>–<kbd>9</kbd> play a card · <kbd>Enter</kbd>/<kbd>Space</kbd> end turn ·
       <kbd>H</kbd> rules · <kbd>M</kbd> mute.</p>
    <button class="big-btn" data-action="help-close">Back to the duel</button>
  </div></div>`;
}
