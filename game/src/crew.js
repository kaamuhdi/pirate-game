// Crew and cargo: the panel the bounty asks to see.
// Crew, morale, gold, rum and cannonballs — and the trade behind them:
// gold weighs the ship down, a sinking lifts morale, a hit drops it.

import { CREW, COLORS, CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';

export function createCrewState() {
  return {
    crew: CREW.startCrew,
    morale: CREW.startMorale,
    gold: CREW.startGold,
    rum: CREW.startRum,
    balls: CREW.startBalls,
    score: 0,
    sunk: 0,
    secondsAlive: 0,
  };
}

export function crewPanelRect() {
  return { x: 14, y: 14, w: 252, h: 212 };
}

export function drawCrewPanel(ctx, crew, hull, maxHull, sailLevel, speed) {
  const { x, y, w, h } = crewPanelRect();
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('⚓ BLACKTIDE — CREW & CARGO', x + 12, y + 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = '13px Georgia, serif';
  const rows = [
    ['Hull', `${Math.ceil(hull)} / ${maxHull}`, hull / maxHull],
    ['Crew', `${crew.crew} sailors`, crew.crew / CREW.maxCrew],
    ['Morale', `${Math.round(crew.morale)}%`, crew.morale / 100],
    ['Gold', `${crew.gold} doubloons`, null],
    ['Rum', `${crew.rum} barrels`, null],
    ['Cannonballs', `${crew.balls}`, crew.balls / 30],
    ['Ships sunk', `${crew.sunk}`, null],
    ['Score', `${crew.score}`, null],
  ];
  let ry = y + 44;
  for (const [label, value, bar] of rows) {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(label, x + 12, ry);
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 12, ry);
    ctx.textAlign = 'left';
    if (bar !== null) {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + 12, ry + 6, w - 24, 4);
      ctx.fillStyle = bar > 0.5 ? COLORS.good : bar > 0.25 ? COLORS.gold : COLORS.danger;
      ctx.fillRect(x + 12, ry + 6, (w - 24) * Math.max(0, Math.min(1, bar)), 4);
      ry += 12;
    }
    ry += 14;
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(`Sails ${'▲'.repeat(sailLevel)}${'·'.repeat(3 - sailLevel)}  ·  ${Math.round(speed)} kn`, x + 12, y + h - 10);
  ctx.restore();
}

// Bottom bar: the controls, so a first-time player knows the helm.
export function drawControlsBar(ctx) {
  const text = 'A / D steer   ·   W / S sails   ·   SPACE port guns   ·   SHIFT starboard guns   ·   M mute';
  ctx.save();
  ctx.fillStyle = 'rgba(10, 28, 40, 0.7)';
  ctx.fillRect(0, CANVAS_HEIGHT - 26, CANVAS_WIDTH, 26);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 8);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
