// ── Places to go and games to play ──
// The places list is one file, checked by data/check.js. Point this at another address when the list becomes its own service.
const PLACES_URL = 'data/places.json', STALE = 60;
let PLACES = [], placesArea = '', loadedPlaces = false;
const gameOf = id => GAMES.find(g => g.id === id);
async function loadPlaces() {
  try { const r = await fetch(PLACES_URL); if (!r.ok) return; const d = await r.json(); placesArea = typeof d.area === 'string' ? d.area : ''; loadedPlaces = true; PLACES = (Array.isArray(d.places) ? d.places : []).filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name); if (PLACES.length) render(); runScout(); } catch {}
}
// A night runs past midnight, so the small hours still count as the day before.
// In the booking questions it is the day being booked, or no day at all until a date is set.
const nightAt = () => mode === 'book' ? D && D.when ? Date.parse(D.when) : NaN : Date.now();
const DAY = { mon: 'Mondays', tue: 'Tuesdays', wed: 'Wednesdays', thu: 'Thursdays', fri: 'Fridays', sat: 'Saturdays', sun: 'Sundays' };
const tonightDay = (at = nightAt()) => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(at - 4 * 36e5).getDay()];
const clockText = t => { const [h, m] = String(t).split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const eventsOn = (p, day = tonightDay()) => (Array.isArray(p.events) ? p.events : []).filter(e => e && e.day === day && gameOf(e.game)).sort((a, b) => String(a.start).localeCompare(b.start));
const isOld = e => !(Date.now() - Date.parse(e.checked) < STALE * 864e5);
// Old news, or a listing site instead of the place's own page, gets a nudge to call.
const callFirst = e => isOld(e) || e.via === 'other' ? ' (call first)' : '';
const eventText = e => `${gameOf(e.game).name} ${mode === 'book' ? 'that night' : 'tonight'}, ${clockText(e.start)}${callFirst(e)}`;
const otherNights = p => { const d = tonightDay(); return (p.events || []).filter(e => e && e.day !== d && DAY[e.day] && gameOf(e.game)).map(e => `${gameOf(e.game).name} ${DAY[e.day]}, ${clockText(e.start)}`); };
const placeAddr = p => [p.address, p.town, p.state].filter(Boolean).join(', ');
const placeOf = id => PLACES.find(p => p.id === id);
const flat = t => String(t || '').toLowerCase();
function findPlaces(t) {
  const words = flat(t).split(/\s+/).filter(Boolean), been = new Set(Object.values(S.stops || {}).filter(s => ['here', 'vote', 'done'].includes(s.stage)).map(s => s.place));
  return PLACES.filter(p => !been.has(p.id)).map(p => ({ p, on: eventsOn(p), text: flat([p.name, p.town, p.type, ...(p.games || []).map(g => (gameOf(g) || {}).name), ...(p.events || []).map(e => (gameOf(e.game) || {}).name)].join(' ')) }))
    .filter(x => words.every(w => x.text.includes(w))).sort((a, b) => !!b.on.length - !!a.on.length || a.p.name.localeCompare(b.p.name));
}
function placesSheet() {
  const all = findPlaces(val('p-q')), show = all.slice(0, 40);
  return bar('Our places', isHush(picking()) ? 'Only you can see what you choose.' : 'Pick one and everyone sees where to go.') + `<label for="p-q">Find one</label><input id="p-q" type="search" placeholder="Name, town or game" autocomplete="off" maxlength="60">${show.length ? `<div class="cells">${show.map(({ p, on }) => cell('map', esc(p.name), (on.length ? `<b class="ok">${on.map(e => esc(eventText(e))).join('<br>')}</b><br>` : '') + esc([p.town, ...(p.games || []).slice(0, 3).map(g => (gameOf(g) || {}).name)].filter(Boolean).join(', ')) + otherNights(p).map(x => '<br>' + esc(x)).join('') + (p.note ? `<br><span class="heads">${esc(p.note)}</span>` : ''), 'useplace', p.id)).join('')}</div>` : '<p class="soft">Nothing matches. Try a town or a game, or close this and type the place yourself.</p>'}${all.length > show.length ? `<p class="mid small soft">${all.length - show.length} more. Type to narrow it down.</p>` : ''}`;
}
// Games: what this place has comes first, then the ones that go anywhere.
function gamesSheet() {
  const w = whereNow(), p = w && placeOf(w.place), here = p ? [...new Set([...eventsOn(p).map(e => e.game), ...(p.games || [])])].map(gameOf).filter(Boolean) : [];
  const t = flat(val('x-game')).trim(), ids = new Set(here.map(g => g.id)), fit = g => !t || flat(g.name).includes(t);
  const row = g => cell('dice', esc(g.name), esc(g.needs ? `Needs: ${flat(g.needs)}` : g.how), 'startgame', g.id), on = id => { const e = p && eventsOn(p).find(x => x.game === id); return e ? `<br><b class="ok">${esc(eventText(e))}</b>` : ''; };
  const group = (id, title, list) => list.length ? t ? `<h3 style="margin:16px 4px 0">${title}</h3><div class="cells">${list.map(row).join('')}</div>` : `<details id="${id}"><summary>${title}</summary><div class="cells">${list.map(row).join('')}</div></details>` : '', rest = GAMES.filter(g => !ids.has(g.id) && fit(g)), kind = k => rest.filter(g => g.kind === k);
  return bar('Add a game', `The winning crew gets ${G.PTS.game} points.`) + `${F('x-game', 'Search, or type your own', 'Darts, cards, trivia')}${t ? B('startgame', 'Add this game', 'wide', '') : ''}${here.filter(fit).length ? `<h3 style="margin:18px 4px 0">At ${esc(p.name)}</h3><div class="cells">${here.filter(fit).map(g => row(g).replace('</small>', on(g.id) + '</small>')).join('')}</div>` : ''}
  ${!t || 'impostor'.includes(t) ? `<div class="cells">${cell('crews', 'Impostor', 'Secret words. Everyone out tonight is already in it', 'startgame', 'impostor')}</div>` : ''}
  ${group('d-any', 'No gear needed', kind('anywhere'))}${group('d-table', 'Cards, dice and board games', kind('table'))}${group('d-venue', 'Bar and activity games', kind('venue'))}`;
}
document.addEventListener('input', e => { if (e.target.id === 'p-q' || e.target.id === 'x-game') drawSheet(); });
