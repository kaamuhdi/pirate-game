// The frame around the game: particles, floating text, the wind compass,
// the chart minimap, and the title / game-over / victory screens.
// All drawing here is canvas 2D, no images, no fonts from the network.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_SIZE, COLORS, PLAYER } from './config.js';
import { compassName } from './random.js';

export function createParticles() {
  return { bursts: [], texts: [] };
}

export function spawnBurst(particles, x, y, kind) {
  const count = kind === 'explosion' ? 26 : kind === 'hit' ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = kind === 'explosion' ? 60 + Math.random() * 160 : 30 + Math.random() * 70;
    particles.bursts.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      age: 0,
      maxAge: kind === 'explosion' ? 1.1 : 0.7,
      size: kind === 'explosion' ? 3 + Math.random() * 5 : 2 + Math.random() * 3,
      color: kind === 'explosion' ? (Math.random() < 0.5 ? '#f2a541' : '#5a5a52') : '#bfe6ef',
    });
  }
}

export function spawnText(particles, x, y, text, color) {
  particles.texts.push({ x, y, text, color: color || COLORS.gold, age: 0, maxAge: 1.8 });
}

export function updateParticles(particles, dt) {
  for (const p of particles.bursts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    p.age += dt;
  }
  particles.bursts = particles.bursts.filter((p) => p.age < p.maxAge);
  for (const t of particles.texts) {
    t.y -= 26 * dt;
    t.age += dt;
  }
  particles.texts = particles.texts.filter((t) => t.age < t.maxAge);
}

export function drawParticles(ctx, particles) {
  for (const p of particles.bursts) {
    const t = 1 - p.age / p.maxAge;
    ctx.globalAlpha = t;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * t + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Georgia, serif';
  for (const t of particles.texts) {
    ctx.globalAlpha = 1 - t.age / t.maxAge;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// Wind compass, top right: an arrow for where the wind blows TO, the
// compass point, and a hint of whether your heading is with it.
export function drawWindCompass(ctx, windDir, heading) {
  const x = CANVAS_WIDTH - 66;
  const y = 80;
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WIND', x, y - 58);
  // Compass ticks.
  ctx.strokeStyle = COLORS.textDim;
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44);
    ctx.lineTo(x + Math.cos(a) * 48, y + Math.sin(a) * 48);
    ctx.stroke();
  }
  // Wind arrow (wind blows toward windDir).
  ctx.strokeStyle = COLORS.gold;
  ctx.fillStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(windDir) * 30, y - Math.sin(windDir) * 30);
  ctx.lineTo(x + Math.cos(windDir) * 30, y + Math.sin(windDir) * 30);
  ctx.stroke();
  ctx.beginPath();
  const tipX = x + Math.cos(windDir) * 38;
  const tipY = y + Math.sin(windDir) * 38;
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(windDir - 0.4) * 12, tipY - Math.sin(windDir - 0.4) * 12);
  ctx.lineTo(tipX - Math.cos(windDir + 0.4) * 12, tipY - Math.sin(windDir + 0.4) * 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(compassName(windDir), x, y + 4);
  ctx.restore();
}

