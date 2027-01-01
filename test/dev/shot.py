import os,sys,http.server,threading,functools; from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=os.environ.get('DEV','/tmp/dev')); H.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=os.environ.get('DEV','/tmp/dev'),**k)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport=dict(width=int((sys.argv+['']*9)[3] or 1200),height=int((sys.argv+['']*9)[4] or 1060)),device_scale_factor=float((sys.argv+['']*9)[5] or 1)); g.on('console',lambda m:os.environ.get('LOG') and print(m.text)); g.on('pageerror',lambda e:print('ERR',e.stack)); g.goto(f'http://127.0.0.1:{sv.server_port}/i.html'+(sys.argv[2] if len(sys.argv)>2 else '')); g.wait_for_function('window.__ok',timeout=240000); g.screenshot(path=sys.argv[1]); b.close()
