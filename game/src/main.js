// Blacktide — the game loop and state machine.
// Title -> sailing -> (sinking enemies, digging treasure) -> victory or
// game over -> rematch. The camera follows the Blacktide; the world is a
// charted sea of islands, X-marks and enemy sails on the horizon.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_SIZE, WORLD, PLAYER, ENEMY, CREW, SCORE, WIND, COLORS } from './config.js';
import { mulberry32, range, clamp, angleDelta } from './random.js';
import { Input, hitRect } from './input.js';
import { createPlayerShip, updatePlayerShip, drawShip, windFactor } from './ship.js';
import { createEnemy, updateEnemy, drawEnemy } from './enemy.js';
import { createCannonState, fireBroadside, drawCannonArc, updateCannonballs, drawCannonballs, sideOf } from './cannon.js';
import { generateWorld, drawSea, drawIslands, drawTreasures, checkTreasurePickup } from './world.js';
import { createCrewState, drawCrewPanel, drawControlsBar } from './crew.js';
import { SoundBank } from './audio.js';
import {
  createParticles, spawnBurst, spawnText, updateParticles, drawParticles,
  drawWindCompass, drawMinimap, cannonButtons, drawCannonButtons,
  drawTitle, startButtonRect, drawGameOver, rematchButtonRect, drawVictory,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  mode: 'title', // title | play | over | win
  time: 0,
  frozen: false,
  rng: mulberry32((Math.random() * 1e9) | 0),
  world: null,
  player: null,
  enemies: [],
  cannon: createCannonState(),
  particles: createParticles(),
  crew: createCrewState(),
  wind: { dir: -Math.PI / 4, timer: WIND.changeEverySeconds },
  spawnTimer: WORLD.enemySpawnEverySeconds,
  showArc: null, // 'port' | 'starboard' | null — the arc on the water
  camera: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2, w: CANVAS_WIDTH, h: CANVAS_HEIGHT },
  sounds: new SoundBank(),
  input: new Input(canvas),
  shot: null,
};

game.buildWorld = (rng) => generateWorld(rng);

function resetGame() {
  game.rng = mulberry32((Math.random() * 1e9) | 0);
  game.world = generateWorld(game.rng);
  game.player = createPlayerShip(WORLD_SIZE / 2, WORLD_SIZE / 2);
  game.enemies = [];
  game.cannon = createCannonState();
  game.particles = createParticles();
  game.crew = createCrewState();
  game.wind = { dir: range(game.rng, 0, Math.PI * 2), timer: WIND.changeEverySeconds };
  game.spawnTimer = 4;
  game.showArc = null;
  game.mode = 'play';
  game.frozen = false;
  game.time = 0;
}

function startSailing() {
  game.sounds.ensure();
  resetGame();
}

function fireSide(side) {
  const ship = game.player;
  if (game.mode !== 'play' || game.frozen) return;
  if (side === 'port' && ship.reloadPort > 0) return;
  if (side === 'starboard' && ship.reloadStarboard > 0) return;
  if (game.crew.balls < PLAYER.ballsPerBroadside) {
    spawnText(game.particles, ship.x, ship.y - 90, 'OUT OF BALLS!', COLORS.danger);
    return;
  }
  const stats = { ...PLAYER, ballsPerBroadside: PLAYER.ballsPerBroadside };
  const fired = fireBroadside(game.cannon, ship, side, stats, game.crew.balls);
  if (!fired) return;
  game.crew.balls -= PLAYER.ballsPerBroadside;
  if (side === 'port') ship.reloadPort = PLAYER.cannonReloadSeconds;
  else ship.reloadStarboard = PLAYER.cannonReloadSeconds;
  game.sounds.cannon();
}

function onBallHit(ball, ship) {
  spawnBurst(game.particles, ball.x, ball.y, 'hit');
  game.sounds.splash();
  if (ship.kind === 'enemy') {
    ship.hull -= ball.damage;
    game.crew.morale = clamp(game.crew.morale + 1, 0, 100);
    if (ship.hull <= 0 && ship.state !== 'sinking') {
      ship.state = 'sinking';
      ship.sinkT = 0;
      spawnBurst(game.particles, ship.x, ship.y, 'explosion');
      game.crew.sunk += 1;
      game.crew.gold += ENEMY.lootGold;
      game.crew.crew = Math.min(CREW.maxCrew, game.crew.crew + ENEMY.lootCrew);
      game.crew.morale = clamp(game.crew.morale + CREW.moraleSinkBonus, 0, 100);
      game.crew.score += SCORE.perSink;
      spawnText(game.particles, ship.x, ship.y - 80, `+${ENEMY.lootGold} GOLD — SLOOP SUNK!`, COLORS.gold);
      game.sounds.bell();
      if (game.crew.sunk >= WORLD.victorySinks) {
        game.mode = 'win';
      }
    }
  } else {
    ship.hull -= ball.damage;
    game.crew.morale = clamp(game.crew.morale - CREW.moraleHitPenalty, 0, 100);
    spawnText(game.particles, ship.x, ship.y - 90, `-${ball.damage} HULL`, COLORS.danger);
    if (ship.hull <= 0) {
      ship.hull = 0;
      game.mode = 'over';
    }
  }
}

