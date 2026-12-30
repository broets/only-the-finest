import json,urllib.request,time
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'
import sys
def get(p): return urllib.request.urlopen(U+p).read()
errs=[];fail=[0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block')
        c.route('**/fonts.g*',lambda r:r.abort())
        c.route('**/nominatim.openstreetmap.org/**',lambda r:r.fulfill(json=[{'name':'The Tin Cup','lat':'43.1','lon':'-77.4','display_name':'x','address':{'house_number':'12','road':'Main <St>','village':'Testville','state':'New York'}}] if fail[0]==0 else [],headers={'Access-Control-Allow-Origin':'*'}))
        c.route('**/photon.komoot.io/**',lambda r:r.abort())
        g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(6000); return g
    def tap(g,a,v=None): g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    def see(g,t): g.get_by_text(t).first.wait_for()
    def ov(g,w): 
        x=g.evaluate('document.documentElement.scrollWidth-innerWidth'); 
        if x>0: errs.append(f'overflow {w} {x}')
    A=phone('A'); A.goto(U); A.screenshot(path='/tmp/0.png',full_page=True); ov(A,'start')
    (A.locator('[data-a=nightout]').click() if A.locator('[data-a=nightout]').count() else None); A.locator('#d-quick summary').click(); A.fill('#n-me','Capn'); A.fill('#n-db','http://localhost:8123'); tap(A,'create'); see(A,'Bring people in'); A.wait_for_function("document.getElementById('link').textContent=='Live'")
    A.screenshot(path='/tmp/1.png',full_page=True); link=A.url; print(link)
    B=phone('B');C=phone('C');Z=phone('Z')
    for g,n,c in((B,'Bro','c1'),(C,'Sis','c1'),(Z,'Remote <b>','away')):
        g.goto(link); g.fill('#j-me',n); g.screenshot(path='/tmp/j.png',full_page=True); tap(g,'join',c); g.locator('#nav').wait_for()
    tap(A,'tab','tonight'); see(A,'choosing stop 1'); 
    B.fill('#k-pick','The Tin Cup'); tap(B,'hush'); assert B.input_value('#k-pick')=='The Tin Cup'; B.fill('#k-hint','Bad art'); tap(B,'findaddr'); B.locator('.hit').first.click(timeout=15000)
    assert B.input_value('#k-addr')=='12 Main <St>, Testville, New York',B.input_value('#k-addr'); assert B.input_value('#k-hint')=='Bad art'
    B.screenshot(path='/tmp/8.png',full_page=True); tap(B,'seal'); see(B,'Testville')
    tap(B,'sheet','go'); B.screenshot(path='/tmp/s1.png')
    u=B.get_by_role('link',name='Uber').first.get_attribute('href'); assert u.startswith('uber://?') and 'dropoff[latitude]=43.1' in u and 'Tin%20Cup' in u,u
    assert 'destination[longitude]=-77.4' in B.get_by_role('link',name='Lyft').first.get_attribute('href'); tap(B,'shut')
    see(A,'Bad art'); see(Z,'Bad art'); assert 'Tin Cup' not in A.inner_text('body')
    # typing survives live updates
    A.focus('#g-t'); A.keyboard.type('tin '); 
    Z.locator('#d-toast summary').click(); Z.fill('#t-t','Cheers <img src=x onerror=alert(1)>'); tap(Z,'toast'); time.sleep(.5); A.keyboard.type('cup'); assert A.input_value('#g-t')=='tin cup'
    tap(A,'guess'); see(A,'You said tin cup'); see(A,'Cheers <img')
    A.screenshot(path='/tmp/2.png',full_page=True); ov(A,'guess')
    assert 'Testville' not in A.inner_text('body') and 'Testville' not in Z.inner_text('body') and Z.locator('[data-a=peek]').count()==0
    tap(A,'sheet','home'); tap(A,'addride'); A.screenshot(path='/tmp/s2.png'); A.fill('#r-name','Sam'); A.fill('#r-tel','(585) 555-0142'); A.locator('#addform button').click(); A.screenshot(path='/tmp/s3.png'); h=A.get_by_role('link',name='Call').get_attribute('href'); assert h=='tel:5855550142',h
    tap(A,'shut'); assert '555-0142' not in get('_db').decode()
    tap(A,'peek'); see(A,'Say nothing'); see(A,'Testville'); assert A.locator('#g-t').count()==0; A.screenshot(path='/tmp/9.png',full_page=True); ov(A,'peek')
    tap(B,'editpick'); assert B.input_value('#k-addr').startswith('12 Main'); fail[0]=1; tap(B,'findaddr'); B.get_by_text('find it.').first.wait_for(timeout=20000)
    B.fill('#k-addr','99 Other Rd'); tap(B,'savepick'); see(A,'99 Other Rd'); tap(A,'sheet','go'); assert 'latitude' not in A.get_by_role('link',name='Uber').first.get_attribute('href'); tap(A,'shut')
    tap(B,'arrive'); see(A,'The Tin Cup'); A.screenshot(path='/tmp/h.png',full_page=True); tap(A,'sheet','home'); assert 'Tin%20Cup' in A.get_by_role('link',name='Text Sam').get_attribute('href'); tap(A,'shut'); print('rides ok'); see(A,'Got it')
    tap(C,'stage','vote'); see(A,'0 of 3 votes in')
    assert Z.locator('[data-a=rate]').count()==0
    for g,v in((A,5),(B,4),(C,5)):
        for c in('fun','venue','drink','finest'): tap(g,'rate',f'{c}:{v}')
    see(A,'3 of 3 votes in'); A.screenshot(path='/tmp/3.png',full_page=True); ov(A,'vote')
    assert A.locator('[data-a=close]').count()==0; tap(A,'helper'); tap(A,'close'); see(A,'Stop 2 is yours'); see(B,'choosing stop 2')
    # outage: write while down, then recover
    get('_down?1'); A.fill('#k-pick','Backroom'); tap(A,'hush'); tap(A,'seal'); time.sleep(1); get('_down?0'); B.get_by_text('No hint').first.wait_for(timeout=15000); print('outage ok')
    for g in(A,B,C,Z): g.wait_for_function("document.getElementById('link').textContent=='Live'",timeout=15000)
    B.fill('#g-t','zoo'); tap(B,'guess'); see(A,'1 guess in'); tap(A,'leave','walk'); see(Z,'Your carriage awaits'); tap(A,'arrive'); see(B,'Close pick: +3')
    tap(A,'tab','crews'); A.locator('#d-run summary').click(); tap(A,'back'); see(B,'Your carriage awaits'); tap(A,'back'); see(B,'Where are we headed'); assert B.locator('[data-a=leave]').count()==0; tap(A,'tab','tonight'); A.screenshot(path='/tmp/g.png',full_page=True); tap(A,'leave','near'); tap(A,'arrive'); see(B,'Close pick by the map')
    # ideas
    tap(Z,'tab','ideas'); tap(Z,'spark'); Z.fill('#i-t','Napkin portraits'); tap(Z,'addidea')
    for g in(A,B): tap(g,'tab','ideas'); see(g,'Napkin portraits'); g.locator('[data-a=vote]').first.click()
    see(Z,'Happening now'); tap(A,'idea'); see(Z,'done, +3'); A.screenshot(path='/tmp/4.png',full_page=True); ov(A,'ideas')
    for g,v in((A,8),(B,9),(C,8)): tap(g,'tab','finest'); tap(g,'line',v)
    see(A,'8.0'); see(A,'Only the finest'); A.screenshot(path='/tmp/5.png',full_page=True); ov(A,'finest')
    tap(A,'tab','crews'); A.screenshot(path='/tmp/6.png',full_page=True); ov(A,'crews'); print(A.locator('#app section').first.inner_text())
    A.locator('#d-set summary').click()
    tap(A,'end'); see(Z,'Top of the points') if Z.locator('[data-a=tab].on').inner_text()=='Tonight' else (tap(Z,'tab','tonight'),see(Z,'takes the night')); A.screenshot(path='/tmp/7.png',full_page=True)
    A.reload(); see(A,'takes the night'); 
    tap(A,'tab','crews'); A.locator('#d-set summary').click(); tap(A,'reopen'); see(Z,'Backroom')
    Y=phone('Y'); Y.goto(link); Y.locator('#d-iam summary').click(); Y.locator('[data-a=iam]',has_text='Sis').click(); see(Y,'Backroom'); assert get('_db').decode().count('"Sis"')==1; Y.goto(U); tap(Y,'resume'); see(Y,'Backroom'); print('return ok')
    # resets, picking order, lock
    tap(A,'tab','crews'); before=json.loads(get('_db')); 
    if not A.locator('[data-a=lock]').is_visible(): A.locator('#d-run summary').click()
    A.screenshot(path='/tmp/r1.png',full_page=True); ov(A,'reset')
    A.select_option('#o-3','c2'); time.sleep(.5); tap(B,'tab','crews'); assert B.input_value('#o-3')=='c2'
    tap(A,'lock'); B.wait_for_function("!document.getElementById('d-run')"); assert B.locator('#o-3').count()==0
    tap(A,'ask','night'); A.wait_for_timeout(350); A.screenshot(path='/tmp/r2.png'); tap(A,'doit'); see(B,'The out-of-towners'); tap(B,'tab','tonight'); see(B,'Stop 1 is yours'); see(A,'choosing stop 1')
    db=json.loads(get('_db')); nm=[k for k in db if 'crews' in db[k] and any(x['name']=='Capn' for x in db[k]['players'].values())][0]; assert 'ratings' not in db[nm] and 'stops' not in db[nm] and len(db[nm]['players'])==4 and 'ideas' in db[nm]
    tap(A,'tab','crews'); 
    if not A.locator('[data-a=lock]').is_visible(): A.locator('#d-run summary').click()
    tap(A,'ask','restore'); tap(A,'doit'); time.sleep(.5); db=json.loads(get('_db'))[nm]; assert db['ratings']==before[nm]['ratings'] and db['now']==2 and db['stops']['s2']==before[nm]['stops']['s2'] and 'backup' not in db
    A.select_option('#h-who',label='Sis, The out-of-towners'); A.locator('[data-a=ask][data-v=person]').click(); tap(A,'doit'); see(C,'Your presence is requested'); tap(A,'ask','restore'); tap(A,'doit'); C.locator('#nav').wait_for()
    tap(A,'ask','stop'); tap(A,'doit'); see(A,'Stop 2 is yours'); see(C,'choosing stop 2') if C.locator('[data-a=tab].on').inner_text()=='Tonight' else None
    print('resets ok')
    # booking: interview, save, load on another phone, start, tap your name
    tap(A,'tab','crews') if False else None
    K=phone('K'); K.goto(U+'#book/localhost:8123'); K.fill('#v-host','Dana'); tap(K,'next'); tap(K,'occ','Reunion'); K.fill('#v-when','2027-01-16T19:30'); tap(K,'next')
    K.fill('#v-c0','The Rivers'); K.fill('#v-p0','Dana, Lee'); K.fill('#v-c1','The Lakes'); K.fill('#v-p1','Jo, Max'); tap(K,'morecrew'); K.locator('[data-a=crewup]').first.click(); assert K.input_value('#v-c0')=='The Lakes'; K.locator('[data-a=crewup]').first.click(); K.screenshot(path='/tmp/k3.png',full_page=True); ov(K,'crews q'); assert K.input_value('#v-p1')=='Jo, Max'
    tap(K,'next'); tap(K,'stops','4'); tap(K,'next'); K.fill('#k-pick','Secret Spot'); tap(K,'hush'); K.fill('#k-hint','It is shiny'); tap(K,'next'); K.fill('#v-line','Together again <i>'); K.fill('#v-toast','To us'); K.fill('#v-i0','Sing a carol'); K.reload(); see(K,'Make it personal'); K.fill('#v-line','Together again <i>'); K.fill('#v-toast','To us'); K.fill('#v-i0','Sing a carol')
    tap(K,'next'); see(K,'Secret Spot'); see(K,'Jo, Max'); K.screenshot(path='/tmp/k8.png',full_page=True); tap(K,'prev'); assert K.input_value('#v-toast')=='To us'; tap(K,'next'); tap(K,'saveplan'); K.locator('[data-a=startplan]').wait_for(); plan=K.url
    W=phone('W'); W.goto(plan); W.locator('[data-a=startplan]').wait_for(); W.screenshot(path='/tmp/k9.png',full_page=True); tap(W,'editplan')
    for _ in range(7): tap(W,'next')
    tap(W,'saveplan'); tap(W,'startplan'); see(W,'Tap your name'); see(W,'Together again <i>'); see(W,'Saturday, January 16'); assert 'Secret Spot' not in W.inner_text('body'); W.screenshot(path='/tmp/k10.png',full_page=True); night=W.url; W.locator('[data-a=iam]',has_text='Jo').click(); see(W,'invited'); assert W.locator('[data-a=sharelink]').is_visible()
    tap(W,'tab','tonight'); see(W,'It is shiny'); see(W,'To us'); assert '4' in W.locator('#street').text_content() and '5' not in W.locator('#street').text_content()
    K.goto(night); see(K,'Tap your name'); assert K.locator('[data-a=iam]',has_text='Jo').is_visible()==False; K.locator('[data-a=iam]',has_text='Dana').click(); see(K,'Secret Spot')
    W.goto(plan); see(W,'Open tonight'); tap(W,'opennight'); W.locator('#nav').wait_for(); tap(W,'tab','crews'); W.locator('#d-again summary').click(); tap(W,'savesetup'); see(W,'Saved. It'); tap(W,'home'); tap(W,'nightout'); W.locator('[data-a=openplan]').nth(1).wait_for(); W.screenshot(path='/tmp/k11.png',full_page=True); W.locator('[data-a=openplan]').first.click(); see(W,'Dana, Lee'); print('booking ok')
    # locked host tools never block a pick
    A.goto(link); tap(A,'tab','crews')
    if not A.locator('[data-a=lock]').is_visible(): A.locator('#d-run summary').click()
    if 'lock' not in str([v.get('lock') and 'lock' for v in json.loads(get('_db')).values()]): tap(A,'lock')
    tap(C,'tab','tonight'); see(C,'choosing stop 2'); tap(C,'claim'); see(C,'Stop 2 is yours'); see(C,'Where are we going'); tap(A,'tab','tonight'); see(A,'choosing stop 2')
    tap(Z,'tab','tonight'); tap(Z,'imhere','c2'); tap(Z,'claim'); see(Z,'Stop 2 is yours'); Z.fill('#k-pick','Rescue'); tap(Z,'hush'); tap(Z,'seal'); see(C,'Where are we headed'); C.focus('#g-t'); tap(A,'leave','walk'); C.get_by_text('Your carriage').first.wait_for(timeout=15000); print('rescue ok')
    X=phone('X'); X.goto(U); (X.locator('[data-a=nightout]').click() if X.locator('[data-a=nightout]').count() else None); X.locator('#d-quick summary').click(); X.fill('#n-me','Solo'); tap(X,'practice'); see(X,'choosing stop 1'); tap(X,'helper'); X.fill('#k-pick','Q'); tap(X,'hush'); tap(X,'seal'); X.reload(); (X.locator('[data-a=nightout]').click() if X.locator('[data-a=nightout]').count() else None); X.locator('#d-quick summary').click(); tap(X,'contpractice'); see(X,'Where are we headed'); print('practice ok')
    b.close()
print('ERRORS',errs)
