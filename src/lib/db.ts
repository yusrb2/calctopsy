import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  CalctopsyDataset,
  CurrencyRates,
  NotebookSheet,
  SplitBillState,
} from '../types/calctopsy';

interface CalctopsyDBSchema extends DBSchema {
  settings: {
    key: string;
    value: AppSettings;
  };
  meta: {
    key: string;
    value: { id: string; value: string };
  };
  sheets: {
    key: string;
    value: NotebookSheet;
  };
  splitBill: {
    key: string;
    value: SplitBillState;
  };
  rates: {
    key: string;
    value: CurrencyRates & { id: 'main' };
  };
}

const DB_NAME = 'calctopsy-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<CalctopsyDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<CalctopsyDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<CalctopsyDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sheets')) {
          db.createObjectStore('sheets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('splitBill')) {
          db.createObjectStore('splitBill', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('rates')) {
          db.createObjectStore('rates', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllData(): Promise<CalctopsyDataset | null> {
  const db = await getDb();
  const settings = await db.get('settings', 'main');
  if (!settings) return null;

  const [sheets, splitBill, ratesRecord, activeMeta] = await Promise.all([
    db.getAll('sheets'),
    db.get('splitBill', 'main'),
    db.get('rates', 'main'),
    db.get('meta', 'activeSheetId'),
  ]);

  if (!splitBill || !ratesRecord || sheets.length === 0) {
    return null;
  }

  const sortedSheets = sheets.sort((a, b) => b.updatedAt - a.updatedAt);
  const activeSheetId =
    activeMeta?.value && sortedSheets.some((s) => s.id === activeMeta.value)
      ? activeMeta.value
      : sortedSheets[0].id;

  const { id: _id, ...rates } = ratesRecord;

  return {
    settings,
    sheets: sortedSheets,
    activeSheetId,
    splitBill,
    rates,
  };
}

export async function replaceAllData(dataset: CalctopsyDataset): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['settings', 'meta', 'sheets', 'splitBill', 'rates'], 'readwrite');
  await Promise.all([
    tx.objectStore('settings').clear(),
    tx.objectStore('meta').clear(),
    tx.objectStore('sheets').clear(),
    tx.objectStore('splitBill').clear(),
    tx.objectStore('rates').clear(),
  ]);

  await tx.objectStore('settings').put(dataset.settings);
  await tx.objectStore('meta').put({ id: 'activeSheetId', value: dataset.activeSheetId });
  for (const sheet of dataset.sheets) {
    await tx.objectStore('sheets').put(sheet);
  }
  await tx.objectStore('splitBill').put(dataset.splitBill);
  await tx.objectStore('rates').put({ id: 'main', ...dataset.rates });
  await tx.done;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings);
}

export async function saveActiveSheetId(sheetId: string): Promise<void> {
  const db = await getDb();
  await db.put('meta', { id: 'activeSheetId', value: sheetId });
}

export async function putSheet(sheet: NotebookSheet): Promise<void> {
  const db = await getDb();
  await db.put('sheets', sheet);
}

export async function deleteSheetById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('sheets', id);
}

export async function saveSplitBill(splitBill: SplitBillState): Promise<void> {
  const db = await getDb();
  await db.put('splitBill', splitBill);
}

export async function saveRates(rates: CurrencyRates): Promise<void> {
  const db = await getDb();
  await db.put('rates', { id: 'main', ...rates });
}
