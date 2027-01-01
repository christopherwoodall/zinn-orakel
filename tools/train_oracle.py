#!/usr/bin/env python3
"""ZINN-ORAKEL 2000 — oracle trainer.

Trains a tiny CNN on 12 Quick, Draw! classes and exports:
  - src/assets/oracle-weights.json  (quantized weights, pure-JS runtime reads this)
  - tools/parity_fixture.json       (inputs + expected logits for the JS runtime test)
  - tools/train_report.json         (metrics vs baseline, for the bead commit)

Architecture (mirrors src/js/oracle.js EXACTLY):
  1x28x28 -> Conv(1->8,3x3,pad1)+ReLU+MaxPool2 -> 8x14x14
           -> Conv(8->16,3x3,pad1)+ReLU+MaxPool2 -> 16x7x7
           -> flatten (C-major: [c][y][x]) -> 784
           -> Linear(784->48)+ReLU -> Linear(48->12) -> softmax
"""
import json, os, sys, time, glob
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, 'data', 'quickdraw')
OUT_WEIGHTS = os.path.join(ROOT, 'src', 'assets', 'oracle-weights.json')
OUT_FIXTURE = os.path.join(HERE, 'parity_fixture.json')
OUT_REPORT = os.path.join(HERE, 'train_report.json')

CLASSES = ['cat', 'clock', 'crown', 'fish', 'key', 'moon',
           'mushroom', 'pig', 'sailboat', 'star', 'swan', 'tree']
N_TRAIN, N_VAL = 8000, 1200          # per class
EPOCHS, BATCH, LR = 6, 256, 1e-3
SEED = 42

def wait_for_data(max_wait=600):
    t0 = time.time()
    while time.time() - t0 < max_wait:
        if all(os.path.exists(os.path.join(DATA, f'{c}.npy')) for c in CLASSES):
            return
        missing = [c for c in CLASSES if not os.path.exists(os.path.join(DATA, f'{c}.npy'))]
        print(f'[wait] missing: {missing}', flush=True)
        time.sleep(15)
    sys.exit(f'FATAL: data files never appeared: {[c for c in CLASSES if not os.path.exists(os.path.join(DATA, c + ".npy"))]}')

def load_split():
    xs_tr, ys_tr, xs_va, ys_va = [], [], [], []
    for yi, c in enumerate(CLASSES):
        arr = np.load(os.path.join(DATA, f'{c}.npy'), mmap_mode='r')
        n = min(len(arr), N_TRAIN + N_VAL)
        a = np.asarray(arr[:n], dtype=np.uint8)
        xs_tr.append(a[:N_TRAIN]); ys_tr.append(np.full(N_TRAIN, yi, np.int64))
        xs_va.append(a[N_TRAIN:n]); ys_va.append(np.full(n - N_TRAIN, yi, np.int64))
    Xtr = torch.from_numpy(np.concatenate(xs_tr)).float().div_(255.).unsqueeze(1)
    ytr = torch.from_numpy(np.concatenate(ys_tr))
    Xva = torch.from_numpy(np.concatenate(xs_va)).float().div_(255.).unsqueeze(1)
    yva = torch.from_numpy(np.concatenate(ys_va))
    return Xtr, ytr, Xva, yva

class TinyOracle(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 8, 3, padding=1)
        self.conv2 = nn.Conv2d(8, 16, 3, padding=1)
        self.fc1 = nn.Linear(16 * 7 * 7, 48)
        self.fc2 = nn.Linear(48, 12)
    def forward(self, x):
        x = F.max_pool2d(F.relu(self.conv1(x)), 2)
        x = F.max_pool2d(F.relu(self.conv2(x)), 2)
        x = x.flatten(1)
        x = F.relu(self.fc1(x))
        return self.fc2(x)

