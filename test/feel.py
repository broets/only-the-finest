# The smooth part: nothing on screen is thrown away when another phone changes something, and typing survives.
import time
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n,**k):
        c=b.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,service_workers='block',**k); c.route('**/fonts.g*',lambda r:r.abort()); g=c.new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.set_default_timeout(6000); return g
    tap=lambda g,a,v=None: g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    see=lambda g,t: g.get_by_text(t).first.wait_for()
    A=phone('A'); A.goto(U); tap(A,'nightout'); A.locator('#d-quick summary').click(); A.fill('#n-me','Ann'); A.fill('#n-db','localhost:8123'); tap(A,'create'); A.locator('.qr').wait_for(); link=A.url
    B=phone('B',reduced_motion='reduce'); B.goto(link); B.fill('#j-me','Bo'); tap(B,'join','c1'); B.locator('#nav').wait_for()
    tap(A,'tab','tonight'); tap(B,'tab','tonight'); B.fill('#k-pick','The Tin Cup'); tap(B,'hush'); tap(B,'seal'); see(A,'Where are we headed')
    # the same button and box stay in place while news arrives from another phone
    A.evaluate("()=>{window.box=document.querySelector('#g-t');window.btn=document.querySelector('[data-a=guess]');window.shop=document.querySelector('[data-k=shop0]')}"); A.fill('#g-t','tin'); A.locator('#g-t').blur()
    B.locator('#d-toast summary').click(); B.fill('#t-t','Cheers all'); tap(B,'toast'); see(A,'Cheers all')
    assert A.evaluate("()=>box.isConnected&&btn.isConnected&&box.value==='tin'"),'the guess box was redrawn'; assert B.locator('#d-toast').get_attribute('open') is not None
    # the main button is reachable without scrolling on a small iPhone in Safari
    y=A.evaluate("()=>document.querySelector('[data-a=guess]').getBoundingClientRect().bottom"); n=A.evaluate("()=>document.querySelector('#nav').getBoundingClientRect().top"); assert y<=n,(y,n)
    tap(B,'arrive'); see(A,'Welcome to stop 1'); assert A.evaluate("()=>shop.isConnected&&shop.classList.contains('open')"),'the street was redrawn'
    tap(B,'stage','vote'); see(A,'was it the finest'); A.evaluate("()=>{window.five=document.querySelector('.five')}")
    for g in(A,B):
        for q in('fun','venue','drink','finest'): tap(g,'rate',f'{q}:4')
    assert A.evaluate("()=>five.isConnected&&five.querySelector('.on').dataset.v==='fun:4'")
    tap(B,'close'); A.locator('.score').wait_for(); A.wait_for_timeout(1500); assert A.locator('.score').inner_text()=='8.0',A.locator('.score').inner_text(); assert A.locator('[data-k=shop0] text').text_content()=='8.0'
    # sheets: open, pull down, open again
    tap(A,'sheet','home'); see(A,'Phone a ride'); A.wait_for_timeout(500)
    A.evaluate("""()=>{const d=document.querySelector('#sheet'),f=(t,y)=>d.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[new Touch({identifier:1,target:d,clientX:100,clientY:y})]}));f('touchstart',300);f('touchmove',360);f('touchmove',480);f('touchend',480)}"""); A.wait_for_timeout(400); assert not A.evaluate("()=>document.querySelector('#sheet').open")
    tap(A,'sheet','home'); see(A,'Phone a ride'); tap(A,'shut'); tap(A,'sheet','home'); A.wait_for_timeout(500); assert A.evaluate("()=>document.querySelector('#sheet').open"); tap(A,'shut'); A.wait_for_timeout(400)
    # every button is big enough for a thumb
    for t in('tonight','ideas','finest','crews'):
        tap(A,'tab',t); A.wait_for_timeout(600); s=A.evaluate("()=>[...document.querySelectorAll('button,select,summary,input')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.outerHTML.slice(0,80))"); assert not s,(t,s)
    b.close()
print('ERRORS',errs)
