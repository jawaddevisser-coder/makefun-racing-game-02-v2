// The race itself: the title screen, the countdown, the laps, the podium.
// One game object holds the track, the cars, the smoke and the skid marks;
// the renderer and the HUD only read it, they never change it.
import { BOOST_TIME, DEFAULT_SEED, RACE_LAPS } from './config.js';
import { CARS } from './cars.js';
import { makeRandom } from './random.js';
import { buildTrack } from './track.js';
import { driveAi, driveAutopilot } from './ai.js';
import { collideCars, makeCar, raceOrder, respawnCar, stepCar, updateLap } from './physics.js';
import { renderWorld } from './render.js';
import { drawFinish, drawHud, drawTitle } from './hud.js';
import { beep, boostSound, countdownBeep, engineSound, makeAudio, startAudio } from './audio.js';

const STEP = 1 / 60;

/** A fresh game: the track built, the cars on the grid, the title showing. */
export function makeGame(seed = DEFAULT_SEED) {
  const track = buildTrack();
  const game = {
    track,
    seed,
    random: makeRandom(seed),
    state: 'title',
    selectedCar: 0,
    cars: [],
    player: null,
    time: 0,
    countdown: 0,
    message: '',
    messageTime: 0,
    particles: [],
    skids: [],
    audio: makeAudio(),
    keys: {},
    frozen: false,
    finishDelay: 0,
  };
  setupGrid(game);
  return game;
}

/** Put the five cars on the grid: the player's pick first, rivals behind it. */
export function setupGrid(game) {
  const playerDef = CARS[game.selectedCar];
  const rivals = CARS.filter((c) => c !== playerDef);
  const defs = [playerDef, ...rivals];
  game.cars = defs.map((def, i) => makeCar(def, i, game.track));
  game.player = game.cars[0];
  game.player.isPlayer = true;
  game.time = 0;
  game.countdown = 0;
  game.message = '';
  game.particles = [];
  game.skids = [];
  game.finishDelay = 0;
}

/** The countdown starts: three lights, then the green. */
export function startRace(game) {
  setupGrid(game);
  game.state = 'countdown';
  game.countdown = 3.6;
  game.goBeeped = false;
  game.message = '';
  startAudio(game.audio);
}

/** The player's input this step, from the keys held down. */
function playerInput(game) {
  const keys = game.keys;
  return {
    throttle: keys.ArrowUp || keys.KeyW ? 1 : 0,
    brake: Boolean(keys.ArrowDown || keys.KeyS),
    steer: (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0),
    drift: Boolean(keys.Space),
    boost: Boolean(keys.ShiftLeft || keys.ShiftRight),
  };
}

/** Smoke from a drifting car's rear wheels, and flames from a boosting one. */
export function exhaustEffects(game, car, input, dt) {
  const rearX = car.x - Math.cos(car.angle) * (car.def.length * 0.32);
  const rearY = car.y - Math.sin(car.angle) * (car.def.length * 0.32);
  if (car.drifting && Math.abs(car.speed) > 60) {
    if (game.random() < dt * 55) {
      game.particles.push({
        kind: 'smoke',
        x: rearX + (game.random() - 0.5) * 14,
        y: rearY + (game.random() - 0.5) * 14,
        vx: (game.random() - 0.5) * 30 - car.vx * 0.08,
        vy: (game.random() - 0.5) * 30 - car.vy * 0.08,
        life: 0.9,
        maxLife: 0.9,
        size: 9 + game.random() * 8,
      });
    }
    // The skid marks: one segment per rear wheel, per step.
    for (const side of [-1, 1]) {
      const wx = rearX - Math.sin(car.angle) * side * (car.def.width * 0.32);
      const wy = rearY + Math.cos(car.angle) * side * (car.def.width * 0.32);
      const px = wx - car.vx * dt;
      const py = wy - car.vy * dt;
      game.skids.push({ x1: px, y1: py, x2: wx, y2: wy, life: 1 });
    }
    if (game.skids.length > 500) game.skids.splice(0, game.skids.length - 500);
  }
  if (car.boosting > 0 && game.random() < dt * 70) {
    game.particles.push({
      kind: 'flame',
      x: rearX,
      y: rearY,
      vx: -car.vx * 0.1 + (game.random() - 0.5) * 20,
      vy: -car.vy * 0.1 + (game.random() - 0.5) * 20,
      life: 0.35,
      maxLife: 0.35,
      size: 7 + game.random() * 5,
    });
  }
}

/** Sparks when two cars touch. */
function collisionSparks(game, a, b) {
  if (game.random() < 0.5) return;
  game.particles.push({
    kind: 'spark',
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    vx: (game.random() - 0.5) * 120,
    vy: (game.random() - 0.5) * 120,
    life: 0.3,
    maxLife: 0.3,
    size: 3,
  });
}

