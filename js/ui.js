/* Becki's Birthday Getaway: ui. Public engine code only; all content, answers and keys live privately in Supabase. */
/* ---------- confetti ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d'); let parts = [], raf = 0;
function confetti(n = 140) {
  cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
  const cols = ['#9caf88', '#7f9a72', '#e9b8a9', '#d9a94a', '#fffdf8', '#566f4c'];
  for (let i = 0; i < n; i++) parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - .5) * .3, life: 0 });
  if (!raf) tick();
}
function tick() {
  cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.y < innerHeight + 30 && p.life < 240);
  for (const p of parts) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life++; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
}


/* ---------- shell ---------- */
function lastDayNudge() {
  if (!lastDay() || window.JACK_MODE || document.querySelector('.modal,.sheet,.intro') || !S.opened) return;
  const k = 'ld-' + new Date().toDateString(); if (S.nudged === k) return;
  const ts = live().filter(t => ['scratch-start', 'scratch-gold', 'wheel-jack', 'wheel'].includes(t.id) && !t.draft && (!S.done[t.id] || playsLeft(t)));
  if (!ts.length) return;
  S.nudged = k; save();
  const goes = ts.reduce((a, t) => a + (!S.done[t.id] ? (t.replay && t.replay.max ? t.replay.max + LAST_EXTRA : 1) : t.replay.max ? playsLeft(t) : 0), 0);
  const m = h(`<div class="modal"><div class="card center"><div style="font-size:46px">🍀</div><h2 style="margin:6px 0">Last day bonus!</h2><p class="muted" style="margin:0 0 6px">You've got <b>${goes} free scratchcards and spins</b> waiting${ts.some(t => t.id === 'wheel') ? ', plus unlimited spins on the Birthday Wheel' : ''}. Prizes, coupons and surprises… use them before midnight!</p><div class="lcrow" style="margin:10px 0">${ts.map(t => `<button data-id="${t.id}"><span>${ico(t.emoji)}</span><b>${esc(t.title)}</b></button>`).join('')}</div><button class="btn ghost block" data-x>Later</button></div></div>`);
  document.body.appendChild(m); confetti(90); buzz([20, 40, 20]);
  m.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { m.remove(); openTask(ts.find(t => t.id === b.dataset.id)); });
  m.querySelector('[data-x]').onclick = () => m.remove();
}
function render() {
  if (!render._ld) { render._ld = 1; setTimeout(lastDayNudge, 1500); }
  if (autoCashout()) setTimeout(() => { const m = h(`<div class="modal"><div class="card center"><div style="font-size:48px">⏰</div><h2 style="margin:6px 0">Time's up!</h2><p class="muted" style="margin:0 0 12px">The challenges have closed. Your pot is locked in. Now for the fun bit: planning the trip! 🎉</p><button class="btn block">Let's plan it ✈️</button></div></div>`); document.body.appendChild(m); confetti(160); m.querySelector('.btn').onclick = () => { m.remove(); tab = 'finale'; render(); scrollTo(0, 0); }; }, 300);
  const app = $('#app'); app.innerHTML = ''; document.body.classList.toggle('test', TEST);
  if (window.JACK_MODE) { const jb = h(`<div class="jackbar"><span>👀 Jack's view of Becki's game</span><button data-jr>🔄 Refresh</button><button data-jp>🧔‍♂️ Jack panel</button><button data-jt>🧪 Play as Becki (test mode, nothing saves)</button></div>`); jb.querySelector('[data-jt]').onclick = () => window.CLOUD.enterTest(); jb.querySelector('[data-jr]').onclick = () => window.CLOUD.refresh(); jb.querySelector('[data-jp]').onclick = () => jackCorner(true); app.appendChild(jb); }
  if (TEST) app.appendChild(h(`<div class="testbar">🔧 Jack's test mode: drafts shown${SEND ? ', posting to Discord' : ', nothing sent'} <button id="tReset">Reset</button><button id="tAll">Complete all</button></div>`));
  const w = h('<div class="wrap"></div>'); app.appendChild(w);
  ({ home: renderHome, prizes: renderPrizes, finale: renderFinale }[tab])(w);
  const nav = h(`<nav class="nav"><div class="navin">
    <button data-t="home" class="${tab === 'home' ? 'on' : ''}">🌿 Challenges</button>
    <button data-t="prizes" class="${tab === 'prizes' ? 'on' : ''}">🎟️ Coupons${S.prizes.some(p => !p.seen) ? `<span class="badge">${S.prizes.filter(p => !p.seen).length}</span>` : ''}</button>
    <button data-t="finale" class="${tab === 'finale' ? 'on' : ''}">✈️ Plan the trip</button></div></nav>`);
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { tab = b.dataset.t; buzz(8); render(); scrollTo(0, 0); });
  app.appendChild(nav);
  if (TEST) {
    $('#tReset').onclick = () => { try { LOCAL().removeItem(KEY); } catch {} Object.keys(S).forEach(k => delete S[k]); S.done = {}; S.prizes = []; S.prefs = {}; S.plan = {}; S.bonus = 0; S.plays = {}; S.collected = 0; tab = 'home'; cat = null; document.querySelectorAll('.sheet,.modal,.intro').forEach(x => x.remove()); document.body.style.overflow = ''; resetting = true; render(); intro(); setTimeout(() => { resetting = false; }, 0); try { location.reload(); } catch {} };
    $('#tAll').onclick = () => { scored().forEach(t => S.done[t.id] ||= { frac: 1, at: Date.now() }); save(); render(); };
  }
}

function header(w) {
  const top = h(`<div class="top"><div><div class="hello"><span id="leaf" style="cursor:pointer;padding:4px 2px">🌿</span> Happy birthday, ${esc(C.name)} 🎂</div><h1>${esc(poss(C.name))} Birthday <em>Getaway</em></h1></div></div>`);
  w.appendChild(top);
  top.querySelector('#leaf').onclick = () => { leafTaps++; buzz(5); if (leafTaps >= 5) { leafTaps = 0; jackCorner(); } };
}

