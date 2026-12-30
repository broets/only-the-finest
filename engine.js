// Game rules: pure functions, no page access, so they can be tested alone.
(function (root) {
  const STAGES = ['plan', 'guess', 'travel', 'here', 'vote', 'done'];
  const CATS = ['fun', 'venue', 'drink', 'finest'];
  const PTS = { guess: 5, stumped: 5, hop: 3, idea: 3, game: 3 };
  const bad = k => k === '__proto__' || k === 'constructor' || k === 'prototype';
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));

  // Write one value at a slash path; null removes it, and empty parents go too.
  function put(state, path, val) {
    const ks = String(path).split('/').filter(Boolean);
    if (ks.some(bad)) return state;
    if (!ks.length) return clone(val) || {};
    const trail = []; let o = state;
    for (const k of ks.slice(0, -1)) { if (typeof o[k] !== 'object' || !o[k]) { if (val === null) return state; o[k] = {}; } trail.push([o, k]); o = o[k]; }
    const last = ks[ks.length - 1];
    if (val === null || val === undefined) {
      delete o[last];
      while (trail.length) { const [p, k] = trail.pop(); if (Object.keys(p[k]).length) break; delete p[k]; }
    } else o[last] = clone(val);
    return state;
  }
  function patch(state, base, data) { for (const k in data || {}) state = put(state, base + '/' + k, data[k]); return state; }

  const crews = s => Object.entries(s.crews || {}).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.order - b.order);
  const max = s => s.max || 6;
  const stop = (s, n) => (s.stops || {})['s' + n] || {};
  const stage = (s, n) => stop(s, n).stage || 'plan';
  const now = s => Math.min(s.now || 1, max(s));
  const after = (s, n, st) => STAGES.indexOf(stage(s, n)) >= STAGES.indexOf(st);
  function picker(s, n) { const st = stop(s, n), cs = crews(s).filter(c => c.id !== 'away'); return cs.find(c => c.id === st.crew) || cs[(n - 1) % (cs.length || 1)]; }

  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '');
  function same(a, b) { a = norm(a); b = norm(b); if (!a || !b) return false; return a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))); }

  // A stop is open when its crew told everyone where it is. Anything saved before that choice existed was a secret, and stays one.
  function guesses(s, n) {
    if (stop(s, n).open) return [];
    const st = stop(s, n), g = (s.guesses || {})['s' + n] || {}, pk = picker(s, n);
    return Object.entries(g).map(([pid, t]) => {
      const p = (s.players || {})[pid]; if (!p || !pk || p.crew === pk.id) return null;
      const forced = (st.right || {})[pid];
      return { pid, name: p.name, crew: p.crew, text: t, right: forced === undefined ? same(t, st.pick) : !!forced };
    }).filter(Boolean);
  }

  // Bonus for a close pick. A drive earns it from the map estimate, never from the clock.
  function hop(s, n) {
    const st = stop(s, n); if (n === 1 || !after(s, n, 'here')) return null;
    if (st.mode === 'drive') return { ok: !!st.near, drive: true };
    if (!st.leftAt || !st.arrivedAt) return { ok: false };
    const m = (st.arrivedAt - st.leftAt) / 6e4; return { ok: m <= (s.hopMin || 15), min: Math.max(1, Math.round(m)) };
  }

  function rating(s, n) {
    const rs = Object.entries((s.ratings || {})['s' + n] || {}).filter(([pid]) => (s.players || {})[pid]).map(([, r]) => r).filter(r => CATS.every(c => r[c] >= 1));
    if (!rs.length) return null;
    const out = { votes: rs.length }; CATS.forEach(c => out[c] = rs.reduce((a, r) => a + r[c], 0) / rs.length * 2);
    out.score = Math.round((out.fun + out.venue + out.drink + out.finest * 2) / 5 * 10) / 10; return out;
  }

  function line(s) {
    const v = Object.entries(s.lines || {}).filter(([pid]) => (s.players || {})[pid]).map(([, n]) => +n).filter(n => n > 0).sort((a, b) => a - b);
    if (!v.length) return null; const m = v.length >> 1;
    return { at: v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2, votes: v.length };
  }

  function ideas(s) {
    const need = s.need || 3;
    return Object.entries(s.ideas || {}).map(([id, i]) => {
      const vs = Object.values(i.votes || {}), up = vs.filter(v => v > 0).length, down = vs.filter(v => v < 0).length;
      return { id, ...i, up, down, need, state: i.done ? 'done' : i.off ? 'off' : i.on || up - down >= need ? 'on' : 'open' };
    }).sort((a, b) => (b.up - b.down) - (a.up - a.down) || a.at - b.at);
  }

  function points(s) {
    const t = {}, log = []; crews(s).forEach(c => t[c.id] = 0);
    const add = (id, p, why) => { if (id in t) { t[id] += p; log.push({ crew: id, pts: p, why }); } };
    for (let n = 1; n <= max(s); n++) {
      if (!after(s, n, 'here')) continue;
      const pk = picker(s, n); if (!pk) continue;
      const gs = guesses(s, n), hit = new Set(gs.filter(g => g.right).map(g => g.crew));
      hit.forEach(c => add(c, PTS.guess, `Guessed stop ${n}`));
      if (gs.length && !hit.size) add(pk.id, PTS.stumped, `Stumped everyone on stop ${n}`);
      if ((hop(s, n) || {}).ok) add(pk.id, PTS.hop, `Close pick for stop ${n}`);
      const r = stage(s, n) === 'done' && rating(s, n); if (r) add(pk.id, Math.round(r.score), `Stop ${n} rated ${r.score.toFixed(1)}`);
    }
    ideas(s).filter(i => i.state === 'done').forEach(i => add(i.crew, PTS.idea, `Idea done: ${i.text}`));
    Object.values(s.adj || {}).forEach(a => add(a.crew, a.pts, a.why || 'Host call'));
    return { totals: t, log };
  }

  function ranking(s) {
    const l = line(s), out = [];
    for (let n = 1; n <= max(s); n++) { const r = stage(s, n) === 'done' && rating(s, n); if (r) out.push({ n, name: stop(s, n).pick, crew: picker(s, n), ...r, verdict: l ? (r.score >= l.at ? 'finest' : 'out') : null }); }
    return out.sort((a, b) => b.score - a.score);
  }

  root.OTF = { STAGES, CATS, PTS, put, patch, crews, max, stop, stage, now, after, picker, same, guesses, hop, rating, line, ideas, points, ranking, clone };
  if (typeof module !== 'undefined') module.exports = root.OTF;
})(typeof window !== 'undefined' ? window : globalThis);
