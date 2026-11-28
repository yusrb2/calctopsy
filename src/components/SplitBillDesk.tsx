import { useState } from 'preact/hooks';
import { ArrowRight, Copy, Plus, RotateCcw, Trash2, UserPlus } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatIdr } from '../lib/currencyRates';
import { impactLight, impactMedium, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { parseQuickNumber } from '../lib/mathEngine';
import { buildWhatsAppSummary, calculateSplitBill } from '../lib/splitBillEngine';
import { createInitialSplitBill } from '../lib/templates';
import {
  bridgeTarget,
  showToast,
  splitBill,
  updateSplitBill,
} from '../store/calctopsyStore';

export function SplitBillDesk() {
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const bill = splitBill.value;
  const result = calculateSplitBill(bill);

  const [friendInput, setFriendInput] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');

  const handleAddFriend = (e: Event) => {
    e.preventDefault();
    const clean = friendInput.trim();
    if (!clean) return;
    void impactLight();
    setFriendInput('');
    void updateSplitBill((prev) => ({
      ...prev,
      people: [
        ...prev.people,
        { id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, name: clean, paid: false },
      ],
    }));
  };

  const handleAddItem = (e: Event) => {
    e.preventDefault();
    const parsedPrice = parseQuickNumber(itemPrice);
    if (parsedPrice <= 0) return;
    void impactLight();
    const cleanName = itemName.trim() || `Menu ${bill.items.length + 1}`;
    setItemName('');
    setItemPrice('');
    void updateSplitBill((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `i-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: cleanName,
          price: Math.round(parsedPrice),
          assignedTo: [],
        },
      ],
    }));
  };

  const toggleItemAssignee = (itemId: string, personId: string) => {
    void impactLight();
    void updateSplitBill((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== itemId) return item;
        const exists = item.assignedTo.includes(personId);
        const nextAssigned = exists
          ? item.assignedTo.filter((id) => id !== personId)
          : [...item.assignedTo, personId];
        return { ...item, assignedTo: nextAssigned };
      }),
    }));
  };

  const setItemEveryone = (itemId: string) => {
    void impactLight();
    void updateSplitBill((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, assignedTo: [] } : item
      ),
    }));
  };

  const handleCopyWhatsApp = async () => {
    void impactLight();
    const text = buildWhatsAppSummary(bill, result, currentLang);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    void notifySuccess();
    showToast(dict.toast.copied);
  };

  return (
    <div class="space-y-4">
      {/* Header & Friends Card */}
      <section class="paper-card p-4 space-y-3.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="paper-pill text-[10px] bg-spruce-soft text-spruce border border-border">
              {dict.split.badge}
            </span>
            <h2 class="font-display text-base sm:text-lg font-bold text-ink mt-1.5">
              {dict.split.title}
            </h2>
            <p class="text-xs text-ink-muted">{dict.split.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void impactMedium();
              void updateSplitBill(() => createInitialSplitBill(currentLang));
            }}
            class="paper-key bg-well text-ink text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1 shrink-0"
          >
            <RotateCcw class="w-3 h-3" strokeWidth={2.25} />
            <span>{dict.split.resetBillBtn}</span>
          </button>
        </div>

        <label class="block space-y-1">
          <span class="text-[11px] font-bold text-ink-muted">{dict.split.billTitleLabel}</span>
          <input
            type="text"
            value={bill.title}
            onInput={(e) =>
              void updateSplitBill((prev) => ({
                ...prev,
                title: (e.target as HTMLInputElement).value,
              }))
            }
            placeholder={dict.split.billTitlePlaceholder}
            class="w-full bg-well/55 border-[1.5px] border-border rounded-xl px-3 py-2 text-sm font-bold text-ink focus:outline-none focus:bg-surface"
          />
        </label>

        {/* Friends List */}
        <div class="space-y-2">
          <div class="text-xs font-bold text-ink">{dict.split.friendsTitle}</div>
          <div class="flex flex-wrap gap-1.5">
            {bill.people.map((person) => (
              <div
                key={person.id}
                class="inline-flex items-center gap-1.5 bg-well border-[1.5px] border-border rounded-full pl-3 pr-1.5 py-1 text-xs font-bold text-ink"
              >
                <span>{person.name}</span>
                {bill.people.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      void impactLight();
                      void updateSplitBill((prev) => ({
                        ...prev,
                        people: prev.people.filter((p) => p.id !== person.id),
                        items: prev.items.map((it) => ({
                          ...it,
                          assignedTo: it.assignedTo.filter((id) => id !== person.id),
                        })),
                      }));
                    }}
                    aria-label={`Remove ${person.name}`}
                    class="w-5 h-5 rounded-full bg-surface text-ink-muted hover:text-terracotta flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddFriend} class="flex gap-2">
            <input
              type="text"
              value={friendInput}
              onInput={(e) => setFriendInput((e.target as HTMLInputElement).value)}
              placeholder={dict.split.friendPlaceholder}
              class="min-w-0 flex-1 bg-well/55 border-[1.5px] border-border rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:bg-surface"
            />
            <button
              type="submit"
              class="paper-key bg-spruce text-surface text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 shrink-0"
            >
              <UserPlus class="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{dict.split.addFriendBtn}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Items & Assignment Card */}
      <section class="paper-card p-4 space-y-3">
        <div class="text-xs font-bold text-ink">{dict.split.itemsTitle}</div>

        <form onSubmit={handleAddItem} class="grid grid-cols-12 gap-2">
          <input
            type="text"
            value={itemName}
            onInput={(e) => setItemName((e.target as HTMLInputElement).value)}
            placeholder={dict.split.itemNamePlaceholder}
            class="col-span-6 bg-well/55 border-[1.5px] border-border rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:bg-surface"
          />
          <input
            type="text"
            value={itemPrice}
            onInput={(e) => setItemPrice((e.target as HTMLInputElement).value)}
            placeholder={dict.split.itemPricePlaceholder}
            class="col-span-4 bg-well/55 border-[1.5px] border-border rounded-xl px-3 py-2 mono-num text-xs font-bold text-ink focus:outline-none focus:bg-surface"
          />
          <button
            type="submit"
            class="col-span-2 paper-key bg-marigold text-ink text-xs font-bold rounded-xl flex items-center justify-center"
            aria-label={dict.split.addItemBtn}
          >
            <Plus class="w-4 h-4" strokeWidth={2.5} />
          </button>
        </form>

        {bill.items.length === 0 ? (
          <p class="text-xs text-ink-muted py-2">{dict.split.emptyItems}</p>
        ) : (
          <div class="space-y-2">
            {bill.items.map((item) => {
              const isEveryone = item.assignedTo.length === 0;
              return (
                <div key={item.id} class="paper-well p-3 bg-canvas space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-ink truncate">{item.name}</span>
                    <div class="flex items-center gap-2 shrink-0">
                      <span class="mono-num text-xs font-bold text-ink">
                        {formatIdr(item.price, currentLang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void impactLight();
                          void updateSplitBill((prev) => ({
                            ...prev,
                            items: prev.items.filter((i) => i.id !== item.id),
                          }));
                        }}
                        aria-label={`Delete ${item.name}`}
                        class="text-ink-muted hover:text-terracotta cursor-pointer"
                      >
                        <Trash2 class="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setItemEveryone(item.id)}
                      class={cn(
                        'paper-key px-2.5 py-1 rounded-lg text-[11px] font-bold',
                        isEveryone ? 'bg-spruce text-surface' : 'bg-surface text-ink-muted'
                      )}
                    >
                      {dict.split.everyoneLabel}
                    </button>

                    {bill.people.map((person) => {
                      const active = item.assignedTo.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => toggleItemAssignee(item.id, person.id)}
                          class={cn(
                            'paper-key px-2.5 py-1 rounded-lg text-[11px] font-bold',
                            active ? 'bg-marigold text-ink' : 'bg-surface text-ink-muted'
                          )}
                        >
                          {person.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tax, Service, Delivery, Promo */}
        <div class="pt-2 ledger-rule space-y-2">
          <div class="text-xs font-bold text-ink">{dict.split.extrasTitle}</div>
          <div class="grid grid-cols-2 gap-2">
            <label class="space-y-1">
              <span class="text-[11px] font-semibold text-ink-muted">{dict.split.taxLabel}</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={String(bill.taxPercent)}
                onInput={(e) =>
                  void updateSplitBill((prev) => ({
                    ...prev,
                    taxPercent: Math.max(0, Number((e.target as HTMLInputElement).value) || 0),
                  }))
                }
                class="w-full bg-well/55 border-[1.5px] border-border rounded-xl px-2.5 py-1.5 mono-num text-xs font-bold text-ink"
              />
            </label>

            <label class="space-y-1">
              <span class="text-[11px] font-semibold text-ink-muted">{dict.split.serviceLabel}</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={String(bill.servicePercent)}
                onInput={(e) =>
                  void updateSplitBill((prev) => ({
                    ...prev,
                    servicePercent: Math.max(0, Number((e.target as HTMLInputElement).value) || 0),
                  }))
                }
                class="w-full bg-well/55 border-[1.5px] border-border rounded-xl px-2.5 py-1.5 mono-num text-xs font-bold text-ink"
              />
            </label>

            <label class="space-y-1">
              <span class="text-[11px] font-semibold text-ink-muted">{dict.split.deliveryLabel}</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={String(bill.deliveryFee)}
                onInput={(e) =>
                  void updateSplitBill((prev) => ({
                    ...prev,
                    deliveryFee: Math.max(0, Number((e.target as HTMLInputElement).value) || 0),
                  }))
                }
                class="w-full bg-well/55 border-[1.5px] border-border rounded-xl px-2.5 py-1.5 mono-num text-xs font-bold text-ink"
              />
            </label>

            <label class="space-y-1">
              <span class="text-[11px] font-semibold text-ink-muted">{dict.split.discountLabel}</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={String(bill.discountAmount)}
                onInput={(e) =>
                  void updateSplitBill((prev) => ({
                    ...prev,
                    discountAmount: Math.max(0, Number((e.target as HTMLInputElement).value) || 0),
                  }))
                }
                class="w-full bg-well/55 border-[1.5px] border-border rounded-xl px-2.5 py-1.5 mono-num text-xs font-bold text-terracotta"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Per-Person Settlement Summary Card */}
      <section data-tour="split-summary" class="paper-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="paper-pill text-[10px] bg-marigold text-ink border border-border">
              {dict.split.summaryBadge}
            </span>
            <h3 class="font-display text-base font-bold text-ink mt-1.5">
              {dict.split.summaryTitle}
            </h3>
          </div>
          <div class="text-right">
            <div class="text-[10px] font-bold uppercase text-ink-muted">
              {dict.split.grandTotalLabel}
            </div>
            <div class="mono-num text-lg font-bold text-ink">
              {formatIdr(result.grandTotal, currentLang)}
            </div>
          </div>
        </div>

        <div class="space-y-2">
          {result.people.map((p) => (
            <div
              key={p.personId}
              class="paper-well p-3 bg-surface flex items-center justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="text-sm font-bold text-ink truncate">{p.name}</div>
                <div class="mono-num text-xs font-bold text-spruce">
                  {formatIdr(p.total, currentLang)}
                </div>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    void updateSplitBill((prev) => ({
                      ...prev,
                      people: prev.people.map((person) =>
                        person.id === p.personId ? { ...person, paid: !person.paid } : person
                      ),
                    }));
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl mono-num text-[11px] font-bold',
                    p.paid
                      ? 'bg-spruce text-surface'
                      : 'bg-terracotta-soft text-terracotta'
                  )}
                >
                  {p.paid ? dict.split.paidStamp : dict.split.unpaidStamp}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void impactMedium();
                    bridgeTarget.value = {
                      amount: p.total,
                      note: `${bill.title || dict.split.title} (${p.name})`,
                      type: 'expense',
                      category: 'food',
                    };
                  }}
                  disabled={p.total <= 0}
                  title={dict.split.sendWalletomyShort}
                  class="paper-key bg-marigold text-ink px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1"
                >
                  <ArrowRight class="w-3 h-3" strokeWidth={2.5} />
                  <span>{dict.split.sendWalletomyShort}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleCopyWhatsApp()}
          disabled={result.grandTotal <= 0}
          class="paper-key w-full bg-spruce text-surface text-xs font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2"
        >
          <Copy class="w-4 h-4" strokeWidth={2.25} />
          <span>{dict.split.copyWaBtn}</span>
        </button>
      </section>
    </div>
  );
}
