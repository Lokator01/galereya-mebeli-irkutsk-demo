import './site.css'
import {albumArt} from './album-art'
import {mountCompanyGallery} from './company-gallery'

const place = 'https://2gis.ru/irkutsk/firm/70000001044959993'
const reviews = `${place}/tab/reviews`
const ext = 'target="_blank" rel="noopener noreferrer"'
const out = '<span class="gs-out" aria-hidden="true">↗</span>'
const mark = `<svg class="gs-monogram" viewBox="0 0 42 46" aria-hidden="true" fill="none"><path d="M4 42V6h26v6H10v30zm14 0V20h6l6 10 6-10h4v22h-5V29l-5 8-7-10v15z" fill="currentColor"/></svg><span class="gs-wordmark">Галерея <i>Мебели</i></span>`
const comments = [
 {subject:'Кухня на заказ',quote:'Сроки не сорвали, доставили всё в целости.'},
 {subject:'Выбор кровати',quote:'Помогла нам подобрать кровать и все необходимые варианты к ней.'},
 {subject:'Ожидание расчёта',quote:'Стоимость столешницы сообщили через неделю.'}
]
const categories = [
 {name:'Кухни',desc:'Для разговора с дизайнером пригодятся длины стен и список техники. Если пока знаете только примерную площадь, начните с планировки.', kitchen:true},
 {name:'Шкафы и гостиные',desc:'Измерьте свободную стену и отметьте розетки. Подумайте, что хочется спрятать за фасадами, а что оставить на открытых полках.', kitchen:false},
 {name:'Спальни',desc:'Запишите размер матраса и ширину проходов по бокам кровати. Так в салоне проще сравнить размеры каркаса и тумб.', kitchen:false},
 {name:'Детские',desc:'Перед визитом измерьте стену для письменного стола и отметьте, с какой стороны окно. Запишите, сколько места нужно под одежду и книги.', kitchen:false}
]
function sketch(){return `<svg viewBox="0 0 360 184" aria-label="Эскиз угловой кухни, вид сверху" role="img" fill="none" stroke="currentColor" stroke-linejoin="round"><g stroke-width="2"><path d="M21 164V20h134m74 0h110v144h-85m-56 0H21"/><path d="M155 20h74m-74-3h74" stroke-width="1"/><path d="M23 23h89v31H52v76H23zM114 23h57v31h-57zM173 23h57v31h-57zM232 23h59v31h-59zM293 23h43v31h-43z"/><rect x="129" y="27" width="27" height="20" rx="3"/><path d="M141 32v-8h8"/><rect x="26" y="77" width="22" height="32" rx="1"/><g stroke-width="1"><circle cx="32" cy="84" r="3"/><circle cx="42" cy="84" r="3"/><circle cx="32" cy="102" r="3"/><circle cx="42" cy="102" r="3"/></g><rect x="155" y="92" width="63" height="38" rx="8"/><path d="M164 90v-4h13v4m20 0v-4h13v4m-46 42v4h13v-4m20 0v4h13v-4"/></g><path stroke-width="1" stroke-dasharray="3 4" d="M198 161a54 54 0 0 1 54-54"/><path d="M253 108v56"/></svg>`}

