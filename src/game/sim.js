// The game itself, without rendering: bots, weapon, scoring. Runs headless in tests.
import { list, vecZ } from './sce.js';
import { trace, unstick, rayBody, moveBody } from './physics.js';

export class Sim {
  constructor(sc, rng = Math.random) {
    this.sc = sc;
    this.rng = rng;
    this.brushes = sc.map.brushes;
    this.weapon = sc.weapon;
    this.timescale = sc.Timescale || 1;
    this.time = 0; // in game seconds; KovaaK's time limits run on the dilated clock too
    this.over = false;
    this.events = [];
    this.input = { fwd: 0, right: 0, jump: false, fire: false };
    this.stats = { shots: 0, hits: 0, kills: 0, heads: 0, damage: 0, points: 0, ttk: 0 };
    this.ammo = this.weapon.MagazineMax;
    this.cooldown = 0;
    this.reload = 0;

    // Team 1 uses teamA spawns, team 2 teamB. Free-for-all bots (team 0) take the side the player doesn't.
    const side = sc.PlayerTeam === 2 ? 'b' : 'a';
    const spawns = sc.map.spawns;
    const or = (a, b) => (a.length ? a : b);
    const mine = or(spawns.filter(s => s[side] && !s[side === 'a' ? 'b' : 'a']), or(spawns.filter(s => s[side]), spawns));
    this.botSpawns = or(spawns.filter(s => s[side === 'a' ? 'b' : 'a']), spawns);

    const c = sc.player, sp = this.pick(mine);
    this.player = { c, pos: this.placed(c, sp), vel: [0, 0, 0], yaw: sp.yaw, pitch: 0, grounded: false };
    unstick(this.brushes, this.player.pos, [c.MainBBRadius, c.MainBBHeight / 2, c.MainBBRadius]);
    this.eyeOffset = vecZ(c.CameraOffset);

    const lives = list(sc.BotMaxLives).map(Number);
    this.bots = list(sc.AddedBots).map((name, i) => ({
      id: i, source: name.replace(/\.(bot|rot)$/, ''), lives: lives[i] || Infinity, turn: 0, alive: false, respawn: 0,
    }));
    for (const b of this.bots) this.spawn(b);
  }

  rand(a, b) { return a + (b - a) * this.rng(); }
  pick(a) { return a[Math.floor(this.rng() * a.length)]; }
  get eye() { const p = this.player.pos; return [p[0], p[1] + this.eyeOffset, p[2]]; }
  get accuracy() { return this.stats.shots ? this.stats.hits / this.stats.shots : 0; }
  get remaining() { return Math.max(0, this.sc.Timelimit - this.time); }
  get score() {
    // ScorePerTime pays for time left on the clock, so only runs that end early (gauntlets) earn it.
    const bonus = this.over ? this.sc.ScorePerTime * this.remaining : 0;
    return (this.stats.points + bonus) * (this.sc.ScoreMultAccuracy ? this.accuracy : 1);
  }

  /** Body centre for a spawn point: feet on the point, plus the profile's offsets. */
  placed(c, s) {
    return [s.pos[0] + (c.SpawnXOffset || 0), s.pos[1] + c.VerticalSpawnOffset + c.MainBBHeight / 2, s.pos[2] + (c.SpawnYOffset || 0)];
  }

