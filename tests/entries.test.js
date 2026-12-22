import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newEntry, isBlank, snippet, finished, drafts, makeBackup, parseBackup, mergeEntries,
} from '../js/entries.js';

const sheet = {
  id: 's', title: 'Sheet', fields: [
    { id: 'a', label: 'A', prompt: 'A?', type: 'text' },
    { id: 'v', label: 'V', prompt: 'V?', type: 'choice', options: [{ value: 'yes', label: 'Yes' }] },
  ],
};
const at = (day) => new Date(Date.UTC(2026, 0, day));
const make = (day, extra = {}) => ({ ...newEntry(sheet, at(day)), answers: { a: 'hi' }, ...extra });

test('a new entry is a blank draft with its own copy of the questions', () => {
  const copy = structuredClone(sheet);
  const e = newEntry(copy, at(1));
  copy.fields[0].label = 'Changed';
  assert.equal(e.fields[0].label, 'A');
  assert.equal(e.status, 'draft');
  assert.ok(isBlank(e));
  assert.notEqual(e.id, newEntry(sheet).id);
});

test('whitespace counts as blank; a choice does not', () => {
  assert.ok(isBlank(make(1, { answers: { a: ' \n' } })));
  assert.ok(!isBlank(make(1, { answers: { v: 'yes' } })));
});

test('snippet is the first written answer', () => {
  assert.equal(snippet(make(1)), 'hi');
  assert.equal(snippet(make(1, { answers: { v: 'yes' } })), '');
});

test('lists split drafts from finished, newest first, and filter by star', () => {
  const f = (d, x) => make(d, { status: 'finished', finishedAt: at(d).toISOString(), ...x });
  const list = [f(1, { id: '1', starred: true }), f(3, { id: '3' }), make(2, { id: 'd' })];
  assert.deepEqual(finished(list).map((e) => e.id), ['3', '1']);
  assert.deepEqual(finished(list, { starredOnly: true }).map((e) => e.id), ['1']);
  assert.deepEqual(drafts(list).map((e) => e.id), ['d']);
});

test('a backup round-trips', () => {
  const list = [make(1), make(2, { status: 'finished', finishedAt: at(2).toISOString(), starred: true })];
  assert.deepEqual(parseBackup(makeBackup(list)), list);
});

test('wrong or damaged backups are refused with a readable message', () => {
  assert.throws(() => parseBackup('nope'), /isn't a Sheets backup/);
  assert.throws(() => parseBackup('null'), /isn't a Sheets backup/);
  assert.throws(() => parseBackup('{"entries":[]}'), /isn't a Sheets backup/);
  assert.throws(() => parseBackup('{"app":"sheets","version":2,"entries":[]}'), /newer version/);
  const good = JSON.parse(makeBackup([make(1)]));
  for (const damage of [
    { id: '' }, { status: 'x' }, { createdAt: 'x' }, { fields: null },
    { fields: [null] }, { answers: { a: 5 } }, { answers: null },
    { status: 'finished', finishedAt: null },
  ]) {
    const bad = { ...good, entries: [{ ...good.entries[0], ...damage }] };
    assert.throws(() => parseBackup(JSON.stringify(bad)), /damaged/, JSON.stringify(damage));
  }
});

test('merging keeps the most recently edited copy and never removes', () => {
  const old = make(1, { id: 'x' });
  const newer = { ...old, answers: { a: 'new' }, updatedAt: at(5).toISOString() };
  const extra = make(2, { id: 'y' });
  assert.deepEqual(mergeEntries([old], [newer, extra]), { toSave: [newer, extra], added: 1, updated: 1 });
  assert.deepEqual(mergeEntries([newer], [old, newer]), { toSave: [], added: 0, updated: 0 });
});
