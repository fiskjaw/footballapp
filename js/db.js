const DB_NAME = "matchdayDB";
const DB_VERSION = 1;
let db;

export function initDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      db = e.target.result;
      if (!db.objectStoreNames.contains("matches")) db.createObjectStore("matches", { keyPath: "id" });
      if (!db.objectStoreNames.contains("players")) db.createObjectStore("players", { keyPath: "id" });
    };
    req.onsuccess = e => { db = e.target.result; resolve(); };
    req.onerror = reject;
  });
}

// HELPER: Wraps IDBRequests in a Promise so we can 'await' them properly
function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const save = (store, val) => {
  const tx = db.transaction(store, "readwrite");
  return requestToPromise(tx.objectStore(store).put(val));
};

export const getAll = (store) => {
  const tx = db.transaction(store, "readonly");
  return requestToPromise(tx.objectStore(store).getAll());
};

export const remove = (store, id) => {
  const tx = db.transaction(store, "readwrite");
  return requestToPromise(tx.objectStore(store).delete(id));
};