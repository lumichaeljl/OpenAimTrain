// Saving, listing and reading files, against a throwaway library folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const dir = process.env.OPENAIMTRAIN_LIBRARY = fs.mkdtempSync(path.join(os.tmpdir(), 'openaimtrain-'));
const { own, save, serve } = await import('../src/desktop/library.js');
const { find } = await import('../src/ui/common.js');
const { cm360, degPerCount, settings, GAMES } = await import('../src/ui/settings.js');
test.after(() => fs.rmSync(dir, { recursive: true }));
const list = () => JSON.parse(serve('/library.json').body);

test('save, list, rename and overwrite', () => {
  const [a, none] = save({ kind: 'Scenarios', name: ' My 100% #1 ', text: 'x' });
  assert.deepEqual([a, none], ['/library/Scenarios/My 100% #1.sce', null]);
  assert.equal(String(serve(a.split('/').map(encodeURIComponent).join('/')).body), 'x');
  assert.equal(path.basename(own(a)), 'My 100% #1.sce');
  assert.ok(list().scenarios.indexOf(a) < list().scenarios.findIndex(f => f.startsWith('/assets/')), 'own files come first');
  assert.throws(() => save({ kind: 'Scenarios', name: 'my 100% #1', text: 'y' }), /already have/);
});

test('names that cannot be files are refused', () => {
  for (const name of ['', '  ', '../x', 'a/b', 'a\\b', 'CON', 'nul.txt', 'a:b', 'dot.', 'x'.repeat(101)]) assert.throws(() => save({ kind: 'Playlists', name, text: '' }), Error, name);
  assert.throws(() => save({ kind: '__proto__', name: 'a', text: '' }));
});

test('nothing outside the app and library folders can be read or changed', () => {
  for (const u of ['/package.json', '/.git/config', '/src/../package.json', '/library/..%2f..%2fx', '/library/%2e%2e/x', '/src/%2e%2e%5cpackage.json', '/etc/passwd']) assert.equal(serve(u), null, u);
  for (const u of ['/assets/gun.glb', '/library/../x', '/library/none.sce', null]) assert.throws(() => own(u), /not in your library/);
  assert.ok(serve('/'));
});

test('editing a file saves over it, and a new name hands back the old one', () => {
  const [a] = save({ kind: 'Playlists', name: 'One', text: '1' });
  assert.equal(save({ kind: 'Playlists', name: 'one', text: '2', replaces: a })[1], null);
  assert.equal(save({ kind: 'Playlists', name: 'Two', text: '3', replaces: a })[1], own(a));
});

test('every shipped scenario is listed, and gzipped ones open the same', () => {
  const { scenarios, playlists } = list();
  assert.ok(scenarios.filter(f => f.startsWith('/assets/scenarios/community/')).length > 6000);
  assert.equal(playlists[0], '/assets/playlists/Starter.json');
  fs.mkdirSync(path.join(dir, 'Scenarios'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'Scenarios', 'Z.sce.gz'), zlib.gzipSync('hello'));
  assert.ok(list().scenarios.includes('/library/Scenarios/Z.sce'));
  assert.equal(String(serve('/library/Scenarios/Z.sce').body), 'hello');
});

test('search matches every word, best matches first', () => {
  const names = ['Wide Wall 6', '1wall 6targets', 'Tracking Wall', 'wall6 small'];
  assert.deepEqual(find('wall 6', names), ['Wide Wall 6', '1wall 6targets', 'wall6 small']);
  assert.deepEqual(find('WALL', names)[0], 'wall6 small');
  assert.deepEqual(find('zzz', names), []);
});

test('every game gives the same turn for the same cm per 360', () => {
  Object.assign(settings, { dpi: 800, game: 'CS2', sens: 1 });
  const cm = cm360();
  assert.ok(Math.abs(cm - 51.95) < 0.01, `${cm}`);
  for (const [game, { yaw }] of Object.entries(GAMES)) {
    const deg = 0.022;
    Object.assign(settings, { game, sens: yaw ? deg / yaw : cm });
    assert.ok(Math.abs(degPerCount() - deg) < 1e-9, game);
  }
});
