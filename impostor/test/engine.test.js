const test = require('node:test'), assert = require('node:assert');
const { PACKS } = require('../js/words.js');
const E = require('../js/engine.js');
const names = ['Ann', 'Bo', 'Cy', 'Di', 'Zoë'];
const cfg = (o = {}) => ({ seed: 'abc', names, cats: ['an', 'fo'], k: 1, clue: 'none', timer: 120, own: [], ...o });

test('every word is a pair, unique, and picture packs have pictures', () => {
  const seen = new Set();
  for (const p of PACKS) for (const w of p.words) {
    const two = w.split('|'); assert.equal(two.length, 2, w);
    for (const t of two) { const c = E.card(t); assert.ok(!seen.has(c.word), 'repeat: ' + c.word); seen.add(c.word); if (p.pic) assert.ok(c.pic, t); }
  }
});
test('phones with the same code agree on every round', () => {
  const c = cfg({ k: 2, clue: 'similar', own: [{ name: 'Us', words: ['Grandpa', 'The lake'] }] }), d = E.decode('https://x.io/#' + E.encode(c));
  assert.deepEqual(d, c);
  for (let r = 1; r < 60; r++) assert.deepEqual(E.deal(d, r, PACKS), E.deal(c, r, PACKS));
});
test('no word repeats until the deck runs out', () => {
  const n = E.pool(cfg(), PACKS).length, s = new Set();
  for (let r = 1; r <= n; r++) { const d = E.deal(cfg(), r, PACKS); s.add([d.word.word, d.similar.word].sort().join()); }
  assert.equal(s.size, n);
});
test('impostor and starter are spread evenly', () => {
  const imp = names.map(() => 0), st = names.map(() => 0);
  for (let i = 0; i < 5000; i++) { const d = E.deal(cfg({ seed: 's' + i }), 1 + i % 9, PACKS); imp[d.impostors[0]]++; st[d.start]++; }
  for (const c of [...imp, ...st]) assert.ok(c > 850 && c < 1150, String([imp, st]));
});
test('impostors never reach half the table', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 12].map(E.maxImpostors), [1, 1, 2, 2, 3, 3]);
  assert.equal(E.deal(cfg({ names: names.slice(0, 3), k: 3 }), 1, PACKS).impostors.length, 1);
});
test('scoring', () => {
  assert.deepEqual(E.score(4, [1], [1], []), [1, 0, 1, 1]);
  assert.deepEqual(E.score(4, [1], [1], [1]), [1, 1, 1, 1]);
  assert.deepEqual(E.score(4, [1], [0], []), [0, 2, 0, 0]);
  assert.deepEqual(E.score(5, [1, 2], [1, 0], []), [1, 0, 2, 1, 1]);
});
test('bad codes are refused', () => { for (const x of ['', 'hello', 'g1.abc', 'g1.' + btoa('[]'), null]) assert.equal(E.decode(x), null); });
test('custom packs mix pairs and plain words', () => {
  const own = [{ name: 'Us', words: ['🏕️ Tent|Cabin', 'Lake', 'Boat|Canoe', 'Map'] }], c = cfg({ cats: [], own });
  assert.deepEqual(E.decode(E.encode(c)), c);
  for (let r = 1; r <= 40; r++) { const d = E.deal(c, r, PACKS); assert.notEqual(d.word.word, d.similar.word); assert.ok(!(d.word.word + d.similar.word).includes('|')); }
});
