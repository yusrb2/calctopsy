import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-preact';
import { cn } from '../lib/cn';
import { formatIdr, formatNumber } from '../lib/currencyRates';
import { impactLight, notifySuccess } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { activeTab, showToast, updateActiveSheet } from '../store/calctopsyStore';
import type { TabId } from '../types/calctopsy';

const TOUR_STORAGE_KEY = 'calctopsy-tour-v1-done';

export const tourActive = signal(false);
const tourStep = signal(0);

interface TourStepMeta {
  tab: TabId;
  selector: string;
}

const TOUR_STEPS: TourStepMeta[] = [
  { tab: 'calc', selector: '[data-tour="paper-tape"]' },
  { tab: 'calc', selector: '[data-tour="symbol-dock"]' },
  { tab: 'split', selector: '[data-tour="split-summary"]' },
  { tab: 'calc', selector: '[data-tour="walletomy-bridge"]' },
];

export function hasCompletedTour(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function openTour(startIndex = 0): void {
  tourStep.value = Math.max(0, Math.min(TOUR_STEPS.length - 1, startIndex));
  activeTab.value = TOUR_STEPS[tourStep.value].tab;
  tourActive.value = true;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function InteractiveTour() {
  const isOpen = tourActive.value;
  const stepIdx = tourStep.value;
  const currentLang = lang.value;
  const dict = getDict(currentLang);

  // Interactive sandbox states per step
  const [step1Added, setStep1Added] = useState(false);
  const [step2Discounted, setStep2Discounted] = useState(true);
  const [step2Totaled, setStep2Totaled] = useState(false);
  const [step3TaxOn, setStep3TaxOn] = useState(false);
  const [step3Paid, setStep3Paid] = useState(false);

  const [rect, setRect] = useState<SpotlightRect>({
    top: 84,
    left: 16,
    width: 320,
    height: 180,
  });
  const [tooltipSize, setTooltipSize] = useState({ width: 348, height: 300 });

  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const pillPopRef = useRef<HTMLSpanElement | null>(null);

  const popPill = useCallback(() => {
    if (!pillPopRef.current) return;
    gsap.fromTo(
      pillPopRef.current,
      { scale: 0.84, y: 3 },
      { scale: 1, y: 0, duration: 0.32, ease: 'back.out(2)' }
    );
  }, []);

  const measureTarget = useCallback((shouldScroll: boolean) => {
    const meta = TOUR_STEPS[tourStep.value];
    if (!meta) return;
    const el = document.querySelector(meta.selector) as HTMLElement | null;
    if (!el) return;

    if (shouldScroll) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const updateRect = () => {
      const box = el.getBoundingClientRect();
      const pad = 6;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const left = Math.max(8, box.left - pad);
      const top = Math.max(8, box.top - pad);
      const width = Math.min(vw - left - 8, box.width + pad * 2);
      const height = Math.min(vh - top - 8, box.height + pad * 2);
      setRect({
        top,
        left,
        width: Math.max(48, width),
        height: Math.max(44, height),
      });
    };

    updateRect();
    const t1 = window.setTimeout(updateRect, 200);
    const t2 = window.setTimeout(updateRect, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const meta = TOUR_STEPS[stepIdx];
    if (activeTab.value !== meta.tab) {
      activeTab.value = meta.tab;
    }

    let cleanupInner: (() => void) | undefined;
    const raf = window.requestAnimationFrame(() => {
      const timer = window.setTimeout(() => {
        cleanupInner = measureTarget(true);
        popPill();
      }, 65);
      cleanupInner = () => window.clearTimeout(timer);
    });

    const onViewportChange = () => {
      measureTarget(false);
    };
    window.addEventListener('resize', onViewportChange);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onViewportChange);
      cleanupInner?.();
    };
  }, [isOpen, stepIdx, measureTarget, popPill]);

  useEffect(() => {
    if (!isOpen || !spotlightRef.current) return;
    gsap.to(spotlightRef.current, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      duration: 0.34,
      ease: 'power3.out',
    });
  }, [isOpen, rect]);

  useLayoutEffect(() => {
    if (!isOpen || !tooltipRef.current) return;
    const box = tooltipRef.current.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      setTooltipSize({ width: box.width, height: box.height });
    }
  }, [isOpen, stepIdx, currentLang, step1Added, step2Discounted, step2Totaled, step3TaxOn, step3Paid]);

  const handleClose = useCallback((completed: boolean) => {
    markTourCompleted();
    tourActive.value = false;
    activeTab.value = 'calc';
    if (completed) {
      void notifySuccess();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const totalSteps = TOUR_STEPS.length;
  const copy = dict.tour.steps[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === totalSteps - 1;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 360;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 640;
  const cardWidth = Math.min(352, vw - 24);
  const gap = 12;

  const spaceBelow = vh - (rect.top + rect.height) - gap - 12;
  const spaceAbove = rect.top - gap - 12;

  let tooltipTop: number;
  if (spaceBelow >= tooltipSize.height || spaceBelow >= spaceAbove) {
    tooltipTop = Math.min(vh - tooltipSize.height - 12, rect.top + rect.height + gap);
  } else {
    tooltipTop = Math.max(12, rect.top - tooltipSize.height - gap);
  }
  tooltipTop = Math.max(12, Math.min(vh - tooltipSize.height - 12, tooltipTop));

  const centerTargetX = rect.left + rect.width / 2 - cardWidth / 2;
  const tooltipLeft = Math.max(12, Math.min(vw - cardWidth - 12, centerTargetX));

  // Computed live sandbox figures
  const step1Total = step1Added ? 50000 : 35000;
  const step2Value = step2Totaled ? 290000 : step2Discounted ? 240000 : 300000;
  const step3Total = step3TaxOn ? 66000 : 60000;
  const step3Each = step3Total / 2;

  return (
    <div
      class="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      {/* Click-blocker layer */}
      <div class="fixed inset-0" onClick={() => handleClose(false)} />

      {/* GSAP-animated Archival Marigold Spotlight Frame + Dark Ink Scrim */}
      <div
        ref={spotlightRef}
        class="fixed rounded-[22px] border-[3px] border-marigold pointer-events-none"
        style={{
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          boxShadow: '0 0 0 9999px rgba(22, 25, 23, 0.62)',
        }}
      />

      {/* Interactive Floating Card */}
      <div
        ref={tooltipRef}
        class="fixed paper-card p-4 space-y-3 z-[75]"
        style={{
          top: `${tooltipTop}px`,
          left: `${tooltipLeft}px`,
          width: `${cardWidth}px`,
        }}
      >
        <div class="flex items-center justify-between gap-2">
          <span class="paper-pill text-[10px] bg-marigold text-ink border border-border">
            {dict.tour.stepOf(stepIdx + 1, totalSteps)}
          </span>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              handleClose(false);
            }}
            class="paper-key inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-well text-ink text-xs font-bold"
          >
            <span>{dict.tour.skip}</span>
            <X class="w-3.5 h-3.5" strokeWidth={2.25} />
          </button>
        </div>

        <div class="space-y-1">
          <div class="mono-num text-[10px] font-bold uppercase tracking-wider text-spruce">
            {copy.badge}
          </div>
          <h3 class="font-display text-base font-bold text-ink leading-snug">{copy.title}</h3>
          <p class="text-xs text-ink-muted font-medium leading-relaxed">{copy.body}</p>
        </div>

        {/* Live Hands-On Mini Sandbox */}
        <div class="paper-well p-3 space-y-2.5 bg-canvas">
          <p class="text-[11px] font-bold text-ink-muted">{copy.hint}</p>

          {stepIdx === 0 && (
            <>
              <div class="bg-surface border-[1.5px] border-border rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <span class="text-xs font-medium text-ink truncate">
                  {step1Added ? dict.tour.step1SampleB : dict.tour.step1SampleA}
                </span>
                <span ref={pillPopRef} class="marigold-pill px-2.5 py-0.5 text-xs shrink-0">
                  {formatNumber(step1Total, currentLang)}
                </span>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setStep1Added((v) => !v);
                    popPill();
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                    step1Added ? 'bg-spruce text-surface' : 'bg-surface text-ink'
                  )}
                >
                  {dict.tour.step1BtnAdd}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void notifySuccess();
                    const sampleLine = step1Added
                      ? dict.tour.step1SampleB
                      : dict.tour.step1SampleA;
                    void updateActiveSheet({ content: sampleLine });
                    showToast(dict.toast.saved);
                  }}
                  class="paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-spruce-soft text-spruce"
                >
                  {dict.tour.step1BtnUse}
                </button>
              </div>
            </>
          )}

          {stepIdx === 1 && (
            <>
              <div class="bg-surface border-[1.5px] border-border rounded-xl px-2.5 py-2 space-y-1.5">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-medium text-ink">
                    {step2Discounted ? '300k - 20%' : '300k'}
                  </span>
                  <span class="mono-num text-xs font-bold text-ink-muted">
                    {formatNumber(step2Discounted ? 240000 : 300000, currentLang)}
                  </span>
                </div>
                {step2Totaled && (
                  <div class="flex items-center justify-between gap-2 text-xs pt-1 border-t border-dashed border-perforation">
                    <span class="font-medium text-ink">kopi 25k + parkir 25k</span>
                    <span class="mono-num text-xs font-bold text-ink-muted">50.000</span>
                  </div>
                )}
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-dashed border-perforation">
                  <span class="mono-num text-[11px] font-bold uppercase text-spruce">
                    {step2Totaled ? 'total' : 'hasil'}
                  </span>
                  <span ref={pillPopRef} class="marigold-pill px-2.5 py-0.5 text-xs">
                    {formatNumber(step2Value, currentLang)}
                  </span>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setStep2Discounted((v) => !v);
                    popPill();
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                    step2Discounted ? 'bg-spruce text-surface' : 'bg-surface text-ink'
                  )}
                >
                  {dict.tour.step2BtnDiscount}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setStep2Totaled((v) => !v);
                    popPill();
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                    step2Totaled ? 'bg-marigold text-ink' : 'bg-surface text-ink'
                  )}
                >
                  {dict.tour.step2BtnTotal}
                </button>
              </div>
            </>
          )}

          {stepIdx === 2 && (
            <>
              <div class="bg-surface border-[1.5px] border-border rounded-xl px-2.5 py-2 space-y-1.5">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-ink">{dict.tour.step3FriendA}</span>
                  <span class="paper-pill text-[9px] bg-spruce-soft text-spruce border border-border">
                    {dict.split.paidStamp}
                  </span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-ink">{dict.tour.step3FriendB}</span>
                  <div class="flex items-center gap-1.5">
                    <span ref={pillPopRef} class="marigold-pill px-2 py-0.5 text-[11px]">
                      {formatIdr(step3Each, currentLang)}
                    </span>
                    <span
                      class={cn(
                        'paper-pill text-[9px] border border-border',
                        step3Paid
                          ? 'bg-spruce text-surface'
                          : 'bg-terracotta-soft text-terracotta'
                      )}
                    >
                      {step3Paid ? dict.split.paidStamp : dict.split.unpaidStamp}
                    </span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setStep3TaxOn((v) => !v);
                    popPill();
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                    step3TaxOn ? 'bg-spruce text-surface' : 'bg-surface text-ink'
                  )}
                >
                  {dict.tour.step3BtnTax}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void impactLight();
                    setStep3Paid((v) => !v);
                    popPill();
                  }}
                  class={cn(
                    'paper-key px-2.5 py-1.5 rounded-xl text-[11px] font-bold',
                    step3Paid ? 'bg-marigold text-ink' : 'bg-surface text-ink'
                  )}
                >
                  {dict.tour.step3BtnPaid}
                </button>
              </div>
            </>
          )}

          {stepIdx === 3 && (
            <div class="bg-surface border-[1.5px] border-border rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink truncate">{dict.tour.step4PreviewNote}</div>
                <div class="text-[10px] font-medium text-ink-muted">{dict.tour.step4CtaHint}</div>
              </div>
              <span ref={pillPopRef} class="marigold-pill px-2.5 py-1 text-xs shrink-0">
                {formatIdr(35000, currentLang)} → Walletomy
              </span>
            </div>
          )}
        </div>

        {/* Step Dots & Back/Next Controls */}
        <div class="flex items-center justify-between gap-2 pt-0.5">
          <div class="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  void impactLight();
                  tourStep.value = idx;
                }}
                class={cn(
                  'h-2 rounded-full transition-all duration-200 cursor-pointer border border-border',
                  idx === stepIdx ? 'w-5 bg-marigold' : 'w-2 bg-well hover:bg-ink-muted'
                )}
                aria-label={`Step ${idx + 1}`}
              />
            ))}
          </div>

          <div class="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => {
                  void impactLight();
                  tourStep.value = Math.max(0, stepIdx - 1);
                }}
                class="paper-key px-3 py-1.5 min-h-[34px] rounded-xl bg-well text-ink text-xs font-bold flex items-center gap-1"
              >
                <ArrowLeft class="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>{dict.tour.back}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                void impactLight();
                if (isLast) {
                  handleClose(true);
                } else {
                  tourStep.value = Math.min(totalSteps - 1, stepIdx + 1);
                }
              }}
              class={cn(
                'paper-key px-3.5 py-1.5 min-h-[34px] rounded-xl text-xs font-bold flex items-center gap-1',
                isLast ? 'bg-marigold text-ink' : 'bg-spruce text-surface'
              )}
            >
              <span>{isLast ? dict.tour.finish : dict.tour.next}</span>
              {isLast ? (
                <Check class="w-3.5 h-3.5" strokeWidth={2.5} />
              ) : (
                <ArrowRight class="w-3.5 h-3.5" strokeWidth={2.25} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
