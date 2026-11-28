import { useEffect, useRef, useState } from 'preact/hooks';
import {
  CircleHelp,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  QrCode,
  Receipt,
  RotateCcw,
  Trash2,
  Upload,
  Vibrate,
} from 'lucide-preact';
import { cn } from '../lib/cn';
import { CURRENCY_META, DEFAULT_CURRENCY_RATES } from '../lib/currencyRates';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import {
  buildCalctopsyBackupJson,
  decodeSheetQrCode,
  encodeSheetQrCode,
  exportBinaryBlob,
  exportTextFile,
  generateQrDataUrl,
  parseCalctopsyBackupJson,
} from '../lib/qrSync';
import { renderSheetReceiptPng } from '../lib/receiptCanvas';
import { STARTER_TEMPLATES } from '../lib/templates';
import {
  activeSheet,
  activeSheetId,
  activeTab,
  createSheet,
  evaluatedLines,
  loadTemplateAsSheet,
  rates,
  removeSheet,
  resetCurrencyRates,
  resetEverythingBlank,
  restoreFullDataset,
  selectSheet,
  settings,
  sheetGrandTotal,
  sheets,
  showToast,
  splitBill,
  updateCurrencyRate,
  updateSettings,
} from '../store/calctopsyStore';
import { openTour } from './InteractiveTour';
import { ModalSheet } from './ui/ModalSheet';

const SIBLING_APPS = [
  {
    name: 'Walletomy',
    url: 'https://walletomy.pages.dev',
    desc: {
      id: 'Jatah belanja harian & pelacak uang.',
      en: 'Daily safe-to-spend & cash rationing.',
    },
  },
  {
    name: 'PoorDrops',
    url: 'https://poordrops.pages.dev',
    desc: {
      id: 'Kirim file cepat antar perangkat.',
      en: 'Quick offline-first file drops.',
    },
  },
  {
    name: 'Lobotomi',
    url: 'https://lobotomi.pages.dev',
    desc: {
      id: 'Bersih-bersih pikiran & fokus harian.',
      en: 'Quiet daily brain-dump & focus.',
    },
  },
  {
    name: 'Cornelieu x Notes',
    url: 'https://cornelieu-notes.pages.dev',
    desc: {
      id: 'Catatan rapi metode Cornell.',
      en: 'Structured Cornell study notes.',
    },
  },
];

