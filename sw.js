// Keeps a full copy of Semper on the phone, for use without a connection.
// Made by tools/stamp.py. Run that after changing any file, and don't edit this one by hand.
const VERSION = 'semper-b3295532b9';
const FILES = ["app.js", "backup.js", "being-redeemed.png", "bible/1-chronicles.json", "bible/1-corinthians.json", "bible/1-john.json", "bible/1-kings.json", "bible/1-peter.json", "bible/1-samuel.json", "bible/1-thessalonians.json", "bible/1-timothy.json", "bible/2-chronicles.json", "bible/2-corinthians.json", "bible/2-john.json", "bible/2-kings.json", "bible/2-peter.json", "bible/2-samuel.json", "bible/2-thessalonians.json", "bible/2-timothy.json", "bible/3-john.json", "bible/acts.json", "bible/amos.json", "bible/colossians.json", "bible/daniel.json", "bible/deuteronomy.json", "bible/ecclesiastes.json", "bible/ephesians.json", "bible/esther.json", "bible/exodus.json", "bible/ezekiel.json", "bible/ezra.json", "bible/galatians.json", "bible/genesis.json", "bible/habakkuk.json", "bible/haggai.json", "bible/hebrews.json", "bible/hosea.json", "bible/isaiah.json", "bible/james.json", "bible/jeremiah.json", "bible/job.json", "bible/joel.json", "bible/john.json", "bible/jonah.json", "bible/joshua.json", "bible/jude.json", "bible/judges.json", "bible/lamentations.json", "bible/leviticus.json", "bible/luke.json", "bible/malachi.json", "bible/mark.json", "bible/matthew.json", "bible/micah.json", "bible/nahum.json", "bible/nehemiah.json", "bible/numbers.json", "bible/obadiah.json", "bible/philemon.json", "bible/philippians.json", "bible/proverbs.json", "bible/psalm.json", "bible/revelation.json", "bible/romans.json", "bible/ruth.json", "bible/song-of-solomon.json", "bible/titus.json", "bible/zechariah.json", "bible/zephaniah.json", "devotional.js", "devotional/january.json", "devotional/words.json", "garamond-italic.woff2", "garamond.woff2", "goudy-bookletter.woff2", "icon-180.png", "icon-512.png", "icon.svg", "index.html", "manifest.webmanifest", "prayer.js", "prayer/book.json", "prayer/calendar.js", "prayer/holy-lessons.json", "prayer/offices.json", "prayer/plan.json", "prayer/propers.json", "prayer/psalter.json", "theology.js", "theology/plan.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(['./', ...FILES].map(f => new Request(f, { cache: 'reload' }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('semper-') && k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }))
    .then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