function update(dt) {
  const input = game.input;
  if (game.mode === 'title') {
    const click = input.consumeClick();
    if (input.wasPressed('Enter') || input.wasPressed('Space') || hitRect(click, startButtonRect())) {
      startSailing();
    }
    return;
  }
  if (game.mode === 'over' || game.mode === 'win') {
    const click = input.consumeClick();
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || hitRect(click, rematchButtonRect())) {
      startSailing();
    }
    return;
  }

  // Wind shifts on its own slow clock.
  game.wind.timer -= dt;
  if (game.wind.timer <= 0) {
    game.wind.timer = WIND.changeEverySeconds;
    game.wind.dir += range(game.rng, -WIND.maxShiftRadians, WIND.maxShiftRadians);
  }

  updatePlayerShip(game.player, input, game.wind.dir, game.crew.gold, dt);
  game.crew.secondsAlive += dt;
  game.crew.score = game.crew.gold * SCORE.perGold + game.crew.sunk * SCORE.perSink + Math.floor(game.crew.secondsAlive * SCORE.perSecondAlive);

  // Which arc shows: the side the player last aimed, or the side an
  // enemy sits on — the arc is always drawn on the water while sailing.
  if (input.wasPressed('KeyQ')) game.showArc = 'port';
  if (input.wasPressed('KeyE')) game.showArc = 'starboard';
  if (game.showArc === null) game.showArc = 'starboard';

  // Firing: keyboard or the canvas buttons.
  if (input.wasPressed('Space')) fireSide('port');
  if (input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight') || input.wasPressed('Enter')) fireSide('starboard');
  const click = input.consumeClick();
  if (click) {
    const buttons = cannonButtons();
    if (hitRect(click, buttons.port)) fireSide('port');
    else if (hitRect(click, buttons.starboard)) fireSide('starboard');
  }
  if (input.wasPressed('KeyM')) game.sounds.toggleMute();
  if (input.wasPressed('KeyF')) game.showArc = game.showArc === 'port' ? 'starboard' : 'port';

  // Enemies: spawn on the horizon, sail in, fire back, sink.
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0 && game.enemies.filter((e) => e.state !== 'sinking').length < WORLD.maxEnemies) {
    game.spawnTimer = WORLD.enemySpawnEverySeconds;
    game.enemies.push(createEnemy(game.rng, game.player.x, game.player.y));
  }
  for (const enemy of game.enemies) {
    updateEnemy(enemy, game.player, game.rng, dt, (ship, side) => {
      const stats = { ...ENEMY, ballsPerBroadside: ENEMY.ballsPerBroadside };
      fireBroadside(game.cannon, ship, side, stats, 99);
      game.sounds.cannon();
    });
  }
  game.enemies = game.enemies.filter((e) => !(e.state === 'sinking' && e.sinkT > 2.2));

  const ships = [game.player, ...game.enemies];
  updateCannonballs(game.cannon, ships, dt, onBallHit, () => game.sounds.splash());
  updateParticles(game.particles, dt);
  checkTreasurePickup(game.world, game.player, (treasure) => {
    game.crew.gold += WORLD.treasureGold;
    game.crew.score += WORLD.treasureGold * SCORE.perGold;
    spawnText(game.particles, treasure.x, treasure.y - 40, `TREASURE! +${WORLD.treasureGold} GOLD`, COLORS.gold);
    game.sounds.coin();
  });

  // Camera follows the Blacktide, clamped to the chart's edge.
  game.camera.x = clamp(game.player.x, CANVAS_WIDTH / 2, WORLD_SIZE - CANVAS_WIDTH / 2);
  game.camera.y = clamp(game.player.y, CANVAS_HEIGHT / 2, WORLD_SIZE - CANVAS_HEIGHT / 2);
}

function render() {
  const cam = game.camera;
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Screen space first: the sea, its chart grid and the compass rose.
  drawSea(ctx, cam, game.time, game.world);
  // World space: islands, treasure, ships, balls, particles.
  ctx.save();
  ctx.translate(-(cam.x - CANVAS_WIDTH / 2), -(cam.y - CANVAS_HEIGHT / 2));
  drawIslands(ctx, game.world);
  drawTreasures(ctx, game.world, game.time);
  if (game.mode === 'play' && game.showArc) {
    drawCannonArc(ctx, game.player, game.showArc, PLAYER);
  }
  for (const enemy of game.enemies) drawEnemy(ctx, enemy, game.time);
  drawShip(ctx, game.player, {
    hullColor: COLORS.hullDark,
    trimColor: COLORS.hullTrim,
    sailColor: game.player.sailLevel === 0 ? COLORS.sailBone : COLORS.sailBlack,
    flagColor: '#14161a',
  }, game.time);
  drawCannonballs(ctx, game.cannon);
  drawParticles(ctx, game.particles);
  ctx.restore();

  // Screen space: panels, compass, minimap, buttons.
  drawCrewPanel(ctx, game.crew, game.player.hull, PLAYER.maxHull, game.player.sailLevel, game.player.speed);
  drawWindCompass(ctx, game.wind.dir, game.player.heading);
  drawMinimap(ctx, game.world, game.player, game.enemies);
  if (game.mode === 'play') {
    drawCannonButtons(ctx, game.player.reloadPort, game.player.reloadStarboard, game.crew.balls);
    drawControlsBar(ctx);
  }
  if (game.mode === 'title') drawTitle(ctx, game.time);
  if (game.mode === 'over') drawGameOver(ctx, game.crew, game.time);
  if (game.mode === 'win') drawVictory(ctx, game.crew);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    game.time += dt;
    update(dt);
  }
  render();
  game.input.endFrame();
  requestAnimationFrame(frame);
}

// Boot: a fresh world, the title screen, and — when the URL asks for
// one — a frozen, deterministic screenshot pose.
resetGame();
game.mode = 'title';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shot = shot;
  applyShot(game, shot);
}
requestAnimationFrame(frame);

// Test and debug handle: the playtester drives the game through this
// (state reads, scripted keys, staged poses). It changes nothing in play.
window.__blacktide = {
  game,
  start: startSailing,
  fire: fireSide,
  reset: resetGame,
  applyShot: (name) => applyShot(game, name),
};
