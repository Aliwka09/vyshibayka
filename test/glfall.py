# 3D отваливается, как на слабом Android: игра обязана остаться видимой. Страница настоящая, без ручного шага
import sys,os,json; sys.path.insert(0,'/home/claude/puck/test'); from shots import *
import io; from PIL import Image
U=f'http://127.0.0.1:{P}/'; LOSE="document.querySelector('#gl').getContext('webgl2')?.getExtension('WEBGL_lose_context').loseContext()"; bad=0
def ok(n,v):
    global bad; print('ok   ' if v else 'ПЛОХО',n); bad+=not v
def seen(g): i=Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((40,80)).crop((4,14,36,62)); c=len(set((r//24,a//24,b//24) for r,a,b in i.getdata())); return c>12
with sync_playwright() as p:
    b=br(p)
    def new(st,u=''):
        c=b.new_context(viewport=dict(width=360,height=720),has_touch=True,is_mobile=True); c.add_init_script("localStorage.vysh1=localStorage.vysh1||"+json.dumps(json.dumps(dict(name='Оппо',seen=1,v=2,**st)))); g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERROR',e)); g.goto(U+u); g.wait_for_function('window.__ready'); g.wait_for_timeout(1500); return g
    S=lambda g:json.loads(g.evaluate('localStorage.vysh1'))
    g=new({}); ok('слабый чип сразу берёт лёгкое 3D', g.evaluate("(document.querySelector('[data-a=set]').click(),document.querySelector('.gpu').innerText)").startswith('Лёгкое')); g.evaluate("document.querySelector('[data-a=back]').click()")
    g.evaluate(LOSE); g.wait_for_timeout(3500); ok('упало в меню: перезапустилась в простой картинке', g.evaluate("!document.querySelector('#gl').getContext('webgl2')") and seen(g) and S(g)['gl']==2)
    g=new({}); g.evaluate("document.querySelector('[data-a=bots]').click()"); g.wait_for_timeout(500); g.evaluate("document.querySelector('[data-a=bot]').click()"); g.wait_for_timeout(5500); t0=g.inner_text('.pz'); g.evaluate(LOSE); g.wait_for_timeout(1500); ok('упало в матче: доска видна, матч идёт дальше', seen(g) and g.evaluate("!document.querySelector('#gl').getContext('webgl2')") and g.inner_text('.pz')!=t0); g.screenshot(path='/tmp/f1.png')
    g=new(dict(glb=1,gl=1)); ok('страница погибла в прошлый раз: сразу простая', S(g)['gl']==2 and seen(g)); c=g.context; c.close()
    # вход по ссылке и падение в комнате
    a=new(dict(q=9)); a.evaluate("document.querySelector('[data-a=friend]').click()"); a.wait_for_timeout(400); a.evaluate("document.querySelector('[data-a=make]').click()"); a.wait_for_selector('.code'); code=a.inner_text('.code'); g=new({},'?r='+code); g.wait_for_selector('.code'); g.evaluate(LOSE); g.wait_for_timeout(4000); ok('упало в комнате: вернулся в ту же', g.inner_text('.code')==code and seen(g)); a.wait_for_timeout(500); a.evaluate("document.querySelector('[data-a=start]').click()"); g.wait_for_timeout(5000); a.screenshot(path='/tmp/f2.png'); g.screenshot(path='/tmp/f3.png'); ok('оба видят доску', seen(a) and seen(g)); b.close()
    b=p.chromium.launch(args=['--disable-gpu','--disable-3d-apis']); g=new({}); ok('браузер без 3D: простая картинка', seen(g)); g.screenshot(path='/tmp/f4.png'); b.close()
sheet(['f1','f2','f3','f4'],'/tmp/F.png'); print('ПАДЕНИЯ ОК' if not bad else 'ЕСТЬ ОШИБКИ')
