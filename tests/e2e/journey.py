"""User journeys. Change state using the page; storage and downloaded card are read-only oracles."""
import json,re
from playwright.sync_api import expect

def state(page):return page.evaluate("JSON.parse(localStorage.getItem('gm-projection-v1'))")
def field(page,k,val):
    el=page.locator(f'[data-pfield="{k}"]')
    el.fill(str(val));el.press('Tab')
def touch_drag(page,selector,dx,dy):
    el=page.locator(selector).first;el.scroll_into_view_if_needed()
    box=el.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
    c=page.context.new_cdp_session(page)
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for k in range(1,9):
        c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*k/8,'y':y+dy*k/8}]})
    c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()

def planner_journey(page,log,out):
    sel=lambda n:page.locator('[data-pselect="'+n+'"]')
    act=lambda n:page.locator('[data-pa="'+n+'"]').click()
    page.locator('[data-gm-quick-layout]').select_option('island')
    page.locator('[data-pexact] summary').click()
    field(page,'width',560);assert state(page)['room']['width']==5.6
    act('openings')
    for opening,value in [('win',235),('entry',415)]:
        sel('opening').select_option(opening);field(page,'offset',value)
        assert next(o for o in state(page)['room']['openings'] if o['id']==opening)['offset']==value/100
    act('items')
    for key in ['fridge','table','chair-a']:
        sel('item').select_option(key)
        get_item=lambda: next(it for it in state(page)['items'] if it['id']==key)
        before=get_item()
        # Fields are the mobile alternative to dragging.
        field(page,'x',round((before['x']-.19 if before['x']>.7 else before['x']+.32)*100))
        assert get_item()['x']!=before['x'],key+' failed to move'
    before=state(page)
    touch_drag(page,'[data-pitem="island"]',23,16)
    after=state(page)
    island=lambda p:next(i for i in p['items'] if i['id']=='island')
    assert island(after)!=island(before),'touch drag did not move island'
    act('undo');assert state(page)==before,'undo changed unexpected state'
    act('redo');assert state(page)==after,'redo did not restore drag'
    page.locator('[data-gm-view=scene]').click()
    rates=[]
    for group,code in [('front','milk'),('top','walnut'),('handle','black')]:
        button=page.locator(f'button[data-material="{group}"][data-code="{code}"]')
        button.tap()
        expect(button).to_have_attribute('aria-pressed','true')
        assert state(page)['materials'][group]==code
        rates.append(page.locator('[data-total]').inner_text())
    assert len(set(rates))>=2, 'estimate did not respond to changed finishes'
    saved=state(page);page.reload(wait_until='load')
    expect(sel('preset')).to_have_value('island')
    assert state(page)==saved
    page.locator('.gp-board').scroll_into_view_if_needed()
    page.screenshot(path=str(out/'planner-390.png'),animations='disabled',timeout=20000)
    log['planner']={'touch_drag_island':True,'items_moved':['fridge','table','chair-a'],'room_width_m':saved['room']['width'],'opening_offsets_m':[o['offset'] for o in saved['room']['openings']],'undo_redo_reload':True,'estimates':rates}

def demo_lead(page,log,out):
    page.locator('button[data-open]').click();dlg=page.locator('dialog.gm-lead-dialog')
    expect(dlg).to_be_visible()
    budget=dlg.locator('[name=budget]');review=dlg.locator('button[type=submit]')
    budget.fill('5');review.click()
    expect(dlg.locator('[data-form-error]')).not_to_be_empty()
    budget.fill('250000');review.click()
    expect(dlg.locator('[data-stage=review]')).to_be_visible()
    dlg.locator('[data-edit]').click()
    budget.fill('275000');review.click()
    dlg.locator('[data-save]').click()
    expect(dlg.locator('[data-confirmed]')).to_have_text('Карточка сохранена')
    with page.expect_download() as download:
        dlg.locator('[data-download]').click()
    c=json.loads(download.value.path().read_text())
    assert c['brief']['budget_rub']==275000 and c['contact_opt_in']==False
    assert c['contact']['value'].endswith('.invalid') and c['estimate_type']=='demo_range'
    assert c['estimate']['low']<=c['estimate']['high'] and c['request_id']
    assert '<svg' in c['sketch_svg']
    if state(page) is not None:assert c['project_config']==state(page),'saved card diverged from editor'
    amount_digits=lambda t: re.findall(r'\d+',re.sub(r'[\s\u00a0\u202f]+','',t))
    assert amount_digits(page.locator('[data-total]').text_content())==[str(c['estimate']['low']),str(c['estimate']['high'])]
    page.screenshot(path=str(out/('saved-'+log['case']+'.png')),animations='disabled',timeout=20000)
    dlg.locator('[data-new]').click();review.click();dlg.locator('[data-save]').click()
    expect(dlg.locator('[data-confirmed]')).to_have_text('Такая карточка уже сохранена')
    expect(dlg.locator('[data-count]')).to_contain_text('1')
    if log['case']=='430':
        page.reload(wait_until='load')
        page.locator('button[data-open]').click()
        dlg.locator('[data-archive] summary').click()
        with page.expect_download() as restored:dlg.locator('[data-archive-list] button').first.click()
        assert json.loads(restored.value.path().read_text())==c,'re-export changed saved payload'
        dlg.locator('[data-clear]').click()
        expect(dlg.locator('[data-count]')).to_contain_text('0')
        log['reload_reexport_and_clear']=True
    log['lead']={'edited_budget_rub':275000,'layout':c['project_config']['layout'],'review_and_validation':True,'downloaded_and_compared':True,'duplicate_count':1,'sum_low':c['estimate']['low'],'sum_high':c['estimate']['high']}

