// ── Small helpers ──
const me = () => (S.players || {})[pid];
const crewName = id => ((S.crews || {})[id] || {}).name || 'Someone';
const away = () => (me() || {}).crew === 'away';
const isHost = () => !S.lock || S.lock === pid || !(S.players || {})[S.lock];
const out = () => Object.entries(S.players || {}).filter(([, p]) => p.crew !== 'away' && !p.wait);
const names = n => { const c = G.picker(S, n); return c ? c.name : 'Nobody'; };
function note(t) { $('note').textContent = t; $('note').hidden = false; $('note').classList.remove('in'); void $('note').offsetWidth; $('note').classList.add('in'); clearTimeout(noteT); noteT = setTimeout(() => { $('note').hidden = true; }, 3800); }
async function copy(t) { try { await navigator.clipboard.writeText(t); note('Copied.'); } catch { note('Couldn’t copy. Press and hold the text instead.'); } }
const IC = { dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', save: 'M6 4h12v16l-6-4.500L6 20z', next: 'M9 5l7 7-7 7', check: 'M5 12.500l4.500 4.500L19 7', up: 'M12 19V5M6 11l6-6 6 6', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', car: 'M4 16v-3l2-5.5A2 2 0 0 1 8 6h8a2 2 0 0 1 2 1.5L20 13v3M4 13h16M4 16h16v2.5h-3V16M7 16v2.5H4V16M7.5 10h9', map: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', msg: 'M4 5h16v11H10l-4.500 4V16H4z', phone: 'M6 3h3.500l1.500 5-2 1.500a12 12 0 0 0 5.500 5.500l1.500-2 5 1.500V18a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', plus: 'M12 5v14M5 12h14', share: 'M12 15V3M8 6.500L12 3l4 3.500M7 10H5v11h14V10h-2', x: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', walk: 'M13 4.500a1 1 0 1 0 0-.1zM12.500 8l-2 6 3.500 3 1 4.500M10.500 14l-3 6.500M12.500 8L8 10v3.500M12.500 8l3 3.500 3 .5', tonight: 'M6 4h12c0 6-2 9-6 9S6 10 6 4zM12 13v7M8 20h8', ideas: 'M9 17a6.500 6.500 0 1 1 6 0v1.500H9zM10 21.500h4', finest: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z', crews: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500' };
const I = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const B = (a, t, c = '', v = '') => `<button data-a="${a}" data-v="${esc(v)}" class="${c}">${t}</button>`;
const F = (id, l, ph = '', v = '', x = '') => `<label for="${id}">${l}</label><input id="${id}" placeholder="${esc(ph)}" value="${esc(v)}" autocomplete="off" maxlength="90" ${x}>`;
const val = id => ($(id) ? $(id).value.trim() : '');

