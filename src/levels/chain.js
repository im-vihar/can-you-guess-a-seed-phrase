// Section 3: phrase -> seed -> keys -> address, with every box recomputed live.

import { el } from '../lib/dom.js';
import { createSheet } from '../lib/sheet.js';
import { onPhrase, setWord, getPhrase } from '../lib/state.js';
import { phraseToAddress, indicesToPhrase, PATH } from '../lib/bip.js';

const STEPS = [
  { key: 'seed', name: 'Seed', size: '512 bits', how: 'Stretch it with PBKDF2, which runs 2048 rounds of HMAC-SHA512, salted with the word "mnemonic"' },
  { key: 'master', name: 'Master key', size: '256 bits', how: 'One more HMAC-SHA512, keyed with "Bitcoin seed"' },
  { key: 'child', name: 'Account key', size: '256 bits', how: `Walk down the key tree along the path ${PATH}` },
  { key: 'pub', name: 'Public key', size: '33 bytes', how: 'Multiply a point on the secp256k1 curve by the key' },
  { key: 'address', name: 'Address', size: 'what everyone sees', how: 'Hash it with SHA-256 and RIPEMD-160, then write the result out in Base58' },
];

export function mountChain(root) {
  const boxes = {};
  const flow = el('ol', { class: 'flow' });
  for (const s of STEPS) {
    const value = el('div', { class: `flow-value${s.key === 'address' ? ' addr' : ''}` });
    const diff = el('span', { class: 'flow-diff' });
    boxes[s.key] = { value, diff, prev: null };
    flow.append(
      el(
        'li',
        {},
        el('p', { class: 'flow-how' }, s.how),
        el(
          'div',
          { class: 'flow-box' },
          el('div', { class: 'flow-head' }, el('strong', {}, s.name), el('span', {}, s.size), diff),
          value,
        ),
      ),
    );
  }

  const timing = el('p', { class: 'muted small' });
  const sheet = createSheet({
    editable: true,
    title: 'Start here',
    stamp: null,
    onEdit: (pos, index) => setWord(pos, index, 'chain'),
  });

  function render(key, next) {
    const b = boxes[key];
    const prev = b.prev;
    const frag = document.createDocumentFragment();
    let changed = 0;
    for (let i = 0; i < next.length; i++) {
      const differs = prev && prev[i] !== next[i];
      if (differs) changed++;
      frag.append(differs ? el('mark', {}, next[i]) : next[i]);
    }
    b.value.replaceChildren(frag);
    b.diff.textContent = prev && prev !== next ? `${Math.round((changed / next.length) * 100)}% changed` : '';
    b.prev = next;
  }

  let job = 0;
  let last = null;
  onPhrase(async (p, source) => {
    const changed = last ? p.findIndex((v, i) => v !== last[i]) : -1;
    sheet.update(p, { changed: source === 'chain' ? null : changed });
    last = p;
    const mine = ++job;
    const t0 = performance.now();
    const out = await phraseToAddress(indicesToPhrase(p));
    if (mine !== job) return; // a newer phrase arrived while this one ran
    const ms = performance.now() - t0;
    for (const s of STEPS) render(s.key, out[s.key]);
    timing.textContent = `That took ${ms.toFixed(1)} ms on your device.`;
  });

  function nudge() {
    const p = getPhrase();
    const pos = Math.floor(Math.random() * 11);
    setWord(pos, (p[pos] + 1) % 2048, 'nudge');
  }

  root.append(
    el(
      'div',
      { class: 'chain-layout' },
      el(
        'div',
        { class: 'chain-left' },
        sheet.el,
        el('button', { class: 'btn', onclick: nudge }, 'Bump a word'),
        el('p', { class: 'muted small' }, 'This bumps one word to the next one on the list. The highlighted characters are the ones that changed.'),
        timing,
      ),
      flow,
    ),
  );
}
