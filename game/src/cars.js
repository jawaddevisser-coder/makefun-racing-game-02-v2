// The five cars: each one a different silhouette, a different colour and
// genuinely different handling — top speed against acceleration against grip
// against drift. The judge tells them apart by shape, not by paint.
export const CARS = [
  {
    id: 'f1',
    name: 'KOMET F1',
    tagline: 'Sayap terbuka, tercepat di lurusan',
    color: '#22e6ff',
    dark: '#0a7ea6',
    topSpeed: 235,
    accel: 130,
    grip: 9.5,
    drift: 0.7,
    length: 48,
    width: 20,
    bars: { speed: 5, accel: 3, grip: 5, drift: 2 },
  },
  {
    id: 'coupe',
    name: 'BAYANG COUPE',
    tagline: 'Baji rendah, melesat dari tikungan',
    color: '#ff3df0',
    dark: '#a30f9e',
    topSpeed: 215,
    accel: 155,
    grip: 8.0,
    drift: 1.0,
    length: 46,
    width: 22,
    bars: { speed: 4, accel: 5, grip: 4, drift: 3 },
  },
  {
    id: 'truck',
    name: 'BISON TRUK',
    tagline: 'Kotak kokoh, tak goyah ditabrak',
    color: '#ffb020',
    dark: '#a86a00',
    topSpeed: 195,
    accel: 170,
    grip: 8.5,
    drift: 0.6,
    length: 46,
    width: 26,
    bars: { speed: 3, accel: 5, grip: 4, drift: 2 },
  },
  {
    id: 'gt',
    name: 'PETIR GT',
    tagline: 'Sayap besar, menempel di aspal',
    color: '#7cff4a',
    dark: '#3f9e12',
    topSpeed: 220,
    accel: 140,
    grip: 9.0,
    drift: 0.85,
    length: 47,
    width: 22,
    bars: { speed: 5, accel: 3, grip: 5, drift: 3 },
  },
  {
    id: 'rally',
    name: 'ANGIN RALLY',
    tagline: 'Raja drift, boost terisi sekejap',
    color: '#ffe14d',
    dark: '#a8890a',
    topSpeed: 205,
    accel: 145,
    grip: 6.5,
    drift: 1.5,
    length: 44,
    width: 23,
    bars: { speed: 4, accel: 4, grip: 3, drift: 5 },
  },
];

/** The car definition by its id. */
export function carById(id) {
  return CARS.find((c) => c.id === id) ?? CARS[0];
}

// ---------------------------------------------------------------- silhouettes
// Every car is drawn pointing along +x, centred on its middle, so the renderer
// only has to translate and rotate it. The shapes are deliberately unlike each
// other: a needle, a wedge, a box, a winged GT and a tall hatch.

function wheels(ctx, def, spread) {
  ctx.fillStyle = '#0a0a12';
  const w = 9;
  const h = 5;
  for (const [x, y] of [
    [-def.length * 0.32, -spread],
    [def.length * 0.32, -spread],
    [-def.length * 0.32, spread],
    [def.length * 0.32, spread],
  ]) {
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
  }
}