function bigJar(w) {
  const pct = potPct();
  const el = h(`<div class="card potcard"><div class="jar gold big"><div class="liquid" data-h="${pct * 100}"></div><div class="jarq">£</div></div>
    <div style="flex:1"><div class="small muted" style="font-weight:700;letter-spacing:.06em">YOUR HOLIDAY POT</div><div class="serif" style="font-size:26px;margin:2px 0 4px">${money(earned())}</div>
    <div class="potbar"><i style="width:${pct * 100}%"></i></div><div class="small muted">${doneCount()} of ${scored().length} challenges done</div>${deadline() && !S.autoCashed ? '<div class="countdown" data-cd></div>' : ''}</div></div>`);
  w.appendChild(el);
  const cd = el.querySelector('[data-cd]');
  if (cd) { const tick = () => { if (!cd.isConnected) return clearInterval(t); const ms = deadline() - Date.now(); if (ms <= 0 && !window.SHOW_MODE) { clearInterval(t); return render(); } cd.classList.toggle('urgent', ms < 864e5); if (ms < 864e5) { const hh = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.innerHTML = `<div class="lastday"><b>🚨 LAST DAY!</b><span class="ldclock">${hh}h ${String(mm).padStart(2, '0')}m</span><small>left to earn. Your pot locks at midnight, then it's trip time ✈️</small></div>`; } else cd.innerHTML = `⏳ <b>${leftTxt(Math.max(0, ms))}</b> left to earn · auto cash-out ${new Date(deadline()).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`; }; const t = setInterval(tick, 20000); tick(); }
  requestAnimationFrame(() => setTimeout(() => el.querySelector('.liquid').style.height = pct * 100 + '%', 60));
}

const SECT = [
  ['games', '🎮', 'Games', 'Scratch cards, wheels, quizzes and puzzles'],
  ['pets', '🐻', 'The Animals', 'How well do you know the furry family?'],
  ['us', '💞', 'Us Two', 'Our memories, trips and firsts'],
  ['jack', '🧔‍♂️', 'Jack', 'How well do you REALLY know me?'],
  ['work', '📦', 'Work', 'Questions from the unit'],
  ['family', '🏡', 'Family & Friends', 'A bit of banter about the people we love'],
  ['her', '🌸', "Becki's Life", 'You, your family and your favourite things (I keep your answers)'],
  ['dares', '🔥', 'Dares', 'Do it, then I give you a code. Swap any you like'],
  ['hunt', '🗝️', 'Finds & Mysteries', 'Hidden notes, secret codes and a mystery parcel'],
  ['birthday', '🎂', 'Dream Birthday', 'Help me plan your 30th (any answer wins)'],
  ['casino', '🎰', "Jack's Casino", 'Bet up to £10 a go. Lose it and it goes back into the other games'],
];
function lockBanner(w) {
  if (!S.locked) return;
  if (timeUp()) { w.appendChild(h(`<div class="card lockban"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:28px">⏰</span><div style="flex:1"><b>Time's up! Your pot is locked at ${money(earned())}</b><div class="small muted" style="margin-top:2px">The challenges closed on ${new Date(deadline()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}. Head to Plan the trip ✈️</div></div></div></div>`)); return; }
  const b = h(`<div class="card lockban"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:28px">🔒</span><div style="flex:1"><b>You cashed out with ${money(earned())}</b><div class="small muted" style="margin-top:2px">Challenges are locked while you plan. Need more budget? Reopen them and keep earning.</div></div></div><button class="btn ghost block" style="margin-top:10px">Reopen challenges to earn more</button></div>`);
  b.querySelector('.btn').onclick = () => { if (!confirm('Reopen the challenges? Your trip plan stays saved, and anything you win gets added to your pot.')) return; S.locked = false; save(); discord(`🔓 **${C.name}** reopened the challenges to earn more (pot ${money(earned())})`); render(); };
  w.appendChild(b);
}
function renderHome(w) {
  header(w); bigJar(w); lockBanner(w);
  const tasks = live();
  if (cat) {
    const S0 = SECT.find(x => x[0] === cat) || ['', '', cat, ''];
    const ts = tasks.filter(t => t.cat === cat).sort((x, y) => ((!!x.spicy) - (!!y.spicy)) || ((!!S.done[x.id]) - (!!S.done[y.id])) || ((!!x.last) - (!!y.last)));   // 🌶️ always at the bottom
    const back = h(`<button class="crumb">← All sections</button>`); back.onclick = () => { cat = null; render(); scrollTo(0, 0); }; w.appendChild(back);
    w.appendChild(h(`<div class="sechead"><span class="sem">${S0[1]}</span><div><h2>${esc(S0[2])}</h2><div class="small muted">${cat === 'casino' ? '' : `${ts.filter(t => S.done[t.id]).length} of ${ts.length} done · `}${esc(S0[3])}</div></div></div>`));
    const list = h('<div class="rows"></div>');
    ts.forEach(t => {
      const d = S.done[t.id], wait = waiting(t), rw = ['done', 'reverse', 'code', 'qr', 'naughtynice'].includes(t.type), big = (t.amount || 0) >= 25;
      const b = h(`<button class="trow ${d ? 'done' : ''}"><span class="em">${ico(t.emoji)}</span><span class="tt"><b>${esc(t.title)}</b><span class="tags">${t.draft ? '<i class="tag dark">DRAFT</i>' : ''}${wait ? `<i class="tag">${esc(t.afterNote || '🔒 Unlocks after the others')}</i>` : ''}${rw ? '<i class="tag">🚶 Real world</i>' : ''}${d ? `<i class="tag gold">+${money(won(t))}</i>` : ''}${d && t.replay && playsLeft(t) ? `<i class="tag">🔁 ${t.replay.max ? `${playsLeft(t)} ${t.type === 'wheel' ? 'spins' : 'plays'} left` : 'Play again'}</i>` : ''}${t.optional ? '<i class="tag">Optional</i>' : ''}${t.spicy ? '<i class="tag spicy">🌶️ Spicy</i>' : ''}${t.pool ? (() => { const s = ((S.wl || {})[t.id] || []).length, L = t.pool.length - s; return L ? `<i class="tag">🔁 ${Math.ceil(L / (t.per || 10))} rounds left</i>` : '<i class="tag gold">All done ✓</i>'; })() : ''}${t.casino ? `<i class="tag gold">🎲 Bet ${t.chips ? '£' + t.chips.join(' or £') : '£1 to £10'}</i>` : ''}</span></span><span class="st">${d ? ((t.replay && playsLeft(t)) || (t.pool && ((S.wl || {})[t.id] || []).length < t.pool.length) ? '🔁' : '✓') : '›'}</span></button>`);
      const shut = (S.locked && (!d || (t.replay && playsLeft(t)) || t.pool || t.casino)) || (wait && !d); b.onclick = () => { if (shut) { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return; } openTask(t); }; if (shut) b.classList.add('locked'); list.appendChild(b);
    });
    w.appendChild(list);
    return;
  }
  if (lastDay()) {
    const lc = ['scratch-start', 'scratch-gold', 'wheel-jack', 'wheel'].map(id => tasks.find(t => t.id === id)).filter(t => t && !t.draft && (!S.done[t.id] || playsLeft(t)));
    if (lc.length) { const c = h(`<div class="card lastchance"><b>🍀 Last chance to win!</b><div class="small muted" style="margin:2px 0 10px">Bonus goes on the scratchcards and Wheel of Jack today only. Use them before midnight!</div><div class="lcrow">${lc.map(t => `<button data-id="${t.id}"><span>${ico(t.emoji)}</span><b>${esc(t.title)}</b><small>${!S.done[t.id] ? 'Not played yet' : t.replay.max ? `${playsLeft(t)} go${playsLeft(t) === 1 ? '' : 'es'} left` : 'Spin as much as you like'}</small></button>`).join('')}</div></div>`); c.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { buzz(10); openTask(lc.find(t => t.id === b.dataset.id)); }); w.appendChild(c); }
    if (tasks.some(t => t.casino && !t.draft)) { const cz = h(`<button class="card casinonudge"><span style="font-size:30px">🎰</span><span style="flex:1;text-align:left"><b>Jack's Casino: last night to win big!</b><small class="muted" style="display:block">Feeling lucky? Bet up to £10 a go and grow your pot before midnight 🍀</small></span><span style="font-size:20px">›</span></button>`); cz.onclick = () => { buzz(10); cat = 'casino'; render(); scrollTo(0, 0); }; w.appendChild(cz); }
  }
  const pool = tasks.filter(t => !S.done[t.id] && !t.draft && !t.casino && !(window.SHOW_MODE && t.spicy) && !waiting(t));
  if (pool.length && !S.locked) { const sp = h(`<button class="surprise">🎲 Surprise me: pick a random challenge</button>`); sp.onclick = () => { buzz(10); openTask(pool[Math.floor(Math.random() * pool.length)]); }; w.appendChild(sp); }
  w.appendChild(h(`<div class="sect" style="margin-top:6px">Pick a section</div>`));
  const grid = h('<div class="secs2"></div>');
  SECT.forEach(([k, em, name, desc], i) => {
    const ts = tasks.filter(t => t.cat === k); if (!ts.length) return;
    const dn = ts.filter(t => S.done[t.id]).length, all = dn === ts.length && k !== 'casino', got = ts.reduce((x, t) => x + won(t), 0);
    if (k === 'casino') { const cn = (S.casino && S.casino.net) || 0; const b = h(`<button class="sec2 sc-casino"><span class="sem2">${em}</span><b>${esc(name)}</b><span class="sdesc">${esc(desc)}</span><span class="sfoot"><span class="sgot ${cn > 0 ? '' : 'muted'}">${cn > 0 ? `+${money(cn)} so far 🤑` : S.casino && S.casino.goes ? '🍀 Feeling lucky?' : `${ts.length} games`}</span></span></button>`); b.onclick = () => { cat = k; buzz(6); render(); scrollTo(0, 0); }; grid.appendChild(b); return; }
    const b = h(`<button class="sec2 sc-${k} ${all ? 'done' : ''}"><span class="sem2">${em}</span><b>${esc(name)}</b><span class="sdesc">${esc(desc)}</span><span class="sfoot"><span class="ring" style="--p:${dn / ts.length * 100}"><i>${all ? '✓' : dn + '/' + ts.length}</i></span>${got ? `<span class="sgot">+${money(got)}</span>` : `<span class="sgot muted">${ts.length} to do</span>`}</span></button>`);
    b.onclick = () => { cat = k; buzz(6); render(); scrollTo(0, 0); }; grid.appendChild(b);
  });
  w.appendChild(grid);
  if (finaleOpen()) { const f = h(`<button class="card center" style="margin-top:18px;background:var(--sage-3);color:#fff;width:100%"><h2>Every challenge done 🎉</h2><p style="opacity:.85;margin:6px 0 0">Your pot is ready to open. Tap here.</p></button>`); f.onclick = () => { tab = 'finale'; render(); scrollTo(0, 0); }; w.appendChild(f); }
}


