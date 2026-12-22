import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const worker = read('sw.js').toString();
const listed = [...worker.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'\.\/([^']*)'/g)]
  .map((m) => m[1] || 'index.html');

test('every app file is available offline', () => {
  const inFolders = ['css', 'js', 'icons'].flatMap((dir) =>
    readdirSync(new URL(dir, root), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'))
      .map((path) => path.slice(path.lastIndexOf(`/${dir}/`) + 1)));
  assert.deepEqual([...listed].sort(), [...inFolders, 'index.html', 'manifest.webmanifest'].sort());
});

test('the offline version matches the app files', () => {
  const hash = createHash('sha256');
  for (const path of [...listed].sort()) {
    const data = read(path);
    hash.update(path).update(path.endsWith('.png') ? data : data.toString().replaceAll('\r\n', '\n'));
  }
  const expected = hash.digest('hex').slice(0, 12);
  const actual = worker.match(/VERSION = '([^']*)'/)[1];
  assert.equal(actual, expected, `App files changed. Set VERSION in sw.js to '${expected}'.`);
});
