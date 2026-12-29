const HOW = `<section><details id="d-how"><summary>How does this work?</summary><p>One crew secretly picks the next place. Everyone else guesses where.</p><p>You go, have a drink of any kind, then rate the place.</p><p>The best places make the list. The rest are beneath us.</p></details></section>`;

// ── Screens ──
const PIC = {
  glass: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 10h44c0 18-9 27-22 27S8 28 8 10z" fill="#1d1204"/><path d="M11 19h38c-2 10-9 15-19 15s-17-5-19-15z" fill="#ffe39a"/><path d="M11 19h38c-.5 2.500-1.300 4.700-2.400 6.500-11 3-22 2-34-2.500z" fill="#fff6d8"/><path d="M30 37v14M18 53h24" stroke="#1d1204" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="27" r="2" fill="#c98a2b"/><circle cx="33" cy="30" r="2.500" fill="#c98a2b"/><circle cx="38" cy="25" r="1.600" fill="#c98a2b"/></svg>',
  egg: '<svg viewBox="0 0 60 60" aria-hidden="true"><defs><radialGradient id="p-e" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f4eefc"/><stop offset="1" stop-color="#b9a6d8"/></radialGradient><radialGradient id="p-p" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#e8b270"/><stop offset=".55" stop-color="#c98a4a"/><stop offset="1" stop-color="#7d4a1c"/></radialGradient></defs><ellipse cx="15" cy="30" rx="11" ry="15" fill="url(#p-e)"/><ellipse cx="45" cy="30" rx="11" ry="15" fill="url(#p-e)"/><path d="M30 8c9 0 13 11 12 22S37 48 30 48 18 41 18 30 21 8 30 8z" fill="url(#p-p)"/><circle cx="26" cy="26" r="2.400" fill="#2b0f36"/><circle cx="35" cy="26" r="2.400" fill="#2b0f36"/><circle cx="26.800" cy="25.200" r=".8" fill="#fff"/><circle cx="35.800" cy="25.200" r=".8" fill="#fff"/><path d="M27 33q4 3 7 0" stroke="#2b0f36" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M2 40h56l-5 14H7z" fill="#ffc933"/><path d="M2 40h56l-1.200 3.500H3.200z" fill="#ffe08a"/></svg>',
  lamp: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 54V24l22-15 22 15v30z" fill="#1d1204"/><path d="M15 30h13v12H15z" fill="#fff6d8"/><path d="M34 30h12v24H34z" fill="#ffe39a"/><path d="M11 24h38l3 6H8z" fill="#c98a2b"/><circle cx="43" cy="43" r="1.500" fill="#1d1204"/></svg>'
};
const sign = (html, cls = '') => `<section class="sign ${cls}"><svg class="bulbs" aria-hidden="true"><rect width="100%" height="100%" rx="17"/></svg>${html}</section>`;
let door = false; // false: choose a game. true: the night-out start page.
function games() {
  const tile = (tag, cls, art, t, sub) => `<${tag} class="tile ${cls}">${art}<span><b>${t}</b><small>${sub}</small></span>${I('next')}</${tag.split(' ')[0]}>`, back = mem.get('last');
  return `<h2>${back ? 'Welcome back' : 'What are we playing?'}</h2>${back ? tile('button data-a="resume"', 'gold', PIC.lamp, 'Return to your night', 'Pick up where you left off') : ''}${tile('button data-a="nightout"', back ? 'dim' : 'gold', PIC.glass, 'A night out', 'Secret stops with friends')}${tile('a href="impostor/"', 'fun', PIC.egg, 'Family time', 'Impostor: spot the faker')}${back ? `<div class="mid forget">${B('ask', 'Clear the last night', 'plain', 'forget')}</div>` : ''}`;
}
function start() {
  if (!door && !framed) return games();
  const db = mem.get('db') || '', on = DEFAULT_DB || framed;
  return `${framed || !Saved.list().length ? '' : `<section><h2>Your crews</h2><p class="soft">Tap one to start a night with them right now.</p><div class="cells">${crewCells('usecrews')}</div></section>`}${framed ? '' : `<section class="bare"><h2>Book a night</h2><p class="soft">Answer a few questions once. The crews, guests and first stop are saved, ready to load.</p>${B('book', mem.get('draft') ? 'Finish your booking' : 'Start the interview', 'go')}<div class="mid">${B('sharebook', 'Send the interview to someone', 'plain')}</div></section>${(mem.get('bookings') || []).length ? `<section><h2>Your bookings</h2><div class="cells">${mem.get('bookings').map(b => cell('finest', esc(b.title), esc(b.sub), 'openplan', b.hash)).join('')}</div></section>` : ''}`}<section>${framed ? '' : '<details id="d-quick"><summary>Quick start without a booking</summary>'}<p class="soft">You set it up once. Everyone else just opens your link.</p>
  ${F('n-me', 'Your name', 'Capn')}
  ${Array.from({ length: crewCount }, (_, i) => F('n-c' + i, i ? `Crew ${i + 1}` : 'Crew 1, picks the first stop', i ? 'The home team' : 'The out-of-towners')).join('')}
  ${crewCount < 6 ? B('addcrew', 'Add another crew', 'plain') : ''}
  <label for="n-mine">Your crew</label><select id="n-mine">${Array.from({ length: crewCount }, (_, i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>Crew ${i + 1}</option>`).join('')}</select>
  ${on ? '' : F('n-db', 'Firebase database address', 'https://your-project-default-rtdb.firebaseio.com', db, 'inputmode="url" maxlength="200"')}
  ${framed ? '' : B('create', 'Start and get the link', 'go')}
  ${(mem.get('practice') || {}).crews ? B('contpractice', 'Continue the practice game', 'plain') : ''}${B('practice', framed ? 'Try it on this phone' : 'Practice first, on this phone only', framed ? 'go' : 'plain')}
  ${framed ? '<p class="small soft">This is the practice copy. It stays on this phone and doesn’t sync.</p>' : '</details>'}</section>${mem.get('admin') && !framed ? `<p class="mid"><a class="soft" href="#admin">Places admin</a></p>` : ''}`;
}
function join() {
  return `<section>${S.crews ? sack() : ''}<h2 class="mid">${S.crews ? 'Your presence is requested' : loaded ? 'Nothing here yet' : 'Finding the party…'}</h2>
  ${link === 'denied' ? '<p>The database is refusing this page. Whoever set it up needs to publish the rules.</p>' : !S.crews ? `<p class="soft">${loaded ? 'This link has no night behind it. Ask for a fresh one.' : 'One moment. This can take longer on weak signal.'}</p>` : `<p class="soft mid">${S.when ? `<b>${esc(whenText(S.when))}</b><br>` : ''}${S.line ? esc(S.line) : 'Flower City. Flour City. Only the finest.<br>Black tie optional, ugly sweater welcome.'}</p>${(() => { const inv = Object.entries(S.players || {}).filter(([, p]) => p.wait); return inv.length ? `<h3 class="mid" style="margin-top:18px">Tap your name</h3>${inv.map(([id, p]) => B('iam', esc(p.name), 'pick on', id)).join('')}<h3 class="mid" style="margin-top:28px">Not listed?</h3>` : ''; })()}${F('j-me', '1. Type your first name', 'First name')}
  <p style="font-weight:600;margin-top:18px">2. Tap who you’re with</p>${G.crews(S).filter(c => c.id !== 'away').map(c => B('join', esc(c.name), 'pick on', c.id)).join('')}${B('join', 'I’m far away, playing along', 'pick', 'away')}<p class="small soft">That’s it. No account, no app.</p>`}</section>${S.crews ? `<section><details id="d-iam"><summary>Already playing? Find your name</summary>${Object.entries(S.players || {}).filter(([, p]) => !p.wait).map(([id, p]) => B('iam', esc(p.name), 'pick', id)).join('')}</details></section>${HOW}` : ''}`;
}

function reveal(n) {
  const st = G.stop(S, n), gs = G.guesses(S, n), h = G.hop(S, n);
  if (!gs.length && !h) return '';
  return `<section><h3>How the guessing went</h3><ul class="list">${gs.map(g => `<li><span>${esc(g.name)} said <b>${esc(g.text)}</b></span>${away() ? `<span class="tag ${g.right ? 'y' : ''}">${g.right ? 'Got it' : 'Nope'}</span>` : B('right', g.right ? 'Got it' : 'Nope', g.right ? 'on' : '', g.pid)}</li>`).join('') || '<li><span class="soft">No guesses this time.</span></li>'}</ul>
  ${h ? `<p class="soft">${h.drive ? (h.ok ? `Close pick by the map: +${G.PTS.hop} for ${esc(names(n))}.` : 'Longer drive, no bonus.') : h.min ? `Got here in ${h.min} min. ${h.ok ? `Close pick: +${G.PTS.hop} for ${esc(names(n))}.` : 'No close-pick bonus.'}` : ''}</p>` : ''}</section>`;
}

function tonight() {
  if (S.over) return finale();
  const n = G.now(S), st = G.stop(S, n), stage = G.stage(S, n), pk = G.picker(S, n), mine = me().crew === (pk || {}).id, who = esc(names(n)), first = n === 1, peeked = !!(st.peek || {})[pid], run = mine || helping === n;
  const gs = G.guesses(S, n), myG = ((S.guesses || {})['s' + n] || {})[pid]; let h = '';
  // One crew runs each stop. Everyone else sees who they are waiting on.
  const lead = (html, wait) => away() ? '' : run ? html : `<p class="mid soft wait">${wait}<br>${B('helper', 'Do it for them', 'plain')}</p>`;
  if (stage === 'plan') h = run ? `${sign(`<h2>${mine ? `Stop ${n} is yours` : `Picking stop ${n} for ${who}`}</h2><p>Pick a place and keep it secret. Nobody sees it until you arrive.</p>`)}${pickForm({}, B('seal', 'Lock in our secret place', 'go'))}`
    : `${sign(`<h2>${who} ${/s$/i.test(names(n)) ? 'are' : 'is'} choosing stop ${n}</h2><p>Nothing for you to do. Look distinguished.</p>`)}${away() ? `<section><h3>Here with the group?</h3><p class="soft">Tap your crew to join in.</p>${G.crews(S).filter(c => c.id !== 'away').map(c => B('imhere', esc(c.name), 'pick', c.id)).join('')}</section>` : `<section><h3>Is it really your turn?</h3>${B('claim', 'My crew is picking this one', 'go')}${B('helper', 'Do it for them', 'pick')}</section>`}`;
  if (stage === 'guess') { const go = lead(first ? `<section><h3>Everyone here?</h3>${B('arrive', 'We’re all here, reveal it', 'go')}</section>` : `<section><h3>Time to go? How are you getting there?</h3>${B('leave', I('walk') + 'Walking', 'pick on', 'walk')}${B('leave', I('car') + 'Uber, Lyft or cab', 'pick on', 'ride')}${B('leave', I('car') + 'Someone sober is driving, short trip', 'pick on', 'near')}${B('leave', I('car') + 'Someone sober is driving, longer trip', 'pick on', 'far')}<p class="soft small">Picking somewhere within ${S.hopMin || 15} minutes wins ${G.PTS.hop} points. For a drive, go by the map’s estimate. No rushing.</p></section>`, first ? `${who} will reveal it once everyone’s there.` : `${who} will tap when it’s time to go.`);
    h = `${sign(`<p>A hint from ${who}</p><h2>${st.hint ? `“${esc(st.hint)}”` : 'No hint. How mysterious.'}</h2>`)}
    ${mine && !editing ? go : ''}${mine && editing ? pickForm(st, B('savepick', 'Save changes', 'go')) : ''}<section class="${mine || peeked ? '' : 'bare ask'}">${mine ? `<h3>Your secret place</h3>${rideTo(st)}${(placeOf(st.place) || {}).note ? `<p class="heads">${esc(placeOf(st.place).note)}</p>` : ''}${editing ? '' : B('editpick', st.addr ? 'Change it' : 'Add the address', st.addr ? 'plain' : '')}<p class="soft">${gs.length} ${gs.length === 1 ? 'guess' : 'guesses'} in. If nobody gets it, you win ${G.PTS.stumped} points. Reveal nothing.</p>` : peeked ? `<h3>You’ve seen it. Say nothing.</h3>${rideTo(st)}<p class="soft">${myG ? `Your guess stays: ${esc(myG)}.` : 'No guess for you this round.'}</p>` : `${F('g-t', 'Where are we headed?', 'Name of the place', myG || '')}${B('guess', myG ? 'Change my guess' : 'Send my guess', myG ? 'wide' : 'go')}<p class="mid soft">${myG ? `<span class="ok">${I('check')}You said ${esc(myG)}.</span> ` : ''}Get it right and your crew wins ${G.PTS.guess} points</p>${away() ? '' : `<div class="mid">${B('peek', 'I need the address. Ends my guessing', 'plain')}</div>`}`}</section>${mine && !editing ? '' : go}`; }
  if (stage === 'travel') h = `${sign(`<h2>Your carriage awaits</h2><p>${esc(MODES[st.mode] || '')}. Guessing is closed. Get your coats and pay the tab.</p>`)}${away() ? '<section><p>They’re between stops. Good time to send an idea for when they land.</p></section>' : `<section>${mine || peeked ? rideTo(st) : B('peek', 'Show me the address')}</section>`}${lead(B('arrive', 'We’ve arrived, reveal it', 'go'), `${who} will reveal it when you arrive.`)}`;
  if (stage === 'here') h = `${sign(`<p>Welcome to stop ${n}</p><h2>${esc(st.pick)}</h2><p>Order something. Anything counts, zero-proof too. Then phones away and pinkies up.</p>`, 'reveal')}${lead(`<section><h3>Finishing up?</h3>${B('stage', 'Time to rate it', 'go', 'vote')}</section>`, `${who} will start the ratings when you’re finishing up.`)}${tonightHere(st)}${reveal(n)}${away() ? '' : `<section><details id="d-late"><summary>Still on your way? Get the address</summary>${rideTo(st)}</details></section>`}`;
  if (stage === 'vote') {
    const r = ((S.ratings || {})['s' + n] || {})[pid] || {}, all = out(), inn = all.filter(([p]) => G.CATS.every(c => (((S.ratings || {})['s' + n] || {})[p] || {})[c])).length, full = G.CATS.every(c => r[c]), left = G.CATS.filter(c => !r[c]).length;
    h = sign(`<h2>${esc(st.pick)}: was it the finest?</h2><p>${inn} of ${all.length} votes in</p>`) + (away() ? '<section><p>Only people in the room rate the room. Result coming up.</p></section>'
      : `<section class="rate"><p class="soft">Tap one number in each row</p>${G.CATS.map(c => `<h3 style="margin-top:14px">${FUN[c]}</h3><div class="five" role="group" aria-label="${FUN[c]}">${[1, 2, 3, 4, 5].map(v => `<button data-a="rate" data-v="${c}:${v}" class="${r[c] === v ? 'on' : ''}" aria-pressed="${r[c] === v}">${v}</button>`).join('')}</div>`).join('')}<div class="ends small soft"><span>1 is ghastly</span><span>5 is the finest</span></div></section>
      ${full ? `<section class="dark"><h2>Thank you. Phones away.</h2><p class="soft">Your vote is saved.${inn < all.length ? ` Waiting on ${all.length - inn}.` : ''}</p></section>` : left < 4 ? `<p class="mid soft">${left} more to tap</p>` : ''}${lead(B('close', inn < all.length ? `Finish with ${inn} of ${all.length} votes` : 'Everyone’s voted. See the score', 'go', n), `${who} will show the score when everyone’s voted.`)}`);
  }
  const last = n > 1 && stage === 'plan' && G.rating(S, n - 1);
  const on = G.ideas(S).filter(i => i.state === 'on');
  return gameCard() + (last ? `<section class="scored"><b class="score" data-count="${last.score.toFixed(1)}" data-n="${n - 1}">${last.score.toFixed(1)}</b><span><b>${esc(G.stop(S, n - 1).pick)}</b><br><span class="soft small">out of 10, stop ${n - 1}</span></span></section>` : '') + h
    + (away() ? '' : S.game ? '' : `<section class="bare">${B('sheet', I('dice') + 'Add a game', 'pick', 'games')}</section>`) + (on.length ? `<section><h3>Happening now</h3><ul class="list">${on.map(i => `<li><span>${esc(i.text)} <span class="soft small">from ${esc(i.by)}</span></span>${away() ? '' : B('idea', 'Done', '', i.id + ':done')}</li>`).join('')}</ul></section>` : '') + toasts();
}
// A game inside the night. Impostor opens with the right people in it; anything else is just named.
// Trivia and the like, when the place we just reached has one tonight.
function tonightHere(st) {
  const p = placeOf(st.place), on = p ? eventsOn(p) : []; return on.length ? `<section><h3>On tonight at ${esc(p.name)}</h3>${on.map(e => `<p>${esc(eventText(e))}</p>`).join('')}</section>` : '';
}
function gameCard() {
  const g = S.game; if (!g || away()) return '';
  return `<section class="game" data-k="game">${g.k === 'impostor' ? `<button data-a="playgame" class="tile fun">${PIC.egg}<span><b>Impostor is on</b><small>${g.host === pid ? 'You’re running it. Tap to open' : `${esc(g.by)} started it. Tap to play`}</small></span>${I('next')}</button>` : `<h2>${esc(g.name)} is on</h2>${gameOf(g.gid) ? `<p>${esc(gameOf(g.gid).how)}</p>` : ''}<p class="soft">${esc(g.by)} added it. The winning crew gets ${G.PTS.game} points.</p>`}${B('sheet', 'We’re done. Who won?', 'wide', 'won')}</section>`;
}
function toasts() {
  const t = Object.values(S.toasts || {}).sort((a, b) => b.at - a.at).slice(0, 5);
  return `<section>${t.length ? `<h3>Toasts</h3><ul class="list" style="margin-bottom:8px">${t.map(x => `<li><span>“${esc(x.text)}” <span class="soft small">${esc(x.by)}</span></span></li>`).join('')}</ul>` : ''}<details id="d-toast"><summary>Raise a toast</summary>${F('t-t', 'Everyone sees this', 'To the ones who drove four hours')}<div style="margin-top:10px">${B('toast', 'Send it')}</div></details></section>`;
}
function ideasTab() {
  const all = G.ideas(S), li = i => `<li><span>${esc(i.text)}<br><span class="soft small">${esc(i.by)}, ${i.state === 'open' ? `${i.up} yes, ${i.down} no` : i.state === 'on' ? 'voted in' : 'done, +' + G.PTS.idea}</span></span>${i.state === 'open' ? `<button class="fix ${((i.votes || {})[pid]) > 0 ? 'on' : ''}" data-a="vote" data-v="${esc(i.id)}:1">Yes</button><button class="fix ${((i.votes || {})[pid]) < 0 ? 'on' : ''}" data-a="vote" data-v="${esc(i.id)}:-1">No</button>` : i.state === 'on' && !away() ? B('idea', 'Done', 'fix', i.id + ':done') + B('idea', 'Drop', 'fix', i.id + ':off') : ''}</li>`;
  const grp = (s, t) => { const x = all.filter(i => i.state === s); return x.length ? `<section><h3>${t}</h3><ul class="list">${x.map(li).join('')}</ul></section>` : ''; };
  return `<h2>Got an idea?</h2><p class="soft">Suggest something for the group to do. If enough people say yes, it’s happening.</p><section>${F('i-t', 'Your idea', 'Everyone orders in a posh accent')}<div class="row" style="margin-top:10px">${B('addidea', 'Ask everyone', 'on')}${B('spark', 'Think of one for me')}</div></section>${grp('on', 'Happening now')}${grp('open', 'Up for a vote')}${grp('done', 'Done')}${all.length ? '' : '<p class="soft">Nothing yet. First idea gets the attention.</p>'}`;
}
function finestList() {
  const r = G.ranking(S);
  return r.length ? r.map(x => `<section class="${x.verdict === 'finest' ? 'hot' : ''}"><div class="row"><h3 style="flex:1">${esc(x.name)}</h3><span class="num fix">${x.score.toFixed(1)}</span></div><p class="small">Fun ${x.fun.toFixed(1)}, venue ${x.venue.toFixed(1)}, drink ${x.drink.toFixed(1)}, finest ${x.finest.toFixed(1)}</p><p class="small">${x.verdict === 'finest' ? '<b>Only the finest</b>' : x.verdict === 'out' ? '<b>Beneath us. Off the list</b>' : 'Waiting on the line'}, picked by ${esc((x.crew || {}).name)}</p>${G.stop(S, x.n).addr ? `<p class="small"><a href="${esc(maps(G.stop(S, x.n)))}" target="_blank" rel="noopener">${esc(G.stop(S, x.n).addr)}</a></p>` : ''}</section>`).join('') : '<p class="soft">Rated stops land here, best first.</p>';
}
function lineCard() {
  const l = G.line(S), m = (S.lines || {})[pid];
  return `<section class="dark"><h3>How fine is fine enough?</h3><p>${l ? `Right now a place needs <b class="num">${l.at.toFixed(1)}</b> to stay on the list. That’s the middle of ${l.votes} ${l.votes === 1 ? 'vote' : 'votes'}.` : 'What score does a place need to earn a return visit? Everyone picks, the middle answer wins.'}</p>${away() ? '' : `<div class="five">${[5, 6, 7, 8, 9].map(v => `<button data-a="line" data-v="${v}" class="${m === v ? 'on' : ''}" aria-pressed="${m === v}">${v}</button>`).join('')}</div>`}</section>`;
}
const finestTab = () => `<h2>The finest list</h2><p class="soft">Scores are out of 10. “Only the finest” counts double.</p>${finestList()}${lineCard()}${G.ranking(S).length ? B('copyres', I('share') + 'Share the results') : ''}`;
function board() {
  const p = G.points(S);
  return G.crews(S).map(c => ({ ...c, pts: p.totals[c.id] })).sort((a, b) => b.pts - a.pts);
}
function finale() {
  const b = board(), top = b.filter(c => c.pts === b[0].pts).map(c => c.name).join(' and '), r = G.ranking(S)[0];
  return `${gameCard()}${sign(`${r ? `<b class="score" data-count="${r.score.toFixed(1)}" data-n="end">${r.score.toFixed(1)}</b>` : ''}<h2>${r ? `${esc(r.name)} takes the night` : 'That’s the night'}</h2><p>Top of the points: ${esc(top)}</p>`, 'reveal')}${lineCard()}${finestList()}${B('copyres', I('share') + 'Share the results', 'go')}${!away() && isHost() ? B('ask', 'Play again with the same crews', 'wide', 'night') : ''}<p class="soft">Get everyone home safe: walk, ride or sober driver.</p>${toasts()}`;
}
function orderCard() {
  const n = G.now(S), m = G.max(S), edit = !away() && isHost(), cs = G.crews(S).filter(c => c.id !== 'away');
  if (S.over) return '';
  return `<section><h3>Who picks next</h3><ul class="list">${Array.from({ length: m - n + 1 }, (_, i) => n + i).map(k => { const c = G.picker(S, k) || {}; return `<li><span>Stop ${k}${k === n ? ' <span class="tag y">Now</span>' : ''}</span>${edit ? `<select id="o-${k}" data-c="pick${k}" aria-label="Who picks stop ${k}" style="width:66%;margin:0;padding-inline:10px;font-size:16px">${cs.map(x => `<option value="${esc(x.id)}"${x.id === c.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : `<b>${esc(c.name)}</b>`}</li>`; }).join('')}</ul></section>`;
}
function resetTools(n) {
  const people = Object.entries(S.players || {}).filter(([id]) => id !== pid);
  return `<div class="cells">${cell('undo', 'Undo one step', 'Goes back to the screen before', 'back')}${cell('x', `Redo stop ${n}`, 'Clears its place, guesses and ratings', 'ask', 'stop')}${cell('x', 'Clear the guesses', `Everyone guesses stop ${n} again`, 'ask', 'guesses')}${cell('x', 'Clear the ratings', `Everyone rates stop ${n} again`, 'ask', 'ratings')}</div>
  ${people.length ? `<label for="h-who">Fix a person</label><select id="h-who">${people.map(([id, p]) => `<option value="${esc(id)}">${esc(p.name)}, ${esc(crewName(p.crew))}</option>`).join('')}</select><label for="h-to">Move them to</label><select id="h-to">${G.crews(S).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select><div class="row" style="margin-top:8px">${B('moveperson', 'Move them')}${B('ask', 'Remove them', '', 'person')}</div>` : ''}
  <div class="cells" style="margin-top:18px">${cell('lock', S.lock && isHost() && S.lock === pid ? 'Host tools are locked to you' : 'Lock host tools to me', S.lock === pid ? 'Tap to share them again' : 'Nobody else can reset or run other crews’ stops', 'lock')}</div>`;
}
function crewsTab() {
  const p = G.points(S), who = c => Object.entries(S.players || {}).filter(([, x]) => x.crew === c).map(([id, x]) => x.wait ? `${x.name}, invited` : `${x.name}, ${titleOf(id)}`), n = G.now(S);
  return `<h2>Crews</h2><section><ul class="list">${board().map(c => `<li><span><b>${esc(c.name)}</b><br><span class="soft small">${who(c.id).map(esc).join('<br>') || 'Nobody yet'}</span></span><span class="num">${c.pts}</span></li>`).join('')}</ul>${p.log.length ? `<details><summary>Where the points came from</summary><ul class="list">${p.log.map(l => `<li><span>${esc(crewName(l.crew))}<br><span class="soft small">${esc(l.why)}</span></span><b>${l.pts > 0 ? '+' : ''}${l.pts}</b></li>`).join('')}</ul></details>` : ''}</section>
  ${away() ? '' : `<section><h3>This game</h3><div class="cells">${cell('save', 'Save these crews', 'For next time, in both games. Stays on this phone', 'savecrews')}${isHost() ? cell('x', 'Clear the game', 'Start fresh with the same crews, on every phone', 'ask', 'night') : ''}${isHost() && S.backup ? cell('undo', 'Bring back what was cleared', esc(`${S.backup.label}, by ${S.backup.by}`), 'ask', 'restore') : ''}</div></section>`}
  ${orderCard()}
  ${host ? `<section><h3>Bring people in</h3>${qr(shareLink())}<p class="soft">Scan it, or send the link. Works from anywhere.</p>${B('sharelink', I('share') + 'Invite people', 'go')}<div class="mid">${B('copylink', 'Copy the link', 'plain')}</div></section><section><details id="d-hs"><summary>Keep it on your Home Screen</summary><p>${apple ? 'In Safari, tap the Share button, then <b>Add to Home Screen</b>.' : 'In your browser’s menu, tap <b>Add to Home screen</b>.'} It opens full screen, like an app.</p><p class="soft">The first time, tap <b>Already playing?</b> and choose your name.</p></details></section>` : '<section><h3>Practice night</h3><p class="soft">This copy lives on this phone only.</p>' + B('quit', 'Clear it and start over') + '</section>'}
  ${away() || !isHost() ? '' : `<section class="tools"><h3>Host tools</h3><details id="d-run"><summary>Fix something</summary>
  <p class="soft">Changes hit every phone right away.</p>
  ${resetTools(n)}
  </details><details id="d-set"><summary>Change the night</summary><div style="margin-top:8px">${S.over ? B('reopen', 'Reopen the night') : B('end', 'End the night here')}</div>
  <label for="h-max">Number of stops</label><select id="h-max" data-c="max">${[1, 2, 3, 4, 5, 6].filter(x => x >= n).map(x => `<option${x === G.max(S) ? ' selected' : ''}>${x}</option>`).join('')}</select>
  <label for="h-need">Votes an idea needs</label><select id="h-need" data-c="need">${[1, 2, 3, 4, 5, 6].map(x => `<option${x === (S.need || 3) ? ' selected' : ''}>${x}</option>`).join('')}</select>
  <label for="h-hop">Close-pick limit, minutes</label><select id="h-hop" data-c="hopMin">${[10, 15, 20, 30].map(x => `<option${x === (S.hopMin || 15) ? ' selected' : ''}>${x}</option>`).join('')}</select>
  ${F('h-name', `Fix the name of stop ${n}`, 'Leave blank to keep it')}${B('rename', 'Save the name')}
  </details><details id="d-add"><summary>Points and crews</summary>
  <label for="h-ac">Give or take points</label><select id="h-ac">${G.crews(S).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>${F('h-why', 'What for?', 'Best toast of the night')}<div class="row" style="margin-top:8px">${B('adj', '+1', '', 1)}${B('adj', '+3', '', 3)}${B('adj', '−1', '', -1)}</div>
  ${F('h-new', 'Add a crew', 'Late arrivals')}${B('newcrew', 'Add them')}
  ${host ? `</details><details id="d-again"><summary>Use this night again</summary><p class="soft">Saves the crews, names and settings as a booking.</p>${B('savesetup', 'Save this setup')}` : ''}${host ? B('reload', 'Load the newest version on every phone', 'plain') : ''}</details></section>`}
  <section><details id="d-me"><summary>You’re ${esc(me().name)}, ${titleOf(pid)}</summary>${F('m-n', 'Name', '', me().name)}<label for="m-c">Crew</label><select id="m-c">${G.crews(S).map(c => `<option value="${esc(c.id)}"${c.id === me().crew ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select><div style="margin-top:10px">${B('saveme', 'Save')}</div></details><p class="small soft">Anyone with the link can see and change this night. Version ${VERSION}.</p>${host ? B('home', 'Back to the start page', 'plain') : ''}</section>`;
}
function qr(t) { const m = window.makeQR(t); if (!m) return ''; const n = m.length + 8; let d = ''; m.forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code for tonight's link" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`; }

