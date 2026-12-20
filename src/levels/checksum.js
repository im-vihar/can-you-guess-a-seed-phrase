// Section 2: only 128 of the 2048 possible last words pass the checksum.

import { el } from '../lib/dom.js';
import { onPhrase, setWord, getPhrase } from '../lib/state.js';
import { WORDS, validLastWords, expectedChecksum, bits11 } from '../lib/bip.js';

export function mountChecksum(root) {
  const cells = WORDS.map((w, i) =>
    el('button', {
      class: 'cell',
      type: 'button',
      'data-i': i,
      tabindex: i === 0 ? 0 : -1, // one tab stop; arrow keys move inside the grid
      'aria-label': w,
      title: `${i}. ${w}`,
    }),
  );
  const grid = el('div', { class: 'grid2048', role: 'group', 'aria-label': 'All 2048 possible last words' }, cells);

  const readout = el('div', { class: 'cs-readout', 'aria-live': 'polite' });
  const tally = el('p', { class: 'cs-tally' });
  let tries = 0;
  let passes = 0;

  function pick(i) {
    const p = getPhrase();
    p[11] = i;
    const want = expectedChecksum(p);
    const got = i & 15;
    const ok = want === got;
    tries++;
    if (ok) passes++;
    const b = bits11(i);
    readout.replaceChildren(
      el('p', { class: 'cs-word' }, el('strong', {}, WORDS[i]), ` is word number ${i}.`),
      el(
        'p',
        { class: 'cs-bits' },
        'Its bits: ',
        el('code', {}, b.slice(0, 7)),
        el('code', { class: ok ? 'tail ok' : 'tail bad' }, b.slice(7)),
      ),
      el(
        'p',
        {},
        'SHA-256 of the first 128 bits starts with ',
        el('code', {}, want.toString(2).padStart(4, '0')),
        ok ? '. They match, so this phrase is valid.' : '. They don\'t match, so a wallet would reject it.',
      ),
    );
    tally.textContent = `You've tried ${tries} ${tries === 1 ? 'word' : 'words'}, and ${passes} passed.`;
    if (ok) setWord(11, i, 'checksum');
    cells.forEach((c, j) => c.classList.toggle('picked', j === i));
  }

  grid.addEventListener('click', (e) => {
    const i = e.target.closest('.cell')?.dataset.i;
    if (i != null) pick(+i);
  });

  // Arrow keys move between squares, Enter or Space tries one.
  grid.addEventListener('keydown', (e) => {
    const cur = e.target.closest('.cell');
    if (!cur) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const i = +cur.dataset.i;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (step == null) return;
    e.preventDefault();
    const next = cells[Math.min(2047, Math.max(0, i + step))];
    cur.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });

  onPhrase((p) => {
    const valid = new Set(validLastWords(p.slice(0, 11)));
    cells.forEach((c, i) => c.classList.toggle('valid', valid.has(i)));
  });

  root.append(
    el(
      'p',
      { class: 'cs-legend' },
      el('span', {}, el('span', { class: 'cs-swatch valid' }), 'passes the checksum'),
      el('span', {}, el('span', { class: 'cs-swatch no' }), 'rejected'),
    ),
    grid,
    el(
      'div',
      { class: 'cs-side' },
      readout,
      tally,
      el('button', { class: 'btn', onclick: () => pick(Math.floor(Math.random() * 2048)) }, 'Try a random one'),
    ),
  );
  readout.append(el('p', { class: 'muted' }, 'Click a square to try that word in slot 12. The highlighted squares are the ones that pass.'));
}
