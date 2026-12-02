import { HEIGHT, WIDTH } from './game-kit.js';
import { sproutSwarm, orbitSalvage, meteorGuard, cometCatcher } from './action.js';
import { neonRally, ridgeRunner, coinClimb, pinpoint } from './reflex.js';
import { bubbleBreaker, gridSnake, pulsePong, trailDuel } from './classics.js';

const games = {
  'sprout-swarm': sproutSwarm,
  'orbit-salvage': orbitSalvage,
  'meteor-guard': meteorGuard,
  'comet-catcher': cometCatcher,
  'neon-rally': neonRally,
  'ridge-runner': ridgeRunner,
  'coin-climb': coinClimb,
  pinpoint,
  'bubble-breaker': bubbleBreaker,
  'grid-snake': gridSnake,
  'pulse-pong': pulsePong,
  'trail-duel': trailDuel,
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const overlay = document.getElementById('overlay');
const title = document.getElementById('title');
const instructions = document.getElementById('instructions');
const start = document.getElementById('start');
const game = games[new URLSearchParams(location.search).get('game')];
const held = new Set();
const pressed = new Set();
const pointer = { x: WIDTH / 2, y: HEIGHT / 2, down: false };
let match;
let frame = 0;
let last = 0;
let tap;

function startGame() {
  cancelAnimationFrame(frame);
  held.clear();
  pressed.clear();
  pointer.down = false;
  tap = undefined;
  match = game.create();
  last = 0;
  overlay.hidden = true;
  frame = requestAnimationFrame(tick);
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
  last = now;
  const input = {
    x: Number(held.has('right')) - Number(held.has('left')),
    y: Number(held.has('down')) - Number(held.has('up')),
    action: held.has('action'), pressed, pointer, tap,
  };
  const result = match.update(dt, input);
  pressed.clear();
  tap = undefined;
  match.draw(ctx);
  if (result) {
    title.textContent = result;
    instructions.textContent = game.controls;
    start.textContent = 'Play again';
    overlay.hidden = false;
    start.focus();
    return;
  }
  frame = requestAnimationFrame(tick);
}

function movePointer(event) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = (event.clientX - bounds.left) / bounds.width * WIDTH;
  pointer.y = (event.clientY - bounds.top) / bounds.height * HEIGHT;
}

if (!game) {
  title.textContent = 'Game unavailable';
  instructions.textContent = 'Choose a game from the arcade.';
} else {
  const keys = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'action',
  };
  document.title = game.name;
  canvas.setAttribute('aria-label', `${game.name} playing field`);
  title.textContent = game.name;
  instructions.textContent = game.controls;
  start.hidden = false;
  game.create().draw(ctx);
  start.addEventListener('click', startGame);
  window.addEventListener('keydown', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (overlay.hidden && key === 'r' && !event.repeat) {
      startGame();
      return;
    }
    const action = keys[key];
    if (!action || !overlay.hidden) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', event => {
    held.delete(keys[event.key.length === 1 ? event.key.toLowerCase() : event.key]);
  });
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); pointer.down = false; });
  canvas.addEventListener('pointermove', movePointer);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    movePointer(event);
    canvas.setPointerCapture(event.pointerId);
    pointer.down = true;
    tap = { x: pointer.x, y: pointer.y };
  });
  canvas.addEventListener('lostpointercapture', () => { pointer.down = false; });
}
