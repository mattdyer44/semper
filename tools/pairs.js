// Counts the shared and different words in each pair of paragraphs, and writes them into references/pairs.json. Run: node tools/pairs.js
const fs = require('fs'), dir = __dirname + '/../'; global.Semper = {}; const compare = require(dir + 'confessions.js');
const read = n => JSON.parse(fs.readFileSync(dir + 'references/' + n + '.json')), A = read('1689'), B = read('westminster'), P = read('pairs'), n = t => t.split(' ').length;
for (const p of P) p.s = p.r.map(([x, y]) => { const t = [0, 0, 0]; for (const [k, w] of compare(x.map(i => A[p.a - 1].p[i - 1]).join(' '), y.map(i => B[p.b - 1].p[i - 1]).join(' '))) t[k] += n(w); return t; });
fs.writeFileSync(dir + 'references/pairs.json', JSON.stringify(P));
for (const p of P) { const t = p.s.reduce((a, b) => a.map((v, i) => v + b[i])); console.log(p.a, p.b, t.join(' '), (2 * t[0] / (2 * t[0] + t[1] + t[2])).toFixed(2), p.s.map(([s, a, b]) => (2 * s / (2 * s + a + b)).toFixed(2)).join(' ')); }