/** One fixed step of the race. */
export function stepGame(game, dt) {
  if (game.state === 'countdown') {
    const before = Math.ceil(game.countdown);
    game.countdown -= dt;
    const after = Math.ceil(game.countdown);
    if (after < before && after >= 1) countdownBeep(game.audio, false);
    if (game.countdown <= 0.5 && !game.goBeeped) {
      game.goBeeped = true;
      countdownBeep(game.audio, true);
    }
    if (game.countdown <= 0) {
      game.countdown = 0;
      game.state = 'race';
      game.time = 0;
      for (const car of game.cars) car.lapStart = 0;
    }
    return;
  }
  if (game.state !== 'race') return;
  game.time += dt;
  const input = playerInput(game);
  if (input.boost && game.player.boost > 0.15 && game.player.boosting <= 0) {
    boostSound(game.audio);
  }
  for (const car of game.cars) {
    const carInput = car.isPlayer ? input : driveAi(car, game.track, game.player, dt);
    const wasBoosting = car.boosting;
    stepCar(car, carInput, dt, game.track);
    if (car.boosting > 0 && wasBoosting <= 0 && car.isPlayer) boostSound(game.audio);
    exhaustEffects(game, car, carInput, dt);
    updateLap(car, game.track, game.time);
  }
  for (let i = 0; i < game.cars.length; i++) {
    for (let j = i + 1; j < game.cars.length; j++) {
      const a = game.cars[i];
      const b = game.cars[j];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      collideCars(a, b);
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      if (before < (a.def.width + b.def.width) / 2 + 8 && after > before) collisionSparks(game, a, b);
    }
  }
  // Particles drift and die; skid marks fade slowly.
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const s of game.skids) s.life -= dt * 0.08;
  game.skids = game.skids.filter((s) => s.life > 0.05);
  if (game.messageTime > 0) {
    game.messageTime -= dt;
    if (game.messageTime <= 0) game.message = '';
  }
  engineSound(game.audio, game.player.speed, game.player.def.topSpeed, game.player.drifting);
  // The player's finish ends the race a moment later, on the podium.
  if (game.player.finished) {
    game.finishDelay += dt;
    if (game.finishDelay > 2.5) {
      game.state = 'finish';
      beep(game.audio, 660, 0.3, 0.12);
      beep(game.audio, 880, 0.5, 0.12);
    }
  }
}

/** Draw the current screen: title, race or podium. */
export function renderGame(ctx, game) {
  if (game.state === 'title') {
    // The title shows the world behind it, slowly panning along the road.
    const demo = game.cars[0];
    const saved = game.player;
    game.player = demo;
    renderWorld(ctx, game);
    game.player = saved;
    drawTitle(ctx, game);
    return;
  }
  renderWorld(ctx, game);
  if (game.state === 'finish') drawFinish(ctx, game);
  else drawHud(ctx, game);
}

/** The keys the game listens to, and what each one does on press. */
export function handleKeyDown(game, event) {
  const code = event.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
  if (event.repeat) return;
  game.keys[code] = true;
  startAudio(game.audio);
  if (game.state === 'title') {
    if (code === 'ArrowLeft') game.selectedCar = (game.selectedCar + CARS.length - 1) % CARS.length;
    if (code === 'ArrowRight') game.selectedCar = (game.selectedCar + 1) % CARS.length;
    if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= CARS.length) game.selectedCar = n - 1;
    }
    if (code === 'Enter' || code === 'Space') startRace(game);
    return;
  }
  if (game.state === 'race' || game.state === 'countdown') {
    // R puts the player's car back on the road, where the race is.
    if (code === 'KeyR' && game.player) respawnCar(game.player, game.track);
    return;
  }
  if (game.state === 'finish') {
    if (code === 'KeyR') startRace(game);
    if (code === 'KeyT') {
      game.state = 'title';
      setupGrid(game);
    }
  }
}

export function handleKeyUp(game, event) {
  game.keys[event.code] = false;
}

/** Clicking a car card on the title picks it; clicking it again starts the race. */
export function handleClick(game, event, canvas) {
  startAudio(game.audio);
  if (game.state !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1280;
  const y = ((event.clientY - rect.top) / rect.height) * 720;
  const cardW = 216;
  const cardH = 300;
  const gap = 16;
  const total = CARS.length * cardW + (CARS.length - 1) * gap;
  const startX = (1280 - total) / 2;
  if (y < 232 || y > 232 + cardH) return;
  for (let i = 0; i < CARS.length; i++) {
    const cx = startX + i * (cardW + gap);
    if (x >= cx && x <= cx + cardW) {
      if (game.selectedCar === i) startRace(game);
      else game.selectedCar = i;
      return;
    }
  }
}

/** Run the race forward `seconds` with the autopilot driving every car. */
export function simulate(game, seconds, playerAutopilot = true) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (game.state === 'countdown') {
      game.countdown -= STEP;
      if (game.countdown <= 0) {
        game.countdown = 0;
        game.state = 'race';
        game.time = 0;
      }
      continue;
    }
    if (game.state !== 'race') break;
    game.time += STEP;
    for (const car of game.cars) {
      const input = car.isPlayer && playerAutopilot
        ? driveAutopilot(car, game.track)
        : car.isPlayer
          ? { throttle: 1, brake: false, steer: 0, drift: false, boost: false }
          : driveAi(car, game.track, game.player, STEP);
      stepCar(car, input, STEP, game.track);
      exhaustEffects(game, car, input, STEP);
      updateLap(car, game.track, game.time);
    }
    for (let i2 = 0; i2 < game.cars.length; i2++) {
      for (let j = i2 + 1; j < game.cars.length; j++) {
        collideCars(game.cars[i2], game.cars[j]);
      }
    }
    for (const p of game.particles) {
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.life -= STEP;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const s of game.skids) s.life -= STEP * 0.08;
    game.skids = game.skids.filter((s) => s.life > 0.05);
    if (game.player.finished) break;
  }
}
