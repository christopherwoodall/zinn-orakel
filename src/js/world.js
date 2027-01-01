// ZINN-ORAKEL 2000 — the world, painted. Block folk pop art:
// flat saturated fills, thick dark outlines, chunky shapes, bold folk
// ornaments. One 450x800 portrait stage, scaled to any screen.

import { LAYOUT } from './sim.js';

const C = {
  ink: '#140c06',          // the outline that rules everything
  wood: '#d8a868', woodHi: '#c09050', woodLo: '#b8874a',
  cream: '#f2e6c8',
  ember: '#ff7a1a', molten: '#ffd9a0', emberDeep: '#e8420a',
  brass: '#d8a44a', brassDark: '#9a7333',
  copper: '#d4782e', copperDark: '#9a4d18',
  water: '#1e6a70', waterHi: '#3a9aa0', waterLo: '#155057',
  silver: '#b8bcc4', silverHi: '#dde2ea',
  cyan: '#37f0d4',
  glow: 'rgba(255,150,50,',
};

export class World {
  constructor(canvas, sim) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.sim = sim;
    this.t = 0;
    this.oracleGlow = 0;
    this.candleDim = 1;
    this.splashes = [];   // {x,y,t}
    this.sparkles = [];   // {x,y,t}
    this.embers = Array.from({ length: 9 }, (_, i) => ({
      x: Math.random(), y: Math.random(), s: 0.3 + Math.random() * 0.7, i,
    }));
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = this.w * dpr; this.canvas.height = this.h * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scale = Math.min(this.w / LAYOUT.stage.w, this.h / LAYOUT.stage.h);
    this.ox = (this.w - LAYOUT.stage.w * this.scale) / 2;
    this.oy = (this.h - LAYOUT.stage.h * this.scale) / 2;
  }

  S(x, y) { return [this.ox + x * this.scale, this.oy + y * this.scale]; }
  L(v) { return v * this.scale; }

  setOracleGlow(v) { this.oracleGlow = v; }
  setCandleDim(v) { this.candleDim = v; }
  onSplash(x, y) { this.splashes.push({ x, y, t: 0 }); if (this.splashes.length > 14) this.splashes.shift(); }
  onFreeze(i) { this.sparkles.push({ x: this.sim.p[i * 2], y: this.sim.p[i * 2 + 1], t: 0 }); if (this.sparkles.length > 40) this.sparkles.shift(); }

  // stage-space point under the tilted spoon frame
  spoonXform(x, y) {
    const tilt = this.sim.spoonTilt;
    if (tilt <= 0.001) return [x, y];
    const { x: px, y: py } = LAYOUT.spoon;
    const pivotX = px - 150, pivotY = py + 90;
    const a = tilt * 0.95; // radians (~54° max)
    const c = Math.cos(a), s = Math.sin(a);
    const dx = x - pivotX, dy = y - pivotY;
    return [pivotX + dx * c - dy * s, pivotY + dx * s + dy * c];
  }

  update(dt) {
    this.t += dt;
    const sim = this.sim;
    const g = this.g;
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < 0.9);
    for (const s of this.sparkles) s.t += dt;
    this.sparkles = this.sparkles.filter((s) => s.t < 0.8);

    g.clearRect(0, 0, this.w, this.h);

    this.paintBackdrop();
    this.paintCandle();
    this.paintBasin();
    this.paintSpoon();
    this.paintTin();
    this.paintFlight();
    this.paintEmbers();
    this.paintOracleGlow();
    this.paintFrame();
  }

  // ---------- backdrop: blocky wood ----------
  paintBackdrop() {
    const g = this.g;
    g.fillStyle = C.wood;
    g.fillRect(0, 0, this.w, this.h);
    // big flat plank blocks with bold seams
    // plank seams: darker lines on light wood
    const plank = this.L(150);
    g.strokeStyle = '#6a4520'; g.lineWidth = this.L(5);
    for (let x = this.ox % plank - plank; x < this.w + plank; x += plank) {
      const wobble = Math.sin(x * 0.01 + this.t * 0.15) * this.L(10);
      g.beginPath();
      g.moveTo(x + wobble, 0);
      g.lineTo(x - wobble, this.h);
      g.globalAlpha = 0.5;
      g.stroke();
      g.globalAlpha = 1;
      // flat grain dots
      g.fillStyle = C.woodLo;
      g.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const yy = ((i * 173 + x * 7) % this.h) | 0;
        g.fillRect(x + wobble + this.L(20), yy, this.L(26), this.L(4));
      }
      g.globalAlpha = 1;
    }
    // folk diamonds along the top and bottom
    g.fillStyle = '#8a5a22';
    g.globalAlpha = 1;
    for (let x = this.L(20); x < this.w; x += this.L(64)) {
      for (const [cy, s] of [[this.L(26), this.L(9)], [this.h - this.L(26), this.L(9)]]) {
        g.beginPath();
        g.moveTo(x, cy - s); g.lineTo(x + s, cy); g.lineTo(x, cy + s); g.lineTo(x - s, cy);
        g.closePath(); g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- candle ----------
  paintCandle() {
    const g = this.g;
    const { x, y } = LAYOUT.candle;
    const dim = this.candleDim;
    const flick = 1 + 0.06 * Math.sin(this.t * 9.3) + 0.04 * Math.sin(this.t * 23.7);
    // flat glow disc
    const [gx, gy] = this.S(x, y);
    g.fillStyle = `${C.glow}${0.22 * dim * flick})`;
    g.beginPath(); g.arc(gx, gy, this.L(155), 0, 7); g.fill();
    // wax block
    const [wx, wy] = this.S(x, y);
    const ww = this.L(74), wh = this.L(150);
    g.fillStyle = C.cream;
    g.strokeStyle = C.ink; g.lineWidth = this.L(6);
    this.round(wx - ww / 2, wy - wh, ww, wh, this.L(10));
    g.fill(); g.stroke();
    // a drip block
    g.fillStyle = C.cream;
    this.round(wx - ww / 2 + this.L(6), wy - wh + this.L(8), this.L(14), this.L(34), this.L(7));
    g.fill(); g.stroke();
    // wick
    g.strokeStyle = C.ink; g.lineWidth = this.L(5);
    g.beginPath(); g.moveTo(wx, wy - wh); g.lineTo(wx, wy - wh - this.L(12)); g.stroke();
    // flame: bold two-tone teardrop
    const fh = this.L(84) * flick, fw = this.L(38) * flick;
    const fy = wy - wh - fh;
    g.fillStyle = C.ember;
    g.strokeStyle = C.ink; g.lineWidth = this.L(5);
    g.beginPath();
    g.moveTo(wx, fy - fh * 0.35);
    g.bezierCurveTo(wx + fw, fy + fh * 0.1, wx + fw * 0.55, fy + fh * 0.75, wx, fy + fh * 0.8);
    g.bezierCurveTo(wx - fw * 0.55, fy + fh * 0.75, wx - fw, fy + fh * 0.1, wx, fy - fh * 0.35);
    g.closePath(); g.globalAlpha = 0.35 + 0.65 * dim; g.fill(); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = C.molten;
    g.beginPath();
    g.moveTo(wx, fy - fh * 0.05);
    g.bezierCurveTo(wx + fw * 0.4, fy + fh * 0.25, wx + fw * 0.22, fy + fh * 0.6, wx, fy + fh * 0.62);
    g.bezierCurveTo(wx - fw * 0.22, fy + fh * 0.6, wx - fw * 0.4, fy + fh * 0.25, wx, fy - fh * 0.05);
    g.closePath(); g.fill();
  }

  // ---------- basin ----------
  paintBasin() {
    const g = this.g;
    const { x, y, r, waterR } = LAYOUT.basin;
    const [cx, cy] = this.S(x, y);
    const R = this.L(r);
    // drop shadow block
    g.fillStyle = C.ink; g.globalAlpha = 0.35;
    g.beginPath(); g.ellipse(cx, cy + this.L(14), R * 1.02, R * 0.96, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
    // copper ring: flat two-tone
    g.fillStyle = C.copper;
    g.strokeStyle = C.ink; g.lineWidth = this.L(7);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
    // rivet dots around the rim
    g.fillStyle = C.copperDark;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13;
      g.beginPath();
      g.arc(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, this.L(9), 0, 7);
      g.fill();
    }
    // water: flat teal with bold inner ring
    g.fillStyle = C.water;
    g.beginPath(); g.arc(cx, cy, this.L(waterR), 0, 7); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = this.L(5);
    g.beginPath(); g.arc(cx, cy, this.L(waterR), 0, 7); g.stroke();
    // ripple arcs from the wave grid (stylized bold arcs)
    const N = 36;
    g.strokeStyle = C.waterHi;
    g.lineWidth = this.L(4);
    for (let iz = 2; iz < N - 2; iz += 2) for (let ix = 2; ix < N - 2; ix += 2) {
      const v = this.sim.wave[iz * N + ix];
      if (Math.abs(v) < 0.22) continue;
      const wx = LAYOUT.basin.x - waterR + (ix / (N - 1)) * 2 * waterR;
      const wy = LAYOUT.basin.y - waterR + (iz / (N - 1)) * 2 * waterR;
      const [sx, sy] = this.S(wx, wy);
      if (Math.hypot(sx - cx, sy - cy) > this.L(waterR) - this.L(12)) continue;
      g.globalAlpha = Math.min(0.8, Math.abs(v) * 1.6);
      g.beginPath();
      g.arc(sx, sy, this.L(9 + Math.abs(v) * 10), 0.4, 2.6);
      g.stroke();
    }
    g.globalAlpha = 1;
    // idle water: gentle bold arcs + bubbles so the teal reads as water, not a disk
    g.strokeStyle = C.waterHi;
    g.lineWidth = this.L(5);
    g.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) {
      const wob = Math.sin(this.t * 1.1 + i * 2.1) * this.L(6);
      g.beginPath();
      g.arc(cx, cy, this.L(38 + i * 34) + wob, 0.3 + i, 2.8 + i * 0.2);
      g.stroke();
    }
    g.fillStyle = C.waterHi;
    for (let i = 0; i < 4; i++) {
      const bx2 = cx + Math.cos(this.t * 0.7 + i * 1.9) * this.L(70);
      const by2 = cy + Math.sin(this.t * 0.5 + i * 2.6) * this.L(52);
      g.globalAlpha = 0.6 + 0.3 * Math.sin(this.t * 2 + i);
      g.beginPath(); g.arc(bx2, by2, this.L(5), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // splash flashes
    for (const s of this.splashes) {
      const [sx, sy] = this.S(s.x, s.y);
      const k = s.t / 0.9;
      g.strokeStyle = C.cream;
      g.globalAlpha = 1 - k;
      g.lineWidth = this.L(5);
      g.beginPath();
      g.arc(sx, sy, this.L(10 + k * 42), -2.6, -0.5);
      g.stroke();
      g.beginPath();
      g.arc(sx, sy, this.L(10 + k * 42), 0.5, 2.6);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  // ---------- spoon ----------
  paintSpoon() {
    const g = this.g;
    const { x, y, rx, rz } = LAYOUT.spoon;
    const tilt = this.sim.spoonTilt;
    const [bx, by] = this.S(...this.spoonXform(x, y));
    const handleEnd = this.spoonXform(x - 150, y + 90);
    const [hx, hy] = this.S(...handleEnd);
    // handle: thick line
    g.strokeStyle = C.brass;
    g.lineCap = 'round';
    g.lineWidth = this.L(30);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = C.ink;
    g.lineWidth = this.L(6);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(hx, hy); g.stroke();
    // bowl: flat ellipse with thick outline + inner shade
    const RX = this.L(rx), RZ = this.L(rz);
    g.fillStyle = C.brass;
    g.strokeStyle = C.ink; g.lineWidth = this.L(7);
    g.beginPath(); g.ellipse(bx, by, RX, RZ, tilt * -0.95, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = C.brass;
    g.lineWidth = this.L(6);
    g.beginPath(); g.ellipse(bx, by - this.L(4), RX * 0.82, RZ * 0.72, tilt * -0.95, 0, 7); g.stroke();
    // bright rim ring so the bowl reads around the blob
    g.strokeStyle = '#ffd88a';
    g.lineWidth = this.L(5);
    g.beginPath(); g.ellipse(bx, by, RX * 0.94, RZ * 0.94, tilt * -0.95, 0, 7); g.stroke();
  }

  // ---------- tin: flat circles, bold union outline ----------
  paintTin() {
    const g = this.g;
    const sim = this.sim;
    const r = sim.r;
    const drawCirc = (x, y, rad, color) => {
      g.fillStyle = color;
      g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    };
    const groups = { spoon: [], flightless: [] };
    // collect spoon-local + basin particles in stage space
    const pts = [];
    for (let i = 0; i < sim.n; i++) {
      const m = sim.mode[i];
      if (m === 2) continue;
      let x = sim.p[i * 2], y = sim.p[i * 2 + 1];
      if (m === 0 || m === 1) [x, y] = this.spoonXform(x, y);
      const t = Math.max(0, Math.min(1, (sim.temp[i] - 22) / (232 - 22)));
      pts.push({ x, y, t, m });
    }
    if (!pts.length) return;
    // draw radius: liquid/settled overlap into ONE solid mass; solid figure stays crisp
    const drawR = (m) => (m <= 1 ? r * 1.05 : r * 1.42);
    // outline pass (chunky union silhouette)
    g.fillStyle = C.ink;
    for (const q of pts) {
      const [sx, sy] = this.S(q.x, q.y);
      g.beginPath(); g.arc(sx, sy, this.L(drawR(q.m) + 5), 0, 7); g.fill();
    }
    // fill pass: flat pop fill by temperature
    let cxs = 0, cys = 0, cn = 0, hotSum = 0;
    for (const q of pts) {
      const [sx, sy] = this.S(q.x, q.y);
      const fill = q.t > 0.42 ? C.ember : (q.t > 0.16 ? C.emberDeep : C.silver);
      drawCirc(sx, sy, this.L(drawR(q.m)), fill);
      if (q.m >= 3) { cxs += sx; cys += sy; cn++; hotSum += q.t; }
    }
    // ONE chunky pop facet: molten core on the hot spoon blob
    if (cn >= 0) {
      let sx2 = 0, sy2 = 0, sn = 0, st2 = 0;
      for (const q of pts) { if (q.m <= 1) { sx2 += q.x; sy2 += q.y; sn++; st2 = Math.max(st2, q.t); } }
      if (sn > 0) {
        const [fx, fy] = this.S(sx2 / sn - 20, sy2 / sn - 20);
        g.fillStyle = st2 > 0.16 ? C.molten : C.silverHi;
        g.beginPath(); g.arc(fx, fy, this.L(26), 0, 7); g.fill();
      }
    }
    // ...and one on the settled basin blob
    if (cn > 0) {
      const cx = cxs / cn, cy = cys / cn;
      const cold = hotSum / cn < 0.16;
      g.fillStyle = cold ? C.silverHi : C.molten;
      g.beginPath();
      g.arc(cx - this.L(26), cy - this.L(26), this.L(34), 0, 7);
      g.fill();
    }
    // freeze sparkles: little folk stars
    for (const s of this.sparkles) {
      const [sx, sy] = this.S(s.x, s.y);
      const k = s.t / 0.8;
      g.strokeStyle = C.silverHi;
      g.globalAlpha = 1 - k;
      g.lineWidth = this.L(3);
      const R = this.L(9 + k * 8);
      g.beginPath();
      g.moveTo(sx - R, sy); g.lineTo(sx + R, sy);
      g.moveTo(sx, sy - R); g.lineTo(sx, sy + R);
      g.moveTo(sx - R * 0.6, sy - R * 0.6); g.lineTo(sx + R * 0.6, sy + R * 0.6);
      g.moveTo(sx - R * 0.6, sy + R * 0.6); g.lineTo(sx + R * 0.6, sy - R * 0.6);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  // ---------- the pour stream ----------
  paintFlight() {
    // the pour reads as one fat molten stream, not outlined pellets
    const g = this.g;
    const R = this.sim.r * 1.3;
    for (const f of this.sim.flightParticles()) {
      const [sx, sy] = this.S(f.x, f.y);
      g.fillStyle = C.ember;
      g.beginPath(); g.arc(sx, sy, this.L(R), 0, 7); g.fill();
      if (Math.random() < 0.3) {
        g.fillStyle = C.molten;
        g.beginPath(); g.arc(sx - this.L(3), sy - this.L(3), this.L(R * 0.4), 0, 7); g.fill();
      }
    }
  }

  paintEmbers() {
    const g = this.g;
    const heat = { idle: 0.25, melting: 1, molten: 0.8 }[this.sim.phase] ?? 0.15;
    const [cx, cy] = this.S(LAYOUT.candle.x, LAYOUT.candle.y - 120);
    for (const e of this.embers) {
      e.y -= (0.1 + e.s * 0.16) * heat * 0.016;
      if (e.y < -0.1) { e.y = 1.05; e.x = Math.random(); }
      const x = cx + (e.x - 0.5) * this.L(150);
      const y = cy + e.y * this.L(150);
      const s = this.L(4 + e.s * 4);
      g.fillStyle = e.s > 0.6 ? C.molten : C.ember;
      g.globalAlpha = 0.9 * (1 - e.y * 0.6);
      g.beginPath();
      g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y);
      g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }

  paintOracleGlow() {
    if (this.oracleGlow <= 0.01) return;
    const g = this.g;
    const [cx, cy] = this.S(LAYOUT.basin.x, LAYOUT.basin.y);
    g.fillStyle = C.cyan;
    g.globalAlpha = 0.13 * this.oracleGlow;
    g.beginPath(); g.arc(cx, cy, this.L(190), 0, 7); g.fill();
    g.globalAlpha = 1;
  }

  // folk frame around the whole stage
  paintFrame() {
    const g = this.g;
    const x0 = this.ox + this.L(8), y0 = this.oy + this.L(8);
    const x1 = this.ox + LAYOUT.stage.w * this.scale - this.L(8);
    const y1 = this.oy + LAYOUT.stage.h * this.scale - this.L(8);
    g.strokeStyle = C.brassDark;
    g.lineWidth = this.L(4);
    g.beginPath();
    this.round(x0, y0, x1 - x0, y1 - y0, this.L(26));
    g.stroke();
  }

  round(x, y, w, h, r) {
    const g = this.g;
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // for the DOM scan box
  projectBlobBounds() {
    const b = this.sim.blobBounds();
    if (!b) return { x: -9999, y: -9999, w: 0, h: 0 };
    const [x0, y0] = this.S(b.x0, b.y0);
    const [x1, y1] = this.S(b.x1, b.y1);
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
  }
}
