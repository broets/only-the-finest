# Picking from the places list, and the games and trivia that come with a place.
import json,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,service_workers='block'); c.route('**/fonts.g*',lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(6000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    stop=lambda n: [v for v in json.loads(urllib.request.urlopen(U+'_db').read()).values() if 'crews' in v][0]['stops'][f's{n}']
    A=phone('A'); A.goto(U); tap(A,'nightout'); A.locator('#d-quick summary').click(); A.fill('#n-me','Ann'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for()
    B=phone('B'); B.goto(A.url); B.fill('#j-me','Bo'); tap(B,'join','c1'); B.locator('#nav').wait_for()
    tap(A,'tab','tonight'); tap(B,'tab','tonight'); tap(B,'sheet','places'); see(B,'Trivia night tonight, 7 PM'); see(B,'Alley Cats <b>'); see(B,'Karaoke tonight, 9:30 PM (call first)'); see(B,'Closed for a wedding on <i>Friday</i>.')
    B.locator('#p-q').press_sequentially('bowl'); see(B,'Alley Cats <b>'); B.wait_for_function("()=>!document.querySelector('[data-v=tin-cup-testville]')"); assert B.input_value('#p-q')=='bowl'; B.fill('#p-q','zzz'); see(B,'Nothing matches'); B.fill('#p-q','darts'); tap(B,'useplace','tin-cup-testville')
    assert B.input_value('#k-pick')=='The Tin Cup' and B.input_value('#k-addr')=='12 Main St, Testville, NY'; assert B.locator('#k-hint').count()==0; tap(B,'hush'); assert B.input_value('#k-hint')=='Bring quarters' and B.input_value('#k-pick')=='The Tin Cup'; tap(B,'seal'); see(A,'Bring quarters')
    see(B,'Closed for a wedding'); assert 'wedding' not in A.inner_text('body') and 'Tin Cup' not in A.inner_text('body') and 'Trivia' not in A.inner_text('body'); tap(A,'sheet','games'); assert 'Tin Cup' not in A.inner_text('#sheet'),'the secret place leaked'; tap(A,'shut')
    assert stop(1)['place']=='tin-cup-testville' and stop(1)['lat']==43.1; tap(B,'arrive'); see(A,'On tonight at The Tin Cup'); see(A,'Trivia night tonight, 7 PM')
    tap(A,'sheet','games'); see(A,'At The Tin Cup'); A.locator('#x-game').press_sequentially('dar'); A.wait_for_function("()=>!document.querySelector('[data-v=charades]')"); tap(A,'startgame','darts'); see(B,'Darts is on'); see(B,'Count down from 301'); tap(A,'sheet','won'); tap(A,'won','c1')
    tap(B,'stage','vote'); [tap(g,'rate',f'{q}:4') for g in(A,B) for q in('fun','venue','drink','finest')]; see(B,'2 of 2 votes in'); tap(B,'close'); see(A,'Stop 2 is yours')
    # a place already visited is off the list, and a typed place has no list games
    tap(A,'sheet','places'); see(A,'Alley Cats <b>'); assert A.locator('[data-v=tin-cup-testville]').count()==0; tap(A,'useplace','alley-cats-otherton'); A.wait_for_function("()=>!document.querySelector('#sheet').open"); A.fill('#k-addr','Somewhere else'); tap(A,'hush'); tap(A,'seal'); see(B,'Where are we headed'); assert 'place' not in stop(2) and 'lat' not in stop(2),stop(2)
    o=A.evaluate('document.documentElement.scrollWidth-innerWidth'); assert o<=0; b.close()
print('ERRORS',errs)
