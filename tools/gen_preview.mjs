#!/usr/bin/env node
// ZINN-ORAKEL 2000 — social preview generator.
// Draws the 1200x630 Open Graph card (and the 512px icon) as SVG using the
// actual game fonts (converted to paths, so no font deps at raster time),
// then rasterizes with resvg. Deterministic: same seed, same card.
//
//   node tools/gen_preview.mjs      (or: npm run gen:preview)
// Writes: public/og-preview.png, public/icon-512.png, public/favicon.svg

import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
import { Resvg } from '@resvg/resvg-js';

const ROOT = path.resolve(path.dirname(process.argv[1]), '..');
const F = (f) => path.join(ROOT, 'src/assets/fonts/ttf', f);

const C = {
  walnut: '#171008', walnutGrain: '#0f0a05', ember: '#ff7a1a',
  molten: '#ffd9a0', moltenEdge: '#7a2f05', tin: '#b8bcc4',
  wasser: '#061418', copper: '#4a3421', cyan: '#37f0d4',
  parchment: '#f4e6c0', parchmentDim: '#d9c290', mist: '#8a7f6d',
};

function loadFont(file) {
  const buf = fs.readFileSync(F(file));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return opentype.parse(ab);
}

// deterministic pseudo-random
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- text -> svg path (opentype) ----
function textPath(font, text, x, y, size) {
  const p = font.getPath(text, x, y, size);
  return { d: p.toPathData(2), w: font.getAdvanceWidth(text, size) };
}

// ---- smooth closed blob path ----
function blobPath(cx, cy, R, opts = {}) {
  const { a1 = 0.08, a2 = 0.05, a3 = 0.03, p1 = 1.7, p2 = 0.4, p3 = 3.2, steps = 90 } = opts;
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const th = (i / steps) * Math.PI * 2;
    const r = R * (1 + a1 * Math.sin(3 * th + p1) + a2 * Math.sin(5 * th + p2) + a3 * Math.sin(7 * th + p3));
    pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]);
  }
  // Catmull-Rom -> cubic bezier (closed)
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1_ = pts[i], p2_ = pts[(i + 1) % n], p3_ = pts[(i + 2) % n];
    const c1 = [p1_[0] + (p2_[0] - p0[0]) / 6, p1_[1] + (p2_[1] - p0[1]) / 6];
    const c2 = [p2_[0] - (p3_[0] - p1_[0]) / 6, p2_[1] - (p3_[1] - p1_[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2_[0].toFixed(1)} ${p2_[1].toFixed(1)}`;
  }
  return d + ' Z';
}

function woodGrain(rand, W, H) {
  let s = '';
  for (let i = 0; i < 9; i++) {
    const y = rand() * H;
    const amp = 6 + rand() * 14;
    const freq = 0.002 + rand() * 0.003;
    const ph = rand() * 10;
    let d = `M 0 ${y.toFixed(0)}`;
    for (let x = 0; x <= W; x += 60) {
      d += ` Q ${(x + 30).toFixed(0)} ${(y + amp * Math.sin(x * freq + ph)).toFixed(0)}, ${(x + 60).toFixed(0)} ${(y + amp * 0.4 * Math.sin((x + 60) * freq + ph)).toFixed(0)}`;
    }
    s += `<path d="${d}" stroke="${C.walnutGrain}" stroke-width="${(1.5 + rand() * 2.5).toFixed(1)}" fill="none" opacity="${(0.35 + rand() * 0.3).toFixed(2)}"/>`;
  }
  return s;
}

function embers(rand, cx, cy, spread, count) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = cx + (rand() - 0.5) * spread;
    const y = cy + (rand() - 0.5) * spread * 0.9;
    const r = 1 + rand() * 3;
    const o = 0.25 + rand() * 0.6;
    const col = rand() > 0.5 ? C.ember : C.molten;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="${col}" opacity="${o.toFixed(2)}"/>`;
  }
  return s;
}

