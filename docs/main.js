import { openCatalog } from './crypto.js';

const byId = id => document.getElementById(id);
const gate = byId('gate');
const library = byId('library');
const player = byId('player');
const form = byId('unlock-form');
const passphrase = byId('passphrase');
const unlock = byId('unlock');
const notice = byId('gate-status');
const gamesList = byId('games');
const lock = byId('lock');
const frameSlot = byId('frame-slot');
const full = byId('fullscreen');
const menuToggle = byId('player-menu-toggle');
const menu = byId('player-menu');
let sealedCatalog;
let lastGameButton;

function show(view) {
  gate.hidden = view !== gate;
  library.hidden = view !== library;
  player.hidden = view !== player;
  lock.hidden = view === gate;
}

function setMenu(open) {
  menu.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
  if (open) byId('resume').focus();
}

function updateFullscreen() {
  const active = document.fullscreenElement === player || player.classList.contains('viewport');
  full.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
}

async function exitFullscreen() {
  player.classList.remove('viewport');
  if (document.fullscreenElement === player) await document.exitFullscreen().catch(() => {});
  updateFullscreen();
}

async function toggleFullscreen() {
  if (document.fullscreenElement === player || player.classList.contains('viewport')) {
    await exitFullscreen();
    return;
  }
  if (document.fullscreenEnabled && player.requestFullscreen) {
    try {
      await player.requestFullscreen();
      updateFullscreen();
      return;
    } catch {
      // Expand within the viewport if the browser declines native fullscreen.
    }
  }
  player.classList.add('viewport');
  updateFullscreen();
}

function playGame(game, button) {
  lastGameButton = button;
  setMenu(false);
  byId('player-title').textContent = game.name;
  const frame = document.createElement('iframe');
  frame.title = game.name;
  frame.referrerPolicy = 'no-referrer';
  frame.allow = "fullscreen 'none'";
  frame.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-pointer-lock');
  frame.src = game.url;
  frameSlot.replaceChildren(frame);

  show(player);
  full.focus();
}

async function stopPlayer() {
  setMenu(false);
  await exitFullscreen();
  frameSlot.replaceChildren();
  byId('player-title').textContent = '';
}

function showGames(catalog) {
  const items = catalog.map(game => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const art = document.createElement('span');
    const info = document.createElement('span');
    const title = document.createElement('span');
    const description = document.createElement('span');
    button.type = 'button';
    button.className = 'game-card';
    art.className = 'game-art';
    art.setAttribute('aria-hidden', 'true');
    info.className = 'game-info';
    title.className = 'game-name';
    title.textContent = game.name;
    description.className = 'game-description';
    description.textContent = game.description;
    info.append(title, description);
    button.append(art, info);
    button.addEventListener('click', () => playGame(game, button));
    item.append(button);
    return item;
  });

  gamesList.replaceChildren(...items);
  show(library);
  byId('library-title').focus();
}

async function lockArcade() {
  await stopPlayer();
  gamesList.replaceChildren();
  lastGameButton = undefined;
  notice.textContent = '';
  show(gate);
  passphrase.focus();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!sealedCatalog || unlock.disabled) return;
  unlock.disabled = true;
  passphrase.readOnly = true;
  notice.textContent = '';

  try {
    showGames(await openCatalog(sealedCatalog, passphrase.value));
    passphrase.value = '';
  } catch {
    notice.textContent = 'That password didn’t unlock the arcade.';
    passphrase.focus();
    passphrase.select();
  } finally {
    passphrase.readOnly = false;
    unlock.disabled = false;
  }
});

lock.addEventListener('click', lockArcade);
byId('player-lock').addEventListener('click', lockArcade);
full.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', updateFullscreen);
menuToggle.addEventListener('click', () => setMenu(menu.hidden));
byId('resume').addEventListener('click', () => { setMenu(false); menuToggle.focus(); });
byId('back').addEventListener('click', async () => {
  await stopPlayer();
  show(library);
  lastGameButton?.focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || player.hidden) return;
  if (!menu.hidden) { setMenu(false); menuToggle.focus(); }
  else if (player.classList.contains('viewport')) exitFullscreen();
});

try {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto unavailable.');
  const response = await fetch('./catalog.enc.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('Catalog unavailable.');
  sealedCatalog = await response.json();
  unlock.disabled = false;
} catch {
  notice.textContent = 'The arcade is unavailable. Open its HTTPS link and reload.';
}
