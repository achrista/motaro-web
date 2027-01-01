// Builds the static site into docs/, which GitHub Pages serves. No dependencies. Usage: node build.mjs
// Help articles are Markdown in content/hilfe. They become pages, the index of the local search and hilfe.json, which the AI help and later Motaro itself read.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from 'node:fs';
const site = JSON.parse(readFileSync('site.json', 'utf8')), out = 'docs/';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const groups = ['Einstieg', 'Kalkulieren', 'Preis', 'Angebot', 'Abrechnung', 'Projekte', 'Betrieb'];
const order = ['erste-kalkulation', 'hilfe-benutzen', 'ansichten', 'begriffe', 'titel-und-positionen', 'unterpositionen-und-leistung', 'kostenzeilen', 'kostenzeilen-uebernehmen', 'positionen-kopieren', 'masse-und-formeln', 'massenberechnung', 'ekt-kosten', 'mehrverbrauch-und-auslastung', 'termine-und-kalender', 'zuschlaege', 'umlagen-und-bgk', 'preisbildung', 'deckungsbeitraege', 'mengenvergleich', 'luecken-und-pruefen', 'freigabe', 'angebot-pdf', 'gaeb-schreiben', 'formblaetter', 'listen', 'auftrag-und-aufmass', 'stundenlohn', 'nachtraege', 'rahmenvertrag', 'auftrag-vergleichen', 'abschlagsrechnung', 'schlussrechnung', 'baustrom-versicherung', 'lv-einlesen', 'projekte-und-varianten', 'status', 'auftragskalkulation', 'ekt-katalog', 'kontakte', 'unterlagen-mit-ki', 'anmeldung', 'gemeinsam-arbeiten', 'benutzer-und-rechte', 'sicherung'];

const articles = readdirSync('content/hilfe').map(f => {
  const [, head, text] = readFileSync('content/hilfe/' + f, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/), a = { slug: f.slice(0, -3), text: text.trim() };
  for (const l of head.split('\n')) a[l.slice(0, l.indexOf(':'))] = l.slice(l.indexOf(':') + 1).trim();
  if (!groups.includes(a.group) || !order.includes(a.slug)) throw Error(f + ': group or order is missing');
  return a;
}).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
const bySlug = Object.fromEntries(articles.map(a => [a.slug, a]));