// ── Getting there and getting home ──
const enc = encodeURIComponent, apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
const coords = st => typeof st.lat === 'number' && typeof st.lon === 'number';
// Each ride opens the phone's own app. The web address is only the backup.
function uber(st) {
  return 'uber://?action=setPickup&pickup=my_location' + (st ? (coords(st) ? `&dropoff[latitude]=${st.lat}&dropoff[longitude]=${st.lon}` : '') + `&dropoff[nickname]=${enc(st.pick || '')}&dropoff[formatted_address]=${enc(st.addr || st.pick || '')}` : '');
}
const lyft = st => 'lyft://ridetype?id=lyft' + (st && coords(st) ? `&destination[latitude]=${st.lat}&destination[longitude]=${st.lon}` : '');
const maps = st => { const d = enc([st.pick, st.addr].filter(Boolean).join(', ')); return apple ? 'maps://?daddr=' + d : 'https://www.google.com/maps/dir/?api=1&destination=' + d; };
const pin = st => 'https://maps.apple.com/?q=' + enc([st.pick, st.addr].filter(Boolean).join(', '));
const rideTo = (st, named) => `<p>${named ? '' : `<b>${esc(st.pick)}</b><br>`}${st.addr ? esc(st.addr) : '<span class="soft">No address yet.</span>'}</p>${B('sheet', I('car') + 'Get there', 'pick', 'go')}`;
const cleanTel = t => { const d = String(t || '').replace(/[^\d+]/g, ''); return d.replace(/\D/g, '').length >= 7 ? d : ''; };
function whereNow() { const n = G.now(S), k = G.after(S, n, 'here') ? n : n - 1; return k > 0 ? G.stop(S, k) : null; }
function pickupText() { const w = whereNow(); return `Can you come get us?${w && w.pick ? ` We’re at ${[w.pick, w.addr].filter(Boolean).join(', ')}. ${pin(w)}` : ''}`; }
const rideHome = () => B('sheet', I('car') + 'Ride home', 'home', 'home');
let asking = null, askWho = null, askAt = 1;
// Resets. Each one first keeps a copy of the night, so a mistaken reset can be brought back.
const KEEP = ['now', 'over', 'stops', 'guesses', 'ratings', 'ideas', 'lines', 'adj', 'toasts', 'players', 'game'];
const copyOf = label => ({ backup: { label, by: me().name, at: Date.now(), data: Object.fromEntries(KEEP.filter(k => S[k] !== undefined).map(k => [k, G.clone(S[k])])) } });
const ASK = {
  forget() { return { t: 'Clear it from this phone?', sub: 'The night stays for everyone else. You can get back in with its link.', yes: 'Yes, clear it', act() { mem.set('last', null); mem.set('last-state', null); render(true); note('Cleared.'); } }; },
  dropcrews() { const g = Saved.list()[askWho]; return { t: 'Remove these crews?', sub: g ? esc(Saved.title(g)) : '', yes: 'Yes, remove them', act() { Saved.drop(askWho); render(true); note('Removed.'); } }; },
  stop() { const n = G.now(S); return { t: `Redo stop ${n}?`, sub: 'Its place, guesses and ratings are cleared, and the same crew picks again.', yes: `Yes, redo stop ${n}`, do: () => ({ ...copyOf(`Stop ${n}`), over: null, ['stops/s' + n]: { crew: (G.picker(S, n) || {}).id || null }, ['guesses/s' + n]: null, ['ratings/s' + n]: null }) }; },
  guesses() { const n = G.now(S); return { t: 'Clear the guesses?', sub: `Everyone guesses stop ${n} again.`, yes: 'Yes, clear them', do: () => ({ ...copyOf(`Guesses for stop ${n}`), ['guesses/s' + n]: null, [`stops/s${n}/right`]: null, [`stops/s${n}/peek`]: null }) }; },
  ratings() { const n = G.now(S); return { t: 'Clear the ratings?', sub: `Everyone rates stop ${n} again.`, yes: 'Yes, clear them', do: () => ({ ...copyOf(`Ratings for stop ${n}`), ['ratings/s' + n]: null }) }; },
  night() { return { t: 'Clear the game?', sub: 'Every stop, guess, rating and point is cleared on every phone. Crews, people and ideas stay.', yes: 'Yes, clear it', do: () => {
    const s1 = G.stop(S, 1), o = { ...copyOf('The whole night'), now: 1, over: null, stops: null, guesses: null, ratings: null, lines: null, adj: null, game: null };
    if (s1.booked) { const { pick, addr, hint, lat, lon, crew, place, open } = s1; delete o.stops; for (let k = 2; k <= 6; k++) o['stops/s' + k] = null; o['stops/s1'] = JSON.parse(JSON.stringify({ pick, addr, hint, lat, lon, crew, place, open, booked: true, stage: 'guess' })); }
    for (const id in S.ideas || {}) for (const f of ['votes', 'on', 'off', 'done']) if (S.ideas[id][f] !== undefined) o[`ideas/${id}/${f}`] = null;
    for (const id in S.toasts || {}) if (!S.toasts[id].booked) o['toasts/' + id] = null; return o; } }; },
  restore() { const b = S.backup || {}; return { t: 'Bring it back?', sub: `The night goes back to how it was before this was cleared: ${esc(b.label)}. Anything done since then is replaced.`, yes: 'Yes, bring it back', do: () => { const o = { backup: null }; KEEP.forEach(k => { o[k] = (b.data || {})[k] === undefined ? null : G.clone(b.data[k]); }); o.players = { ...G.clone(S.players || {}), ...o.players }; return o; } }; },
  person() { const p = (S.players || {})[askWho] || {}; return { t: `Remove ${esc(p.name)}?`, sub: 'Their guesses and votes stop counting. They can join again with the link.', yes: 'Yes, remove them', do: () => ({ ...copyOf(`${p.name} removed`), ['players/' + askWho]: null }) }; }
};
let sheet = null, backup = null;
