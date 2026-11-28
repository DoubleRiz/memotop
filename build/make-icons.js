// Génère les icônes PNG (barre de menus + application) sans dépendance.
// Usage : node build/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, px) { // px(x, y) -> [r,g,b,a] 0..255
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = px(x, y);
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Nuage : union de lobes ronds et d'une base à fond plat, coordonnées normalisées [-1, 1].
const LOBES = [[-0.48, 0.18, 0.34], [-0.05, -0.12, 0.46], [0.42, 0.08, 0.38]];
function inCloud(x, y, grow = 0) {
  if (LOBES.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= (r + grow) ** 2)) return true;
  return x >= -0.62 - grow && x <= 0.62 + grow && y >= 0.12 && y <= 0.52 + grow;
}
// Couverture anti-aliasée par sur-échantillonnage
function coverage(fn, x, y, ss = 4) {
  let n = 0;
  for (let i = 0; i < ss; i++) for (let j = 0; j < ss; j++) if (fn(x + (i + 0.5) / ss, y + (j + 0.5) / ss)) n++;
  return n / (ss * ss);
}

// --- Icône barre de menus (template : noir + alpha) ---
function tray(size) {
  return png(size, size, (x, y) => {
    const c = coverage((u, v) => inCloud((u - size / 2) / (size * 0.5), (v - size * 0.46) / (size * 0.5)), x, y);
    return [0, 0, 0, Math.round(c * 255)];
  });
}

// --- Icône application 1024 : ciel bleu, nuage blanc souriant cerné d'encre ---
function appIcon(S = 1024) {
  const m = S * 0.1, R = S * 0.2;            // marge et rayon façon macOS
  const inRounded = (u, v) => {
    const x0 = m, x1 = S - m, r = R;
    const cx = Math.min(Math.max(u, x0 + r), x1 - r), cy = Math.min(Math.max(v, x0 + r), x1 - r);
    return u >= x0 && u <= x1 && v >= x0 && v <= x1 && (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
  };
  const ink = [30, 58, 102], white = [255, 255, 255], cheek = [255, 157, 184];
  const top = [168, 205, 247], bottom = [222, 236, 255];
  const k = S * 0.3, cx0 = S / 2, cy0 = S * 0.53;
  const nx = (u) => (u - cx0) / k, ny = (v) => (v - cy0) / k;
  const mix = (c, d, t) => c.map((v, i) => v * (1 - t) + d[i] * t);
  return png(S, S, (x, y) => {
    const body = coverage((u, v) => inRounded(u, v), x, y, 2);
    if (body === 0) return [0, 0, 0, 0];
    let col = mix(top, bottom, y / S);
    const rim = coverage((u, v) => inCloud(nx(u), ny(v), 0.07), x, y, 2);
    col = mix(col, ink, rim);
    const fill = coverage((u, v) => inCloud(nx(u), ny(v)), x, y, 2);
    col = mix(col, white, fill);
    const eye = coverage((u, v) => [-0.2, 0.2].some((ex) => (nx(u) - ex) ** 2 + (ny(v) - 0.08) ** 2 <= 0.055 ** 2), x, y, 2);
    const smile = coverage((u, v) => { const d = Math.hypot(nx(u), ny(v) - 0.12); return ny(v) > 0.16 && Math.abs(d - 0.14) < 0.03; }, x, y, 2);
    const blush = coverage((u, v) => [-0.36, 0.36].some((ex) => ((nx(u) - ex) / 0.09) ** 2 + ((ny(v) - 0.2) / 0.05) ** 2 <= 1), x, y, 2);
    col = mix(col, cheek, blush * 0.85);
    col = mix(col, ink, Math.max(eye, smile));
    return [...col.map(Math.round), Math.round(body * 255)];
  });
}

const root = path.join(__dirname, '..');
fs.writeFileSync(path.join(root, 'renderer', 'trayTemplate.png'), tray(18));
fs.writeFileSync(path.join(root, 'renderer', 'trayTemplate@2x.png'), tray(36));
fs.writeFileSync(path.join(root, 'build', 'icon.png'), appIcon());
console.log('Icônes générées.');
