# Family night: host plus four phones that follow the host, and one that loses signal.
import time,json,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':740},is_mobile=True,has_touch=True,service_workers='block'); c.route('**/fonts.g*',lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(9000); return g
    act=lambda g,a,v=None: g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    H=phone('Host'); H.goto(U); see(H,'What are we playing'); H.screenshot(path='/tmp/i0.png',full_page=True); H.get_by_text('Family time').click(); see(H,'Who’s playing')
    names=['Mom','Dad','Kid','Teen','Nan']
    for n in names: H.fill('#player',n); H.keyboard.press('Enter')
    act(H,'mode','link'); act(H,'start'); see(H,'Get everyone in'); link=H.input_value('#share'); assert '#r' in link and len(link)<70,link; H.screenshot(path='/tmp/i1.png',full_page=True)
    P={}
    for i,n in enumerate(names[1:],1):
        g=phone(n); g.goto(link); see(g,'Which one are you'); act(g,'gme',i); P[n]=g
    act(H,'mine'); act(H,'iam',0)
    def word(g): g.locator('#card').click(); g.wait_for_timeout(550); t=g.locator('#face .big').inner_text(); g.locator('#card').click(); g.wait_for_timeout(550); return t
    for rnd in(1,2,3):
        for g in P.values(): see(g,f'round {rnd}')
        w=[word(H)]+[word(g) for g in P.values()]; assert w.count('Impostor')==1 and len(set(w))==2,w
        bad=w.index('Impostor'); secret=[x for x in w if x!='Impostor'][0]
        act(H,'talk')
        for g in P.values(): see(g,'goes first')
        if rnd==1: P['Kid'].wait_for_timeout(1200); assert 'rgb(255, 203' in P['Kid'].evaluate('getComputedStyle(document.body).backgroundColor'),P['Kid'].evaluate('getComputedStyle(document.body).backgroundColor'); P['Kid'].screenshot(path='/tmp/i2.png',full_page=True)
        if rnd==2: P['Teen'].context.set_offline(True)
        act(H,'vote'); see(P['Dad'],'Time to vote'); 
        guess=bad if rnd<3 else (bad+1)%5
        act(H,'accuse',guess); act(H,'reveal'); H.locator('#card').click(); H.wait_for_timeout(600); H.locator('#pass').click()
        if rnd<3:
            see(H,'One last chance'); time.sleep(.4); assert secret not in P['Dad'].inner_text('body'); act(H,'guess',0)
        see(H,'Scores'); see(P['Dad'],'Scores'); assert secret in P['Dad'].inner_text('body')
        h=H.locator('.score').first.inner_text().split(); d=P['Dad'].locator('.score').first.inner_text().split(); assert sorted(h)==sorted(d),(h,d)
        if rnd==1: P['Dad'].screenshot(path='/tmp/i3.png',full_page=True)
        if rnd==2: P['Teen'].context.set_offline(False)
        if rnd<3: act(H,'next')
    print('three rounds in step ok')
    P['Kid'].reload(); see(P['Kid'],'Kid, round 3'); H.reload(); see(H,'Scores')
    act(H,'setup'); see(P['Dad'],'changing the game'); act(H,'drop'); act(H,'start'); see(H,'Get everyone in'); act(H,'mine')
    for n in('Kid','Dad'): see(P[n],f'{n}, round 1')
    print('player change ok')
    for g in[H]+list(P.values()):
        o=g.evaluate('document.documentElement.scrollWidth-innerWidth'); 
        if o>0: errs.append(f'overflow {o}')
    X=phone('pass'); X.goto(U+'impostor/'); [ (X.fill('#player',n),X.keyboard.press('Enter')) for n in names[:3]]; act(X,'start'); see(X,'First up'); X.get_by_text('Host').first.click(); print('pass one phone ok')
    N=phone('none'); N.goto(U+'impostor/#r'+'a'*18); see(N,'No game here yet'); act(N,'leave'); see(N,'Who’s playing'); b.close()
print('ERRORS',errs)
