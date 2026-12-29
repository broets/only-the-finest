{
const { PACKS, Engine: E, Live } = window;
const $ = id => document.getElementById(id), app = $('app'), sheet = $('host');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const id = () => Math.random().toString(36).slice(2, 9);
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing: play on without saving */ } }
};
// Opened from a night out: the night hands over the people, the room and the way back, and this game is kept apart from the family's own.
const IN_NIGHT = location.hash === '#night', NIGHT = (n => n && (IN_NIGHT || n.room && location.hash === '#r' + n.room) ? n : null)(store.get('impostor.night'));
const HOST = IN_NIGHT && NIGHT ? 'impostor.nightgame' : 'impostor.host', GUEST = 'impostor.guest';
const fresh = () => ({ screen: 'setup', mode: 'pass', players: [], cats: ['an', 'fo', 'sw', 'go'], own: [], ownOn: [], k: 1, clue: 'none', timer: 180,
  seed: code(), cfg: null, round: 0, turn: 0, me: null, accused: [], guessed: [], gain: null, end: 0, left: 0, pin: '', room: '' });

function starting() { // a new game; from a night it already has tonight's people
  if (!IN_NIGHT || !NIGHT) return fresh();
  const mine = store.get('impostor.host') || {}, keep = Object.fromEntries(['cats', 'own', 'ownOn', 'clue', 'timer'].filter(k => mine[k] !== undefined).map(k => [k, mine[k]]));
  return { ...fresh(), ...keep, players: NIGHT.names.map(n => ({ id: id(), name: n, score: 0 })), mode: NIGHT.room ? 'link' : 'pass', room: NIGHT.room, night: NIGHT.id };
}
let S = (o => o && (!IN_NIGHT || !NIGHT || o.night === NIGHT.id) ? { ...fresh(), ...o } : starting())(store.get(HOST));   // the host's game, or the only game when passing one phone
let G = null;                                          // { code, cfg, round, me, shown }: this phone joined someone's link
let notice = '';
const backTo = () => NIGHT ? '../' + (/^#[\w./:-]+$/.test(NIGHT.back) ? NIGHT.back : '') : '';
let row = '', view = 'host', ai = { ready: null, busy: false, level: 'everyone' };
let up = false, busy = false, message = '', nameError = '', confirming = '', unlocked = false, tick = 0;

const hosted = () => { try { return top === self && /^https?:$/.test(location.protocol); } catch { return false; } };
const link = c => hosted() ? location.href.split('#')[0] + '#' + c : c;
const save = () => { store.set(HOST, S); if (G) store.set(GUEST, G); window.claude?.hot?.snapshot?.(() => ({ S, G })); };
const LIVE = /(?:^|#)r([a-z2-9]{18})$/;
const liveLink = () => location.href.split('#')[0] + '#r' + S.room;
let sent = '';
// The word stays hidden on other phones until the host's phone has scored the round.
function tellAll() {
  if (G || !hosted() || S.mode !== 'link' || !S.room || !S.cfg) return;
  const p = { setup: 'wait', talk: 'talk', vote: 'vote', verdict: 'vote', result: S.gain ? 'result' : 'vote' }[S.screen] || 'card';
  const note = { c: E.encode(S.cfg), r: S.round, p, s: S.cfg.names.map(n => (S.players.find(x => x.name === n) || {}).score || 0), g: S.gain }, t = S.room + JSON.stringify(note);
  if (t !== sent) { sent = t; Live.publish(S.room, note); }
}
const deal = () => G ? E.deal(G.cfg, G.round, PACKS) : E.deal(S.cfg, S.round, PACKS);
const go = (screen, more) => { Object.assign(S, { screen }, more); up = false; busy = false; confirming = ''; message = ''; render(); scrollTo(0, 0); };

// ---- pictures ----
const eyes = (x, y) => `<circle cx="${x - 9}" cy="${y}" r="3.6" fill="#33143a"/><circle cx="${x + 9}" cy="${y}" r="3.6" fill="#33143a"/>`;
const egg = (x, look) => `<path d="M${x} 28c20 0 33 32 33 54s-14 36-33 36-33-14-33-36 13-54 33-54z" fill="url(#a-egg)"/><path d="M${x + 14} 44c9 12 13 27 13 39 0 15-8 26-19 31 15-2 25-15 25-32 0-13-7-29-19-38z" fill="#b98a4e" opacity=".16"/>${eyes(x + look, 78)}<path d="M${x + look - 6} 90q6 6 12 0" fill="none" stroke="#33143a" stroke-width="3" stroke-linecap="round"/>`;
const potato = x => `<path d="M${x - 4} 26c22-3 36 16 37 40 1 30-10 52-35 52s-34-18-32-42c2-26 9-48 30-50z" fill="url(#a-spud)"/><path d="M${x + 15} 34c10 10 13 22 13 36 0 22-7 40-21 46 18-3 27-23 26-50-1-14-7-26-18-32z" fill="#7d4a1c" opacity=".35"/><g fill="#8f5a28"><circle cx="${x - 20}" cy="60" r="2.5"/><circle cx="${x + 8}" cy="42" r="2.5"/><circle cx="${x - 6}" cy="110" r="2.5"/><circle cx="${x + 22}" cy="98" r="2.5"/></g>${eyes(x, 74)}<g fill="none" stroke="#33143a" stroke-width="4"><circle cx="${x - 12}" cy="74" r="10"/><circle cx="${x + 12}" cy="74" r="10"/></g><path d="M${x} 90c-5-6-12-5-15 0-2 3-6 4-9 2 3 9 17 11 24 4 7 7 21 5 24-4-3 2-7 1-9-2-3-5-10-6-15 0z" fill="#33143a"/>`;
const scene = `<svg class="scene" viewBox="0 0 400 166" role="img" aria-label="An egg carton holding four eggs and one potato in glasses and a fake moustache">${egg(48, 7)}${egg(124, 9)}<g class="spud">${potato(200)}</g>${egg(276, -9)}${egg(352, -7)}<path d="M4 100q10-12 20 0q24 26 48 0q14-14 28 0q24 26 48 0q14-14 28 0q24 26 48 0q14-14 28 0q24 26 48 0q14-14 28 0q24 26 48 0q10-12 20 0l-10 54q-2 8-10 8H24q-8 0-10-8z" fill="url(#a-box)"/><path d="M12 140h376l-2 14q-2 8-10 8H24q-8 0-10-8z" fill="#644775"/></svg>`;
const one = art => `<svg viewBox="0 0 80 124" aria-hidden="true">${art}</svg>`;

// ---- setup ----
const TIMES = [[0, 'No timer'], [60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min']];
const CLUES = [['none', 'Nothing'], ['category', 'The category'], ['similar', 'A similar word']];
const CLUE_NOTE = { none: 'The impostor only learns that they are the impostor.', category: 'A good choice for younger players.', similar: 'The impostor isn’t told. They get a close word, so nobody is quite sure who it is.' };
const chips = (act, list, on, multi) => `<div class="chips" ${multi ? '' : 'role="radiogroup"'}>${list.map(([v, t]) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(v)}" ${multi ? `aria-pressed="${on.includes(v)}"` : `role="radio" aria-checked="${on === v}"`}>${esc(t)}</button>`).join('')}</div>`;

const names = l => l.length ? l.join(', ') : 'None yet';
function option(key, label, value, body) { // one settings line that opens in place
  const open = row === key;
  return `<div class="opt${open ? ' open' : ''}"><button class="opthead" data-act="row" data-v="${key}" aria-expanded="${open}"><span>${label}</span><b>${esc(value)}</b></button>${open ? `<div class="optbody">${body}</div>` : ''}</div>`;
}
function setup() {
  const saved = Saved.list(), groups = saved.map((g, i) => `<div class="step"><button class="chip" data-act="use" data-v="${i}">${confirming === 'use' + i ? 'Tap again to swap players' : esc(Saved.title(g))}</button><button class="link plain" data-act="forget" data-v="${i}">${confirming === 'forget' + i ? 'Tap to confirm' : 'Remove'}</button></div>`).join('');
  const max = E.maxImpostors(S.players.length || 3); if (S.k > max) S.k = max;
  const all = PACKS.map(p => [p.id, p.name]).concat(S.own.map(p => [p.id, p.name])), on = all.filter(c => S.cats.includes(c[0]) || S.ownOn.includes(c[0])), need = 3 - S.players.length;
  return `<header class="hero"><div class="top"><a class="pill" href="${NIGHT ? esc(backTo()) : '../'}">${NIGHT ? 'Back to the night' : 'All games'}</a><button class="pill" data-act="help">How to play</button></div><h1>Impostor</h1>${scene}</header>
  <div class="body">
  <section><h2>Who’s playing?</h2>
    ${S.players.length ? `<div class="chips">${S.players.map(p => `<span class="name">${esc(p.name)}<button data-act="drop" data-v="${p.id}" aria-label="Remove ${esc(p.name)}">×</button></span>`).join('')}</div>` : ''}
    <form class="add" data-form="player"><input type="text" id="player" maxlength="16" placeholder="Add a name, in seat order" aria-label="Player name" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button class="btn">Add</button></form>
    ${nameError ? `<p class="err" role="alert">${esc(nameError)}</p>` : ''}
    ${!S.players.length && saved.length ? `<p class="note">Or bring back a saved crew:</p>${groups}` : ''}
    ${S.players.length ? `<div class="row tidy">${S.players.length > 1 ? '<button class="pill" data-act="keep">Save these players</button>' : ''}${S.round || S.players.some(p => p.score) ? `<button class="pill" data-act="clear">${confirming === 'clear' ? 'Tap again to clear' : 'Clear the game'}</button>` : ''}</div>` : ''}
    ${notice ? `<p class="note" role="status">${esc(notice)}</p>` : ''}${NIGHT ? '<p class="note">These are tonight’s crews. Add or remove anyone, then deal.</p>' : ''}</section>
  ${NIGHT ? '' : `<div class="seg" role="radiogroup" aria-label="How to play">${[['pass', 'Pass one phone'], ['link', 'Own phones']].map(([v, t]) => `<button role="radio" aria-checked="${S.mode === v}" data-act="mode" data-v="${v}">${t}</button>`).join('')}</div>`}
  <div class="opts">
    ${S.players.length && saved.length && !NIGHT ? option('saved', 'Saved crews', String(saved.length), `${groups}<p class="note">Bringing one back starts a clean game.</p>`) : ''}
    ${option('cats', 'Words', on.length > 2 ? on.length + ' categories' : names(on.map(c => c[1])), chips('cat', all, S.cats.concat(S.ownOn), true) + `<p class="note">Animals, Food, Treats and Things that go have pictures for kids who can’t read yet.</p><div class="row"><button class="link" data-act="all">Pick all</button><button class="link" data-act="nocats">Clear</button></div>`)}
    ${option('k', 'Impostors', String(S.k), chips('k', [1, 2, 3].filter(n => n <= max).map(n => [n, String(n)]), S.k) + (max < 3 ? `<p class="note">${max === 1 ? 'Two impostors need 5 players.' : 'Three impostors need 7 players.'}</p>` : ''))}
    ${option('clue', 'Impostor sees', CLUES.find(c => c[0] === S.clue)[1], chips('clue', CLUES, S.clue) + `<p class="note">${CLUE_NOTE[S.clue]}</p>`)}
    ${option('timer', 'Time to talk', TIMES.find(t => t[0] === S.timer)[1], chips('timer', TIMES, S.timer))}
  </div>
  <button class="make" data-act="words"><b>Make your own category</b><span>${ai.ready ? 'Name any topic and Claude writes the secret words.' : 'Family jokes, your street, last summer’s trip.'}</span></button>
  <details class="join" ${NIGHT ? 'hidden' : ''}><summary>Joining someone else’s game?</summary><form class="add" data-form="join"><input type="text" id="join" placeholder="Paste a link or code" aria-label="Game link or code" autocomplete="off"><button class="btn">Join</button></form></details>
  </div>
  <div class="dock">${message ? `<p class="err" role="alert">${esc(message)}</p>` : ''}<button class="btn red" data-act="start">${need > 0 ? `Add ${need} more ${need === 1 ? 'player' : 'players'}` : S.round > 0 ? 'Deal the next round' : 'Deal the cards'}</button></div>`;
}
function config() {
  return { seed: S.seed, names: S.players.map(p => p.name), cats: S.cats.slice().sort(), k: S.k, clue: S.clue, timer: S.timer, own: S.own.filter(p => S.ownOn.includes(p.id)).map(p => ({ name: p.name, words: p.words })) };
}
function start() {
  if (S.players.length < 3) { nameError = 'You need at least 3 players.'; render(); return $('player').focus(); }
  if (!S.cats.length && !S.ownOn.length) { message = 'Pick at least one category.'; return render(); }
  let cfg = config();
  if (S.mode === 'link' && S.cfg && JSON.stringify(cfg) !== JSON.stringify(S.cfg)) { S.seed = code(); cfg = config(); S.round = 0; }
  S.cfg = cfg; S.played = S.mode; if (S.mode === 'link' && !S.room) S.room = Live.code();
  if (NIGHT) { const i = cfg.names.indexOf(NIGHT.name); S.me = i < 0 ? null : i; }
  next(S.mode === 'link' ? NIGHT ? 'mine' : 'lobby' : 'deal');
}
// Same people, clean slate: scores to zero and a new set of cards. Phones that follow along are told to wait.
function clearGame() { S.players.forEach(p => { p.score = 0; }); go('setup'); Object.assign(S, { round: 0, cfg: null, seed: code(), turn: 0, accused: [], guessed: [], gain: null, end: 0, left: 0 }); notice = 'Cleared. Same people, scores back to 0.'; render(); }
function next(screen) { go(screen || (S.mode === 'link' ? 'mine' : 'deal'), { round: S.round + 1, turn: 0, accused: [], guessed: [], gain: null, end: 0, left: 0 }); }

// ---- cards ----
// Both kinds of card use the same colours and layout, so a glance across the table gives nothing away.
function face(i) {
  const d = deal(), cfg = G ? G.cfg : S.cfg, imp = d.impostors.includes(i);
  if (imp && cfg.clue !== 'similar') return `${one(potato(40))}<p>You are the</p><p class="big">Impostor</p><p class="note">${cfg.clue === 'category' ? `The category is <b>${esc(d.cat)}</b>.` : 'Blend in. Work out the word.'}</p>`;
  const w = imp ? d.similar : d.word;
  return `${w.pic ? `<div class="pic" aria-hidden="true">${w.pic}</div>` : one(egg(40, 0))}<p>The word is</p><p class="big">${esc(w.word)}</p><p class="note">Category: ${esc(d.cat)}</p>`;
}
const cardHTML = (name, line, after = 0, hint = 'Tap to flip') => `<div class="stage">${'<i class="under"></i>'.repeat(Math.min(after, 3))}<div class="slot" id="slot"><button class="card" id="card" data-act="flip" aria-label="${esc(name)}’s card. Tap to flip."><span class="side back">${one(egg(40, 0))}<span>${line}</span><span class="big">${esc(name)}</span><span>${hint}</span></span><span class="side face" id="face" aria-live="polite"></span></button></div></div>`;
function flip(i, after, show = face) {
  if (busy) return; busy = true;
  const c = $('card'), f = $('face');
  if (!up) { f.innerHTML = show(i); try { navigator.vibrate?.(12); } catch {} c.classList.add('up'); } else c.classList.remove('up');
  up = !up; after(up);
  setTimeout(() => { if (!up && f.isConnected) f.innerHTML = ''; busy = false; }, 470); // the word leaves the page once the card is face down
}
const bar = left => `<div class="top"><span>${left}</span><button class="pill" data-act="host">Host</button></div>`;

function dealing() {
  const p = S.cfg.names, last = S.turn === p.length - 1;
  return `${bar(`Round ${S.round}, card ${S.turn + 1} of ${p.length}`)}${cardHTML(p[S.turn], S.turn ? 'Pass the phone to' : 'First up', p.length - 1 - S.turn)}
  <button class="btn" id="pass" data-act="pass" disabled>${last ? 'Hide it and start talking' : `Hide it and pass to ${esc(p[S.turn + 1])}`}</button>`;
}
function qr(text) {
  const m = window.makeQR(text); if (!m) return '';
  const n = m.length + 8, d = m.map((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('');
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code for the game link" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
}
function lobby() {
  const web = hosted(), l = web ? liveLink() : link(E.encode(S.cfg)) + '~' + S.round;
  return `${bar('Round ' + S.round)}<h1>Get everyone in</h1>
  ${web ? `<div class="panel">${qr(l)}<p class="center">Point each phone’s camera here.</p></div>` : `<p>Everyone opens this same page on their phone, pastes this code under “Join” and picks their name.</p>`}
  <input type="text" id="share" readonly value="${esc(l)}" aria-label="Game ${web ? 'link' : 'code'}">
  <div class="row">${web && navigator.share ? '<button class="btn" data-act="send">Send link</button>' : ''}<button class="btn alt" data-act="copy">Copy ${web ? 'link' : 'code'}</button></div>
  ${web ? '<p class="center note">Phones follow yours, so nobody has to match rounds.</p>' : ''}<button class="btn push" data-act="mine">Everyone’s in. See my card</button>`;
}
const whoami = (names, act) => `<h1>Which one are you?</h1><p>Pick your own name. Your card is next.</p><div class="pick">${names.map((n, i) => `<button type="button" class="chip" data-act="${act}" data-v="${i}">${esc(n)}</button>`).join('')}</div>`;
function mine() {
  if (S.me === null || !S.cfg.names[S.me]) return bar('Round ' + S.round) + whoami(S.cfg.names, 'iam');
  return `${bar('Round ' + S.round)}${cardHTML(S.cfg.names[S.me], 'This card is for')}
  <button class="btn" data-act="talk">Everyone’s looked. Start talking</button>
  <div class="row"><button class="link" data-act="lobby">Show the link again</button><button class="link" data-act="notme">I’m not ${esc(S.cfg.names[S.me])}</button></div>`;
}

// ---- talk, vote, result ----
const left = () => S.end ? Math.max(0, Math.ceil((S.end - Date.now()) / 1000)) : S.left;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const RING = 2 * Math.PI * 88;
const ringAt = () => RING * (1 - Math.min(1, left() / (S.cfg.timer || 1)));
function talk() {
  const d = deal(), p = S.cfg.names, order = p.map((_, i) => p[(d.start + i) % p.length]);
  return `${bar('Round ' + S.round)}<div><h1>${esc(order[0])} goes first</h1><p>One word each. Hint at the secret without giving it away.</p></div>
  ${S.cfg.timer ? `<div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle id="ring" class="run" cx="100" cy="100" r="88" stroke-dasharray="${RING}" stroke-dashoffset="${ringAt()}"/></svg><div class="clock" id="clock" role="timer">${mmss(left())}</div></div><div class="row"><button class="btn alt" data-act="pause">${S.end ? 'Pause' : 'Start clock'}</button><button class="btn alt" data-act="more">Add 30 sec</button></div>` : one(potato(40)).replace('<svg', '<svg style="height:200px;margin:auto"')}
  <ol class="order">${order.map(n => `<li>${esc(n)}</li>`).join('')}</ol>
  <button class="btn push" data-act="vote">Time to vote</button>`;
}
function vote() {
  const k = deal().impostors.length, n = S.accused.length;
  return `${bar('Round ' + S.round)}<div><h1>Three, two, one, point!</h1><p>Everyone points at once. Tap the ${k === 1 ? 'player' : k + ' players'} with the most votes.</p></div>
  <div class="pick">${S.cfg.names.map((x, i) => `<button class="chip" data-act="accuse" data-v="${i}" aria-pressed="${S.accused.includes(i)}">${esc(x)}</button>`).join('')}</div>
  <button class="btn push" data-act="reveal" ${n === k ? '' : 'disabled'}>Reveal the truth</button><button class="link" data-act="talkmore">Keep talking</button>`;
}
// The accused turn over one at a time: egg or potato.
function truth(i) {
  const bad = deal().impostors.includes(i), n = esc(S.cfg.names[i]);
  return `<span class="truth ${bad ? 'bad' : ''}">${one(bad ? potato(40) : egg(40, 0))}<span class="big">${bad ? 'Impostor!' : 'Good egg'}</span><span>${bad ? `You caught ${n}.` : `${n} knew the word all along.`}</span></span>`;
}
function verdict() {
  const last = S.turn === S.accused.length - 1;
  return `${bar('Round ' + S.round)}${cardHTML(S.cfg.names[S.accused[S.turn]], 'You all pointed at', S.accused.length - 1 - S.turn, 'Tap for the truth')}
  <button class="btn" id="pass" data-act="${last ? 'result' : 'accused'}" disabled>${last ? 'See what happened' : 'Next suspect'}</button>`;
}
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const answer = (d, cfg) => `<p>The word was</p><p class="big" style="font-size:40px">${d.word.pic} ${esc(d.word.word)}</p>${cfg.clue === 'similar' ? `<p>The impostor’s word was <b>${esc(d.similar.word)}</b>.</p>` : ''}`;
function result() {
  const d = deal(), names = S.cfg.names, caught = d.impostors.filter(i => S.accused.includes(i)), all = caught.length === d.impostors.length;
  const who = list(d.impostors.map(i => esc(names[i])));
  const head = d.impostors.length === 1 ? (all ? `Caught! It was ${who}` : `Fooled you! It was ${who}`) : `${who} were the impostors`;
  if (!S.gain && caught.length && S.cfg.clue !== 'similar') { // caught impostors get one guess before the word is shown
    const i = caught.find(i => !S.guessed.some(g => g[0] === i));
    if (i !== undefined) return `${bar('Round ' + S.round)}<h1>${d.impostors.length === 1 ? `Caught! It was ${esc(names[i])}` : `${esc(names[i])} was an impostor`}</h1>${one(potato(40)).replace('<svg', '<svg style="height:190px;margin:auto"')}
      <div class="panel"><h2>One last chance, ${esc(names[i])}</h2><p>Say what you think the word is. A right guess earns 1 point.</p><details><summary class="link">Check the word</summary><p class="big" style="font-size:32px">${d.word.pic} ${esc(d.word.word)}</p></details></div>
      <div class="row push"><button class="btn" data-act="guess" data-v="1">Got it right</button><button class="btn alt" data-act="guess" data-v="0">Wrong</button></div>`;
  }
  if (!S.gain) { // score exactly once per round
    S.gain = E.score(names.length, d.impostors, S.accused, S.guessed.filter(g => g[1]).map(g => g[0]));
    S.gain.forEach((g, i) => { const p = S.players.find(p => p.name === names[i]); if (p) p.score += g; });
    save();
  }
  return `${all ? `<div class="fall" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 4) % 97}%;animation-delay:${(i * 7 % 10) / 9}s;${i % 4 ? '' : 'background:#c98d4e'}"></i>`).join('')}</div>` : ''}${bar('Round ' + S.round)}<h1>${head}</h1><div class="panel center">${answer(d, S.cfg)}</div>
  <div class="panel"><h2>Scores</h2>${scores(S.gain)}</div>
  <button class="btn push" data-act="next">Next round</button>${S.mode === 'link' ? `<p class="center note">${hosted() ? 'Everyone’s phone moves with yours.' : 'Everyone taps Next round on their own phone too.'}</p>` : ''}<button class="link" data-act="setup">Change players or categories</button>${NIGHT ? `<a class="pill center" href="${esc(backTo())}">Back to the night</a>` : ''}`;
}
const scores = gain => `<div class="score">${S.players.slice().sort((a, b) => b.score - a.score).map(p => { const g = gain?.[S.cfg.names.indexOf(p.name)]; return `<span>${esc(p.name)}</span><span>${g ? `<span class="gain">+${g}</span>` : ''}</span><span class="big">${p.score}</span>`; }).join('')}</div>`;