// detection-style corner brackets around a box
function brackets(x, y, w, h, len, stroke, width, opacity) {
  const seg = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
  return seg(x, y, x + len, y) + seg(x, y, x, y + len) +
         seg(x + w, y, x + w - len, y) + seg(x + w, y, x + w, y + len) +
         seg(x, y + h, x + len, y + h) + seg(x, y + h, x, y + h - len) +
         seg(x + w, y + h, x + w - len, y + h) + seg(x + w, y + h, x + w, y + h - len);
}

function svgWrap(w, h, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}

function render(svg, file) {
  const resvg = new Resvg(svg, { background: C.walnut });
  const png = resvg.render().asPng();
  fs.writeFileSync(file, png);
  console.log(`wrote ${path.relative(ROOT, file)} (${(png.length / 1024).toFixed(0)} KB)`);
}

// ============================== OG CARD ==============================
const W = 1200, H = 630;
const fraktur = loadFont('UnifrakturCook-normal-700.ttf');
const garamond = loadFont('EBGaramond-normal-400.ttf');
const garamondI = loadFont('EBGaramond-italic-400.ttf');
const garamond6 = loadFont('EBGaramond-normal-600.ttf');

const rand = mulberry32(2000);

// --- text blocks (paths, measured) ---
const title = textPath(fraktur, 'ZINN·ORAKEL', 84, 262, 84);
const twoK = textPath(fraktur, '2000', 84, 368, 84);
const subtitle = textPath(garamondI, 'Schmelze. Gieße. Erkenne dein Schicksal.', 86, 430, 34);
const url = textPath(garamond, 'christopherwoodall.github.io/zinn-orakel', 86, 588, 24);
const scanLabel = textPath(garamond6, 'ANALYSE: KRONE 11%', 706, 592, 26);

// --- molten blob geometry ---
const bx = 920, by = 300, BR = 160;
const blob = blobPath(bx, by, BR, { a1: 0.09, a2: 0.055, a3: 0.03 });
const box = { x: bx - BR * 1.24 - 16, y: by - BR * 1.24 - 16, w: BR * 2.48 + 32, h: BR * 2.48 + 32 };

const og = svgWrap(W, H, `
  <defs>
    <radialGradient id="candleGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${C.ember}" stop-opacity="0.42"/>
      <stop offset="0.45" stop-color="#b45a14" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#b45a14" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blobGrad" cx="0.4" cy="0.34" r="0.9">
      <stop offset="0" stop-color="#ffb35c"/>
      <stop offset="0.45" stop-color="#f07a1e"/>
      <stop offset="0.8" stop-color="#b34310"/>
      <stop offset="1" stop-color="#6f2a04"/>
    </radialGradient>
    <linearGradient id="titleGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffc472"/>
      <stop offset="0.6" stop-color="#ff8a2a"/>
      <stop offset="1" stop-color="${C.ember}"/>
    </linearGradient>
    <linearGradient id="kGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e86a12"/>
      <stop offset="1" stop-color="#a83c06"/>
    </linearGradient>
    <radialGradient id="vignette" cx="0.4" cy="0.5" r="0.78">
      <stop offset="0.5" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.68"/>
    </radialGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="${C.walnut}"/>
  ${woodGrain(rand, W, H)}
  <ellipse cx="140" cy="240" rx="400" ry="380" fill="url(#candleGlow)"/>

  <!-- basin -->
  <ellipse cx="${bx}" cy="${by + 70}" rx="270" ry="150" fill="${C.wasser}"/>
  <ellipse cx="${bx}" cy="${by + 70}" rx="270" ry="150" fill="none" stroke="${C.copper}" stroke-width="5" opacity="0.9"/>

  <!-- the tin -->
  <path d="${blob}" fill="url(#blobGrad)"/>
  <path d="${blob}" fill="none" stroke="${C.tin}" stroke-width="2.5" opacity="0.22"/>
  <ellipse cx="${bx - 52}" cy="${by - 60}" rx="34" ry="14" fill="#ffd9a0" opacity="0.28"/>

  <!-- oracle glitch -->
  <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="none" stroke="${C.cyan}" stroke-width="1.5" opacity="0.35"/>
  ${brackets(box.x, box.y, box.w, box.h, 36, C.cyan, 5, 0.9)}
  <rect x="${box.x}" y="${by - 10}" width="${box.w}" height="3" fill="${C.cyan}" opacity="0.55"/>
  <rect x="${box.x}" y="${by - 24}" width="${box.w}" height="2" fill="${C.cyan}" opacity="0.28"/>

  <!-- title stack -->
  <path d="${title.d}" fill="url(#titleGrad)"/>
  <path d="${twoK.d}" fill="url(#kGrad)"/>
  <path d="${subtitle.d}" fill="${C.parchment}" opacity="0.95"/>
  <path d="${url.d}" fill="${C.mist}" opacity="0.95"/>
  <path d="${scanLabel.d}" fill="${C.cyan}" opacity="0.85"/>

  ${embers(rand, 140, 240, 460, 18)}
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
`);
fs.mkdirSync(path.join(ROOT, 'public'), { recursive: true });
render(og, path.join(ROOT, 'public/og-preview.png'));

