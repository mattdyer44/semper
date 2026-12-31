// Analogy of Faith: the whole Bible in 365 days, arranged by doctrine. The schedule is theology/plan.json.
// In a day, q is the theme phrase from the BSB, v is its verse, and r is the readings: [book, chapter, first verse, last verse].
// Each day has a fixed id, so checkmarks stay with their readings even if the order of the days is changed later.
{
const { $, el, get, set, BOOKS, OT, title, words, jump, tour, show, back, drop, ys, extra, plans } = Semper;
const NAME = 'Analogy of Faith';
let PLAN = null, wait = null; // {sections, days}
const load = () => wait ||= fetch('theology/plan.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(S => {
  const days = []; S.forEach((s, k) => { s.from = days.length + 1; for (const d of s.days) { d.n = days.length + 1; d.s = k; days.push(d); } s.to = days.length; });
  return PLAN = { sections: S, days };
}).catch(e => { wait = null; throw e; });

let done; try { done = JSON.parse(get('theology', '{}')) || {}; } catch { done = {}; } // id -> {v: read or not, at: when}
const isDone = d => !!done[d.id]?.v;
const mark = (d, v) => { done[d.id] = { v, at: Date.now() }; set('theology', JSON.stringify(done)); };
const current = () => PLAN.days.find(d => !isDone(d)) || null;
const count = () => PLAN.days.filter(isDone).length;
plans.push({ key: 'theology', name: NAME, get: () => done, put: d => { done = d; set('theology', JSON.stringify(done)); }, ids: async () => (await load()).days.map(d => String(d.id)) });

/* ---------- one day ---------- */
let at = 1, asked = 0;
const go = n => { at = n; const h = '#theology-' + n; delete ys[h]; location.hash = h; };
const name = ([i, c, a, b]) => title(i, c, a) + (b > a ? '–' + b : '');
async function open(n) {
  const mine = ++asked; at = n;
  show('theo', 'Day ' + n); $('where').firstElementChild.textContent = 'Day ' + n; document.title = `Day ${n}, ${NAME} | Semper`;
  if (!PLAN) { $('tTitle').textContent = NAME; $('tDay').textContent = ''; $('tAbout').hidden = true; $('tBody').replaceChildren(); }
  try { await load(); } catch {
    if (mine !== asked) return; const b = el('button', 'pill', 'Try again'); b.onclick = () => open(n); $('tBody').replaceChildren(el('p', '', 'The plan didn’t load. Check your connection.'), b); return;
  }
  if (mine !== asked) return;
  const d = PLAN.days[n - 1], s = PLAN.sections[d.s], box = document.createDocumentFragment();
  $('tTitle').textContent = s.t; $('tDay').textContent = `Day ${n} of ${PLAN.days.length}`;
  const about = Semper.doctrine?.(s.t); $('tAbout').hidden = !about; if (about) { $('tAbout').href = '#ref-' + about; $('tAbout').textContent = 'About this doctrine'; }
  const q = el('blockquote', 'theme'), text = el('span'), cite = el('cite'), link = el('button', '', title(...d.v));
  link.setAttribute('aria-label', 'Read ' + title(...d.v) + ' in the Bible'); link.onclick = () => jump(...d.v); cite.append(link, ' (BSB)'); q.append(text, cite); box.append(q);
  words(text, '“' + (/^[a-z]/.test(d.q) ? '…' : '') + d.q + (/[.!?]$/.test(d.q) ? '”' : '.”'), d.v[0] < OT);
  // The readings. Inside one, the button at the bottom leads to the day's next reading.
  const list = d.r.map(r => ({ i: r[0], c: r[1], v: r[2] || 0, to: r[3] || 0, name: name(r) }));
  const group = r => r[0] === 18 ? 'Psalm' : r[0] === 19 ? 'Proverbs' : r[0] < OT ? 'Old Testament' : 'New Testament'; let last = '';
  d.r.forEach((r, k) => {
    if (group(r) !== last) box.append(el('h2', 'tg', last = group(r)));
    const b = el('button', 'rd'); b.append(el('span', '', list[k].name)); b.insertAdjacentHTML('beforeend', '<svg class="i"><use href="#s-right"/></svg>'); b.onclick = () => tour(list, k, 'Day ' + n); box.append(b);
  });
  const tick = el('label', 'done'), c = el('input'), after = el('div', 'pills'); c.type = 'checkbox'; c.id = 'tDone'; c.checked = isDone(d); tick.append(c, el('span', '', `I’ve read Day ${n}`)); box.append(tick, after);
  const next = () => { after.replaceChildren(); const x = isDone(d) && current(); if (isDone(d) && !x) after.append(el('p', '', 'You’ve read the whole Bible.')); if (x) { const b = el('button', 'pill on', 'Next: Day ' + x.n); b.onclick = () => go(x.n); after.append(b); } };
  c.onchange = () => { mark(d, c.checked); next(); }; next();
  $('tBody').replaceChildren(box); back();
}

