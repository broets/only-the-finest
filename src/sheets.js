const appCell = (ic, t, sub, href, web, copyText = '') => `<a class="cell" href="${esc(href)}" data-a="app" data-v="${esc(copyText)}" data-w="${esc(web)}" data-t="${esc(t)}">${I(ic)}<span>${t}<small>${sub}</small></span></a>`;
const bar = (t, sub, back) => `<div class="bar">${back ? `<button data-a="sheet" data-v="home" aria-label="Back">${I('back')}</button>` : ''}<div><h2>${t}</h2>${sub ? `<p class="soft" style="margin:4px 0 0">${sub}</p>` : ''}</div><button data-a="shut" aria-label="Close">${I('x')}</button></div>`;
let lastSheet = '';
// Saved crews as teams. A single list of people, such as a family from Impostor, is split into two.
function teams(g) {
  if (g.crews.length > 1) return g.crews.map((c, i) => ({ name: c.name || c.people.join(' and ') || `Crew ${i + 1}`, people: c.people }));
  const p = g.crews[0].people; return [0, 1].map(k => ({ name: `Team ${k + 1}`, people: p.filter((_, i) => i % 2 === k) }));
}
const crewCells = a => Saved.list().map((g, i) => cell('crews', esc(Saved.title(g)), esc(g.crews.length > 1 || g.crews[0].name ? Saved.people(g).join(', ') : `${Saved.people(g).length} people`), a, i)).join('');
function drawSheet() {
  const d = $('sheet'); if (!sheet) { Feel.close(d); lastSheet = ''; return; }
  const put = html => { html = '<i class="grab"></i>' + html; if (sheet === lastSheet) Feel.morph(d, html); else Feel.swap(d, html, lastSheet ? 'fade' : ''); };
  const st = G.stop(S, G.now(S)), where = st.addr || st.pick || '', fb = backup ? `<p class="mid small">${esc(backup.t)} didn’t open? <a href="${esc(backup.w)}" target="_blank" rel="noopener">Use the website</a></p>` : '';
  if (sheet === 'go') put(bar(esc(st.pick), st.addr ? esc(st.addr) : 'No address yet, so apps may need you to search.') + `<div class="cells">${appCell('car', 'Uber', 'Opens the Uber app', uber(st), 'https://m.uber.com/', where)}${appCell('car', 'Lyft', 'Opens the Lyft app', lyft(st), 'https://ride.lyft.com/', where)}${appCell('map', apple ? 'Apple Maps' : 'Maps', 'Directions from here', maps(st), 'https://www.google.com/maps/dir/?api=1&destination=' + enc(where), where)}${cell('copy', 'Copy the address', '', 'copyaddr', where)}</div>${fb}`);
  if (sheet === 'home') {
    const list = mem.get('rides') || [];
    put(bar('Get a ride', 'Nobody drives after drinks.') + `<div class="cells">${appCell('car', 'Uber', 'Opens the Uber app', uber(), 'https://m.uber.com/')}${appCell('car', 'Lyft', 'Opens the Lyft app', lyft(), 'https://ride.lyft.com/')}${cell('msg', 'Ask someone to pick us up', 'Choose anyone in your phone', 'askride')}</div>
    <h3 style="margin:18px 4px 0">Phone a ride</h3><div class="cells">${list.map((c, i) => `<div class="cell"><span>${esc(c.name)}<small>${esc(c.tel)}</small><button class="plain small" style="min-height:44px;padding:0" data-a="unride" data-v="${i}">Remove</button></span><a class="round" href="${esc('sms:' + cleanTel(c.tel) + (apple ? '&' : '?') + 'body=' + enc(pickupText()))}" aria-label="Text ${esc(c.name)}">${I('msg')}</a><a class="round" href="tel:${esc(cleanTel(c.tel))}" aria-label="Call ${esc(c.name)}">${I('phone')}</a></div>`).join('')}${cell('plus', list.length ? 'Add another person' : 'Add your ride', 'From your contacts. Stays on this phone', 'addride')}</div>${fb}`);
  }
  if (sheet === 'who') {
    const g = Saved.list()[askWho]; if (!g) { sheet = null; return drawSheet(); } const cs = teams(g), any = cs.some(c => c.people.length);
    put(bar(any ? 'Which one are you?' : 'What’s your name?', any ? 'Everyone else is invited. They tap their name to join.' : 'Type it, then tap your crew.') + (any ? '' : F('w-me', 'Your first name', 'First name')) + cs.map((c, i) => any ? c.people.length ? `<h3 style="margin:16px 4px 0">${esc(c.name)}</h3>${c.people.map((p, k) => B('startas', esc(p), 'pick', i + ':' + k)).join('')}` : '' : B('startas', esc(c.name), 'pick', i + ':new')).join('') + `<div class="mid" style="margin-top:12px">${B('dropcrews', 'Remove these crews', 'plain', askWho)}</div>`);
  }
  if (sheet === 'games') put(gamesSheet());
  if (sheet === 'places') put(placesSheet());
  if (sheet === 'won') put(bar(`Who won ${esc((S.game || {}).name || 'it')}?`, `Their crew gets ${G.PTS.game} points.`) + G.crews(S).filter(c => c.id !== 'away').map(c => B('won', esc(c.name), 'pick on', c.id)).join('') + `<div class="mid" style="margin-top:12px">${B('won', 'Nobody. Just finish it', 'plain', '')}</div>`);
  if (sheet === 'ask') { const q = ASK[asking](); put(bar(q.t, q.sub) + `<div style="padding:6px 4px">${B('doit', q.yes, 'go')}<div class="mid" style="margin-top:8px">${B('shut', 'Never mind', 'plain')}</div></div>`); }
  if (sheet === 'add') put(bar('Add your ride', '', true) + `${apple ? '<p class="soft">Tap a box below. Above the keyboard, tap <b>AutoFill Contact</b>, then <b>Other Contact</b>, and choose your person.</p>' : ''}
    <form id="addform" autocomplete="on"><label for="r-name">Name</label><input id="r-name" name="name" autocomplete="name" maxlength="40" placeholder="Name"><label for="r-tel">Phone</label><input id="r-tel" name="tel" type="tel" autocomplete="tel" inputmode="tel" maxlength="24" placeholder="Phone number"><button class="go" type="submit">Save</button></form><p class="mid small soft">Saved on this phone only. Nobody else in the game sees it.</p>`);
  lastSheet = sheet; Feel.open(d);
}
// Telling everyone is the normal way. A crew can choose to keep its stop a secret and have the others guess.
const isHush = st => hush === null ? !!(st.pick && !st.open) : hush;
const picking = () => mode === 'book' ? D.first || {} : editing ? G.stop(S, G.now(S)) : {};
function pickForm(st, save) {
  const secret = isHush(st), told = mode !== 'book' && st.pick && st.open; // no use hiding a place everyone has seen
  return `<section>${PLACES.length ? B('sheet', I('map') + 'Choose from our places', 'pick', 'places') + '<div style="height:18px"></div>' : ''}${F('k-pick', 'Where are we going?', 'Name of the place', st.pick)}${F('k-addr', 'Address', 'Street and town, or paste it', st.addr).replace('maxlength="90"', 'maxlength="160"')}
  <div style="margin-top:8px">${B('findaddr', found === 'busy' ? 'Looking…' : 'Find the address')}</div>${Array.isArray(found) ? found.length ? found.map((f, i) => `<button class="hit" data-a="useaddr" data-v="${i}">${esc(f.name)}<br><span class="soft small">${esc(f.addr)}</span></button>`).join('') + '<p class="small soft">Search by <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p>' : '<p class="soft">Couldn’t find it. Add the town and try again, or paste the address from your maps app.</p>' : ''}
  ${mode !== 'book' && host && LOOKUPS ? '<p class="small soft">Somewhere new? Once you arrive, its public listing is suggested for our places. Homes never are.</p>' : ''}
  ${told ? '' : `<button class="switch" role="switch" aria-checked="${secret}" data-a="hush"><span>Keep it a secret<small>The others guess where you’re going, for points</small></span><i></i></button>`}${secret ? F('k-hint', 'One hint for the guessers', 'Fine dining, if you squint', st.hint || (placeOf((geo || {}).id) || {}).hint || '') : ''}${save}</section>`;
}
async function search(t) {
  const near = await new Promise(ok => { const w = whereNow(); if (w && coords(w)) return ok(w); if (!navigator.geolocation) return ok(null); setTimeout(() => ok(null), 9000); navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }), () => ok(null), { timeout: 8000, maximumAge: 6e5 }); });
  const get = async u => { const c = new AbortController(), k = setTimeout(() => c.abort(), 7000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(k); } };
  const line = a => [[a.house_number || a.housenumber, a.road || a.street].filter(Boolean).join(' '), a.village || a.town || a.city || a.hamlet || a.county, a.state].filter(Boolean).join(', ');
  try {
    const box = near ? `&viewbox=${near.lon - .5},${near.lat + .4},${near.lon + .5},${near.lat - .4}` : '';
    const r = await get(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=4${box}&q=${enc(t)}`);
    if (r.length) return r.map(x => ({ name: x.name || line(x.address || {}), addr: line(x.address || {}) || x.display_name, lat: +x.lat, lon: +x.lon }));
  } catch {}
  try {
    const r = await get(`https://photon.komoot.io/api/?limit=4${near ? `&lat=${near.lat}&lon=${near.lon}` : ''}&q=${enc(t)}`);
    return r.features.map(x => ({ name: x.properties.name || line(x.properties), addr: line(x.properties), lat: x.geometry.coordinates[1], lon: x.geometry.coordinates[0] }));
  } catch { return []; }
}
