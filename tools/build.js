// Builds the Windows download, dist/OpenAimTrain.zip, and the same app unzipped in dist/OpenAimTrain.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { packager } from '@electron/packager';

const APP = 'dist/OpenAimTrain', KEPT = 'dist/library-kept';
const [built] = await packager({
  dir: '.', out: 'dist', name: 'OpenAimTrain', platform: 'win32', arch: 'x64', overwrite: true, asar: false,
  ignore: [/^\/(dist|tests|tools|docs|library|\.git)($|\/)/, /^\/(README\.md|package-lock\.json|\.gitignore|\.gitattributes)$/, /^\/src\/desktop\/web\.js$/, /^\/node_modules\/(?!three)/,
    /^\/node_modules\/three\/(src|examples\/(?!jsm)|build\/three\.(cjs|webgpu|tsl))/],
});

// 640 MB of text becomes about 40.
const community = path.join(built, 'resources/app/assets/scenarios/community');
for (const f of fs.readdirSync(community)) {
  const file = path.join(community, f);
  fs.writeFileSync(file + '.gz', zlib.gzipSync(fs.readFileSync(file)));
  fs.rmSync(file);
}
fs.writeFileSync(path.join(built, 'README.txt'), 'Run OpenAimTrain.exe to play. Keep it in this folder.\r\n\r\nTo add your own scenarios and playlists, press "Open my files" in the app.\r\nThey are kept in the library folder here. To update, move that folder to the new version.\r\n');

// Anything made while playing the last build is set aside, left out of the zip, then put back.
if (fs.existsSync(`${APP}/library`)) fs.renameSync(`${APP}/library`, KEPT);
fs.rmSync(APP, { recursive: true, force: true });
fs.renameSync(built, APP);
fs.rmSync('dist/OpenAimTrain.zip', { force: true });
execFileSync(`${process.env.SystemRoot}\\System32\\tar.exe`, ['-a', '-cf', 'OpenAimTrain.zip', 'OpenAimTrain'], { cwd: 'dist' });
if (fs.existsSync(KEPT)) fs.renameSync(KEPT, `${APP}/library`);
console.log(`dist/OpenAimTrain.zip  ${(fs.statSync('dist/OpenAimTrain.zip').size / 1e6).toFixed(0)} MB`);
