// Everything drawn on top of the world: the lap counter, the position, the
// time, the speedometer, the boost meter, the minimap, and the title,
// countdown and podium screens. The UI hugs the edges and never covers the road.
import { CANVAS_HEIGHT, CANVAS_WIDTH, RACE_LAPS } from './config.js';
import { CARS, DRAW_CAR } from './cars.js';
import { raceOrder } from './physics.js';

/** A time in seconds as M:SS.cc. */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

/** 1st, 2nd, 3rd, 4th, 5th. */
export function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.62)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/** The lap, the position, the time and the progress dots, across the top. */
function drawTopBar(ctx, game) {
  const player = game.player;
  const order = raceOrder(game.cars, game.track);
  const pos = order.indexOf(player) + 1;
  panel(ctx, 18, 16, 250, 92);
  label(ctx, 'LAP', 34, 46, 15, '#8fd8ff');
  label(ctx, `${Math.min(player.lap, RACE_LAPS)}/${RACE_LAPS}`, 34, 84, 34, '#ffffff');
  label(ctx, 'WAKTU', 150, 46, 15, '#8fd8ff');
  label(ctx, formatTime(game.time), 150, 84, 26, '#ffffff');

  panel(ctx, CANVAS_WIDTH / 2 - 90, 16, 180, 92);
  label(ctx, 'POSISI', CANVAS_WIDTH / 2, 46, 15, '#8fd8ff', 'center');
  label(ctx, ordinal(pos), CANVAS_WIDTH / 2, 86, 36, pos === 1 ? '#ffe14d' : '#ffffff', 'center');

  // Lap progress: the whole circuit as a thin bar, one dot per car.
  const barX = CANVAS_WIDTH / 2 - 190;
  const barY = 122;
  const barW = 380;
  ctx.fillStyle = 'rgba(4, 7, 18, 0.62)';
  ctx.beginPath();
  ctx.roundRect(barX - 10, barY - 12, barW + 20, 26, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(barX, barY - 2, barW, 4);
  for (const car of game.cars) {
    const p = ((car.lap - 1) * game.track.length + Math.max(0, car.progress)) / (RACE_LAPS * game.track.length);
    const x = barX + Math.min(1, p) * barW;
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(x, barY, car.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/** The minimap: the whole switchback circuit, small, with one dot per car. */
function drawMinimap(ctx, game) {
  const w = 210;
  const h = 150;
  const x = CANVAS_WIDTH - w - 18;
  const y = 16;
  panel(ctx, x, y, w, h);
  const samples = game.track.samples;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x);
    maxY = Math.max(maxY, s.y);
  }
  const scale = Math.min((w - 24) / (maxX - minX), (h - 24) / (maxY - minY));
  const ox = x + 12 + ((w - 24) - (maxX - minX) * scale) / 2;
  const oy = y + 12 + ((h - 24) - (maxY - minY) * scale) / 2;
  const toMap = (px, py) => [ox + (px - minX) * scale, oy + (py - minY) * scale];
  ctx.strokeStyle = '#5a6b9e';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const [mx, my] = toMap(samples[i].x, samples[i].y);
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#22e6ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const car of game.cars) {
    const [mx, my] = toMap(car.x, car.y);
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(mx, my, car.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/** The big speedometer and the boost meter, low on the screen. */
function drawMeters(ctx, game) {
  const player = game.player;
  const kmh = Math.round(Math.abs(player.speed) * 1.1);
  panel(ctx, 18, CANVAS_HEIGHT - 118, 230, 100);
  label(ctx, 'KECEPATAN', 34, CANVAS_HEIGHT - 88, 14, '#8fd8ff');
  label(ctx, `${kmh}`, 34, CANVAS_HEIGHT - 40, 44, '#ffffff');
  label(ctx, 'km/h', 150, CANVAS_HEIGHT - 40, 18, '#8fd8ff');

  // Boost: a wide bar that glows when it is full.
  const bw = 260;
  const bx = CANVAS_WIDTH - bw - 18;
  const by = CANVAS_HEIGHT - 118;
  panel(ctx, bx, by, bw, 100);
  label(ctx, 'BOOST', bx + 16, by + 30, 14, '#8fd8ff');
  label(ctx, player.boost >= 0.97 ? 'SIAP — SHIFT!' : 'drift untuk mengisi', bx + 16, by + 56, 15, player.boost >= 0.97 ? '#ffe14d' : '#ffffff');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(bx + 16, by + 68, bw - 32, 16, 8);
  ctx.fill();
  if (player.boost > 0.02) {
    ctx.fillStyle = player.boost >= 0.97 ? '#ffe14d' : '#ff3df0';
    ctx.beginPath();
    ctx.roundRect(bx + 16, by + 68, (bw - 32) * player.boost, 16, 8);
    ctx.fill();
  }
  if (player.drifting) {
    label(ctx, 'DRIFT!', bx + bw - 16, by + 30, 16, '#ff9df5', 'right');
  }
}

/** The race HUD: top bar, minimap and meters. */
export function drawHud(ctx, game) {
  drawTopBar(ctx, game);
  drawMinimap(ctx, game);
  drawMeters(ctx, game);
  if (game.countdown > 0) drawCountdown(ctx, game);
  if (game.message) {
    label(ctx, game.message, CANVAS_WIDTH / 2, 190, 30, '#ffe14d', 'center');
  }
}

/** The 3-2-1 lights and the green GO. */
function drawCountdown(ctx, game) {
  const step = Math.ceil(game.countdown);
  const text = game.countdown > 0.5 ? String(step) : 'GO!';
  ctx.fillStyle = 'rgba(4, 7, 18, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // The light gantry.
  const gy = 250;
  for (let i = 0; i < 3; i++) {
    const on = step <= 3 - i;
    ctx.fillStyle = on ? '#ff2e4d' : '#3a1020';
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2 - 70 + i * 70, gy, 26, 0, Math.PI * 2);
    ctx.fill();
    if (on) {
      ctx.fillStyle = 'rgba(255, 46, 77, 0.3)';
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH / 2 - 70 + i * 70, gy, 40, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  label(ctx, text, CANVAS_WIDTH / 2, 420, 110, text === 'GO!' ? '#7cff4a' : '#ffffff', 'center');
}

/** The title screen: the name, the five cars with their stats, the controls. */
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  label(ctx, 'GRAND PRIX', CANVAS_WIDTH / 2, 92, 34, '#8fd8ff', 'center');
  label(ctx, 'PUNCAK NEON', CANVAS_WIDTH / 2, 158, 74, '#ffffff', 'center');
  label(ctx, 'Balapan malam di sirkuit pegunungan  •  3 lap  •  5 pembalap', CANVAS_WIDTH / 2, 196, 20, '#c8d4ff', 'center');
  const cardW = 216;
  const cardH = 300;
  const gap = 16;
  const total = CARS.length * cardW + (CARS.length - 1) * gap;
  const startX = (CANVAS_WIDTH - total) / 2;
  const y = 232;
  for (let i = 0; i < CARS.length; i++) {
    const car = CARS[i];
    const x = startX + i * (cardW + gap);
    const selected = i === game.selectedCar;
    panel(ctx, x, y, cardW, cardH);
    if (selected) {
      ctx.strokeStyle = car.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 10);
      ctx.stroke();
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, 8, 4);
      ctx.fill();
    }
    // The silhouette, drawn large so its shape reads.
    ctx.save();
    ctx.translate(x + cardW / 2, y + 78);
    ctx.scale(2.1, 2.1);
    DRAW_CAR[car.id](ctx, car);
    ctx.restore();
    label(ctx, car.name, x + cardW / 2, y + 138, 21, '#ffffff', 'center');
    label(ctx, car.tagline, x + cardW / 2, y + 164, 12, '#c8d4ff', 'center');
    const rows = [
      ['KECEPATAN', car.bars.speed],
      ['AKSELERASI', car.bars.accel],
      ['GRIP', car.bars.grip],
      ['DRIFT', car.bars.drift],
    ];
    rows.forEach(([name, value], r) => {
      const ry = y + 192 + r * 24;
      label(ctx, name, x + 16, ry, 12, '#8fd8ff');
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b < value ? car.color : 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(x + 108 + b * 18, ry - 10, 14, 10);
      }
    });
    label(ctx, `${i + 1}`, x + cardW - 18, y + 30, 16, '#8fd8ff', 'right');
  }
  label(ctx, 'Pilih mobil:  ←  →  atau klik, lalu ENTER untuk start', CANVAS_WIDTH / 2, 580, 22, '#ffffff', 'center');
  label(ctx, '↑ gas   ↓ rem   ← → belok   SPASI drift   SHIFT boost   R reset ke trek', CANVAS_WIDTH / 2, 618, 17, '#c8d4ff', 'center');
  label(ctx, 'Hairpin menghargai yang mengerem lebih awal — drift mengisi boost', CANVAS_WIDTH / 2, 650, 17, '#ffe14d', 'center');
}

/** The podium: the top three on blocks, the full standings below. */
export function drawFinish(ctx, game) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  label(ctx, 'FINISH!', CANVAS_WIDTH / 2, 96, 64, '#ffe14d', 'center');
  const order = raceOrder(game.cars, game.track);
  const podium = [order[1], order[0], order[2]].filter(Boolean);
  const heights = [150, 210, 110];
  const baseY = 430;
  podium.forEach((car, i) => {
    const place = i === 0 ? 2 : i === 1 ? 1 : 3;
    const x = CANVAS_WIDTH / 2 - 330 + i * 220;
    const h = heights[i];
    ctx.fillStyle = car.def.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.roundRect(x, baseY - h, 190, h, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
    label(ctx, String(place), x + 95, baseY - h + 56, 44, '#0a0a12', 'center');
    ctx.save();
    ctx.translate(x + 95, baseY - h - 46);
    ctx.scale(1.7, 1.7);
    DRAW_CAR[car.def.id](ctx, car.def);
    ctx.restore();
    label(ctx, car.def.name, x + 95, baseY + 30, 18, '#ffffff', 'center');
    label(ctx, car.isPlayer ? 'KAMU' : '', x + 95, baseY + 56, 15, '#ffe14d', 'center');
  });
  // The standings with times.
  const startY = 520;
  order.forEach((car, i) => {
    const y = startY + i * 30;
    const time = car.finished ? formatTime(car.finishTime) : formatTime(car.totalTime) + '  (belum finis)';
    label(ctx, `${i + 1}.`, CANVAS_WIDTH / 2 - 260, y, 19, '#8fd8ff');
    label(ctx, car.def.name + (car.isPlayer ? '  — KAMU' : ''), CANVAS_WIDTH / 2 - 220, y, 19, '#ffffff');
    label(ctx, time, CANVAS_WIDTH / 2 + 260, y, 19, '#ffffff', 'right');
  });
  label(ctx, 'Tekan R untuk balapan lagi   •   T untuk ganti mobil', CANVAS_WIDTH / 2, 700, 18, '#c8d4ff', 'center');
}