  spawn(b) {
    const rot = this.sc.rotations[b.source];
    let profile = b.source;
    if (rot) {
      const names = list(rot.ProfileNames);
      profile = rot.Randomized ? this.pick(names) : names[b.turn++ % names.length];
    }
    const p = this.sc.bots[profile];
    if (!p) throw new Error(`Missing bot profile "${profile}"`);
    const c = this.sc.characters[p.CharacterProfile];
    if (!c) throw new Error(`Missing character "${p.CharacterProfile}"`);
    const dodge = p.NoDodging ? null : this.sc.dodges[this.pick(list(p.DodgeProfileNames))] ?? null;
    const ability = this.sc.abilities[(list(c.AbilityProfileNames)[0] ?? '').replace(/\.abilmov$/, '')] ?? null;

    const others = this.bots.filter(o => o.alive && o !== b);
    const clearance = s => Math.min(Infinity, ...others.map(o => Math.hypot(...this.placed(c, s).map((v, i) => v - o.pos[i]))));
    // Never overlap another bot, even when the scenario sets no spawn radius.
    const min = Math.max(c.BlockedSpawnRadius, c.MainBBRadius * 2.2);
    const open = this.botSpawns.filter(s => clearance(s) > min);
    // With nowhere far enough away, take the clearest of a few random points.
    const at = open.length ? this.pick(open)
      : Array.from({ length: 5 }, () => this.pick(this.botSpawns)).reduce((a, s) => (clearance(s) > clearance(a) ? s : a));

    Object.assign(b, {
      c, dodge, ability, pos: this.placed(c, at), vel: [0, 0, 0], grounded: false, alive: true,
      hp: c.MaxHealth, lastHit: -Infinity, firstHit: null, flashed: -1,
      lr: this.rng() < 0.5 ? 1 : -1, fb: this.rng() < 0.5 ? 1 : -1, lrTimer: 0, fbTimer: 0, pause: 0,
      jumpTimer: 0, jumps: 0, blocked: 0, hurt: 0, react: Infinity, reactReady: 0, used: Infinity, usedReady: 0,
    });
    unstick(this.brushes, b.pos, [c.MainBBRadius, c.MainBBHeight / 2, c.MainBBRadius]);
    b.hover = b.pos[1];
    if (dodge) {
      b.lrTimer = this.strafeTime(b);
      b.fbTimer = this.rand(dodge.MinFBTimeChange, dodge.MaxFBTimeChange);
    }
    this.events.push({ type: 'spawn', bot: b });
  }

  strafeTime(b) {
    const d = b.dodge;
    return this.rand(d.MinLRTimeChange, d.MaxLRTimeChange) * (b.lr > 0 ? d.RightStrafeTimeMult : d.LeftStrafeTimeMult);
  }

  /** Advance by dt real seconds. Aim must already be set on `player`. */
  step(dt) {
    if (this.over) return;
    dt *= this.timescale;
    this.time += dt;
    this.stepPlayer(dt);
    for (const b of this.bots) {
      if (b.alive) this.stepBot(b, dt);
      else if (b.lives > 0 && (b.respawn -= dt) <= 0) this.spawn(b);
    }
    this.stepWeapon(dt);
    if (this.time >= this.sc.Timelimit || this.bots.every(b => b.lives <= 0)) {
      this.over = true;
      this.events.push({ type: 'end' });
    }
  }

  stepPlayer(dt) {
    const p = this.player, { fwd, right, jump } = this.input, c = p.c;
    const s = Math.sin(p.yaw), k = Math.cos(p.yaw), l = Math.max(1, Math.hypot(fwd, right));
    if (jump && p.grounded && c.JumpVelocity > 0) { p.vel[1] = c.JumpVelocity; p.grounded = false; }
    // Characters that can't walk are mounted cameras: gravity would drop them off their perch.
    if (c.MaxSpeed > 0) moveBody(p, c, [(-s * fwd + k * right) / l, 0, (-k * fwd - s * right) / l], dt, this.brushes);
  }

