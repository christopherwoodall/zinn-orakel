// ZINN-ORAKEL 2000 — der Ablauf, on rails.
// title -> tray -> ritual(auto) -> oracle -> fortune -> (again|next)

import { audio } from './audio.js';
import { predict, ORACLE_META } from './oracle.js';
import { BY_CLS } from './fortunes.js';

const NARRATION = {
  'melt-begin': 'The candle goes to work — halte durch…',
  'melted': 'Molten! Das Zinn wird flüssig…',
  'pour-begin': 'The spoon tips on its own — watch the water!',
  'cool-begin': 'The tin takes its shape. The oracle stirs…',
};

export class Game {
  constructor(sim, world, ui) {
    this.sim = sim;
    this.world = world;
    this.ui = ui;
    this.state = 'title';
    this.guest = 'Gast';
    this.figure = 'kugel';
    this._splashCount = 0;
    this._pingCount = 0;
    this._scanActive = false;

    sim.onEvent = (type, data) => this._simEvent(type, data);
    this._wireUI();
  }

  _wireUI() {
    const ui = this.ui;
    ui.on('start', () => { this._plate(); this.setState('tray'); });
    ui.on('ledger', () => { this._plate(); ui.openBook('ledger'); });
    ui.on('tradition', () => { this._plate(); ui.openBook('tradition'); });
    ui.on('deutungsbuch', () => { this._plate(); ui.openBook('deutungsbuch'); });
    ui.on('close-book', () => { this._plate(); ui.show(this.state === 'title' ? 'scr-title' : this._screenFor(this.state)); });
    ui.on('reset-ledger', () => { this._plate(); ui.writeLedger([]); ui.openBook('ledger'); });
    ui.on('again', () => { this._plate(); this._startRitual(); });
    ui.on('next', () => { this._plate(); this.setState('tray'); });
    ui.on('mute', (m) => audio.setMuted(m));
  }

  _screenFor(s) {
    return { title: 'scr-title', tray: 'scr-tray', ritual: 'scr-hud', oracle: 'scr-oracle', fortune: 'scr-fortune' }[s] || 'scr-title';
  }

  _plate() { audio.plate(); }
  vib(p) { if (navigator.vibrate) navigator.vibrate(p); }

  setState(s) {
    this.state = s;
    this.ui.show(this._screenFor(s));
    this.ui.hudVisible(s === 'ritual');
    if (s === 'tray') {
      this.world.setCandleDim(1);
      this.world.setOracleGlow(0);
      this.sim.reset(this.figure);
      this.sim.phase = 'idle';
      this.ui.buildTray((g) => this.pickFigure(g));
      document.getElementById('guest-name').value = '';
    }
  }

  pickFigure(g) {
    this.figure = g;
    this.guest = (document.getElementById('guest-name').value || 'Gast').trim();
    this._plate();
    this.vib(18);
    this._startRitual();
  }

  _startRitual() {
    this._splashCount = 0;
    this._pingCount = 0;
    this.world.setCandleDim(1);
    this.world.setOracleGlow(0);
    audio.duckMusic(0.4);
    this.setState('ritual');
    this.sim.begin();
  }

  _simEvent(type, data) {
    if (NARRATION[type]) this.ui.setHint(NARRATION[type]);
    switch (type) {
      case 'melt-begin': this.vib(10); break;
      case 'melted':
        audio.meltBurst();
        this.vib([30, 40, 60]);
        break;
      case 'pour-begin':
        audio.pour(4.6);
        this.vib([20, 30, 20]);
        break;
      case 'splash': {
        const i = data.i ?? 0;
        const x = data.x ?? this.sim.p[i * 2];
        const y = data.y ?? this.sim.p[i * 2 + 1];
        this.world.onSplash(x, y);
        if (this._splashCount < 30) { this._splashCount++; audio.splash(); }
        break;
      }
      case 'freeze': {
        this.world.onFreeze(data.i);
        this._pingCount++;
        if (this._pingCount % 3 === 1) audio.ping(this._pingCount, this.sim.n);
        if (this._pingCount % 20 === 0) this.vib(8);
        break;
      }
      case 'done':
        this._startOracle();
        break;
    }
  }

