import './site.css'
import './showroom.css'
import {mountCompanyGallery} from './company-gallery'

const place = 'https://2gis.ru/irkutsk/firm/70000001044959993', reviews = place+'/tab/reviews'
const ext = 'target="_blank" rel="noopener noreferrer"'
const mark = '<svg class="gs-monogram" viewBox="0 0 38 40" fill="none" aria-hidden="true"><path d="M3 37V3h26v5H9v29zm12 0V15h5l6 10 6-10h4v22h-5V24l-5 8-6-9v14z" fill="currentColor"/></svg><span class="gs-wordmark">Галерея <i>Мебели</i></span>'
const comments = [
 {subject:'Кухня на заказ',quote:'Сроки не сорвали, доставили всё в целости.'},
 {subject:'Выбор кровати',quote:'Помогла нам подобрать кровать и все необходимые варианты к ней.'},
 {subject:'Расчёт кухни',quote:'Стоимость столешницы сообщили через неделю.'}
]
const layouts=[['straight','Прямая'],['corner','Угловая'],['u','П-образная'],['island','С островом']]

export function mountSite(root:HTMLElement):{planner:HTMLElement;scene:HTMLElement;lead:HTMLElement}{
 const s=<T extends HTMLElement=HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
 root.innerHTML=`
 <a href="#gm-main" class="gs-skip">К содержанию</a>
 <header id="gm-top" class="gs-header" tabindex="-1"><div class="gs-wrap gs-headerrow"><a href="#gm-top" class="gs-logo" aria-label="Галерея Мебели, на главную">${mark}</a><span class="gs-city">Иркутск</span><nav class="gs-nav" id="gm-navigation" aria-label="Основная навигация"><a href="#catalog">Мебель</a><a href="#reviews">Отзывы</a><a href="#contacts">Салон</a><a class="gs-nav-planner" href="#planner">Конструктор кухни</a></nav><button type="button" class="gs-burger" aria-controls="gm-navigation" aria-expanded="false" aria-label="Открыть меню"><span>Меню</span><i aria-hidden="true"></i></button></div></header>
 <main id="gm-main" class="gs-main" tabindex="-1">
 <section class="gs-hero" aria-labelledby="gm-offer">
   <div class="gs-hero-page"><div class="gs-hero-copy">
     <p class="gs-kicker">Мебельный салон в Иркутске</p>
     <h1 id="gm-offer">Кухня по&nbsp;вашим <em>размерам.</em></h1>
     <p class="gs-deck">Расставьте шкафы и технику, выберите отделку и узнайте примерную стоимость до визита в салон.</p>
     <div class="gs-actions"><a class="gs-cta" href="#planner" data-open-hero>Собрать кухню в 3D</a><a href="#works" class="gs-herolink">Посмотреть мебель</a></div>
   </div>
   <figure class="gs-owned-hero"><div data-cover-photo></div><figcaption>Кухня в экспозиции <span>ТЦ «Адмирал», Иркутск</span></figcaption></figure></div>
 </section>
 <section id="catalog" class="gs-native-gallery" aria-labelledby="gs-gallery-title"><div class="gs-wrap" id="works"></div></section>
 <section class="gs-studio-wrap" id="planner" aria-labelledby="gm-studio-head"><div class="gs-wrap"><div class="gs-studio-intro" id="gm-try"><div><p class="gs-kicker">Конструктор кухни</p><h2 class="gs-display" id="gm-studio-head">Начните <em>с планировки.</em></h2></div><p>Задайте размеры комнаты и расставьте мебель. В 3D можно открыть дверцы и проверить, удобно ли будет пользоваться кухней.</p></div><div class="gs-presets"><small>Готовые планировки:</small><div>${layouts.map(([k,t])=>`<a href="#planner" data-layout="${k}">${t}</a>`).join('')}</div></div><div data-gm-planner></div><div data-gm-scene></div></div></section>
 <section id="lead" aria-labelledby="gm-estimate-title"><div data-gm-lead></div></section>
 <section id="reviews" class="gs-reviews gs-wrap" aria-labelledby="gm-reviews-title"><div class="gs-review-head"><p class="gs-kicker">Отзывы покупателей</p><h2 class="gs-display" id="gm-reviews-title">О салоне<br><em>из первых рук.</em></h2><div class="gs-rating"><strong>5,0</strong><div><span class="gs-stars" aria-label="Средняя оценка 5 из 5">★★★★★</span><small>34 оценки в 2ГИС</small></div></div><a href="${reviews}" ${ext} class="gs-inline">Все 30 отзывов в 2ГИС</a></div><div class="gs-review-panel"><div data-review aria-live="polite" aria-atomic="true"></div><div class="gs-review-bar"><span data-review-count></span><div><button class="gs-review-prev" type="button" aria-label="Предыдущий отзыв">←</button><button class="gs-review-next" type="button" aria-label="Следующий отзыв">→</button></div></div></div></section>
 <section id="contacts" class="gs-contact" aria-labelledby="gm-address"><div class="gs-wrap gs-contact-inner"><div><p class="gs-kicker">Салон в Иркутске</p><h2 class="gs-display" id="gm-address">Увидимся <em>в «Адмирале».</em></h2><p>Иркутск, ул. Сурнова, 29/1<br>ТЦ «Адмирал», 2-й и 3-й этажи</p><a class="gs-cta" href="${place}" ${ext}>Открыть карту</a></div><div class="gs-visit"><span>Телефон салона</span><a class="gs-phone" href="tel:+79021722111">+7 902 172-21-11</a><a class="gs-inline" href="https://t.me/+79025679139" ${ext}>Написать в Telegram</a><small>Часы работы смотрите <a href="${place}" ${ext}>в карточке салона</a>.</small></div></div></section>
 </main><footer class="gs-footer"><div class="gs-wrap"><span class="gs-logo">${mark}</span><p>Демонстрационная версия, не официальный сайт салона. Цены примерные. Заявки в салон не отправляются.</p></div></footer><a class="gs-float-top" href="#gm-top" hidden aria-label="Вернуться наверх"><b aria-hidden="true">↑</b><span>Наверх</span></a>`
 mountCompanyGallery(root)
 const burger=s<HTMLButtonElement>('.gs-burger'),nav=s('.gs-nav')
 function fold(){nav.classList.remove('gs-open');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Открыть меню')}
 burger.addEventListener('click',()=>{if(nav.classList.contains('gs-open'))fold();else{nav.classList.add('gs-open');burger.setAttribute('aria-expanded','true');burger.setAttribute('aria-label','Закрыть меню')}});nav.addEventListener('click',fold)
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('gs-open')){fold();burger.focus()}})
 document.addEventListener('pointerdown',e=>{if(e.target instanceof Element&&!e.target.closest('.gs-header'))fold()})
 let active=0;const paintReview=()=>{const {quote,subject}=comments[active];s('[data-review]').innerHTML=`<p class="gs-kicker">${subject}</p><blockquote>«${quote}»</blockquote><p class="gs-review-by">Фрагмент отзыва · <a href="${reviews}#:~:text=${encodeURIComponent(quote)}" ${ext}>Читать в 2ГИС</a></p>`;s('[data-review-count]').textContent=`${active+1} из ${comments.length}`};paintReview()
 s('.gs-review-next').addEventListener('click',()=>{active=(active+1)%comments.length;paintReview()});s('.gs-review-prev').addEventListener('click',()=>{active=(active+comments.length-1)%comments.length;paintReview()})
 for(const a of root.querySelectorAll<HTMLAnchorElement>('[data-layout]'))a.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('gm:choose-layout',{detail:{layout:a.dataset.layout}})))
 const back=s('.gs-float-top'),studio=s('#planner'),lead=s('#lead');let raf=0
 function sync(){raf=0;const y=innerHeight*.7;back.hidden=window.scrollY<innerHeight*.65||[studio,lead].some(el=>{const b=el.getBoundingClientRect();return b.top<y&&b.bottom>y})}
 function tick(){if(!raf)raf=requestAnimationFrame(sync)}window.addEventListener('scroll',tick,{passive:true});window.addEventListener('resize',tick);tick()
 back.addEventListener('click',()=>s('#gm-top').focus({preventScroll:true}))
 return {planner:s('[data-gm-planner]'),scene:s('[data-gm-scene]'),lead:s('[data-gm-lead]')}
}
