// Small QR maker: text -> square array of booleans (byte mode, low error correction).
// Returns null when the text is too long to scan comfortably from a phone screen.
(function (root) {
  const ECC = [0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26];
  const BLK = [0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12];
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; };
  function divisor(n) { const d = Array(n).fill(0); d[n - 1] = 1; let r = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { d[j] = mul(d[j], r); if (j + 1 < n) d[j] ^= d[j + 1]; } r = mul(r, 2); } return d; }
  function remainder(data, d) { const r = d.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); d.forEach((c, i) => r[i] ^= mul(c, f)); } return r; }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

  root.makeQR = function (text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; const cap = v => raw(v) - ECC[v] * BLK[v];
    while (v < 26 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > cap(v) * 8) v++;
    if (v > 20) return null;
    const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push(val >>> i & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const capBits = cap(v) * 8; put(0, Math.min(4, capBits - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < capBits; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // split into blocks, add error correction, interleave
    const nb = BLK[v], ne = ECC[v], total = raw(v), short = nb - total % nb, len = Math.floor(total / nb), div = divisor(ne), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + len - ne + (i < short ? 0 : 1)); k += d.length; const e = remainder(d, div); if (i < short) d.push(0); blocks.push(d.concat(e)); }
    const code = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== len - ne || j >= short) code.push(b[i]); });
    // draw
    const S = v * 4 + 17, m = Array.from({ length: S }, () => Array(S).fill(false)), fn = m.map(r => r.slice());
    const set = (x, y, d) => { m[y][x] = !!d; fn[y][x] = true; };
    for (let i = 0; i < S; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [S - 4, 3], [3, S - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < S && y >= 0 && y < S) set(x, y, d !== 2 && d !== 4); }
    if (v > 1) {
      const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, pos = [6]; for (let p = S - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
      pos.forEach((x, i) => pos.forEach((y, j) => { if (i === 0 && j === 0 || i === 0 && j === n - 1 || i === n - 1 && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    const format = k => {
      const d = 1 << 3 | k; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (d << 10 | r) ^ 0x5412, g = i => b >>> i & 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(S - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, S - 15 + i, g(i)); set(8, S - 8, 1);
    };
    format(0);
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = S - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >>> i & 1); set(c, a, b >>> i & 1); } }
    let i = 0;
    for (let right = S - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let t = 0; t < S; t++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? S - 1 - t : t; if (!fn[y][x] && i < code.length * 8) { m[y][x] = !!(code[i >>> 3] >>> 7 - (i & 7) & 1); i++; } } }
    const flip = k => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!fn[y][x] && !MASK[k](x, y)) m[y][x] = !m[y][x]; };
    const cost = () => { let c = 0; for (let a = 0; a < S; a++) for (const get of [b => m[a][b], b => m[b][a]]) { let run = 1; for (let b = 1; b < S; b++) { if (get(b) === get(b - 1)) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else run = 1; } }
      for (let y = 1; y < S; y++) for (let x = 1; x < S; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) c += 3; return c; };
    let best = 0, low = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(k); const c = cost(); if (c < low) { low = c; best = k; } flip(k); }
    flip(best); format(best);
    return m;
  };
  if (typeof module !== 'undefined') module.exports = { makeQR: root.makeQR };
})(typeof window !== 'undefined' ? window : globalThis);
