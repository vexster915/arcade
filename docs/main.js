import { openCatalog } from './crypto.js?v=2';

const byId = id => document.getElementById(id);
const home = byId('arcade-home');
const gate = byId('gate');
const form = byId('unlock-form');
const passphrase = byId('passphrase');
const unlock = byId('unlock');
const gateStatus = byId('gate-status');
const library = byId('library');
const gamesList = byId('games');
const gameSearch = byId('search-games');
const categoryFilter = byId('game-category');
const gameCount = byId('game-count');
const player = byId('player');
const frameSlot = byId('frame-slot');
const fullscreen = byId('fullscreen');
const fullscreenStatus = byId('fullscreen-status');
let currentGame;
let sealedCatalog;
let cards = [];

function exitOnShiftEscape(event) {
  if (document.fullscreenElement !== frameSlot || event.key !== 'Escape' || !event.shiftKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  document.exitFullscreen().catch(() => {});
}

function isRegularClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function playGame(gameLink) {
  const frame = document.createElement('iframe');
  frame.title = gameLink.querySelector('.game-name').textContent;
  frame.referrerPolicy = 'no-referrer';
  frame.allow = "fullscreen 'none'";
  const gameUrl = new URL(gameLink.href);
  const arcadePuzzles = new URL('./puzzles/', location.href);
  const puzzle = gameUrl.origin === arcadePuzzles.origin && gameUrl.pathname.startsWith(arcadePuzzles.pathname);
  const permissions = ['allow-same-origin', 'allow-scripts', 'allow-forms', 'allow-pointer-lock'];
  if (puzzle) permissions.push('allow-downloads');
  frame.setAttribute('sandbox', permissions.join(' '));
  frame.src = gameLink.href;
  frame.addEventListener('load', () => {
    try {
      frame.contentWindow?.addEventListener('keydown', exitOnShiftEscape, true);
    } catch {
      // A cross-origin game controls its own keyboard events.
    }
  });

  frameSlot.replaceChildren(frame);
  currentGame = gameLink;
  fullscreenStatus.hidden = true;
  library.hidden = true;
  player.hidden = false;
  if (fullscreen.disabled) frame.focus();
  else fullscreen.focus({ preventScroll: true });
}

gamesList.addEventListener('click', event => {
  const gameLink = event.target.closest('.game-card');
  if (!gameLink || !isRegularClick(event)) return;
  event.preventDefault();
  playGame(gameLink);
});

function showGames(games) {
  const categories = new Set();
  cards = games.map(game => {
    const category = game.category ?? 'Other';
    categories.add(category);
    const item = document.createElement('li');
    const card = document.createElement('a');
    const art = document.createElement('span');
    const info = document.createElement('span');
    const title = document.createElement('span');
    const description = document.createElement('span');

    card.className = 'game-card';
    card.dataset.category = category;
    card.href = game.url;
    art.className = 'game-art';
    art.setAttribute('aria-hidden', 'true');
    info.className = 'game-info';
    title.className = 'game-name';
    title.textContent = game.name;
    description.className = 'game-description';
    description.textContent = game.description;

    info.append(title, description);
    card.append(art, info);
    item.append(card);
    return { item, category, search: `${game.name} ${game.description}`.toLowerCase() };
  });

  gameSearch.value = '';
  categoryFilter.replaceChildren(new Option('All categories', ''), ...Array.from(categories, category => new Option(category)));
  gamesList.replaceChildren(...cards.map(({ item }) => item));
  filterGames();
  gate.hidden = true;
  library.hidden = false;
  byId('library-title').focus();
}

function filterGames() {
  const query = gameSearch.value.trim().toLowerCase();
  const category = categoryFilter.value;
  let visible = 0;
  for (const card of cards) {
    card.item.hidden = Boolean((category && card.category !== category) || !card.search.includes(query));
    if (!card.item.hidden) visible++;
  }
  gameCount.textContent = visible === 0 ? 'No games match. Try another search.' : `${visible} ${visible === 1 ? 'game' : 'games'}`;
}

gameSearch.addEventListener('input', filterGames);
categoryFilter.addEventListener('change', filterGames);

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!sealedCatalog || unlock.disabled) return;
  unlock.disabled = true;
  passphrase.readOnly = true;
  gateStatus.textContent = '';

  try {
    showGames(await openCatalog(sealedCatalog, passphrase.value));
    passphrase.value = '';
  } catch {
    gateStatus.textContent = "That password didn't unlock the arcade.";
    passphrase.focus();
    passphrase.select();
  } finally {
    passphrase.readOnly = false;
    unlock.disabled = false;
  }
});

byId('lock').addEventListener('click', () => {
  cards = [];
  gamesList.replaceChildren();
  gameSearch.value = '';
  categoryFilter.replaceChildren(new Option('All categories', ''));
  gameCount.textContent = '';
  library.hidden = true;
  gateStatus.textContent = '';
  gate.hidden = false;
  passphrase.focus();
});

home.addEventListener('click', event => {
  if (!isRegularClick(event) || gate.hidden === false) return;
  event.preventDefault();
  if (!currentGame) return;
  frameSlot.replaceChildren();
  player.hidden = true;
  library.hidden = false;
  currentGame.focus();
  currentGame = undefined;
});

fullscreen.disabled = !document.fullscreenEnabled || typeof frameSlot.requestFullscreen !== 'function';
if (fullscreen.disabled) fullscreen.title = 'Fullscreen is unavailable in this browser view';
else if (!navigator.keyboard?.lock) fullscreen.title = 'Press Esc to exit fullscreen';

window.addEventListener('keydown', exitOnShiftEscape, true);
document.addEventListener('fullscreenchange', async () => {
  if (!navigator.keyboard?.lock) return;
  if (document.fullscreenElement !== frameSlot) {
    navigator.keyboard.unlock();
    return;
  }
  try {
    await navigator.keyboard.lock(['Escape']);
    fullscreen.title = 'Press Shift+Esc to exit fullscreen';
  } catch {
    fullscreen.title = 'Press Esc to exit fullscreen';
  }
});

fullscreen.addEventListener('click', async () => {
  try {
    fullscreenStatus.hidden = true;
    await frameSlot.requestFullscreen();
    frameSlot.firstElementChild?.focus();
  } catch {
    fullscreenStatus.textContent = 'Fullscreen is unavailable in this browser view.';
    fullscreenStatus.hidden = false;
  }
});

try {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto unavailable.');
  const response = await fetch('./catalog.enc.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('Catalog unavailable.');
  sealedCatalog = await response.json();
  unlock.disabled = false;
} catch {
  gateStatus.textContent = 'The arcade is unavailable. Open its HTTPS link and reload.';
}
