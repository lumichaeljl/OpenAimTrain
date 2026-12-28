// KovaaK's .sce parser: INI-style profile sections followed by an embedded Reflex Arena map.
// Everything comes out in KovaaK's units (1 unit = 1 cm), y-up, right-handed (map z is negated).

const value = s =>
  s === 'true' ? true : s === 'false' ? false : s !== '' && !isNaN(s) ? +s : s;

// Fields added to the format over the years. Older files leave them out, and a missing number would turn every position into NaN.
const OLD = {
  'Character Profile': { VerticalSpawnOffset: 0, SpawnXOffset: 0, SpawnYOffset: 0, TerminalVelocity: 0, BrakingDeceleration: 2048, HealthRegenPerSec: 0, HealthRegenDelay: 0 },
  'Dodge Profile': { BlockedMovementReactionMin: 0.125, BlockedMovementReactionMax: 0.2 },
};

export function parseSce(text) {
  const mapAt = text.search(/^\[Map Data\]/m); // at a line start: descriptions can mention it too
  const sections = {};
  const scenario = {};
  let cur = scenario;
  for (const line of text.slice(0, mapAt < 0 ? undefined : mapAt).split(/\r?\n/)) {
    const head = line.match(/^\[(.+)\]$/);
    const eq = line.indexOf('=');
    if (head) (sections[head[1]] ??= []).push((cur = { ...OLD[head[1]] }));
    else if (eq > 0) cur[line.slice(0, eq)] = value(line.slice(eq + 1).trim());
  }
  if (mapAt < 0 || !scenario.Name) throw new Error('Not a KovaaK\'s scenario with an embedded map');

  const byName = kind => Object.fromEntries((sections[kind] ?? []).map(p => [p.Name, p]));
  const sc = {
    ...scenario,
    characters: byName('Character Profile'),
    bots: byName('Bot Profile'),
    rotations: byName('Bot Rotation Profile'),
    dodges: byName('Dodge Profile'),
    weapons: byName('Weapon Profile'),
    abilities: byName('Movement Ability Profile'),
    map: parseMap(text.slice(mapAt), scenario.MapScale || 1),
  };
  if (!sc.map.spawns.length) throw new Error('Its map has no spawn points, or is in a separate file');
  sc.player = sc.characters[sc.PlayerProfile] ?? sc.characters[list(sc.PlayerCharacters)[0]];
  if (!sc.player) throw new Error('It has no player character');
  sc.weapon = sc.weapons[list(sc.player.WeaponProfileNames).find(n => sc.weapons[n])];
  if (!sc.weapon) throw new Error('It has no player weapon');
  return sc;
}

export const list = s => String(s ?? '').split(';').filter(Boolean);
export const vecZ = s => +(String(s).match(/Z=(-?[\d.]+)/)?.[1] ?? 0);

function parseMap(text, scale) {
  const brushes = [], spawns = [];
  let mode, brush, entity;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(), t = line.split(/\s+/);
    if (line === 'brush') brushes.push((brush = { verts: [], faces: [] }));
    else if (line === 'entity') { mode = line; entity = { pos: [0, 0, 0], yaw: 0, a: true, b: true }; }
    else if (line === 'vertices' || line === 'faces') mode = line;
    else if (!line) continue;
    else if (mode === 'vertices') brush.verts.push([t[0] * scale, t[1] * scale, -t[2] * scale]);
    else if (mode === 'faces') {
      const end = t.findIndex(x => x.startsWith('0x'));
      brush.faces.push(t.slice(5, end).map(Number));
      if (t[end + 1]?.includes('editor_clip')) brush.clip = true;
    } else if (mode === 'entity') {
      if (line === 'type PlayerSpawn') spawns.push(entity);
      else if (t[1] === 'position') entity.pos = [t[2] * scale, t[3] * scale, -t[4] * scale];
      else if (t[1] === 'angles') entity.yaw = -t[2] * Math.PI / 180;
      else if (t[1] === 'teamA') entity.a = t[2] !== '0';
      else if (t[1] === 'teamB') entity.b = t[2] !== '0';
    }
  }
  return { brushes: brushes.map(finishBrush), spawns };
}

function finishBrush({ verts, faces, clip = false }) {
  const mid = [0, 1, 2].map(i => verts.reduce((s, v) => s + v[i], 0) / verts.length);
  const min = [0, 1, 2].map(i => Math.min(...verts.map(v => v[i])));
  const max = [0, 1, 2].map(i => Math.max(...verts.map(v => v[i])));
  const planes = [], polys = [];
  for (let f of faces) {
    const n = newell(f.map(i => verts[i]));
    if (!n) continue;
    const p = verts[f[0]];
    let d = n[0] * p[0] + n[1] * p[1] + n[2] * p[2];
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] > d) {
      n.forEach((c, i) => (n[i] = -c));
      d = -d;
      f = [...f].reverse();
    }
    planes.push([...n, d]);
    polys.push({ n, pts: f.map(i => verts[i]) });
  }
  // Axial bevels: without them, sliding a box past a slanted brush corner snags on empty air.
  for (let i = 0; i < 3; i++)
    for (const [s, d] of [[1, max[i]], [-1, -min[i]]]) {
      const n = [0, 0, 0];
      n[i] = s;
      planes.push([...n, d]);
    }
  return { clip, planes, polys, min, max };
}

function newell(pts) {
  const n = [0, 0, 0];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]);
    n[1] += (a[2] - b[2]) * (a[0] + b[0]);
    n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  });
  const l = Math.hypot(...n);
  return l > 1e-6 ? n.map(c => c / l) : null;
}
