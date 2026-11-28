import { signal } from '@preact/signals';
import type { Lang, TabId, WalletomyCategory } from '../types/calctopsy';

const LANG_STORAGE_KEY = 'calctopsy-lang';

function detectInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'id' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const navLang = (window.navigator.language || '').toLowerCase();
    if (navLang.startsWith('en')) return 'en';
  } catch {
    // Ignore navigator read errors
  }

  return 'id';
}

export const lang = signal<Lang>(detectInitialLang());

if (typeof document !== 'undefined') {
  document.documentElement.lang = lang.value;
}

export function setLang(next: Lang): void {
  if (lang.value !== next) {
    lang.value = next;
  }
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
}

export interface TourStepCopy {
  badge: string;
  title: string;
  body: string;
  hint: string;
}

export interface Translations {
  header: {
    tagline: string;
    tourAria: string;
  };
  loading: {
    badge: string;
    subtitle: string;
  };
  tabs: Record<TabId, string>;
  toast: {
    copied: string;
    copiedValue: (val: string) => string;
    cleared: string;
    saved: string;
    sheetAdded: string;
    sheetDeleted: string;
    templateLoaded: string;
    ratesReset: string;
    backupRestored: string;
    resetDone: string;
    exportedFile: (name: string) => string;
    sharedFile: (name: string) => string;
    qrImported: string;
    linkCopied: string;
  };
  calc: {
    sheetTitlePlaceholder: string;
    newLineBtn: string;
    clearSheetBtn: string;
    confirmClearBtn: string;
    cancelBtn: string;
    linePlaceholder: string;
    firstLineHint: string;
    addLineAria: string;
    removeLineAria: string;
    copyAnswerAria: string;
    reuseAnswerAria: string;
    totalLabel: string;
    linesCount: (count: number) => string;
    copyTotalBtn: string;
    receiptBtn: string;
    sendWalletomyBtn: string;
    quickChipsTitle: string;
    dockWalletomy: string;
    dockTotal: string;
    stackedHint: (effPct: string, saved: string) => string;
    hoursHint: (hours: string) => string;
    helperChips: Array<{ label: string; insert: string }>;
  };
  split: {
    badge: string;
    title: string;
    subtitle: string;
    billTitleLabel: string;
    billTitlePlaceholder: string;
    friendsTitle: string;
    friendPlaceholder: string;
    addFriendBtn: string;
    itemsTitle: string;
    itemNamePlaceholder: string;
    itemPricePlaceholder: string;
    addItemBtn: string;
    everyoneLabel: string;
    extrasTitle: string;
    taxLabel: string;
    serviceLabel: string;
    deliveryLabel: string;
    discountLabel: string;
    summaryBadge: string;
    summaryTitle: string;
    subtotalLabel: string;
    grandTotalLabel: string;
    paidStamp: string;
    unpaidStamp: string;
    copyWaBtn: string;
    sendWalletomyShort: string;
    resetBillBtn: string;
    emptyItems: string;
    waHeader: (title: string) => string;
    waTotalLine: (total: string) => string;
    waExtrasLine: (parts: string) => string;
    waFooter: string;
  };
  sheets: {
    sheetsBadge: string;
    sheetsTitle: string;
    newSheetBtn: string;
    untitled: string;
    linesLabel: (n: number) => string;
    activeBadge: string;
    deleteBtn: string;
    confirmDeleteBtn: string;
    templatesBadge: string;
    templatesTitle: string;
    templatesSub: string;
    ratesBadge: string;
    ratesTitle: string;
    ratesSub: string;
    resetRatesBtn: string;
    toolsBadge: string;
    toolsTitle: string;
    replayTourTitle: string;
    replayTourSub: string;
    replayTourBtn: string;
    hapticsTitle: string;
    hapticsSub: string;
    on: string;
    off: string;
    receiptTitle: string;
    backupJsonBtn: string;
    restoreJsonBtn: string;
    qrTitle: string;
    qrSub: string;
    qrCopyBtn: string;
    qrImportBtn: string;
    qrModalTitle: string;
    qrModalHint: string;
    qrPlaceholder: string;
    qrApplyBtn: string;
    freshTitle: string;
    freshBtn: string;
    confirmFreshBtn: string;
    siblingsBadge: string;
    siblingsTitle: string;
    siblingsSub: string;
  };
  bridge: {
    badge: string;
    title: string;
    subtitle: string;
    typeExpense: string;
    typeIncome: string;
    amountLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    categoryLabel: string;
    urlLabel: string;
    openBtn: string;
    copyLinkBtn: string;
    qrHint: string;
    categories: Record<WalletomyCategory, string>;
  };
  tour: {
    stepOf: (step: number, total: number) => string;
    skip: string;
    back: string;
    next: string;
    finish: string;
    steps: TourStepCopy[];
    step1BtnAdd: string;
    step1BtnUse: string;
    step1SampleA: string;
    step1SampleB: string;
    step2BtnDiscount: string;
    step2BtnTotal: string;
    step3BtnTax: string;
    step3BtnPaid: string;
    step3FriendA: string;
    step3FriendB: string;
    step4PreviewNote: string;
    step4CtaHint: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  id: {
    header: {
      tagline: 'Ngetik santai kayak catatan, angkanya beres sendiri.',
      tourAria: 'Buka tur interaktif',
    },
    loading: {
      badge: 'MENYIAPKAN KERTAS',
      subtitle: 'Sebentar, lagi merapikan catatan hitunganmu...',
    },
    tabs: {
      calc: 'Hitung',
      split: 'Patungan',
      sheets: 'Catatan',
    },
    toast: {
      copied: 'Disalin!',
      copiedValue: (val) => `Disalin: ${val}`,
      cleared: 'Kertas dibersihkan.',
      saved: 'Tersimpan di perangkat.',
      sheetAdded: 'Catatan baru dibuka!',
      sheetDeleted: 'Catatan dihapus.',
      templateLoaded: 'Contoh hitungan dimuat!',
      ratesReset: 'Kurs offline direset ke standar.',
      backupRestored: 'Cadangan JSON berhasil dipulihkan!',
      resetDone: 'Mulai dari kertas kosong lagi.',
      exportedFile: (name) => `Tersimpan: ${name}`,
      sharedFile: (name) => `Dibagikan: ${name}`,
      qrImported: 'Catatan dari kode QR berhasil masuk!',
      linkCopied: 'Tautan ke Walletomy disalin!',
    },
    calc: {
      sheetTitlePlaceholder: 'Judul catatan...',
      newLineBtn: '+ Baris',
      clearSheetBtn: 'Bersihkan',
      confirmClearBtn: 'Yakin hapus?',
      cancelBtn: 'Batal',
      linePlaceholder: 'Ketik angka atau catatan...',
      firstLineHint: 'Coba ketik: kopi 25k + roti 15k',
      addLineAria: 'Tambah baris baru',
      removeLineAria: 'Hapus baris ini',
      copyAnswerAria: 'Ketuk untuk salin hasil',
      reuseAnswerAria: 'Masukkan hasil ke baris aktif',
      totalLabel: 'TOTAL CATATAN',
      linesCount: (count) => `${count} baris terhitung`,
      copyTotalBtn: 'Salin Total',
      receiptBtn: 'Struk PNG',
      sendWalletomyBtn: 'Kirim ke Walletomy',
      quickChipsTitle: 'Tombol cepat',
      dockWalletomy: 'Walletomy',
      dockTotal: 'total',
      stackedHint: (effPct, saved) => `Diskon asli ${effPct}% · Hemat ${saved}`,
      hoursHint: (hours) => `${hours} jam`,
      helperChips: [
        { label: '+ Diskon %', insert: '300k - 20%' },
        { label: '+ Pajak 11%', insert: '150k + 11%' },
        { label: 'Kurs USD→IDR', insert: '18.5 USD ke IDR' },
        { label: 'Hitung Jam', insert: '08:00 ke 17:30 - 45m' },
        { label: 'Total Semua', insert: 'total' },
      ],
    },
    split: {
      badge: 'PATUNGAN MEJA',
      title: 'Bagi Tagihan Adil',
      subtitle: 'Pajak, service, ongkir, dan promo dibagi sesuai porsi masing-masing.',
      billTitleLabel: 'Nama acara / bon',
      billTitlePlaceholder: 'Makan siang bareng',
      friendsTitle: 'Yang ikut patungan',
      friendPlaceholder: 'Nama teman...',
      addFriendBtn: 'Tambah',
      itemsTitle: 'Daftar pesanan',
      itemNamePlaceholder: 'Menu / barang (mis. Kopi susu)',
      itemPricePlaceholder: 'Harga (mis. 25k)',
      addItemBtn: 'Catat',
      everyoneLabel: 'Semua',
      extrasTitle: 'Pajak, ongkir & promo',
      taxLabel: 'Pajak / PB1 (%)',
      serviceLabel: 'Service (%)',
      deliveryLabel: 'Ongkir (Rp)',
      discountLabel: 'Promo / Diskon (Rp)',
      summaryBadge: 'TAGIHAN PER ORANG',
      summaryTitle: 'Rincian Siap Tagih',
      subtotalLabel: 'Subtotal pesanan',
      grandTotalLabel: 'Total akhir bon',
      paidStamp: 'LUNAS',
      unpaidStamp: 'BELUM',
      copyWaBtn: 'Salin untuk WhatsApp',
      sendWalletomyShort: 'Ke Walletomy',
      resetBillBtn: 'Reset bon',
      emptyItems: 'Belum ada pesanan. Tambah satu menu di atas dulu.',
      waHeader: (title) => `*Patungan: ${title}*`,
      waTotalLine: (total) => `Total bon: *${total}*`,
      waExtrasLine: (parts) => `Termasuk: ${parts}`,
      waFooter: 'Dihitung pakai Calctopsy',
    },
    sheets: {
      sheetsBadge: 'LEMARI CATATAN',
      sheetsTitle: 'Catatan Tersimpan',
      newSheetBtn: '+ Catatan Baru',
      untitled: 'Catatan Tanpa Judul',
      linesLabel: (n) => `${n} baris`,
      activeBadge: 'AKTIF',
      deleteBtn: 'Hapus',
      confirmDeleteBtn: 'Hapus catatan?',
      templatesBadge: 'CONTOH CEPAT',
      templatesTitle: 'Mulai dari Contoh',
      templatesSub: 'Pilih satu buat langsung lihat cara kerja rumus & singkatan.',
      ratesBadge: 'KURS OFFLINE',
      ratesTitle: 'Kurs Mata Uang ke IDR',
      ratesSub: 'Dipakai saat kamu ngetik seperti "18.5 USD ke IDR".',
      resetRatesBtn: 'Reset standar',
      toolsBadge: 'ALAT & CADANGAN',
      toolsTitle: 'Pengaturan & Ekspor',
      replayTourTitle: 'Putar ulang tur interaktif',
      replayTourSub: 'Coba lagi 4 langkah singkat cara pakai Calctopsy.',
      replayTourBtn: 'Mulai Tur',
      hapticsTitle: 'Getar tombol taktil',
      hapticsSub: 'Sensasi klik ringan pas nekan tombol.',
      on: 'NYALA',
      off: 'MATI',
      receiptTitle: 'Cetak Struk Kertas (PNG)',
      backupJsonBtn: 'Unduh Cadangan JSON',
      restoreJsonBtn: 'Pulihkan JSON',
      qrTitle: 'Bagikan Catatan via QR',
      qrSub: 'Pindahin catatan aktif ke HP lain tanpa internet.',
      qrCopyBtn: 'Salin Kode CTPY1',
      qrImportBtn: 'Tempel Kode QR',
      qrModalTitle: 'Masukin Kode Catatan',
      qrModalHint: 'Tempel kode yang diawali CTPY1: buat buka catatan sebagai lembar baru.',
      qrPlaceholder: 'CTPY1:...',
      qrApplyBtn: 'Buka Catatan',
      freshTitle: 'Butuh kertas beneran bersih?',
      freshBtn: 'Reset Semua',
      confirmFreshBtn: 'Yakin reset semua?',
      siblingsBadge: 'EKOSISTEM YUSRB2',
      siblingsTitle: 'Aplikasi Saudara',
      siblingsSub: 'Alat harian lain yang satu keluarga dan nyambung lewat jembatan offline.',
    },
    bridge: {
      badge: 'JEMBATAN YUSRB2-V1',
      title: 'Kirim ke Walletomy',
      subtitle: 'Catat hasil hitungan ini langsung ke jatah harian Walletomy kamu.',
      typeExpense: 'Pengeluaran',
      typeIncome: 'Pemasukan',
      amountLabel: 'Nominal (IDR)',
      noteLabel: 'Catatan transaksi',
      notePlaceholder: 'Contoh: Makan siang bareng',
      categoryLabel: 'Kategori',
      urlLabel: 'Alamat Walletomy',
      openBtn: 'Buka di Walletomy',
      copyLinkBtn: 'Salin Tautan',
      qrHint: 'Atau scan QR ini dari perangkat lain untuk membuka tautan import.',
      categories: {
        food: 'Makan & Minum',
        transport: 'Transportasi',
        bills: 'Tagihan',
        fun: 'Hiburan',
        shopping: 'Belanja',
        other: 'Lainnya',
      },
    },
    tour: {
      stepOf: (step, total) => `Langkah ${step}/${total}`,
      skip: 'Lewati',
      back: 'Balik',
      next: 'Lanjut',
      finish: 'Selesai!',
      steps: [
        {
          badge: 'LANGKAH 1 · CATATAN BEBAS',
          title: 'Ngetik bebas kayak chat',
          body: 'Tulis nama barang campur angka langsung di satu baris. Nggak perlu hapus teks buat ngitung.',
          hint: 'Coba pencet tombol di bawah buat nambahin roti ke hitungan:',
        },
        {
          badge: 'LANGKAH 2 · SINGKATAN & PERSEN',
          title: 'Pake singkatan & persen',
          body: 'Singkatan k, rb, jt langsung kebaca. Hitung diskon 20%, pajak +11%, atau ketik "total" buat jumlahin baris atasnya.',
          hint: 'Coba klik dua contoh ini buat lihat hasilnya langsung:',
        },
        {
          badge: 'LANGKAH 3 · PATUNGAN',
          title: 'Patungan anti ribet',
          body: 'Bagi rata atau per menu, tambah PB1/ongkir secara proporsional, lalu tandai mana yang sudah LUNAS.',
          hint: 'Mainin simulasi bon mini ini:',
        },
        {
          badge: 'LANGKAH 4 · JEMBATAN WALLETOMY',
          title: 'Lempar hasil ke Walletomy',
          body: 'Sudah ketemu totalnya? Ketuk tombol Walletomy di bar bawah buat langsung nyatet ke anggaran harianmu.',
          hint: 'Pratinjau paket yang dikirim lewat jembatan offline:',
        },
      ],
      step1BtnAdd: '+ roti 15k',
      step1BtnUse: 'Pakai di kertas',
      step1SampleA: 'kopi 25k + gorengan 10k',
      step1SampleB: 'kopi 25k + gorengan 10k + roti 15k',
      step2BtnDiscount: '300k - 20%',
      step2BtnTotal: 'Tambah baris total',
      step3BtnTax: '+ PB1 10%',
      step3BtnPaid: 'Tandai Lunas',
      step3FriendA: 'Raka',
      step3FriendB: 'Dina',
      step4PreviewNote: 'Ngopi & gorengan',
      step4CtaHint: 'Siap dikirim ke Walletomy kapan aja.',
    },
  },
  en: {
    header: {
      tagline: 'Type like a quick note, let the numbers sort themselves out.',
      tourAria: 'Open interactive walkthrough',
    },
    loading: {
      badge: 'PREPPING PAPER',
      subtitle: 'Hang on, setting up your fresh sheet...',
    },
    tabs: {
      calc: 'Calculate',
      split: 'Split-Bill',
      sheets: 'Sheets',
    },
    toast: {
      copied: 'Copied!',
      copiedValue: (val) => `Copied: ${val}`,
      cleared: 'Sheet cleared.',
      saved: 'Saved on device.',
      sheetAdded: 'New sheet ready!',
      sheetDeleted: 'Sheet deleted.',
      templateLoaded: 'Starter sheet loaded!',
      ratesReset: 'Offline rates reset to default.',
      backupRestored: 'JSON backup restored!',
      resetDone: 'Started from a blank sheet.',
      exportedFile: (name) => `Saved: ${name}`,
      sharedFile: (name) => `Shared: ${name}`,
      qrImported: 'Sheet imported from QR code!',
      linkCopied: 'Walletomy bridge link copied!',
    },
    calc: {
      sheetTitlePlaceholder: 'Sheet title...',
      newLineBtn: '+ Line',
      clearSheetBtn: 'Clear',
      confirmClearBtn: 'Clear all?',
      cancelBtn: 'Cancel',
      linePlaceholder: 'Type math or a quick note...',
      firstLineHint: 'Try typing: coffee 25k + toast 15k',
      addLineAria: 'Add new line',
      removeLineAria: 'Clear this line',
      copyAnswerAria: 'Tap to copy answer',
      reuseAnswerAria: 'Insert result into active line',
      totalLabel: 'SHEET TOTAL',
      linesCount: (count) => `${count} calculated lines`,
      copyTotalBtn: 'Copy Total',
      receiptBtn: 'Receipt PNG',
      sendWalletomyBtn: 'Send to Walletomy',
      quickChipsTitle: 'Quick keys',
      dockWalletomy: 'Walletomy',
      dockTotal: 'total',
      stackedHint: (effPct, saved) => `Real discount ${effPct}% · Saved ${saved}`,
      hoursHint: (hours) => `${hours} hrs`,
      helperChips: [
        { label: '+ Discount %', insert: '300k - 20%' },
        { label: '+ Tax 11%', insert: '150k + 11%' },
        { label: 'USD→IDR', insert: '18.5 USD to IDR' },
        { label: 'Work Hours', insert: '08:00 to 17:30 - 45m' },
        { label: 'Total All', insert: 'total' },
      ],
    },
    split: {
      badge: 'TABLE SPLIT',
      title: 'Split the Bill Fairly',
      subtitle: 'Tax, service, delivery, and promos scale proportionally by what each person ordered.',
      billTitleLabel: 'Bill name',
      billTitlePlaceholder: 'Friday lunch',
      friendsTitle: 'Who is splitting',
      friendPlaceholder: 'Friend name...',
      addFriendBtn: 'Add',
      itemsTitle: 'Items ordered',
      itemNamePlaceholder: 'Item (e.g. Iced latte)',
      itemPricePlaceholder: 'Price (e.g. 25k)',
      addItemBtn: 'Add item',
      everyoneLabel: 'Everyone',
      extrasTitle: 'Tax, delivery & promo',
      taxLabel: 'Tax / PB1 (%)',
      serviceLabel: 'Service (%)',
      deliveryLabel: 'Delivery fee',
      discountLabel: 'Promo discount',
      summaryBadge: 'PER PERSON',
      summaryTitle: 'Ready to Settle',
      subtotalLabel: 'Items subtotal',
      grandTotalLabel: 'Grand total',
      paidStamp: 'PAID',
      unpaidStamp: 'OWES',
      copyWaBtn: 'Copy for WhatsApp',
      sendWalletomyShort: 'To Walletomy',
      resetBillBtn: 'Reset bill',
      emptyItems: 'No items yet. Add one dish above to start splitting.',
      waHeader: (title) => `*Bill Split: ${title}*`,
      waTotalLine: (total) => `Grand total: *${total}*`,
      waExtrasLine: (parts) => `Includes: ${parts}`,
      waFooter: 'Calculated with Calctopsy',
    },
    sheets: {
      sheetsBadge: 'SAVED SHEETS',
      sheetsTitle: 'Your Sheets',
      newSheetBtn: '+ New Sheet',
      untitled: 'Untitled Sheet',
      linesLabel: (n) => `${n} lines`,
      activeBadge: 'ACTIVE',
      deleteBtn: 'Delete',
      confirmDeleteBtn: 'Delete sheet?',
      templatesBadge: 'STARTER EXAMPLES',
      templatesTitle: 'Start from an Example',
      templatesSub: 'Pick one to see variables, discounts, and time math in action.',
      ratesBadge: 'OFFLINE RATES',
      ratesTitle: 'Currency Rates to IDR',
      ratesSub: 'Used when you type things like "18.5 USD to IDR".',
      resetRatesBtn: 'Reset defaults',
      toolsBadge: 'TOOLS & BACKUP',
      toolsTitle: 'Settings & Export',
      replayTourTitle: 'Replay interactive tutorial',
      replayTourSub: 'Walk through the 4 hands-on Calctopsy tricks again.',
      replayTourBtn: 'Replay Tutorial',
      hapticsTitle: 'Tactile key haptics',
      hapticsSub: 'Subtle vibration click when tapping keys.',
      on: 'ON',
      off: 'OFF',
      receiptTitle: 'Export Thermal Receipt (PNG)',
      backupJsonBtn: 'Download JSON Backup',
      restoreJsonBtn: 'Restore JSON',
      qrTitle: 'Share Sheet via QR',
      qrSub: 'Move your active calculation sheet offline.',
      qrCopyBtn: 'Copy CTPY1 Code',
      qrImportBtn: 'Paste QR Code',
      qrModalTitle: 'Import Sheet Code',
      qrModalHint: 'Paste a code starting with CTPY1: to open it as a new sheet.',
      qrPlaceholder: 'CTPY1:...',
      qrApplyBtn: 'Open Sheet',
      freshTitle: 'Want a completely clean desk?',
      freshBtn: 'Reset Everything',
      confirmFreshBtn: 'Confirm full reset?',
      siblingsBadge: 'YUSRB2 PERSONAL OS',
      siblingsTitle: 'Sibling Apps',
      siblingsSub: 'Companion tools built with the same warm paper feel.',
    },
    bridge: {
      badge: 'YUSRB2-BRIDGE-V1',
      title: 'Send to Walletomy',
      subtitle: 'Log this calculated amount straight into your daily Walletomy budget.',
      typeExpense: 'Expense',
      typeIncome: 'Income',
      amountLabel: 'Amount (IDR)',
      noteLabel: 'Transaction note',
      notePlaceholder: 'e.g. Coffee & snacks',
      categoryLabel: 'Category',
      urlLabel: 'Walletomy URL',
      openBtn: 'Open in Walletomy',
      copyLinkBtn: 'Copy Bridge Link',
      qrHint: 'Or scan this QR from another device to open the pre-filled entry.',
      categories: {
        food: 'Food & Drinks',
        transport: 'Transport',
        bills: 'Bills',
        fun: 'Fun',
        shopping: 'Shopping',
        other: 'Other',
      },
    },
    tour: {
      stepOf: (step, total) => `Step ${step}/${total}`,
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      finish: 'Got it!',
      steps: [
        {
          badge: 'STEP 1 · CHAT-STYLE MATH',
          title: 'Type like a quick note',
          body: 'Mix words and numbers freely on the same line. No need to delete labels before calculating.',
          hint: 'Tap the chip below to add toast and watch the answer pill pop:',
        },
        {
          badge: 'STEP 2 · SHORTHANDS & %',
          title: 'Use k, jt & percentages',
          body: 'Write 25k, 4.2jt, 300k - 20%, or type "total" on its own line to sum everything above.',
          hint: 'Tap these chips to try them live:',
        },
        {
          badge: 'STEP 3 · SPLIT-BILL',
          title: 'Split bills with zero drama',
          body: 'Assign shared dishes, add tax/delivery proportionally, and tap PAID/OWES stamps as friends pay back.',
          hint: 'Try toggling tax or marking a friend paid:',
        },
        {
          badge: 'STEP 4 · WALLETOMY BRIDGE',
          title: 'Send totals straight to Walletomy',
          body: 'Done crunching? Hit the Walletomy button in the dock to pass your final number right over.',
          hint: 'Preview of what hops across the offline bridge:',
        },
      ],
      step1BtnAdd: '+ toast 15k',
      step1BtnUse: 'Drop onto sheet',
      step1SampleA: 'coffee 25k + pastry 10k',
      step1SampleB: 'coffee 25k + pastry 10k + toast 15k',
      step2BtnDiscount: '300k - 20%',
      step2BtnTotal: 'Add total line',
      step3BtnTax: '+ Tax 10%',
      step3BtnPaid: 'Mark Paid',
      step3FriendA: 'Alex',
      step3FriendB: 'Maya',
      step4PreviewNote: 'Coffee & pastry',
      step4CtaHint: 'Ready to hop straight into Walletomy anytime.',
    },
  },
};

export function getDict(current: Lang): Translations {
  return TRANSLATIONS[current];
}
