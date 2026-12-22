// Entries live in IndexedDB on this device only.
// The name is prefixed because other sites on the same github.io address share storage.
const DB = 'sheets-app';
const STORE = 'entries';
let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => { opening = null; };
      db.onversionchange = () => { db.close(); opening = null; };
      resolve(db);
    };
    req.onerror = () => { opening = null; reject(req.error); };
  });
  return opening;
}

async function attempt(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onabort = () => reject(tx.error);
  });
}

// Phones can drop the connection while the app is in the background, so retry once.
async function run(mode, work) {
  try {
    return await attempt(mode, work);
  } catch (err) {
    if (err?.name === 'QuotaExceededError') throw err;
    opening = null;
    return attempt(mode, work);
  }
}

export const all = () => run('readonly', (s) => s.getAll());
export const get = (id) => run('readonly', (s) => s.get(id));
export const remove = (id) => run('readwrite', (s) => { s.delete(id); });

export function put(entry) {
  const copy = structuredClone(entry);
  return run('readwrite', (s) => { s.put(copy); });
}

export const putMany = (entries) =>
  run('readwrite', (s) => { entries.forEach((e) => s.put(e)); });
