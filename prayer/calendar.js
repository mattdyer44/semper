// The church year, by the rules in the book's Calendar. Dates are UTC-midnight day numbers, so clocks never matter.
const DAY = 864e5;
const D = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
const ymd = n => { const t = new Date(n * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
const dow = n => new Date(n * DAY).getUTCDay(); // 0 = Sunday

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4,
    g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433),
    mo = Math.floor((h + l - 7 * m + 90) / 25);
  return D(y, mo, (h + l - 7 * m + 33 * mo + 19) % 32);
}
const advent = y => { const nov30 = D(y, 11, 30), w = dow(nov30); return w <= 3 ? nov30 - w : nov30 + 7 - w; };
const sundayAfter = n => n + 7 - dow(n); // first Sunday strictly after n

const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third', 'Twenty-fourth', 'Twenty-fifth', 'Twenty-sixth', 'Twenty-seventh'];

// Every Sunday and holy day of a civil year: {n: day number, id, name, c: collect id, l: lessons id, holy}
function feasts(y) {
  const E = easter(y), A = advent(y), out = [];
  const add = (n, name, c, l = c, holy = false) => out.push({ n, name, c, l, holy });
  // Sundays between Christmas and Epiphany that fall in January
  const s1 = sundayAfter(D(y - 1, 12, 25));
  for (const [s, i] of [[s1, 1], [s1 + 7, 2]])
    if (s >= D(y, 1, 1) && s < D(y, 1, 6)) add(s, `The ${ORD[i]} Sunday after Christmas`, 'circ', 'xmas' + i);
  if (!out.some(f => f.n === D(y, 1, 1))) add(D(y, 1, 1), 'The Circumcision of Christ', 'circ', null, true);
  add(D(y, 1, 6), 'The Epiphany', 'epiph', 'epiph', true);
  const sept = E - 63;
  let k = 1;
  for (let s = sundayAfter(D(y, 1, 6)); s < sept; s += 7, k++) add(s, `The ${ORD[k]} Sunday after the Epiphany`, 'ep' + k);
  add(sept, 'Septuagesima Sunday', 'sept'); add(E - 56, 'Sexagesima Sunday', 'sexa'); add(E - 49, 'Quinquagesima Sunday', 'quin');
  add(E - 46, 'Ash Wednesday', 'ashw', 'ashw', true);
  for (let i = 1; i <= 5; i++) add(E - 49 + 7 * i, `The ${ORD[i]} Sunday in Lent`, 'lent' + i);
  add(E - 7, 'The Sunday next before Easter', 'palm');
  add(E - 6, 'Monday before Easter', 'palm', 'hmon', true); add(E - 5, 'Tuesday before Easter', 'palm', 'htue', true);
  add(E - 4, 'Wednesday before Easter', 'palm', 'hwed', true); add(E - 3, 'Thursday before Easter', 'palm', 'hthu', true);
  add(E - 2, 'Good Friday', 'gfri', 'gfri', true); add(E - 1, 'Easter Even', 'hsat', 'hsat', true);
  add(E, 'Easter Day', 'easter', 'easter', true);
  add(E + 1, 'Monday in Easter Week', 'emon', 'emon', true); add(E + 2, 'Tuesday in Easter Week', 'etue', 'etue', true);
  for (let i = 1; i <= 5; i++) add(E + 7 * i, `The ${ORD[i]} Sunday after Easter`, 'east' + i);
  add(E + 39, 'Ascension Day', 'asc', 'asc', true); add(E + 42, 'The Sunday after Ascension Day', 'asc1');
  add(E + 49, 'Whitsunday (Pentecost)', 'whit', 'whit', true);
  add(E + 50, 'Monday in Whitsun Week', 'wmon', null, true); add(E + 51, 'Tuesday in Whitsun Week', 'wtue', null, true);
  add(E + 56, 'Trinity Sunday', 'trinity', 'trinity', true);
  const T = (A - (E + 56)) / 7 - 1; // Sundays after Trinity
  for (let i = 1; i <= T; i++) {
    let c = 't' + i;
    if (i === T) c = 't25';                                   // the book's rule: the last one is always "the next before Advent"
    else if (i >= 25) c = 'ep' + (6 - (T - 1 - i));           // extra Sundays borrow the unused Epiphany services
    add(E + 56 + 7 * i, i === T ? `The ${ORD[i]} Sunday after Trinity, next before Advent` : `The ${ORD[i]} Sunday after Trinity`, c, 't' + i);
  }
  for (let i = 1; i <= 4; i++) if (A + 7 * (i - 1) !== D(y, 12, 25)) add(A + 7 * (i - 1), `The ${ORD[i]} Sunday in Advent`, 'adv' + i);
  add(D(y, 12, 25), 'Christmas Day', 'xmas', 'xmas', true);
  const s2 = sundayAfter(D(y, 12, 25));
  if (s2 <= D(y, 12, 31)) add(s2, 'The First Sunday after Christmas', 'xmas1');
  // A holy day outranks a Sunday that falls on the same date
  const by = new Map();
  for (const f of out) if (!by.has(f.n) || f.holy) by.set(f.n, f);
  return { E, A, T, S: (sept - sundayAfter(D(y, 1, 6))) / 7, list: [...by.values()].sort((a, b) => a.n - b.n) };
}
const cache = {};
const year = y => cache[y] ||= feasts(y);

