// ZINN-ORAKEL 2000 — entry point. One canvas, one world, one ritual on rails.

import { Sim } from './sim.js';
import { World } from './world.js';
import { UI } from './ui.js';
import { Game } from './states.js';
import { audio } from './audio.js';

const canvas = document.getElementById('stage');
const sim = new Sim();
const world = new World(canvas, sim);
const ui = new UI();
const game = new Game(sim, world, ui);
game.setState('title');

// test handles + audio unlock on first gesture
window.__game = game;
window.__sim = sim;
window.__world = world;
window.__audio = audio;
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

window.addEventListener('resize', () => world.resize());

// PWA: installable + offline after first visit (the party must survive basement Wi-Fi)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.016; // tab was hidden
  game.tick(dt);
  sim.update(dt);
  world.update(dt);
}
requestAnimationFrame(loop);
