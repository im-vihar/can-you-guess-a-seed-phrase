# Plan: "Can You Guess a Crypto Wallet?"

## About the challenge

[Hack Club Explorables](https://explorables.hackclub.com/) is a free challenge for teens aged 13–18. You build a website that explains an idea through play and ship it to the web.

- Teams of up to 3. Aim for about 5 minutes of engaging content per team member.
- AI-assisted code is allowed, but the explorable must not be made entirely with AI. AI-generated images and audio are not allowed.
- Any web framework works, as long as it ships to the web.
- Each finished explorable earns a prize. The top 50 US participants are invited to a hackathon in San Francisco in March 2027.
- Inspiration: [explorabl.es](https://explorabl.es), "Parable of the Polygons".

---

## Concept

**Hook:** "A wallet holding $1M is protected by 12 ordinary words. Why can't anyone just guess them?"

**Takeaway:** Brute force fails because the search space grows exponentially with each word. Every individual step is cheap, but the number of combinations is astronomically large. The real weak point is people: leaked words, partial seeds and phrases that were not chosen randomly.

**Framing:** Defensive. The explorable explains why seed phrases must be guarded. It does not teach how to attack them.

---

## Levels (~5 min)

### 1. Words are numbers
- The BIP-39 wordlist has 2048 words, so each word encodes 11 bits (2^11 = 2048).
- **Toy:** click words to build a phrase. A bit strip below fills in 11 bits per word.
- 12 words = 132 bits (128 bits of entropy + 4-bit checksum). 24 words = 264 bits (256 + 8).

### 2. The checksum
- The last word is not free. Part of it encodes SHA-256(entropy).
- **Toy:** pick 11 words. The page shows that only 128 of the 2048 possible last words are valid.
- **Lesson:** a random 12-word phrase fails the checksum 15 times out of 16. The checksum catches typos but barely shrinks the search.

### 3. From phrase to address
- Animated chain: mnemonic → PBKDF2-HMAC-SHA512 (2048 rounds, salt `"mnemonic" + passphrase`) → 512-bit seed → BIP-32 master key → derivation path (`m/44'/0'/0'/0/0`) → public key → address.
- **Toy:** change one word and every later box changes completely (avalanche effect).
- **Lesson:** each guess costs real work (2048 HMAC rounds plus elliptic-curve math), not one cheap hash.

### 4. The brute-force race
- A simulated guesser with a speed slider: your laptop (~10^5/s), a GPU rig (~10^7/s), every computer on Earth (an optimistic estimate).
- A live counter compares guesses made with the size of the search space. It outputs: "Expected time: 10^XX years. Age of the universe: 1.4×10^10."
- A visual scale for 2^128 ≈ 3.4×10^38, for example grains of sand compared with atoms in the Earth.
- Simulation only. No keys are derived and no addresses are checked.

### 5. Where security actually breaks (the payoff)
- **"Words you know" slider:** with 11 of 12 known, the search is 2048 guesses (instant). With 10 known, it is 2048² ≈ 4.2M (seconds). Each hidden word multiplies the work by 2048.
- **Known words, unknown order:** 12! ≈ 479M orderings, which is crackable.
- **Bad randomness:** self-picked words or a weak RNG shrink the search space. Mention past brainwallet and weak-generator incidents in general terms only.
- **Passphrase ("25th word") toggle:** adds back a large search space.
- **Lesson:** the math is unbreakable but people are not. Never photograph, type or share your seed.

### 6. Challenge
- A toy wallet built from a fake seed that the page generates. The player gets 10 of 12 words and recovers the rest in the browser.
- Then show that with 9 known words (2048³ ≈ 8.6B guesses) the browser is too slow.
- The player experiences the boundary between feasible and infeasible firsthand.

---

## Guardrails
- All seeds are generated locally and labeled as fake. No real addresses.
- No network access: no blockchain queries and no balance lookups.
- The recovery demo works only on the page's own toy wallet and is capped in size and run time.
- Visuals are hand-made: no AI-generated images or audio (challenge rule).

---

## Tech
- Vanilla JS or Svelte, with SVG/canvas for the visualizations.
- [`@scure/bip39`](https://github.com/paulmillr/scure-bip39) and [`@scure/bip32`](https://github.com/paulmillr/scure-bip32): small, audited libraries that include the official wordlist.
- Web Crypto `SubtleCrypto` for SHA-256 and PBKDF2, with real per-guess timings.
- Measure the player's own guesses per second live, then extrapolate to a GPU and to the whole planet. Real numbers make the point land harder.
- Deploy: Vercel, Netlify or GitHub Pages.

---

## Effort
| Phase | Scope | Estimate |
|---|---|---|
| 1 | Levels 1–4 | 1 weekend |
| 2 | Levels 5–6 and polish | 1 weekend |

Works solo. For a team of 2, split the visuals and the crypto logic.
