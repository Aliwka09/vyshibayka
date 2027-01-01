# Миниатюры для магазина: снимает все шайбы, персонажей и доски с самой игры в public/shop/*.webp
# Запуск: PORT=8831 python3 test/thumbs.py [k] [d] [b]   (сборка должна раздаваться на этом порту; после съёмки пересобрать)
import sys,os,io; sys.path.insert(0,'/home/claude/puck/test'); from shots import *; from PIL import Image,ImageChops
D='/home/claude/puck/public/shop/'; os.makedirs(D,exist_ok=True); only=sys.argv[1:] or ['k','d','b']; tot=0
SET="""()=>{const s=__sc;document.querySelectorAll('#ui,#over,#toast,#boot').forEach(e=>e.style.display='none');window.__bg=c=>{const C=s.c.constructor;s.S.background=c?new C(c):null;s.g.rotation.y=window.__ry||0;s.render(.0001,null,null)};
window.__one=(t,id)=>{s.bd.visible=false;s.g.children.forEach(o=>{if(o!==s.bd)o.visible=false});s.view=0;s.rect={l:6,r:6,t:6,b:6};s.demo=[];s.setHero(0,null);s.setHero(1,null);
 if(t==='k'){s.setPucks(id,id);s.pucks.forEach((p,i)=>{p.visible=!i;p.position.set(0,0,0);p.rotation.y=0});s.cfg={pitch:58,pts:[[-.8,0,.8],[.8,0,.8],[-.8,.4,-.8],[.8,.4,-.8]]}}
 else{s.pucks.forEach(p=>p.visible=false);s.setHero(0,id);const h=s.heroes[0];h.pop=0;h.size=1;h.root.position.set(0,0,0);h.root.rotation.set(0,.22,0);h.bl=9;s.cfg={pitch:12,pts:[[-1.7,0,1],[1.7,0,1],[-1.7,4.2,0],[1.7,4.2,0]]}}
 window.__ry=0;s.fit()};
window.__brd=id=>{s.g.children.forEach(o=>o.visible=true);s.gate.visible=s.ring.visible=false;[].concat(s.dots).forEach(d=>d.visible=false);s.setHero(0,null);s.setHero(1,null);s.pucks.forEach(p=>p.visible=false);s.demo=[];s.board(id);s.bd.visible=true;const a=window.__ry=.34,r=(x,y,z)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];s.view=0;s.rect={l:-4,r:-4,t:-16,b:-16};s.cfg={pitch:56,pts:[r(-5.5,.7,-10.2),r(5.5,.7,-10.2),r(-5.5,0,10.2),r(5.5,0,10.2)]};s.fit()}}"""
def snap(g,c): g.evaluate('c=>__bg(c)',c); return Image.open(io.BytesIO(g.screenshot())).convert('RGB')
with sync_playwright() as p:
    b=br(p); g=page(b,360,360,2,'&q=3'); g.evaluate("__go('bots');clk(100)"); ids=g.evaluate("Object.fromEntries(Object.entries(__LIST).map(([t,l])=>[t,Object.keys(l)]))"); g.evaluate(SET)
    for t in ['k','d']:
        if t not in only: continue
        for i in ids[t]:
            g.evaluate('([t,i])=>__one(t,i)',[t,i]); w=snap(g,'#ffffff'); k=snap(g,'#000000'); a=ImageChops.invert(ImageChops.difference(w,k).convert('L')); W=list(k.get_flattened_data() if hasattr(k,'get_flattened_data') else k.getdata()); A=list(a.get_flattened_data() if hasattr(a,'get_flattened_data') else a.getdata())
            im=Image.new('RGBA',k.size); im.putdata([(min(255,r*255//q),min(255,u*255//q),min(255,v*255//q),q) if q else (0,0,0,0) for (r,u,v),q in zip(W,A)]); bb=a.point(lambda v:255 if v>20 else 0).getbbox()
            if not bb: print('ПУСТО',t,i); continue
            im=im.crop(bb); S=max(im.size)+6; q=Image.new('RGBA',(S,S)); q.paste(im,((S-im.width)//2,S-im.height-3 if t=='d' else (S-im.height)//2)); f=D+f'{t}-{i}.webp'; q.resize((240,240),Image.LANCZOS).save(f,quality=84); tot+=os.path.getsize(f)
    if 'b' in only:
        g.set_viewport_size(dict(width=340,height=320)); g.evaluate('__sc.size()')
        for i in ids['b']: g.evaluate('i=>__brd(i)',i); f=D+f'b-{i}.webp'; snap(g,None).resize((340,320),Image.LANCZOS).save(f,quality=82); tot+=os.path.getsize(f)
    b.close()
# лишние файлы от убранных предметов
for f in os.listdir(D):
    t,i=f[:-5].split('-',1)
    if i not in ids.get(t,[]): os.remove(D+f); print('убран',f)
n=len(os.listdir(D)); print('миниатюр',n,'из',sum(map(len,ids.values())),tot//1024,'КБ')
if 'sheet' in os.environ.get('SHOW',''):
    fs=sorted(os.listdir(D)); w=Image.new('RGB',(10*170,(len(fs)+9)//10*170),'#e4cfa6')
    for j,f in enumerate(fs): im=Image.open(D+f).convert('RGBA'); im.thumbnail((164,164)); w.paste(im,(j%10*170+3,j//10*170+3),im)
    w.save('/tmp/thumbs.png')
