// ── Bookings: an interview saved to the database, then loaded to start a night ──
const STEPS = 7, OCC = ['Night out', 'Birthday', 'Anniversary', 'Reunion', 'Holiday party', 'Work outing'];
let mode = null, step = 0, D = null, editingPlan = false;
const blank = () => ({ host: '', occasion: '', title: 'Only the Finest', when: '', line: '', toast: '', max: 6, crews: { c1: { name: '', people: '', order: 1 }, c2: { name: '', people: '', order: 2 } }, first: null, ideas: {} });
const homeDb = () => host || cleanDb(DEFAULT_DB || mem.get('db'));
const linkFor = code => location.origin + location.pathname + '#' + code + (homeDb() !== cleanDb(DEFAULT_DB) ? '/' + homeDb() : '');
const hashFor = code => linkFor(code).split('#')[1];
async function send(code, data) {
  const h = homeDb(); if (!h) { note('Add a database first.'); return false; }
  try { const r = await fetch(`${/^(localhost|127)/.test(h) ? 'http' : 'https'}://${h}/rooms/${code}.json`, { method: 'PATCH', body: JSON.stringify(data) }); if (!r.ok) throw 0; return true; } catch { note('Couldn’t save. Check your connection and try again.'); return false; }
}
const people = t => String(t || '').split(/[,\n]+/).map(x => x.trim().slice(0, 30)).filter(Boolean).slice(0, 20);
const whenText = w => { const d = new Date(w); return w && !isNaN(d) ? d.toLocaleString([], { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
const planCrews = p => Object.entries(p.crews || {}).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.order - b.order);
function remember(code, p) { const l = (mem.get('bookings') || []).filter(b => b.hash !== hashFor(code)); mem.set('bookings', [{ hash: hashFor(code), title: p.title || 'Only the Finest', sub: [p.occasion, whenText(p.when), planCrews(p).map(c => c.name).join(' and ')].filter(Boolean).join(', ') }, ...l].slice(0, 12)); }
function interview() {
  const T = (id, l, ph, v, max = 160) => F(id, l, ph, v).replace('maxlength="90"', `maxlength="${max}"`), cs = planCrews(D);
  const q = [
    () => `<h2>Who’s hosting?</h2>${T('v-host', 'Your first name', 'First name', D.host, 30)}`,
    () => `<h2>What’s the occasion?</h2>${OCC.map(o => B('occ', o, 'pick' + (D.occasion === o ? ' on' : ''), o)).join('')}${T('v-occ', 'Something else', 'Tell us', OCC.includes(D.occasion) ? '' : D.occasion, 60)}`,
    () => `<h2>When is it?</h2><label for="v-when">Date and time</label><input id="v-when" type="datetime-local" value="${esc(D.when)}"><p class="soft">Not sure yet? Skip it.</p>`,
    () => `<h2>Who’s coming?</h2><p class="soft">Put people in crews, such as one per couple. They take turns picking stops in this order.</p>${Saved.list().length ? `<details id="d-saved"><summary>Use saved crews</summary><div class="cells">${crewCells('fillcrews')}</div></details>` : ''}${cs.map((c, i) => `<div style="margin-top:20px"><div class="row"><h3>Crew ${i + 1}</h3>${i ? B('crewup', I('up') + 'Pick earlier', 'fix', c.id) : ''}</div>${T('v-c' + i, 'Crew name', i ? 'The home team' : 'The out-of-towners', c.name, 40)}${T('v-p' + i, 'First names, with commas between', 'Sam, Alex', c.people, 200)}</div>`).join('')}${cs.length < 6 ? `<div style="margin-top:12px">${B('morecrew', I('plus') + 'Add another crew')}</div>` : ''}`,
    () => `<h2>How many stops?</h2><div class="five" style="grid-template-columns:repeat(6,minmax(0,1fr))">${[1, 2, 3, 4, 5, 6].map(n => `<button data-a="stops" data-v="${n}" class="${+D.max === n ? 'on' : ''}" aria-pressed="${+D.max === n}">${n}</button>`).join('')}</div><p class="soft">You can always end early.</p>`,
    () => `<h2>Is the first stop chosen?</h2><p class="soft">If so, add it here. If not, skip this and Crew 1 picks on the night.</p>${pickForm(D.first || {}, '')}`,
    () => `<h2>Make it personal</h2>${T('v-title', 'Name of the night', 'Only the Finest', D.title, 40)}${T('v-line', 'Line for the invitation', 'Together again, at last', D.line)}${T('v-toast', 'Opening toast', 'To old friends and new shoes', D.toast)}<h3 style="margin-top:22px">Things to do during the night</h3><p class="soft small">Inside jokes, dares, traditions. The group votes on them.</p>${[0, 1, 2].map(i => T('v-i' + i, `Idea ${i + 1}`, SPARKS[i], (D.ideas || {})['i' + i] || '')).join('')}`,
    () => `<h2>Does this look right?</h2>${summary(D, true)}`
  ];
  return `<div class="steps" role="img" aria-label="Step ${step + 1} of ${STEPS + 1}">${q.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div><section>${q[step]()}</section><div class="duo">${B('prev', step ? 'Back' : 'Cancel')}${step < STEPS ? B('next', 'Next', 'go') : B('saveplan', editingPlan ? 'Save changes' : 'Save this booking', 'go')}</div>`;
}
function summary(p, secret) {
  const row = (k, v) => v ? `<li><span><span class="soft small">${k}</span><br>${v}</span></li>` : '';
  return `<ul class="list">${row('Host', esc(p.host))}${row('Occasion', esc(p.occasion))}${row('When', esc(whenText(p.when)))}${planCrews(p).filter(c => c.name || c.people).map((c, i) => row(`Crew ${i + 1}: ${esc(c.name)}`, people(c.people).map(esc).join(', ') || 'No names yet')).join('')}${row('Stops', +p.max || 6)}${p.first && p.first.pick ? row(p.first.open ? 'First stop' : 'First stop, secret until you arrive', esc([p.first.pick, p.first.addr].filter(Boolean).join(', '))) : row('First stop', 'Crew 1 picks on the night')}${row('Invitation', esc(p.line))}${row('Opening toast', esc(p.toast))}${row('Ideas', Object.values(p.ideas || {}).map(esc).join('<br>'))}</ul>`;
}
function planPage() {
  const p = S.plan, nights = Object.entries(S.nights || {}).sort((a, b) => b[1] - a[1]);
  return `${sign(`<h2>${esc(p.title || 'Only the Finest')}</h2><p>${esc([p.occasion, whenText(p.when)].filter(Boolean).join(', ') || 'Booked and ready')}</p>`)}${nights.length ? B('opennight', 'Open tonight’s game', 'go', nights[0][0]) : B('startplan', 'Start this night', 'go')}
  ${nights.length ? `<p class="mid">${B('startplan', 'Start a fresh game from this booking', 'plain')}</p>` : ''}<section><h3>The booking</h3>${summary(p, true)}<div class="row" style="margin-top:12px">${B('editplan', 'Change it')}${B('shareplan', I('share') + 'Send to the host')}</div></section>
  <p class="soft small">This page is for the host. Guests get their own link once the night starts${p.first && p.first.pick && !p.first.open ? ', so the first stop stays secret' : ''}.</p><p class="mid">${B('home', 'Back to the start page', 'plain')}</p>`;
}
function collect() {
  const has = id => !!$(id);
  if (has('v-host')) D.host = val('v-host'); if (has('v-occ') && val('v-occ')) D.occasion = val('v-occ'); if (has('v-when')) D.when = val('v-when');
  planCrews(D).forEach((c, i) => { if (has('v-c' + i)) { D.crews[c.id].name = val('v-c' + i); D.crews[c.id].people = val('v-p' + i); } });
  if (has('k-pick')) { const pick = val('k-pick'), pl = place(); D.first = pick ? { pick, hint: val('k-hint'), open: isHush(D.first || {}) ? null : true, ...pl } : null; }
  if (has('v-title')) { D.title = val('v-title') || 'Only the Finest'; D.line = val('v-line'); D.toast = val('v-toast'); D.ideas = {}; for (let i = 0; i < 3; i++) if (val('v-i' + i)) D.ideas['i' + i] = val('v-i' + i); }
  if (!editingPlan) mem.set('draft', { D, step });
}
function goStep(n) { step = n; found = null; const f = D.first; geo = n === 5 && f && (typeof f.lat === 'number' || f.place) ? { addr: f.addr, lat: f.lat, lon: f.lon, id: f.place } : null; render(true); }
// Everything a new game needs, built from the booking. Guests are placed as invited until they tap their name.
function nightFrom(p) {
  const at = Date.now(), n = { title: p.title || 'Only the Finest', now: 1, max: +p.max || 6, made: at, 'crews/away': { name: 'Far away', order: 99 } };
  if (p.line) n.line = p.line; if (p.when) n.when = p.when; if (p.hopMin) n.hopMin = p.hopMin; if (p.need) n.need = p.need;
  planCrews(p).filter(c => c.name || people(c.people).length).forEach((c, i) => { n['crews/' + c.id] = { name: c.name || people(c.people).join(' and '), order: i + 1 }; people(c.people).forEach(name => { n['players/p' + rid(12)] = { name, crew: c.id, wait: true }; }); });
  people(p.away).forEach(name => { n['players/p' + rid(12)] = { name, crew: 'away', wait: true }; });
  const c1 = planCrews(p)[0]; if (p.first && p.first.pick) n['stops/s1'] = { ...p.first, crew: c1.id, stage: 'guess', booked: true };
  Object.values(p.ideas || {}).forEach((text, i) => { n['ideas/i' + rid(10)] = { text, by: p.host || 'The host', crew: 'host', at: at + i }; });
  if (p.toast) n['toasts/t' + rid(10)] = { text: p.toast, by: p.host || 'The host', at, booked: true };
  return n;
}
const cell = (ic, t, sub, a, v = '') => `<button class="cell" data-a="${a}" data-v="${esc(v)}">${I(ic)}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
