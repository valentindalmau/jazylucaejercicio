'use strict';

const $ = (id) => document.getElementById(id);

const EXAMPLES = {
  python: `import sys

def solve(d, I, V, R):
    n = len(d)

    def green_at_or_after(i, a):
        if a <= I[i]:
            return I[i]
        C = V[i] + R[i]
        ph = (a - I[i]) % C
        return a if ph < V[i] else a - ph + C

    # ideal vehicle crossing times (0 travel time, respects lights)
    T = [0.0] * n
    waited = [False] * n
    prev = 0.0
    for i in range(n):
        t = green_at_or_after(i, prev)
        T[i] = t
        waited[i] = t > prev
        prev = t

    if not any(waited):
        return None  # -1

    def prop(s):
        prev = 0.0
        for i in range(n):
            arr = prev + d[i] / s
            if waited[i] and arr <= T[i]:
                return True
            prev = green_at_or_after(i, arr)
        return False

    hi = 1.0
    while not prop(hi):
        hi *= 2.0
        if hi > 1e19:
            return None
    lo = 0.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if prop(mid):
            hi = mid
        else:
            lo = mid
    return hi

def main():
    data = sys.stdin.read().split()
    idx = 0
    T = int(data[idx]); idx += 1
    out = []
    for _ in range(T):
        n = int(data[idx]); idx += 1
        d = []; I = []; V = []; R = []
        for _ in range(n):
            d.append(int(data[idx])); I.append(int(data[idx+1]))
            V.append(int(data[idx+2])); R.append(int(data[idx+3])); idx += 4
        ans = solve(d, I, V, R)
        out.append("-1" if ans is None else "%.9f" % ans)
    print("\\n".join(out))

main()
`,
  javascript: `'use strict';

function solve(d, I, V, R) {
  const n = d.length;
  const green = (i, a) => {
    if (a <= I[i]) return I[i];
    const C = V[i] + R[i];
    const ph = ((a - I[i]) % C + C) % C;
    return ph < V[i] ? a : a - ph + C;
  };
  const T = new Array(n).fill(0), waited = new Array(n).fill(false);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = green(i, prev);
    T[i] = t; waited[i] = t > prev; prev = t;
  }
  if (!waited.some(Boolean)) return null;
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

const data = require('fs').readFileSync(0, 'utf8').split(/\\s+/).filter(Boolean).map(Number);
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
console.log(out.join('\\n'));
`,
  typescript: `'use strict';

function solve(d: number[], I: number[], V: number[], R: number[]): number | null {
  const n = d.length;
  const green = (i: number, a: number): number => {
    if (a <= I[i]) return I[i];
    const C = V[i] + R[i];
    const ph = ((a - I[i]) % C + C) % C;
    return ph < V[i] ? a : a - ph + C;
  };
  const T: number[] = new Array(n).fill(0);
  const waited: boolean[] = new Array(n).fill(false);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = green(i, prev);
    T[i] = t; waited[i] = t > prev; prev = t;
  }
  if (!waited.some(Boolean)) return null;
  const prop = (s: number): boolean => {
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

const data: number[] = require('fs').readFileSync(0, 'utf8').split(/\\s+/).filter(Boolean).map(Number);
let idx = 0;
const T = data[idx++];
const out: string[] = [];
for (let t = 0; t < T; t++) {
  const n = data[idx++];
  const d: number[] = [], I: number[] = [], V: number[] = [], R: number[] = [];
  for (let i = 0; i < n; i++) { d.push(data[idx++]); I.push(data[idx++]); V.push(data[idx++]); R.push(data[idx++]); }
  const ans = solve(d, I, V, R);
  out.push(ans === null ? '-1' : ans.toFixed(9));
}
console.log(out.join('\\n'));
`,
};

async function loadEnv() {
  try {
    const r = await fetch('/api/env');
    const e = await r.json();
    $('env').textContent =
      `Node ${e.node} · Python ${e.python ? '(' + e.pythonCmd + ') ✓' : 'no detectado ✗ (JS/TS funcionan igual)'}`;
  } catch {}
}

