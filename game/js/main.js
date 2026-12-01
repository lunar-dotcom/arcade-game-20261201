// LUMEN DRIFT — game loop, state machine and collision rules. This file
// owns the world: the player, the enemies, the bullets, the motes, the
// score, the combo, the focus/overdrive meter and the wave flow. Every
// rule lives here so the other files stay one job each.
//
// States: title -> playing <-> paused -> gameover -> (R/Enter) playing.
// Screenshot mode: ?shot=title|play|boss|end&seed=N stages a fixed,
// lively scene with an autopilot lantern so the screenshots show the
// game at its best.
import { ARENA, PLAYER, SCORING } from './config.js';
import { circlesHit, clamp, distance, makeRng, tau } from './utils.js';
import { Input } from './input.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Projectiles } from './projectiles.js';
import { Powerups } from './powerups.js';
import { WaveDirector } from './waves.js';
import { Hud } from './hud.js';
import { initAudio, resumeAudio, sfx, startMusic, stopMusic, toggleMute } from './audio.js';

const BEST_KEY = 'lumen-drift-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    const params = new URLSearchParams(window.location.search);
    this.shot = params.get('shot') || null;
    this.seed = Number(params.get('seed') || 7);
    this.rng = makeRng(this.seed);
    this.particles = new Particles(this.rng);
    this.player = new Player();
    this.projectiles = new Projectiles();
    this.powerups = new Powerups(this.rng);
    this.director = new WaveDirector(this.rng);
    this.hud = new Hud();
    this.enemies = [];
    this.state = 'title';
    this.score = 0;
    this.best = this.loadBest();
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.focus = 0;
    this.overdrive = 0;
    this.deathReason = '';
    this.banner = null;
    this.bannerT = 0;
    this.time = 0;
    this.slowmo = 0;
    this.autopilot = false;
    this.autoAngle = 0;
    this.lastTime = performance.now();
    this.bossRef = null;

    window.addEventListener('keydown', () => {
      initAudio();
      resumeAudio();
    }, { once: true });
    canvas.addEventListener('mousedown', () => {
      initAudio();
      resumeAudio();
    }, { once: true });

    if (this.shot) this.setupShot(this.shot);
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Best score is a nicety; the game plays on without it.
      }
    }
  }

  // ---- state flow ----

  startGame() {
    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.focus = 0;
    this.overdrive = 0;
    this.enemies = [];
    this.projectiles = new Projectiles();
    this.powerups = new Powerups(this.rng);
    this.player.reset();
    this.director = new WaveDirector(this.rng);
    this.director.startRun();
    this.banner = { text: 'WAVE 01', subtext: 'Harvest the light' };
    this.bannerT = 0;
    this.state = 'playing';
    startMusic();
    sfx.waveClear();
  }

  showBanner(text, subtext) {
    this.banner = { text, subtext };
    this.bannerT = 0;
  }

  gameOver(reason) {
    this.deathReason = reason;
    this.state = 'gameover';
    this.saveBest();
    stopMusic();
    sfx.gameOver();
    this.particles.addShake(10);
  }

  restart() {
    this.startGame();
  }

  // ---- screenshot staging ----

  setupShot(shot) {
    this.autopilot = shot === 'play' || shot === 'boss';
    if (shot === 'title') {
      // A clean title card: no leftover best score from an earlier run.
      this.best = 0;
      this.state = 'title';
      return;
    }
    this.startGame();
    this.player.grantInvuln(999);
    if (shot === 'play') {
      this.score = 12450;
      this.best = 12450;
      this.director.wave = 3;
      this.multiplier = 4;
      this.combo = 17;
      this.comboTimer = 2.4;
      this.focus = 68;
      this.stageEnemies([
        ['gnasher', 220, 150], ['gnasher', 700, 180],
        ['darter', 300, 420], ['darter', 760, 380],
        ['weaver', 480, 130], ['splitter', 620, 300],
        ['orbiter', 180, 320],
      ]);
      this.powerups.rollDrop(480, 300, false);
      this.powerups.motes.push(
        { x: 400, y: 380, vx: 0, vy: 0, value: 10, life: 7, pulse: 0 },
        { x: 540, y: 420, vx: 0, vy: 0, value: 10, life: 7, pulse: 1 },
        { x: 460, y: 300, vx: 0, vy: 0, value: 10, life: 7, pulse: 2 },
      );
      this.player.x = 480;
      this.player.y = 380;
    } else if (shot === 'boss') {
      this.score = 48200;
      this.best = 48200;
      this.director.wave = 5;
      this.multiplier = 6;
      this.combo = 24;
      this.focus = 90;
      const boss = new Enemy('herald', 480, 190, this.rng, 5);
      this.enemies.push(boss);
      this.bossRef = boss;
      this.stageEnemies([
        ['gnasher', 200, 420], ['gnasher', 760, 430],
        ['weaver', 330, 480], ['darter', 640, 470],
      ]);
      this.showBanner('THE GLOOM HERALD', 'Break its crown — dodge the rings');
      sfx.bossRoar();
      this.player.x = 480;
      this.player.y = 480;
    } else if (shot === 'end') {
      this.score = 52840;
      this.best = 52840;
      this.kills = 143;
      this.director.wave = 7;
      this.gameOver('Slashed by a Darter — it lunged from the dark');
      this.particles.burst(480, 320, '#ffb347', 40, 220);
    }
  }

  stageEnemies(specs) {
    for (const [type, x, y] of specs) {
      const e = new Enemy(type, x, y, this.rng, this.director.wave);
      e.spawnT = 1;
      this.enemies.push(e);
    }
  }

  // ---- scoring ----

  award(base, x, y, label) {
    const pts = base * this.multiplier * (this.overdrive > 0 ? 2 : 1);
    this.score += pts;
    if (label) this.particles.popup(x, y, `+${pts} ${label}`, '#ffe9a8', 15);
    return pts;
  }

  registerKill() {
    this.kills++;
    this.combo++;
    this.comboTimer = SCORING.comboWindow;
    this.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(this.combo / 5));
  }

  registerGraze(x, y) {
    this.focus = clamp(this.focus + 12, 0, 100);
    const pts = this.award(SCORING.graze, x, y, 'GRAZE');
    sfx.graze();
    if (this.focus >= 100 && this.overdrive <= 0) {
      this.overdrive = SCORING.overdriveSeconds;
      this.focus = 0;
      this.particles.popup(this.player.x, this.player.y - 30, 'OVERDRIVE!  x2 SCORE', '#7ef0ff', 20);
      sfx.waveClear();
    }
    return pts;
  }

  // ---- combat ----

  firePlayerBolts() {
    const p = this.player;
    const speed = PLAYER.bulletSpeed * (this.overdrive > 0 ? 1.15 : 1);
    const angles = p.hasSpread
      ? [p.aim - 0.22, p.aim, p.aim + 0.22]
      : [p.aim];
    for (const a of angles) {
      this.projectiles.firePlayerBullet(
        p.x + Math.cos(a) * (p.radius + 6),
        p.y + Math.sin(a) * (p.radius + 6),
        a, speed,
      );
    }
    p.onFired();
    sfx.shoot();
  }

  detonateBomb() {
    const p = this.player;
    if (p.bombs <= 0 || this.state !== 'playing') return;
    p.bombs--;
    this.projectiles.clearEnemyOrbs();
    this.particles.ring(p.x, p.y, '#ffd23f', 40);
    this.particles.addShake(14);
    sfx.bomb();
    for (const e of [...this.enemies]) {
      if (e.takeHit(e.isBoss ? 12 : 99)) this.killEnemy(e, true);
    }
    this.particles.popup(p.x, p.y - 34, 'BOMB!', '#ffd23f', 22);
  }

  killEnemy(enemy, byBomb = false) {
    const idx = this.enemies.indexOf(enemy);
    if (idx >= 0) this.enemies.splice(idx, 1);
    this.registerKill();
    this.award(enemy.score, enemy.x, enemy.y - 10);
    this.particles.burst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 60 : 16, enemy.isBoss ? 320 : 200);
    this.particles.ring(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 40 : 10);
    this.particles.addShake(enemy.isBoss ? 16 : 3);
    sfx.enemyDie();
    this.powerups.rollDrop(enemy.x, enemy.y, enemy.isBoss);
    if (enemy.type === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const shard = new Enemy('shard', enemy.x, enemy.y, this.rng, this.director.wave);
        shard.spawnT = 1;
        const a = (i / 3) * tau;
        shard.x += Math.cos(a) * 24;
        shard.y += Math.sin(a) * 24;
        this.enemies.push(shard);
      }
    }
    if (enemy.isBoss) {
      this.bossRef = null;
      this.award(SCORING.bossKill, enemy.x, enemy.y - 30, 'HERALD DOWN');
      this.particles.popup(enemy.x, enemy.y - 60, 'HERALD DOWN!', '#ff8fa8', 24);
      sfx.bossRoar();
    }
    if (byBomb) return;
  }

  hurtPlayer(reason) {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'playing') return;
    if (p.shield) {
      p.shield = false;
      p.grantInvuln(1.2);
      this.projectiles.clearEnemyOrbs();
      this.particles.popup(p.x, p.y - 30, 'SHIELD SAVED YOU', '#8affc1', 18);
      this.particles.ring(p.x, p.y, '#8affc1', 24);
      sfx.powerup();
      return;
    }
    p.lives--;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.focus = Math.max(0, this.focus - 30);
    this.particles.burst(p.x, p.y, '#ffb347', 40, 280);
    this.particles.addShake(12);
    this.slowmo = 0.55;
    sfx.playerHit();
    if (p.lives <= 0) {
      p.alive = false;
      this.gameOver(reason);
    } else {
      p.x = ARENA.width / 2;
      p.y = ARENA.height / 2 + 80;
      p.vx = 0;
      p.vy = 0;
      p.grantInvuln(PLAYER.invulnSeconds);
      this.projectiles.clearEnemyOrbs();
      this.particles.popup(p.x, p.y - 40, `LANTERN LOST — ${p.lives} LEFT`, '#ff8fa8', 18);
    }
  }

  // ---- update ----

  update(dt) {
    this.time += dt;
    if (this.slowmo > 0) {
      this.slowmo -= dt;
      dt *= 0.35;
    }
    this.particles.update(dt);
    if (this.banner) {
      this.bannerT += dt;
      if (this.bannerT > 1.6) this.banner = null;
    }
    if (this.state !== 'playing') return;

    const input = this.input;
    const p = this.player;

    if (this.autopilot) this.runAutopilot(dt);

    if (input.justPressed('KeyM')) toggleMute();
    if (input.justPressed('KeyB') || input.justRightClicked()) this.detonateBomb();

    p.update(dt, input);
    if (p.wantsToFire(input) && !this.autopilot) this.firePlayerBolts();
    this.particles.trail(p.x, p.y, 'rgba(255, 179, 71, 0.6)');

    // Waves: spawn, then watch for the clear.
    for (const e of this.director.update(dt, p, this.enemies.length)) {
      this.enemies.push(e);
      if (e.isBoss) {
        this.bossRef = e;
        this.showBanner('THE GLOOM HERALD', 'Break its crown — dodge the rings');
        sfx.bossRoar();
      }
    }
    if (this.director.isCleared(this.enemies.length)) {
      const bonus = this.award(SCORING.waveClear * this.director.wave, ARENA.width / 2, 300, 'WAVE CLEAR');
      this.showBanner(`WAVE ${String(this.director.wave).padStart(2, '0')} CLEAR`, `Bonus +${bonus}`);
      sfx.waveClear();
      this.director.beginIntermission();
    }
    if (this.director.updateIntermission(dt)) {
      const n = this.director.wave;
      if (this.director.isBossWave) {
        this.showBanner(`WAVE ${String(n).padStart(2, '0')}`, 'Something huge stirs in the dark…');
      } else {
        this.showBanner(`WAVE ${String(n).padStart(2, '0')}`, this.waveHint(n));
      }
    }

    // Enemies move and act; the boss may summon.
    for (const e of [...this.enemies]) {
      const event = e.update(dt, p, (x, y, a, s) => this.projectiles.fireEnemyOrb(x, y, a, s));
      if (event === 'summon') {
        for (let i = 0; i < 2; i++) {
          const g = new Enemy('gnasher', e.x + (i === 0 ? -60 : 60), e.y + 40, this.rng, this.director.wave);
          g.spawnT = 1;
          this.enemies.push(g);
        }
        this.particles.popup(e.x, e.y - 60, 'THE HERALD CALLS', '#ff8fa8', 16);
      }
    }

    this.projectiles.update(dt);
    this.powerups.update(dt, p);
    this.resolveCollisions(dt);
    this.updateMeters(dt);

    if (input.justPressed('KeyR')) this.restart();
  }

  waveHint(n) {
    if (n === 2) return 'Darters join the hunt — watch for the flash';
    if (n === 3) return 'Weavers spit slow orbs — graze them for Focus';
    if (n === 4) return 'Splitters break into Shards — finish them fast';
    if (n === 6) return 'Orbiters circle in — keep moving';
    return 'The dark grows thicker';
  }

  // Autopilot for screenshot mode: drift in a slow circle, aim at the
  // nearest creature and keep firing, so the staged scene stays alive.
  runAutopilot(dt) {
    const p = this.player;
    this.autoAngle += dt * 0.45;
    const tx = ARENA.width / 2 + Math.cos(this.autoAngle) * 150;
    const ty = ARENA.height / 2 + Math.sin(this.autoAngle) * 100;
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.vx = (dx / d) * 190;
    p.vy = (dy / d) * 190;
    p.x = clamp(p.x + p.vx * dt, 20, ARENA.width - 20);
    p.y = clamp(p.y + p.vy * dt, 20, ARENA.height - 20);
    let nearest = null;
    let nearestD = Infinity;
    for (const e of this.enemies) {
      const dd = distance(p.x, p.y, e.x, e.y);
      if (dd < nearestD) { nearestD = dd; nearest = e; }
    }
    if (nearest) {
      p.aim = Math.atan2(nearest.y - p.y, nearest.x - p.x);
      p.fireTimer -= dt;
      if (p.fireTimer <= 0) this.firePlayerBolts();
    }
  }

  updateMeters(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
    if (this.overdrive > 0) this.overdrive = Math.max(0, this.overdrive - dt);
  }

  resolveCollisions(dt) {
    const p = this.player;

    // Player bolts vs enemies.
    for (const b of [...this.projectiles.playerBullets]) {
      for (const e of [...this.enemies]) {
        if (circlesHit(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
          b.life = 0;
          this.particles.burst(b.x, b.y, '#ffe9a8', 4, 120, 0.3);
          if (e.takeHit(1)) this.killEnemy(e);
          break;
        }
      }
    }

    // Enemy orbs vs player: graze first, then the hit.
    for (const o of [...this.projectiles.enemyOrbs]) {
      const d = distance(o.x, o.y, p.x, p.y);
      if (d < PLAYER.grazeRadius + o.radius && !o.grazed && d > p.radius + o.radius) {
        o.grazed = true;
        this.registerGraze(o.x, o.y);
      }
      if (d < p.radius + o.radius) {
        o.life = 0;
        this.hurtPlayer('Struck down by a shadow orb');
      }
    }

    // Enemy bodies vs player: every death names its killer.
    for (const e of [...this.enemies]) {
      if (circlesHit(p.x, p.y, p.radius, e.x, e.y, e.radius - 2)) {
        const name = e.def.name;
        const reason = e.type === 'darter'
          ? 'Slashed by a Darter — it lunged from the dark'
          : `Caught by a ${name} in the dark`;
        // A Darter that lunges into the player dies with it.
        if (e.type === 'darter' && e.takeHit(99)) this.killEnemy(e);
        this.hurtPlayer(reason);
        if (this.state !== 'playing') break;
      }
    }

    // Motes: harvest, with a BRAVE bonus when danger is close.
    for (const m of [...this.powerups.motes]) {
      if (circlesHit(p.x, p.y, p.radius + 6, m.x, m.y, 8)) {
        m.life = 0;
        let brave = false;
        for (const e of this.enemies) {
          if (distance(m.x, m.y, e.x, e.y) < 110) { brave = true; break; }
        }
        const base = brave ? SCORING.braveMote : SCORING.mote;
        this.award(base, m.x, m.y - 8, brave ? 'BRAVE' : null);
        this.comboTimer = SCORING.comboWindow;
        sfx.mote();
        this.particles.burst(m.x, m.y, '#ffe066', 5, 100, 0.35);
      }
    }

    // Power-up capsules.
    for (const item of [...this.powerups.items]) {
      if (circlesHit(p.x, p.y, p.radius + 8, item.x, item.y, 16)) {
        item.life = 0;
        p.applyPowerup(item.kind, 12);
        const label = { spread: 'SPREAD SHOT', rapid: 'RAPID FIRE', shield: 'SHIELD UP', magnet: 'MAGNET', bomb: '+1 BOMB', life: '+1 LIFE' }[item.kind];
        this.particles.popup(p.x, p.y - 30, label, '#8affc1', 18);
        sfx.powerup();
      }
    }
  }

  // ---- render ----

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.particles.shakeX, this.particles.shakeY);
    this.particles.drawBackground(ctx, this.time);
    this.powerups.draw(ctx);
    for (const e of this.enemies) e.draw(ctx, this.time);
    this.projectiles.draw(ctx);
    if (this.state !== 'gameover') this.player.draw(ctx);
    this.particles.draw(ctx);
    ctx.restore();

    if (this.state === 'playing' || this.state === 'paused') {
      this.hud.drawTopBar(ctx, {
        score: this.score,
        best: this.best,
        lives: this.player.lives,
        wave: this.director.wave,
        multiplier: this.multiplier,
        comboTimer: this.comboTimer,
        focus: this.focus,
        overdrive: this.overdrive,
        bombs: this.player.bombs,
        boss: this.bossRef,
      });
    }
    if (this.banner && (this.state === 'playing' || this.state === 'paused')) {
      this.hud.drawWaveBanner(ctx, this.banner.text, this.banner.subtext, this.bannerT / 1.6);
    }
    if (this.state === 'title') this.hud.drawTitle(ctx, this.best);
    if (this.state === 'paused') this.hud.drawPaused(ctx);
    if (this.state === 'gameover') {
      this.hud.drawGameOver(ctx, {
        score: this.score,
        best: this.best,
        wave: this.director.wave,
        kills: this.kills,
        deathReason: this.deathReason,
      });
    }
  }

  // ---- frame ----

  frame(now) {
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000 || 0.016);
    this.lastTime = now;
    this.handleMenus();
    this.update(rawDt);
    this.render();
    this.input.endFrame();
  }

  handleMenus() {
    const input = this.input;
    if (this.state === 'playing') {
      // Pause lives here alone: the same press must never reach update()
      // and toggle straight back.
      if (input.justPressed('KeyP')) this.state = 'paused';
      return;
    }
    if (this.state === 'title') {
      if (input.justPressed('Enter') || input.justPressed('Space') || input.justClicked()) {
        initAudio();
        resumeAudio();
        sfx.click();
        this.startGame();
      }
      return;
    }
    if (this.state === 'paused') {
      if (input.justPressed('KeyP') || input.justPressed('Escape')) this.state = 'playing';
      if (input.justPressed('KeyR')) this.restart();
      return;
    }
    if (this.state === 'gameover') {
      if (input.justPressed('KeyR') || input.justPressed('Enter') || input.justClicked()) {
        sfx.click();
        this.restart();
      }
    }
  }

  run() {
    const loop = (now) => {
      this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// Boot: one canvas, one game, exposed for headless play-testing.
const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__lumen = {
  game,
  state: () => game.state,
  score: () => game.score,
  wave: () => game.director.wave,
  lives: () => game.player.lives,
  enemies: () => game.enemies.length,
  start: () => game.startGame(),
};
game.run();
