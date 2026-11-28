import { useRef, useState } from 'preact/hooks';
import { ArrowRight, Check, Copy, Plus, Receipt, Trash2 } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatIdr, formatNumber } from '../lib/currencyRates';
import { impactLight, impactMedium, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import {
  activeSheet,
  bridgeTarget,
  evaluatedLines,
  sheetGrandTotal,
  showToast,
  updateActiveSheet,
} from '../store/calctopsyStore';
import { SymbolDock } from './SymbolDock';

interface NotepadCalcProps {
  onExportReceipt?: () => void;
}

export function NotepadCalc({ onExportReceipt }: NotepadCalcProps) {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const sheet = activeSheet.value;
  const rows = evaluatedLines.value;
  const grand = sheetGrandTotal.value;

  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const lines = sheet.content.split(/\r?\n/);

  const commitLines = (nextLines: string[]) => {
    void updateActiveSheet({ content: nextLines.join('\n') });
  };

  const focusRow = (idx: number, caretPos?: number) => {
    window.requestAnimationFrame(() => {
      const el = inputRefs.current[idx];
      if (!el) return;
      el.focus();
      if (typeof caretPos === 'number') {
        el.setSelectionRange(caretPos, caretPos);
      }
      setFocusedIdx(idx);
    });
  };

  const handleLineChange = (idx: number, nextVal: string) => {
    // Support pasting multi-line text into any row
    if (nextVal.includes('\n')) {
      const pasted = nextVal.split(/\r?\n/);
      const next = [...lines.slice(0, idx), ...pasted, ...lines.slice(idx + 1)];
      commitLines(next);
      focusRow(idx + pasted.length - 1);
      return;
    }
    const next = [...lines];
    next[idx] = nextVal;
    commitLines(next);
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent) => {
    const input = e.target as HTMLInputElement;
    if (e.key === 'Enter') {
      e.preventDefault();
      void impactLight();
      const pos = input.selectionStart ?? input.value.length;
      const before = input.value.slice(0, pos);
      const after = input.value.slice(pos);
      const next = [...lines.slice(0, idx), before, after, ...lines.slice(idx + 1)];
      commitLines(next);
      focusRow(idx + 1, 0);
      return;
    }

    if (e.key === 'Backspace' && input.value === '' && lines.length > 1) {
      e.preventDefault();
      const prevLen = (lines[idx - 1] ?? '').length;
      const next = lines.filter((_, i) => i !== idx);
      commitLines(next);
      focusRow(Math.max(0, idx - 1), prevLen);
      return;
    }

    if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      focusRow(idx - 1);
      return;
    }

    if (e.key === 'ArrowDown' && idx < lines.length - 1) {
      e.preventDefault();
      focusRow(idx + 1);
    }
  };

  const handleInsertToken = (token: string) => {
    const targetIdx = Math.min(Math.max(0, focusedIdx), lines.length - 1);
    const el = inputRefs.current[targetIdx];
    const currentText = lines[targetIdx] ?? '';
    const start = el?.selectionStart ?? currentText.length;
    const end = el?.selectionEnd ?? currentText.length;

    const updated = currentText.slice(0, start) + token + currentText.slice(end);
    const next = [...lines];
    next[targetIdx] = updated;
    commitLines(next);

    const nextCaret = token === '()' ? start + 1 : start + token.length;
    focusRow(targetIdx, nextCaret);
  };

  const handleInsertTotalLine = () => {
    const clean = lines.length === 1 && lines[0].trim() === '' ? ['total'] : [...lines, 'total'];
    commitLines(clean);
    focusRow(clean.length - 1, 5);
  };

  const handleCopyText = async (text: string, idx?: number) => {
    void impactLight();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    showToast(dict.toast.copied);
    if (typeof idx === 'number') {
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1100);
    }
  };

  const openBridgeForAmount = (amount: number, note: string) => {
    void impactMedium();
    bridgeTarget.value = {
      amount: Math.max(0, Math.round(amount)),
      note: note.trim() || sheet.title || 'Calctopsy',
      type: 'expense',
      category: 'other',
    };
  };

  const grandFormatted = formatIdr(grand.sum, currentLang);

  return (
    <div class="space-y-3">
      {/* Main Tactile Paper-Tape Notepad */}
      <section data-tour="paper-tape" class="paper-card overflow-hidden">
        {/* Sheet Title & Action Strip */}
        <div class="px-4 pt-3.5 pb-2.5 bg-surface flex items-center justify-between gap-2 border-b-[1.5px] border-border">
          <input
            type="text"
            value={sheet.title}
            onInput={(e) =>
              void updateActiveSheet({ title: (e.target as HTMLInputElement).value })
            }
            placeholder={dict.calc.sheetTitlePlaceholder}
            aria-label={dict.calc.sheetTitlePlaceholder}
            class="font-display text-base sm:text-lg font-bold text-ink bg-transparent focus:outline-none min-w-0 flex-1 placeholder:text-ink-muted/60"
          />

          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void impactLight();
                const next = [...lines, ''];
                commitLines(next);
                focusRow(next.length - 1, 0);
              }}
              class="paper-key bg-spruce-soft text-spruce text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1"
            >
              <Plus class="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>{dict.calc.newLineBtn}</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  setConfirmClear(true);
                }}
                class="paper-key bg-well text-ink-muted hover:text-terracotta text-xs font-bold px-2.5 py-1.5 rounded-xl"
              >
                {dict.calc.clearSheetBtn}
              </button>
            ) : (
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  class="paper-key bg-well text-ink text-[11px] font-bold px-2 py-1.5 rounded-xl"
                >
                  {dict.calc.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void notifySuccess();
                    setConfirmClear(false);
                    commitLines(['']);
                    focusRow(0, 0);
                    showToast(dict.toast.cleared);
                  }}
                  class="paper-key bg-terracotta text-surface text-[11px] font-bold px-2.5 py-1.5 rounded-xl"
                >
                  {dict.calc.confirmClearBtn}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Paper-Tape Rows */}
        <div class="divide-y divide-dashed divide-perforation bg-surface">
          {rows.map((row, idx) => {
            const isHeader = row.kind === 'header';
            const isSummary = row.kind === 'summary';
            const hasAnswer = row.value !== null && row.formatted !== '';

            return (
              <div key={idx} class="px-3.5 py-2 transition-colors focus-within:bg-well/35">
                <div class="flex items-center gap-2 min-h-[34px]">
                  <span class="mono-num text-[11px] font-bold text-ink-muted/70 w-5 text-right select-none shrink-0">
                    {idx + 1}
                  </span>

                  <input
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    value={row.raw}
                    onFocus={() => setFocusedIdx(idx)}
                    onInput={(e) =>
                      handleLineChange(idx, (e.target as HTMLInputElement).value)
                    }
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    placeholder={idx === 0 ? dict.calc.firstLineHint : dict.calc.linePlaceholder}
                    aria-label={`Line ${idx + 1}`}
                    class={cn(
                      'min-w-0 flex-1 bg-transparent focus:outline-none text-sm sm:text-[15px] placeholder:text-ink-muted/50',
                      isHeader
                        ? 'font-display font-bold text-spruce'
                        : isSummary
                          ? 'font-mono font-bold text-spruce uppercase tracking-wide text-xs'
                          : 'font-medium text-ink'
                    )}
                  />

                  {hasAnswer && (
                    <div
                      aria-hidden="true"
                      class="hidden xs:block sm:block flex-1 max-w-[48px] min-w-[10px] border-b-[1.5px] border-dotted border-perforation"
                    />
                  )}

                  {hasAnswer && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          row.value !== null ? formatNumber(row.value, currentLang, 2) : row.formatted,
                          idx
                        )
                      }
                      aria-label={dict.calc.copyAnswerAria}
                      title={dict.calc.copyAnswerAria}
                      class={cn(
                        'shrink-0 px-2.5 py-1 rounded-full mono-num text-xs sm:text-[13px] font-bold flex items-center gap-1 cursor-pointer transition-transform',
                        isSummary
                          ? 'bg-spruce text-surface border-[1.5px] border-border shadow-[2px_2px_0px_#161917] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none'
                          : 'marigold-pill'
                      )}
                    >
                      <span>{row.formatted}</span>
                      {copiedIdx === idx && <Check class="w-3 h-3" strokeWidth={2.75} />}
                    </button>
                  )}

                  {lines.length > 1 && row.raw.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => {
                        void impactLight();
                        const next = lines.filter((_, i) => i !== idx);
                        commitLines(next.length > 0 ? next : ['']);
                      }}
                      aria-label={dict.calc.removeLineAria}
                      class="p-1 text-ink-muted/60 hover:text-terracotta rounded-lg shrink-0 cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  )}
                </div>

                {row.hint && (
                  <div class="pl-7 pt-0.5 text-[11px] font-semibold text-spruce-mid">
                    {row.hint}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Ledger Grand Total Footer */}
        <div
          data-tour="walletomy-bridge"
          class="bg-well/80 border-t-[1.5px] border-border px-4 py-3 space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="mono-num text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                {dict.calc.totalLabel} · {dict.calc.linesCount(grand.calcCount)}
              </div>
              <div class="mono-num text-xl sm:text-2xl font-bold text-ink leading-tight mt-0.5">
                {grandFormatted}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyText(String(Math.round(grand.sum)))}
              disabled={grand.calcCount === 0}
              class="paper-key bg-surface text-ink text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 shrink-0"
            >
              <Copy class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{dict.calc.copyTotalBtn}</span>
            </button>
          </div>

          <div class="flex items-center gap-2">
            {onExportReceipt && (
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  onExportReceipt();
                }}
                disabled={grand.calcCount === 0}
                class="paper-key bg-surface text-ink text-xs font-bold px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
              >
                <Receipt class="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>{dict.calc.receiptBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openBridgeForAmount(grand.sum, sheet.title)}
              disabled={grand.sum <= 0}
              class="paper-key flex-1 bg-spruce text-surface text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
            >
              <span>{dict.calc.sendWalletomyBtn}</span>
              <ArrowRight class="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </section>

      {/* Fitts-Law Thumb Symbol Keybar */}
      <SymbolDock
        onInsert={handleInsertToken}
        onInsertTotalLine={handleInsertTotalLine}
        onSendToWalletomy={() => openBridgeForAmount(grand.sum, sheet.title)}
        canSendWalletomy={grand.sum > 0}
      />
    </div>
  );
}
