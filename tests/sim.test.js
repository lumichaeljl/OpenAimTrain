// Plays every shipped scenario headlessly with a perfect aimbot and checks the rules hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseSce } from '../src/game/sce.js';
import { trace } from '../src/game/physics.js';
import { Sim } from '../src/game/sim.js';
import { fromForm } from '../src/game/build.js';

const DIR = new URL('../assets/', import.meta.url);
const read = f => fs.readFileSync(new URL(f.split('/').map(encodeURIComponent).join('/'), DIR), 'utf8');
const scenarios = fs.readdirSync(new URL('scenarios/starter/', DIR)).map(f => 'scenarios/starter/' + f);
const load = f => parseSce(read(f));
const starter = (name, patch = s => s) => parseSce(patch(read(`scenarios/starter/${name}.sce`)));
const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

function aim(sim, bot) {
  const e = sim.eye, d = bot.pos.map((v, i) => v - e[i]);
  sim.player.yaw = Math.atan2(-d[0], -d[2]);
  sim.player.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
}

/** Run a scenario to the end, holding aim on one bot at a time and firing. */
function play(sim, { shoot = true, maxReal = 200, each } = {}) {
  const dt = 1 / 120;
  for (let t = 0; !sim.over && t < maxReal; t += dt) {
    const target = sim.bots.find(b => b.alive);
    if (target) aim(sim, target);
    sim.input.fire = shoot && !!target;
    if (shoot && target) sim.click();
    sim.step(dt);
    each?.(sim);
    sim.events.length = 0;
  }
  return sim;
}

test('the starter playlist lists exactly the shipped scenarios', () => {
  const pl = JSON.parse(read('playlists/Starter.json'));
  assert.deepEqual(pl.scenarioList.map(s => s.scenario_name).sort(), scenarios.map(f => load(f).Name).sort());
});

for (const f of scenarios)
  test(`plays: ${f}`, () => {
    const sc = load(f);
    const sim = new Sim(sc, seeded(7));
    const all = sc.map.brushes;
    const lo = [0, 1, 2].map(i => Math.min(...all.map(b => b.min[i]), ...sc.map.spawns.map(s => s.pos[i])) - 1000);
    const hi = [0, 1, 2].map(i => Math.max(...all.map(b => b.max[i]), ...sc.map.spawns.map(s => s.pos[i])) + 1000);
    const travelled = new Map();
    play(sim, {
      each: s => {
        for (const b of s.bots) if (b.alive) {
          assert.ok(b.pos.every((v, i) => v > lo[i] && v < hi[i]), `bot left the map at ${b.pos}`);
          travelled.set(b, Math.max(travelled.get(b) ?? 0, Math.hypot(...b.vel)));
        }
      },
    });
    assert.ok(sim.over, 'run finishes');
    assert.ok(sim.score > 0, 'scores');
    assert.ok(sim.accuracy > 0.9, `targets are visible and hittable, accuracy ${sim.accuracy}`);
    if (!sc.InvincibleBots) assert.ok(sim.stats.kills > 0, 'kills');
    const moving = Object.values(sc.bots).some(b => sc.characters[b.CharacterProfile].MaxSpeed > 0) || Object.keys(sc.abilities).length;
    assert.equal(Math.max(...travelled.values()) > 50, !!moving, 'only moving scenarios move');
  });

test('missing costs ammo, and an empty magazine reloads', () => {
  const sim = new Sim(starter('Double Take'), seeded());
  sim.player.pitch = 1.5;
  for (let i = 0; i < 3; i++) { sim.click(); sim.step(0.11); }
  assert.equal(sim.stats.shots, 3);
  assert.equal(sim.stats.hits, 0);
  sim.click();
  assert.equal(sim.stats.shots, 3, 'cannot fire while reloading');
  sim.step(0.6);
  assert.equal(sim.ammo, 3);
});

test('a head hit does multiplied damage', () => {
  const sc = starter('Jitterbug', s => s.replace('InvincibleBots=true', 'InvincibleBots=false').replaceAll('MainBBHasHead=false', 'MainBBHasHead=true')
    .replace('HeadshotCapable=false', 'HeadshotCapable=true').replace('HeadshotMultiplier=1', 'HeadshotMultiplier=5'));
  const sim = new Sim(sc, seeded()), b = sim.bots[0], e = sim.eye;
  const shootAt = y => {
    const d = [b.pos[0] - e[0], b.pos[1] + y - e[1], b.pos[2] - e[2]];
    sim.player.yaw = Math.atan2(-d[0], -d[2]); sim.player.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
    const hp = b.hp; sim.shoot(false); return hp - b.hp;
  };
  assert.equal(shootAt(0), 1);
  assert.equal(shootAt(b.c.MainBBHeight / 2 + b.c.MainBBHeadRadius), 5);
});

