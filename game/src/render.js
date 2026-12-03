// The night mountain, drawn for a follow camera: a dark sky with stars and a
// moon, ridges in parallax, a neon-edged road, a bridge over a ravine, a
// tunnel through the west ridge, and cars that glow where they drive.
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CAMERA_ZOOM,
  COLOR_ASPHALT,
  COLOR_ASPHALT_DARK,
  COLOR_BRIDGE_DECK,
  COLOR_CENTER_DASH,
  COLOR_EDGE_LEFT,
  COLOR_EDGE_RIGHT,
  COLOR_LAMP,
  COLOR_SKY_BOTTOM,
  COLOR_SKY_TOP,
  COLOR_TUNNEL_ROCK,
} from './config.js';
import { DRAW_CAR } from './cars.js';
import { makeRandom } from './random.js';

const VIEW_W = CANVAS_WIDTH / CAMERA_ZOOM;
const VIEW_H = CANVAS_HEIGHT / CAMERA_ZOOM;

// Stars and ridges are fixed at load, so the night never changes between runs.
const starRandom = makeRandom(20261202);
const STARS = [];
for (let i = 0; i < 260; i++) {
  STARS.push({ x: starRandom() * 4200 - 400, y: starRandom() * 2400 - 200, r: 0.6 + starRandom() * 1.6, a: 0.3 + starRandom() * 0.7 });
}
function ridgePoints(seed, base, amp) {
  const random = makeRandom(seed);
  const points = [];
  for (let x = -200; x <= 1600; x += 90) {
    points.push({ x, y: base + (random() - 0.5) * amp });
  }
  return points;
}
const RIDGE_FAR = ridgePoints(11, 150, 120);
const RIDGE_NEAR = ridgePoints(23, 260, 170);

/** The camera: centred on the player, pushed a little along its speed, shaking on impact. */
export function cameraFor(player) {
  const look = 0.22;
  const cx = player.x + player.vx * look;
  const cy = player.y + player.vy * look;
  const shake = player.shake;
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 14 : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake * 14 : 0;
  return { x: cx + sx, y: cy + sy, zoom: CAMERA_ZOOM };
}

/** A point on the road's edge: the sample, pushed sideways by `side` world units. */
function edgePoint(sample, side, width) {
  const nx = -Math.sin(sample.angle);
  const ny = Math.cos(sample.angle);
  return { x: sample.x + nx * side * width / 2, y: sample.y + ny * side * width / 2 };
}

/** Trace a path through points, optionally closing it. */
function trace(ctx, points, close) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (close) ctx.closePath();
}

/** A neon stroke: a wide faint pass, then a thin bright one. */
function neonStroke(ctx, points, color, width) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = width + 7;
  trace(ctx, points, false);
  ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = width + 2.5;
  trace(ctx, points, false);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = width;
  trace(ctx, points, false);
  ctx.stroke();
}

