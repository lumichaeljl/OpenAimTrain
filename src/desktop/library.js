// Everything that touches the disk: the app's own files, and the player's library of scenarios, playlists and sounds.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../..');
/** The player's files: `library` in the project folder, or beside OpenAimTrain.exe in the packaged app. */
const packaged = path.basename(path.dirname(ROOT)) === 'resources';
export const LIBRARY = path.resolve(process.env.OPENAIMTRAIN_LIBRARY ?? path.join(ROOT, packaged ? '../../library' : 'library'));
const EXT = { Scenarios: '.sce', Playlists: '.json' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg' };

/** Path as listed in library.json to file path, or null when it points outside the folders the app may read. */
function locate(pathname) {
  const [, top, ...rest] = pathname.split('/');
  const base = top === 'library' ? LIBRARY : ['src', 'assets', 'node_modules'].includes(top) ? path.join(ROOT, top) : null;
  const file = base && path.join(base, ...rest);
  return file?.startsWith(base + path.sep) ? file : null;
}

/** {type, body} for a URL path, or null. */
export function serve(pathname) {
  if (pathname === '/library.json') return { type: TYPES['.json'], body: JSON.stringify(listing()) };
  const file = locate(pathname === '/' ? '/src/ui/index.html' : decodeURIComponent(pathname));
  const is = f => fs.statSync(f, { throwIfNoEntry: false })?.isFile();
  if (!file || !(is(file) || is(file + '.gz'))) return null;
  return { type: TYPES[path.extname(file)] ?? 'text/plain', body: is(file) ? fs.readFileSync(file) : zlib.gunzipSync(fs.readFileSync(file + '.gz')) };
}

/** Everything there is to play. On a name clash the first scenario wins, so the player's own come first. The packaged app stores scenarios gzipped. */
function listing() {
  const ls = (dir, url, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }) : [])
    .map(f => f.replace(/\.gz$/, '')).filter(f => f.toLowerCase().endsWith(ext)).map(f => url + f.replaceAll('\\', '/'));
  const mine = kind => ls(path.join(LIBRARY, kind), `/library/${kind}/`, EXT[kind]);
  const ours = dir => ls(path.join(ROOT, 'assets', dir), `/assets/${dir}/`, dir === 'playlists' ? '.json' : '.sce');
  return { playlists: [...ours('playlists'), ...mine('Playlists')], scenarios: [...mine('Scenarios'), ...ours('scenarios/starter'), ...ours('scenarios/community')] };
}

export function makeFolders() {
  for (const d of ['Scenarios', 'Playlists', 'Sounds']) fs.mkdirSync(path.join(LIBRARY, d), { recursive: true });
}

/** Path of a file the player may change; shipped files are read-only. */
export function own(url) {
  const file = url?.startsWith('/library/') && locate(url);
  if (!file || !fs.existsSync(file)) throw new Error('That file is not in your library.');
  return file;
}

/** Write a scenario or playlist. `replaces` is the URL being edited; returns [new URL, old file to throw away or null]. */
export function save({ kind, name, text, replaces }) {
  name = String(name).trim();
  if (!Object.hasOwn(EXT, kind) || typeof text !== 'string') throw new Error('Nothing to save.');
  if (!name) throw new Error('Give it a name first.');
  if (name.length > 100 || /[<>:"/\\|?*\x00-\x1f]|\.$/.test(name) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))
    throw new Error('That name can\'t be used for a file. Avoid < > : " / \\ | ? * and a full stop at the end.');
  makeFolders();
  const old = replaces ? own(replaces) : null, file = path.join(LIBRARY, kind, name + EXT[kind]);
  const same = old?.toLowerCase() === file.toLowerCase();
  if (!same && fs.existsSync(file)) throw new Error(`You already have one called "${name}".`);
  fs.writeFileSync(file + '.new', text); // written aside first, so a crash can't leave half a file
  fs.renameSync(file + '.new', file);
  return [`/library/${kind}/${name}${EXT[kind]}`, same ? null : old];
}