// ---- a phone that joined by link ----
function guest() {
  const mineToo = NIGHT && NIGHT.room === G.room, exit = mineToo ? `<a class="pill" href="${esc(backTo())}">Back to the night</a>` : '<button class="link" data-act="leave">Leave game</button>';
  if (!G.cfg && mineToo) return `<div class="top"><span>Impostor</span>${exit}</div><h1>Almost ready</h1><p>Your card shows up here by itself when the host deals.</p>${one(egg(40, 7)).replace('<svg', '<svg style="height:190px;margin:auto"')}`;
  if (!G.cfg) return `<div class="top"><span>Joining</span>${exit}</div><h1>${G.gone ? 'No game here yet' : 'Finding the game…'}</h1><p>${G.gone ? 'Ask the host to show you the link again.' : 'One moment. Weak signal can slow this down.'}</p>`;
  const names = G.cfg.names;
  if (G.me === null) return `<div class="top"><span>You’re joining a game</span>${exit}</div>${whoami(names, 'gme')}`;
  const d = deal();
  if (G.room) {
    const top = `<div class="top"><span>${esc(names[G.me])}, round ${G.round}</span>${exit}</div>${Live.state === 'off' ? '<p class="center note">Weak signal. Catching up…</p>' : ''}`;
    if (G.phase === 'wait') return `${top}<h1>The host is changing the game</h1><p>Your next card will show up here by itself.</p>`;
    if (G.shown) return `${top}<h1>${list(d.impostors.map(i => esc(names[i])))} ${d.impostors.length > 1 ? 'were the impostors' : 'was the impostor'}</h1><div class="panel center">${answer(d, G.cfg)}</div>
      <div class="panel"><h2>Scores</h2><div class="score">${names.map((n, i) => ({ n, s: (G.scores || [])[i] || 0, g: (G.gain || [])[i] })).sort((a, b) => b.s - a.s).map(x => `<span>${esc(x.n)}</span><span>${x.g ? `<span class="gain">+${+x.g}</span>` : ''}</span><span class="big">${+x.s}</span>`).join('')}</div></div><p class="center note">Your next card shows up when the host deals it.</p>`;
    const say = { talk: `<h1>${esc(names[d.start])} goes first</h1><p>One word each. Hint at the secret without giving it away.</p>`, vote: '<h1>Time to vote</h1><p>Three, two, one, everybody point!</p>' }[G.phase] || '';
    return `${top}${say ? `<div>${say}</div>` : ''}${cardHTML(names[G.me], 'This card is for')}<p class="center note">${say ? 'Forgot your word? Tap the card.' : 'Look, then turn it back over.'}</p><button class="link" data-act="gnotme">I’m not ${esc(names[G.me])}</button>`;
  }
  if (G.shown) return `<div class="top"><span>Round ${G.round}</span>${exit}</div><h1>${list(d.impostors.map(i => esc(names[i])))} ${d.impostors.length > 1 ? 'were the impostors' : 'was the impostor'}</h1><div class="panel center">${answer(d, G.cfg)}</div><button class="btn push" data-act="gnext">Next round</button>`;
  return `<div class="top"><span>${esc(names[G.me])}</span>${exit}</div>${cardHTML(names[G.me], 'This card is for')}
  <p class="center"><b>${esc(names[d.start])}</b> goes first.</p>
  <div class="panel"><div class="step"><b>Round</b><div><button data-act="gstep" data-v="-1" aria-label="Back one round" ${G.round < 2 ? 'disabled' : ''}>−</button><span class="n">${G.round}</span><button data-act="gstep" data-v="1" aria-label="Forward one round">+</button></div></div><p class="note">Every phone must show the same round number.</p></div>
  <button class="btn alt" data-act="gshow">${confirming === 'gshow' ? 'Yes, voting is done. Show it' : 'Voting’s done. Show the impostor'}</button><button class="link" data-act="gnotme">I’m not ${esc(names[G.me])}</button>`;
}
function hear(note) {
  if (!G || !G.room) return;
  if (!note) { if (!G.cfg && !G.gone) { G.gone = true; render(); } return; }
  const cfg = E.decode(note.c); if (!cfg) return;
  const t = JSON.stringify(note); if (t === G.note) return;
  if (G.me === null && !G.picked && NIGHT && NIGHT.room === G.room) { const i = cfg.names.indexOf(NIGHT.name); if (i >= 0) { G.cfg = cfg; G.me = i; } }
  const was = G.cfg && G.me !== null ? G.cfg.names[G.me] : null, i = cfg.names.indexOf(was);
  Object.assign(G, { cfg, code: note.c, round: Math.max(1, +note.r || 1), phase: note.p, shown: note.p === 'result', scores: note.s, gain: note.g, note: t, gone: false, me: was === null ? null : i < 0 ? null : i });
  render(); if (G.phase === 'card' || G.shown) scrollTo(0, 0);
}
function join(text, quiet) {
  const live = LIVE.exec(String(text || '').trim());
  if (live && hosted()) {
    if (S.room === live[1]) { if (quiet) return false; message = 'That’s your own game.'; render(); return false; }
    const old = store.get(GUEST); G = old?.room === live[1] ? { ...old, note: '' } : { room: live[1], cfg: null, round: 1, me: null, shown: false };
    up = false; message = ''; render(); Live.follow(live[1], hear); return true;
  }
  const cfg = E.decode(text);
  if (!cfg) { if (!quiet) { message = 'That isn’t a game link or code. Copy the whole thing and try again.'; render(); } return false; }
  const c = E.encode(cfg);
  if (S.cfg && S.mode === 'link' && c === E.encode(S.cfg)) return false; // the host opened their own link
  const old = store.get(GUEST);
  const at = Math.min(9999, +(/~(\d+)/.exec(text)?.[1] || 1)) || 1; // the round the host was on when they shared
  G = old?.code === c && old.cfg ? old : { code: c, cfg, round: at, me: null, shown: false };
  if (at > G.round) { G.round = at; G.shown = false; }
  up = false; message = ''; render(); return true;
}

