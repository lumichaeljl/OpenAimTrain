// Writes scenarios in KovaaK's format. Used by the scenario maker and for the set that ships with the app.

const ini = (head, o) => (head ? `[${head}]\n` : '') + Object.entries(o).map(([k, v]) => `${k}=${String(v).replace(/\s*[\r\n]+\s*/g, ' ')}`).join('\n') + '\n\n';

// ---------------------------------------------------------------- map
const CORNERS = [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]];
const FACES = ['0 1 2 3', '6 5 4 7', '2 1 5 6', '0 3 7 4', '3 2 6 7', '1 0 4 5'];
const box = (lo, hi) => `\tbrush\n\t\tvertices\n${CORNERS.map(c => '\t\t\t' + c.map((s, i) => (s ? hi : lo)[i].toFixed(6)).join(' ')).join('\n')}
\t\tfaces\n${FACES.map(f => `\t\t\t0.000000 0.000000 1.000000 1.000000 0.000000 ${f} 0x00000000 `).join('\n')}\n`;
const spawn = (p, yaw, team) => `\tentity\n\t\ttype PlayerSpawn\n\t\tVector3 position ${p.map(v => v.toFixed(6)).join(' ')}\n\t\tVector3 angles ${yaw}.000000 0.000000 0.000000\n\t\tBool8 team${team === 'A' ? 'B' : 'A'} 0\n`;

/** A closed room, w wide and d deep, with the player standing 200 from the near wall. */
export function room({ w, h, d, spawns }) {
  const x = w / 2, T = 16, near = -200, far = d - 200;
  return '[Map Data]\nreflex map version 8\nglobal\n\tentity\n\t\ttype WorldSpawn\n' +
    box([-x, -T, near], [x, 0, far]) + box([-x, h, near], [x, h + T, far]) +
    box([-x, 0, far], [x, h, far + T]) + box([-x, 0, near - T], [x, h, near]) +
    box([-x - T, 0, near], [-x, h, far]) + box([x, 0, near], [x + T, h, far]) +
    spawn([0, h / 2 - 60, 0], 0, 'A') + spawns.map(p => spawn(p, 180, 'B')).join('');
}
export const grid = (xs, ys, z) => xs.flatMap(x => ys.map(y => [x, y, z]));
export const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

// ---------------------------------------------------------------- profiles
const body = o => ({
  MaxHealth: 100, WeaponProfileNames: '', MinRespawnDelay: 0.000001, MaxRespawnDelay: 0.000001, StepUpHeight: 16, CameraOffset: 'X=0.000 Y=0.000 Z=0.000',
  MaxSpeed: 0, Acceleration: 9000, Friction: 8, BrakingFrictionFactor: 1, BrakingDeceleration: 2048, JumpVelocity: 0, Gravity: 0, AirControl: 1, AerialFriction: 0,
  AirJumpCount: 0, AirJumpVelocity: 0, MainBBType: 'Spheroid', MainBBHeight: 60, MainBBRadius: 30, MainBBHasHead: false, MainBBHeadRadius: 10, MainBBHeadOffset: 0,
  AbilityProfileNames: ';;;', BackSpeedMult: 1, ForwardSpeedBias: 1, BlockedSpawnRadius: 0, BounceOffWalls: false, HealthRegenPerSec: 0, HealthRegenDelay: 0,
  VerticalSpawnOffset: 0, TerminalVelocity: 0, SpawnXOffset: 0, SpawnYOffset: 0, ...o,
});
const strafe = o => ({
  MaxTargetDistance: 100000, MinTargetDistance: 0, ToggleLeftRight: true, ToggleForwardBack: false, MinLRTimeChange: 0.6, MaxLRTimeChange: 1.4,
  MinFBTimeChange: 0.5, MaxFBTimeChange: 1, DamageReactionChangesDirection: false, DamageReactionChanceToIgnore: 0, DamageReactionMinimumDelay: 0.1,
  DamageReactionMaximumDelay: 0.2, DamageReactionCooldown: 1, DamageReactionThreshold: 1, DamageReactionResetTimer: 0.5, JumpFrequency: 0, MinJumpTime: 0.3,
  MaxJumpTime: 0.6, LeftStrafeTimeMult: 1, RightStrafeTimeMult: 1, StrafeSwapMinPause: 0, StrafeSwapMaxPause: 0,
  BlockedMovementReactionMin: 0.05, BlockedMovementReactionMax: 0.1, ...o,
});
const pistol = o => ({
  Type: 'Hitscan', ShotsPerClick: 1, DamagePerShot: 100, TimeBetweenShots: 0.05, Category: 'SemiAuto', MaxHitscanRange: 100000, HeadshotCapable: false,
  HeadshotMultiplier: 1, MagazineMax: 0, AmmoPerShot: 1, ReloadTimeFromEmpty: 0.6, ReloadTimeFromPartial: 0.6, AmmoReloadedOnKill: 0, CancelReloadOnKill: true, ...o,
});
export const beam = { Category: 'FullyAuto', DamagePerShot: 1, TimeBetweenShots: 0.01 };

