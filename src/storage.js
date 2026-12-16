// Gallery photos, kept only on this device (IndexedDB, in the browser). Nothing is uploaded.
// Each photo: { id, date, customer, dataUrl }. Only the newest MAX_PHOTOS are kept.
// Every function fails softly: if storage is not available (e.g. private browsing), the game
// simply has no gallery instead of breaking.
const DB_NAME = 'ice-cream-party';
const STORE = 'photos';
export const MAX_PHOTOS = 50;

let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no IndexedDB')); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
}

// Run fn(store) in a transaction; resolves with fn's request result (if any) when it completes.
async function withStore(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function listPhotos() {
  try {
    const all = await withStore('readonly', (s) => s.getAll());
    return (all || []).sort((a, b) => b.id - a.id); // newest first
  } catch (e) { return []; }
}

export async function savePhoto(dataUrl, customer) {
  try {
    await withStore('readwrite', (s) => s.add({ date: Date.now(), customer, dataUrl }));
    const keys = await withStore('readonly', (s) => s.getAllKeys());
    const extra = (keys || []).sort((a, b) => a - b).slice(0, Math.max(0, keys.length - MAX_PHOTOS));
    if (extra.length) await withStore('readwrite', (s) => { extra.forEach((k) => s.delete(k)); return null; });
    return true;
  } catch (e) { return false; }
}

export async function countPhotos() {
  try { return (await withStore('readonly', (s) => s.count())) || 0; } catch (e) { return 0; }
}

export async function clearPhotos() {
  try { await withStore('readwrite', (s) => s.clear()); return true; } catch (e) { return false; }
}