// ---- host controls ----
function hostSheet() {
  const live = S.cfg && S.screen !== 'setup', d = live ? deal() : null;
  if (S.pin && !unlocked) return `<div class="sheet"><div class="top"><h2>Host controls</h2><button class="link" data-act="close">Close</button></div><form class="add" data-form="unlock"><input type="text" id="unlock" inputmode="numeric" maxlength="4" placeholder="4-digit host code" aria-label="Host code" autocomplete="off"><button class="btn">Open</button></form>${message ? `<p class="err">${esc(message)}</p>` : ''}<button class="link" data-act="wipe">${confirming === 'wipe' ? 'Tap again to erase this game' : 'Forgot it? Erase this game and start over'}</button></div>`;
  return `<div class="sheet"><div class="top"><h2>Host controls</h2><button class="link" data-act="close">Close</button></div>
  ${live ? `<section><div class="row"><button class="btn" data-act="skip">Skip this word</button><button class="btn alt" data-act="setup">Players and categories</button></div>
    <button class="btn alt" data-act="wash">${confirming === 'wash' ? 'Tap again. Names stay, scores go to 0' : 'Clear the game'}</button>
    <p class="note">${S.mode === 'link' ? hosted() ? 'Skipping deals everyone a new word. Nobody scores.' : 'Skipping moves you to the next round, so everyone taps + on their phone.' : 'Skipping deals a new word and a new impostor. Nobody scores.'}</p>
    ${confirming === 'peeked' ? `<div class="panel" style="background:#ffe9a8"><p>Word: <b>${esc(d.word.word)}</b>${S.cfg.clue === 'similar' ? `, impostor’s word: <b>${esc(d.similar.word)}</b>` : ''}</p><p>Impostor: <b>${list(d.impostors.map(i => esc(S.cfg.names[i])))}</b></p></div>` : `<button class="link" data-act="peek">${confirming === 'peek' ? 'Tap again to see the word and the impostor' : 'Peek at the answer'}</button>`}</section>` : ''}
  ${S.players.length ? `<section><h2>Fix the scores</h2>${S.players.map(p => `<div class="step"><b>${esc(p.name)}</b><div><button data-act="pt" data-v="${p.id}:-1" aria-label="Take a point from ${esc(p.name)}">−</button><span class="n">${p.score}</span><button data-act="pt" data-v="${p.id}:1" aria-label="Give ${esc(p.name)} a point">+</button></div></div>`).join('')}<button class="link" data-act="zero">${confirming === 'zero' ? 'Tap again to set every score to 0' : 'Reset all scores'}</button></section>` : ''}
  <button class="btn alt" data-act="words">Make your own category</button>
  <section><h2>Host lock</h2>${S.pin ? `<div class="step"><span>Host controls need a code.</span><button class="link" style="width:auto;border:0;font-size:16px" data-act="unpin">Turn off</button></div>` : `<form class="add" data-form="pin"><input type="text" id="pin" inputmode="numeric" maxlength="4" placeholder="Pick 4 digits" aria-label="New host code" autocomplete="off"><button class="btn">Lock</button></form><p class="note">Keeps kids out of these controls while the phone goes around.</p>`}</section>
  ${message ? `<p class="err" role="alert">${esc(message)}</p>` : ''}
  ${NIGHT ? `<a class="btn alt center" style="text-decoration:none;display:grid;place-items:center" href="${esc(backTo())}">Back to the night</a>` : ''}
  <button class="link" data-act="wipe">${confirming === 'wipe' ? 'Tap again to erase players, scores and your words' : 'Erase everything and start over'}</button></div>`;
}
const LEVELS = [['kids', 'Little kids'], ['everyone', 'Everyone'], ['experts', 'Experts']];
const LEVEL_NOTE = { kids: 'Use only simple things a 5-year-old knows and can describe.', everyone: 'Mix easy and medium words that children and adults both know.', experts: 'Use specific insider words that people who know this topic well would enjoy.' };
const ask = (topic, level) => `Write word pairs for Impostor, a party game. Everyone gets one word from a pair, except the impostor, who may get the other. Players give one-word clues, so both words in a pair must be similar enough to share clues but clearly different things.

Topic, chosen by the players: ${JSON.stringify(topic)}
Level: ${LEVEL_NOTE[level]}

Write 14 pairs. Each word or phrase is 1 to 3 words, concrete, family-friendly and used only once. Stick to the topic.`;
function wordsSheet() {
  return `<div class="sheet"><div class="top"><h2>Make your own category</h2><button class="link" data-act="close">Close</button></div>
  ${ai.ready ? `<form class="panel tint" data-form="ai"><h3>Ask Claude for one</h3><input type="text" id="topic" maxlength="80" placeholder="Camping, 90s music, our dog" aria-label="Topic" autocomplete="off" ${ai.busy ? 'disabled' : ''}>${chips('level', LEVELS, ai.level)}<button class="btn" ${ai.busy ? 'disabled' : ''}>${ai.busy ? 'Writing your words…' : 'Write the words'}</button><p class="note">The words stay hidden, so you can play too. This uses your own Claude plan.</p></form>` : ''}
  ${message ? `<p class="err" role="alert">${esc(message)}</p>` : ''}
  ${S.own.length ? `<section><h3>Your categories</h3>${S.own.map(p => `<div class="step"><span><b>${esc(p.name)}</b>, ${p.words.length} rounds</span><button class="link plain" data-act="delpack" data-v="${p.id}">${confirming === 'delpack' + p.id ? 'Tap to confirm' : 'Delete'}</button></div>`).join('')}</section>` : ''}
  <form class="stack" data-form="pack"><h3>Or type them in</h3><input type="text" id="packname" maxlength="24" placeholder="Category name, like Family trips" aria-label="Category name" autocomplete="off"><textarea id="packwords" placeholder="One word per line, at least 4.&#10;For a similar word, add a bar: Lake|Pool" aria-label="Words, one per line"></textarea><button class="btn">Save category</button>
  ${ai.ready ? '' : '<button type="button" class="link" data-act="copyask">Copy a prompt to get words from Claude</button>'}</form></div>`;
}
const clean = t => String(t ?? '').replace(/[|\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28);
function addPack(name, words) {
  const taken = n => [...PACKS, ...S.own].some(p => p.name.toLowerCase() === n.toLowerCase());
  let n = name.slice(0, 24).trim(); for (let i = 2; taken(n); i++) n = `${name.slice(0, 21).trim()} ${i}`;
  const p = { id: 'own' + id(), name: n, words }; S.own.push(p); S.ownOn.push(p.id); save(); return n;
}
async function writeWords(topic) {
  ai.busy = true; message = ''; drawSheet();
  try {
    const out = await ai.ready.json(ask(topic, ai.level) + '\n\nReply with only JSON: {"name": "category name, 24 characters at most", "pairs": [["word", "similar word"]]}. Start every word with one fitting emoji and a space, like "🐶 Dog".');
    const seen = new Set(), pairs = (Array.isArray(out?.pairs) ? out.pairs : []).filter(Array.isArray).map(x => [clean(x[0]), clean(x[1])])
      .filter(([a, b]) => { const k = [a, b].map(t => E.card(t).word.toLowerCase()); if (!a || !b || k[0] === k[1] || k.some(t => seen.has(t))) return false; k.forEach(t => seen.add(t)); return true; }).slice(0, 20);
    if (pairs.length < 4) throw { code: 'thin' };
    addPack(clean(out.name) || topic, pairs.map(x => x.join('|')));
    ai.busy = false; row = 'cats'; if (sheet.open) closeSheet(); else render();
  } catch (e) {
    ai.busy = false;
    message = e?.code === 'not_granted' ? 'Claude needs your OK to write words here. Try again and allow it, or type your own below.' : e?.code === 'rate_limited' ? 'You’ve reached a Claude limit for now. Try later, or type your own below.' : 'That didn’t work. Try again, or describe the topic another way.';
    if (sheet.open) { drawSheet(); const t = $('topic'); if (t && !t.value) t.value = topic; }
  }
}
const helpSheet = () => `<div class="sheet"><div class="top"><h2>How to play</h2><button class="link" data-act="close">Close</button></div>
  <ol class="how"><li>${one(egg(40, 0))}<div><h3>Look at your card</h3><p>Everyone sees the same secret word, except the impostor.</p></div></li>
  <li>${one(egg(40, 7))}<div><h3>Give one word</h3><p>Prove you know the secret. Too obvious, and the impostor works it out.</p></div></li>
  <li>${one(potato(40))}<div><h3>Point at the potato</h3><p>Vote together. Catch the impostor and everyone else scores 1. Miss, and the impostor scores 2.</p></div></li></ol>
  <p class="note">A caught impostor can still earn 1 point by naming the secret word. You need 3 to 20 players.</p></div>`;
let drawn = '';
const drawSheet = () => { const y = sheet.scrollTop, t = $('packname')?.value, w = $('packwords')?.value, q = $('topic')?.value; { const html = '<i class="grab"></i>' + { host: hostSheet, words: wordsSheet, help: helpSheet }[view](); if (sheet.open && drawn === view) Feel.morph(sheet, html); else sheet.innerHTML = html; drawn = view; } if (t && $('packname')) $('packname').value = t; if (w && $('packwords')) $('packwords').value = w; if (q && $('topic')) $('topic').value = q; sheet.scrollTop = y; };
const openSheet = v => { view = v; message = ''; confirming = ''; drawSheet(); sheet.scrollTop = 0; Feel.open(sheet); };
const closeSheet = () => { Feel.close(sheet); };
Feel.drag(sheet, () => closeSheet());
sheet.addEventListener('close', () => { unlocked = false; confirming = ''; message = ''; render(); });
const twice = (key, fn) => { if (confirming === key) { confirming = ''; fn(); } else confirming = key; };

// ---- clock ----
function beep() {
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
  try { [0, .25, .5].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 660; g.gain.value = .15; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .15); }); } catch {}
}
let audio = null;
const wake = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch {} }; // phones only allow sound after a tap
function clock() {
  clearInterval(tick);
  if (G || S.screen !== 'talk' || !S.end) return;
  tick = setInterval(() => {
    const s = left(), c = $('clock'); if (c) { c.textContent = s ? mmss(s) : 'Time!'; c.classList.toggle('out', !s); $('ring').style.strokeDashoffset = ringAt(); }
    if (!s) { clearInterval(tick); S.end = 0; S.left = 0; save(); beep(); const b = document.querySelector('[data-act=pause]'); if (b) b.textContent = 'Start clock'; }
  }, 250);
}

