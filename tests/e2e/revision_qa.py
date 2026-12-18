"""Regression journeys on the static release under a GitHub-Pages-style subpath.

No application handlers/imports, network integrations, storage writes or fake rooms.
All user changes go through public controls; localStorage/DOM are read-only oracles.
Run: python tests/e2e/revision_qa.py --dist dist --chromium /usr/bin/chromium
"""
import argparse
import hashlib
import json
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


class Journey:
    def __init__(self, page, touch, evidence, out):
        self.p, self.touch, self.log, self.out = page, touch, evidence, out

    def el(self, selector):
        return self.p.locator(selector)

    def push(self, element):
        if isinstance(element, str):
            element = self.el(element)
        element.tap() if self.touch else element.click()

    def action(self, key):
        self.push(f'[data-pa="{key}"]:visible >> nth=0')

    def select(self, key, value):
        selector='[data-gm-quick-layout]' if key=='preset' else f'[data-pselect="{key}"]'
        self.el(selector).select_option(value)

    def field(self, key, value):
        el = self.el(f'[data-pfield="{key}"]')
        el.fill(str(value))
        el.press('Tab')

    def state(self):
        return self.p.evaluate("JSON.parse(localStorage.getItem('gm-projection-v1'))")

    def front_of_screen(self, loc):
        # is_visible() includes offscreen and occluded elements. Check a point the user can hit.
        return loc.evaluate("""e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
            if(x<0||y<0||x>=innerWidth||y>=innerHeight)return false;
            const hit=document.elementFromPoint(x,y);return !!hit && (e.contains(hit)||hit.contains(e))}""")

    def view(self, mode, check_jump=False):
        tab = self.el(f'[data-gm-view="{mode}"]')
        tab.scroll_into_view_if_needed()
        offset=lambda: self.p.evaluate('window.scrollY')
        before=offset()
        self.push(tab)
        expect(self.el('.gm-studio-workbench')).to_have_attribute('data-view',mode)
        if mode!='plan':
            expect(self.el('.gm-stage canvas')).to_be_visible(timeout=25000)
            self.p.wait_for_function("Number(document.querySelector('.gm-stage')?.dataset.drawCalls)>0",timeout=30000)
        if check_jump:
            self.p.wait_for_timeout(140)
            dy=offset()-before
            self.log.setdefault('tab_scroll_delta_px',{})[mode]=dy
            assert abs(dy)<40, f'{mode} tab moves page by {dy}px'
        return tab

    def snapshot(self, name):
        self.p.screenshot(path=str(self.out/f'{self.log["device"]}-{name}.png'),timeout=20000)

    def init(self):
        # The non-secret locked test origin contains only a static release, never a live form.
        expect(self.el('h1')).to_be_visible()
        assert self.p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        expect(self.el('[data-gm-view=plan]')).to_have_text(re.compile(r'план',re.I))
        self.view('plan')
        assert '₽' in self.el('[data-gm-live-price]').inner_text()

    def room(self):
        self.init()
        self.select('preset','island')
        original=self.state()
        self.action('room')
        area=self.el('[data-pfield=area]')
        # Region-specific decimal punctuation, much larger than the former 12 m × 12 m cap.
        area.fill('240,5')
        self.push('[data-pa=area-apply]')
        room=self.state()['room'];actual=room['width']*room['depth']
        assert abs(actual-240.5)<.5, (room,actual)
        details=self.el('details[data-pexact]')
        if not details.evaluate('e=>e.open'): self.push(details.locator('summary'))
        self.field('width',1501)
        assert abs(self.state()['room']['width']-15.01)<.0001, self.state()['room']
        self.field('depth',1403)
        exact=self.state()
        assert abs(exact['room']['depth']-14.03)<.0001
        self.action('empty')
        cleared=self.state()
        assert cleared['items']==[] and cleared['room']['openings']==[]
        assert all(cleared['room'][k]==exact['room'][k] for k in ('width','depth','height'))
        assert cleared['materials']==exact['materials']
        assert self.el('[data-pitem]').count()==self.el('[data-popening]').count()==0
        self.action('undo'); assert self.state()==exact
        self.action('redo'); assert self.state()==cleared
        self.action('reset')
        reset=self.state()
        assert reset['items'] and reset['room']['openings'] and reset['room']['width']!=15.01
        self.action('undo');assert self.state()==cleared
        self.p.reload();expect(self.el('[data-gm-view=plan]')).to_be_visible()
        assert self.state()==cleared
        self.log.update(requested_area=240.5,rendered_area_m2=actual,exact_cm=[1501,1403],
                        clear_undo_reset_reload=True,start_fixture=original['layout'])

    def drag(self, key):
        p=self.p
        board=self.el('.gp-board')
        model=self.el(f'[data-pitem="{key}"]')
        model.scroll_into_view_if_needed()
        before=self.state(); original=next(i for i in before['items'] if i['id']==key)
        point=lambda x,z: board.evaluate('(s,[x,z])=>{const r=new DOMPoint(x,z).matrixTransform(s.getScreenCTM());return [r.x,r.y]}',[x,z])
        x,y=point(original['x'],original['z'])
        target=point(original['x']+.5,original['z']+.22)
        scale=self.el('.gm-stage')
        stage_visible=(scale.count()>0 and scale.is_visible())
        screen_before=model.get_attribute('transform')
        hit=p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest("[data-pitem]")?.dataset.pitem',[x,y])
        assert hit==key, ('occluded drag origin',hit,key,[x,y])
        sess=p.context.new_cdp_session(p) if self.touch else None
        try:
            if sess:
                dispatch=lambda kind,pts:sess.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
                dispatch('touchStart',[{'x':x,'y':y,'id':1}])
            else:p.mouse.move(x,y);p.mouse.down()
            for step in (0.25,0.5,0.75,1):
                xx=x+(target[0]-x)*step; yy=y+(target[1]-y)*step
                if sess:dispatch('touchMove',[{'x':xx,'y':yy,'id':1}])
                else:p.mouse.move(xx,yy)
            expect(model).not_to_have_attribute('transform',screen_before)
            assert self.state()==before,'intermediate pointer move should not commit an undo/storage entry'
            if stage_visible:
                expect(scale).to_have_attribute('data-preview-id',key,timeout=4000)
                assert scale.get_attribute('data-preview-xyz')
            self.log['live_preview']='plan and split 3D' if stage_visible else 'plan'
        finally:
            if sess:dispatch('touchEnd',[]);sess.detach()
            else:p.mouse.up()
        final=self.state()
        assert next(i for i in final['items'] if i['id']==key)!=original
        for verb,wanted in [('undo',before),('redo',final)]:
            self.action(verb)
            try:
                self.p.wait_for_function("s=>JSON.stringify(JSON.parse(localStorage.getItem('gm-projection-v1')))===JSON.stringify(s)",arg=wanted,timeout=3000)
            except Exception:
                actual=self.state()
                changed=[i['id'] for i in actual['items'] if i not in wanted['items']]
                raise AssertionError(f'Drag {verb} failed; changed modules {changed}; expected {next(i for i in wanted["items"] if i["id"]==key)}, got {next(i for i in actual["items"] if i["id"]==key)}')

    def fixtures(self):
        self.init()
        self.select('preset','island')
        self.action('openings');self.select('opening','entry')
        door=lambda:next(o for o in self.state()['room']['openings'] if o['id']=='entry')
        opts=self.el('[data-pselect=swing]')
        change='out' if opts.input_value()=='in' else 'in'
        picture=lambda:self.el('[data-popening=entry]').evaluate('s=>s.outerHTML')
        a=picture();self.select('swing',change);b=picture()
        assert a!=b and door()['swing']==change
        hinge='right' if self.el('[data-pselect=hinge]').input_value()=='left' else 'left'
        self.select('hinge',hinge);assert picture()!=b and door()['hinge']==hinge
        self.log['entry_door']=[change,hinge]
        # Select a chair directly on the drawing, not indirectly through a dropdown.
        self.push(self.el('[data-pitem="chair-a"]'))
        chair=lambda:next(i for i in self.state()['items'] if i['id']=='chair-a')
        rot=chair()['rotation'];self.action('rotate');assert chair()['rotation']==(rot+90)%360
        self.action('delete');assert not any(i['id']=='chair-a' for i in self.state()['items'])
        self.action('undo');assert chair()['rotation']==(rot+90)%360
        self.log['chair_tap_rotate_delete_undo']=True
        if not self.touch:self.view('split')
        self.drag('island')
        self.snapshot('drag')

    def workbench(self):
        self.init()
        self.select('preset','island')
        price=self.el('[data-gm-live-price]')
        shell=self.el('.gm-studio-workbench');board=self.el('.gp-board')
        scene=self.el('.gm-stage')
        self.view('scene',True)
        assert not board.is_visible()
        rate0=price.inner_text()
        assert self.front_of_screen(price), ('offscreen price: 3D tab',price.bounding_box())
        # Names must be readable on mobile: aria-label/title alone do not help sighted touch users.
        swatches=self.el('[data-material=front]')
        expect(swatches.first).to_be_visible()
        assert swatches.count()>=5
        names=[]
        for button in swatches.all():
            label=button.inner_text().strip()
            assert label and re.search(r'[А-Яа-яЁё]',label), ('invisible swatch name',button.get_attribute('data-code'))
            names.append(label)
        assert len(set(names))==len(names)
        sw=self.el('[data-material=front][data-code=cream]')
        self.push(sw)
        expect(sw).to_have_attribute('aria-pressed','true')
        assert self.state()['materials']['front']=='cream'
        expect(scene).to_have_attribute('data-front','cream')
        assert self.front_of_screen(price),('price hidden while selecting finish',price.bounding_box())
        after=price.inner_text()
        assert re.search(r'\d',after) and '₽' in after
        assert after!=rate0,('estimate did not respond',after)
        self.log.update(named_swatches=names,visible_price_before=rate0,visible_price_after=after)
        # While editing well below the top, the sticky header must still be hittable
        # and keyboard-operable. Scrolling here is purely for framing, not app state.
        tab=self.el('[data-gm-view=plan]')
        assert self.front_of_screen(tab), 'plan tab not accessible from finish swatches'
        tab.focus()
        expect(tab).to_be_focused()
        before_y=self.p.evaluate('window.scrollY')
        tab.press('Enter')
        expect(shell).to_have_attribute('data-view','plan')
        assert abs(self.p.evaluate('window.scrollY')-before_y)<40
        self.log['sticky_tabs_keyboard_activation_from_finishes']=True
        self.view('scene')
        self.push('[data-shot=detail]')
        shell.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
        self.p.wait_for_timeout(300)
        self.snapshot('scene-price')
        self.view('plan',True);expect(board).to_be_visible()
        if self.touch:
            shell.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            self.snapshot('plan-price')
        if not self.touch:
            self.view('split',True)
            board.scroll_into_view_if_needed()
            sb=scene.bounding_box();pb=board.bounding_box()
            assert sb and pb and sb['x']>=pb['x']+pb['width']-8 and min(pb['y']+pb['height'],sb['y']+sb['height'])>max(pb['y'],sb['y']),('not actually side-by-side',pb,sb)
            self.log['split_side_by_side']=True
            shell.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            self.snapshot('split-price')
        self.push('[data-gm-fullscreen]')
        expect(shell).to_have_class(re.compile(r'is-fullscreen'))
        self.view('plan')
        self.action('room')
        field=self.el('[data-pfield=area]')
        field.fill('28');self.push('[data-pa=area-apply]')
        room=self.state()['room']
        assert abs(room['width']*room['depth']-28)<.1
        assert self.front_of_screen(price),('price hidden in fullscreen',price.bounding_box())
        self.view('scene')
        assert self.el('[data-walk]').is_visible() and sw.is_visible()
        self.snapshot('fullscreen')
        self.push('[data-gm-fullscreen]')
        expect(shell).not_to_have_class(re.compile(r'is-fullscreen'))
        assert self.el('[data-material=front][data-code=cream]').get_attribute('aria-pressed')=='true'
        self.log['edited_same_project_in_fullscreen']=True

    def appliance(self):
        self.init()
        self.select('preset','straight')
        self.view('scene')
        stage=self.el('.gm-stage');parts=self.el('[data-part]')
        opts=parts.locator('option').evaluate_all("a=>a.map(e=>({label:e.textContent,id:e.value}))")
        def toggle(entry, wanted):
            parts.select_option(entry['id'])
            expect(stage).to_have_attribute('data-last-interaction',entry['id'])
            expect(stage).to_have_attribute('data-interaction-state',wanted,timeout=6000)
            self.p.wait_for_timeout(180)
            expect(stage).to_have_attribute('data-interaction-state',wanted)
        opened=[]
        gl=self.el('.gm-stage canvas')
        # A working constructor must change pixels, not just text/ARIA. Reduced motion
        # makes fixed-camera consecutive screenshots stable on the software GL device.
        for rx in [r'духов',r'холодил']:
            entry=next((x for x in opts if re.search(rx,x['label'],re.I)),None)
            assert entry, ('missing appliance',rx,opts)
            gl.scroll_into_view_if_needed()
            pre=gl.screenshot()
            toggle(entry,'open');gl.scroll_into_view_if_needed();self.p.wait_for_timeout(300)
            post=gl.screenshot()
            assert pre!=post, ('same rendered pixels after opening',entry['label'])
            toggle(entry,'closed');opened.append(entry['label'])
        self.log['appliances_open_then_closed']=opened
        # A fresh user-made room, unobstructed door first, then a tall cabinet directly in
        # its swing. Avoid guessing collision outcomes from a changed menu or screenshot.
        self.view('plan');self.action('room');self.action('empty');self.action('items')
        def add(kind,x,z):
            self.select('kind',kind);self.action('additem')
            self.field('x',x);self.field('z',z)
            return self.state()['items'][-1]
        fridge=add('fridge',170,60)
        self.view('scene')
        entry={'id':next(v for v in parts.locator('option').evaluate_all('a=>a.map(e=>e.value)') if v.startswith(fridge['id']+':'))}
        toggle(entry,'open');toggle(entry,'closed')
        self.view('plan')
        self.action('items')
        blocker=add('tall',170,145)
        self.view('scene')
        parts.select_option(entry['id'])
        expect(stage).to_have_attribute('data-interaction-state','blocked',timeout=7000)
        self.log['verified_obstruction']={'appliance':fridge['kind'],'blocker':blocker['kind'],'status':self.el('.ks-pop').inner_text()}

    def sources(self):
        p=self.p
        expect(self.el('h1')).to_be_visible()
        cat=self.el('#catalog');reviews=self.el('#reviews')
        expect(cat).to_be_visible();expect(reviews).to_be_visible()
        links=lambda loc:loc.locator('a[href]').evaluate_all('a=>a.map(e=>({text:e.innerText,href:e.href}))')
        ports=links(cat);feedback=links(reviews)
        # No album link is needed when photographs have not been cleared.
        assert any(urlsplit(l['href']).hostname in ('2gis.ru','www.2gis.ru') and ('review' in l['href'] or '#tab/reviews' in l['href']) for l in feedback),feedback
        hero=self.el('.gs-hero')
        # This is a cleared showroom photograph, not an inspiration render or a
        # claim about a customer's installed kitchen. Verify the actual raster and its
        # exact gallery source, not a generic word anywhere on the landing page.
        cover=hero.locator('.gs-owned-hero')
        expect(cover.locator('img')).to_be_visible()
        assert re.search(r'экспозици',cover.locator('figcaption').inner_text(),re.I)
        assert not re.search(r'у заказчик|проект клиента|готовый проект',cover.inner_text(),re.I)
        img=cover.locator('img')
        img.evaluate('e=>e.decode()')
        assert img.evaluate("i=>i.naturalWidth>0 && i.currentSrc.includes('salon-fasady-') && !i.currentSrc.startsWith('data:')"),img.evaluate('i=>i.currentSrc')
        sources=set();dialog=self.el('#works dialog')
        for category,count in [('kitchen',4),('storage',5),('bedroom',7)]:
            cat_button=self.el(f'#works button[data-room="{category}"]')
            self.push(cat_button);expect(cat_button).to_have_attribute('aria-pressed','true')
            tiles=self.el('#gs-gallery-grid button[data-photo]')
            assert tiles.count()==count,(category,tiles.count())
            self.push(tiles.first)
            for i in range(count):
                dialog.locator('img').evaluate('e=>e.decode()')
                alt=tiles.nth(i).locator('img').get_attribute('alt')
                assert alt and alt==dialog.locator('img').get_attribute('alt')
                href=dialog.locator('figcaption a').get_attribute('href')
                assert re.fullmatch(r'https://2gis\.ru/irkutsk/gallery/firm/70000001044959993/photoId/[0-9]+',href),href
                assert href not in sources
                sources.add(href)
                if tiles.nth(i).get_attribute('data-photo')=='salon-fasady':
                    assert href.endswith('/30258560254629370') and alt==img.get_attribute('alt')
                self.push(dialog.locator('[data-next]'))
            self.push(dialog.locator('.gs-native-close'));expect(dialog).not_to_be_visible()
        assert len(sources)==16
        self.log['unique_gallery_sources']=len(sources)
        # All published excerpts link back to a real source; not a substitute for checking its text externally.
        reviewed=[]
        carousel=reviews.locator('[data-review]')
        for _ in range(3):
            reviewed.append(carousel.locator('blockquote').inner_text())
            href=carousel.locator('a').get_attribute('href')
            assert '70000001044959993/tab/reviews' in href, href
            self.push(reviews.locator('.gs-review-next'))
        assert len(set(reviewed))==3
        images=cat.locator('img').evaluate_all('a=>a.map(e=>({src:e.currentSrc||e.src,alt:e.alt,context:e.closest("article,figure")?.innerText}))')
        for im in images:
            if re.search(r'atelier-|concept|render|cabinet-|wardrobe-|kitchen-|catalog-',im['src']):
                assert re.search(r'концепт|пример|ориентир|референс|не работа|визуализаци', (im['alt'] or '')+' '+(im['context'] or ''),re.I), im
        self.push(hero.locator('a[href="#planner"]'));expect(p).to_have_url(re.compile('#planner$'))
        expect(self.el('[data-gm-quick-layout]')).to_be_visible()
        assert not p.evaluate('document.documentElement.scrollWidth>innerWidth+1')
        self.log.update(portfolio_links=ports,review_links=feedback,linked_excerpts=len(reviewed),catalog_illustrations_checked=images,
                        public_sources_note='Href/labels only; no external request or verification of third-party statements.')


