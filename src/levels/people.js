// Section 5: what happens when the guesser already knows some of the words.

import { el } from '../lib/dom.js';
import { onPhrase } from '../lib/state.js';
import { WORDS } from '../lib/bip.js';
import { slotColor } from '../lib/sheet.js';
import { big, duration, sup } from '../lib/format.js';
import { speedState, SPEEDS } from './race.js';

const YEAR = 3.156e7;
const MAX_EXP = 45;
const PRINTABLE = 94; // characters you can type on a US keyboard

function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

// Which slots leak first. Fixed shuffle so the picture is stable.
const LEAK_ORDER = [4, 9, 0, 7, 2, 11, 5, 1, 10, 3, 8, 6];

export function mountPeople(root) {
  const known = el('input', { type: 'range', min: 0, max: 12, value: 8, id: 'known' });
  const knownOut = el('output', { for: 'known' });
  const shuffled = el('input', { type: 'checkbox', id: 'shuffled' });
  const pass = el('input', { type: 'checkbox', id: 'pass' });
  const passLen = el('input', { type: 'range', min: 1, max: 12, value: 6, id: 'passlen', disabled: true });
  const passLenOut = el('output', { for: 'passlen' });

  const tiles = el('ol', { class: 'tiles', 'aria-hidden': 'true' });
  const tileEls = Array.from({ length: 12 }, (_, i) => {
    const t = el('li', { style: `--c:${slotColor(i)}` });
    tiles.append(t);
    return t;
  });

  const count = el('p', { class: 'people-count' });
  const verdict = el('p', { class: 'verdict' });
  const times = el('dl', { class: 'times' });
  const gaugeMarker = el('span', { class: 'gauge-marker' });

  const yearGpu = Math.log10(SPEEDS[1].rate * YEAR);
  const yearEarth = Math.log10(SPEEDS[3].rate * YEAR);
  const gauge = el(
    'div',
    { class: 'gauge', style: `--a:${yearGpu / MAX_EXP};--b:${yearEarth / MAX_EXP}` },
    el('span', { class: 'gauge-line', style: `--x:${yearGpu / MAX_EXP}` }, el('span', {}, 'a strong PC, 1 year')),
    el('span', { class: 'gauge-line', style: `--x:${yearEarth / MAX_EXP}` }, el('span', {}, 'all computers, 1 year')),
    gaugeMarker,
  );

  let phrase = [];

  function update() {
    const order = shuffled.checked;
    if (order) known.value = 12;
    known.disabled = order;
    passLen.disabled = !pass.checked;

    const k = +known.value;
    const hidden = 12 - k;
    knownOut.textContent = `${k} of 12`;
    passLenOut.textContent = `${passLen.value} ${+passLen.value === 1 ? 'character' : 'characters'}`;

    const leaked = new Set(LEAK_ORDER.slice(0, k));
    tileEls.forEach((t, i) => {
      const show = leaked.has(i);
      t.textContent = show ? WORDS[phrase[i]] : '?';
      t.classList.toggle('known', show);
      t.classList.toggle('shuffled', order);
    });

    // How many phrases still need a full, slow check.
    let n = order ? factorial(12) : 2048 ** hidden;
    if (order || hidden > 0) n /= 16; // the checksum throws out 15 of 16 for free
    n = Math.max(1, n);
    if (pass.checked) n *= PRINTABLE ** +passLen.value;

    count.replaceChildren(
      'Phrases left to test: ',
      el('strong', {}, big(n)),
      order ? ' (every ordering of 12 known words, then the checksum)' : '',
    );

    const you = speedState.you ?? 1000;
    const rows = [
      ['Your device', you],
      ['A strong gaming PC', SPEEDS[1].rate],
      ['Every computer on Earth', SPEEDS[3].rate],
    ];
    times.replaceChildren(
      ...rows.flatMap(([who, rate]) => [el('dt', {}, who), el('dd', {}, duration(n / 2 / rate))]),
    );

    const secsGpu = n / 2 / SPEEDS[1].rate;
    let v;
    if (secsGpu < 86400) v = ['easy', 'Easy, sadly. Someone could drain this wallet today.'];
    else if (secsGpu < 100 * YEAR) v = ['risky', 'Doable if someone has the money and patience.'];
    else v = ['safe', 'Out of reach. Nobody is guessing this one.'];
    verdict.className = `verdict ${v[0]}`;
    verdict.textContent = v[1];

    const exp = Math.log10(n);
    gaugeMarker.style.setProperty('--x', Math.min(1, exp / MAX_EXP));
    gaugeMarker.textContent = `10${sup(Math.round(exp))}`;
  }

  [known, shuffled, pass, passLen].forEach((i) => i.addEventListener('input', update));
  document.addEventListener('speed', update);
  onPhrase((p) => {
    phrase = p;
    update();
  });

  root.append(
    el(
      'div',
      { class: 'people-controls' },
      el('label', { for: 'known' }, 'Words the guesser knows ', knownOut),
      known,
      el('div', { class: 'slider-labels' }, el('span', {}, 'knows none'), el('span', {}, 'knows all 12')),
      tiles,
      el('label', { class: 'check' }, shuffled, ' They found all 12 words, but scrambled. The order is lost.'),
      el('label', { class: 'check' }, pass, ' The owner also set a passphrase (a secret "25th word")'),
      el('label', { for: 'passlen', class: 'sub' }, 'Random passphrase length ', passLenOut),
      passLen,
      el('div', { class: 'slider-labels' }, el('span', {}, 'short'), el('span', {}, 'longer')),
    ),
    el('div', { class: 'people-result' }, count, gauge, verdict, times),
  );
}