/** The sky, the moon, the stars and the two ridges, in screen space. */
function drawSky(ctx, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, COLOR_SKY_TOP);
  g.addColorStop(1, COLOR_SKY_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Stars, barely moving with the camera.
  ctx.fillStyle = '#cdd8ff';
  for (const s of STARS) {
    const sx = ((s.x - cam.x * 0.08) % 1400 + 1400) % 1400 - 60;
    const sy = ((s.y - cam.y * 0.08) % 820 + 820) % 820 - 50;
    ctx.globalAlpha = s.a;
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // The moon, high and slow.
  const mx = 1050 - cam.x * 0.03;
  const my = 90 - cam.y * 0.03;
  const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 70);
  glow.addColorStop(0, 'rgba(255, 246, 200, 0.5)');
  glow.addColorStop(1, 'rgba(255, 246, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 70, my - 70, 140, 140);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(mx, my, 26, 0, Math.PI * 2);
  ctx.fill();
  // Two ridges, the far one slower than the near one.
  drawRidge(ctx, RIDGE_FAR, cam.x * 0.12, '#131a35');
  drawRidge(ctx, RIDGE_NEAR, cam.x * 0.25, '#0b0f24');
}

function drawRidge(ctx, points, parallax, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const offset = -((parallax % 1600) + 1600) % 1600;
  ctx.moveTo(-80, CANVAS_HEIGHT);
  for (const p of points) ctx.lineTo(p.x + offset, p.y + 180);
  for (const p of points) ctx.lineTo(p.x + offset + 1600, p.y + 180);
  ctx.lineTo(CANVAS_WIDTH + 80, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

/** The ravine the bridge crosses: a dark chasm with a glint of water far below. */
function drawRavine(ctx, track) {
  const bridge = track.samples.filter((s) => s.zone === 'bridge');
  if (bridge.length === 0) return;
  const left = bridge.map((s) => edgePoint(s, -1, track.width + 190));
  const right = bridge.map((s) => edgePoint(s, 1, track.width + 190)).reverse();
  ctx.fillStyle = '#04060d';
  trace(ctx, [...left, ...right], true);
  ctx.fill();
  ctx.strokeStyle = '#0d2f42';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.8;
  const mid = bridge.map((s) => edgePoint(s, 0, 0));
  trace(ctx, mid, false);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The road itself: asphalt, neon edges, centre dashes and the chequered start. */
function drawRoad(ctx, track) {
  const samples = track.samples;
  // The asphalt ribbon.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLOR_ASPHALT;
  ctx.lineWidth = track.width;
  trace(ctx, samples, true);
  ctx.stroke();
  ctx.strokeStyle = COLOR_ASPHALT_DARK;
  ctx.lineWidth = track.width - 26;
  trace(ctx, samples, true);
  ctx.stroke();
  // Centre dashes, skipped on the bridge and in the tunnel.
  ctx.fillStyle = COLOR_CENTER_DASH;
  for (let i = 0; i < samples.length; i += 6) {
    const s = samples[i];
    if (s.zone !== 'road') continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillRect(-9, -2, 18, 4);
    ctx.restore();
  }
  // Neon edges: cyan on the left, magenta on the right.
  const left = samples.map((s) => edgePoint(s, -1, track.width - 4));
  const right = samples.map((s) => edgePoint(s, 1, track.width - 4));
  neonStroke(ctx, left, COLOR_EDGE_LEFT, 2.5);
  neonStroke(ctx, right, COLOR_EDGE_RIGHT, 2.5);
  // The bridge deck reads lighter, with rails of its own.
  const bridge = samples.filter((s) => s.zone === 'bridge');
  if (bridge.length > 0) {
    ctx.strokeStyle = COLOR_BRIDGE_DECK;
    ctx.lineWidth = track.width - 8;
    trace(ctx, bridge, false);
    ctx.stroke();
    neonStroke(ctx, bridge.map((s) => edgePoint(s, -1, track.width - 16)), '#7df3ff', 2);
    neonStroke(ctx, bridge.map((s) => edgePoint(s, 1, track.width - 16)), '#7df3ff', 2);
  }
  // The chequered start line across the road at sample zero.
  const s0 = samples[0];
  const nx = -Math.sin(s0.angle);
  const ny = Math.cos(s0.angle);
  for (let k = -5; k < 5; k++) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (k + r) % 2 === 0 ? '#f2f2f2' : '#101018';
      const px = s0.x + nx * k * 11 + Math.cos(s0.angle) * (r * 11 - 11);
      const py = s0.y + ny * k * 11 + Math.sin(s0.angle) * (r * 11 - 11);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(s0.angle);
      ctx.fillRect(-5.5, -5.5, 11, 11);
      ctx.restore();
    }
  }
}

/** The tunnel: rock walls flanking the road and lamps along its length. */
function drawTunnel(ctx, track) {
  const tunnel = track.samples.filter((s) => s.zone === 'tunnel');
  if (tunnel.length === 0) return;
  // Rock shoulders on both sides of the road.
  ctx.fillStyle = COLOR_TUNNEL_ROCK;
  for (const side of [-1, 1]) {
    const inner = tunnel.map((s) => edgePoint(s, side, track.width - 6));
    const outer = tunnel.map((s) => edgePoint(s, side, track.width + 90)).reverse();
    trace(ctx, [...inner, ...outer], true);
    ctx.fill();
  }
  // Rock speckle.
  ctx.fillStyle = '#232838';
  for (let i = 0; i < tunnel.length; i += 4) {
    const s = tunnel[i];
    for (const side of [-1, 1]) {
      const p = edgePoint(s, side, track.width + 30 + ((i * 7) % 40));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5 + ((i * 13) % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Warm lamps down the middle of the tunnel.
  for (let i = 0; i < tunnel.length; i += 5) {
    const s = tunnel[i];
    ctx.fillStyle = COLOR_LAMP;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The dark roof over the tunnel, drawn after the cars so they drive in shadow. */
function drawTunnelRoof(ctx, track) {
  const tunnel = track.samples.filter((s) => s.zone === 'tunnel');
  if (tunnel.length === 0) return;
  ctx.fillStyle = 'rgba(2, 3, 10, 0.34)';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = track.width - 4;
  trace(ctx, tunnel, false);
  ctx.stroke();
}

/** Skid marks left by drifting cars, fading as the race moves on. */
function drawSkids(ctx, skids) {
  ctx.lineCap = 'round';
  for (const skid of skids) {
    ctx.strokeStyle = `rgba(8, 8, 14, ${0.55 * skid.life})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(skid.x1, skid.y1);
    ctx.lineTo(skid.x2, skid.y2);
    ctx.stroke();
  }
}

/** Smoke, sparks and boost flames. */
function drawParticles(ctx, particles) {
  for (const p of particles) {
    const life = p.life / p.maxLife;
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(190, 200, 220, ${0.34 * life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 220, 120, ${life})`;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else {
      ctx.fillStyle = `rgba(255, ${Math.floor(140 + 100 * life)}, 40, ${0.85 * life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * life + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** One car: its shadow, its neon underglow and its silhouette, nose along its angle. */
function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  // Shadow on the road.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(2, 4, car.def.length * 0.55, car.def.width * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(car.angle);
  // Neon underglow.
  ctx.fillStyle = car.def.color;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(0, 0, car.def.length * 0.62, car.def.width * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  DRAW_CAR[car.def.id](ctx, car.def);
  ctx.restore();
}

/** Headlight cones, drawn after the tunnel roof so they cut through the dark. */
function drawHeadlights(ctx, cars) {
  for (const car of cars) {
    const noseX = car.x + Math.cos(car.angle) * (car.def.length / 2);
    const noseY = car.y + Math.sin(car.angle) * (car.def.length / 2);
    const g = ctx.createRadialGradient(noseX, noseY, 4, noseX + Math.cos(car.angle) * 130, noseY + Math.sin(car.angle) * 130, 130);
    g.addColorStop(0, 'rgba(255, 248, 210, 0.30)');
    g.addColorStop(1, 'rgba(255, 248, 210, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(noseX, noseY);
    ctx.arc(noseX + Math.cos(car.angle) * 130, noseY + Math.sin(car.angle) * 130, 55, car.angle + 2.4, car.angle - 2.4);
    ctx.closePath();
    ctx.fill();
  }
}

/** Streaks at the screen edges when the player is really moving. */
function drawSpeedLines(ctx, speed, maxSpeed) {
  const strength = Math.max(0, (speed - maxSpeed * 0.62) / (maxSpeed * 0.38));
  if (strength <= 0) return;
  ctx.strokeStyle = `rgba(200, 230, 255, ${0.35 * strength})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = ((i * 97 + 40) % CANVAS_HEIGHT);
    const len = 40 + ((i * 53) % 90) * strength;
    const x = i % 2 === 0 ? 0 : CANVAS_WIDTH - len;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (i % 2 === 0 ? len : -len), y);
    ctx.stroke();
  }
}

/** A night vignette so the middle of the frame stays the brightest thing in it. */
function drawVignette(ctx) {
  const g = ctx.createRadialGradient(
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.42,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.95,
  );
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

/**
 * The whole race world for one frame: sky, ravine, road, tunnel, skids,
 * particles, cars, headlights, then the speed lines and the vignette.
 */
export function renderWorld(ctx, game) {
  const cam = cameraFor(game.player);
  ctx.save();
  drawSky(ctx, cam);
  const scale = cam.zoom;
  ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.scale(scale, scale);
  ctx.translate(-cam.x, -cam.y);
  drawRavine(ctx, game.track);
  drawRoad(ctx, game.track);
  drawTunnel(ctx, game.track);
  drawSkids(ctx, game.skids);
  drawParticles(ctx, game.particles);
  for (const car of game.cars) drawCar(ctx, car);
  drawTunnelRoof(ctx, game.track);
  drawHeadlights(ctx, game.cars);
  ctx.restore();
  drawSpeedLines(ctx, game.player.speed, game.player.def.topSpeed);
  drawVignette(ctx);
}
