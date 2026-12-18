// A short quiz at the end. Edit the questions freely.

import { el } from '../lib/dom.js';

const QUESTIONS = [
  {
    q: 'Someone from "wallet support" messages you on Discord. They need your 12 words to fix a bug. What do you do?',
    options: ['Send all 12 words', 'Send only the first 6, to be safe', 'Send nothing and block them'],
    answer: 2,
    why: 'Real support never asks for your words. Even 6 words cuts the work from about 10^38 to 10^18 guesses, which a big GPU farm can do.',
  },
  {
    q: 'A thief knows 11 of your 12 words. How long until they find the last one on a laptop?',
    options: ['Under a second', 'About a year', 'Longer than the age of the universe'],
    answer: 0,
    why: 'Only 128 last words pass the checksum. A laptop checks those in a fraction of a second.',
  },
  {
    q: 'Which backup is the safest?',
    options: ['A photo in your camera roll', 'Written on paper, kept somewhere safe at home', 'A draft email to yourself'],
    answer: 1,
    why: 'Photos and emails get synced to the cloud, and cloud accounts get hacked. Paper never goes online.',
  },
  {
    q: 'Why does every guess take real work instead of being instant?',
    options: ['The wordlist is huge', 'PBKDF2 runs 2048 rounds of hashing on purpose', 'The internet is slow'],
    answer: 1,
    why: 'The slow step from section 3 is there on purpose, so guessing millions of phrases costs a lot. Nothing goes over the internet.',
  },
  {
    q: 'You make your 12 words from the lyrics of your favorite song. Is that as safe as random words?',
    options: ['Yes, there are still 12 words', 'No, it is much weaker'],
    answer: 1,
    why: 'Attackers try lyrics, quotes and famous sentences first. That list is tiny compared to 2^128.',
  },
];

export function mountQuiz(root) {
  let right = 0;
  let answered = 0;
  const score = el('p', { class: 'quiz-score' });

  QUESTIONS.forEach((item, qi) => {
    const feedback = el('p', { 'aria-live': 'polite' });
    const buttons = item.options.map((text, oi) =>
      el('button', { class: 'btn-secondary quiz-option', onclick: () => pick(oi) }, text),
    );

    function pick(oi) {
      buttons.forEach((b) => (b.disabled = true));
      buttons[item.answer].classList.add('correct');
      const ok = oi === item.answer;
      if (!ok) buttons[oi].classList.add('wrong');
      feedback.replaceChildren(el('strong', { class: ok ? 'ok' : 'bad' }, ok ? 'Right. ' : 'Not quite. '), item.why);
      answered++;
      if (ok) right++;
      if (answered === QUESTIONS.length) {
        score.textContent = `You got ${right} out of ${QUESTIONS.length}.`;
      }
    }

    root.append(el('div', { class: 'quiz-q' }, el('p', {}, el('strong', {}, `${qi + 1}. `), item.q), el('div', {}, buttons), feedback));
  });
  root.append(score);
}
