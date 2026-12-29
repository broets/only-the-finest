// Saved crews: one list on this phone that both games read and write.
(function (root) {
  const KEY = 'otf:groups', clean = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(g => g && Array.isArray(g.crews)) : []; } catch { return []; } };
  const write = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } };
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const people = g => g.crews.flatMap(c => c.people);
  root.Saved = {
    list: read, people,
    title: g => g.crews.length > 1 ? and(g.crews.map(c => c.name || and(c.people))) : g.crews[0].name || (p => p.length > 3 ? `${p.slice(0, 2).join(', ')} and ${p.length - 2} more` : and(p))(people(g)),
    // Saving the same crews again brings them up to date instead of making a second copy.
    save(crews) {
      crews = crews.map(c => ({ name: clean(c.name), people: [...new Set((c.people || []).map(clean).filter(Boolean))].slice(0, 20) })).filter(c => c.name || c.people.length); if (!crews.length) return false;
      const id = g => g.crews.length > 1 ? g.crews.map(c => c.name || c.people.join()).sort().join('|').toLowerCase() : people(g).slice().sort().join('|').toLowerCase(), g = { crews };
      return write([g, ...read().filter(x => id(x) !== id(g))].slice(0, 12));
    },
    drop(i) { const l = read(); l.splice(i, 1); write(l); },
    // Names for Impostor: short, and no two alike.
    names(list) { const out = []; for (const x of list) { const n = clean(x).slice(0, 16).trim(); if (!n) continue; let m = n; for (let i = 2; out.some(o => o.toLowerCase() === m.toLowerCase()); i++) m = `${n.slice(0, 13)} ${i}`; out.push(m); } return out.slice(0, 20); }
  };
})(window);
