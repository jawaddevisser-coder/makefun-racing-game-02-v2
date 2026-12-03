// Grand Prix Puncak Neon: the entry point. It builds the canvas, the game and
// the loop — and, when the page is opened with ?shot=race|title|night|finish,
// stages that scene from its seed and freezes it, so a screenshot is a real
// frame of the game, the same every time it is taken.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEFAULT_SEED } from './config.js';
import { handleClick, handleKeyDown, handleKeyUp, makeGame, renderGame, stepGame } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? DEFAULT_SEED) || DEFAULT_SEED;
const game = makeGame(seed);

if (shot !== null) {
  stageShot(shot, game);
}

window.addEventListener('keydown', (event) => handleKeyDown(game, event));
window.addEventListener('keyup', (event) => handleKeyUp(game, event));
canvas.addEventListener('click', (event) => handleClick(game, event, canvas));

let last = performance.now();

/** The loop: step the race when it runs, always draw the frame. */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) stepGame(game, dt);
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
