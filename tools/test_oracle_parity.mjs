#!/usr/bin/env node
// Parity: the pure-JS forward pass vs the Python (torch, float64) fixture.
// Tolerance 1e-4 per spec ORACLE-MODEL.
import { forward } from '../src/js/oracle.js';
import { readFileSync } from 'node:fs';

const fx = JSON.parse(readFileSync(new URL('../tools/parity_fixture.json', import.meta.url)));
let fails = 0;
for (const c of fx.cases) {
  const logits = forward(c.input);
  const maxDiff = Math.max(...c.logits.map((v, i) => Math.abs(v - logits[i])));
  const ok = maxDiff < 1e-4;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${c.name}: max diff ${maxDiff.toExponential(2)}`);
  if (!ok) fails++;
}
console.log(fails ? `PARITY FAILED (${fails})` : 'PARITY OK');
process.exit(fails ? 1 : 0);
