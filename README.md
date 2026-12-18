# Can you guess a crypto wallet?

An explorable for Hack Club Explorables. See `PLAN.md` for the idea.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
npm run preview  # serve dist/ locally to check the build
```

## Hosting

`dist/` is a plain static site. Upload it to GitHub Pages, Netlify, Vercel or Cloudflare Pages.

- Links are relative (`base: './'` in `vite.config.js`), so it works at a domain root or in a subfolder.
- It has to be served over HTTPS or from localhost. The page uses Web Crypto, which browsers only allow on secure pages.
- Opening `dist/index.html` straight from disk (`file://`) won't work, because browsers block module scripts and workers there. Use `npm run preview`.

## Where things live

| File | What it does |
|---|---|
| `index.html` | All the writing. Each section has a `.toy` box that JS fills in. |
| `src/style.css` | Plain styles: colours, boxes, layout. |
| `src/levels/hero.js` | The word card at the top |
| `src/levels/guessone.js` | Warm-up: guess one hidden word |
| `src/levels/words.js` | 1: words as 11-bit numbers |
| `src/levels/coins.js` | 1b: make a word from 11 coin flips |
| `src/levels/checksum.js` | 2: the 2048-square checksum grid |
| `src/levels/chain.js` | 3: phrase to seed to keys to address |
| `src/levels/race.js` | 4: speed test, time estimates, size bars. Speed presets are in `SPEEDS`. |
| `src/levels/people.js` | 5: leaked words, shuffled order, passphrase |
| `src/levels/challenge.js` | 6: recover 1, 2 or 3 blanks of a practice wallet |
| `src/levels/quiz.js` | Quiz at the end. Questions are in `QUESTIONS`. |
| `src/lib/bip.js` | BIP-39 / BIP-32 helpers (checksum, valid last words, address) |
| `src/lib/guess.worker.js` | The real guessing loop, run in Web Workers |
| `src/lib/pool.js` | Splits work across CPU cores |
| `src/lib/state.js` | The phrase shared by the top card and sections 1 to 3 |

## Guardrails

- Every phrase is generated in the browser and holds no money.
- No network calls after the page loads. Nothing is fetched from other sites.
- The search in section 6 only targets the page's own practice wallet and stops itself.
