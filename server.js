'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, spawnSync } = require('child_process');
const {
  buildSuite, serializeSuite, expectedAnswers, answerMatches, formatAnswer,
} = require('./judge.js');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TMP = path.join(os.tmpdir(), 'semaforo-judge');
fs.mkdirSync(TMP, { recursive: true });

// ---- locate interpreters ------------------------------------------------
function which(cmd) {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8' });
  return r.status === 0 || r.stdout || r.stderr ? true : false;
}
const PYTHON = (function () {
  for (const c of ['python', 'python3', 'py']) {
    const r = spawnSync(c, ['--version'], { encoding: 'utf8' });
    if (r.status === 0) return c;
  }
  return null;
})();

// ---- run a child process feeding stdin, with timeout --------------------
function runProcess(cmd, args, input, timeoutMs) {
  return new Promise((resolve) => {
    let stdout = '', stderr = '', done = false;
    let child;
    try {
      child = spawn(cmd, args, { windowsHide: true });
    } catch (e) {
      return resolve({ ok: false, stdout: '', stderr: String(e), timedOut: false, spawnError: true });
    }
    const timer = setTimeout(() => {
      done = true;
      try { child.kill('SIGKILL'); } catch {}
      resolve({ ok: false, stdout, stderr, timedOut: true });
    }, timeoutMs);

    child.on('error', (e) => {
      if (done) return; done = true; clearTimeout(timer);
      resolve({ ok: false, stdout, stderr: String(e), timedOut: false, spawnError: true });
    });
    child.stdout.on('data', d => stdout += d);
    child.stderr.on('data', d => stderr += d);
    child.on('close', (code) => {
      if (done) return; done = true; clearTimeout(timer);
      resolve({ ok: code === 0, code, stdout, stderr, timedOut: false });
    });
    child.stdin.on('error', () => {}); // ignore EPIPE if child exits early
    child.stdin.write(input);
    child.stdin.end();
  });
}

// ---- judge endpoint -----------------------------------------------------
async function handleJudge(body, res) {
  let req;
  try { req = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'invalid JSON' }); }
  const { language, code } = req;
  const numTests = Math.max(1, Math.min(500, Number(req.numTests) || 100));
  const seed = (Number.isFinite(Number(req.seed)) ? Number(req.seed) : (Math.random() * 1e9 | 0)) >>> 0;
  if (!code || !code.trim()) return sendJson(res, 400, { error: 'empty code' });

  // build suite + expected answers
  const cases = buildSuite(seed, numTests);
  const stdinData = serializeSuite(cases);
  const expected = expectedAnswers(cases);

  // write code to temp file and pick interpreter
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  let file, cmd, args;
  if (language === 'python') {
    if (!PYTHON) return sendJson(res, 200, { error: 'Python no encontrado en este sistema. Instalá Python o usá JS/TS.' });
    file = path.join(TMP, id + '.py'); cmd = PYTHON; args = [file];
  } else if (language === 'javascript') {
    file = path.join(TMP, id + '.js'); cmd = process.execPath; args = [file];
  } else if (language === 'typescript') {
    file = path.join(TMP, id + '.ts'); cmd = process.execPath; args = ['--no-warnings', file];
  } else {
    return sendJson(res, 400, { error: 'language must be python | javascript | typescript' });
  }
  fs.writeFileSync(file, code);

  const started = Date.now();
  const result = await runProcess(cmd, args, stdinData, 15000);
  const elapsedMs = Date.now() - started;
  try { fs.unlinkSync(file); } catch {}

  if (result.spawnError) {
    return sendJson(res, 200, { error: `No se pudo ejecutar el intérprete (${cmd}): ${result.stderr}` });
  }
  if (result.timedOut) {
    return sendJson(res, 200, {
      verdict: 'TLE', seed, numTests, elapsedMs,
      message: 'Time Limit Exceeded (15s para las ' + numTests + ' pruebas).',
      stderr: result.stderr.slice(0, 4000),
    });
  }
  if (!result.ok) {
    return sendJson(res, 200, {
      verdict: 'RE', seed, numTests, elapsedMs,
      message: 'Runtime Error / Compile Error (exit code ' + result.code + ').',
      stderr: result.stderr.slice(0, 4000),
    });
  }

  // parse produced output: expect `numTests` tokens (one answer per case)
  const tokens = result.stdout.trim().length ? result.stdout.trim().split(/\s+/) : [];
  const details = [];
  let firstFail = null, passed = 0;
  for (let i = 0; i < cases.length; i++) {
    const exp = expected[i];
    const got = tokens[i] !== undefined ? tokens[i] : '<sin salida>';
    const ok = tokens[i] !== undefined && answerMatches(exp, tokens[i]);
    if (ok) passed++;
    else if (firstFail === null) firstFail = i;
    details.push({
      idx: i,
      input: caseToString(cases[i]),
      expected: formatAnswer(exp),
      got,
      ok,
    });
  }
  const wrongCount = tokens.length !== cases.length;
  const verdict = (passed === cases.length && !wrongCount) ? 'AC' : 'WA';

  sendJson(res, 200, {
    verdict, seed, numTests, elapsedMs,
    passed, total: cases.length,
    tokenCount: tokens.length,
    firstFail,
    failDetail: firstFail !== null ? details[firstFail] : null,
    sample: details.slice(0, 6),
    stderr: result.stderr.slice(0, 2000),
  });
}

function caseToString(c) {
  const lines = [String(c.n)];
  for (let i = 0; i < c.n; i++) lines.push(`${c.d[i]} ${c.I[i]} ${c.V[i]} ${c.R[i]}`);
  return lines.join('\n');
}

// ---- static + routing ---------------------------------------------------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function sendJson(res, code, obj) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(s);
}

function serveStatic(req, res) {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const fp = path.join(PUBLIC, path.normalize(rel).replace(/^(\.\.[\/\\])+/, ''));
  if (!fp.startsWith(PUBLIC)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/judge') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 5e6) req.destroy(); });
    req.on('end', () => handleJudge(body, res).catch(e => sendJson(res, 500, { error: String(e) })));
    return;
  }
  if (req.method === 'GET' && req.url === '/api/env') {
    return sendJson(res, 200, { python: !!PYTHON, pythonCmd: PYTHON, node: process.version });
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log('');
  console.log('  Verificador de Semáforos  ->  http://localhost:' + PORT);
  console.log('  Python: ' + (PYTHON ? PYTHON : 'NO detectado (JS/TS igualmente funcionan)'));
  console.log('  Node:   ' + process.version);
  console.log('');
});