// ---- actions ----
const toggle = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
const act = {
  row: v => { row = row === v ? '' : v; },
  keep: () => { notice = Saved.save([{ name: '', people: S.players.map(p => p.name) }]) ? 'Saved on this phone, for both games.' : 'Couldn’t save on this phone.'; },
  clear: () => twice('clear', clearGame),
  use: v => { const g = Saved.list()[+v]; if (!g) return; const on = () => { S.players = Saved.names(Saved.people(g)).map(n => ({ id: id(), name: n, score: 0 })); row = ''; clearGame(); notice = ''; }; if (S.players.some(p => p.score)) twice('use' + v, on); else { confirming = ''; on(); } },
  forget: v => twice('forget' + v, () => Saved.drop(+v)),
  drop: v => { S.players = S.players.filter(p => p.id !== v); }, mode: v => { S.mode = v; }, k: v => { S.k = +v; }, clue: v => { S.clue = v; }, timer: v => { S.timer = +v; },
  cat: v => { if (PACKS.some(p => p.id === v)) S.cats = toggle(S.cats, v); else S.ownOn = toggle(S.ownOn, v); },
  all: () => { S.cats = PACKS.map(p => p.id); S.ownOn = S.own.map(p => p.id); }, nocats: () => { S.cats = []; S.ownOn = []; },
  accuse: v => { const k = deal().impostors.length; S.accused = toggle(S.accused, +v); if (S.accused.length > k) S.accused.shift(); },
  iam: v => { S.me = +v; }, notme: () => { S.me = null; up = false; },
  guess: v => { const d = deal(), i = d.impostors.filter(i => S.accused.includes(i)).find(i => !S.guessed.some(g => g[0] === i)); if (i !== undefined) S.guessed.push([i, v === '1']); },
  pause: () => { if (S.end) { S.left = left(); S.end = 0; } else S.end = Date.now() + (S.left || 30) * 1000; },
  more: () => { if (S.end) S.end += 30000; else S.left += 30; },
  gme: v => { G.me = +v; up = false; }, gnotme: () => { G.me = null; G.picked = true; up = false; }, gstep: v => { G.round = Math.max(1, G.round + +v); up = false; confirming = ''; },
  gshow: () => twice('gshow', () => { G.shown = true; up = false; }), gnext: () => { G.round++; G.shown = false; up = false; },
  leave: () => { Live.stop(); G = null; up = false; store.set(GUEST, null); try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
};
const free = { // these draw the page themselves
  start, next: () => next(), lobby: () => go('lobby'), mine: () => go('mine'), vote: () => { if (S.end) { S.left = left(); } go('vote', { end: 0 }); }, talkmore: () => go('talk'), reveal: () => go('verdict', { turn: 0 }), setup: () => { sheet.open && closeSheet(); go('setup'); },
  talk: () => go('talk', { left: S.cfg.timer, end: S.cfg.timer ? Date.now() + S.cfg.timer * 1000 : 0 }),
  flip: () => { if (S.screen === 'verdict' && !G) return up ? null : flip(S.accused[S.turn], () => { $('pass').disabled = false; }, truth); if (G) return flip(G.me, () => {}); if (S.screen === 'mine') return flip(S.me, () => {}); flip(S.turn, () => { $('pass').disabled = false; }); },
  pass: () => { if (busy) return; const on = () => S.turn + 1 < S.cfg.names.length ? go('deal', { turn: S.turn + 1 }) : free.talk(); if (up) { $('pass').disabled = true; flip(S.turn, () => {}); setTimeout(() => $('slot')?.classList.add('gone'), 430); setTimeout(on, 660); } else on(); },
  host: () => openSheet('host'), words: () => openSheet('words'), help: () => openSheet('help'), close: closeSheet, result: () => go('result'), accused: () => go('verdict', { turn: S.turn + 1 }),
  copyask: async b => { try { await navigator.clipboard.writeText(ask('PUT YOUR TOPIC HERE', 'everyone') + '\n\nReply with one pair per line, written like: Lake|Pool'); b.textContent = 'Copied. Paste Claude’s answer above'; } catch { b.textContent = 'Your browser blocked copying'; } },
  copy: async b => { const f = $('share'); try { await navigator.clipboard.writeText(f.value); b.textContent = 'Copied'; } catch { f.focus(); f.select(); f.setSelectionRange(0, 99999); b.textContent = 'Now press Copy'; } },
  send: async () => { try { await navigator.share({ title: 'Impostor', text: 'Join our Impostor game', url: $('share').value }); } catch {} }
};
const admin = {
  level: v => { ai.level = v; },
  skip: () => { closeSheet(); next(); }, peek: () => { confirming = confirming === 'peek' ? 'peeked' : 'peek'; },
  pt: v => { const [i, n] = v.split(':'); S.players.find(p => p.id === i).score += +n; }, zero: () => twice('zero', () => S.players.forEach(p => { p.score = 0; })),
  delpack: v => twice('delpack' + v, () => { S.own = S.own.filter(p => p.id !== v); S.ownOn = S.ownOn.filter(x => x !== v); }), unpin: () => { S.pin = ''; },
  wipe: () => twice('wipe', () => { S = starting(); closeSheet(); render(); }),
  wash: () => twice('wash', () => { closeSheet(); clearGame(); })
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, v = b.dataset.v; wake();
  if (free[a]) return void free[a](b);
  if (admin[a]) { message = ''; if (a !== 'peek' && confirming.startsWith('peek')) confirming = ''; admin[a](v); save(); if (sheet.open) drawSheet(); return; }
  if (act[a]) { message = ''; notice = ''; const same = `[data-act="${a}"]` + (v === undefined ? '' : `[data-v="${CSS.escape(v)}"]`); act[a](v); render(); app.querySelector(same)?.focus({ preventScroll: true }); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); message = '';
  const val = i => $(i).value.trim().replace(/\s+/g, ' ');
  const f = e.target.dataset.form;
  if (f === 'player') {
    const n = val('player'); if (!n) return;
    if (S.players.length >= 20) nameError = 'That’s the limit: 20 players.';
    else if (S.players.some(p => p.name.toLowerCase() === n.toLowerCase())) nameError = `Someone is already called ${n}. Add an initial.`;
    else { S.players.push({ id: id(), name: n, score: 0 }); $('player').value = ''; }
    render(); $('player').focus({ preventScroll: true });
  } else if (f === 'join') join($('join').value);
  else if (f === 'pin') { if (/^\d{4}$/.test(val('pin'))) { S.pin = val('pin'); unlocked = true; } else message = 'Pick exactly 4 digits.'; save(); drawSheet(); }
  else if (f === 'unlock') { if (val('unlock') === S.pin) unlocked = true; else message = 'That’s not the code.'; drawSheet(); }
  else if (f === 'pack') {
    const name = val('packname'), words = [...new Set($('packwords').value.split('\n').map(l => l.split('|').map(clean).filter(Boolean).slice(0, 2).join('|')).filter(Boolean))];
    if (!name) message = 'Give the category a name.'; else if (words.length < 4) message = 'Add at least 4 different words, one per line.';
    else { addPack(name, words); row = 'cats'; return closeSheet(); }
    drawSheet();
  } else if (f === 'ai') { const t = val('topic'); if (!t) $('topic').focus(); else if (!ai.busy) writeWords(t); }
});
addEventListener('hashchange', () => join(location.hash, true));