const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function dayInfo(n) {
  const [y, m, d] = ymd(n), Y = year(y), { E, A } = Y;
  const all = [...year(y - 1).list, ...Y.list];
  const today = Y.list.find(f => f.n === n) || null;
  let last = null;
  for (const f of all) if (f.n <= n) last = f;
  // Weekdays after Easter Tuesday and Whitsun Tuesday go back to the feast's own collect
  let c = last.c;
  if (c === 'etue' && !today) c = 'easter';
  if (c === 'wtue' && !today) c = 'whit';
  const extra = [];
  if (n > A && n < D(y, 12, 25) && c !== 'adv1') extra.push('adv1');
  if (n > E - 46 && n < E && c !== 'ashw') extra.push('ashw');
  let season = 'Trinity season', sent = null, tone = 'green';
  if (n >= D(y, 12, 25) || n < D(y, 1, 6)) { season = 'Christmas'; sent = 'christmas'; tone = 'white'; }
  else if (n >= A) { season = 'Advent'; sent = 'advent'; tone = 'violet'; }
  else if (n < E - 63) { season = 'Epiphany'; sent = n < D(y, 1, 14) ? 'epiphany' : null; }
  else if (n < E - 46) { season = 'Before Lent'; tone = 'violet'; }
  else if (n < E) { season = n >= E - 7 ? 'Holy Week' : 'Lent'; tone = 'violet'; sent = n === E - 2 ? 'goodfriday' : 'penitence'; }
  else if (n < E + 39) { season = 'Easter'; sent = 'easter'; tone = 'white'; }
  else if (n < E + 49) { season = 'Ascension'; sent = 'ascension'; tone = 'white'; }
  else if (n < E + 56) { season = 'Whitsun'; sent = 'whitsun'; tone = 'red'; }
  else if (n === E + 56) { season = 'Trinity Sunday'; sent = 'trinity'; tone = 'white'; }
  const psalms = [D(y, 12, 25), E, E + 39, E + 49].includes(n) ? 'feast' : [E - 46, E - 2].includes(n) ? 'fast' : Math.min(d, 30);
  const wd = WD[dow(n)], after = last.name.replace(/^The /, 'the ');
  const name = today ? today.name
    : last.c === 'etue' ? `${wd} in Easter Week` : last.c === 'wtue' ? `${wd} in Whitsun Week`
    : `${wd} after ${after}`;
  return { n, y, m, d, wd: WD[dow(n)], mo: MO[m - 1], name, feast: today, collect: c, extra, season, sent, tone,
    psalms, lessons: today && today.l, key: `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}
const todayN = () => { const t = new Date(); return D(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
if (typeof module !== 'undefined') module.exports = { D, ymd, dow, easter, advent, feasts, dayInfo, year };
