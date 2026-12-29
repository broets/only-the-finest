// Game rules with no page code. Every phone holding the same game code and round
// number works out the same word and impostors, so no server is needed.
(function (root) {
  function rng(key) { // text key -> repeatable 0..1 numbers
    let h = 1779033703 ^ key.length;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16;
    return () => {
      h = h + 0x6D2B79F5 | 0;
      let t = Math.imul(h ^ h >>> 15, 1 | h);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const maxImpostors = n => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));

  function card(text) { // "🐶 Dog" -> picture + word
    const m = /^(\p{Extended_Pictographic}\S*)\s+(.+)$/u.exec(text);
    return m ? { pic: m[1], word: m[2] } : { pic: '', word: text };
  }
  // cfg: { seed, names, cats:[ids], k, clue:'none'|'category'|'similar', timer, own:[{name,words}] }
  function pool(cfg, packs) {
    const out = [];
    for (const p of packs) if (cfg.cats.includes(p.id)) for (const w of p.words) { const [a, b] = w.split('|'); out.push({ cat: p.name, a, b, pair: true }); }
    for (const p of cfg.own || []) {
      const w = p.words;
      // "word|similar" lines are pairs; a plain word borrows the next line as its similar word
      w.forEach((t, i) => { const [a, b] = t.split('|'); out.push(b ? { cat: p.name, a, b, pair: true } : { cat: p.name, a, b: w[(i + 1) % w.length].split('|')[0] }); });
    }
    return out;
  }
  function deal(cfg, round, packs) {
    const words = pool(cfg, packs), n = words.length;
    const cycle = Math.floor((round - 1) / n);
    const pick = shuffle(words, rng(cfg.seed + '/deck/' + cycle))[(round - 1) % n];
    const r = rng(cfg.seed + '/round/' + round);
    r();
    const swap = r() < .5 && !!pick.pair;
    const order = shuffle(cfg.names.map((_, i) => i), r);
    return {
      cat: pick.cat, word: card(swap ? pick.b : pick.a), similar: card(swap ? pick.a : pick.b),
      impostors: order.slice(0, Math.min(cfg.k, maxImpostors(cfg.names.length))).sort((a, b) => a - b),
      start: Math.floor(r() * cfg.names.length)
    };
  }
  // accused / guessed are player indexes. Returns points earned this round.
  function score(count, impostors, accused, guessed) {
    const caught = impostors.filter(i => accused.includes(i));
    return Array.from({ length: count }, (_, i) =>
      !impostors.includes(i) ? caught.length : !caught.includes(i) ? 2 : guessed.includes(i) ? 1 : 0);
  }

  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const CLUES = ['none', 'category', 'similar'];
  function encode(c) {
    return 'g1.' + b64(JSON.stringify([c.seed, c.names, c.cats.join('.'), c.k, CLUES.indexOf(c.clue), c.timer, (c.own || []).map(p => [p.name, p.words])]));
  }
  function decode(text) { // accepts a bare code or a whole link; null when it isn't a game
    const m = /g1\.([\w-]+)/.exec(text || '');
    if (!m) return null;
    try {
      const [seed, names, cats, k, clue, timer, own] = JSON.parse(unb64(m[1]));
      const str = v => typeof v === 'string' && v.length > 0 && v.length <= 60;
      const ok = str(seed) && Array.isArray(names) && names.length >= 3 && names.length <= 20 && names.every(str) &&
        typeof cats === 'string' && [1, 2, 3].includes(k) && CLUES[clue] && Number.isFinite(timer) && Array.isArray(own) &&
        own.every(p => Array.isArray(p) && str(p[0]) && Array.isArray(p[1]) && p[1].length > 1 && p[1].every(str));
      if (!ok) return null;
      const cfg = { seed, names, cats: cats.split('.').filter(Boolean), k, clue: CLUES[clue], timer, own: own.map(p => ({ name: p[0], words: p[1] })) };
      return pool(cfg, root.PACKS || []).length ? cfg : null;
    } catch { return null; }
  }
  const api = { rng, shuffle, maxImpostors, card, pool, deal, score, encode, decode };
  root.Engine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
