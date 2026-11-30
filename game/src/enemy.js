// Enemy sloops: they appear on the horizon, close to broadside range,
// fire back, and go down in smoke when their hull gives out.
// Crimson sails and a leaner hull tell them apart from the Blacktide.

import { ENEMY, COLORS, WORLD_SIZE } from './config.js';
import { angleDelta, clamp, lerp, range } from './random.js';
import { drawShip } from './ship.js';

export function createEnemy(rng, playerX, playerY) {
  // Spawn on the horizon: far from the player, inside the chart.
  const angle = rng() * Math.PI * 2;
  const dist = range(rng, 850, 1150);
  const x = clamp(playerX + Math.cos(angle) * dist, 120, WORLD_SIZE - 120);
  const y = clamp(playerY + Math.sin(angle) * dist, 120, WORLD_SIZE - 120);
  return {
    kind: 'enemy',
    name: 'Redwake Sloop',
    x,
    y,
    heading: Math.atan2(playerY - y, playerX - x),
    speed: 0,
    sailLevel: 3,
    hull: ENEMY.maxHull,
    reload: range(rng, 1.5, 3),
    state: 'approach', // approach | broadside | sinking
    sinkT: 0,
    wake: [],
  };
}

export function updateEnemy(enemy, player, rng, dt, onFire) {
  if (enemy.state === 'sinking') {
    enemy.sinkT += dt;
    enemy.speed = lerp(enemy.speed, 0, 1 - Math.exp(-dt));
    enemy.x += Math.cos(enemy.heading) * enemy.speed * dt;
    enemy.y += Math.sin(enemy.heading) * enemy.speed * dt;
    return;
  }
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  const toPlayer = Math.atan2(dy, dx);
  // Close in until broadside range, then hold a circling course so its
  // guns bear: aim for a heading 90 degrees off the line to the player.
  let desired;
  if (dist > ENEMY.preferredRange + 60) {
    desired = toPlayer;
    enemy.state = 'approach';
  } else {
    desired = toPlayer + Math.PI / 2;
    enemy.state = 'broadside';
  }
  const turn = clamp(angleDelta(enemy.heading, desired), -1, 1);
  enemy.heading += turn * ENEMY.turnRate * dt;
  const target = ENEMY.maxSpeed * (enemy.state === 'approach' ? 1 : 0.55);
  enemy.speed = lerp(enemy.speed, target, 1 - Math.exp(-1.2 * dt));
  enemy.x += Math.cos(enemy.heading) * enemy.speed * dt;
  enemy.y += Math.sin(enemy.heading) * enemy.speed * dt;
  enemy.x = clamp(enemy.x, 60, WORLD_SIZE - 60);
  enemy.y = clamp(enemy.y, 60, WORLD_SIZE - 60);
  enemy.wake.push({ x: enemy.x, y: enemy.y, age: 0 });
  if (enemy.wake.length > 20) enemy.wake.shift();
  for (const drop of enemy.wake) drop.age += dt;
  // Fire when the player is roughly abeam and the guns are loaded.
  enemy.reload = Math.max(0, enemy.reload - dt);
  const abeam = Math.abs(Math.abs(angleDelta(enemy.heading, toPlayer)) - Math.PI / 2);
  if (enemy.reload <= 0 && dist < ENEMY.cannonRange && abeam < 0.55) {
    enemy.reload = ENEMY.cannonReloadSeconds * range(rng, 0.9, 1.3);
    const side = angleDelta(enemy.heading, toPlayer) > 0 ? 'starboard' : 'port';
    onFire(enemy, side);
  }
}

export function drawEnemy(ctx, enemy, time) {
  drawShip(
    ctx,
    enemy,
    {
      hullColor: COLORS.enemyHull,
      trimColor: '#c96a5a',
      sailColor: COLORS.enemySail,
      flagColor: '#5a1010',
      sinking: enemy.state === 'sinking' ? enemy.sinkT : undefined,
    },
    time,
  );
  // Hull bar above a damaged enemy.
  if (enemy.state !== 'sinking' && enemy.hull < ENEMY.maxHull) {
    const w = 64;
    const ratio = Math.max(0, enemy.hull / ENEMY.maxHull);
    ctx.save();
    ctx.translate(enemy.x, enemy.y - 78);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-w / 2 - 2, -4, w + 4, 10);
    ctx.fillStyle = ratio > 0.5 ? COLORS.good : COLORS.danger;
    ctx.fillRect(-w / 2, -2, w * ratio, 6);
    ctx.restore();
  }
}
