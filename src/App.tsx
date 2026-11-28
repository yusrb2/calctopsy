import { useEffect, useRef, useState } from 'preact/hooks';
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
import { formatIdr } from './lib/currencyRates';
import { impactLight, impactMedium } from './lib/haptics';
import { getDict, lang, setLang } from './lib/i18n';
import { exportBinaryBlob } from './lib/qrSync';
import { renderSheetReceiptPng } from './lib/receiptCanvas';
import {
  activeSheet,
  activeTab,
  bridgeTarget,
  evaluatedLines,
  initStore,
  isHydrated,
  sheetGrandTotal,
  showToast,
  updateSettings,
} from './store/calctopsyStore';

export function App() {
  const autoTriggeredTour = useRef(false);
  const [keyboardCompact, setKeyboardCompact] = useState(false);
  const [insertTotalTrigger, setInsertTotalTrigger] = useState(0);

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
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [hydrated]);

  // Hide TabNav only when virtual mobile keyboard shrinks viewport height while editing
  useEffect(() => {
    const checkViewport = () => {
      const vv = window.visualViewport;
      const height = vv ? vv.height : window.innerHeight;
      const activeTag = document.activeElement?.tagName;
      const isEditing = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      setKeyboardCompact(isEditing && height < 520);
    };

    window.visualViewport?.addEventListener('resize', checkViewport);
    window.addEventListener('resize', checkViewport);
    window.addEventListener('focusin', checkViewport);
    window.addEventListener('focusout', checkViewport);

    return () => {
      window.visualViewport?.removeEventListener('resize', checkViewport);
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('focusin', checkViewport);
      window.removeEventListener('focusout', checkViewport);
    };
  }, []);

  // Desktop keyboard shortcuts: Ctrl+1/2/3 tabs, Alt+T insert total, Ctrl+Shift+C copy total, Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && !e.altKey) {
        if (e.key === '1') {
          e.preventDefault();
          activeTab.value = 'calc';
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          activeTab.value = 'split';
          return;
        }
        if (e.key === '3') {
          e.preventDefault();
          activeTab.value = 'sheets';
          return;
        }
      }

      if (mod && e.shiftKey && (e.key === 'C' || e.key === 'c')) {
        e.preventDefault();
        const totalVal = sheetGrandTotal.value.sum;
        void impactMedium();
        void navigator.clipboard?.writeText(String(Math.round(totalVal)));
        const dictNow = getDict(lang.value);
        showToast(dictNow.toast.copiedValue(formatIdr(totalVal, lang.value)));
        return;
      }

      if (e.altKey && !mod && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        activeTab.value = 'calc';
        setInsertTotalTrigger((n) => n + 1);
        return;
      }

      if (e.key === 'Escape' && bridgeTarget.value) {
        bridgeTarget.value = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
    <div class="h-dvh flex flex-col overflow-hidden calc-canvas text-ink">
      {/* Top Tactile Pill Header (pinned cleanly when keyboard opens) */}
      <header class="shrink-0 z-30 pt-[max(0.55rem,env(safe-area-inset-top))] px-3.5 pb-1">
        <div class="max-w-lg mx-auto rounded-full bg-surface border-[1.5px] border-border shadow-[2px_2px_0px_#181A1C] px-3 py-1.5 flex items-center justify-between gap-2">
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
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLanguageChange(code)}
                    aria-pressed={isSelected}
                    class={cn(
                      'paper-btn px-2 py-0.5 min-h-[26px] rounded-full font-mono text-[11px] font-bold uppercase tracking-wider',
                      isSelected
                        ? 'bg-graphite text-surface'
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
              class="paper-key w-8 h-8 rounded-full bg-amber text-ink flex items-center justify-center shrink-0"
            >
              <CircleHelp class="w-4 h-4" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </header>

      {!isHydrated.value ? (
        <main class="flex-1 min-h-0 max-w-lg w-full mx-auto px-3.5 pt-2">
          <section class="paper-card p-6 text-center space-y-2">
            <span class="paper-pill text-[11px] bg-signal-soft text-signal border border-border">
              {dict.loading.badge}
            </span>
            <p class="text-sm font-medium text-ink-muted">{dict.loading.subtitle}</p>
          </section>
        </main>
      ) : currentTab === 'calc' ? (
        <main class="flex-1 min-h-0 flex flex-col max-w-lg w-full mx-auto px-3 sm:px-4 pt-1.5 pb-1.5">
          <NotepadCalc
            onExportReceipt={() => void handleExportReceipt()}
            insertTotalTrigger={insertTotalTrigger}
          />
        </main>
      ) : (
        <main class="flex-1 min-h-0 overflow-y-auto max-w-lg w-full mx-auto px-3.5 sm:px-4 pt-2 pb-4 space-y-4">
          {currentTab === 'split' && <SplitBillDesk />}
          {currentTab === 'sheets' && <SheetsToolsDesk />}
        </main>
      )}

      <ToastBar />

      <TabNav
        activeTab={currentTab}
        hidden={keyboardCompact && currentTab === 'calc'}
        onSelect={(tab) => {
          activeTab.value = tab;
        }}
      />

      <InteractiveTour />
      <BridgeModal />
    </div>
  );
}
