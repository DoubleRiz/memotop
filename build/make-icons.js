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

// Étoile à 4 branches (✦) : |x|^p + |y|^p <= 1 avec p < 1
const inStar = (x, y, p = 0.55) => Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p) <= 1;
// Couverture anti-aliasée par sur-échantillonnage
function coverage(fn, x, y, ss = 4) {
  let n = 0;
  for (let i = 0; i < ss; i++) for (let j = 0; j < ss; j++) if (fn(x + (i + 0.5) / ss, y + (j + 0.5) / ss)) n++;
  return n / (ss * ss);
}

// --- Icône barre de menus (template : noir + alpha) ---
function tray(size) {
  return png(size, size, (x, y) => {
    const c = coverage((u, v) => {
      const nx = (u - size / 2) / (size * 0.46), ny = (v - size / 2) / (size * 0.46);
      return inStar(nx, ny);
    }, x, y);
    return [0, 0, 0, Math.round(c * 255)];
  });
}

// --- Icône application 1024 ---
function appIcon(S = 1024) {
  const m = S * 0.1, R = S * 0.2;            // marge et rayon façon macOS
  const inRounded = (u, v, inset = 0) => {
    const x0 = m + inset, x1 = S - m - inset, r = R - inset;
    const cx = Math.min(Math.max(u, x0 + r), x1 - r), cy = Math.min(Math.max(v, x0 + r), x1 - r);
    return u >= x0 && u <= x1 && v >= x0 && v <= x1 && (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
  };
  const gold = [214, 186, 128];
  return png(S, S, (x, y) => {
    const body = coverage((u, v) => inRounded(u, v), x, y, 2);
    if (body === 0) return [0, 0, 0, 0];
    // fond encre avec halo doré en haut
    const t = y / S;
    let r = 28 - 10 * t, g = 25 - 9 * t, b = 36 - 12 * t;
    const d = Math.hypot((x - S / 2) / S, (y - S * 0.42) / S);
    const halo = Math.max(0, 0.32 - d) * 0.9;
    r += gold[0] * halo; g += gold[1] * halo; b += gold[2] * halo;
    // filet intérieur
    const border = coverage((u, v) => inRounded(u, v, S * 0.035) && !inRounded(u, v, S * 0.04), x, y, 2);
    // étoile
    const star = coverage((u, v) => inStar((u - S / 2) / (S * 0.27), (v - S / 2) / (S * 0.27), 0.5), x, y, 2);
    const k = Math.max(border * 0.45, star);
    r = r * (1 - k) + gold[0] * k; g = g * (1 - k) + gold[1] * k; b = b * (1 - k) + gold[2] * k;
    return [Math.round(r), Math.round(g), Math.round(b), Math.round(body * 255)];
  });
}

const root = path.join(__dirname, '..');
fs.writeFileSync(path.join(root, 'renderer', 'trayTemplate.png'), tray(18));
fs.writeFileSync(path.join(root, 'renderer', 'trayTemplate@2x.png'), tray(36));
fs.writeFileSync(path.join(root, 'build', 'icon.png'), appIcon());
console.log('Icônes générées.');