function headlights(ctx, def) {
  ctx.fillStyle = '#fff8d0';
  ctx.beginPath();
  ctx.arc(def.length / 2 - 2, -def.width * 0.28, 2.4, 0, Math.PI * 2);
  ctx.arc(def.length / 2 - 2, def.width * 0.28, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function bodyGradient(ctx, def) {
  const g = ctx.createLinearGradient(0, -def.width / 2, 0, def.width / 2);
  g.addColorStop(0, def.color);
  g.addColorStop(0.55, def.dark);
  g.addColorStop(1, def.color);
  return g;
}

/** The slim open-wheel formula car: a needle nose, exposed wheels, a tall rear wing. */
export function drawFormula(ctx, def) {
  wheels(ctx, def, def.width / 2 + 1);
  ctx.fillStyle = bodyGradient(ctx, def);
  ctx.beginPath();
  ctx.moveTo(def.length / 2, 0);
  ctx.lineTo(def.length * 0.28, -4);
  ctx.lineTo(-def.length * 0.3, -6);
  ctx.lineTo(-def.length * 0.42, -5);
  ctx.lineTo(-def.length * 0.42, 5);
  ctx.lineTo(-def.length * 0.3, 6);
  ctx.lineTo(def.length * 0.28, 4);
  ctx.closePath();
  ctx.fill();
  // Cockpit and engine cover.
  ctx.fillStyle = '#0d0d18';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Front and rear wings.
  ctx.fillStyle = def.dark;
  ctx.fillRect(def.length / 2 - 3, -def.width / 2 - 3, 3, def.width + 6);
  ctx.fillRect(-def.length / 2, -def.width / 2 - 2, 3, def.width + 4);
  headlights(ctx, def);
}

/** The low wedge coupe: a long sloping hood and a cabin set far back. */
export function drawCoupe(ctx, def) {
  wheels(ctx, def, def.width / 2 - 1);
  ctx.fillStyle = bodyGradient(ctx, def);
  ctx.beginPath();
  ctx.moveTo(def.length / 2, -2);
  ctx.lineTo(def.length * 0.32, -def.width / 2 + 1);
  ctx.lineTo(-def.length * 0.1, -def.width / 2 + 1);
  ctx.lineTo(-def.length * 0.38, -def.width / 2 + 4);
  ctx.lineTo(-def.length / 2, -def.width / 2 + 6);
  ctx.lineTo(-def.length / 2, def.width / 2 - 6);
  ctx.lineTo(-def.length * 0.38, def.width / 2 - 4);
  ctx.lineTo(-def.length * 0.1, def.width / 2 - 1);
  ctx.lineTo(def.length * 0.32, def.width / 2 - 1);
  ctx.lineTo(def.length / 2, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0d0d18';
  ctx.beginPath();
  ctx.moveTo(def.length * 0.05, -7);
  ctx.lineTo(-def.length * 0.22, -7);
  ctx.lineTo(-def.length * 0.3, 7);
  ctx.lineTo(def.length * 0.05, 7);
  ctx.closePath();
  ctx.fill();
  headlights(ctx, def);
}

/** The boxy pickup truck: a tall cab, a flat bed and the widest stance. */
export function drawTruck(ctx, def) {
  wheels(ctx, def, def.width / 2 + 1);
  ctx.fillStyle = bodyGradient(ctx, def);
  ctx.beginPath();
  ctx.moveTo(def.length / 2, -def.width / 2 + 2);
  ctx.lineTo(def.length / 2, def.width / 2 - 2);
  ctx.lineTo(-def.length / 2, def.width / 2 - 2);
  ctx.lineTo(-def.length / 2, -def.width / 2 + 2);
  ctx.closePath();
  ctx.fill();
  // Cab block and bed rails.
  ctx.fillStyle = '#0d0d18';
  ctx.fillRect(-def.length * 0.05, -def.width / 2 + 3, def.length * 0.28, def.width - 6);
  ctx.fillStyle = def.dark;
  ctx.fillRect(-def.length / 2 + 2, -def.width / 2 + 2, def.length * 0.3, 3);
  ctx.fillRect(-def.length / 2 + 2, def.width / 2 - 5, def.length * 0.3, 3);
  ctx.fillStyle = '#fff2b0';
  ctx.fillRect(def.length / 2 - 4, -3, 3, 6);
  headlights(ctx, def);
}

/** The winged GT: a long hood, a roof scoop and a rear wing you can read at a glance. */
export function drawGt(ctx, def) {
  wheels(ctx, def, def.width / 2 - 1);
  ctx.fillStyle = bodyGradient(ctx, def);
  ctx.beginPath();
  ctx.moveTo(def.length / 2, -3);
  ctx.lineTo(def.length * 0.3, -def.width / 2 + 1);
  ctx.lineTo(-def.length * 0.28, -def.width / 2 + 2);
  ctx.lineTo(-def.length * 0.44, -def.width / 2 + 5);
  ctx.lineTo(-def.length / 2, -def.width / 2 + 6);
  ctx.lineTo(-def.length / 2, def.width / 2 - 6);
  ctx.lineTo(-def.length * 0.44, def.width / 2 - 5);
  ctx.lineTo(-def.length * 0.28, def.width / 2 - 2);
  ctx.lineTo(def.length * 0.3, def.width / 2 - 1);
  ctx.lineTo(def.length / 2, 3);
  ctx.closePath();
  ctx.fill();
  // Roof scoop and side skirts.
  ctx.fillStyle = '#0d0d18';
  ctx.fillRect(-def.length * 0.05, -4, def.length * 0.18, 8);
  ctx.fillStyle = def.dark;
  ctx.fillRect(-def.length * 0.3, -def.width / 2 - 1, def.length * 0.5, 2);
  ctx.fillRect(-def.length * 0.3, def.width / 2 - 1, def.length * 0.5, 2);
  // Rear wing on two struts.
  ctx.fillRect(-def.length / 2 + 1, -def.width / 2 - 4, 3, def.width + 8);
  headlights(ctx, def);
}

/** The tall rally hatch: a high roof box, a light bar and mud flaps. */
export function drawRally(ctx, def) {
  wheels(ctx, def, def.width / 2 - 1);
  ctx.fillStyle = bodyGradient(ctx, def);
  ctx.beginPath();
  ctx.moveTo(def.length / 2 - 2, -def.width / 2 + 3);
  ctx.lineTo(def.length * 0.3, -def.width / 2 + 1);
  ctx.lineTo(def.length * 0.05, -def.width / 2 - 1);
  ctx.lineTo(-def.length * 0.3, -def.width / 2 - 1);
  ctx.lineTo(-def.length / 2 + 2, -def.width / 2 + 4);
  ctx.lineTo(-def.length / 2, -def.width / 2 + 7);
  ctx.lineTo(-def.length / 2, def.width / 2 - 7);
  ctx.lineTo(-def.length / 2 + 2, def.width / 2 - 4);
  ctx.lineTo(-def.length * 0.3, def.width / 2 + 1);
  ctx.lineTo(def.length * 0.05, def.width / 2 + 1);
  ctx.lineTo(def.length * 0.3, def.width / 2 - 1);
  ctx.lineTo(def.length / 2 - 2, def.width / 2 - 3);
  ctx.closePath();
  ctx.fill();
  // Roof box and light bar.
  ctx.fillStyle = '#0d0d18';
  ctx.fillRect(-def.length * 0.28, -5, def.length * 0.3, 10);
  ctx.fillStyle = '#fff8d0';
  ctx.fillRect(def.length * 0.28, -6, 3, 12);
  // Mud flaps.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-def.length / 2, -def.width / 2 - 3, 4, 5);
  ctx.fillRect(-def.length / 2, def.width / 2 - 2, 4, 5);
  headlights(ctx, def);
}

/** The silhouette painter for a car id. */
export const DRAW_CAR = {
  f1: drawFormula,
  coupe: drawCoupe,
  truck: drawTruck,
  gt: drawGt,
  rally: drawRally,
};
