# Магазин, подарок, задания, старое сохранение. PORT=... python3 test/shop.py
import sys; sys.path.insert(0,'/home/claude/puck/test'); from shots import *
bad=[]
def ok(n,v,w=True): print(('ok   ' if v==w else 'ПЛОХО'),n,v); v==w or bad.append(n)
with sync_playwright() as p:
    b=br(p); J=lambda g,x:g.evaluate(x)
    # старая игра: доски были бесплатными
    g=page(b,st=dict(name='Али',coins=130,d='cook',k='leaf',b='night',own=dict(dcook=1,kleaf=1,kgear=1),win=4,play=9,seen=1))
    ok('старое: монеты',J(g,'__S.coins'),130); ok('старое: выбор',J(g,'[__S.d,__S.k,__S.b].join()'),'cook,leaf,night'); ok('старое: покупки',J(g,"['kgear','dcook','bnight','bfield','bwalnut'].every(k=>__S.own[k])"))
    g.click('[data-a=gift]'); g.click('[data-a=takegift]'); ok('подарок',J(g,'__S.coins'),160); ok('второй раз нельзя',g.locator('[data-a=takegift]').count(),0); g.click('[data-a=closeit]')
    J(g,"__go('shop')"); g.click('[data-c=bolt]'); J(g,'clk(100)'); ok('цель запомнена',J(g,'__S.wish'),'kbolt'); g.click('[data-a=buy]'); ok('куплено и надето',J(g,'[__S.coins,__S.k,__S.own.kbolt].join()'),'20,bolt,1')
    g.locator('.tabs button').nth(2).click(); g.click('[data-c=rug]'); g.click('.lack'); ok('без денег не продаёт',J(g,"[__S.coins,__S.b,!!__S.own.brug].join()"),'20,night,false'); g.click('[data-a=back]'); ok('доска вернулась',J(g,'__sc.bid'),'night')
    J(g,"__go('bots')"); g.click('.bsc [data-v=walnut]'); ok('доска в матч',J(g,'__S.b'),'walnut'); g.click('.bsc [data-go=b-track]'); ok('некупленная ведёт в магазин',J(g,"document.querySelector('.nm').textContent"),'Трасса')
    # матч до конца: монеты и задания
    J(g,"__S.w=1;__S.lvl=0;__x.local(true);clk(3600);window.G0=__x.G;G0.ps.forEach((p,i)=>{if(i<5){p.x=(i-2)*1.7;p.z=-4;p.side=1}});"); J(g,"[0,1,2,3,4].forEach(i=>__x.conn.room.msg(0,{t:'h',r:__x.St.r,i,p:[]}));__S.tk[0].v=20;clk(5000)"); g.wait_for_timeout(200)
    ok('матч кончился',J(g,'__x.St.ph'),'fin'); ok('награда за 1 раунд',J(g,'__S.coins'),40); ok('сказано о задании',g.locator('.dn').count(),1); g.screenshot(path='/tmp/t1.png'); g.click('[data-a=home]'); g.click('[data-a=tasks]'); J(g,'clk(100)'); g.screenshot(path='/tmp/t2.png'); n=J(g,'__S.coins'); g.click('[data-claim="0"]'); ok('награда за задание',J(g,'__S.coins')-n,40); ok('снова три',g.locator('.tk').count(),3)
    # первый запуск
    g=page(b,st=dict(v=2)); J(g,'clk(400)'); g.evaluate("localStorage.clear()"); ok('имя спрашивает',g.locator('.ask').count(),1); g.screenshot(path='/tmp/t3.png'); g.fill('.ask input','Марат'); g.click('[data-a=named]'); ok('имя',J(g,'__S.name'),'Марат'); ok('полоска сменилась',g.locator('.ask').count(),0)
    # одинаковые шайбы у двоих
    ok('вдвоём цвета разные',J(g,"(__x.local(false),clk(50),__sc.pc[0].css!==__sc.pc[1].css)")); sheet(['t1','t2','t3'],'/tmp/v.png'); b.close()
print('ПЛОХО: '+', '.join(bad) if bad else 'МАГАЗИН ОК'); sys.exit(bool(bad))
