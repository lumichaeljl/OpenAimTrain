import * as THREE from 'three';
import { parseSce } from '../game/sce.js';
import { Sim } from '../game/sim.js';
import { World } from '../view/world.js';
import { Gun } from '../view/gun.js';
import { loadAudio, play, resumeAudio, setVolume } from '../view/audio.js';
import { $, el, call, desktop, find } from './common.js';
import { editPlaylist } from './playlist-editor.js';
import { openMaker, makerResult } from './scenario-maker.js';
import { settings, saveSettings, GAMES, WALLS, degPerCount, cm360, history, record, bestOf, progress, saveProgress } from './settings.js';

const fmt = n => n.toLocaleString('en', { maximumFractionDigits: n < 100 && n % 1 ? 2 : 0 });
const pct = n => (n * 100).toFixed(1) + '%';
const canvas = $('view');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.autoClear = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const world = new World(), gun = new Gun(renderer);

let files = {};        // scenario name -> URL path
let loaded = {};       // scenario name -> parsed scenario
let names = [];        // every scenario, the player's own first
let home = 'menu';     // where leaving a run goes back to: the menu, or the maker during a try-out
let playlists = [], playlist, selected, sim;
let screen = 'loading';
let inRun = false;     // playing through the playlist, honouring its play counts
let counting = 0, lastBeat = 0;
let prevYaw = 0, prevPitch = 0;

function show(name) { document.body.dataset.screen = screen = name; }
function warn(message) { $('error').textContent = message; $('error').classList.toggle('on', !!message); }
function fail(e) { console.error(e); warn(e.message); }
addEventListener('error', e => fail(e.error ?? e));
addEventListener('unhandledrejection', e => fail(e.reason));

// ---------------------------------------------------------------- library
async function scenario(name) {
  if (loaded[name]) return loaded[name];
  const res = await fetch(url(files[name]));
  return (loaded[name] = parseSce(await res.text()));
}

const url = p => p.split('/').map(encodeURIComponent).join('/');

/** Read the list of files. These come from anywhere, so a bad playlist is reported and skipped, never fatal. */
async function loadLibrary() {
  const lib = await (await fetch('/library.json')).json(), problems = [];
  files = {}; loaded = {};
  for (const f of lib.scenarios) files[f.split('/').pop().replace(/\.sce$/i, '')] ??= f;
  names = Object.keys(files);
  playlists = (await Promise.all(lib.playlists.map(async f => {
    try {
      const raw = await (await fetch(url(f))).json();
      const all = raw.scenarioList.map(s => ({ name: String(s.scenario_name), plays: +s.play_Count || 1, raw: s })), items = all.filter(s => files[s.name]);
      if (items.length < all.length) problems.push(`Playlist "${raw.playlistName}" is missing ${all.length - items.length} of its ${all.length} scenario files.`);
      return { name: String(raw.playlistName), url: f, raw, all, items };
    } catch { problems.push(`Could not read the playlist ${f.split('/').pop()}.`); }
  }))).filter(Boolean);
  const mine = names.filter(n => files[n].startsWith('/library/')), group = (name, list) => list.length && playlists.push({ name, group: true, items: list.map(n => ({ name: n, plays: 1 })) });
  group('My scenarios', mine);
  group('All scenarios', names);
  $('playlist').replaceChildren(...playlists.map((p, i) => el('option', p.group ? `${p.name} (${p.items.length.toLocaleString('en')})` : p.name, { value: i })));
  return problems.join(' ');
}

/** Reload after files changed, and open the playlist with this name. */
async function refresh(name) {
  const problems = await loadLibrary();
  $('search').value = '';
  if (!(await openPlaylist(Math.max(0, playlists.findIndex(p => p.name === name))))) for (let i = 0; i < playlists.length; i++) if (await openPlaylist(i)) break;
  warn(problems);
}

async function boot() {
  await Promise.all([gun.load(), loadAudio()]);
  buildSettings();
  await refresh();
  if (!sim) throw new Error('None of the scenarios could be loaded.');
  applySettings();
  // Compile every shader now, so the first shot of the first run doesn't hitch.
  renderer.compile(world.scene, world.camera);
  renderer.compile(gun.scene, gun.camera);
  show('menu');
  requestAnimationFrame(frame);
}

