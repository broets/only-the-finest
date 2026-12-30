// Checks a game rules file. Usage: node data/check-rules.js file.json
const KINDS = ['venue', 'table', 'anywhere'], BASIS = ['official', 'common', 'agree'];
function check(d, games) {
  const errors = [], warnings = [], str = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n, web = v => typeof v === 'string' && /^https:\/\/\S+$/.test(v), day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v));
  if (!d || typeof d !== 'object' || d.version !== 1 || !Array.isArray(d.new_games) || !Array.isArray(d.rules)) return { errors: ['The file needs "version": 1, a "new_games" list and a "rules" list.'], warnings };
  if (!day(d.updated)) errors.push('"updated" must be a date like 2027-01-31.');
  const known = new Set(games.map(g => g.id)), done = new Set();
  d.new_games.forEach((g, i) => {
    const e = m => errors.push(`new game #${i + 1} ${g && g.name || ''}: ${m}`); if (!g || typeof g !== 'object') return e('is not a game.');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(g.id || '')) e('"id" must be lowercase words joined by dashes.'); else if (known.has(g.id)) e(`"id" ${g.id} is already used.`); known.add(g.id);
    if (!str(g.name, 40)) e('"name" is missing or over 40 characters.'); if (!KINDS.includes(g.kind)) e(`"kind" is one of ${KINDS.join(', ')}.`); if (!Number.isInteger(g.min) || g.min < 2) e('"min" is a whole number, 2 or more.'); if (typeof g.kids !== 'boolean') e('"kids" is true or false.');
    if (!str(g.how, 90)) e('"how" is missing or over 90 characters.'); if (g.kind === 'table' && !str(g.needs, 60)) e('a table game needs "needs".');
    if (!d.rules.some(r => r && r.game === g.id)) e('has no rules.');
  });
  d.rules.forEach((r, i) => {
    const e = m => errors.push(`rules #${i + 1} ${r && r.game || ''}: ${m}`); if (!r || typeof r !== 'object') return e('is not an entry.');
    if (!known.has(r.game)) e('its "game" is not a known id.'); if (done.has(r.game)) e('is listed twice.'); done.add(r.game);
    if (r.how !== null && !str(r.how, 90)) e('"how" is null or up to 90 characters.');
    const list = (k, lo, hi, n) => { if (!Array.isArray(r[k]) || r[k].length < lo || r[k].length > hi || !r[k].every(x => str(x, n))) e(`"${k}" needs ${lo} to ${hi} lines of up to ${n} characters.`); };
    list('setup', 0, 4, 140); list('steps', 2, 7, 140); list('agree_first', 0, 4, 140); if (!str(r.win, 140)) e('"win" is missing or over 140 characters.'); if (r.safety !== null && !str(r.safety, 160)) e('"safety" is null or up to 160 characters.');
    if (!Array.isArray(r.sources) || !r.sources.length || !r.sources.every(web)) e('"sources" needs at least one https link.'); if (!day(r.checked)) e('needs a "checked" date.');
    if (!Array.isArray(r.calls) || r.calls.length < 2 || r.calls.length > 6) return e('"calls" needs 2 to 6 arguments.');
    r.calls.forEach((c, k) => {
      const f = m => e(`call ${k + 1}: ${m}`); if (!c || typeof c !== 'object') return f('is not a call.');
      if (!str(c.claim, 110)) f('"claim" is missing or over 110 characters.'); if (!str(c.ruling, 110)) f('"ruling" is missing or over 110 characters.'); if (!str(c.why, 180)) f('"why" is missing or over 180 characters.'); if (!str(c.example, 220)) f('"example" is missing or over 220 characters.');
      if (!BASIS.includes(c.basis)) f(`"basis" is one of ${BASIS.join(', ')}.`); if (c.basis === 'agree' ? !(c.source === null || web(c.source)) : !web(c.source)) f('needs a "source" link.'); else if (c.source && Array.isArray(r.sources) && !r.sources.includes(c.source)) f('its source is not in "sources".');
    });
    if (r.calls.every(c => c && c.basis === 'agree')) warnings.push(`${r.game}: every call is "agree". Fine if it has no real rulebook.`);
  });
  games.forEach(g => { if (!done.has(g.id)) warnings.push(`${g.id}: no rules yet.`); });
  return { errors, warnings };
}
module.exports = { check, KINDS, BASIS };
if (require.main === module) {
  const fs = require('fs'); let d; try { d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); } catch (x) { console.log('Could not read it: ' + x.message); process.exit(1); }
  const r = check(d, JSON.parse(fs.readFileSync(__dirname + '/games.json', 'utf8'))); r.warnings.forEach(x => console.log('look  ' + x)); r.errors.forEach(x => console.log('FIX   ' + x));
  console.log(`${(d.rules || []).length} games with rules, ${r.errors.length} to fix`); process.exit(r.errors.length ? 1 : 0);
}
