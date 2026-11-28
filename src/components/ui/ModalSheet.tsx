import { useEffect } from 'preact/hooks';
import { X } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { cn } from '../../lib/cn';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  badge?: string;
  badgeClass?: string;
  children: ComponentChildren;
  maxWidthClass?: string;
}

export function ModalSheet({
  open,
  onClose,
  title,
  badge,
  badgeClass = 'bg-spruce-soft text-spruce',
  children,
  maxWidthClass = 'max-w-md',
}: ModalSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      class="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/55"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        class={cn(
          'w-full bg-surface border-[1.5px] border-border shadow-[3px_3px_0px_#161917] rounded-t-[26px] sm:rounded-[24px] p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 max-h-[88dvh] overflow-y-auto',
          maxWidthClass
        )}
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1 min-w-0">
            {badge && (
              <span class={cn('paper-pill text-[10px] border border-border', badgeClass)}>
                {badge}
              </span>
            )}
            <h3 class="font-display text-base sm:text-lg font-bold text-ink leading-snug">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            class="paper-key w-8 h-8 rounded-full bg-well text-ink flex items-center justify-center shrink-0"
          >
            <X class="w-4 h-4" strokeWidth={2.25} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
