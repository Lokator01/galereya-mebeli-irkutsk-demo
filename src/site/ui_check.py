"""Exercise the landing page and its native links at the same entry point as visitors. No external actions."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1]; evidence=Path(sys.argv[2]) if len(sys.argv)>2 else None
if evidence:evidence.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,430,768,1440):
        page=br.new_page(viewport={'width':width,'height':844},has_touch=width<641,reduced_motion='reduce')
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.goto(url,wait_until='networkidle');page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth')==width
        assert page.locator('#gm-offer').is_visible() and not page.locator('[data-finish]').count()
        assert not page.locator('.gs-hero img').count() or page.locator('.gs-owned-hero img').count()
        if evidence and width in (390,1440):page.screenshot(path=str(evidence/f'home-{width}.png'))
        if width<=640:
            page.get_by_role('button',name='Открыть меню').click();page.locator('#gm-navigation a[href="#catalog"]').click();assert page.url.endswith('#catalog')
        page.locator('summary').filter(has_text='Спальни').click();assert page.locator('.gs-category[open] summary').inner_text()=='Спальни'
        page.locator('.gs-review-next').click();assert page.locator('[data-review-count]').inner_text()=='2 из 3';page.locator('.gs-review-prev').click();assert page.locator('[data-review-count]').inner_text()=='1 из 3'
        assert page.locator('[data-review] a').get_attribute('href').startswith('https://2gis.ru/irkutsk/firm/70000001044959993/tab/reviews')
        page.locator('.gs-float-top').click();page.wait_for_function('window.scrollY<3');assert page.url.endswith('#gm-top')
        if width==390:
            page.locator('.gs-presets [data-layout="u"]').click();assert page.url.endswith('#planner');assert page.locator('[data-gm-quick-layout]').input_value()=='u'
        assert not errors,errors
        print(width,'px: viewport, sections, native navigation, review paging, back-to-top OK');page.close()
    br.close()
