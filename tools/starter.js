// Writes the scenarios that ship with the app into assets/. Run with `npm run starter` after editing.
import fs from 'node:fs';
import { beam, grid, range, scenario } from '../src/game/build.js';

const DIR = new URL('../assets/', import.meta.url);

const wall = { w: 1700, h: 900, d: 1300 };
const ALL = {
  'Six Up': {
    tag: 'Clicking, Static', about: 'Six still targets on a wide wall. Move in straight lines and stop cleanly before you click.',
    count: 6, target: { MainBBHeight: 52, MainBBRadius: 26 }, map: { ...wall, spawns: grid(range(-640, 640, 9), range(150, 750, 5), 1000) },
  },
  'Pinpoint': {
    tag: 'Clicking, Precision', about: 'Small targets packed close together. Accuracy multiplies your score, so take the extra moment.',
    count: 3, ScoreMultAccuracy: true, target: { MainBBHeight: 18, MainBBRadius: 9 }, map: { ...wall, spawns: grid(range(-210, 210, 8), range(300, 600, 6), 1000) },
  },
  'Pendulum': {
    tag: 'Tracking, Smooth', about: 'One target, long sweeps. Hold fire and match its speed.',
    InvincibleBots: true, ScorePerDamage: 1, ScorePerKill: 0, weapon: beam, target: { MainBBHeight: 80, MainBBRadius: 40, MaxSpeed: 420, Acceleration: 1400, Friction: 2 },
    dodge: { MinLRTimeChange: 1.2, MaxLRTimeChange: 2.6 }, map: { ...wall, spawns: [[0, 420, 900]] },
  },
  'Jitterbug': {
    tag: 'Tracking, Reactive', about: 'A close target that changes direction without warning. React to it, do not guess.',
    InvincibleBots: true, ScorePerDamage: 1, ScorePerKill: 0, weapon: beam,
    target: { MainBBType: 'Cylindrical', MainBBHeight: 150, MainBBRadius: 34, MaxSpeed: 560, Acceleration: 9000 },
    dodge: { MinLRTimeChange: 0.18, MaxLRTimeChange: 0.75 }, map: { ...wall, spawns: [[0, 345, 700]] },
  },
  'Round Robin': {
    tag: 'Target Switching', about: 'Four drifting targets that take a moment to burn down. Finish one, then snap to the next.',
    count: 4, BlockHealthbars: false, weapon: beam, target: { MaxHealth: 45, MainBBHeight: 76, MainBBRadius: 38, MaxSpeed: 180, Acceleration: 2000 },
    dodge: { MinLRTimeChange: 0.5, MaxLRTimeChange: 1.5 }, map: { ...wall, spawns: grid(range(-600, 600, 7), [220, 420, 620], 1000) },
  },
  'Popcorn': {
    tag: 'Clicking, Dynamic', about: 'Three targets bouncing off the floor and the walls. Click them near the top of the arc, where they slow down.',
    count: 3, target: { MainBBHeight: 64, MainBBRadius: 32, MaxSpeed: 330, Acceleration: 3000, Friction: 1, JumpVelocity: 900, Gravity: 1, BounceOffWalls: true },
    dodge: { MinLRTimeChange: 1, MaxLRTimeChange: 2.5, JumpFrequency: 1, MinJumpTime: 0.05, MaxJumpTime: 0.3 },
    map: { ...wall, spawns: grid(range(-600, 600, 7), [40, 300], 950) },
  },
  'Double Take': {
    tag: 'Clicking, Reactive', about: 'Targets sit still until the first hit, then leap away. Land the second shot. Three rounds, refilled by each kill.',
    count: 3, weapon: { DamagePerShot: 50, MagazineMax: 3, AmmoReloadedOnKill: 3, TimeBetweenShots: 0.1 }, target: { MainBBHeight: 60, MainBBRadius: 30, MaxSpeed: 260 },
    dodge: { MinLRTimeChange: 0.3, MaxLRTimeChange: 0.9 }, map: { ...wall, spawns: grid(range(-520, 520, 6), [260, 420, 580], 1000) },
    ability: { MainVelocity: 380, UpVelocity: 160, HealthRestore: 0, AIDamageReaction: true, AIDamageReactionMinDelay: 0.01, AIDamageReactionMaxDelay: 0.03, AIDamageReactionCooldown: 10, AIDamageReactionThreshold: 1 },
  },
};

for (const d of ['scenarios/starter', 'playlists']) fs.mkdirSync(new URL(d, DIR), { recursive: true });
for (const [name, o] of Object.entries(ALL)) fs.writeFileSync(new URL(`scenarios/starter/${encodeURIComponent(name)}.sce`, DIR), scenario(name, o));
fs.writeFileSync(new URL('playlists/Starter.json', DIR), JSON.stringify({ playlistName: 'Starter', scenarioList: Object.keys(ALL).map(n => ({ scenario_name: n, play_Count: 2 })) }, null, 2) + '\n');
