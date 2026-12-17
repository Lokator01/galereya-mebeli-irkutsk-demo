import './site.css'

/** Inset editorial room and facades are original, pre-rendered Blender views. */
const base = import.meta.env.BASE_URL+'art/'
const place='https://2gis.ru/irkutsk/firm/70000001044959993'
const album='https://2gis.ru/irkutsk/gallery/firm/70000001044959993'
const external='target="_blank" rel="noopener noreferrer"'
const finishes=[
 {key:'graphite',file:'graphite',name:'Графит',color:'#434845',detail:'Тёмный матовый фасад',caption:'Графит и орех'},
 {key:'milk',file:'linen',name:'Лён',color:'#d7cdb5',detail:'Светлый матовый фасад',caption:'Лён и орех'},
 {key:'olive',file:'olive',name:'Олива',color:'#80856a',detail:'Оливковый матовый фасад',caption:'Олива и орех'},
]
const categories=[
 {nav:'Кухни',title:'Кухня с островом',sub:'Совмещает рабочую поверхность и место для завтрака. Рифлёное дерево сочетается с ровной плоскостью матовых фасадов.',img:'atelier-graphite.webp',note:'Кухни по индивидуальным размерам',structure:'Остров, колонны для техники, рабочая линия',detail:'Фасады и столешницу удобно сравнить сначала в одном ракурсе. В планировщике можно изменить размеры комнаты, переставить технику и подобрать другую компоновку.',alt:'Концепт кухни: остров с рифлёным фасадом, дерево и тёмные навесные шкафы'},
 {nav:'Шкафы',title:'Шкаф с открытой нишей',sub:'За высокими дверями спрятано основное хранение. Небольшая открытая секция оставляет место для книг и любимых вещей.',img:'storage.svg',note:'Корпусная мебель',structure:'Закрытые секции, открытые полки',detail:'Для обсуждения с салоном пригодятся ширина ниши, высота потолка и список вещей: что нужно повесить, сложить на полки или убрать из виду.',alt:'Авторский эскиз шкафа с деревянными фасадами и книжными полками'},
 {nav:'Спальни',title:'Кровать с деревянным изголовьем',sub:'Широкое изголовье объединяет кровать и прикроватную тумбу в одну спокойную линию.',img:'bed.svg',note:'Кровати, тумбы и матрасы',structure:'Каркас, изголовье, прикроватная тумба',detail:'Перед подбором уточните размер матраса, свободный проход по обе стороны кровати и нужна ли дополнительная система хранения.',alt:'Авторский эскиз кровати с деревянным изголовьем и тумбой'},
 {nav:'Гостиные',title:'Низкая ТВ-тумба',sub:'Подвесные полки не перегружают стену. Закрытые секции тумбы оставляют провода и технику за фасадами.',img:'living.svg',note:'ТВ-тумбы и корпусная мебель',structure:'ТВ-тумба, полки, закрытые секции',detail:'При подборе важно учесть ширину экрана и расположение розеток. Навесные полки можно обсудить отдельно от основной тумбы.',alt:'Авторский эскиз невысокой деревянной ТВ-тумбы с полкой'},
 {nav:'Детские',title:'Место для учёбы',sub:'Рабочая поверхность, полки и шкаф собраны вдоль одной стены. На столе остаётся место для тетради и лампы.',img:'kids.svg',note:'Детская мебель',structure:'Стол, полки, шкаф',detail:'Для своего варианта измерьте свободную стену и отметьте, с какой стороны находится окно. Высоту стола и состав хранения можно обсудить в салоне.',alt:'Авторский эскиз детской мебели с письменным столом, шкафом и полками'},
]
const kitchenVariants=[
 {...categories[0],layout:'island',name:'С островом'},
 {nav:'Кухни',layout:'straight',name:'Прямая',title:'Кухня в одну линию',sub:'Мойка, рабочая поверхность и техника стоят вдоль одной стены. Остальная часть комнаты остаётся свободной.',img:'straight.svg',note:'Кухни по индивидуальным размерам',structure:'Рабочая линия, навесные шкафы, высокий пенал',detail:'Хорошая отправная точка для узкой комнаты. Укажите длину стены и отметьте место подвода воды, прежде чем выбирать ширину модулей.',alt:'Авторский эскиз прямой кухни со светлыми фасадами и пеналом'},
 {nav:'Кухни',layout:'corner',name:'Угловая',title:'Кухня вокруг угла',sub:'Две рабочие линии образуют угол. Короткое крыло добавляет поверхность, на которую можно поставить мелкую технику.',img:'corner.svg',note:'Кухни по индивидуальным размерам',structure:'Угловая компоновка, рабочая линия, навесные шкафы',detail:'Проверьте длину обеих стен, сторону открывания двери и свободное место перед техникой. Эти параметры можно отредактировать в плане.',alt:'Авторский эскиз угловой кухни с ореховой столешницей и оливковыми фасадами'},
]
const wordmark='<span class="gs-wordmark">Галерея <i>Мебели</i></span>'
function arrow(angle=false){return angle?'<span class="gs-link-glyph" aria-hidden="true">↗</span>':'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 25 14" width="25" height="14"><path d="M1 7h21m-6-6 6 6-6 6"/></svg>'}
function finishArt(f:typeof finishes[number]){return base+'atelier-'+f.file}
export function mountSite(root:HTMLElement):{planner:HTMLElement;scene:HTMLElement;lead:HTMLElement}{
 const s=<T extends HTMLElement=HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
 root.innerHTML=`
 <a href="#gm-main" class="gs-skip">Перейти к содержанию</a>
 <header class="gs-header" id="gm-top"><div class="gs-headerrow gs-wrap">
  <a class="gs-logo" href="#gm-top" aria-label="Галерея Мебели, на главную">${wordmark}</a>
  <span class="gs-location">Мебельный салон<br><b>Иркутск</b></span>
  <nav aria-label="Основная навигация" class="gs-nav" id="gm-navigation"><a href="#catalog">Каталог</a><a href="#planner">Планировщик</a><a href="#contacts">Салон</a><a href="#lead" class="gs-request">Подобрать по бюджету</a></nav>
  <a class="gs-mobile-catalog" href="#catalog">Каталог</a>
  <button type="button" class="gs-burger" aria-expanded="false" aria-controls="gm-navigation" aria-label="Открыть меню"><i></i><i></i></button>
 </div></header>
 <main id="gm-main" class="gs-main">
 <section class="gs-hero gs-wrap" aria-labelledby="gm-offer">
  <div class="gs-hero-intro"><div><p class="gs-kicker"><span class="gs-rule"></span>Кухни на заказ <span class="gs-dot">·</span> Иркутск</p><h1 id="gm-offer">Кухня <em>по вашим</em> размерам.</h1></div>
  <a class="gs-jump" href="#catalog">Смотреть каталог ${arrow()}</a></div>
  <div class="gs-workbench">
   <figure class="gs-room"><picture><source media="(max-width:600px)" srcset="${finishArt(finishes[0])}-small.webp"><img width="1500" height="905" fetchpriority="high" src="${finishArt(finishes[0])}.webp" alt="Авторский концепт кухни с ореховым островом, светлой столешницей и матовыми фасадами"></picture><figcaption><span class="gs-captionline"></span>Интерьерный концепт</figcaption></figure>
   <div class="gs-workpanel"><div class="gs-panel-top"><span class="gs-label">Палитра фасадов</span><h2>Примерьте<br><em>оттенок.</em></h2></div>
    <div class="gs-samples" role="group" aria-label="Сменить оттенок фасадов">${finishes.map((f,i)=>`<button type="button" data-finish="${i}" aria-label="Выбрать фасад: ${f.name}" aria-pressed="${i===0}" style="--finish:${f.color}"><span></span></button>`).join('')}</div>
    <div class="gs-finish-txt" aria-live="polite"><strong>${finishes[0].caption}</strong><span>Фасады и дерево</span></div>
    <div class="gs-panel-action"><a class="gs-cta" href="#planner" data-apply-finish>Спроектировать кухню ${arrow()}</a><a href="#lead" class="gs-textlink">Подобрать без 3D</a></div>
   </div>
  </div>
  <div class="gs-hero-foot"><span>Демонстрационная концепция для Галереи Мебели, не официальный сайт.</span><a href="${album}" ${external}>Фото салона в 2ГИС ${arrow(true)}</a></div>
 </section>
 <section class="gs-gallery gs-wrap" id="catalog" aria-labelledby="gm-cat-head"><div class="gs-sectionhead"><div><p class="gs-kicker"><span class="gs-rule"></span>Каталог</p><h2 class="gs-display" id="gm-cat-head">Мебель <em>для дома.</em></h2></div><p>Выберите комнату, чтобы рассмотреть один из концептов. Реальные образцы смотрите в альбоме салона.</p></div>
 <div class="gs-cats" role="group" aria-label="Категории мебели">${categories.map((c,i)=>`<button type="button" data-cat="${i}" aria-pressed="${!i}">${c.nav}</button>`).join('')}</div>
 <article class="gs-feature"><div class="gs-ft-img"><img data-cat-img loading="lazy" decoding="async" width="750" height="452" alt=""><span>Концепт</span></div><div class="gs-ft-txt" aria-live="polite"><p class="gs-label" data-cat-note></p><label class="gs-layout-field">Планировка <select data-kitchen-variant aria-label="Планировка концепта">${kitchenVariants.map((v,i)=>`<option value="${i}">${v.name}</option>`).join('')}</select></label><h3 data-cat-title></h3><p data-cat-sub></p><button class="gs-linebutton" type="button" data-details>Рассмотреть ${arrow()}</button></div></article>
 <dialog class="gs-dialog" aria-labelledby="gm-detail-title"><div class="gs-dialogbody"><button type="button" aria-label="Закрыть карточку" class="gs-close">×</button><img loading="lazy" decoding="async" class="gs-dialog-img" alt=""><div class="gs-dtxt"><span class="gs-label">Демонстрационный концепт</span><h2 id="gm-detail-title"></h2><p data-detail-desc></p><p><strong>Состав:</strong> <span data-detail-struct></span>.</p><p class="gs-minor">Иллюстрация создана для примера. Наличие и исполнение уточняются в салоне.</p><div class="gs-detail-actions"><a href="#planner" class="gs-linebutton" data-detail-layout>Открыть эту планировку</a><a href="#lead" class="gs-cta" data-detail-choose>Указать пожелания ${arrow()}</a></div></div></div></dialog>
 </section>
 <section class="gs-studio-wrap" id="planner" aria-labelledby="gm-studio-head"><div class="gs-wrap"><div class="gs-sectionhead"><div><p class="gs-kicker"><span class="gs-rule"></span>Планировочная мастерская</p><h2 class="gs-display" id="gm-studio-head">Соберите <em>свою кухню.</em></h2></div><p>Начните с готовой планировки. Задайте размеры комнаты, расставьте модули и проверьте, как всё будет смотреться в объёме.</p></div><div data-gm-planner></div><div data-gm-scene></div></div></section>
 <section id="lead" aria-labelledby="gm-estimate-title"><div data-gm-lead></div></section>
 <section class="gs-process-section"><div class="gs-wrap gs-process"><div><p class="gs-kicker"><span class="gs-rule"></span>Что дальше</p><h2 class="gs-display">От идеи <br><em>к мебели.</em></h2></div><dl><div><dt>Пожелания и размеры</dt><dd>Подготовьте примерный план, бюджет и фотографии понравившихся решений. Даже если замеров пока нет, можно начать с идеи.</dd></div><div><dt>Проект и отделка</dt><dd>В салоне обсудите компоновку, фасады, столешницу, фурнитуру и размещение техники.</dd></div><div><dt>Расчёт и согласование</dt><dd>Уточните точную стоимость, сроки, доставку и монтаж у консультанта до оформления заказа.</dd></div></dl></div></section>
 <section class="gs-wrap gs-contacts" id="contacts" aria-labelledby="gm-address"><div class="gs-sectionhead"><div><p class="gs-kicker"><span class="gs-rule"></span>Мебельный салон</p><h2 class="gs-display" id="gm-address">Увидимся <em>в Иркутске.</em></h2></div><a class="gs-linebutton" ${external} href="${place}">Открыть в 2ГИС ${arrow(true)}</a></div>
 <div class="gs-contactrow"><div><b>Как найти</b><p>ул. Сурнова, 29/1<br>ТЦ «Адмирал», 2-й и 3-й этажи</p></div><div><b>Время работы</b><p>Ежедневно<br>10:00–19:00</p></div><div><b>Контакты салона</b><p><a href="tel:+79021722111">+7 902 172-21-11</a><br><a href="tel:+79025679139">+7 902 567-91-39</a></p></div><div><b>О салоне</b><p><a ${external} href="${place}/tab/reviews">Отзывы в 2ГИС ↗</a><br><a ${external} href="https://t.me/+79025679139">Telegram ↗</a></p></div></div>
 </section></main>
 <footer class="gs-footer"><div class="gs-wrap"><a class="gs-logo" href="#gm-top">${wordmark}</a><p>Демонстрационная концепция, не официальный сайт.<br>Работа формы локальная. Реальные заявки не отправляются.</p><a class="gs-top" href="#gm-top">Наверх ↑</a></div></footer>`
 let chosen=0,category=0,kitchenIndex=0
 const catData=()=>category===0?kitchenVariants[kitchenIndex]:categories[category]
 const menu=s<HTMLButtonElement>('.gs-burger'),nav=s('.gs-nav')
 function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Открыть меню');nav.classList.remove('gs-open')}
 menu.addEventListener('click',()=>{if(menu.getAttribute('aria-expanded')==='true')closeMenu();else{menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Закрыть меню');nav.classList.add('gs-open')}})
 nav.addEventListener('click',closeMenu);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('gs-open')){closeMenu();menu.focus()}})
 let imageEpoch=0
 root.querySelectorAll<HTMLButtonElement>('[data-finish]').forEach((el,i)=>el.addEventListener('click',()=>{
  if(chosen===i)return
  chosen=i;const epoch=++imageEpoch,f=finishes[i],room=s('.gs-room'),img=s<HTMLImageElement>('.gs-room picture img')
  root.querySelectorAll('[data-finish]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  const last=room.querySelector<HTMLImageElement>('.gs-fade-shot')
  const old=last?.currentSrc||img.currentSrc
  last?.remove()
  let hold:HTMLImageElement|undefined
  if(old&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   hold=new Image();hold.src=old;hold.alt='';hold.setAttribute('aria-hidden','true');hold.className='gs-fade-shot';room.insertBefore(hold,room.querySelector('figcaption'))
  }
  s<HTMLSourceElement>('.gs-room source').srcset=finishArt(f)+'-small.webp'
  img.src=finishArt(f)+'.webp';img.alt='Интерьерный концепт: '+f.detail.toLowerCase()+', тёплый орех и светлый камень'
  s('.gs-finish-txt strong').textContent=f.caption
  if(hold){const overlay=hold;img.decode().then(()=>{
   if(epoch!==imageEpoch)return
   if(typeof overlay.animate!=='function'){overlay.remove();return}
   const anim=overlay.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'});anim.onfinish=()=>overlay.remove()
  }).catch(()=>overlay.remove())}
 }))
 s('[data-apply-finish]').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('gm:choose-finish',{detail:{front:finishes[chosen].key}})))
 function renderCategory(i:number){category=i;const c=catData();s('.gs-layout-field').hidden=i!==0;const img=s<HTMLImageElement>('[data-cat-img]');img.src=base+c.img;img.alt=c.alt;s('[data-cat-note]').textContent=c.note;s('[data-cat-title]').textContent=c.title;s('[data-cat-sub]').textContent=c.sub;root.querySelectorAll('[data-cat]').forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)))}
 root.querySelectorAll('[data-cat]').forEach((el,i)=>el.addEventListener('click',()=>renderCategory(i)));renderCategory(0)
 s<HTMLSelectElement>('[data-kitchen-variant]').addEventListener('change',e=>{kitchenIndex=Number((e.target as HTMLSelectElement).value);renderCategory(0)})
 const dlg=s<HTMLDialogElement>('.gs-dialog');const close=()=>dlg.close()
 s('[data-details]').addEventListener('click',()=>{const c=catData();s('[data-detail-layout]').hidden=category!==0;s('#gm-detail-title').textContent=c.title;s('[data-detail-desc]').textContent=c.detail;s('[data-detail-struct]').textContent=c.structure;const img=s<HTMLImageElement>('.gs-dialog-img');img.src=base+c.img;img.alt=c.alt;dlg.showModal()})
 s('.gs-close').addEventListener('click',close);dlg.addEventListener('click',e=>{if(e.target===dlg)close()})
 s('[data-detail-layout]').addEventListener('click',()=>{if(category!==0)return;document.dispatchEvent(new CustomEvent('gm:choose-layout',{detail:{layout:kitchenVariants[kitchenIndex].layout}}));close()})
 s('[data-detail-choose]').addEventListener('click',()=>{const c=catData();document.dispatchEvent(new CustomEvent('gm:catalog-choice',{detail:{title:c.title,category:c.nav}}));close()})
 return {planner:s('[data-gm-planner]'),scene:s('[data-gm-scene]'),lead:s('[data-gm-lead]')}
}