test('regenerating targets heal unless hit continuously', () => {
  const sim = new Sim(starter('Round Robin', s => s.replaceAll('HealthRegenPerSec=0', 'HealthRegenPerSec=1000')), seeded());
  const b = sim.bots[0];
  sim.damage(b, 20);
  sim.step(0.01);
  assert.equal(b.hp, 25, 'not while still being hit');
  for (let i = 0; i < 10; i++) sim.step(0.01);
  assert.equal(b.hp, 45);
});

test('reactive target sits still until shot, then leaps', () => {
  const sim = new Sim(starter('Double Take', s => s.replace('NoDodging=false', 'NoDodging=true')), seeded(3));
  const b = sim.bots[0];
  sim.step(0.2);
  assert.equal(Math.hypot(...b.vel), 0);
  sim.damage(b, 50);
  sim.step(0.02); sim.step(0.02);
  assert.ok(Math.hypot(...b.vel) > 100);
  sim.damage(b, 50);
  assert.ok(!b.alive, 'second hit kills');
});

test('a slowed scenario runs its limit on the slowed clock', () => {
  const sim = new Sim(starter('Six Up', s => s.replace('Timescale=1', 'Timescale=0.4').replace('Timelimit=60', 'Timelimit=24')), seeded());
  let real = 0;
  while (!sim.over) { sim.step(1 / 60); real += 1 / 60; }
  assert.ok(Math.abs(real - 60) < 0.1, `${real}`);
});

test('swept box stops at a wall and never tunnels', () => {
  const r = trace(starter('Six Up').map.brushes, [0, 400, 0], [0, 0, -1e6], [10, 10, 10]);
  assert.ok(Math.abs(r.t * 1e6 - (1100 - 10)) < 1);
});

test('older files without the newer fields still play', () => {
  const old = /^(VerticalSpawnOffset|SpawnXOffset|SpawnYOffset|TerminalVelocity|BrakingDeceleration|HealthRegen\w+|ForwardSpeedBias|BounceOffWalls|BlockedMovement\w+)=.*\n/gm;
  for (const name of ['Six Up', 'Jitterbug', 'Popcorn']) {
    const sim = play(new Sim(starter(name, s => s.replace(old, '')), seeded(5)));
    assert.ok(sim.over && sim.accuracy > 0.9, `${name}: ${sim.accuracy}`);
    assert.ok(sim.bots.every(b => b.pos.every(Number.isFinite)));
  }
});

test('files that cannot be played say why', () => {
  assert.throws(() => parseSce('hello'), /Not a KovaaK's scenario/);
  assert.throws(() => starter('Six Up', s => s.slice(0, s.indexOf('[Map Data]')) + '[Map Data]\n'), /no spawn points/);
  assert.throws(() => starter('Six Up', s => s.replace('PlayerProfile=Player', 'PlayerProfile=x').replace('PlayerCharacters=Player', 'PlayerCharacters=')), /no player character/);
});

test('scenarios from the maker play, at both ends of every slider', () => {
  for (const kind of ['Click', 'Track', 'Switch']) for (const shape of ['Ball', 'Pill', 'Cylinder', 'Body and head'])
    for (const o of [{}, { speed: 3, bounce: true }, { count: 12, width: 0, height: 0, size: 200, distance: 40 }, { size: 200, distance: 4, width: 30, height: 12, speed: 12, count: 6, turnMin: 0.1, turnMax: 0.1 }, { hits: 3, burn: 0.1, magazine: 2, accuracy: true }]) {
      const sim = new Sim(parseSce(fromForm({ name: 'T', kind, shape, time: 15, ...o })), seeded(9)), at = `${kind} ${shape} ${JSON.stringify(o)}`;
      for (const [i, a] of sim.bots.entries()) for (const b of sim.bots.slice(0, i)) assert.ok(Math.hypot(...a.pos.map((v, k) => v - b.pos[k])) > a.c.MainBBRadius, `targets overlap: ${at}`);
      play(sim);
      assert.ok(sim.over && sim.score > 0 && sim.accuracy > 0.8, `${at}: score ${sim.score}, accuracy ${sim.accuracy}`);
    }
});

test('the maker survives damaged settings and awkward text', () => {
  const sc = parseSce(fromForm({ name: 'A', about: 'one\n[Map Data]\nTimelimit=1', count: 'x', size: 1e9, kind: 'nope', shape: 'toString', time: null, turnMin: 2, turnMax: 1 }));
  assert.equal(sc.Timelimit, 60);
  assert.equal(sc.map.brushes.length, 6);
  assert.deepEqual([sc.player && sc.bots.Target.CharacterProfile, JSON.parse(sc.OpenAimTrain).turnMax], ['Target', 2]);
});

test('hits to destroy means exactly that many', () => {
  for (const hits of [1, 3, 7]) {
    const sim = new Sim(parseSce(fromForm({ hits, count: 1 })), seeded());
    for (let i = 1; i < hits; i++) sim.damage(sim.bots[0], sim.weapon.DamagePerShot);
    assert.ok(sim.bots[0].alive);
    sim.damage(sim.bots[0], sim.weapon.DamagePerShot);
    assert.ok(!sim.bots[0].alive);
  }
});
