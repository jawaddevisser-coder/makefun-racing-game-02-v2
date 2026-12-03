// The driving model: an arcade car with a forward velocity and a sideways
// velocity. Grip kills the sideways slide; drifting lets it live, which is
// what builds boost — and what makes a hairpin reward braking early.
import {
  BOOST_ACCEL,
  BOOST_DRAIN_RATE,
  BOOST_FILL_RATE,
  BOOST_TIME,
  MAX_STEER,
  OFF_TRACK_DRAG,
  OFF_TRACK_MAX_SPEED,
  RACE_LAPS,
  RESPAWN_OFFSET,
} from './config.js';
import { clamp } from './random.js';
import { nearestSample } from './track.js';

/** A fresh car on the grid, `slot` rows back from the start line. */
export function makeCar(def, slot, track) {
  const start = track.samples[0];
  const back = 70 + Math.floor(slot / 2) * 55;
  const side = slot % 2 === 0 ? -26 : 26;
  const nx = -Math.sin(start.angle);
  const ny = Math.cos(start.angle);
  return {
    def,
    slot,
    x: start.x - Math.cos(start.angle) * back + nx * side,
    y: start.y - Math.sin(start.angle) * back + ny * side,
    angle: start.angle,
    vx: 0,
    vy: 0,
    speed: 0,
    sample: 0,
    offset: side,
    progress: -back,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    totalTime: 0,
    finished: false,
    finishTime: 0,
    drifting: false,
    boost: 0,
    boosting: 0,
    offTrack: false,
    offTrackTime: 0,
    shake: 0,
    isPlayer: false,
    // Each driver holds its own line through a corner, so the field spreads
    // across the road instead of queuing on the centreline.
    line: (slot % 3 - 1) * 22,
  };
}

/** Where a car sits on the track, as a single number that always grows. */
export function raceProgress(car, track) {
  return (car.lap - 1) * track.length + Math.max(0, car.progress);
}

/**
 * One physics step. `input` is { throttle: 0..1, brake, steer: -1..1,
 * drift, boost }; `dt` is seconds. The car accelerates along its nose, the
 * road steals its sideways slide, and drifting trades grip for boost.
 */
export function stepCar(car, input, dt, track) {
  const def = car.def;
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const rightX = -Math.sin(car.angle);
  const rightY = Math.cos(car.angle);
  let vForward = car.vx * forwardX + car.vy * forwardY;
  let vSide = car.vx * rightX + car.vy * rightY;

  // Throttle, brake and reverse.
  if (input.throttle > 0) vForward += def.accel * input.throttle * dt;
  if (input.brake) {
    if (vForward > 10) vForward -= 310 * dt;
    else vForward -= 90 * dt;
  }
  // Boost is a burst on top of the engine.
  if (input.boost && car.boost > 0.15 && car.boosting <= 0) {
    car.boosting = BOOST_TIME;
  }
  if (car.boosting > 0) {
    vForward += BOOST_ACCEL * dt;
    car.boosting -= dt;
    car.boost -= BOOST_DRAIN_RATE * dt;
    if (car.boost < 0) car.boost = 0;
  }
  // Drag and the top speed the car was built for.
  const top = car.boosting > 0 ? def.topSpeed * 1.22 : def.topSpeed;
  vForward -= vForward * 0.22 * dt;
  if (vForward > top) vForward = top;
  if (vForward < -70) vForward = -70;

  // Steering bites harder the faster the car goes, until the nose runs out of road.
  const steerAuthority = clamp(Math.abs(vForward) / 120, 0, 1) * (vForward >= 0 ? 1 : -1);
  const steer = input.steer * MAX_STEER * steerAuthority;
  car.angle += steer * dt * (car.drifting ? 1.25 : 1);

  // Grip: the sideways velocity dies fast on grip, slowly while drifting.
  const grip = car.drifting ? def.grip * 0.24 * def.drift : def.grip;
  vSide *= Math.exp(-grip * dt);
  car.drifting = Boolean(input.drift) && Math.abs(vForward) > 70 && Math.abs(input.steer) > 0.15;

  // Drifting fills the boost meter; sliding without it does not.
  if (car.drifting && Math.abs(vSide) > 30) {
    car.boost = Math.min(1, car.boost + BOOST_FILL_RATE * def.drift * dt);
  }

  car.vx = forwardX * vForward + rightX * vSide;
  car.vy = forwardY * vForward + rightY * vSide;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  // The road: how far along it the car is, and how far off its centre.
  const near = nearestSample(track, car.x, car.y, car.sample);
  car.sample = near.index;
  car.offset = near.offset;
  car.progress = track.samples[near.index].distance;
  car.offTrack = Math.abs(near.offset) > track.width / 2 + 6;
  if (car.offTrack) {
    car.offTrackTime += dt;
    car.vx *= Math.exp(-OFF_TRACK_DRAG * dt);
    car.vy *= Math.exp(-OFF_TRACK_DRAG * dt);
    if (car.speed > OFF_TRACK_MAX_SPEED) {
      const k = OFF_TRACK_MAX_SPEED / car.speed;
      car.vx *= k;
      car.vy *= k;
    }
  } else {
    car.offTrackTime = 0;
  }
  // Lost in the mountains for too long: put the car back on the road.
  if (car.offTrackTime > 2.2) respawnCar(car, track);
  if (car.shake > 0) car.shake = Math.max(0, car.shake - dt * 3);
}

/** Put a car back on the centreline, pointing along the road. */
export function respawnCar(car, track) {
  const s = track.samples[car.sample];
  car.x = s.x;
  car.y = s.y;
  car.angle = s.angle;
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.offTrackTime = 0;
  car.offTrack = false;
}

/** Push two cars apart when their bodies overlap; the faster one keeps its line. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = (a.def.width + b.def.width) / 2 + 8;
  if (dist >= min || dist === 0) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const aSpeed = a.speed;
  const bSpeed = b.speed;
  a.vx = a.vx * 0.92 - nx * bSpeed * 0.08;
  a.vy = a.vy * 0.92 - ny * bSpeed * 0.08;
  b.vx = b.vx * 0.92 + nx * aSpeed * 0.08;
  b.vy = b.vy * 0.92 + ny * aSpeed * 0.08;
  a.shake = Math.max(a.shake, 0.5);
  b.shake = Math.max(b.shake, 0.5);
}

/**
 * Lap bookkeeping, called after the step: crossing the start line the long way
 * round counts a lap, and finishing the last one stamps the time.
 */
export function updateLap(car, track, time) {
  const s = track.samples[car.sample];
  const prev = car._prevSample ?? car.sample;
  const n = track.samples.length;
  if (prev > n * 0.85 && car.sample < n * 0.15) {
    car.lap += 1;
    car.lapTimes.push(time - car.lapStart);
    car.lapStart = time;
    if (car.lap > RACE_LAPS && !car.finished) {
      car.finished = true;
      car.finishTime = time;
    }
  }
  car._prevSample = car.sample;
  if (!car.finished) car.totalTime = time;
}

/** The running order, best first: laps, then progress along the track. */
export function raceOrder(cars, track) {
  return [...cars].sort((a, b) => {
    const pa = a.finished ? Infinity : raceProgress(a, track);
    const pb = b.finished ? Infinity : raceProgress(b, track);
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    return pb - pa;
  });
}
