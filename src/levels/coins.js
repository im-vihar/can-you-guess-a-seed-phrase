// Make one word out of 11 coin flips.

import { el } from '../lib/dom.js';
import { WORDS } from '../lib/bip.js';

export function mountCoins(root) {
  const flips = new Array(11).fill(null); // null = not flipped yet, 0 = tails, 1 = heads

  const coins = flips.map((_, i) =>
    el('button', { class: 'coin', 'aria-label': `Coin ${i + 1}`, onclick: () => flip(i) }, '?'),
  );
  const result = el('p', { 'aria-live': 'polite' });

  function flip(i) {
    flips[i] = Math.random() < 0.5 ? 0 : 1;
    draw();
  }

  function draw() {
    coins.forEach((c, i) => {
      c.textContent = flips[i] == null ? '?' : flips[i] ? 'H' : 'T';
      c.classList.toggle('heads', flips[i] === 1);
    });
    const left = flips.filter((f) => f == null).length;
    if (left > 0) {
      result.textContent = `${left} more ${left === 1 ? 'flip' : 'flips'} to go.`;
      return;
    }
    const bits = flips.join('');
    const n = parseInt(bits, 2);
    result.replaceChildren(
      'Heads is 1 and tails is 0, so you got ',
      el('code', {}, bits),
      `. That's number ${n} on the list, which is the word `,
      el('strong', {}, WORDS[n]),
      '.',
    );
  }

  draw();
  root.append(
    el('div', { class: 'coins' }, coins),
    result,
    el('button', { onclick: () => { flips.forEach((_, i) => (flips[i] = Math.random() < 0.5 ? 0 : 1)); draw(); } }, 'Flip all eleven'),
    el('button', { class: 'btn-secondary', onclick: () => { flips.fill(null); draw(); } }, 'Flip again'),
  );
}
