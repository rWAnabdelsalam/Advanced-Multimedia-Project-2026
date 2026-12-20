// Python's difflib.SequenceMatcher(None, a, b).ratio(), written in JavaScript (used by names.js).
// ratio = 2 * (characters in matching blocks) / (len(a) + len(b)).

// Input: strings and the ranges to search. Output: [i, j, size] of the longest common block
// (earliest one on ties, exactly like Python).
function longest(a, b, alo, ahi, blo, bhi, b2j) {
  let besti = alo, bestj = blo, bestsize = 0, j2len = new Map();
  for (let i = alo; i < ahi; i++) {
    const next = new Map();
    for (const j of b2j.get(a[i]) || []) {
      if (j < blo) continue;
      if (j >= bhi) break;
      const k = (j2len.get(j - 1) || 0) + 1;
      next.set(j, k);
      if (k > bestsize) [besti, bestj, bestsize] = [i - k + 1, j - k + 1, k];
    }
    j2len = next;
  }
  return [besti, bestj, bestsize];
}

// Input: two strings. Output: similarity from 0 to 1.
export function ratio(a, b) {
  if (!a.length && !b.length) return 1;
  const b2j = new Map();
  [...b].forEach((ch, j) => b2j.set(ch, [...(b2j.get(ch) || []), j]));
  let matches = 0;
  const queue = [[0, a.length, 0, b.length]];
  while (queue.length) {
    const [alo, ahi, blo, bhi] = queue.pop();
    const [i, j, k] = longest(a, b, alo, ahi, blo, bhi, b2j);
    if (k) {
      matches += k;
      if (alo < i && blo < j) queue.push([alo, i, blo, j]);
      if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
    }
  }
  return (2 * matches) / (a.length + b.length);
}
