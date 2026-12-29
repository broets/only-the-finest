// Fuzzy matching of a typed place against real ones. Pure functions, no lookups, so it can be tested alone.
// It only ever compares: it never fills in a missing fact.
(function (root) {
  const SHORT = { street: 'st', avenue: 'ave', av: 'ave', road: 'rd', drive: 'dr', lane: 'ln', place: 'pl', boulevard: 'blvd', court: 'ct', highway: 'hwy', parkway: 'pkwy', square: 'sq', terrace: 'ter', trail: 'trl', circle: 'cir', route: 'rt', rte: 'rt', north: 'n', south: 's', east: 'e', west: 'w', suite: 'ste', mount: 'mt', saint: 'st' };
  // Words that many places share count for little.
  const PLAIN = new Set('the and of at a bar bars grill grille pub restaurant tavern cafe house room lounge kitchen brewing brewery brew company co inc llc sports irish'.split(' '));
  const base = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const words = t => base(t).split(' ').filter(Boolean), road = t => words(t).map(w => SHORT[w] || w);
  // Jaro-Winkler: 1 is the same word, and swapped, dropped or doubled letters cost a little.
  function near(a, b) {
    if (a === b) return 1; if (/\d/.test(a + b) || !a || !b) return 0; // numbers either match or they don't
    const r = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1), ua = [], ub = []; let m = 0;
    for (let i = 0; i < a.length; i++) for (let j = Math.max(0, i - r); j <= Math.min(b.length - 1, i + r); j++) if (!ub[j] && a[i] === b[j]) { ua[i] = ub[j] = true; m++; break; }
    if (!m) return 0; const x = [...a].filter((_, i) => ua[i]), y = [...b].filter((_, i) => ub[i]), t = x.filter((c, i) => c !== y[i]).length / 2;
    const s = (m / a.length + m / b.length + (m - t) / m) / 3; let p = 0; while (p < 4 && a[p] && a[p] === b[p]) p++; return s + p * .1 * (1 - s);
  }
  function overlap(a, b, w) { // how much of both sides is covered, best partner first
    const left = b.slice(); let hit = 0; const all = [...a, ...b].reduce((s, x) => s + w(x), 0);
    for (const x of a) { let k = -1, v = .85; left.forEach((y, i) => { const n = near(x, y); if (n >= v) { v = n; k = i; } }); if (k >= 0) { hit += (w(x) + w(left[k])) * v; left.splice(k, 1); } }
    return all ? hit / all : 0;
  }
  const weigh = x => PLAIN.has(x) ? .2 : 1, strong = l => l.some(x => !PLAIN.has(x));
  function name(a, b) {
    const x = words(a), y = words(b); if (!x.length || !y.length) return 0; if (x.join('') === y.join('')) return 1;
    let s = overlap(x, y, weigh); const j = x.join(''), k = y.join('');
    if (j.length > 4 && k.length > 4 && !/\d/.test(j + k)) { const n = near(j, k); if (n > .92) s = Math.max(s, n * .97); } // "Tincup" and "Tin Cup"
    const c = l => l.filter(w => !PLAIN.has(w)).join(''), u = c(x), v = c(y); if (u.length > 4 && v.length > 4 && (u === v || !/\d/.test(u + v))) { const n = near(u, v); if (n > .94) s = Math.max(s, n * .93); } // the same, leaving out words like "The" and "Bar"
    return strong(x) || !strong(y) ? s : 0; // "The pub" on its own is not a match for anyone's pub
  }
  // The words that set a place apart, leaving out "Brewing" and the like, even misspelled.
  const core = t => { const l = words(t), k = l.filter(w => w.length < 3 || ![...PLAIN].some(p => p.length > 2 && near(w, p) >= .9)); return (strong(k) ? k : l).join(' '); };
  const metres = (a, b) => typeof a.lat === 'number' && typeof b.lat === 'number' && typeof a.lon === 'number' && typeof b.lon === 'number' ? Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180)) : null;
  // typed: { name, address (free text), lat, lon }. real: { name, address, town, lat, lon }.
  function place(typed, real) {
    const t = road(typed.address), r = road(String(real.address || '').replace(/\b(suite|ste|unit|apt|#).*$/i, '')), num = (/^\d+/.exec(t[0] || '') || [''])[0], rnum = (/^\d+/.exec(r[0] || '') || [''])[0];
    const street = r.filter(w => !/^\d/.test(w)), got = street.length ? street.filter(w => t.some(x => near(x, w) >= .88)).length / street.length : 0;
    const town = words(real.town), sameTown = town.length > 0 && town.every(w => words(typed.address).some(x => near(x, w) >= .9)), dist = metres(typed, real), n = name(typed.name, real.name);
    const door = !!num && num === rnum && got >= .66 && (sameTown || !/,/.test(typed.address || '') || dist !== null && dist < 400), spot = dist !== null && dist <= 75, wrongDoor = !!num && !!rnum && num !== rnum;
    let verdict = 'no';
    const here = sameTown || dist !== null && dist < 400;
    if (n >= .7 && door && here || n >= .78 && spot && !wrongDoor) verdict = 'sure';
    else if (n >= .93 && sameTown && !num) verdict = 'sure';
    else if (n >= .6 && (door || spot)) verdict = 'close';
    else if (n >= .85 && here) verdict = 'close';
    if (real.paired && verdict === 'sure') verdict = 'close';
    return { verdict, score: Math.round((n * .7 + (door || spot ? .3 : sameTown ? .15 : 0)) * 1000) / 1000, name: n, door, spot, sameTown, dist };
  }
  function best(typed, list) {
    const l = list.map(real => ({ real, ...place(typed, real) })).filter(x => x.verdict !== 'no').sort((a, b) => (b.verdict === 'sure') - (a.verdict === 'sure') || b.score - a.score);
    // Two different places that fit equally well means neither is certain.
    if (l[0] && l[1] && l[0].verdict === 'sure' && l[1].verdict === 'sure' && l[0].score - l[1].score < .02 && name(l[0].real.name, l[1].real.name) < .9) l[0].verdict = 'close';
    return l;
  }

  // ── Turning a map answer into a place. Only public businesses count, never homes, and anything the map doesn't say stays out. ──
  const KIND = { 'amenity:bar': 'bar', 'amenity:pub': 'pub', 'amenity:restaurant': 'restaurant', 'amenity:cafe': 'cafe', 'amenity:biergarten': 'bar', 'amenity:nightclub': 'bar', 'amenity:fast_food': 'restaurant', 'amenity:food_court': 'restaurant', 'amenity:ice_cream': 'other', 'amenity:theatre': 'other', 'amenity:cinema': 'other', 'amenity:casino': 'other', 'amenity:events_venue': 'other', 'amenity:arts_centre': 'other', 'amenity:music_venue': 'music',
    'craft:brewery': 'brewery', 'craft:winery': 'winery', 'craft:distillery': 'distillery', 'craft:cider': 'cidery', 'shop:wine': 'other', 'shop:alcohol': 'other', 'leisure:bowling_alley': 'bowling', 'leisure:amusement_arcade': 'arcade', 'leisure:miniature_golf': 'activity', 'leisure:escape_game': 'activity', 'leisure:sports_centre': 'activity', 'leisure:ice_rink': 'activity', 'leisure:park': 'park', 'tourism:museum': 'activity', 'tourism:attraction': 'activity', 'tourism:theme_park': 'activity', 'tourism:zoo': 'activity', 'tourism:gallery': 'activity' };
  const STATES = 'Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,District of Columbia DC,Florida FL,Georgia GA,Hawaii HI,Idaho ID,Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN,Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC,North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX,Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY'.split(',').reduce((o, x) => { o[x.slice(0, -3).toLowerCase()] = x.slice(-2); return o; }, {});
  const state = t => STATES[String(t || '').toLowerCase()] || String(t || ''), num = v => Number.isFinite(+v) && v !== null && v !== '' ? +v : null, web = v => /^https:\/\/[^\s"<>]+$/.test(v || '') ? v : null;
  const TYPE = { n: 'node', w: 'way', r: 'relation', node: 'node', way: 'way', relation: 'relation' };
  function made(x) { const t = TYPE[String(x.ot || '').toLowerCase()], type = KIND[`${x.key}:${x.value}`]; return { name: String(x.name || '').slice(0, 60), type: x.brews && type ? 'brewery' : type || null, address: x.no && x.street ? `${x.no} ${x.street}` : '', street: x.street || '', town: String(x.town || '').replace(/^(city|town|village) of (the )?/i, ''), state: state(x.state), zip: x.zip || null, lat: num(x.lat), lon: num(x.lon), website: web(x.site), osm: t && /^\d+$/.test(String(x.id)) ? `${t}/${x.id}` : null }; }
  const fromNominatim = r => { const a = r.address || {}, e = r.extratags || {}; return made({ name: r.name || '', key: r.category, value: r.type, no: a.house_number, street: a.road, town: a.village || a.town || a.city || a.hamlet, state: a.state, zip: a.postcode, lat: r.lat, lon: r.lon, ot: r.osm_type, id: r.osm_id, site: e.website || e['contact:website'], brews: e.craft === 'brewery' || e.microbrewery === 'yes' }); };
  const fromPhoton = f => { const p = f.properties || {}, c = (f.geometry || {}).coordinates || []; return made({ name: p.name, key: p.osm_key, value: p.osm_value, no: p.housenumber, street: p.street, town: p.city || p.town || p.village, state: p.state, zip: p.postcode, lat: c[1], lon: c[0], ot: p.osm_type, id: p.osm_id }); };
  const whole = p => !!(p && p.name && p.type && p.address && p.town && p.state && p.osm && p.lat !== null && p.lon !== null);
  // The map often knows a business by name and spot but not its street number. If the map also has a real numbered address within
  // 60 metres on the same street, the two go together, and it can only ever be a close match for a person to confirm.
  function pair(p, door) {
    if (!p || p.address || !p.name || !p.type || !p.osm || !door || !door.address || !door.town || !door.state) return null;
    const d = metres(p, door), s = l => road(l).filter(w => !/^\d/.test(w)).join(' '); if (d === null || d > 60 || p.street && s(p.street) !== s(door.street)) return null;
    return { ...p, address: door.address, town: door.town, state: door.state, zip: p.zip || door.zip, paired: true };
  }
  const id = p => words(`${p.name} ${p.town}`).join('-');
  // A row for the places file. What nobody has checked is null, empty, or says so.
  function row(p, extra = {}, day) {
    return { id: id(p), name: p.name, type: p.type, address: p.address, town: p.town, state: p.state, zip: p.zip || null, lat: p.lat, lon: p.lon, price: null, games: extra.games || [], events: [], kids: null, zero_proof: null, patio: null, hint: extra.hint || null,
      note: extra.open ? null : 'Found on the map, but nobody has confirmed it’s open. Call first.', links: { website: p.website || null, instagram: null, facebook: null }, source: `https://www.openstreetmap.org/${p.osm}`, checked: day };
  }
  root.Match = { core, pair, name, near, place, best, fromNominatim, fromPhoton, whole, row, id };
  if (typeof module !== 'undefined') module.exports = root.Match;
})(typeof window !== 'undefined' ? window : globalThis);