// Minimap: the whole chart shrunk into a corner, with islands, treasure
// X-marks, the player in gold and enemies in red.
export function drawMinimap(ctx, world, player, enemies) {
  const size = 150;
  const x = CANVAS_WIDTH - size - 14;
  const y = CANVAS_HEIGHT - size - 40;
  const scale = size / WORLD_SIZE;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 28, 40, 0.82)';
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, size, size);
  ctx.strokeRect(x, y, size, size);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', x + 6, y + 14);
  for (const island of world.islands) {
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath();
    ctx.arc(x + island.x * scale, y + island.y * scale, Math.max(3, island.r * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of world.treasures) {
    if (t.taken) continue;
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 2;
    const tx = x + t.x * scale;
    const ty = y + t.y * scale;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty - 4);
    ctx.lineTo(tx + 4, ty + 4);
    ctx.moveTo(tx + 4, ty - 4);
    ctx.lineTo(tx - 4, ty + 4);
    ctx.stroke();
  }
  for (const enemy of enemies) {
    if (enemy.state === 'sinking') continue;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(x + enemy.x * scale, y + enemy.y * scale, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(x + player.x * scale, y + player.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// Cannon buttons, bottom right: click to fire a broadside with the mouse.
export function cannonButtons() {
  return {
    port: { x: CANVAS_WIDTH - 300, y: CANVAS_HEIGHT - 78, w: 128, h: 34 },
    starboard: { x: CANVAS_WIDTH - 158, y: CANVAS_HEIGHT - 78, w: 128, h: 34 },
  };
}

export function drawCannonButtons(ctx, reloadPort, reloadStarboard, balls) {
  const buttons = cannonButtons();
  for (const [side, rect] of Object.entries(buttons)) {
    const reload = side === 'port' ? reloadPort : reloadStarboard;
    const ready = reload <= 0 && balls > 0;
    ctx.save();
    ctx.fillStyle = ready ? 'rgba(201, 162, 39, 0.9)' : 'rgba(10, 28, 40, 0.82)';
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#1d2b33' : COLORS.textDim;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    const label = side === 'port' ? '◀ PORT GUNS' : 'STARBOARD GUNS ▶';
    ctx.fillText(ready ? label : `RELOADING ${reload.toFixed(1)}s`, rect.x + rect.w / 2, rect.y + 22);
    ctx.restore();
  }
}

// Title screen: the game's name, the ship at anchor on a charted sea,
// and the call to set sail.
export function drawTitle(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 20, 30, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('— A TALE OF THE BLACK SEA —', CANVAS_WIDTH / 2, 150);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('BLACKTIDE', CANVAS_WIDTH / 2, 240);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Sail a charted sea. Outrun the wind. Sink the Redwake sloops.', CANVAS_WIDTH / 2, 285);
  ctx.fillText('Dig up the X-marked treasure. Bring the gold home.', CANVAS_WIDTH / 2, 314);
  // Start button.
  const pulse = 1 + Math.sin(time * 3) * 0.04;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 400);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = COLORS.gold;
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-130, -28, 260, 56, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d2b33';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('⚓  SET SAIL', 0, 8);
  ctx.restore();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('A / D steer  ·  W / S hoist or strike sail  ·  SPACE port guns  ·  SHIFT starboard guns', CANVAS_WIDTH / 2, 500);
  ctx.fillText('Sink 3 Redwake sloops to win the sea. Beware the rocks — and the wind.', CANVAS_WIDTH / 2, 526);
  ctx.restore();
}

export function startButtonRect() {
  return { x: CANVAS_WIDTH / 2 - 130, y: 372, w: 260, h: 56 };
}

// Game over: the Blacktide goes down, the score stands, rematch waits.
export function drawGameOver(ctx, crew, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 6, 6, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8b4a0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE BLACKTIDE SINKS', CANVAS_WIDTH / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`Gold plundered: ${crew.gold} doubloons  ·  Ships sunk: ${crew.sunk}  ·  Score: ${crew.score}`, CANVAS_WIDTH / 2, 300);
  ctx.fillText('The sea keeps your gold — and your story.', CANVAS_WIDTH / 2, 332);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH / 2 - 130, 372, 260, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#1d2b33';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('↻  SAIL AGAIN  (R)', CANVAS_WIDTH / 2, 408);
  ctx.restore();
}

export function rematchButtonRect() {
  return { x: CANVAS_WIDTH / 2 - 130, y: 372, w: 260, h: 56 };
}

// Victory: three sloops down, the sea is yours.
export function drawVictory(ctx, crew) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 26, 12, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE SEA IS YOURS!', CANVAS_WIDTH / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`Three Redwake sloops rest on the seabed.`, CANVAS_WIDTH / 2, 300);
  ctx.fillText(`Gold plundered: ${crew.gold} doubloons  ·  Ships sunk: ${crew.sunk}  ·  Score: ${crew.score}`, CANVAS_WIDTH / 2, 332);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH / 2 - 130, 372, 260, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#1d2b33';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('↻  SAIL ON  (R)', CANVAS_WIDTH / 2, 408);
  ctx.restore();
}
