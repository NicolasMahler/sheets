import test from 'node:test';
import assert from 'node:assert/strict';
import { sheets } from '../js/sheets/index.js';

test('every sheet is complete and has unique ids', () => {
  assert.equal(new Set(sheets.map((s) => s.id)).size, sheets.length);
  for (const s of sheets) {
    assert.ok(s.id && s.title && s.summary && s.fields.length);
    assert.equal(new Set(s.fields.map((f) => f.id)).size, s.fields.length);
    for (const f of s.fields) {
      assert.ok(f.id && f.label && f.prompt);
      assert.ok(['text', 'choice'].includes(f.type));
      if (f.type === 'choice') assert.ok(f.options.length > 1);
    }
  }
});

test('Courtroom Trial has its five parts in order', () => {
  const trial = sheets.find((s) => s.id === 'courtroom-trial');
  assert.deepEqual(trial.fields.map((f) => f.id),
    ['accusation', 'prosecution', 'defense', 'verdict', 'fairer-view']);
});

test('ABC Sheet has its nine parts in order', () => {
  const abc = sheets.find((s) => s.id === 'abc');
  assert.deepEqual(abc.fields.map((f) => f.label), [
    'Situation', 'Belief', 'Consequence', 'Natural emotions', 'Enhanced emotions',
    'Evidence against', 'Missing information', 'All-or-nothing words', 'Possible or certain',
  ]);
});
