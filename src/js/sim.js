// ZINN-ORAKEL 2000 — the ritual, bobo-kawaii edition.
// ONE spoon, ONE button, ONE hero drop. Phases:
//   idle -> melting -> flip -> fall -> form -> freeze -> done
// The blob is a seeded wobbly circle (the fortune shape) that carries
// a little face. Everything the world paints reads from here.

export const LAYOUT = {
  stage: { w: 450, h: 800 },
  spoon: { x: 225, y: 240, rx: 74, rz: 56, pivotY: 130 },  // bowl center / tilt pivot above
  flame: { x: 225, y: 372 },
  basin: { x: 225, y: 575, rx: 170, rz: 120 },            // the water bowl
};

// deterministic seeded rng (mulberry32)
export function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// wobbly radius fn from a seed — the blob's personality
export function blobShape(seed) {
  const r = rng(seed);
  const harm = [
    { k: 2, a: 0.05 + r() * 0.10, p: r() * 7 },
    { k: 3, a: 0.04 + r() * 0.10, p: r() * 7 },
    { k: 5, a: 0.03 + r() * 0.08, p: r() * 7 },
    { k: 7, a: 0.02 + r() * 0.05, p: r() * 7 },
  ];
  return (th) => {
    let f = 1;
    for (const h of harm) f += h.a * Math.sin(h.k * th + h.p);
    return f;
  };
}

const FACE = {
  idle: 'calm', melting: 'squint', flip: 'dizzy',
  fall: 'wow', form: 'wow', freeze: 'happy', done: 'happy',
};

export class Sim {
  constructor() {
    this.phase = 'idle';
    this.t = 0;
    this.phaseT = 0;
    this.seed = 1;
    this.shape = blobShape(1);
    this.temp = 0.4;          // 0 cold .. 1 molten (idle: warm peach, not dead grey)
    this.spoonTilt = 0;       // 0..1
    this.wobble = 0;          // melt goo amplitude
    this.drop = null;         // {x,y,vy} while falling
    this.blob = { x: LAYOUT.basin.x, y: LAYOUT.basin.y, r: 62, grow: 0 };
    this.onEvent = null;
    this.round = 0;
  }

  emit(type, data) { if (this.onEvent) this.onEvent(type, data); }
  face() { return FACE[this.phase] || 'calm'; }

  begin() {
    this.round++;
    this.seed = ((Math.random() * 1e9) | 0) || 1;
    this.shape = blobShape(this.seed);
    this.phase = 'melting'; this.t = 0; this.phaseT = 0;
    this.temp = 0.4; this.wobble = 0; this.spoonTilt = 0;
    this.drop = null;
    this.blob.grow = 0;
    this.emit('melt-begin');
  }

  update(dt) {
    this.t += dt; this.phaseT += dt;
    switch (this.phase) {
      case 'melting': {
        const k = Math.min(1, this.phaseT / 3.6);
        this.temp = 1 - Math.pow(1 - k, 2);
        this.wobble = this.temp;
        if (k >= 1) { this.phase = 'flip'; this.phaseT = 0; this.emit('flip'); }
        break;
      }
      case 'flip': {
        // cute wind-up: tilt back a touch, then over
        const k = Math.min(1, this.phaseT / 0.9);
        this.spoonTilt = k < 0.25 ? -k * 0.6 : ((k - 0.25) / 0.75) * 1.25 - 0.15;
        if (k >= 1) {
          this.phase = 'fall'; this.phaseT = 0;
          this.drop = { x: LAYOUT.spoon.x + 66, y: LAYOUT.spoon.y + 30, vy: 60 };
          this.emit('drop');
        }
        break;
      }
      case 'fall': {
        this.drop.vy += 950 * dt;
        this.drop.y += this.drop.vy * dt;
        this.drop.x += 26 * dt; // gentle drift toward the bowl center
        if (this.drop.y >= LAYOUT.basin.y - 30) {
          this.phase = 'form'; this.phaseT = 0;
          this.blob.x = this.drop.x;
          this.blob.y = LAYOUT.basin.y - 4;
          this.blob.grow = 0.35; // starts as a plop
          this.drop = null;
          this.emit('plop');
        }
        break;
      }
      case 'form': {
        // the plop settles into its true wobbly shape; the spoon eases back up
        const k = Math.min(1, this.phaseT / 0.8);
        this.blob.grow = 0.35 + k * 0.65;
        this.temp = 1;
        this.spoonTilt += (0.3 - this.spoonTilt) * Math.min(1, dt * 3.5);
        if (k >= 1) { this.phase = 'freeze'; this.phaseT = 0; this.emit('freeze-begin'); }
        break;
      }
      case 'freeze': {
        const k = Math.min(1, this.phaseT / 2.6);
        this.temp = 1 - k;
        if (k >= 1) { this.phase = 'done'; this.emit('done'); }
        break;
      }
    }
  }

  // where the camera should look (stage coords) + zoom
  cameraTarget() {
    switch (this.phase) {
      case 'fall':
        return { x: (this.drop ? this.drop.x : LAYOUT.spoon.x) + 10, y: (this.drop ? this.drop.y : LAYOUT.spoon.y) - 40, zoom: 1.3 };
      case 'form': case 'freeze': case 'done':
        // frame the WHOLE bowl (blob lands right of center; the bowl must stay in frame)
        return { x: LAYOUT.basin.x, y: LAYOUT.basin.y - 16, zoom: 1.45 };
      case 'idle':
        // title: spoon sits in the top quarter, clear of the text/button stack below
        return { x: LAYOUT.spoon.x, y: LAYOUT.spoon.y + 150, zoom: 1.35 };
      default:
        // melting/flip: spoon in the upper-middle, hint line at the bottom
        return { x: LAYOUT.spoon.x, y: LAYOUT.spoon.y + 60, zoom: 1.3 };
    }
  }

  // 28x28 grayscale for the oracle: rasterize the settled blob shape
  silhouette28() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 56;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      const r = 20 * this.shape(th);
      const x = 28 + r * Math.cos(th), y = 28 + r * Math.sin(th);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); g.fill();
    const data = g.getImageData(0, 0, 56, 56).data;
    const out = new Float64Array(784);
    for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
      let s = 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) s += data[((y * 2 + dy) * 56 + (x * 2 + dx)) * 4];
      out[y * 28 + x] = s / 4 / 255;
    }
    let ink = 0;
    for (let i = 0; i < 784; i++) if (out[i] > 0.05) ink++;
    return { input: out, ink };
  }

  // stage-space bbox of the settled blob (for the scan box overlay)
  blobBounds() {
    const b = this.blob;
    if (this.phase !== 'form' && this.phase !== 'freeze' && this.phase !== 'done') return null;
    const pad = 16;
    return { x0: b.x - b.r * 1.35 - pad, y0: b.y - b.r * 1.35 - pad, x1: b.x + b.r * 1.35 + pad, y1: b.y + b.r * 1.35 + pad };
  }
}
