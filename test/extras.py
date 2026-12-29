# Saved crews, clearing a game, and games inside a night, across both games.
import json,time,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
db=lambda:json.loads(urllib.request.urlopen(U+'_db').read())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,service_workers='block'); c.route('**/fonts.g*',lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(7000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    act=lambda g,a,v=None: g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    def wide(g,w):
        o=g.evaluate('document.documentElement.scrollWidth-innerWidth')
        if o>0: errs.append(f'overflow {w} {o}')
    def until(f,what):
        for _ in range(50):
            if f(): return
            A.wait_for_timeout(100)
        raise AssertionError('never happened: '+what)
    room=lambda: db()[A.url.split('#')[1].split('/')[0]]
    A=phone('A'); A.goto(U); tap(A,'nightout'); A.locator('#d-quick summary').click(); A.fill('#n-me','Ann'); A.fill('#n-c0','Rivers'); A.fill('#n-c1','Lakes'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for(); link=A.url
    B=phone('B');C=phone('C');F=phone('F')
    for g,n,c in((B,'Bo','c1'),(C,'Cy','c1'),(F,'Far','away')): g.goto(link); g.fill('#j-me',n); tap(g,'join',c); g.locator('#nav').wait_for(); tap(g,'tab','tonight')
    see(A,'Bo,'); tap(A,'savecrews'); see(A,'Saved. Find them')
    # any game by name, and its winner scores once
    tap(B,'sheet','games'); B.fill('#x-game','Darts <b>'); tap(B,'startgame',''); tap(A,'tab','tonight'); see(A,'Darts <b> is on'); assert F.locator('.game').count()==0 and F.locator('[data-v=games]').count()==0; wide(A,'game')
    tap(A,'sheet','won'); tap(C,'sheet','won'); tap(A,'won','c1'); C.wait_for_function("()=>!document.querySelector('#sheet').open"); see(C,'Add a game'); until(lambda:'adj' in room(),'winner saved'); a=list(room()['adj'].values()); assert len(a)==1 and a[0]['pts']==3 and a[0]['crew']=='c1',a; print('named game ok')
    # Impostor inside the night: right people, right cards, and a way back
    tap(A,'sheet','games'); tap(A,'startgame','impostor'); see(A,'tonight’s crews'); assert 'Ann' in A.inner_text('.chips') and 'Cy' in A.inner_text('.chips') and 'Far' not in A.inner_text('.chips')
    for g in(B,C): see(g,'Impostor is on'); tap(g,'playgame'); see(g,'Almost ready')
    act(A,'start'); 
    for g,n in((A,'Ann'),(B,'Bo'),(C,'Cy')): g.locator('#card').wait_for(); assert n in g.locator('.back .big').inner_text(),n; wide(g,'card')
    w=[]
    for g in(A,B,C): g.locator('#card').click(); g.wait_for_timeout(550); w.append(g.locator('#face .big').inner_text()); g.locator('#card').click(); g.wait_for_timeout(550)
    assert w.count('Impostor')==1,w; act(A,'talk'); act(A,'vote'); see(B,'Time to vote'); act(A,'accuse',(w.index('Impostor')+1)%3); act(A,'reveal'); A.locator('#card').click(); A.wait_for_timeout(600); A.locator('#pass').click(); see(A,'Scores'); see(B,'Scores')
    B.reload(); see(B,'Scores'); A.reload(); see(A,'Scores')
    # clear it: names stay, scores go, the others wait
    act(A,'setup'); act(A,'clear'); act(A,'clear'); see(A,'Cleared'); see(B,'changing the game'); act(A,'start'); see(B,'Bo, round 1'); assert not [x for x in json.loads([v['imp'] for v in db().values() if 'imp' in v][0])['s'] if x]
    for g in(A,B): g.get_by_text('Host').first.click() if g is A else None; g.get_by_text('Back to the night').last.click(); g.locator('#nav').wait_for(); see(g,'Impostor is on')
    tap(B,'sheet','won'); tap(B,'won','c2'); see(A,'Add a game'); tap(A,'tab','crews'); see(A,'Won Impostor') if A.get_by_text('Won Impostor').first.is_visible() else None; assert A.locator('.num').first.inner_text()=='3',A.locator('.num').all_inner_texts(); print('impostor in the night ok')
    # clear the night, then undo it
    tap(A,'ask','night'); tap(A,'doit'); see(B,'choosing stop 1') if B.get_by_text('choosing stop 1').count() else see(B,'Stop 1 is yours'); until(lambda:'adj' not in room(),'cleared points'); assert len(room()['players'])==4
    tap(A,'tab','crews'); tap(A,'ask','restore'); tap(A,'doit'); until(lambda:len(room().get('adj',{}))==2,'points brought back'); print('clear and undo ok')
    # saved crews start a new night, and also fill Impostor and the booking questions
    A.goto(U); see(A,'Welcome back'); wide(A,'door'); tap(A,'ask','forget'); tap(A,'doit'); see(A,'What are we playing'); assert A.locator('[data-a=resume]').count()==0
    tap(A,'nightout'); tap(A,'usecrews','0'); A.locator('[data-a=startas]',has_text='Ann').click(); A.locator('.qr').wait_for(); time.sleep(.5); assert A.url!=link; r=room(); assert sorted((x['name'],bool(x.get('wait'))) for x in r['players'].values())==[('Ann',False),('Bo',True),('Cy',True)],r
    D=phone('D'); D.goto(A.url); D.locator('[data-a=iam]',has_text='Cy').click(); D.locator('#nav').wait_for()
    A.goto(U+'#book/localhost:8123'); A.fill('#v-host','Ann'); tap(A,'next'); tap(A,'occ','Reunion'); tap(A,'next'); A.locator('#d-saved summary').click(); tap(A,'fillcrews','0'); assert A.input_value('#v-c0')=='Rivers' and A.input_value('#v-p0')=='Bo, Cy',A.input_value('#v-p0')
    A.goto(U+'impostor/'); act(A,'use','0'); assert all(n in A.inner_text('.chips') for n in('Ann','Bo','Cy')); print('saved crews ok')
    # a family saved in Impostor works for a night out
    A.fill('#player','Dee'); A.keyboard.press('Enter'); act(A,'keep'); see(A,'for both games'); act(A,'row','saved'); act(A,'forget','1'); act(A,'forget','1'); assert A.locator('[data-act=use]').count()==1; wide(A,'impostor'); act(A,'mode','pass'); act(A,'start'); see(A,'First up')
    A.goto(U); (tap(A,'nightout')); tap(A,'usecrews','0'); see(A,'Team 2'); A.locator('[data-a=startas]',has_text='Dee').click(); A.locator('.qr').wait_for(); time.sleep(.4); assert len(room()['players'])==4 and len(room()['crews'])==3; print('family to night ok')
    # practice night on one phone passes the phone
    X=phone('X'); X.goto(U); tap(X,'nightout'); X.locator('#d-quick summary').click(); X.fill('#n-me','Solo'); tap(X,'practice'); tap(X,'sheet','games'); tap(X,'startgame','impostor'); see(X,'Add 2 more players'); X.get_by_text('Back to the night').click(); see(X,'Impostor is on'); tap(X,'sheet','won'); tap(X,'won',''); see(X,'Add a game'); print('practice ok')
    b.close()
print('ERRORS',errs)
