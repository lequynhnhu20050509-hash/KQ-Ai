const DB_NAME = 'KQAI_Storage';
const STORE_NAME = 'files';
const MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export interface StoredFile {
  id: string;
  name: string;
  blob: Blob;
  timestamp: number;
}

export const saveFile = async (file: StoredFile) => {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(file);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const cleanupOldFiles = async () => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const now = Date.now();

    const request = store.openCursor();
    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest).result as IDBCursorWithValue;
      if (cursor) {
        if (now - cursor.value.timestamp > MAX_AGE_MS) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
  } catch (e) {
    console.error("Failed to cleanup old files", e);
  }
};
