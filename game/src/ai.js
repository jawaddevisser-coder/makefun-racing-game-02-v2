// The rival drivers: each one steers at a point ahead on the road, brakes for
// the corners it can see coming, drifts the hairpins, and runs a little faster
// when it falls behind the player — so the field stays close all race long.
import { clamp } from './random.js';
import { curvatureAhead, sampleAhead } from './track.js';
import { raceProgress as progressOf } from './physics.js';

/**
 * The input an AI driver gives its car this step: throttle, brake, steer,
 * drift and boost. `player` is the car it chases (or null for a solo run).
 */
export function driveAi(car, track, player, dt) {
  const look = clamp(car.speed * 0.55, 90, 260);
  const target = sampleAhead(track, car.sample, look);
  // The driver's own line: the target point, pushed sideways off the centre.
  const nx = -Math.sin(target.angle);
  const ny = Math.cos(target.angle);
  const tx = target.x + nx * (car.line || 0);
  const ty = target.y + ny * (car.line || 0);
  const dx = tx - car.x;
  const dy = ty - car.y;
  const wantAngle = Math.atan2(dy, dx);
  let steerAngle = wantAngle - car.angle;
  while (steerAngle > Math.PI) steerAngle -= Math.PI * 2;
  while (steerAngle < -Math.PI) steerAngle += Math.PI * 2;
  const steer = clamp(steerAngle * 1.9, -1, 1);

  // The corner ahead sets the speed: a hairpin wants early braking, a sweeper
  // wants the throttle kept down.
  const bend = curvatureAhead(track, car.sample, look + 80);
  let cornerSpeed = 240;
  if (bend > 0.012) cornerSpeed = 80;
  else if (bend > 0.007) cornerSpeed = 120;
  else if (bend > 0.0035) cornerSpeed = 165;

  // Rubber-banding: behind the player it finds a little more pace, ahead of
  // the player it eases off, so nobody ever disappears up the road.
  let target_speed = cornerSpeed;
  if (player !== null && player !== car) {
    const gap = progressOf(player, track) - progressOf(car, track);
    target_speed *= 1 + clamp(gap / 900, -0.07, 0.1);
  }
  // Each car keeps its own character: the truck never quite reaches its
  // corner speed, the formula car always does.
  target_speed = Math.min(target_speed, car.def.topSpeed * (0.92 + car.def.grip * 0.012));

  const throttle = car.speed < target_speed ? 1 : 0;
  const brake = car.speed > target_speed + 25;
  // Drift the hairpins: only the cars that like to slide, and only when the
  // road ahead really bends.
  const drift = bend > 0.009 && car.def.drift > 0.8 && car.speed > 85;
  // Spend a full boost meter on a straight, never in a corner.
  const boost = car.boost > 0.97 && bend < 0.002 && car.speed > 100;
  return { throttle, brake, steer, drift, boost };
}

/**
 * The autopilot that drives the player's car for a screenshot: the same
 * driver, chasing nobody, so the staged race looks like a real one.
 */
export function driveAutopilot(car, track) {
  return driveAi(car, track, null, 1 / 60);
}
