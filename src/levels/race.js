// Section 4: measure real guesses per second, then extrapolate.

import { el } from '../lib/dom.js';
import { measureSpeed, THREADS } from '../lib/pool.js';
import { big, duration, vsUniverse, sup } from '../lib/format.js';

const SPACE = 2 ** 128;
const EXPECTED = SPACE / 2;

// Rough, generous numbers. Edit freely; they're here to give a sense of scale.
export const SPEEDS = [
  { id: 'you', name: 'Your device', rate: null },
  { id: 'gpu', name: 'A gaming PC', rate: 5e5 },
  { id: 'farm', name: '10,000 graphics cards', rate: 5e9 },
  { id: 'earth', name: 'Every computer on Earth', rate: 1e15 },
];

export const speedState = { you: null };

export function mountRace(root) {
  const measureBtn = el('button', { class: 'btn btn-big' }, 'Measure my device');
  const measured = el('p', { class: 'race-measured', 'aria-live': 'polite' });

  const chips = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Who is guessing' });
  let current = SPEEDS[0];
  const chipEls = SPEEDS.map((s) => {
    const b = el(
      'button',
      {
        class: 'chip',
        type: 'button',
        role: 'radio',
        'aria-checked': 'false',
        onclick: () => choose(s),
      },
      s.name,
    );
    chips.append(b);
    return b;
  });

  const rateOut = el('p', { class: 'race-rate' });
  const timeOut = el('p', { class: 'race-time' });
  const universeOut = el('p', { class: 'race-universe' });

  const counter = el('div', { class: 'race-counter', hidden: true });
  const goBtn = el('button', { class: 'btn btn-secondary' }, 'Start guessing');

  const rateOf = (s) => (s.id === 'you' ? speedState.you ?? 1000 : s.rate);

  function choose(s) {
    current = s;
    chipEls.forEach((c, i) => c.setAttribute('aria-checked', String(SPEEDS[i] === s)));
    const rate = rateOf(s);
    rateOut.replaceChildren(
      el('strong', {}, `${big(rate)} guesses per second`),
      s.id === 'you' && !speedState.you ? ' (a guess until you measure)' : '',
    );
    const secs = EXPECTED / rate;
    timeOut.textContent = duration(secs);
    universeOut.textContent = vsUniverse(secs) ?? '';
  }

  measureBtn.addEventListener('click', async () => {
    measureBtn.disabled = true;
    measureBtn.textContent = 'Measuring…';
    const rate = await measureSpeed();
    speedState.you = rate;
    measureBtn.textContent = 'Measured';
    measured.replaceChildren(
      'Your device made ',
      el('strong', {}, `${Math.round(rate).toLocaleString('en-US')} full guesses per second`),
      ` using ${THREADS} ${THREADS === 1 ? 'thread' : 'threads'}.`,
    );
    choose(SPEEDS[0]);
    root.dispatchEvent(new CustomEvent('speed', { bubbles: true, detail: rate }));
  });

  // Live counter: run the chosen speed for real time and show how little gets covered.
  let raf = 0;
  goBtn.addEventListener('click', () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      goBtn.textContent = 'Start guessing';
      return;
    }
    counter.hidden = false;
    goBtn.textContent = 'Stop';
    const t0 = performance.now();
    const tick = () => {
      const secs = (performance.now() - t0) / 1000;
      const n = secs * rateOf(current);
      const share = n / SPACE;
      const zooms = share > 0 ? Math.ceil(-Math.log10(share)) : 0;
      counter.replaceChildren(
        el('p', {}, 'Guesses so far: ', el('strong', { class: 'tick' }, big(n))),
        el('p', {}, 'Share of all phrases checked: ', el('strong', {}, share > 0 ? `${big(share * 100)}%` : '0%')),
        el('div', { class: 'race-bar' }, el('span', { style: `width:${Math.min(100, share * 100)}%` })),
        el(
          'p',
          { class: 'muted small' },
          share > 0
            ? `The bar is empty because you'd have to zoom in ×10, ${zooms} times in a row, to see a single pixel of progress.`
            : '',
        ),
      );
      raf = requestAnimationFrame(tick);
    };
    tick();
  });

  choose(SPEEDS[0]);

  root.append(
    el('div', { class: 'race-top' }, measureBtn, measured),
    el('p', { class: 'race-q' }, 'Who is guessing?'),
    chips,
    el(
      'div',
      { class: 'race-result' },
      rateOut,
      el('p', { class: 'race-label' }, 'Time to find one 12-word wallet, on average:'),
      timeOut,
      universeOut,
    ),
    goBtn,
    counter,
  );
}

// The log ruler: big numbers side by side.
export function mountRuler(root) {
  const MAX = 40;
  const items = [
    { v: 8e9, label: 'People on Earth' },
    { v: 1e15 * 3.15e7, label: 'Guesses by every computer on Earth in a year' },
    { v: 1e23, label: 'Stars in the observable universe (roughly)' },
    { v: 2 ** 128, label: 'Possible 12-word wallets', hot: true },
  ];
  const you = { v: null, label: 'Guesses your device makes in a day' };

  const track = el('div', { class: 'ruler-track' });
  for (let e = 0; e <= MAX; e += 5) {
    track.append(
      el('span', { class: 'ruler-tick', style: `--x:${e / MAX}` }, el('span', {}, `10${sup(e)}`)),
    );
  }

  // Labels go above or below the line, in a near or far row, wherever they don't collide.
  const LABEL = 10 / MAX; // label width as a share of the ruler, roughly
  const mark = (it, slot) =>
    el(
      'div',
      {
        class: `ruler-mark ${slot % 2 ? 'below' : 'above'}${slot > 1 ? ' far' : ''}${it.hot ? ' hot' : ''}`,
        style: `--x:${Math.log10(it.v) / MAX}`,
      },
      el('span', { class: 'ruler-label' }, it.label, el('br'), el('em', {}, big(it.v))),
    );

  function draw() {
    const all = [...items];
    if (you.v) all.push(you);
    all.sort((a, b) => a.v - b.v);
    track.querySelectorAll('.ruler-mark').forEach((m) => m.remove());
    const ends = [-1, -1, -1, -1]; // right edge of the last label in each slot
    all.forEach((it, i) => {
      const x = Math.log10(it.v) / MAX;
      const pref = i % 2; // alternate sides first
      const order = [pref, 1 - pref, pref + 2, 3 - pref];
      const slot = order.find((s) => ends[s] < x - LABEL / 2) ?? order[0];
      ends[slot] = x + LABEL / 2;
      track.append(mark(it, slot));
    });
  }

  document.addEventListener('speed', (e) => {
    you.v = e.detail * 86400;
    draw();
  });

  draw();
  root.append(
    el('div', { class: 'ruler', role: 'img', 'aria-label': items.map((i) => `${i.label}: ${big(i.v)}`).join('. ') }, track),
    el('p', { class: 'muted small' }, 'A 24-word wallet has about 10⁷⁷ possibilities. It would sit far off the right edge of this page.'),
  );
}
