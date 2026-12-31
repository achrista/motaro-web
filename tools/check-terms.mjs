// Checks that every bold label in the help exists in Motaro's user interface.
// Usage: node tools/check-terms.mjs <path to Texts.de.txt of Motaro>. Bold words that are no labels are listed in `prose`.
import { readFileSync, readdirSync } from 'node:fs';
const ui = readFileSync(process.argv[2], 'utf8').split('\n').filter(l => l.includes('|') && !l.startsWith('#')).map(l => l.slice(l.indexOf('|') + 1).trim());
const known = new Set(ui), prose = new Set(readFileSync(new URL('./prose.txt', import.meta.url), 'utf8').split('\n').map(x => x.trim()));
// "+ Position in …" stands for the label "+ Position in {0}"
const fits = t => known.has(t) || prose.has(t) || t.endsWith('…') && ui.some(u => u.startsWith(t.slice(0, -1)));
let bad = 0;
for (const f of readdirSync('content/hilfe')) for (const [, t] of readFileSync('content/hilfe/' + f, 'utf8').matchAll(/\*\*(.+?)\*\*/g)) if (!fits(t.replace(/[:.]$/, ''))) { bad++; console.log(f + ': ' + t); }
console.log(bad ? bad + ' unknown labels' : 'all labels exist'); process.exit(bad ? 1 : 0);