// The part of Markdown the help uses: headings, lists, tables, quotes, pictures, bold, code and links to other articles as [[slug]]
let app = false; // the same text for the help inside Motaro: without pictures, links open there
const inline = s => esc(s).replace(/`(.+?)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[(.+?)\]\]/g, (_, x) => {
  if (!bySlug[x]) throw Error('unknown article ' + x); return `<a href="${app ? `#" data-help="${x}` : `../${x}/`}">${esc(bySlug[x].title)}</a>`;
});
const id = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const markdown = text => text.split(/\n{2,}/).map(b => {
  const l = b.split('\n'), items = re => l.map(x => `<li>${inline(x.replace(re, ''))}</li>`).join('');
  let m; if (m = b.match(/^## (.+)/)) return `<h2 id="${id(m[1])}">${inline(m[1])}</h2>`;
  if (m = b.match(/^!\[(.*)\]\((.+)\)$/)) return app ? '' : `<figure><a href="../../bilder/${m[2]}"><img src="../../bilder/${m[2]}" alt="${esc(m[1])}" loading="lazy" width="1440" height="860"></a><figcaption>${esc(m[1])}. Beispiel mit erfundenen Zahlen.</figcaption></figure>`;
  if (/^\d+\. /.test(b)) return `<ol>${items(/^\d+\. /)}</ol>`; if (/^- /.test(b)) return `<ul>${items(/^- /)}</ul>`;
  if (/^> /.test(b)) return `<blockquote>${inline(b.replace(/^> /gm, ''))}</blockquote>`;
  if (/^\|/.test(b)) { const row = (x, t) => '<tr>' + x.slice(1, -1).split('|').map(c => `<${t}>${inline(c.trim())}</${t}>`).join('') + '</tr>'; return `<div class="scroll"><table><thead>${row(l[0], 'th')}</thead><tbody>${l.slice(2).map(x => row(x, 'td')).join('')}</tbody></table></div>`; }
  return `<p>${inline(b.replace(/\n/g, ' '))}</p>`;
}).join('\n');
const plain = s => s.replace(/!\[.*?\]\(.*?\)/g, '').replace(/\*\*|`|^#+ |^> /gm, '').replace(/\[\[(.+?)\]\]/g, (_, x) => bySlug[x].title);

const page = ({ path, title, desc, body, script = '', cls = '', index = true }) => {
  const up = '../'.repeat(path.split('/').length - 1), here = p => path.startsWith(p) ? ' aria-current="page"' : '';
  const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${index ? `<link rel="canonical" href="${site.url}/${path}">` : '<meta name="robots" content="noindex">'}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${site.url}/bilder/kalkulation-klein.webp">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml"><link rel="preload" href="${up}fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${up}style.css"></head>
<body class="${cls}"><a class="skip" href="#inhalt">Zum Inhalt</a>
<header class="top"><a class="product" href="${up || './'}"><img src="${up}icon.svg" alt="" width="36" height="36">Motaro</a><nav aria-label="Seiten"><a href="${up || './'}#funktionen">Funktionen</a><a href="${up}hilfe/"${here('hilfe/')}>Hilfe</a></nav></header>
<main id="inhalt">${body}</main>
<footer class="band"><p><b>Motaro</b><br>Baukalkulation für den Tiefbau</p><nav aria-label="Rechtliches"><a href="${up}hilfe/">Hilfe</a><a href="${up}impressum/">Impressum</a><a href="${up}datenschutz/">Datenschutz</a></nav></footer>
${script}</body></html>`;
  mkdirSync(out + path, { recursive: true }); writeFileSync(out + path + 'index.html', html);
};
const ask = (up, more = '') => `<form class="ask" id="ask" role="search"><label for="question">Wobei hängst du gerade?</label><div><input id="question" name="frage" maxlength="${site.maxQuestion}" autocomplete="off" enterkeyhint="search" placeholder="Zum Beispiel: Wie kopiere ich Kostenzeilen?"><button>${site.ai ? 'Fragen' : 'Suchen'}</button></div>${more}</form>
<div id="answer" aria-live="polite" hidden></div>`;
const askScript = up => `<script type="module">import{help}from'${up}hilfe.js';help(${JSON.stringify({ up, ai: site.ai })})</script>`;

// GitHub writes the custom domain into docs/CNAME, a rebuild must not lose it.
let domain = null; try { domain = readFileSync(out + 'CNAME'); } catch { /* no custom domain */ }
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
if (domain) writeFileSync(out + 'CNAME', domain);
cpSync('static', out, { recursive: true }); cpSync('content/bilder', out + 'bilder', { recursive: true }); writeFileSync(out + '.nojekyll', '');
page({ path: '', title: 'Motaro: Baukalkulation für den Tiefbau', desc: 'Motaro kalkuliert aus Leistung, Personen und Geräten. LV als GAEB-Datei einlesen, Preis durchspielen, prüfen und Angebot schreiben.', cls: 'home', body: readFileSync('content/start.html', 'utf8'), script: '<script type="module" src="rechnen.js"></script>' });
page({
  path: 'hilfe/', title: 'Hilfe zu Motaro', desc: 'Antworten und Anleitungen zur Bedienung von Motaro.', cls: 'help', script: askScript('../'),
  body: `<section class="band dark question"><h1>Hilfe</h1>${ask('../', '<p class="try">Oft gefragt: ' + ['Wie übernehme ich Kostenzeilen?', 'Warum ist die Kalkulation gesperrt?', 'Was ist eine Lücke?'].map(q => `<button type="button" class="q">${q}</button>`).join(' ') + '</p>')}</section>
<section class="band topics">${groups.map(g => `<div><h2>${g}</h2><ul>${articles.filter(a => a.group === g).map(a => `<li><a href="${a.slug}/">${esc(a.title)}</a></li>`).join('')}</ul></div>`).join('')}</section>`
});
for (const a of articles) page({
  path: `hilfe/${a.slug}/`, title: a.title + ' · Motaro Hilfe', desc: plain(a.text).replace(/\s+/g, ' ').slice(0, 150), cls: 'help', script: askScript('../../'),
  body: `<div class="band article"><article><p class="crumb"><a href="../">Hilfe</a> / ${a.group}</p><h1>${esc(a.title).replace('Ausschreibungsunterlagen', 'Ausschreibungs&shy;unterlagen')}</h1>${markdown(a.text)}</article>
<aside><h2>${a.group}</h2><ul>${articles.filter(x => x.group === a.group).map(x => `<li><a href="../${x.slug}/"${x === a ? ' aria-current="page"' : ''}>${esc(x.title)}</a></li>`).join('')}</ul></aside></div>
<section class="band question soft"><h2>Nicht das Richtige?</h2>${ask('../../')}</section>`
});
for (const p of ['impressum', 'datenschutz']) { let t = readFileSync(`content/${p}.html`, 'utf8'); if (!site.ai) t = t.replace(/<!--AI-->[\s\S]*<!--\/AI-->/, ''); page({ path: p + '/', title: (p === 'impressum' ? 'Impressum' : 'Datenschutz') + ' · Motaro', desc: 'Rechtliche Angaben zu dieser Webseite.', body: `<article class="band legal">${t}</article>`, index: false }); }
app = true;
writeFileSync(out + 'hilfe/hilfe.json', JSON.stringify(articles.map(({ slug, title, group, place = '', part = '', words, text }) => ({ slug, title, group, place, part, words, text: plain(text), html: markdown(text) }))));
writeFileSync(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'hilfe/', ...articles.map(a => `hilfe/${a.slug}/`)].map(p => `<url><loc>${site.url}/${p}</loc></url>`).join('')}</urlset>`);
console.log(articles.length + ' articles built');
