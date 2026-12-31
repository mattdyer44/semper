// Common Prayer: Morning and Evening Prayer for each day, the reading plan, and the whole 1874 book.
// The text lives in prayer/*.json. The church year is worked out in prayer/calendar.js.
{
const { $, get, set, BOOKS, title, book, findBook, setText, show, bar, back, jump, drop, ys, extra } = Semper;
const NAME = 'Common Prayer';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const data = (() => { const m = {}; return n => m[n] ||= fetch(`prayer/${n}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete m[n]; throw e; }); })();

/* ---------- settings and checked-off readings, saved on this device only ---------- */
const read = (k, d) => { try { return JSON.parse(get(k, 'null')) ?? d; } catch { return d; } };
const put = (k, v) => set(k, JSON.stringify(v));
const P = Object.assign({ help: true, rub: true, lit: false, at: 'm', alt: {}, week: {} }, read('prayer', {}));
const save = () => { put('prayer', P); stale = true; };
let done = read('done', {}); // date -> {v: checked or not, at: when}; the newest change to a date wins
const isDone = d => !!done[d]?.v;
let stale = true;

/* ---------- turning the book's text into HTML ---------- */
const inline = s => esc(s).replace(/\{(\w+)\}/g, '<span class="sc">$1</span>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
function block([k, t, cite], i, lead) {
  const c = cite ? `<span class="cite">${inline(cite)}</span>` : '', id = i == null ? '' : ` id="b${i}"`;
  if (k === 'v') { const m = t.match(/^(\d+) ?([^]*)/); return `<p class="v"${id}><b>${m[1]}</b>${inline(m[2])}</p>`; }
  if (k === 'p') {
    const m = t.match(/^\*(Answer|Minister)\.\*\s*([^]*)/);
    if (m) return `<p class="${m[1] === 'Answer' ? 'resp' : ''}"${id}><span class="who">${m[1]}.</span> ${inline(m[2])}${c}</p>`;
    return `<p${id} class="${lead ? 'lead' : ''}">${inline(t)}${c}</p>`;
  }
  if (k === 'h1' || k === 'h2') return `<h2 class="h2"${id}>${inline(t)}</h2>`;
  if (k === 'h3' || k === 'ps') return `<h3 class="${k}"${id}>${inline(t)}</h3>`;
  return `<p class="${k}"${id}>${inline(t)}</p>`;
}
const blocks = (bs, lead) => bs.map((b, i) => block(b, null, lead && i === 0 && b[0] === 'p' && b[1].length > 160)).join('');

/* ---------- Bible passages: [book, chapter, first verse, chapter, last verse or 0 for the end] ---------- */
const parse = r => { const m = r.match(/^(.+?)(?: (\d+)(?::(\d+)-(\d+))?)?$/); return [m[1], +(m[2] || 1), +(m[3] || 1), +(m[2] || 1), +(m[4] || 0)]; };
const one = b => BOOKS[findBook(b)][2] === 1;
const label = ([b, c, v, , e]) => one(b) ? b : v === 1 && !e ? `${b} ${c}` : e === v ? `${b} ${c}:${v}` : e ? `${b} ${c}:${v}–${e}` : `${b} ${c}:${v} to the end`;
const labels = refs => refs.map((r, i) => i && refs[i - 1][0] === r[0] ? label(r).slice(r[0].length + 1) : label(r)).join('; ');
const passage = async (el, [b, c, v, , e]) => { const i = findBook(b), chs = await book(BOOKS[i][1]), box = document.createDocumentFragment(); setText(box, chs[c - 1], i, v, e || 999); el.replaceChildren(box); };
const nice = r => esc(r.replace('-', '–'));
const readLink = r => { const p = parse(r); return `<button class="go" data-go="${findBook(p[0])},${p[1]},${p[2] > 1 ? p[2] : 0}">${nice(r)}</button>`; };
const planLinks = r => [r.ot, r.nt, r.ps].map(readLink).join(' · ');

/* ---------- today's service ---------- */
const hourEve = () => new Date().getHours() >= 15;
let day = todayN(), eve = hourEve(), plan = null, token = 0;
const slot = () => todayN() + (hourEve() ? 'e' : 'm');
let seen = slot();
// Left open since this morning or yesterday: move on, unless the reader had chosen another day or service
const catchUp = () => { if (slot() === seen) return false; const was = day + (eve ? 'e' : 'm') === seen; seen = slot(); if (was) { day = todayN(); eve = hourEve(); stale = true; } return was; };
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const fromIso = s => Date.parse(s) / 864e5;
const tick = (d, text) => `<label class="done"><input type="checkbox" data-done="${d}" ${isDone(d) ? 'checked' : ''}><span>${text}</span></label>`;
const pickOne = (list, n) => list[((n % list.length) + list.length) % list.length];
const longDate = I => `${I.wd}, ${I.mo} ${I.d}${I.y === ymd(todayN())[0] ? '' : ', ' + I.y}`;

const head = () => {
  const I = dayInfo(day), name = eve ? 'Evening Prayer' : 'Morning Prayer';
  bar(I.mo, I.d, eve); document.title = name + ' | Semper';
  $('pTitle').textContent = name; $('pDate').textContent = longDate(I);
  $('feast').textContent = I.name; $('toToday').hidden = day === todayN();
};
async function renderOffice() {
  const my = ++token, I = dayInfo(day), office = eve ? 'evening' : 'morning';
  stale = false; head();
  let O, psalter, propers, holy;
  try { [O, psalter, propers, holy, plan] = await Promise.all(['offices', 'psalter', 'propers', 'holy-lessons', 'plan'].map(data)); }
  catch { if (my === token) { stale = true; $('pToday').hidden = true; $('steps').innerHTML = '<div class="box" style="margin-top:20px"><p>The prayer book didn’t load. Check your connection.</p><button class="pill" id="retry">Try again</button></div>'; $('retry').onclick = renderOffice; } return; }
  if (my !== token) return;
  const row = plan.find(r => r.d === iso(day)), sat = dow(day) === 6, first = plan[0].d, lastD = plan[plan.length - 1].d;
  const H = I.lessons && holy.find(h => h.id === I.lessons);
  const here = !!row && !H && P.at === (eve ? 'e' : 'm');
  const L = H ? (eve ? H.l.slice(2) : H.l.slice(0, 2)) : here ? [[parse(row.ot)], [parse(row.nt)]] : null;
  const pbook = psalter.find(p => p.day === I.psalms)[eve ? 'e' : 'm'];

  $('pToday').hidden = false;
  $('pToday').innerHTML = (L ? `<p><strong>Readings:</strong> ${esc(labels(L[0]))}; ${esc(labels(L[1]))}</p>` : '') +
    `<p><strong>Psalms:</strong> ${here && !P.alt.psalms ? nice(row.ps.replace('Psalm ', '')) : [...new Set(pbook.filter(b => b[0] === 'ps').map(b => b[1].replace('Psalm ', '')))].join(', ')}</p>` +
    (H && row ? '<p class="small">A holy day: the lessons come from the prayer book.</p>' : '');

  const S = O.find(o => o.id === 'sentences'), V = O.find(o => o.id === 'venite'), steps = weekSteps(O, office);
  const collect = id => propers.find(p => p.id === id);
  const lesson = refs => refs.map(r => `<h3 class="h3">${esc(label(r))}</h3><div class="bt" data-pass='${esc(JSON.stringify(r))}'></div>`).join('');
  const fill = {
    sentence: () => block(pickOne(!eve && S.seasons[I.sent] || (I.sent === 'penitence' ? S.general.slice(4) : S.general), day + (eve ? 7 : 0))),
    venite: () => I.name === 'Easter Day' ? '<p class="r">On Easter Day these anthems take the place of the Venite.</p>' + blocks(V.easter) : blocks(V.usual),
    psalms: () => {
      const bookPs = blocks(pbook); if (!here) return bookPs;
      const mine = `<h3 class="ps">${nice(row.ps)}</h3><div class="bt" data-pass='${esc(JSON.stringify(parse(row.ps)))}'></div>`;
      return altHtml('psalms', [['Whole psalm', mine], [typeof I.psalms === 'number' ? `Book’s psalms, day ${I.psalms}` : 'Book’s psalms', bookPs]]);
    },
    lesson1: () => L ? lesson(L[0]) : noReading(),
    lesson2: () => L ? lesson(L[1]) + (row && !H ? tick(row.d, 'I’ve done today’s readings') : row ? `<div class="box" style="margin-top:16px"><p>Your reading plan also has ${planLinks(row)} today, if you’d like to keep up.</p>${tick(row.d, 'Done')}</div>` : '') : '',
    collect: () => {
      const c = collect(I.collect), ex = I.extra.map(collect);
      return `<h3 class="h3">${esc(I.feast && I.feast.c === c.id ? I.name : c.title)}</h3>` + blocks(c.collect, true) +
        ex.map(e => `<h3 class="h3">${e.id === 'adv1' ? 'Repeated through Advent' : 'Repeated through Lent'}</h3>` + blocks(e.collect)).join('') +
        `<details><summary><span class="small">Epistle and Gospel: ${esc(c.title)}</span></summary>${blocks(c.epistle, false)}${blocks(c.gospel, false)}</details>`;
    },
    own: () => '<p>Name the people and needs on your mind, and give thanks for the day.</p><p><a href="#prayerbook-occasions">Prayers for particular needs</a>, such as the sick, travelers, and the nation.</p>'
  };
  function noReading() {
    if (row) return `<div class="box"><p>Your weekday readings are set for ${eve ? 'Morning' : 'Evening'} Prayer: ${planLinks(row)}.</p>${tick(row.d, 'Done')}</div>`;
    if (iso(day) < first) return `<div class="box"><p>The three-year reading plan starts Monday, January 4, 2027, with ${planLinks(plan[0])}. Until then, read any passage you like here.</p></div>`;
    if (iso(day) > lastD) return '<div class="box"><p>The three-year plan is finished. Read any passage you like here.</p></div>';
    const left = plan.filter(r => r.d < iso(day) && r.d >= iso(day - 5) && !isDone(r.d));
    return `<div class="box"><p>${sat ? 'Saturday has no assigned reading.' : 'No reading is assigned today.'} ${left.length ? 'Still open from this week:' : 'You’re caught up for the week.'}</p>${left.map(r => tick(r.d, planLinks(r))).join('')}</div>`;
  }
  const w0 = steps.find(s => WEEK[s.id])?.id;
  $('steps').innerHTML = steps.filter(s => (!s.only || I.lessons === s.only) && !(s.id === 'lesson2' && !L)).map(s => {
    const inner = s.parts.map(p => p.slot ? fill[p.slot]() : p.alt ? altHtml(office + '-' + s.id, p.alt.map(a => [a.name, blocks(a.blocks, true)])) : blocks(p.blocks, true)).join('');
    const t = s.id === 'lesson1' && !L ? 'Readings' : s.title, top = `<h2>${esc(t)}</h2>`;
    const help = s.id === 'psalms' && here && !P.alt.psalms ? 'One whole psalm from your reading plan.' : s.id === 'lesson1' && !L ? '' : s.help, say = help ? `<p class="help">${esc(help)}</p>` : '';
    const wk = s.id === w0 ? `<p class="small wkl">${picks(day) ? `Your choice for ${I.wd}.` : ''} <a href="#week">${picks(day) ? 'Change your week' : 'Choose prayers for each weekday'}</a></p>` : '';
    return wk + `<section class="step" id="s-${s.id}" data-t="${esc(t)}">` + (s.optional ? `<details ${s.id === 'litany' && P.lit ? 'open' : ''}><summary>${top}</summary>${say}<div class="body">${inner}</div></details><p class="help">Optional.</p>` : `${top}${say}<div class="body">${inner}</div>`) + '</section>';
  }).join('') + `<p class="end">Here ends ${eve ? 'Evening' : 'Morning'} Prayer.</p><p class="small mid"><a href="#about-prayer">About this prayer book</a></p>`;
  await lessons($('steps'));
}
const lessons = box => Promise.all([...box.querySelectorAll('[data-pass]')].map(el => {
  el.innerHTML = '<p class="small">Loading…</p>';
  return passage(el, JSON.parse(el.dataset.pass)).catch(() => { el.innerHTML = '<p class="small">This passage didn’t load. Check your connection, then open the page again.</p>'; stale = true; });
}));
function altHtml(key, opts) {
  const on = Math.min(P.alt[key] || 0, opts.length - 1);
  return `<div class="alts" role="group" aria-label="Choose one">${opts.map((o, i) => `<button class="pill ${i === on ? 'on' : ''}" data-alt="${key}" data-i="${i}" aria-pressed="${i === on}">${esc(o[0])}</button>`).join('')}</div>` +
    opts.map((o, i) => `<div data-opt="${key}" ${i === on ? '' : 'hidden'}>${o[1]}</div>`).join('');
}

/* ---------- which of the later prayers to use on each weekday ---------- */
const WEEK = { authority: 'Civil authority', ministers: 'Ministers and people', conditions: 'All conditions of men', congress: 'Congress', litany: 'The Litany' };
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SUGGEST = { 1: ['authority'], 2: ['ministers'], 3: ['litany'], 4: ['conditions'], 5: ['litany'] };
const picks = n => { const a = (P.week?.[dow(n)] || []).filter(x => WEEK[x]); return a.length ? a : null; };
function weekSteps(O, office) {
  const all = O.find(o => o.id === office).steps, mine = picks(day);
  if (!mine) return all;
  const find = id => all.find(s => s.id === id) || O.filter(o => o.steps).flatMap(o => o.steps).find(s => s.id === id);
  // Chosen prayers show in full. In the evening the Litany stays folded, since it is long.
  const chosen = mine.map(id => ({ ...find(id), optional: id === 'litany' && office === 'evening' }));
  const at = all.findIndex(s => WEEK[s.id]);
  return [...all.slice(0, at), ...chosen, ...all.slice(at).filter(s => !WEEK[s.id])];
}
function renderWeek(m) {
  const opts = (on, first, skip) => `<option value="">${first}</option>` + Object.entries(WEEK).filter(([k]) => k !== skip).map(([k, t]) => `<option value="${k}" ${k === on ? 'selected' : ''}>${t}</option>`).join('');
  const row = d => {
    const [a, b] = P.week?.[d] || [];
    return `<tr><th scope="row">${DAYS[d]}</th><td><select class="sel" data-wk="${d}" data-n="0" aria-label="${DAYS[d]} prayer">${opts(a, 'All prayers')}</select>` +
      (a ? `<select class="sel" data-wk="${d}" data-n="1" aria-label="${DAYS[d]} second prayer">${opts(b, 'Add a second prayer', a)}</select>` : '') + '</td></tr>';
  };
  m.innerHTML = shell('#prayer', 'Prayer') + `<h1>Prayers for the week</h1>
    <p>These are the prayers for others near the end of the service. The 1874 book uses them all. In private prayer you can choose one or two for each weekday.</p>
    <table class="wk"><thead><tr><th scope="col">Day</th><th scope="col">Prayer</th></tr></thead><tbody>${[1, 2, 3, 4, 5].map(row).join('')}<tr><th scope="row">Weekend</th><td class="all">All prayers</td></tr></tbody></table>
    <div class="box"><p>The Litany is the traditional choice for Wednesday and Friday.</p></div>
    <div class="pills" style="margin-top:16px"><button class="pill" id="wkS">Use a suggested week</button><button class="pill" id="wkA">All prayers every day</button></div>
    <p class="small" style="margin-top:16px">Your choices save by themselves on this device. They apply to Morning and Evening Prayer. In the evening, tap the Litany’s heading to open it. The rest of the service stays the same.</p>`;
  const keep = w => { P.week = w; save(); };
  m.querySelectorAll('[data-wk]').forEach(el => { el.onchange = () => {
    const d = el.dataset.wk, n = +el.dataset.n, a = [...(P.week?.[d] || [])];
    if (n) a[1] = el.value; else { a[0] = el.value; if (a[1] === a[0]) a[1] = ''; }
    keep({ ...P.week, [d]: a[0] ? a.filter(Boolean) : [] });
    renderWeek(m); m.querySelector(`[data-wk="${d}"][data-n="${n}"]`)?.focus({ preventScroll: true });
  }; });
  $('wkS').onclick = () => { keep(structuredClone(SUGGEST)); renderWeek(m); };
  $('wkA').onclick = () => { keep({}); renderWeek(m); };
}

/* ---------- prayer settings ---------- */
function renderSettings(m) {
  const box = (k, t) => `<label class="set"><span>${t}</span><input type="checkbox" data-set="${k}" ${P[k] ? 'checked' : ''}></label>`;
  m.innerHTML = shell('#prayer', 'Prayer') + `<h1>Prayer settings</h1><div class="sets">
    ${box('help', 'Show short explanations')}${box('rub', 'Show the book’s instructions (in red)')}${box('lit', 'Always open the Litany')}
    <label class="set"><span>Weekday Bible readings at</span><select id="sAt"><option value="m">Morning</option><option value="e">Evening</option></select></label>
    <a class="set" href="#week"><span>Prayers for each weekday</span><u>Choose</u></a>
    <a class="set" href="#backup"><span>Back up or restore reading progress</span><u>Open</u></a></div>`;
  $('sAt').value = P.at; $('sAt').onchange = e => { P.at = e.target.value; save(); };
  m.querySelectorAll('[data-set]').forEach(i => { i.onchange = () => { P[i.dataset.set] = i.checked; save(); apply(); }; });
}
const apply = () => { document.body.classList.toggle('nohelp', !P.help); document.body.classList.toggle('norub', !P.rub); };

/* ---------- reading plan ---------- */
let yr = null;
const counts = () => { const c = $('cnt'); if (c && plan) { const n = plan.filter(r => isDone(r.d)).length; c.textContent = `${n} of ${plan.length} days done`; $('pbar').style.width = n / plan.length * 100 + '%'; } };
async function renderPlan(m) {
  plan = await data('plan');
  const t = iso(todayN());
  yr ||= Math.min(2029, Math.max(2027, +t.slice(0, 4)));
  const rows = plan.filter(r => r.d.startsWith(yr)), weeks = [];
  rows.forEach((r, i) => { if (i % 5 === 0) weeks.push([]); weeks.at(-1).push(r); });
  m.innerHTML = shell('#prayer', 'Prayer') + `<h1>Three-year reading plan</h1><p class="small">Monday to Friday: an Old Testament chapter, a New Testament chapter, and a psalm. Saturdays are for catching up.</p>
    <div class="meter"><i id="pbar"></i></div><p class="small" id="cnt" style="margin-bottom:4px"></p><p class="small" style="margin:0 0 14px"><a href="#backup">Back up or restore your progress</a></p>
    <div class="pills">${[2027, 2028, 2029].map((y, i) => `<button class="pill ${y === yr ? 'on' : ''}" data-yr="${y}" aria-pressed="${y === yr}">Year ${i + 1}</button>`).join('')}</div>` +
    weeks.map((w, i) => {
      const mon = fromIso(w[0].d), now = t >= w[0].d && t <= iso(mon + 6), [, mm, dd] = ymd(mon);
      return `<section class="week ${now ? 'now' : ''}"><h3>Week ${i + 1}, ${MO[mm - 1]} ${dd}${now ? ' (this week)' : ''}</h3>` + w.map(r => {
        const I = dayInfo(fromIso(r.d));
        return `<div class="day"><label><input type="checkbox" data-done="${r.d}" ${isDone(r.d) ? 'checked' : ''} aria-label="Done, ${I.wd} ${I.mo} ${I.d}"></label><span class="dt">${I.wd.slice(0, 3)} ${I.d}</span><div class="l">${[r.ot, r.nt, r.ps].map(readLink).join('')}${I.lessons ? `<span class="hd">${esc(I.name)}: the prayer book has its own lessons</span>` : ''}</div></div>`;
      }).join('') + '</section>';
    }).join('');
  counts();
}

/* ---------- backup and restore: a small file the reader keeps ---------- */
const BK = 'semper-progress.txt';
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const ticked = () => Object.keys(done).filter(isDone).length;
const nDays = n => `${n} ${n === 1 ? 'day' : 'days'}`;
function lastBackup() {
  const b = read('backup', null);
  if (!b?.at) return 'No backup has been made on this device yet.';
  return `Last backup from this device: ${new Date(b.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}, with ${nDays(b.n)} checked.`;
}
async function renderBackup(m) {
  plan = await data('plan');
  const n = ticked();
  m.innerHTML = shell('#readings', 'Reading plan') + `<h1>Back up your progress</h1>
    <p>Your checkmarks save by themselves on this device. A backup is a small file that protects them if you lose or replace it, and lets you move them to another device.</p>
    <div class="box"><p>${nDays(n)} checked on this device.</p><p id="bkLast">${lastBackup()}</p></div>
    <h2>Back up</h2>
    <ol class="how">${iphone ? '<li>Tap <strong>Back up now</strong>.</li><li>Choose <strong>Save to Files</strong>, then pick a folder in iCloud Drive.</li><li>Tap <strong>Save</strong>. If it asks about an older backup, choose <strong>Replace</strong>.</li>'
      : '<li>Choose <strong>Back up now</strong>. The file goes to your Downloads folder.</li><li>Move it somewhere safe, such as a cloud drive.</li><li>Keep the newest file. You can delete older ones.</li>'}</ol>
    <p><button class="pill on" id="bkGo" ${n ? '' : 'disabled'}>Back up now</button></p><p class="small" id="bkMsg" role="status">${n ? '' : 'There’s nothing to back up until you check off a day.'}</p>
    <h2>Restore</h2>
    <ol class="how"><li>Open this page on the device you want to use.</li><li>Tap <strong>Choose backup file</strong> and pick <strong>${BK}</strong>.</li></ol>
    <p>Restoring adds the backup to what’s already here. If a day was changed in both places, the newer change is kept.</p>
    <p>A backup from the separate prayer book app works here too.</p>
    <p><button class="pill" id="rsGo">Choose backup file</button><input type="file" id="rsFile" accept=".txt,text/plain" hidden></p><p class="small" id="rsMsg" role="status"></p>
    <p class="small" style="margin-top:24px">The file holds only your checkmarks and their dates. Settings such as text size aren’t included.</p>`;
  $('bkGo').onclick = backUp;
  $('rsGo').onclick = () => $('rsFile').click();
  $('rsFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f, m); };
}
async function backUp() {
  const n = ticked(), file = new File([JSON.stringify({ app: 'semper', version: 1, saved: new Date().toISOString(), done }, null, 1)], BK, { type: 'text/plain' });
  const ok = t => { put('backup', { at: Date.now(), n }); $('bkLast').textContent = lastBackup(); $('bkMsg').textContent = t; };
  if (iphone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); ok('Done. If you chose Save to Files, your backup is in the folder you picked.'); }
    catch (e) { $('bkMsg').textContent = e.name === 'AbortError' ? 'No backup was made.' : 'The backup didn’t work. Please try again.'; }
    return;
  }
  const a = document.createElement('a'), u = URL.createObjectURL(file);
  a.href = u; a.download = BK; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  ok('Done. Look for the file in your Downloads folder.');
}
async function restore(file, m) {
  const say = t => { $('rsMsg').textContent = t; };
  let b; try { b = file.size < 2e6 && JSON.parse(await file.text()); } catch {}
  if (!['semper', 'prayer-book'].includes(b?.app) || !b.done || typeof b.done !== 'object') return say('That isn’t a Semper or prayer book backup. Nothing was changed.');
  const days = new Set(plan.map(r => r.d)), now = Date.now(), before = ticked(); let found = 0;
  for (const d of Object.keys(b.done)) {
    const x = b.done[d];
    if (!days.has(d) || typeof x?.v !== 'boolean' || !Number.isFinite(x.at)) continue;
    found++; const at = Math.min(x.at, now);
    if (!done[d] || at > done[d].at) done[d] = { v: x.v, at };
  }
  if (!found) return say('That backup has no checkmarks in it. Nothing was changed.');
  put('done', done); stale = true;
  const n = ticked();
  await renderBackup(m);
  $('rsMsg').textContent = n === before ? `Restored. This device already had everything, with ${nDays(n)} checked.` : `Restored. This device now has ${nDays(n)} checked.`;
}

/* ---------- the whole book, its search, and the church year ---------- */
const shell = (to, name, more = '') => `<div class="bk"><a class="pill" href="${to}">‹ ${name}</a>${more}</div>`;
let q = '';
async function renderBook(m) {
  const B = await data('book'), g = {};
  B.forEach(s => (g[s.group] ||= []).push(s));
  const order = ['Daily prayer', 'Sunday and season', 'Psalms', 'Services of the church', 'Ministry', 'Front matter'];
  m.innerHTML = shell('#prayer', 'Prayer') + `<h1>The Book of Common Prayer</h1><p class="small">Reformed Episcopal Church, 1874, in contemporary language. An unofficial edition.</p>
    <div class="fld"><input id="pq" class="field" type="search" placeholder="Search the prayer book" aria-label="Search the prayer book" autocomplete="off"><button class="clr" type="button" aria-label="Clear the search"><svg class="i"><use href="#s-x"/></svg></button></div><div id="pHits"></div>
    <div class="list" id="toc">${order.map(k => `<h2>${k}</h2>` + (k === 'Sunday and season' ? '<a class="i" href="#calendar">Calendar of the church year</a>' : '') + g[k].map(s => `<a class="i" href="#prayerbook-${s.id}">${esc(s.title)}</a>`).join('')).join('')}</div>`;
  $('pq').value = q; $('pq').oninput = e => { q = e.target.value; find(B); }; find(B);
}
async function renderPart(m, sub) {
  const [id, at] = sub.split('--'), s = (await data('book')).find(x => x.id === id);
  if (!s) { location.replace('#prayerbook'); return; }
  const kind = s.blocks.filter(b => b[0] === 'h2').length > 2 ? 'h2' : s.blocks.filter(b => b[0] === 'h3').length > 4 && id !== 'morning-order' ? 'h3' : '';
  const marks = s.blocks.map((b, i) => [b, i]).filter(([b]) => b[0] === (id === 'psalter' ? 'h1' : kind) && !/^\*?We beseech/.test(b[1]));
  m.innerHTML = shell('#prayerbook', 'Book', marks.length > 3 ? `<select id="goTo" class="sel" aria-label="Go to"><option value="">Go to…</option>${marks.map(([b, i]) => `<option value="${i}">${esc(b[1].replace(/[*{}]/g, '').slice(0, 70))}</option>`).join('')}</select>` : '') + '<div class="txt">' + s.blocks.map((b, i) => block(b, i)).join('') + '</div>';
  if ($('goTo')) $('goTo').onchange = e => { if (e.target.value) $('b' + e.target.value).scrollIntoView(); };
  if (at && $('b' + at)) { $('b' + at).classList.add('flash'); $('b' + at).scrollIntoView({ block: 'center' }); return true; }
}
function find(B) {
  const w = q.trim().toLowerCase(); $('toc').hidden = w.length > 2;
  if (w.length < 3) { $('pHits').innerHTML = ''; return; }
  const out = []; let n = 0;
  for (const s of B) s.blocks.forEach((b, i) => {
    const t = b[1].replace(/[*{}]/g, ''), k = t.toLowerCase().indexOf(w);
    if (k < 0 || ++n > 60) return;
    const a = Math.max(0, k - 50), z = k + w.length + 90;
    out.push(`<a class="res" href="#prayerbook-${s.id}--${i}"><b>${esc(s.title)}</b>${a ? '…' : ''}${esc(t.slice(a, k))}<mark>${esc(t.slice(k, k + w.length))}</mark>${esc(t.slice(k + w.length, z))}${z < t.length ? '…' : ''}</a>`);
  });
  $('pHits').innerHTML = `<p class="small">${n ? (n > 60 ? `First 60 of ${n} places` : n === 1 ? '1 place' : n + ' places') : 'Nothing found. Try one word, or a different spelling.'}</p>` + out.join('');
}
let cy = null;
function renderCalendar(m) {
  cy ||= ymd(day)[0];
  m.innerHTML = shell('#prayerbook', 'Book') + `<h1>Church year ${cy}</h1><div class="pills"><button class="pill" data-cy="-1">‹ ${cy - 1}</button><button class="pill" data-cy="1">${cy + 1} ›</button></div><p class="small" style="margin-top:12px">Tap a day to open its service.</p><div class="list">` +
    year(cy).list.map(f => { const [, a, b] = ymd(f.n); return `<a class="i" href="#prayer" data-day="${f.n}">${esc(f.name)}<span>${MO[a - 1].slice(0, 3)} ${b}</span></a>`; }).join('') + '</div>';
}
function renderAbout(m) {
  m.innerHTML = shell('#about', 'About') + `<h1>About Common Prayer</h1>
    <p>This is my adaptation of the 1874 Book of Common Prayer of the Reformed Episcopal Church, in today’s English. It’s unofficial. The church didn’t produce, review or endorse it.</p>
    <h2>New to a prayer book?</h2>
    <p>Start at the top and work your way down. If you’re alone, read both parts of the back-and-forth. The short explanations can be turned off in <a href="#prayer-settings">Prayer settings</a>.</p>
    <h2>The reading plan</h2>
    <p>I added this. It isn’t in the 1874 book. It goes through three years, Monday to Friday, with an Old Testament chapter, a New Testament chapter and a psalm each day. Saturday is for catching up.</p>
    <h2>Sources</h2>
    <p>The 1874 book and the Berean Standard Bible are both in the public domain.</p>
    <p>I made this with the help of AI. If you find a mistake, please tell me which page it’s on: <a href="mailto:matt@beingredeemed.com?subject=Prayer%20book%20correction">matt@beingredeemed.com</a>.</p>`;
}

/* ---------- choosing a day ---------- */
let py = 0, pm = 0;
const pick = box => {
  if (!py) [py, pm] = ymd(day);
  const first = D(py, pm, 1), n = D(pm === 12 ? py + 1 : py, pm % 12 + 1, 1) - first, feasts = new Map(year(py).list.map(f => [f.n, f.name]));
  box.innerHTML = `<div class="mh"><button class="ib" data-mv="-1" aria-label="Previous month"><svg class="i"><use href="#s-left"/></svg></button><b>${MO[pm - 1]} ${py}</b><button class="ib" data-mv="1" aria-label="Next month"><svg class="i"><use href="#s-right"/></svg></button></div>
    <div class="cal" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal">${'<span></span>'.repeat(dow(first))}` +
    Array.from({ length: n }, (_, i) => { const d = first + i, f = feasts.get(d); return `<button data-n="${d}" class="${f ? 'red' : ''} ${d === todayN() ? 'tod' : ''}" ${d === day ? 'aria-current="true"' : ''} aria-label="${MO[pm - 1]} ${i + 1}${f ? ', ' + esc(f) : ''}">${i + 1}</button>`; }).join('') +
    `</div><div class="cf"><span class="small">Sundays and holy days are in red.</span><button class="pill" data-n="${todayN()}">Today</button></div>`;
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mv) { pm += +b.dataset.mv; if (pm < 1) { pm = 12; py--; } if (pm > 12) { pm = 1; py++; } if (py < 1901) { py = 1901; pm = 1; } if (py > 2199) { py = 2199; pm = 12; } pick(box); box.querySelector(`[data-mv="${b.dataset.mv}"]`).focus(); return; }
    if (b.dataset.n) { drop(null); go(+b.dataset.n); }
  };
};
const go = (n, e = eve) => { day = n; eve = e; py = 0; renderOffice(); scrollTo(0, 0); };

/* ---------- moving around ---------- */
const PAGES = { readings: renderPlan, week: renderWeek, backup: renderBackup, calendar: renderCalendar, prayerbook: renderBook, 'prayer-settings': renderSettings, 'about-prayer': renderAbout };
const TITLES = { readings: 'Reading plan', week: 'Prayers for the week', backup: 'Back up', calendar: 'Church year', 'prayer-settings': 'Prayer settings', 'about-prayer': 'About Common Prayer' };
let opened = false, pages = 0;
const page = async h => {
  const m = $('vPage'), part = h.startsWith('prayerbook-') ? h.slice(11) : '';
  show('page', NAME); document.title = (TITLES[h] || 'The Book of Common Prayer') + ' | Semper'; m.replaceChildren(); m.className = 'pr';
  let kept; const mine = ++pages;
  try { kept = await (part ? renderPart(m, part) : PAGES[h](m)); }
  catch (e) { console.error(e); m.innerHTML = shell('#prayer', 'Prayer') + '<p>This page didn’t load. Check your connection and try again.</p>'; }
  if (mine !== pages || kept || location.hash !== '#' + h) return;
  const now = h === 'readings' && !opened && m.querySelector('.week.now');
  if (h === 'readings') opened = true;
  if (now) now.scrollIntoView(); else if (part || h === 'backup' || h === 'week') scrollTo(0, 0); else back();
};
extra.push({
  view: 'pray', pick, flip: e => { if (e !== eve) go(day, e); },
  home: () => { $('pCont').textContent = hourEve() ? 'Evening Prayer' : 'Morning Prayer'; },
  route: h => {
    if (h === 'prayer') {
      show('pray', NAME); py = 0; if (catchUp()) delete ys['#prayer'];
      if (!stale) { head(); back(); return true; }
      scrollTo(0, 0); const mine = token + 1; renderOffice().then(() => { if (mine === token && !$('vPray').hidden && scrollY < 5) back(); });
      return true;
    }
    if (PAGES[h] || h.startsWith('prayerbook-')) { page(h); return true; }
  }
});
$('toToday').onclick = () => go(todayN());
document.addEventListener('change', e => {
  const d = e.target.dataset?.done; if (!d) return;
  done[d] = { v: e.target.checked, at: Date.now() }; put('done', done);
  document.querySelectorAll(`input[data-done="${d}"]`).forEach(i => { i.checked = e.target.checked; });
  if ($('vPray').hidden) stale = true; counts();
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-alt],[data-yr],[data-cy],[data-day]'); if (!t) return;
  if (t.dataset.go) { e.preventDefault(); jump(...t.dataset.go.split(',').map(Number)); return; }
  if (t.dataset.alt) {
    const k = t.dataset.alt; P.alt[k] = +t.dataset.i; put('prayer', P);
    document.querySelectorAll(`[data-alt="${k}"]`).forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); });
    document.querySelectorAll(`[data-opt="${k}"]`).forEach((o, i) => { o.hidden = i !== P.alt[k]; });
    if (k === 'psalms') stale = true; return;
  }
  if (t.dataset.yr) { yr = +t.dataset.yr; renderPlan($('vPage')); scrollTo(0, 0); return; }
  if (t.dataset.cy) { cy += +t.dataset.cy; renderCalendar($('vPage')); return; }
  if (t.dataset.day) { day = +t.dataset.day; stale = true; delete ys['#prayer']; }
});
$('jump').onclick = () => {
  $('stepList').innerHTML = [...document.querySelectorAll('.step')].map(s => `<button class="set" data-to="${s.id}">${esc(s.dataset.t)}</button>`).join('');
  $('dSteps').showModal(); $('dSteps').scrollTop = 0;
};
$('stepList').onclick = e => { const a = e.target.closest('[data-to]'); if (!a) return; $('dSteps').close(); const s = $(a.dataset.to); if (s.firstElementChild.tagName === 'DETAILS') s.firstElementChild.open = true; s.scrollIntoView(); };
$('dSteps').onclick = e => { if (e.target === $('dSteps')) $('dSteps').close(); };
$('stepsX').onclick = () => $('dSteps').close();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('vPray').hidden && catchUp()) { drop(null); go(day, eve); } });
apply();
}