/* ---------- task sheet ---------- */
function openTask(t) {
  if (window.JACK_MODE) return jackTaskInfo(t);
  if (timeUp()) { buzz([30, 30]); return; }
  if (S.locked && (!S.done[t.id] || (t.replay && playsLeft(t)) || t.pool || t.casino)) { buzz([30, 30]); return; }
  const sh = h(`<div class="sheet"><div class="wrap"><div class="sheethead"><button class="back" aria-label="Back">←</button><span class="pill">${CATS[t.cat] || ''}</span></div>
    <div class="taskhero"><div class="emwrap sc-${t.cat}"><span class="em">${ico(t.emoji)}</span></div><h2>${esc(t.title)}</h2>${t.intro ? `<p>${esc(t.intro)}</p>` : ''}${t.pref ? `<p class="prefnote">${esc(C.prefNote)}</p>` : ''}</div><div class="game"></div></div></div>`);
  document.body.appendChild(sh); document.body.style.overflow = 'hidden';
  let closed = false;
  const close = () => { if (closed) return; closed = true; try { sh._leave && sh._leave(); } catch {} sh.remove(); document.body.style.overflow = ''; removeEventListener('popstate', onPop); if (history.state?.sheet) history.back(); render(); };
  const onPop = () => { if (!closed) { closed = true; try { sh._leave && sh._leave(); } catch {} sh.remove(); document.querySelector('.modal')?.remove(); document.body.style.overflow = ''; render(); } };
  history.pushState({ sheet: 1 }, ''); addEventListener('popstate', onPop);
  sh.querySelector('.back').onclick = close;
  const g = sh.querySelector('.game');
  if (t.casino) return gCasino(t, g, close);
  if (t.pool) return gWhoisPool(t, g, close);
  const prev = S.done[t.id];
  if (prev && !t.pref && t.replay) {
    const fnR = { match3: gMatch3, wheel: gWheel, redblack: gRedBlack }[t.type];
    if (!playsLeft(t)) { g.innerHTML = `<div class="card center"><div style="font-size:40px">🎉</div><h3 style="margin:8px 0">All ${replayMax(t)} ${t.type === 'wheel' ? 'spins' : 'plays'} used</h3><p class="muted">Nice work. Your prizes are in the Coupons tab.</p><button class="btn block">Back</button></div>`; g.querySelector('.btn').onclick = close; return; }
    const ctx = { replay: true, left: playsLeft(t), playNo: playsUsed(t) + 1, finish: (lines, text) => replayFinish(t, lines, text, close) };
    return fnR(t, g, null, ctx);
  }
  if (prev && !t.pref) { g.innerHTML = `<div class="card center"><div style="font-size:40px">✅</div><h3 style="margin:8px 0">Already completed</h3><p class="muted">${prev.note ? esc(prev.note) : 'Nice work. This one is banked.'}</p><button class="btn block">Back</button></div>`; g.querySelector('.btn').onclick = close; return; }
  const done = (frac, detail) => complete(t, frac, detail || {}, close);
  const fn = { ladder: gLadder, crossword: gCrossword, redblack: gRedBlack, rps: gRps, emoji: gEmoji, whois: gWhois, match3: gMatch3, search: gSearch, wordle: gWordle, missing: gMissing, scramble: gScramble, tap: gTap, multi: gMulti, list: gList, done: gDone, quiz: gQuiz, answer: gAnswer, choice: gChoice, open: gOpen, parcel: gParcel, memory5: gMemory5, listing: gListing, naughtynice: gNaughtyNice, pin: gPin, reverse: gReverse, risk: gRisk, memory: gMemory, wheel: gWheel, 'this-or-that': gTot, scratch: gScratch, code: gCode, qr: gQr, photo: gPhoto, reveal: gReveal, order: gOrder }[t.type];
  if (!fn) { g.innerHTML = '<p class="center muted">Coming soon.</p>'; return; }
  fn(t, g, done);
}