def main(args):
    build=Path(args.dist).resolve(strict=True)
    assert (build/'index.html').is_file(), 'Build the release first.'
    manifest=(build/'asset-provenance.md').read_text()
    assert 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993' in manifest, 'Missing traceability for external company photographs'
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    digest=hashlib.sha256()
    for f in sorted(x for x in build.rglob('*') if x.is_file()):
        digest.update(f.relative_to(build).as_posix().encode());digest.update(b'\0');digest.update(hashlib.sha256(f.read_bytes()).digest())
    report={'dist_sha256':digest.hexdigest(),'cases':[],'scope':'Local static build, nested subpath, Chromium desktop and emulated touch/software WebGL; no live leads, no third-party fetches or physical phones.'}
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    with TemporaryDirectory() as mount,sync_playwright() as pw:
        (Path(mount)/'galereya-mebeli-demo').symlink_to(build,target_is_directory=True)
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=mount)) as srv:
            Thread(target=srv.serve_forever,daemon=True).start()
            origin=f'127.0.0.1:{srv.server_port}'
            b=pw.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            report['chromium']=b.version
            try:
                for w,h,name,touch in [(1440,900,'desktop',False),(390,844,'touch',True)]:
                    if args.device and args.device!=name:continue
                    for method in ['sources','room','fixtures','workbench','appliance']:
                        if args.only and method not in args.only.split(','):continue
                        log={'case':method,'device':name,'viewport':[w,h],'errors':[]}
                        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,locale='ru-RU',reduced_motion='reduce',service_workers='block',device_scale_factor=1)
                        def guard(r):
                            u=urlsplit(r.request.url)
                            if r.request.method not in ('HEAD','GET') or u.netloc!=origin:
                                log['errors'].append(['blocked',r.request.method,u.hostname,u.path]);r.abort()
                            else:r.continue_()
                        ctx.route('**/*',guard);p=ctx.new_page();p.set_default_timeout(5000)
                        p.on('response',lambda r:log['errors'].append([r.status,urlsplit(r.url).path]) if r.status>=400 else None)
                        p.on('pageerror',lambda e:log['errors'].append(str(e)))
                        p.on('console',lambda msg:log['errors'].append(msg.text[:240]) if msg.type=='error' else None)
                        report['cases'].append(log)
                        try:
                            p.goto('http://'+origin+'/galereya-mebeli-demo/',wait_until='load')
                            getattr(Journey(p,touch,log,out),method)()
                            assert not log['errors'],log['errors']
                            log['ok']=True
                        except Exception as e:
                            log.update(ok=False,error=str(e)[:800])
                            import traceback
                            log['line']=traceback.format_exc(limit=4)[-1900:]
                            try:p.screenshot(path=str(out/f'{name}-{method}-failed.png'),timeout=5000)
                            except Exception:pass
                        finally:
                            print(name,method,'PASS' if log.get('ok') else 'FAIL '+log['error'],flush=True)
                            ctx.close();(out/'revision-results.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
            finally:b.close();srv.shutdown()
    return int(not report['cases'] or any(not r['ok'] for r in report['cases']))


if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--dist',default='dist')
    a.add_argument('--out',default='test-results/revision');a.add_argument('--chromium')
    a.add_argument('--only',help='Comma-separated sources,room,fixtures,workbench,appliance');a.add_argument('--device',choices=['desktop','touch'])
    sys.exit(main(a.parse_args()))
