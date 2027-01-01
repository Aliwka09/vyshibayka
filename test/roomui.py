# Два телефона в одной комнате через настоящий сервер
import sys; sys.path.insert(0,'/home/claude/puck/test'); from shots import *
with sync_playwright() as p:
    b=br(p); a=page(b); a.evaluate("__go('friend');clk(500)"); a.click('[data-a=make]'); a.wait_for_selector('.code'); code=a.inner_text('.code'); print('код',code); a.evaluate('clk(600)'); a.screenshot(path='/tmp/r0.png')
    c=page(b,q='&r='+code,st=dict(name='Тимур',d='aksakal',k='snow',own=dict(daksakal=1,ksnow=1),seen=1)); c.wait_for_selector('.code'); c.evaluate('clk(500)'); a.wait_for_timeout(300); a.click('[data-v=ice]'); a.wait_for_timeout(400); a.evaluate('clk(500)'); c.evaluate('clk(400)'); a.screenshot(path='/tmp/r1.png'); c.screenshot(path='/tmp/r2.png')
    a.click('[data-a=start]')
    def both(ms):
        for _ in range(int(ms/50)): a.evaluate('clk(50,40)'); c.evaluate('clk(50,40)')
    import time; t=time.time()
    while a.evaluate("__x.St.ph")!='play' and time.time()-t<15: both(50); a.wait_for_timeout(30)
    print('игра',a.evaluate("__x.St.ph"),c.evaluate("__x.St.ph"))
    x,y=c.evaluate("(()=>{const p=__x.G.ps[7];return __sc.toScreen(p.x,.3,p.z)})()"); print('Тимур видит свою снизу:',y>422); c.mouse.move(x,y); c.mouse.down()
    for i in range(9): c.mouse.move(x-i*2,y+i*16); both(50)
    both(300); a.wait_for_timeout(200); both(100); a.screenshot(path='/tmp/r3.png'); c.screenshot(path='/tmp/r4.png'); print('друг видит натяжку', a.evaluate("[__x.G.ps[7].held,__x.G.ps[7].z]")); c.mouse.up(); both(1800); a.wait_for_timeout(200); both(600)
    c.click('.say'); c.click('[data-q="1"]'); a.wait_for_selector('.bub',timeout=3000); a.evaluate('clk(50)'); a.screenshot(path='/tmp/r5.png'); both(400)
    print('шайбы', a.evaluate("__x.G.ps.map(p=>p.side).join('')"), c.evaluate("__x.G.ps.map(p=>p.side).join('')"), 'расхождение', max(abs(u-v) for u,v in zip(a.evaluate("__x.G.ps.flatMap(p=>[p.x,p.z])"),c.evaluate("__x.G.ps.flatMap(p=>[p.x,p.z])"))))
    c.close(); a.wait_for_timeout(700); a.evaluate('clk(50)'); print('пропал:',a.locator('.link').count()); sheet(['r0','r1','r2','r3','r4','r5'],'/tmp/R.png'); b.close()
