/* Becki's Birthday Getaway: start-up. Public engine code only; all content, answers and keys live privately in Supabase. */
window.__startApp = () => {
C = window.CONFIG, G = window.GAME;
QS = new URLSearchParams(location.search);
TEST = QS.has('jack') || window.FORCE_TEST === true;
SEND = !TEST || QS.has('post');
KEY = window.STORE_KEY || (TEST ? 'becki-getaway-test' : 'becki-getaway-v2');
S = window.__INITIAL_STATE || (() => { try { return JSON.parse(LOCAL().getItem(KEY)) || {}; } catch { return {}; } })();
window.__S = S;
S.done ||= {}; S.prizes ||= []; S.prefs ||= {}; S.plan ||= {}; S.bonus ||= 0; S.plays ||= {};
// Jack's re-marks (content game.regrade: {id: {frac, note}}): applied on every open, so an older copy on her phone can't undo them
Object.entries((G && G.regrade) || {}).forEach(([id, r]) => { const d = S.done[id]; if (d && (d.frac || 0) < r.frac) { d.frac = r.frac; if (r.note) d.note = r.note; S.savedAt = Date.now(); } }); const CG = G && G.casinoGift; S.gifts ||= {}; if (CG && !S.gifts[CG.id] && S.casino && S.casino.net < 0) { const amt = Math.min(CG.max || 20, -S.casino.net); S.casino.net += amt; S.casino.log = [{ at: Date.now(), g: "🎁 Jack's refund", stake: 0, paid: amt, what: CG.note || 'Jack gave you your casino losses back' }, ...(S.casino.log || [])].slice(0, 60); S.gifts[CG.id] = Date.now(); S.savedAt = Date.now(); setTimeout(() => { try { discord(`🎁 **${C.name}** got her casino losses back from Jack: **+${money(amt)}**`); save(); } catch {} }, 2500); }   // Jack 30 Nov: one-off refund of her casino losses
AN = G && G.announce; if (AN && !S.gifts['ann-' + AN.id] && !window.JACK_MODE) { const showAn = (n = 0) => { if (typeof timeUp === 'function' && timeUp()) return; if (document.querySelector('.modal,.sheet,.intro') || !document.getElementById('app')?.children.length) return n < 20 && setTimeout(() => showAn(n + 1), 2500); S.gifts['ann-' + AN.id] = Date.now(); save(); const m = h(`<div class="modal"><div class="card center"><div style="font-size:48px">${esc(AN.e || '🎉')}</div><h2 style="margin:6px 0">${esc(AN.title)}</h2><p class="muted" style="margin:0 0 12px;line-height:1.5">${esc(AN.text)}</p><button class="btn block" data-go>${esc(AN.btn || 'Show me')}</button><button class="btn ghost block" data-x style="margin-top:8px">Later</button></div></div>`); document.body.appendChild(m); confetti(120); buzz([20, 40, 20]); m.querySelector('[data-x]').onclick = () => m.remove(); m.querySelector('[data-go]').onclick = () => { m.remove(); if (AN.cat) { tab = 'home'; cat = AN.cat; } render(); scrollTo(0, 0); }; }; setTimeout(showAn, 4000); }   // Jack 30 Nov: one-time news pop-up (content game.announce)
if (TEST) window.__t = { matches: (g, a, s) => matches(g, a, s), hasAll: (g, n) => hasAll(g, n), S: () => S };
DEST = (window.DEST || []).slice().sort((x, y) => (y.popularity || 0) - (x.popularity || 0) || (/direct/i.test(y.fromMAN) - /direct/i.test(x.fromMAN)));
HOLS = window.HOLS || { school: [], bank: [] };
const unlock = QS.get('unlock');
render();
if (window.JACK_MODE) { jackCorner(true); }
else if (unlock) {
  history.replaceState(null, '', location.pathname);
  const t = G.tasks.find(x => x.type === 'qr' && codeOf(x) && norm(codeOf(x)) === norm(unlock));
  const after = () => { render(); if (!S.opened) intro(); };   // never skip the birthday letter
  if (t && !S.done[t.id]) setTimeout(() => complete(t, 1, { text: '📱 Scanned the secret QR', msg: 'You found the secret QR code! 🕵️‍♀️' }, after), 300);
  else if (!S.opened) intro();
} else if (!S.opened) intro();
};
if (window.GAME) window.__startApp();