export function mountSite(root:HTMLElement):{planner:HTMLElement;scene:HTMLElement;lead:HTMLElement}{
 const s=<T extends HTMLElement=HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
 root.innerHTML=`
 <a href="#gm-main" class="gs-skip">К содержанию</a>
 <header class="gs-header" id="gm-top" tabindex="-1"><div class="gs-headerrow gs-wrap">
  <a class="gs-logo" href="#gm-top" aria-label="Галерея Мебели, на главную">${mark}</a><span class="gs-city">Иркутск</span>
  <nav aria-label="Основная навигация" class="gs-nav" id="gm-navigation"><a href="#catalog">Ассортимент</a><a href="#reviews">Отзывы</a><a href="#contacts">Контакты</a><a href="#planner" class="gs-nav-planner">Планировщик кухни</a></nav>
  <button type="button" class="gs-burger" aria-expanded="false" aria-controls="gm-navigation" aria-label="Открыть меню"><span>Меню</span><i></i></button>
 </div></header>
 <main class="gs-main" id="gm-main" tabindex="-1">
 <section class="gs-hero" aria-labelledby="gm-offer"><div class="gs-intro"><div class="gs-intro-inner">
  <p class="gs-kicker gs-loc">Мебельный салон в Иркутске</p>
  <h1 id="gm-offer">Кухни <em>на заказ</em><br> по вашим<br class="gs-hero-break"> размерам.</h1>
  <p class="gs-deck">Разместите шкафы и технику в своей комнате. С готовой планировкой проще обсудить мебель и бюджет в салоне.</p>
  <div class="gs-actions"><a class="gs-cta" href="#planner">Спланировать кухню</a><a class="gs-herolink" href="#contacts">Как добраться в салон</a></div>
 </div></div><div class="gs-cover" aria-hidden="true"><div class="gs-cover-page"><div class="gs-cover-cap"><span>Галерея Мебели</span><span>Иркутск</span></div><div class="gs-cover-title">Мебель <i>для дома</i></div>${albumArt}<div class="gs-cover-foot"><span>ТЦ «Адмирал»</span><span>Сурнова, 29/1</span></div></div></div></section>
 <div class="gs-under"><div class="gs-wrap"><span>Иркутск <i>·</i> ТЦ «Адмирал»</span><a href="#contacts">Сурнова, 29/1</a><small>Демо для салона, не официальный сайт</small></div></div>
 <section id="catalog" class="gs-collection gs-wrap" aria-labelledby="gm-collection"><div class="gs-collection-copy"><p class="gs-kicker">Мебельный салон</p><h2 class="gs-display" id="gm-collection">Подберём <em>для вашей комнаты.</em></h2><p>Кухню удобно начать с плана, шкаф с размеров ниши, а кровать с выбора матраса. Выберите, какую комнату обставляете.</p><p class="gs-small-note" data-gs-gallery-note>Фотографии салона в эту версию пока не добавлены.</p>
 </div><div class="gs-directory"><p class="gs-kicker">Что вы подбираете?</p>${categories.map((c,i)=>`<details class="gs-category" name="gs-furniture-room" ${!i?'open':''}><summary>${c.name}<span aria-hidden="true"></span></summary><div><p>${c.desc}</p><a class="gs-inline" href="${c.kitchen?'#planner':'#contacts'}">${c.kitchen?'Открыть планировщик':'Где находится салон'}</a></div></details>`).join('')}</div></section>
 <section class="gs-planner-invite" aria-labelledby="gm-try"><div class="gs-wrap gs-invite-inner"><div class="gs-plan-drawing">${sketch()}</div><div><p class="gs-kicker">Планировщик кухни</p><h2 class="gs-display" id="gm-try">А у вас <em>поместится?</em></h2><p>Задайте длину стен, передвиньте шкафы и технику. Переключитесь в 3D, чтобы посмотреть на кухню изнутри.</p><div class="gs-actions"><a href="#planner" class="gs-cta">Открыть планировщик</a><a href="#lead" class="gs-inline">Перейти к расчёту</a></div><div class="gs-presets"><small>Начать с готовой планировки:</small><div>${[['straight','Прямая'],['corner','Угловая'],['u','П-образная'],['island','С островом']].map(([key,title])=>`<a href="#planner" data-layout="${key}">${title}</a>`).join('')}</div></div></div></div></section>
 <section id="reviews" class="gs-reviews gs-wrap" aria-labelledby="gm-reviews-title"><div class="gs-review-head"><p class="gs-kicker">Покупатели о салоне</p><h2 class="gs-display" id="gm-reviews-title">Что говорят <em>после заказа.</em></h2><a href="${reviews}" ${ext} class="gs-inline">Все отзывы в 2ГИС ${out}</a></div><div class="gs-review-panel"><div data-review aria-live="polite" aria-atomic="true"></div><div class="gs-review-bar"><span data-review-count></span><div><button type="button" class="gs-review-prev" aria-label="Предыдущий отзыв">←</button><button type="button" class="gs-review-next" aria-label="Следующий отзыв">→</button></div></div></div></section>
 <section id="contacts" class="gs-contact" aria-labelledby="gm-address"><div class="gs-wrap gs-contact-inner"><div><p class="gs-kicker">Мебельный салон</p><h2 class="gs-display" id="gm-address">Приезжайте <em>в «Адмирал».</em></h2><p>Иркутск, ул. Сурнова, 29/1<br>2-й и 3-й этажи</p><a class="gs-inline" href="${place}" ${ext}>Показать на карте ${out}</a></div><div class="gs-visit"><span>Связаться с салоном</span><a class="gs-phone" href="tel:+79021722111">+7 902 172-21-11</a><a class="gs-inline" href="https://t.me/+79025679139" ${ext}>Написать в Telegram ${out}</a><small>Актуальные часы работы указаны <a href="${place}" ${ext}>в карточке салона</a>.</small></div></div></section>
 <section class="gs-studio-wrap" id="planner" aria-labelledby="gm-studio-head"><div class="gs-wrap"><h2 id="gm-studio-head" class="gs-display">Планировщик кухни</h2><div data-gm-planner></div><div data-gm-scene></div></div></section>
 <section id="lead" aria-labelledby="gm-estimate-title"><div data-gm-lead></div></section>
 </main><footer class="gs-footer"><div class="gs-wrap"><a class="gs-logo" href="#gm-top">${mark}</a><p>Демонстрационная версия. Расчёт ориентировочный, заявки в салон не отправляются.</p><a href="#gm-top" class="gs-top">Наверх ↑</a></div></footer><a class="gs-float-top" href="#gm-top" hidden aria-label="Вернуться наверх"><b aria-hidden="true">↑</b><span>Наверх</span></a>`
 mountCompanyGallery(root)
 const burger=s<HTMLButtonElement>('.gs-burger'),nav=s('.gs-nav');function fold(){nav.classList.remove('gs-open');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Открыть меню')}
 burger.addEventListener('click',()=>{if(nav.classList.contains('gs-open'))fold();else{nav.classList.add('gs-open');burger.setAttribute('aria-expanded','true');burger.setAttribute('aria-label','Закрыть меню')}});nav.addEventListener('click',fold)
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('gs-open')){fold();burger.focus()}})
 document.addEventListener('pointerdown',e=>{if(e.target instanceof Element&&!e.target.closest('.gs-header'))fold()})
 let active=0;const paintReview=()=>{const {quote,subject}=comments[active];s('[data-review]').innerHTML=`<p class="gs-kicker">${subject}</p><blockquote>«${quote}»</blockquote><p class="gs-review-by">Фрагмент отзыва · <a href="${reviews}#:~:text=${encodeURIComponent(quote)}" ${ext}>Отзыв в 2ГИС ${out}</a></p>`;s('[data-review-count]').textContent=`${active+1} из ${comments.length}`};paintReview()
 s('.gs-review-next').addEventListener('click',()=>{active=(active+1)%comments.length;paintReview()});s('.gs-review-prev').addEventListener('click',()=>{active=(active+comments.length-1)%comments.length;paintReview()})
 for(const a of root.querySelectorAll<HTMLAnchorElement>('[data-layout]'))a.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('gm:choose-layout',{detail:{layout:a.dataset.layout}})))
 const back=s('.gs-float-top');let raf=0;function sync(){raf=0;back.hidden=window.scrollY<Math.min(460,innerHeight*.65)||s('.gs-header').getClientRects().length===0||location.hash==='#planner'||location.hash==='#lead'}function tick(){if(!raf)raf=requestAnimationFrame(sync)}
 window.addEventListener('scroll',tick,{passive:true});window.addEventListener('resize',tick);window.addEventListener('hashchange',tick);tick()
 for(const a of root.querySelectorAll<HTMLAnchorElement>('[href="#gm-top"]'))a.addEventListener('click',()=>{s('#gm-top').focus({preventScroll:true});window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})})
 return {planner:s('[data-gm-planner]'),scene:s('[data-gm-scene]'),lead:s('[data-gm-lead]')}
}
