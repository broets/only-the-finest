// ── New places: found by whoever plays, matched to a real business, then left for the admin to decide ──
// Only what the map says about a public business is ever suggested. What someone typed goes to the map services to be looked up,
// after arrival, but it never goes in the inbox, and neither does who typed it.
const LOOKUPS = true;                    // false switches every new-place lookup off
const INBOX = 'placesinbox2027rochester'; // the shared room suggestions land in. Public, like the places list itself
const scouted = mem.get('scouted') || {};
let scouting = false, lastAsk = 0;
const inboxUrl = () => { const h = homeDb(); return h ? `${/^(localhost|127)/.test(h) ? 'http' : 'https'}://${h}/rooms/${INBOX}.json` : null; };
const asList = p => ({ ...p, address: p.address || '' });
async function askMap(url, slow) { // the map asks for no more than one question a second
  if (slow) { const w = lastAsk + 1300 - Date.now(); lastAsk = Date.now() + Math.max(0, w); if (w > 0) await new Promise(ok => setTimeout(ok, w)); }
  const r = await call(url, {}); if (!r.ok) throw 0; return r.json();
}
// Finds the real business behind a typed name and address. Returns the best matches, or nothing. It never fills a gap itself.
async function identify(name, address, at = {}) {
  const typed = { name, address, lat: at.lat, lon: at.lon }, seen = {}, half = []; let door = null, failed = [];
  const add = l => l.forEach(p => { if (Match.whole(p)) seen[p.osm] = seen[p.osm] || p; else half.push(p); });
  const top = () => { half.forEach(p => { const w = Match.pair(p, door); if (w && Match.whole(w) && !seen[w.osm]) seen[w.osm] = w; }); return Match.best(typed, Object.values(seen)); };
  const nom = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&extratags=1&limit=5&q=', full = [name, address].filter(Boolean).join(', '), sure = () => (top()[0] || {}).verdict === 'sure';
  const ask = async (who, f) => { try { await f(); } catch (e) { failed.push(who); } };
  await ask('OpenStreetMap search', async () => add((await askMap(nom + enc(full), true)).map(Match.fromNominatim)));
  if (!sure()) {
    // Not spelled the way the map has it: find the address first, then look for a similar name right there.
    if (address) await ask('OpenStreetMap search', async () => { const l = (await askMap(nom + enc(address), true)).map(Match.fromNominatim); add(l); door = l.find(a => a.address) || null; if (door && typeof typed.lat !== 'number') { typed.lat = door.lat; typed.lon = door.lon; } });
    if (door && !sure()) await ask('OpenStreetMap search', async () => add((await askMap(`${nom}${enc(Match.core(name))}&bounded=1&viewbox=${door.lon - .004},${door.lat + .003},${door.lon + .004},${door.lat - .003}`, true)).map(Match.fromNominatim)));
    const near = typeof typed.lat === 'number'; if (!top().length) await ask('Photon', async () => add(((await askMap(`https://photon.komoot.io/api/?limit=10${near ? `&lat=${typed.lat}&lon=${typed.lon}` : ''}&q=${enc(near ? name : full)}`)).features || []).map(Match.fromPhoton)));
  }
  // "No match" is only true if everyone was asked. Otherwise the honest answer is that it couldn't be checked.
  const out = top().slice(0, 3); if (!out.length && failed.length) throw new Error([...new Set(failed)].join(' and ')); return out;
}
const onList = (name, address, at = {}) => Match.best({ name, address, lat: at.lat, lon: at.lon }, PLACES.map(asList))[0] || null;
async function suggest(p, verdict) {
  const url = inboxUrl(); if (!url) return false; const { osm, paired, street, ...rest } = p;
  const r = await call(url, { method: 'PATCH', body: JSON.stringify({ ['s/' + osm.replace('/', '-')]: { ...rest, osm, match: verdict, at: Date.now() } }) }); if (!r.ok) throw 0; return true;
}
// Called when a stop has been revealed, so a secret pick is never sent early.
function scout(n) {
  const st = G.stop(S, n); if (!LOOKUPS || !host || !st.pick || st.place || !G.after(S, n, 'here')) return;
  const k = `${room}:${n}:${st.pick}`; if (scouted[k]) return; scouted[k] = { name: st.pick, address: st.addr || '', lat: st.lat ?? null, lon: st.lon ?? null, at: Date.now(), state: 'wait' }; keepScouted(); runScout();
}
const keepScouted = () => { const l = Object.entries(scouted).sort((a, b) => b[1].at - a[1].at); l.slice(60).forEach(([k]) => delete scouted[k]); mem.set('scouted', scouted); };
async function runScout() {
  if (scouting || !LOOKUPS || !loadedPlaces || navigator.onLine === false) return; scouting = true;
  for (const [k, x] of Object.entries(scouted)) {
    if (x.state !== 'wait') continue;
    try {
      const known = onList(x.name, x.address, x);
      if (known && known.verdict === 'sure') {
        x.state = 'known'; const [r, n] = k.split(':'); if (r === room && host && G.stop(S, +n).pick === x.name && !G.stop(S, +n).place) write(stp(+n, { place: known.real.id })); // its games show up for the group
      } else { const [m] = await identify(x.name, x.address, x); if (m) { await suggest(m.real, m.verdict); x.state = 'sent'; } else x.state = 'none'; }
    } catch { x.tries = (x.tries || 0) + 1; if (x.tries > 5) x.state = 'off'; keepScouted(); break; } // no signal: try again later
    keepScouted();
  }
  scouting = false; if (mode === 'admin') render();
}
addEventListener('online', runScout); setInterval(runScout, 60000);
