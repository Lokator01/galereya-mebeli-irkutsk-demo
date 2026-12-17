"""Focused 2D interaction checks. Run Vite, then: python src/planner/ui_check.py http://localhost:5173"""
import sys
from playwright.sync_api import sync_playwright
base=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5189').rstrip('/')
html='''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="mount"></div><script type=module>
import {mountPlanner} from '/src/planner/index.ts'; import {createStore} from '/src/core.ts';
window.store=createStore(localStorage);mountPlanner(document.querySelector('#mount'),store);window.ready=true;
</script>'''
with sync_playwright() as pw:
    import os
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width,touch in [(1440,False),(390,True)]:
        ctx=b.new_context(viewport={'width':width,'height':844},has_touch=touch,is_mobile=touch)
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.route('**/__planner-ui',lambda route:route.fulfill(content_type='text/html',body=html))
        def ready():page.wait_for_function('window.ready === true',timeout=15000)
        page.goto(base+'/__planner-ui');ready()
        act=lambda name: page.locator(f'[data-pa="{name}"]').click()
        pick=lambda k,v:page.locator(f'[data-pselect="{k}"]').select_option(v)
        def field(k,v):
            f=page.locator(f'[data-pfield="{k}"]');f.fill(str(v));f.press('Tab')
        state=lambda: page.evaluate('store.get()')
        def item(key):return next(i for i in state()['items'] if i['id']==key)
        def opening(key):return next(o for o in state()['room']['openings'] if o['id']==key)
        for layout in ['straight','corner','u','custom','island']:
            pick('preset',layout);assert state()['layout']==layout
        field('width',620);assert state()['room']['width']==6.2
        act('undo');assert state()['room']['width']==5.4
        act('redo');assert state()['room']['width']==6.2
        field('height',302);assert state()['room']['height']==3.02
        view=page.locator('.gp-board')
        def screen(x,z):
            view.scroll_into_view_if_needed()
            return page.evaluate('([x,z])=>{const p=new DOMPoint(x,z).matrixTransform(document.querySelector(".gp-board").getScreenCTM());return [p.x,p.y]}',[x,z])
        cdp=ctx.new_cdp_session(page)
        def drag(a,b):
            s=screen(*a);t=screen(*b)
            if touch:
                event=lambda typ,coords:cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':([] if coords is None else [{'x':coords[0],'y':coords[1],'id':1}])})
                event('touchStart',s)
                for k in range(1,7):event('touchMove',[s[j]+(t[j]-s[j])*k/6 for j in range(2)])
                event('touchEnd',None)
            else:
                page.mouse.move(*s);page.mouse.down();page.mouse.move(*t,steps=6);page.mouse.up()
        # east wall drag
        orig=state()['room']['width'];z=state()['room']['depth']*.69
        drag((orig+.16,z),(orig+.46,z));assert state()['room']['width']>orig+.15,(width,state()['room'])
        def drag_item(key,dx,dz):
            i=item(key);start=(i['x'],i['z']);drag(start,(start[0]+dx,start[1]+dz));new=item(key)
            assert abs(new['x']-start[0])+abs(new['z']-start[1])>.1,(width,key,new)
            return new
        for key in ['fridge','island','table','chair-b']:drag_item(key,.25,.24)
        last=item('chair-b');act('undo');assert item('chair-b')!=last;act('redo');assert item('chair-b')==last
        # along each opening wall, then select explicit opposite wall
        for key in ['entry','win']:
            o=opening(key);room=state()['room']
            a=(o['offset'],room['depth']) if key=='entry' else (room['width'],o['offset'])
            t=(a[0]-.35,a[1]) if key=='entry' else (a[0],a[1]-.35)
            drag(a,t);assert opening(key)['offset']!=o['offset'],(width,key,opening(key))
            field('ow',95);assert opening(key)['width']==.95
            pick('wall','west');assert opening(key)['wall']=='west'
        act('window');new_open=state()['room']['openings'][-1];assert new_open['kind']=='window'
        field('oh',110);field('sill',78);assert opening(new_open['id'])['height']==1.1 and opening(new_open['id'])['sill']==.78
        act('delete');assert len(state()['room']['openings'])==2
        act('items');pick('kind','chair');act('additem');added=state()['items'][-1];assert added['kind']=='chair'
        field('w',54);act('rotate');assert item(added['id'])['w']==.54 and item(added['id'])['rotation']==90
        # Place two chairs at same point. Warning is visible, positions are not silently dropped.
        other=item('chair-b');field('x',round(other['x']*100));field('z',round(other['z']*100))
        assert page.locator('.gp-alert').is_visible()
        # Upper layer remains separately selectable
        pick('layer','high');pick('item','upper-a');field('w',62);assert item('upper-a')['w']==.62
        act('plus');assert '125%' in page.locator('[data-pinfo]').inner_text()
        act('fit');assert '100%' in page.locator('[data-pinfo]').inner_text()
        # Pan on an empty part of the floor, then test a genuine two-finger pinch.
        before_view=view.get_attribute('viewBox')
        drag((1.05,1.6),(1.4,1.8));assert view.get_attribute('viewBox')!=before_view
        act('fit')
        if touch:
            xx,yy=screen(2.2,2)
            def fingers(typ,delta):
                points=[] if delta is None else [{'x':xx-delta,'y':yy,'id':7},{'x':xx+delta,'y':yy,'id':8}]
                cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':points})
            before_pinch=state();fingers('touchStart',22)
            for delta in [27,33,40,48,55]:fingers('touchMove',delta)
            fingers('touchEnd',None)
            assert '100%' not in page.locator('[data-pinfo]').inner_text()
            assert state()==before_pinch;act('fit')
        before=state();page.reload();ready();assert state()==before
        act('reset');assert state()['layout']=='corner';act('undo');assert state()==before
        assert not errors,errors
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        print(f'{width}px {"CDP touch" if touch else "mouse"}: presets, size controls, wall, 4 item drags, 2 opening drags, constraints, add/remove/rotate, layer, collision, undo/redo, zoom/pan, pinch (touch) and reload PASS',flush=True)
        ctx.close()
    b.close()
