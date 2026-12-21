#!/usr/bin/env node
// Generates 20 extra high-resolution Home Screen app icons using pure Node + zlib (no external deps).
// Uses signed-distance-field (SDF) anti-aliased rendering for razor-sharp curves, smooth gradients,
// radial ambient glow, and soft drop shadows. Outputs 8-bit RGB PNGs (no alpha channel, required by iOS).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const N = 1024;

// ---------- PNG encoder (8-bit RGB, no alpha) ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const tb = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0);
  return Buffer.concat([len, tb, data, crc]);
};
function writePNG(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const out = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(file, out);
}
function resizeRGB(src, sw, sh, dw, dh) {
  const dst = Buffer.alloc(dw * dh * 3);
  const sx = sw / dw, sy = sh / dh;
  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor(y * sy), y1 = Math.min(sh, Math.ceil((y + 1) * sy));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor(x * sx), x1 = Math.min(sw, Math.ceil((x + 1) * sx));
      let r = 0, g = 0, b = 0, c = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * sw + xx) * 3;
          r += src[i]; g += src[i + 1]; b += src[i + 2]; c++;
        }
      }
      const o = (y * dw + x) * 3;
      dst[o] = r / c; dst[o + 1] = g / c; dst[o + 2] = b / c;
    }
  }
  return dst;
}

