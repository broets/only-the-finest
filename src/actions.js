document.addEventListener('focusout', () => setTimeout(() => { if (dirty) render(); }, 300));

// ── Actions ──
// True when the night moved on while someone was still typing or deciding.
function late(st, msg) { if (shown === G.now(S) && G.stage(S, shown) === st && !S.over) return false; render(true); note(msg); return true; }
let busy = false;
const once = f => async (...a) => { if (busy) return; busy = true; try { await f(...a); } finally { busy = false; } };
const clear = id => { if ($(id)) $(id).value = ''; };
const stp = (n, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`stops/s${n}/${k}`, v]));
// Coordinates only count while the address is still the one they came with.
function place() { const addr = val('k-addr') || null, g = geo && geo.addr === addr ? geo : null; geo = null; found = null; return { addr, lat: g ? g.lat ?? null : null, lon: g ? g.lon ?? null : null, place: g ? g.id ?? null : null }; }
function newNight(live) {
  const name = val('n-me') || (live ? '' : 'Me'); if (!name) return note('Add your name first.');
  let h = null; if (live) { h = cleanDb(val('n-db') || DEFAULT_DB); if (!h) return note('That isn’t a Firebase database address. It ends in firebaseio.com or firebasedatabase.app.'); mem.set('db', 'https://' + h); }
  const crews = {}; for (let i = 0; i < crewCount; i++) crews['c' + (i + 1)] = { name: val('n-c' + i) || $('n-c' + i).placeholder, order: i + 1 };
  crews.away = { name: 'Far away', order: 99 };
  const first = { title: 'Only the Finest', now: 1, max: 6, made: Date.now() }; for (const c in crews) first['crews/' + c] = crews[c];
  first['players/' + pid] = { name, crew: 'c' + (+$('n-mine').value + 1) };
  document.activeElement.blur(); S = {}; q = []; seenReload = null; tab = live ? 'crews' : 'tonight'; loaded = false;
  if (live) { room = rid(18); host = h; try { history.replaceState(null, '', shareLink()); } catch {} mem.set('last', location.hash); write(first); connect(); }
  else { room = 'practice'; host = null; loaded = true; write(first); }
}
// Starts a live night from saved crews. Everyone but this phone's person is invited until they tap their name.
function nightWith(cs, mine, name) {
  const h = homeDb(); if (!h) return note('Start one night with a database address first.');
  const n = { title: 'Only the Finest', now: 1, max: 6, made: Date.now(), 'crews/away': { name: 'Far away', order: 99 } };
  cs.forEach((c, i) => { n['crews/c' + (i + 1)] = { name: c.name, order: i + 1 }; c.people.forEach((p, k) => { if (i !== mine || p !== name) n['players/p' + rid(12)] = { name: p.slice(0, 30), crew: 'c' + (i + 1), wait: true }; }); });
  n['players/' + pid] = { name: name.slice(0, 30), crew: 'c' + (mine + 1) };
  sheet = null; drawSheet(); S = {}; q = []; seenReload = null; tab = 'crews'; loaded = false; room = rid(18); host = h;
  try { history.replaceState(null, '', shareLink()); } catch {} mem.set('last', location.hash); write(n); render(true); connect();
}
const fillCrews = () => planCrews(D).forEach((c, i) => { if ($('v-c' + i)) { $('v-c' + i).value = c.name; $('v-p' + i).value = c.people; } });
const ACT = {
  useplace(v) {
    const p = placeOf(v); sheet = null; drawSheet(); if (!p || !$('k-pick')) return note('That stop is already picked.');
    const addr = placeAddr(p); geo = { addr, lat: p.lat, lon: p.lon, id: p.id }; found = null;
    $('k-pick').value = p.name; $('k-addr').value = addr; if ($('k-hint') && p.hint && !val('k-hint')) $('k-hint').value = p.hint; note('Filled in.');
  },
  savecrews() {
    const of = c => Object.values(S.players || {}).filter(x => x.crew === c).map(x => x.name);
    note(Saved.save(G.crews(S).filter(c => c.id !== 'away').map(c => ({ name: c.name, people: of(c.id) }))) ? 'Saved. Find them under A night out and in Impostor.' : 'Couldn’t save on this phone.');
  },
  usecrews(v) { askWho = +v; sheet = 'who'; drawSheet(); },
  startas(v) { const [i, k] = v.split(':'), g = Saved.list()[askWho]; if (!g) return; const cs = teams(g), name = k === 'new' ? val('w-me') : cs[+i].people[+k]; if (!name) { $('w-me').focus(); return note('Type your first name, then tap again.'); } nightWith(cs, +i, name); },
  dropcrews(v) { askWho = +v; asking = 'dropcrews'; askAt = G.now(S); sheet = 'ask'; drawSheet(); },
  fillcrews(v) { const g = Saved.list()[+v]; if (!g) return; D.crews = {}; teams(g).forEach((c, i) => { D.crews['c' + (i + 1)] = { name: c.name, people: c.people.map(p => p.replace(/,/g, ' ')).join(', '), order: i + 1 }; }); $('d-saved').open = false; render(true); fillCrews(); },
  startgame: once(async v => {
    const name = v === 'impostor' ? 'Impostor' : v ? (gameOf(v) || {}).name : val('x-game'); if (!name) return note('Name the game first.'); if (S.game) { sheet = null; drawSheet(); render(true); return note(`${S.game.name} is already on.`); }
    const g = { id: 'g' + rid(10), name: name.slice(0, 40), by: me().name, host: pid, at: Date.now(), ...(v && v !== 'impostor' ? { gid: v } : {}) };
    if (v === 'impostor') { const who = out(), names = Saved.names(who.map(([, p]) => p.name)); g.k = v; g.room = rid(18); g.p = Object.fromEntries(who.slice(0, names.length).map(([id], i) => [id, names[i]])); }
    sheet = null; drawSheet(); write({ game: g }); if (v !== 'impostor') { render(true); scrollTo(0, 0); return note(`${g.name} is on.`); }
    for (let i = 0; i < 25 && host && q.length; i++) await new Promise(ok => setTimeout(ok, 100)); // let the other phones hear about it before this page closes
    ACT.playgame();
  }),
  playgame() {
    const g = S.game; if (!g || g.k !== 'impostor') return;
    const mine = (g.p || {})[pid], run = g.host === pid;
    try { localStorage.setItem('impostor.night', JSON.stringify({ room: host ? g.room : '', id: g.id, name: mine || '', names: Object.values(g.p || {}), back: host ? location.hash : '#practice' })); } catch {}
    location.href = 'impostor/#' + (run || !host ? 'night' : 'r' + g.room);
  },
  won(v) { const g = S.game; sheet = null; drawSheet(); if (!g) return note('That game is already finished.'); write({ game: null, ...(v ? { ['adj/' + g.id]: { crew: v, pts: G.PTS.game, why: `Won ${g.name}` } } : {}) }); render(true); note(v ? `${crewName(v)} won ${g.name}. +${G.PTS.game}` : `${g.name} is finished.`); },
  tab(v) { tab = v; render(true); scrollTo(0, 0); },
  addcrew() { crewCount++; const k = {}; document.querySelectorAll('#app input').forEach(e => { k[e.id] = e.value; }); render(true); for (const i in k) if ($(i)) $(i).value = k[i]; },
  create() { newNight(true); }, practice() { newNight(false); },
  quit() { mem.set('practice', null); room = null; S = {}; tab = 'tonight'; render(true); },
  join(v) { const name = val('j-me'); if (!name) { $('j-me').focus(); return note('Type your first name, then tap again.'); } const crew = v; write({ ['players/' + pid]: { name: name.slice(0, 30), crew } }); mem.set('last', location.hash); },
  saveme() { const name = val('m-n'); if (name) { write({ ['players/' + pid]: { name: name.slice(0, 30), crew: $('m-c').value } }); note('Saved.'); } },
  claim() { if (late('plan', 'This stop is already picked.')) return; move(stp(G.now(S), { crew: me().crew })); },
  imhere(v) { write({ [`players/${pid}/crew`]: v }); },
  helper() { helping = G.now(S); render(true); },
  seal() { const p = val('k-pick'), n = G.now(S); if (late('plan', 'This stop is already picked.')) return; if (!p) return note('Name the place first.'); helping = 0; const c = G.picker(S, n); move(stp(n, { ...place(), peek: null, pick: p, hint: val('k-hint') || null, open: isHush({}) ? null : true, stage: 'guess', crew: c ? c.id : null })); },
  hush() { hush = !isHush(picking()); render(true); },
  editpick() { editing = true; hush = null; found = null; const st = G.stop(S, G.now(S)); geo = coords(st) || st.place ? { addr: st.addr, lat: st.lat, lon: st.lon, id: st.place } : null; render(true); },
  savepick() { const p = val('k-pick'); if (late('guess', 'Too late to change it. You’re already on the way.')) { editing = false; return render(true); } if (!p) return note('Name the place first.'); editing = false; write(stp(G.now(S), { ...place(), pick: p, hint: val('k-hint') || null, open: isHush(G.stop(S, G.now(S))) ? null : true })); hush = null; render(true); note('Pick updated.'); },
  async findaddr() {
    const p = val('k-pick'), a = val('k-addr'), t = [p, a].filter(Boolean).join(', '); if (found === 'busy') return; if (!t) return note('Type the place or address first.');
    found = 'busy'; render(true); let r = await search(t); if (!r.length && p && a) r = await search(a); found = r; render();
  },
  useaddr(v) { const f = found[+v]; if (!f) return; geo = { addr: f.addr, lat: f.lat, lon: f.lon }; $('k-addr').value = f.addr; if (!val('k-pick')) $('k-pick').value = f.name; found = null; render(true); },
  peek() { write({ [`stops/s${G.now(S)}/peek/${pid}`]: true }); },
  sheet(v) { sheet = v; backup = null; drawSheet(); },
  shut() { sheet = null; drawSheet(); },
  ask(v) { if (v === 'person') askWho = $('h-who').value; asking = v; askAt = G.now(S); sheet = 'ask'; drawSheet(); },
  doit() { const own = ASK[asking](); if (own.act) { sheet = null; drawSheet(); return own.act(); } if (askAt !== G.now(S) && asking !== 'person') { sheet = null; drawSheet(); render(true); return note('The night moved on, so nothing was cleared. Check and try again.'); } const o = ASK[asking]().do(), what = asking; sheet = null; drawSheet(); helping = 0; editing = false; clear('g-t'); move(o); if (what === 'night' || what === 'stop') { tab = 'tonight'; render(true); scrollTo(0, 0); } note(what === 'restore' ? 'It’s back.' : 'Done. You can bring it back in Host tools.'); },
  moveperson() { const id = $('h-who').value, crew = $('h-to').value; if ((S.players || {})[id]) { write({ [`players/${id}/crew`]: crew }); note(`Moved to ${crewName(crew)}.`); } },
  lock() { const on = S.lock === pid; write({ lock: on ? null : pid }); note(on ? 'Everyone out tonight can use host tools.' : 'Only you can use host tools now.'); },
  crewup(v) { collect(); const l = planCrews(D), i = l.findIndex(c => c.id === v); if (i < 1) return; [l[i - 1], l[i]] = [l[i], l[i - 1]]; l.forEach((c, k) => { D.crews[c.id].order = k + 1; }); const y = scrollY; render(true); planCrews(D).forEach((c, k) => { $('v-c' + k).value = c.name; $('v-p' + k).value = c.people; }); scrollTo(0, y); },
  app(v, b) { if (v) try { navigator.clipboard.writeText(v).catch(() => {}); } catch {} const w = b.dataset.w, t = b.dataset.t; setTimeout(() => { if (sheet) { backup = { w, t }; drawSheet(); } }, 1200); },
  copyaddr(v) { sheet = null; drawSheet(); copy(v); },
  async askride() { const text = pickupText(); if (navigator.share) { try { await navigator.share({ text }); } catch {} } else location.href = 'sms:' + (apple ? '&' : '?') + 'body=' + enc(text); },
  async addride() {
    if (navigator.contacts && navigator.contacts.select) try { const [c] = await navigator.contacts.select(['name', 'tel']); const tel = c && (c.tel || [])[0]; if (cleanTel(tel)) return ACT.keepride((c.name || [])[0], tel); if (!c) return; } catch {}
    sheet = 'add'; drawSheet();
  },
  keepride(name, tel) { mem.set('rides', [...(mem.get('rides') || []), { name: name || 'My ride', tel }].slice(-5)); sheet = 'home'; drawSheet(); },
  saveride() { const tel = val('r-tel'); if (!cleanTel(tel)) return $('r-tel').focus(); ACT.keepride(val('r-name'), tel); },
  unride(v) { mem.set('rides', (mem.get('rides') || []).filter((_, i) => i !== +v)); drawSheet(); },
  iam(v) { const who = (S.players || {})[v]; if (!who) return; pid = v; if (who.wait) write({ [`players/${v}/wait`]: null }); mem.set('pid', v); mem.set('last', location.hash); render(true); note(`Welcome back, ${me().name}.`); },
  book() { const d = mem.get('draft'); D = d ? { ...blank(), ...d.D } : blank(); editingPlan = false; mode = 'book'; goStep(d ? Math.min(d.step, STEPS) : 0); },
  prev() { collect(); if (step) return goStep(step - 1); mode = null; if (location.hash === '#book') location.hash = ''; render(true); },
  next() {
    collect(); if (step === 0 && !D.host) return note('Add the host’s name first.');
    if (step === 0) { const c = D.crews.c1; if (!Object.values(D.crews).some(x => x.people)) c.people = ''; }
    if (step === 3 && planCrews(D).filter(c => c.name || people(c.people).length).length < 2) return note('Add at least two crews.');
    goStep(step + 1); if (!editingPlan) mem.set('draft', { D, step });
  },
  occ(v) { D.occasion = v; if ($('v-occ')) $('v-occ').value = ''; ACT.next(); },
  stops(v) { D.max = +v; render(true); },
  morecrew() { collect(); const n = Object.keys(D.crews).length + 1; D.crews['c' + n] = { name: '', people: '', order: n }; const y = scrollY; render(true); planCrews(D).forEach((c, i) => { $('v-c' + i).value = c.name; $('v-p' + i).value = c.people; }); scrollTo(0, y); },
  saveplan: once(async () => {
    const p = JSON.parse(JSON.stringify(D)); for (const id in p.crews) if (!p.crews[id].name && !people(p.crews[id].people).length) delete p.crews[id];
    if (editingPlan) { write({ plan: p }); remember(room, p); mode = null; render(true); return note('Booking updated.'); }
    p.made = Date.now(); const code = rid(18); if (!await send(code, { plan: p })) return; remember(code, p); mem.set('draft', null); mode = null; location.hash = hashFor(code);
  }),
  editplan() { D = { ...blank(), ...JSON.parse(JSON.stringify(S.plan)) }; editingPlan = true; mode = 'book'; goStep(0); },
  startplan: once(async () => { const code = rid(18); if (!await send(code, nightFrom(S.plan))) return; write({ ['nights/' + code]: Date.now() }); await send(room, { ['nights/' + code]: Date.now() }); tab = 'crews'; location.hash = hashFor(code); }),
  opennight(v) { location.hash = hashFor(v); }, openplan(v) { location.hash = v; }, home() { door = false; if (mode === 'admin' && !location.hash) boot(); location.hash = ''; }, nightout() { door = true; render(true); scrollTo(0, 0); }, backdoor() { door = false; render(true); scrollTo(0, 0); },
  async shareplan() { const url = linkFor(room); if (navigator.share) { try { await navigator.share({ title: S.plan.title, text: 'Here’s the booking for our night. Open it to start.', url }); } catch {} } else copy(url); },
  async sharebook() { const url = linkFor('book'); if (navigator.share) { try { await navigator.share({ title: 'Only the Finest', text: 'Answer a few questions to book your night. When you’re done, send me the booking.', url }); } catch {} } else copy(url); },
  savesetup: once(async () => {
    const p = blank(); p.host = me().name; p.title = S.title || p.title; p.line = S.line || ''; p.max = G.max(S); p.hopMin = S.hopMin || 15; p.need = S.need || 3; p.crews = {}; p.made = Date.now();
    const of = c => Object.values(S.players || {}).filter(x => x.crew === c).map(x => x.name.replace(/,/g, ' ')).join(', ');
    G.crews(S).filter(c => c.id !== 'away').forEach((c, i) => { p.crews[c.id] = { name: c.name, people: of(c.id), order: i + 1 }; }); p.away = of('away');
    const code = rid(18); if (await send(code, { plan: p })) { remember(code, p); note('Saved. It’s under A night out, in Your bookings.'); }
  }),
  contpractice() { const p = mem.get('practice'); if (!p) return; room = 'practice'; host = null; S = p; loaded = true; tab = 'tonight'; render(true); },
  resume() { location.hash = mem.get('last'); },
  async sharelink() { if (navigator.share) { try { await navigator.share({ title: 'Only the Finest', text: 'Your presence is requested.', url: shareLink() }); } catch {} } else copy(shareLink()); },
  guess() { const t = val('g-t'), n = G.now(S); if (late('guess', 'Too late. Guessing is closed.')) return; if ((G.stop(S, n).peek || {})[pid]) return render(true); if (!t) return note('Type a guess first.'); write({ [`guesses/s${n}/${pid}`]: t }); note('Locked in.'); },
  leave(v) { const n = G.now(S), d = v === 'near' || v === 'far'; if (late('guess', 'You’re already on the way.')) return; move(stp(n, { stage: 'travel', mode: d ? 'drive' : v, near: v === 'near' || null, leftAt: Date.now() })); },
  arrive() { if (!['guess', 'travel'].includes(G.stage(S, G.now(S)))) return render(true); mine.add(G.now(S)); move(stp(G.now(S), { stage: 'here', arrivedAt: Date.now() })); },
  stage(v) { if (late('here', 'The ratings are already open.')) return; move(stp(G.now(S), { stage: v })); },
  right(p) { const n = G.now(S), g = G.guesses(S, n).find(x => x.pid === p); if (g) write({ [`stops/s${n}/right/${p}`]: !g.right }); },
  rate(v) { if (late('vote', 'The ratings just closed.')) return; const [c, k] = v.split(':'); write({ [`ratings/s${G.now(S)}/${pid}/${c}`]: +k }); },
  close(v) { const n = +v; if (!G.rating(S, n)) return note('Nobody has finished rating yet.'); if (G.stage(S, n) !== 'vote') return; move({ ...stp(n, { stage: 'done' }), ...(n >= G.max(S) ? { over: true } : { now: n + 1 }) }); },
  toast() { const t = val('t-t'); if (!t) return; clear('t-t'); write({ ['toasts/t' + rid(10)]: { text: t, by: me().name, at: Date.now() } }); },
  spark() { const used = G.ideas(S).map(i => i.text), f = SPARKS.filter(x => !used.includes(x) && x !== val('i-t')); $('i-t').value = f[Math.floor(Math.random() * f.length)] || SPARKS[0]; },
  addidea() { const t = val('i-t'); if (!t) return note('Type an idea first.'); clear('i-t'); write({ ['ideas/i' + rid(10)]: { text: t, by: me().name, crew: me().crew, at: Date.now(), votes: { [pid]: 1 } } }); },
  vote(v) { const [i, k] = v.split(':'), cur = ((((S.ideas || {})[i] || {}).votes) || {})[pid]; write({ [`ideas/${i}/votes/${pid}`]: cur === +k ? null : +k }); },
  idea(v) { const [i, k] = v.split(':'); write({ [`ideas/${i}/${k}`]: true }); },
  line(v) { write({ ['lines/' + pid]: +v }); },
  back() {
    if (S.over) return ACT.reopen(); let n = G.now(S), st = G.stage(S, n);
    if (st === 'plan') { if (n === 1) return note('Already at the start.'); return move({ now: n - 1, ...stp(n - 1, { stage: 'vote' }) }); }
    let p = G.STAGES[G.STAGES.indexOf(st) - 1]; if (n === 1 && p === 'travel') p = 'guess'; move(stp(n, { stage: p })); note('Went back one step.');
  },
  end() { const n = G.now(S), done = G.stage(S, n) === 'vote' && G.rating(S, n); move({ over: true, ...(done ? stp(n, { stage: 'done' }) : {}) }); tab = 'tonight'; render(true); },
  reopen() { const n = G.now(S); move({ over: null, ...(G.stage(S, n) === 'done' ? stp(n, { stage: 'vote' }) : {}) }); note('Night’s back on.'); },
  rename() { const t = val('h-name'); if (!t) return; clear('h-name'); write(stp(G.now(S), { pick: t })); note('Name saved.'); },
  adj(v) { write({ ['adj/a' + rid(8)]: { crew: $('h-ac').value, pts: +v, why: val('h-why') || 'Host call' } }); clear('h-why'); note('Points updated.'); },
  newcrew() { const t = val('h-new'); if (!t) return; clear('h-new'); const o = Math.max(0, ...G.crews(S).filter(c => c.id !== 'away').map(c => c.order)) + 1; write({ ['crews/c' + rid(6)]: { name: t, order: o } }); note('Crew added.'); },
  reload() { write({ reload: Date.now() }); note('Refreshing every phone.'); },
  copylink() { copy(shareLink()); },
  async copyres() { const l = G.line(S), r = G.ranking(S), b = board(); const text = ['ONLY THE FINEST', ...r.map((x, i) => `${i + 1}. ${x.name} ${x.score.toFixed(1)}${x.verdict === 'finest' ? ' (only the finest)' : x.verdict === 'out' ? ' (off the list)' : ''}`), l ? `The line: ${l.at.toFixed(1)}` : 'The line: not drawn yet', '', ...b.map(c => `${c.name}: ${c.pts} points`)].join('\n'); if (navigator.share) { try { await navigator.share({ text }); } catch {} } else copy(text); }
};
Object.assign(ACT, ADMIN);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a !== 'spark' && document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName)) document.activeElement.blur(); ACT[b.dataset.a](b.dataset.v, b); });
document.addEventListener('change', e => { if (e.target.dataset.open) return tweak(e.target.dataset.open, { open: e.target.checked }); const c = e.target.dataset.c; if (!c) return; const v = e.target.value; e.target.blur(); write(c.startsWith('pick') ? stp(+c.slice(4), { crew: v }) : { [c]: +v }); note('Changed for everyone.'); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; const go = { 't-t': 'toast', 'i-t': 'addidea', 'g-t': 'guess' }[e.target.id]; if (go) { e.target.blur(); ACT[go](); } });

document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'addform') ACT.saveride(); });
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) ACT.shut(); });
$('sheet').addEventListener('close', () => { sheet = null; lastSheet = ''; });
Feel.drag($('sheet'), () => ACT.shut());