$('loadExample').onclick = () => {
  const lang = $('lang').value;
  $('code').value = EXAMPLES[lang];
};

$('lang').onchange = () => {
  // only swap the example if the editor currently holds one of the examples;
  // never overwrite the user's own code, and never auto-fill a blank editor
  const vals = Object.values(EXAMPLES);
  if (vals.includes($('code').value)) {
    $('code').value = EXAMPLES[$('lang').value];
  }
};

function esc(s){return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}

$('run').onclick = async () => {
  const btn = $('run');
  btn.disabled = true; btn.textContent = '⏳ Ejecutando...';
  $('resultPanel').style.display = 'none';
  try {
    const payload = {
      language: $('lang').value,
      code: $('code').value,
      numTests: Number($('numTests').value) || 100,
      seed: $('seed').value === '' ? undefined : Number($('seed').value),
    };
    const r = await fetch('/api/judge', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await r.json();
    render(data);
  } catch (e) {
    $('resultPanel').style.display = 'block';
    $('verdict').innerHTML = `<span class="badge b-RE">ERROR</span>`;
    $('summary').textContent = String(e);
  } finally {
    btn.disabled = false; btn.textContent = '▶ Verificar';
  }
};

function render(data) {
  $('resultPanel').style.display = 'block';
  $('failBox').innerHTML = '';
  $('sample').innerHTML = '';
  $('stderrBox').style.display = 'none';

  if (data.error) {
    $('verdict').innerHTML = `<span class="badge b-RE">ERROR</span>`;
    $('summary').textContent = data.error;
    return;
  }

  const v = data.verdict;
  $('verdict').innerHTML = `<span class="badge b-${v}">${v}</span>` +
    (v === 'AC' ? ' &nbsp;¡Todas las pruebas pasaron! 🎉' : '');
  $('summary').innerHTML =
    `seed <code>${data.seed}</code> · ${data.passed ?? 0}/${data.total ?? data.numTests} casos correctos · ` +
    `${data.elapsedMs} ms` +
    (data.tokenCount !== undefined && data.tokenCount !== data.total
      ? ` · ⚠ tu salida tiene ${data.tokenCount} valores, se esperaban ${data.total}` : '');

  if ((v === 'RE' || v === 'TLE') && data.message) {
    $('failBox').innerHTML = `<div class="fail"><h3>${v}</h3><pre>${esc(data.message)}</pre></div>`;
  }

  if (data.failDetail) {
    const f = data.failDetail;
    $('failBox').innerHTML = `
      <div class="fail">
        <h3>Primer caso que falla (#${f.idx + 1})</h3>
        <div class="grid">
          <div class="cell"><h4>Entrada</h4><pre>${esc(f.input)}</pre></div>
          <div class="cell"><h4>Esperado</h4><pre>${esc(f.expected)}</pre></div>
          <div class="cell"><h4>Tu salida</h4><pre>${esc(f.got)}</pre></div>
        </div>
      </div>`;
  }

  if (data.sample && data.sample.length) {
    let html = '<table><tr><th>#</th><th>Entrada</th><th>Esperado</th><th>Tu salida</th><th></th></tr>';
    for (const s of data.sample) {
      html += `<tr><td>${s.idx + 1}</td><td><pre>${esc(s.input)}</pre></td>` +
        `<td>${esc(s.expected)}</td><td>${esc(s.got)}</td>` +
        `<td class="${s.ok ? 'ok' : 'no'}">${s.ok ? '✓' : '✗'}</td></tr>`;
    }
    html += '</table>';
    $('sample').innerHTML = html;
  }

  if (data.stderr && data.stderr.trim()) {
    $('stderrBox').style.display = 'block';
    $('stderr').textContent = data.stderr;
  }
}

loadEnv();
// el editor arranca en blanco; usá "Cargar ejemplo correcto" si querés un ejemplo
