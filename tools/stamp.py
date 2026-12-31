#!/usr/bin/env python3
"""Writes sw.js, which keeps a full copy of Semper on the reader's phone.

Run this after changing any file:   python3 tools/stamp.py
The version changes whenever a file does, and that is how phones know to fetch the new copy.
"""
import hashlib, json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
skip = {'sw.js', 'README.md', '404.html', 'CNAME', 'font-license.txt', 'goudy-license.txt', '.nojekyll'}
files = sorted(p.relative_to(root).as_posix() for p in root.rglob('*')
               if p.is_file() and not p.relative_to(root).as_posix().startswith(('.git', 'tools/')) and p.name not in skip)
h = hashlib.sha256()
for f in files:
    h.update(f.encode()); h.update((root / f).read_bytes())
(root / 'sw.js').write_text('''// Keeps a full copy of Semper on the phone, for use without a connection.
// Made by tools/stamp.py. Run that after changing any file, and don't edit this one by hand.
const VERSION = 'semper-%s';
const FILES = %s;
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
''' % (h.hexdigest()[:10], json.dumps(files)))
print(len(files), 'files stamped')
