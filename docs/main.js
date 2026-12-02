const byId = id => document.getElementById(id);
const home = byId('arcade-home');
const library = byId('library');
const player = byId('player');
const frameSlot = byId('frame-slot');
const fullscreen = byId('fullscreen');
const fullscreenStatus = byId('fullscreen-status');
let currentGame;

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

for (const gameLink of library.querySelectorAll('.game-card')) {
  gameLink.addEventListener('click', event => {
    if (!isRegularClick(event)) return;
    event.preventDefault();
    playGame(gameLink);
  });
}

home.addEventListener('click', event => {
  if (!currentGame || !isRegularClick(event)) return;
  event.preventDefault();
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
