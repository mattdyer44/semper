// References: theological terms, and a page for each doctrine in Analogy of Faith. The text is in references/entries.json.
// An entry holds: t title, d definition, q the older sources behind it (name, quotation), o where others differ, p in the prayer book, r passages, s related entries.
// A doctrine can also hold: m main passages with a note on each, x extra sections, c its chapters of the 1689 Baptist Confession.
// The confession is in references/1689.json. A doctrine's id comes from its name in Analogy of Faith, so the two must match.
{
const { $, el, words, parseRef, linkRefs, jump, show, back, note, extra } = Semper;
const NAME = 'References';
Semper.doctrine = t => 'doctrine-' + t.toLowerCase().replace(/’/g, '').replace(/[^a-z0-9]+/g, '-');
let wait = null, asked = 0, from = ''; // from: the day in Analogy of Faith that the reader came from
const file = f => fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
const load = () => wait ||= Promise.all([file('references/entries.json'), file('references/1689.json')]).then(([E, C]) => ({ ...E, C })).catch(e => { wait = null; throw e; });
const link = (h, t, cls = 'rf') => { const a = el('a', cls, t); a.href = '#' + h; return a; };
const verse = t => { const r = parseRef(t), b = el('button', 'rf', t); b.onclick = () => jump(r.i, r.c, r.v, r.e); return b; };
const para = t => { const p = el('p'); linkRefs(p, t, 'rf'); for (const n of [...p.childNodes]) if (n.nodeType === 3 && /LORD/.test(n.data)) { const s = el('span'); words(s, n.data, true); n.replaceWith(...s.childNodes); }
  // Keep a reference on the same line as the parentheses around it
  for (const b of p.querySelectorAll('.rf')) { const a = b.previousSibling, z = b.nextSibling, w = el('span', 'nw'); if (a?.data?.endsWith('(')) { a.data = a.data.slice(0, -1); w.append('('); } b.replaceWith(w); w.append(b); const t = z?.data?.match(/^[).,;]+/); if (t) { z.data = z.data.slice(t[0].length); w.append(t[0]); } }
  return p; };
const source = t => { const n = t.indexOf(':') + 1, p = el('p'); p.append(el('b', '', t.slice(0, n)), t.slice(n)); return p; }; // a name in bold, then what it's based on
const several = list => { const p = el('p', 'rfs'); p.append(...list); return p; };
const head = (m, h, up, name) => { const d = el('div', 'bk'); d.append(link(up, '‹ ' + name, 'pill')); m.append(d, el('h1', '', h)); };
const row = e => { const a = link('ref-' + e.id, '', 'rd'); a.append(el('span', '', e.t)); a.insertAdjacentHTML('beforeend', '<svg class="i"><use href="#s-right"/></svg>'); return a; };

// On the Terms page a tap opens the definition under the word and closes the one that was open. The tapped word stays where it is on the screen.
let opened = ''; // so that the same word is still open on the way back from its page
const fold = e => {
  const d = el('details', 'tfold'), h = el('summary', '', e.t), a = el('div'); d.id = 'tfold-' + e.id; d.open = opened === e.id;
  h.insertAdjacentHTML('beforeend', '<svg class="i"><use href="#s-down"/></svg>');
  a.append(...e.d.map(para), several([link('ref-' + e.id, 'Sources and passages')])); d.append(h, a);
  h.onclick = v => {
    v.preventDefault(); const y = h.getBoundingClientRect().top, on = !d.open;
    for (const o of d.parentNode.querySelectorAll('.tfold[open]')) o.open = false;
    d.open = on; opened = on ? e.id : ''; scrollBy({ top: h.getBoundingClientRect().top - y, behavior: 'instant' });
  };
  return d;
};

