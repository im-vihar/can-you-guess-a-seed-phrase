// Warm-up: try to guess ONE hidden word out of 2048.
// The map shows every word on the list. Guessed words get crossed out.
// With hints on, words that can't be the answer anymore fade out.

import { el } from '../lib/dom.js';
import { WORDS } from '../lib/bip.js';

export function mountGuessOne(root) {
  let secret;
  let tried;
  let tries;
  let done;
  let lo; // with hints: the answer is somewhere in lo..hi
  let hi;
  let history;

  // --- input row ---
  const input = el('input', {
    type: 'text',
    list: 'bip39',
    placeholder: 'type a word, like "apple"',
    autocomplete: 'off',
    spellcheck: 'false',
    autocapitalize: 'off',
    'aria-label': 'Your guess',
    'aria-describedby': 'guess-msg',
  });
  const guessBtn = el('button', { type: 'submit' }, 'Guess it');
  const form = el('form', { class: 'guess-form' }, input, guessBtn);
  const msg = el('p', { id: 'guess-msg', class: 'guess-msg', 'aria-live': 'polite' });

  const hints = el('input', { type: 'checkbox', id: 'hints' });
  const hintsLabel = el('label', { class: 'guess-hints' }, hints, ' Give me "before / after" hints (a real wallet would never do this)');

  // --- stats + history ---
  const stats = el('div', { class: 'guess-stats' });
  const historyList = el('ul', { class: 'guess-history', 'aria-label': 'Your guesses' });

  // --- the map of all 2048 words ---
  const cells = WORDS.map((w, i) => el('span', { class: 'gcell', 'data-i': i, title: w }));
  const map = el('div', { class: 'guess-map', 'aria-hidden': 'true' }, cells);
  const mapNote = el('p', { class: 'muted small' }, 'Each square is one word on the list. Click one to guess it.');

  // --- buttons ---
  const autoBtn = el('button', { class: 'btn-secondary', type: 'button' }, 'Try 100 random ones');
  const giveUpBtn = el('button', { class: 'btn-secondary', type: 'button' }, 'Just tell me');
  const newBtn = el('button', { class: 'btn-secondary', type: 'button' }, 'Pick a new word');

  function reset() {
    secret = Math.floor(Math.random() * 2048);
    tried = new Set();
    tries = 0;
    done = false;
    lo = 0;
    hi = 2047;
    history = [];
    cells.forEach((c) => (c.className = 'gcell'));
    setMsg('');
    input.value = '';
    draw();
  }

  function setMsg(text, kind = '') {
    msg.textContent = text;
    msg.className = `guess-msg ${kind}`;
  }

  // the words that could still be the answer
  const possible = () => {
    let n = 0;
    for (let i = lo; i <= hi; i++) if (!tried.has(i)) n++;
    return n;
  };

  function draw() {
    const left = hints.checked ? possible() : 2048 - tried.size;
    stats.replaceChildren(
      el('span', {}, 'Tries: ', el('strong', {}, String(tries))),
      el('span', {}, 'Could still be: ', el('strong', {}, left.toLocaleString('en-US'))),
      el('span', {}, 'Chance next guess is right: ', el('strong', {}, done ? '-' : `1 in ${left.toLocaleString('en-US')}`)),
    );

    historyList.replaceChildren(
      ...(history.length ? [] : [el('li', { class: 'empty' }, 'Nothing yet')]),
      ...history.slice(-12).reverse().map((h) =>
        el('li', { class: h.hit ? 'hit' : '' }, h.word, h.dir ? el('span', {}, ` answer is ${h.dir}`) : ''),
      ),
    );

    // fade the words hints have ruled out
    cells.forEach((c, i) => c.classList.toggle('out', hints.checked && (i < lo || i > hi)));
    mapNote.textContent = hints.checked
      ? "Each square is one word, in alphabetical order. Faded ones can't be the answer anymore. Click one to guess it."
      : 'Each square is one word, in alphabetical order. Click one to guess it.';

    input.disabled = guessBtn.disabled = autoBtn.disabled = giveUpBtn.disabled = done;
  }

  // one guess; returns true if it was right
  function tryWord(i, { quiet = false } = {}) {
    if (done) return false;
    if (tried.has(i)) {
      if (!quiet) setMsg(`You already tried "${WORDS[i]}". Pick a different one.`, 'bad');
      return false;
    }
    tried.add(i);
    tries++;
    cells[i].classList.add('tried');

    if (i === secret) {
      done = true;
      cells[i].classList.replace('tried', 'found');
      history.push({ word: WORDS[i], hit: true });
      setMsg(
        `That's it. It was "${WORDS[i]}", and you got it in ${tries} ${tries === 1 ? 'try' : 'tries'}. ` +
          (hints.checked
            ? 'Hints let you cut the list in half each time, so about 11 tries is normal. Real wallets don\'t offer that kindness.'
            : tries < 200
              ? 'That was lucky. Without hints, the average is about 1024 tries.'
              : 'Without hints, the average is about 1024 tries, so this is about what you\'d expect.'),
        'win',
      );
      draw();
      return true;
    }

    let dir = '';
    if (hints.checked) {
      if (i < secret) {
        lo = Math.max(lo, i + 1);
        dir = 'later';
      } else {
        hi = Math.min(hi, i - 1);
        dir = 'earlier';
      }
    }
    history.push({ word: WORDS[i], dir });
    if (!quiet) setMsg(hints.checked ? `Nope. The secret word comes ${dir === 'later' ? 'after' : 'before'} "${WORDS[i]}" in the alphabet.` : `Nope, not "${WORDS[i]}".`);
    return false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const w = input.value.trim().toLowerCase();
    if (!w) {
      setMsg('Type a word first.', 'bad');
      return;
    }
    const i = WORDS.indexOf(w);
    if (i < 0) {
      setMsg(`"${w}" isn't one of the 2048 words. Start typing and pick from the suggestions.`, 'bad');
      input.select();
      return;
    }
    tryWord(i);
    input.value = '';
    input.focus();
    draw();
  });

  map.addEventListener('click', (e) => {
    const c = e.target.closest('.gcell');
    if (!c) return;
    tryWord(+c.dataset.i);
    draw();
  });

  autoBtn.addEventListener('click', () => {
    let n = 0;
    while (n < 100 && !done) {
      // pick a random word that is still possible
      const pool = [];
      for (let i = lo; i <= hi; i++) if (!tried.has(i)) pool.push(i);
      if (!pool.length) break;
      tryWord(pool[Math.floor(Math.random() * pool.length)], { quiet: true });
      n++;
    }
    if (!done) setMsg(`Tried ${n} more random words, and still nothing. A wallet needs all 12 words right at the same time, which is much harder.`);
    draw();
  });

  giveUpBtn.addEventListener('click', () => {
    done = true;
    cells[secret].classList.add('found');
    setMsg(`The secret word was "${WORDS[secret]}". It's the green square on the map.`);
    draw();
  });

  newBtn.addEventListener('click', () => {
    reset();
    input.focus();
  });

  // switching hints mid-game would be unfair, so it starts a new word
  hints.addEventListener('change', () => {
    reset();
    setMsg(hints.checked ? 'Hints are on. New secret word picked.' : 'Hints are off. New secret word picked.');
  });

  reset();
  root.append(
    form,
    msg,
    hintsLabel,
    stats,
    el('div', { class: 'guess-cols' }, el('div', {}, map, mapNote), el('div', {}, el('p', { class: 'guess-h' }, 'Your guesses'), historyList)),
    el('div', {}, autoBtn, giveUpBtn, newBtn),
  );
}
