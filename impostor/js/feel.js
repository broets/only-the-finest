// Shared by both games. Changes only the parts of a screen that are different, so nothing jumps,
// taps never land on a button that was just replaced, and colours can fade from one state to the next.
(function (root) {
  const still = () => !!(root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const key = n => n.nodeType !== 1 ? '' : n.id ? '#' + n.id : n.getAttribute('data-k') || ['data-a', 'data-act'].map(a => n.hasAttribute(a) ? n.getAttribute(a) + ':' + (n.getAttribute('data-v') || '') : '').join('');
  const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && key(a) === key(b);
  const own = (n, a) => a === 'open' && /^(DETAILS|DIALOG)$/.test(n.nodeName); // the person opened it; leave it open
  function node(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !own(a, name)) a.removeAttribute(name);
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value && !own(a, name)) a.setAttribute(name, value);
    if (a.nodeName === 'TEXTAREA') return;
    kids(a, b);
    // What someone typed stays. An empty box goes back to its starting words.
    if (a.nodeName === 'INPUT' && !a.value && b.getAttribute('value') && a !== document.activeElement) a.value = b.getAttribute('value');
    if (a.nodeName === 'SELECT' && a.dataset.c) a.value = b.value;
  }
  function kids(a, b) {
    // Clear out what is gone first, so the box someone is typing in never has to move (moving it would close the keyboard).
    const stay = new Set([...b.childNodes].map(key)); for (const n of [...a.childNodes]) if (key(n) && !stay.has(key(n))) n.remove();
    let x = a.firstChild;
    for (const y of [...b.childNodes]) {
      if (x && same(x, y)) { node(x, y); x = x.nextSibling; continue; }
      let m = null; if (key(y)) for (m = x; m && !same(m, y);) m = m.nextSibling;
      if (m) { while (x !== m && !key(x)) { const n = x.nextSibling; x.remove(); x = n; } if (x !== m) a.insertBefore(m, x); else x = m.nextSibling; node(m, y); } else a.insertBefore(document.importNode(y, true), x);
    }
    while (x) { const n = x.nextSibling; x.remove(); x = n; }
  }
  const HOW = ['go-next', 'go-back', 'go-fade'];
  root.Feel = {
    still,
    morph(el, html) { const t = document.createElement(el.nodeName); t.innerHTML = html; kids(el, t); },
    swap(el, html, how) { el.classList.remove(...HOW); el.innerHTML = html; if (how) { void el.offsetWidth; el.classList.add('go-' + how); clearTimeout(el.feelT); el.feelT = setTimeout(() => el.classList.remove(...HOW), 700); } },
    // Counts up to a score the first time it is shown.
    count(el) {
      const to = +el.dataset.count, t0 = performance.now(), ms = 1100; if (still() || !to) return;
      const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(1); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(t0);
    },
    open(d) { clearTimeout(d.feelT); d.classList.remove('bye', 'home', 'drag'); d.style.transform = ''; if (!d.open) { d.classList.add('rise'); setTimeout(() => d.classList.remove('rise'), 450); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } },
    close(d) {
      if (!d.open || d.classList.contains('bye')) return;
      const end = () => { d.classList.remove('bye', 'home'); d.style.transform = ''; if (d.close) d.close(); else d.removeAttribute('open'); };
      if (still()) return end(); d.classList.remove('drag', 'home', 'rise'); d.classList.add('bye'); d.feelT = setTimeout(end, 210);
    },
    // Pull a sheet down to put it away.
    drag(d, shut) {
      let y0 = null, by = 0;
      d.addEventListener('touchstart', e => { y0 = d.scrollTop <= 0 && e.touches.length === 1 && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) ? e.touches[0].clientY : null; by = 0; }, { passive: true });
      d.addEventListener('touchmove', e => { if (y0 === null) return; by = e.touches[0].clientY - y0; if (by <= 0) { if (d.classList.contains('drag')) { d.style.transform = ''; d.classList.remove('drag'); } if (by < -6) y0 = null; return; } if (by > 6) { d.classList.add('drag'); d.style.transform = `translateY(${by}px)`; if (e.cancelable) e.preventDefault(); } }, { passive: false });
      const end = () => { if (y0 === null) return; y0 = null; d.classList.remove('drag'); if (by > 90) shut(); else if (by > 0) { d.classList.add('home'); d.style.transform = ''; } };
      d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
    }
  };
})(window);
