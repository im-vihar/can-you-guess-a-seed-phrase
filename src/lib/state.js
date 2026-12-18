// One phrase shared by the hero, section 1, 2 and 3, so changes carry through the page.

import { randomIndices } from './bip.js';

let phrase = randomIndices();
const subs = new Set();

export const getPhrase = () => phrase.slice();

export function setPhrase(next, source) {
  phrase = next.slice();
  subs.forEach((fn) => fn(getPhrase(), source));
}

export function setWord(pos, index, source) {
  const next = getPhrase();
  next[pos] = index;
  setPhrase(next, source);
}

/** fn(phrase, source) runs now and on every change. */
export function onPhrase(fn) {
  subs.add(fn);
  fn(getPhrase(), null);
  return () => subs.delete(fn);
}
