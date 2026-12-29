// Checks a places file before it goes in the app. Usage: node data/check.js [file]
// Errors must be fixed. Warnings are worth a look.
(function (root) {
const TYPES = ['bar', 'brewery', 'cidery', 'winery', 'distillery', 'pub', 'restaurant', 'cafe', 'arcade', 'bowling', 'activity', 'music', 'park', 'other'];
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], VIA = ['website', 'instagram', 'facebook', 'phone', 'visit', 'other'];
const KEYS = ['id', 'name', 'type', 'address', 'town', 'state', 'zip', 'lat', 'lon', 'price', 'games', 'events', 'kids', 'zero_proof', 'patio', 'hint', 'note', 'links', 'source', 'checked'];
function check(d, games) {
  const errors = [], warnings = [], ids = new Set(), spots = new Set(), known = new Set(games.map(g => g.id));
  const str = v => typeof v === 'string' && v.trim().length > 0, web = v => str(v) && /^https:\/\/[^\s]+$/.test(v), day = v => str(v) && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v));
  if (!d || typeof d !== 'object' || d.version !== 1 || !Array.isArray(d.places)) return { errors: ['The file needs "version": 1 and a "places" list.'], warnings };
  if (!str(d.area)) warnings.push('"area" is empty.'); if (!day(d.updated)) warnings.push('"updated" should be a date like 2027-01-31.');
  d.places.forEach((p, i) => {
    const at = `#${i + 1} ${p && p.name || '(no name)'}`, e = m => errors.push(`${at}: ${m}`), w = m => warnings.push(`${at}: ${m}`), opt = v => v === undefined || v === null;
    if (!p || typeof p !== 'object') return e('is not a place.');
    if (!str(p.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) e('"id" must be lowercase words joined by dashes.'); else if (ids.has(p.id)) e(`"id" ${p.id} is used twice.`); ids.add(p.id);
    if (!str(p.name) || p.name.length > 60) e('"name" is missing or over 60 characters.');
    if (!TYPES.includes(p.type)) e(`"type" must be one of: ${TYPES.join(', ')}.`);
    for (const k of ['address', 'town', 'state']) if (!str(p[k])) e(`"${k}" is missing.`);
    const spot = `${p.name}|${p.address}|${p.town}`.toLowerCase(); if (spots.has(spot)) e('is listed twice.'); spots.add(spot);
    if (opt(p.lat) !== opt(p.lon)) e('needs both "lat" and "lon", or neither.'); else if (opt(p.lat)) w('has no map position.'); else if (typeof p.lat !== 'number' || typeof p.lon !== 'number' || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) e('"lat" and "lon" must be real numbers.');
    if (!opt(p.price) && ![1, 2, 3, 4].includes(p.price)) e('"price" is 1 to 4.');
    if (!Array.isArray(p.games)) e('"games" must be a list, even if it is empty.'); else { for (const g of p.games) if (!known.has(g)) e(`game "${g}" is not in data/games.json.`); if (new Set(p.games).size !== p.games.length) e('lists a game twice.'); }
    if (!Array.isArray(p.events)) e('"events" must be a list, even if it is empty.'); else for (const v of p.events) {
      if (!v || !known.has(v.game)) { e('an event has a game that is not in data/games.json.'); continue; }
      if (!DAYS.includes(v.day)) e(`${v.game}: "day" is one of ${DAYS.join(', ')}.`); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.start || '')) e(`${v.game}: "start" is 24-hour time, like 19:00.`);
      if (!web(v.source) && !['phone', 'visit'].includes(v.via)) e(`${v.game}: needs a "source" link.`); if (!VIA.includes(v.via)) e(`${v.game}: "via" is one of ${VIA.join(', ')}.`); if (!day(v.checked)) e(`${v.game}: needs a "checked" date.`);
    }
    for (const k of ['kids', 'zero_proof', 'patio']) if (!opt(p[k]) && typeof p[k] !== 'boolean') e(`"${k}" is true, false or null.`);
    if (!opt(p.hint) && (!str(p.hint) || p.hint.length > 90)) e('"hint" is over 90 characters.'); if (str(p.hint) && str(p.name) && p.name.toLowerCase().replace(/^the /, '').split(/\W+/).some(x => x.length > 3 && p.hint.toLowerCase().includes(x))) w('its hint may give the name away.');
    for (const [k, v] of Object.entries(p.links || {})) if (!opt(v) && !web(v)) e(`link "${k}" must start with https://`);
    if (!web(p.source)) e('needs a "source" link that shows it is open.'); if (!day(p.checked)) e('needs a "checked" date.');
    for (const k of Object.keys(p)) if (!KEYS.includes(k)) w(`"${k}" is not used by the app.`);
  });
  return { errors, warnings };
}
if (typeof module !== 'undefined') module.exports = { check, TYPES, DAYS, VIA };
if (typeof module !== 'undefined' && require.main === module) {
  const fs = require('fs'), f = process.argv[2] || __dirname + '/places.json'; let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (x) { console.log('Not valid JSON: ' + x.message); process.exit(1); }
  const r = check(d, JSON.parse(fs.readFileSync(__dirname + '/games.json', 'utf8')));
  r.warnings.forEach(x => console.log('look  ' + x)); r.errors.forEach(x => console.log('FIX   ' + x));
  console.log(`${(d.places || []).length} places, ${r.errors.length} to fix, ${r.warnings.length} to look at`); process.exit(r.errors.length ? 1 : 0);
}
root.PlacesCheck = check;
})(typeof window !== 'undefined' ? window : globalThis);
