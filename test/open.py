# The normal way: everyone sees where they're going. Secret is a choice.
import json,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,service_workers='block'); c.route('**/fonts.g*',lambda r:r.abort()); c.route('**/nominatim.openstreetmap.org/**',lambda r:r.abort()); c.route('**/photon.komoot.io/**',lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(7000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    rooms=lambda: [v for v in json.loads(urllib.request.urlopen(U+'_db').read()).values() if 'crews' in v]
    A=phone('A'); A.goto(U); tap(A,'nightout'); A.locator('#d-quick summary').click(); A.fill('#n-me','Ann'); A.locator('#n-mine').select_option('0'); A.fill('#n-c0','Rivers'); A.fill('#n-c1','Lakes'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for(); link=A.url
    B=phone('B'); F=phone('F')
    for g,n,c in((B,'Bo','c2'),(F,'Fay','away')): g.goto(link); g.fill('#j-me',n); tap(g,'join',c); g.locator('#nav').wait_for()
    for g in(A,B,F): tap(g,'tab','tonight')
    # the form starts open, with no hint to think up, and remembers what was typed when the switch moves
    see(A,'everyone sees where to go'); assert A.locator('#k-hint').count()==0 and A.locator('[data-a=hush]').get_attribute('aria-checked')=='false'
    tap(A,'sheet','places'); tap(A,'useplace','tin-cup-testville'); A.wait_for_function("()=>!document.querySelector('#sheet').open"); tap(A,'hush'); see(A,'One hint'); tap(A,'hush'); assert A.input_value('#k-pick')=='The Tin Cup' and A.locator('#k-hint').count()==0
    tap(A,'seal')
    for g in(A,B,F): see(g,'First stop, picked by Rivers'); see(g,'The Tin Cup'); assert g.locator('#g-t').count()==0,'asked to guess'
    see(B,'12 Main St, Testville, NY'); see(B,'Closed for a wedding'); see(B,'Trivia night tonight'); tap(B,'sheet','go'); see(B,'Copy the address'); tap(B,'shut'); B.wait_for_timeout(400); s=rooms()[0]['stops']['s1']; assert s['open'] is True and 'hint' not in s,s
    # changing it changes it for everyone, and it can't be hidden again
    tap(A,'editpick'); assert A.locator('[data-a=hush]').count()==0; A.fill('#k-pick','The Tin Cup Annex'); tap(A,'savepick'); see(B,'The Tin Cup Annex'); assert rooms()[0]['stops']['s1']['open'] is True
    y=A.evaluate("()=>document.querySelector('[data-a=arrive]').getBoundingClientRect().bottom+scrollY"); tap(A,'arrive'); see(B,'Welcome to stop 1'); assert 'guessing' not in B.inner_text('#app')
    tap(A,'stage','vote'); see(B,'was it the finest')
    for g in(A,B):
        for q in('fun','venue','drink','finest'): tap(g,'rate',f'{q}:4')
    see(A,'2 of 2 votes in'); tap(A,'close'); see(B,'Stop 2 is yours'); tap(B,'tab','crews'); assert [x.inner_text() for x in B.locator('.num').all()][:2]==['8','0']; tap(B,'tab','tonight')
    # the next crew keeps theirs a secret, then changes their mind
    B.fill('#k-pick','Hush Hush'); tap(B,'hush'); B.fill('#k-hint','Shh'); tap(B,'seal'); see(A,'Shh'); see(A,'Where are we headed'); assert 'Hush Hush' not in A.inner_text('body'); tap(B,'editpick'); assert B.locator('[data-a=hush]').get_attribute('aria-checked')=='true' and B.input_value('#k-hint')=='Shh'; tap(B,'hush'); tap(B,'savepick'); see(A,'Next stop, picked by Lakes'); see(A,'Hush Hush')
    tap(B,'leave','walk'); see(A,'On the way to'); see(F,'between stops'); tap(B,'arrive'); see(A,'Welcome to stop 2'); A.wait_for_timeout(300); o=A.evaluate('document.documentElement.scrollWidth-innerWidth'); assert o<=0; print('open night ok')
    # a booking tells everyone too, unless it was already saved as a secret
    A.goto(U+'#book/localhost:8123'); A.fill('#v-host','Ann'); tap(A,'next'); tap(A,'next'); tap(A,'next'); A.fill('#v-c0','One'); A.fill('#v-p0','Ann'); A.fill('#v-c1','Two'); A.fill('#v-p1','Bo'); tap(A,'next'); tap(A,'next'); A.fill('#k-pick','Opening Spot'); tap(A,'next'); tap(A,'prev'); assert A.input_value('#k-pick')=='Opening Spot' and A.locator('[data-a=hush]').get_attribute('aria-checked')=='false'; tap(A,'next'); tap(A,'next'); assert 'secret' not in A.inner_text('#app').lower(); tap(A,'saveplan'); tap(A,'startplan'); A.locator('[data-a=iam]').first.click(); A.locator('#nav').wait_for(); tap(A,'tab','tonight'); see(A,'First stop, picked by'); see(A,'Opening Spot')
    plan={'host':'Old','title':'Old night','max':3,'crews':{'c1':{'name':'One','people':'Ann','order':1},'c2':{'name':'Two','people':'Bo','order':2}},'first':{'pick':'Old Secret','hint':'Old hint'}}
    urllib.request.urlopen(urllib.request.Request(U+'rooms/oldbooking1234567890.json',data=json.dumps({'plan':plan}).encode(),method='PATCH')); C=phone('C'); C.goto(U+'#oldbooking1234567890/localhost:8123'); see(C,'First stop, secret until you arrive'); tap(C,'startplan'); C.locator('[data-a=iam]').last.click(); C.locator('#nav').wait_for(); tap(C,'tab','tonight'); see(C,'Old hint'); assert 'Old Secret' not in C.inner_text('body'); print('bookings ok')
    b.close()
print('ERRORS',errs)
