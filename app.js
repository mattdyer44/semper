// Semper: the home screen, the Bible, and what every part shares (top bar, menu, notes, moving between screens).
// Common Prayer is in prayer.js and Morning & Evening is in devotional.js.
// The Bible text lives in bible/<book>.json: one array of chapters, one chapter per line.
// A chapter is a list of blocks. A block is [kind, ...parts]: a number starts a verse, a string is text, {n} is a note.
{
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const BOOKS = [
  ["Genesis", "genesis", 50],
  ["Exodus", "exodus", 40],
  ["Leviticus", "leviticus", 27],
  ["Numbers", "numbers", 36],
  ["Deuteronomy", "deuteronomy", 34],
  ["Joshua", "joshua", 24],
  ["Judges", "judges", 21],
  ["Ruth", "ruth", 4],
  ["1 Samuel", "1-samuel", 31],
  ["2 Samuel", "2-samuel", 24],
  ["1 Kings", "1-kings", 22],
  ["2 Kings", "2-kings", 25],
  ["1 Chronicles", "1-chronicles", 29],
  ["2 Chronicles", "2-chronicles", 36],
  ["Ezra", "ezra", 10],
  ["Nehemiah", "nehemiah", 13],
  ["Esther", "esther", 10],
  ["Job", "job", 42],
  ["Psalm", "psalm", 150],
  ["Proverbs", "proverbs", 31],
  ["Ecclesiastes", "ecclesiastes", 12],
  ["Song of Solomon", "song-of-solomon", 8],
  ["Isaiah", "isaiah", 66],
  ["Jeremiah", "jeremiah", 52],
  ["Lamentations", "lamentations", 5],
  ["Ezekiel", "ezekiel", 48],
  ["Daniel", "daniel", 12],
  ["Hosea", "hosea", 14],
  ["Joel", "joel", 3],
  ["Amos", "amos", 9],
  ["Obadiah", "obadiah", 1],
  ["Jonah", "jonah", 4],
  ["Micah", "micah", 7],
  ["Nahum", "nahum", 3],
  ["Habakkuk", "habakkuk", 3],
  ["Zephaniah", "zephaniah", 3],
  ["Haggai", "haggai", 2],
  ["Zechariah", "zechariah", 14],
  ["Malachi", "malachi", 4],
  ["Matthew", "matthew", 28],
  ["Mark", "mark", 16],
  ["Luke", "luke", 24],
  ["John", "john", 21],
  ["Acts", "acts", 28],
  ["Romans", "romans", 16],
  ["1 Corinthians", "1-corinthians", 16],
  ["2 Corinthians", "2-corinthians", 13],
  ["Galatians", "galatians", 6],
  ["Ephesians", "ephesians", 6],
  ["Philippians", "philippians", 4],
  ["Colossians", "colossians", 4],
  ["1 Thessalonians", "1-thessalonians", 5],
  ["2 Thessalonians", "2-thessalonians", 3],
  ["1 Timothy", "1-timothy", 6],
  ["2 Timothy", "2-timothy", 4],
  ["Titus", "titus", 3],
  ["Philemon", "philemon", 1],
  ["Hebrews", "hebrews", 13],
  ["James", "james", 5],
  ["1 Peter", "1-peter", 5],
  ["2 Peter", "2-peter", 3],
  ["1 John", "1-john", 5],
  ["2 John", "2-john", 1],
  ["3 John", "3-john", 1],
  ["Jude", "jude", 1],
  ["Revelation", "revelation", 22]
];
const OT = 39, bySlug = new Map(BOOKS.map((b, i) => [b[1], i]));

// Saved on this device only. Keep these names: people's saved places depend on them.
const get = (k, d) => { try { return localStorage.getItem('semper.' + k) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem('semper.' + k, v); } catch {} };
let place = { b: 'john', c: 1, v: 1 };
try { const p = JSON.parse(get('place', 'null')); if (p && bySlug.has(p.b) && p.c >= 1 && p.c <= BOOKS[bySlug.get(p.b)][2]) place = p; } catch {}

const title = (i, c, v) => BOOKS[i][0] + (BOOKS[i][2] > 1 ? ' ' + c + (v ? ':' + v : '') : v ? ' ' + v : '');

/* ---------- text ---------- */
const cache = new Map();
// The words of Christ, as the BSB's publisher marks them: where they start and stop in each verse, or 0 for a whole verse.
// If this doesn't load, the chapter still does, in one color.
let christ; const marks = () => christ ||= fetch('bible/christ.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { christ = null; return {}; });
const book = slug => {
  if (!cache.has(slug)) cache.set(slug, Promise.all([fetch('bible/' + slug + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }), marks()]).then(([b, m]) => { b.forEach((c, i) => { c.jc = m[slug]?.[i + 1]; }); return b; }).catch(e => { cache.delete(slug); throw e; }));
  return cache.get(slug);
};

/* ---------- Scripture references ---------- */
const ALIAS = { psalms: 'psalm', ps: 'psalm', psa: 'psalm', 'song of songs': 'song-of-solomon', song: 'song-of-solomon', sos: 'song-of-solomon', jn: 'john', jhn: 'john', mt: 'matthew', matt: 'matthew', mk: 'mark', mrk: 'mark', lk: 'luke', rom: 'romans', gen: 'genesis', ex: 'exodus', lev: 'leviticus', num: 'numbers', dt: 'deuteronomy', deut: 'deuteronomy', jdg: 'judges', prov: 'proverbs', prv: 'proverbs', eccl: 'ecclesiastes', isa: 'isaiah', jer: 'jeremiah', lam: 'lamentations', ezek: 'ezekiel', dan: 'daniel', phil: 'philippians', php: 'philippians', phlm: 'philemon', phm: 'philemon', jas: 'james', rev: 'revelation', revelations: 'revelation', '1 jn': '1-john', '2 jn': '2-john', '3 jn': '3-john', '1 pt': '1-peter', '2 pt': '2-peter' };
const findBook = s => {
  s = s.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim().replace(/^(i{1,3}) /, (_, x) => x.length + ' ').replace(/^([123])(?=[a-z])/, '$1 ');
  if (ALIAS[s]) return bySlug.get(ALIAS[s]) ?? -1;
  const exact = BOOKS.findIndex(b => b[0].toLowerCase() === s);
  if (exact >= 0 || s.replace(/^\d /, '').length < 2) return exact;
  return BOOKS.findIndex(b => b[0].toLowerCase().startsWith(s));
};
const parseRef = s => {
  const m = s.trim().match(/^((?:[1-3]|i{1,3})?\s*[a-z][a-z. ]*?)\s*(\d+)?(?:\s*[:.]\s*(\d+))?(?:\s*[–—-]\s*(?:(\d+)\s*[:.]\s*)?(\d+)?)?$/i);
  if (!m) return null;
  const i = findBook(m[1]); if (i < 0) return null;
  let c = +(m[2] || 1), v = +(m[3] || 0);
  if (BOOKS[i][2] === 1 && m[2] && !m[3]) { v = c; c = 1; }
  // A range such as 16-18 or 3:16-4:2 ends at verse e of chapter ec
  let ec = v && +m[4] || c, e = v && +(m[5] || 0) || v; if (ec < c || ec > BOOKS[i][2] || ec === c && e < v) { ec = c; e = v; }
  return c >= 1 && c <= BOOKS[i][2] ? { i, c, v, ec, e, bare: !m[2] } : null;
};
// Fills a box with text, turning each full reference ("Hebrews 11:1–3") into a button.
const NAMES = [...BOOKS.map(b => b[0]), 'Psalms', 'Song of Songs'].sort((a, b) => b.length - a.length).join('|');
const linkRefs = (box, text, cls) => {
  const re = new RegExp('(?:' + NAMES + ') \\d+(?::\\d+)?(?:[–-]\\d+(?::\\d+)?)?', 'g'); let at = 0;
  for (const m of text.matchAll(re)) {
    const r = parseRef(m[0].replace(/[–-].*/, '')); if (!r) continue;
    box.append(text.slice(at, m.index)); at = m.index + m[0].length;
    const b = el('button', cls, m[0]); b.onclick = () => { note(''); jump(r.i, r.c, r.v); }; box.append(b);
  }
  box.append(text.slice(at));
};

/* ---------- small pieces ---------- */
const note = t => { const p = $('note').querySelector('p'); if (t) { p.replaceChildren(); linkRefs(p, t, 'x'); } $('note').hidden = !t; }; // the words stay while the panel fades
let openDrop = null;
const drop = id => {
  if (id === openDrop) id = null; openDrop = id;
  for (const d of ['dMenu', 'dPick']) $(d).hidden = d !== id;
  $('scrim').hidden = !id; $('scrim').className = id === 'dPick' ? 'dim' : '';
  $('bMenu').setAttribute('aria-expanded', id === 'dMenu'); $('bMenu').querySelector('use').setAttribute('href', id === 'dMenu' ? '#s-x' : '#s-menu');
  $('bMenu').setAttribute('aria-label', id === 'dMenu' ? 'Close menu' : 'Menu');
  $('where').setAttribute('aria-expanded', id === 'dPick');
};
// The divine name is set in small capitals, as in print. Lines already in full capitals are left alone.
const words = (box, t, old) => {
  if (!old || !/\b(LORD|GOD)\b/.test(t) || /\b(?!LORD|GOD)[A-Z]{2,} (?:LORD|GOD)\b|\b(?:LORD|GOD) (?!LORD|GOD)[A-Z]{2,}/.test(t)) return box.append(t);
  for (const p of t.split(/\b(LORD|GOD)\b/)) box.append(p === 'LORD' ? el('span', 'sc', 'Lord') : p === 'GOD' ? el('span', 'sc', 'God') : p);
};

/* ---------- reading ---------- */
// Puts a chapter into a box. With a range, it gives those verses alone, without headings or notes, for use in a service.
const setText = (box, blocks, i, from, to) => {
  let n = 0, cur = 0, gap = false, of = 0, pos = 0;
  const say = (span, x) => { // adds a piece of a verse, with any words of Christ in their own color
    if (of !== cur) { of = cur; pos = 0; }
    const a = pos, z = pos += x.length, m = blocks.jc?.[cur]; if (m === undefined) return words(span, x, i < OT);
    let at = a; const r = m || [0, 1e6];
    for (let j = 0; j < r.length; j += 2) {
      const s = Math.max(a, r[j]), e = Math.min(z, r[j + 1]); if (s >= e) continue;
      if (s > at) span.append(x.slice(at - a, s - a)); span.append(el('span', 'jc', x.slice(s - a, e - a))); at = e;
    }
    if (at < z) span.append(x.slice(at - a));
  };
  for (const [k, ...parts] of blocks) {
    if (from && ['s1', 's2', 'r', 'ms', 'mr', 'qa'].includes(k)) continue;
    const at = cur || (k === 'd' ? 1 : 0); // a psalm's title line comes before its first verse
    if (k === 's1' || k === 's2') { const h = el(k === 's1' ? 'h2' : 'h3'); words(h, parts.filter(p => typeof p === 'string').join(''), i < OT); box.append(h); continue; }
    if (k === 'b') { if (from) gap = box.childNodes.length > 0; else box.append(el('div', 'gap')); continue; }
    if (k === 'r') { const p = el('p', 'r'); linkRefs(p, parts[0].replace(/^\(|\)$/g, ''), ''); box.append(p); continue; }
    const p = el('p', k === 'p' ? '' : k === 'mr' ? 'ms' : k); let last = null;
    for (const x of parts) {
      if (from && (typeof x === 'number' ? x : cur || at) < from) { if (typeof x === 'number') cur = x; continue; }
      if (from && ((typeof x === 'number' ? x : cur) > to || typeof x === 'object')) { if (typeof x === 'number') cur = x; continue; }
      if (typeof x === 'number') { cur = x; if (last) p.append(' '); last = el('span'); last.dataset.v = x; last.append(el('sup', '', x)); p.append(last); }
      else {
        if (!last) { last = el('span'); if (cur) last.dataset.v = cur; p.append(last); }
        if (typeof x === 'string') say(last, x);
        else { const l = String.fromCharCode(97 + n++ % 26), b = el('button', 'n', l); b.setAttribute('aria-label', 'Note ' + l); b.onclick = e => { e.stopPropagation(); note(x.n); }; last.append(b); }
      }
    }
    if (from && !p.firstChild) continue;
    if (gap) { box.append(el('div', 'gap')); gap = false; }
    box.append(p);
  }
};
let now = null, trail = [], drawn = 0;
const draw = async (i, c, v) => {
  const mine = ++drawn, slug = BOOKS[i][1];
  now = { i, c };
  $('ttl').textContent = $('where').firstElementChild.textContent = title(i, c);
  document.title = title(i, c) + ' | Semper';
  let data;
  try { data = await book(slug); }
  catch { if (mine === drawn) { $('text').replaceChildren(el('p', '', 'This chapter didn’t load. Check your connection.')); const b = el('button', 'pill', 'Try again'); b.onclick = () => draw(i, c, v); $('text').append(b); } return; }
  if (mine !== drawn) return;
  const box = document.createDocumentFragment(); setText(box, data[c - 1], i);
  $('text').replaceChildren(box);
  const go = (b, t) => { b.hidden = !t; if (t) { b.textContent = title(...t); b.onclick = () => { trail = visiting() ? trail.slice(0, 1) : []; go2(...t); }; } };
  go($('prev'), c > 1 ? [i, c - 1] : i ? [i - 1, BOOKS[i - 1][2]] : null);
  go($('next'), c < BOOKS[i][2] ? [i, c + 1] : i < 65 ? [i + 1, 1] : null);
  // In a plan's readings, the buttons lead through that day's list instead
  const T = trail.length === 1 && trail[0].list, k = T ? T.findIndex(r => r.i === i && r.c === c) : -1;
  if (k >= 0) {
    const to = (b, r, t) => { b.hidden = !r; if (r) { b.textContent = t || r.name; b.onclick = t ? () => $('back').click() : () => { hitNext = r.to; go2(r.i, r.c, r.v); }; } };
    to($('prev'), T[k - 1]); T[k + 1] ? to($('next'), T[k + 1]) : to($('next'), T[k], 'Finish ' + trail[0].name);
  }
  let t = null;
  if (v > 1 || v && hitNext) { for (const s of $('text').querySelectorAll('[data-v]')) { if (+s.dataset.v > v) break; if (!t || s.dataset.v !== t.dataset.v) t = s; } }
  if (t) { if (hitNext) for (const s of $('text').querySelectorAll('[data-v]')) if (+s.dataset.v >= +t.dataset.v && +s.dataset.v <= Math.max(hitNext, +t.dataset.v)) s.classList.add('hit'); 
    // Bring the verse to just under the top bar. The bar's height depends on the phone, so it is measured,
    // and checked again once the page has settled, unless the reader has already moved.
    const put = () => { scrollTo(0, Math.max(0, t.getBoundingClientRect().top + scrollY - under() - 33)); return scrollY; };
    let y = put(); const again = () => { if (mine === drawn && t.isConnected && !$('vRead').hidden && Math.abs(scrollY - y) < 2) y = put(); };
    requestAnimationFrame(() => requestAnimationFrame(again)); document.fonts?.ready.then(again);
  }
  else scrollTo(0, 0);
  hitNext = 0;
  if (!visiting()) { place = { b: slug, c, v: v || 1 }; set('place', JSON.stringify(place)); }
  $('back').hidden = !trail.length; if (trail.length) { const l = trail[trail.length - 1]; $('back').textContent = '‹ Back to ' + (l.find ? 'search' : l.h ? l.name : title(l.i, l.c)); }
  const near = c < BOOKS[i][2] ? null : BOOKS[i + 1]; if (near) book(near[1]).catch(() => {});
};
const under = () => $('bar').getBoundingClientRect().bottom;
let hitNext = 0; // the last verse to highlight in the next chapter drawn
// Opening a chapter from the prayer book or the devotional is a visit: it leaves the reader's own place in the Bible alone.
const visiting = () => !!trail[0]?.h;
const go2 = (i, c, v) => { const h = '#' + BOOKS[i][1] + '-' + c + (v ? '-' + v : ''); if (location.hash === h) route(); else location.hash = h; };
const topVerse = () => { let t = 1; for (const s of $('text').querySelectorAll('[data-v]')) { if (s.getBoundingClientRect().top > under() + 43) break; t = +s.dataset.v; } return t; };
// A jump from a cross-reference or a search result leaves a way back.
const jump = (i, c, v, to) => {
  trail.push(view === 'find' ? { find: 1, y: scrollY } : view === 'read' ? { i: now.i, c: now.c, v: topVerse() } : { h: location.hash, y: scrollY, name: part }); hitNext = v ? to || v : 0; go2(i, c, v);
};
// Opens one of a list of readings. The way back leads to the page that holds the list.
const tour = (list, k, name) => { trail = [{ h: location.hash, y: scrollY, name, list }]; const r = list[k]; hitNext = r.to; go2(r.i, r.c, r.v); };
$('back').onclick = () => { const l = trail.pop(); if (l.find) { findY = l.y; location.hash = '#search'; } else if (l.h) { ys[l.h] = l.y; location.hash = l.h; } else go2(l.i, l.c, l.v); };

/* ---------- choosing a book and chapter ---------- */
// Books turn on a wheel at the left. The one in the shaded band, near the top, is chosen, and its chapters show at the right.
const ROW = 54; // the same height as .wh button
let aim = () => {};
const chapters = i => {
  const d = $('dPick').firstElementChild, head = el('div', 'tt'), two = el('div', 'pk'), left = el('div', 'whl'), wheel = el('div', 'wh'), grid = el('div', 'cg');
  let shown = -1, wait, goal = -1;
  const tabs = [['Old Testament', 0], ['New Testament', OT]].map(([t, at]) => { const b = el('button', '', t); b.onclick = () => turn(at); return b; });
  const items = BOOKS.map((b, k) => { const x = el('button', '', b[0]); x.onclick = () => turn(k); return x; });
  const hint = () => grid.classList.toggle('more', grid.scrollTop + grid.clientHeight < grid.scrollHeight - 8); grid.onscroll = hint;
  const show = k => {
    if (k === shown) return; shown = k; grid.replaceChildren(); grid.setAttribute('aria-label', 'Chapters of ' + BOOKS[k][0]);
    for (let c = 1; c <= BOOKS[k][2]; c++) { const b = el('button', '', c); b.setAttribute('aria-label', title(k, c) + (BOOKS[k][2] === 1 ? ' 1' : '')); if (now && now.i === k && now.c === c) b.setAttribute('aria-current', 'true'); b.onclick = () => { drop(null); trail = []; go2(k, c); }; grid.append(b); }
    const c = grid.querySelector('[aria-current]'); grid.scrollTop = c ? c.offsetTop - grid.clientHeight / 2 + 27 : 0; hint();
  };
  const mid = () => Math.min(65, Math.max(0, Math.round(wheel.scrollTop / ROW)));
  const paint = () => {
    const at = wheel.scrollTop / ROW, k = mid();
    items.forEach((x, n) => { const far = Math.abs(n - at); if (far > 14) return; x.style.opacity = Math.max(.45, 1 - far * (n < at ? .25 : .07)); x.style.transform = `scale(${Math.max(.88, 1 - far * .02)})`; });
    for (const x of wheel.querySelectorAll('.on')) if (x !== items[k]) { x.classList.remove('on'); x.removeAttribute('aria-current'); }
    items[k].classList.add('on'); items[k].setAttribute('aria-current', 'true');
    tabs[0].setAttribute('aria-pressed', k < OT); tabs[1].setAttribute('aria-pressed', k >= OT);
  };
  // A tapped book shows its chapters at once, while the wheel turns to it. A far one is jumped to.
  const turn = k => { goal = k; show(k); const y = k * ROW; wheel.scrollTo({ top: y, behavior: Math.abs(wheel.scrollTop - y) > 12 * ROW || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  wheel.onscroll = () => { paint(); if (goal === mid()) goal = -1; clearTimeout(wait); wait = setTimeout(() => { goal = -1; show(mid()); }, 110); if (goal < 0 && shown !== mid()) grid.classList.add('old'); else grid.classList.remove('old'); };
  const fresh = new MutationObserver(() => grid.classList.remove('old')); fresh.observe(grid, { childList: true });
  wheel.setAttribute('role', 'group'); wheel.setAttribute('aria-label', 'Books'); grid.setAttribute('role', 'group');
  wheel.append(...items); left.append(wheel); two.append(left, grid); head.append(...tabs); const foot = el('div', 'pf'), no = el('button', 'pill', 'Cancel'); no.onclick = () => { drop(null); $('where').focus({ preventScroll: true }); };
  foot.append(no); d.replaceChildren(head, two, foot);
  aim = () => { 
    // The band sits in the top third: two books above it, or one on a small screen
    const h = wheel.clientHeight, top = Math.max(0, Math.min(2, Math.floor((h / 3 - ROW / 2) / ROW))) * ROW;
    left.style.setProperty('--band', top + 'px'); wheel.style.padding = `${top}px 0 ${Math.max(0, h - top - ROW)}px`;
    wheel.scrollTop = i * ROW; show(i); paint(); $('dPick').scrollTop = 0; };
};

/* ---------- search ---------- */
let verses = null, loading = null, found = [], shown = 0, findY = 0, asked = 0;
const plain = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
const loadAll = () => loading ??= (async () => {
  let done = 0; const out = [];
  await Promise.all(BOOKS.map(async (b, i) => { out[i] = await book(b[1]); done++; if (!verses && $('q').value.trim()) $('stat').textContent = `Getting the Bible ready: ${done} of 66 books`; }));
  const list = [];
  out.forEach((chs, i) => chs.forEach((blocks, ci) => {
    let cur = null, title = '';
    for (const [k, ...parts] of blocks) {
      if (['s1', 's2', 'r', 'ms', 'mr', 'qa', 'b'].includes(k)) continue;
      let fresh = true;
      for (const x of parts) {
        if (typeof x === 'number') { list.push(cur = { i, c: ci + 1, v: x, t: title }); title = ''; }
        else if (typeof x === 'string') { if (cur) cur.t += (fresh && cur.t ? ' ' : '') + x; else title += x + ' '; }
        fresh = false;
      }
    }
  }));
  for (const v of list) { v.t = v.t.replace(/\s+/g, ' ').trim(); v.p = plain(v.t); }
  return verses = list;
})().catch(e => { loading = null; throw e; });
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const more = re => {
  for (const v of found.slice(shown, shown + 60)) {
    const b = el('button', 'res'); b.append(el('b', '', title(v.i, v.c, v.v))); const s = el('span'); let at = 0;
    for (const m of v.p.matchAll(re)) { if (!m[0]) continue; s.append(v.t.slice(at, m.index), el('mark', '', v.t.slice(m.index, m.index + m[0].length))); at = m.index + m[0].length; }
    s.append(v.t.slice(at)); b.append(s); b.onclick = () => { set('q', $('q').value); jump(v.i, v.c, v.v); }; $('hits').append(b);
  }
  shown = Math.min(found.length, shown + 60); $('more').hidden = shown >= found.length; $('more').onclick = () => more(re);
};
// A search that names verses shows them, cut short at a word when the passage is long. Whole chapters get a link alone.
const LONG = 380;
const quote = async (r, mine) => {
  let chs; try { chs = await book(BOOKS[r.i][1]); } catch { if (mine === asked) $('stat').textContent = 'That passage didn’t load. Check your connection and try again.'; return; }
  if (mine !== asked) return;
  const list = []; let last = 0;
  for (let c = r.c; c <= r.ec; c++) {
    let cur = null;
    for (const [k, ...parts] of chs[c - 1]) {
      if (['s1', 's2', 'r', 'ms', 'mr', 'qa', 'd', 'b'].includes(k)) continue;
      let fresh = true;
      for (const x of parts) {
        if (typeof x === 'number') { if (c === r.c) last = x; cur = (c > r.c || x >= r.v) && (c < r.ec || x <= r.e) ? { c, v: x, t: '' } : null; if (cur) list.push(cur); }
        else if (typeof x === 'string' && cur) cur.t += (fresh && cur.t ? ' ' : '') + x;
        fresh = false;
      }
    }
  }
  const b = el('button', 'res'), done = list[list.length - 1];
  if (!done) {
    $('stat').textContent = `${title(r.i, r.c)} has ${last} verses.`; b.append(el('b', '', 'Go to ' + title(r.i, r.c)));
    b.onclick = () => { set('q', $('q').value); jump(r.i, r.c, 0); }; $('hits').replaceChildren(b); return;
  }
  const one = list.length === 1, name = title(r.i, r.c, r.v) + (one ? '' : '–' + (done.c > r.c ? done.c + ':' : '') + done.v), s = el('span');
  let room = list.reduce((n, x) => n + x.t.length, 0) > LONG * 1.25 ? LONG : Infinity, cut = false;
  for (const x of list) {
    let t = x.t.replace(/\s+/g, ' ').trim();
    if (room < 40) { cut = true; break; }
    if (!one) s.append(s.firstChild ? ' ' : '', el('sup', '', done.c > r.c && (x.v === 1 || x === list[0]) ? x.c + ':' + x.v : x.v));
    if (t.length > room) { t = t.slice(0, room).replace(/[\s,;:.“‘(—]*\s\S*$/, ''); cut = true; }
    words(s, t, r.i < OT); room -= t.length; if (cut) break;
  }
  if (cut) s.append(/[.!?][”’]*$/.test(s.textContent) ? ' …' : '…');
  b.classList.add('quo'); b.append(el('b', '', name), s, el('u', '', cut ? 'Read the whole passage' : 'Read it in context'));
  b.onclick = () => { set('q', $('q').value); jump(r.i, r.c, r.v, done.c > r.c ? 999 : done.v); };
  $('hits').replaceChildren(b);
};
const search = async () => {
  const raw = $('q').value.trim(), mine = ++asked; $('hits').replaceChildren(); $('more').hidden = true; found = []; shown = 0;
  if (raw.length < 2) { $('stat').textContent = ''; return; }
  const r = parseRef(raw);
  if (r && r.v) { $('stat').textContent = ''; return quote(r, mine); }
  if (r) { if (!r.bare) $('stat').textContent = ''; const b = el('button', 'res'); b.append(el('b', '', 'Go to ' + title(r.i, r.c, r.v))); b.onclick = () => { set('q', raw); jump(r.i, r.c, r.v); }; $('hits').append(b); if (!r.bare) return; }
  try { if (!verses) { $('stat').textContent = 'Getting the Bible ready'; await loadAll(); } } catch { if (mine === asked) $('stat').textContent = 'The search didn’t load. Check your connection and try again.'; return; }
  if (mine !== asked) return;
  const p = plain(raw), quoted = p.match(/^"(.+?)"?$/), terms = quoted ? [quoted[1].trim()] : p.replace(/"/g, '').split(/\s+/).filter(Boolean);
  const res = terms.map(t => new RegExp("(?<![a-z'])" + esc(t), 'g'));
  found = verses.filter(v => res.every(re => { re.lastIndex = 0; return re.test(v.p); }));
  $('stat').textContent = found.length ? `${found.length.toLocaleString()} verse${found.length > 1 ? 's' : ''}` + (terms.length > 1 && !quoted ? '. Use “quotes” for an exact phrase.' : '') : 'No verses found.';
  if (found.length) more(new RegExp("(?<![a-z'])(?:" + [...terms].sort((a, b) => b.length - a.length).map(esc).join('|') + ')', 'g'));
};
let wait; $('q').oninput = () => { clearTimeout(wait); wait = setTimeout(search, 220); };
$('q').onkeydown = e => { if (e.key === 'Enter') { clearTimeout(wait); const r = parseRef($('q').value); if (r && !r.bare && !r.v) { set('q', $('q').value); jump(r.i, r.c, r.v); } else search(); $('q').blur(); } };

/* ---------- moving between screens ---------- */
let view = '', part = '', last = null;
const ys = {}, extra = []; // where each screen was scrolled to; screens added by the other two parts
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const VIEWS = { home: 'vHome', read: 'vRead', find: 'vFind', about: 'vAbout', page: 'vPage', pray: 'vPray', devo: 'vDevo', theo: 'vTheo' };
// Shows one screen. `name` is what the top bar and the "Back to" button call it.
const show = (v, name = '') => {
  view = v; part = name; note(''); drop(null); for (const d of document.querySelectorAll('dialog[open]')) d.close();
  for (const k in VIEWS) $(VIEWS[k]).hidden = k !== v;
  const eves = v === 'pray' || v === 'devo', dated = eves || v === 'theo'; // screens with a day in the top bar, and those with morning and evening
  $('bHome').hidden = v === 'home'; $('today').hidden = v === 'read' || dated; $('where').hidden = v !== 'read' && !dated;
  $('where').style.flex = dated ? 'none' : ''; $('hv').hidden = !eves; $('bFind').hidden = !['home', 'read', 'about'].includes(v); $('jump').hidden = v !== 'pray'; $('back').hidden = true;
  for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== name;
  $('today').textContent = name;
  if (v !== 'read' && v !== 'find') trail = [];
};
// The date and the morning and evening switch, for the two parts that follow the calendar. The month is shortened if it doesn't fit.
const bar = (month, day, eve) => {
  const w = $('where').firstElementChild, box = $('bar').firstElementChild;
  w.textContent = month + ' ' + day; if (box.scrollWidth > box.clientWidth) w.textContent = month.slice(0, 3) + ' ' + day;
  $('hv').children[0].setAttribute('aria-pressed', !eve); $('hv').children[1].setAttribute('aria-pressed', eve);
};
// Where the reader stopped in a service or a devotional, in case the phone closes the app. It's kept for that day only, and
// remembers the paragraph rather than the distance, so that it still fits if the text size changes.
const parts = () => [...$(VIEWS[view]).querySelectorAll('p,h2,h3,li')];
const spotId = () => { const x = extra.find(x => x.view === view); return x?.spot && view + ' ' + new Date().toDateString() + ' ' + x.spot(); };
const saveSpot = () => {
  const id = spotId(); if (!id || openDrop) return;
  const end = document.documentElement.scrollHeight - innerHeight - scrollY < 200, L = parts(), n = scrollY < 60 || end ? -1 : L.findIndex(e => e.offsetHeight && e.getBoundingClientRect().bottom > 70);
  set('spot-' + view, n < 0 ? '' : JSON.stringify([id, n, Math.round(L[n].getBoundingClientRect().top)]));
};
const back = () => {
  const y = ys[location.hash]; if (y !== undefined) return scrollTo(0, y);
  scrollTo(0, 0); const id = spotId(); if (!id) return;
  try { const [k, n, t] = JSON.parse(get('spot-' + view, '') || '[]'), e = k === id && parts()[n]; if (e && e.offsetHeight) scrollTo(0, scrollY + e.getBoundingClientRect().top - t); } catch {}
};
const home = () => {
  const d = new Date(); show('home', d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })); document.title = 'Semper: Bible, Prayer & Devotional';
  $('cont').textContent = (get('place', '') ? 'Continue in ' : 'Start in ') + title(bySlug.get(place.b), place.c);
  for (const x of extra) x.home?.(); scrollTo(0, 0);
};
const route = () => {
  if (last !== null) ys[last] = scrollY; last = location.hash;
  const h = location.hash.slice(1), m = h.match(/^(.+?)-(\d+)(?:-(\d+))?$/);
  if (m) {
    // "1-john-3-16" and "john-3": take the longest book name that fits
    const s = BOOKS.map((b, i) => [b[1], i]).filter(([k]) => h.startsWith(k + '-')).sort((a, b) => b[0].length - a[0].length)[0];
    const [c, v] = s ? h.slice(s[0].length + 1).split('-').map(Number) : [];
    if (s && c >= 1 && c <= BOOKS[s[1]][2]) { show('read'); return draw(s[1], c, v || 0); }
  }
  if (h === 'search') { show('find', 'Search the Bible'); document.title = 'Search the Bible | Semper'; if (!$('q').value && findY) $('q').value = get('q', ''); scrollTo(0, findY); if (!findY) $('q').focus(); findY = 0; return; }
  if (h === 'about') { show('about', 'About'); document.title = 'About | Semper'; scrollTo(0, 0); return; }
  for (const x of extra) if (x.route(h)) return;
  if (!h && !view) { const o = get('open', 'home'); if (o === 'bible') return resume(); if (OPEN.includes(o)) { location.replace('#' + o); return; } }
  home();
};
const OPEN = ['prayer', 'devotional', 'theology'];
const resume = () => { trail = []; go2(bySlug.get(place.b), place.c, place.v > 1 ? place.v : 0); };
addEventListener('hashchange', route);
$('bHome').onclick = () => { trail = []; location.hash = '#home'; };
$('goBible').onclick = resume;
$('bFind').onclick = () => { findY = 0; if (view === 'read') trail = []; location.hash = '#search'; };
for (const b of document.querySelectorAll('[data-to-page]')) b.onclick = () => { drop(null); location.hash = '#' + b.dataset.toPage; };
$('goBackup').onclick = () => { drop(null); location.hash = '#backup'; };
$('goFeed').onclick = () => drop(null);
$('goAbout').onclick = () => { drop(null); location.hash = '#about'; };
// The sample sits above the slider, so a finger never covers it. Room is kept for the largest size, so the slider stays still.
const room = () => { if ($('dMenu').hidden) return; const box = $('samp'), p = box.firstElementChild; box.style.height = ''; p.style.fontSize = $('size').max + 'px'; const h = box.offsetHeight; p.style.fontSize = ''; box.style.height = h + 'px'; };
$('bMenu').onclick = () => { note(''); $('onHome').open = false; drop('dMenu'); room(); };
addEventListener('resize', room); document.fonts?.ready.then(room);
$('where').onclick = () => { note(''); if (openDrop !== 'dPick') { if (view === 'read') chapters(now.i); else { extra.find(x => x.view === view).pick($('dPick').firstElementChild); $('dPick').scrollTop = 0; } } drop('dPick'); if (openDrop === 'dPick' && view === 'read') aim(); };
[...$('hv').children].forEach((b, e) => { b.onclick = () => { drop(null); extra.find(x => x.view === view).flip(!!e); }; });
$('scrim').onclick = () => drop(null);
$('noteX').onclick = () => note('');
// The x in a search box empties it and leaves the cursor there
document.addEventListener('click', e => { const x = e.target.closest('.clr'); if (!x) return; const f = x.previousElementSibling; f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); });
document.addEventListener('click', e => { if (!e.target.closest('#note,.n,.fn,.tm,.cq')) note(''); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { note(''); drop(null); }
  if (view === 'read' && !openDrop && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.key === 'ArrowRight' && !$('next').hidden) $('next').click(); if (e.key === 'ArrowLeft' && !$('prev').hidden) $('prev').click(); }
});
// A tap on the page lets go of the highlighted passage. Scrolling doesn't.
$('vRead').addEventListener('click', () => { for (const x of $('text').querySelectorAll('.hit')) x.classList.remove('hit'); });
// Copied Scripture goes out as clean text with its reference: no verse numbers, note letters or section headings.
const cleaned = range => {
  const d = el('div'); d.append(range.cloneContents());
  for (const x of d.querySelectorAll('sup,.n,h2,h3,.r,.ms,.qa,.fn')) x.remove();
  for (const x of d.querySelectorAll('.sc')) x.textContent = x.textContent.toUpperCase(); // LORD, as the BSB prints it in plain text
  for (const x of d.querySelectorAll('p,.gap')) x.append('\n');
  return d.textContent.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
};
// Quotation marks go around the passage. Marks already inside it swap between double and single, as in print. A passage that is
// all one person's words isn't marked twice, and a quotation cut off by the selection is closed (or opened).
const quoted = t => {
  const a = [...t], open = [], flip = { '“': '‘', '”': '’', '‘': '“', '’': '”' }, marks = new Map(), top = () => open[open.length - 1]; let early = -1, lone = 0;
  const close = (i, j) => { marks.set(i, j); marks.set(j, i); };
  // A closing single mark looks just like an apostrophe: take the first one after punctuation, or else the first at the end of a word
  const ends = i => { let alt = -1; for (let j = i + 1; j < a.length && !/[“”‘]/.test(a[j]); j++) if (a[j] === '’' && !/\p{L}/u.test(a[j + 1] || '')) { if (/[.,!?;:—]/.test(a[j - 1])) return j; if (alt < 0) alt = j; } return alt; };
  a.forEach((c, i) => {
    if (c === '“') { if (a[top()] === '“' && (!i || a[i - 1] === '\n')) marks.set(i, i); else open.push(i); }
    else if (c === '‘') { const j = ends(i); if (j > 0) close(i, j); else open.push(i); }
    else if (c === '”') { if (a[top()] === '‘') open.pop(); if (open.length) close(open.pop(), i); else if (!lone++) early = i; }
    else if (c === '’' && a[top()] === '‘' && a[i - 1] === '”' && !marks.has(i)) close(open.pop(), i);
  });
  const z = a.length - 1, tail = open.filter(i => i).reverse().map(i => a[i]);
  if (a[0] === '“' && (marks.get(0) === z || open[0] === 0) && early < 0) { a[0] = ''; if (marks.get(0) === z) a[z] = ''; return '“' + a.join('') + tail.map(c => c === '“' ? '”' : '’').join('') + '”'; }
  if (early === z && !open.length) { a[z] = ''; return '“' + a.join('') + '”'; }
  // From the middle of a speech: the marks inside are single already, which is right
  let out = -1; const outer = a.map((c, i) => i).filter(i => (marks.has(i) && marks.get(i) >= i || open.includes(i)) && (i > out) && (out = marks.get(i) > i ? marks.get(i) : open.includes(i) ? z : i, true));
  const inside = early < 0 && outer.length && outer.every(i => a[i] === '‘'), all = marks.get(0) === z;
  if (inside && !all) return '“' + a.join('') + tail.concat(open[0] === 0 ? ['‘'] : []).map(c => c === '“' ? '”' : '’').join('') + '”';
  for (const i of [...marks.keys(), ...open, ...(early < 0 ? [] : [early])]) a[i] = flip[a[i]];
  if (inside) return a.join('');
  return '“' + (early < 0 ? '' : '‘') + a.join('') + open.reverse().map(i => a[i] === '‘' ? '’' : '”').join('') + '”';
};
document.addEventListener('copy', e => {
  const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed || !e.clipboardData) return;
  const range = sel.getRangeAt(0).cloneRange(), from = range.startContainer, near = (from.nodeType === 1 ? from : from.parentElement);
  const box = near.closest('.bt,#verse') || [...document.querySelectorAll('.bt,#verse')].find(x => x.offsetParent && range.intersectsNode(x)); if (!box) return;
  // A selection that runs on into other text, such as the rest of a service, is copied as it is
  if (box.id !== 'text' && !(box.contains(range.startContainer) && box.contains(range.endContainer))) return;
  if (!box.contains(range.startContainer)) range.setStart(box, 0);
  if (!box.contains(range.endContainer)) range.setEnd(box, box.childNodes.length);
  let ref, text;
  if (box.id === 'verse') { if (range.intersectsNode(box.lastChild)) range.setEndBefore(box.lastChild); ref = box.querySelector('cite').firstChild.textContent; text = cleaned(range); }
  else {
    const p = box.dataset.pass && JSON.parse(box.dataset.pass), i = p ? findBook(p[0]) : now.i, c = p ? p[1] : now.c;
    const touched = [...box.querySelectorAll('[data-v]')].filter(x => {
      if (!range.intersectsNode(x)) return false;
      const r = document.createRange(); r.selectNodeContents(x);
      if (r.compareBoundaryPoints(Range.START_TO_START, range) < 0) r.setStart(range.startContainer, range.startOffset);
      if (r.compareBoundaryPoints(Range.END_TO_END, range) > 0) r.setEnd(range.endContainer, range.endOffset);
      return cleaned(r) !== '';
    }).map(x => +x.dataset.v);
    if (!touched.length) return;
    const a = touched[0], z = touched[touched.length - 1]; ref = title(i, c, a) + (z > a ? '–' + z : ''); text = cleaned(range);
  }
  if (!text) return;
  e.clipboardData.setData('text/plain', quoted(text) + '\n' + ref + ' (BSB)'); e.preventDefault();
});
// Swipe between chapters, away from the screen edges so the phone's own back swipe still works.
let tx, ty;
$('vRead').addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
$('vRead').addEventListener('touchend', e => {
  const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty;
  if (tx < 28 || tx > innerWidth - 28 || Math.abs(x) < 80 || Math.abs(y) > 45 || String(getSelection())) return;
  const b = $(x < 0 ? 'next' : 'prev'); if (!b.hidden) b.click();
}, { passive: true });
// Remember the verse at the top of the page.
let sp; addEventListener('scroll', () => { clearTimeout(sp); sp = setTimeout(saveSpot, 300); }, { passive: true });
let st; addEventListener('scroll', () => { if (view !== 'read' || openDrop) return; clearTimeout(st); st = setTimeout(() => { if (view === 'read' && now && BOOKS[now.i][1] === place.b && now.c === place.c) { place.v = scrollY < 60 ? 1 : topVerse(); set('place', JSON.stringify(place)); } }, 300); }, { passive: true });

/* ---------- settings ---------- */
const size = v => { v = Math.min(30, Math.max(17, +v || 21)); $('size').value = v; $('size').style.setProperty('--p', (v - 17) / 13 * 100 + '%'); document.documentElement.style.setProperty('--fs', v + 'px'); set('size', v); };
size(get('size', 21)); $('size').oninput = e => size(e.target.value);
// The whole strip around the slider answers to a finger. Near the button it picks the button up; farther off, the button comes to the finger.
{
  const strip = $('size').parentElement, KNOB = 36; let grab = null;
  const at = x => { const b = strip.getBoundingClientRect(); return 17 + Math.min(1, Math.max(0, (x - b.left - KNOB / 2) / (b.width - KNOB))) * 13; };
  const spot = v => { const b = strip.getBoundingClientRect(); return b.left + KNOB / 2 + (v - 17) / 13 * (b.width - KNOB); };
  const move = e => { const v = Math.round(at(e.clientX - grab)); if (v !== +$('size').value) size(v); };
  strip.onpointerdown = e => { if (e.button) return; const off = e.clientX - spot(+$('size').value); grab = Math.abs(off) < 44 ? off : 0; strip.setPointerCapture(e.pointerId); strip.classList.add('on'); move(e); };
  strip.onclick = e => e.preventDefault(); // a touch shouldn't leave the keyboard outline behind
  strip.onpointermove = e => { if (grab !== null) move(e); };
  strip.onpointerup = strip.onpointercancel = () => { grab = null; strip.classList.remove('on'); };
}
const look = v => { if (v === 'auto') delete document.documentElement.dataset.look; else document.documentElement.dataset.look = v; $('look').value = v; set('look', v); };
look(['light', 'dark'].includes(get('look', '')) ? get('look') : 'auto'); $('look').onchange = e => look(e.target.value);
$('open').value = ['bible', ...OPEN].includes(get('open', 'home')) ? get('open') : 'home'; $('open').onchange = e => set('open', e.target.value);
// Rows that the reader has taken off the home screen. The parts still work, and keep their progress. Bible always shows.
let hid = get('hide', '').split(' ').filter(Boolean);
for (const c of document.querySelectorAll('[data-row]')) {
  const k = c.dataset.row, row = document.querySelector(`#vHome a.row[href="#${k}"]`);
  c.checked = !hid.includes(k); row.hidden = !c.checked;
  c.onchange = () => {
    hid = hid.filter(x => x !== k); if (!c.checked) hid.push(k); set('hide', hid.join(' ')); row.hidden = !c.checked;
    if (!c.checked && get('open', 'home') === k) { set('open', 'home'); $('open').value = 'home'; }
  };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'home') home(); });
// Safari clears what a site has saved if it goes unused for a while, but leaves apps on the home screen alone. Said once, in Safari on a phone or tablet.
{
  const u = navigator.userAgent, apple = /iP(hone|ad|od)/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1;
  $('tip').hidden = !apple || !/Version\/.*Safari\//.test(u) || /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA/.test(u) || !!navigator.standalone || matchMedia('(display-mode: standalone)').matches || !!get('tip', '');
  $('tipX').onclick = () => { $('tip').hidden = true; set('tip', '1'); };
}

// What the other two parts use, and the starting gun once they have loaded.
window.Semper = {
  $, el, get, set, BOOKS, OT, title, book, findBook, parseRef, linkRefs, setText, words, note, drop, show, bar, back, jump, tour, ys, extra, plans: [],
  moved() { last = location.hash; },
  start() {
    route();
    if (!('serviceWorker' in navigator)) return;
    // Keeps a copy for use without a connection. A new version that arrives just after opening is shown right away.
    const had = navigator.serviceWorker.controller, t0 = Date.now(); let used = false;
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { used = true; }, { once: true });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !used && Date.now() - t0 < 20000) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }
};
}
