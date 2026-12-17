"""Public UI smoke and render measurements; see docs/qa-browser.md. No live leads."""
import argparse, hashlib, json, os, re, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from journey import demo_lead, planner_journey, walk_journey

# Count observed frames with draw calls, not just a page-level requestAnimationFrame rate.
METER = """
(() => {
 let draws=0, rendered=0, rafs=0, last=0;
 for(const proto of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]){
   if(!proto) continue;
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     const f=proto[name]; if(!f) continue;
     proto[name]=function(...args){draws++;return f.apply(this,args)};
   }
 }
 const count=()=>{rafs++;if(draws!==last){rendered++;last=draws}requestAnimationFrame(count)};
 requestAnimationFrame(count);
 window.qaMeter=()=>({draws, rendered, rafs, t:performance.now()});
})();
"""
OFF = """(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:orig.call(this,t,...a)}})()"""
def assert_fit(page):
    size=page.evaluate("()=>[innerWidth,document.documentElement.scrollWidth,document.body.scrollWidth]")
    assert max(size[1:]) <= size[0]+1, f'horizontal page overflow: {size}'
def first_link(page,target):
    # The visible site may offer both a header and an in-content link.
    link=page.locator(f'a[href="{target}"]:visible').first
    if link.count()==0:
        menu=page.get_by_role('button',name='Открыть меню')
        expect(menu).to_be_visible();menu.click()
    expect(link).to_be_visible()
    link.click()
    expect(page.locator(target)).to_be_visible()
def screen(page, out, name):
    page.screenshot(path=str(out / (name+'.png')),animations='disabled',timeout=20000)
def measure(page,ms=2000):
    a=page.evaluate("qaMeter()")
    page.wait_for_timeout(ms)
    b=page.evaluate("qaMeter()")
    sec=(b['t']-a['t'])/1000
    return {'interval_s':round(sec,2),'frames_with_draw_per_s':round((b['rendered']-a['rendered'])/sec,1),'browser_raf_per_s':round((b['rafs']-a['rafs'])/sec,1),'gl_draw_calls':b['draws']-a['draws']}

