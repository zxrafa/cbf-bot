import type {
  AdminAccount,
  Club,
  DatabaseBackup,
  NewsItem,
  Player,
  SiteSettings,
} from '../types/wfcl';

const DB_NAME = 'cbf_official_portal_db';
const DB_VERSION = 2;

export const STORES = {
  SITE_SETTINGS: 'site_settings',
  ADMINS: 'admins',
  NEWS: 'news',
  CLUBS: 'clubs',
  PLAYERS: 'players',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORES.SITE_SETTINGS)) {
        db.createObjectStore(STORES.SITE_SETTINGS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.ADMINS)) {
        const adminStore = db.createObjectStore(STORES.ADMINS, { keyPath: 'id' });
        adminStore.createIndex('username', 'username', { unique: true });
      }

      if (!db.objectStoreNames.contains(STORES.NEWS)) {
        const newsStore = db.createObjectStore(STORES.NEWS, { keyPath: 'id' });
        newsStore.createIndex('publishedAt', 'publishedAt', { unique: false });
        newsStore.createIndex('category', 'category', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.CLUBS)) {
        const clubsStore = db.createObjectStore(STORES.CLUBS, { keyPath: 'id' });
        clubsStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.PLAYERS)) {
        const playersStore = db.createObjectStore(STORES.PLAYERS, { keyPath: 'id' });
        playersStore.createIndex('clubId', 'clubId', { unique: false });
        playersStore.createIndex('position', 'position', { unique: false });
      }

      // Migrate v1 visual defaults cleanly to v2 Vice Sunset identity while preserving user data
      if (event.oldVersion > 0 && event.oldVersion < 2 && request.transaction) {
        const settingsStore = request.transaction.objectStore(STORES.SITE_SETTINGS);
        settingsStore.clear();
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB database.'));
    };
  });

  return dbPromise;
}

export async function dbGet<T>(storeName: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error(`Failed to read from ${storeName}`));
  });
}

export async function dbGetAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed to list ${storeName}`));
  });
}

export async function dbPut<T>(storeName: StoreName, value: T): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value);
    req.onsuccess = () => resolve(value);
    req.onerror = () => reject(req.error ?? new Error(`Failed to write to ${storeName}`));
  });
}

export async function dbDelete(storeName: StoreName, key: IDBValidKey): Promise<void> {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error(`Failed to delete from ${storeName}`));
  });
}

export async function exportFullBackup(): Promise<DatabaseBackup> {
  const [settings, admins, news, clubs, players] = await Promise.all([
    dbGet<SiteSettings>(STORES.SITE_SETTINGS, 'default'),
    dbGetAll<AdminAccount>(STORES.ADMINS),
    dbGetAll<NewsItem>(STORES.NEWS),
    dbGetAll<Club>(STORES.CLUBS),
    dbGetAll<Player>(STORES.PLAYERS),
  ]);

  if (!settings) {
    throw new Error('Site settings record not found.');
  }

  return {
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    site_settings: settings,
    admins,
    news,
    clubs,
    players,
  };
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function validateBackupPayload(raw: unknown): DatabaseBackup {
  if (!isObject(raw)) {
    throw new Error('Invalid backup format.');
  }
  if (!isObject(raw.site_settings) || raw.site_settings.id !== 'default') {
    throw new Error('Missing or invalid site_settings in backup.');
  }
  if (!Array.isArray(raw.admins) || raw.admins.length === 0) {
    throw new Error('Backup must contain at least one administrator account.');
  }
  if (!Array.isArray(raw.news) || !Array.isArray(raw.clubs) || !Array.isArray(raw.players)) {
    throw new Error('Backup collections (news, clubs, players) must be arrays.');
  }

  const hasSuperAdmin = (raw.admins as AdminAccount[]).some(
    (a) =>
      isObject(a) &&
      a.active === true &&
      a.role === 'super_admin' &&
      a.permissions?.manageAdmins === true
  );
  if (!hasSuperAdmin) {
    throw new Error('Backup must contain at least one active Super Admin.');
  }

  return raw as unknown as DatabaseBackup;
}

export async function importFullBackup(backup: DatabaseBackup): Promise<void> {
  const validated = validateBackupPayload(backup);
  const db = await openDatabase();

  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [STORES.SITE_SETTINGS, STORES.ADMINS, STORES.NEWS, STORES.CLUBS, STORES.PLAYERS],
      'readwrite'
    );

    tx.objectStore(STORES.SITE_SETTINGS).clear();
    tx.objectStore(STORES.SITE_SETTINGS).put(validated.site_settings);

    const adminStore = tx.objectStore(STORES.ADMINS);
    adminStore.clear();
    for (const admin of validated.admins) {
      adminStore.put(admin);
    }

    const newsStore = tx.objectStore(STORES.NEWS);
    newsStore.clear();
    for (const item of validated.news) {
      newsStore.put(item);
    }

    const clubsStore = tx.objectStore(STORES.CLUBS);
    clubsStore.clear();
    for (const club of validated.clubs) {
      clubsStore.put(club);
    }

    const playersStore = tx.objectStore(STORES.PLAYERS);
    playersStore.clear();
    for (const player of validated.players) {
      playersStore.put(player);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to import backup.'));
    tx.onabort = () => reject(tx.error ?? new Error('Backup import aborted.'));
  });
}
