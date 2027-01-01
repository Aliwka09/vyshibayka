# Сколько времени и мусора даёт один кадр игры без видеокарты, и сколько команд рисования. PORT: сервер со сборкой
import sys; sys.path.insert(0,'/home/claude/puck/test'); import shots; from shots import *
JS="""async()=>{const r=__sc.r,R=r.render.bind(r),out={};const meas=(n,N,pre)=>{r.render=()=>{};let bad=0;let kb=0;const t00=Date.now();for(let i=0;i<N;i++){pre&&pre(i);const h=performance.memory.usedJSHeapSize,t=Date.now();__step(1/60,performance.now());bad=Math.max(bad,Date.now()-t);const d=performance.memory.usedJSHeapSize-h;if(d>0)kb+=d/1024;o+=1000/60}const ms=(Date.now()-t00)/N;r.render=R;out[n]=`в среднем ${ms.toFixed(3)} мс, худший ${bad} мс, мусор ${(kb/N).toFixed(1)} КБ/кадр`};
let o=0;const pn=performance.now.bind(performance);performance.now=()=>pn()+o;
const draw=n=>{r.shadowMap.needsUpdate=true;R(__sc.S,__sc.cam);const c=r.info.render.calls;out[n]=c+' вызовов, '+r.info.render.triangles+' треугольников, программ '+r.info.programs.length};
__x.local(false);for(let i=0;i<200;i++){r.render=()=>{};__step(1/60,performance.now());o+=17}r.render=R;
meas('покой',1500);const G=__x.G;G.grab(1,2,G.ps[2].x,G.ps[2].z);meas('натяжка',1500,i=>G.drag(1,Math.sin(i/30),7.6+Math.sin(i/17)*.9));draw('рисуем натяжку');G.drop(1);
meas('перестрелка',1500,i=>{if(i%40===0)for(const p of G.ps){p.vx=(Math.random()-.5)*60;p.vz=(p.z>0?1:-1)*Math.random()*30}});draw('рисуем бой');__sc.confetti(200);meas('конфетти',150);return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']); g=page(b,390,844,1); r=g.evaluate(JS)
    for k,v in r.items(): print(f'{k:16}',v)
    b.close()
