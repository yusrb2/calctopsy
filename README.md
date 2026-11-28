# Calctopsy

> **Ngetik santai kayak catatan, angkanya beres sendiri.**  
> *Type like a quick note, let the numbers sort themselves out.*

Calctopsy is an offline-first everyday notepad calculator and bill-splitter built for the **yusrb2 Personal OS** ecosystem.

## What's Inside

- **Hitung / Calculate:** Natural line-by-line math (`mathjs`), labels (`kopi 25k + roti 15k`), shorthands (`k`, `rb`, `jt`), variables (`gaji = 4.2jt`, `sisa = gaji - 750k`), `total` / `rata-rata`, percentages & stacked discounts (`diskon 50% + 20% dari 300k`), unit/currency conversions (`18.5 USD ke IDR`, `2.5 km ke m`), and time arithmetic (`08:00 ke 17:30 - 45m`).
- **Patungan / Split-Bill:** Assign single or shared items to friends, scale Tax/PB1, Service, Delivery, and Promo proportionally, tap `LUNAS` / `BELUM` stamps, and copy a WhatsApp-ready summary.
- **Catatan & Alat / Sheets & Tools:** Multi-sheet IndexedDB storage, 3 starter examples, editable offline currency rates, Thermal Receipt PNG export, JSON backup/restore, `CTPY1:` offline QR sheet sync, and 1-tap `yusrb2-bridge-v1` export to **Walletomy**.

## Local Development

```bash
npm install
npm run dev
```

## Typecheck, Build & Android Sync

```bash
npm run typecheck && npm run build
npx cap sync android
```
