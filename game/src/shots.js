// The screenshot scenes behind ?shot=race|title|night|finish. Each one plays
// the real rules forward from a fresh race, steered by the autopilot, so the
// frame is what a short game really looks like — and the same seed always
// gives the same frame. After staging the world freezes: the frame the
// browser captures is the frame that was staged.
import { HAIRPIN_A_APEX, nearestSampleGlobal } from './track.js';
import { driveAutopilot } from './ai.js';
import { collideCars, raceProgress, stepCar, updateLap } from './physics.js';
import { simulate, exhaustEffects, startRace } from './game.js';

const STEP = 1 / 60;

/** Freeze the world for capture: no more steps, no shake, no drift. */
function freeze(game) {
  game.frozen = true;
  for (const car of game.cars) {
    car.shake = 0;
    car.drifting = false;
  }
}

/** Drive the player's car through a hairpin by hand: hard left, drifting. */
function driftThroughHairpin(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    game.time += STEP;
    for (const car of game.cars) {
      const input = car.isPlayer
        ? { throttle: 0.9, brake: false, steer: -1, drift: true, boost: false }
        : driveAutopilot(car, game.track);
      stepCar(car, input, STEP, game.track);
      exhaustEffects(game, car, input, STEP);
      updateLap(car, game.track, game.time);
    }
  }
}

/** The race scene: the player mid-drift at the first hairpin, smoke in the air. */
function stageRace(game) {
  startRace(game);
  const apex = nearestSampleGlobal(game.track, HAIRPIN_A_APEX.x, HAIRPIN_A_APEX.y);
  const apexDistance = game.track.samples[apex].distance;
  // The apex is one lap ahead of the grid (the grid sits behind the line), so
  // the target is measured in whole-race progress, laps included.
  const target = game.track.length + apexDistance - 450;
  let simulated = 0;
  while (raceProgress(game.player, game.track) < target && simulated < 90) {
    simulate(game, 0.5, true);
    simulated += 0.5;
    if (game.player.finished) break;
  }
  // A short burst of forced drift, so the frame holds smoke and skid marks
  // while the car is still carrying speed into the hairpin.
  driftThroughHairpin(game, 0.7);
  // A little more race, so the field is around the player.
  simulate(game, 0.3, true);
  freeze(game);
  return 'race';
}

/** The night scene: the player on the bridge over the ravine, neon rails glowing. */
function stageNight(game) {
  startRace(game);
  let simulated = 0;
  while (simulated < 90) {
    simulate(game, 0.5, true);
    simulated += 0.5;
    if (game.track.samples[game.player.sample].zone === 'bridge') break;
    if (game.player.finished) break;
  }
  // Let the field spread out, so no rival sits on top of the player in the frame.
  let spread = 0;
  while (spread < 8) {
    let nearest = Infinity;
    for (const car of game.cars) {
      if (car.isPlayer) continue;
      nearest = Math.min(nearest, Math.hypot(car.x - game.player.x, car.y - game.player.y));
    }
    if (nearest > 140) break;
    simulate(game, 0.5, true);
    spread += 0.5;
    if (game.player.finished) break;
  }
  freeze(game);
  return 'night';
}

/** Keep the race running after the player finishes, until the podium is full. */
function finishTheField(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const finished = game.cars.filter((c) => c.finished).length;
    if (finished >= 3) break;
    game.time += STEP;
    for (const car of game.cars) {
      const input = driveAutopilot(car, game.track);
      stepCar(car, input, STEP, game.track);
      exhaustEffects(game, car, input, STEP);
      updateLap(car, game.track, game.time);
    }
    for (let a = 0; a < game.cars.length; a++) {
      for (let b = a + 1; b < game.cars.length; b++) {
        collideCars(game.cars[a], game.cars[b]);
      }
    }
  }
}

/** The finish scene: a whole race, played out, ending on the podium. */
function stageFinish(game) {
  startRace(game);
  let simulated = 0;
  while (!game.player.finished && simulated < 400) {
    simulate(game, 1, true);
    simulated += 1;
  }
  // Let the next two cars home, so the podium is three finishers.
  finishTheField(game, 12);
  game.state = 'finish';
  freeze(game);
  return 'finish';
}

/**
 * Set `game` to the named scene (race, title, night or finish; any other name
 * is the title) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'race') return stageRace(game);
  if (name === 'night') return stageNight(game);
  if (name === 'finish') return stageFinish(game);
  game.selectedCar = 0;
  game.state = 'title';
  freeze(game);
  return 'title';
}
