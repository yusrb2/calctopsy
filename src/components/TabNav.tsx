import { Calculator, FolderOpen, Users } from 'lucide-preact';
import { cn } from '../lib/cn';
import { impactLight } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import type { TabId } from '../types/calctopsy';

interface TabNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const TAB_ITEMS: Array<{
  id: TabId;
  activeClass: string;
}> = [
  { id: 'calc', activeClass: 'bg-marigold text-ink' },
  { id: 'split', activeClass: 'bg-spruce-soft text-spruce' },
  { id: 'sheets', activeClass: 'bg-well text-ink' },
];

function renderTabIcon(id: TabId, isActive: boolean) {
  const cls = cn('w-[18px] h-[18px] transition-transform duration-150', isActive && 'scale-105');
  switch (id) {
    case 'calc':
      return <Calculator class={cls} strokeWidth={2.25} />;
    case 'split':
      return <Users class={cls} strokeWidth={2.25} />;
    case 'sheets':
      return <FolderOpen class={cls} strokeWidth={2.25} />;
  }
}

export function TabNav({ activeTab, onSelect }: TabNavProps) {
  const dict = getDict(lang.value);

  return (
    <nav
      aria-label="Primary navigation"
      class="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-0 z-40 px-3.5 pointer-events-none"
    >
      <div class="max-w-[420px] mx-auto rounded-full bg-ink text-surface p-1.5 border-[1.5px] border-border shadow-[0_12px_24px_-6px_rgba(22,25,23,0.42)] grid grid-cols-3 gap-1 pointer-events-auto">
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
                'paper-btn flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-full min-h-[46px]',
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
