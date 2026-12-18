import './site.css'
import {mountCompanyGallery} from './company-gallery'

const place = 'https://2gis.ru/irkutsk/firm/70000001044959993', reviews = place+'/tab/reviews'
const ext = 'target="_blank" rel="noopener noreferrer"'
const mark = '<svg class="gs-monogram" viewBox="0 0 38 40" fill="none" aria-hidden="true"><path d="M3 37V3h26v5H9v29zm12 0V15h5l6 10 6-10h4v22h-5V24l-5 8-6-9v14z" fill="currentColor"/></svg><span class="gs-wordmark">Галерея <i>Мебели</i></span>'
const comments = [
 {subject:'Кухня на заказ',quote:'Сроки не сорвали, доставили всё в целости.'},
 {subject:'Выбор кровати',quote:'Помогла нам подобрать кровать и все необходимые варианты к ней.'},
 {subject:'Расчёт кухни',quote:'Стоимость столешницы сообщили через неделю.'}
]
const categories = [
 ['Кухни','От прямого ряда вдоль стены до кухни с островом. В конструкторе можно проверить, где встанут холодильник, мойка и плита.'],
 ['Шкафы и гостиные','Для подбора шкафа измерьте ширину и высоту ниши. Решите, какие вещи останутся на открытых полках, а какие лучше спрятать за фасадами.'],
 ['Спальни','Начните с размера матраса. При выборе кровати оставьте место для прикроватных тумб и проходов по бокам.'],
 ['Детские','Отметьте положение окна и двери. Это поможет выбрать место для стола и понять, сколько пространства останется для хранения.']
]
const layouts=[['straight','Прямая'],['corner','Угловая'],['u','П-образная'],['island','С островом']]

