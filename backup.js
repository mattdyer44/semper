// One small file that holds the checkmarks of every reading plan. Each plan adds itself to Semper.plans.
{
const { $, el, get, set, show, extra, plans } = Semper;
const BK = 'semper-progress.txt';
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;
const ticked = p => Object.values(p.get()).filter(x => x?.v).length;
const total = () => plans.reduce((n, p) => n + ticked(p), 0);
const lastTime = () => {
  let b; try { b = JSON.parse(get('backup', 'null')); } catch {}
  return b?.at ? `Last backup from this device: ${new Date(b.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}, with ${days(b.n)} checked.` : 'No backup has been made on this device yet.';
};
let from = '#home';
function render() {
  const m = $('vPage'), n = total();
  show('page', 'Back up'); document.title = 'Back up reading plans | Semper'; m.className = 'pr';
  m.innerHTML = `<div class="bk"><button class="pill" id="bkBack">‹ Back</button></div><h1>Back up reading plans</h1>
    <p>Your checkmarks save by themselves on this device. A backup is a small file that protects them if you lose or replace it, and lets you move them to another device.</p>
    <div class="box">${plans.map(p => `<p>${p.name}: <strong>${days(ticked(p))}</strong> checked</p>`).join('')}<p class="small" id="bkLast"></p></div>
    <h2>Back up</h2>
    <p>It’s best to save the file in a cloud drive, such as iCloud Drive, OneDrive or Google Drive. Then you can open it from your other devices.</p>
    <ol class="how">${iphone ? '<li>Tap <strong>Back up now</strong>.</li><li>Choose <strong>Save to Files</strong>, then pick a folder in iCloud Drive or another cloud drive.</li><li>Tap <strong>Save</strong>. If it asks about an older backup, choose <strong>Replace</strong>.</li>'
      : '<li>Choose <strong>Back up now</strong>. The file goes to your Downloads folder.</li><li>Move it to your cloud drive.</li><li>Keep the newest file. You can delete older ones.</li>'}</ol>
    <p><button class="pill on" id="bkGo" ${n ? '' : 'disabled'}>Back up now</button></p><p class="small" id="bkMsg" role="status">${n ? '' : 'There’s nothing to back up until you check off a day.'}</p>
    <h2>Restore</h2>
    <ol class="how"><li>Open this page on the device you want to use.</li><li>Tap <strong>Choose backup file</strong> and pick <strong>${BK}</strong> from your cloud drive, or wherever you saved it.</li></ol>
    <p>Restoring adds the backup to what’s already here. If a day was changed in both places, the newer change is kept.</p>
    <p>A backup from the separate prayer book app works here too.</p>
    <p><button class="pill" id="rsGo">Choose backup file</button><input type="file" id="rsFile" accept=".txt,text/plain" hidden></p><p class="small" id="rsMsg" role="status"></p>
    <p class="small" style="margin-top:24px">The file holds only your checkmarks and their dates. Common Prayer and Morning &amp; Evening follow the calendar, so they don’t need a backup. Settings such as text size aren’t included.</p>`;
  $('bkLast').textContent = lastTime();
  $('bkBack').onclick = () => { location.hash = from; };
  $('bkGo').onclick = backUp;
  $('rsGo').onclick = () => $('rsFile').click();
  $('rsFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); };
}
async function backUp() {
  // The three-year plan keeps the name "done", so files made before the second plan still work
  const data = { app: 'semper', version: 2, saved: new Date().toISOString() }; for (const p of plans) data[p.key] = p.get();
  const n = total(), file = new File([JSON.stringify(data, null, 1)], BK, { type: 'text/plain' });
  const ok = t => { set('backup', JSON.stringify({ at: Date.now(), n })); if ($('bkLast')) { $('bkLast').textContent = lastTime(); $('bkMsg').textContent = t; } };
  if (iphone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); ok('Done. If you chose Save to Files, your backup is in the folder you picked.'); }
    catch (e) { $('bkMsg').textContent = e.name === 'AbortError' ? 'No backup was made.' : 'The backup didn’t work. Please try again.'; }
    return;
  }
  const a = document.createElement('a'), u = URL.createObjectURL(file);
  a.href = u; a.download = BK; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  ok('Done. Look for the file in your Downloads folder.');
}
async function restore(file) {
  const say = t => { $('rsMsg').textContent = t; };
  let b; try { b = file.size < 2e6 && JSON.parse(await file.text()); } catch {}
  if (!['semper', 'prayer-book'].includes(b?.app) || !plans.some(p => b[p.key] && typeof b[p.key] === 'object')) return say('That isn’t a Semper or prayer book backup. Nothing was changed.');
  const now = Date.now(), before = total(); let found = 0, ready;
  try { ready = await Promise.all(plans.map(async p => [p, new Set(await p.ids())])); } catch { return say('The reading plans didn’t load. Check your connection and try again. Nothing was changed.'); }
  for (const [p, ids] of ready) {
    const old = b[p.key]; if (!old || typeof old !== 'object') continue;
    const mine = { ...p.get() }; let some = 0;
    for (const d of Object.keys(old)) {
      const x = old[d]; if (!ids.has(d) || typeof x?.v !== 'boolean' || !Number.isFinite(x.at)) continue;
      some++; const at = Math.min(x.at, now); if (!mine[d] || at > mine[d].at) mine[d] = { v: x.v, at };
    }
    if (some) { p.put(mine); found += some; }
  }
  if (!found) return say('That backup has no checkmarks in it. Nothing was changed.');
  const n = total(); render();
  $('rsMsg').textContent = n === before ? `Restored. This device already had everything, with ${days(n)} checked.` : `Restored. This device now has ${days(n)} checked.`;
}
// Remember the page the reader came from
addEventListener('hashchange', e => { const h = new URL(e.oldURL).hash; if (location.hash === '#backup' && h !== '#backup') { from = h || '#home'; } });
extra.push({ view: 'backup', route: h => { if (h !== 'backup') return; render(); scrollTo(0, 0); return true; } });
}
