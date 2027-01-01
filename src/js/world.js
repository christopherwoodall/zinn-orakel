// ZINN-ORAKEL 2000 — the world, bobo-kawaii edition.
// Soft cream paper, one chunky spoon, a tiny flame, a pastel water bowl,
// and a derpy little tin blob with a face. The camera follows the drop.
// Everything is flat fills + soft cocoa outlines + gentle easing.

import { LAYOUT, rng } from './sim.js';

const C = {
  ink: '#4a2f1e',            // soft cocoa outline
  paper: '#f6ead2',
  dot: '#eadbb8',
  cream: '#fff6e4',
  gold: '#f0b95c', goldDark: '#d99a3a',
  flame: '#ff9a3c', flameCore: '#ffd98f',
  water: '#8fd8d8', waterDeep: '#6fc4c6', waterFoam: '#d8f4f2',
  hot: '#ff8c42', hotCore: '#ffd98f', peach: '#ffb37c',
  silver: '#c9d0da', silverHi: '#eef2f7',
  blush: '#ff9eb5',
  cyan: '#37f0d4',
};

export class World {
  constructor(canvas, sim) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.sim = sim;
    this.t = 0;
    this.oracleGlow = 0;
    this.candleDim = 1;
    this.cam = { x: LAYOUT.spoon.x, y: LAYOUT.spoon.y + 30, zoom: 1.12 };
    // per-round sparkles from the seeded shape rng
    this.splashes = [];
    this.blink = 0;
    this.nextBlink = 2 + Math.random() * 3;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = this.w * dpr; this.canvas.height = this.h * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.baseScale = Math.min(this.w / LAYOUT.stage.w, this.h / LAYOUT.stage.h);
  }

  setOracleGlow(v) { this.oracleGlow = v; }
  setCandleDim(v) { this.candleDim = v; }
  onPlop(x, y) { this.splashes.push({ x, y, t: 0 }); }

  // stage -> screen (through the camera)
  P(x, y) {
    const s = this.baseScale * this.cam.zoom;
    return [
      (this.w / 2) + (x - this.cam.x) * s,
      (this.h / 2) + (y - this.cam.y) * s,
    ];
  }
  L(v) { return v * this.baseScale * this.cam.zoom; }

  update(dt) {
    this.t += dt;
    const sim = this.sim;
    // camera: smooth chase of the target with a soft ease
    const tgt = sim.cameraTarget();
    const k = Math.min(1, dt * 3.2);
    this.cam.x += (tgt.x - this.cam.x) * k;
    this.cam.y += (tgt.y - this.cam.y) * k;
    this.cam.zoom += (tgt.zoom - this.cam.zoom) * Math.min(1, dt * 2.6);
    // blink timer
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) { this.blink = 0.16; this.nextBlink = 2 + Math.random() * 3.4; }
    if (this.blink > 0) this.blink -= dt;
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < 0.9);

    const g = this.g;
    g.fillStyle = C.paper;
    g.fillRect(0, 0, this.w, this.h);
    this.paintDots();
    this.paintBowl();
    this.paintFlame();
    this.paintSpoon();
    this.paintTin();
    this.paintSplash();
    this.paintSparkles();
  }

  // subtle kawaii paper dots
  paintDots() {
    const g = this.g;
    g.fillStyle = C.dot;
    const step = this.L(46);
    const [ox, oy] = this.P(0, 0);
    g.globalAlpha = 0.5;
    for (let x = ox % step - step; x < this.w + step; x += step) {
      for (let y = oy % step - step; y < this.h + step; y += step) {
        g.beginPath(); g.arc(x + step * 0.5, y + step * 0.5, this.L(2.2), 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  paintBowl() {
    const g = this.g;
    const { x, y, rx, rz } = LAYOUT.basin;
    const [cx, cy] = this.P(x, y);
    const RX = this.L(rx), RZ = this.L(rz);
    // soft shadow
    g.fillStyle = C.dot;
    g.globalAlpha = 0.8;
    g.beginPath(); g.ellipse(cx, cy + this.L(16), RX * 0.96, RZ * 0.9, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
    // bowl body (half-round, kawaii teacup)
    g.fillStyle = C.cream;
    g.strokeStyle = C.ink; g.lineWidth = this.L(6); g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(cx - RX, cy);
    g.bezierCurveTo(cx - RX, cy + RZ * 1.25, cx + RX, cy + RZ * 1.25, cx + RX, cy);
    g.closePath();
    g.fill(); g.stroke();
    // water
    g.fillStyle = C.water;
    g.beginPath(); g.ellipse(cx, cy, RX * 0.94, RZ * 0.5, 0, 0, 7); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = this.L(5);
    g.stroke();
    // foam arcs
    g.strokeStyle = C.waterFoam; g.lineWidth = this.L(5); g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wob = Math.sin(this.t * 1.2 + i * 2.2) * this.L(4);
      g.beginPath();
      g.arc(cx - this.L(30) + i * this.L(30), cy + wob, this.L(14), 0.3, 2.5);
      g.stroke();
    }
    // little feet
    g.fillStyle = C.cream; g.strokeStyle = C.ink; g.lineWidth = this.L(5);
    for (const dx of [-RX * 0.5, RX * 0.5]) {
      g.beginPath();
      g.ellipse(cx + dx, cy + RZ * 1.22, this.L(16), this.L(9), 0, 0, 7);
      g.fill(); g.stroke();
    }
  }

  paintFlame() {
    const g = this.g;
    const { x, y } = LAYOUT.flame;
    const [fx, fy] = this.P(x, y);
    // only while there is tin on the spoon
    if (this.sim.phase === 'idle' || this.sim.phase === 'melting' || this.sim.phase === 'flip') {
      const grow = this.sim.phase === 'melting' ? 0.7 + this.sim.temp * 0.5 : 0.7;
      const flick = 1 + 0.07 * Math.sin(this.t * 9.1) + 0.05 * Math.sin(this.t * 21.7);
      const fw = this.L(26) * grow * flick, fh = this.L(52) * grow * flick;
      g.fillStyle = C.flame;
      g.strokeStyle = C.ink; g.lineWidth = this.L(4.5);
      g.beginPath();
      g.moveTo(fx, fy - fh);
      g.bezierCurveTo(fx + fw, fy - fh * 0.2, fx + fw * 0.5, fy + fh * 0.16, fx, fy + fh * 0.2);
      g.bezierCurveTo(fx - fw * 0.5, fy + fh * 0.16, fx - fw, fy - fh * 0.2, fx, fy - fh);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = C.flameCore;
      g.beginPath();
      g.moveTo(fx, fy - fh * 0.28);
      g.bezierCurveTo(fx + fw * 0.36, fy, fx + fw * 0.18, fy + fh * 0.1, fx, fy + fh * 0.12);
      g.bezierCurveTo(fx - fw * 0.18, fy + fh * 0.1, fx - fw * 0.36, fy, fx, fy - fh * 0.28);
      g.closePath(); g.fill();
    }
  }

  paintSpoon() {
    const g = this.g;
    const { x, y, rx, rz, pivotY } = LAYOUT.spoon;
    const tilt = this.sim.spoonTilt * 0.95; // radians
    // spoon rotates around a pivot above the bowl
    const [px, py] = this.P(x, y - (y - pivotY));
    const [bx, by] = this.P(x, y);
    g.save();
    g.translate(px, py);
    g.rotate(tilt);
    // draw in pivot-local space: bowl center is (bx-px, by-py)
    const LX = bx - px, LY = by - py;
    // handle (up-right from bowl)
    g.strokeStyle = C.gold; g.lineCap = 'round';
    g.lineWidth = this.L(22);
    g.beginPath(); g.moveTo(LX, LY); g.lineTo(LX + this.L(120), LY - this.L(30)); g.stroke();
    g.strokeStyle = C.ink; g.lineWidth = this.L(4.5);
    g.beginPath(); g.moveTo(LX, LY); g.lineTo(LX + this.L(120), LY - this.L(30)); g.stroke();
    // bowl: chunky ellipse
    g.fillStyle = C.gold;
    g.strokeStyle = C.ink; g.lineWidth = this.L(6);
    g.beginPath(); g.ellipse(LX, LY, this.L(rx), this.L(rz), 0, 0, 7);
    g.fill(); g.stroke();
    // inner sheen ring
    g.strokeStyle = C.cream; g.lineWidth = this.L(5);
    g.beginPath(); g.ellipse(LX, LY - this.L(4), this.L(rx * 0.8), this.L(rz * 0.72), 0, 0, 7);
    g.stroke();
    g.restore();
  }

  // the blob: on the spoon (gooey melt), falling (drop), or settled (wobbly shape)
  paintTin() {
    const g = this.g;
    const sim = this.sim;
    const wob = sim.wobble;
    const time = sim.t;
    const soft = Math.sin(time * 6) * 0.06 + Math.sin(time * 9.1) * 0.04; // goo

    const blobPath = (cx, cy, R, squishY = 1, shape = null) => {
      g.beginPath();
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        let r = R;
        if (shape) r *= shape(th);
        else r *= 1 + wob * soft * Math.sin(3 * th + time * 2) + wob * 0.05 * Math.sin(5 * th);
        const x = cx + r * Math.cos(th);
        const y = cy + r * Math.sin(th) * squishY;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    };

    const fillFor = () => (sim.temp > 0.6 ? C.hot : (sim.temp > 0.3 ? C.peach : C.silver));
    const hiFor = () => (sim.temp > 0.3 ? C.hotCore : C.silverHi);

    if (sim.phase === 'idle' || sim.phase === 'melting' || sim.phase === 'flip') {
      // sitting in the spoon bowl, follows the tilt
      const { x, y, pivotY } = LAYOUT.spoon;
      const tilt = sim.spoonTilt * 0.95;
      const [px, py] = this.P(x, y - (y - pivotY));
      const [bx, by] = this.P(x, y);
      g.save();
      g.translate(px, py); g.rotate(tilt);
      const LX = bx - px, LY = by - py;
      const R = this.L(34 + wob * 6);
      g.fillStyle = C.ink;
      blobPath(LX, LY - this.L(2), R + this.L(6), 0.94, sim.phase === 'flip' ? sim.shape : null);
      g.fill();
      g.fillStyle = fillFor();
      blobPath(LX, LY - this.L(2), R, 0.94, sim.phase === 'flip' ? sim.shape : null);
      g.fill();
      g.fillStyle = hiFor();
      g.beginPath(); g.arc(LX - this.L(10), LY - this.L(14), this.L(9), 0, 7); g.fill();
      this.paintFace(LX, LY - this.L(4), R);
      g.restore();
    } else if (sim.phase === 'fall' && sim.drop) {
      // the hero drop, teardrop with a face
      const [dx, dy] = this.P(sim.drop.x, sim.drop.y);
      const R = this.L(30);
      const stretch = 1 + Math.min(0.5, sim.drop.vy / 1400);
      g.fillStyle = C.ink;
      g.beginPath();
      g.ellipse(dx, dy, R + this.L(5), R * stretch + this.L(5), 0, 0, 7);
      g.fill();
      g.fillStyle = C.hot;
      g.beginPath();
      g.ellipse(dx, dy, R, R * stretch, 0, 0, 7);
      g.fill();
      // tail
      g.beginPath();
      g.moveTo(dx, dy - R * stretch - this.L(12));
      g.lineTo(dx - this.L(8), dy - R * stretch + this.L(6));
      g.lineTo(dx + this.L(8), dy - R * stretch + this.L(6));
      g.closePath();
      g.fill();
      g.fillStyle = C.hotCore;
      g.beginPath(); g.arc(dx - this.L(8), dy - this.L(8), this.L(8), 0, 7); g.fill();
      this.paintFace(dx, dy, R);
    } else if (sim.phase === 'form' || sim.phase === 'freeze' || sim.phase === 'done') {
      const b = sim.blob;
      const [cx, cy] = this.P(b.x, b.y);
      const R = this.L(b.r * b.grow);
      const settle = sim.phase === 'form' ? Math.sin(sim.phaseT * 18) * Math.exp(-sim.phaseT * 5) * 0.25 : 0; // plop boing
      g.fillStyle = C.ink;
      blobPath(cx, cy + this.L(settle * 20), R + this.L(6), 0.9, sim.shape);
      g.fill();
      g.fillStyle = fillFor();
      blobPath(cx, cy + this.L(settle * 20), R, 0.9, sim.shape);
      g.fill();
      g.fillStyle = hiFor();
      g.beginPath(); g.arc(cx - R * 0.3, cy - R * 0.34 + this.L(settle * 20), R * 0.24, 0, 7); g.fill();
      this.paintFace(cx, cy - this.L(4) + this.L(settle * 20), R * 0.62);
      // kawaii waterline: foam arc in front of the blob where it meets the water
      g.strokeStyle = C.waterFoam; g.lineWidth = this.L(6); g.globalAlpha = 0.95;
      g.beginPath(); g.ellipse(cx, cy + R * 0.42 + this.L(settle * 20), R * 0.92, R * 0.22, 0, 0.12, Math.PI - 0.12); g.stroke();
      g.globalAlpha = 1;
    }
  }

  // the little derpy face — k = blob radius / 30 stage units
  paintFace(cx, cy, R) {
    const g = this.g;
    const f = this.sim.face();
    const k = R / this.L(30);
    const E = (v) => v * k;                       // eye-distance unit
    const ex = this.L(11) * k;
    const lw = Math.max(2, this.L(3.2) * k);
    g.strokeStyle = C.ink; g.fillStyle = C.ink; g.lineWidth = lw; g.lineCap = 'round';
    const eyeLine = (dx) => {                      // happy ^ ^
      g.beginPath();
      g.arc(cx + dx * k, cy + this.L(1) * k, this.L(4.4) * k, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    };
    const eyeDot = (dx) => { g.beginPath(); g.arc(cx + dx * k, cy, this.L(3.4) * k, 0, 7); g.fill(); };
    const eyeSq = (dx) => {                        // squint > <
      const r = this.L(4) * k;
      g.beginPath();
      g.moveTo(cx + dx * k - r, cy - r * 0.55); g.lineTo(cx + dx * k + r, cy); g.lineTo(cx + dx * k - r, cy + r * 0.55);
      g.stroke();
    };
    const eyeX = (dx) => {                         // dizzy x_x
      const r = this.L(3.6) * k;
      g.beginPath();
      g.moveTo(cx + dx * k - r, cy - r); g.lineTo(cx + dx * k + r, cy + r);
      g.moveTo(cx + dx * k + r, cy - r); g.lineTo(cx + dx * k - r, cy + r);
      g.stroke();
    };
    const mouthY = cy + this.L(8.5) * k;
    const mR = this.L(4.2) * k;
    const mouth = () => {
      if (f === 'wow') { g.beginPath(); g.arc(cx, mouthY, this.L(3.2) * k, 0, 7); g.fill(); }
      else if (f === 'happy') {                    // little :3
        g.beginPath();
        g.moveTo(cx - mR, mouthY - this.L(1) * k);
        g.quadraticCurveTo(cx - mR * 0.4, mouthY + this.L(3) * k, cx, mouthY - this.L(1) * k);
        g.quadraticCurveTo(cx + mR * 0.4, mouthY + this.L(3) * k, cx + mR, mouthY - this.L(1) * k);
        g.stroke();
      } else if (f === 'dizzy') {                  // wavy
        g.beginPath();
        g.moveTo(cx - mR, mouthY);
        g.quadraticCurveTo(cx - mR * 0.3, mouthY - this.L(2.6) * k, cx, mouthY);
        g.quadraticCurveTo(cx + mR * 0.3, mouthY + this.L(2.6) * k, cx + mR, mouthY);
        g.stroke();
      } else {                                     // calm smile
        g.beginPath();
        g.arc(cx, mouthY - mR * 0.3, mR, 0.35, Math.PI - 0.35);
        g.stroke();
      }
    };
    const blush = (dx) => {
      g.fillStyle = C.blush; g.globalAlpha = 0.75;
      g.beginPath(); g.ellipse(cx + dx * k, cy + this.L(6.5) * k, this.L(5.4) * k, this.L(3.2) * k, 0, 0, 7); g.fill();
      g.globalAlpha = 1; g.fillStyle = C.ink;
    };

    if (this.blink > 0) {
      for (const dx of [-ex, ex]) {
        g.beginPath(); g.moveTo(cx + dx - this.L(3.4) * k, cy); g.lineTo(cx + dx + this.L(3.4) * k, cy); g.stroke();
      }
    } else if (f === 'happy') { eyeLine(-this.L(11)); eyeLine(this.L(11)); }
    else if (f === 'squint') { eyeSq(-this.L(11)); eyeSq(this.L(11)); }
    else if (f === 'dizzy') { eyeX(-this.L(11)); eyeX(this.L(11)); }
    else { eyeDot(-this.L(11)); eyeDot(this.L(11)); }
    mouth();
    blush(-this.L(19));
    blush(this.L(19));
  }

  paintSplash() {
    const g = this.g;
    for (const s of this.splashes) {
      const [cx, cy] = this.P(s.x, s.y);
      const k = s.t / 0.9;
      g.strokeStyle = C.waterFoam;
      g.lineWidth = this.L(6) * (1 - k);
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const r0 = this.L(26) + k * this.L(30);
        const r1 = r0 + this.L(16) * (1 - k);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
        g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.7);
        g.stroke();
      }
    }
  }

  paintSparkles() {
    const g = this.g;
    const sim = this.sim;
    const r = rng(sim.seed + 7);
    const spots = [];
    if (sim.phase === 'idle' || sim.phase === 'melting') {
      spots.push([LAYOUT.flame.x - 40, LAYOUT.flame.y - 60], [LAYOUT.flame.x + 46, LAYOUT.flame.y - 40], [LAYOUT.spoon.x - 60, LAYOUT.spoon.y - 40]);
    }
    if (sim.phase === 'freeze' || sim.phase === 'done') {
      spots.push([sim.blob.x - 80, sim.blob.y - 50], [sim.blob.x + 80, sim.blob.y - 66], [sim.blob.x + 10, sim.blob.y - 90]);
    }
    for (let i = 0; i < spots.length; i++) {
      const [sx, sy] = this.P(spots[i][0], spots[i][1]);
      const tw = 0.55 + 0.45 * Math.sin(this.t * 2.6 + i * 2.1);
      const R = this.L(7) * tw;
      g.strokeStyle = sim.phase === 'freeze' || sim.phase === 'done' ? C.silverHi : C.flameCore;
      g.lineWidth = this.L(3.4); g.lineCap = 'round';
      g.globalAlpha = 0.9;
      g.beginPath();
      g.moveTo(sx - R, sy); g.lineTo(sx + R, sy);
      g.moveTo(sx, sy - R); g.lineTo(sx, sy + R);
      g.moveTo(sx - R * 0.5, sy - R * 0.5); g.lineTo(sx + R * 0.5, sy + R * 0.5);
      g.moveTo(sx - R * 0.5, sy + R * 0.5); g.lineTo(sx + R * 0.5, sy - R * 0.5);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  // DOM scan box -> CSS rect
  projectBlobBounds() {
    const b = this.sim.blobBounds();
    if (!b) return { x: -9999, y: -9999, w: 0, h: 0 };
    const [x0, y0] = this.P(b.x0, b.y0);
    const [x1, y1] = this.P(b.x1, b.y1);
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
  }
}
