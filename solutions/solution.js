'use strict';

function solve(d, I, V, R) {
  const n = d.length;
  const green = (i, a) => {
    // primer instante >= a en que el semaforo i esta en verde
    if (a <= I[i]) return I[i];
    const C = V[i] + R[i];
    const ph = ((a - I[i]) % C + C) % C;
    return ph < V[i] ? a : a - ph + C;
  };
  // vehiculo ideal
  const T = new Array(n).fill(0), waited = new Array(n).fill(false);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = green(i, prev);
    T[i] = t; waited[i] = t > prev; prev = t;
  }
  if (!waited.some(Boolean)) return null;
  // property monotona en s
  const prop = (s) => {
    let p = 0;
    for (let i = 0; i < n; i++) {
      const arr = p + d[i] / s;
      if (waited[i] && arr <= T[i]) return true;
      p = green(i, arr);
    }
    return false;
  };
  let hi = 1;
  while (!prop(hi)) { hi *= 2; if (hi > 1e19) return null; }
  let lo = 0;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (prop(m)) hi = m; else lo = m; }
  return hi;
}

const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
let idx = 0;
const T = data[idx++];
const out = [];
for (let t = 0; t < T; t++) {
  const n = data[idx++];
  const d = [], I = [], V = [], R = [];
  for (let i = 0; i < n; i++) { d.push(data[idx++]); I.push(data[idx++]); V.push(data[idx++]); R.push(data[idx++]); }
  const ans = solve(d, I, V, R);
  out.push(ans === null ? '-1' : ans.toFixed(9));
}
console.log(out.join('\n'));
