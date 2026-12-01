// Every creature in the arena. Each type has one readable behaviour:
// Gnasher chases, Darter telegraphs then lunges, Weaver sine-weaves and
// spits slow orbs, Splitter breaks into Shards, Orbiter circles at range,
// and the Gloom Herald (boss, every 5th wave) fires radial bursts and
// summons Gnashers. Shapes are drawn from code, all original.
import { ENEMIES } from './config.js';
import { angleTo, clamp, distance, rand, tau } from './utils.js';

let nextId = 1;

export class Enemy {
  constructor(type, x, y, rng, wave) {
    const def = ENEMIES[type];
    this.id = nextId++;
    this.type = type;
    this.def = def;
    this.x = x;
    this.y = y;
    this.rng = rng;
    this.hp = def.hp + Math.floor(wave / 4);
    this.maxHp = this.hp;
    this.radius = def.radius;
    this.score = def.score;
    this.color = def.color;
    this.speed = def.speed * (1 + wave * 0.02);
    this.vx = 0;
    this.vy = 0;
    this.angle = rng() * tau;
    this.spawnT = 0;
    this.state = 'chase';
    this.stateT = 0;
    this.orbitDir = rng() > 0.5 ? 1 : -1;
    this.orbitDist = rand(rng, 150, 210);
    this.weavePhase = rng() * tau;
    this.fireTimer = rand(rng, 1.2, 2.4);
    this.flash = 0;
    this.bossPhase = 0;
    this.summonTimer = 6;
  }

  get isBoss() {
    return this.type === 'herald';
  }

  takeHit(damage) {
    this.hp -= damage;
    this.flash = 0.12;
    return this.hp <= 0;
  }

  update(dt, player, spawnEnemyBullet) {
    this.spawnT += dt;
    this.stateT += dt;
    this.flash = Math.max(0, this.flash - dt);
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const toward = Math.atan2(dy, dx);

    switch (this.type) {
      case 'gnasher':
      case 'shard': {
        // Straight chase with a little wobble so packs never move as one.
        const wobble = Math.sin(this.stateT * 3 + this.id) * 0.35;
        const a = toward + wobble;
        this.vx = Math.cos(a) * this.speed;
        this.vy = Math.sin(a) * this.speed;
        break;
      }
      case 'darter': {
        // Telegraph (slow, flash) then a fast lunge past the player.
        if (this.state === 'chase') {
          this.vx = Math.cos(toward) * this.speed * 0.7;
          this.vy = Math.sin(toward) * this.speed * 0.7;
          if (dist < 190 && this.stateT > 0.8) {
            this.state = 'telegraph';
            this.stateT = 0;
          }
        } else if (this.state === 'telegraph') {
          this.vx *= 0.9;
          this.vy *= 0.9;
          if (this.stateT > 0.55) {
            this.state = 'lunge';
            this.stateT = 0;
            this.vx = Math.cos(toward) * this.speed * 4.4;
            this.vy = Math.sin(toward) * this.speed * 4.4;
          }
        } else {
          this.vx *= 0.94;
          this.vy *= 0.94;
          if (this.stateT > 0.9) {
            this.state = 'chase';
            this.stateT = 0;
          }
        }
        break;
      }
      case 'weaver': {
        // Sine-weave approach, spitting a slow orb every couple of seconds.
        this.weavePhase += dt * 3.2;
        const a = toward + Math.sin(this.weavePhase) * 0.55;
        this.vx = Math.cos(a) * this.speed;
        this.vy = Math.sin(a) * this.speed;
        this.fireTimer -= dt;
        if (this.fireTimer <= 0 && dist < 520) {
          spawnEnemyBullet(this.x, this.y, toward, 130);
          this.fireTimer = rand(this.rng, 2.0, 3.0);
        }
        break;
      }
      case 'splitter': {
        this.vx = Math.cos(toward) * this.speed;
        this.vy = Math.sin(toward) * this.speed;
        break;
      }
      case 'orbiter': {
        // Circle the player at range, drifting in when the circle is wide.
        const target = this.orbitDist;
        const radial = dist > target + 20 ? 1 : dist < target - 20 ? -1 : 0;
        const tangent = this.orbitDir;
        const ax = Math.cos(toward) * radial + Math.cos(toward + Math.PI / 2) * tangent;
        const ay = Math.sin(toward) * radial + Math.sin(toward + Math.PI / 2) * tangent;
        const al = Math.hypot(ax, ay) || 1;
        this.vx = (ax / al) * this.speed;
        this.vy = (ay / al) * this.speed;
        break;
      }
      case 'herald': {
        // Boss: slow drift toward mid-range, radial bursts, summons.
        const want = 240;
        const radial = dist > want + 40 ? 1 : dist < want - 40 ? -1 : 0;
        this.vx = Math.cos(toward) * this.speed * radial;
        this.vy = Math.sin(toward) * this.speed * radial;
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          const burst = 10 + this.bossPhase * 2;
          for (let i = 0; i < burst; i++) {
            spawnEnemyBullet(this.x, this.y, (i / burst) * tau + this.stateT, 120 + this.bossPhase * 14);
          }
          this.fireTimer = this.bossPhase === 0 ? 2.6 : 1.9;
        }
        this.summonTimer -= dt;
        if (this.summonTimer <= 0) {
          this.summonTimer = 7;
          return 'summon';
        }
        // Phase 2 below half health: faster bursts, darker core.
        this.bossPhase = this.hp <= this.maxHp / 2 ? 1 : 0;
        break;
      }
      default:
        break;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = clamp(this.x, 16, 944);
    this.y = clamp(this.y, 16, 624);
    return null;
  }

