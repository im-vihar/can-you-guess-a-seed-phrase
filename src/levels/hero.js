import { el } from '../lib/dom.js';
import { createSheet } from '../lib/sheet.js';
import { onPhrase, setPhrase } from '../lib/state.js';
import { randomIndices } from '../lib/bip.js';

export function mountHero(root) {
  const sheet = createSheet({ title: 'My wallet' });
  onPhrase((p) => sheet.update(p));

  root.append(
    sheet.el,
    el(
      'div',
      { class: 'hero-actions' },
      el('button', { class: 'btn', onclick: () => setPhrase(randomIndices(), 'hero') }, 'Roll new ones'),
      el('p', { class: 'note' }, 'Made up just now in your browser. It holds no money, sadly.'),
    ),
  );
}