def walk_journey(page,canvas,log,out,name):
    from browser_qa import measure,assert_fit
    before=state(page)
    root=page.locator('.gm-stage')
    canvas.scroll_into_view_if_needed()
    # Inspect rendered cabinet faces via ray picking (no call to application handlers).
    # Coordinates are fractions of the interior view: island on phone, counter on desktop.
    picked=None
    for x,y in ([(.72,.80),(.52,.61),(.27,.59)] if name=='390' else [(.41,.6),(.52,.61),(.75,.63)]):
        size=canvas.bounding_box();point={'x':size['width']*x,'y':size['height']*y}
        if name=='390': canvas.tap(position=point)
        else:canvas.click(position=point)
        picked=root.get_attribute('data-last-interaction')
        if picked:
            assert root.get_attribute('data-open')=='true'
            page.locator('[data-part]').select_option(picked)
            expect(root).to_have_attribute('data-open','false')
            break
    assert picked,'Unable to open any visible front by pointing at its mesh'
    log['ray_pick']=picked
    walk=page.get_by_role('button',name=re.compile('пройтись|прогулк',re.I)).first
    expect(walk).to_be_visible(timeout=6000);walk.click()
    root=page.locator('.gm-stage')
    expect(root).to_have_attribute('data-scene-mode','walk')
    log['walk']={'entered':True}
    if name=='390':page.set_viewport_size({'width':844,'height':390})
    assert_fit(page)
    canvas.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('.gm-stage').dataset.walkPosition")
    pos=lambda:[float(v) for v in root.get_attribute('data-walk-position').split(',')]
    initial=pos()
    if name=='390':
        stick=page.locator('.ks-stick');expect(stick).to_be_visible()
        stick.scroll_into_view_if_needed();box=stick.bounding_box()
        x=box['x']+box['width']/2;y=box['y']+box['height']/2
        session=page.context.new_cdp_session(page)
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+20,'y':y-22}]})
        try:log['walk']['movement']=measure(page,2300)
        finally:session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});session.detach()
    else:
        canvas.focus();page.keyboard.down('w')
        try:log['walk']['movement']=measure(page,2300)
        finally:page.keyboard.up('w')
    end=pos()
    assert initial!=end,('movement failed',initial,end)
    assert end[1]>1.2 and end[1]<2 and end[0]>0 and end[2]>0,('walk position',end)
    log['walk']['position_start']=initial;log['walk']['position_end']=end
    parts=page.locator('[data-part]')
    opts=parts.locator('option').evaluate_all("els=>els.map(e=>({id:e.value,name:e.textContent}))")
    picked=[]
    for pattern in [r'духов',r'шкаф|фасад']:
        part=next((x for x in opts if x['id'] and re.search(pattern,x['name'],re.I)),None)
        assert part,('selectable section missing',pattern,[x['name'] for x in opts])
        parts.select_option(part['id'])
        expect(root).to_have_attribute('data-last-interaction',part['id'])
        expect(root).to_have_attribute('data-open','true')
        picked.append(part['name'])
    log['walk']['opened_via_part_menu']=picked
    canvas.scroll_into_view_if_needed()
    page.screenshot(path=str(out/('walk-'+name+'.png')),animations='disabled',timeout=20000)
    if name=='390':
        page.locator('[data-walk]').tap()
        page.set_viewport_size({'width':390,'height':844})
    else:page.keyboard.press('Escape')
    expect(root).to_have_attribute('data-scene-mode','orbit')
    assert_fit(page);assert state(page)==before
    log['walk']['state_preserved']=True
    if name=='1440':
        lost=canvas.evaluate("""c=>{const gl=c.getContext('webgl2');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true}""")
        assert lost,'loss extension unavailable'
        expect(page.locator('[data-scene-mode=fallback]')).to_be_visible(timeout=12000)
        log['context_loss']='real WEBGL_lose_context event → fallback'
