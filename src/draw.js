// ── Drawing. Never redraw under someone who is typing. ──
let typedAt = 0; addEventListener('input', () => { typedAt = Date.now(); }, true);
setInterval(() => { if (dirty && !pressing && Date.now() - typedAt > 8000 && shownKey !== stageKey()) render(true); }, 2000);
const stageKey = () => [room, S.now, G.stage(S, G.now(S)), !!S.over].join(); let shownKey = '';
const mine = new Set(); // stops this phone revealed
let lastKey = '', shown = 1, pressing = false;
addEventListener('pointerdown', () => { pressing = true; }, true);
for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => setTimeout(() => { pressing = false; if (dirty) render(); }, 60), true);
// Which way the next screen should glide in from.
const TABS = ['tonight', 'ideas', 'finest', 'crews'], counted = new Set(); let wasLive = false, was = null;
function way() {
  const n = { room, mode, step, door, tab, at: G.now(S) * 9 + G.STAGES.indexOf(G.stage(S, G.now(S))) + (S.over ? 99 : 0) }, o = was; was = n;
  if (!o) return ''; const go = d => d > 0 ? 'next' : 'back';
  if (o.room !== n.room) return n.room ? 'next' : 'back'; if (o.mode !== n.mode) return n.mode ? 'next' : 'back'; if (o.step !== n.step) return go(n.step - o.step);
  if (o.door !== n.door) return n.door ? 'next' : 'back'; if (o.tab !== n.tab) return go(TABS.indexOf(n.tab) - TABS.indexOf(o.tab)); return o.at !== n.at ? go(n.at - o.at) : 'fade';
}
function playHead() {
  const on = tab === 'tonight', n = G.now(S);
  return `<div class="top"><div><b class="where">${on && !S.over ? `Stop ${n} of ${G.max(S)}` : esc(S.title || 'Only the Finest')}</b><span class="${link === 'on' ? 'ok' : ''}" id="link">${linkText()}</span></div>${away() ? '' : rideHome()}</div>${on ? `<div class="block">${street()}</div>` : ''}`;
}
function render(force) {
  const a = document.activeElement;
  if (!force && (pressing || a && /INPUT|SELECT/.test(a.tagName))) { dirty = true; return; }
  dirty = false; shown = G.now(S); shownKey = stageKey();
  const ready = !mode && room && me() && S.crews, key = [mode + step + room + door + !!S.plan + !!S.crews, !!ready, tab, S.now, G.stage(S, G.now(S)), !!S.over].join(), open = [...document.querySelectorAll('details[id][open]')].map(d => d.id);
  if (key !== lastKey && !lastKey.startsWith([mode + step + room + door + !!S.plan + !!S.crews, !!ready, tab, S.now].join() + ',' + G.stage(S, G.now(S)))) scrollTo(0, 0);
  if (key !== lastKey) hush = null;
  const fresh = key !== lastKey, how = fresh && way(); lastKey = key;
  document.body.className = ready ? 'playing at-' + (tab === 'tonight' ? S.over ? 'over' : G.stage(S, shown) : tab) : mode ? 'asking' : !room && !door && !framed ? 'door' : 'welcome';
  Feel.morph($('head'), lights() + (ready ? playHead() : `${!room && door && !mode && !framed ? B('backdoor', I('back') + 'All games', 'home') : ''}<h1>${esc((S.plan && S.plan.title) || S.title || 'Only the Finest')}</h1>${mode ? '' : skyline()}`));
  const html = mode === 'admin' ? adminPage() : mode === 'book' ? interview() : !room ? start() : S.plan ? planPage() : !ready ? join() : { tonight, ideas: ideasTab, finest: finestTab, crews: crewsTab }[tab]();
  if (fresh) Feel.swap($('app'), html, how); else Feel.morph($('app'), html);
  $('nav').hidden = !ready; const wait = ready ? G.ideas(S).filter(i => i.state === 'open' && !(i.votes || {})[pid]).length : 0;
  Feel.morph($('nav'), [['tonight', 'Tonight'], ['ideas', 'Ideas' + (wait ? ` (${wait})` : '')], ['finest', 'The list'], ['crews', 'Crews']].map(([k, t]) => B('tab', I(k) + `<span>${t}</span>`, tab === k ? 'on' : '', k)).join(''));
  document.querySelectorAll('[data-count]').forEach(e => { const k = room + e.dataset.n; if (!counted.has(k)) { counted.add(k); if (wasLive) Feel.count(e); } }); wasLive = !!ready;
  open.forEach(id => { if ($(id)) $(id).open = true; });
  if (ready) for (let n = 1; n <= G.now(S); n++) if (mine.has(n) || mem.get('admin')) scout(n);
  if (sheet === 'go' && !G.stop(S, G.now(S)).pick || sheet === 'won' && !S.game) sheet = null;
  if (!['add', 'ask', 'who', 'games', 'places'].includes(sheet)) drawSheet();
}
document.addEventListener('focusout', () => setTimeout(() => { if (dirty) render(); }, 300));
