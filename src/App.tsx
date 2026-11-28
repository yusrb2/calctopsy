import { useEffect, useRef } from 'preact/hooks';
import { CircleHelp } from 'lucide-preact';
import { BridgeModal } from './components/BridgeModal';
import { CalctopsyLogo } from './components/CalctopsyLogo';
import { hasCompletedTour, InteractiveTour, openTour } from './components/InteractiveTour';
import { NotepadCalc } from './components/NotepadCalc';
import { SheetsToolsDesk } from './components/SheetsToolsDesk';
import { SplitBillDesk } from './components/SplitBillDesk';
import { TabNav } from './components/TabNav';
import { ToastBar } from './components/ToastBar';
import { cn } from './lib/cn';
import { impactLight } from './lib/haptics';
import { getDict, lang, setLang } from './lib/i18n';
import { exportBinaryBlob } from './lib/qrSync';
import { renderSheetReceiptPng } from './lib/receiptCanvas';
import {
  activeSheet,
  activeTab,
  evaluatedLines,
  initStore,
  isHydrated,
  sheetGrandTotal,
  showToast,
  updateSettings,
} from './store/calctopsyStore';

export function App() {
  const autoTriggeredTour = useRef(false);

  useEffect(() => {
    void initStore();
  }, []);

  const hydrated = isHydrated.value;
  useEffect(() => {
    if (!hydrated || autoTriggeredTour.current) return;
    autoTriggeredTour.current = true;
    if (!hasCompletedTour()) {
      const timer = window.setTimeout(() => {
        openTour(0);
      }, 280);
      const handleExportReceipt = async () => {
    const sheet = activeSheet.value;
    const blob = await renderSheetReceiptPng({
      title: sheet.title,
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

  return () => window.clearTimeout(timer);
    }
  }, [hydrated]);

  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const currentTab = activeTab.value;

  const handleLanguageChange = (next: 'id' | 'en') => {
    if (currentLang === next) return;
    void impactLight();
    setLang(next);
    void updateSettings({ language: next });
  };

  const handleExportReceipt = async () => {
    const sheet = activeSheet.value;
    const blob = await renderSheetReceiptPng({
      title: sheet.title,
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

  return (
    <div class="min-h-dvh oat-canvas text-ink">
      {/* Top Tactile Pill Header */}
      <header class="sticky top-0 z-30 pt-[max(0.65rem,env(safe-area-inset-top))] px-3.5 pb-1.5">
        <div class="max-w-lg mx-auto rounded-full bg-surface border-[1.5px] border-border shadow-[2px_2px_0px_#161917] px-3 py-1.5 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <CalctopsyLogo class="w-8 h-8 shrink-0" />
            <div class="min-w-0">
              <h1 class="font-display text-base sm:text-lg font-bold leading-none tracking-tight text-ink truncate">
                Calctopsy
              </h1>
              <p class="hidden sm:block text-[10px] font-medium text-ink-muted truncate mt-0.5">
                {dict.header.tagline}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <div
              role="group"
              aria-label="Language"
              class="inline-flex items-center rounded-full bg-well border-[1.5px] border-border p-0.5"
            >
              {(['id', 'en'] as const).map((code) => {
                const isSelected = currentLang === code;
                const handleExportReceipt = async () => {
    const sheet = activeSheet.value;
    const blob = await renderSheetReceiptPng({
      title: sheet.title,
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

  return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLanguageChange(code)}
                    aria-pressed={isSelected}
                    class={cn(
                      'paper-btn px-2 py-0.5 min-h-[26px] rounded-full font-mono text-[11px] font-bold uppercase tracking-wider',
                      isSelected
                        ? 'bg-ink text-surface'
                        : 'bg-transparent text-ink-muted hover:text-ink'
                    )}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                void impactLight();
                openTour(0);
              }}
              aria-label={dict.header.tourAria}
              title={dict.header.tourAria}
              class="paper-key w-8 h-8 rounded-full bg-marigold text-ink flex items-center justify-center shrink-0"
            >
              <CircleHelp class="w-4 h-4" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-lg mx-auto px-3.5 sm:px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] space-y-4">
        {!isHydrated.value ? (
          <section class="paper-card p-6 text-center space-y-2">
            <span class="paper-pill text-[11px] bg-spruce-soft text-spruce border border-border">
              {dict.loading.badge}
            </span>
            <p class="text-sm font-medium text-ink-muted">{dict.loading.subtitle}</p>
          </section>
        ) : (
          <>
            {currentTab === 'calc' && (
              <NotepadCalc onExportReceipt={() => void handleExportReceipt()} />
            )}
            {currentTab === 'split' && <SplitBillDesk />}
            {currentTab === 'sheets' && <SheetsToolsDesk />}
          </>
        )}
      </main>

      <ToastBar />

      <TabNav
        activeTab={currentTab}
        onSelect={(tab) => {
          activeTab.value = tab;
        }}
      />

      <InteractiveTour />
      <BridgeModal />
    </div>
  );
}
