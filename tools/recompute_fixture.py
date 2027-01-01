#!/usr/bin/env python3
"""Recompute the JS parity fixture from the exported weights.

Key detail: the reference logits must be computed from the SAME rounded
inputs the JS runtime will read (4-decimal JSON), in float64, and saved
with 6 decimals — so the 1e-4 parity tolerance is meaningful.
"""
import json, os, sys
import numpy as np
import torch
import torch.nn.functional as F

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
os.chdir(ROOT)

from train_oracle import CLASSES, load_split  # noqa: E402

weights = json.load(open('src/assets/oracle-weights.json'))

def qforward(x):
    w = {k: torch.tensor(weights[k], dtype=torch.float64) for k in weights if k != 'classes'}
    x = x.double()
    x = F.max_pool2d(F.relu(F.conv2d(x, w['conv1_w'], w['conv1_b'], padding=1)), 2)
    x = F.max_pool2d(F.relu(F.conv2d(x, w['conv2_w'], w['conv2_b'], padding=1)), 2)
    x = x.flatten(1)
    x = F.relu(x @ w['fc1_w'].T + w['fc1_b'])
    return x @ w['fc2_w'].T + w['fc2_b']

Xtr, ytr, Xva, yva = load_split()

def case(name, xi):
    inp = [round(float(v), 4) for v in xi.flatten().tolist()]
    xi_r = torch.tensor(inp, dtype=torch.float64).reshape(1, 1, 28, 28)
    with torch.no_grad():
        logits = [round(float(v), 6) for v in qforward(xi_r).flatten().tolist()]
    return {'name': name, 'input': inp, 'logits': logits}

cases = []
with torch.no_grad():
    for k, c in enumerate(CLASSES[:3]):
        i = int(yva.tolist().index(k))
        cases.append(case(f'val_{c}', Xva[i:i + 1]))
    yy, xx = np.mgrid[0:28, 0:28]
    blob = (((yy - 14) ** 2 / 81 + (xx - 15) ** 2 / 64) < 1).astype(np.float64)
    blob += 0.5 * (((yy - 11) ** 2 / 16 + (xx - 19) ** 2 / 12) < 1)
    xb = torch.from_numpy(blob).clamp(0, 1).unsqueeze(0).unsqueeze(0)
    cases.append(case('synth_blob', xb))

out = os.path.join(HERE, 'parity_fixture.json')
json.dump({'cases': cases}, open(out, 'w'))
print(f'{len(cases)} cases -> {out}')
