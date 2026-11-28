import { Calculator, FolderOpen, Users } from 'lucide-preact';
import { cn } from '../lib/cn';
import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import type { TabId } from '../types/calctopsy';

interface TabNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  hidden?: boolean;
}

const TAB_ITEMS: Array<{
  id: TabId;
  activeClass: string;
}> = [
  { id: 'calc', activeClass: 'bg-signal text-surface' },
  { id: 'split', activeClass: 'bg-amber text-ink' },
  { id: 'sheets', activeClass: 'bg-well text-ink' },
];

function renderTabIcon(id: TabId, isActive: boolean) {
  const cls = cn('w-[18px] h-[18px] transition-transform duration-100', isActive && 'scale-105');
  switch (id) {
    case 'calc':
      return <Calculator class={cls} strokeWidth={2.25} />;
    case 'split':
      return <Users class={cls} strokeWidth={2.25} />;
    case 'sheets':
      return <FolderOpen class={cls} strokeWidth={2.25} />;
  }
}

export function TabNav({ activeTab, onSelect, hidden = false }: TabNavProps) {
  if (hidden) return null;
  const dict = getDict(lang.value);

  return (
    <nav
      aria-label="Primary navigation"
      class="shrink-0 z-40 px-3.5 pt-1 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <div class="max-w-[420px] mx-auto rounded-full bg-graphite text-surface p-1.5 border-[1.5px] border-border shadow-[0_8px_18px_-6px_rgba(24,26,28,0.38)] grid grid-cols-3 gap-1">
        {TAB_ITEMS.map((tab) => {
          const isActive = activeTab === tab.id;
          const label = dict.tabs[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              data-tour={`tab-${tab.id}`}
              onClick={() => {
                if (activeTab !== tab.id) {
                  void impactLight();
                  onSelect(tab.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              class={cn(
                'paper-btn flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full min-h-[44px]',
                isActive
                  ? tab.activeClass
                  : 'bg-transparent text-surface/75 hover:text-surface hover:bg-surface/10'
              )}
            >
              {renderTabIcon(tab.id, isActive)}
              <span class="text-[11px] font-bold tracking-tight leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