def main(args):
    out=Path(args.out); out.mkdir(parents=True,exist_ok=True)
    parsed=urlsplit(args.url)
    # This harness is deliberately localhost-only. No form on a live site is ever tested by it.
    if parsed.scheme not in ('http','https') or parsed.hostname not in ('127.0.0.1','localhost','::1'):
        raise SystemExit('Use a localhost build only.')
    with sync_playwright() as pw:
        launch={'headless':True,'args':['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
        if args.chromium: launch['executable_path']=args.chromium
        browser=pw.chromium.launch(**launch)
        result={'url_path':parsed.path,'browser':'Chromium '+browser.version,'transport':'loopback, first load; no network/CPU throttling unless noted on case','device':'emulated viewport and touch (DPR 1); headless software GL is not real phone hardware','cases':[]}
        if args.dist:
            root=Path(args.dist).resolve()
            digest=hashlib.sha256()
            for f in sorted(p for p in root.rglob('*') if p.is_file()):
                digest.update(f.relative_to(root).as_posix().encode());digest.update(b'\0');digest.update(hashlib.sha256(f.read_bytes()).digest())
            result['dist_tree_sha256']=digest.hexdigest()
            result['javascript_sha256']={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted((root/'assets').glob('*.js'))}
        scenarios={'360':(360,800,False),'390':(390,844,False),'430':(430,932,False),'768':(768,1024,False),'1440':(1440,900,False),'webgl-off':(390,844,True)}
        for name,(w,h,disable) in scenarios.items():
            if args.only and name not in args.only.split(','):continue
            log={'case':name,'viewport':[w,h],'intentional_webgl_off':disable,'page_errors':[],'network_errors':[],'disallowed_requests':[]}
            result['cases'].append(log)
            context=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w<=768,is_mobile=w<=768,reduced_motion='no-preference' if name=='1440' else 'reduce',locale='ru-RU',service_workers='block')
            context.add_init_script(script=METER)
            if disable:context.add_init_script(script=OFF)
            def guard(route):
                u=urlsplit(route.request.url)
                if route.request.method not in ('GET','HEAD') or u.netloc!=parsed.netloc:
                    log['disallowed_requests'].append([route.request.method,u.hostname,u.path]);route.abort()
                else:route.continue_()
            context.route('**/*',guard)
            page=context.new_page(); page.set_default_timeout(6000)
            if disable:
                cdp=context.new_cdp_session(page)
                cdp.send('Network.enable')
                cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':90000})
                cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
                log['throttle']='CDP 150 ms latency, 200 kB/s downstream, 90 kB/s upstream, CPU slowdown ×4'
            page.on('pageerror',lambda e:log['page_errors'].append(str(e)))
            page.on('response',lambda r:log['network_errors'].append([r.status,urlsplit(r.url).path]) if r.status>=400 else None)
            try:
                page.goto(args.url,wait_until='load')
                expect(page.locator('h1:visible').first).to_be_visible();page.evaluate('document.fonts.ready')
                assert_fit(page)
                try:page.wait_for_function("performance.getEntriesByName('first-contentful-paint').length>0",timeout=1200)
                except Exception:pass
                log['navigation']=page.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0];return {dom_content_loaded_ms:Math.round(n.domContentLoadedEventEnd),load_event_ms:Math.round(n.loadEventEnd),initial_transfer_bytes:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,n.transferSize),fcp_ms:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null}}""")
                assert page.locator('main').count()==1 and page.locator('h1:visible').count()==1
                assert page.locator('html').get_attribute('lang')=='ru'
                if name in ('390','1440'):screen(page,out,'home-'+name)
                if name=='1440':
                    page.keyboard.press('Tab')
                    expect(page.locator('.gs-skip')).to_be_focused()
                    page.keyboard.press('Enter')
                    expect(page).to_have_url(re.compile('#gm-main$'))
                    page.keyboard.press('Control+Home')
                    log['keyboard_skip_link']=True
                if name in ('430','1440'):
                    for button in page.locator('[data-finish]').all():
                        button.click();expect(button).to_have_attribute('aria-pressed','true')
                        page.locator('.gs-room picture img').evaluate('img=>img.decode()')
                    page.locator('[data-finish="0"]').click()
                if name=='768':
                    for button in page.locator('[data-cat]').all():
                        button.click()
                        page.locator('[data-cat-img]').scroll_into_view_if_needed()
                        page.locator('[data-cat-img]').evaluate('img=>img.decode()')
                    page.locator('[data-cat="0"]').click()
                first_link(page,'#catalog'); assert_fit(page)
                if name=='768':
                    for number,layout in [(1,'straight'),(2,'corner'),(0,'island')]:
                        page.locator('[data-kitchen-variant]').select_option(str(number))
                        page.locator('[data-cat-img]').evaluate('img=>img.decode()')
                        page.locator('[data-details]').click()
                        page.locator('[data-detail-layout]').click()
                        expect(page.locator('[data-pselect=preset]')).to_have_value(layout)
                    log['catalog_to_editor_presets']=3
                if name in ('390','430','webgl-off'):
                    page.locator('[data-cat="0"]').click()
                    page.locator('[data-details]').click()
                    expect(page.locator('dialog.gs-dialog')).to_be_visible()
                    page.locator('[data-detail-choose]').click()
                    expect(page.locator('dialog.gs-dialog')).not_to_be_visible()
                    expect(page.locator('dialog.gm-lead-dialog')).to_be_visible()
                    page.locator('.gm-lead-close').click()
                    log['catalog_detail']=True
                first_link(page,'#planner'); assert_fit(page)
                if name=='390': planner_journey(page,log,out)
                if disable or name in ('1440','390'):
                    page.locator('.gm-launch').click()
                    if disable:
                        status=page.get_by_text(re.compile(r'упрощ[её]н|недоступ|не удалось включить 3D',re.I)).last
                        expect(status).to_be_visible();log['fallback_text']=status.text_content();screen(page,out,'fallback')
                    else:
                        canvas=page.locator('.gm-viewport canvas:visible').first
                        expect(canvas).to_be_visible(timeout=20000)
                        page.wait_for_function('qaMeter().draws>0',timeout=25000)
                        canvas.scroll_into_view_if_needed()
                        log['scene_init_ms']=page.evaluate("performance.getEntriesByName('gm:scene-init')[0]?.duration??null")
                        log['orbit_idle']=measure(page)
                        screen(page,out,'scene-'+name)
                        walk_journey(page,canvas,log,out,name)
                first_link(page,'#lead'); assert_fit(page)
                if disable or name in ('390','430'): demo_lead(page,log,out)
                assert not log['page_errors'],log['page_errors']
                assert not log['network_errors'],log['network_errors']
                assert not log['disallowed_requests'],log['disallowed_requests']
                log['ok']=True
            except Exception as exc:
                log.update(ok=False,error=str(exc)[:700])
                try:screen(page,out,'failed-'+name)
                except Exception:pass
            finally:
                context.close()
                (out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
                print(f"{name}: {'PASS' if log.get('ok') else 'FAIL '+log.get('error','')}",flush=True)
        browser.close()
        if not result['cases'] or any(not r.get('ok') for r in result['cases']):return 1
        return 0
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--url',default='http://127.0.0.1:4173/')
    a.add_argument('--dist',help='Serve this built folder under a temporary loopback project subpath, instead of --url.')
    a.add_argument('--out',default='test-results/e2e')
    a.add_argument('--only',default='')
    a.add_argument('--chromium',default=os.getenv('CHROMIUM_PATH'))
    args=a.parse_args()
    if args.dist:
        from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
        from threading import Thread
        from functools import partial
        from tempfile import TemporaryDirectory
        src=Path(args.dist).resolve(strict=True)
        if not (src/'index.html').is_file():sys.exit('dist/index.html must exist')
        with TemporaryDirectory() as tmp:
            (Path(tmp)/'galereya-mebeli-demo').symlink_to(src,target_is_directory=True)
            class Quiet(SimpleHTTPRequestHandler):
                def log_message(self, fmt, *a):pass
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp)) as server:
                thread=Thread(target=server.serve_forever,daemon=True);thread.start()
                args.url=f'http://127.0.0.1:{server.server_port}/galereya-mebeli-demo/'
                try:code=main(args)
                finally:server.shutdown();thread.join()
                sys.exit(code)
    sys.exit(main(args))