async function openPlaylist(i) {
  const before = playlist, p = playlists[i];
  if (!p) return;
  playlist = p;
  $('playlist').value = i;
  // An empty playlist still opens, so it can be edited; otherwise land on the first entry that can be played.
  let ok = !!sim && !p.items.length;
  for (const { name } of p.items.length ? [p.items[at().i], ...p.items.slice(0, 20)] : []) if ((ok = await select(name))) break;
  if (!ok) { playlist = before; $('playlist').value = playlists.indexOf(before); return; }
  drawList();
  return true;
}
const at = () => {
  const p = (progress[playlist.name] ??= { i: 0, n: 0 });
  if (p.i >= playlist.items.length) p.i = p.n = 0;
  return p;
};

let selecting;
async function select(name) {
  selecting = name;
  let sc;
  try {
    sc = await scenario(name);
    if (selecting !== name) return; // a newer click won
    newSim(sc);
  } catch (e) { console.error(e); warn(`Can't play "${name}". ${e.message}.`); return; }
  warn('');
  selected = name;
  drawMenu(sc);
  return true;
}

/** Load the current playlist entry, passing over any that can't be played. */
async function selectRun() {
  const run = at();
  for (; run.i < playlist.items.length; run.i++, run.n = 0) if (await select(playlist.items[run.i].name)) return true;
}

function newSim(sc) {
  sim = new Sim(sc);
  world.load(sim);
  prevYaw = sim.player.yaw; prevPitch = 0;
}

function facts(sc) {
  const w = sc.weapon, secs = sc.Timelimit / (sc.Timescale || 1), bots = sim.bots.length, lives = sim.bots.reduce((s, b) => s + b.lives, 0);
  return [
    ['Targets', lives < Infinity ? `${lives}, one at a time` : `${bots} at once`],
    ['Time', lives < Infinity ? 'Until cleared' : `${Math.round(secs)} s`],
    ...(w.Type === 'Hitscan' ? [] : [['Weapon', `${w.Type}, hits instantly here`]]),
    ['Fire', w.Category === 'FullyAuto' ? 'Hold' : 'Click'],
    ['Magazine', w.MagazineMax ? `${w.MagazineMax} rounds` : 'Unlimited'],
    ...(sc.player.MaxSpeed > 0 ? [['Movement', sc.player.JumpVelocity > 0 ? 'WASD, Space' : 'WASD']] : []),
  ];
}
const dl = (node, rows) => node.replaceChildren(...rows.map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));

/** What the list shows: search results from everywhere, or the open playlist. */
const shown = () => ($('search').value.trim() ? find($('search').value, names).map(name => ({ name, plays: 1 })) : playlist.items);
const searching = () => !!$('search').value.trim();

const ROWS = 300; // shortcut: longer lists are cut off here with a hint to search, virtualise if people want to scroll thousands
function drawList() {
  const run = at(), all = shown(), inList = !searching() && !playlist.group;
  $('list').replaceChildren(...all.slice(0, ROWS).map((s, i) => {
    const li = el('li'), b = el('button', '', { title: s.name }), best = bestOf(s.name);
    const done = !inList ? 0 : i < run.i ? 1 : i === run.i ? run.n / s.plays : 0;
    b.append(el('span', s.name), el('small', best ? fmt(best) : ''));
    if (done) b.append(Object.assign(el('i'), { style: `width:${done * 100}%` }));
    b.onclick = () => select(s.name);
    b.ondblclick = () => begin(false);
    li.dataset.name = s.name;
    li.append(b);
    return li;
  }));
  $('list-note').textContent = all.length > ROWS ? `Showing ${ROWS} of ${all.length.toLocaleString('en')}. Search to find the rest.`
    : all.length ? '' : searching() ? 'Nothing found. Try fewer words.' : 'This playlist is empty. Press Edit to add scenarios.';
  $('run').hidden = !inList || !all.length;
  $('run').textContent = run.i || run.n ? `Continue playlist (${run.i + 1} of ${playlist.items.length})` : 'Play whole playlist';
  $('edit-playlist').hidden = !desktop || !!playlist.group;
  markCurrent();
}
function markCurrent() {
  for (const li of $('list').children) li.ariaCurrent = li.dataset.name === selected;
  $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
}

function drawMenu(sc) {
  markCurrent();
  $('d-name').textContent = sc.Name;
  $('d-desc').textContent = sc.Description ?? '';
  $('d-by').textContent = sc.AuthorsTag ? `By ${sc.AuthorsTag}` : '';
  dl($('d-facts'), facts(sc));
  const h = history[sc.Name];
  $('d-best').textContent = h ? `Best ${fmt(bestOf(sc.Name))} over ${h.length} ${h.length === 1 ? 'run' : 'runs'}` : 'Not played yet';
  $('edit-scenario').hidden = !desktop || !sc.OpenAimTrain || !files[selected].startsWith('/library/');
}