/* ---------- all the days, by doctrine ---------- */
const pick = async box => {
  box.replaceChildren(); try { await load(); } catch { box.append(el('p', '', 'The plan didn’t load. Check your connection.')); return; }
  const n = count(), here = PLAN.days[at - 1], m = el('div', 'meter'), bar = el('i'); bar.style.width = n / PLAN.days.length * 100 + '%'; m.append(bar);
  const top = el('div', 'cf'), x = current(); top.append(el('span', 'small', `${n} of ${PLAN.days.length} days read`));
  if (x && x.n !== at) { const b = el('button', 'pill', 'Go to Day ' + x.n); b.onclick = () => { drop(null); go(x.n); }; top.append(b); }
  const all = el('div', 'docs'); let mine;
  PLAN.sections.forEach((s, k) => {
    const d = el('details'), h = el('summary'), g = el('div', 'cal'), left = s.days.filter(y => !isDone(y)).length; d.open = k === here.s; if (d.open) mine = d;
    h.append(el('span', '', s.t), el('small', '', left ? s.from === s.to ? 'Day ' + s.from : `${s.from}–${s.to}` : 'Read'));
    for (const y of s.days) { const b = el('button', isDone(y) ? 'read' : '', y.n); b.setAttribute('aria-label', `Day ${y.n}${isDone(y) ? ', read' : ''}`); if (y.n === at) b.setAttribute('aria-current', 'true'); b.onclick = () => { drop(null); go(y.n); }; g.append(b); }
    d.append(h, g); all.append(d);
  });
  const foot = el('div', 'cf'), again = el('button', 'pill', 'Start over'), no = el('button', 'pill', 'Cancel'); let sure = false;
  again.hidden = !n; again.onclick = () => { if (!sure) { sure = true; again.textContent = 'Tap again to clear every checkmark'; return; } for (const y of PLAN.days) if (isDone(y)) done[y.id] = { v: false, at: Date.now() }; set('theology', JSON.stringify(done)); drop(null); at === 1 ? open(1) : go(1); };
  no.onclick = () => drop(null); foot.append(again.hidden ? el('span') : again, no);
  box.onclick = null; box.replaceChildren(top, m, all, foot);
  const pane = box.parentElement; requestAnimationFrame(() => { if (mine) pane.scrollTop = mine.offsetTop + mine.offsetHeight > pane.clientHeight ? mine.offsetTop - 12 : 0; });
};

/* ---------- moving around ---------- */
extra.push({
  view: 'theo', pick, flip() {},
  home: () => { const s = $('tCont'); s.textContent = 'A 365-day systematic theology reading plan'; load().then(() => { const d = current(); if (count()) s.textContent = d ? `Day ${d.n}: ${PLAN.sections[d.s].t}` : 'Finished'; }).catch(() => {}); },
  route: h => {
    const m = h.match(/^theology-(\d+)$/);
    if (h === 'theology') { load().catch(() => {}).then(() => { if (location.hash !== '#theology') return; const n = PLAN ? (current() || PLAN.days[0]).n : 1; history.replaceState(null, '', '#theology-' + n); Semper.moved(); open(n); }); return true; }
    if (m && +m[1] >= 1 && +m[1] <= 365) { open(+m[1]); return true; }
    if (h === 'about-theology') {
      const v = $('vPage'), b = el('div', 'bk'), a = el('a', 'pill', '‹ About'); show('page', NAME); document.title = 'About ' + NAME + ' | Semper'; a.href = '#about'; b.append(a);
      v.className = 'dv'; v.replaceChildren(b, el('h1', '', 'About ' + NAME), $('abtTheo').content.cloneNode(true)); scrollTo(0, 0); return true;
    }
  }
});
}