  stepBot(b, dt) {
    const { c, dodge: d } = b;
    if (b.hp < c.MaxHealth && c.HealthRegenPerSec > 0 &&
        this.time - b.lastHit > Math.max(c.HealthRegenDelay, this.weapon.TimeBetweenShots * 2))
      b.hp = Math.min(c.MaxHealth, b.hp + c.HealthRegenPerSec * dt);

    const to = [this.player.pos[0] - b.pos[0], 0, this.player.pos[2] - b.pos[2]];
    const dist = Math.hypot(to[0], to[2]) || 1;
    const f = [to[0] / dist, 0, to[2] / dist], r = [-f[2], 0, f[0]]; // the bot's own right, facing the player
    let lr = 0, fb = 0;

    if (d) {
      if (b.pause > 0) b.pause -= dt;
      else {
        if (d.ToggleLeftRight) lr = b.lr;
        if ((b.lrTimer -= dt) <= 0) this.flip(b);
      }
      if (d.ToggleForwardBack) {
        fb = b.fb;
        if ((b.fbTimer -= dt) <= 0) { b.fb = -b.fb; b.fbTimer = this.rand(d.MinFBTimeChange, d.MaxFBTimeChange); }
      }
      if (dist > d.MaxTargetDistance) fb = 1;
      else if (dist < d.MinTargetDistance) fb = -1;
      if (this.time >= b.react) { b.react = Infinity; this.flip(b); }

      if (d.JumpFrequency > 0 && c.JumpVelocity > 0 && c.Gravity > 0 && (b.jumpTimer -= dt) <= 0) {
        b.jumpTimer = this.rand(d.MinJumpTime, d.MaxJumpTime);
        if (this.rng() < d.JumpFrequency) this.jump(b);
      }
    }
    const l = Math.max(1, Math.hypot(lr, fb));
    const push = fb * (fb > 0 ? c.ForwardSpeedBias ?? 1 : c.BackSpeedMult) / l;
    const wish = [r[0] * lr / l + f[0] * push, 0, r[2] * lr / l + f[2] * push];

    if (this.time >= b.used) {
      // Reactive targets: being shot launches them along whatever strafe key they are holding.
      const a = b.ability;
      b.used = Infinity;
      b.vel = [wish[0] * a.MainVelocity, a.UpVelocity, wish[2] * a.MainVelocity];
      b.hp = Math.max(0.01, b.hp + a.HealthRestore);
    }
    moveBody(b, c, wish, dt, this.brushes);
    if (b.grounded) b.jumps = 0;

    const n = b.hitWall;
    if (n && d) {
      if (c.BounceOffWalls) { if (n[0] * r[0] * lr + n[2] * r[2] * lr < -0.3) this.flip(b); }
      else if (b.blocked <= 0) b.blocked = this.rand(d.BlockedMovementReactionMin, d.BlockedMovementReactionMax);
      else if ((b.blocked -= dt) <= 0) {
        if ((n[0] * r[0] + n[2] * r[2]) * lr < -0.3) this.flip(b);
        if ((n[0] * f[0] + n[2] * f[2]) * fb < -0.3) b.fb = -b.fb;
      }
    } else b.blocked = 0;
  }

  flip(b) {
    b.lr = -b.lr;
    b.lrTimer = this.strafeTime(b);
    b.pause = this.rand(b.dodge.StrafeSwapMinPause, b.dodge.StrafeSwapMaxPause);
  }

  jump(b) {
    // shortcut: air jumps only fire while falling below spawn height, so bots arc around it instead of
    // pinning themselves to the ceiling. KovaaK's exact rule isn't in the file; revisit if one feels off.
    if (b.grounded) b.vel[1] = b.c.JumpVelocity;
    else if (b.jumps < b.c.AirJumpCount && b.vel[1] < 0 && b.pos[1] < b.hover) { b.vel[1] = b.c.AirJumpVelocity; b.jumps++; }
    b.grounded = false;
  }

  stepWeapon(dt) {
    const w = this.weapon;
    this.cooldown -= dt;
    if (this.reload > 0 && (this.reload -= dt) <= 0) { this.ammo = w.MagazineMax; this.events.push({ type: 'reloaded' }); }
    if (w.Category === 'FullyAuto' && this.input.fire)
      while (this.cooldown <= 0 && this.canShoot()) this.shoot(true);
    this.cooldown = Math.max(this.cooldown, -w.TimeBetweenShots);
    if (!this.input.fire || w.Category !== 'FullyAuto') this.cooldown = Math.max(0, this.cooldown);
  }

  canShoot() { return !this.over && this.reload <= 0 && (!this.weapon.MagazineMax || this.ammo > 0); }