// ---------------------------------------------------------------- playing
async function begin(asRun) {
  inRun = asRun;
  if (asRun && !(await selectRun())) return;
  restart();
}

function restart() {
  resumeAudio();
  newSim(sim.sc);
  gun.equip();
  Object.assign(keys, { w: 0, a: 0, s: 0, d: 0, space: 0 });
  counting = 3; lastBeat = 0;
  drawAmmo(true);
  show('playing');
  lock();
}

async function lock() {
  for (let tries = 0; tries < 8 && screen === 'playing' && !document.pointerLockElement; tries++) {
    try { await canvas.requestPointerLock({ unadjustedMovement: true }); return; }
    catch (e) {
      if (e.name === 'NotSupportedError') { await canvas.requestPointerLock(); return; }
      await new Promise(r => setTimeout(r, 200)); // Chromium refuses a re-lock for about a second after Esc
    }
  }
  if (!document.pointerLockElement && screen === 'playing') pause();
}

const pause = () => { sim.input.fire = false; show('paused'); };
function toMenu() {
  document.exitPointerLock();
  inRun = false;
  if (home === 'maker') { newSim(sim.sc); return show('maker'); }
  select(selected).then(() => { drawList(); show('menu'); });
}

function finish() {
  if (home === 'maker') { makerResult(`Last try: ${fmt(sim.score)} at ${pct(sim.accuracy)} accuracy.`); return toMenu(); }
  const { stats: s, sc } = sim, score = sim.score, before = bestOf(sc.Name), first = !history[sc.Name];
  record(sc.Name, { score, acc: sim.accuracy, at: Date.now() });
  document.exitPointerLock();
  const run = at(), item = playlist.items[run.i];
  let position = '';
  if (inRun) {
    position = `, run ${run.n + 1} of ${item.plays}`;
    if (++run.n >= item.plays) { run.i++; run.n = 0; }
    saveProgress();
  }
  const all = shown(), i = all.findIndex(x => x.name === selected);
  const next = inRun ? playlist.items[run.i] : all[(i + 1) % all.length];
  $('r-name').textContent = sc.Name + position;
  $('r-score').textContent = fmt(score);
  const best = score > before;
  $('r-delta').textContent = first ? 'First score' : best ? `New best, up ${fmt(score - before)}` : score === before ? 'Matched your best' : `${fmt(before - score)} below your best`;
  $('r-delta').className = best ? 'best' : '';
  dl($('r-stats'), [
    ['Accuracy', pct(sim.accuracy)],
    ['Hits', `${s.hits} of ${s.shots}`],
    s.kills ? ['Kills', s.kills] : ['Damage', fmt(s.damage)],
    ...(s.kills && s.ttk > 0.01 ? [['Average time to kill', (s.ttk / s.kills / sim.timescale).toFixed(2) + ' s']] : []),
    ...(s.heads ? [['Headshots', s.heads]] : []),
  ]);
  $('r-runs').textContent = 'Last runs: ' + history[sc.Name].slice(-8).map(r => fmt(r.score)).join(', ');
  $('r-next').textContent = !next ? 'Playlist finished' : next.name === selected ? 'Next run' : `Next: ${next.name}`;
  $('r-next').onclick = () => {
    if (!next) return toMenu();
    if (next.name === selected) return restart();
    (inRun ? selectRun() : select(next.name)).then(ok => ok && restart());
  };
  show('results');
  $('r-next').focus();
}

