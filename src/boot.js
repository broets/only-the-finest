// ── Boot ──
function boot() {
  let raw = ''; try { raw = decodeURIComponent(location.hash.slice(1)); } catch {}
  const m = raw.trim().match(/^([a-z0-9]{16,24})(?:\/(.+))?$/), h = m && cleanDb(m[2] || DEFAULT_DB);
  if (/^#book(\/|$)/.test(location.hash)) { if (es) es.close(); es = null; const h = cleanDb(location.hash.slice(6)); if (h) mem.set('db', 'https://' + h); room = host = null; S = {}; return ACT.book(); }
  if (/^#admin(\/|$)/.test(location.hash)) { if (es) es.close(); es = null; const h = cleanDb(location.hash.slice(7)); if (h) mem.set('db', 'https://' + h); room = host = null; S = {}; mode = 'admin'; inbox = null; mem.set('admin', true); render(true); return loadInbox(); }
  if (location.hash === '#practice' && mem.get('practice')) { if (es) es.close(); es = null; mode = null; return ACT.contpractice(); }
  mode = null; if (es) es.close(); es = null; S = {}; loaded = false; seenReload = null; helping = 0; editing = false; found = null;
  if (m && h) { room = m[1]; host = h; q = mem.get('q:' + room) || []; const c = mem.get('last-state'); if (c && c.room === room && c.S) { S = c.S; loaded = true; } render(true); connect(); flush(); }
  else { host = null; room = null; q = []; render(true); if (m) note('That link is missing its database. Ask for a fresh one.'); }
}
addEventListener('hashchange', boot); boot(); loadPlaces();
if ('serviceWorker' in navigator && !framed) navigator.serviceWorker.register('sw.js').catch(() => {});
