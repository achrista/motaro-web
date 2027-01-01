// Runs the worker locally against a stand-in for the Anthropic API and for the web site. Costs nothing and needs no key. Usage: npm test
import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { readFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import assert from 'node:assert/strict';
const seen = []; let mode = 'ok';
const fake = createServer((q, r) => {
  if (q.url.endsWith('/hilfe/hilfe.json')) return r.end(readFileSync(new URL('../../docs/hilfe/hilfe.json', import.meta.url)));
  let b = ''; q.on('data', d => b += d).on('end', () => {
    seen.push({ body: JSON.parse(b), headers: q.headers });
    if (mode === 'down') { r.writeHead(500, { 'Content-Type': 'application/json' }); return r.end('{"type":"error","error":{"type":"api_error","message":"x"}}'); }
    r.writeHead(200, { 'Content-Type': 'text/event-stream' }); const send = (type, x) => r.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`);
    send('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, usage: { input_tokens: 9, output_tokens: 1 } } });
    send('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    for (const text of ['1. Öffne **Prüfen**.\n', '2. Klicke auf **Zurückziehen und weiterarbeiten**.\n', 'Mehr: [[freigabe]]']) send('content_block_delta', { index: 0, delta: { type: 'text_delta', text } });
    send('content_block_stop', { index: 0 }); send('message_delta', { delta: { stop_reason: mode === 'long' ? 'max_tokens' : 'end_turn' }, usage: { output_tokens: 30 } }); send('message_stop', {}); r.end();
  });
}).listen(8791);
const worker = spawn('npx', ['wrangler', 'dev', '--port', '8790', '--persist-to', mkdtempSync(tmpdir() + '/motaro-'), '--var', 'SITE:http://127.0.0.1:8791', '--var', 'ANTHROPIC_BASE_URL:http://127.0.0.1:8791', '--var', 'ANTHROPIC_API_KEY:test', '--var', 'ORIGINS:http://127.0.0.1:8792', '--var', 'DAILY_LIMIT:5'], { cwd: new URL('..', import.meta.url), env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true });
let log = ''; worker.stdout.on('data', d => log += d); worker.stderr.on('data', d => log += d);
const stop = code => { try { process.kill(-worker.pid); } catch { } fake.close(); process.exit(code); };
const ask = (body, more = {}) => fetch('http://127.0.0.1:8790', { method: 'POST', headers: { Origin: 'http://127.0.0.1:8792', 'Content-Type': 'application/json', ...more }, body: JSON.stringify(body) });
const one = text => ({ talk: [{ role: 'user', text }] }), lines = async r => (await r.text()).trim().split('\n').map(x => JSON.parse(x));
try {
  for (let i = 0; !log.includes('Ready on'); i++) { if (i > 80) throw Error('worker did not start'); await new Promise(r => setTimeout(r, 500)); }
  assert.equal((await ask(one('x'), { Origin: 'https://evil.example' })).status, 403);
  for (const bad of [null, {}, { talk: [] }, one(''), one('x'.repeat(601)), { talk: [{ role: 'assistant', text: 'x' }] }, { talk: [{ role: 'system', text: 'x' }] }, { talk: [{ role: 'user', text: 5 }] }]) assert.equal((await ask(bad)).status, 400);
  assert.equal(seen.length, 0, 'refused requests must not cost anything');
  let r = await ask({ ...one('Warum ist alles gesperrt?'), place: 'check' }), l = await lines(r); assert.equal(r.status, 200); assert.deepEqual(l.at(-1), { done: true }); assert.match(l.map(x => x.t ?? '').join(''), /Öffne \*\*Prüfen\*\*/);
  const b = seen[0].body; assert.equal(b.model, 'claude-opus-5-6'); assert.equal(b.fallbacks, 'default'); assert.match(seen[0].headers['anthropic-beta'], /server-side-fallback/); assert.match(b.system[0].text, /kennung="freigabe"/); assert.match(b.messages[0].content, /geöffnet in Motaro: Prüfen/);
  await lines(await ask({ talk: [{ role: 'user', text: 'a?' }, { role: 'assistant', text: 'b' }, { role: 'user', text: 'c?' }], place: 'constructor' })); assert.deepEqual(seen[1].body.messages.map(m => m.content), ['a?', 'b', 'c?']); assert.equal(seen[1].body.system[0].text, b.system[0].text, 'the cached part must not change');
  mode = 'long'; assert.deepEqual((await lines(await ask(one('lang')))).at(-1), { error: 'cut' }); mode = 'down'; assert.deepEqual((await lines(await ask(one('aus')))).at(-1), { error: 'unavailable' }); mode = 'ok';
  await lines(await ask(one('fünf'))); r = await ask(one('sechs')); assert.equal(r.status, 429); assert.equal((await r.json()).error, 'day'); r = await ask(one('sieben')); assert.equal((await r.json()).error, 'busy');
  assert(!log.includes('gesperrt?'), 'questions must not be logged'); console.log('all passed'); stop(0);
} catch (e) { console.log(e.message, '\n', log.slice(-2500)); stop(1); }
