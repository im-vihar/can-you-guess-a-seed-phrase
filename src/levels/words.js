// Section 1: each word is an 11-bit number.

import { el } from '../lib/dom.js';
import { createSheet, slotColor } from '../lib/sheet.js';
import { onPhrase, setWord, setPhrase } from '../lib/state.js';
import { bits11, checksumOK, randomIndices } from '../lib/bip.js';

export function mountWords(root) {
  const groups = [];
  const strip = el('div', { class: 'bits', role: 'img' });

  for (let w = 0; w < 12; w++) {
    const cells = Array.from({ length: 11 }, (_, b) => {
      const isChecksum = w === 11 && b >= 7;
      return el('span', { class: isChecksum ? 'bit cs' : 'bit' });
    });
    const num = el('span', { class: 'bits-num' });
    const g = el(
      'div',
      { class: 'bits-group', style: `--c:${slotColor(w)}` },
      el('div', { class: 'bits-cells' }, cells),
      num,
    );
    groups.push({ g, cells, num });
    strip.append(g);
  }

  const status = el('p', { class: 'bits-status' });

  const sheet = createSheet({
    editable: true,
    title: 'Type any word from the list',
    stamp: null,
    onEdit: (pos, index) => setWord(pos, index, 'words'),
    onFocus: (pos) => {
      groups.forEach(({ g }, i) => g.classList.toggle('lit', i === pos));
      sheet.highlight(pos);
    },
  });

  let last = null;
  onPhrase((p, source) => {
    const changed = last ? p.findIndex((v, i) => v !== last[i]) : -1;
    sheet.update(p, { changed: source === 'words' ? null : changed });
    last = p;

    p.forEach((index, w) => {
      const b = bits11(index);
      groups[w].cells.forEach((c, i) => c.classList.toggle('on', b[i] === '1'));
      groups[w].num.textContent = index;
    });
    strip.setAttribute('aria-label', `132 bits: ${p.map(bits11).join(' ')}`);

    status.replaceChildren(
      checksumOK(p)
        ? el('span', { class: 'ok' }, 'The last 4 bits match the checksum, so this phrase is valid.')
        : el('span', { class: 'bad' }, 'The last 4 bits don\'t match the checksum anymore, so a wallet would reject this phrase. Section 2 explains why.'),
    );
  });

  root.append(
    el(
      'div',
      { class: 'words-layout' },
      sheet.el,
      el(
        'div',
        { class: 'words-right' },
        strip,
        el(
          'p',
          { class: 'legend' },
          el('span', {}, el('span', { class: 'bit on demo' }), ' 1'),
          el('span', {}, el('span', { class: 'bit demo' }), ' 0'),
          el('span', {}, el('span', { class: 'bit cs on demo' }), ' checksum bits'),
        ),
        status,
        el('button', { class: 'btn', onclick: () => setPhrase(randomIndices(), 'roll') }, 'Roll new words'),
      ),
    ),
  );
}
