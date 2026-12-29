// ── Places admin: open the app with #admin ──
let inbox = null, tried = null, trying = false;
const picks = () => mem.get('picks') || {}, setPicks = o => mem.set('picks', o); // your decisions, kept on this phone: { osm: { p, yes, open, games, hint } }
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
// Entries come from a public room, so each one is checked again before it is shown.
const sound = p => { if (!p || typeof p !== 'object') return null; const s = v => typeof v === 'string' ? v.slice(0, 120) : ''; const q = { name: s(p.name).slice(0, 60), type: s(p.type), address: s(p.address), town: s(p.town), state: s(p.state), zip: s(p.zip) || null, lat: p.lat, lon: p.lon, website: /^https:\/\/[^\s"<>]+$/.test(p.website || '') ? p.website : null, osm: /^(node|way|relation)\/\d+$/.test(p.osm || '') ? p.osm : null, match: p.match === 'sure' ? 'sure' : 'close', at: +p.at || 0 }; return Match.whole(q) && typeof q.lat === 'number' && typeof q.lon === 'number' ? q : null; };
async function loadInbox() {
  const url = inboxUrl(); if (!url) { inbox = []; return render(true); }
  try { const r = await call(url, {}); if (!r.ok) throw 0; const d = await r.json(); inbox = Object.values((d && d.s) || {}).map(sound).filter(Boolean).sort((a, b) => b.at - a.at); } catch { inbox = 'off'; } render(true);
}
const twin = p => onList(p.name, `${p.address}, ${p.town}, ${p.state}`, p);
const chosen = () => Object.values(picks()).filter(x => x.yes && !(PLACES.some(q => q.source === `https://www.openstreetmap.org/${x.p.osm}`)));
const mapLink = p => `<a href="https://www.openstreetmap.org/${esc(p.osm)}" target="_blank" rel="noopener">See it on the map</a>`;
function placeCard(p, how) {
  const t = twin(p);
  return `<section data-k="in-${esc(p.osm)}"><h3>${esc(p.name)}</h3><p>${esc([p.address, p.town, p.state].join(', '))}<br><span class="soft">${esc(p.type)}</span></p><p class="small">${how === 'sure' ? `<span class="ok">${I('check')}Name and address match a real place.</span>` : '<span class="heads">A close match, not an exact one. Check it’s the right place.</span>'} ${mapLink(p)}</p>${t ? `<p class="small heads">${t.verdict === 'sure' ? 'Already on your list as' : 'Looks like one on your list:'} ${esc(t.real.name)}, ${esc(t.real.address)}.</p>` : ''}<div class="duo">${B('nay', 'Skip', '', p.osm)}${B('yea', 'Add to the list', t && t.verdict === 'sure' ? '' : 'go', p.osm)}</div></section>`;
}
function adminPage() {
  const did = picks(), wait = Array.isArray(inbox) ? inbox.filter(p => !did[p.osm] && !((twin(p) || {}).verdict === 'sure')) : [], mine = chosen(), lost = Object.entries(scouted).filter(([, x]) => x.state === 'none' || x.state === 'off');
  return `<h2>Places admin</h2><p class="soft">When someone plays at a place that isn’t on your list, it’s matched to a real business and waits here. Nothing joins the list until you say so.</p>
  ${inbox === null ? '<p class="soft">Looking for new places…</p>' : inbox === 'off' ? `<section><p>Couldn’t reach the list of new places.</p>${B('inboxagain', 'Try again', 'wide')}</section>` : wait.length ? `<h2>${wait.length} to look at</h2>${wait.map(p => placeCard(p, p.match)).join('')}` : '<section><h3>Nothing new right now</h3><p class="soft">New places show up here after someone plays at one.</p></section>'}
  <section><details id="d-find"><summary>Add a place yourself</summary>${F('a-n', 'Name', 'As best you know it')}${F('a-a', 'Address', 'Street and town').replace('maxlength="90"', 'maxlength="160"')}${B('identify', trying ? 'Checking the map…' : 'Find the real one', 'wide')}</details>${typeof tried === 'string' ? `<p class="heads">Couldn’t check it. ${esc(tried)} didn’t answer, so this doesn’t mean the place isn’t real. Try again in a minute.</p>` : tried && !tried.length ? '<p class="heads">No real business matched that name and address, so there’s nothing to add. Check the spelling, or it may not be on the map yet.</p>' : ''}</section>${Array.isArray(tried) ? tried.map(m => placeCard(m.real, m.verdict)).join('') : ''}
  ${mine.length ? `<h2>Ready to add: ${mine.length}</h2>${mine.map(x => { const o = esc(x.p.osm); return `<section data-k="ok-${o}"><h3>${esc(x.p.name)}</h3><p class="soft">${esc([x.p.address, x.p.town, x.p.state].join(', '))}</p><label class="tick"><input type="checkbox" data-open="${o}" ${x.open ? 'checked' : ''}><span>I know it’s open</span></label><details id="d-${o.replace('/', '-')}"><summary>What can you play there?${(x.games || []).length ? ` (${x.games.length})` : ''}</summary><p class="small soft">Only tap what you’ve seen there.</p><div class="chips">${GAMES.filter(g => g.kind === 'venue').map(g => `<button data-a="hasgame" data-v="${o}|${g.id}" class="${(x.games || []).includes(g.id) ? 'on' : ''}" aria-pressed="${(x.games || []).includes(g.id)}">${esc(g.name)}</button>`).join('')}</div></details>${B('unpick', 'Take it off', 'plain', x.p.osm)}</section>`; }).join('')}${B('makelist', 'Make the new list', 'go')}<p class="mid small soft">Makes places.json with your ${PLACES.length} places plus ${mine.length} new. Bring it to Claude to put it in the app.</p>` : ''}
  ${lost.length ? `<section><details id="d-lost"><summary>Not matched (${lost.length})</summary><p class="small soft">Played on this phone, but not matched to a real business. They were looked up on the map, but never suggested.</p><ul class="list">${lost.map(([k, x]) => `<li><span>${esc(x.name)}<br><span class="soft small">${esc(x.address || 'No address was given')}${x.state === 'off' ? '. The map didn’t answer, so it was never checked' : ''}</span></span>${B('refind', 'Fix it', 'fix', k)}</li>`).join('')}</ul></details></section>` : ''}
  <p class="mid small soft">Names, addresses and positions come from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.</p><p class="mid">${B('home', 'Back to the start page', 'plain')}</p>`;
}
const findIn = osm => (Array.isArray(inbox) ? inbox : []).find(p => p.osm === osm) || (Array.isArray(tried) ? (tried.find(m => m.real.osm === osm) || {}).real : null);
function decide(osm, yes) { const p = findIn(osm); if (!p) return; const { match, at, paired, street, ...clean } = p; setPicks({ ...picks(), [osm]: { p: clean, yes } }); if (Array.isArray(tried)) tried = tried.filter(m => m.real.osm !== osm); if (tried && !tried.length) tried = null; render(true); note(yes ? 'Added. Say what you know about it below.' : 'Skipped.'); }
const tweak = (osm, o) => { const l = picks(); if (l[osm]) { l[osm] = { ...l[osm], ...o }; setPicks(l); render(true); } };
const ADMIN = {
  yea(v) { decide(v, true); }, nay(v) { decide(v, false); }, unpick(v) { const l = picks(); delete l[v]; setPicks(l); render(true); }, inboxagain() { inbox = null; render(true); loadInbox(); },
  hasgame(v) { const [o, g] = v.split('|'), x = picks()[o]; if (!x) return; const l = x.games || []; tweak(o, { games: l.includes(g) ? l.filter(y => y !== g) : [...l, g] }); },
  refind(k) { const x = scouted[k]; if (!x) return; $('d-find').open = true; $('a-n').value = x.name; $('a-a').value = x.address; $('d-find').scrollIntoView({ block: 'center' }); },
  async identify() {
    if (trying) return; const n = val('a-n'), a = val('a-a'); if (!n || !a) return note('Add both a name and an address, so it can be matched.');
    trying = true; tried = null; render(true); try { tried = await identify(n, a); } catch (e) { tried = (e && e.message) || 'The map'; } trying = false; if (mode === 'admin') render(true);
  },
  async makelist() {
    const day = today(), used = new Set(PLACES.map(p => p.id)), add = chosen().map(x => { const r = Match.row(x.p, x, day); let id = r.id; for (let i = 2; used.has(id); i++) id = `${r.id}-${i}`; used.add(id); return { ...r, id }; });
    const list = { version: 1, area: placesArea || 'Our places', updated: day, places: [...PLACES, ...add] }, bad = PlacesCheck(list, GAMES).errors; if (bad.length) return note(`Not made. ${bad[0]}`);
    const file = new File([JSON.stringify(list, null, 2) + '\n'], 'places.json', { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = 'places.json'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 30000); note(`Made: ${list.places.length} places.`);
  }
};