def augment(x):  # random rotation +-20deg, scale .75-1.15, translate +-2px
    b = x.shape[0]
    dev = x.device
    ang = (torch.rand(b, device=dev) * 40 - 20) * 3.14159 / 180
    sc = 0.75 + torch.rand(b, device=dev) * 0.4
    tx, ty = (torch.rand(b, device=dev) * 4 - 2) / 14, (torch.rand(b, device=dev) * 4 - 2) / 14
    cos, sin = torch.cos(ang) / sc, torch.sin(ang) / sc
    theta = torch.zeros(b, 2, 3, device=dev)
    theta[:, 0, 0] = cos; theta[:, 0, 1] = -sin; theta[:, 0, 2] = tx
    theta[:, 1, 0] = sin; theta[:, 1, 1] = cos;  theta[:, 1, 2] = ty
    return F.grid_sample(x, F.affine_grid(theta, x.shape, align_corners=False), align_corners=False)

def main():
    wait_for_data()
    torch.manual_seed(SEED); np.random.seed(SEED)
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    Xtr, ytr, Xva, yva = load_split()
    print(f'[data] train {tuple(Xtr.shape)} val {tuple(Xva.shape)} device {dev}', flush=True)

    model = TinyOracle().to(dev)
    opt = torch.optim.Adam(model.parameters(), lr=LR)
    Xtr_d, ytr_d = Xtr.to(dev), ytr.to(dev)
    Xva_d, yva_d = Xva.to(dev), yva.to(dev)
    n = len(Xtr_d)
    for ep in range(EPOCHS):
        model.train(); perm = torch.randperm(n, device=dev); tot = 0
        for i in range(0, n, BATCH):
            idx = perm[i:i + BATCH]
            xb, yb = augment(Xtr_d[idx]), ytr_d[idx]
            logits = model(xb)
            loss = F.cross_entropy(logits, yb)
            opt.zero_grad(); loss.backward(); opt.step()
            tot += loss.item() * len(idx)
        model.eval()
        with torch.no_grad():
            pred = model(Xva_d).argmax(1)
            acc = (pred == yva_d).float().mean().item()
        print(f'[epoch {ep+1}] loss {tot/n:.4f} val_acc {acc*100:.1f}%', flush=True)

    model.eval()
    with torch.no_grad():
        logits_va = model(Xva_d)
        pred = logits_va.argmax(1)
        acc = (pred == yva_d).float().mean().item()
        per = [(float((pred[yva_d == k] == k).float().mean()) * 100) if (yva_d == k).any() else 0.0 for k in range(12)]
        # softmax probs on val for top-k spread reporting
        probs = F.softmax(logits_va, dim=1)

    baseline = 100.0 / 12
    print(f'[final] val_acc {acc*100:.2f}% | baseline(majority) {baseline:.2f}% | delta {acc*100 - baseline:+.2f}pp', flush=True)

    # ---- stub guard ----
    if acc <= 0.15:
        print('FATAL: STUB-LEVEL ACCURACY — model failed to learn; refusing to export.', flush=True)
        sys.exit(2)

    # ---- quantize weights to 4 decimals, rebuild, compute fixture with SAME quantized weights ----
    q = lambda t: [[[[round(float(v), 4) for v in row] for row in km] for km in t] if t.dim() == 4 else
                   ([[round(float(v), 4) for v in row] for row in t] if t.dim() == 2 else
                    [round(float(v), 4) for v in t.flatten()])]
    weights = {
        'classes': CLASSES,
        'conv1_w': q(model.conv1.weight.detach().cpu()), 'conv1_b': q(model.conv1.bias.detach().cpu()),
        'conv2_w': q(model.conv2.weight.detach().cpu()), 'conv2_b': q(model.conv2.bias.detach().cpu()),
        'fc1_w': q(model.fc1.weight.detach().cpu()),     'fc1_b': q(model.fc1.bias.detach().cpu()),
        'fc2_w': q(model.fc2.weight.detach().cpu()),     'fc2_b': q(model.fc2.bias.detach().cpu()),
    }
    os.makedirs(os.path.dirname(OUT_WEIGHTS), exist_ok=True)
    with open(OUT_WEIGHTS, 'w') as f:
        json.dump(weights, f, separators=(',', ':'))
    print(f'[export] {OUT_WEIGHTS} ({os.path.getsize(OUT_WEIGHTS)/1024:.0f} KB)', flush=True)

    # rebuild quantized model for fixture
    def rq(name):
        t = torch.tensor(weights[name])
        return t if not name.endswith('_w') or 'conv' in name else t
    def qforward(x):  # float64 -> parity against the JS runtime (also float64)
        w = {k: torch.tensor(weights[k], dtype=torch.float64) for k in weights if k != 'classes'}
        x = x.double()
        x = F.max_pool2d(F.relu(F.conv2d(x, w['conv1_w'], w['conv1_b'], padding=1)), 2)
        x = F.max_pool2d(F.relu(F.conv2d(x, w['conv2_w'], w['conv2_b'], padding=1)), 2)
        x = x.flatten(1)
        x = F.relu(x @ w['fc1_w'].T + w['fc1_b'])
        return x @ w['fc2_w'].T + w['fc2_b']

    fixture_cases = []
    with torch.no_grad():
        # 3 fixed val samples + 1 synthetic blob (realistic runtime input)
        for k, c in enumerate(CLASSES[:3]):
            i = int(yva.tolist().index(k))
            xi = Xva[i:i+1]
            fixture_cases.append({'name': f'val_{c}', 'input': [round(float(v), 4) for v in xi.flatten().tolist()],
                                  'logits': [round(float(v), 4) for v in qforward(xi).flatten().tolist()]})
        yy, xx = np.mgrid[0:28, 0:28]
        blob = (((yy - 14) ** 2 / 81 + (xx - 15) ** 2 / 64) < 1).astype(np.float32)
        blob += 0.5 * (((yy - 11) ** 2 / 16 + (xx - 19) ** 2 / 12) < 1)
        xb = torch.from_numpy(blob).clamp(0, 1).unsqueeze(0).unsqueeze(0)
        fixture_cases.append({'name': 'synth_blob', 'input': [round(float(v), 4) for v in xb.flatten().tolist()],
                              'logits': [round(float(v), 4) for v in qforward(xb).flatten().tolist()]})
    with open(OUT_FIXTURE, 'w') as f:
        json.dump({'cases': fixture_cases}, f)
    print(f'[export] {OUT_FIXTURE} ({len(fixture_cases)} cases)', flush=True)

    # top-1 prob stats on synthetic blobs (runtime reality check)
    blob_acc = []
    with torch.no_grad():
        for s in range(200):
            cy, cx = 14 + np.random.randint(-3, 4), 14 + np.random.randint(-3, 4)
            ry, rx = 7 + np.random.rand() * 5, 6 + np.random.rand() * 5
            b = (((yy - cy) ** 2 / ry ** 2 + (xx - cx) ** 2 / rx ** 2) < 1).astype(np.float32)
            p = F.softmax(qforward(torch.from_numpy(b).unsqueeze(0).unsqueeze(0)), 1)
            top = p.max().item()
            pred_i = p.argmax().item()
            ent = -(p * p.clamp_min(1e-9).log()).sum().item()
            blob_acc.append((top, CLASSES[pred_i], ent))
    tops = [b[0] for b in blob_acc]
    ents = [b[2] for b in blob_acc]
    pred_counts = {}
    for _, c, _ in blob_acc:
        pred_counts[c] = pred_counts.get(c, 0) + 1
    print(f'[blob-reality] top1 prob mean {np.mean(tops)*100:.1f}% (min {np.min(tops)*100:.1f} max {np.max(tops)*100:.1f}) | entropy mean {np.mean(ents):.2f}', flush=True)
    print(f'[blob-reality] prediction spread over 200 synthetic blobs: {pred_counts}', flush=True)

    report = {
        'val_acc_percent': round(acc * 100, 2), 'baseline_percent': round(baseline, 2),
        'per_class_percent': [round(p, 2) for p in per],
        'epochs': EPOCHS, 'n_train': int(Xtr.shape[0]), 'n_val': int(Xva.shape[0]),
        'device': dev, 'weights_kb': round(os.path.getsize(OUT_WEIGHTS) / 1024, 1),
        'blob_top1_mean': round(float(np.mean(tops)) * 100, 1),
        'blob_entropy_mean': round(float(np.mean(ents)), 3),
        'blob_pred_spread': pred_counts,
    }
    with open(OUT_REPORT, 'w') as f:
        json.dump(report, f, indent=2)
    print('[done] OK', flush=True)

if __name__ == '__main__':
    main()
