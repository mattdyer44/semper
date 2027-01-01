// Morning & Evening: C. H. Spurgeon's daily readings. Each month is one file, devotional/<month>.json.
{
const { $, el, title, parseRef, jump, show, bar, back, note, drop, ys, extra } = Semper;
const NAME = 'Morning & Evening';
const load = (() => { const m = {}; return n => m[n] ||= fetch(`devotional/${n}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete m[n]; throw e; }); })();
const month = m => load(MO[m - 1].toLowerCase());
const days = m => new Date(2028, m, 0).getDate(); // a leap year, since Spurgeon wrote readings for February 29
const SHORT = MO.map(m => m.slice(0, 3).toLowerCase());

/* ---------- which reading ---------- */
const hourEve = () => new Date().getHours() >= 15; // evening starts at 3 p.m., the reader's local time
const id = r => `${SHORT[r.m - 1]}-${r.d}-${r.e ? 'evening' : 'morning'}`;
const lab = r => `${MO[r.m - 1]} ${r.d}, ${r.e ? 'evening' : 'morning'}`;
const fromId = h => { const x = h.match(/^([a-z]{3})-(\d+)-(morning|evening)$/), m = x ? SHORT.indexOf(x[1]) + 1 : 0; return m && +x[2] >= 1 && +x[2] <= days(m) ? { m, d: +x[2], e: +(x[3] === 'evening') } : null; };
const today = () => { const t = new Date(); return { m: t.getMonth() + 1, d: t.getDate(), e: +hourEve() }; };
const leap = y => new Date(y, 2, 0).getDate() === 29;
const step = (r, n) => {
  let { m, d, e } = r; e += n;
  if (e > 1) { e = 0; d++; } if (e < 0) { e = 1; d--; }
  const last = m => m === 2 && !leap(new Date().getFullYear()) && r.d !== 29 ? 28 : days(m); // February 29 stays in the calendar, but other years go straight to March
  if (d > last(m)) { m = m % 12 + 1; d = 1; } if (d < 1) { m = (m + 10) % 12 + 1; d = last(m); }
  return { m, d, e };
};
const slot = () => new Date().toDateString() + hourEve();
let at = today(), seen = slot(), asked = 0, WORDS = null;
const go = r => { at = r; const h = '#' + id(r); delete ys[h]; location.hash === h ? open() : location.hash = h; };

/* ---------- the reading ---------- */
const noteBtn = (r, n) => { const b = el('button', 'fn', n); b.setAttribute('aria-label', 'Footnote ' + n); b.onclick = () => note(n + '. ' + r.n[n - 1]); return b; };
async function open() {
  const mine = ++asked, p = at;
  show('devo', NAME); bar(MO[p.m - 1], p.d, !!p.e); document.title = lab(p) + ' | Semper';
  $('dTitle').textContent = p.e ? 'Evening' : 'Morning'; $('dDate').textContent = `${MO[p.m - 1]} ${p.d}`;
  let r;
  try { [r, WORDS] = await Promise.all([month(p.m).then(R => R.find(r => r.d === p.d && r.e === p.e)), load('words')]); if (!r) throw Error('No reading for ' + id(p)); }
  catch (e) {
    console.error(e); if (mine !== asked) return;
    $('verse').replaceChildren(); $('dNext').hidden = true;
    const b = el('button', 'pill', 'Try again'); b.onclick = open; $('dText').replaceChildren(el('p', '', 'The reading didn’t load. Check your connection.'), b); return;
  }
  if (mine !== asked) return;
  const v = el('span'), ref = parseRef(r.ref), cite = el('cite'), link = el(ref ? 'button' : 'span', '', r.ref);
  v.append(/“/.test(r.v) ? r.v : '“' + r.v + '”', ...(r.h ? [noteBtn(r, 1)] : []));
  if (ref) { link.setAttribute('aria-label', 'Read ' + r.ref + ' in the Bible'); link.onclick = () => jump(ref.i, ref.c, ref.v); }
  cite.append(link, ' (BSB)'); $('verse').replaceChildren(v, cite);
  const box = document.createDocumentFragment(); let q = el('p'); box.append(q);
  for (const s of r.s) {
    if (s.p) { q = el('p'); box.append(q); }
    else if (s.t) q.append(s.t);
    else if (s.g) { const b = el('button', 'tm', s.w); b.onclick = () => note(s.g + ': ' + WORDS.glossary[s.g]); q.append(b); }
    else {
      // Keep the number on the same line as the word before it
      const l = q.lastChild, w = el('span', 'nw');
      if (l && l.nodeType === 3) { const k = l.data.search(/\S+$/); if (k >= 0) { w.append(l.data.slice(k)); l.data = l.data.slice(0, k); } }
      w.append(noteBtn(r, s.f)); q.append(w);
    }
  }
  $('dText').replaceChildren(box);
  const n = step(p, 1); $('dNext').hidden = !n; if (n) { $('dNext').textContent = 'Next: ' + lab(n); $('dNext').onclick = () => go(n); }
  back();
}

/* ---------- choosing a day ---------- */
let pm = 0;
const pick = box => {
  pm ||= at.m; const head = el('div', 'mh'), g = el('div', 'cal');
  const arrow = (n, icon, name) => { const b = el('button', 'ib'); b.innerHTML = `<svg class="i"><use href="#s-${icon}"/></svg>`; b.setAttribute('aria-label', name); if (pm + n < 1 || pm + n > 12) b.style.visibility = 'hidden'; b.onclick = () => { pm += n; pick(box); }; return b; };
  head.append(arrow(-1, 'left', 'Previous month'), el('b', '', MO[pm - 1]), arrow(1, 'right', 'Next month'));
  const t = new Date();
  for (let d = 1; d <= days(pm); d++) { const b = el('button', pm === t.getMonth() + 1 && d === t.getDate() ? 'tod' : '', d); b.setAttribute('aria-label', MO[pm - 1] + ' ' + d); if (pm === at.m && d === at.d) b.setAttribute('aria-current', 'true'); b.onclick = () => { drop(null); go({ m: pm, d, e: at.e }); }; g.append(b); }
  const foot = el('div', 'cf'), now = today();
  const b = el('button', 'pill', 'Today'); b.onclick = () => { drop(null); go(now); }; foot.append(el('span'), b);
  box.onclick = null; box.replaceChildren(head, g, foot);
};

/* ---------- notes, glossary and about ---------- */
const top = (m, h, href = '#' + id(at), name = 'Reading') => { const d = el('div', 'bk'), a = el('a', 'pill', '‹ ' + name); a.href = href; d.append(a); m.append(d, el('h1', '', h)); };
const PAGES = {
  notes: async m => {
    let n = at.m; await month(n); top(m, 'Notes');
    const head = el('div', 'mh'), name = el('b'), list = el('div');
    const fill = async () => {
      const k = n, R = await month(k); if (k !== n) return; name.textContent = MO[n - 1];
      list.replaceChildren(...R.filter(r => r.n.length).map(r => { const d = el('details', 'nd'), o = el('ol'); d.open = id(r) === id(at); o.append(...r.n.map(x => el('li', '', x))); d.append(el('summary', '', lab(r)), o); return d; }));
    };
    const arrow = (by, icon, text) => { const b = el('button', 'ib'); b.innerHTML = `<svg class="i"><use href="#s-${icon}"/></svg>`; b.setAttribute('aria-label', text); b.onclick = () => { n = (n + 11 + by) % 12 + 1; fill(); }; return b; };
    name.setAttribute('role', 'status'); head.append(arrow(-1, 'left', 'Previous month'), name, arrow(1, 'right', 'Next month'));
    await fill(); m.append(el('p', 'small', 'Every footnote, by day.'), head, list);
    return m.querySelector('details[open]');
  },
  glossary: async m => {
    const { glossary: G, footnotes: F } = await load('words'); top(m, 'Glossary');
    const s = el('input', 'field'), d = el('dl'), no = el('p'); s.type = 'search'; s.id = 'gq'; s.placeholder = 'Search for a word'; s.setAttribute('aria-label', 'Search the glossary'); s.autocomplete = 'off'; no.setAttribute('role', 'status');
    s.oninput = () => {
      const k = s.value.trim(), w = k.toLowerCase(), K = Object.keys(G), a = K.filter(x => x.toLowerCase().includes(w)), z = K.filter(x => !a.includes(x) && G[x].toLowerCase().includes(w)), n = w ? F.filter(x => x.w.toLowerCase().includes(w)) : [];
      d.replaceChildren(...[...a, ...z].flatMap(x => [el('dt', '', x), el('dd', '', G[x])]));
      if (n.length) { d.append(el('h2', '', 'From the footnotes')); for (const x of n) { const e = el('dd', '', x.t + ' '); const more = x.r.length - 5; for (const j of x.r.slice(0, 5)) { const l = el('a', '', lab(fromId(j))); l.href = '#' + j; e.append(l, ' '); } if (more > 0) e.append(`and ${more} more`); d.append(el('dt', '', x.w), e); } }
      no.replaceChildren(); if (w && !a.length && !n.length) { const l = el('a', '', 'Look up “' + k + '” on Dictionary.com'); l.href = 'https://www.dictionary.com/browse/' + encodeURIComponent(w); l.target = '_blank'; l.rel = 'noopener'; no.append(el('span', '', '“' + k + '” isn’t defined in this book.'), l); }
    };
    const f = el('div', 'fld'); f.innerHTML = '<button class="clr" type="button" aria-label="Clear the search"><svg class="i"><use href="#s-x"/></svg></button>'; f.prepend(s); m.append(f, no, d); s.oninput();
  },
  'about-devotional': async m => { top(m, 'About Morning & Evening', '#about', 'About'); m.append($('abtDevo').content.cloneNode(true)); }
};
const page = async h => {
  const m = $('vPage'), mine = ++asked; show('page', NAME); m.className = 'dv'; m.replaceChildren(); document.title = { notes: 'Notes', glossary: 'Glossary' }[h] + ' | Semper'; if (h[0] === 'a') document.title = 'About Morning & Evening | Semper';
  const box = document.createDocumentFragment(); let to;
  try { to = await PAGES[h](box); } catch (e) { console.error(e); box.replaceChildren(); top(box, 'Notes and glossary'); box.append(el('p', '', 'This page didn’t load. Check your connection and try again.')); }
  if (mine !== asked || location.hash !== '#' + h) return;
  m.append(box); to && ys['#' + h] === undefined ? to.scrollIntoView() : back();
};

/* ---------- moving around ---------- */
extra.push({
  view: 'devo', spot: () => id(at), pick, flip: e => { if (+e !== at.e) go({ ...at, e: +e }); },
  home: () => {
    const t = today(), s = $('dCont'); s.textContent = 'Today’s reading';
    month(t.m).then(R => { s.textContent = 'Spurgeon on ' + R.find(r => r.d === t.d && r.e === t.e).ref; }).catch(() => {});
  },
  route: h => {
    pm = 0;
    if (h === 'devotional') { at = today(); seen = slot(); history.replaceState(null, '', '#' + id(at)); Semper.moved(); open(); return true; }
    const r = fromId(h); if (r) { at = r; open(); return true; }
    if (Object.hasOwn(PAGES, h)) { page(h); return true; }
  }
});
$('vDevo').addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
let tx, ty;
$('vDevo').addEventListener('touchend', e => {
  const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty;
  if (tx < 28 || tx > innerWidth - 28 || Math.abs(x) < 80 || Math.abs(y) > 45 || String(getSelection())) return;
  const n = step(at, x < 0 ? 1 : -1); if (n) go(n);
}, { passive: true });
addEventListener('keydown', e => { if ($('vDevo').hidden || !$('dPick').hidden || !$('dMenu').hidden || e.metaKey || e.ctrlKey || e.altKey) return; const n = e.key === 'ArrowRight' ? step(at, 1) : e.key === 'ArrowLeft' ? step(at, -1) : null; if (n) go(n); });
// Left open since this morning or yesterday: move on to the reading for now
document.addEventListener('visibilitychange', () => { if (document.hidden || slot() === seen) return; seen = slot(); const t = today(); if (t && !$('vDevo').hidden) { drop(null); go(t); } });
}