let shownAt = '', was = ''; const ORDER = ['setup', 'lobby', 'mine', 'deal', 'talk', 'vote', 'verdict', 'result'];
const screens = { setup, deal: dealing, lobby, mine, talk, vote, verdict, result };
function render() {
  if (!G && S.screen !== 'setup' && !S.cfg) S.screen = 'setup';
  up = false; busy = false;
  const phase = G ? (G.shown ? 'result' : G.room && ['talk', 'vote'].includes(G.phase) ? G.phase : 'deal') : ({ mine: 'deal', verdict: 'deal' })[S.screen] || S.screen;
  if (document.body.dataset.phase !== phase) document.body.dataset.phase = phase;
  const html = G ? guest() : (screens[S.screen] || setup)(), at = [G ? 'g' : S.screen, G ? [G.room, !G.cfg, G.gone, G.me, G.round, G.shown, G.phase] : [S.turn, S.round, S.me, !S.gain && S.guessed.length]].join();
  if (at === shownAt) Feel.morph(app, html); else { const o = ORDER.indexOf(S.screen) - ORDER.indexOf(was); Feel.swap(app, html, shownAt === '' ? '' : phase === 'deal' ? 'fade' : o < 0 && !G ? 'back' : 'next'); }
  shownAt = at; was = S.screen;
  nameError = '';
  save(); clock(); tellAll();
}
function boot(d) {
  if (d?.S) { S = { ...fresh(), ...d.S }; G = d.G || null; }
  if (S.screen === 'talk' && S.end && !left()) { S.end = 0; S.left = 0; }
  if (!join(location.hash, true)) { const g = store.get(GUEST); if (!hosted() && !G && g?.cfg) G = g; render(); }
}
window.claude?.use?.('sample').then(x => { ai.ready = x; if (x && !up && !G && S.screen === 'setup' && !sheet.open && document.activeElement?.tagName !== 'INPUT') render(); }).catch(() => {}); // only inside Claude
Live.onstate(() => { if (G && G.room && !up && !busy) render(); });
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
