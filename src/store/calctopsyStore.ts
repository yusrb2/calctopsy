import { computed, signal } from '@preact/signals';
import type {
  AppSettings,
  BridgeDraftTarget,
  CalctopsyDataset,
  CurrencyCode,
  CurrencyRates,
  NotebookSheet,
  SplitBillState,
  TabId,
} from '../types/calctopsy';
import { DEFAULT_CURRENCY_RATES } from '../lib/currencyRates';
import {
  deleteSheetById,
  loadAllData,
  putSheet,
  replaceAllData,
  saveActiveSheetId,
  saveRates,
  saveSettings,
  saveSplitBill,
} from '../lib/db';
import { setHapticsEnabled } from '../lib/haptics';
import { getDict, lang, setLang } from '../lib/i18n';
import { evaluateDocument } from '../lib/mathEngine';
import {
  createInitialSheet,
  createInitialSplitBill,
  STARTER_TEMPLATES,
} from '../lib/templates';

const DEFAULT_WALLETOMY_URL = 'https://walletomy.pages.dev';

export const activeTab = signal<TabId>('calc');
export const isHydrated = signal(false);

export const settings = signal<AppSettings>({
  id: 'main',
  language: lang.value,
  hapticsEnabled: true,
  walletomyUrl: DEFAULT_WALLETOMY_URL,
});

export const sheets = signal<NotebookSheet[]>([createInitialSheet(lang.value)]);
export const activeSheetId = signal<string>(sheets.value[0].id);
export const splitBill = signal<SplitBillState>(createInitialSplitBill(lang.value));
export const rates = signal<CurrencyRates>({ ...DEFAULT_CURRENCY_RATES });

export const toastMessage = signal<string | null>(null);
export const bridgeTarget = signal<BridgeDraftTarget | null>(null);

let toastTimer: number | null = null;

// Coalesced non-blocking IndexedDB write queue so typing stays 60-120fps
const pendingWrites = new Map<string, () => Promise<void>>();
let idleTimerId: number | null = null;
let usesRic = false;

export async function flushPendingWrites(): Promise<void> {
  if (idleTimerId !== null && typeof window !== 'undefined') {
    if (usesRic && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleTimerId);
    } else {
      window.clearTimeout(idleTimerId);
    }
    idleTimerId = null;
  }
  if (pendingWrites.size === 0) return;
  const tasks = Array.from(pendingWrites.values());
  pendingWrites.clear();
  for (const task of tasks) {
    try {
      await task();
    } catch {
      // Ignore transient storage write errors
    }
  }
}

function scheduleIdleWrite(key: string, task: () => Promise<void>): void {
  pendingWrites.set(key, task);
  if (typeof window === 'undefined') return;
  if (idleTimerId !== null) return;

  if (typeof window.requestIdleCallback === 'function') {
    usesRic = true;
    idleTimerId = window.requestIdleCallback(
      () => {
        idleTimerId = null;
        void flushPendingWrites();
      },
      { timeout: 250 }
    );
  } else {
    usesRic = false;
    idleTimerId = window.setTimeout(() => {
      idleTimerId = null;
      void flushPendingWrites();
    }, 0);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    void flushPendingWrites();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushPendingWrites();
    }
  });
}

export function showToast(msg: string): void {
  toastMessage.value = msg;
  if (toastTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(toastTimer);
  }
  if (typeof window !== 'undefined') {
    toastTimer = window.setTimeout(() => {
      toastMessage.value = null;
      toastTimer = null;
    }, 2200);
  }
}

export const activeSheet = computed<NotebookSheet>(() => {
  const list = sheets.value;
  return list.find((s) => s.id === activeSheetId.value) ?? list[0];
});

export const evaluatedLines = computed(() =>
  evaluateDocument(activeSheet.value.content, rates.value, lang.value)
);

export const sheetGrandTotal = computed(() => {
  let sum = 0;
  let calcCount = 0;
  for (const line of evaluatedLines.value) {
    if (line.includeInTotal && line.value !== null && Number.isFinite(line.value)) {
      sum += line.value;
      calcCount++;
    }
  }
  return { sum, calcCount };
});

function createDefaultDataset(): CalctopsyDataset {
  const currentLang = lang.value;
  const firstSheet = createInitialSheet(currentLang);
  return {
    settings: {
      id: 'main',
      language: currentLang,
      hapticsEnabled: true,
      walletomyUrl: DEFAULT_WALLETOMY_URL,
    },
    sheets: [firstSheet],
    activeSheetId: firstSheet.id,
    splitBill: createInitialSplitBill(currentLang),
    rates: { ...DEFAULT_CURRENCY_RATES },
  };
}

export async function initStore(): Promise<void> {
  try {
    const existing = await loadAllData();
    if (existing) {
      settings.value = existing.settings;
      sheets.value = existing.sheets;
      activeSheetId.value = existing.activeSheetId;
      splitBill.value = existing.splitBill;
      rates.value = existing.rates;
      setLang(existing.settings.language);
      setHapticsEnabled(existing.settings.hapticsEnabled);
    } else {
      const fresh = createDefaultDataset();
      await replaceAllData(fresh);
      settings.value = fresh.settings;
      sheets.value = fresh.sheets;
      activeSheetId.value = fresh.activeSheetId;
      splitBill.value = fresh.splitBill;
      rates.value = fresh.rates;
      setHapticsEnabled(fresh.settings.hapticsEnabled);
    }
  } catch {
    // Keep in-memory defaults if IndexedDB is unavailable
  } finally {
    isHydrated.value = true;
  }
}

