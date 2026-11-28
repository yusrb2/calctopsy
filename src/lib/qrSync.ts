import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import LZString from 'lz-string';
import QRCode from 'qrcode';
import type {
  CalctopsyDataset,
  NotebookSheet,
  WalletomyBridgePayload,
  WalletomyCategory,
} from '../types/calctopsy';

export const DEFAULT_WALLETOMY_URL = 'https://walletomy.pages.dev';
const SHEET_QR_PREFIX = 'CTPY1:';

export interface SheetQrPayload {
  v: 1;
  t: string;
  c: string;
}

export interface CalctopsyBackupFile {
  app: 'calctopsy';
  schemaVersion: 1;
  exportedAt: string;
  dataset: CalctopsyDataset;
}

export function buildWalletomyBridgeUrl(
  input: {
    type: 'expense' | 'income';
    amount: number;
    note: string;
    category: WalletomyCategory;
  },
  baseUrl: string = DEFAULT_WALLETOMY_URL
): string {
  const payload: WalletomyBridgePayload = {
    v: 1,
    protocol: 'yusrb2-bridge-v1',
    source: 'calctopsy',
    type: input.type,
    amount: Math.max(0, Math.round(input.amount)),
    note: input.note.trim().slice(0, 64) || 'Calctopsy entry',
    category: input.category,
  };
  const cleanBase = baseUrl.trim().replace(/\/+$/, '') || DEFAULT_WALLETOMY_URL;
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  return `${cleanBase}/#import=${compressed}`;
}

export function encodeSheetQrCode(sheet: Pick<NotebookSheet, 'title' | 'content'>): string {
  const payload: SheetQrPayload = {
    v: 1,
    t: sheet.title.slice(0, 60),
    c: sheet.content.slice(0, 1800),
  };
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  return `${SHEET_QR_PREFIX}${compressed}`;
}

export function decodeSheetQrCode(rawCode: string): { title: string; content: string } {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith(SHEET_QR_PREFIX)) {
    throw new Error('Invalid sync code prefix (expected CTPY1:).');
  }
  const encoded = trimmed.slice(SHEET_QR_PREFIX.length);
  const decompressed = LZString.decompressFromEncodedURIComponent(encoded);
  if (!decompressed) {
    throw new Error('Unable to decompress CTPY1 payload.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    throw new Error('Corrupted CTPY1 JSON payload.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid CTPY1 payload.');
  }
  const obj = parsed as Partial<SheetQrPayload>;
  if (obj.v !== 1 || typeof obj.t !== 'string' || typeof obj.c !== 'string') {
    throw new Error('Unsupported CTPY1 payload format.');
  }
  return {
    title: obj.t.trim() || 'Imported Sheet',
    content: obj.c,
  };
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#161917',
      light: '#FAF8F3',
    },
  });
}

export function buildCalctopsyBackupJson(dataset: CalctopsyDataset): string {
  const payload: CalctopsyBackupFile = {
    app: 'calctopsy',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    dataset,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseCalctopsyBackupJson(rawText: string): CalctopsyDataset {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup JSON must be an object.');
  }
  const obj = parsed as Partial<CalctopsyBackupFile>;
  if (obj.app !== 'calctopsy' || obj.schemaVersion !== 1 || !obj.dataset) {
    throw new Error('Unrecognized Calctopsy backup schema.');
  }
  const ds = obj.dataset;
  if (!ds.settings || !Array.isArray(ds.sheets) || ds.sheets.length === 0 || !ds.splitBill || !ds.rates) {
    throw new Error('Incomplete Calctopsy backup dataset.');
  }
  return ds;
}

export async function exportTextFile(opts: {
  filename: string;
  content: string;
  mimeType: string;
}): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: opts.filename,
      data: opts.content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: opts.filename,
      url: written.uri,
      dialogTitle: opts.filename,
    });
    return 'shared';
  }

  const blob = new Blob([opts.content], { type: opts.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = opts.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}

export async function exportBinaryBlob(opts: {
  filename: string;
  blob: Blob;
}): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Failed to encode binary export'));
      reader.readAsDataURL(opts.blob);
    });

    const written = await Filesystem.writeFile({
      path: opts.filename,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: opts.filename,
      url: written.uri,
      dialogTitle: opts.filename,
    });
    return 'shared';
  }

  const url = URL.createObjectURL(opts.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = opts.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}