/** Turn simulation events into sound and effects. Runs right after each click as well as every frame. */
function drain() {
  const auto = sim.weapon.Category === 'FullyAuto';
  for (const e of sim.events.splice(0)) {
    if (e.type === 'shot') {
      play('shotSound', { gain: auto ? 0.32 : 0.6, gap: auto ? 0.085 : 0 });
      if (!auto || !(sim.stats.shots % Math.ceil(0.05 / sim.weapon.TimeBetweenShots))) {
        gun.shoot(auto);
        world.shot(e.point, e.normal, settings.gun ? gun.muzzleIn(world.camera) : V3(0, -14, -30), auto ? 0 : 1);
      }
    } else if (e.type === 'hit') {
      e.bot.flashed = auto ? 0.35 : 0.9;
      if (!sim.sc.BlockHitSounds || e.kill) play('hitSound', { gain: e.kill ? 1 : 0.8, rate: e.kill ? 1.18 : e.head ? 1.35 : 1, gap: auto && !e.kill ? 0.06 : 0 });
      if (!sim.sc.BlockHitMarkers) mark(e.kill ? 'kill' : e.head ? 'head' : '');
      if (e.kill) world.pop(e.bot);
    } else if (e.type === 'reload') gun.startReload(e.time);
    else if (e.type === 'end') return finish();
  }
  if (sim.reload <= 0 && gun.reload) gun.cancelReload();
  drawAmmo();
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(world.camera.quaternion).add(world.camera.position);

let markLife = 0;
function mark(kind) { $('hitmarker').setAttribute('class', kind); markLife = 1; }

// ---------------------------------------------------------------- input
const keys = { w: 0, a: 0, s: 0, d: 0, space: 0 };
const keyName = e => (e.code === 'Space' ? 'space' : e.code.replace('Key', '').toLowerCase());

document.addEventListener('mousemove', e => {
  if (screen !== 'playing' || !document.pointerLockElement) return;
  const k = degPerCount() * Math.PI / 180, p = sim.player;
  p.yaw -= e.movementX * k;
  p.pitch = Math.max(-1.553, Math.min(1.553, p.pitch - e.movementY * k));
});
document.addEventListener('mousedown', e => {
  if (screen !== 'playing' || e.button || !document.pointerLockElement) return;
  sim.input.fire = true;
  if (!counting) { sim.click(); drain(); }
});
addEventListener('mouseup', e => { if (!e.button && sim) sim.input.fire = false; });
addEventListener('keydown', e => {
  if (screen !== 'playing') return;
  const k = keyName(e);
  if (k in keys) keys[k] = 1;
  if (e.repeat) return;
  if (k === 'r' && !counting) { sim.startReload(); drain(); }
  if (k === 'f') restart();
  if (k === 'space' || k === 'tab') e.preventDefault();
});
addEventListener('keyup', e => { const k = keyName(e); if (k in keys) keys[k] = 0; });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && screen === 'playing') pause(); });
addEventListener('blur', () => { Object.keys(keys).forEach(k => (keys[k] = 0)); if (screen === 'playing') { document.exitPointerLock(); pause(); } });

$('playlist').onchange = e => openPlaylist(+e.target.value);
$('play').onclick = () => begin(false);
$('run').onclick = () => begin(true);
$('resume').onclick = () => { show('playing'); lock(); };
$('p-restart').onclick = $('r-again').onclick = restart;
$('search').oninput = drawList;
$('search').onkeydown = e => {
  if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); $('list').querySelector('button')?.focus(); if (e.key === 'Enter') $('list').querySelector('button')?.click(); }
  if (e.key === 'Escape') { $('search').value = ''; drawList(); }
};
$('list').onkeydown = e => {
  const li = document.activeElement.closest('li'), to = e.key === 'ArrowDown' ? li?.nextElementSibling : e.key === 'ArrowUp' ? li?.previousElementSibling ?? $('search') : null;
  if (to) { e.preventDefault(); (to.querySelector('button') ?? to).focus(); }
};
addEventListener('keydown', e => { if (e.ctrlKey && e.code === 'KeyF' && screen === 'menu') { e.preventDefault(); $('search').select(); } });

for (const id of ['folder', 'new-playlist', 'new-scenario']) $(id).hidden = !desktop; // the browser version can't write files
let adding = false;
$('folder').onclick = () => call('folder').then(() => { adding = true; }, e => warn(e.message));
addEventListener('focus', () => { if (adding && screen === 'menu' && !document.querySelector('dialog[open]')) { adding = false; refresh(playlist.name); } }); // pick up whatever was dropped in
const editing = p => editPlaylist({ playlist: p, names, has: n => !!files[n], done: name => { if (name) delete progress[name]; saveProgress(); return refresh(name); } });
$('new-playlist').onclick = () => editing(null);
$('edit-playlist').onclick = () => editing(playlist);
const making = form => {
  home = 'maker';
  openMaker({
    form, url: form && files[selected],
    preview: text => newSim(parseSce(text)),
    tryOut: () => begin(false),
    async done(name) { // saved, deleted (null) or cancelled (undefined)
      home = 'menu';
      if (name !== undefined) await refresh('My scenarios');
      if (name) await select(name);
      toMenu();
    },
  });
  show('maker');
};
$('new-scenario').onclick = () => making(null);
$('edit-scenario').onclick = () => { try { making(JSON.parse(sim.sc.OpenAimTrain)); } catch { home = 'menu'; warn('This scenario\'s maker settings are damaged, so it can\'t be edited.'); } };
$('p-quit').onclick = $('r-menu').onclick = toMenu;
$('open-settings').onclick = $('p-settings').onclick = () => $('settings').showModal();

