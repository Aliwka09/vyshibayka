import sys,os,json; from playwright.sync_api import sync_playwright
P=os.environ.get('PORT','8820'); CLK="""(()=>{const p=performance.now.bind(performance);let o=0;const b=p();performance.now=()=>b+o;window.clk=(ms,n=60)=>{const r=__sc.r.render.bind(__sc.r),k=Math.round(ms*n/1000);for(let i=0;i<k;i++){o+=1000/n;__sc.r.render=i===k-1?r:()=>{};__step(1/n)}__sc.r.render=r}})()"""
def page(b,w=390,h=844,d=1.5,q='',st=None):
    c=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=d,has_touch=True,reduced_motion='reduce',is_mobile=w<900); c.add_init_script(CLK); c.add_init_script("localStorage.vysh1=localStorage.vysh1||"+json.dumps(json.dumps(st or dict(name='Абдуали',coins=520,d='batyr',k='orn',own=dict(dbatyr=1,korn=1),seen=1))))
    g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERROR',(e.stack or str(e))[:700])); g.on('console',lambda m:print('CONSOLE',m.text[:200]) if m.type=='error' else None); g.goto(f'http://127.0.0.1:{P}/?manual{q}'); g.wait_for_function('window.__ready'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(700); return g
def br(p): return p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
def sheet(names,out):
    from PIL import Image
    a=[Image.open(f'/tmp/{n}.png').convert('RGB') for n in names]; w=Image.new('RGB',(sum(i.width for i in a),max(i.height for i in a))); x=0
    for i in a: w.paste(i,(x,0)); x+=i.width
    w.save(out)
if __name__=='__main__':
    with sync_playwright() as p:
        b=br(p); g=page(b); n=[]
        def s(k): g.screenshot(path=f'/tmp/{k}.png'); n.append(k)
        for k in ['home','friend','bots','duo','col','set']: g.evaluate(f"__go('{k}');clk(900)"); g.wait_for_timeout(350); s('s_'+k)
        g.evaluate("document.querySelector('[data-v=k]')||0; __go('col'); document.querySelectorAll('.tabs button')[1].click(); clk(300)"); g.wait_for_timeout(300); g.evaluate("document.querySelector('[data-c=rocket]').click();clk(600)"); g.wait_for_timeout(300); s('s_puck')
        g.evaluate("__S.b='wood';__x.local(true);clk(1200)"); g.wait_for_timeout(300); s('s_count'); g.evaluate("clk(2300)"); 
        x,y=g.evaluate("(()=>{const p=__x.G.ps[2];return __sc.toScreen(p.x,.3,p.z)})()"); g.mouse.move(x,y); g.mouse.down(); g.evaluate('clk(50)')
        for i in range(8): g.mouse.move(x-i*4,y+i*17); g.evaluate('clk(40)')
        g.evaluate('clk(100)'); g.wait_for_timeout(100); s('s_aim'); g.mouse.up(); g.evaluate('clk(170)'); s('s_fly'); g.evaluate('clk(2500)'); s('s_mid')
        g.evaluate("for(let i=0;i<200&&__x.St.ph==='play';i++)clk(1000)"); g.evaluate('clk(600)'); g.wait_for_timeout(700); s('s_rend'); g.evaluate("for(let i=0;i<500&&__x.St.ph!=='fin';i++)clk(1000);clk(900)"); g.wait_for_timeout(300); s('s_fin'); print(g.evaluate("[__x.St.sc.join(':'),__S.coins]"))
        g.evaluate("__x.local(false);clk(4500)"); g.wait_for_timeout(700); s('s_duo2'); sheet(n[:6],'/tmp/A.png'); sheet(n[6:],'/tmp/B.png'); b.close()