// ---------- math & SDF helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const sdSeg = (x, y, ax, ay, bx, by, r) => {
  const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
};
const sdRoundBox = (x, y, cx, cy, hw, hh, r) => {
  const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const sdRing = (x, y, cx, cy, r, w) => Math.abs(Math.hypot(x - cx, y - cy) - r) - w;
const sdArc = (x, y, cx, cy, r, w, a0, a1) => {
  const dx = x - cx, dy = y - cy;
  let ang = Math.atan2(dy, dx);
  const mid = (a0 + a1) / 2, span = (a1 - a0) / 2;
  let da = ang - mid;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  if (Math.abs(da) <= span) return Math.abs(Math.hypot(dx, dy) - r) - w;
  const p0 = Math.hypot(dx - Math.cos(a0) * r, dy - Math.sin(a0) * r);
  const p1 = Math.hypot(dx - Math.cos(a1) * r, dy - Math.sin(a1) * r);
  return Math.min(p0, p1) - w;
};
const sdDiamond = (x, y, cx, cy, r) => (Math.abs(x - cx) + Math.abs(y - cy) - r) * 0.7071;

// ---------- motifs (return signed distance in 0..1 space) ----------
const mSpotifyWave = (x, y) => {
  const d1 = sdArc(x, y, 0.5, 1.08, 0.72, 0.044, -Math.PI / 2 - 0.38, -Math.PI / 2 + 0.38);
  const d2 = sdArc(x, y, 0.5, 1.06, 0.57, 0.039, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
  const d3 = sdArc(x, y, 0.5, 1.04, 0.42, 0.033, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
  return Math.min(d1, d2, d3);
};
const mAuroraArch = (x, y) => {
  const d1 = sdArc(x, y, 0.5, 0.72, 0.31, 0.042, Math.PI, 0);
  const d2 = sdArc(x, y, 0.5, 0.72, 0.17, 0.042, Math.PI, 0);
  const l1 = sdSeg(x, y, 0.19, 0.72, 0.19, 0.73, 0.042);
  const l2 = sdSeg(x, y, 0.81, 0.72, 0.81, 0.73, 0.042);
  return Math.min(d1, d2, l1, l2);
};
const mEqualizer = (x, y) => {
  const hs = [0.14, 0.27, 0.34, 0.21, 0.29, 0.15];
  let d = 1;
  for (let i = 0; i < hs.length; i++) {
    const cx = 0.22 + i * 0.112;
    d = Math.min(d, sdRoundBox(x, y, cx, 0.5, 0.033, hs[i], 0.032));
  }
  return d;
};
const mOrbit = (x, y) => {
  const core = sdCircle(x, y, 0.5, 0.5, 0.12);
  const r1 = sdRing(x, y, 0.5, 0.5, 0.24, 0.022);
  const r2 = sdRing(x, y, 0.5, 0.5, 0.36, 0.022);
  const sat = sdCircle(x, y, 0.5 + 0.36 * 0.76, 0.5 - 0.36 * 0.65, 0.055);
  return Math.min(core, r1, r2, sat);
};
const mPrism = (x, y) => {
  const d1 = sdDiamond(x, y, 0.5, 0.5, 0.31);
  const d2 = sdDiamond(x, y, 0.5, 0.5, 0.20);
  const hole = -d2;
  return Math.min(Math.max(d1, hole), sdCircle(x, y, 0.5, 0.5, 0.075));
};
const mSynthSun = (x, y) => {
  let d = sdCircle(x, y, 0.5, 0.48, 0.31);
  // horizontal retro scanline cuts on lower half
  const cuts = [[0.52, 0.012], [0.58, 0.018], [0.65, 0.023], [0.73, 0.027]];
  for (const [cy, hh] of cuts) {
    d = Math.max(d, -(Math.abs(y - cy) - hh));
  }
  return d;
};
const mDisc = (x, y) => {
  const outer = sdRing(x, y, 0.5, 0.5, 0.25, 0.105);
  const groove = Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.27) - 0.008;
  return Math.max(outer, -groove);
};
const mTwinArc = (x, y) => {
  const r1 = sdRing(x, y, 0.41, 0.5, 0.20, 0.036);
  const r2 = sdRing(x, y, 0.59, 0.5, 0.20, 0.036);
  return Math.min(r1, r2);
};
const mBoltPulse = (x, y) => {
  const s1 = sdSeg(x, y, 0.14, 0.52, 0.32, 0.52, 0.034);
  const s2 = sdSeg(x, y, 0.32, 0.52, 0.41, 0.26, 0.034);
  const s3 = sdSeg(x, y, 0.41, 0.26, 0.53, 0.74, 0.034);
  const s4 = sdSeg(x, y, 0.53, 0.74, 0.64, 0.38, 0.034);
  const s5 = sdSeg(x, y, 0.64, 0.38, 0.70, 0.52, 0.034);
  const s6 = sdSeg(x, y, 0.70, 0.52, 0.86, 0.52, 0.034);
  return Math.min(s1, s2, s3, s4, s5, s6);
};
const mDoubleNote = (x, y) => {
  const h1 = sdCircle(x, y, 0.34, 0.69, 0.095);
  const h2 = sdCircle(x, y, 0.66, 0.63, 0.095);
  const st1 = sdSeg(x, y, 0.415, 0.68, 0.415, 0.29, 0.03);
  const st2 = sdSeg(x, y, 0.735, 0.62, 0.735, 0.23, 0.03);
  const beam = sdSeg(x, y, 0.415, 0.29, 0.735, 0.23, 0.044);
  return Math.min(h1, h2, st1, st2, beam);
};

// 20 new icons: [id, name, c1, c2, c3, angleDeg, glowColor, motifColor, motifFn]
const NEW_ICONS = [
  ['obsidian',  'Obsidian',   '#141418', '#050507', '#1d2230', 135, '#1ed760', '#1ed760', mSpotifyWave],
  ['cyber',     'Cyber',      '#08091a', '#1b0a3a', '#0a3a4a', 140, '#00f5ff', '#00f5ff', mOrbit],
  ['sakura',    'Sakura',     '#ff9ec4', '#ff5c93', '#7a1f52', 135, '#ffe0ee', '#ffffff', mAuroraArch],
  ['emerald',   'Emerald',    '#032b1c', '#0f8c58', '#1ed760', 135, '#5ef0a8', '#ffffff', mSpotifyWave],
  ['cobalt',    'Cobalt',     '#081338', '#1e4fff', '#4bc4ff', 135, '#6ee7ff', '#ffffff', mEqualizer],
  ['copper',    'Copper',     '#21120a', '#9c4e24', '#f2a666', 135, '#ffd1a3', '#fff4e6', mDisc],
  ['hologram',  'Hologram',   '#ff6ad5', '#8795e8', '#2de2c9', 130, '#ffffff', '#ffffff', mPrism],
  ['synthwave', 'Synthwave',  '#14052b', '#7b1fa2', '#ff2e93', 165, '#ffb02a', '#ffd166', mSynthSun],
  ['velvet',    'Velvet',     '#1a050b', '#6b0f2c', '#d1345b', 140, '#ff8fab', '#ffffff', mDoubleNote],
  ['prism',     'Prism',      '#0a0d1a', '#1f2847', '#3a1f5d', 135, '#a855f7', '#ffffff', mPrism],
  ['glitch',    'Glitch',     '#06060b', '#101426', '#180820', 135, '#ff2e93', '#38e1ff', mBoltPulse],
  ['jade',      'Jade',       '#062620', '#149e8a', '#6ef0c8', 135, '#a8ffdf', '#ffffff', mTwinArc],
  ['flame',     'Flame',      '#2e0704', '#d9320a', '#ffbb2a', 155, '#ffe07a', '#ffffff', mBoltPulse],
  ['frost',     'Frost',      '#d9efff', '#7cc6fe', '#3d7eff', 135, '#ffffff', '#0b1e3d', mOrbit],
  ['nebula',    'Nebula',     '#0a041f', '#3d157a', '#ff4fd8', 135, '#9b8bff', '#ffffff', mSpotifyWave],
  ['chrome',    'Chrome',     '#2b2d34', '#8e96a8', '#14161a', 135, '#e8eefc', '#ffffff', mDisc],
  ['studio',    'Studio',     '#171219', '#2b1e2e', '#0a080c', 135, '#f2c14e', '#f2c14e', mEqualizer],
  ['orbit',     'Orbit',      '#050a18', '#132a5e', '#2de2c9', 135, '#38e1ff', '#ffffff', mOrbit],
  ['vibe',      'Vibe',       '#ff5a2a', '#ff2e93', '#6a11cb', 135, '#ffdf9a', '#ffffff', mTwinArc],
  ['spectrum',  'Spectrum',   '#ff3b5f', '#ffb02a', '#2de2c9', 120, '#ffffff', '#ffffff', mSpotifyWave],
];

function renderIcon([id, name, c1, c2, c3, angle, glowC, inkC, motif]) {
  const A = hex(c1), B = hex(c2), C = hex(c3), G = hex(glowC), K = hex(inkC);
  const rad = angle * Math.PI / 180;
  const dx = Math.cos(rad), dy = Math.sin(rad);
  const buf = Buffer.alloc(N * N * 3);
  const aa = 1.6 / N;

  for (let py = 0; py < N; py++) {
    const y = (py + 0.5) / N;
    for (let px = 0; px < N; px++) {
      const x = (px + 0.5) / N;
      // 3-stop angled gradient
      const t = clamp(((x - 0.5) * dx + (y - 0.5) * dy) + 0.5);
      let col = t < 0.5 ? mixC(A, B, t * 2) : mixC(B, C, (t - 0.5) * 2);

      // soft radial ambient glow
      const gd = Math.hypot(x - 0.5, y - 0.44);
      const glow = Math.exp(-gd * gd * 5.5) * 0.24;
      col = mixC(col, G, glow);

      // gentle corner vignette for depth
      const vd = Math.hypot(x - 0.5, y - 0.5);
      const vig = smoothstep(0.32, 0.85, vd) * 0.22;
      col = mixC(col, [0, 0, 0], vig);

      // motif drop shadow (offset downward slightly)
      const ds = motif(x, y - 0.022);
      const sh = (1 - smoothstep(-0.015, 0.06, ds)) * 0.34;
      col = mixC(col, [0, 0, 0], sh);

      // crisp anti-aliased motif fill + subtle sheen
      const d = motif(x, y);
      const mask = 1 - smoothstep(-aa, aa, d);
      if (mask > 0) {
        const sheen = clamp((0.68 - y) * 0.35, 0, 0.16);
        const ink = mixC(K, [255, 255, 255], sheen);
        col = mixC(col, ink, mask);
      }

      const i = (py * N + px) * 3;
      buf[i] = Math.round(clamp(col[0], 0, 255));
      buf[i + 1] = Math.round(clamp(col[1], 0, 255));
      buf[i + 2] = Math.round(clamp(col[2], 0, 255));
    }
  }
  return buf;
}

function main() {
  const iconsDir = path.join(ROOT, 'assets', 'icons');
  const altDir = path.join(ROOT, 'assets', 'alt-icons');
  const prevDir = path.join(ROOT, 'ios-shim', 'icons');
  const jsonPath = path.join(prevDir, 'icons.json');
  const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const have = new Set(meta.map((m) => m.id));

  for (const spec of NEW_ICONS) {
    const [id, name] = spec;
    const img1024 = renderIcon(spec);
    writePNG(path.join(iconsDir, `${id}.png`), N, N, img1024);
    const img180 = resizeRGB(img1024, N, N, 180, 180);
    const img120 = resizeRGB(img1024, N, N, 120, 120);
    writePNG(path.join(altDir, `AltIcon-${id}@3x.png`), 180, 180, img180);
    writePNG(path.join(altDir, `AltIcon-${id}@2x.png`), 120, 120, img120);
    writePNG(path.join(prevDir, `${id}.png`), 180, 180, img180);
    if (!have.has(id)) {
      meta.push({ id, name });
      have.add(id);
    }
    process.stdout.write(`generated ${id}\n`);
  }
  fs.writeFileSync(jsonPath, JSON.stringify(meta));
  console.log(`Done! ${meta.length} total icons in icons.json`);
}

main();
