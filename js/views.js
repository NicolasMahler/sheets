import { sheets } from './sheets/index.js';
import * as store from './store.js';
import {
  newEntry, isBlank, snippet, finished, drafts, makeBackup, parseBackup, mergeEntries,
} from './entries.js';
import { el, fit, confirmBox, day, dayAndTime } from './dom.js';

const EXPORTED = 'sheets-app:last-export';
// Moves on after a save or delete, unless the person has already left that screen.
const go = (from, hash) => { if (from.isConnected) location.replace(hash); };
const link = (route, id) => `#/${route}/${encodeURIComponent(id)}`;

const top = (href, label, right = '') =>
  el('div', { class: 'top' }, el('a', { href }, `← ${label}`), right);
const heading = (text) => el('h1', { tabindex: '-1' }, text);
const row = (href, title, detail, mark) =>
  el('li', {}, el('a', { class: 'row', href },
    el('span', { class: 'row-text' },
      el('span', { class: 'row-title' }, title),
      detail && el('span', { class: 'row-detail' }, detail)),
    el('span', { class: 'mark', 'aria-hidden': 'true' }, mark ?? '›')));

export async function home() {
  const open = drafts(await store.all());
  return [
    el('div', { class: 'top' }, heading('Sheets'), el('a', { href: '#/settings' }, 'Settings')),
    open.length > 0 && [
      el('h2', {}, 'Unfinished'),
      el('ul', { class: 'rows' }, open.map((e) =>
        row(link('edit', e.id), e.title,
          [`Started ${day(e.createdAt)}`, snippet(e)].filter(Boolean).join(' · ')))),
    ],
    el('h2', {}, 'Start a sheet'),
    el('ul', { class: 'rows' }, sheets.map((s) => row(link('new', s.id), s.title, s.summary))),
    el('ul', { class: 'rows apart' }, row('#/history', 'History')),
  ];
}

export function create(sheetId) {
  const sheet = sheets.find((s) => s.id === sheetId);
  return sheet ? form(newEntry(sheet)) : missing();
}

export async function edit(id) {
  const entry = await store.get(id);
  return entry ? form(entry) : missing();
}

function form(entry) {
  const draft = entry.status === 'draft';
  const status = el('span', { 'aria-live': 'polite' });
  const error = el('p', { class: 'error', 'aria-live': 'polite' });
  let latest = 0;
  let removed = false;

  // Saves on every change. A draft with nothing in it is not kept.
  async function save() {
    if (removed) return false;
    const turn = ++latest;
    entry.updatedAt = new Date().toISOString();
    error.textContent = '';
    const blankDraft = entry.status === 'draft' && isBlank(entry);
    const address = blankDraft ? link('new', entry.sheetId) : link('edit', entry.id);
    if (draft && error.isConnected && location.hash !== address) history.replaceState(null, '', address);
    try {
      await (blankDraft ? store.remove(entry.id) : store.put(entry));
      if (turn === latest) status.textContent = blankDraft ? '' : 'Saved';
      return true;
    } catch {
      status.textContent = 'Not saved';
      error.textContent = "Your last change couldn't be saved. Copy your text somewhere safe before leaving this page.";
      return false;
    }
  }

  async function finish() {
    if (isBlank(entry)) {
      error.textContent = 'Fill in at least one part first.';
      return;
    }
    const before = { status: entry.status, finishedAt: entry.finishedAt };
    if (draft) Object.assign(entry, { status: 'finished', finishedAt: new Date().toISOString() });
    if (await save()) {
      navigator.storage?.persist?.().catch(() => {});
      go(error, link('entry', entry.id));
    } else {
      Object.assign(entry, before);
    }
  }

  async function discard() {
    if (!await confirmBox('Delete this draft? This can\'t be undone.', 'Delete')) return;
    removed = true;
    try {
      await store.remove(entry.id);
      go(error, '#/');
    } catch {
      removed = false;
      error.textContent = "The draft couldn't be deleted. Try again.";
    }
  }

  return [
    top(draft ? '#/' : link('entry', entry.id), draft ? 'Sheets' : 'Back', status),
    heading(entry.title),
    entry.fields.map((f) => (f.type === 'choice' ? choice : textBox)(f, entry, save)),
    error,
    el('button', { type: 'button', class: 'main', onclick: finish }, draft ? 'Finish' : 'Done'),
    draft && el('button', { type: 'button', class: 'quiet', onclick: discard }, 'Delete draft'),
  ];
}

function textBox(field, entry, save) {
  const area = el('textarea', {
    id: `f-${field.id}`, 'aria-describedby': `p-${field.id}`, rows: 2,
    oninput: () => {
      entry.answers[field.id] = area.value;
      fit(area);
      save();
    },
  });
  area.value = entry.answers[field.id] ?? '';
  return el('section', { class: 'part' },
    el('h2', {}, el('label', { for: area.id }, field.label)),
    el('p', { id: `p-${field.id}` }, field.prompt),
    area);
}