export function SheetsToolsDesk() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const sheetList = sheets.value;
  const currentSheet = activeSheet.value;
  const currentRates = rates.value;
  const s = settings.value;

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmFresh, setConfirmFresh] = useState(false);
  const [restoreErr, setRestoreErr] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrDraft, setQrDraft] = useState('');
  const [qrErr, setQrErr] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sheetCode = encodeSheetQrCode(currentSheet);

  useEffect(() => {
    let active = true;
    void generateQrDataUrl(sheetCode).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [sheetCode]);

  const handleExportReceipt = async () => {
    void impactLight();
    const blob = await renderSheetReceiptPng({
      title: currentSheet.title,
      lines: evaluatedLines.value,
      grandTotal: sheetGrandTotal.value.sum,
      lang: currentLang,
    });
    const filename = `calctopsy-receipt-${Date.now()}.png`;
    const res = await exportBinaryBlob({ filename, blob });
    showToast(
      res === 'shared' ? dict.toast.sharedFile(filename) : dict.toast.exportedFile(filename)
    );
  };

  const handleExportJson = async () => {
    void impactLight();
    const json = buildCalctopsyBackupJson({
      settings: s,
      sheets: sheetList,
      activeSheetId: activeSheetId.value,
      splitBill: splitBill.value,
      rates: currentRates,
    });
    const filename = `calctopsy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const res = await exportTextFile({
      filename,
      content: json,
      mimeType: 'application/json;charset=utf-8;',
    });
    showToast(
      res === 'shared' ? dict.toast.sharedFile(filename) : dict.toast.exportedFile(filename)
    );
  };

  const handleRestoreFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setRestoreErr(null);
    try {
      const text = await file.text();
      const dataset = parseCalctopsyBackupJson(text);
      await restoreFullDataset(dataset);
      void notifySuccess();
    } catch (err) {
      void notifyWarning();
      setRestoreErr(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const handleImportQrCode = async () => {
    setQrErr(null);
    try {
      const decoded = decodeSheetQrCode(qrDraft);
      await createSheet(decoded);
      void notifySuccess();
      setQrModalOpen(false);
      setQrDraft('');
      activeTab.value = 'calc';
      showToast(dict.toast.qrImported);
    } catch (err) {
      void notifyWarning();
      setQrErr(err instanceof Error ? err.message : 'Invalid CTPY1 code.');
    }
  };

  return (
    <div class="space-y-4">
      {/* Saved Calculation Sheets */}
      <section class="paper-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span class="paper-pill text-[10px] bg-marigold text-ink border border-border">
              {dict.sheets.sheetsBadge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.sheets.sheetsTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              void createSheet().then(() => {
                activeTab.value = 'calc';
                showToast(dict.toast.sheetAdded);
              });
            }}
            class="paper-key bg-spruce text-surface text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <FilePlus2 class="w-3.5 h-3.5" strokeWidth={2.25} />
            <span>{dict.sheets.newSheetBtn}</span>
          </button>
        </div>

        <div class="space-y-2">
          {sheetList.map((item) => {
            const isActive = item.id === activeSheetId.value;
            const lineCount = item.content.split(/\r?\n/).filter((l) => l.trim() !== '').length;

            return (
              <div
                key={item.id}
                class={cn(
                  'paper-well p-3 flex items-center justify-between gap-2',
                  isActive ? 'bg-spruce-soft' : 'bg-canvas'
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    void selectSheet(item.id);
                    activeTab.value = 'calc';
                  }}
                  class="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-bold text-ink truncate">
                      {item.title.trim() || dict.sheets.untitled}
                    </span>
                    {isActive && (
                      <span class="paper-pill text-[9px] bg-marigold text-ink border border-border">
                        {dict.sheets.activeBadge}
                      </span>
                    )}
                  </div>
                  <div class="mono-num text-[11px] text-ink-muted mt-0.5">
                    {dict.sheets.linesLabel(lineCount)}
                  </div>
                </button>

                {sheetList.length > 1 && (
                  <div class="shrink-0">
                    {confirmDeleteId === item.id ? (
                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          class="paper-key bg-surface text-ink text-[11px] font-bold px-2 py-1 rounded-lg"
                        >
                          {dict.calc.cancelBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void notifyWarning();
                            setConfirmDeleteId(null);
                            void removeSheet(item.id);
                          }}
                          class="paper-key bg-terracotta text-surface text-[11px] font-bold px-2.5 py-1 rounded-lg"
                        >
                          {dict.sheets.confirmDeleteBtn}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          void impactLight();
                          setConfirmDeleteId(item.id);
                        }}
                        aria-label={dict.sheets.deleteBtn}
                        class="paper-key bg-surface text-ink-muted hover:text-terracotta p-2 rounded-xl"
                      >
                        <Trash2 class="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3 Starter Examples */}
      <section class="paper-card p-4 space-y-3">
        <div>
          <span class="paper-pill text-[10px] bg-spruce-soft text-spruce border border-border">
            {dict.sheets.templatesBadge}
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.sheets.templatesTitle}
          </h2>
          <p class="text-xs text-ink-muted">{dict.sheets.templatesSub}</p>
        </div>

        <div class="grid grid-cols-1 gap-2">
          {STARTER_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                void impactLight();
                void loadTemplateAsSheet(tpl.id);
              }}
              class="paper-key bg-canvas hover:bg-well/70 p-3 rounded-2xl text-left flex items-center justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{tpl.title[currentLang]}</div>
                <div class="text-[11px] text-ink-muted truncate">{tpl.subtitle[currentLang]}</div>
              </div>
              <span class="paper-pill text-[10px] bg-marigold text-ink border border-border shrink-0">
                + {dict.tabs.calc}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Editable Offline Currency Rates */}
      <section class="paper-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="paper-pill text-[10px] bg-well text-ink border border-border">
              {dict.sheets.ratesBadge}
            </span>
            <h2 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.sheets.ratesTitle}
            </h2>
            <p class="text-xs text-ink-muted">{dict.sheets.ratesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void impactLight();
              void resetCurrencyRates();
            }}
            class="paper-key bg-well text-ink text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1 shrink-0"
          >
            <RotateCcw class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.sheets.resetRatesBtn}</span>
          </button>
        </div>

        <div class="space-y-2">
          {CURRENCY_META.map((cur) => (
            <label
              key={cur.code}
              class="paper-well px-3 py-2 bg-canvas flex items-center justify-between gap-3"
            >
              <div class="min-w-0">
                <span class="mono-num text-xs font-bold text-ink">{cur.code}</span>
                <span class="text-[11px] text-ink-muted ml-2">{cur.label}</span>
              </div>
              <input
                type="number"
                min="1"
                inputMode="numeric"
                value={String(currentRates[cur.code] ?? DEFAULT_CURRENCY_RATES[cur.code])}
                onInput={(e) => {
                  const val = Number((e.target as HTMLInputElement).value);
                  if (Number.isFinite(val) && val > 0) {
                    void updateCurrencyRate(cur.code, val);
                  }
                }}
                class="w-28 bg-surface border-[1.5px] border-border rounded-xl px-2.5 py-1 mono-num text-xs font-bold text-ink text-right shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Settings, Receipt, QR Sync & JSON Backup */}
      <section class="paper-card p-4 space-y-3">
        <div>
          <span class="paper-pill text-[10px] bg-marigold text-ink border border-border">
            {dict.sheets.toolsBadge}
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.sheets.toolsTitle}
          </h2>
        </div>

        {/* Replay Tutorial */}
        <div class="paper-well px-3 py-2.5 bg-canvas flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <CircleHelp class="w-4 h-4 text-spruce shrink-0" strokeWidth={2.25} />
            <div class="min-w-0">
              <div class="text-xs font-bold text-ink">{dict.sheets.replayTourTitle}</div>
              <div class="text-[11px] text-ink-muted">{dict.sheets.replayTourSub}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void impactLight();
              openTour(0);
            }}
            class="paper-key bg-marigold text-ink px-3 py-1.5 rounded-xl text-xs font-bold shrink-0"
          >
            {dict.sheets.replayTourBtn}
          </button>
        </div>

        {/* Haptics Toggle */}
        <div class="paper-well px-3 py-2.5 bg-canvas flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <Vibrate class="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
            <div class="min-w-0">
              <div class="text-xs font-bold text-ink">{dict.sheets.hapticsTitle}</div>
              <div class="text-[11px] text-ink-muted">{dict.sheets.hapticsSub}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void updateSettings({ hapticsEnabled: !s.hapticsEnabled });
            }}
            class={cn(
              'paper-key px-3 py-1 rounded-xl mono-num text-xs font-bold shrink-0',
              s.hapticsEnabled ? 'bg-spruce text-surface' : 'bg-surface text-ink-muted'
            )}
          >
            {s.hapticsEnabled ? dict.sheets.on : dict.sheets.off}
          </button>
        </div>

        {/* Export Buttons */}
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleExportReceipt()}
            class="paper-key bg-spruce text-surface py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Receipt class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.sheets.receiptTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            class="paper-key bg-well text-ink py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.sheets.backupJsonBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              fileInputRef.current?.click();
            }}
            class="paper-key bg-surface text-ink py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Upload class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.sheets.restoreJsonBtn}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFile(e)}
            class="hidden"
          />
        </div>

        {restoreErr && (
          <div class="bg-terracotta-soft border-[1.5px] border-border rounded-xl px-3 py-2 text-xs font-bold text-terracotta">
            {restoreErr}
          </div>
        )}

        {/* Offline Sheet QR Share */}
        <div class="paper-well p-3 bg-canvas flex flex-col sm:flex-row items-center gap-3">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Sheet QR Code"
              class="w-28 h-28 rounded-xl border-[1.5px] border-border bg-surface shrink-0"
            />
          )}
          <div class="w-full space-y-2">
            <div>
              <div class="text-xs font-bold text-ink flex items-center gap-1.5">
                <QrCode class="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>{dict.sheets.qrTitle}</span>
              </div>
              <div class="text-[11px] text-ink-muted">{dict.sheets.qrSub}</div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  void navigator.clipboard?.writeText(sheetCode);
                  showToast(dict.toast.copied);
                }}
                class="paper-key bg-surface text-ink text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5"
              >
                <Copy class="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>{dict.sheets.qrCopyBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setQrErr(null);
                  setQrModalOpen(true);
                }}
                class="paper-key bg-marigold text-ink text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                {dict.sheets.qrImportBtn}
              </button>
            </div>
          </div>
        </div>

        {/* Full Reset */}
        <div class="pt-2 ledger-rule flex items-center justify-between gap-2">
          <span class="text-[11px] font-semibold text-ink-muted">{dict.sheets.freshTitle}</span>
          {!confirmFresh ? (
            <button
              type="button"
              onClick={() => setConfirmFresh(true)}
              class="paper-key bg-terracotta-soft text-terracotta px-3 py-1.5 rounded-xl text-[11px] font-bold"
            >
              {dict.sheets.freshBtn}
            </button>
          ) : (
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmFresh(false)}
                class="paper-key bg-well text-ink px-3 py-1 rounded-xl text-[11px] font-bold"
              >
                {dict.calc.cancelBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  void notifyWarning();
                  setConfirmFresh(false);
                  void resetEverythingBlank();
                }}
                class="paper-key bg-terracotta text-surface px-3 py-1 rounded-xl text-[11px] font-bold"
              >
                {dict.sheets.confirmFreshBtn}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Sibling Apps */}
      <section class="paper-card p-4 space-y-3">
        <div>
          <span class="paper-pill text-[10px] bg-spruce-soft text-spruce border border-border">
            {dict.sheets.siblingsBadge}
          </span>
          <h2 class="font-display text-base font-bold text-ink mt-1.5">
            {dict.sheets.siblingsTitle}
          </h2>
          <p class="text-xs text-ink-muted">{dict.sheets.siblingsSub}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SIBLING_APPS.map((app) => (
            <a
              key={app.name}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              class="paper-key bg-canvas hover:bg-well/70 p-3 rounded-2xl flex items-center justify-between gap-2 no-underline"
            >
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">{app.name}</div>
                <div class="text-[11px] text-ink-muted truncate">{app.desc[currentLang]}</div>
              </div>
              <ExternalLink class="w-3.5 h-3.5 text-spruce shrink-0" strokeWidth={2.25} />
            </a>
          ))}
        </div>
      </section>

      {/* Import CTPY1 QR Modal */}
      <ModalSheet
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        badge="CTPY1"
        badgeClass="bg-marigold text-ink"
        title={dict.sheets.qrModalTitle}
      >
        <p class="text-xs text-ink-muted">{dict.sheets.qrModalHint}</p>
        <textarea
          rows={4}
          value={qrDraft}
          onInput={(e) => setQrDraft((e.target as HTMLTextAreaElement).value)}
          placeholder={dict.sheets.qrPlaceholder}
          class="w-full bg-well/55 border-[1.5px] border-border rounded-2xl p-3 mono-num text-xs text-ink focus:outline-none focus:bg-surface"
        />
        {qrErr && (
          <div class="bg-terracotta-soft border-[1.5px] border-border rounded-xl px-3 py-2 text-xs font-bold text-terracotta">
            {qrErr}
          </div>
        )}
        <div class="flex justify-end">
          <button
            type="button"
            onClick={() => void handleImportQrCode()}
            class="paper-key bg-spruce text-surface px-4 py-2 rounded-xl text-xs font-bold"
          >
            {dict.sheets.qrApplyBtn}
          </button>
        </div>
      </ModalSheet>
    </div>
  );
}
