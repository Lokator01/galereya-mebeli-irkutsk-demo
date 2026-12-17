"""Focused Chromium test on the real app. Use a *local* running Vite preview or dev URL."""
import sys,json,time,os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from shutil import which
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5194/'
assert urlparse(BASE).hostname in ['localhost','127.0.0.1']
def run(browser,w):
    ctx=browser.new_context(viewport={'width':w,'height':844 if w<600 else 1000},has_touch=w<600,is_mobile=w<600,accept_downloads=True)
    page=ctx.new_page()
    rqs=[];errors=[]
    def route(r):
        loc=urlparse(r.request.url)
        if loc.scheme in ['http','https'] and (loc.netloc!=urlparse(BASE).netloc or r.request.method not in ['GET','HEAD']):
            rqs.append([r.request.method,loc.netloc]);return r.abort()
        return r.continue_()
    ctx.route('**/*',route)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(BASE,wait_until='domcontentloaded')
    lead=page.locator('[data-gm-lead]')
    open_button=lead.locator('[data-open]');open_button.wait_for()
    lead.locator('.gm-lead-break').first.locator('summary').click()
    assert lead.locator('[data-parts] .gm-lead-rows>div').count()==5
    with page.expect_download() as dl:
        lead.locator('[data-project]').click()
    project=json.loads(dl.value.path().read_text())
    assert project['project_config']['items']
    initial=lead.locator('[data-total]').inner_text()
    page.locator('[data-material="front"][data-code="oak"]').click()
    assert lead.locator('[data-total]').inner_text()!=initial
    # Open from the real catalog, not by synthesizing its event.
    page.locator('[data-cat="1"]').click()
    page.locator('[data-details]').click()
    page.locator('[data-detail-choose]').click()
    form=lead.locator('form')
    assert form.locator('[name=reference]').input_value()=='Шкаф с открытой нишей'
    budget=form.locator('[name=budget]');budget.fill('1');form.locator('button[type=submit]').click()
    assert 'бюджет' in form.locator('[data-form-error]').inner_text().lower()
    budget.fill('275000')
    form.locator('.gm-lead-extra summary').click()
    picker=form.locator('[type=file]');picker.set_input_files({'name':'test.svg','mimeType':'image/svg+xml','buffer':b'not an image'})
    assert 'PNG' in form.locator('[data-file-note]').inner_text()
    picker.set_input_files('fixtures/primer-plana.png')
    form.locator('[data-file-note]').get_by_text('Пример плана добавлен.',exact=False).wait_for()
    form.locator('[name=channel]').select_option('Телефон')
    assert form.locator('[name=example]').input_value()=='+7 (000) 000-00-00'
    form.locator('button[type=submit]').click()
    review=lead.locator('[data-stage=review]')
    assert 'Другую мебель рассчитывают отдельно' in review.inner_text()
    assert 'Дуб' in review.inner_text() and '275' in review.inner_text()
    review.locator('[data-edit]').click()
    budget.fill('285000');form.locator('button[type=submit]').click()
    review.locator('[data-save]').click()
    assert lead.locator('[data-confirmed]').inner_text()=='Карточка сохранена'
    with page.expect_download() as dl:
        lead.locator('[data-download]').click()
    card=json.loads(dl.value.path().read_text())
    assert card['project_config']['materials']['front']=='oak' and card['attachments'][0]['type']=='image/png' and card['brief']['budget_rub']==285000 and card['brief']['reference']=='Шкаф с открытой нишей'
    saved=json.loads(page.evaluate("localStorage.getItem('galereya.demo.lead.latest.v1')"))
    assert saved['cards']==[card]
    lead.locator('[data-new]').click();form.locator('button[type=submit]').click();review.locator('[data-save]').click()
    assert 'уже сохранена' in lead.locator('[data-confirmed]').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    page.reload(wait_until='domcontentloaded');open_button.click()
    assert '1' in lead.locator('[data-count]').inner_text()
    lead.locator('[data-archive] summary').click()
    with page.expect_download() as dl:
        lead.locator('[data-archive-list] button').first.click()
    assert json.loads(dl.value.path().read_text())==card
    lead.locator('[data-clear]').click()
    assert page.evaluate("localStorage.getItem('galereya.demo.lead.latest.v1')===null")
    form.locator('button[type=submit]').click()
    page.evaluate("() => {Storage.prototype.setItem = function(){throw new DOMException('Denied','SecurityError')}}")
    review.locator('[data-save]').click()
    assert 'не разрешил' in review.locator('[data-save-error]').inner_text()
    assert review.locator('[data-review-download]').is_visible()
    page.keyboard.press('Escape');assert not lead.locator('dialog').is_visible()
    assert not rqs,rqs;assert not errors,errors
    ctx.close()
    print('PASS',w,': catalog, price, budget validation, attachments, summary/edit, synthetic contact, download, local save, duplicate, reload/clear, storage denial, Escape; no outbound requests')
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'),args=['--no-sandbox']) as b:
        for w in [390,1440]:run(b,w)