  /** Semi-auto trigger pull; call straight from the mouse event so the shot uses the aim at that instant. */
  click() {
    if (this.weapon.Category !== 'FullyAuto' && this.cooldown <= 0 && this.canShoot()) this.shoot(false);
  }

  startReload() {
    const w = this.weapon;
    if (!w.MagazineMax || this.reload > 0 || this.ammo >= w.MagazineMax) return;
    this.reload = this.ammo > 0 ? w.ReloadTimeFromPartial : w.ReloadTimeFromEmpty;
    this.events.push({ type: 'reload', time: this.reload / this.timescale });
  }

  /** What a ray from the eye hits first: {bot, head, t}. */
  aimAt() {
    const p = this.player, o = this.eye, k = Math.cos(p.pitch);
    const d = [-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k];
    const range = this.weapon.MaxHitscanRange;
    const wall = trace(this.brushes, o, d.map(x => x * range), [0, 0, 0], true);
    let best = { t: wall.t * range, bot: null, head: false, n: wall.n };
    for (const b of this.bots) {
      const h = b.alive && rayBody(o, d, b.pos, b.c);
      if (h && h.t < best.t) best = { ...h, bot: b, n: null };
    }
    return { ...best, point: o.map((v, i) => v + d[i] * best.t) };
  }

  shoot(auto) {
    const w = this.weapon, s = this.stats, hit = this.aimAt();
    this.cooldown = (auto ? this.cooldown : 0) + w.TimeBetweenShots;
    if (w.MagazineMax) this.ammo -= w.AmmoPerShot;
    s.shots++;
    this.events.push({ type: 'shot', point: hit.point, normal: hit.n, hit: !!hit.bot });
    if (hit.bot) {
      s.hits++;
      const head = hit.head && w.HeadshotCapable;
      if (head) s.heads++;
      this.damage(hit.bot, w.DamagePerShot * w.ShotsPerClick * (head ? w.HeadshotMultiplier : 1), head);
    }
    if (w.MagazineMax && this.ammo <= 0) this.startReload();
  }

  damage(b, amount, head) {
    const { sc, stats: s, weapon: w } = this;
    const dealt = sc.InvincibleBots ? amount : Math.min(amount, b.hp);
    s.damage += dealt;
    s.points += dealt * sc.ScorePerDamage;
    b.firstHit ??= this.time;
    const since = this.time - b.lastHit;
    b.lastHit = this.time;
    if (!sc.InvincibleBots) b.hp -= amount;
    const kill = b.hp <= 1e-6;
    this.events.push({ type: 'hit', bot: b, head, kill });

    if (!kill) {
      const { dodge: d, ability: a } = b;
      b.hurt = (since > (d?.DamageReactionResetTimer || 0.5) ? 0 : b.hurt) + amount;
      if (d?.DamageReactionChangesDirection && this.time >= b.reactReady && b.hurt >= d.DamageReactionThreshold) {
        b.reactReady = this.time + d.DamageReactionCooldown;
        if (this.rng() >= d.DamageReactionChanceToIgnore)
          b.react = this.time + this.rand(d.DamageReactionMinimumDelay, d.DamageReactionMaximumDelay);
      }
      if (a?.AIDamageReaction && this.time >= b.usedReady && amount >= a.AIDamageReactionThreshold) {
        b.usedReady = this.time + a.AIDamageReactionCooldown;
        b.used = this.time + this.rand(a.AIDamageReactionMinDelay, a.AIDamageReactionMaxDelay);
      }
      return;
    }
    s.kills++;
    s.ttk += this.time - b.firstHit;
    s.points += sc.ScorePerKill;
    b.alive = false;
    b.lives--;
    b.respawn = this.rand(b.c.MinRespawnDelay, b.c.MaxRespawnDelay);
    if (w.MagazineMax && w.AmmoReloadedOnKill && (this.reload <= 0 || w.CancelReloadOnKill)) {
      this.ammo = Math.min(w.MagazineMax, this.ammo + w.AmmoReloadedOnKill);
      this.reload = 0;
    }
  }
}
