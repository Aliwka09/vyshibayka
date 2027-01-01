# Иконка и картинка для ссылки: снимаются с самой игры
import sys; sys.path.insert(0,'/home/claude/puck/test'); from shots import *; from PIL import Image
D='/home/claude/puck/public/'
with sync_playwright() as p:
    b=br(p); g=page(b,512,512,2,'&q=3',dict(name='А',d='batyr',k='star',own=dict(dbatyr=1),seen=1)); g.evaluate("""()=>{__x.local(false);document.querySelector('#ui').style.display='none';clk(3300);const G=__x.G,s=__sc;G.ps.forEach((p,i)=>{p.x=40+i*2;p.z=0;p.held=-1});const p=G.ps[0];p.x=.9;p.z=8.3;p.held=1;p.tx=.9;p.tz=8.3;p.a=-.35;p.px=undefined;s.heroes.forEach(h=>h.root.visible=false);s.cfg={pitch:58,pts:[[-3.1,0,9.4],[3.1,0,9.4],[-3.1,.6,5.6],[3.1,.6,5.6]]};s.view=0;s.rect={l:0,r:0,t:0,b:0};s.fit();clk(17)}"""); g.wait_for_timeout(300); g.screenshot(path='/tmp/i.png'); i=Image.open('/tmp/i.png').convert('RGB')
    for n in (512,192,180): i.resize((n,n),Image.LANCZOS).save(D+f'icon-{n}.png')
    g=page(b,1200,630,1,'&q=3',dict(name='А',d='batyr',k='star',own=dict(dbatyr=1),seen=1)); g.add_style_tag(content='.home>.logo{margin-top:210px!important;font-size:57px!important}.home>.sp{margin:0!important}.rail{display:none!important}'); g.evaluate("__go('home');document.querySelectorAll('.top,.main,.rail').forEach(e=>e.style.visibility='hidden');clk(300)"); g.wait_for_timeout(300); g.screenshot(path='/tmp/og.png'); Image.open('/tmp/og.png').convert('RGB').save(D+'og.jpg',quality=86)
    b.close()
