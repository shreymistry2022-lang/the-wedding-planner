import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ICONS_DIR = path.join(process.cwd(), 'public', 'icons');
fs.mkdirSync(ICONS_DIR, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx1 = size * 0.43;
  const cx2 = size * 0.57;
  const cy = size * 0.52;
  const rOuter = size * 0.2;
  const rInner = size * 0.16;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Warm ivory background #F8F3ED
      let r = 248, g = 243, b = 237, a = 255;

      // Subtle champagne border
      const pad = size * 0.06;
      if (
        (x >= pad && x <= size - pad && (Math.abs(y - pad) < 2 || Math.abs(y - (size - pad)) < 2)) ||
        (y >= pad && y <= size - pad && (Math.abs(x - pad) < 2 || Math.abs(x - (size - pad)) < 2))
      ) {
        r = 216; g = 195; b = 165;
      }

      // Two interlocking rings (espresso + champagne)
      const d1 = Math.hypot(x - cx1, y - cy);
      const d2 = Math.hypot(x - cx2, y - cy);
      if (d1 >= rInner && d1 <= rOuter) {
        r = 71; g = 59; b = 54;
      } else if (d2 >= rInner && d2 <= rOuter) {
        r = 216; g = 195; b = 165;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw);

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), createPng(192));
fs.writeFileSync(path.join(ICONS_DIR, 'icon-512.png'), createPng(512));
console.log('Generated icon-192.png and icon-512.png');
