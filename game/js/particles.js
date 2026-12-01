// Particles, floating score text, screen shake and the animated
// starfield backdrop. Pure visual juice: nothing here changes the score
// or the rules, only how the game feels.
import { ARENA, PALETTE } from './config.js';
import { clamp, rand, tau } from './utils.js';

export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
    this.texts = [];
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: rng() * ARENA.width,
        y: rng() * ARENA.height,
        size: rand(rng, 0.6, 2.2),
        speed: rand(rng, 4, 22),
        twinkle: rand(rng, 0, tau),
      });
    }
  }

  burst(x, y, color, count, speed = 180, life = 0.6) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * tau;
      const v = rand(this.rng, speed * 0.3, speed);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: rand(this.rng, life * 0.5, life),
        maxLife: life,
        size: rand(this.rng, 2, 5),
        color,
        drag: 0.92,
      });
    }
  }

  ring(x, y, color, count = 26) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * tau;
      this.list.push({
        x, y,
        vx: Math.cos(a) * 260,
        vy: Math.sin(a) * 260,
        life: 0.45, maxLife: 0.45,
        size: 3, color, drag: 0.9,
      });
    }
  }

  trail(x, y, color) {
    this.list.push({
      x: x + rand(this.rng, -4, 4), y: y + rand(this.rng, -4, 4),
      vx: rand(this.rng, -14, 14), vy: rand(this.rng, -14, 14),
      life: 0.35, maxLife: 0.35, size: rand(this.rng, 2, 4), color, drag: 0.95,
    });
  }

  popup(x, y, text, color = '#ffffff', size = 16) {
    this.texts.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
  }

  addShake(mag) {
    this.shakeMag = Math.min(18, this.shakeMag + mag);
  }

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.y -= 42 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    // Screen shake decays fast and never lingers.
    this.shakeMag *= Math.pow(0.001, dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;
    this.shakeX = (this.rng() * 2 - 1) * this.shakeMag;
    this.shakeY = (this.rng() * 2 - 1) * this.shakeMag;
    for (const s of this.stars) {
      s.y += s.speed * dt;
      s.twinkle += dt * 2;
      if (s.y > ARENA.height + 2) {
        s.y = -2;
        s.x = this.rng() * ARENA.width;
      }
    }
  }

  drawBackground(ctx, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
    grad.addColorStop(0, PALETTE.backgroundTop);
    grad.addColorStop(1, PALETTE.backgroundBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);

    // Two slow nebula glows drifting across the arena.
    for (const [cx, cy, r, color] of [
      [220 + Math.sin(time * 0.11) * 40, 180, 260, 'rgba(88, 40, 160, 0.20)'],
      [740 + Math.cos(time * 0.09) * 50, 460, 300, 'rgba(20, 90, 140, 0.16)'],
    ]) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    for (const s of this.stars) {
      const alpha = 0.35 + 0.4 * Math.abs(Math.sin(s.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cdd6ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Arena edge: a soft violet frame so the playfield reads at a glance.
    ctx.strokeStyle = PALETTE.arenaEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, ARENA.width - 12, ARENA.height - 12);
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = `bold ${t.size}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
