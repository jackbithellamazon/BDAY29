/* Becki's Birthday Getaway: planner. Public engine code only; all content, answers and keys live privately in Supabase. */
/* ---------- trip planner v3 ---------- */
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return ymd(x); };
const nights = P => P.from && P.to ? Math.round((new Date(P.to + 'T12:00') - new Date(P.from + 'T12:00')) / 864e5) : 0;
const dayName = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long' });
const fmtD = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '?';
const fmtS = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '?';
const PARTS = [['flights', '✈️', 'Flights'], ['stay', '🏨', 'Stay'], ['activity', '🎟️', 'Activity']];
const spent = P => PARTS.reduce((a, [k]) => a + (parseFloat(P[k + 'Price']) || 0), 0);
const destOf = P => DEST.find(d => d.city === P.dest);
const schoolOn = d => HOLS.school.find(x => d >= x.start && d <= x.end);
const bankOn = d => HOLS.bank.find(x => x.date === d);
const seasonOf = d => { const m = new Date(d + 'T12:00').getMonth(); return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
const enc = encodeURIComponent;
const isDirect = d => /direct/i.test(d.fromMAN || '') && !/no direct|not direct/i.test(d.fromMAN || '');
const links = P => {
  const d = destOf(P), city = enc(P.dest || ''), ad = P.adults || 2, iata = d?.iata || '', dated = P.from && P.to;
  return {
    sky: iata && dated ? `https://www.skyscanner.net/transport/flights/man/${iata.toLowerCase()}/${P.from.slice(2).replace(/-/g, '')}/${P.to.slice(2).replace(/-/g, '')}/?adultsv2=${ad}&adults=${ad}&rtn=1` : `https://www.skyscanner.net/transport/flights/man/${iata ? iata.toLowerCase() : 'anywhere'}/`,
    gfl: `https://www.google.com/travel/flights?q=${enc(`Flights from MAN to ${iata || P.dest || ''}${dated ? ` on ${P.from} through ${P.to}` : ''}`)}`,
    booking: `https://www.booking.com/searchresults.en-gb.html?ss=${city}${dated ? `&checkin=${P.from}&checkout=${P.to}` : ''}&group_adults=${ad}&no_rooms=1&group_children=0`,
    airbnb: `https://www.airbnb.co.uk/s/${city}/homes?${dated ? `checkin=${P.from}&checkout=${P.to}&` : ''}adults=${ad}`,
    gyg: `https://www.getyourguide.co.uk/s/?q=${city}`,
    trip: `https://www.tripadvisor.co.uk/Search?q=${city}%20things%20to%20do`,
    goog: `https://www.google.com/search?q=${enc('things to do in ' + (P.dest || ''))}`,
  };
};
const extBtn = (href, label, cls = '') => `<a class="btn ext ${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label} ↗</a>`;

// ---- trip-picker helpers: trip types, rough prices (not exact: a guide so she can see what fits her pot), Jack's feel for each place
const MONTHN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TYPES = [['city', '🏙️', 'City break', 'Sights, food, wandering'], ['beach', '🏖️', 'Beach & sun', 'Pool, sea, sunbeds'], ['citybeach', '🌆', 'City + beach', 'A bit of both'], ['allinc', '🍹', 'All-inclusive', 'Food and drinks sorted'], ['snow', '❄️', 'Snow & cosy', 'Markets, mountains, lights'], ['nature', '🐘', 'Animals & nature', 'Zoos, lakes, views'], ['any', '🤷‍♀️', 'Not sure yet', 'Show me everything']];
const WHO = [['jack', '🧔', 'Jack, obviously', 'Best decision you\'ll ever make'], ['bags', '🧳', 'Jack… if he carries ALL the bags', 'He will. Every single one.'], ['think', '🤔', 'Hmm, let me think about it', 'Jack is nervously refreshing Discord'], ['mary', '👯‍♀️', 'Maryyyyy (Jack cries at home)', 'Jack will be fine. Probably. Send pics.'], ['pets', '🐾', 'The animals… but NOT Jack', 'Feo is already packing his snacks. Jack is not.']];
const V = (d, v) => (d.vibes || []).includes(v);
const MSH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const flyOk = (d, m) => m == null || !d.flyMonths || d.flyMonths.includes(m + 1);
const evIn = (d, m) => m == null ? [] : (d.events || []).filter(e => e[1].includes(m + 1));
const regionKey = d => d.region === 'longhaul' ? 'far' : /Spain|Portugal|Italy|Greece|Malta|Cyprus|Croatia|Montenegro|Turkey|Türkiye|Egypt|Morocco|Bulgaria/.test(d.country) ? 'sun' : /Iceland|Norway|Sweden|Finland|Denmark|Estonia|Latvia|Lithuania|Ireland/.test(d.country) ? 'north' : 'mid';
const typeOk = (d, t) => !t || t === 'any' ? true : t === 'city' ? V(d, 'city') : t === 'beach' ? V(d, 'beach') : t === 'citybeach' ? V(d, 'city') && V(d, 'beach') : t === 'parks' ? !!d.themeParks?.length : t === 'allinc' ? V(d, 'beach') && /Turk|Türk|Egypt|Greece|Spain|Cyprus|Bulgaria|Morocco|Portugal|Malta|Croatia|Montenegro|Barbados/.test(d.country) : t === 'snow' ? V(d, 'snow') : t === 'nature' ? V(d, 'nature') || /zoo|aquarium|safari|lake|wildlife/i.test((d.top || []).join(' ')) : true;
const hrsOf = d => { if (d.region === 'longhaul') return 12; const f = String(d.fromMAN || '').match(/(\d+)h(\d+)?/); return f ? +f[1] + (+f[2] || 0) / 60 : 3; };
const flyTxt = d => d.region === 'longhaul' ? 'Long-haul' : `${(String(d.fromMAN || '').match(/\d+h\d*/) || ['?'])[0]}${isDirect(d) ? ' direct' : ' + stop'}`;
const seasonOfM = m => m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
const tempOf = (d, m) => { const t = (d.weather || {})[m == null ? 'summer' : seasonOfM(m)]; const x = String(t || '').match(/-?\d+/); return x ? +x[0] : null; };
const planMonth = P => P.from ? new Date(P.from + 'T12:00').getMonth() : (P.month != null ? P.month : null);
const planNights = P => nights(P) || P.nightsWanted || 4;
const rP = n => '£' + Math.round(n).toLocaleString('en-GB');
const FLY_M = [1.3, 1.3, 1.5, 1.7, 1.8, 2.1, 2.6, 2.8, 2, 1.7, 1.3, 1.8], HOT_M = [.85, .85, .95, 1, 1.1, 1.25, 1.4, 1.45, 1.2, 1, .9, 1.05];
function estimate(d, P) {
  const m = planMonth(P), n = planNights(P), ad = +P.adults || 2, hr = hrsOf(d);
  const base = d.flyFrom || (d.region === 'longhaul' ? 550 : (hr <= 2 ? 50 : hr <= 3 ? 60 : hr <= 4 ? 80 : 110) + (isDirect(d) ? 0 : 60));
  const fl = Math.round(base * (m == null ? 1.8 : FLY_M[m]) / 5) * 5, ht = Math.round(({ '£': 65, '££': 100, '£££': 150 }[d.budget] || 100) * (m == null ? 1.15 : HOT_M[m]) / 5) * 5, act = d.themeParks?.length ? 120 : 70;
  return { fl, ht, n, ad, act, total: fl * ad + ht * n + act };
}
const fitOf = (e, pot) => e.total <= pot ? ['ok', '✓ Fits your pot'] : e.total <= pot * 1.15 ? ['tight', 'A bit tight'] : ['over', `${rP(e.total - pot)} over`];
const withJack = P => !P.who || P.who === 'jack' || P.who === 'bags';
const JACKSAYS = { yes: ['🧔 Jack: "YES PLEASE 🙌"', '🧔 Jack is already packing', '🧔 Jack: "Book it. Now."'], ok: ['🧔 Jack: "Happy with that 👍"', '🧔 Jack: "I\'d go, defo"', '🧔 Jack: "Yeah, go on then"'], done: ['🧔 Jack: "Been… but for you? Fine 🙄"'], no: ['🧔 Jack: "Hmm… if I must 😬"'] };
const jackLike = d => ((TQ() || {}).jackLike || {})[d.city] || '';
const jackSay = d => { const k = jackLike(d); if (!k) return ''; const L = JACKSAYS[k]; return L[d.city.length % L.length]; };
const jackPts = d => ({ yes: 10, ok: 6, done: 3, no: 0 }[jackLike(d)] ?? 5);
// ---- 🕵️ Mystery mode: swipe on what a place is famous for, with the city and country hidden, then the big reveal
const DEMONYM = { Spain: 'Spanish', Italy: 'Italian', Greece: 'Greek', Portugal: 'Portuguese', France: 'French', Germany: 'German', Turkey: 'Turkish', 'Türkiye': 'Turkish', Poland: 'Polish', Czechia: 'Czech', Austria: 'Austrian', Switzerland: 'Swiss', Netherlands: 'Dutch', Belgium: 'Belgian', Denmark: 'Danish', Sweden: 'Swedish', Norway: 'Norwegian', Finland: 'Finnish', Iceland: 'Icelandic', Ireland: 'Irish', Croatia: 'Croatian', Hungary: 'Hungarian', Malta: 'Maltese', Cyprus: 'Cypriot', Egypt: 'Egyptian', Morocco: 'Moroccan', Japan: 'Japanese', Thailand: 'Thai', Bulgaria: 'Bulgarian', Slovenia: 'Slovenian', Montenegro: 'Montenegrin', Estonia: 'Estonian', Latvia: 'Latvian', Lithuania: 'Lithuanian', 'United Kingdom': 'British', Australia: 'Australian' };
const scrub = (d, t) => [...new Set([d.city, d.country, DEMONYM[d.country], ...d.city.split(/[^A-Za-zÀ-ÿ'-]+/)].filter(w => w && w.length >= 3 && !/^(and|the|lake|coast|costa|island|islands|park)$/i.test(w)))].sort((a, b) => b.length - a.length).reduce((s, w) => s.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '•••'), String(t || ''));
function mysteryDeck(P, pick, pot) {
  P.mys ||= {};
  const m = planMonth(P), pool = shuffle(DEST.filter(d => (P.showAll || typeOk(d, P.type)) && !P.mys[d.city] && !d.visited && d.country !== 'United Kingdom'));
  const sh = h(`<div class="sheet"><div class="wrap"><div class="sheethead"><button class="back" aria-label="Back">←</button><span class="pill">🕵️ Mystery mode</span></div><div class="myst"></div></div></div>`);
  document.body.appendChild(sh); document.body.style.overflow = 'hidden';
  const box = sh.querySelector('.myst'); let k = 0, swiped = 0;
  const close = () => { sh.remove(); document.body.style.overflow = ''; render(); };
  sh.querySelector('.back').onclick = close;
  const loved = () => DEST.filter(d => P.mys[d.city] === 'love');
  const reveal = () => {
    const L = loved(), M = DEST.filter(d => P.mys[d.city] === 'meh');
    box.innerHTML = `<div class="tqload"><div class="tqspin">🕵️</div><h2>Unmasking your mystery places…</h2></div>`;
    setTimeout(() => {
      if (L.length) discord(`🕵️ **${C.name}**'s Mystery mode loves: ${L.map(d => `${d.flag || ''} ${d.city}`).join(' · ')}`);
      box.innerHTML = `<div class="taskhero"><h2>${L.length ? 'The big reveal! 🎉' : 'No loves yet 🙈'}</h2><p>${L.length ? 'The places you fell for, without knowing where they were:' : 'Swipe a few more and something will grab you.'}</p></div><div class="mrev"></div>${M.length ? `<p class="small muted" style="margin-top:12px">Maybes: ${M.map(d => `${d.flag || ''} ${esc(d.city)}`).join(' · ')}</p>` : ''}<div class="row" style="gap:8px;margin-top:14px"><button class="btn ghost" style="flex:1" data-more ${pool.length > k ? '' : 'disabled'}>Swipe more</button><button class="btn" style="flex:1" data-done>Done</button></div>`;
      const rv = box.querySelector('.mrev');
      L.forEach((d, i) => { const e = estimate(d, P), f = fitOf(e, pot), c = h(`<div class="card mhit" style="animation-delay:${i * .15}s"><div class="row" style="gap:10px;align-items:center"><span style="font-size:36px">${d.flag || '🌍'}</span><div style="flex:1;min-width:0"><b style="font-size:18px">${esc(d.city)}</b><div class="small muted">${esc(d.country)} · ≈ ${rP(e.total)}</div></div><i class="fit ${f[0]}">${f[1]}</i></div><button class="btn ghost sm block" style="margin-top:10px" data-see>See ${esc(d.city)}</button></div>`); c.querySelector('[data-see]').onclick = () => { sh.remove(); document.body.style.overflow = ''; placePage(d, pick); }; rv.appendChild(c); });
      if (L.length) confetti(140);
      box.querySelector('[data-more]').onclick = () => draw(); box.querySelector('[data-done]').onclick = close;
    }, 1600);
  };
  const draw = () => {
    const d = pool[k];
    if (!d) return reveal();
    const e = estimate(d, P), f = fitOf(e, pot), t = tempOf(d, m);
    const clues = [...(d.top || []).slice(0, 4).map(x => ['⭐', scrub(d, x)]), ...(d.themeParks || []).slice(0, 1).map(p => ['🎢', scrub(d, p.name) + (p.note ? ': ' + scrub(d, p.note) : '')]), ...(d.eats || []).slice(0, 1).map(x => ['🍴', scrub(d, x)])];
    box.innerHTML = `<div class="rbtop"><span>Mystery place #${k + 1}</span><b>${swiped} swiped · ${loved().length} 😍</b></div>
      <div class="card mcard"><div class="mq">❓</div><div class="small muted center" style="margin-bottom:10px">Where am I? Famous for…</div><div class="mclues">${clues.map(([e, x]) => `<div><span>${e}</span>${esc(x)}</div>`).join('')}</div><div class="pfacts" style="justify-content:center">${d.region === 'longhaul' ? '<span>✈️ Long-haul</span>' : `<span>✈️ ~${Math.round(hrsOf(d))}h flight</span>`}${t != null ? `<span>🌡️ ~${t}°C${m != null ? ' in ' + MONTHN[m].slice(0, 3) : ''}</span>` : ''}<span>💷 ≈ ${rP(e.total)}</span><i class="fit ${f[0]}">${f[1]}</i></div></div>
      <div class="tqbtns"><button class="tqb" data-v="no"><span>🙅</span><small>Nah</small></button><button class="tqb" data-v="meh"><span>🤷</span><small>Maybe</small></button><button class="tqb" data-v="love"><span>😍</span><small>Love it</small></button></div>
      <button class="btn ${swiped >= 8 ? '' : 'ghost '}block" style="margin-top:12px" data-rev>${swiped >= 8 ? '🎉 Reveal my places!' : `Reveal now (${loved().length} loved)`}</button>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { P.mys[d.city] = b.dataset.v; save(); buzz(b.dataset.v === 'love' ? [10, 30, 10] : 8); k++; swiped++; const c = box.querySelector('.mcard'); c.classList.add(b.dataset.v === 'love' ? 'outr' : b.dataset.v === 'no' ? 'outl' : 'outd'); setTimeout(draw, 200); });
    box.querySelector('[data-rev]').onclick = reveal;
  };
  draw();
}
function placePage(d, onChoose) {
  const P = S.plan;
  if (!window.JACK_MODE) { P.views ||= {}; P.views[d.city] = (P.views[d.city] || 0) + 1; save(); }
  const sh = h(`<div class="sheet place"><div class="phero"><button class="back">←</button><div class="pflag">${d.flag || '🌍'}</div><h1>${esc(d.city)}</h1><div class="pcountry">${esc(d.country)}</div></div><div class="wrap" style="padding-top:0"></div></div>`);
  document.body.appendChild(sh); document.body.style.overflow = 'hidden';
  let closed = false;
  const close = () => { if (closed) return; closed = true; sh.remove(); document.body.style.overflow = ''; removeEventListener('popstate', onPop); if (history.state?.place) history.back(); if (sh._dirty) render(); };
  const onPop = () => { if (!closed) { closed = true; sh.remove(); document.body.style.overflow = ''; if (sh._dirty) render(); } };
  history.pushState({ place: 1 }, ''); addEventListener('popstate', onPop);
  sh.querySelector('.back').onclick = close;
  const w = sh.querySelector('.wrap');
  const L = links({ dest: d.city, adults: P.adults });
  const W = d.weather || {};
  w.appendChild(h(`<div class="card pcard"><p style="margin:0 0 12px;line-height:1.55">${esc(d.blurb || '')}</p><div class="facts">
    <div><span>✈️</span><b>Getting there</b><small>${esc(d.getThere || d.fromMAN || 'Check Skyscanner')}</small></div>
    <div><span>🗓️</span><b>Best time</b><small>${esc(d.best || '–')}</small></div>
    <div><span>💷</span><b>Cost level</b><small>${esc(d.budget || '–')}</small></div>
    ${d.busy ? `<div><span>🔥</span><b>Busy times</b><small>${esc(d.busy)}</small></div>` : ''}</div>
    ${Object.keys(W).length ? `<div class="wx">${['spring', 'summer', 'autumn', 'winter'].filter(k => W[k]).map(k => `<div><small>${{ spring: '🌷 Spring', summer: '☀️ Summer', autumn: '🍂 Autumn', winter: '❄️ Winter' }[k]}</small><b>${esc(W[k])}</b></div>`).join('')}</div>` : ''}
    ${d.visited ? '<div class="fun" style="margin:12px 0 0">👀 You two have been here before. Fine to go back, but you\'ll need to tell Jack why!</div>' : ''}</div>`));
  { const e = estimate(d, P), m = planMonth(P), f = fitOf(e, earned()); w.appendChild(h(`<div class="card pcost2"><div class="row" style="justify-content:space-between;align-items:center"><b>💷 Rough cost for your trip</b><i class="fit ${f[0]}">${f[1]}</i></div><div class="pcgrid"><div><small>✈️ Flights</small><b>~${rP(e.fl)}</b><span>each, return</span></div><div><small>🏨 Stay</small><b>~${rP(e.ht)}</b><span>a night</span></div><div><small>🎟️ Fun</small><b>~${rP(e.act)}</b><span>for 2</span></div></div><div class="small muted">≈ <b>${rP(e.total)}</b> for ${e.ad}, ${e.n} nights${m != null ? ` in ${MONTHN[m]}` : ''}. A rough guide, not exact prices.${d.flyFrom ? ` Cheapest flights seen: ${rP(d.flyFrom)} each (Google Flights, Nov 2026).` : ''}</div>${withJack(P) && jackSay(d) ? `<div class="fun" style="margin:10px 0 0">${esc(jackSay(d))}</div>` : ''}</div>`)); }
  if ((d.euro || []).length || (d.events || []).length || (d.trips || []).length) w.appendChild(h(`<div class="card pextra">${(d.euro || []).length ? `<b>🏆 Europe's best</b><div class="eurol">${d.euro.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${(d.events || []).length ? `<b style="display:block;margin-top:12px">🎉 What's on</b><ul class="talist">${d.events.map(([n, ms, wd]) => `<li><b>${esc(n)}</b> <span class="tar" style="color:var(--sage-3)">${ms.map(x => MSH[x - 1]).join(', ')}</span><div class="small muted">${esc(wd)}</div></li>`).join('')}</ul>` : ''}${(d.trips || []).length ? `<b style="display:block;margin-top:12px">🏞️ Day trips & natural wonders</b><ul class="talist">${d.trips.map(([n, wd]) => `<li><b>${esc(n)}</b><div class="small muted">${esc(wd)}</div></li>`).join('')}</ul>` : ''}</div>`));
  { const A = tqA(), ex = TQ() ? tqAll().filter(q => q.exp && q.exp.includes(d.city) && (q.k === 'rate' || A[q.id] === 'love')).slice(0, 10) : []; w.appendChild(h(`<div class="card pact"><div class="pfly" style="margin:0 0 10px">✈️ Fly into <b>${esc(d.flyInto || d.city)}</b>${d.flyNote ? `<br>🗓️ ${esc(d.flyNote)}${!flyOk(d, planMonth(S.plan)) ? ' <b style="color:var(--red)">(not in your month!)</b>' : ''}` : ''}${(d.near || []).length ? `<br>📍 Nearby, easy to add on: ${d.near.map(esc).join(' · ')}` : ''}</div>${(d.ta || []).length ? `<b>🦉 Tripadvisor's top-rated things to DO</b><ul class="talist">${d.ta.map(([n, r]) => `<li>${esc(n)} <span class="tar">★ ${esc(r)}</span></li>`).join('')}</ul>` : ''}${(d.fun || []).length ? `<b style="display:block;margin-top:12px">✨ Also great here</b><ul class="talist">${d.fun.map(([n, r]) => `<li>${esc(n)} <span class="tar">★ ${esc(r)}</span></li>`).join('')}</ul>` : ''}${d.parkFYI && !/^No /.test(d.parkFYI) ? `<div class="small muted" style="margin-top:8px">🎢 Nearest theme park: ${esc(d.parkFYI)}</div>` : ''}<b style="display:block;margin-top:${(d.ta || []).length ? 12 : 0}px">💪 From your quiz</b>${ex.length ? `<ul>${ex.map(q => `<li>${esc(q.t)}${A[q.id] != null && A[q.id] !== 'na' ? ` <span class="tqpct" style="font-size:13px">${typeof A[q.id] === 'number' ? A[q.id] + '/10' : '😍'}</span>` : ''}</li>`).join('')}</ul>` : '<p class="small muted" style="margin:6px 0 0">Score more things in your quiz and they show up here.</p>'}<div class="pzoo" style="margin-top:10px">🦁 Zoo: ${d.zoo && d.zoo.n ? `${esc(d.zoo.n)}${d.zoo.t ? ` (${esc(d.zoo.t)})` : ''}${d.zoo.r ? ` ${esc(d.zoo.r)}★` : ''} · <b>${{ top: 'one of the best!', good: 'a good one', ok: 'small but fine', none: 'not great' }[d.zoo.q] || ''}</b>` : 'No big zoo here 😢'}</div></div>`)); }
  const tabsDef = [['do', '⭐ Things to do'], ['parks', `🎢 Theme parks${d.themeParks?.length ? ` (${d.themeParks.length})` : ''}`], ['food', '🍔 Food'], ['love', '💕 Romantic']];
  const tb = h(`<div class="ptabs">${tabsDef.map(([k, l], i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>`); w.appendChild(tb);
  const body = h('<div class="card pbody"></div>'); w.appendChild(body);
  const show = k => {
    tb.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    if (k === 'do') body.innerHTML = `<ol class="toplist">${(d.top || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="row" style="margin-top:12px">${extBtn(L.trip, 'Tripadvisor', 'flex1 sm')}${extBtn(L.goog, 'Google', 'flex1 sm blushx')}</div>`;
    if (k === 'parks') body.innerHTML = d.themeParks?.length ? d.themeParks.map(p => `<div class="park"><b>🎢 ${esc(p.name)}</b><div class="small muted">${esc(p.travel || '')}</div><div class="small">${esc(p.note || '')}</div></div>`).join('') + (d.fun || []).filter(x => /water ?park|aqua/i.test(x[0])).map(x => `<div class="park"><b>💦 ${esc(x[0])}</b><div class="small muted">★ ${esc(x[1])}</div></div>`).join('') : '<p style="margin:0">No big theme parks nearby, so more time for everything else!</p>';
    if (k === 'food') body.innerHTML = `${d.burger ? `<div class="park"><b>🍔 Burger mission</b><div class="small">${esc(d.burger)}</div></div>` : ''}${d.italian ? `<div class="park"><b>🍕 Italian fix</b><div class="small">${esc(d.italian)}</div></div>` : ''}<b class="small">🍴 Local must-eats</b><ul style="margin:6px 0 0;padding-left:18px;line-height:1.6">${(d.eats || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (k === 'love') body.innerHTML = `${d.romantic ? `<p style="margin:0 0 10px">💕 ${esc(d.romantic)}</p>` : ''}<div class="fun" style="margin:0">💡 ${esc(d.tip || '')}</div>`;
  };
  tb.querySelectorAll('button').forEach(b => b.onclick = () => { buzz(5); show(b.dataset.k); }); show('do');
  const J = P.jack || {};
  if (J.veto === d.city) w.prepend(h(`<div class="card jackreply" style="margin-bottom:12px">🙅 <b>Jack vetoed ${esc(d.city)}</b>${J.vetoWhy ? `: <span class="muted">${esc(J.vetoWhy)}</span>` : ''}<div class="small muted" style="margin-top:4px">Still your call though. 😉</div></div>`));
  else if (J.wild && squash(J.wild) === squash(d.city)) w.prepend(h(`<div class="card jackreply" style="margin-bottom:12px">🃏 <b>This is Jack's wildcard!</b>${J.wildWhy ? ` <span class="muted">${esc(J.wildWhy)}</span>` : ''}</div>`));
  P.short ||= [];
  const inS = () => P.short.includes(d.city);
  const cta = h(`<div class="pcta"><div class="row" style="gap:8px"><button class="btn ghost" data-h style="flex:1;white-space:nowrap"></button><button class="btn" data-go style="flex:2">${P.dest === d.city ? `✓ ${esc(d.city)} is chosen` : `Let's go to ${esc(d.city)} ${d.flag || ''}`}</button></div></div>`); sh.appendChild(cta);
  const hb = cta.querySelector('[data-h]'), drawH = () => { hb.textContent = inS() ? '♥ Shortlisted' : '♡ Shortlist'; }; drawH();
  hb.onclick = () => { const i = P.short.indexOf(d.city); if (i >= 0) P.short.splice(i, 1); else { if (P.short.length >= 3) { buzz([30, 30]); hb.textContent = 'Max 3! Remove one'; setTimeout(drawH, 1500); return; } P.short.push(d.city); } save(); buzz(8); drawH(); sh._dirty = true; };
  cta.querySelector('[data-go]').onclick = () => { close(); onChoose(d); };
}

function calendar(P, onChange) {
  const el = h('<div class="cal"></div>');
  let view = P.from ? new Date(P.from + 'T12:00') : new Date(); view.setDate(1);
  const today = ymd(new Date());
  const draw = () => {
    const y = view.getFullYear(), m = view.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let dd = 1; dd <= days; dd++) {
      const d = ymd(new Date(y, m, dd)), wd = (first + dd - 1) % 7;
      const cls = [d < today ? 'past' : '', wd > 4 ? 'wkend' : '', schoolOn(d) ? 'school' : '', bankOn(d) ? 'bank' : '', d === P.from ? 'start' : '', d === P.to ? 'end' : '', P.from && P.to && d > P.from && d < P.to ? 'in' : ''].join(' ');
      cells += `<button class="${cls}" data-d="${d}" ${d < today ? 'disabled' : ''}>${dd}</button>`;
    }
    el.innerHTML = `<div class="calhead"><button data-m="-1">‹</button><b>${view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b><button data-m="1">›</button></div><div class="calgrid dow">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="calgrid">${cells}</div><div class="legend"><span><i class="lg sel"></i>Your trip</span><span><i class="lg school"></i>School hols</span><span><i class="lg bank"></i>Bank hol</span><span><i class="lg wkend-sw"></i>Weekend</span></div>`;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { view.setMonth(view.getMonth() + +b.dataset.m); buzz(5); draw(); });
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const d = b.dataset.d; buzz(6);
      if (!P.from || P.to || d <= P.from) { P.from = d; P.to = null; } else P.to = d;
      P.datesTBD = false; P.month = new Date(P.from + 'T12:00').getMonth(); P.monthY = new Date(P.from + 'T12:00').getFullYear(); save(); draw(); onChange();
    });
  };
  draw();
  el.goto = d => { view = new Date(d + 'T12:00'); view.setDate(1); draw(); };
  return el;
}

function partBox(P, k, ph, onUpd) {
  const box = h(`<div class="card plan" style="margin-top:12px"><label>${k === 'flights' ? 'Which flights?' : k === 'stay' ? 'Where are we staying?' : 'The activity'}</label><input class="field" data-k="${k}Name" placeholder="${esc(ph)}" autocomplete="off">
    <div class="two"><div><label>Total price (£)</label><input class="field" data-k="${k}Price" type="number" inputmode="decimal" min="0" placeholder="0"></div><div><label>Link</label><input class="field" data-k="${k}Link" type="url" placeholder="Paste it here"></div></div>
    <label>Screenshot</label><div class="shot"><label class="btn ghost shotbtn">📸 ${P[k + 'Thumb'] ? 'Change' : 'Add a'} screenshot<input type="file" accept="image/*" hidden></label>${P[k + 'Thumb'] ? `<img src="${P[k + 'Thumb']}">` : '<span class="small muted">So Jack can see exactly what you picked</span>'}</div></div>`);
  box.querySelectorAll('[data-k]').forEach(i => { i.value = P[i.dataset.k] ?? ''; i.oninput = () => { P[i.dataset.k] = i.value; save(); onUpd(); }; });
  box.querySelector('input[type=file]').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const big = await shrinkTo(f, 1200, .82), thumb = await shrinkTo(f, 240, .7);
    P[k + 'Thumb'] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(thumb); }); save();
    discord(`📸 **${C.name}**'s ${k} screenshot for ${P.dest || 'the trip'}${P[k + 'Name'] ? `: ${P[k + 'Name']}` : ''}`, new File([big], `${k}.jpg`, { type: 'image/jpeg' }));
    const shot = box.querySelector('.shot'); shot.querySelector('img')?.remove(); shot.querySelector('span')?.remove(); shot.insertAdjacentHTML('beforeend', `<img src="${P[k + 'Thumb']}">`); buzz(10); onUpd();
  };
  return box;
}
function shrinkTo(f, max, q) { return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => res(b || f), 'image/jpeg', q); }; img.onerror = () => res(f); img.src = URL.createObjectURL(f); }); }

function funRules(P, total) {
  const d = destOf(P), city = P.dest || 'wherever we go', park = d?.themeParks?.[0];
  return [
    ['💷', `The whole lot fits in your pot (${money(total)}). Flights can go a bit over if the hotel's cheaper, it's one big budget.`],
    ['🔗', 'Real prices, real links and screenshots, so Jack can book exactly what you picked.'],
    ['🍔', `We HAVE to find the best burger in ${city}${d?.burger ? `. Rumour says it's ${d.burger.split(/[(,–-]/)[0].trim()}` : ''}.`],
    ...(window.SHOW_MODE ? [] : [['😏', 'Holiday sex is mandatory. Non-negotiable.']]),
    ['🧳', 'Jack carries all the bags. Every single one.'],
    ...(P.been === 'yes' ? [['🔁', 'You\'ve told Jack why we\'re going back.']] : []),
  ];
}

function planner(w, total) {
  const P = S.plan; P.step ||= 1; P.adults ||= 2;
  const STEPS = [['Trip', '🌞'], ['When', '🗓️'], ['Where', '📍'], ['Do', '🎟️'], ['Stay', '🏨'], ['Flights', '✈️'], ['Book', '🎫']];
  const go = n => { P.step = n; save(); render(); setTimeout(() => document.querySelector('.wiz')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  const done = [!!(P.type && P.nightsWanted && P.who), P.month != null || !!(P.from && P.to) || !!P.datesTBD, !!P.dest, !!(P.activityName && +P.activityPrice > 0), !!(P.stayName && +P.stayPrice > 0), !!(P.flightsName && +P.flightsPrice > 0), !!S.submitted];
  w.appendChild(h(`<div class="sect">🗺️ Plan the getaway</div>`));
  if (P.dest || P.from) w.appendChild(h(`<div class="tripline">${P.dest ? `<b>${destOf(P)?.flag || '📍'} ${esc(P.dest)}</b>` : '<span class="muted">Place: not picked yet</span>'}<span class="dot">·</span>${P.from && P.to ? `<b>${fmtS(P.from)} → ${fmtS(P.to)}</b>` : '<span class="muted">Dates: not picked yet</span>'}</div>`));
  const wz = h(`<div class="wiz"><div class="steps">${STEPS.map(([s, e], i) => `<button data-s="${i + 1}" class="${P.step === i + 1 ? 'on' : ''} ${done[i] ? 'past' : ''}"><i>${done[i] ? '✓' : e}</i><span>${s}</span></button>`).join('')}</div><div class="wbody"></div></div>`);
  w.appendChild(wz);
  wz.querySelectorAll('.steps button').forEach(b => b.onclick = () => { if (+b.dataset.s > 1 && !quizGateOk()) { buzz([30, 30]); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return; } buzz(5); go(+b.dataset.s); });
  const body = wz.querySelector('.wbody');
  const budgetBar = () => { const sp = spent(P), left = total - sp; return h(`<div class="budgetbar"><div class="row" style="justify-content:space-between"><span class="small muted" style="font-weight:700">YOUR POT ${money(total)}</span><b style="${left < 0 ? 'color:var(--red)' : 'color:var(--sage-3)'}">${left < 0 ? `${money(-left)} over` : `${money(left)} left`}</b></div><div class="segbar">${PARTS.map(([k], i) => `<i class="s${i}" style="width:${Math.min(100, (parseFloat(P[k + 'Price']) || 0) / (total || 1) * 100)}%"></i>`).join('')}</div><div class="small muted">${PARTS.map(([k, e]) => `${e} ${P[k + 'Price'] ? money(+P[k + 'Price']) : '–'}`).join(' · ')}</div></div>`); };
  let bb = null; const refreshBudget = () => { if (!bb) return; const n = budgetBar(); bb.replaceWith(n); bb = n; };
  const nav = (ok, why, noSkip) => {
    const n = h(`<div class="wnav"><div class="row">${P.step > 1 ? '<button class="btn ghost" data-a="b" style="flex:1">← Back</button>' : ''}<button class="btn" data-a="n" style="flex:2">Next →</button></div><div class="why small"></div></div>`);
    body.appendChild(n);
    const nb = n.querySelector('[data-a=n]'), wy = n.querySelector('.why');
    const upd = () => { const r = ok(); nb.disabled = !r; wy.innerHTML = r ? '' : `${esc(why)}${noSkip ? '' : ' · <a href="#" data-a="skip">Skip for now</a>'}`; const sk = wy.querySelector('[data-a=skip]'); if (sk) sk.onclick = e => { e.preventDefault(); go(P.step + 1); }; };
    nb.onclick = () => go(P.step + 1); const b = n.querySelector('[data-a=b]'); if (b) b.onclick = () => go(P.step - 1);
    upd(); return upd;
  };

  if (P.step === 1) {
    const draw1 = () => {
      body.innerHTML = '';
      const qn = tqReal(), qok = quizGateOk();
      if (TQ()) { const qc = h(`<div class="card quizgate ${qok ? 'done' : ''}"><div class="row" style="gap:12px;align-items:center"><span style="font-size:34px">${qok ? '✅' : '🗺️'}</span><div style="flex:1;min-width:0"><b class="serif" style="font-size:19px">${qok ? 'Quiz done. Legend! ✓' : 'First: your Dream Trip Quiz'}</b><div class="small muted">${qok ? `${qn} answers. Every place is now sorted just for you. (Keep going if you like!)` : `Answer ${QUIZ_GATE} questions, any categories, so I can find your perfect trip. <b>${qn} done, ${QUIZ_GATE - qn} to go.</b>`}</div></div></div><div class="potbar" style="margin:10px 0"><i style="width:${Math.min(100, qn / QUIZ_GATE * 100)}%"></i></div><button class="btn ${qok ? 'ghost ' : ''}block" data-qz>${qn ? 'Carry on with the quiz ✨' : 'Start the quiz ✨'}</button></div>`); qc.querySelector('[data-qz]').onclick = () => openTripQuiz(); body.appendChild(qc); }
      body.appendChild(h(`<div class="card" style="margin-top:12px"><b class="serif" style="font-size:20px">What kind of trip? ✨</b><p class="small muted" style="margin:4px 0 12px">This sorts every place for you. Change it any time.</p><div class="typegrid">${TYPES.map(([k, e, l, sub]) => `<button class="typet ${P.type === k ? 'on' : ''}" data-t="${k}"><span>${e}</span><b>${l}</b><small>${sub}</small></button>`).join('')}</div></div>`));
      body.appendChild(h(`<div class="card" style="margin-top:12px"><b>How long for? 🌙</b><div class="chips" style="margin-top:10px" data-n>${[[3, '2–3 nights'], [4, '4–5 nights'], [7, 'A week'], [10, '10+ nights']].map(([n, l]) => `<button class="chip ${P.nightsWanted === n ? 'on' : ''}" data-v="${n}">${l}</button>`).join('')}</div></div>`));
      const wc = WHO.find(x => x[0] === P.who);
      if (!qok) body.appendChild(h(`<div class="card lockedwho" style="margin-top:12px"><span style="font-size:26px">🔒</span><div><b>Who are you taking? 😏</b><div class="small muted">Unlocks when your quiz is done. The suspense…</div></div></div>`));
      else body.appendChild(h(`<div class="card" style="margin-top:12px"><b>Who are you taking? 😏</b><p class="small muted" style="margin:4px 0 10px">Choose wisely. Someone is watching.</p><div class="whogrid">${WHO.map(([k, e, l]) => `<button class="whot ${P.who === k ? 'on' : ''}" data-w="${k}"><span>${e}</span><b>${esc(l)}</b></button>`).join('')}</div>${wc ? `<div class="fun" style="margin:10px 0 0">${esc(wc[3])}${withJack(P) ? ' Jack\'s likes now count a little (20%) when places are sorted. Your choice still wins (80%).' : ''}</div>` : ''}</div>`));
      const tu = +P.topUp || 0;
      const tcard = h(`<div class="card" style="margin-top:12px"><b>➕ Adding some of your own money? <span class="muted small">(optional)</span></b><p class="small muted" style="margin:4px 0 10px">Your pot is what you won. If you two want to chip in extra, add it here and every price check updates.</p><div class="chips" data-tu>${[0, 100, 200, 300, 500, 1000].map(n => `<button class="chip ${tu === n ? 'on' : ''}" data-v="${n}">${n ? '+£' + n : 'No thanks'}</button>`).join('')}</div></div>`);
      body.appendChild(tcard);
      tcard.querySelectorAll('[data-tu] .chip').forEach(b => b.onclick = () => { const was = +P.topUp || 0; P.topUp = +b.dataset.v; save(); buzz(8); if (was !== P.topUp) discord(P.topUp ? `➕ **${C.name}** is topping up the holiday pot by **£${P.topUp}** (planning budget now ${money(earned() + P.topUp)})` : `➖ **${C.name}** removed the top-up (back to ${money(earned())})`); render(); });
      body.appendChild(h(`<div class="card potguide" style="margin-top:12px"><div class="row" style="justify-content:space-between;align-items:center"><b>🍯 Your budget</b><b class="serif" style="font-size:22px">${money(total)}</b></div><div class="segbar" style="margin:8px 0 6px"><i class="s0" style="width:35%"></i><i class="s1" style="width:45%"></i><i class="s2" style="width:20%"></i></div><div class="small muted">Rough split: ✈️ ~${rP(total * .35)} flights · 🏨 ~${rP(total * .45)} stay · 🎟️ ~${rP(total * .2)} fun. Every place shows a rough price, so you can see what fits.</div></div>`));
      body.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { P.type = b.dataset.t; save(); buzz(8); draw1(); });
      body.querySelectorAll('[data-n] .chip').forEach(b => b.onclick = () => { P.nightsWanted = +b.dataset.v; save(); buzz(6); draw1(); });
      body.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const was = P.who; P.who = b.dataset.w; save(); buzz(P.who === 'mary' || P.who === 'pets' ? [40, 40, 40] : 10); if (was !== P.who) { const L = WHO.find(x => x[0] === P.who); discord(P.who === 'mary' ? `😭 **${C.name}** is taking **Maryyyyy** on the trip instead. Jack, it's over.` : P.who === 'pets' ? `🐾 **${C.name}** is taking **the animals… but NOT Jack** 💀` : P.who === 'think' ? `🤔 **${C.name}** is "thinking about" whether to take Jack…` : `🧔 **${C.name}** is taking Jack${P.who === 'bags' ? ' (on the condition he carries ALL the bags 🧳)' : ''} 💚`); if (P.who === 'jack' || P.who === 'bags') confetti(80); } draw1(); });
      nav(() => quizGateOk() && !!(P.type && P.nightsWanted && P.who), quizGateOk() ? 'Pick a trip type, how long, and who\'s coming' : `Finish ${QUIZ_GATE} quiz answers first (${tqReal()} so far)`, true);
    };
    draw1();
  }

  if (P.step === 3) {
    if (P.dest) { const d = destOf(P); const c = h(`<div class="chosen"><span class="cf">${d?.flag || '📍'}</span><div style="flex:1"><span class="small muted" style="font-weight:700">YOU PICKED</span><b>${esc(P.dest)}</b>${d ? `<span class="small muted">${esc(d.country)}</span>` : ''}</div>${d ? '<button class="btn ghost sm" data-a="more">See it</button>' : ''}</div>`); body.appendChild(c); const m = c.querySelector('[data-a=more]'); if (m) m.onclick = () => placePage(d, pick); }
    const m = planMonth(P), nn = planNights(P), T = TYPES.find(x => x[0] === P.type), wj = withJack(P);
    const sb = h(`<div class="tripsum"><span>${T ? T[1] + ' ' + esc(T[2]) : '🌍 Any trip'}</span><span>🗓️ ${m != null ? MONTHN[m] : 'Any time'}</span><span>🌙 ${nn} nights</span><span>🍯 ${money(total)}</span><button class="linkish" data-ch>Change</button></div>`);
    sb.querySelector('[data-ch]').onclick = () => go(1); body.appendChild(sb);
    function pick(d) { P.dest = d.city; P.country = d.country; save(); confetti(60); buzz([20, 30]); discord(`📍 **${C.name}** picked **${d.city}** ${d.flag || ''} for the trip`); go(4); }
    tripPicks(body, pick);
    const SORTS = [['best', '✨ Best for you'], ['cheap', '💷 Cheapest'], ['fly', '✈️ Shortest flight'], ['warm', '☀️ Warmest']];
    const ctl = h(`<div class="card wherectl"><input class="field" data-q placeholder="🔎 Search a city, country or thing to do" autocomplete="off" enterkeyhint="search"><div class="chips scrollx" style="margin-top:10px">${SORTS.map(([k, l]) => `<button class="chip ${(P.sort || 'best') === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>${T && P.type !== 'any' ? `<label class="small allt"><input type="checkbox" data-all ${P.showAll ? 'checked' : ''}> Show every place, not just ${esc(T[2].toLowerCase())}</label>` : ''}</div>`);
    body.appendChild(ctl);
    const cnt = h('<div class="small muted" style="margin:12px 2px 0"></div>'); body.appendChild(cnt);
    const list = h('<div class="plist"></div>'); body.appendChild(list);
    const quiz = TQ() && tqCount()[0] >= MATCH_MIN ? Object.fromEntries(tqScore().map(r => [r.d.city, r.pct])) : null;
    const draw = () => {
      const q = squash(P.q || '');
      const L = DEST.filter(d => flyOk(d, m)).filter(d => q ? (squash(d.city + d.country).includes(q) || (d.vibes || []).some(x => squash(x).includes(q)) || (d.top || []).some(x => squash(x).includes(q)) || (d.themeParks || []).some(p => squash(p.name).includes(q))) : (P.showAll || typeOk(d, P.type)));
      const R = L.map(d => { const e = estimate(d, P), mo = m != null && tqMonths(d.best).has(m), her = (quiz ? (quiz[d.city] || 45) / 10 : 5) + (m == null ? 0 : mo ? 3 : -2) + (e.total <= total ? 3 : e.total <= total * 1.15 ? 0 : -4) + (d.popularity || 0) / 40 - (d.visited ? 1 : 0) + ({ top: 1.5, good: .8, ok: .3 }[(d.zoo || {}).q] || 0) + Math.min(2, (d.euro || []).length * .6) + (evIn(d, m).length ? 1.5 : 0); return { d, e, mo, sc: wj ? her * .8 + jackPts(d) * .2 * 1.5 : her }; });
      const overN = R.filter(r => r.e.total > total * 1.15).length; const shown = P.showOver || q ? R : R.filter(r => r.e.total <= total * 1.15);
      const so = P.sort || 'best';
      shown.sort((a, b) => so === 'cheap' ? a.e.total - b.e.total : so === 'fly' ? hrsOf(a.d) - hrsOf(b.d) : so === 'warm' ? (tempOf(b.d, m) || 0) - (tempOf(a.d, m) || 0) : b.sc - a.sc);
      list.innerHTML = '';
      if (P.q && P.q.trim().length > 1 && !DEST.some(d => squash(d.city) === q)) { const own = h(`<button class="pc2 own"><b>🌍 Plan "${esc(P.q.trim())}"</b><small class="muted">Not in the guide, but you can still go!</small></button>`); own.onclick = () => { P.dest = P.q.trim(); P.country = ''; save(); go(4); }; list.appendChild(own); }
      const noFly = m != null ? DEST.filter(d => !flyOk(d, m)).length : 0;
      cnt.innerHTML = shown.length ? `<b>${shown.length} places fit your ${money(total)}</b> · rough prices for ${+P.adults || 2}, ${nn} nights${m != null ? ' in ' + MONTHN[m] : ''}` : 'Nothing fits yet. Try fewer nights, another month, or "Show every place".';
      if (noFly) cnt.insertAdjacentHTML('beforeend', `<div class="small muted">✈️ ${noFly} places hidden: no direct Manchester flights in ${MONTHN[m]}</div>`);
      if (overN && !q) { const ob = h(`<button class="linkish small" style="display:block;margin:6px 2px 0">${P.showOver ? `Hide the ${overN} over-budget places` : `+ ${overN} more that are over your pot (if you win more or go shorter)`}</button>`); ob.onclick = () => { P.showOver = !P.showOver; save(); draw(); }; cnt.appendChild(ob); }
      shown.slice(0, 40).forEach(({ d, e, mo }) => {
        const f = fitOf(e, total), on = (P.short || []).includes(d.city), t = tempOf(d, m), js = wj ? jackSay(d) : '', J = P.jack || {};
        const both = wj && jackLike(d) === 'yes' && quiz && (quiz[d.city] || 0) >= 80;
        const c = h(`<div class="pc2 rg-${regionKey(d)} ${P.dest === d.city ? 'chosen' : ''}" role="button" tabindex="0">${both ? '<div class="bothlove">💚 You both love this</div>' : ''}<div class="pc2top"><span class="pf">${d.flag || '🌍'}</span><div class="pn"><b>${esc(d.city)}</b><small>${esc(d.country)}</small></div>${quiz && quiz[d.city] ? `<span class="pm">${quiz[d.city]}%<small>match</small></span>` : ''}<button class="pheart ${on ? 'on' : ''}" aria-label="Shortlist ${esc(d.city)}">${on ? '♥' : '♡'}</button></div>
          <div class="pfacts"><span>✈️ ${esc(flyTxt(d))}</span>${t != null ? `<span>🌡️ ~${t}°C</span>` : ''}${mo ? `<span class="g">⭐ Great in ${MONTHN[m].slice(0, 3)}</span>` : ''}${d.zoo && d.zoo.q === 'top' ? '<span class="g">🦁 Top zoo</span>' : ''}${d.visited ? '<span class="b">👀 Been</span>' : ''}${J.veto === d.city ? '<span class="b">🙅 Jack veto</span>' : ''}${J.wild && squash(J.wild) === squash(d.city) ? '<span class="g">🃏 Wildcard</span>' : ''}</div>
          ${(d.euro || []).length ? `<div class="peuro">${esc(d.euro[0])}${d.euro.length > 1 ? ` <span class="muted">+${d.euro.length - 1} more</span>` : ''}</div>` : ''}${evIn(d, m).length ? `<div class="pev">🎉 In ${MSH[m]}: ${evIn(d, m).map(e => esc(e[0])).join(', ')}</div>` : ''}
          ${(d.ta || []).length ? `<div class="ptodo">🦉 ${d.ta.slice(0, 3).map(x => esc(x[0])).join(' · ')}</div>` : (d.top || []).length ? `<div class="ptodo">${(d.top || []).slice(0, 3).map(esc).join(' · ')}</div>` : ''}<div class="pfly">✈️ Fly into <b>${esc(d.flyInto || d.city)}</b>${(d.near || []).length ? ` · 📍 Near ${d.near.slice(0, 2).map(esc).join(', ')}` : ''}</div><div class="pzoo">🦁 ${d.zoo && d.zoo.n ? `${esc(d.zoo.n)}${d.zoo.t ? ` (${esc(d.zoo.t)})` : ''}${d.zoo.r ? ` ${esc(d.zoo.r)}★` : ''} · <b>${{ top: 'one of the best!', good: 'a good one', ok: 'small but fine', none: 'not great' }[d.zoo.q] || ''}</b>` : 'No big zoo here 😢'}</div>${js ? `<div class="pjack">${esc(js)}</div>` : ''}
          <div class="pcost"><span>≈ <b>${rP(e.total)}</b> <small>for ${e.ad} · ✈️ ~${rP(e.fl)} each · 🏨 ~${rP(e.ht)}/night</small></span><i class="fit ${f[0]}">${f[1]}</i></div></div>`);
        c.onclick = () => { buzz(6); placePage(d, pick); };
        c.querySelector('.pheart').onclick = ev => { ev.stopPropagation(); P.short ||= []; const i = P.short.indexOf(d.city); if (i >= 0) P.short.splice(i, 1); else { if (P.short.length >= 3) { buzz([30, 30]); ev.currentTarget.classList.add('shake'); setTimeout(() => ev.currentTarget && ev.currentTarget.classList.remove('shake'), 400); return; } P.short.push(d.city); } save(); buzz(8); const y = scrollY; render(); scrollTo(0, y); };
        list.appendChild(c);
      });
    };
    const qi = ctl.querySelector('[data-q]'); qi.value = P.q || '';
    qi.oninput = () => { P.q = qi.value; save(); draw(); };
    ctl.querySelectorAll('[data-k]').forEach(c => c.onclick = () => { P.sort = c.dataset.k; save(); buzz(5); ctl.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === c)); draw(); });
    const al = ctl.querySelector('[data-all]'); if (al) al.onchange = () => { P.showAll = al.checked; save(); draw(); };
    draw();
    nav(() => !!P.dest, 'Pick a place to carry on');
  }

  if (P.step === 2) {
    const d = destOf(P);
    const d0 = new Date(), MS = [...Array(12).keys()].map(i => new Date(d0.getFullYear(), d0.getMonth() + i + 1, 1));
    const mc = h(`<div class="card"><b class="serif" style="font-size:20px">When do you fancy going? 🗓️</b><p class="small muted" style="margin:4px 0 12px">Pick a month. Exact dates can wait.</p><div class="monthgrid">${MS.map(x => { const mi = x.getMonth(), y = x.getFullYear(); return `<button class="mchip ${P.month === mi && (P.monthY || y) === y ? 'on' : ''}" data-m="${mi}" data-y="${y}"><span>${{ winter: '❄️', spring: '🌷', summer: '☀️', autumn: '🍂' }[seasonOfM(mi)]}</span><b>${x.toLocaleDateString('en-GB', { month: 'short' })}</b><small>${y}</small></button>`; }).join('')}</div></div>`);
    body.appendChild(mc);
    body.appendChild(h(`<div class="card" style="margin-top:12px"><p style="margin:0;line-height:1.5"><b>Exact dates (optional for now)</b><br>Tap the day we fly out, then the day we fly back.</p><p class="small muted" style="margin:6px 0 0">We usually do Friday to Monday or Tuesday (4–5 days), but it's totally your call.${d?.best ? ` Best time for ${esc(d.city)}: ${esc(d.best)}.` : ''}</p></div>`));
    const sum = h('<div class="datesum"></div>');
    let upd = () => {};
    const cal = calendar(P, () => { drawSum(); upd(); });
    const wrap = h('<div class="card" style="margin-top:12px;padding:14px"></div>'); wrap.appendChild(cal);
    const chips = h(`<div class="chips" style="margin-top:12px">${[[3, 1, 'Fri → Mon'], [4, 1, 'Fri → Tue'], [4, 0, '4 nights'], [5, 0, '5 nights'], [7, 0, 'A week']].map(([n, fri, l]) => `<button class="chip" data-n="${n}" data-fri="${fri}">${l}</button>`).join('')}</div>`);
    wrap.appendChild(chips); wrap.appendChild(sum); body.appendChild(wrap);
    chips.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      let f = P.from || (P.month != null ? (() => { const y = P.monthY || new Date().getFullYear(), x = new Date(y, P.month, 1, 12); const t = new Date(Date.now() + 7 * 864e5); return ymd(x < t ? t : x); })() : ymd(new Date(Date.now() + 14 * 864e5)));
      if (+b.dataset.fri) { const x = new Date(f + 'T12:00'); x.setDate(x.getDate() + ((5 - x.getDay() + 7) % 7)); f = ymd(x); }
      P.from = f; P.to = addDays(f, +b.dataset.n); P.datesTBD = false; P.month = new Date(f + 'T12:00').getMonth(); P.monthY = new Date(f + 'T12:00').getFullYear(); save(); buzz(8); cal.goto(P.from); drawSum(); upd(); mc.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', +x.dataset.m === P.month && +x.dataset.y === P.monthY));
    });
    function drawSum() {
      if (!P.from) { sum.innerHTML = '<p class="small muted center" style="margin:12px 0 0">Tap a fly-out day to start.</p>'; return; }
      if (!P.to) { sum.innerHTML = `<p class="small center" style="margin:12px 0 0">Flying out <b>${dayName(P.from)} ${fmtS(P.from).replace(/^\S+\s/, '')}</b>. Now tap the day we come home (or use a button above).</p>`; return; }
      const n = nights(P), notes = [];
      const days = []; for (let x = P.from; x <= P.to; x = addDays(x, 1)) days.push(x);
      const sh = [...new Set(days.map(schoolOn).filter(Boolean).map(x => x.name))], bh = days.map(bankOn).filter(Boolean).map(x => x.name);
      if (sh.length) notes.push(`<div class="note warn">🏫 Overlaps the ${esc(sh.join(' & '))}. Flights and hotels are usually pricier.</div>`);
      if (bh.length) notes.push(`<div class="note">🏦 Includes ${esc(bh.join(', '))}.</div>`);
      if (d?.weather) { const se = seasonOf(P.from); if (d.weather[se]) notes.push(`<div class="note">🌡️ ${esc(d.city)} in ${se}: around ${esc(String(d.weather[se]).replace(/^~\s*/, ''))}.</div>`); }
      if (d?.busy) notes.push(`<div class="note">🔥 ${esc(d.busy)}</div>`);
      sum.innerHTML = `<div class="dsum"><div><small>OUT</small><b>${dayName(P.from)}</b><span>${fmtS(P.from).replace(/^\S+\s/, '')}</span></div><div class="nn">${n} night${n === 1 ? '' : 's'}</div><div><small>BACK</small><b>${dayName(P.to)}</b><span>${fmtS(P.to).replace(/^\S+\s/, '')}</span></div></div>${notes.join('')}`;
    }
    drawSum();
    const ppl = h(`<div class="card plan" style="margin-top:12px"><div class="two"><div><label>How many of us?</label><input class="field" type="number" min="1" max="8" data-k="adults"></div><div><label>Who's coming?</label><input class="field" data-k="whoTxt" placeholder="Just us two?"></div></div></div>`);
    ppl.querySelectorAll('[data-k]').forEach(i => { i.value = P[i.dataset.k] ?? ''; i.oninput = () => { P[i.dataset.k] = i.value; save(); }; });
    body.appendChild(ppl);
    const tbd = h(`<button class="btn ghost block" style="margin-top:12px">🤷‍♀️ Not sure on dates yet</button>`); tbd.onclick = () => { P.datesTBD = true; P.from = P.to = null; save(); go(3); }; body.appendChild(tbd);
    mc.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const mi = +b.dataset.m, y = +b.dataset.y; P.month = mi; P.monthY = y; if (P.from && new Date(P.from + 'T12:00').getMonth() !== mi) { P.from = P.to = null; } P.datesTBD = false; save(); buzz(8); mc.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); cal.goto(`${y}-${String(mi + 1).padStart(2, '0')}-01`); drawSum(); upd(); });
    upd = nav(() => P.month != null || !!(P.from && P.to && nights(P) > 0), 'Pick a month (or exact dates)');
  }

  if (P.step === 6) {
    const L = links(P), d = destOf(P);
    body.appendChild(h(`<div class="card"><div class="route2"><div><small>FROM</small><b>MAN</b><span>Manchester</span></div><div class="pl">✈️</div><div style="text-align:right"><small>TO</small><b>${esc(d?.iata || '???')}</b><span>${esc(P.dest || 'Not picked')}</span></div></div>${d?.getThere || d?.fromMAN ? `<div class="note" style="margin-top:10px">🧭 ${esc(d.getThere || d.fromMAN)}</div>` : ''}<p class="small muted" style="margin:10px 0">${P.from && P.to ? `${fmtS(P.from)} → ${fmtS(P.to)} · ${P.adults} people. Both open with this filled in:` : 'No dates yet, so these open the route and you can browse the cheapest days:'}</p><div class="row">${extBtn(L.sky, 'Skyscanner', 'flex1')}${extBtn(L.gfl, 'Google Flights', 'flex1 gfl')}</div><p class="small muted" style="margin:10px 0 0">💡 Midweek is often cheaper. Return flights for everyone = one total price.</p></div>`));
    if (d) { const e = estimate(d, P); body.appendChild(h(`<div class="note" style="margin-top:12px">💡 Rough guide: return flights from Manchester are about <b>${rP(e.fl)} each</b>${planMonth(P) != null ? ` in ${MONTHN[planMonth(P)]}` : ''}, so ~${rP(e.fl * e.ad)} for ${e.ad}.${d.flyFrom ? ` Cheapest seen: ${rP(d.flyFrom)} each.` : ''}</div>`)); }
    body.appendChild(partBox(P, 'flights', 'e.g. Jet2, Fri 07:10 → Tue 19:40', () => { refreshBudget(); upd(); }));
    bb = budgetBar(); body.appendChild(bb);
    const upd = nav(() => !!(P.flightsName && +P.flightsPrice > 0), 'Add the flight name and price to carry on');
  }

  if (P.step === 5) {
    const L = links(P), d = destOf(P);
    body.appendChild(h(`<div class="card"><p style="margin:0 0 10px;line-height:1.5">${P.from && P.to ? `${nights(P)} night${nights(P) === 1 ? '' : 's'} in <b>${esc(P.dest || '?')}</b> for ${P.adults}.` : `Somewhere to stay in <b>${esc(P.dest || '?')}</b>.`} These open with everything filled in:</p><div class="row">${extBtn(L.booking, 'Booking.com', 'flex1')}${extBtn(L.airbnb, 'Airbnb', 'flex1 blushx')}</div>${d?.tip ? `<div class="note" style="margin-top:12px">💡 ${esc(d.tip)}</div>` : ''}</div>`));
    if (d) { const e = estimate(d, P); body.appendChild(h(`<div class="note" style="margin-top:12px">💡 Rough guide: a nice double in ${esc(d.city)} is about <b>${rP(e.ht)} a night</b>${planMonth(P) != null ? ` in ${MONTHN[planMonth(P)]}` : ''}, so ~${rP(e.ht * e.n)} for ${e.n} nights. Not exact, just so you know what's normal.</div>`)); }
    body.appendChild(partBox(P, 'stay', 'e.g. Casa do Sol, Alfama', () => { refreshBudget(); upd(); }));
    bb = budgetBar(); body.appendChild(bb);
    const upd = nav(() => !!(P.stayName && +P.stayPrice > 0), 'Add where we\'re staying and the price');
  }

  if (P.step === 4) {
    const L = links(P), d = destOf(P);
    const A = tqA(), sc = TQ() && d ? tqAll().filter(q => q.exp && q.exp.includes(d.city) && A[q.id] != null && A[q.id] !== 'na').sort((x, y) => tqNum(A[y.id]) - tqNum(A[x.id])) : [];
    const ideas = d ? [...sc.filter(q => tqNum(A[q.id]) >= 6).slice(0, 8).map(q => ['💚', q.t + (q.k === 'rate' ? ` (you scored ${A[q.id]}/10)` : ' (you loved it)')]), ...(d.ta || []).map(x => ['🦉', x[0]]), ...(d.zoo && d.zoo.n && d.zoo.q !== 'none' ? [['🦁', d.zoo.n]] : []), ...(d.themeParks || []).map(p => ['🎢', p.name]), ...(d.top || []).map(t => ['⭐', t])] : [];
    body.appendChild(h(`<div class="card"><p style="margin:0 0 10px;line-height:1.5">One big activity or day out, paid from your budget. Your quiz favourites are at the top 💚. ${ideas.length ? `Tap an idea for ${esc(P.dest)} or find your own:` : 'Find something amazing:'}</p>${ideas.length ? `<div class="ideas">${ideas.map(([e, x]) => `<button class="idea"><span>${e}</span>${esc(x)}</button>`).join('')}</div>` : ''}<div class="row" style="margin-top:12px">${extBtn(L.gyg, 'GetYourGuide', 'flex1')}${extBtn(L.trip, 'Tripadvisor', 'flex1 blushx')}</div></div>`));
    const pb = partBox(P, 'activity', 'e.g. Sunset sailing trip', () => { refreshBudget(); upd(); }); body.appendChild(pb);
    body.querySelectorAll('.idea').forEach(b => b.onclick = () => { P.activityName = b.textContent.slice(b.querySelector('span').textContent.length).trim(); save(); pb.querySelector('[data-k=activityName]').value = P.activityName; body.querySelectorAll('.idea').forEach(x => x.classList.toggle('on', x === b)); buzz(6); upd(); });
    bb = budgetBar(); body.appendChild(bb);
    const upd = nav(() => !!(P.activityName && +P.activityPrice > 0), 'Add the activity and its price');
  }

  if (P.step === 7) {
    const sp = spent(P), left = total - sp, d = destOf(P);
    const miss = []; if (!P.dest) miss.push(['place', 3]); if (!(P.from && P.to && nights(P) > 0)) miss.push(['dates', 2]); PARTS.forEach(([k, , l], i) => { if (!P[k + 'Name'] || !(+P[k + 'Price'] > 0)) miss.push([l.toLowerCase(), [6, 5, 4][i]]); });
    if (!P.been) miss.push(['been before?', 7]); if (P.been === 'yes' && !(P.beenWhy || '').trim()) miss.push(['why we\'re going back', 7]);
    body.appendChild(h(`<div class="card summary"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="small muted" style="font-weight:700">THE PLAN</span><h3 class="serif" style="font-size:26px;margin:2px 0">${esc(P.dest || '?')}</h3><div class="small muted">${P.from && P.to ? `${dayName(P.from)} ${fmtS(P.from).replace(/^\S+\s/, '')} → ${dayName(P.to)} ${fmtS(P.to).replace(/^\S+\s/, '')} · ${nights(P)} nights` : 'No dates yet'}</div></div><span style="font-size:40px">${d?.flag || '🌍'}</span></div>
      <div class="revlist">${PARTS.map(([k, e, l]) => `<div class="rl">${P[k + 'Thumb'] ? `<img src="${P[k + 'Thumb']}">` : `<span class="ri">${e}</span>`}<span style="flex:1">${esc(P[k + 'Name'] || l)}</span><b>${P[k + 'Price'] ? money(+P[k + 'Price']) : '–'}</b></div>`).join('')}<div class="rl tot"><span style="flex:1"><b>Total</b></span><b>${money(sp)}</b></div></div></div>`));
    body.appendChild(budgetBar());
    const been = h(`<div class="card" style="margin-top:12px"><b>Have either of us been to ${esc(P.dest || 'this place')} before?</b><div class="seg"><button data-v="no" class="${P.been === 'no' ? 'on' : ''}">Nope, brand new 🆕</button><button data-v="yes" class="${P.been === 'yes' ? 'on' : ''}">Yes, one or both 🔁</button></div>${P.been === 'yes' ? `<label class="small" style="font-weight:600;display:block;margin:12px 0 6px">Why are we going back? Sell it to Jack 😄</label><textarea class="field" data-k="beenWhy" placeholder="e.g. You've never been and you'd love it because…" style="min-height:90px"></textarea>` : ''}</div>`);
    been.querySelectorAll('.seg button').forEach(b => b.onclick = () => { P.been = b.dataset.v; save(); render(); });
    const bw = been.querySelector('[data-k=beenWhy]'); if (bw) { bw.value = P.beenWhy || ''; bw.oninput = () => { P.beenWhy = bw.value; save(); subUpd(); }; }
    body.appendChild(been);
    body.appendChild(h(`<div class="card rules"><b class="serif" style="font-size:19px">📜 The holiday rules</b>${funRules(P, total).map(([e, t]) => `<div class="rule"><span>${e}</span><p>${esc(t)}</p></div>`).join('')}</div>`));
    if (left < 0) { const more = timeUp() ? 0 : scored().length - doneCount(); const o = h(`<div class="card" style="margin-top:12px;border:2px solid var(--red)"><b style="color:var(--red)">You're ${money(-left)} over your pot.</b><p class="small muted" style="margin:6px 0 10px">${more ? `Swap something for a cheaper option, or go and win more: there are ${more} challenges left.` : 'Swap something for a cheaper option to bring it under.'}</p>${more ? '<button class="btn ghost block">Reopen challenges and win more 💪</button>' : ''}</div>`); if (more) o.querySelector('.btn').onclick = () => { S.locked = false; save(); tab = 'home'; cat = null; render(); scrollTo(0, 0); }; body.appendChild(o); }
    const mm = h('<div class="fun" style="margin-top:12px"></div>'); body.appendChild(mm);
    const sb = h(`<button class="btn block blush big" style="margin-top:12px">✈️ Book my boarding pass</button>`); body.appendChild(sb);
    function subUpd() {
      const m2 = miss.filter(([m]) => !(m === 'why we\'re going back' && (P.beenWhy || '').trim()));
      mm.style.display = m2.length ? '' : 'none';
      mm.innerHTML = `Still needed: ${m2.map(([m, s]) => s === 7 ? `<b>${m}</b>` : `<a href="#" data-go="${s}">${m}</a>`).join(', ')}`;
      mm.querySelectorAll('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); go(+a.dataset.go); });
      sb.disabled = m2.length > 0 || left < 0;
    }
    subUpd();
    sb.onclick = () => {
      S.submitted = true; S.editing = false; save(); setTimeout(() => autoBackup('trip booked'), 50);
      const Lk = k => `${P[k + 'Link'] ? `\n   ${P[k + 'Link']}` : ''}${P[k + 'Thumb'] ? ' (screenshot sent)' : ''}`;
      discord(`✈️ **${poss(C.name).toUpperCase()} GETAWAY PLAN IS IN!** (pot ${money(total)}, spent ${money(sp)}, ${money(left)} spare)\n📍 **${P.dest}**${P.country ? `, ${P.country}` : ''}\n📅 ${fmtD(P.from)} → ${fmtD(P.to)} (${nights(P)} nights) · ${P.adults} people${P.whoTxt ? ` · ${P.whoTxt}` : ''}${P.type ? ` · ${(TYPES.find(x => x[0] === P.type) || [])[2] || ''}` : ''}\n✈️ ${P.flightsName}: **${money(+P.flightsPrice)}**${Lk('flights')}\n🏨 ${P.stayName}: **${money(+P.stayPrice)}**${Lk('stay')}\n🎟️ ${P.activityName}: **${money(+P.activityPrice)}**${Lk('activity')}\n${P.been === 'yes' ? `🔁 Been before. Why we're going back: ${P.beenWhy}` : '🆕 Somewhere new'}`);
      confetti(240); buzz([30, 60, 30, 60, 90]); render(); scrollTo(0, 0);
    };
  }
}

const UKPLUG = ['Malta', 'Cyprus', 'Ireland', 'Barbados', 'UAE', 'United Arab Emirates', 'Singapore'];
function packList(P, d) {
  const m = planMonth(P), t = d ? tempOf(d, m) : null, txt = [P.activityName, P.stayName, ...(d?.vibes || []), ...(d?.top || [])].join(' ').toLowerCase(), L = [];
  L.push(['📄', 'Passports (6+ months left on them)'], ['💳', 'GHIC card + bank card that works abroad'], ['📱', 'Phone, charger, power bank'], ['🎫', 'Boarding passes in the app'], ['💊', 'Paracetamol, plasters, any meds']);
  if (d && !UKPLUG.includes(d.country)) L.push(['🔌', d.country === 'Switzerland' ? 'Swiss plug adapter (type J)' : 'European plug adapters (2 pin)']);
  if (t != null && t >= 22) L.push(['🧴', 'Suncream (SPF 30+) and after-sun'], ['🕶️', 'Sunglasses and a hat'], ['🩴', 'Sandals / flip-flops']);
  if (t != null && t <= 8) L.push(['🧥', 'Big warm coat, hat, gloves, scarf'], ['🥾', 'Waterproof boots']);
  else if (t != null && t <= 16) L.push(['🧥', 'A warm jacket for the evenings']);
  if (/beach|pool|water ?park|spa|bath|therm|lagoon|snorkel|swim|siam|aqua|boat|catamaran/.test(txt) || (t != null && t >= 24)) L.push(['👙', 'Swimwear (2 sets!)'], ['🏖️', 'Beach towel / microfibre towel']);
  if (/theme|park|coaster|europa|gardaland|portaventura|disney|energylandia/.test(txt)) L.push(['👟', 'Comfy trainers for the park'], ['🎒', 'Small bag that zips (coaster-safe)']);
  if (/hike|walk|gorge|volcano|mountain|trail/.test(txt)) L.push(['🥾', 'Proper walking shoes']);
  if (/snow|northern lights|husky|lapland|ski/.test(txt)) L.push(['🧤', 'Thermals, thick socks, waterproof gloves']);
  if (/dinner|rooftop|fancy|opera|show/.test(txt)) L.push(['👗', 'One dressy outfit for a nice night out']);
  L.push(['🎂', 'Something to celebrate the birthday 🥂']);
  return L;
}
function boardingPass(w, total) {
  const P = S.plan, d = destOf(P), code = s => (s || '???').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '???';
  w.appendChild(h(`<div class="sect">🎫 Your boarding pass</div>`));
  w.appendChild(h(`<div class="pass"><div class="ph"><b>🌿 Birthday Air</b><span class="small" style="opacity:.85">Flight BDAY-23</span></div>
    <div class="route"><div class="rc"><small>From</small><div class="c">MAN</div><div class="small muted">Manchester</div></div><div class="pl">✈️</div><div class="rc" style="text-align:right"><small>To</small><div class="c">${esc(d?.iata || code(P.dest))}</div><div class="small muted">${esc(P.dest)}</div></div></div>
    <div class="grid"><div><small>Passengers</small><b>${esc(C.name)} + ${P.who === 'mary' ? 'Mary 👯‍♀️' : P.who === 'pets' ? 'the animals 🐾' : esc(C.from)}${P.whoTxt && !/^just us/i.test(P.whoTxt) ? ' + ' + esc(P.whoTxt) : ''}</b></div><div><small>Gate</small><b>B-DAY</b></div><div><small>Departs</small><b>${esc(fmtD(P.from))}</b></div><div><small>Returns</small><b>${esc(fmtD(P.to))}</b></div><div><small>Seat</small><b>TBC (window seat for the birthday girl)</b></div><div><small>Nights</small><b>${nights(P)}</b></div><div><small>Staying at</small><b>${esc(P.stayName)}</b></div><div><small>The big activity</small><b>${esc(P.activityName)}</b></div><div><small>Luggage</small><b>${esc(poss(C.from))} problem</b></div><div><small>Status</small><b style="color:var(--sage-3)">Sent to ${esc(C.from)} ✓</b></div></div>
    <div class="tear"></div><div class="stamp">${funRules(P, total).slice(2, 5).map(([e]) => e).join(' ')} Rules accepted</div><div class="bars"></div></div>`));
  if (P.from) { const days = Math.ceil((new Date(P.from + 'T07:00') - Date.now()) / 864e5); if (days > 0) w.appendChild(h(`<div class="tripcd"><span>✈️</span><div><b>${days}</b><small>${days === 1 ? 'day' : 'days'} to ${esc(P.dest)}!</small></div></div>`)); }
  { P.pack ||= {}; const L = packList(P, d), box = h(`<div class="card packcard"><div class="row" style="justify-content:space-between;align-items:center"><b>🧳 Packing list</b><span class="small muted" data-pc></span></div><div class="packl">${L.map(([e, x]) => `<label class="packi"><input type="checkbox" ${P.pack[x] ? 'checked' : ''} data-x="${esc(x)}"><span>${e}</span><span>${esc(x)}</span></label>`).join('')}</div><p class="small muted" style="margin:8px 0 0">Made for ${esc(P.dest)}${planMonth(P) != null ? ' in ' + MONTHN[planMonth(P)] : ''} and what you picked.</p></div>`); const pc = () => { box.querySelector('[data-pc]').textContent = `${L.filter(([, x]) => P.pack[x]).length}/${L.length} packed`; }; box.querySelectorAll('[data-x]').forEach(i => i.onchange = () => { P.pack[i.dataset.x] = i.checked; save(); buzz(6); pc(); }); pc(); w.appendChild(box); }
  w.appendChild(h(`<p class="small muted center" style="margin-top:14px">Screenshot it, frame it, wave it at ${esc(C.from)}. 💚</p>`));
  const e = h(`<button class="btn ghost block" style="margin-top:6px">Change my plan</button>`); w.appendChild(e);
  e.onclick = () => { S.editing = true; S.plan.step = 6; save(); render(); };
}

// ===== 🗺️ Dream Trip Quiz: Becki's big data-farm. Saves every answer to S.tq (her cloud save), so she can stop and come back.
// Stages run activities -> stay -> holiday type -> places -> getting there (last) -> dream big. Then an "analysing" screen scores every destination.
const TQ = () => (G && G.tripQuiz) || null;
const MATCH_MIN = 20;   // answers needed before her matches unlock
const QUIZ_GATE = 75;   // real answers (not N/A) before she picks who + where
const tqNum = v => typeof v === 'number' ? v : { love: 9, want: 9, loved: 7, meh: 5, been: 4, no: 1 }[v];
const TIERS = [[20, '🔍', 'Your top matches'], [75, '✈️', 'Trip planning'], [150, '🌏', 'One day… (dream big)'], [300, '🏆', 'Trip expert badge']];
const tqReal = () => tqAll().filter(q => tqDone(q) && tqA()[q.id] !== 'na').length;
const quizGateOk = () => !TQ() || tqReal() >= QUIZ_GATE;
const tqA = () => (S.tq ||= {});
const tqAll = () => (TQ() ? TQ().stages.flatMap(s => s.qs) : []);
const tqDone = q => { const v = tqA()[q.id]; return v != null && v !== '' && !(Array.isArray(v) && !v.length); };
const tqCount = s => { const qs = s ? s.qs : tqAll(); return [qs.filter(tqDone).length, qs.length]; };
function tripQuizCard(w) {
  if (!TQ()) return;
  const [n, N] = tqCount(), pct = N ? Math.round(n / N * 100) : 0;
  const c = h(`<div class="card tqcard"><div class="row" style="gap:12px;align-items:center"><span style="font-size:34px">🗺️</span><div style="flex:1;min-width:0"><b class="serif" style="font-size:19px">Your Dream Trip Quiz</b><div class="small muted">${tqReal() >= QUIZ_GATE ? `${n} answered · planning unlocked ✓` : `Answer ${QUIZ_GATE} to unlock trip planning · ${tqReal()} done`}</div></div></div><div class="potbar" style="margin:10px 0"><i style="width:${pct}%"></i></div><div class="row" style="gap:8px"><button class="btn" style="flex:1" data-a="go">${n ? 'Carry on ✨' : 'Start the quiz ✨'}</button>${n >= MATCH_MIN ? '<button class="btn ghost" style="flex:1" data-a="res">🔍 My matches</button>' : ''}</div></div>`);
  c.querySelector('[data-a=go]').onclick = () => openTripQuiz();
  const r = c.querySelector('[data-a=res]'); if (r) r.onclick = () => openTripQuiz('results');
  w.appendChild(c);
}
function openTripQuiz(start) {
  const sh = h(`<div class="sheet"><div class="wrap"><div class="sheethead"><button class="back" aria-label="Back">←</button><span class="pill">🗺️ Dream Trip Quiz</span></div><div class="tq"></div></div></div>`);
  document.body.appendChild(sh); document.body.style.overflow = 'hidden';
  const box = sh.querySelector('.tq'); let view = 'stages', st = null, idx = 0, catSel = null;
  const close = () => { sh.remove(); document.body.style.overflow = ''; render(); };
  sh.querySelector('.back').onclick = () => { if (view === 'q' || view === 'results') { view = 'stages'; draw(); } else if (catSel) { catSel = null; draw(); } else close(); };
  const stages = TQ().stages;
  const drawStages = () => {
    const [n, N] = tqCount();
    box.innerHTML = `<div class="taskhero"><h2>Find your perfect trip</h2><p>Forget the money for these: just tell me what you'd LOVE. Any category, any order, it all saves. Skip anything that doesn't apply (N/A, it won't come back).</p></div>${tqReal() < QUIZ_GATE ? `<div class="card quizgate" style="margin-bottom:12px"><b>${tqReal()} of ${QUIZ_GATE} to unlock planning</b><div class="potbar" style="margin:8px 0 10px"><i style="width:${Math.min(100, tqReal() / QUIZ_GATE * 100)}%"></i></div><button class="btn block" data-a="quick">⚡ Quick mix: the best questions first</button></div>` : `<div class="small muted center" style="margin:-6px 0 12px">${n} answered · planning unlocked ✓ · keep going, it all helps</div>`}<div class="tqstages"></div>${n >= MATCH_MIN ? '<button class="btn block" data-a="res" style="margin-top:14px">🔍 Find my matches</button>' : ''}`;
    const list = box.querySelector('.tqstages');
    const real = tqReal(), CATS = TQ().cats || [];
    const tiers = h(`<div class="tiers">${TIERS.map(([n, e, l]) => `<div class="tier ${real >= n ? 'on' : ''}"><span>${real >= n ? e : '🔒'}</span><b>${l}</b><small>${real >= n ? 'Unlocked ✓' : `${n - real} to go`}</small></div>`).join('')}</div>`);
    list.before(tiers);
    if (CATS.length && !catSel) {
      const grid = h('<div class="secs2"></div>');
      CATS.forEach(([k, e, name, desc], i) => { const ss = stages.filter(x => x.cat === k), qs = ss.flatMap(x => x.qs), dn = qs.filter(tqDone).length, lock = k === 'big' && real < 150; const b = h(`<button class="sec2 h${i % 6} ${dn === qs.length ? 'done' : ''} ${lock ? 'locked' : ''}"><span class="sem2">${lock ? '🔒' : e}</span><b>${esc(name)}</b><span class="sdesc">${esc(lock ? `Unlocks at 150 answers (${150 - real} to go)` : desc)}</span><span class="sfoot"><span class="ring" style="--p:${qs.length ? dn / qs.length * 100 : 0}"><i>${dn === qs.length ? '✓' : dn}</i></span><span class="sgot muted">${qs.length} Qs · ${ss.length} ${ss.length === 1 ? 'part' : 'parts'}</span></span></button>`); b.onclick = () => { if (lock) { buzz([30, 30]); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return; } catSel = k; buzz(6); draw(); }; grid.appendChild(b); });
      list.appendChild(grid);
    }
    if (catSel) { const C0 = CATS.find(c => c[0] === catSel); list.appendChild(h(`<div class="tqgrp" style="font-size:15px;text-transform:none;letter-spacing:0">${C0[1]} ${esc(C0[2])}</div>`)); }
    let lastG = null;
    stages.forEach((s, k) => { if (CATS.length && s.cat !== catSel) return; if (!CATS.length && s.grp && s.grp !== lastG) { lastG = s.grp; list.appendChild(h(`<div class="tqgrp">${s.grp === 'This trip' ? '✈️ This trip' : '🌏 ' + esc(s.grp)}</div>`)); } const [a, b] = tqCount(s); const btn = h(`<button class="tqstage ${a === b ? 'done' : ''}"><span class="em">${s.e}</span><span class="tt"><b>${esc(s.title)}</b><span class="small muted">${a === b ? 'All done ✓' : `${a} of ${b}`}</span></span><span class="st">${a === b ? '✓' : '›'}</span></button>`);
      btn.onclick = () => { st = s; idx = Math.max(0, s.qs.findIndex(q => !tqDone(q))); view = 'q'; draw(); }; list.appendChild(btn); });
    const r = box.querySelector('[data-a=res]'); if (r) r.onclick = () => { view = 'results'; draw(); };
    const qk = box.querySelector('[data-a=quick]'); if (qk) qk.onclick = () => { const order = ['c', 'e1', 'e1b', 'zz', 'wp', 'pc', 'tp', 'p2', 'p1', 'sp', 'dr', 'xp', 'p3', 'e2', 'p4', 's3a', 's1a', 'a1', 'b', 'f']; const pools = order.map(id => (stages.find(x => x.id === id) || { qs: [] }).qs.filter(x => !tqDone(x))); const mix = []; for (let i = 0; mix.length < 90 && pools.some(p => p.length); i = (i + 1) % pools.length) { const p = pools[i]; for (let j = 0; j < 2 && p.length; j++) mix.push(p.shift()); } st = { id: 'quick', e: '⚡', title: 'Quick mix', qs: mix }; idx = 0; view = 'q'; draw(); };
  };
  const answer = (q, v) => {
    tqA()[q.id] = v; save(); buzz(8);
    const next = st.qs.findIndex((x, k) => k > idx && !tqDone(x));
    if (next >= 0) idx = next; else if (st.qs.every(tqDone)) { stageDone(st); view = 'stages'; } else idx = Math.min(st.qs.length - 1, idx + 1);
    draw();
  };
  const stageDone = s => {
    const nm = q => q.dest || q.big || q.t;
    const loves = [...s.qs.filter(q => q.k === 'rate' && +tqA()[q.id] >= 7).sort((x, y) => tqA()[y.id] - tqA()[x.id]).map(q => `${nm(q)} ${tqA()[q.id]}/10`), ...s.qs.filter(q => ['love', 'want'].includes(tqA()[q.id])).map(q => q.t)].slice(0, 20);
    const texts = s.qs.filter(q => q.k === 'text' && tqA()[q.id] && tqA()[q.id] !== 'na').map(q => `> ${q.t}\n> **${String(tqA()[q.id]).slice(0, 300)}**`);
    discord(`${s.g30 ? '🔒 **30TH DATA (Jack only)** · ' : ''}🗺️ **${C.name}** finished Trip Quiz stage **${s.title}**${loves.length ? `\n💚 Loves: ${loves.join(' · ')}` : ''}${texts.length ? '\n' + texts.join('\n') : ''}`);
    const m = h(`<div class="modal"><div class="card center"><div style="font-size:44px">${s.e}</div><h2 style="margin:6px 0">${esc(s.title)}: done!</h2><p class="muted" style="margin:0 0 10px">Saved. Pick another stage whenever you're ready.</p><button class="btn block">Nice 🙌</button></div></div>`);
    document.body.appendChild(m); confetti(70); m.querySelector('.btn').onclick = () => m.remove();
  };
  const drawQ = () => {
    const q = st.qs[idx], v = tqA()[q.id], [a, b] = tqCount(st);
    let body = '';
    if (q.k === 'swipe') body = `<div class="tqbtns">${[['love', '😍', 'Love it'], ['meh', '🤷', 'Maybe'], ['no', '🙅', 'Not for me']].map(([k, e, l]) => `<button class="tqb ${v === k ? 'on' : ''}" data-v="${k}"><span>${e}</span><small>${l}</small></button>`).join('')}</div>`;
    else if (q.k === 'country') body = `<div class="tqbtns four">${[['want', '🤩', 'Want to go'], ['loved', '✅', 'Been, loved it'], ['been', '👍', 'Been, once is enough'], ['no', '🙅', 'Not for me']].map(([k, e, l]) => `<button class="tqb ${v === k ? 'on' : ''}" data-v="${k}"><span>${e}</span><small>${l}</small></button>`).join('')}</div>`;
    else if (q.k === 'rate') { const band = n => n <= 3 ? ['b0', 'Not really'] : n <= 6 ? ['b1', 'Would go, not dying to'] : n <= 8 ? ['b2', 'Really want to go!'] : ['b3', 'Take me NOW 😍']; body = `<div class="rate">${[...Array(11).keys()].map(n => `<button class="rb ${band(n)[0]} ${+v === n && v !== 'na' && v != null ? 'on' : ''}" data-r="${n}">${n}</button>`).join('')}</div><div class="rateband" data-band>${v != null && v !== 'na' ? `${+v}/10 · ${band(+v)[1]}` : '0–3 not really · 4–6 would go · 7–8 really want · 9–10 take me NOW'}</div>`; }
    else if (q.k === 'pick') body = `<div class="tqopts">${q.o.map(o => `<button class="opt ${v === o ? 'on' : ''}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    else if (q.k === 'multi') body = `<div class="chips">${q.o.map(o => `<button class="chip ${(v || []).includes(o) ? 'on' : ''}" data-m="${esc(o)}">${esc(o)}</button>`).join('')}</div><button class="btn block" data-a="mnext" style="margin-top:14px">Next →</button>`;
    else body = `<textarea class="field" rows="4" placeholder="Type here…">${esc(v && v !== 'na' ? v : '')}</textarea><button class="btn block" data-a="tnext" style="margin-top:10px">Save →</button>`;
    box.innerHTML = `<div class="rbtop"><span>${st.e} ${esc(st.title)}</span><b>${a} / ${b}</b></div><div class="prog"><i style="width:${a / b * 100}%"></i></div>
      <div class="card tqq ${q.k === 'swipe' ? 'swipecard' : ''}">${q.flag ? `<div style="font-size:30px">${q.flag}</div>` : q.k === 'swipe' ? `<div class="swem">${st.e}</div>` : ''}<h3>${esc(q.t)}</h3>${q.s ? `<p class="muted">${esc(q.s)}</p>` : ''}${q.info ? `<div class="small muted">${q.info.map(esc).join(' · ')}</div>` : ''}${q.k === 'multi' && q.max && q.max < 12 ? `<div class="small muted">Pick up to ${q.max}</div>` : ''}</div>
      ${body}<div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost sm" style="flex:1" data-a="prev" ${idx ? '' : 'disabled'}>← Back</button><button class="btn ghost sm" style="flex:1" data-a="skip">Skip (N/A)</button><button class="btn ghost sm" style="flex:1" data-a="out">Save & exit</button></div>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => answer(q, b.dataset.v));
    box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (box._rt) return; const n = +b.dataset.r; box.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x === b)); const bd = box.querySelector('[data-band]'); bd.textContent = `${n}/10 · ${n <= 3 ? 'Not really' : n <= 6 ? 'Would go, not dying to' : n <= 8 ? 'Really want to go!' : 'Take me NOW 😍'}`; buzz(n >= 9 ? [10, 30, 10] : 8); box._rt = setTimeout(() => { box._rt = null; answer(q, n); }, 380); });
    if (v === 'na') box.querySelector('.tqq').insertAdjacentHTML('beforeend', '<div class="small muted" style="margin-top:6px">⏭️ You skipped this (N/A). Tap an answer to change it.</div>');
    const sel = new Set(Array.isArray(v) ? v : []);
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const o = b.dataset.m; if (sel.has(o)) sel.delete(o); else { if (q.max && sel.size >= q.max) return buzz([30, 30]); sel.add(o); } b.classList.toggle('on', sel.has(o)); buzz(5); });
    const mn = box.querySelector('[data-a=mnext]'); if (mn) mn.onclick = () => answer(q, sel.size ? [...sel] : 'na');
    const tn = box.querySelector('[data-a=tnext]'); if (tn) tn.onclick = () => { const t = box.querySelector('textarea').value.trim(); if (t) answer(q, t); else answer(q, 'na'); };
    box.querySelector('[data-a=prev]').onclick = () => { idx = Math.max(0, idx - 1); draw(); };
    box.querySelector('[data-a=skip]').onclick = () => { if (tqDone(q) && v !== 'na') { idx = Math.min(st.qs.length - 1, idx + 1); return draw(); } answer(q, 'na'); };   // skip = N/A: never comes back
    box.querySelector('[data-a=out]').onclick = () => { view = 'stages'; draw(); };
  };
  const drawResults = () => {
    box.innerHTML = `<div class="tqload"><div class="tqspin">🗺️</div><h2>Analysing your answers…</h2><p class="muted" data-l></p></div>`;
    const lines = [`Reading your ${tqCount()[0]} answers…`, 'Matching 120 destinations…', 'Checking the weather by month…', 'Adding Jack\'s two pence… 🧔', 'Picking your top matches…'];
    let k = 0; const el = box.querySelector('[data-l]'); el.textContent = lines[0];
    const t = setInterval(() => { k++; if (k < lines.length) el.textContent = lines[k]; else { clearInterval(t); showResults(); } }, 900);
  };
  let P0;
  const showResults = () => {
    const res = tqScore().slice(0, 6);
    S.tqResults = { at: Date.now(), top: res.map(r => ({ city: r.d.city, pct: r.pct })) }; save();
    discord(`🔍 **${C.name}** ran her Trip Quiz matches:\n${res.map((r, i) => `${i + 1}. ${r.d.flag} ${r.d.city} (${r.pct}%)`).join('\n')}`);
    box.innerHTML = `<div class="taskhero"><h2>Your top matches 💚</h2><p>Based on everything you've told me so far. Answer more and these get sharper.</p></div><div class="tqres"></div><button class="btn ghost block" data-a="more" style="margin-top:12px">Answer more questions</button>`;
    const list = box.querySelector('.tqres');
    P0 = S.plan; P0.short ||= [];
    res.forEach((r, i) => { const on = P0.short.includes(r.d.city), c = h(`<div class="card tqhit rg-${regionKey(r.d)}"><div class="row" style="gap:12px;align-items:center"><span class="mflag">${r.d.flag || '🌍'}</span><div style="flex:1;min-width:0"><span class="mrank">#${i + 1}</span><b class="mcity">${esc(r.d.city)}</b><div class="small muted">${esc(r.d.country)} · ✈️ ${esc(flyTxt(r.d))}</div></div><span class="mring" style="--p:${r.pct}"><b>${r.pct}%</b></span></div>${r.why.length || r.d.visited ? `<div class="mwhy">${r.d.visited ? '<span class="been">👀 You\'ve been</span>' : ''}${r.why.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<p class="small" style="margin:10px 0 0;line-height:1.5">${esc(r.d.blurb || '')}</p>${r.jack ? `<div class="fun" style="margin-top:8px">🧔 Jack's take: ${esc(r.jack)}</div>` : ''}<div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost sm" style="flex:1" data-h>${on ? '♥ Shortlisted' : '♡ Shortlist'}</button><button class="btn sm" style="flex:1" data-see>See it</button></div></div>`);
      c.querySelector('[data-h]').onclick = e => { const k = P0.short.indexOf(r.d.city); if (k >= 0) P0.short.splice(k, 1); else { if (P0.short.length >= 3) { buzz([30, 30]); e.currentTarget.textContent = 'Max 3!'; return; } P0.short.push(r.d.city); } save(); buzz(8); e.currentTarget.textContent = P0.short.includes(r.d.city) ? '♥ Shortlisted' : '♡ Shortlist'; };
      c.querySelector('[data-see]').onclick = () => placePage(r.d, d => { P0.dest = d.city; P0.country = d.country; save(); confetti(60); });
      list.appendChild(c); });
    box.querySelector('[data-a=more]').onclick = () => { view = 'stages'; draw(); };
  };
  const draw = () => { if (view === 'stages') drawStages(); else if (view === 'q') drawQ(); else drawResults(); sh.scrollTo && sh.scrollTo(0, 0); };
  if (start === 'results') view = 'results';
  draw();
}
// Scoring: every answer nudges tag weights; each destination scores on its vibes, parks, months, flight time, and her direct swipes.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function tqMonths(best) {
  const out = new Set(); String(best || '').toLowerCase().split(',').forEach(p => { const m = p.match(/([a-z]{3})[a-z]*\s*[–-]\s*([a-z]{3})/); if (m) { let a = MONTHS.indexOf(m[1]), b = MONTHS.indexOf(m[2]); if (a >= 0 && b >= 0) { let k = a; do { out.add(k); k = (k + 1) % 12; } while (k !== (b + 1) % 12); } } else { const s = p.match(/([a-z]{3})/); if (s && MONTHS.indexOf(s[1]) >= 0) out.add(MONTHS.indexOf(s[1])); } });
  return out;
}
function tqScore() {
  const A = tqA(), all = tqAll(), W = {}, add = (t, n) => { W[t] = (W[t] || 0) + n; };
  const val = { love: 2, meh: .4, no: -1.5 };
  all.forEach(q => { const v = A[q.id]; if (q.k === 'swipe' && v in val && !q.dest) q.tags.forEach(t => add(t, val[v])); });
  const topMap = { 'Theme parks': 'themepark', 'Zoos & animals': 'zoo', 'Spa & baths': 'spa', 'Beach & pool': 'beach', 'Food & drink': 'food', 'History & sightseeing': 'culture', 'Nature & views': 'nature', 'Nightlife': 'nightlife', 'Adventure': 'adventure', 'Shopping': 'shopping' };
  all.forEach(q => { if (q.k === 'multi' && Array.isArray(A[q.id])) A[q.id].forEach(o => topMap[o] && add(topMap[o], 3)); });
  const pick = t => { const q = all.find(x => x.t === t); return q ? A[q.id] : null; };
  if (pick('City break or Beach holiday?') === 'City break') add('city', 3); if (pick('City break or Beach holiday?') === 'Beach holiday') add('beach', 3);
  if (pick('Theme park on the trip or No theme parks this time?') === 'Theme park on the trip') add('themepark', 3);
  if (pick('Theme park on the trip or No theme parks this time?') === 'No theme parks this time') add('themepark', -3);
  if (pick('Warm and sunny or Cold and cosy?') === 'Cold and cosy') add('snow', 3);
  add('culture', (W.history || 0) * .8); add('romantic', 0);
  const wantNew = pick('Somewhere new or Somewhere we loved?') === 'Somewhere new';
  const monthsQ = all.find(q => q.k === 'multi' && /months/.test(q.t)), months = (A[monthsQ?.id] || []).map(m => MONTHS.indexOf(m.toLowerCase()));
  const maxFlight = { 'Up to 2 hours': 2.2, 'Up to 3 hours': 3.2, 'Up to 4 hours': 4.3, 'Up to 5–6 hours': 6.3 }[pick('Longest flight you\'d happily do for this trip?')] || 99;
  const country = {}; all.forEach(q => { if (q.k === 'country' && A[q.id]) country[q.country] = A[q.id]; });
  const dswipe = {}, drate = {}; all.forEach(q => { if (q.dest && A[q.id] != null && A[q.id] !== 'na') { if (q.k === 'rate') drate[q.dest] = +A[q.id]; else dswipe[q.dest] = A[q.id]; } });
  all.forEach(q => { if (q.k === 'rate' && (q.dest || q.exp) && A[q.id] != null && A[q.id] !== 'na') q.tags.forEach(t => add(t, (A[q.id] - 5) * .25)); });
  const dexp = {}; all.forEach(q => { if (q.exp && A[q.id] != null && A[q.id] !== 'na' && tqNum(A[q.id]) != null) q.exp.forEach(c => { (dexp[c] ||= []).push([tqNum(A[q.id]), q.t, q.k === 'swipe' ? .35 : 1]); }); });
  const jack = (TQ().jack || {});
  const kw = { zoo: /zoo|aquarium|safari|loro|bioparc|wildlife/i, spa: /spa|bath|therm|hammam|lagoon/i, waterpark: /water ?park|aqua|siam/i };
  const scored = (window.DEST || []).filter(d => d.region === 'europe').map(d => {
    let s = 0; const why = [];
    (d.vibes || []).forEach(v => { const k = v === 'theme-parks' ? 'themepark' : v; s += W[k] || 0; if ((W[k] || 0) >= 2) why.push(k.replace('themepark', 'theme parks')); });
    if ((d.themeParks || []).length) s += (W.themepark || 0) * .6;
    const top = (d.top || []).join(' ') + ' ' + (d.themeParks || []).map(p => p.name + ' ' + (p.note || '')).join(' ');
    for (const k in kw) if (kw[k].test(top) && (W[k] || 0) > 0) { s += W[k] * .8; why.push(k === 'waterpark' ? 'water park' : k); }
    if (months.length) { const bm = tqMonths(d.best); if ([...bm].some(m => months.includes(m))) { s += 2; why.push('good in your months'); } else s -= 2; }
    const fh = (String(d.fromMAN || '').match(/~?(\d+)h(\d+)?/) || []); const hrs = fh[1] ? +fh[1] + (+fh[2] || 0) / 60 : 3; if (hrs > maxFlight) s -= 25;
    const c = country[d.country]; if (c === 'want') { s += 4; why.push(`you want to go to ${d.country}`); } else if (c === 'loved') s += wantNew ? -1 : 2; else if (c === 'been') s -= wantNew ? 3 : 1; else if (c === 'no') s -= 8;
    (dexp[d.city] || []).forEach(([r, t, wgt]) => { s += (r - 5) * .9 * wgt; if (r >= 8 && wgt === 1) why.push(`you scored "${t.length > 38 ? t.slice(0, 36) + '…' : t}" ${r}/10`); });
    const lv = (dexp[d.city] || []).filter(x => x[2] < 1 && x[0] >= 9).length; if (lv >= 2) why.push(`you loved ${lv} things here`);
    const zq = { top: 3, good: 1.5, ok: .5 }[(d.zoo || {}).q] || 0; if (zq) { s += zq * (W.zoo > 0 ? 1.5 : 1); if (zq >= 3) why.push('one of the best zoos'); }
    const rt = drate[d.city]; if (rt != null) { s += (rt - 5) * 1.6; if (rt >= 7) why.unshift(`you rated it ${rt}/10`); }
    const sw = dswipe[d.city]; if (sw === 'love') { s += 7; why.unshift('you loved it'); } else if (sw === 'meh') s += 1; else if (sw === 'no') s -= 10;
    if (d.visited) s += wantNew ? -6 : 1;
    if (jack[d.city]) s += 1.5;
    return { d, s, why: [...new Set(why)].slice(0, 4), jack: jack[d.city] || '' };
  }).sort((a, b) => b.s - a.s);
  const best = Math.max(1, scored[0]?.s || 1);
  scored.forEach(r => r.pct = Math.max(30, Math.min(99, Math.round(60 + 39 * r.s / best))));
  return scored;
}

// ===== Cash-out: how she earned it, her quiz picks, and the shortlist she sends to Jack
function earnBreakdown(w, total) {
  const rows = SECT.map(([k, em, name]) => { const ts = scored().filter(t => t.cat === k && S.done[t.id]); return [em, name, ts.reduce((a, t) => a + won(t), 0), ts.reduce((a, t) => a + Math.max(0, (t.amount || 0) - won(t)), 0)]; }).filter(r => r[2] > 0);
  const lost = rows.reduce((a, r) => a + r[3], 0), cas = (S.casino && S.casino.net) || 0, bon = Math.min(BONUS_CAP, S.bonus || 0), coupons = (S.prizes || []).filter(p => !p.owed).length;
  const c = h(`<details class="card earnbd"><summary><b>💰 How you earned ${money(total)}</b><span class="small muted">Tap to see</span></summary><div class="ebrows">${rows.map(([em, name, got]) => `<div class="ebrow"><span>${em} ${esc(name)}</span><b>+${money(got)}</b></div>`).join('')}${bon ? `<div class="ebrow"><span>🎡 Wheel bonuses</span><b>${bon >= 0 ? '+' : '−'}${money(Math.abs(bon))}</b></div>` : ''}${cas ? `<div class="ebrow"><span>🎰 Casino</span><b class="${cas < 0 ? 'neg' : ''}">${cas >= 0 ? '+' : '−'}${money(Math.abs(cas))}</b></div>` : ''}</div><p class="small muted" style="margin:10px 0 0">${lost > 0 ? `Wrong answers and hints cost you ${money(lost)} 😅` : 'Not a single penny lost to wrong answers. Unreal.'}${coupons ? ` · Plus ${coupons} coupon${coupons === 1 ? '' : 's'} to cash in!` : ''}</p><p class="small muted" style="margin:6px 0 0">Rough guide: about ${money(total * .35)} flights, ${money(total * .45)} stay, ${money(total * .2)} activity. Totally up to you!</p></details>`);
  w.appendChild(c);
}
function tripPicks(body, pick) {
  const P = S.plan; P.short ||= [];
  const J = P.jack || null;
  if (J && (J.wild || J.veto || J.note)) body.appendChild(h(`<div class="card jackreply"><b>🧔 Jack's had his say!</b>${J.veto ? `<div style="margin-top:6px">❌ Not ${esc(J.veto)}${J.vetoWhy ? `: <span class="muted">${esc(J.vetoWhy)}</span>` : ''}</div>` : ''}${J.wild ? `<div style="margin-top:6px">🃏 Wildcard: <b>${esc(J.wild)}</b>${J.wildWhy ? ` <span class="muted">(${esc(J.wildWhy)})</span>` : ''}</div>` : ''}${J.note ? `<div class="fun" style="margin-top:8px">${esc(J.note)}</div>` : ''}</div>`));
  if (J && J.wild) { const wd = DEST.find(d => squash(d.city) === squash(J.wild)); const wb = body.querySelector('.jackreply'); if (wd && wb) { const b = h(`<button class="btn ghost sm" style="margin-top:8px">See ${esc(wd.city)} ${wd.flag || ''}</button>`); b.onclick = () => placePage(wd, pick); wb.appendChild(b); } }
  const quizOk = TQ() && tqCount()[0] >= MATCH_MIN;
  const res = quizOk ? tqScore().filter(r => !(J && J.veto === r.d.city)).slice(0, 8) : [];
  const wrap = h(`<div class="card picks"><div class="row" style="justify-content:space-between;align-items:center"><b>${quizOk ? '💚 Picked for you' : '💚 Your shortlist'}</b>${quizOk ? '<span class="small muted">from your quiz</span>' : ''}</div><p class="small muted" style="margin:4px 0 10px">${quizOk ? 'Tap ♡ to shortlist up to 3, then send them to Jack.' : 'Open any place below and tap ♡ Shortlist (up to 3), then send them to Jack.'}</p>${!quizOk && TQ() ? `<div class="small" style="margin-bottom:8px">🗺️ Answer ${Math.max(0, MATCH_MIN - tqCount()[0])} more <a href="#" data-q>Dream Trip Quiz</a> questions and I'll pick places just for you.</div>` : ''}<div class="pickrow"></div><div data-short></div></div>`);
  const qa = wrap.querySelector('[data-q]'); if (qa) qa.onclick = e => { e.preventDefault(); openTripQuiz(); };
  const row = wrap.querySelector('.pickrow');
  const drawShort = () => {
    const box = wrap.querySelector('[data-short]');
    box.innerHTML = P.short.length ? `<div class="small" style="margin-top:${res.length ? 10 : 0}px;font-weight:700">Your shortlist: ${P.short.map(esc).join(' · ')}</div>${P.sentTop3 ? `<div class="small muted" style="margin-top:4px">Sent to Jack ✓ ${J && (J.wild || J.veto) ? '(he replied above!)' : '(waiting for his say…)'}</div>` : ''}<button class="btn block" data-send style="margin-top:8px">${P.sentTop3 ? 'Send my updated top 3 to Jack 🧔' : 'Send my top 3 to Jack 🧔'}</button>` : '';
    if (P.short.length >= 2) { const cb = h(`<button class="btn ghost block" style="margin-top:8px">⚖️ Compare my shortlist side by side</button>`); cb.onclick = () => compareShort(P.short); box.appendChild(cb); }
    const sb = box.querySelector('[data-send]');
    if (sb) sb.onclick = () => { P.sentTop3 = Date.now(); save(); discord(`🗺️ **${C.name}**'s top ${P.short.length} for the trip:\n${P.short.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n_Open your Jack page to veto one and add a wildcard 🃏_`); buzz([20, 40, 20]); confetti(60); drawShort(); };
  };
  res.forEach(r => {
    const on = P.short.includes(r.d.city);
    const c = h(`<div class="pickcard ${on ? 'on' : ''}"><button class="heart" aria-label="Shortlist ${esc(r.d.city)}">${on ? '♥' : '♡'}</button><div class="pf">${r.d.flag || '🌍'}</div><b>${esc(r.d.city)}</b><span class="tqpct" style="font-size:15px">${r.pct}%</span>${r.jack ? '<span class="jk">🧔 Jack 👍</span>' : ''}<button class="small linkish" data-look>See it</button></div>`);
    c.querySelector('.heart').onclick = () => { const i = P.short.indexOf(r.d.city); if (i >= 0) P.short.splice(i, 1); else { if (P.short.length >= 3) { buzz([30, 30]); return; } P.short.push(r.d.city); } save(); buzz(8); const now = P.short.includes(r.d.city); c.classList.toggle('on', now); c.querySelector('.heart').textContent = now ? '♥' : '♡'; drawShort(); };
    c.querySelector('[data-look]').onclick = () => placePage(r.d, pick);
    row.appendChild(c);
  });
  drawShort();
  body.appendChild(wrap);
}
// Side-by-side: helps her decide between her shortlisted places
function compareShort(cities) {
  const ds = cities.map(c => DEST.find(d => d.city === c) || { city: c, country: '' }), sc = TQ() && tqCount()[0] >= MATCH_MIN ? tqScore() : [];
  const pct = c => { const r = sc.find(x => x.d.city === c); return r ? r.pct + '%' : '–'; };
  const fl = d => (String(d.fromMAN || '').match(/~?\d+h(\d+)?/) || ['–'])[0].replace('~', '');
  const rows = [['💚 Quiz match', d => pct(d.city)], ['✈️ Flight', d => `${fl(d)}${d.fromMAN ? (isDirect(d) ? ' direct' : ' + stop') : ''}`], ['💷 Cost', d => d.budget || '–'], ['🗓️ Best time', d => d.best || '–'], ['☀️ Summer', d => (d.weather || {}).summer || '–'], ['❄️ Winter', d => (d.weather || {}).winter || '–'], ['🎢 Theme parks', d => d.themeParks?.length ? d.themeParks.map(p => p.name).slice(0, 2).join(', ') : 'None'], ['⭐ Top thing', d => (d.top || [])[0] || '–'], ['🍔 Burger', d => d.burger ? d.burger.split(/\s[–—-]\s|[(,]/)[0].trim() : '–'], ['🔁 Been?', d => d.visited ? 'Yes, together' : 'New for us']];
  const m = h(`<div class="modal"><div class="card cmpcard"><h2 style="margin:0 0 10px">⚖️ Your shortlist</h2><div class="cmpwrap"><table class="cmp"><tr><th></th>${ds.map(d => `<th>${d.flag || '🌍'}<br>${esc(d.city)}</th>`).join('')}</tr>${rows.map(([l, f]) => `<tr><td>${l}</td>${ds.map(d => `<td>${esc(String(f(d)))}</td>`).join('')}</tr>`).join('')}</table></div><p class="small" style="margin:12px 0 6px;font-weight:700">Gut feeling: which one wins?</p><div class="chips">${ds.map(d => `<button class="chip ${S.plan.gut === d.city ? 'on' : ''}" data-c="${esc(d.city)}">${d.flag || ''} ${esc(d.city)}</button>`).join('')}</div><button class="btn block" style="margin-top:12px" data-x>Done</button></div></div>`);
  document.body.appendChild(m);
  m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.plan.gut = b.dataset.c; save(); buzz(10); m.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); discord(`⚖️ **${C.name}** compared ${cities.join(' vs ')}. Gut feeling: **${b.dataset.c}**`); });
  m.querySelector('[data-x]').onclick = () => m.remove();
}
// Jack's side: see her shortlist, veto one, add a wildcard, send a note
function jackTripBox(g) {
  const P = S.plan || {}; const J = P.jack ||= {};
  const box = h(`<div><div class="sect">🗺️ Her trip shortlist</div><div class="card" style="line-height:1.5">${(P.short || []).length ? `<div>Her top ${P.short.length}: <b>${P.short.map(esc).join(' · ')}</b>${P.sentTop3 ? ` <span class="small muted">(sent ${new Date(P.sentTop3).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })})</span>` : ' <span class="small muted">(not sent to you yet)</span>'}</div>
    <label class="small" style="font-weight:700;display:block;margin-top:10px">❌ Veto one (optional)</label><select class="field" data-veto><option value="">No veto</option>${P.short.map(c => `<option ${J.veto === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><input class="field" data-vw placeholder="Why? (optional)" value="${esc(J.vetoWhy || '')}" style="margin-top:6px">
    <label class="small" style="font-weight:700;display:block;margin-top:10px">🃏 Your wildcard</label><input class="field" data-wild list="jkdest" placeholder="Type a place" value="${esc(J.wild || '')}"><datalist id="jkdest">${DEST.map(d => `<option value="${esc(d.city)}">`).join('')}</datalist><input class="field" data-ww placeholder="Why? (optional)" value="${esc(J.wildWhy || '')}" style="margin-top:6px">
    <label class="small" style="font-weight:700;display:block;margin-top:10px">💬 A note to her</label><textarea class="field" data-note rows="2" placeholder="Optional">${esc(J.note || '')}</textarea>
    <button class="btn block" data-go style="margin-top:10px">Send my say to Becki</button>` : '<div class="small muted">She hasn\'t shortlisted anywhere yet. When she does (from her Trip Quiz matches), it shows here.</div>'}${(() => { const A = S.tq || {}, top = tqAll().filter(q => q.k === 'rate' && A[q.id] != null && A[q.id] !== 'na' && +A[q.id] >= 8).sort((x, y) => A[y.id] - A[x.id]); return top.length ? `<div class="small" style="margin-top:10px">⭐ Her 8+ ratings: ${top.slice(0, 15).map(q => `${esc(q.dest || q.big || (q.t.length > 40 ? q.t.slice(0, 38) + '…' : q.t))} <b>${A[q.id]}</b>${q.big ? ' 🔒' : ''}`).join(' · ')}</div>` : ''; })()}${P.type || P.who || P.month != null ? `<div class="small" style="margin-top:10px">🌞 Trip: <b>${esc((TYPES.find(x => x[0] === P.type) || [])[2] || '?')}</b> · ${P.month != null ? MONTHN[P.month] + ' ' + (P.monthY || '') : 'month not picked'} · ${P.nightsWanted || '?'} nights · taking: <b>${esc((WHO.find(x => x[0] === P.who) || [])[2] || '?')}</b>${P.dest ? ` · picked <b>${esc(P.dest)}</b>` : ''}</div>` : ''}${(() => { if (!TQ()) return ''; const A = S.tq || {}, all = tqAll(), n = all.filter(q => A[q.id] != null && A[q.id] !== 'na').length; if (!n) return ''; const C = (TQ().cats || []).map(([k, e, nm]) => { const qs = TQ().stages.filter(x => x.cat === k).flatMap(x => x.qs); return `${e} ${qs.filter(q => A[q.id] != null && A[q.id] !== 'na').length}/${qs.length}`; }).join(' · '); const loves = all.filter(q => A[q.id] === 'love' || (typeof A[q.id] === 'number' && A[q.id] >= 9)).slice(-12).map(q => esc((q.dest || q.big || q.t).slice(0, 48))); return `<div class="small" style="margin-top:10px">🗺️ <b>Her quiz so far: ${n} answers</b><div class="muted" style="margin-top:4px">${C}</div>${loves.length ? `<div style="margin-top:6px">😍 Latest loves: ${loves.join(' · ')}</div>` : ''}</div>`; })()}${P.gut ? `<div class="small" style="margin-top:10px">⚖️ Her gut feeling after comparing: <b>${esc(P.gut)}</b></div>` : ''}${Object.keys(P.views || {}).length ? `<div class="small muted" style="margin-top:10px">👀 Places she's looked at most: ${Object.entries(P.views).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, n]) => `${esc(c)} ×${n}`).join(' · ')}</div>` : ''}${S.tqResults ? `<div class="small muted" style="margin-top:10px">Her quiz top matches: ${S.tqResults.top.map(r => `${esc(r.city)} ${r.pct}%`).join(' · ')}</div>` : ''}</div></div>`);
  g.appendChild(box);
  const gb = box.querySelector('[data-go]');
  if (gb) gb.onclick = () => { J.veto = box.querySelector('[data-veto]').value; J.vetoWhy = box.querySelector('[data-vw]').value.trim(); J.wild = box.querySelector('[data-wild]').value.trim(); J.wildWhy = box.querySelector('[data-ww]').value.trim(); J.note = box.querySelector('[data-note]').value.trim(); J.at = Date.now(); S.plan = P; gb.disabled = true; gb.textContent = 'Sending…'; const ok = () => { gb.textContent = 'Sent ✓'; buzz(15); }; if (window.CLOUD && window.CLOUD.sendSay) window.CLOUD.sendSay(J).then(ok).catch(e => { gb.disabled = false; gb.textContent = 'Failed, tap to retry (' + e.message + ')'; }); else { save(); ok(); } };
}

