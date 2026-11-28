import { ArrowRight } from 'lucide-preact';
import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';

interface SymbolDockProps {
  onInsert: (token: string) => void;
  onInsertTotalLine: () => void;
  onSendToWalletomy: () => void;
  canSendWalletomy: boolean;
}

const SYMBOL_KEYS: Array<{ label: string; insert: string; dark?: boolean }> = [
  { label: '+', insert: ' + ', dark: true },
  { label: '-', insert: ' - ', dark: true },
  { label: '×', insert: ' * ', dark: true },
  { label: '÷', insert: ' / ', dark: true },
  { label: '%', insert: '%', dark: true },
  { label: 'k', insert: 'k' },
  { label: 'jt', insert: 'jt' },
  { label: '( )', insert: '()' },
];

export function SymbolDock({
  onInsert,
  onInsertTotalLine,
  onSendToWalletomy,
  canSendWalletomy,
}: SymbolDockProps) {
  const dict = getDict(lang.value);

  return (
    <div
      data-tour="symbol-dock"
      class="paper-card p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      aria-label={dict.calc.quickChipsTitle}
    >
      {SYMBOL_KEYS.map((key) => (
        <button
          key={key.label}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            void impactLight();
            onInsert(key.insert);
          }}
          class={
            key.dark
              ? 'paper-key bg-graphite text-surface mono-num text-xs font-bold px-2.5 min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center shrink-0'
              : 'paper-key bg-well hover:bg-surface text-ink mono-num text-xs font-bold px-2.5 min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center shrink-0'
          }
        >
          {key.label}
        </button>
      ))}

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          void impactLight();
          onInsertTotalLine();
        }}
        class="paper-key bg-amber text-ink mono-num text-xs font-bold px-3 min-h-[38px] rounded-xl flex items-center justify-center shrink-0"
      >
        {dict.calc.dockTotal}
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          void impactLight();
          onSendToWalletomy();
        }}
        disabled={!canSendWalletomy}
        class="paper-key bg-signal text-surface text-xs font-bold px-3 min-h-[38px] rounded-xl flex items-center gap-1 shrink-0 ml-auto"
      >
        <ArrowRight class="w-3.5 h-3.5" strokeWidth={2.5} />
        <span>{dict.calc.dockWalletomy}</span>
      </button>
    </div>
  );
}
