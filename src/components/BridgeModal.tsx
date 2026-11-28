import { useEffect, useState } from 'preact/hooks';
import { Copy, ExternalLink } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatIdr } from '../lib/currencyRates';
import { impactLight, impactMedium, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { buildWalletomyBridgeUrl, generateQrDataUrl } from '../lib/qrSync';
import {
  bridgeTarget,
  settings,
  showToast,
  updateSettings,
} from '../store/calctopsyStore';
import type { WalletomyCategory } from '../types/calctopsy';
import { ModalSheet } from './ui/ModalSheet';

const CATEGORY_LIST: WalletomyCategory[] = [
  'food',
  'transport',
  'bills',
  'fun',
  'shopping',
  'other',
];

export function BridgeModal() {
  const target = bridgeTarget.value;
  const currentLang = lang.value;
  const dict = getDict(currentLang);
  const s = settings.value;

  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<WalletomyCategory>('other');
  const [walletomyUrl, setWalletomyUrl] = useState(s.walletomyUrl);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!target) return;
    setEntryType(target.type);
    setAmount(Math.max(0, Math.round(target.amount)));
    setNote(target.note);
    setCategory(target.category);
    setWalletomyUrl(s.walletomyUrl);
  }, [target, s.walletomyUrl]);

  const bridgeUrl = buildWalletomyBridgeUrl(
    {
      type: entryType,
      amount,
      note,
      category,
    },
    walletomyUrl
  );

  useEffect(() => {
    if (!target) return;
    let active = true;
    void generateQrDataUrl(bridgeUrl).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [target, bridgeUrl]);

  if (!target) return null;

  const handleClose = () => {
    bridgeTarget.value = null;
  };

  const handleOpenWalletomy = () => {
    void impactMedium();
    if (walletomyUrl.trim() && walletomyUrl !== s.walletomyUrl) {
      void updateSettings({ walletomyUrl: walletomyUrl.trim() });
    }
    window.open(bridgeUrl, '_blank', 'noopener,noreferrer');
    handleClose();
  };

  const handleCopyLink = async () => {
    void impactLight();
    try {
      await navigator.clipboard.writeText(bridgeUrl);
      void notifySuccess();
      showToast(dict.toast.linkCopied);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <ModalSheet
      open={Boolean(target)}
      onClose={handleClose}
      badge={dict.bridge.badge}
      badgeClass="bg-marigold text-ink"
      title={dict.bridge.title}
    >
      <p class="text-xs text-ink-muted leading-relaxed">{dict.bridge.subtitle}</p>

      {/* Expense / Income Toggle */}
      <div class="grid grid-cols-2 gap-2">
        {(['expense', 'income'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => {
              void impactLight();
              setEntryType(mode);
            }}
            class={cn(
              'paper-key py-2 px-3 rounded-xl text-xs font-bold',
              entryType === mode
                ? mode === 'expense'
                  ? 'bg-terracotta text-surface'
                  : 'bg-spruce text-surface'
                : 'bg-well text-ink-muted'
            )}
          >
            {mode === 'expense' ? dict.bridge.typeExpense : dict.bridge.typeIncome}
          </button>
        ))}
      </div>

      {/* Amount & Note */}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="space-y-1 block">
          <span class="text-[11px] font-bold text-ink-muted">{dict.bridge.amountLabel}</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={String(amount)}
            onInput={(e) =>
              setAmount(Math.max(0, Math.round(Number((e.target as HTMLInputElement).value) || 0)))
            }
            class="w-full bg-well/60 border-[1.5px] border-border rounded-xl px-3 py-2 mono-num text-sm font-bold text-ink focus:outline-none focus:bg-surface"
          />
          <div class="mono-num text-[11px] font-bold text-spruce">
            {formatIdr(amount, currentLang)}
          </div>
        </label>

        <label class="space-y-1 block">
          <span class="text-[11px] font-bold text-ink-muted">{dict.bridge.noteLabel}</span>
          <input
            type="text"
            value={note}
            onInput={(e) => setNote((e.target as HTMLInputElement).value)}
            placeholder={dict.bridge.notePlaceholder}
            class="w-full bg-well/60 border-[1.5px] border-border rounded-xl px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:bg-surface"
          />
        </label>
      </div>

      {/* Category Chips */}
      <div class="space-y-1.5">
        <div class="text-[11px] font-bold text-ink-muted">{dict.bridge.categoryLabel}</div>
        <div class="flex flex-wrap gap-1.5">
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                void impactLight();
                setCategory(cat);
              }}
              class={cn(
                'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                category === cat ? 'bg-marigold text-ink' : 'bg-well text-ink-muted'
              )}
            >
              {dict.bridge.categories[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Target Walletomy Base URL */}
      <label class="space-y-1 block">
        <span class="text-[11px] font-bold text-ink-muted">{dict.bridge.urlLabel}</span>
        <input
          type="url"
          value={walletomyUrl}
          onInput={(e) => setWalletomyUrl((e.target as HTMLInputElement).value)}
          class="w-full bg-well/60 border-[1.5px] border-border rounded-xl px-3 py-1.5 mono-num text-xs text-ink focus:outline-none focus:bg-surface"
        />
      </label>

      {/* QR Code Preview */}
      {qrUrl && (
        <div class="paper-well p-3 flex items-center gap-3 bg-canvas">
          <img
            src={qrUrl}
            alt="Walletomy Bridge QR"
            class="w-24 h-24 rounded-xl border-[1.5px] border-border bg-surface shrink-0"
          />
          <p class="text-[11px] font-medium text-ink-muted leading-relaxed">
            {dict.bridge.qrHint}
          </p>
        </div>
      )}

      {/* Actions */}
      <div class="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => void handleCopyLink()}
          class="paper-key bg-well text-ink text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5"
        >
          <Copy class="w-3.5 h-3.5" strokeWidth={2.25} />
          <span>{dict.bridge.copyLinkBtn}</span>
        </button>

        <button
          type="button"
          onClick={handleOpenWalletomy}
          disabled={amount <= 0}
          class="paper-key flex-1 bg-spruce text-surface text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
        >
          <span>{dict.bridge.openBtn}</span>
          <ExternalLink class="w-3.5 h-3.5" strokeWidth={2.5} />
        </button>
      </div>
    </ModalSheet>
  );
}
