// The paper recovery sheet: 12 numbered lines, one word each.
// Used in the hero, section 1, section 3 and the challenge.

import { el } from './dom.js';
import { WORDS } from './bip.js';

// alternate ink and blue so you can tell where one word's bits stop
export const slotColor = (i) => (i % 2 ? '#7aa2f7' : 'var(--ink)');

/**
 * opts.editable: words are inputs
 * opts.onEdit(pos, index): a valid word was typed
 * opts.onFocus(pos | null): a slot gained or lost hover/focus
 * opts.title: text on the top line
 */
export function createSheet(opts = {}) {
  const { editable = false, onEdit, onFocus, title = 'Recovery sheet', stamp = 'practice only' } = opts;
  const slots = [];
  const list = el('ol', { class: 'sheet-words' });

  for (let i = 0; i < 12; i++) {
    const word = editable
      ? el('input', {
          class: 'sheet-word',
          type: 'text',
          list: 'bip39',
          spellcheck: 'false',
          autocomplete: 'off',
          autocapitalize: 'off',
          'aria-label': `Word ${i + 1}`,
          oninput: (e) => {
            const v = e.target.value.trim().toLowerCase();
            const index = WORDS.indexOf(v);
            e.target.classList.toggle('bad', index < 0 && v !== '');
            if (index >= 0) onEdit?.(i, index);
          },
          onblur: (e) => {
            // put back the last good word if the box was left half-typed
            if (WORDS.indexOf(e.target.value.trim().toLowerCase()) < 0) {
              e.target.value = e.target.dataset.word || '';
              e.target.classList.remove('bad');
            }
          },
        })
      : el('span', { class: 'sheet-word' });
    const li = el(
      'li',
      {
        style: `--c:${slotColor(i)}`,
        onmouseenter: () => onFocus?.(i),
        onmouseleave: () => onFocus?.(null),
        onfocusin: () => onFocus?.(i),
        onfocusout: () => onFocus?.(null),
      },
      el('span', { class: 'sheet-n', 'aria-hidden': 'true' }, String(i + 1)),
      word,
    );
    slots.push({ li, word });
    list.append(li);
  }

  const root = el(
    'div',
    { class: 'sheet' },
    el('div', { class: 'sheet-head' }, el('span', {}, title), stamp && el('span', { class: 'stamp' }, stamp)),
    list,
  );

  function update(indices, { hidden = [], changed = null } = {}) {
    slots.forEach(({ li, word }, i) => {
      const isHidden = hidden.includes(i);
      const w = isHidden ? '' : WORDS[indices[i]] ?? '';
      li.classList.toggle('hidden', isHidden);
      if (editable) {
        if (document.activeElement !== word) word.value = w;
        word.dataset.word = w;
        word.classList.remove('bad');
      } else {
        word.textContent = isHidden ? '?' : w;
      }
      if (changed === i) {
        li.classList.remove('flash');
        void li.offsetWidth; // restart the animation
        li.classList.add('flash');
      }
    });
  }

  function highlight(pos) {
    slots.forEach(({ li }, i) => li.classList.toggle('lit', i === pos));
  }

  return { el: root, update, highlight };
}
