import sys; sys.path.insert(0,'/home/claude/puck/test'); from shots import *
with sync_playwright() as p:
    b=br(p)
    for k,w,h in [('se',320,568),('tab',800,1280),('land',844,390),('pc',1440,810)]:
        g=page(b,w,h,1); ns=[]
        for s in ['home','bots','shop']: g.evaluate(f"__go('{s}');clk(900)"); g.wait_for_timeout(300); n=f'z_{k}_{s}'; g.screenshot(path=f'/tmp/{n}.png'); ns.append(n); o=g.evaluate("[...document.querySelectorAll('.scr button,.scr input')].filter(e=>{const r=e.getBoundingClientRect();return !e.closest('.grid,.bsc')&&(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)}).map(e=>e.textContent)"); o and print(k,s,'ЗА КРАЕМ',o)
        g.evaluate("__x.local(true);clk(5000)"); g.wait_for_timeout(300); n=f'z_{k}_m'; g.screenshot(path=f'/tmp/{n}.png'); ns.append(n); sheet(ns,f'/tmp/Z_{k}.png'); k=='pc' and print('рисуем', g.evaluate("[__sc.r.info.render.calls,__sc.r.info.render.triangles]"))
    # живой запуск без ручного шага
    c=b.new_context(viewport=dict(width=200,height=400)); g=c.new_page(); g.on('pageerror',lambda e:print('ОШИБКА',e.stack)); g.goto(f'http://127.0.0.1:{P}/'); g.wait_for_timeout(4000); g.click('text=С ботом'); g.wait_for_timeout(1500); g.click('.bt:has-text("Играть")'); g.wait_for_timeout(9000); print('живьём:', g.locator('.pz').inner_text(), g.locator('.hand').count(), g.locator('.big').all_inner_texts()); b.close()
