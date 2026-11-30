// The charted sea: islands, treasure X-marks, the swell and the chart
// itself — latitude lines, a compass rose and soundings, drawn on the
// water so the sea reads as a pirate's chart, not an empty blue field.

import { WORLD, WORLD_SIZE, COLORS } from './config.js';
import { clamp, range, rangeInt } from './random.js';

export function generateWorld(rng) {
  const islands = [];
  for (let i = 0; i < WORLD.islandCount; i++) {
    const x = range(rng, 300, WORLD_SIZE - 300);
    const y = range(rng, 300, WORLD_SIZE - 300);
    if (Math.hypot(x - WORLD_SIZE / 2, y - WORLD_SIZE / 2) < 320) continue;
    if (islands.some((o) => Math.hypot(o.x - x, o.y - y) < 420)) continue;
    const bumps = [];
    const n = rangeInt(rng, 7, 10);
    for (let k = 0; k < n; k++) {
      bumps.push(range(rng, 0.75, 1.25));
    }
    islands.push({
      x,
      y,
      r: range(rng, 70, 130),
      bumps,
      palms: rangeInt(rng, 2, 5),
      name: pickIslandName(rng),
    });
  }
  const treasures = [];
  for (let i = 0; i < WORLD.treasureCount; i++) {
    const island = islands[i % islands.length];
    if (!island) break;
    const angle = rng() * Math.PI * 2;
    treasures.push({
      x: clamp(island.x + Math.cos(angle) * island.r * 0.45, 80, WORLD_SIZE - 80),
      y: clamp(island.y + Math.sin(angle) * island.r * 0.45, 80, WORLD_SIZE - 80),
      taken: false,
      islandName: island.name,
    });
  }
  return { islands, treasures, wavePhase: 0 };
}

const ISLAND_NAMES = [
  'Skull Cay',
  'Rum Barrel Rock',
  'Widow Reef',
  "Dead Man's Rest",
  'Parrot Point',
  'Goldtooth Isle',
  'Stormbreak',
  'Saltwind Atoll',
];

function pickIslandName(rng) {
  return ISLAND_NAMES[Math.floor(rng() * ISLAND_NAMES.length)];
}

// The sea itself: deep gradient, drifting swell strokes and the chart
// grid — latitude/longitude lines with labels, drawn in world space so
// they scroll with the camera like a real chart under the ship.
export function drawSea(ctx, cam, time, world) {
  const { x: cx, y: cy, w, h } = cam;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, COLORS.seaShallow);
  grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Chart grid: lines every 300 world units, labelled in the margin.
  ctx.strokeStyle = COLORS.chartLine;
  ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.chartLabel;
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  const step = 300;
  const x0 = Math.floor((cx - w / 2) / step) * step;
  const x1 = cx + w / 2;
  for (let gx = x0; gx <= x1; gx += step) {
    const sx = gx - (cx - w / 2);
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
    if (gx >= 0 && gx <= WORLD_SIZE) ctx.fillText(`${gx / 60}°W`, sx + 4, 16);
  }
  const y0 = Math.floor((cy - h / 2) / step) * step;
  const y1 = cy + h / 2;
  for (let gy = y0; gy <= y1; gy += step) {
    const sy = gy - (cy - h / 2);
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();
    if (gy >= 0 && gy <= WORLD_SIZE) ctx.fillText(`${gy / 60}°N`, 4, sy - 4);
  }

  // Swell: long slow sine strokes drifting across the water.
  ctx.strokeStyle = 'rgba(191, 230, 239, 0.10)';
  ctx.lineWidth = 2;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    const baseY = ((r * 173 + time * 12) % (h + 160)) - 80;
    ctx.beginPath();
    for (let sx = -20; sx <= w + 20; sx += 24) {
      const wy = baseY + Math.sin(sx * 0.008 + time * 0.7 + r * 1.7) * 9;
      if (sx === -20) ctx.moveTo(sx, wy);
      else ctx.lineTo(sx, wy);
    }
    ctx.stroke();
  }

  // Compass rose fixed on the chart at the world's heart.
  drawCompassRose(ctx, WORLD_SIZE / 2 - (cx - w / 2), WORLD_SIZE / 2 - (cy - h / 2), time);
}

function drawCompassRose(ctx, x, y, time) {
  if (x < -140 || x > 1420 || y < -140 || y > 860) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = COLORS.parchment;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 64 : 46;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -72);
  ctx.restore();
}

export function drawIslands(ctx, world) {
  for (const island of world.islands) {
    ctx.save();
    ctx.translate(island.x, island.y);
    // Sand ring and green heart, bumpy hand-drawn coast.
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath();
    island.bumps.forEach((b, i) => {
      const a = (i / island.bumps.length) * Math.PI * 2;
      const r = island.r * b;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    });
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4d7a3a';
    ctx.beginPath();
    island.bumps.forEach((b, i) => {
      const a = (i / island.bumps.length) * Math.PI * 2;
      const r = island.r * b * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    });
    ctx.closePath();
    ctx.fill();
    // Palms: a trunk and five fronds each.
    for (let p = 0; p < island.palms; p++) {
      const px = Math.cos(p * 2.4) * island.r * 0.35;
      const py = Math.sin(p * 1.9) * island.r * 0.3;
      ctx.strokeStyle = '#5a3d22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 4, py - 16);
      ctx.stroke();
      ctx.strokeStyle = '#2f5d23';
      ctx.lineWidth = 2;
      for (let f = 0; f < 5; f++) {
        const fa = -Math.PI / 2 + (f - 2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(px + 4, py - 16);
        ctx.quadraticCurveTo(px + 4 + Math.cos(fa) * 12, py - 16 + Math.sin(fa) * 8, px + 4 + Math.cos(fa) * 18, py - 16 + Math.sin(fa) * 14);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(29, 43, 51, 0.8)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(island.name, 0, island.r + 18);
    ctx.restore();
  }
}

export function drawTreasures(ctx, world, time) {
  for (const t of world.treasures) {
    if (t.taken) continue;
    const pulse = 1 + Math.sin(time * 3) * 0.12;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(pulse, pulse);
    // The X that marks the spot, in pirate red.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, 14);
    ctx.moveTo(14, -14);
    ctx.lineTo(-14, 14);
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('X MARKS THE SPOT', 0, 30);
    ctx.restore();
  }
}

// Treasure pickup: sailing close to an X digs up the chest.
export function checkTreasurePickup(world, player, onPickup) {
  for (const t of world.treasures) {
    if (t.taken) continue;
    if (Math.hypot(player.x - t.x, player.y - t.y) < WORLD.treasurePickupRadius) {
      t.taken = true;
      onPickup(t);
    }
  }
}