  // ---------- oracle theater ----------
  async _startOracle() {
    this.state = 'oracle';
    this.ui.show('scr-oracle');
    this.ui.hudVisible(false);
    audio.scanSweep();
    audio.duckMusic(0.08);
    this.vib(40);

    const sil = this.sim.silhouette28();
    let result;
    if (sil.ink < 10) {
      const probs = {};
      for (const c of ORACLE_META.classes) probs[c] = 1 / 12;
      result = {
        topk: ORACLE_META.classes.map((c) => ({ cls: c, p: 1 / 12 })),
        probs,
        sampled: ORACLE_META.classes[Math.floor(Math.random() * 12)],
      };
    } else {
      const { probs, topk } = predict(sil.input, 1.7);
      const probsByName = {};
      ORACLE_META.classes.forEach((c, i) => { probsByName[c] = probs[i]; });
      let r = Math.random(), acc = 0, winner = topk[0].cls;
      for (const c of ORACLE_META.classes) { acc += probsByName[c]; if (r <= acc) { winner = c; break; } }
      result = { topk, probs: probsByName, sampled: winner };
    }

    this._oracleData = result;
    this._oracleT0 = performance.now();
    this._scanActive = true;

    this.ui.termLine('ORAKEL 2000 // FORTUNE-NET v0.3');
    await this._sleep(650);
    this.ui.termLine(`${ORACLE_META.classes.length} CLASSES · ${ORACLE_META.paramCount.toLocaleString('en-US')} PARAMS · 100% OFFLINE`);
    await this._sleep(650);
    this.ui.termLine('ANALYSIS: ▓▓▓▓▓▓░░░░░░ SHAPE-FITTED…');
    audio.glitch();

    const cands = result.topk.slice(0, 3).map((k) => k.cls.toUpperCase());
    for (let i = 0; i < 6; i++) {
      this.ui.termLine(`CANDIDATE: ${cands[i % cands.length]} ${(4 + Math.random() * 9).toFixed(0)}%`);
      audio.glitch();
      this.vib(6);
      await this._sleep(210);
      this.ui.termLine('…');
    }
    this.ui.augePeek();
    audio.scanSweep();
    await this._sleep(900);

    const f = BY_CLS[result.sampled];
    this.ui.termLine(`RESULT: <b>${f.name.toUpperCase()}</b> — SEAL SET`);
    audio.clack();
    await this._sleep(500);

    this._scanActive = false;
    audio.reveal();
    audio.duckMusic(0.4);
    this.vib([60, 80, 120]);
    this.world.setCandleDim(1);
    this.world.setOracleGlow(0.6);

    const p = result.probs[result.sampled];
    this.ui.showFortune(f, { p });
    this.ui.addLedger({
      name: this.guest, cls: result.sampled,
      time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    });
    this.state = 'fortune';
  }

  _sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  tick(dt) {
    // candle dims + cyan grows during the scan
    if (this._scanActive) {
      const k = Math.min(1, (performance.now() - this._oracleT0) / 3200);
      this.world.setOracleGlow(k);
      this.world.setCandleDim(1 - k * 0.6);
      const rect = this.world.projectBlobBounds();
      const cands = this._oracleData.topk.slice(0, 3).map((x) => x.cls.toUpperCase());
      this.ui.scanBox(rect, cands[Math.floor(performance.now() / 260) % cands.length]);
    } else {
      this.ui.scanBox({ x: -9999, y: -9999, w: 0, h: 0 }, '');
    }
    // melting crackle follows the temperature
    if (this.sim.phase === 'melting') {
      this._crackleAcc = (this._crackleAcc || 0) + dt * (1 + (this.sim.maxTemp() / 232) * 11);
      if (this._crackleAcc > 1) { this._crackleAcc = 0; audio.crackle(); }
      audio.wobble(this.sim.maxTemp() / 232);
    } else if (this.sim.phase !== 'molten') {
      audio.wobble(0);
    }
  }
}
