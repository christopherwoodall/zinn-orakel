// ZINN-ORAKEL 2000 — the ritual simulation, on rails.
// Stages: idle -> melting -> molten -> pouring -> settling -> cooling -> done
// The guest watches; the ritual drives itself. All coords are stage units
// (see world.js for the stage layout; 450x800 portrait canvas).

export const LAYOUT = {
  stage: { w: 450, h: 800 },
  spoon: { x: 210, y: 205, rx: 76, rz: 60 },       // bowl center
  candle: { x: 95, y: 352 },
  basin: { x: 225, y: 552, r: 148, waterR: 136 },
  tin: { meltC: 232, startC: 22, freezeC: 55 },
};

export class Sim {
  constructor() {
    this.n = 170;
    this.r = 10.5;
    this.p = new Float32Array(this.n * 2);   // x,y stage coords
    this.v = new Float32Array(this.n * 2);
    this.temp = new Float32Array(this.n);
    this.mode = new Uint8Array(this.n);     // 0 resting-in-spoon 1 liquid 2 flight 3 settled 4 frozen
    this.phase = 'idle';
    this.t = 0;
    this.phaseT = 0;
    this.figure = 'kugel';
    this.spoonTilt = 0;                     // 0..1 pour tilt
    this.wave = new Float32Array(36 * 36);  // basin ripples
    this.waveV = new Float32Array(36 * 36);
    this.onEvent = null;
    this._pourAcc = 0;
    this.reset('kugel');
  }

  emit(type, data) { if (this.onEvent) this.onEvent(type, data); }

  reset(figure) {
    this.figure = figure;
    this.phase = 'idle';
    this.t = 0; this.phaseT = 0;
    this._pourAcc = 0;
    this.spoonTilt = 0;
    this.wave.fill(0); this.waveV.fill(0);
    const { x: cx, y: cy } = LAYOUT.spoon;
    for (let i = 0; i < this.n; i++) {
      const a = i * 2.399963, rr = 0.55 * Math.sqrt((i + 0.5) / this.n);
      this.p[i * 2] = cx + rr * LAYOUT.spoon.rx * Math.cos(a) * 0.9;
      this.p[i * 2 + 1] = cy + rr * LAYOUT.spoon.rz * Math.sin(a) * 0.9;
      this.v[i * 2] = 0; this.v[i * 2 + 1] = 0;
      this.temp[i] = LAYOUT.tin.startC;
      this.mode[i] = 0;
    }
  }

  // ---- the ritual drives itself ----
  begin() { this.reset(this.figure); this.phase = 'melting'; this.phaseT = 0; this.emit('melt-begin'); }

  maxTemp() { let m = 0; for (let i = 0; i < this.n; i++) m = Math.max(m, this.temp[i]); return m; }
  meanTemp() { let s = 0; for (let i = 0; i < this.n; i++) s += this.temp[i]; return s / this.n; }

