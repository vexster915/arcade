import { openCatalog } from './crypto.js';

const byId = id => document.getElementById(id);
const home = byId('arcade-home');
const gate = byId('gate');
const form = byId('unlock-form');
const passphrase = byId('passphrase');
const unlock = byId('unlock');
const gateStatus = byId('gate-status');
const library = byId('library');
const gamesList = byId('games');
const player = byId('player');
const frameSlot = byId('frame-slot');
const fullscreen = byId('fullscreen');
const fullscreenStatus = byId('fullscreen-status');
let currentGame;
let sealedCatalog;

function isRegularClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function playGame(gameLink) {
  const frame = document.createElement('iframe');
  frame.title = gameLink.querySelector('.game-name').textContent;
  frame.referrerPolicy = 'no-referrer';
  frame.allow = "fullscreen 'none'";
  frame.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-pointer-lock');
  frame.src = gameLink.href;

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
  const items = games.map(game => {
    const item = document.createElement('li');
    const card = document.createElement('a');
    const art = document.createElement('span');
    const info = document.createElement('span');
    const title = document.createElement('span');
    const description = document.createElement('span');

    card.className = 'game-card';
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
    return item;
  });

  gamesList.replaceChildren(...items);
  gate.hidden = true;
  library.hidden = false;
  byId('library-title').focus();
}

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
    gateStatus.textContent = 'That password didn’t unlock the arcade.';
    passphrase.focus();
    passphrase.select();
  } finally {
    passphrase.readOnly = false;
    unlock.disabled = false;
  }
});

byId('lock').addEventListener('click', () => {
  gamesList.replaceChildren();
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
