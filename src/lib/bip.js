// Small helpers around BIP-39 / BIP-32.
// Everything here runs locally. Nothing touches the network.

import { wordlist } from '@scure/bip39/wordlists/english.js';
import { generateMnemonic, mnemonicToSeedWebcrypto } from '@scure/bip39';
import { HDKey } from '@scure/bip32';
import { sha256 } from '@noble/hashes/sha2.js';
import { createBase58check } from '@scure/base';
import { bytesToHex } from '@noble/hashes/utils.js';

export const WORDS = wordlist; // 2048 words, index 0..2047
export const PATH = "m/44'/0'/0'/0/0";

const b58c = createBase58check(sha256);

export const toHex = bytesToHex;

/** A fresh random 12-word phrase, as word indices. */
export function randomIndices(words = 12) {
  const strength = (words / 3) * 32; // 12 -> 128, 24 -> 256
  return generateMnemonic(WORDS, strength).split(' ').map((w) => WORDS.indexOf(w));
}

export const indicesToPhrase = (idx) => idx.map((i) => WORDS[i]).join(' ');

/** 11-bit binary string for one word index. */
export const bits11 = (i) => i.toString(2).padStart(11, '0');

/**
 * Pack 11-bit word indices into bytes (big-endian bit order).
 * 12 words -> 132 bits -> 17 bytes (last byte holds the 4 checksum bits in its high nibble).
 */
export function packIndices(idx) {
  const out = new Uint8Array(Math.ceil((idx.length * 11) / 8));
  let acc = 0;
  let n = 0;
  let o = 0;
  for (const v of idx) {
    acc = (acc << 11) | v;
    n += 11;
    while (n >= 8) {
      n -= 8;
      out[o++] = (acc >>> n) & 0xff;
    }
    acc &= (1 << n) - 1;
  }
  if (n > 0) out[o] = (acc << (8 - n)) & 0xff;
  return out;
}

/** For a 12-word phrase: the 4 checksum bits it should end with. */
export function expectedChecksum(idx) {
  const entropy = packIndices(idx).subarray(0, 16);
  return sha256(entropy)[0] >> 4;
}

export const checksumOK = (idx) => (idx[11] & 15) === expectedChecksum(idx);

/**
 * Given the first 11 words of a 12-word phrase, list every last word that passes the checksum.
 * The last word = 7 free entropy bits + 4 checksum bits, so exactly 128 of 2048 pass.
 */
export function validLastWords(first11) {
  const out = [];
  const idx = [...first11, 0];
  for (let hi = 0; hi < 128; hi++) {
    idx[11] = hi << 4;
    out.push((hi << 4) | expectedChecksum(idx));
  }
  return out;
}

/**
 * The whole road from phrase to address, step by step, so the page can draw each box.
 * Uses Web Crypto PBKDF2 for the seed, @scure/bip32 for the key tree.
 */
export async function phraseToAddress(phrase, passphrase = '') {
  const seed = await mnemonicToSeedWebcrypto(phrase, passphrase);
  const master = HDKey.fromMasterSeed(seed);
  const child = master.derive(PATH);
  const hash160 = child.identifier;
  const payload = new Uint8Array(21);
  payload[0] = 0x00; // Bitcoin mainnet P2PKH version byte
  payload.set(hash160, 1);
  return {
    seed: toHex(seed),
    master: toHex(master.privateKey),
    child: toHex(child.privateKey),
    pub: toHex(child.publicKey),
    hash160,
    address: b58c.encode(payload),
  };
}
