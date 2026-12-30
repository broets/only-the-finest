// ── Settings. Paste your Firebase address here to skip that field when starting a night. ──
const DEFAULT_DB = '';
const VERSION = '5.5 dev';

const G = window.OTF, $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const mem = { get(k) { try { return JSON.parse(localStorage.getItem('otf:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('otf:' + k, JSON.stringify(v)); } catch {} } };
const framed = (() => { try { return self !== top; } catch { return true; } })();
const FUN = { fun: 'Fun', venue: 'Venue', drink: 'Drink', finest: 'Only the finest' };
const MODES = { walk: 'Walking', ride: 'Rideshare or cab', drive: 'Sober driver or a friend' };
const TITLES = ['Keeper of the Lilacs', 'Heir to the Corner Booth', 'Baron or Baroness of White Hots', 'Curator of Free Peanuts', 'Patron of the Happy Hour', 'Sommelier of Whatever’s on Tap', 'Duke or Duchess of Extra Hot Sauce', 'Minister of the Coat Pile', 'Guardian of the Good Parking Spot', 'Survivor of Lake Effect Snow', 'First in Line at the Buffet', 'Chairperson of the Jukebox'];
const titleOf = id => TITLES[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TITLES.length];
const SPARKS = ['Pinkies up for this whole drink. First to forget gives a toast', 'Everyone gives a ten-second toast. It has to end with “only the finest”', 'Introduce the person on your left as if they were royalty', 'Loudest wins: everybody sings one line of the same song', 'Best and worst gift you ever got. Go around the table', 'Swap seats so nobody sits next to their partner', 'Tell the story of how you met, told by the other person', 'Describe your drink like a very serious wine critic', 'Order for someone else without telling them what it is', 'Ask the bartender for their finest story', 'Recreate an old photo of the group', 'Pick one song that sums up the group and get it played', 'Two truths and a lie, wedding edition', 'Best posh accent orders the next snack', 'Call the friend who should be here', 'Give the cheapest thing on the menu a five-star review out loud'];

let S = {}, room = null, host = null, tab = 'tonight', link = 'off', pid = mem.get('pid'), q = [], es = null, beat = 0, flushing = false, dirty = false, helping = 0, editing = false, hush = null, found = null, geo = null, seenReload = null, crewCount = 2, noteT, retryT;
if (!pid) { pid = 'p' + rid(12); mem.set('pid', pid); }

// ── Database connection ──
function cleanDb(t) {
  let h = String(t || '').trim(); if (!h) return null;
  try { const u = new URL(/^https?:/.test(h) ? h : 'https://' + h); h = u.host; } catch { return null; }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/.test(h)) return h;
  return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h) ? h : null;
}
const api = () => `${/^(localhost|127)/.test(host) ? 'http' : 'https'}://${host}/rooms/${room}.json`;
const shareLink = () => location.origin + location.pathname + '#' + room + (host && host !== cleanDb(DEFAULT_DB) ? '/' + host : '');
const saveQ = () => mem.set('q:' + room, q);

// Every change is applied here at once, then queued until the database has it.
// A change that moves the night along also carries where the night was (at), so a tap
// that arrives late, or twice from two phones, is dropped instead of dragging everyone back.
function write(p, at) {
  S = G.patch(S, '', p);
  if (!host) mem.set('practice', S); else { q.push(at ? { p, at } : { p }); saveQ(); flush(); }
  render();
}
const move = p => { const n = G.now(S), at = { n, st: G.stage(S, n) }; write(p, at); };
const patchOf = x => x.p || x;
async function call(url, opt) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { return await fetch(url, { ...opt, signal: c.signal }); } finally { clearTimeout(t); }
}
async function flush() {
  if (flushing || !host || !q.length) return; flushing = true; clearTimeout(retryT);
  const mine = q, key = 'q:' + room, url = api(), done = () => { mine.shift(); mem.set(key, mine); };
  while (mine.length && q === mine) {
    try {
      const x = mine[0];
      if (x.at) {
        const get = async path => { const r = await call(url.replace(/\.json$/, path + '.json')); if (!r.ok) throw 0; return r.json(); };
        const [n, st] = await Promise.all([get('/now'), get(`/stops/s${x.at.n}/stage`)]);
        if ((n || 1) !== x.at.n || (st || 'plan') !== x.at.st) { done(); if (q === mine) { note('Someone beat you to it. You’re all caught up.'); connect(); } continue; }
      }
      const r = await call(url, { method: 'PATCH', body: JSON.stringify(patchOf(x)) });
      if (r.ok) { done(); continue; }
      if (r.status >= 400 && r.status < 500 && r.status !== 429 && r.status !== 408) { done(); if (q === mine) { note('That didn’t save. The database said no: check its rules.'); connect(); } continue; }
      throw 0;
    } catch { if (q === mine) { setLink('off'); retryT = setTimeout(flush, 3000); } break; }
  }
  flushing = false; showLink(); if (q !== mine && q.length) flush();
}
function showLink() { const e = $('link'); if (e) { e.textContent = linkText(); e.classList.toggle('ok', link === 'on'); } }
function setLink(v) { link = v; showLink(); }
const linkText = () => !host ? 'Practice, this phone only' : link === 'on' ? 'Live' : link === 'denied' ? 'Database is refusing' : q.length ? 'Weak signal. Your taps are saved and will send' : 'Weak signal. Reconnecting…';

function connect() {
  if (es) es.close(); es = null; if (!host) return;
  const mine = es = new EventSource(api()); beat = Date.now();
  const take = kind => e => {
    if (es !== mine) return; beat = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (!m) return;
    if (kind === 'put') S = G.put(S, m.path, m.data); else S = G.patch(S, m.path, m.data);
    q.forEach(x => { S = G.patch(S, '', patchOf(x)); });
    setLink('on'); loaded = true; mem.set('last-state', { room, S });
    if (seenReload === null) seenReload = S.reload || 0; else if ((S.reload || 0) > seenReload) return location.replace(location.origin + location.pathname + '?v=' + Date.now() + location.hash);
    if (S.plan) remember(room, S.plan);
    render(); flush();
  };
  mine.addEventListener('put', take('put')); mine.addEventListener('patch', take('patch'));
  mine.addEventListener('keep-alive', () => { beat = Date.now(); setLink('on'); });
  mine.addEventListener('cancel', () => { setLink('denied'); });
  mine.onerror = async () => {
    if (es !== mine) return; setLink('off');
    if (mine.readyState === 2) { es = null; let d = false; try { d = (await fetch(api() + '?shallow=true')).status === 401; } catch {} if (d) { setLink('denied'); loaded = true; render(); } setTimeout(() => { if (!es) connect(); }, 2000); }
  };
}
let loaded = false;
setInterval(() => { if (host && !document.hidden && Date.now() - beat > (link === 'on' ? 80000 : 20000)) connect(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && host) { connect(); flush(); } });
addEventListener('online', () => { if (host) { connect(); flush(); } });
addEventListener('pageshow', e => { if (e.persisted && host) { connect(); flush(); } });
