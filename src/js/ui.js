// ZINN-ORAKEL 2000 — UI overlay (DOM). The world is canvas; text lives here.
// Brass plates, Fraktur headings, the fortune card, the Orakel-Buch,
// DIE TRADITION, DAS DEUTUNGSBUCH, the oracle terminal, the thermometer.

import { FORTUNES, BY_CLS, TRAY_FIGURES, GLYPHS, glyphSvg } from './fortunes.js';
import { ORACLE_META } from './oracle.js';

const LS_LEDGER = 'zinn-orakel-ledger';

// woodcut ornament border tile (oak leaf + lozenge), inline SVG data URI
const ORNAMENT = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52">
  <rect x="4" y="4" width="44" height="44" fill="none" stroke="#5a4326" stroke-width="2.5"/>
  <path d="M14 40 Q26 32 38 40 Q26 48 14 40 Z" fill="#5a4326"/>
  <path d="M26 26 l-5 -6 l5 -3 l5 3 Z" fill="#5a4326"/>
  <circle cx="10" cy="10" r="2.6" fill="#5a4326"/><circle cx="42" cy="10" r="2.6" fill="#5a4326"/>
  <circle cx="10" cy="42" r="2.6" fill="#5a4326"/><circle cx="42" cy="42" r="2.6" fill="#5a4326"/>
  </svg>`);

export class UI {
  constructor() {
    this.root = document.getElementById('ui');
    document.documentElement.style.setProperty('--ornament', `url("data:image/svg+xml,${ORNAMENT}")`);
    this.root.innerHTML = this._html();
    this.plates = this.root.querySelector.bind(this.root);
    this._noiseOverlay();
    this._bind();
    this.muteInit();
  }

  _html() {
    return `
      <div id="grain"></div>
      <div id="vignette"></div>

      <!-- mute bell (always) -->
      <button id="mute" class="bell" aria-label="sound on/off"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#d8b978" stroke-width="1.8"><path d="M12 3 C9 3 7 6 7 9 C7 13 5.5 14 5.5 14 L18.5 14 C18.5 14 17 13 17 9 C17 6 15 3 12 3 Z"/><path d="M10 17 a2 2 0 0 0 4 0"/><path d="M4 4 l16 16" class="muteline" stroke="#c0553a"/></svg></button>

      <!-- TITLE -->
      <section id="scr-title" class="screen show">
        <div class="title-wrap">
          <h1 class="fraktur title-word">Zinn·Orakel</h1>
          <div class="title-year fraktur">2000</div>
          <p class="subtitle garamond-it">Melt the tin. Pour the water. Read your fate.</p>
          <p class="sub-en garamond">Schmelze. Gieße. Erkenne dein Schicksal. · a fully offline party oracle</p>
          <div class="plates-col">
            <button class="plate" data-go="start">Begin the Ritual</button>
            <button class="plate small" data-go="ledger">The Oracle&rsquo;s Ledger</button>
            <div class="plates-row">
              <button class="plate small" data-go="tradition">The Tradition</button>
              <button class="plate small" data-go="deutungsbuch">Book of Meanings</button>
            </div>
          </div>
        </div>
      </section>

      <!-- TRAY -->
      <section id="scr-tray" class="screen">
        <div class="tray-wrap">
          <h2 class="fraktur">Choose Your Fate-Tin</h2>
          <p class="garamond">Who pours tonight?</p>
          <input id="guest-name" class="name-tag" maxlength="14" placeholder="Name" autocomplete="off" />
          <div class="tray" id="tray"></div>
          <p class="hint garamond-it">Tap a figure — the ritual drives itself from there</p>
        </div>
      </section>

      <!-- HUD: ritual narration -->
      <section id="scr-hud" class="screen">
        <div id="phase-hint" class="garamond-it"></div>
      </section>

      <!-- ORACLE -->
      <section id="scr-oracle" class="screen">
        <div id="scanbox"><span id="scanlabel"></span></div>
        <div id="term"></div>
        <div id="auge">${this._augeSvg()}</div>
      </section>

      <!-- FORTUNE -->
      <section id="scr-fortune" class="screen">
        <div id="card">
          <div class="card-glyph" id="card-glyph"></div>
          <h2 class="fraktur" id="card-name"></h2>
          <p class="card-meaning garamond" id="card-meaning"></p>
          <p class="card-main garamond" id="card-main"></p>
          <p class="card-sub garamond-it" id="card-sub"></p>
          <p class="card-murmel" id="card-murmel"></p>
          <div class="plates-row">
            <button class="plate" data-go="again">Pour Again</button>
            <button class="plate" data-go="next">Next Guest</button>
          </div>
        </div>
      </section>

      <!-- BOOK (ledger / tradition / deutungsbuch) -->
      <section id="scr-book" class="screen">
        <div class="book">
          <button class="book-close" data-go="close-book">✕</button>
          <div id="book-body"></div>
        </div>
      </section>`;
  }

  _augeSvg() {
    return `<svg viewBox="0 0 100 100" fill="none" stroke="#37f0d4" stroke-width="3">
      <circle cx="50" cy="50" r="34"/>
      <circle cx="50" cy="50" r="14"/>
      <circle cx="50" cy="50" r="4" fill="#37f0d4"/>
      <path d="M50 8 v10 M50 82 v10 M8 50 h10 M82 50 h10"/>
      <path d="M20 20 l6 6 M80 20 l-6 6 M20 80 l6 -6 M80 80 l-6 -6"/>
    </svg>`;
  }

  _noiseOverlay() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const el = document.getElementById('grain');
    el.style.backgroundImage = `url(${cv.toDataURL()})`;
    setInterval(() => { el.style.backgroundPosition = `${(Math.random() * 128) | 0}px ${(Math.random() * 128) | 0}px`; }, 117);
  }

  // ---- screens ----
  show(id) {
    for (const s of this.root.querySelectorAll('.screen')) s.classList.remove('show');
    const el = document.getElementById(id);
    if (el) el.classList.add('show');
  }

  buildTray(onPick) {
    const tray = document.getElementById('tray');
    tray.innerHTML = '';
    for (const f of TRAY_FIGURES) {
      const b = document.createElement('button');
      b.className = 'figure';
      b.innerHTML = `<div class="fig-glyph">${glyphSvg(f.glyphKey)}</div><span>${f.label}</span>`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); onPick(f.glyphKey); }, { passive: false });
      tray.appendChild(b);
    }
  }

  setHint(t) { document.getElementById('phase-hint').textContent = t; }
  hudVisible(v) { document.getElementById('scr-hud').classList.toggle('show', v); }

  // ---- oracle theater ----
  scanStart() {
    document.getElementById('scr-oracle').classList.add('show');
    document.getElementById('term').innerHTML = '';
    const auge = document.getElementById('auge');
    auge.classList.remove('peek');
  }
  scanBox(rect, label) {
    const el = document.getElementById('scanbox');
    el.style.left = `${rect.x}px`; el.style.top = `${rect.y}px`;
    el.style.width = `${Math.max(rect.w, 30)}px`; el.style.height = `${Math.max(rect.h, 30)}px`;
    document.getElementById('scanlabel').textContent = label;
  }
  termLine(html) {
    const t = document.getElementById('term');
    const l = document.createElement('div');
    l.innerHTML = html;
    t.appendChild(l);
    while (t.children.length > 7) t.removeChild(t.firstChild);
  }
  augePeek() { document.getElementById('auge').classList.add('peek'); }

  // ---- fortune ----
  showFortune(f, meta) {
    this.show('scr-fortune');
    document.getElementById('card-glyph').innerHTML = glyphSvg(f.cls);
    document.getElementById('card-name').textContent = f.name;
    document.getElementById('card-meaning').textContent = (f.meaning_en || f.meaning) + ' · ' + f.name;
    document.getElementById('card-main').textContent = f.en;
    document.getElementById('card-sub').textContent = f.de;
    document.getElementById('card-murmel').textContent = `The oracle mutters: “${f.murmel}” · ${(meta.p * 100).toFixed(1)}% convinced`;
  }

  // ---- books ----
  openBook(kind) {
    this.show('scr-book');
    const body = document.getElementById('book-body');
    if (kind === 'ledger') body.innerHTML = this._ledgerHtml();
    else if (kind === 'tradition') body.innerHTML = this._traditionHtml();
    else if (kind === 'deutungsbuch') body.innerHTML = this._deutungHtml();
  }

  _ledgerHtml() {
    const L = this.readLedger();
    if (!L.length) {
      return `<h2 class="fraktur">The Oracle&rsquo;s Ledger</h2>
        <p class="garamond-it">No fortunes yet tonight. Pour, and the ledger writes itself.</p>`;
    }
    const tally = {};
    let rows = '';
    for (const e of [...L].reverse()) {
      tally[e.cls] = (tally[e.cls] || 0) + 1;
      const f = BY_CLS[e.cls];
      rows += `<div class="ledger-row">
        <span class="ledger-glyph">${glyphSvg(e.cls)}</span>
        <span class="ledger-name garamond">${e.name || 'Gast'}</span>
        <span class="ledger-fig fraktur-s">${f ? f.name : e.cls}</span>
        <span class="ledger-time garamond">${e.time}</span>
      </div>`;
    }
    const top = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const tallyTxt = top.map(([c, n]) => `${n}× ${c === 'pig' ? 'Schwein' : (BY_CLS[c] ? BY_CLS[c].name : c)}`).join(', ');
    return `<h2 class="fraktur">The Oracle&rsquo;s Ledger</h2>
      <p class="garamond-it">${L.length} ${L.length === 1 ? 'guest' : 'guests'} tonight.</p>
      ${rows}
      <p class="tally garamond-it">${tallyTxt} — ${top[0][0] === 'pig' ? 'the pig is ahead, as tradition demands.' : 'that is how fate has spread tonight.'}</p>
      <button class="plate small danger" data-book="reset-ledger">Burn the Ledger</button>`;
  }

  _traditionHtml() {
    const n = ORACLE_META.paramCount;
    const classes = ORACLE_META.classes.map((c) => (BY_CLS[c] ? BY_CLS[c].name : c)).join(' · ');
    return `
      <h2 class="fraktur">The Tradition</h2>
      <p class="garamond"><em>Bleigießen</em> — lead-pouring — is a German New Year&rsquo;s Eve ritual with Roman
      roots: you melt a lump of lead (these days: tin, melting point 232&deg;C) over a candle in a spoon, dump it
      into cold water, and read the coming year from whatever shape freezes. The reading is a game of
      association, not a prophecy: the anchor means steadiness, the pig means luck, the moon keeps secrets.</p>
      <p class="garamond">This app takes the ritual seriously and nothing else: you melt a real particle-simulated
      tin, pour it into real simulated water — and then <em>the pale eye</em> takes over, a tiny neural network
      in the role of the Wahrsagerin, the fortune teller.</p>
      <h3 class="garamond">How the oracle works (honestly)</h3>
      <p class="garamond">The network is a hand-knitted convolutional classifier with
      <strong>${n.toLocaleString('en-US')} parameters</strong>, trained on human doodles from the Quick, Draw!
      dataset across 12 classes. It runs <em>entirely on your phone</em> — a hand-written forward pass in pure
      JavaScript, no library, no network, no cloud. The candle is the only cloud here.</p>
      <p class="garamond">To this network your tin blob is a small miracle of ambiguity: it sees crowns, moons
      and pigs with full conviction where physically there is only tin. That is not a bug — <em>that is the
      fortune-telling profession.</em> The network is small, but it dreams big.</p>
      <p class="garamond">The 12 classes: ${classes}.</p>
      <p class="garamond-it sub-en">Ein deutsches Silvesterritual, simuliert mit Partikeln und einem winzigen
      neuronalen Netz auf deinem Telefon, das deinem Zinnklumpen glänzend falsch liegt. Genau das ist die Wahrsagerin.</p>`;
  }

  _deutungHtml() {
    return `<h2 class="fraktur">Book of Meanings</h2>
      <p class="garamond-it">All twelve figures and their classic meanings — das Deutungsbuch.</p>
      ${FORTUNES.map((f) => `
        <div class="deutung">
          <div class="deutung-glyph">${glyphSvg(f.cls)}</div>
          <div>
            <h3 class="fraktur-s">${f.name}</h3>
            <p class="garamond"><em>${f.meaning_en || f.meaning}</em> · <span class="sub-en">${f.meaning}</span></p>
            <p class="garamond">${f.en}</p>
            <p class="garamond-it sub-en">${f.de}</p>
          </div>
        </div>`).join('')}`;
  }

  // ---- ledger storage ----
  readLedger() {
    try { return JSON.parse(localStorage.getItem(LS_LEDGER) || '[]'); } catch { return []; }
  }
  writeLedger(l) { localStorage.setItem(LS_LEDGER, JSON.stringify(l)); }
  addLedger(entry) { const l = this.readLedger(); l.push(entry); this.writeLedger(l); }

  // ---- events ----
  on(action, fn) { (this._handlers ||= {})[action] = fn; }

  _bind() {
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go],[data-book]');
      if (!b) return;
      const h = this._handlers || {};
      if (b.dataset.go && h[b.dataset.go]) { this._click(); h[b.dataset.go](); }
      if (b.dataset.book === 'reset-ledger' && h['reset-ledger']) { this._click(); h['reset-ledger'](); }
    });
  }

  _click() { if (navigator.vibrate) navigator.vibrate(12); }

  // ---- mute ----
  muteInit() {
    this.muted = localStorage.getItem('zinn-orakel-muted') === '1';
    const bell = document.getElementById('mute');
    const set = () => { bell.textContent = this.muted ? '🔕' : '🔔'; bell.classList.toggle('off', this.muted); };
    set();
    bell.addEventListener('click', () => {
      this.muted = !this.muted;
      set();
      localStorage.setItem('zinn-orakel-muted', this.muted ? '1' : '0');
      const h = (this._handlers || {}).mute;
      if (h) h(this.muted);
    });
  }
}
