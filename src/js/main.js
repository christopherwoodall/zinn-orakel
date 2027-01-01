// ZINN-ORAKEL 2000 — entry point.
// One canvas. One world. The states live in ./states.js (bead: GAME-LOOP).

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let t0 = performance.now();
let frames = 0, fpsT = t0, fps = 0;

// placeholder title beat until the ART-SCENE bead replaces it
function draw(now) {
  const t = (now - t0) / 1000;
  frames++;
  if (now - fpsT > 500) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }

  // walnut base
  ctx.fillStyle = '#171008';
  ctx.fillRect(0, 0, W, H);

  // candle glow, flickering (the one light in the room)
  const flicker = 1 + 0.04 * Math.sin(t * 9.3) + 0.03 * Math.sin(t * 23.7);
  const g = ctx.createRadialGradient(W * 0.22, H * 0.35, 8, W * 0.22, H * 0.35, W * 0.55 * flicker);
  g.addColorStop(0, 'rgba(255,150,50,0.55)');
  g.addColorStop(0.4, 'rgba(180,90,20,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#e8d9b0';
  ctx.font = 'italic 16px serif';
  ctx.fillText('ZINN·ORAKEL 2000 — Das Ritual erwacht…', 20, H - 20);
  ctx.fillStyle = '#8a7f6d';
  ctx.fillText(fps + ' fps', W - 60, H - 20);
}

function loop(now) {
  draw(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
