import type { Lang, SplitBillState } from '../types/calctopsy';
import { formatIdr } from './currencyRates';
import { getDict } from './i18n';

export interface PersonSplitBreakdown {
  personId: string;
  name: string;
  paid: boolean;
  itemsSubtotal: number;
  extrasDelta: number;
  total: number;
  itemNames: string[];
}

export interface SplitBillResult {
  itemsSubtotal: number;
  taxAmount: number;
  serviceAmount: number;
  deliveryFee: number;
  discountAmount: number;
  grandTotal: number;
  people: PersonSplitBreakdown[];
}

export function calculateSplitBill(state: SplitBillState): SplitBillResult {
  const people = state.people;
  const personCount = people.length;

  const subtotalByPerson = new Map<string, number>();
  const itemsByPerson = new Map<string, string[]>();
  for (const p of people) {
    subtotalByPerson.set(p.id, 0);
    itemsByPerson.set(p.id, []);
  }

  let itemsSubtotal = 0;

  for (const item of state.items) {
    const price = Math.max(0, item.price);
    if (price <= 0) continue;
    itemsSubtotal += price;

    const validTargets = item.assignedTo.filter((id) => subtotalByPerson.has(id));
    const recipients = validTargets.length > 0 ? validTargets : people.map((p) => p.id);
    if (recipients.length === 0) continue;

    const share = price / recipients.length;
    for (const pid of recipients) {
      subtotalByPerson.set(pid, (subtotalByPerson.get(pid) ?? 0) + share);
      itemsByPerson.get(pid)?.push(item.name.trim() || 'Item');
    }
  }

  const taxAmount = itemsSubtotal * (Math.max(0, state.taxPercent) / 100);
  const serviceAmount = itemsSubtotal * (Math.max(0, state.servicePercent) / 100);
  const deliveryFee = Math.max(0, state.deliveryFee);
  const discountAmount = Math.max(0, state.discountAmount);

  const rawGrandTotal = itemsSubtotal + taxAmount + serviceAmount + deliveryFee - discountAmount;
  const grandTotal = Math.max(0, Math.round(rawGrandTotal));

  const breakdowns: PersonSplitBreakdown[] = [];
  if (personCount === 0) {
    return {
      itemsSubtotal: Math.round(itemsSubtotal),
      taxAmount: Math.round(taxAmount),
      serviceAmount: Math.round(serviceAmount),
      deliveryFee: Math.round(deliveryFee),
      discountAmount: Math.round(discountAmount),
      grandTotal,
      people: [],
    };
  }

  let runningRounded = 0;
  for (const p of people) {
    const pSub = subtotalByPerson.get(p.id) ?? 0;
    const ratio = itemsSubtotal > 0 ? pSub / itemsSubtotal : 1 / personCount;
    const exactTotal = Math.max(0, grandTotal * ratio);
    const roundedTotal = Math.round(exactTotal);
    runningRounded += roundedTotal;

    breakdowns.push({
      personId: p.id,
      name: p.name,
      paid: p.paid,
      itemsSubtotal: Math.round(pSub),
      extrasDelta: roundedTotal - Math.round(pSub),
      total: roundedTotal,
      itemNames: itemsByPerson.get(p.id) ?? [],
    });
  }

  // Reconcile any +/-1 IDR rounding difference onto the largest active share
  const diff = grandTotal - runningRounded;
  if (diff !== 0 && breakdowns.length > 0) {
    let targetIdx = 0;
    for (let i = 1; i < breakdowns.length; i++) {
      if (breakdowns[i].total > breakdowns[targetIdx].total) {
        targetIdx = i;
      }
    }
    breakdowns[targetIdx].total = Math.max(0, breakdowns[targetIdx].total + diff);
    breakdowns[targetIdx].extrasDelta =
      breakdowns[targetIdx].total - breakdowns[targetIdx].itemsSubtotal;
  }

  return {
    itemsSubtotal: Math.round(itemsSubtotal),
    taxAmount: Math.round(taxAmount),
    serviceAmount: Math.round(serviceAmount),
    deliveryFee: Math.round(deliveryFee),
    discountAmount: Math.round(discountAmount),
    grandTotal,
    people: breakdowns,
  };
}

export function buildWhatsAppSummary(
  state: SplitBillState,
  result: SplitBillResult,
  lang: Lang
): string {
  const dict = getDict(lang);
  const title = state.title.trim() || dict.split.billTitlePlaceholder;
  const lines: string[] = [
    dict.split.waHeader(title),
    dict.split.waTotalLine(formatIdr(result.grandTotal, lang)),
  ];

  const extraParts: string[] = [];
  if (state.taxPercent > 0) extraParts.push(`Tax ${state.taxPercent}%`);
  if (state.servicePercent > 0) extraParts.push(`Service ${state.servicePercent}%`);
  if (state.deliveryFee > 0) extraParts.push(`Ongkir ${formatIdr(state.deliveryFee, lang)}`);
  if (state.discountAmount > 0) extraParts.push(`Promo -${formatIdr(state.discountAmount, lang)}`);
  if (extraParts.length > 0) {
    lines.push(dict.split.waExtrasLine(extraParts.join(' · ')));
  }

  lines.push('');
  for (const p of result.people) {
    const badge = p.paid ? dict.split.paidStamp : dict.split.unpaidStamp;
    lines.push(`• ${p.name}: *${formatIdr(p.total, lang)}* [${badge}]`);
  }

  lines.push('');
  lines.push(`— ${dict.split.waFooter}`);
  return lines.join('\n');
}