function choice(field, entry, save) {
  const buttons = field.options.map((o) => el('button', {
    type: 'button',
    'aria-pressed': String(entry.answers[field.id] === o.value),
    onclick: () => {
      const picked = entry.answers[field.id] === o.value ? '' : o.value;
      entry.answers[field.id] = picked;
      buttons.forEach((b, i) =>
        b.setAttribute('aria-pressed', String(field.options[i].value === picked)));
      save();
    },
  }, o.label, o.detail && el('small', {}, o.detail)));
  return el('section', { class: 'part', role: 'group', 'aria-labelledby': `l-${field.id}` },
    el('h2', { id: `l-${field.id}` }, field.label),
    el('p', {}, field.prompt),
    el('div', { class: 'pair' }, buttons));
}

export async function pastSheets(starredOnly) {
  const list = finished(await store.all(), { starredOnly });
  const tab = (href, label, on) => el('a', { href, 'aria-current': on && 'page' }, label);
  return [
    top('#/', 'Sheets'),
    heading('History'),
    el('nav', { class: 'pair tabs', 'aria-label': 'Filter' },
      tab('#/history', 'All', !starredOnly), tab('#/starred', 'Starred', starredOnly)),
    list.length
      ? el('ul', { class: 'rows' }, list.map((e) =>
        row(link('entry', e.id), `${e.title} · ${day(e.finishedAt)}`, snippet(e),
          e.starred ? '★' : '›')))
      : el('p', { class: 'empty' }, starredOnly
        ? 'Star a finished sheet to find it here for therapy.'
        : 'Finished sheets will show up here.'),
  ];
}

export async function entry(id) {
  const e = await store.get(id);
  if (!e) return missing();
  const error = el('p', { class: 'error', 'aria-live': 'polite' });
  const starText = () => (e.starred ? '★ Starred' : '☆ Star');
  const star = el('button', { type: 'button', onclick: async () => {
    const next = { ...e, starred: !e.starred, updatedAt: new Date().toISOString() };
    try {
      await store.put(next);
      Object.assign(e, next);
      star.textContent = starText();
      error.textContent = '';
    } catch {
      error.textContent = "The star couldn't be saved. Try again.";
    }
  } }, starText());

  async function discard() {
    if (!await confirmBox('Delete this sheet? This can\'t be undone.', 'Delete')) return;
    try {
      await store.remove(e.id);
      go(error, '#/history');
    } catch {
      error.textContent = "The sheet couldn't be deleted. Try again.";
    }
  }

  return [
    top('#/history', 'History', star),
    heading(e.title),
    el('p', { class: 'when' }, dayAndTime(e.finishedAt ?? e.updatedAt)),
    e.fields.map((f) => {
      const value = e.answers[f.id] ?? '';
      const option = f.options?.find((o) => o.value === value);
      const shown = option
        ? [option.label, option.detail].filter(Boolean).join(': ')
        : value.trim();
      return el('section', { class: 'part' },
        el('h2', {}, f.label),
        el('p', {}, f.prompt),
        el('div', { class: shown ? 'answer' : 'answer blank' }, shown || 'Left blank'));
    }),
    error,
    el('div', { class: 'pair' },
      el('a', { class: 'button', href: link('edit', e.id) }, 'Edit'),
      el('button', { type: 'button', onclick: discard }, 'Delete')),
  ];
}

export async function settings() {
  const result = el('p', { 'aria-live': 'polite' });
  const last = el('p', { class: 'when' });
  const showLast = () => {
    const time = localStorage.getItem(EXPORTED);
    last.textContent = time ? `Last backup: ${dayAndTime(time)}` : 'No backup yet.';
  };
  showLast();

  async function save() {
    result.textContent = '';
    try {
      const name = `sheets-backup-${new Date().toLocaleDateString('sv')}.json`;
      const file = new File([makeBackup(await store.all())], name, { type: 'application/json' });
      const touch = matchMedia('(pointer: coarse)').matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const url = URL.createObjectURL(file);
        el('a', { href: url, download: name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
      localStorage.setItem(EXPORTED, new Date().toISOString());
      showLast();
    } catch (err) {
      if (err?.name !== 'AbortError') result.textContent = "The backup couldn't be made. Try again.";
    }
  }

  const picker = el('input', { type: 'file', id: 'restore', accept: '.json,application/json',
    onchange: async () => {
      const [file] = picker.files;
      if (!file) return;
      try {
        const incoming = parseBackup(await file.text());
        const { toSave, added, updated } = mergeEntries(await store.all(), incoming);
        await store.putMany(toSave);
        result.textContent = toSave.length
          ? `Restored. ${added} added, ${updated} updated.`
          : 'Everything in this backup is already here.';
      } catch (err) {
        result.textContent = err instanceof Error && !(err instanceof DOMException)
          ? err.message : "The backup couldn't be restored. Nothing was changed.";
      }
      picker.value = '';
    } });

  return [
    top('#/', 'Sheets'),
    heading('Settings'),
    el('section', { class: 'part' },
      el('h2', {}, 'Back up'),
      el('p', {}, 'Your sheets exist only on this device. A backup is a readable file with everything in it, so keep it somewhere private.'),
      last,
      el('button', { type: 'button', class: 'main', onclick: save }, 'Save a backup')),
    el('section', { class: 'part' },
      el('h2', {}, el('label', { for: 'restore' }, 'Restore')),
      el('p', {}, 'Adds the sheets from a backup to the ones here. If a sheet is in both, the most recently edited copy is kept.'),
      picker),
    result,
  ];
}

export const missing = () => [
  top('#/', 'Sheets'),
  heading('Not found'),
  el('p', {}, 'This sheet is no longer here.'),
];
