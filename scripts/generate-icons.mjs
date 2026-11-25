import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '../public/icons');
const storeAssetsDir = resolve(__dirname, '../store-assets');
mkdirSync(outDir, { recursive: true });
mkdirSync(storeAssetsDir, { recursive: true });

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Classic crisp mouse pointer polygon in normalized [0..1] coordinates
const CURSOR_POLY = [
  [0.37, 0.31], // sharp tip
  [0.37, 0.77], // left vertical edge down to bottom-left tip
  [0.49, 0.66], // inner notch left
  [0.58, 0.84], // tail bottom-left
  [0.67, 0.80], // tail bottom-right
  [0.58, 0.62], // inner notch right
  [0.75, 0.61], // right wing tip
];

function sampleIconPixel(u, v) {
  // u, v in [0, 1]
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;

  const over = (sr, sg, sb, sa) => {
    if (sa <= 0) return;
    const outA = sa + a * (1 - sa);
    if (outA <= 0) return;
    r = (sr * sa + r * a * (1 - sa)) / outA;
    g = (sg * sa + g * a * (1 - sa)) / outA;
    b = (sb * sa + b * a * (1 - sa)) / outA;
    a = outA;
  };

  // 1. Rounded square background (sleek obsidian/black gradient)
  const rad = 0.24;
  const dx = Math.max(rad - u, u - (1 - rad), 0);
  const dy = Math.max(rad - v, v - (1 - rad), 0);
  const dist = Math.hypot(dx, dy) - rad;
  if (dist > 0) {
    return [0, 0, 0, 0];
  }

  const t = Math.max(0, Math.min(1, u * 0.55 + v * 0.45));
  const bgR = 32 + (10 - 32) * t;   // #202024 -> #0A0A0C
  const bgG = 32 + (10 - 32) * t;
  const bgB = 36 + (12 - 36) * t;
  over(bgR, bgG, bgB, 1);

  // Subtle inner rim highlight so the black icon stays crisp on dark-mode toolbars
  if (dist > -0.028) {
    over(255, 255, 255, 0.18);
  }

  // Subtle top-left glass sheen
  const sheen = Math.max(0, 1 - Math.hypot(u - 0.25, v - 0.2) * 1.6);
  if (sheen > 0) {
    over(255, 255, 255, sheen * 0.14);
  }

  // 2. Clean UI element selection corner brackets (top-left target area)
  const fx0 = 0.17;
  const fy0 = 0.17;
  const fx1 = 0.65;
  const fy1 = 0.57;
  const fw = 0.052;
  const inFrameOuter = u >= fx0 && u <= fx1 && v >= fy0 && v <= fy1;
  const inFrameInner = u >= fx0 + fw && u <= fx1 - fw && v >= fy0 + fw && v <= fy1 - fw;
  if (inFrameOuter && !inFrameInner) {
    const nearLeft = u < fx0 + 0.15;
    const nearRight = u > fx1 - 0.15;
    const nearTop = v < fy0 + 0.14;
    const nearBottom = v > fy1 - 0.14;
    const isCorner = (nearLeft || nearRight) && (nearTop || nearBottom);
    if (isCorner) {
      over(255, 255, 255, 0.92);
    } else {
      over(255, 255, 255, 0.24);
    }
  } else if (inFrameInner) {
    over(255, 255, 255, 0.07);
  }

  // 3. Soft drop shadow under mouse cursor arrow
  if (pointInPolygon(u - 0.025, v - 0.03, CURSOR_POLY)) {
    over(0, 0, 0, 0.6);
  }

  // 4. Crisp white mouse cursor arrow
  if (pointInPolygon(u, v, CURSOR_POLY)) {
    over(255, 255, 255, 1);
  }

  return [r, g, b, a];
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = 4; // 4x4 supersampling for silky-smooth anti-aliased cursor edges
  const invTotal = 1 / (ss * ss);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;

      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (x + (sx + 0.5) / ss) / size;
          const v = (y + (sy + 0.5) / ss) / size;
          const [sr, sg, sb, sa] = sampleIconPixel(u, v);
          sumR += sr * sa;
          sumG += sg * sa;
          sumB += sb * sa;
          sumA += sa;
        }
      }

      const outA = sumA * invTotal;
      const idx = (y * size + x) * 4;
      if (outA > 0) {
        rgba[idx] = Math.round(Math.min(255, sumR / sumA));
        rgba[idx + 1] = Math.round(Math.min(255, sumG / sumA));
        rgba[idx + 2] = Math.round(Math.min(255, sumB / sumA));
        rgba[idx + 3] = Math.round(Math.min(255, outA * 255));
      }
    }
  }

  return encodePng(size, size, rgba);
}

for (const size of [16, 48, 128]) {
  const png = renderIcon(size);
  const filePath = resolve(outDir, `icon-${size}.png`);
  writeFileSync(filePath, png);
  console.log(`✓ 生成图标 ${filePath} (${size}x${size}, ${png.length} bytes)`);
}

// Microsoft Edge Add-ons Store requires a 300x300 PNG store logo
const edgeLogo = renderIcon(300);
const edgeLogoPath = resolve(storeAssetsDir, 'edge-store-logo-300.png');
writeFileSync(edgeLogoPath, edgeLogo);
console.log(`✓ 生成 Edge 商店图标 ${edgeLogoPath} (300x300, ${edgeLogo.length} bytes)`);