export function updateSettings(patch: Partial<AppSettings>): void {
  const next: AppSettings = { ...settings.value, ...patch, id: 'main' };
  settings.value = next;
  if (typeof patch.hapticsEnabled === 'boolean') {
    setHapticsEnabled(patch.hapticsEnabled);
  }
  if (patch.language) {
    setLang(patch.language);
  }
  scheduleIdleWrite('settings', () => saveSettings(next));
}

export function updateActiveSheet(patch: Partial<Pick<NotebookSheet, 'title' | 'content'>>): void {
  const current = activeSheet.value;
  const updated: NotebookSheet = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  sheets.value = sheets.value.map((s) => (s.id === current.id ? updated : s));
  scheduleIdleWrite(`sheet:${updated.id}`, () => putSheet(updated));
}

export function selectSheet(sheetId: string): void {
  if (!sheets.value.some((s) => s.id === sheetId)) return;
  activeSheetId.value = sheetId;
  scheduleIdleWrite('activeSheetId', () => saveActiveSheetId(sheetId));
}

export async function createSheet(opts?: { title?: string; content?: string }): Promise<NotebookSheet> {
  const now = Date.now();
  const dict = getDict(lang.value);
  const created: NotebookSheet = {
    id: `sheet-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: opts?.title ?? dict.sheets.untitled,
    content: opts?.content ?? '',
    createdAt: now,
    updatedAt: now,
  };
  sheets.value = [created, ...sheets.value];
  activeSheetId.value = created.id;
  try {
    await putSheet(created);
    await saveActiveSheetId(created.id);
  } catch {
    // Ignore storage error
  }
  return created;
}

export async function loadTemplateAsSheet(templateId: string): Promise<void> {
  const tpl = STARTER_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return;
  const currentLang = lang.value;
  await createSheet({
    title: tpl.title[currentLang],
    content: tpl.content[currentLang],
  });
  activeTab.value = 'calc';
  showToast(getDict(currentLang).toast.templateLoaded);
}

export async function removeSheet(sheetId: string): Promise<void> {
  const remaining = sheets.value.filter((s) => s.id !== sheetId);
  if (remaining.length === 0) {
    const blank = createInitialSheet(lang.value);
    blank.content = '';
    sheets.value = [blank];
    activeSheetId.value = blank.id;
    try {
      await deleteSheetById(sheetId);
      await putSheet(blank);
      await saveActiveSheetId(blank.id);
    } catch {
      // Ignore storage error
    }
    return;
  }

  sheets.value = remaining;
  if (activeSheetId.value === sheetId) {
    activeSheetId.value = remaining[0].id;
    try {
      await saveActiveSheetId(remaining[0].id);
    } catch {
      // Ignore storage error
    }
  }
  try {
    await deleteSheetById(sheetId);
  } catch {
    // Ignore storage error
  }
  showToast(getDict(lang.value).toast.sheetDeleted);
}

export function updateSplitBill(updater: (prev: SplitBillState) => SplitBillState): void {
  const next = { ...updater(splitBill.value), id: 'main' as const, updatedAt: Date.now() };
  splitBill.value = next;
  scheduleIdleWrite('splitBill', () => saveSplitBill(next));
}

export function updateCurrencyRate(
  code: Exclude<CurrencyCode, 'IDR'>,
  value: number
): void {
  const clean = Math.max(1, Math.round(value));
  const next = { ...rates.value, [code]: clean };
  rates.value = next;
  scheduleIdleWrite('rates', () => saveRates(next));
}

export async function resetCurrencyRates(): Promise<void> {
  const next = { ...DEFAULT_CURRENCY_RATES };
  rates.value = next;
  try {
    await saveRates(next);
  } catch {
    // Ignore storage error
  }
  showToast(getDict(lang.value).toast.ratesReset);
}

export async function restoreFullDataset(dataset: CalctopsyDataset): Promise<void> {
  await replaceAllData(dataset);
  settings.value = dataset.settings;
  sheets.value = dataset.sheets;
  activeSheetId.value = dataset.activeSheetId;
  splitBill.value = dataset.splitBill;
  rates.value = dataset.rates;
  setLang(dataset.settings.language);
  setHapticsEnabled(dataset.settings.hapticsEnabled);
  showToast(getDict(lang.value).toast.backupRestored);
}

export async function resetEverythingBlank(): Promise<void> {
  const currentLang = lang.value;
  const blankSheet: NotebookSheet = {
    id: `sheet-${Date.now()}`,
    title: currentLang === 'id' ? 'Catatan Baru' : 'Fresh Sheet',
    content: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const fresh: CalctopsyDataset = {
    settings: { ...settings.value },
    sheets: [blankSheet],
    activeSheetId: blankSheet.id,
    splitBill: createInitialSplitBill(currentLang),
    rates: { ...DEFAULT_CURRENCY_RATES },
  };
  await replaceAllData(fresh);
  sheets.value = fresh.sheets;
  activeSheetId.value = fresh.activeSheetId;
  splitBill.value = fresh.splitBill;
  rates.value = fresh.rates;
  activeTab.value = 'calc';
  showToast(getDict(currentLang).toast.resetDone);
}
