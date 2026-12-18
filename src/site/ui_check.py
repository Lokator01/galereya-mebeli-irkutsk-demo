"""Landing QA; point at http(s) or file URL. Only source links inspected, never contacted."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1]; evidence=Path(sys.argv[2]) if len(sys.argv)>2 else None
if evidence:evidence.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,430,768,1440):
        page=br.new_page(viewport={'width':width,'height':844},has_touch=width<641,reduced_motion='reduce')
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(url,wait_until='networkidle');page.evaluate('document.fonts.ready')
        hero=page.locator('.gs-owned-hero img')
        hero.wait_for();hero.evaluate('(img)=>img.decode()')
        assert hero.evaluate('img=>img.naturalWidth>0 && img.complete')
        assert hero.evaluate("img=>img.getAttribute('fetchpriority')==='high'")
        assert page.evaluate('document.documentElement.scrollWidth')==width
        assert page.locator('#gm-offer').is_visible() and not page.locator('.gs-elevation').count()
        if evidence and width in (390,1440):page.screenshot(path=str(evidence/f'home-{width}.png'))
        if width<=640:
            page.get_by_role('button',name='Открыть меню').click();page.locator('#gm-navigation a[href="#catalog"]').click();assert page.url.endswith('#catalog')
        files=set();sources=set()
        page.locator('#catalog').evaluate('el=>el.scrollIntoView()')
        for room,n in [('kitchen',4),('storage',5),('bedroom',7)]:
            chip=page.locator(f'button[data-room="{room}"]');chip.click();assert chip.get_attribute('aria-pressed')=='true'
            tiles=page.locator('#gs-gallery-grid button[data-photo]')
            assert tiles.count()==n and page.locator('#gs-gallery-grid img[loading="lazy"]').count()==n
            names=set(tiles.evaluate_all('els=>els.map(e=>e.dataset.photo)'))
            assert not files.intersection(names);files.update(names)
            tiles.first.locator('img').evaluate('(img)=>img.decode()')
            if evidence and width in (390,1440):page.locator('#catalog').screenshot(path=str(evidence/f'gallery-{room}-{width}.png'))
            tiles.first.click();dialog=page.locator('.gs-native-dialog[open]');assert dialog.is_visible()
            for i in range(n):
                assert f'{i+1} из {n}' in dialog.locator('[data-room-label]').inner_text()
                dialog.locator('img').evaluate('img=>img.decode()')
                source=dialog.locator('figcaption a').get_attribute('href')
                assert '/firm/70000001044959993/photoId/' in source and source not in sources
                sources.add(source);dialog.locator('[data-next]').click()
            assert f'1 из {n}' in dialog.locator('[data-room-label]').inner_text()
            page.keyboard.press('Escape');assert not dialog.count()
        assert len(files)==len(sources)==16
        page.locator('.gs-review-next').click();assert page.locator('[data-review-count]').inner_text()=='2 из 3';page.locator('.gs-review-prev').click();assert page.locator('[data-review-count]').inner_text()=='1 из 3'
        page.locator('.gs-float-top').click();page.wait_for_function('window.scrollY<3');assert page.url.endswith('#gm-top')
        page.locator('.gs-hero a[href="#planner"]').click();assert page.url.endswith('#planner')
        assert not errors,errors
        print(width,'px: real hero, 4/5/7 exclusive rooms, 16 unique photos & source links, mobile navigation, planner anchor OK',flush=True);page.close()
    br.close()