function replayFinish(t, lines, text, close) {
  S.plays[t.id] = playsUsed(t) + 1; save();
  const n = S.plays[t.id], max = replayMax(t), left = playsLeft(t), got = lines.filter(Boolean);
  const wd = t.type === 'wheel' ? 'spin' : 'play';
  discord(`🔁 **${C.name}** · ${t.title} ${max === Infinity ? `${wd} ${n}` : `${wd} ${n}/${max}`}: ${text}${got.length ? `\n🎁 ${got.join(' · ')}` : ''}\n_Pot: ${money(earned())} of ${money(C.cap)} (hidden from her)_`);
  if (got.length) { confetti(110); buzz([20, 40, 20]); } else buzz([30, 30, 30]);
  const m = h(`<div class="modal"><div class="card"><div style="font-size:40px">${got.length ? '🎁' : '🙈'}</div><h2 style="margin:6px 0 8px">${got.some(x => /owe Jack/.test(x)) ? 'Uh oh… 😏' : got.length ? 'You won!' : 'Not a winner this time'}</h2>
    ${got.map(x => `<div class="coupon" style="text-align:center"><b>${esc(x)}</b></div>`).join('')}
    ${got.some(x => !/holiday pot/.test(x)) ? '<p class="small muted" style="margin:4px 0 0">Coupons are saved in your Coupons tab 🎟️</p>' : ''}
    <p style="margin:10px 0 0;font-weight:600">🍯 Your pot: ${money(earned())}</p>
    ${left ? `<button class="btn block" data-a="again" style="margin-top:14px">Play again${max === Infinity ? '' : ` (${left} left)`}</button>` : ''}
    <button class="btn ghost block" data-a="back" style="margin-top:8px">Back to the challenges</button></div></div>`);
  document.body.appendChild(m);
  m.querySelector('[data-a=back]').onclick = () => { m.remove(); close(); };
  const ag = m.querySelector('[data-a=again]'); if (ag && S.locked) ag.remove(); else if (ag) ag.onclick = () => { m.remove(); close(); setTimeout(() => openTask(t), 60); };
}

