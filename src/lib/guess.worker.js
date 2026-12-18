// Guessing worker. Runs the real phrase -> address pipeline on candidates.
// It only ever searches the page's own toy wallet (target passed in by the page).

import { mnemonicToSeedWebcrypto } from '@scure/bip39';
import { HDKey } from '@scure/bip32';
import { WORDS, PATH, checksumOK, randomIndices } from './bip.js';

const BATCH = 32;

async function addressHash(idx, passphrase) {
  const phrase = idx.map((i) => WORDS[i]).join(' ');
  const seed = await mnemonicToSeedWebcrypto(phrase, passphrase);
  return HDKey.fromMasterSeed(seed).derive(PATH).identifier;
}

function sameBytes(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// Benchmark: how many full guesses per second can this thread do?
async function bench(ms) {
  const pool = Array.from({ length: BATCH }, () => randomIndices());
  const end = performance.now() + ms;
  let count = 0;
  while (performance.now() < end) {
    await Promise.all(pool.map((idx) => addressHash(idx, '')));
    count += BATCH;
  }
  return count;
}

// Search: try every combination of the missing words.
// `slice` is a range of values for the first missing position, so workers split the work.
async function search({ known, missing, target, passphrase, slice }) {
  const idx = known.slice();
  const m = missing.length;
  const total = (slice[1] - slice[0]) * 2048 ** (m - 1);
  const counter = new Array(m).fill(0);
  counter[0] = slice[0];

  let combos = 0; // every combination looked at
  let tested = 0; // ones that passed the checksum and cost a full derivation
  let batch = [];
  let lastReport = performance.now();

  const flush = async () => {
    const hashes = await Promise.all(batch.map((c) => addressHash(c, passphrase)));
    tested += batch.length;
    for (let i = 0; i < hashes.length; i++) {
      if (sameBytes(hashes[i], target)) return batch[i];
    }
    batch = [];
    return null;
  };

  while (combos < total) {
    for (let j = 0; j < m; j++) idx[missing[j]] = counter[j];
    if (checksumOK(idx)) {
      batch.push(idx.slice());
      if (batch.length === BATCH) {
        const hit = await flush();
        if (hit) return postMessage({ type: 'found', indices: hit, combos, tested });
      }
    }
    combos++;

    // odometer, last position spins fastest
    for (let j = m - 1; j >= 0; j--) {
      counter[j]++;
      if (j === 0 || counter[j] < 2048) break;
      counter[j] = 0;
    }

    const now = performance.now();
    if (now - lastReport > 200) {
      lastReport = now;
      postMessage({ type: 'progress', combos, tested });
    }
  }
  if (batch.length) {
    const hit = await flush();
    if (hit) return postMessage({ type: 'found', indices: hit, combos, tested });
  }
  postMessage({ type: 'done', combos, tested });
}

onmessage = async ({ data }) => {
  if (data.type === 'bench') {
    const count = await bench(data.ms);
    postMessage({ type: 'bench', count, ms: data.ms });
  } else if (data.type === 'search') {
    await search(data);
  }
};