export function scenario(name, { about, tag, count = 1, target, dodge, weapon, ability, map, author = 'OpenAimTrain', ...top }) {
  const n = 'Target', per = v => Array(count).fill(v).join(';');
  return ini('', {
    Name: name, PlayerCharacters: 'Player', BotCharacters: n + '.bot', IsChallenge: true, Timelimit: 60, PlayerProfile: 'Player', AddedBots: per(n + '.bot'),
    PlayerMaxLives: 0, BotMaxLives: per(0), PlayerTeam: 1, BotTeams: per(2), MapName: 'openaimtrain.map', MapScale: 1, InvincibleBots: false, Timescale: 1,
    BlockHealthbars: true, ScorePerDamage: 0, ScorePerKill: 1, ScorePerTime: 0, ScoreMultAccuracy: false, GameTag: tag, AuthorsTag: author,
    BlockHitMarkers: false, BlockHitSounds: false, Description: about, ...top,
  }) +
    ini('Bot Profile', { Name: n, DodgeProfileNames: dodge ? 'Move' : '', CharacterProfile: n, NoDodging: !dodge }) +
    ini('Character Profile', { Name: 'Player', ...body({ WeaponProfileNames: 'Gun;;;;;;;', MainBBType: 'Cylindrical', MainBBHeight: 120, MainBBRadius: 20 }) }) +
    ini('Character Profile', { Name: n, ...body({ ...target, ...(ability && { AbilityProfileNames: 'Leap.abilmov;;;' }) }) }) +
    (dodge ? ini('Dodge Profile', { Name: 'Move', ...strafe(dodge) }) : '') +
    ini('Weapon Profile', { Name: 'Gun', ...pistol(weapon) }) +
    (ability ? ini('Movement Ability Profile', { Name: 'Leap', ...ability }) : '') + room(map);
}

// ---------------------------------------------------------------- the scenario maker
/** field: [min, max, step, default, unit]. The maker's sliders and the clamping below both read this. */
export const LIMITS = {
  time: [15, 300, 5, 60, 's'], count: [1, 12, 1, 3, ''], size: [10, 200, 2, 50, 'cm'], distance: [4, 40, 1, 12, 'm'],
  width: [0, 30, 0.5, 11, 'm'], height: [0, 12, 0.5, 5, 'm'], speed: [0, 12, 0.25, 0, 'm/s'], turnMin: [0.1, 3, 0.05, 0.6, 's'], turnMax: [0.1, 5, 0.05, 1.4, 's'],
  hits: [1, 10, 1, 1, ''], burn: [0.1, 3, 0.05, 0.4, 's'], magazine: [0, 30, 1, 0, ''],
};
export const KINDS = ['Click', 'Track', 'Switch'];
export const SHAPES = { Ball: 1, Pill: 2, Cylinder: 2.2, 'Body and head': 2.4 }; // height as a multiple of width

/** Fill gaps and force every value into range; the settings may come from a file someone else wrote. */
export function tidy(raw = {}) {
  const f = { bounce: !!raw.bounce, accuracy: !!raw.accuracy };
  for (const k of ['name', 'about', 'author']) f[k] = String(raw[k] ?? '').trim().slice(0, 300);
  for (const [k, [min, max, , def]] of Object.entries(LIMITS)) f[k] = Math.min(max, Math.max(min, Number.isFinite(+(raw[k] ?? NaN)) ? +raw[k] : def));
  f.kind = KINDS.includes(raw.kind) ? raw.kind : 'Click';
  f.shape = Object.hasOwn(SHAPES, raw.shape ?? '') ? raw.shape : 'Ball';
  f.turnMax = Math.max(f.turnMin, f.turnMax);
  return f;
}

export function fromForm(raw) {
  const f = tidy(raw), track = f.kind === 'Track', count = track ? 1 : f.count, head = f.shape === 'Body and head';
  const tall = f.size * SHAPES[f.shape], w = f.width * 100 + f.size * 2 + (f.speed ? 800 : 400);
  const h = Math.max(400, f.height * 100 + tall + 240), rise = Math.min(350, h - tall - 60);
  // Enough spots that targets never have to overlap, even when the area is a single point.
  let cols = Math.min(15, 1 + Math.floor(f.width * 100 / (f.size * 1.5)));
  const rows = Math.min(9, 1 + Math.floor(f.height * 100 / (tall * 1.2)));
  if (count > 1) while (cols * rows < count + 2) cols++;
  const span = Math.max(f.width * 100, (cols - 1) * f.size * 1.2), spread = (s, n) => (n > 1 ? range(-s / 2, s / 2, n) : [0]);
  return scenario(f.name || 'Untitled', {
    about: f.about, tag: { Click: 'Clicking', Track: 'Tracking', Switch: 'Target Switching' }[f.kind], author: f.author, count,
    Timelimit: f.time, InvincibleBots: track, ScorePerDamage: +track, ScorePerKill: +!track, ScoreMultAccuracy: f.accuracy, BlockHealthbars: f.kind !== 'Switch',
    OpenAimTrain: JSON.stringify(f), // lets the maker open this file again
    target: {
      MaxHealth: f.kind === 'Switch' ? f.burn * 100 : 100, MainBBType: f.shape === 'Ball' || f.shape === 'Pill' ? 'Spheroid' : 'Cylindrical', MainBBHeight: tall, MainBBRadius: f.size / 2,
      MainBBHasHead: head, MainBBHeadRadius: f.size * 0.3, MaxSpeed: f.speed * 100, BounceOffWalls: true, ...(f.bounce && { Gravity: 1, JumpVelocity: Math.sqrt(2 * 980 * rise) }),
    },
    dodge: f.speed || f.bounce ? { MinLRTimeChange: f.turnMin, MaxLRTimeChange: f.turnMax, ...(f.bounce && { JumpFrequency: 1, MinJumpTime: 0.05, MaxJumpTime: 0.3 }) } : null,
    weapon: { ...(f.kind === 'Click' ? { DamagePerShot: 100 / f.hits + 1e-6 } : beam), HeadshotCapable: head, HeadshotMultiplier: 2, MagazineMax: f.magazine * (f.kind === 'Click' ? 1 : 10) },
    map: { w: Math.max(w, span + f.size * 2 + 200), h, d: f.distance * 100 + 400, spawns: grid(spread(span, cols), spread(f.height * 100, rows).map(y => Math.max(5, h / 2 + y - tall / 2)), f.distance * 100) },
  });
}
