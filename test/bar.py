# A rough night out: 8 phones, dropped signal, late and double taps, six stops.
import json,time,urllib.request,random
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
db=lambda:[v for v in json.loads(urllib.request.urlopen(U+'_db').read()).values() if 'crews' in v][0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n,sw='block'):
        c=b.new_context(viewport={'width':320 if n=='Small' else 390,'height':640},is_mobile=True,has_touch=True,service_workers=sw); 
        if sw=='block': c.route('**/fonts.g*',lambda r:r.abort())
        g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(9000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    A=phone('Host'); A.goto(U); (A.locator('[data-a=nightout]').click() if A.locator('[data-a=nightout]').count() else None); A.locator('#d-quick summary').click(); A.fill('#n-me','Host'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for(); link=A.url
    P={'Host':A}
    for n,c in(('Ann','c1'),('Bob','c1'),('Cat','c2'),('Dov','c3'),('Small','c1'),('Far1','away'),('Far2','away')):
        if n=='Dov': c='c2'
        g=phone(n); g.goto(link); g.fill('#j-me',n); tap(g,'join',c); g.locator('#nav').wait_for(); P[n]=g
    tap(A,'tab','tonight'); lead={'c1':P['Ann'],'c2':A}; other={'c1':A,'c2':P['Ann']}
    for n in range(1,7):
        c='c1' if n%2 else 'c2'; L,O=lead[c],other[c]; see(L,f'Stop {n} is yours'); tap(L,'hush'); L.fill('#k-pick',f'Place {n}'); L.fill('#k-hint',f'hint {n}'); tap(L,'seal'); see(O,f'hint {n}'); see(P['Far1'],f'hint {n}')
        P['Far1'].fill('#g-t',f'place {n}'); tap(P['Far1'],'guess'); see(L,'1 guess in')
        if n==1: tap(L,'arrive')
        else:
            if n==2: # someone is mid-word when the group leaves
                T=P['Bob']; T.focus('#g-t'); T.keyboard.type('pla')
            tap(L,'leave','walk'); see(O,'Your carriage awaits')
            if n==2: tap(T,'guess'); see(T,'Too late. Guessing is closed'); assert 'Your carriage' in T.inner_text('body'); assert len(db()['guesses']['s2'])==1; print('late guess ok')
            if n==3: # a phone in a dead zone taps, the group moves on, then it wakes up
                Z=P['Bob']; Z.context.set_offline(True); tap(Z,'arrive'); time.sleep(.3)
            tap(L,'arrive')
        see(O,f'Place {n}'); tap(L,'stage','vote'); see(O,'was it the finest')
        if n==3:
            Z.context.set_offline(False); time.sleep(5); assert db()['stops']['s3']['stage']=='vote',db()['stops']['s3']; see(Z,'was it the finest'); print('dead zone replay ok')
        for k,g in P.items():
            if k.startswith('Far'): assert g.locator('[data-a=rate]').count()==0; continue
            if n==4 and k=='Cat': g.context.set_offline(True)
            for q in('fun','venue','drink','finest'): tap(g,'rate',f'{q}:{random.randint(3,5)}')
        if n==4:
            G=P['Cat']; see(G,'taps are saved'); G.context.set_offline(False); see(L,'6 of 6 votes in'); print('offline votes ok')
        see(L,'6 of 6 votes in')
        if n==5: # two phones close at the same moment
            M=P['Bob']; at=int(time.time()*1000)+1200; [g.evaluate("t=>{setTimeout(()=>document.querySelector('[data-a=close]').click(),t-Date.now())}",at) for g in(M,L)]; time.sleep(1.5); time.sleep(1); assert db()['now']==6,db()['now']; assert db().get('stops',{}).get('s6',{}).get('stage') is None; print('double tap ok')
        else: tap(L,'close')
    see(P['Far2'],'takes the night'); d=db(); assert d['over'] and all(d['stops'][f's{i}']['stage']=='done' for i in range(1,7)); assert all(len(d['ratings'][f's{i}'])==6 for i in range(1,7)); 
    pts={k:g for k,g in P.items()}; t=[(tap(g,'tab','crews'),g.locator('#app section').first.inner_text())[1].split('\nWhere')[0] for g in P.values()]; score=[[x for x in y.split('\n') if x.isdigit()] for y in t]; assert all(x==score[0] for x in score),score; print('all phones agree',score[0])
    for k,g in P.items():
        for tb in('tonight','ideas','finest','crews'):
            tap(g,'tab',tb); o=g.evaluate('document.documentElement.scrollWidth-innerWidth')
            if o>0: errs.append(f'overflow {k} {tb} {o}')
    # opens with no signal at all
    S=phone('SW','allow'); S.goto(link); S.locator('[data-a=join]').first.wait_for(); S.fill('#j-me','Sig'); tap(S,'join','c1'); S.locator('#nav').wait_for(); time.sleep(1.5); S.reload(); S.locator('#nav').wait_for(); time.sleep(1); S.context.set_offline(True); S.reload(); S.locator('#nav').wait_for(); see(S,'takes the night'); see(S,'Weak signal'); S.context.set_offline(False); S.wait_for_function("document.getElementById('link').textContent=='Live'",timeout=30000); print('opens offline ok')
    b.close()
print('ERRORS',errs)
