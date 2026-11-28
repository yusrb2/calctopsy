import type { Lang, NotebookSheet, SplitBillState } from '../types/calctopsy';

export interface SheetTemplate {
  id: string;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  content: Record<Lang, string>;
}

export const STARTER_TEMPLATES: SheetTemplate[] = [
  {
    id: 'monthly-budget',
    title: {
      id: 'Hitung Bulanan',
      en: 'Monthly Budget',
    },
    subtitle: {
      id: 'Pakai variabel gaji, kost, dan jatah makan.',
      en: 'Uses variables for salary, rent, and daily meals.',
    },
    content: {
      id: [
        '# Pos Bulanan',
        'gaji = 4.2jt',
        'kost = 750rb',
        'makan = 20x 25k',
        'sisa = gaji - kost - makan',
        '',
        '# Jajan & kopi minggu ini',
        'kopi 25k + roti 15k',
        'parkir 5k + bensin 40k',
        'total',
      ].join('\n'),
      en: [
        '# Monthly Plan',
        'salary = 4.2jt',
        'rent = 750rb',
        'meals = 20x 25k',
        'left = salary - rent - meals',
        '',
        '# Coffee & snacks this week',
        'coffee 25k + toast 15k',
        'parking 5k + fuel 40k',
        'total',
      ].join('\n'),
    },
  },
  {
    id: 'discount-tax',
    title: {
      id: 'Cek Diskon & Pajak',
      en: 'Discount & Tax Check',
    },
    subtitle: {
      id: 'Hitung diskon ganda asli plus PPN 11%.',
      en: 'Check real stacked discounts plus 11% tax.',
    },
    content: {
      id: [
        '# Cek Harga Promo',
        'diskon 50% + 20% dari 300k',
        '450k - 20%',
        '120k + 11%',
        '18.5 USD ke IDR',
      ].join('\n'),
      en: [
        '# Real Promo Check',
        'discount 50% + 20% of 300k',
        '450k - 20%',
        '120k + 11%',
        '18.5 USD to IDR',
      ].join('\n'),
    },
  },
  {
    id: 'overtime-hours',
    title: {
      id: 'Hitung Jam Lembur',
      en: 'Work Hours & Units',
    },
    subtitle: {
      id: 'Hitung jam kerja dikurangi istirahat & konversi satuan.',
      en: 'Calculate shift duration minus break and quick units.',
    },
    content: {
      id: [
        '# Shift & Lembur',
        '08:00 ke 17:30 - 45m',
        '8.5 jam * 35k',
        '',
        '# Konversi Harian',
        '2.5 km ke m',
        '750 gr ke kg',
      ].join('\n'),
      en: [
        '# Shift & Overtime',
        '08:00 to 17:30 - 45m',
        '8.5 hrs * 35k',
        '',
        '# Quick Units',
        '2.5 km to m',
        '750 gr to kg',
      ].join('\n'),
    },
  },
];

export function createInitialSheet(lang: Lang): NotebookSheet {
  const now = Date.now();
  return {
    id: 'sheet-home',
    title: lang === 'id' ? 'Catatan Harian' : 'Daily Scratchpad',
    content:
      lang === 'id'
        ? 'kopi 25k + roti 15k\n300k - 20%\ntotal'
        : 'coffee 25k + toast 15k\n300k - 20%\ntotal',
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialSplitBill(lang: Lang): SplitBillState {
  return {
    id: 'main',
    title: lang === 'id' ? 'Ngopi Sore' : 'Coffee Run',
    people: [
      { id: 'p-1', name: lang === 'id' ? 'Kamu' : 'You', paid: true },
      { id: 'p-2', name: 'Raka', paid: false },
      { id: 'p-3', name: 'Dina', paid: false },
    ],
    items: [
      {
        id: 'i-1',
        name: lang === 'id' ? 'Es Kopi Susu' : 'Iced Latte',
        price: 28000,
        assignedTo: ['p-1'],
      },
      {
        id: 'i-2',
        name: lang === 'id' ? 'Kentang Goreng (Sharing)' : 'Loaded Fries (Shared)',
        price: 45000,
        assignedTo: [],
      },
      {
        id: 'i-3',
        name: 'Matcha Latte',
        price: 32000,
        assignedTo: ['p-2', 'p-3'],
      },
    ],
    taxPercent: 10,
    servicePercent: 5,
    deliveryFee: 0,
    discountAmount: 0,
    updatedAt: Date.now(),
  };
}
