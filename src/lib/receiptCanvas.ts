import type { Lang } from '../types/calctopsy';
import { formatIdr } from './currencyRates';
import type { LineResult } from './mathEngine';

export async function renderSheetReceiptPng(opts: {
  title: string;
  lines: LineResult[];
  grandTotal: number;
  lang: Lang;
}): Promise<Blob> {
  const printableLines = opts.lines.filter((l) => l.kind !== 'empty');
  const width = 640;
  const rowHeight = 38;
  const height = Math.max(360, 240 + printableLines.length * rowHeight + 130);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  // Warm Ivory Calculator Frame
  ctx.fillStyle = '#EFECE6';
  ctx.fillRect(0, 0, width, height);

  // Crisp Thermal Receipt Paper
  const pad = 28;
  ctx.fillStyle = '#FAF9F5';
  ctx.strokeStyle = '#181A1C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 18);
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.fillStyle = '#EA580C';
  ctx.font = '700 26px "Fredoka", sans-serif';
  ctx.fillText('CALCTOPSY', pad + 26, pad + 52);

  ctx.fillStyle = '#5C6166';
  ctx.font = '700 14px "Space Mono", monospace';
  const dateLabel = new Date().toLocaleDateString(opts.lang === 'id' ? 'id-ID' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel, width - pad - 26, pad + 50);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#181A1C';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((opts.title || 'Calctopsy').slice(0, 34), pad + 26, pad + 88);

  // Dashed divider
  const drawDashedRule = (y: number) => {
    ctx.save();
    ctx.strokeStyle = '#B8B2A6';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(pad + 26, y);
    ctx.lineTo(width - pad - 26, y);
    ctx.stroke();
    ctx.restore();
  };

  drawDashedRule(pad + 108);

  // Rows
  let y = pad + 148;
  for (const row of printableLines) {
    const leftText = row.raw.trim().slice(0, 28);
    ctx.fillStyle = row.kind === 'header' ? '#EA580C' : '#181A1C';
    ctx.font =
      row.kind === 'header'
        ? '700 16px "Plus Jakarta Sans", sans-serif'
        : '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(leftText, pad + 26, y);

    if (row.formatted) {
      ctx.textAlign = 'right';
      ctx.font = '700 16px "Space Mono", monospace';
      ctx.fillStyle = row.kind === 'summary' ? '#EA580C' : '#181A1C';
      ctx.fillText(row.formatted, width - pad - 26, y);
      ctx.textAlign = 'left';
    }
    y += rowHeight;
  }

  drawDashedRule(y + 6);

  // LCD-Amber Total Box
  const totalBoxY = y + 26;
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#181A1C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(pad + 26, totalBoxY, width - pad * 2 - 52, 58, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#181A1C';
  ctx.font = '700 14px "Space Mono", monospace';
  ctx.fillText(opts.lang === 'id' ? 'TOTAL' : 'TOTAL', pad + 44, totalBoxY + 34);

  ctx.textAlign = 'right';
  ctx.font = '700 22px "Space Mono", monospace';
  ctx.fillText(formatIdr(opts.grandTotal, opts.lang), width - pad - 44, totalBoxY + 37);
  ctx.textAlign = 'left';

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG receipt.'));
    }, 'image/png');
  });
}