  draw(ctx, time) {
    // Spawn-in scale so creatures pop into the arena instead of blinking.
    const pop = Math.min(1, this.spawnT / 0.25);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(pop, pop);
    const flash = this.flash > 0;
    const body = flash ? '#ffffff' : this.color;

    if (this.type === 'gnasher' || this.type === 'splitter' || this.type === 'shard') {
      // Spiky blob: a circle ringed with thorns.
      const spikes = this.type === 'splitter' ? 8 : this.type === 'shard' ? 3 : 6;
      ctx.fillStyle = body;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * tau;
        const r = i % 2 === 0 ? this.radius + 6 : this.radius - 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.45, 0, tau);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#ffd6ff';
      ctx.beginPath();
      ctx.arc(-this.radius * 0.15, -this.radius * 0.1, 2.5, 0, tau);
      ctx.arc(this.radius * 0.2, -this.radius * 0.1, 2.5, 0, tau);
      ctx.fill();
    } else if (this.type === 'darter') {
      // Needle: a long triangle, bright while telegraphing a lunge.
      const aim = Math.atan2(this.vy, this.vx);
      ctx.rotate(aim);
      if (this.state === 'telegraph') {
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(this.radius + 12, 0);
      ctx.lineTo(-this.radius, -this.radius * 0.7);
      ctx.lineTo(-this.radius * 0.4, 0);
      ctx.lineTo(-this.radius, this.radius * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (this.type === 'weaver') {
      // Diamond with a waving tail.
      ctx.rotate(Math.sin(this.weavePhase) * 0.4);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(this.radius, 0);
      ctx.lineTo(0, this.radius * 0.75);
      ctx.lineTo(-this.radius, 0);
      ctx.lineTo(0, -this.radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-this.radius, 0);
      ctx.quadraticCurveTo(-this.radius - 14, Math.sin(time * 8) * 8, -this.radius - 24, 0);
      ctx.stroke();
      ctx.fillStyle = '#062a2a';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, tau);
      ctx.fill();
    } else if (this.type === 'orbiter') {
      // Ring with a pulsing core.
      ctx.strokeStyle = body;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, tau);
      ctx.stroke();
      ctx.fillStyle = flash ? '#ffffff' : '#ffd6f2';
      ctx.beginPath();
      ctx.arc(0, 0, 4 + Math.sin(time * 6) * 1.5, 0, tau);
      ctx.fill();
    } else if (this.type === 'herald') {
      // The Gloom Herald: a crowned dark sun with a burning eye.
      const pulse = 1 + Math.sin(time * 3) * 0.05;
      ctx.scale(pulse, pulse);
      const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius + 26);
      aura.addColorStop(0, 'rgba(255, 46, 99, 0.4)');
      aura.addColorStop(1, 'rgba(255, 46, 99, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 26, 0, tau);
      ctx.fill();
      ctx.fillStyle = this.bossPhase === 1 ? '#7a0e2e' : '#3d0a1e';
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        const r = i % 2 === 0 ? this.radius + 14 : this.radius - 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.55, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(0, 0, 10 + Math.sin(time * 5) * 2, 0, tau);
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, tau);
      ctx.fill();
    }
    ctx.restore();

    // Boss health bar, drawn under the boss so it is always readable.
    if (this.isBoss) {
      const w = 120;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(this.x - w / 2, this.y + this.radius + 12, w, 8);
      ctx.fillStyle = '#ff2e63';
      ctx.fillRect(this.x - w / 2, this.y + this.radius + 12, w * (this.hp / this.maxHp), 8);
    }
  }
}

// Pick a spawn point just outside the arena edge, away from the player.
export function spawnPoint(rng, player) {
  for (let tries = 0; tries < 12; tries++) {
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = rand(rng, 40, 920); y = 24; }
    else if (edge === 1) { x = rand(rng, 40, 920); y = 616; }
    else if (edge === 2) { x = 24; y = rand(rng, 40, 600); }
    else { x = 936; y = rand(rng, 40, 600); }
    if (distance(x, y, player.x, player.y) > 220) return { x, y };
  }
  return { x: 480, y: 30 };
}
