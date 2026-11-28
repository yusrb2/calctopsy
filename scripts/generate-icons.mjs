import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();

const PALETTE = {
  oat: [239, 236, 230, 255], // #EFECE6
  vellum: [250, 249, 245, 255], // #FAF9F5
  well: [226, 222, 213, 255], // #E2DED5
  ink: [24, 26, 28, 255], // #181A1C
  graphite: [92, 97, 102, 255], // #5C6166
  spruce: [35, 38, 41, 255], // #232629 (Anodized charcoal body)
  marigold: [254, 240, 138, 255], // #FEF08A (LCD-amber bar)
  signal: [234, 88, 12, 255], // #EA580C (Signal Tangerine key)
  terracotta: [220, 38, 38, 255], // #DC2626 (Stamp red key)
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function blendPixel(buf, idx, color, alphaFactor) {
  const srcA = (color[3] / 255) * clamp(alphaFactor, 0, 1);
  if (srcA <= 0) return;

  const dstR = buf[idx];
  const dstG = buf[idx + 1];
  const dstB = buf[idx + 2];
  const dstA = buf[idx + 3] / 255;

  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) {
    buf[idx] = 0;
    buf[idx + 1] = 0;
    buf[idx + 2] = 0;
    buf[idx + 3] = 0;
    return;
  }

  buf[idx] = Math.round((color[0] * srcA + dstR * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((color[1] * srcA + dstG * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((color[2] * srcA + dstB * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - (halfW - r);
  const qy = Math.abs(py - cy) - (halfH - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay || 1;
  const h = clamp((pax * bax + pay * bay) / denom, 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function renderCalctopsyIcon(size, opts = {}) {
  const { mode = 'card', scaleFactor = 1 } = opts;
  const buf = Buffer.alloc(size * size * 4);
  const aa = 512 / size;

  const paintShape = (idx, dFill, fillCol, dStroke, strokeCol, strokeW) => {
    if (fillCol) {
      const aFill = 1 - smoothstep(-aa * 0.75, aa * 0.75, dFill);
      if (aFill > 0) blendPixel(buf, idx, fillCol, aFill);
    }
    if (strokeCol && strokeW > 0) {
      const half = strokeW / 2;
      const aStroke = 1 - smoothstep(half - aa * 0.75, half + aa * 0.75, Math.abs(dStroke));
      if (aStroke > 0) blendPixel(buf, idx, strokeCol, aStroke);
    }
  };

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const idx = (py * size + px) * 4;
      let u = ((px + 0.5) / size) * 512;
      let v = ((py + 0.5) / size) * 512;

      if (mode === 'maskable') {
        buf[idx] = PALETTE.oat[0];
        buf[idx + 1] = PALETTE.oat[1];
        buf[idx + 2] = PALETTE.oat[2];
        buf[idx + 3] = 255;
      }

      if (scaleFactor !== 1) {
        u = 256 + (u - 256) / scaleFactor;
        v = 256 + (v - 256) / scaleFactor;
      }

      if (mode === 'card') {
        const dTile = sdRoundedBox(u, v, 256, 256, 232, 232, 112);
        paintShape(idx, dTile, PALETTE.oat, dTile, PALETTE.ink, 20);
      } else if (mode === 'round') {
        const dCircle = Math.hypot(u - 256, v - 256) - 236;
        paintShape(idx, dCircle, PALETTE.oat, dCircle, PALETTE.ink, 20);
      }

      // Cotton Vellum Paper Tape Slip (x=128..384, y=88..252)
      const dTape = sdRoundedBox(u, v, 256, 170, 128, 82, 22);
      paintShape(idx, dTape, PALETTE.vellum, dTape, PALETTE.ink, 18);

      // Graphite note line on tape
      const dNote = sdSegment(u, v, 164, 138, 296, 138) - 7;
      paintShape(idx, dNote, PALETTE.graphite, 0, null, 0);

      // Marigold answer pill on tape (x=164..348, y=164..198)
      const dPill = sdRoundedBox(u, v, 256, 181, 92, 17, 10);
      paintShape(idx, dPill, PALETTE.marigold, dPill, PALETTE.ink, 12);

      // Deep Botanical Spruce Calculator Body (x=96..416, y=210..424)
      const dBody = sdRoundedBox(u, v, 256, 317, 160, 107, 34);
      paintShape(idx, dBody, PALETTE.spruce, dBody, PALETTE.ink, 20);

      // Keycaps row 1
      const dK1 = sdRoundedBox(u, v, 168, 278, 32, 26, 14);
      paintShape(idx, dK1, PALETTE.well, dK1, PALETTE.ink, 12);

      const dK2 = sdRoundedBox(u, v, 256, 278, 32, 26, 14);
      paintShape(idx, dK2, PALETTE.well, dK2, PALETTE.ink, 12);

      const dK3 = sdRoundedBox(u, v, 344, 278, 32, 26, 14);
      paintShape(idx, dK3, PALETTE.signal, dK3, PALETTE.ink, 12);

      // Keycaps row 2
      const dK4 = sdRoundedBox(u, v, 212, 356, 76, 28, 14);
      paintShape(idx, dK4, PALETTE.vellum, dK4, PALETTE.ink, 12);

      const dK5 = sdRoundedBox(u, v, 344, 356, 32, 28, 14);
      paintShape(idx, dK5, PALETTE.terracotta, dK5, PALETTE.ink, 12);
    }
  }

  return buf;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crc, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function writePng(relPath, size, opts) {
  const rgba = renderCalctopsyIcon(size, opts);
  const png = encodePng(size, size, rgba);
  const absPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, png);
  console.log(`Generated ${relPath} (${size}x${size}, ${png.length} bytes)`);
}

writePng('public/favicon-32x32.png', 32, { mode: 'card' });
writePng('public/apple-touch-icon.png', 180, { mode: 'card' });
writePng('public/icon-192.png', 192, { mode: 'card' });
writePng('public/icon-512.png', 512, { mode: 'card' });
writePng('public/pwa-192x192.png', 192, { mode: 'card' });
writePng('public/pwa-512x512.png', 512, { mode: 'card' });
writePng('public/pwa-maskable-512x512.png', 512, { mode: 'maskable', scaleFactor: 0.78 });

const androidRes = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(androidRes)) {
  const densities = [
    { dir: 'mipmap-mdpi', launcher: 48, fg: 108 },
    { dir: 'mipmap-hdpi', launcher: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', launcher: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
  ];

  for (const d of densities) {
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher.png`, d.launcher, { mode: 'card' });
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher_round.png`, d.launcher, { mode: 'round' });
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher_foreground.png`, d.fg, {
      mode: 'foreground',
      scaleFactor: 0.66,
    });
  }
}
