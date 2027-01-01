// The 1689 and Westminster confessions, one at a time or compared. The texts are in references/1689.json and references/westminster.json.
// references/pairs.json says which chapters and paragraphs go together: a and b are the chapters, r the paragraphs of each, and s how many words
// of each row are shared, only in the 1689 and only in Westminster. tools/pairs.js works out s, so run it after a change to any of the three.
{
const { $, el, show, back, extra, get, set } = Semper;
// Lines up two texts word by word: [[0 shared, 1 only in the first or 2 only in the second, words], …]. Capitals and punctuation don't count.
const compare = (x, y) => {
  const A = x.match(/\S+/g) || [], B = y.match(/\S+/g) || [], f = w => w.toLowerCase().replace(/[^a-z0-9]/g, ''), a = A.map(f), b = B.map(f), n = a.length, m = b.length, W = m + 1, L = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = a[i] === b[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
  let i = 0, j = 0, R = []; const put = (k, p, q) => { const r = R[R.length - 1]; if (r && r.k === k) { r.p.push(...p); r.q.push(...q); } else R.push({ k, p, q }); };
  while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) put(0, [A[i++]], [B[j++]]); else if (j >= m || i < n && L[(i + 1) * W + j] >= L[i * W + j + 1]) put(1, [A[i++]], []); else put(1, [], [B[j++]]); }
  // One or two shared words in the middle of a change are chance, and would only chop it up
  const S = []; R.forEach((r, k) => { const z = S[S.length - 1], t = R[k + 1]; if (!r.k && z?.k && t && r.p.length < 3 && z.p.length + z.q.length + t.p.length + t.q.length > 2 * r.p.length + 1) { z.p.push(...r.p); z.q.push(...r.q); } else if (r.k && z?.k) { z.p.push(...r.p); z.q.push(...r.q); } else S.push({ k: r.k, p: [...r.p], q: [...r.q] }); });
  return S.flatMap(r => r.k ? [...r.p.length ? [[1, r.p.join(' ')]] : [], ...r.q.length ? [[2, r.q.join(' ')]] : []] : [[0, r.p.join(' '), r.q.join(' ')]]);
};
if (typeof module !== 'undefined') module.exports = compare;
else {
const NAME = 'Confessions', ONE = '1689', TWO = 'Westminster', TABS = [['one', ONE], ['both', 'Compare'], ['two', TWO]];
let wait = null, asked = 0;
const file = f => fetch('references/' + f + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
const load = () => wait ||= Promise.all(['1689', 'westminster', 'pairs'].map(file)).catch(e => { wait = null; throw e; });
const link = (h, t, cls) => { const a = el('a', cls, t); a.href = '#' + h; return a; };
const icon = n => `<svg class="i"><use href="#s-${n}"/></svg>`;
const sum = r => r.reduce((t, x) => t.map((n, i) => n + x[i]), [0, 0, 0]);
const near = ([s, a, b]) => 2 * s / (2 * s + a + b); // how much of the two is shared, from 0 to 1
const say = (s, a, b) => !a ? 'Only in ' + TWO : !b ? 'Only in the ' + ONE : near(s) === 1 ? 'Same words' : near(s) > .9 ? 'Nearly the same' : near(s) > .55 ? 'Some changes' : 'Mostly different';
const list = (m, [A, B, P]) => {
  const d = el('div', 'bk'); d.append(link('references', '‹ References', 'pill')); m.append(d, el('h1', '', 'The two confessions'),
    el('p', '', 'The 1689 Baptist Confession was adapted from the Westminster Confession, so most of the words are the same. Open a chapter to read either one, or see what the Baptists kept and changed.'), key());
  P.forEach((p, i) => {
    const a = link('confessions-' + (i + 1), '', 'rd'), t = sum(p.s), n = t[0] + t[1] + t[2], s = el('span', '', (p.a ? A[p.a - 1] : B[p.b - 1]).t), bar = el('i', 'mix');
    bar.append(...t.map((x, k) => { const e = el('i', 'k' + k); e.style.flexGrow = x / n; return e; }).filter((e, k) => t[k])); bar.setAttribute('aria-hidden', 'true');
    s.append(el('small', '', say(t, p.a, p.b)), bar); a.append(s); a.insertAdjacentHTML('beforeend', icon('right')); m.append(a);
  });
};
const key = () => { const p = el('p', 'key'); p.append(el('span', '', 'In both'), el('span', 'k1', 'Only ' + ONE), el('span', 'k2', 'Only ' + TWO)); return p; };
const text = (ps, ns, cls) => ns.map(n => { const p = el('p', cls); p.append(el('sup', '', n), ps[n - 1]); return p; });
const marked = (D, side) => { // the compared words, with the differences in color. side: 1 or 2 for one column, or 0 for both together
  const p = el('p'); for (const [k, x, y] of D) if (!k || !side || k === side) { if (p.childNodes.length) p.append(' '); p.append(k ? el('span', 'k' + k, x) : side === 2 ? y : x); } return p;
};
const chapter = (m, [A, B, P], i) => {
  const p = P[i], a = p.a && A[p.a - 1], b = p.b && B[p.b - 1], d = el('div', 'bk'), h = el('h1'), sub = el('p', 'small'), T = el('div', 'tabs'), box = el('div');
  d.append(link('confessions', '‹ Chapters', 'pill')); m.append(d, h, sub, T, box); T.setAttribute('role', 'group'); T.setAttribute('aria-label', 'Which confession');
  const draw = mode => {
    const one = mode === 'one', two = mode === 'two', none = one && !a || two && !b; h.textContent = (two && b || a || b).t;
    sub.textContent = [a && !two && ONE + ', chapter ' + p.a, b && !one && TWO + ', chapter ' + p.b].filter(Boolean).join('. ') || (one ? 'Not in the ' + ONE : 'Not in ' + TWO);
    for (const t of T.children) t.setAttribute('aria-pressed', t.dataset.m === mode);
    box.className = 'c-' + mode; box.replaceChildren(); if (none) return box.append(el('p', '', one ? 'The Baptists left this chapter out. ' + TWO + ' has it.' : TWO + ' has no chapter like this one. The Baptists took it from the Savoy Declaration of 1658.'));
    if (mode === 'both' && a && b) box.append(key());
    const rows = p.r.map((r, k) => [r, k]); if (two) rows.sort((x, y) => (x[0][1][0] || 99) - (y[0][1][0] || 99));
    for (const [[x, y], k] of rows) {
      if (one && !x.length || two && !y.length) continue;
      const s = el('section'); s.dataset.r = k; box.append(s);
      if (one) { s.append(...text(a.p, x)); continue; } if (two) { s.append(...text(b.p, y)); continue; }
      const n = l => (l.length > 1 ? 'paragraphs ' : 'paragraph ') + l.join(' and '), c = el('h2'), up = t => t[0].toUpperCase() + t.slice(1);
      c.append(el('span', '', !y.length || !x.length || x.join() === y.join() ? up(n(x.length ? x : y)) : `${ONE}, ${n(x)}. ${TWO}, ${n(y)}`), el('small', '', say(p.s[k], x.length, y.length))); s.append(c);
      if (!x.length || !y.length) { const o = el('div', x.length ? 'col l' : 'col r'); o.append(...(x.length ? x : y).map(n => el('p', x.length ? 'k1' : 'k2', (x.length ? a : b).p[n - 1]))); s.append(o); continue; }
      const D = compare(x.map(n => a.p[n - 1]).join(' '), y.map(n => b.p[n - 1]).join(' ')), far = near(p.s[k]) <= .55, L = el('div', 'col l'), R = el('div', 'col r');
      L.append(el('small', '', ONE), marked(D, 1)); R.append(el('small', '', TWO), marked(D, 2)); if (!far) { const o = el('div', 'mer'); o.append(marked(D, 0)); s.append(o); } else s.classList.add('far'); s.append(L, R);
    }
  };
  for (const [k, t] of TABS) {
    const e = el('button', '', t); e.dataset.m = k; T.append(e);
    e.onclick = () => { // the paragraph being read stays where it is
      const s = [...box.querySelectorAll('section')].find(s => s.getBoundingClientRect().bottom > 130), y = s?.getBoundingClientRect().top, down = scrollY > 60; set('conf', k); draw(k);
      const z = s && down && box.querySelector(`[data-r="${s.dataset.r}"]`); if (z) scrollBy({ top: z.getBoundingClientRect().top - Math.max(y, 126), behavior: 'instant' });
    };
  }
  const v = get('conf', 'both'); draw(TABS.some(t => t[0] === v) ? v : 'both');
  const nav = el('div', 'pn'), name = q => (q.a ? A[q.a - 1] : B[q.b - 1]).t; if (i) nav.append(link('confessions-' + i, '‹ ' + name(P[i - 1]), 'pill')); if (P[i + 1]) nav.append(link('confessions-' + (i + 2), name(P[i + 1]) + ' ›', 'pill')); m.append(nav,
    el('p', 'small', 'Spelling is modernized. This is the Westminster Confession of 1647. American Presbyterians later revised a few parts, mainly on the civil government.'));
};
const page = async h => {
  const m = $('vPage'), mine = ++asked, box = document.createDocumentFragment(), i = +h.slice(12); show('page', NAME); m.className = 'dv ref conf'; m.replaceChildren(); document.title = NAME + ' | Semper';
  try { const F = await load(); if (!i) list(box, F); else if (F[2][i - 1]) chapter(box, F, i - 1); else { location.replace('#confessions'); return; } }
  catch (x) { console.error(x); box.replaceChildren(el('h1', '', NAME), el('p', '', 'This page didn’t load. Check your connection and try again.')); }
  if (mine !== asked || location.hash !== '#' + h) return;
  m.append(box); if (i) document.title = m.querySelector('h1').textContent + ' | Semper'; back();
};
extra.push({ view: 'confessions', route: h => { if (!/^confessions(-\d+)?$/.test(h)) return; page(h); return true; } });
}
}
