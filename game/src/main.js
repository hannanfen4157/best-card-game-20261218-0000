// main.js — Emberfall Accord entry point. Owns the run state, mouse and
// keyboard input, screen routing, sound triggers and the best-score record.
// All rules live in engine.js; all drawing lives in render.js.

import { CARD_BY_ID } from './cards.js';
import { createRun, endTurn, playCard, playability, startBattle, takeDraft } from './engine.js';
import { renderBattle, renderDraft, renderEnd, renderHelp, renderTitle } from './render.js';
import { shotState } from './shots.js';
import { isMuted, setMuted, sfx, startMusic, unlockAudio } from './audio.js';

const BEST_KEY = 'emberfall-accord-best';
const params = new URLSearchParams(location.search);
const seed = params.get('seed') ?? String(Math.floor(Math.random() * 1e9));
const shot = params.get('shot');

let best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
let run = (shot && shotState(shot, seed)) || createRun(seed);
let helpOpen = false;
let shake = false;
let foeHit = false;

const app = document.getElementById('app');

/** Persist a new best score the moment it is beaten. */
function recordBest() {
  if (run.score > best) {
    best = run.score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

/** Draw the current screen (plus the rules overlay when open). */
export function render() {
  recordBest();
  let html;
  switch (run.screen) {
    case 'battle': html = renderBattle(run, best, { shake, foeHit }); break;
    case 'draft': html = renderDraft(run, best); break;
    case 'victory': html = renderEnd(run, best, true); break;
    case 'defeat': html = renderEnd(run, best, false); break;
    default: html = renderTitle(run, best);
  }
  app.innerHTML = html + (helpOpen ? renderHelp() : '');
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.textContent = isMuted() ? '♪ Muted' : '♪ Sound';
  shake = false;
  foeHit = false;
}

/** Sound + shake feedback matched to what just happened in the engine. */
function feedback(before, cardId = null) {
  const card = cardId ? CARD_BY_ID[cardId] : null;
  if (run.screen === 'victory') { sfx.victory(); return; }
  if (run.screen === 'defeat') { sfx.defeat(); return; }
  if (run.screen === 'draft' && before !== 'draft') { sfx.draft(); return; }
  if (run.hp < before.hp) { sfx.hurt(); shake = true; }
  if (run.battle && before.foeHp !== null && run.battle.foeHp < before.foeHp) foeHit = true;
  if (!card) return;
  if (card.type === 'attack') sfx.attack();
  else if (card.fx.heal) sfx.heal();
  else if (card.fx.burn) sfx.burn();
  else if (card.fx.block) sfx.block();
  else sfx.play();
}

const snapshot = () => ({ screen: run.screen, hp: run.hp, foeHp: run.battle?.foeHp ?? null });

/** Play hand card i if legal; otherwise buzz and explain in the log. */
export function tryPlay(i) {
  const check = playability(run, i);
  if (!check.ok) {
    sfx.deny();
    run.log.push(`Cannot play that: ${check.why}.`);
    render();
    return false;
  }
  const before = snapshot();
  const cardId = run.battle.hand[i];
  playCard(run, i);
  feedback(before, cardId);
  render();
  return true;
}

/** End the turn and let the rival act on its telegraphed intent. */
export function tryEndTurn() {
  if (run.screen !== 'battle') return;
  const before = snapshot();
  endTurn(run);
  feedback(before);
  sfx.draw();
  render();
}

/** Start (or restart) a campaign, honouring the seed box on the title. */
export function startCampaign(seedValue) {
  run = createRun(seedValue ?? run.seed);
  startBattle(run);
  helpOpen = false;
  sfx.draft();
  render();
}

function onAction(action, el) {
  unlockAudio();
  startMusic();
  switch (action) {
    case 'start': {
      const input = document.getElementById('seed-input');
      startCampaign(input?.value?.trim() || run.seed);
      break;
    }
    case 'reseed': {
      const input = document.getElementById('seed-input');
      run = createRun(input?.value?.trim() || seed);
      sfx.click();
      render();
      break;
    }
    case 'title': run = createRun(run.seed); render(); break;
    case 'end-turn': tryEndTurn(); break;
    case 'draft-card': if (takeDraft(run, 'card', el.dataset.card)) { sfx.draft(); render(); } break;
    case 'draft-relic': if (takeDraft(run, 'relic')) { sfx.draft(); render(); } break;
    case 'draft-heal': if (takeDraft(run, 'heal')) { sfx.heal(); render(); } break;
    case 'help': helpOpen = true; sfx.click(); render(); break;
    case 'help-close': helpOpen = false; render(); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    default: break;
  }
}

app.addEventListener('click', (event) => {
  unlockAudio();
  const cardEl = event.target.closest('[data-hand]');
  if (cardEl && run.screen === 'battle' && !helpOpen) {
    tryPlay(Number(cardEl.dataset.hand));
    return;
  }
  const el = event.target.closest('[data-action]');
  if (el) onAction(el.dataset.action, el);
});

document.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT') return;
  unlockAudio();
  const key = event.key.toLowerCase();
  if (key === 'h' || key === '?') { helpOpen = !helpOpen; render(); return; }
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (helpOpen) { if (key === 'escape') { helpOpen = false; render(); } return; }
  if (run.screen === 'battle') {
    if (/^[1-9]$/.test(key)) tryPlay(Number(key) - 1);
    else if (key === 'enter' || key === ' ' || key === 'e') { event.preventDefault(); tryEndTurn(); }
  } else if (key === 'enter' && (run.screen === 'title' || run.screen === 'victory' || run.screen === 'defeat')) {
    startCampaign(run.seed);
  }
});

render();
