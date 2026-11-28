import { useEffect, useRef, useState } from 'preact/hooks';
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
  insertTotalTrigger?: number;
}

export function NotepadCalc({ onExportReceipt, insertTotalTrigger = 0 }: NotepadCalcProps) {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const sheet = activeSheet.value;
  const rows = evaluatedLines.value;
  const grand = sheetGrandTotal.value;

  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const prevTrigger = useRef(insertTotalTrigger);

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

  const handleInsertTotalLine = () => {
    const clean = lines.length === 1 && lines[0].trim() === '' ? ['total'] : [...lines, 'total'];
    commitLines(clean);
    focusRow(clean.length - 1, 5);
  };

  useEffect(() => {
    if (insertTotalTrigger !== prevTrigger.current) {
      prevTrigger.current = insertTotalTrigger;
      handleInsertTotalLine();
    }
  });

  const handleLineChange = (idx: number, nextVal: string) => {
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

  const handleCopyAnswer = async (rawCopy: string, displayLabel: string, idx?: number) => {
    void impactMedium();
    try {
      await navigator.clipboard.writeText(rawCopy);
    } catch {
      // Ignore clipboard failure
    }
    showToast(dict.toast.copiedValue(displayLabel));
    if (typeof idx === 'number') {
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 950);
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

  const activeLineEmpty = (lines[Math.min(focusedIdx, lines.length - 1)] ?? '').trim() === '';
  const sheetEmpty = sheet.content.trim() === '';
  const showHelperChips = sheetEmpty || activeLineEmpty;
  const grandFormatted = formatIdr(grand.sum, currentLang);

  return (
    <div class="flex-1 min-h-0 flex flex-col gap-2">
      {/* Scrollable Thermal Paper-Tape Sheet */}
      <section data-tour="paper-tape" class="paper-card flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Sheet Title & Action Strip */}
        <div class="shrink-0 px-3.5 pt-3 pb-2 bg-surface flex items-center justify-between gap-2 border-b-[1.5px] border-border">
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
              class="paper-key bg-signal-soft text-signal text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1"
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
                class="paper-key bg-well text-ink-muted hover:text-stamp-red text-xs font-bold px-2.5 py-1.5 rounded-xl"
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
                  class="paper-key bg-stamp-red text-surface text-[11px] font-bold px-2.5 py-1.5 rounded-xl"
                >
                  {dict.calc.confirmClearBtn}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Paper-Tape Rows */}
        <div class="flex-1 min-h-0 overflow-y-auto divide-y divide-dashed divide-perforation bg-surface">
          {rows.map((row, idx) => {
            const isHeader = row.kind === 'header';
            const isSummary = row.kind === 'summary';
            const hasAnswer = row.value !== null && row.formatted !== '';
            const reuseToken = row.varName
              ? row.varName
              : row.value !== null
                ? String(Math.round(row.value * 100) / 100)
                : '';

            return (
              <div key={idx} class="px-3 py-1.5 transition-colors focus-within:bg-well/35">
                <div class="flex items-center gap-1.5 min-h-[34px]">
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
                        ? 'font-display font-bold text-signal'
                        : isSummary
                          ? 'font-mono font-bold text-signal uppercase tracking-wide text-xs'
                          : 'font-medium text-ink'
                    )}
                  />

                  {hasAnswer && (
                    <div
                      aria-hidden="true"
                      class="hidden sm:block flex-1 max-w-[40px] min-w-[8px] border-b-[1.5px] border-dotted border-perforation"
                    />
                  )}

                  {hasAnswer && (
                    <div class="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyAnswer(
                            row.value !== null
                              ? String(Math.round(row.value * 100) / 100)
                              : row.formatted,
                            row.formatted,
                            idx
                          )
                        }
                        aria-label={dict.calc.copyAnswerAria}
                        title={dict.calc.copyAnswerAria}
                        class={cn(
                          'px-2.5 py-1 rounded-full mono-num text-xs sm:text-[13px] font-bold flex items-center gap-1 cursor-pointer',
                          isSummary
                            ? 'bg-signal text-surface border-[1.5px] border-border shadow-[2px_2px_0px_#181A1C] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'
                            : 'amber-pill'
                        )}
                      >
                        <span>{row.formatted}</span>
                        {copiedIdx === idx && <Check class="w-3 h-3" strokeWidth={2.75} />}
                      </button>

                      {reuseToken && idx !== focusedIdx && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            void impactLight();
                            handleInsertToken(reuseToken);
                          }}
                          aria-label={dict.calc.reuseAnswerAria}
                          title={dict.calc.reuseAnswerAria}
                          class="paper-key w-6 h-6 rounded-full bg-well text-ink mono-num text-xs font-bold flex items-center justify-center"
                        >
                          +
                        </button>
                      )}
                    </div>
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
                      class="p-1 text-ink-muted/60 hover:text-stamp-red rounded-lg shrink-0 cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  )}
                </div>

                {row.hint && (
                  <div class="pl-6 pt-0.5 text-[11px] font-semibold text-signal">
                    {row.hint}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Clickable Inline Helper Chips on Blank Line / Empty Sheet */}
      {showHelperChips && (
        <div class="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {dict.calc.helperChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                void impactLight();
                if (chip.insert === 'total') {
                  handleInsertTotalLine();
                } else {
                  handleInsertToken(chip.insert);
                }
              }}
              class="paper-key bg-surface text-ink text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Sticky Compact Grand Total + Walletomy Strip */}
      <div
        data-tour="walletomy-bridge"
        class="shrink-0 paper-card bg-surface px-3.5 py-2 flex items-center justify-between gap-2"
      >
        <div class="min-w-0">
          <div class="mono-num text-[10px] font-bold uppercase tracking-wider text-ink-muted truncate">
            {dict.calc.totalLabel} · {dict.calc.linesCount(grand.calcCount)}
          </div>
          <div class="mono-num text-base sm:text-lg font-bold text-ink leading-tight">
            {grandFormatted}
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyAnswer(String(Math.round(grand.sum)), grandFormatted)}
            disabled={grand.calcCount === 0}
            aria-label={dict.calc.copyTotalBtn}
            title={dict.calc.copyTotalBtn}
            class="paper-key bg-well text-ink text-xs font-bold p-2 rounded-xl flex items-center justify-center"
          >
            <Copy class="w-3.5 h-3.5" strokeWidth={2.25} />
          </button>

          {onExportReceipt && (
            <button
              type="button"
              onClick={() => {
                void impactLight();
                onExportReceipt();
              }}
              disabled={grand.calcCount === 0}
              aria-label={dict.calc.receiptBtn}
              title={dict.calc.receiptBtn}
              class="paper-key bg-well text-ink text-xs font-bold p-2 rounded-xl flex items-center justify-center"
            >
              <Receipt class="w-3.5 h-3.5" strokeWidth={2.25} />
            </button>
          )}

          <button
            type="button"
            onClick={() => openBridgeForAmount(grand.sum, sheet.title)}
            disabled={grand.sum <= 0}
            class="paper-key bg-signal text-surface text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
          >
            <span>{dict.calc.dockWalletomy}</span>
            <ArrowRight class="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Fitts-Law Thumb Symbol Keybar */}
      <div class="shrink-0">
        <SymbolDock
          onInsert={handleInsertToken}
          onInsertTotalLine={handleInsertTotalLine}
          onSendToWalletomy={() => openBridgeForAmount(grand.sum, sheet.title)}
          canSendWalletomy={grand.sum > 0}
        />
      </div>
    </div>
  );
}
