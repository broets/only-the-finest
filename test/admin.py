# New places: matched to a real business before anything is sent, never early, never a home, and only listed when the admin says so.
import json,urllib.request,urllib.parse
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]; asked=[]; C={'Access-Control-Allow-Origin':'*'}
def nom(name,kind,no,road,i,cat='amenity'): return {'name':name,'category':cat,'type':kind,'osm_type':'node','osm_id':i,'lat':'43.2','lon':'-77.5','display_name':'x','address':{'house_number':no,'road':road,'village':'Testville','state':'New York','postcode':'14000'},'extratags':{'website':'https://real.example'}}
down=[False]
def answer(r):
    q=urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query)['q'][0]; asked.append(q); out=[]
    if 'rusty anchor' in q.lower(): out=[nom('Rusty Anchor Tavern','bar','5','Dock Street',501),nom('5 Dock Street','house','5','Dock Street',502,'place')]
    elif q=='77 Hop Road, Testville': out=[nom('','house','77','Hop Road',9,'place')]
    elif 'Grandma' in q: out=[nom('','house','8','Elm Street',10,'place')]
    r.fulfill(json=out,headers=C)
def photon(r):
    if down[0]: return r.abort()
    q=urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query)['q'][0]; asked.append('p:'+q)
    r.fulfill(json={'features':[{'properties':{'name':'Hoppy Trails','osm_key':'amenity','osm_value':'pub','osm_type':'W','osm_id':77,'housenumber':'77','street':'Hop Road','city':'Testville','state':'New York'},'geometry':{'coordinates':[-77.5,43.2]}}] if 'Hopy' in q else []},headers=C)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,service_workers='block',accept_downloads=True); c.route('**/fonts.g*',lambda r:r.abort()); c.route('**/nominatim.openstreetmap.org/**',answer); c.route('**/photon.komoot.io/**',photon); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(9000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    raw=lambda: urllib.request.urlopen(U+'_db').read().decode(); box=lambda: ((json.loads(raw()).get('placesinbox2027rochester') or {}).get('s') or {})
    A=phone('A'); A.goto(U); tap(A,'nightout'); A.locator('#d-quick summary').click(); A.fill('#n-me','Ann'); A.locator('#n-mine').select_option('0'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for(); tap(A,'tab','tonight')
    def need(sel): # do it for the other crew when it is their turn
        A.wait_for_timeout(500)
        if A.locator(sel).count()==0: tap(A,'helper')
        A.locator(sel).first.wait_for()
    def stop(name,addr,first=False):
        need('#k-pick')
        A.fill('#k-pick',name); A.fill('#k-addr',addr); tap(A,'seal'); A.wait_for_timeout(400); assert not asked,('looked up before arriving',asked)
        if not first:
            need('[data-a=leave]')
            tap(A,'leave','walk')
        need('[data-a=arrive]')
        tap(A,'arrive'); see(A,'Welcome to stop'); 
    def close():
        need('[data-a=stage]'); tap(A,'stage','vote'); see(A,'was it the finest'); [tap(A,'rate',f'{q}:4') for q in('fun','venue','drink','finest')]; need('[data-a=close]'); tap(A,'close')
        A.wait_for_timeout(300)
    stop('Rusty Ancor','5 Dock St, Testville',True); A.wait_for_timeout(3500); assert box()=={} or 'node-501' in box(); 
    q=list(asked); asked.clear(); close()
    # misspelled: found through the address, then a similar name right there
    stop('Hopy Trails','77 Hop Road, Testville'); A.wait_for_timeout(4500); assert list(box().values())[-1]['name']=='Hoppy Trails',box(); assert box()['way-77']['match']=='sure'; asked.clear(); close()
    # a home is never sent, not even a trace of it
    stop('Grandma Jo','8 Elm St, Testville'); A.wait_for_timeout(4500); inbox=json.dumps(box()); assert 'Grandma' not in inbox and 'Elm' not in inbox; assert 'Ann' not in inbox and 'Hopy' not in inbox; asked.clear(); close()
    # already on the list: no lookup, and its games appear
    stop('Tincup','12 Main Street, Testville'); see(A,'On tonight at The Tin Cup'); assert not asked,asked; print('matching ok')
    # junk written straight into the public inbox is ignored
    def put(k,v): urllib.request.urlopen(urllib.request.Request(U+'rooms/placesinbox2027rochester.json',data=json.dumps({'s/'+k:v}).encode(),method='PATCH'))
    put('node-1',{'name':'<img src=x onerror=alert(1)>','type':'bar'}); put('node-2',{'name':'Bad','type':'bar','address':'1 X','town':'Y','state':'NY','lat':1,'lon':1,'osm':'javascript:alert(1)'}); put('node-501',{**{'name':'Rusty Anchor Tavern','type':'bar','address':'5 Dock Street','town':'Testville','state':'NY','zip':'14000','lat':43.2,'lon':-77.5,'website':'https://real.example','osm':'node/501','match':'sure','at':1}})
    M=phone('Admin'); M.goto(U+'#admin/localhost:8123'); see(M,'2 to look at'); see(M,'Hoppy Trails'); assert M.locator('img').count()==0 and 'Bad' not in M.inner_text('#app'); see(M,'Name and address match a real place')
    tap(M,'yea','way/77'); see(M,'Ready to add: 1'); tap(M,'nay','node/501'); see(M,'Nothing new'); M.locator('#d-way-77 summary').click(); tap(M,'hasgame','way/77|darts'); assert M.locator('[data-v="way/77|darts"]').get_attribute('aria-pressed')=='true'
    with M.expect_download() as d: tap(M,'makelist')
    L=json.load(open(d.value.path())); assert len(L['places'])==3; n=L['places'][-1]; assert n['id']=='hoppy-trails-testville' and n['games']==['darts'] and n['source']=='https://www.openstreetmap.org/way/77',n
    assert all(n[k] is None for k in('price','kids','zero_proof','patio','hint','zip')) and n['events']==[] and 'nobody has confirmed' in n['note'],n; assert L['places'][:2]==json.load(open('test/places-sample.json'))['places']
    M.locator('[data-open]').check(); 
    with M.expect_download() as d: tap(M,'makelist')
    assert json.load(open(d.value.path()))['places'][-1]['note'] is None; print('new list ok')
    # adding one by hand has to match too
    M.locator('#d-find summary').click(); tap(M,'identify'); see(M,'Add both'); M.fill('#a-n','Made Up Place'); M.fill('#a-a','1 Nowhere Rd, Testville'); tap(M,'identify'); see(M,'No real business matched'); down[0]=True; M.fill('#a-n','Some Place'); tap(M,'identify'); see(M,'Couldn’t check it. Photon'); assert 'No real business' not in M.inner_text('#app'); down[0]=False; M.fill('#a-n','rusty anchor'); M.fill('#a-a','5 Dock St, Testville'); tap(M,'identify'); M.locator('[data-k="in-node/501"]').wait_for(); tap(M,'yea','node/501'); see(M,'Ready to add: 2')
    M.reload(); see(M,'Ready to add: 2'); o=M.evaluate('document.documentElement.scrollWidth-innerWidth'); assert o<=0,o; tap(M,'home'); see(M,'What are we playing'); tap(M,'nightout'); see(M,'Places admin'); print('by hand ok')
    b.close()
print('ERRORS',errs)
