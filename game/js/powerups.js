// Power-ups and light motes. Enemies drop glowing motes (the harvest:
// score and combo fuel) and sometimes a power-up capsule. Motes drift
// toward the player when close, faster with the magnet — collecting one
// near a living enemy is a BRAVE harvest worth more.
import { ARENA, POWERUPS } from './config.js';
import { clamp, distance, rand, tau } from './utils.js';

export class Powerups {
  constructor(rng) {
    this.rng = rng;
    this.items = [];
    this.motes = [];
  }

  // Roll a drop when an enemy dies: 14% a capsule, otherwise motes.
  rollDrop(x, y, isBoss) {
    const moteCount = isBoss ? 10 : 3;
    for (let i = 0; i < moteCount; i++) {
      const a = this.rng() * tau;
      this.motes.push({
        x, y,
        vx: Math.cos(a) * rand(this.rng, 30, 90),
        vy: Math.sin(a) * rand(this.rng, 30, 90),
        value: 10,
        life: 7,
        pulse: this.rng() * tau,
      });
    }
    if (this.rng() < (isBoss ? 1 : 0.14)) {
      const kinds = ['spread', 'rapid', 'shield', 'magnet', 'bomb', 'life'];
      const weights = [0.24, 0.24, 0.18, 0.16, 0.12, 0.06];
      let roll = this.rng();
      let kind = 'spread';
      for (let i = 0; i < kinds.length; i++) {
        roll -= weights[i];
        if (roll <= 0) { kind = kinds[i]; break; }
      }
      this.items.push({
        kind,
        x, y,
        vx: rand(this.rng, -20, 20),
        vy: rand(this.rng, -20, 20),
        life: 9,
        pulse: this.rng() * tau,
      });
    }
  }

  update(dt, player) {
    for (const m of this.motes) {
      m.pulse += dt * 5;
      const d = distance(m.x, m.y, player.x, player.y);
      if (d < player.magnetRadius) {
        const a = Math.atan2(player.y - m.y, player.x - m.x);
        const pull = 900 * (1 - d / (player.magnetRadius + 1)) + 120;
        m.vx += Math.cos(a) * pull * dt;
        m.vy += Math.sin(a) * pull * dt;
      } else {
        m.vx *= 0.94;
        m.vy *= 0.94;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.x = clamp(m.x, 12, ARENA.width - 12);
      m.y = clamp(m.y, 12, ARENA.height - 12);
      m.life -= dt;
    }
    this.motes = this.motes.filter((m) => m.life > 0);
    for (const p of this.items) {
      p.pulse += dt * 4;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.x = clamp(p.x, 24, ARENA.width - 24);
      p.y = clamp(p.y, 24, ARENA.height - 24);
      p.life -= dt;
    }
    this.items = this.items.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const m of this.motes) {
      const alpha = m.life < 1.5 ? 0.4 + 0.6 * Math.abs(Math.sin(m.pulse * 3)) : 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4 + Math.sin(m.pulse) * 1.2, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.8, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.items) {
      const def = POWERUPS[p.kind];
      const blink = p.life < 2 ? (Math.floor(p.life * 6) % 2 === 0 ? 0.35 : 1) : 1;
      ctx.globalAlpha = blink;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26);
      glow.addColorStop(0, def.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#12082b';
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, tau);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === 'life' ? '♥' : p.kind === 'bomb' ? '✸' : def.label[0], p.x, p.y + 1);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.globalAlpha = 1;
  }
}