// ---------------------------------------------------------------- settings
function buildSettings() {
  const form = $('settings').querySelector('form'), f = form.elements;
  f.game.append(...Object.keys(GAMES).map(g => el('option', g)));
  f.walls.append(...Object.keys(WALLS).map(g => el('option', g)));
  for (const [k, v] of Object.entries(settings)) if (f[k]) f[k][typeof v === 'boolean' ? 'checked' : 'value'] = v;
  form.oninput = e => {
    const i = e.target, k = i.name;
    if (k === 'game') { // same physical turn distance, expressed in the new game's numbers
      const deg = degPerCount();
      const { yaw, fov } = GAMES[settings.game = i.value];
      f.sens.value = settings.sens = +(yaw ? deg / yaw : 360 / deg / settings.dpi * 2.54).toPrecision(4);
      if (fov) f.fov.value = settings.fov = fov;
    } else if (i.type === 'checkbox') settings[k] = i.checked;
    else if (i.type === 'number') { if (i.validity.valid && i.value) settings[k] = +i.value; }
    else settings[k] = i.type === 'range' ? +i.value : i.value;
    saveSettings();
    applySettings();
  };
}

function applySettings() {
  for (const i of $('settings').querySelectorAll('input[type=range]')) i.parentElement.querySelector('output').textContent = i.name === 'volume' ? Math.round(i.value * 100) + '%' : i.name === 'fov' ? i.value + '°' : i.value;
  $('s-sens').textContent = GAMES[settings.game].yaw ? 'Sensitivity' : 'Centimetres per full turn';
  $('s-cm').textContent = `A full turn takes ${cm360().toFixed(1)} cm (${(cm360() / 2.54).toFixed(1)} in) of mouse movement.`;
  setVolume(settings.volume);
  $('h-fps').hidden = !settings.fps;
  $('crosshair').innerHTML = $('x-preview').innerHTML = crosshair();
  if (sim) world.applySettings();
}

function crosshair() {
  const { xLen: l, xGap: g, xThick: t, xColor: c, xDot, xOutline } = settings;
  const rects = l ? [[g, -t / 2, l, t], [-g - l, -t / 2, l, t], [-t / 2, g, t, l], [-t / 2, -g - l, t, l]] : [];
  if (xDot || !l) rects.push([-t / 2, -t / 2, t, t]);
  const draw = (o, fill) => rects.map(([x, y, w, h]) => `<rect x="${x - o}" y="${y - o}" width="${w + 2 * o}" height="${h + 2 * o}" fill="${fill}"/>`).join('');
  return (xOutline ? draw(1, '#000c') : '') + draw(0, c);
}

// ---------------------------------------------------------------- frame
const hud = {};
function text(id, v) { if (hud[id] !== v) $(id).textContent = hud[id] = v; }

function drawAmmo(force) {
  const n = sim.weapon.MagazineMax, key = `${sim.ammo}/${n}/${sim.reload > 0}`;
  if (!force && hud.ammo === key) return;
  hud.ammo = key;
  const box = $('h-ammo');
  box.hidden = !n;
  box.children[0].textContent = sim.reload > 0 ? 'Reloading' : sim.ammo;
  box.children[1].replaceChildren(...Array.from({ length: n > 40 ? 0 : n }, (_, i) => el('i', '', { className: i < sim.ammo ? '' : 'spent' })));
}

function drawHud() {
  const { sc, stats: s } = sim, lives = sim.bots.reduce((a, b) => a + b.lives, 0), left = sim.remaining / sim.timescale;
  if (lives < Infinity) {
    text('h-score', `${s.kills} / ${s.kills + lives}`);
    text('h-score-label', 'Targets');
    text('h-time', (sim.time / sim.timescale).toFixed(1));
    $('h-bar').style.transform = `scaleX(${s.kills / (s.kills + lives)})`;
  } else {
    text('h-score', fmt(sim.score));
    text('h-score-label', 'Score');
    text('h-time', left < 10 ? left.toFixed(1) : String(Math.ceil(left)));
    $('h-bar').style.transform = `scaleX(${sim.remaining / sc.Timelimit})`;
  }
  text('h-acc', s.shots ? pct(sim.accuracy) : '–');
}

