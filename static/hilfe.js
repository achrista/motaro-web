// Help: finds articles in the browser while typing. With an address in `ai`, a question that is sent is answered by the AI service in server/.
const fold = s => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
const stop = new Set('wie was wo wer warum wieso ist sind ich du man kann das die der den dem ein eine einen einer mir mein meine in im an am zu zum zur auf aus mit und oder von fur nicht es geht mache macht bekomme finde gibt eigentlich bitte motaro'.split(' '));
const stem = w => w.length > 5 ? w.replace(/(en|er|es|e|n|s|t)$/, '') : w;
const words = s => fold(s).split(/[^a-z0-9§]+/).filter(w => w.length > 1);
export function search(articles, question) {
  const q = [...new Set(words(question).filter(w => !stop.has(w)).map(stem))]; if (!q.length) return [];
  const count = (text, w) => words(text).reduce((n, x) => n + (stem(x) === w ? 1 : w.length > 2 && x.startsWith(w) ? .7 : w.length > 4 && x.includes(w) ? .4 : 0), 0);
  return articles.map(a => {
    let score = 0, hits = 0; for (const w of q) { const s = 6 * Math.min(1, count(a.title, w)) + 4 * Math.min(1, count(a.words ?? '', w)) + Math.min(2, .5 * count(a.text, w)); if (s) hits++; score += s; }
    return { a, score: score * hits / q.length };
  }).filter(x => x.score > .8).sort((x, y) => y.score - x.score).slice(0, 5).map(x => x.a);
}
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), text == null ? {} : { textContent: text }, props);

// Answers come as text with **bold**, lists and [[slug]]. Everything is set as text, never as markup.
export function render(box, text, articles, up) {
  const inline = (to, s) => s.split(/(\*\*[^*]+\*\*|\[\[[a-z0-9-]+\]\])/).forEach(p => {
    const a = p.startsWith('[[') && articles.find(x => x.slug === p.slice(2, -2));
    if (a) to.append(el('a', a.title, { href: `${up}hilfe/${a.slug}/` })); else if (p.startsWith('**') && p.length > 4) to.append(el('b', p.slice(2, -2))); else if (!p.startsWith('[[')) to.append(p);
  });
  box.replaceChildren(); let list = null;
  for (const l of text.split('\n')) {
    const m = l.match(/^\s*(\d+\.|-)\s+(.*)/); if (!l.trim()) continue;
    if (!m) { list = null; const p = el('p'); inline(p, l.replace(/^#+ /, '')); box.append(p); continue; }
    const tag = m[1] === '-' ? 'ul' : 'ol'; if (list?.localName !== tag) box.append(list = el(tag, null, tag === 'ol' ? { start: parseInt(m[1]) } : {})); const li = el('li'); inline(li, m[2]); list.append(li);
  }
}

export async function help({ up, ai }) {
  const form = document.getElementById('ask'), field = document.getElementById('question'), box = document.getElementById('answer'), button = form.querySelector('div button');
  const loading = fetch(up + 'hilfe/hilfe.json').then(r => r.ok ? r.json() : Promise.reject(r.status)); loading.catch(() => { }); let talk = [], busy = false;
  const results = (found, title) => { const d = el('div', null, { className: 'found' }); d.append(el('h3', title)); const ul = el('ul'); for (const a of found) { const li = el('li'); li.append(el('a', a.title, { href: `${up}hilfe/${a.slug}/` }), el('span', (a.text.split('\n').find(l => l.length > 40 && !l.startsWith('|')) ?? '').replace(/^(\d+\.|-) /, ''))); ul.append(li); } d.append(ul); return d; };
  const find = async () => {
    if (busy || talk.length) return; const q = field.value.trim(); if (q.length < 3) { box.hidden = true; return; }
    const all = await loading.catch(() => null); if (busy || talk.length || field.value.trim() !== q) return;
    const found = all ? search(all, q) : []; box.hidden = false;
    box.replaceChildren(found.length ? results(found, 'Passende Anleitungen') : el('p', !all ? 'Die Hilfe lässt sich gerade nicht laden. Lade die Seite neu.' : ai ? 'Keine Anleitung mit diesen Wörtern. Schick die Frage ab, dann antwortet die KI.' : 'Nichts gefunden. Versuche es mit weniger oder anderen Wörtern.'));
  };
  const send = async () => {
    const q = field.value.trim(); if (busy || q.length < 3) return; if (!ai) return find();
    busy = true; button.disabled = true; field.value = ''; if (!talk.length) box.replaceChildren(); box.hidden = false; box.querySelector('.found')?.remove();
    const all = await loading.catch(() => []), turn = el('div', null, { className: 'turn' }), out = el('div', null, { className: 'text' }); out.append(el('p', 'Motaro-Hilfe liest nach …', { className: 'wait' })); turn.append(el('p', q, { className: 'mine' }), out); box.append(turn); turn.scrollIntoView({ block: 'nearest' });
    let text = '', problem = '';
    try {
      const r = await fetch(ai, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ talk: [...talk, { role: 'user', text: q }].slice(-7), place: new URLSearchParams(location.search).get('ort') ?? '' }), signal: AbortSignal.timeout(90000) });
      if (!r.ok) problem = (await r.json().catch(() => ({}))).error ?? 'unavailable';
      else {
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '', done = false;
        for (let x; !(x = await reader.read()).done;) { const lines = (rest + x.value).split('\n'); rest = lines.pop(); for (const l of lines) { const m = JSON.parse(l); if (m.t) { text += m.t; render(out, text, all, up); } if (m.error) problem = m.error; if (m.done) done = true; } }
        if (!done && !problem) problem = 'cut';
      }
    } catch { problem ||= 'unavailable'; }
    if (problem) {
      const say = { busy: 'Das waren viele Fragen kurz hintereinander. Warte bitte eine Minute.', day: 'Für heute sind alle KI-Antworten verbraucht. Morgen geht es weiter.', cut: 'Die Antwort ist nicht vollständig.' }[problem] ?? 'Die KI-Hilfe antwortet gerade nicht.';
      if (!text) out.replaceChildren(); out.append(el('p', say, { className: 'problem' })); const found = search(all, q); if (found.length) out.append(results(found, 'Diese Anleitungen passen'));
    } else talk = [...talk, { role: 'user', text: q }, { role: 'assistant', text }].slice(-6);
    busy = false; button.disabled = false; field.placeholder = 'Nachfragen'; field.focus({ preventScroll: true });
  };
  if (ai) form.append(el('p', 'Antworten kommen von einer KI und können falsch sein. Deine Frage geht dafür an Anthropic in den USA. Gib keine Namen oder Preise ein.', { className: 'note' }));
  field.addEventListener('input', find); form.addEventListener('submit', e => { e.preventDefault(); send(); });
  for (const b of document.querySelectorAll('.q')) b.addEventListener('click', () => { field.value = b.textContent; send(); });
  const start = new URLSearchParams(location.search).get('frage'); if (start) { field.value = start.slice(0, field.maxLength); send(); }
}
