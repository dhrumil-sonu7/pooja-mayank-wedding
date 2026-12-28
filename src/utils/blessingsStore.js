const DB_NAME = 'pooja-mayank-blessings-db';
const DB_VERSION = 1;
const STORE_NAME = 'blessings';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const SEEDED_BLESSINGS = [
  {
    id: 'seed-3',
    type: 'text',
    author: 'Dhrumil Somani (Sonu)',
    relation: 'Brother of the Bride',
    message:
      'From every childhood argument over the TV remote to watching you walk into the mandap, I have waited for this day. Keep laughing louder than the room, stay kind to each other, and welcome home, Mayank Jiju!',
    createdAt: Date.UTC(2026, 11, 22, 18, 15),
    isFeatured: true,
  },
  {
    id: 'seed-1',
    type: 'text',
    author: 'Purshottam & Swati Somani',
    relation: 'Parents of the Bride',
    message:
      'May Shree Ganeshji and Shreenathji always keep your home filled with patience, deep friendship, and quiet faith. Watching our Pooja walk beside Mayank makes our hearts fuller than words can hold.',
    createdAt: Date.UTC(2026, 11, 21, 14, 30),
    isFeatured: true,
  },
  {
    id: 'seed-2',
    type: 'text',
    author: 'Parimal & Swati Chokshi\nMehul Chokshi',
    relation: 'Family of the Groom',
    message:
      'With Shreenathji’s grace, two families now share one courtyard. Wishing Pooja and Mayank decades of warmth, easy laughter, and steady love.',
    createdAt: Date.UTC(2026, 11, 20, 10, 0),
    isFeatured: true,
  },
];

export async function loadAllBlessings() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const stored = (req.result || []).sort((a, b) => b.createdAt - a.createdAt);
        resolve([...stored, ...SEEDED_BLESSINGS]);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [...SEEDED_BLESSINGS];
  }
}

export async function saveBlessing(entry) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local IndexedDB quota or privacy-mode errors gracefully
  }
}

export async function deleteBlessing(id) {
  if (!id || String(id).startsWith('seed-')) return;
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
