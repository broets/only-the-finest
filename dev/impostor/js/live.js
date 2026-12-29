// Keeps every phone on the host's round. The host sends one small note (game, round, phase, scores);
// everyone else listens. Without signal the host's game still works, and the newest note is sent later.
(function (root) {
  const DB = /^(localhost|127\.)/.test(location.hostname) ? location.origin : 'https://onlythefinest-db-default-rtdb.firebaseio.com';
  const url = room => `${DB}/rooms/${room}.json`;
  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), n => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');
  let next = null, sending = false, es = null, room = null, hear = null, beat = 0, state = 'off', tell = () => {};
  const set = v => { if (v !== state) { state = v; tell(v); } };
  async function send() {
    if (sending) return; sending = true;
    while (next) {
      const job = next, c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
      try { const r = await fetch(url(job.room), { method: 'PATCH', body: JSON.stringify({ imp: job.text }), signal: c.signal }); if (!r.ok) throw 0; if (next === job) next = null; set('on'); }
      catch { set('off'); await new Promise(ok => setTimeout(ok, 2500)); }
      clearTimeout(t);
    }
    sending = false;
  }
  function open() {
    if (es) es.close(); if (!room) return; const mine = es = new EventSource(url(room)); beat = Date.now();
    const take = e => {
      if (es !== mine) return; beat = Date.now(); set('on'); let m; try { m = JSON.parse(e.data); } catch { return; }
      const text = m && (m.path === '/' ? m.data && m.data.imp : m.path === '/imp' ? m.data : undefined);
      if (m && m.path === '/' && m.data === null) return hear(null);
      if (typeof text === 'string') { try { hear(JSON.parse(text)); } catch {} }
    };
    mine.addEventListener('put', take); mine.addEventListener('patch', take); mine.addEventListener('keep-alive', () => { beat = Date.now(); set('on'); });
    mine.onerror = () => { if (es !== mine) return; set('off'); if (mine.readyState === 2) setTimeout(() => { if (es === mine) open(); }, 2000); };
  }
  setInterval(() => { if (room && !document.hidden && Date.now() - beat > (state === 'on' ? 80000 : 20000)) open(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && room) open(); });
  addEventListener('pageshow', e => { if (e.persisted && room) open(); });
  root.Live = {
    code, get state() { return state; }, onstate(f) { tell = f; },
    publish(r, note) { next = { room: r, text: JSON.stringify(note) }; send(); },
    follow(r, f) { room = r; hear = f; open(); }, stop() { room = null; if (es) es.close(); es = null; }
  };
})(window);
