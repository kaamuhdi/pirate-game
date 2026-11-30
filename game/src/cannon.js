// Cannons: the broadside, its arc on the water, and the balls in flight.
// Before you fire, the arc is drawn on the sea — a dashed fan showing
// where the shot will fall. After you fire, smoke, thunder and splashes.

import { PLAYER, ENEMY, COLORS } from './config.js';
import { clamp, range } from './random.js';

export function createCannonState() {
  return { balls: [], splashes: [], smoke: [] };
}

// Fire a broadside from `ship` out of one side: three balls, fanned a
// little, with a muzzle flash of smoke. Returns false when out of balls.
export function fireBroadside(state, ship, side, stats, ballsLeft) {
  if (ballsLeft <= 0) return false;
  const sideSign = side === 'port' ? -1 : 1;
  const baseAngle = ship.heading + (sideSign * Math.PI) / 2;
  for (let i = 0; i < stats.ballsPerBroadside; i++) {
    const spread = (i - (stats.ballsPerBroadside - 1) / 2) * 0.09;
    const angle = baseAngle + spread;
    const muzzle = 34;
    state.balls.push({
      x: ship.x + Math.cos(angle) * muzzle,
      y: ship.y + Math.sin(angle) * muzzle,
      vx: Math.cos(angle) * stats.ballSpeed + Math.cos(ship.heading) * ship.speed * 0.4,
      vy: Math.sin(angle) * stats.ballSpeed + Math.sin(ship.heading) * ship.speed * 0.4,
      life: stats.ballLifeSeconds,
      damage: stats.cannonDamage,
      from: ship.kind,
    });
  }
  // Muzzle smoke puffs along the gunwale.
  for (let i = 0; i < 3; i++) {
    const along = (i - 1) * 22;
    state.smoke.push({
      x: ship.x + Math.cos(baseAngle) * 30 + Math.cos(ship.heading) * along,
      y: ship.y + Math.sin(baseAngle) * 30 + Math.sin(ship.heading) * along,
      age: 0,
      maxAge: 0.9,
      size: 10,
    });
  }
  return true;
}

// The cannon arc, drawn on the water before the shot: a dashed fan from
// the ship's side out to full range, with a landing ring at its end.
// This is the arc the bounty asks to see on the sea.
export function drawCannonArc(ctx, ship, side, stats) {
  const sideSign = side === 'port' ? -1 : 1;
  const baseAngle = ship.heading + (sideSign * Math.PI) / 2;
  const reach = stats.ballSpeed * stats.ballLifeSeconds;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  // Two edge rays and the range arc joining them.
  for (const edge of [-0.16, 0.16]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(baseAngle + edge) * 30, Math.sin(baseAngle + edge) * 30);
    ctx.lineTo(Math.cos(baseAngle + edge) * reach, Math.sin(baseAngle + edge) * reach);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, reach, baseAngle - 0.16, baseAngle + 0.16);
  ctx.stroke();
  ctx.setLineDash([]);
  // Landing ring where the middle ball will fall.
  const lx = Math.cos(baseAngle) * reach;
  const ly = Math.sin(baseAngle) * reach;
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.9)';
  ctx.beginPath();
  ctx.arc(lx, ly, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242, 193, 78, 0.9)';
  ctx.beginPath();
  ctx.arc(lx, ly, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function updateCannonballs(state, ships, dt, onHit, onSplash) {
  const kept = [];
  for (const ball of state.balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
    let hit = false;
    if (ball.life > 0) {
      for (const ship of ships) {
        if (ship.kind === ball.from) continue;
        if (ship.state === 'sinking') continue;
        const dx = ball.x - ship.x;
        const dy = ball.y - ship.y;
        // Hull hitbox: a stretched ellipse along the ship's heading.
        const along = dx * Math.cos(ship.heading) + dy * Math.sin(ship.heading);
        const across = -dx * Math.sin(ship.heading) + dy * Math.cos(ship.heading);
        if (Math.abs(along) < 52 && Math.abs(across) < 20) {
          onHit(ball, ship);
          hit = true;
          break;
        }
      }
    }
    if (!hit && ball.life <= 0) {
      state.splashes.push({ x: ball.x, y: ball.y, age: 0, maxAge: 0.7 });
      onSplash(ball.x, ball.y);
    }
    if (!hit && ball.life > 0) kept.push(ball);
  }
  state.balls = kept;
  for (const splash of state.splashes) splash.age += dt;
  state.splashes = state.splashes.filter((s) => s.age < s.maxAge);
  for (const puff of state.smoke) puff.age += dt;
  state.smoke = state.smoke.filter((p) => p.age < p.maxAge);
}

export function drawCannonballs(ctx, state) {
  for (const splash of state.splashes) {
    const t = splash.age / splash.maxAge;
    ctx.strokeStyle = `rgba(191, 230, 239, ${0.9 * (1 - t)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(splash.x, splash.y, 4 + t * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(splash.x, splash.y, 2 + t * 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const puff of state.smoke) {
    const t = puff.age / puff.maxAge;
    ctx.fillStyle = `rgba(220, 220, 210, ${0.55 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y - t * 14, puff.size * (1 + t * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1a1a1a';
  for (const ball of state.balls) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.02, ball.y - ball.vy * 0.02);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
}

// Aim helper: which side of `ship` is `target` on, for the enemy AI.
export function sideOf(ship, targetX, targetY) {
  const toTarget = Math.atan2(targetY - ship.y, targetX - ship.x);
  const rel = ((toTarget - ship.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return rel > 0 ? 'starboard' : 'port';
}

export { clamp, range };
