"""Focused regression: starter layouts survive the editor-to-demo-card journey."""
import argparse, hashlib, json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from tempfile import TemporaryDirectory
from functools import partial
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--dist',required=True);a.add_argument('--chromium');a.add_argument('--out',required=True);args=a.parse_args()
    root=Path(args.dist).resolve(strict=True)
    evidence={'javascript_sha256':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted((root/'assets').glob('*.js'))},'verified':[]}
    with TemporaryDirectory() as mount, sync_playwright() as pw:
        (Path(mount)/'galereya-mebeli-demo').symlink_to(root,target_is_directory=True)
        class Quiet(SimpleHTTPRequestHandler):
            def log_message(self,fmt,*args):pass
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=mount)) as srv:
            origin='127.0.0.1:'+str(srv.server_port)
            Thread(target=srv.serve_forever,daemon=True).start()
            b=pw.chromium.launch(executable_path=args.chromium)
            for layout,title in [('straight','Прямая'),('corner','Угловая')]:
                ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
                blockers=[];errors=[]
                def guard(route):
                    if route.request.method not in ('GET','HEAD') or urlsplit(route.request.url).netloc!=origin:
                        blockers.append(route.request.method);route.abort()
                    else:route.continue_()
                ctx.route('**/*',guard);page=ctx.new_page()
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('response',lambda r:errors.append(str(r.status)) if r.status>=400 else None)
                page.goto('http://'+origin+'/galereya-mebeli-demo/')
                page.locator(f'[data-layout="{layout}"]').tap()
                expect(page.locator('[data-gm-quick-layout]')).to_have_value(layout)
                page.locator('.gm-workbench-price').tap()
                page.locator('button[data-open]').tap()
                d=page.locator('.gm-lead-dialog')
                expect(d).to_be_visible()
                d.locator('[name=budget]').fill('280000');d.locator('button[type=submit]').tap()
                expect(d.locator('[data-summary]')).to_contain_text(title)
                d.locator('[data-save]').tap()
                expect(d.locator('[data-confirmed]')).to_have_text('Карточка сохранена')
                with page.expect_download() as downloaded:d.locator('[data-download]').tap()
                card=json.loads(downloaded.value.path().read_text());assert card['project_config']['layout']==layout and card['contact_opt_in'] is False
                assert not blockers and not errors
                ctx.close()
                evidence['verified'].append({'starter_layout_in_editor_review_and_saved_card':layout,'network_failures':0,'external_or_write_requests':0})
            b.close();srv.shutdown()
    Path(args.out).write_text(json.dumps(evidence,ensure_ascii=False,indent=2))
    print(json.dumps(evidence,ensure_ascii=False))
