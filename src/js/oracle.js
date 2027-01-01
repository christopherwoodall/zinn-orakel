// ZINN-ORAKEL 2000 — the oracle runtime.
// Pure-JS forward pass of the tiny CNN exported by tools/train_oracle.py.
// No tfjs, no network, no DOM. Runs in the browser, in the APK, in Node
// (for the parity test tools/test_oracle_parity.mjs).
//
// Architecture (MUST mirror train_oracle.py exactly):
//   1x28x28 -> Conv2d(1,8,3,pad1)+ReLU+MaxPool2 -> 8x14x14
//            -> Conv2d(8,16,3,pad1)+ReLU+MaxPool2 -> 16x7x7
//            -> flatten C-major [c][y][x] -> 784
//            -> Linear(784,48)+ReLU -> Linear(48,12) -> softmax
// Weights arrive quantized to 4 decimals; all math in Float64.

import weights from '../assets/oracle-weights.json' with { type: 'json' };

const CLASSES = weights.classes;

// ---- conv2d: input HxWxC-in (planar), weights [Cout][Cin][3][3] ----
function conv3x3(inp, H, W, C, w, b, outC) {
  const out = new Float64Array(outC * H * W);
  const pH = H + 2, pW = W + 2;
  const pad = new Float64Array(C * pH * pW);
  for (let c = 0; c < C; c++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        pad[c * pH * pW + (y + 1) * pW + (x + 1)] = inp[c * H * W + y * W + x];
  for (let oc = 0; oc < outC; oc++) {
    const wk = w[oc];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let s = b[oc];
        for (let ic = 0; ic < C; ic++) {
          const wkic = wk[ic];
          const rowBase = ic * pH * pW + y * pW + x;
          s += wkic[0][0] * pad[rowBase] + wkic[0][1] * pad[rowBase + 1] + wkic[0][2] * pad[rowBase + 2]
             + wkic[1][0] * pad[rowBase + pW] + wkic[1][1] * pad[rowBase + pW + 1] + wkic[1][2] * pad[rowBase + pW + 2]
             + wkic[2][0] * pad[rowBase + 2 * pW] + wkic[2][1] * pad[rowBase + 2 * pW + 1] + wkic[2][2] * pad[rowBase + 2 * pW + 2];
        }
        out[oc * H * W + y * W + x] = s > 0 ? s : 0; // ReLU fused
      }
    }
  }
  return out;
}

function maxpool2(inp, H, W, C) {
  const oH = H >> 1, oW = W >> 1;
  const out = new Float64Array(C * oH * oW);
  for (let c = 0; c < C; c++)
    for (let y = 0; y < oH; y++)
      for (let x = 0; x < oW; x++) {
        const a = c * H * W + (2 * y) * W + 2 * x,
              b2 = a + 1, c2 = a + W, d = a + W + 1;
        out[c * oH * oW + y * oW + x] = Math.max(inp[a], inp[b2], inp[c2], inp[d]);
      }
  return { data: out, H: oH, W: oW };
}

// ---- public API ----
export function forward(input784) {
  const x = Float64Array.from(input784);
  const c1 = maxpool2(conv3x3(x, 28, 28, 1, weights.conv1_w, weights.conv1_b, 8), 28, 28, 8);   // 8x14x14
  const c2 = maxpool2(conv3x3(c1.data, 14, 14, 8, weights.conv2_w, weights.conv2_b, 16), 14, 14, 16); // 16x7x7
  const flat = c2.data; // already C-major [c][y][x] -> matches torch flatten(1)
  const h = new Float64Array(48);
  for (let o = 0; o < 48; o++) {
    let s = weights.fc1_b[o];
    const wrow = weights.fc1_w[o];
    for (let i = 0; i < 784; i++) s += wrow[i] * flat[i];
    h[o] = s > 0 ? s : 0;
  }
  const logits = new Array(12);
  for (let o = 0; o < 12; o++) {
    let s = weights.fc2_b[o];
    const wrow = weights.fc2_w[o];
    for (let i = 0; i < 48; i++) s += wrow[i] * h[i];
    logits[o] = s;
  }
  return logits;
}

export function softmax(logits, temperature = 1) {
  const t = Math.max(temperature, 0.01);
  const scaled = logits.map((v) => v / t);
  const m = Math.max(...scaled);
  const ex = scaled.map((v) => Math.exp(v - m));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / sum);
}

export function topk(probs, k = 5) {
  return CLASSES.map((c, i) => ({ cls: c, p: probs[i] }))
    .sort((a, b) => b.p - a.p)
    .slice(0, k);
}

// predict(input784) -> {probs, topk, logits}
export function predict(input784, temperature = 1) {
  const logits = forward(input784);
  const probs = softmax(logits, temperature);
  return { logits, probs, topk: topk(probs, 5) };
}

export const ORACLE_META = {
  classes: CLASSES,
  paramCount:
    weights.conv1_w.length * 9 + weights.conv1_b.length +
    weights.conv2_w.length * 9 + weights.conv2_b.length +
    weights.fc1_w.length * 784 + weights.fc1_b.length +
    weights.fc2_w.length * 48 + weights.fc2_b.length,
};

export default predict;