  splashAt(x, y, power) {
    const N = 36, R = LAYOUT.basin.waterR;
    const gx = Math.round((x - (LAYOUT.basin.x - R)) / (2 * R) * (N - 1));
    const gy = Math.round((y - (LAYOUT.basin.y - R)) / (2 * R) * (N - 1));
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const ix = gx + dx, iz = gy + dz;
      if (ix < 1 || iz < 1 || ix >= N - 1 || iz >= N - 1) continue;
      this.waveV[iz * N + ix] += power * Math.exp(-Math.hypot(dx, dz) * 0.9);
    }
  }

  updateWaves(dt) {
    const N = 36, H = this.wave, V = this.waveV, k = 30 * dt;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      V[i] += ((H[i - 1] + H[i + 1] + H[i - N] + H[i + N]) * 0.25 - H[i]) * k;
      V[i] *= 0.985;
    }
    for (let i = 0; i < N * N; i++) H[i] += V[i] * dt;
  }

  update(dt) {
    this.t += dt; this.phaseT += dt;
    const { spoon, basin, tin: T } = LAYOUT;
    const p = this.p, v = this.v, n = this.n, r = this.r;

    switch (this.phase) {
      case 'melting': {
        // the candle does the work; ~4.2s to 232°C with a nice ease
        const k = Math.min(1, this.phaseT / 4.2);
        const target = T.startC + (T.meltC - T.startC) * (1 - Math.pow(1 - k, 2));
        for (let i = 0; i < n; i++) this.temp[i] = target;
        if (k >= 1) {
          this.phase = 'molten'; this.phaseT = 0;
          for (let i = 0; i < n; i++) { this.mode[i] = 1; v[i * 2] = (Math.random() - 0.5) * 26; v[i * 2 + 1] = (Math.random() - 0.5) * 26; }
          this.emit('melted');
        }
        break;
      }
      case 'molten': {
        // goopy wobble, then the spoon tips on its own
        this.spoonTilt = Math.min(1, Math.max(0, (this.phaseT - 1.3) / 0.9));
        if (this.phaseT > 2.1) { this.phase = 'pouring'; this.phaseT = 0; this.emit('pour-begin'); }
        break;
      }
      case 'pouring': {
        this.spoonTilt = Math.min(1, this.spoonTilt + dt * 1.4);
        this._pourAcc += dt * 34;
        while (this._pourAcc >= 1) {
          this._pourAcc -= 1;
          let best = -1, bestD = -1;
          for (let i = 0; i < n; i++) {
            if (this.mode[i] !== 1) continue;
            const d = Math.hypot(p[i * 2] - spoon.x, p[i * 2 + 1] - spoon.y - 26);
            if (d > bestD) { bestD = d; best = i; }
          }
          if (best < 0) break;
          const i = best;
          this.mode[i] = 2;
          // launch from the tilted lip toward the water
          p[i * 2] = spoon.x + 34 + (Math.random() - 0.5) * 26;
          p[i * 2 + 1] = spoon.y - 44;
          v[i * 2] = 34 + (Math.random() - 0.5) * 40;
          v[i * 2 + 1] = 40 + (Math.random() - 0.5) * 50;
          this.temp[i] = 250;
        }
        let flying = false, liquid = false;
        for (let i = 0; i < n; i++) { if (this.mode[i] === 2) flying = true; if (this.mode[i] === 1) liquid = true; }
        if (!flying && !liquid) { this.phase = 'settling'; this.phaseT = 0; }
        break;
      }
      case 'settling': {
        // the pool visually settles in about a second; don't fight the jitter
        if (this.phaseT > 1.8) { this.phase = 'cooling'; this.phaseT = 0; this.emit('cool-begin'); }
        break;
      }
      case 'cooling': {
        let allFrozen = true;
        for (let i = 0; i < n; i++) {
          if (this.mode[i] === 4) continue;
          allFrozen = false;
          if (this.mode[i] === 3) {
            this.temp[i] -= (46 + (i % 9) * 9) * dt;
            if (this.temp[i] < T.freezeC) { this.mode[i] = 4; this.emit('freeze', { i }); }
          }
        }
        if (allFrozen) { this.phase = 'done'; this.emit('done'); }
        break;
      }
    }

    // ---- particle dynamics ----
    for (let i = 0; i < n; i++) {
      const m = this.mode[i], ix = i * 2, iy = ix + 1;
      if (m === 0 || m === 4) {
        v[ix] *= 0.9; v[iy] *= 0.9;
        continue;
      }
      if (m === 2) {
        // ballistic flight into the basin
        v[iy] += 620 * dt;
        p[ix] += v[ix] * dt; p[iy] += v[iy] * dt;
        const dx = p[ix] - basin.x, dy = p[iy] - basin.y;
        if (dx * dx + dy * dy < basin.waterR * basin.waterR && p[iy] > basin.y - 26) {
          this.mode[i] = 3;
          this.splashAt(p[ix], p[iy], 3.2 + Math.random() * 2);
          this.emit('splash', { x: p[ix], y: p[iy], i });
          v[ix] *= 0.2; v[iy] = 0;
        }
        continue;
      }
      // liquid (spoon) or settled (basin)
      p[ix] += v[ix] * dt; p[iy] += v[iy] * dt;
      const cx = m === 1 ? spoon.x : basin.x;
      const cy = m === 1 ? spoon.y : basin.y;
      const rx = m === 1 ? spoon.rx * 0.94 : basin.waterR - r;
      const ry = m === 1 ? spoon.rz * 0.94 : basin.waterR - r;
      const dx = (p[ix] - cx) / rx, dy = (p[iy] - cy) / ry;
      const e = dx * dx + dy * dy;
      if (e > 1) {
        const s = 1 / Math.sqrt(e);
        p[ix] = cx + (p[ix] - cx) * s; p[iy] = cy + (p[iy] - cy) * s;
        v[ix] *= -0.25; v[iy] *= -0.25;
      }
      v[ix] += -(p[ix] - cx) * (m === 1 ? 1.1 : 0.9) * dt + (Math.random() - 0.5) * (m === 1 ? 70 : 10) * dt;
      v[iy] += -(p[iy] - cy) * (m === 1 ? 1.1 : 0.9) * dt + (Math.random() - 0.5) * (m === 1 ? 70 : 10) * dt;
      const drag = m === 1 ? 1.1 : 3.4;
      const damp = Math.max(0, 1 - drag * dt);
      v[ix] *= damp; v[iy] *= damp;
    }

    // pairwise separation
    const rr = (2 * r) ** 2;
    for (let a = 0; a < n; a++) {
      if (this.mode[a] === 2 || this.mode[a] === 4 || this.mode[a] === 0) continue;
      for (let b = a + 1; b < n; b++) {
        if (this.mode[b] === 2 || this.mode[b] === 4 || this.mode[b] === 0) continue;
        const ax = a * 2, ay = ax + 1, bx = b * 2, by = bx + 1;
        let dx = p[bx] - p[ax], dy = p[by] - p[ay];
        const d2 = dx * dx + dy * dy;
        if (d2 < rr && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (2 * r - d) * 0.42 / d;
          dx *= push; dy *= push;
          p[ax] -= dx; p[ay] -= dy; p[bx] += dx; p[by] += dy;
        }
      }
    }

    this.updateWaves(dt);
  }

  flightParticles() {
    const out = [];
    for (let i = 0; i < this.n; i++) if (this.mode[i] === 2) out.push({ x: this.p[i * 2], y: this.p[i * 2 + 1] });
    return out;
  }

  // 28x28 grayscale (0..1) for the oracle: rasterize the settled blob
  silhouette28() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 56;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff';
    const { basin, r } = LAYOUT;
    for (let i = 0; i < this.n; i++) {
      if (this.mode[i] < 3) continue;
      const sx = (this.p[i * 2] - (basin.x - basin.waterR)) / (2 * basin.waterR) * 56;
      const sy = (this.p[i * 2 + 1] - (basin.y - basin.waterR)) / (2 * basin.waterR) * 56;
      g.beginPath(); g.arc(sx, sy, (r + 3) / (2 * basin.waterR) * 56, 0, 7); g.fill();
    }
    const data = g.getImageData(0, 0, 56, 56).data;
    let x0 = 56, y0 = 56, x1 = -1, y1 = -1, ink = 0;
    for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) {
      if (data[(y * 56 + x) * 4] > 100) { ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const out = new Float64Array(784);
    if (!ink) return { input: out, ink: 0 };
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const sc = Math.min(24 / w, 24 / h);
    const tw = Math.max(1, Math.round(w * sc)), th = Math.max(1, Math.round(h * sc));
    const ox = (28 - tw) >> 1, oy = (28 - th) >> 1;
    for (let y = 0; y < th; y++) {
      const vy0 = y0 + Math.floor(y / th * h), vy1 = y0 + Math.ceil((y + 1) / th * h);
      for (let x = 0; x < tw; x++) {
        const vx0 = x0 + Math.floor(x / tw * w), vx1 = x0 + Math.ceil((x + 1) / tw * w);
        let s = 0, c = 0;
        for (let vy = vy0; vy < vy1; vy++) for (let vx = vx0; vx < vx1; vx++) { s += data[(vy * 56 + vx) * 4]; c++; }
        out[(oy + y) * 28 + (ox + x)] = c ? s / c / 255 : 0;
      }
    }
    let inkOut = 0;
    for (let i = 0; i < 784; i++) if (out[i] > 0.05) inkOut++;
    return { input: out, ink: inkOut };
  }

  blobBounds() {
    // stage-space bbox of the settled blob (for the scan box overlay)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
    for (let i = 0; i < this.n; i++) {
      if (this.mode[i] < 3) continue;
      any = true;
      x0 = Math.min(x0, this.p[i * 2]); x1 = Math.max(x1, this.p[i * 2]);
      y0 = Math.min(y0, this.p[i * 2 + 1]); y1 = Math.max(y1, this.p[i * 2 + 1]);
    }
    if (!any) return null;
    const pad = 14;
    return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  }
}
