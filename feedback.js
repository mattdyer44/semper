// A feedback page in Semper's own style. The answers go to Matt's Google Form; nothing of Google's is loaded here.
{
const { $, show, extra } = Semper;
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfqNUWgLcA7mkoDbHxVer2IMENAXYzyiTzbSd6VzC1Fsb73tQ/';
// The form's own numbers for its questions. If a question is deleted and made again, its number changes and has to be changed here.
const RATE = 'entry.28791544', TEXT = 'entry.1183212761', MAIL = 'entry.2083292823';
// What the form calls each rating, and what Semper shows. The first has to match the form exactly, or Google turns the answer away.
const RATES = [['Good', 'I like it!'], ['Neutral', 'Meh'], ['Bad', 'Not for me']];
let from = '#home', draft = { rate: '', text: '', mail: '' }; // kept while the app is open, in case the reader steps away
function render() {
  const m = $('vPage'); show('page', 'Feedback'); document.title = 'Feedback | Semper'; m.className = 'pr';
  m.innerHTML = `<div class="bk"><button class="pill" id="fbBack">‹ Back</button></div><h1>Feedback</h1>
    <form id="fb" class="fbf" novalidate>
      <fieldset><legend>How would you rate Semper?</legend><div class="rate">${RATES.map(([x, t]) => `<label><input type="radio" name="rate" value="${x}"><span>${t}</span></label>`).join('')}</div><p class="bad" id="fbRateBad" role="alert"></p></fieldset>
      <label for="fbText">Any problems, corrections or improvements?</label>
      <textarea id="fbText" rows="5" aria-describedby="fbHint"></textarea>
      <p class="small" id="fbHint">For a mistake in the text, tell me which page or day it’s on.</p>
      <label for="fbMail">Your email, if you’d like a reply</label>
      <input id="fbMail" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" aria-describedby="fbMailBad"><p class="bad" id="fbMailBad" role="alert"></p>
      <p><button class="pill on" id="fbGo">Send</button></p><p id="fbMsg" role="status"></p>
      <p class="small">This goes to me through Google Forms.</p>
    </form>`;
  const f = $('fb'), pick = f.querySelector(`[value="${draft.rate}"]`); if (pick) pick.checked = true; $('fbText').value = draft.text; $('fbMail').value = draft.mail;
  const keep = () => { draft = { rate: f.rate.value, text: $('fbText').value, mail: $('fbMail').value }; };
  f.oninput = e => { keep(); if (e.target.name === 'rate') $('fbRateBad').textContent = ''; if (e.target.id === 'fbMail') $('fbMailBad').textContent = ''; };
  $('fbBack').onclick = () => { location.hash = from; };
  f.onsubmit = async e => {
    e.preventDefault(); keep(); const mail = draft.mail.trim(), go = $('fbGo'), say = $('fbMsg');
    const noMail = mail && !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) && $('fbMail').validity.valid);
    $('fbRateBad').textContent = draft.rate ? '' : 'Choose one of these first.'; $('fbMailBad').textContent = noMail ? 'Check this address, or leave it blank.' : '';
    if (!draft.rate) return f.querySelector('input').focus(); if (noMail) return $('fbMail').focus();
    go.disabled = true; say.textContent = 'Sending…';
    try {
      // Google doesn't let another site read its answer, so this only knows that the message reached Google
      await fetch(FORM + 'formResponse', { method: 'POST', mode: 'no-cors', credentials: 'omit', body: new URLSearchParams({ [RATE]: draft.rate, [TEXT]: draft.text.trim(), [MAIL]: mail, fvv: '1', pageHistory: '0' }) });
      draft = { rate: '', text: '', mail: '' }; if (!f.isConnected) return;
      const p = document.createElement('p'); p.setAttribute('role', 'status'); p.tabIndex = -1; p.textContent = 'Sent. Thank you for helping me make Semper better.'; f.replaceWith(p); p.focus({ preventScroll: true }); scrollTo(0, 0);
    } catch {
      if (!f.isConnected) return; go.disabled = false; say.replaceChildren('That didn’t send. Check your connection and try again, or ');
      const a = document.createElement('a'); a.href = FORM + 'viewform'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'use the form on Google'; say.append(a, '. What you wrote is still here.');
    }
  };
}
addEventListener('hashchange', e => { const h = new URL(e.oldURL).hash; if (location.hash === '#feedback' && h !== '#feedback') from = h || '#home'; });
extra.push({ view: 'feedback', route: h => { if (h !== 'feedback') return; render(); scrollTo(0, 0); return true; } });
}