function complete(t, frac, detail, close) {
  frac = Math.max(0, Math.min(1, frac));
  const first = !S.done[t.id];
  S.done[t.id] = { frac: Math.max(frac, S.done[t.id]?.frac || 0), at: Date.now(), note: detail.note || '', text: String(detail.text || detail.raw || '').slice(0, 1500) };
  let gotPrize = null;
  if (first && t.prize) { gotPrize = t.prize; S.prizes.push({ id: t.id, text: t.prize, from: t.title, used: false }); }
  if (detail.prize) { gotPrize = detail.prize; S.prizes.push({ id: t.id + '-x', text: detail.prize, from: t.title, used: false }); }
  if (t.pref) S.prefs[t.id] = { q: t.q || t.title, tag: t.tag || 'style', answer: detail.raw ?? '', parts: detail.parts, skipped: !!detail.skipped, at: new Date().toISOString() };
  // 🎁 bonus coupons: one every 10 challenges, and a BIG one for finishing a whole section
  if (first && !t.casino) {
    const CR = G.coupons || {}, EV = CR.milestoneEvery || 10, nDone = doneCount(), mk = EV === 10 ? 'ms' : 'ms' + EV;   // Jack 30 Nov: fewer bonus coupons (content game.coupons)
    if (S[mk] == null) S[mk] = Math.floor((nDone - 1) / EV);
    if (Math.floor(nDone / EV) > S[mk]) { S[mk] = Math.floor(nDone / EV); const got = awardPool(pickPool(q => !q.money && !q.forfeit && !q.lose && !q.again && (!CR.milestoneSmall || q.size === 'small')), `${S[mk] * EV} challenges done 🎉`); if (got) gotPrize = (gotPrize ? gotPrize + ' + ' : '') + `🎉 ${S[mk] * EV} challenges bonus: ${got}`; }
    S.secDone ||= {};
    if (!S.secDone[t.cat] && scored().filter(x => x.cat === t.cat).every(x => S.done[x.id])) { S.secDone[t.cat] = Date.now(); const got = rnd(100) < (CR.sectionChance ?? 100) ? awardPool(pickPool(q => q.size === (CR.sectionSize || 'big') && !q.money && !q.forfeit && !q.lose && !q.again), `Section complete: ${CATS[t.cat] || t.cat}`) : null; if (got) { gotPrize = (gotPrize ? gotPrize + ' + ' : '') + `🏆 Section complete bonus: ${got}`; discord(`🏆 **${C.name}** finished the whole ${CATS[t.cat] || t.cat} section! Bonus coupon: **${got}**`); } }
  }
  save();
  const amt = Math.floor((t.amount || 0) * frac * 2) / 2;
  const pctTxt = frac < 1 && !detail.skipped ? ` (${Math.round(frac * 100)}%)` : '';
  if (t.pref) discord(`🔒 **${t.cat === 'her' ? 'ALL ABOUT BECKI' : 'BIRTHDAY IDEA'} (Jack only)** · ${t.tag || ''}\n**${t.q || t.title}**\n${detail.skipped ? '_skipped_' : '> ' + String(detail.raw || '').replace(/\n/g, '\n> ')}\n_(+${money(amt)} · pot now ${money(earned())})_`);
  else discord(`${first ? '✅' : '🔁'} **${C.name}** completed **${t.title}**${pctTxt} → +${money(amt)}${detail.text ? `\n${detail.text}` : ''}\n_Pot: ${money(earned())} of ${money(C.cap)} · ${doneCount()}/${scored().length} done (hidden from her)_`, detail.file);
  if (first && !t.pref && doneCount() % 5 === 0) autoBackup(`${doneCount()} done`);
  if (t.pref && (!S.lastPrefBackup || Date.now() - S.lastPrefBackup > 10 * 60 * 1000)) { S.lastPrefBackup = Date.now(); save(); autoBackup('new answers'); }
  if (detail.skipped) { close(); return; }
  buzz([20, 40, 20]); confetti(frac >= .99 ? 140 : 70);
  const coins = Math.max(1, Math.min(10, Math.round(frac * 8)));
  const msg = frac >= .99 ? 'Perfect! Every coin dropped in.' : frac >= .6 ? 'Nice one. Most of the coins dropped in.' : frac > 0 ? 'Some coins dropped in. Every bit counts!' : 'Not this time, but every one you try gets you closer to the trip. On to the next!';
  const m = h(`<div class="modal"><div class="card ${frac > 0 ? 'win' : 'lose'}">
    <div class="coins">${frac > 0 ? Array.from({ length: coins }, (_, i) => `<span style="animation-delay:${i * .08}s">🪙</span>`).join('') : '🌿'}</div>
    <h2 style="margin:6px 0 8px">${frac >= .99 ? 'Brilliant! 🎉' : frac > 0 ? 'Nice one! ✨' : 'So close! 💚'}</h2>
    <p class="muted" style="margin:0 0 6px">${esc(detail.msg || msg)}</p>
    ${t.noMoney ? `<p style="margin:0;font-weight:600">🎟️ Prizes go straight to your Coupons</p>` : frac > 0 ? `<div class="won">+${money(amt)}</div><p style="margin:0;font-weight:600">🍯 Your pot: ${money(earned())}</p>` : `<p style="margin:0" class="muted">This one was worth ${money(t.amount || 0)}.</p>`}
    ${gotPrize ? `<div class="coupon"><span class="small muted">🎁 PRIZE UNLOCKED</span><b>${esc(gotPrize)}</b><span class="small muted">Saved in your Coupons tab</span></div>` : ''}
    ${t.replay && playsLeft(t) ? `<button class="btn block" data-again style="margin-top:14px">${t.type === 'wheel' ? 'Spin again 🎡' : 'Play again 🔁'}</button>` : ''}
    <button class="btn ${t.replay && playsLeft(t) ? 'ghost ' : ''}block" data-back style="margin-top:${t.replay && playsLeft(t) ? 8 : 14}px">${finaleOpen() && first ? 'Something big just unlocked…' : 'Back to the challenges'}</button></div></div>`);
  document.body.appendChild(m);
  m.querySelector('[data-back]').onclick = () => { m.remove(); if (finaleOpen() && first) tab = 'finale'; close(); };
  const pa = m.querySelector('[data-again]'); if (pa && S.locked) pa.remove(); else if (pa) pa.onclick = () => { m.remove(); close(); setTimeout(() => openTask(t), 60); };
  if (frac < 1 && !t.pref && !detail.skipped && detail.wrong) {
    const ask = h(`<div class="askjack"><button class="btn ghost block sm">🤔 Think you were right? Ask Jack</button></div>`);
    m.querySelector('.card').insertBefore(ask, m.querySelector('.card > .btn'));
    ask.querySelector('button').onclick = () => {
      ask.innerHTML = '';
      pinPad(ask, 'JACK: PIN TO GIVE FULL MARKS', () => {
        S.done[t.id].frac = 1; S.done[t.id].note = 'Jack overrode this one: full marks ✓'; save();
        discord(`✏️ Jack overrode: **${t.title}** → full ${money(t.amount || 0)} (pot now ${money(earned())})`);
        buzz([20, 40, 20]); confetti(120);
        ask.innerHTML = `<div class="won">+${money(t.amount || 0)}</div><p style="margin:0 0 6px;font-weight:600">Jack says you were right! 🍯 Your pot: ${money(earned())}</p>`;
      });
    };
  }
}


/* ---------- reusable bits ---------- */
const qCard = (q, img, vid) => `<div class="card">${vid ? `<video class="photoprev" style="margin:0 0 12px" src="${esc(vid)}" autoplay loop muted playsinline controls></video>` : ''}${img ? `<img class="photoprev" style="margin:0 0 12px" src="${esc(img)}">` : ''}<div class="q" style="margin:0">${esc(q)}</div></div>`;
const shake = el => { el.classList.add('shake'); buzz([30, 30, 30]); setTimeout(() => el.classList.remove('shake'), 400); };
function codePad(g, t, onOk, label) {
  const box = h(`<div class="pinbox"><div class="small muted center" style="font-weight:700;letter-spacing:.06em">${esc(label || 'DONE IT? ASK JACK FOR THE CODE')}</div><input class="field codein" maxlength="6" inputmode="numeric" placeholder="••••••" autocomplete="off"><button class="btn block">Unlock</button></div>`);
  g.appendChild(box);
  const inp = box.querySelector('input'), go = () => { const v = norm(inp.value); const hit = Object.entries(t.__codes || { code: codeOf(t) }).find(([, c]) => c && norm(c) === v); if (hit) { buzz(20); box.remove(); onOk(hit[0]); } else { shake(inp); } };
  box.querySelector('.btn').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  return box;
}
function pinPad(g, label, onOk) {
  const box = h(`<div class="pinbox"><div class="small muted center" style="font-weight:700;letter-spacing:.06em">${esc(label || 'JACK: TYPE YOUR PIN TO CONFIRM')}</div><input class="field pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"><button class="btn block">Confirm</button></div>`);
  g.appendChild(box);
  const inp = box.querySelector('input'), go = () => { if (inp.value === C.pin) { buzz(20); box.remove(); onOk(); } else { shake(inp); inp.value = ''; } };
  box.querySelector('.btn').onclick = go; inp.oninput = () => inp.value.length === 4 && go();
  return box;
}


