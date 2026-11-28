import { CircleHelp } from 'lucide-preact';
import { CalctopsyLogo } from './components/CalctopsyLogo';
import { cn } from './lib/cn';
import { impactLight } from './lib/haptics';
import { getDict, lang, setLang } from './lib/i18n';

export function App() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);

  return (
    <div class="min-h-dvh oat-canvas text-ink">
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
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      void impactLight();
                      setLang(code);
                    }}
                    aria-pressed={isSelected}
                    class={cn(
                      'paper-btn px-2 py-0.5 min-h-[26px] rounded-full font-mono text-[11px] font-bold uppercase tracking-wider',
                      isSelected ? 'bg-ink text-surface' : 'bg-transparent text-ink-muted hover:text-ink'
                    )}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label={dict.header.tourAria}
              class="paper-key w-8 h-8 rounded-full bg-marigold text-ink flex items-center justify-center shrink-0"
            >
              <CircleHelp class="w-4 h-4" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-lg mx-auto px-3.5 sm:px-4 pt-3 pb-24">
        <section class="paper-card p-5 space-y-2">
          <span class="paper-pill text-[10px] bg-spruce-soft text-spruce border border-border">
            {dict.loading.badge}
          </span>
          <p class="text-sm font-medium text-ink-muted">{dict.loading.subtitle}</p>
        </section>
      </main>
    </div>
  );
}
