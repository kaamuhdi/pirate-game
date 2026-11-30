// Deterministic screenshot states for Blacktide.
// `?shot=sail` (and friends) freezes the game in a staged pose built
// from a fixed seed, so the same URL renders the same frame every load.
// The staged states are real gameplay states — a ship under sail, an
// enemy on the horizon, a cannon arc on the water — not a mock-up.

import { PLAYER, ENEMY, WORLD } from './config.js';
import { mulberry32, range } from './random.js';
import { createEnemy } from './enemy.js';

export const SHOT_SEED = 20261130;

export function applyShot(game, shot) {
  const rng = mulberry32(SHOT_SEED);
  game.rng = rng;
  game.world = game.buildWorld(rng);
  game.player.x = 1800;
  game.player.y = 1800;
  game.player.heading = -Math.PI / 2;
  game.player.sailLevel = 3;
  game.player.speed = 132;
  game.player.hull = PLAYER.maxHull;
  game.enemies = [];
  game.cannon.balls = [];
  game.cannon.splashes = [];
  game.cannon.smoke = [];
  game.particles.bursts = [];
  game.particles.texts = [];
  game.frozen = true; // the shot pose never advances
  game.time = 12; // fixed swell phase, so waves match every load
  game.wind.dir = -Math.PI / 4; // wind from the north-east
  game.wind.timer = 10;

  if (shot === 'start') {
    game.mode = 'title';
    game.player.x = 1800;
    game.player.y = 2000;
    game.player.heading = -Math.PI / 3;
    game.player.speed = 0;
    return;
  }

  if (shot === 'sail') {
    game.mode = 'play';
    // An enemy sail on the horizon, upper right of the frame.
    const enemy = createEnemy(rng, game.player.x, game.player.y);
    enemy.x = game.player.x + 360;
    enemy.y = game.player.y - 160;
    enemy.heading = Math.PI * 0.72;
    enemy.speed = 70;
    game.enemies = [enemy];
    // A second, farther sail on the horizon line, lower left of the frame.
    const far = createEnemy(rng, game.player.x, game.player.y);
    far.x = game.player.x - 380;
    far.y = game.player.y + 220;
    far.heading = Math.PI * 0.3;
    far.speed = 60;
    game.enemies.push(far);
    game.showArc = 'starboard';
    game.crew.gold = 340;
    game.crew.sunk = 1;
    game.crew.score = 440;
    return;
  }

  if (shot === 'cannon') {
    game.mode = 'play';
    const enemy = createEnemy(rng, game.player.x, game.player.y);
    enemy.x = game.player.x + 300;
    enemy.y = game.player.y - 180;
    enemy.heading = Math.PI * 0.6;
    enemy.speed = 60;
    enemy.hull = 26;
    game.enemies = [enemy];
    game.showArc = 'starboard';
    // Balls already in the air, mid-flight toward the enemy.
    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 0.09;
      const angle = game.player.heading + Math.PI / 2 + spread;
      game.cannon.balls.push({
        x: game.player.x + Math.cos(angle) * 260,
        y: game.player.y + Math.sin(angle) * 260,
        vx: Math.cos(angle) * PLAYER.ballSpeed,
        vy: Math.sin(angle) * PLAYER.ballSpeed,
        life: 0.7,
        damage: PLAYER.cannonDamage,
        from: 'player',
      });
    }
    // Splashes where earlier balls fell short, smoke on the gunwale.
    game.cannon.splashes.push({ x: game.player.x + 190, y: game.player.y - 260, age: 0.2, maxAge: 0.7 });
    game.cannon.splashes.push({ x: game.player.x + 260, y: game.player.y - 300, age: 0.35, maxAge: 0.7 });
    game.cannon.smoke.push({ x: game.player.x + 40, y: game.player.y - 10, age: 0.3, maxAge: 0.9, size: 14 });
    game.crew.balls = 21;
    game.crew.gold = 215;
    game.crew.sunk = 1;
    game.crew.score = 315;
    game.player.reloadStarboard = 0.8;
    return;
  }

  if (shot === 'win') {
    game.mode = 'win';
    game.crew.gold = 860;
    game.crew.sunk = 3;
    game.crew.score = 1160;
    game.crew.crew = 18;
    game.crew.morale = 94;
    const enemy = createEnemy(rng, game.player.x, game.player.y);
    enemy.x = game.player.x - 520;
    enemy.y = game.player.y + 80;
    enemy.state = 'sinking';
    enemy.sinkT = 0.9;
    game.enemies = [enemy];
    game.showArc = null;
    return;
  }

  // Unknown shot: fall back to the sailing pose.
  game.mode = 'play';
  game.showArc = 'starboard';
}

export { range };