// ============================== ICON 512 ==============================
const rand2 = mulberry32(7);
const iTitle = textPath(fraktur, 'Zinn·Orakel', 0, 0, 58);
const ix = (512 - iTitle.w) / 2;
const iTitle2 = textPath(fraktur, 'Zinn·Orakel', ix, 466, 58);
const iblob = blobPath(256, 248, 128, { a1: 0.1, p1: 0.7, p2: 2.9 });
const ibox = { x: 92, y: 84, w: 328, h: 328 };
const icon = svgWrap(512, 512, `
  <defs>
    <radialGradient id="ig" cx="0.42" cy="0.3" r="0.9">
      <stop offset="0" stop-color="${C.molten}"/>
      <stop offset="0.4" stop-color="#ffa040"/>
      <stop offset="0.75" stop-color="${C.ember}"/>
      <stop offset="1" stop-color="${C.moltenEdge}"/>
    </radialGradient>
    <radialGradient id="iglow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${C.ember}" stop-opacity="0.4"/>
      <stop offset="1" stop-color="${C.ember}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="${C.walnut}"/>
  ${woodGrain(rand2, 512, 512)}
  <circle cx="256" cy="250" r="300" fill="url(#iglow)"/>
  <path d="${iblob}" fill="url(#ig)"/>
  <path d="${iblob}" fill="none" stroke="${C.tin}" stroke-width="2.5" opacity="0.35"/>
  ${brackets(ibox.x, ibox.y, ibox.w, ibox.h, 34, C.cyan, 4.5, 0.9)}
  <rect x="${ibox.x}" y="${248 - 8}" width="${ibox.w}" height="2.5" fill="${C.cyan}" opacity="0.5"/>
  <path d="${iTitle2.d}" fill="${C.parchment}"/>
`);
render(icon, path.join(ROOT, 'public/icon-512.png'));

// ============================== FAVICON ==============================
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${C.walnut}"/>
  <rect x="25" y="36" width="14" height="18" rx="3" fill="#e8dcc0"/>
  <path d="M32 10 C38 18 40 24 38 29 C36 33 28 33 26 29 C24 24 26 18 32 10 Z" fill="${C.ember}"/>
  <path d="M32 14 C36 19 37 24 35.6 27.6 C34 31 30 31 28.4 27.6 C27 24 28 19 32 14 Z" fill="${C.molten}"/>
  <line x1="32" y1="34" x2="32" y2="38" stroke="#3a2a1a" stroke-width="2"/>
</svg>`;
fs.writeFileSync(path.join(ROOT, 'public/favicon.svg'), favicon);
console.log('wrote public/favicon.svg');