// Scaled architectural model drawn from geometry. Never labelled as a client job.
function elevation(){
 type Pt=[number,number,number]
 const project=([x,y,z]:Pt)=>[x-.63*y,.125*x+.35*y-.9*z]
 const xy=(p:Pt)=>project(p).map(v=>+v.toFixed(2)).join(',')
 const surface=(pts:Pt[],fill:string)=>'<polygon points="'+pts.map(xy).join(' ')+'" fill="'+fill+'"/>'
 const line=(a:Pt,b:Pt,color:string,w=1)=>'<path d="M'+xy(a)+' L'+xy(b)+'" stroke="'+color+'" stroke-width="'+w+'" fill="none"/>'
 const box=(x:number,y:number,z:number,w:number,d:number,h:number,front:string,side:string,top:string)=>{
  return surface([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],front)
   +surface([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],side)
   +surface([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],top)
 }
 let art=''
 const cabinet=(x:number,z:number,w:number,h:number,d=57,y=0)=>{
  art+=box(x,y,z,w,d,h,'url(#gs-panel)','var(--front-side)','var(--front-lit)')
  art+='<g class="gs-oak-pore">'+surface([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],'url(#gs-wood)')+'</g>'
  art+=line([x,y+d,z+h-.8],[x+w,y+d,z+h-.8],'#f8e5bb50',.7)
 }
 // Stone base, continuous recessed toe-kick and carcasses.
 art+=box(2,1,0,527,52,7,'#3f3931','#342e27','#504739')
 for(let i=0;i<2;i++){const x=i*59;cabinet(x,7,58.3,202);art+=line([x+51,57.5,82],[x+51,57.5,119],'#463e2e',1.8)}
 // Oven inserted into the second tall housing, with rails and controls.
 art+=box(61,57.15,69,54,1.2,52,'#302f2b','#222620','#736858')
 art+=box(64,58.4,72,48,.2,34,'#222726','#282b25','#3d403b')
 art+=line([65,58.5,109],[111,58.5,109],'#b9ada0',1.8)
 art+=line([82,58.6,116],[91,58.6,116],'#ded1ad',1)
 for(const x of [68,105]){const [cx,cy]=project([x,58.5,116]);art+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="1.5" ry="1.4" fill="#b9b4a9"/>'}
 for(let i=0;i<3;i++)art+=line([68,58.65,77+i*6],[106,58.65,77+i*6],'#64635a50',.65)
 for(const x of [118,182,246,310,374,438]){const w=x===438?91:63.4;cabinet(x,7,w,72);for(const z of [41,63])art+=line([x+.7,57.15,z],[x+w-.7,57.15,z],'#3b3329ba',.95)}
 // Slab backsplash, a shelf with vessels and upper wall cabinets.
 art+=box(118,0,79,411,3,69,'url(#gs-stone)','#baafa0','#e0d8c4')
 art+=surface([[118,3.1,80],[529,3.1,80],[529,3.1,147],[118,3.1,147]],'url(#gs-travertine)')
 art+=box(118,0,147,148,20,3.4,'#82684e','#6b503b','#aa8c63')
 function jar(x:number,y:number,z:number,w:number,h:number,tone:string){
 const [cx,cy]=project([x,y,z]);return '<g transform="translate('+cx+' '+cy+')"><path d="M-'+w*.24+' -'+h+'h'+w*.48+'q-1 '+h*.2+' '+w*.12+' '+h*.27+'q'+w*.31+' '+h*.13+' '+w*.14+' '+h*.59+'q-'+w*.13+' '+h*.23+' -'+w*.82+' '+h*.09+'q-'+w*.23+' -'+h*.42+' -'+w*.04+' -'+h*.62+'q'+w*.24+' -'+h*.15+' '+w*.12+' -'+h*.33+'Z" fill="'+tone+'"/></g>'
 }
 art+=jar(144,9,151,12,20,'#a48f70')+jar(159,8,151,15,31,'#ccbaa1')
 for(let i=0;i<4;i++){const [cx,cy]=project([220,11,152+i*1.6]);art+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="12" ry="3.1" fill="#e1d9c7" stroke="#b2a68c" stroke-width=".55"/>'}
 for(const x of [284,346,408,470])cabinet(x,154,x===470?59:61.4,55,33)
 // Mineral worktop, inset rectangular sink, slender mixer and induction hob.
 art+=box(117,0,79,414,60,4,'#c3b498','#9f9181','url(#gs-stone)')
 art+=surface([[167,9,83.3],[210,9,83.3],[210,46,83.3],[167,46,83.3]],'#837f73')
 art+=surface([[170,13,83.4],[207,13,83.4],[207,43,83.4],[170,43,83.4]],'#484d46')
 const faucet=[xy([186,7,83.4]),xy([186,7,124]),xy([186,26,124]),xy([186,26,106])]
 art+='<path d="M'+faucet[0]+' Q'+faucet[1]+' '+faucet[2]+' L'+faucet[3]+'" fill="none" stroke="#6b6556" stroke-linecap="round" stroke-width="3"/>'
 art+=surface([[355,9,83.5],[421,9,83.5],[421,49,83.5],[355,49,83.5]],'#303631')
 for(const x of [371,402])for(const y of [21,37]){const pts=Array.from({length:18},(_,i)=>xy([x+8*Math.cos(i*Math.PI/9),y+6*Math.sin(i*Math.PI/9),83.6]));art+='<polygon points="'+pts.join(' ')+'" fill="none" stroke="#7a80765e" stroke-width=".7"/>'}
 // Freestanding island with a fluted face and a thick stone overhang.
 art+=box(235,145,0,189,59,7,'#39372c','#494133','#6c6550')
 art+=box(232,142,7,195,64,66,'url(#gs-panel)','var(--front-side)','var(--front-lit)')
 for(let x=234;x<425;x+=3.6)art+=line([x,206.15,7.5],[x,206.15,72.4],'#382e2454',.85)
 art+=box(226,137,73,206,75,5,'#c5b89f','#a59278','url(#gs-stone)')
 art+=surface([[226,137,78.1],[432,137,78.1],[432,212,78.1],[226,212,78.1]],'url(#gs-travertine)')
 art+=jar(258,153,78,15,12,'#695d46')+jar(280,152,78,10,19,'#ccbda7')
 const grain=Array.from({length:16},(_,i)=>{const x=i*2.2,dx=.3+Math.sin(i*12)*1.6;return '<path d="M'+x+' -1q'+dx+' 8 0 17t0 17t0 17t0 17" fill="none" stroke="'+(i%4===0?'#503c2752':'#fff0cb5c')+'" stroke-width="'+(i%3===0?.55:.27)+'"/>'}).join('')
 const detail='<linearGradient id="gs-panel" x1="0" x2="1" y1=".05" y2=".95"><stop stop-color="var(--front-lit)"/><stop offset=".53" stop-color="var(--front)"/><stop offset="1" stop-color="var(--front)"/></linearGradient><pattern id="gs-wood" patternUnits="userSpaceOnUse" width="35.2" height="68" patternTransform="skewY(7)">'+grain+'</pattern><pattern id="gs-travertine" patternUnits="userSpaceOnUse" width="67" height="16" patternTransform="rotate(6.7)"><g fill="none" stroke="#74644a" stroke-width=".45" opacity=".33"><path d="M1 8q6-1 12 0m11-.5q7 .5 10 0m12 3h9M3 3h5m8 1h9M34 11q9 1 14 .5m-28 3h8"/></g></pattern>'
 return '<svg class="gs-elevation" viewBox="-83 -202 649 339" role="img" aria-labelledby="gs-elev-title"><title id="gs-elev-title">Эскиз прямой кухни с островом, мойкой и встроенной техникой</title><defs>'+detail+'<linearGradient id="gs-stone" x2=".82" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#ece0cb"/><stop offset=".55" stop-color="#cabc9e"/><stop offset="1" stop-color="#f2e8d4"/></linearGradient></defs>'+art+'</svg>'
}
const previewFinishes=[['oak','Дуб'],['milk','Молочный'],['olive','Олива']]
export function mountSite(root:HTMLElement):{planner:HTMLElement;scene:HTMLElement;lead:HTMLElement}{
 const s=<T extends HTMLElement=HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
 root.innerHTML=`
 <a href="#gm-main" class="gs-skip">К содержанию</a>
 <header id="gm-top" class="gs-header" tabindex="-1"><div class="gs-wrap gs-headerrow"><a href="#gm-top" class="gs-logo" aria-label="Галерея Мебели, на главную">${mark}</a><span class="gs-city">Иркутск</span><nav class="gs-nav" id="gm-navigation" aria-label="Основная навигация"><a href="#catalog">Мебель</a><a href="#reviews">Отзывы</a><a href="#contacts">Салон</a><a class="gs-nav-planner" href="#planner">Конструктор кухни</a></nav><button type="button" class="gs-burger" aria-controls="gm-navigation" aria-expanded="false" aria-label="Открыть меню"><span>Меню</span><i aria-hidden="true"></i></button></div></header>
 <main id="gm-main" class="gs-main" tabindex="-1">
 <section class="gs-hero" aria-labelledby="gm-offer"><div class="gs-hero-top gs-wrap"><div class="gs-intro"><p class="gs-kicker">Галерея Мебели · Иркутск</p><h1 id="gm-offer">Ваша кухня<br><em>до заказа.</em></h1></div><div class="gs-offer-copy"><p class="gs-deck">Посмотрите, как будет выглядеть кухня по вашим размерам и сколько она может стоить.</p><div class="gs-actions"><a class="gs-cta" href="#planner" data-open-hero>Собрать свою кухню</a><a href="#catalog" class="gs-herolink" data-gs-gallery-link>Смотреть мебель</a></div></div></div>
 <div class="gs-modelstage gs-wrap" data-facade="oak"><figure class="gs-cover">${elevation()}<figcaption>Эскиз кухни с островом</figcaption></figure><div class="gs-finishes" role="group" aria-label="Цвет фасадов на эскизе"><span>Примерьте фасады</span><div>${previewFinishes.map(([k,n],i)=>`<button type="button" data-hero-finish="${k}" aria-pressed="${i===0}"><i aria-hidden="true"></i>${n}</button>`).join('')}</div></div></div></section>
 <section id="catalog" class="gs-collection gs-wrap" aria-labelledby="gm-collection"><div class="gs-collection-copy"><p class="gs-kicker">Ассортимент</p><h2 class="gs-display" id="gm-collection">Что подбираете<br><em>для дома?</em></h2><p>В салоне в ТЦ «Адмирал» можно посмотреть мебель вживую и обсудить размеры с дизайнером.</p><a data-gs-gallery-note class="gs-inline" href="https://2gis.ru/irkutsk/gallery/firm/70000001044959993" ${ext}>Фотографии салона в 2ГИС</a></div>
 <div class="gs-directory">${categories.map(([name,desc],i)=>`<details class="gs-category" name="gs-furniture-room" ${i===0?'open':''}><summary>${name}<span aria-hidden="true"></span></summary><div><p>${desc}</p><a class="gs-inline" href="${i?'#contacts':'#planner'}">${i?'Как добраться':'Открыть конструктор'}</a></div></details>`).join('')}</div></section>
 <section class="gs-studio-wrap" id="planner" aria-labelledby="gm-studio-head"><div class="gs-wrap"><div class="gs-studio-intro" id="gm-try"><div><p class="gs-kicker">Конструктор кухни</p><h2 class="gs-display" id="gm-studio-head">Начните <em>с планировки.</em></h2></div><p>Задайте размеры комнаты и расставьте мебель. В 3D можно открыть дверцы и проверить, удобно ли будет пользоваться кухней.</p></div><div class="gs-presets"><small>Готовые планировки:</small><div>${layouts.map(([k,t])=>`<a href="#planner" data-layout="${k}">${t}</a>`).join('')}</div></div><div data-gm-planner></div><div data-gm-scene></div></div></section>
 <section id="lead" aria-labelledby="gm-estimate-title"><div data-gm-lead></div></section>
 <section id="reviews" class="gs-reviews gs-wrap" aria-labelledby="gm-reviews-title"><div class="gs-review-head"><p class="gs-kicker">Отзывы покупателей</p><h2 class="gs-display" id="gm-reviews-title">О салоне<br><em>из первых рук.</em></h2><div class="gs-rating"><strong>5,0</strong><div><span class="gs-stars" aria-label="Средняя оценка 5 из 5">★★★★★</span><small>34 оценки в 2ГИС</small></div></div><a href="${reviews}" ${ext} class="gs-inline">Все 30 отзывов в 2ГИС</a></div><div class="gs-review-panel"><div data-review aria-live="polite" aria-atomic="true"></div><div class="gs-review-bar"><span data-review-count></span><div><button class="gs-review-prev" type="button" aria-label="Предыдущий отзыв">←</button><button class="gs-review-next" type="button" aria-label="Следующий отзыв">→</button></div></div></div></section>
 <section id="contacts" class="gs-contact" aria-labelledby="gm-address"><div class="gs-wrap gs-contact-inner"><div><p class="gs-kicker">Салон в Иркутске</p><h2 class="gs-display" id="gm-address">Увидимся <em>в «Адмирале».</em></h2><p>Иркутск, ул. Сурнова, 29/1<br>ТЦ «Адмирал», 2-й и 3-й этажи</p><a class="gs-cta" href="${place}" ${ext}>Открыть карту</a></div><div class="gs-visit"><span>Телефон салона</span><a class="gs-phone" href="tel:+79021722111">+7 902 172-21-11</a><a class="gs-inline" href="https://t.me/+79025679139" ${ext}>Написать в Telegram</a><small>Часы работы смотрите <a href="${place}" ${ext}>в карточке салона</a>.</small></div></div></section>
 </main><footer class="gs-footer"><div class="gs-wrap"><span class="gs-logo">${mark}</span><p>Демонстрационная версия, не официальный сайт салона. Цены примерные. Заявки в салон не отправляются.</p></div></footer><a class="gs-float-top" href="#gm-top" hidden aria-label="Вернуться наверх"><b aria-hidden="true">↑</b><span>Наверх</span></a>`
 mountCompanyGallery(root)
 const heroGallery=s<HTMLAnchorElement>('.gs-herolink')
 if(root.querySelector('#works')){heroGallery.href='#works';heroGallery.textContent='Смотреть экспозицию'}
 let chosen=''
 for(const b of root.querySelectorAll<HTMLButtonElement>('[data-hero-finish]'))b.addEventListener('click',()=>{
  chosen=b.dataset.heroFinish!;s('.gs-modelstage').dataset.facade=chosen
  for(const el of root.querySelectorAll<HTMLButtonElement>('[data-hero-finish]'))el.setAttribute('aria-pressed',String(el===b))
 })
 s('[data-open-hero]').addEventListener('click',()=>{if(chosen)document.dispatchEvent(new CustomEvent('gm:choose-finish',{detail:{front:chosen}}))})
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