const LISTS = { terms: 'Terms', doctrines: 'Doctrines' };
const list = (m, E) => {
  head(m, NAME, 'home', 'Home');
  const f = el('div', 'fld'), q = el('input', 'field'), no = el('p', 'small'), box = el('div');
  q.type = 'search'; q.id = 'rq'; q.placeholder = 'Search terms and doctrines'; q.setAttribute('aria-label', 'Search the references'); q.autocomplete = 'off'; no.setAttribute('role', 'status');
  f.innerHTML = '<button class="clr" type="button" aria-label="Clear the search"><svg class="i"><use href="#s-x"/></svg></button>'; f.prepend(q);
  const text = e => [...e.d, ...(e.o || []), ...(e.p || [])].join(' ').toLowerCase();
  const go = (h, t, n) => { const a = link(h, '', 'rd'); const s = el('span', '', t); if (n) s.append(el('small', '', n)); a.append(s); a.insertAdjacentHTML('beforeend', '<svg class="i"><use href="#s-right"/></svg>'); return a; };
  q.oninput = () => {
    const w = q.value.trim().toLowerCase(); no.textContent = '';
    if (!w) return box.replaceChildren(go('references-terms', 'Terms', 'Short definitions'), go('references-doctrines', 'Doctrines', 'The 30 doctrines of Analogy of Faith'), go('confessions', 'Confessions', 'The 1689 and Westminster, compared'), go('ref-confessions', 'Source documents', 'The confessions and prayer book behind Semper'));
    const pick = L => [...L.filter(e => e.t.toLowerCase().includes(w)), ...L.filter(e => !e.t.toLowerCase().includes(w) && text(e).includes(w))], a = pick(E.terms), b = pick(E.doctrines);
    box.replaceChildren(...a.length ? [el('h2', '', 'Terms'), ...a.map(row)] : [], ...b.length ? [el('h2', '', 'Doctrines'), ...b.map(row)] : []);
    if (!a.length && !b.length) no.textContent = 'Nothing here on “' + q.value.trim() + '” yet.';
    kept = q.value;
  };
  q.value = kept; q.oninput(); q.addEventListener('input', () => { kept = q.value; }); m.append(f, no, box);
};
let kept = ''; // the search, so that it's still there on the way back from an entry
const entry = async (m, e, E) => {
  from ? head(m, e.t, from, 'Day ' + from.split('-')[1]) : kept ? head(m, e.t, 'references', 'Search') : e.m ? head(m, e.t, 'references-doctrines', 'Doctrines') : head(m, e.t, 'references-terms', 'Terms');
  const h = t => m.append(el('h2', '', t)), all = new Map([...E.terms, ...E.doctrines].map(x => [x.id, x]));
  m.append(...e.d.map(para));
  if (e.q) m.append(several(e.q.map(([c, t]) => { const b = el('button', 'rf cq', c); b.onclick = () => note(t + ' (' + c + ')'); return b; })));
  if (e.m) { h('Main passages'); const u = el('ul', 'pas'); for (const [r, t] of e.m) { const l = el('li'); const s = el('span'); words(s, t, true); l.append(verse(r), s); u.append(l); } m.append(u); }
  const more = late => { for (const [t, ...ps] of e.x || []) if (/1689/.test(t) === late) { h(t); m.append(...ps.map(para)); } }; more(false);
  if (e.c) {
    h('What the 1689 says');
    for (const n of e.c) {
      const c = E.C[n - 1], d = el('details', 'nd'); d.append(el('summary', '', `Chapter ${n}: ${c.t}`));
      c.p.forEach((t, k) => { const p = el('p'); if (c.p.length > 1) p.append(el('sup', '', k + 1)); p.append(t); d.append(p); }); m.append(d);
    }
    m.append(el('p', 'small', '1689 Baptist Confession. Spelling is modernized.'), several(e.c.map(n => link('confessions-' + (n > 30 ? n + 2 : n), e.c.length > 1 ? `Compare chapter ${n} with Westminster` : 'Compare with Westminster'))));
  }
  more(true); // a note on the confession comes after its text
  if (e.o) { h('Where others differ'); m.append(...e.o.map(para)); }
  if (e.p) { h('In the prayer book'); m.append(...e.p.map(para), several([.../Article/.test(e.p[0]) ? [link('prayerbook-articles', 'Read the Articles')] : [], .../Declaration/.test(e.p[0]) ? [link('prayerbook-declaration', 'Read the Declaration')] : [], link('ref-confessions', 'Source documents')])); }
  if (e.r) { h('Read'); m.append(several(e.r.split(', ').map(verse))); }
  if (e.m) try { let n = 1; for (const x of await file('theology/plan.json')) { if (Semper.doctrine(x.t) === e.id) { h('In Analogy of Faith'); m.append(several([link('theology-' + n, x.days.length > 1 ? `Days ${n} to ${n + x.days.length - 1}` : 'Day ' + n)])); break; } n += x.days.length; } } catch {}
  if (e.s) { h('Related'); m.append(several(e.s.map(id => link('ref-' + id, !e.m && id.startsWith('doctrine-') ? 'Doctrine: ' + all.get(id).t : all.get(id).t === e.t ? 'Short definition' : all.get(id).t)))); }
};
const page = async h => {
  const m = $('vPage'), mine = ++asked, box = document.createDocumentFragment(); show('page', NAME); m.className = 'dv ref'; m.replaceChildren(); document.title = NAME + ' | Semper';
  try {
    const E = await load();
    if (h === 'references') list(box, E);
    else if (LISTS[h.slice(11)]) { const k = h.slice(11); head(box, LISTS[k], 'references', NAME); box.append(...E[k].map(k === 'terms' ? fold : row)); document.title = LISTS[k] + ' | Semper'; }
    else if (h === 'ref-confessions') { from ? head(box, 'Source documents', from, 'Day ' + from.split('-')[1]) : head(box, 'Source documents', 'references', NAME); document.title = 'Source documents | Semper'; box.append(el('p', 'small', 'The confessions and prayer book behind Semper'), ...E.confessions.map(t => t.startsWith('# ') ? el('h2', '', t.slice(2)) : t.startsWith('* ') ? source(t.slice(2)) : el('p', '', t)), several([link('confessions', 'Compare the 1689 and Westminster'), link('prayerbook-articles', 'Read the Articles'), link('prayerbook-declaration', 'Read the Declaration'), link('ref-baptismal-regeneration', 'Baptismal regeneration')])); }
    else { const e = [...E.terms, ...E.doctrines].find(x => 'ref-' + x.id === h); if (!e) { location.replace('#references'); return; } await entry(box, e, E); document.title = e.t + ' | Semper'; }
  } catch (x) { console.error(x); box.replaceChildren(); head(box, NAME, 'home', 'Home'); box.append(el('p', '', 'This page didn’t load. Check your connection and try again.')); }
  if (mine !== asked || location.hash !== '#' + h) return;
  m.append(box); back();
  if (h === 'references-terms' && opened) $('tfold-' + opened)?.scrollIntoView({ block: 'center', behavior: 'instant' });
};
$('tAbout').onclick = () => { from = location.hash.slice(1); };
extra.push({ view: 'refs', route: h => { if (h !== 'references' && !LISTS[h.replace('references-', '')] && !h.startsWith('ref-')) return; if (h.startsWith('references')) from = ''; if (h === 'references') opened = ''; if (h.startsWith('references-')) kept = ''; page(h); return true; } });
}