function countdown(dt) {
  counting = Math.max(0, counting - dt * 1.7);
  const n = Math.ceil(counting);
  if (n !== lastBeat) {
    lastBeat = n;
    $('count').textContent = n || '';
    play('hitSound', { gain: n ? 0.35 : 0.6, rate: n ? 0.7 : 1.05 });
  }
}

let last = performance.now(), fpsT = 0, fpsN = 0, idle = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const cap = screen === 'playing' ? +settings.cap : 120; // menus don't need a pinned GPU
  if (cap && now - last < 1000 / cap - 0.3) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const p = sim.player, cam = world.camera;

  if (screen === 'playing') {
    if (counting) countdown(dt);
    else {
      sim.input.fwd = keys.w - keys.s;
      sim.input.right = keys.d - keys.a;
      sim.input.jump = !!keys.space;
      // Substeps sweep the aim across the frame, so a drill firing 100 times a second doesn't skip over targets.
      const n = Math.ceil(dt / 0.005), yaw = p.yaw, pitch = p.pitch;
      for (let i = 1; i <= n; i++) {
        p.yaw = prevYaw + (yaw - prevYaw) * i / n;
        p.pitch = prevPitch + (pitch - prevPitch) * i / n;
        sim.step(dt / n);
      }
      p.yaw = yaw; p.pitch = pitch;
    }
  } else if (screen === 'menu' || screen === 'maker') {
    idle += dt;
    sim.step(dt);
    sim.events.length = 0;
    if (sim.over) newSim(sim.sc);
  }

  const w = innerWidth, h = innerHeight, sc = sim.sc;
  if (canvas.width !== Math.floor(w * devicePixelRatio) || canvas.height !== Math.floor(h * devicePixelRatio)) {
    renderer.setPixelRatio(devicePixelRatio);
    renderer.setSize(w, h, false);
  }
  const fov = sc.LockFOVRange ? Math.min(sc.LockedFOVMax, Math.max(sc.LockedFOVMin, settings.fov)) : settings.fov;
  cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16) * 180 / Math.PI; // FOV is defined at 16:9, like the games it copies
  cam.aspect = gun.camera.aspect = w / h;
  cam.position.set(...sim.eye);
  cam.rotation.set(p.pitch, p.yaw, 0);
  if (screen === 'menu' || screen === 'maker') { // slow look around the live preview, shifted clear of the list panel
    const visible = Math.max(0.2, 1 - 400 / w);
    cam.setViewOffset(w, h, -w * (1 - visible) / 2, h * 0.1, w, h);
    cam.rotation.set(Math.sin(idle * 0.23) * 0.03, p.yaw + Math.sin(idle * 0.17) * 0.12, 0);
  } else cam.clearViewOffset();
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  gun.camera.updateProjectionMatrix();

  const active = screen === 'playing' ? dt : 0;
  gun.update(active, p.yaw - prevYaw, p.pitch - prevPitch, Math.hypot(p.vel[0], p.vel[2]) * sim.timescale);
  prevYaw = p.yaw; prevPitch = p.pitch;
  if (screen === 'playing') { drain(); if (screen === 'playing') drawHud(); }
  world.update(screen === 'paused' ? 0 : dt);

  renderer.clear();
  renderer.render(world.scene, cam);
  if (settings.gun && screen !== 'menu' && screen !== 'maker') { renderer.clearDepth(); renderer.render(gun.scene, gun.camera); }

  if (markLife > 0) {
    markLife = Math.max(0, markLife - dt * 5);
    $('hitmarker').style.opacity = screen === 'playing' ? Math.min(1, markLife * 1.6) : 0;
    $('hitmarker').style.transform = `scale(${1 + 0.35 * markLife})`;
  }
  fpsN++;
  if (now - fpsT > 500) { if (settings.fps) text('h-fps', `${Math.round(fpsN * 1000 / (now - fpsT))} fps`); fpsT = now; fpsN = 0; }
}

// Handle for scripted playtests and the devtools console.
window.__aim = { get sim() { return sim; }, get screen() { return screen; }, settings, select, begin, keys, frameCount: () => fpsN };
boot().catch(fail);
