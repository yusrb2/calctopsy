import { Check } from 'lucide-preact';
import { toastMessage } from '../store/calctopsyStore';

export function ToastBar() {
  const msg = toastMessage.value;
  if (!msg) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      class="fixed bottom-[calc(5.3rem+env(safe-area-inset-bottom))] inset-x-0 z-50 px-4 pointer-events-none flex justify-center"
    >
      <div class="inline-flex items-center gap-2 rounded-full bg-graphite text-amber border-[1.5px] border-border shadow-[2px_2px_0px_#181A1C] px-4 py-2 text-xs font-bold">
        <Check class="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
        <span>{msg}</span>
      </div>
    </div>
  );
}
