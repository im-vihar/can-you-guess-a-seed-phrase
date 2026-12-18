// A few workers sharing one job. The page uses this for the speed test and the challenge.

export const THREADS = Math.max(1, Math.min(navigator.hardwareConcurrency || 4, 8));

const spawn = () =>
  new Worker(new URL('./guess.worker.js', import.meta.url), { type: 'module' });

let measured = null;

/** Real guesses per second on this device, across all threads. Cached after the first run. */
export function measureSpeed(ms = 1500) {
  if (measured) return measured;
  measured = new Promise((resolve) => {
    const workers = Array.from({ length: THREADS }, spawn);
    let total = 0;
    let left = workers.length;
    for (const w of workers) {
      w.onmessage = ({ data }) => {
        total += data.count / (data.ms / 1000);
        w.terminate();
        if (--left === 0) resolve(total);
      };
      w.postMessage({ type: 'bench', ms });
    }
  });
  return measured;
}

/**
 * Search the missing words of a toy phrase.
 * known: 12 word indices (values at missing positions are ignored)
 * missing: positions to search, e.g. [3, 11]
 * target: hash160 of the toy wallet's address
 * Returns { done: Promise<{found, combos, tested, ms}>, stop() }.
 */
export function searchMissing({ known, missing, target, passphrase = '' }, onProgress) {
  const workers = Array.from({ length: THREADS }, spawn);
  const per = workers.map(() => ({ combos: 0, tested: 0 }));
  const start = performance.now();
  let finish;
  const done = new Promise((r) => (finish = r));
  let left = workers.length;
  let over = false;

  const sum = () =>
    per.reduce((a, p) => ({ combos: a.combos + p.combos, tested: a.tested + p.tested }), {
      combos: 0,
      tested: 0,
    });

  const end = (found) => {
    if (over) return;
    over = true;
    workers.forEach((w) => w.terminate());
    finish({ found, ...sum(), ms: performance.now() - start });
  };

  const step = Math.ceil(2048 / workers.length);
  workers.forEach((w, i) => {
    w.onmessage = ({ data }) => {
      per[i] = { combos: data.combos, tested: data.tested };
      if (data.type === 'progress') onProgress?.({ ...sum(), ms: performance.now() - start });
      else if (data.type === 'found') end(data.indices);
      else if (data.type === 'done' && --left === 0) end(null);
    };
    w.postMessage({
      type: 'search',
      known,
      missing,
      target,
      passphrase,
      slice: [i * step, Math.min(2048, (i + 1) * step)],
    });
  });

  return { done, stop: () => end(null) };
}