/* ---------- prizes ---------- */
function renderPrizes(w) {
  header(w);
  w.appendChild(h('<div class="sect">🎟️ Your coupons</div>'));
  w.appendChild(h(`<p class="small muted" style="margin:-4px 2px 12px;line-height:1.5">Win these from the scratchcards, the wheel and the roulette. Every 3 little coupons unlocks a BIG bonus one. To cash one in, tap <b>Redeem</b> and ask ${esc(C.from)} to confirm it with his PIN. 😉</p>`));
  if (!S.prizes.length) w.appendChild(h('<div class="empty">No coupons yet. The scratchcards and the wheel are a good place to start! 🎟️</div>'));
  const small = S.prizes.filter(x => x.size === 'small').length % 3;
  if (S.prizes.length) w.appendChild(h(`<div class="collect"><b>Collect-a-bonus</b><span>${[0, 1, 2].map(i => `<i class="${i < small ? 'on' : ''}">🎟️</i>`).join('')}</span><small>${3 - small} more little coupon${3 - small === 1 ? '' : 's'} = a BIG bonus</small></div>`));
  const day = ts => ts ? new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
  [...S.prizes].sort((x, y) => (x.used ? 1 : 0) - (y.used ? 1 : 0)).forEach(p => {
    const kind = p.owed ? 'owed' : p.jack ? 'jackowes' : p.size === 'bonus' ? 'bonus' : '', sealed = p.mystery && !p.used;
    const tag = p.owed ? '<span class="tkttag red">😏 OWED TO JACK</span>' : p.jack ? '<span class="tkttag">🫡 JACK OWES YOU</span>' : p.size === 'bonus' ? '<span class="tkttag gold">🎉 BONUS</span>' : sealed ? '<span class="tkttag gold">🎁 MYSTERY</span>' : '';
    const el = h(`<div class="tkt ${p.used ? 'used' : ''} ${kind}"><div class="l"><div class="tkte">${sealed ? '🎁' : esc(p.e || '🎟️')}</div><div class="tktb">${tag}<b>${sealed ? 'Mystery coupon' : esc(p.text)}</b><span class="small muted">From: ${esc(p.from)}${p.at ? ' · ' + day(p.at) : ''}</span></div></div><div class="r">${p.used ? `<span class="stamp">${p.owed ? 'PAID' : 'REDEEMED'}<small>${day(p.usedAt)}</small></span>` : `<button>${p.owed ? 'Pay up' : sealed ? 'Open &amp; redeem' : 'Redeem'}</button>`}</div></div>`);
    const b = el.querySelector('button');
    if (b) b.onclick = () => redeemSheet(p, w);
    w.appendChild(el);
  });
  S.prizes.forEach(p => p.seen = true); save();
  const sv = h(`<div class="card savecard"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:26px">💾</span><div style="flex:1"><b>Save &amp; move devices</b><div class="small muted" style="margin-top:3px;line-height:1.45">Playing on another phone or laptop? Export here, import there.${S.lastBackup ? `<br>Last saved to ${esc(C.from)}: ${esc(new Date(S.lastBackup).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}` : ''}</div></div></div><button class="btn ghost block" style="margin-top:12px">Open save options</button></div>`);
  sv.querySelector('.btn').onclick = () => saveSheet();
  w.appendChild(sv);
}

function redeemSheet(p, w) {
  const m = h(`<div class="modal"><div class="card center"></div></div>`), c = m.querySelector('.card'); document.body.appendChild(m);
  const close = () => { m.remove(); render(); };
  const ask = () => {
    c.innerHTML = `<div style="font-size:42px">${esc(p.e || '🎟️')}</div><h2 style="margin:6px 0 4px">${esc(p.text)}</h2><p class="muted" style="margin:0 0 12px">${p.owed ? `Paid ${esc(C.from)} what you owe? He confirms it with his PIN. 😏` : `Hand the phone to ${esc(C.from)}: he types his PIN to confirm it's happening. ✅`}</p><div data-pin></div><button class="btn ghost block" data-a="later" style="margin-top:8px">Save it for later</button>`;
    c.querySelector('[data-a=later]').onclick = close;
    pinPad(c.querySelector('[data-pin]'), `${C.from.toUpperCase()}: PIN TO CONFIRM`, () => {
      p.used = true; p.usedAt = Date.now(); save(); confetti(90); buzz([20, 40, 20]);
      discord(p.owed ? `😏 **${C.name}** paid up: **${p.text}** ✅ (confirmed)` : `🎟️ **${C.name}** redeemed: **${p.text}** ✅ (confirmed)`);
      c.innerHTML = `<div class="stamp big">${p.owed ? 'PAID' : 'REDEEMED'}<small>${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></div><h3 style="margin:10px 0 4px">${esc(p.text)}</h3><button class="btn block" style="margin-top:12px">Done</button>`;
      c.querySelector('.btn').onclick = close;
    });
  };
  if (p.mystery && !p.used) {
    c.innerHTML = `<div style="font-size:56px" class="shakeh">🎁</div><h2 style="margin:6px 0 4px">Mystery coupon…</h2><p class="muted" style="margin:0 0 12px">Ready to find out what's inside?</p><button class="btn block">Open it! 🎁</button><button class="btn ghost block" data-a="later" style="margin-top:8px">Not yet</button>`;
    c.querySelector('[data-a=later]').onclick = () => m.remove();
    c.querySelector('.btn').onclick = () => { p.mystery = false; p.opened = true; save(); confetti(120); buzz([20, 40, 20]); discord(`🎁 **${C.name}** opened her Mystery coupon: **${p.text}**`);
      c.innerHTML = `<div style="font-size:48px">${esc(p.e || '🎟️')}</div><h2 style="margin:6px 0 4px">It's… ${esc(p.text)}!</h2><button class="btn block" style="margin-top:12px">Redeem it now</button><button class="btn ghost block" data-a="later" style="margin-top:8px">Keep it for later</button>`;
      c.querySelector('[data-a=later]').onclick = close; c.querySelector('.btn').onclick = ask; };
  } else ask();
}


/* ---------- save & move devices ---------- */
const b64u = bytes => { let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const bin = atob(str); return Uint8Array.from(bin, c => c.charCodeAt(0)); };
const pipeBytes = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function makeSave() {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, at: Date.now(), S }));
  if (typeof CompressionStream !== 'undefined') { try { return 'BECKI1:z:' + b64u(await pipeBytes(bytes, new CompressionStream('deflate-raw'))); } catch {} }
  return 'BECKI1:p:' + b64u(bytes);
}
async function readSave(code) {
  code = String(code || '').trim(); const m = code.match(/^BECKI1:([zp]):([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error("That doesn't look like a save code. It should start with BECKI1:");
  let bytes = unb64u(m[2]);
  if (m[1] === 'z') { if (typeof DecompressionStream === 'undefined') throw new Error("This browser can't open compressed saves. Try Chrome or Safari."); bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw')); }
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (!data || !data.S || typeof data.S.done !== 'object') throw new Error('That save looks broken.');
  return data;
}
async function autoBackup(why) {
  try {
    const code = await makeSave(), sum = saveSummary(S), day = new Date().toISOString().slice(0, 10);
    discord(`💾 Auto-backup${why ? ` (${why})` : ''}: ${sum.n}/${scored().length} done · pot ${money(sum.pot)}`, new File([code], `becki-save-${day}.txt`, { type: 'text/plain' }));
    S.lastBackup = Date.now(); save();
  } catch {}
}
const saveSummary = st => { const ids = Object.keys(st.done || {}); const pot = scored().reduce((x, t) => x + (st.done?.[t.id] ? Math.floor((t.amount || 0) * st.done[t.id].frac * 2) / 2 : 0), 0) + ((st.casino && st.casino.net) || 0); return { n: ids.filter(id => scored().some(t => t.id === id)).length, pot }; };
function saveSheet() {
  const sh = h(`<div class="sheet"><div class="wrap"><div class="sheethead"><button class="back">←</button><span class="pill">💾 Save &amp; move devices</span></div>
    <div class="card"><b>1. Export from this device</b><p class="small muted" style="margin:6px 0 12px;line-height:1.5">Makes a save code with everything: challenges done, your pot, coupons, answers and your trip plan. A backup copy goes to ${esc(C.from)} too.</p>
      <button class="btn block" data-a="make">Make my save code</button><div data-out style="margin-top:10px"></div></div>
    <div class="card" style="margin-top:12px"><b>2. Import on the new device</b><p class="small muted" style="margin:6px 0 10px;line-height:1.5">Paste the code, or choose the save file.</p>
      <textarea class="field" data-in placeholder="BECKI1:…" style="min-height:90px;font-size:14px"></textarea>
      <div class="row" style="margin-top:10px"><label class="btn ghost" style="flex:1">📄 Choose file<input type="file" accept=".txt,text/plain" hidden data-file></label><button class="btn" data-a="imp" style="flex:1">Import</button></div>
      <div data-msg class="small" style="margin-top:8px"></div></div></div></div>`);
  document.body.appendChild(sh); document.body.style.overflow = 'hidden';
  const close = () => { sh.remove(); document.body.style.overflow = ''; render(); };
  sh.querySelector('.back').onclick = close;
  const out = sh.querySelector('[data-out]'), msg = sh.querySelector('[data-msg]'), ta = sh.querySelector('[data-in]');
  sh.querySelector('[data-a=make]').onclick = async () => {
    const code = await makeSave(), day = new Date().toISOString().slice(0, 10), name = `becki-save-${day}.txt`, sum = saveSummary(S);
    out.innerHTML = `<textarea class="field" readonly style="min-height:80px;font-size:12px">${esc(code)}</textarea><div class="row" style="margin-top:8px"><button class="btn ghost" data-a="copy" style="flex:1">📋 Copy code</button><button class="btn ghost" data-a="dl" style="flex:1">⬇️ Download</button></div>`;
    const box = out.querySelector('textarea');
    out.querySelector('[data-a=copy]').onclick = async e => { try { await navigator.clipboard.writeText(code); e.target.textContent = '✅ Copied!'; } catch { box.focus(); box.select(); e.target.textContent = 'Selected: press Copy'; } };
    out.querySelector('[data-a=dl]').onclick = () => { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); l.download = name; l.click(); };
    discord(`💾 **${C.name}** saved her progress: ${sum.n}/${scored().length} done, pot ${money(sum.pot)}`, new File([code], name, { type: 'text/plain' }));
    S.lastBackup = Date.now(); save(); buzz(15);
  };
  sh.querySelector('[data-file]').onchange = async e => { const f = e.target.files[0]; if (f) { ta.value = (await f.text()).trim(); msg.textContent = `Loaded ${f.name}. Tap Import.`; } };
  sh.querySelector('[data-a=imp]').onclick = async () => {
    try {
      const data = await readSave(ta.value), sum = saveSummary(data.S);
      if (!confirm(`This will replace progress on this device with ${sum.n} done / ${money(sum.pot)}. Continue?`)) return;
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, data.S); S.done ||= {}; S.prizes ||= []; S.prefs ||= {}; S.plan ||= {}; S.bonus ||= 0; S.plays ||= {}; save();
      msg.innerHTML = '<span style="color:var(--sage-3);font-weight:700">✅ Imported! Welcome back.</span>'; buzz([20, 40, 20]); setTimeout(close, 700);
    } catch (err) { msg.innerHTML = `<span style="color:var(--red);font-weight:600">${esc(err.message || 'Could not import that.')}</span>`; shake(ta); }
  };
}


/* ---------- finale ---------- */
function renderFinale(w) {
  header(w);
  if (!potOpen()) {
    const left = scored().length - doneCount();
    bigJar(w); tripQuizCard(w);
    const c = h(`<div class="card lockcard"><div class="big">🍯</div><h2 style="margin-top:8px">${doneCount() ? 'Ready to plan?' : 'Your pot is empty… for now'}</h2>${doneCount() ? '' : `<p class="muted" style="line-height:1.5">Do a few challenges first. Every one you finish adds money to your holiday pot. Then come back here to plan the trip. ✈️</p>`}<div style="${doneCount() ? '' : 'display:none'}"><p class="muted" style="line-height:1.5">You've done <b>${doneCount()}</b> of <b>${scored().length}</b> challenges. You've won <b>${money(earned())}</b> so far. Keep going to fill it up, or cash out now and plan a trip with what you've won.</p><p class="small muted">If your trip ends up costing more than your pot, you can always come back and do more challenges to top it up.</p><button class="btn block" data-a="cash" style="margin-top:8px" ${doneCount() ? '' : 'disabled'}>Cash out ${money(earned())} and plan the trip</button></div></div>`);
    w.appendChild(c);
    c.querySelector('[data-a=cash]').onclick = () => { if (!confirm(`Cash out with ${money(earned())} and start planning? You can still do the other ${left} challenges later to add more.`)) return; S.cashed = Date.now(); S.revealed = true; setTimeout(() => autoBackup('cashed out'), 50); S.locked = true; save(); discord(`💰 **${C.name}** cashed out early with ${doneCount()}/${scored().length} done: **${money(earned())}**`); render(); };
    return;
  }
  const won = earned(), topUp = Math.max(0, +((S.plan || {}).topUp) || 0), total = won + topUp;
  lockBanner(w); if (!S.revealed) tripQuizCard(w);
  if (S.revealed && !(S.submitted && !S.editing)) { const pb = h(`<div class="potslim"><span>🍯</span><div style="flex:1;min-width:0"><b>${money(total)}</b><small>${topUp ? `${money(won)} won + ${money(topUp)} top-up` : 'your holiday pot'}</small></div><details class="earnmini"><summary>How?</summary></details></div>`); w.appendChild(pb); const dt = pb.querySelector('details'); dt.ontoggle = () => { if (dt.open && !dt._f) { dt._f = 1; const x = h('<div></div>'); earnBreakdown(x, won); const d2 = x.querySelector('details'); if (d2) { d2.open = true; pb.after(d2); dt.open = false; } } }; planner(w, total); return; }
  w.appendChild(h(`<div class="dayhead"><h2>${S.submitted ? 'Your trip 💚' : 'Time to plan 🎉'}</h2>${finaleOpen() ? '<p>Every single challenge done. Legend.</p>' : ''}</div>`));
  const rv = h(`<button class="rev ${S.revealed ? '' : 'sealed'}" style="padding:26px 20px"><span class="ic">🍯</span><div><b class="serif" style="font-size:20px">Your holiday pot</b><div class="small muted">Flights, stay and one big activity</div></div><span class="amt">${S.revealed ? money(total) : 'Tap to open'}</span></button>`);
  w.appendChild(rv);
  if (!S.revealed) {
    rv.onclick = () => { S.revealed = true; save(); buzz([20, 40, 60]); rv.classList.remove('sealed'); const a = rv.querySelector('.amt'); const t0 = performance.now(); const run = now => { const k = Math.min(1, (now - t0) / 2400); a.textContent = money(total * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(run); else { a.textContent = money(total); confetti(220); discord(`🎉 **${C.name}** opened the pot: **${money(total)}**`); setTimeout(render, 1200); } }; requestAnimationFrame(run); };
    return;
  }
  if (S.submitted && !S.editing) return boardingPass(w, total);
  earnBreakdown(w, won);
  planner(w, total);
}


/* letter: paragraphs, a heading for lines ending in ":", emoji-led lines as a neat list */
function letterHtml(txt) {
  const out = []; let list = [];
  const flush = () => { if (list.length) { out.push(`<ul class="lrules">${list.map(([e, t]) => `<li><span class="le">${e}</span><span>${esc(t)}</span></li>`).join('')}</ul>`); list = []; } };
  txt.split(/\n+/).map(s => s.trim()).filter(Boolean).forEach(line => {
    const m = line.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u);
    if (m) { list.push([m[1], m[2]]); return; }
    flush();
    if (/:$/.test(line)) out.push(`<h3 class="lhead">${esc(line.replace(/:$/, ''))}</h3>`);
    else out.push(`<p>${esc(line)}</p>`);
  });
  flush();
  return out.join('');
}


/* ---------- intro ---------- */
function intro() {
  const el = h(`<div class="intro"><div class="small" style="font-weight:700;letter-spacing:.1em;color:var(--sage-3)">A LITTLE SOMETHING FOR</div><h1 style="font-size:44px;margin-top:6px">${esc(C.name)} <span style="font-size:36px">🌿</span></h1><div class="envelope"><div class="body"></div><div class="flap"></div><div class="seal">💚</div><div class="to">Open me</div></div><p class="muted small">Tap the envelope</p></div>`);
  document.body.appendChild(el);
  el.querySelector('.envelope').onclick = function () {
    this.classList.add('open'); buzz([20, 40, 20]);
    const showLetter = () => {
      el.scrollTop = 0;
      el.innerHTML = `<div class="letter"><h1>Happy birthday, <span style="white-space:nowrap"><em>${esc(C.name)}</em> 🎂</span></h1>${letterHtml(C.intro)}<p class="sig">${esc(C.signoff || ('Love, ' + C.from + ' x'))}</p><button class="btn block" style="margin-top:6px">Let the games begin 🌿</button></div>`;
      confetti(200);
      el.querySelector('.btn').onclick = () => { S.opened = Date.now(); save(); el.remove(); discord(`💌 **${C.name}** just opened her birthday quest!`); render(); };
    };
    setTimeout(() => {
      if (!C.card) return showLetter();
      el.innerHTML = `<div class="letter card-note"><div class="small" style="font-weight:700;letter-spacing:.1em;color:var(--sage-3)">BEFORE ANYTHING ELSE…</div><h1>For you, <span style="white-space:nowrap"><em>${esc(C.name)}</em> 💚</span></h1>${letterHtml(C.card)}<p class="sig">${esc(C.signoff || ('Love, ' + C.from + ' x'))}</p><button class="btn block" style="margin-top:6px">Keep reading →</button></div>`;
      el.querySelector('.btn').onclick = () => { buzz(10); showLetter(); };
    }, 650);
  };
}

let lastTouch = 0; addEventListener('pointerdown', () => { lastTouch = Date.now(); }, true);
addEventListener('focusin', e => { if (Date.now() - lastTouch > 800) return; const el = e.target; if (el && el.matches && el.matches('input:not([type=file]):not([type=checkbox]),textarea') && el.closest('.sheet,.wiz,.plan')) setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {} }, 320); });
