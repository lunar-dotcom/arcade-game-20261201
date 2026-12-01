// Projectiles: the player's light bolts and the enemies' shadow orbs.
// Both are plain lists with update/draw; collision is resolved by the
// game loop in main.js, which owns the world state.
import { ARENA } from './config.js';
import { tau } from './utils.js';

export class Projectiles {
  constructor() {
    this.playerBullets = [];
    this.enemyOrbs = [];
  }

  firePlayerBullet(x, y, angle, speed, radius = 5) {
    this.playerBullets.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      life: 1.4,
    });
  }

  fireEnemyOrb(x, y, angle, speed) {
    this.enemyOrbs.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 7,
      life: 6,
      pulse: Math.random() * tau,
    });
  }

  update(dt) {
    for (const b of this.playerBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.playerBullets = this.playerBullets.filter(
      (b) => b.life > 0 && b.x > -20 && b.x < ARENA.width + 20 && b.y > -20 && b.y < ARENA.height + 20,
    );
    for (const o of this.enemyOrbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      o.pulse += dt * 6;
    }
    this.enemyOrbs = this.enemyOrbs.filter(
      (o) => o.life > 0 && o.x > -30 && o.x < ARENA.width + 30 && o.y > -30 && o.y < ARENA.height + 30,
    );
  }

  clearEnemyOrbs() {
    this.enemyOrbs.length = 0;
  }

  draw(ctx) {
    for (const b of this.playerBullets) {
      ctx.fillStyle = 'rgba(255, 214, 90, 0.35)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 5, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, tau);
      ctx.fill();
    }
    for (const o of this.enemyOrbs) {
      const r = o.radius + Math.sin(o.pulse) * 1.5;
      ctx.fillStyle = 'rgba(255, 46, 99, 0.3)';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r + 6, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#ff2e63';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#ffd6de';
      ctx.beginPath();
      ctx.arc(o.x, o.y, 2.5, 0, tau);
      ctx.fill();
    }
  }
}
