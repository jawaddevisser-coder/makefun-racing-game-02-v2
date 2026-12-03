// The mountain circuit: a closed loop of control points smoothed into a sampled
// centreline. The shape is the memory hook — a south straight, a climb to a
// bridge over a ravine, two hairpin switchbacks across the north ridge, then a
// tunnel down the west side and back to the start.
import { SAMPLE_STEP, TRACK_WIDTH } from './config.js';

// The control points, clockwise from the start line on the south straight.
export const CONTROL_POINTS = [
  { x: 500, y: 1560 }, // 0 start / finish straight
  { x: 1050, y: 1560 }, // 1
  { x: 1550, y: 1500 }, // 2 climb begins
  { x: 1980, y: 1330 }, // 3
  { x: 2260, y: 1100 }, // 4 bridge begins
  { x: 2400, y: 850 }, // 5 bridge over the ravine
  { x: 2330, y: 580 }, // 6 bridge ends, north-east corner
  { x: 2050, y: 380 }, // 7 top straight, heading west
  { x: 1700, y: 330 }, // 8
  { x: 1380, y: 340 }, // 9 hairpin A, in
  { x: 1180, y: 420 }, // 10 hairpin A, apex (the tight U)
  { x: 1300, y: 540 }, // 11 hairpin A, out heading east
  { x: 1650, y: 560 }, // 12 middle straight, heading east
  { x: 1900, y: 600 }, // 13 hairpin B, in
  { x: 2050, y: 700 }, // 14 hairpin B, apex (the tight U)
  { x: 1850, y: 820 }, // 15 hairpin B, out heading west
  { x: 1400, y: 860 }, // 16 lower straight, heading west
  { x: 1000, y: 900 }, // 17 tunnel begins
  { x: 700, y: 1000 }, // 18 tunnel through the west ridge
  { x: 600, y: 1180 }, // 19 tunnel ends, descent
  { x: 500, y: 1330 }, // 20 south-west curve
];

// Which Catmull-Rom segments are the bridge and the tunnel, by segment index
// (segment i runs from CONTROL_POINTS[i] to CONTROL_POINTS[i + 1]).
export const BRIDGE_SEGMENTS = [4, 5];
export const TUNNEL_SEGMENTS = [17, 18];

// The two hairpin apexes, as sample progress along the track, found after sampling.
export const HAIRPIN_A_APEX = { x: 1180, y: 420 };
export const HAIRPIN_B_APEX = { x: 2050, y: 700 };

/** One point of the sampled centreline. */
export function makeSample(x, y, angle, distance, segment, zone) {
  return { x, y, angle, distance, segment, zone };
}

/**
 * Sample the closed Catmull-Rom loop every SAMPLE_STEP world units. Each sample
 * knows its distance along the track and whether it is bridge or tunnel, so the
 * renderer and the physics can treat those stretches differently.
 */
export function buildTrack() {
  const points = CONTROL_POINTS;
  const count = points.length;
  const samples = [];
  let distance = 0;
  let previous = null;
  for (let i = 0; i < count; i++) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    const steps = 24;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      if (previous !== null) {
        const step = Math.hypot(x - previous.x, y - previous.y);
        distance += step;
        if (step < SAMPLE_STEP * 0.45) continue;
      }
      const zone = BRIDGE_SEGMENTS.includes(i)
        ? 'bridge'
        : TUNNEL_SEGMENTS.includes(i)
          ? 'tunnel'
          : 'road';
      samples.push(makeSample(x, y, 0, distance, i, zone));
      previous = { x, y };
    }
  }
  // Tangents from neighbours, so every sample knows which way the road runs.
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 1 + samples.length) % samples.length];
    const b = samples[(i + 1) % samples.length];
    samples[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  const length = distance;
  return { samples, length, width: TRACK_WIDTH };
}

/**
 * The index of the sample nearest `x, y`, searched in a window around `hint`
 * (a car never teleports, so its last sample is always close). Returns the
 * index and the signed sideways offset from the centreline, in world units.
 */
export function nearestSample(track, x, y, hint) {
  const samples = track.samples;
  const n = samples.length;
  let best = hint % n;
  let bestDist = Infinity;
  for (let d = -40; d <= 40; d++) {
    const i = (((hint + d) % n) + n) % n;
    const s = samples[i];
    const dx = x - s.x;
    const dy = y - s.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  const s = samples[best];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  const offset = (x - s.x) * nx + (y - s.y) * ny;
  return { index: best, offset, distance: Math.sqrt(bestDist) };
}

/** The sample `ahead` world units past sample `index`, around the loop. */
export function sampleAhead(track, index, ahead) {
  const samples = track.samples;
  const n = samples.length;
  let i = ((index % n) + n) % n;
  let remaining = ahead;
  while (remaining > 0) {
    const next = (i + 1) % n;
    const step = Math.hypot(samples[next].x - samples[i].x, samples[next].y - samples[i].y);
    if (step >= remaining) return samples[next];
    remaining -= step;
    i = next;
  }
  return samples[i];
}

/** How sharply the road turns `ahead` units past sample `index` (radians per unit). */
export function curvatureAhead(track, index, ahead) {
  const a = sampleAhead(track, index, Math.max(0, ahead - 60));
  const b = sampleAhead(track, index, ahead + 60);
  let d = b.angle - a.angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) / 120;
}

/** The sample nearest a world point, searched over the whole track (for staging). */
export function nearestSampleGlobal(track, x, y) {
  const samples = track.samples;
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const dx = x - samples[i].x;
    const dy = y - samples[i].y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}
