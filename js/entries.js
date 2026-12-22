// Pure functions over entries. An entry carries its own copy of the sheet's
// questions, so rewording or removing a sheet never changes old entries.

export function newEntry(sheet, now = new Date()) {
  const time = now.toISOString();
  return {
    id: crypto.randomUUID(),
    sheetId: sheet.id,
    title: sheet.title,
    status: 'draft',
    starred: false,
    createdAt: time,
    updatedAt: time,
    finishedAt: null,
    fields: structuredClone(sheet.fields),
    answers: {},
  };
}

export const isBlank = (entry) =>
  entry.fields.every((f) => !(entry.answers[f.id] ?? '').trim());

export function snippet(entry) {
  const field = entry.fields.find((f) => f.type === 'text' && entry.answers[f.id]?.trim());
  return field ? entry.answers[field.id].trim() : '';
}

const newestFirst = (key) => (a, b) => (a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : 0);

export const finished = (entries, { starredOnly = false } = {}) =>
  entries
    .filter((e) => e.status === 'finished' && (!starredOnly || e.starred))
    .sort(newestFirst('finishedAt'));

export const drafts = (entries) =>
  entries.filter((e) => e.status === 'draft').sort(newestFirst('updatedAt'));

export const makeBackup = (entries, now = new Date()) =>
  JSON.stringify({ app: 'sheets', version: 1, exportedAt: now.toISOString(), entries }, null, 2);

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (data?.app !== 'sheets' || !Array.isArray(data.entries)) {
    throw new Error("This file isn't a Sheets backup.");
  }
  if (data.version !== 1) {
    throw new Error('This backup was made by a newer version of Sheets.');
  }
  try {
    return data.entries.map(readEntry);
  } catch {
    throw new Error('This backup is damaged, so nothing was restored.');
  }
}

function need(ok) {
  if (!ok) throw new Error('damaged');
}

function text(value, { allowEmpty = false } = {}) {
  need(typeof value === 'string' && (allowEmpty || value));
  return value;
}

const time = (value) => new Date(text(value)).toISOString();

function readField(f) {
  need(['text', 'choice'].includes(f.type));
  const field = { id: text(f.id), label: text(f.label), type: f.type, prompt: text(f.prompt) };
  if (f.type === 'choice') {
    field.options = f.options.map((o) => ({
      value: text(o.value),
      label: text(o.label),
      ...(o.detail === undefined ? {} : { detail: text(o.detail) }),
    }));
  }
  return field;
}

function readEntry(e) {
  need(['draft', 'finished'].includes(e.status));
  need(e.answers && typeof e.answers === 'object');
  const fields = e.fields.map(readField);
  return {
    id: text(e.id),
    sheetId: text(e.sheetId),
    title: text(e.title),
    status: e.status,
    starred: e.starred === true,
    createdAt: time(e.createdAt),
    updatedAt: time(e.updatedAt),
    finishedAt: e.status === 'finished' ? time(e.finishedAt) : null,
    fields,
    answers: Object.fromEntries(
      fields
        .filter((f) => Object.hasOwn(e.answers, f.id))
        .map((f) => [f.id, text(e.answers[f.id], { allowEmpty: true })]),
    ),
  };
}

export function mergeEntries(current, incoming) {
  const known = new Map(current.map((e) => [e.id, e]));
  const toSave = incoming.filter(
    (e) => !known.has(e.id) || e.updatedAt > known.get(e.id).updatedAt,
  );
  const updated = toSave.filter((e) => known.has(e.id)).length;
  return { toSave, added: toSave.length - updated, updated };
}
