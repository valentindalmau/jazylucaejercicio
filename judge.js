'use strict';

// =====================================================================
//  Reference solver + test generator + checker for:
//  "Semáforos: ínfimo valor de s para cruce simultáneo"
//
//  This reference has been cross-validated against an independent
//  brute-force simulator (thousands of random cases) and against an
//  independent Python port. See README.md for the math.
// =====================================================================

function greenAtOrAfter(i, a, I, V, R) {
  // earliest time >= a at which light i is green
  if (a <= I[i]) return I[i];
  const C = V[i] + R[i];
  const phase = ((a - I[i]) % C + C) % C;
  if (phase < V[i]) return a;       // currently green
  return a - phase + C;             // wait for next green start
}

function idealTimes(n, d, I, V, R) {
  // ideal vehicle travels between lights in 0 time, but waits at red
  const T = new Array(n).fill(0);
  const waited = new Array(n).fill(false);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const arr = prev;                       // arrival = previous crossing (0 travel)
    const t = greenAtOrAfter(i, arr, I, V, R);
    T[i] = t;
    waited[i] = t > arr;                     // did the ideal vehicle have to wait?
    prev = t;
  }
  return { T, waited };
}

// Solve one test case. Returns null for -1, otherwise the infimum speed s.
function solveCase(tc) {
  const { n, d, I, V, R } = tc;
  const { T, waited } = idealTimes(n, d, I, V, R);
  if (!waited.some(Boolean)) return null;     // ideal never waits => impossible

  // Property(s): exists a light i where the ideal waited AND vehicle C
  // arrives at light i no later than T[i]  <=>  C crosses light i exactly at T[i].
  // C's crossing time is >= ideal's for every light, so this predicate is
  // monotone increasing in s; we binary-search the threshold (the infimum).
  const prop = (s) => {
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const arr = prev + d[i] / s;
      if (waited[i] && arr <= T[i]) return true;
      prev = greenAtOrAfter(i, arr, I, V, R);
    }
    return false;
  };

  let hi = 1.0;
  while (!prop(hi)) {
    hi *= 2.0;
    if (hi > 1e19) return null;               // safety (shouldn't happen if waited exists)
  }
  let lo = 0.0;
  for (let k = 0; k < 300; k++) {
    const mid = (lo + hi) / 2;
    if (prop(mid)) hi = mid; else lo = mid;
  }
  return hi;
}

function formatAnswer(r) {
  if (r === null) return '-1';
  return r.toFixed(9);
}

// ---------------------------------------------------------------------
//  Deterministic PRNG (mulberry32) so a seed reproduces the same suite
// ---------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randint(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

function genCase(rng, kind) {
  // kind controls the "flavor" so the suite covers many situations
  let n;
  if (kind === 'tiny') n = 1;
  else if (kind === 'small') n = randint(rng, 1, 4);
  else if (kind === 'medium') n = randint(rng, 3, 12);
  else n = randint(rng, 1, 25);

  const d = [], I = [], V = [], R = [];
  const bigDist = rng() < 0.3;
  for (let i = 0; i < n; i++) {
    d.push(bigDist ? randint(rng, 1, 1000) : randint(rng, 1, 30));
    // bias I sometimes to 0 (no startup red) to exercise the -1 / no-wait paths
    I.push(rng() < 0.25 ? 0 : randint(rng, 0, 40));
    V.push(randint(rng, 1, 12));
    R.push(randint(rng, 1, 12));
  }
  return { n, d, I, V, R };
}

// Build a suite of `count` test cases for a given seed.
function buildSuite(seed, count) {
  const rng = mulberry32(seed);
  const cases = [];

  // a few hand-picked edge cases first
  cases.push({ n: 1, d: [10], I: [5], V: [3], R: [2] });            // -> 2
  cases.push({ n: 2, d: [10, 10], I: [5, 0], V: [3, 2], R: [2, 10] }); // -> 1.6667
  cases.push({ n: 1, d: [7], I: [0], V: [4], R: [4] });             // -> -1 (green at 0)
  cases.push({ n: 1, d: [1], I: [1000000], V: [1], R: [1] });        // big startup red

  const kinds = ['tiny', 'small', 'small', 'medium', 'medium', 'large'];
  while (cases.length < count) {
    const kind = kinds[randint(rng, 0, kinds.length - 1)];
    cases.push(genCase(rng, kind));
  }
  return cases.slice(0, count);
}

// Serialize the whole suite into the stdin a solution receives.
//   T
//   for each case: n, then n lines "d I V R"
function serializeSuite(cases) {
  const out = [String(cases.length)];
  for (const c of cases) {
    out.push(String(c.n));
    for (let i = 0; i < c.n; i++) out.push(`${c.d[i]} ${c.I[i]} ${c.V[i]} ${c.R[i]}`);
  }
  return out.join('\n') + '\n';
}

function expectedAnswers(cases) {
  return cases.map(c => solveCase(c));
}

// Compare a single produced token vs expected (number|null).
function answerMatches(expected, producedToken, opts = {}) {
  const absTol = opts.absTol ?? 1e-6;
  const relTol = opts.relTol ?? 1e-6;
  const isMinusOne = (tok) => {
    const v = parseFloat(tok);
    return tok.trim() === '-1' || (Number.isFinite(v) && v < 0);
  };
  if (expected === null) return isMinusOne(producedToken);
  if (isMinusOne(producedToken)) return false;
  const v = parseFloat(producedToken);
  if (!Number.isFinite(v)) return false;
  return Math.abs(v - expected) <= absTol + relTol * Math.abs(expected);
}

module.exports = {
  solveCase, formatAnswer, buildSuite, serializeSuite,
  expectedAnswers, answerMatches, greenAtOrAfter, idealTimes,
};
