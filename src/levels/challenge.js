// Section 6: recover the blanks of the page's own practice wallet, for real.

import { el } from '../lib/dom.js';
import { createSheet } from '../lib/sheet.js';
import { randomIndices, indicesToPhrase, phraseToAddress, WORDS } from '../lib/bip.js';
import { searchMissing, THREADS } from '../lib/pool.js';
import { big, duration } from '../lib/format.js';

const LIMIT_MS = { 1: 60_000, 2: 600_000, 3: 30_000 }; // 3 blanks stops early on purpose

function pickPositions() {
  const all = Array.from({ length: 12 }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, 3);
}

export function mountChallenge(root) {
  let wallet = null; // { phrase, target, address, order }
  let blanks = 1;
  let running = null;

  const sheet = createSheet({ title: 'Practice wallet', stamp: 'fake' });
  const addr = el('p', { class: 'ch-addr' });

  const tabs = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'How many blanks' });
  const tabEls = [1, 2, 3].map((n) => {
    const b = el(
      'button',
      { class: 'chip', type: 'button', role: 'radio', onclick: () => setBlanks(n) },
      `${n} ${n === 1 ? 'blank' : 'blanks'}`,
    );
    tabs.append(b);
    return b;
  });

  const goBtn = el('button', { class: 'btn btn-big' }, 'Hunt for the missing words');
  const newBtn = el('button', { class: 'btn btn-secondary' }, 'Try another wallet');
  const bar = el('div', { class: 'race-bar ch-bar' }, el('span'));
  const stats = el('div', { class: 'ch-stats', 'aria-live': 'polite' });

  const missing = () => wallet.order.slice(0, blanks).sort((a, b) => a - b);

  function showSheet(reveal = false) {
    sheet.update(wallet.phrase, { hidden: reveal ? [] : missing() });
  }

  function setBlanks(n) {
    if (running) stop();
    blanks = n;
    tabEls.forEach((t, i) => t.setAttribute('aria-checked', String(i + 1 === n)));
    showSheet();
    bar.firstChild.style.width = '0%';
    const total = 2048 ** n;
    stats.replaceChildren(
      el(
        'p',
        {},
        `${n === 1 ? 'One word is' : `${n} words are`} missing. That's `,
        el('strong', {}, big(total)),
        ` ways to fill ${n === 1 ? 'it' : 'them'}, and about `,
        el('strong', {}, big(total / 16)),
        ' pass the checksum and need a full test.',
      ),
    );
  }

  async function newWallet() {
    if (running) stop();
    const phrase = randomIndices();
    const out = await phraseToAddress(indicesToPhrase(phrase));
    wallet = { phrase, target: out.hash160, address: out.address, order: pickPositions() };
    addr.replaceChildren('The address is ', el('code', {}, out.address), '. It only exists on this page, and it holds nothing.');
    setBlanks(blanks);
  }

  function stop() {
    running?.stop();
  }

  async function go() {
    if (running) return stop();
    const m = missing();
    const total = 2048 ** m.length;
    const limit = LIMIT_MS[m.length];
    goBtn.textContent = 'Stop';
    tabEls.forEach((t) => (t.disabled = true));
    newBtn.disabled = true;

    const render = ({ combos, tested, ms }, final) => {
      const rate = tested / (ms / 1000 || 1);
      const left = (total - combos) / 16;
      bar.firstChild.style.width = `${(combos / total) * 100}%`;
      stats.replaceChildren(
        el('p', {}, 'Looked at ', el('strong', {}, `${big(combos)} of ${big(total)}`), ' combinations.'),
        el('p', {}, `Fully tested ${big(tested)} at ${big(rate)} per second on ${THREADS} threads.`),
        final ? '' : el('p', {}, 'Time left if the answer is the very last one: ', el('strong', {}, duration(left / rate))),
      );
    };

    const job = searchMissing({ known: wallet.phrase, missing: m, target: wallet.target }, (p) => {
      render(p);
      if (p.ms > limit) job.stop();
    });
    running = job;
    const res = await job.done;
    running = null;
    goBtn.textContent = 'Hunt for the missing words';
    tabEls.forEach((t) => (t.disabled = false));
    newBtn.disabled = false;
    render(res, true);

    const rate = res.tested / (res.ms / 1000 || 1);
    if (res.found) {
      showSheet(true);
      m.forEach((pos) => sheet.update(wallet.phrase, { changed: pos }));
      stats.append(
        el(
          'p',
          { class: 'win' },
          `Got it in ${duration(res.ms / 1000)}: `,
          m.map((p) => WORDS[res.found[p]]).join(', '),
          '. The address matches.',
        ),
      );
    } else if (res.combos < total) {
      const full = total / 16 / 2 / rate;
      stats.append(
        el(
          'p',
          { class: 'lose' },
          `Stopped. At this speed, finding ${m.length} missing words would take about ${duration(full)} on average. `,
          m.length >= 3 ? 'A real wallet hides all twelve.' : '',
        ),
      );
    }
  }

  goBtn.addEventListener('click', go);
  newBtn.addEventListener('click', newWallet);

  root.append(
    el(
      'div',
      { class: 'ch-layout' },
      el('div', {}, sheet.el, addr),
      el('div', { class: 'ch-right' }, tabs, el('div', { class: 'ch-actions' }, goBtn, newBtn), bar, stats),
    ),
  );
  newWallet();
}
