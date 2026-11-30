// The player's ship: the black-sailed brig "Blacktide".
// The helm answers at once, the sails answer the wind, and cargo weighs
// the hull down a little — the trade the crew panel shows.

import { PLAYER, CREW, WIND, COLORS, WORLD_SIZE } from './config.js';
import { angleDelta, clamp, lerp } from './random.js';

export function createPlayerShip(x, y) {
  return {
    kind: 'player',
    name: 'Blacktide',
    x,
    y,
    heading: -Math.PI / 2, // north, up the chart
    speed: 0,
    sailLevel: 2,
    hull: PLAYER.maxHull,
    reloadPort: 0,
    reloadStarboard: 0,
    tilt: 0, // visual heel from the swell
    wake: [],
  };
}

// How fast the wind lets this heading go: 1 with the wind at your back,
// down to the headwind factor beating straight into it.
export function windFactor(heading, windDir) {
  const align = Math.cos(angleDelta(heading, windDir));
  const t = align * 0.5 + 0.5; // 0 headwind .. 1 tailwind
  return lerp(WIND.headwindFactor, WIND.tailwindFactor, Math.pow(t, 1.1));
}

export function updatePlayerShip(ship, input, windDir, gold, dt) {
  const helm = input.helm();
  const moving = Math.min(1, Math.abs(ship.speed) / 40 + 0.25);
  ship.heading += helm * PLAYER.turnRate * moving * dt;
  const trim = input.sailTrim();
  if (trim !== 0) {
    ship.sailLevel = clamp(ship.sailLevel + trim, 0, PLAYER.sailLevels);
  }
  const cargoSlow = Math.min(CREW.cargoSlowCap, gold * CREW.cargoSlowPerGold);
  const target =
    PLAYER.maxSpeed * (ship.sailLevel / PLAYER.sailLevels) * windFactor(ship.heading, windDir) * (1 - cargoSlow);
  ship.speed = lerp(ship.speed, target, 1 - Math.exp(-1.6 * dt));
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  const margin = 60;
  ship.x = clamp(ship.x, margin, WORLD_SIZE - margin);
  ship.y = clamp(ship.y, margin, WORLD_SIZE - margin);
  ship.reloadPort = Math.max(0, ship.reloadPort - dt);
  ship.reloadStarboard = Math.max(0, ship.reloadStarboard - dt);
  // Wake trail: a fading ring of foam behind the stern.
  ship.wake.push({ x: ship.x, y: ship.y, age: 0 });
  if (ship.wake.length > 26) ship.wake.shift();
  for (const drop of ship.wake) drop.age += dt;
}

// One ship drawing, shared by player and enemy: hull, deck, two masts,
// sails that shrink as sailLevel drops, a waving flag, and a foam wake.
// The two ships read apart by silhouette and sail colour alone.
export function drawShip(ctx, ship, opts, time) {
  const { hullColor, trimColor, sailColor, flagColor, sinking } = opts;
  // Wake foam in world space, before the ship's own rotation.
  ctx.save();
  ctx.strokeStyle = 'rgba(191, 230, 239, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < ship.wake.length; i += 4) {
    const drop = ship.wake[i];
    if (!drop) continue;
    ctx.globalAlpha = Math.max(0, 0.35 - drop.age * 0.25);
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 4 + drop.age * 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading + Math.PI / 2);
  if (sinking !== undefined) {
    ctx.rotate(sinking * 0.35);
    ctx.globalAlpha = Math.max(0, 1 - sinking * 0.45);
    ctx.translate(0, sinking * 26);
  }
  // Heel from the swell.
  ctx.rotate(Math.sin(time * 0.9 + ship.x * 0.01) * 0.03);
  ctx.globalAlpha = sinking === undefined ? 1 : Math.max(0, 1 - sinking * 0.45);
  // Hull: a long pointed brig with a gold trim stripe.
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(20, -28, 16, 14);
  ctx.quadraticCurveTo(13, 44, 0, 50);
  ctx.quadraticCurveTo(-13, 44, -16, 14);
  ctx.quadraticCurveTo(-20, -28, 0, -52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Deck planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let y = -38; y <= 38; y += 12) {
    ctx.beginPath();
    ctx.moveTo(-11, y);
    ctx.lineTo(11, y);
    ctx.stroke();
  }
  // Stern castle and bow sprite.
  ctx.fillStyle = hullColor;
  ctx.fillRect(-13, 30, 26, 14);
  ctx.fillStyle = trimColor;
  ctx.fillRect(-13, 30, 26, 3);
  // Masts and sails: fore and main, sized by sailLevel.
  const sail = ship.sailLevel / PLAYER.sailLevels;
  drawMast(ctx, 0, -26, 34, sail, sailColor, time);
  drawMast(ctx, 0, 12, 30, sail, sailColor, time + 1.3);
  // Flag on the main mast: black with a gold tide-wave.
  const wave = Math.sin(time * 5 + ship.y * 0.02) * 3;
  ctx.fillStyle = flagColor;
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.quadraticCurveTo(14, -64 + wave, 24, -60 + wave);
  ctx.quadraticCurveTo(14, -56 + wave, 0, -56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, -61 + wave * 0.5);
  ctx.quadraticCurveTo(10, -64 + wave * 0.5, 16, -61 + wave * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawMast(ctx, x, y, height, sail, sailColor, time) {
  ctx.strokeStyle = '#2a1d12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 16);
  ctx.lineTo(x, y - height);
  ctx.stroke();
  if (sail <= 0) return;
  // Sail: a billowing trapezoid, fuller as sailLevel rises.
  const width = 30 * (0.55 + 0.45 * sail);
  const belly = 6 + 7 * sail + Math.sin(time * 1.7) * 1.5;
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y - height + 4);
  ctx.lineTo(x + width / 2, y - height + 4);
  ctx.quadraticCurveTo(x + width / 2 + belly * 0.4, y - height / 2, x + width * 0.32, y + 6);
  ctx.quadraticCurveTo(x, y + 10 + belly * 0.4, x - width * 0.32, y + 6);
  ctx.quadraticCurveTo(x - width / 2 - belly * 0.4, y - height / 2, x - width / 2, y - height + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Sail seams.
  ctx.beginPath();
  ctx.moveTo(x - width * 0.28, y - height + 6);
  ctx.lineTo(x - width * 0.18, y + 4);
  ctx.moveTo(x + width * 0.28, y - height + 6);
  ctx.lineTo(x + width * 0.18, y + 4);
  ctx.stroke();
}
