// The player: a lantern-wisp that drifts through the arena. Movement is
// acceleration with drag so it answers in the same frame but still glides;
// the lantern aims at the mouse and fires light bolts. Power-up timers,
// shield, bombs and invulnerability all live here.
import { ARENA, PALETTE, PLAYER } from './config.js';
import { clamp, tau } from './utils.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = ARENA.width / 2;
    this.y = ARENA.height / 2 + 80;
    this.vx = 0;
    this.vy = 0;
    this.aim = -Math.PI / 2;
    this.radius = PLAYER.radius;
    this.lives = PLAYER.startLives;
    this.bombs = PLAYER.startBombs;
    this.fireTimer = 0;
    this.invuln = 0;
    this.shield = false;
    this.spreadTimer = 0;
    this.rapidTimer = 0;
    this.magnetTimer = 0;
    this.alive = true;
    this.flame = 0;
  }

  get magnetRadius() {
    return this.magnetTimer > 0 ? PLAYER.magnetRadius * 2.4 : PLAYER.magnetRadius;
  }

  get fireInterval() {
    return this.rapidTimer > 0 ? PLAYER.fireCooldown * 0.55 : PLAYER.fireCooldown;
  }

  get hasSpread() {
    return this.spreadTimer > 0;
  }

  update(dt, input) {
    const mx = input.moveX();
    const my = input.moveY();
    const len = Math.hypot(mx, my) || 1;
    this.vx += (mx / len) * PLAYER.accel * dt * (mx !== 0 || my !== 0 ? 1 : 0);
    this.vy += (my / len) * PLAYER.accel * dt * (mx !== 0 || my !== 0 ? 1 : 0);
    this.vx *= Math.pow(PLAYER.drag, dt * 60);
    this.vy *= Math.pow(PLAYER.drag, dt * 60);
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > PLAYER.maxSpeed) {
      this.vx = (this.vx / speed) * PLAYER.maxSpeed;
      this.vy = (this.vy / speed) * PLAYER.maxSpeed;
    }
    this.x = clamp(this.x + this.vx * dt, 20, ARENA.width - 20);
    this.y = clamp(this.y + this.vy * dt, 20, ARENA.height - 20);
    this.aim = Math.atan2(input.mouseY - this.y, input.mouseX - this.x);
    this.fireTimer -= dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.spreadTimer = Math.max(0, this.spreadTimer - dt);
    this.rapidTimer = Math.max(0, this.rapidTimer - dt);
    this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    this.flame += dt * 10;
  }

  // Returns true when a bolt should be fired this frame.
  wantsToFire(input) {
    return input.firing() && this.fireTimer <= 0;
  }

  onFired() {
    this.fireTimer = this.fireInterval;
  }

  grantInvuln(seconds) {
    this.invuln = Math.max(this.invuln, seconds);
  }

  applyPowerup(kind, seconds) {
    if (kind === 'spread') this.spreadTimer = seconds;
    if (kind === 'rapid') this.rapidTimer = seconds;
    if (kind === 'magnet') this.magnetTimer = seconds;
    if (kind === 'shield') this.shield = true;
    if (kind === 'bomb') this.bombs = Math.min(5, this.bombs + 1);
    if (kind === 'life') this.lives = Math.min(5, this.lives + 1);
  }

  draw(ctx) {
    // Blinking while invulnerable so the player always knows they are safe.
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return;
    const flicker = 0.85 + Math.sin(this.flame) * 0.15;

    // Glow halo.
    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 44);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 44, 0, tau);
    ctx.fill();

    // Lantern body: a warm flame inside a glass ring, nose pointing at aim.
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aim);
    ctx.fillStyle = '#2a1a4d';
    ctx.strokeStyle = PALETTE.playerCore;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, tau);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.playerGlow;
    ctx.beginPath();
    ctx.moveTo(this.radius + 8, 0);
    ctx.lineTo(2, -7);
    ctx.lineTo(2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // The flame core.
    ctx.fillStyle = `rgba(255, 233, 168, ${flicker})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 6 + Math.sin(this.flame * 1.7) * 1.2, 0, tau);
    ctx.fill();

    // Shield ring when a shield is banked.
    if (this.shield) {
      ctx.strokeStyle = 'rgba(138, 255, 193, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 9, 0, tau);
      ctx.stroke();
    }
  }
}
