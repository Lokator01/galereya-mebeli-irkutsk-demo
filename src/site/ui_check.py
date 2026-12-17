"""Private local Chromium UI test. CHROMIUM_PATH=/path/to/chrome python src/site/ui_check.py URL [screenshots-dir]"""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1]
folder=Path(sys.argv[2]) if len(sys.argv)>2 else None
if folder:folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (360,390,430,768,1440):
  page=br.new_page(viewport={'width':width,'height':845},is_mobile=width<641,has_touch=width<641,reduced_motion='reduce')
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(base,wait_until='networkidle');page.evaluate('document.fonts.ready');page.locator('.gs-room img').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth')==width
  if folder and width in (390,1440): page.screenshot(path=str(folder/('hero-'+str(width)+'.png')))
  print(width,'viewport fitted, initial photo width',page.locator('.gs-room img').evaluate('e=>e.naturalWidth'),flush=True)
  if width==390:
   page.get_by_role('button',name='Открыть меню').click();page.locator('#gm-navigation a[href="#catalog"]').click();assert page.url.endswith('#catalog')
   for category in ('Шкафы','Спальни','Гостиные','Детские','Кухни'):
    page.get_by_role('button',name=category,exact=True).click();page.get_by_role('button',name='Рассмотреть').click();assert page.locator('dialog.gs-dialog').evaluate('e=>e.open');page.get_by_role('button',name='Закрыть карточку').click()
   page.get_by_role('button',name='Спальни',exact=True).click();page.get_by_role('button',name='Рассмотреть').click();page.get_by_role('link',name='Указать пожелания').click();assert page.url.endswith('#lead')
   page.locator('.gm-lead-dialog[open] .gm-lead-close').click()
   page.get_by_role('button',name='Кухни',exact=True).click()
   for idx,layout in [(0,'island'),(1,'straight'),(2,'corner')]:
    page.locator('[data-kitchen-variant]').select_option(str(idx))
    page.get_by_role('button',name='Рассмотреть').click()
    page.get_by_role('link',name='Открыть эту планировку').click()
    assert page.url.endswith('#planner')
    assert page.locator('[data-pselect=preset]').input_value()==layout
   print('mobile menu, five catalog cards, closing, lead path: passed')
  for key,name,slug in [('graphite','Графит','graphite'),('milk','Лён','linen'),('olive','Олива','olive')]:
   button=page.get_by_role('button',name='Выбрать фасад: '+name);button.click()
   page.wait_for_function("s=>{const i=document.querySelector('.gs-room img');return i.currentSrc.includes(s)&&i.complete&&i.naturalWidth>0}",arg='atelier-'+slug,timeout=5000)
   assert button.get_attribute('aria-pressed')=='true';assert page.locator('.gs-finish-txt strong').inner_text().startswith(name)
  assert not errors,errors
  page.locator('[data-apply-finish]').click();assert page.url.endswith('#planner');assert page.locator('[data-material=front][data-code=olive]').get_attribute('aria-pressed')=='true'
  print(width,'three finishes decoded, choice applied to planner; no pageerror')
  page.close()
 br.close()
