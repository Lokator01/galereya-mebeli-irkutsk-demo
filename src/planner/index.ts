import {fridgeLanding} from './junctions.ts'
import type {Store,Project,Item,Opening} from '../core'
import {ROOM_MAX_SIDE,roomArea,roomSizeForArea,changeCornerSink} from '../core'
import {attr,drawing,itemTransform,openingTransform,aperture,wallGrips,roomShell,furniture} from './drawing'
import {cm,round,clamp,names,layouts,walls,sizes,horizontal,wallLength,physicalFit,place,fitOpening,issues,suggest} from './geometry'
import './style.css'

type Section='room'|'items'|'openings'
type XY={x:number,z:number}
type Mode='item'|'opening'|'wall'|'pan'
type Drag={pointer:number,mode:Mode,id:string,start:XY,client:XY,original:Project,preview?:Project,lastPaint?:Project,changed:boolean,pan:XY,scale:number}
const high=(i:Item)=>['upper','hood','lamp','microwave'].includes(i.kind)
const hinged=(i:Item)=>['base','sink','fridge','microwave'].includes(i.kind)||i.kind==='island'&&i.w<=1.1||(['upper','tall'].includes(i.kind)&&i.w<=.72)
const numberRu=(v:number,precision=2)=>v.toLocaleString('ru-RU',{useGrouping:false,maximumFractionDigits:precision})
const id=(s:string)=>s+'-'+Math.random().toString(36).slice(2,10)
const fields=(list:[string,string,number,number,number][])=>'<div class="gp-form">'+list.map(([key,label,val,min,max])=>`<label class="gp-lbl">${label}, см<input data-pfield="${key}" aria-label="${label}, см" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${cm(val)}" required></label>`).join('')+'</div>'
const btn=(a:string,label:string,aria?:string,cls='')=>`<button type="button" class="${cls}" data-pa="${a}"${aria?` aria-label="${aria}" title="${aria}"`:''}>${label}</button>`
const options=(choices:[string,string][],val:string)=>choices.map(([v,t])=>`<option value="${attr(v)}"${val===v?' selected':''}>${attr(t)}</option>`).join('')
const sanitizeRoom=(p:Project)=>{
 for(const it of p.items){
  const turn=it.rotation%180!==0
  it.w=round(clamp(it.w,.22,Math.min(3.2,(turn?p.room.depth:p.room.width)-.02)))
  it.d=round(clamp(it.d,.2,Math.min(2.2,(turn?p.room.width:p.room.depth)-.02)))
  it.h=round(clamp(it.h,.18,p.room.height-.08));place(it,p,false)
 }
 p.room.openings.forEach(o=>fitOpening(o,p))
}

export function mountPlanner(root:HTMLElement,store:Store):void {
 let p=store.get(),tab:Section='room',selected='',snap=true,upper=false,zoom=1,pan={x:0,z:0},drag:Drag|undefined
 let showExact=false,syncRoom=false,frame=0,pending:{g:Drag,dx:number,dz:number}|undefined
 const uid=id('gp'), pick={kind:'base' as Item['kind']|'integrated-fridge'|'corner-upper'},pts=new Map<number,XY>()
 let pinch:{a:number,b:number,len:number,zoom:number,center:XY,pan:XY,scale:number}|undefined, pinchLock=false
 root.innerHTML=`<section class="gm-plan" aria-label="Редактор плана кухни">
 <div class="gp-top"><label class="gp-toplabel"><span>Планировка</span><select data-pselect="preset" aria-label="Планировка">${options(Object.entries(layouts),p.layout)}</select></label><div class="gp-top-actions">${btn('undo','Отменить','Отменить последнее изменение')}${btn('redo','Вернуть','Повторить изменение')}</div></div>
 <div class="gp-main"><div class="gp-canvaswrap"><svg class="gp-board" xmlns="http://www.w3.org/2000/svg" tabindex="0" role="group" aria-label="План кухни сверху. Передвигайте объекты; стрелки перемещают выбранный предмет. Размеры и позиции также доступны в полях."></svg><div class="gp-quick" data-pquick hidden></div><div class="gp-scale"><span data-pinfo></span><div class="gp-toolset">${btn('minus','−','Отдалить план')}${btn('plus','+','Приблизить план')}${btn('fit','По размеру','Показать план целиком')}</div></div></div>
 <div class="gp-inspect"><div class="gp-tabs">${(['room','items','openings'] as const).map((t,j)=>btn(t,['Комната','Мебель','Проёмы'][j])).join('')}</div><div data-ppanel></div></div></div>
 <div data-pwarn></div><div class="gp-msg" role="status" aria-live="polite"></div><div class="gp-bottom"><label class="gp-check"><input type="checkbox" data-psnap checked>Привязка к сетке и мебели</label><span>Сетка 25 см · шаг 5 см</span></div></section>`
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!
 const svg=q<SVGSVGElement>('.gp-board'),panel=q('[data-ppanel]'),msg=q('.gp-msg'),shape=q<HTMLSelectElement>('[data-pselect=preset]')
 function tell(s:string){msg.textContent=s}
 function setView(base=p){
  // Keep the entire outward door visible at «По размеру», even on a narrow phone.
  const room=base.room,margin=.64*Math.max(1,Math.max(room.width,room.depth)/6)
  const pad={north:margin,east:margin,south:margin,west:margin}
  for(const o of room.openings)if(o.kind==='door'&&o.swing==='out')pad[o.wall]=Math.max(pad[o.wall],o.width+.15)
  const w=(room.width+pad.west+pad.east)/zoom,d=(room.depth+pad.north+pad.south)/zoom
  svg.setAttribute('viewBox',`${(room.width+pad.east-pad.west-w)/2+pan.x} ${(room.depth+pad.south-pad.north-d)/2+pan.z} ${w} ${d}`)
 }
 function info(proj=p){
  q('[data-pinfo]').textContent=numberRu(roomArea(proj.room),1)+' м² · '+Math.round(zoom*100)+'%'
 }
 function viewOnly(){setView();info()}
 function paint(proj=p,base=proj){
  setView(base);svg.innerHTML=drawing(proj,{uid,upper,room:tab==='room',selected});info(proj)
 }
 const item=()=>p.items.find(i=>i.id===selected),opening=()=>p.room.openings.find(o=>o.id===selected)
 const roomSummary=(proj=p)=>`${numberRu(proj.room.width,3)} × ${numberRu(proj.room.depth,3)} м · потолок ${numberRu(proj.room.height)} м`
 const roomPanel=()=>`<h3>Ваша комната</h3>
  ${fridgeLanding(p)!==undefined?`<p class="gp-sub" data-fridge-landing><b>Х</b> · Холодильник у края ряда. От внутреннего угла столешницы до края холодильника: ${cm(fridgeLanding(p)!)} см.</p>`:''}
  <label class="gp-pick" for="${uid}-area">Площадь кухни, м²</label>
  <div class="gp-add gp-area"><input id="${uid}-area" data-pfield="area" type="text" inputmode="decimal" enterkeyhint="done" aria-describedby="${uid}-area-hint" value="${numberRu(roomArea(p.room))}">${btn('area-apply','Применить',undefined,'gp-primary')}</div>
  <p id="${uid}-area-hint" class="gp-sub">От 4 до ${ROOM_MAX_SIDE**2} м². Стороны подберутся по пропорциям комнаты.</p>
  <details data-pexact class="gp-exact"${showExact?' open':''}><summary>Точные размеры <small data-psize>${roomSummary()}</small></summary>
  ${fields([['width','Ширина',p.room.width,200,ROOM_MAX_SIDE*100],['depth','Глубина',p.room.depth,200,ROOM_MAX_SIDE*100],['height','Высота потолка',p.room.height,220,460]])}
  <p class="gp-sub">Сторона от 200 до ${ROOM_MAX_SIDE*100} см. Размер меняется по Enter или при выходе из поля. Стену также можно потянуть на плане.</p></details>
  ${p.layout!=='custom'?`<div class="gp-room-actions">${btn('reapply','Заново расставить по планировке')}</div>
  <p class="gp-sub">Заменит мебель в эскизе готовой расстановкой. Размеры, проёмы и отделка сохранятся. Действие можно отменить.</p>`:''}
  <div class="gp-room-actions">${btn('empty','Очистить комнату')}${btn('reset','Исходный проект')}</div>
  ${(p.layout==='corner'||p.layout==='u')&&p.items.filter(i=>i.kind==='cornerBase').length>p.items.filter(i=>i.kind==='upper'&&i.blind).length?'<p class="gp-sub">Не у каждого угла есть место под навесной шкаф. Готовая расстановка не перекрывает окно и оставляет место у вытяжки и высокой техники.</p>':''}
  <p class="gp-sub">Очистка уберёт мебель, двери и окна, но оставит размеры и отделку. Исходный проект вернёт готовую кухню.</p>`
 const insertFor=(i:Item)=>i.kind==='base'&&i.w>=.44&&i.w<=.82&&i.d>=.52&&i.h>=.78?'dishwasher':i.kind==='upper'&&!i.blind&&i.w>=.48&&i.w<=.85&&i.d>=.3?'microwave':i.kind==='tall'&&i.w>=.54&&i.w<=.82&&i.h>=1.65?'fridge':undefined
 const selectField=(key:string,label:string,opts:[string,string][],val:string)=>`<label class="gp-pick">${label}<select data-pselect="${key}">${options(opts,val)}</select></label>`
 function itemPanel(){
  const i=item(),list=p.items.filter(i=>high(i)===upper)
  const opts:listPair[] = list.map((it,j)=>[it.id,(it.kind==='upper'&&it.blind?'Угловой навесной шкаф':names[it.kind])+' · '+(j+1)])
  return `<h3>Мебель и техника</h3>
  <label class="gp-pick" for="${uid}-kind">Новый предмет</label><div class="gp-add"><select id="${uid}-kind" data-pselect="kind">${options(Object.entries(names).flatMap(([key,label]):[string,string][]=>key==='fridge'?[[key,'Холодильник · отдельно стоящий'],['integrated-fridge','Холодильник · встроенный']]:key==='upper'?[[key,label],['corner-upper','Угловой навесной шкаф']]:[[key,label]]),pick.kind)}</select>${btn('additem','Добавить',undefined,'gp-primary')}</div>
  <hr class="gp-divider"><div class="gp-form">${selectField('layer','Ряд мебели',[['low','Нижний ряд'],['high','Верхний ряд']],upper?'high':'low')}${selectField('item','Предмет на плане',[['','Выберите…'],...opts],selected)}</div>
  ${i?fields([['w','Ширина',i.w,i.kind==='upper'&&i.blind?43:22,320],['d','Глубина',i.d,i.kind==='upper'&&i.blind?43:20,220],['h','Высота',i.h,18,Math.floor((p.room.height-.08)*100)],['x','Центр слева',i.x,0,Math.round(p.room.width*100)],['z','Центр сверху',i.z,0,Math.round(p.room.depth*100)]])
   + (i.kind==='fridge'?selectField('installation','Исполнение холодильника',[['freestanding','Отдельно стоящий'],['integrated','Встроенный за фасадом']],i.installation??'freestanding'):'')
   +(insertFor(i)?'<div class="gp-inline">'+btn('insert-appliance',({dishwasher:'Встроить посудомойку',microwave:'Встроить микроволновку',fridge:'Встроить холодильник'} as const)[insertFor(i)!])+'</div>':'')
   +(i.cornerSink?selectField('sink-shape','Форма чаши',[['rect','Прямоугольная'],['round','Круглая']],i.sinkShape??'rect'):'')
   +(i.kind==='cornerBase'?'<div class="gp-inline">'+btn('corner-sink',i.cornerSink?'Снять угловую мойку':'Сделать угловую мойку')+'</div><p class="gp-sub">Мойка переедет в угол; корпус и соседние шкафы останутся на месте.</p>':'')
   +(hinged(i)?selectField('item-hinge','Петли, если смотреть на фасад',[['left','Слева'],['right','Справа']],i.hinge??'left'):'')
   +(i.kind==='cornerBase'||i.kind==='upper'&&i.blind?selectField('blind',i.kind==='upper'?'Смежная стена угла':'Неподвижная часть фасада',[['left','Слева'],['right','Справа']],i.blind??'right'):'')
   +`<p class="gp-sub">Угол: ${i.rotation}°. Чтобы передвинуть, потяните предмет за середину.</p>`
   :'<p class="gp-sub">Коснитесь предмета на плане или выберите его из списка. Навесные шкафы и вытяжку ищите в верхнем ряду.</p>'}`
 }
 type listPair=[string,string]
 function openingPanel(){
  const o=opening(),list:listPair[]=p.room.openings.map((it,j)=>[it.id,(it.kind==='door'?'Дверь':'Окно')+' · '+(j+1)])
  return `<h3>Окна и двери</h3><label class="gp-pick">Проём<select data-pselect="opening">${options([['','Выберите…'],...list],selected)}</select></label>
  ${o?`<label class="gp-pick" style="margin-top:8px">Стена на плане<select data-pselect="wall">${options(Object.entries(walls),o.wall)}</select></label>`+fields([['offset','Центр от края',o.offset,0,Math.round(wallLength(p,o.wall)*100)],['ow','Ширина',o.width,35,Math.round((wallLength(p,o.wall)-.2)*100)],['oh','Высота',o.height,30,Math.floor((p.room.height-o.sill-.03)*100)],...(o.kind==='window'?[['sill','Подоконник',o.sill,10,Math.floor((p.room.height-.36)*100)] as [string,string,number,number,number]]:[])])+(o.kind==='door'?`<div class="gp-form">${selectField('swing','Дверь открывается',[['in','В комнату'],['out','Из комнаты']],o.swing??'in')}${selectField('hinge','Петли на плане',horizontal(o.wall)?[['left','Слева'],['right','Справа']]:[['left','Сверху'],['right','Снизу']],o.hinge??'left')}</div>`:'')+btn('delete','Убрать проём'):''}
  <p class="gp-sub">Двигайте проём вдоль стены. Отступ до его центра измеряется слева или сверху.</p><div class="gp-inline">${btn('window','+ Окно')}${btn('door','+ Дверь')}</div>`
 }
 function panelOnly(){
  const exact=panel.querySelector<HTMLDetailsElement>('[data-pexact]');if(exact)showExact=exact.open
  const quick=q('[data-pquick]'),it=item()
  quick.hidden=!(tab==='items'&&it)
  if(quick.hidden)quick.replaceChildren()
  else if(it)quick.innerHTML=`<span>${names[it.kind]}</span>${btn('rotate','↻ 90°','Повернуть: '+names[it.kind]+' на 90°')}${btn('delete','Удалить','Удалить: '+names[it.kind])}`
  if(syncRoom&&tab==='room'&&exact){
   const area=q<HTMLInputElement>('[data-pfield=area]');area.value=numberRu(roomArea(p.room));area.removeAttribute('aria-invalid')
   for(const k of ['width','depth','height'] as const){const el=q<HTMLInputElement>('[data-pfield='+k+']');el.value=cm(p.room[k]);el.removeAttribute('aria-invalid')}
   q('[data-psize]').textContent=roomSummary();return
  }
  q('.gp-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pa===tab)))
  const active=root.contains(document.activeElement)?(document.activeElement as HTMLElement):null
  const key=active?.dataset.pfield,sel=active?.dataset.pselect
  panel.innerHTML=tab==='room'?roomPanel():tab==='items'?itemPanel():openingPanel()
  if(key||sel)panel.querySelector<HTMLElement>(key?`[data-pfield="${key}"]`:`[data-pselect="${sel}"]`)?.focus({preventScroll:true})
 }
 function warnings(){
  const list=issues(p),wasOpen=!!q('[data-pwarn] details[open]'),warn=q('[data-pwarn]')
  warn.innerHTML=list.length?`<details class="gp-alert"${wasOpen?' open':''}><summary>Проверьте размещение · ${list.length}</summary><ul>${list.slice(0,12).map(v=>'<li>'+attr(v.text)+'</li>').join('')}</ul></details>`:''
 }
 function refresh(){if(selected&&!item()&&!opening())selected='';shape.value=p.layout;panelOnly();paint();warnings()}
 function choose(t:Section,v:string){tab=t;selected=v;const it=item();if(it)upper=high(it);tell('');refresh()}
 let revisions=0
 function commit(fn:(d:Project)=>void,origin?:'wall-resize'){const rev=revisions;store.edit(fn,origin);if(rev===revisions){p=store.get();refresh()}}
 function add(request:Item['kind']|Opening['kind']|'integrated-fridge'|'corner-upper'){
  const kind=request==='integrated-fridge'?'fridge':request==='corner-upper'?'upper':request
  if(kind==='door'||kind==='window'){
   if(p.room.openings.length>=20){tell('В этом проекте уже 20 проёмов. Уберите один, чтобы добавить новый.');return}
   const newId=id(kind);selected=newId;tab='openings'
   commit(d=>{const wall=kind==='window'?'north':'west';d.room.openings.push({id:newId,kind,wall,offset:round(wallLength(d,wall)/2),width:kind==='door'?.9:1.2,height:kind==='door'?2.1:1.2,sill:kind==='door'?0:.95})})
  }else{
   if(p.items.length>=90){tell('Достигнут предел в 90 предметов.');return}
   const [w,d,h]=request==='corner-upper'?[.68,.68,.65]:sizes[kind],o:Item={id:id(kind),kind,x:0,z:0,w,d,h,rotation:0,...(request==='integrated-fridge'?{installation:'integrated' as const}:request==='corner-upper'?{blind:'right' as const}:{})};selected=o.id;upper=high(o);tab='items';suggest(o,p);commit(v=>v.items.push(o))
  }
 }
 function turn(){if(!item())return;commit(p=>{const o=p.items.find(i=>i.id===selected)!;o.rotation=(o.rotation+90)%360;if(physicalFit(o,p))place(o,p,false);else{o.rotation=(o.rotation+270)%360;tell('Для поворота не хватает места между стенами.')}})}
 function remove(){if(!selected)return;commit(p=>{p.items=p.items.filter(i=>i.id!==selected);p.room.openings=p.room.openings.filter(o=>o.id!==selected)})}
 function selectTab(t:Section){choose(t,t==='items'?(item()?.id??p.items.find(i=>high(i)===upper)?.id??''):t==='openings'?(opening()?.id??p.room.openings[0]?.id??''):'')}
 // Native touch sometimes omits the compatibility click immediately after
 // a captured canvas pan/drag. Undo/redo must still acknowledge that single tap.
 // Leave mouse, keyboard and accessibility activation on the native click path.
 const historyButton=(el:EventTarget|null)=>el instanceof Element?el.closest<HTMLButtonElement>('button[data-pa=undo],button[data-pa=redo]'):null
 let historyTouch:{button:HTMLButtonElement;id:number;x:number;y:number}|undefined
 const touchClicks=new WeakMap<HTMLButtonElement,number>()
 root.addEventListener('pointerdown',e=>{
  const button=historyButton(e.target)
  if(!button)return
  if(e.pointerType!=='touch'){touchClicks.delete(button);return}
  if(e.isPrimary)historyTouch={button,id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 root.addEventListener('pointermove',e=>{
  const t=historyTouch
  if(t?.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)historyTouch=undefined
 })
 root.addEventListener('pointercancel',e=>{if(historyTouch?.id===e.pointerId)historyTouch=undefined})
 root.addEventListener('pointerup',e=>{
  const t=historyTouch
  if(t?.id!==e.pointerId)return
  historyTouch=undefined
  if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>10||historyButton(document.elementFromPoint(e.clientX,e.clientY))!==t.button)return
  touchClicks.set(t.button,performance.now()+800)
  t.button.click()
 })
 root.addEventListener('click',e=>{
  const button=historyButton(e.target),enacted=button&&touchClicks.get(button)
  const pointer=e as PointerEvent
  if(e.isTrusted&&e.detail>0&&enacted&&performance.now()<enacted&&
   (!pointer.pointerType||pointer.pointerType==='touch')){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 root.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-pa]');if(!b||!root.contains(b))return
  const a=b.dataset.pa;tell('')
  if(a==='room'||a==='items'||a==='openings')selectTab(a)
  else if(a==='plus'||a==='minus'){zoom=clamp(zoom*(a==='plus'?1.25:.8),.6,4);viewOnly()}
  else if(a==='fit'){zoom=1;pan={x:0,z:0};viewOnly()}
  else if(a==='undo')store.undo();else if(a==='redo')store.redo()
  else if(a==='rotate')turn();else if(a==='delete')remove()
  else if(a==='corner-sink'&&item()?.kind==='cornerBase'){
   const removeBasin=!!item()?.cornerSink
   let note:string|undefined
   commit(d=>{note=changeCornerSink(d,selected)})
   tell(note??(removeBasin?'Угловая мойка снята. Изменение можно отменить.':'Угловая мойка установлена. Положение тумбы сохранено.'))
  }
  else if(a==='insert-appliance'&&item()&&insertFor(item()!)){
   commit(d=>{const i=d.items.find(i=>i.id===selected)!,k=insertFor(i);if(!k)return;i.kind=k
    if(k==='fridge')i.installation='integrated'
    if(k==='microwave')i.h=Math.min(i.h,.46)
   });tell('Техника встроена вместо модуля. Положение сохранено.')
  }
  else if(a==='additem')add(pick.kind);else if(a==='door'||a==='window')add(a)
  else if(a==='area-apply')applyArea()
  else if(a==='empty'){
   zoom=1;pan={x:0,z:0};tab='room';selected='';commit(d=>{d.layout='custom';d.items=[];d.room.openings=[]})
   tell('Комната пуста. Вернуть мебель и проёмы можно кнопкой «Отменить».')
  }
  else if(a==='reapply'&&p.layout!=='custom'){
   const rev=revisions,problem=store.preset(p.layout,true)
   tell(problem??(rev===revisions?'Уже применена актуальная расстановка.':'Расстановка обновлена. Размеры, проёмы и отделка сохранены.'))
  }
  else if(a==='reset'){zoom=1;pan={x:0,z:0};tab='room';selected='';store.reset();refresh();tell('Исходная планировка восстановлена. Её можно отменить.')}
 })
 function resizeRoom(fn:(d:Project)=>void){
  syncRoom=true
  try{commit(d=>{fn(d);sanitizeRoom(d)})}finally{syncRoom=false}
 }
 function applyArea(){
  const el=q<HTMLInputElement>('[data-pfield=area]');if(!el)return
  const raw=el.value.trim().replace(',','.'),v=Number(raw)
  if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)||!Number.isFinite(v)||v<4||v>ROOM_MAX_SIDE**2){
   el.setAttribute('aria-invalid','true');tell('Введите площадь от 4 до '+ROOM_MAX_SIDE**2+' м². Размер комнаты не изменён.');return
  }
  el.removeAttribute('aria-invalid')
  if(Math.abs(v-roomArea(p.room))>.005)resizeRoom(d=>Object.assign(d.room,roomSizeForArea(d.room,v)))
  else store.keepRoom?.()
  tell('Размер комнаты: '+roomSummary()+'.')
 }
 root.addEventListener('keydown',e=>{
  const el=e.target as HTMLInputElement
  if(e.key==='Enter'&&el.dataset.pfield){e.preventDefault();if(el.dataset.pfield==='area')applyArea();el.blur()}
 })
 root.addEventListener('change',e=>{
  const el=e.target as HTMLInputElement,t=el.dataset.pselect,f=el.dataset.pfield
  tell('')
  if(el.hasAttribute('data-psnap')){snap=el.checked;return}
  if(t==='preset'){selected='';tab='room';zoom=1;pan={x:0,z:0};const reason=store.preset(el.value as Project['layout']);refresh();if(typeof reason==='string')tell(reason);return}
  if(t==='item'||t==='opening'){choose(t==='item'?'items':'openings',el.value);return}
  if(t==='kind'){pick.kind=el.value as typeof pick.kind;return}
  if(t==='layer'){upper=el.value==='high';choose('items',p.items.find(i=>high(i)===upper)?.id??'');return}
  if(t==='sink-shape'&&item()?.cornerSink){commit(d=>{d.items.find(i=>i.id===selected)!.sinkShape=el.value==='round'?'round':'rect'});return}
  if(t==='installation'&&item()?.kind==='fridge'){commit(d=>{const i=d.items.find(i=>i.id===selected)!;i.installation=el.value==='integrated'?'integrated':'freestanding'});return}
  if((t==='item-hinge'||t==='blind')&&item()){commit(d=>{const i=d.items.find(i=>i.id===selected)!;i[t==='blind'?'blind':'hinge']=el.value==='right'?'right':'left'});return}
  if((t==='hinge'||t==='swing')&&opening()?.kind==='door'){commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!;if(t==='hinge')o.hinge=el.value==='right'?'right':'left';else o.swing=el.value==='out'?'out':'in'});return}
  if(t==='wall'&&opening()){commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!;o.wall=el.value as Opening['wall'];fitOpening(o,d)});return}
  if(!f)return
  if(f==='area'){applyArea();return}
  if(!el.value.trim()||!Number.isFinite(el.valueAsNumber)||!el.validity.valid){el.setAttribute('aria-invalid','true');tell('Допустимые значения: от '+el.min+' до '+el.max+' см. Размер не изменён.');return}
  const v=el.valueAsNumber/100
  el.removeAttribute('aria-invalid')
  if(tab==='room'&&['width','depth','height'].includes(f)){const k=f as 'width'|'depth'|'height';if(p.room[k]===v)store.keepRoom?.();else resizeRoom(d=>{d.room[k]=v});tell('Размер комнаты: '+roomSummary()+'.');return}
  if(tab==='items'&&item()){commit(d=>{const it=d.items.find(i=>i.id===selected)!;if(['w','d','h','x','z'].includes(f)){const k=f as 'w'|'d'|'h'|'x'|'z',prev=it[k];if(it.cornerSink&&(k==='w'&&v<1.08||k==='d'&&v<.52)){tell('Сначала снимите угловую мойку, чтобы уменьшить тумбу.');return}it[k]=v;if(!physicalFit(it,d)){it[k]=prev;tell('Предмет не помещается между стенами.')}else{place(it,d,false);if(Math.abs(it[k]-v)>.01)tell('Край предмета остановлен у стены.')}}});return}
  if(tab==='openings'&&opening()){commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!,k=({offset:'offset',ow:'width',oh:'height',sill:'sill'} as const)[f as 'oh'];if(k){o[k]=v;fitOpening(o,d);if(Math.abs(o[k]-v)>.01)tell('Проём ограничен размерами стены.')}})}
 })
 function limitPan(){
  pan.x=clamp(pan.x,-p.room.width*.58,p.room.width*.58);pan.z=clamp(pan.z,-p.room.depth*.58,p.room.depth*.58)
 }
 function pickPoint(e:PointerEvent):XY{
  const c=svg.getScreenCTM();if(!c)return{x:0,z:0};const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(c.inverse());return{x:pt.x,z:pt.y}
 }
 function previewEvent(project:Project,g:Drag,cancel=false){
  if(g.mode!=='pan')window.dispatchEvent(new CustomEvent('gm:planner-preview',{detail:{project,id:g.id,mode:g.mode,cancel}}))
 }
 function end(cancel=false){
  if(frame){cancelAnimationFrame(frame);frame=0}
  if(!cancel&&pending)flushPreview()
  pending=undefined
  const was=drag;drag=undefined;svg.removeAttribute('data-moving')
  if(!cancel&&was?.changed&&was.preview){
   const proj=was.preview
   const before=revisions;commit(d=>{d.room=proj.room;d.items=proj.items},was.mode==='wall'?'wall-resize':undefined);if(before===revisions)previewEvent(p,was,true);if(was.mode==='wall')tell('Стена перемещена. Проверьте расположение у её нового края.')
  }else if(was){if(was.preview)previewEvent(was.original,was,true);paint()}
 }
 function nearestWall(pt:XY,d:Project):Opening['wall']{
  const ds:[Opening['wall'],number][]=[['north',Math.abs(pt.z)],['south',Math.abs(pt.z-d.room.depth)],['west',Math.abs(pt.x)],['east',Math.abs(pt.x-d.room.width)]]
  return ds.sort((a,b)=>a[1]-b[1])[0][0]
 }
 svg.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return
  const screen={x:e.clientX,z:e.clientY},hit=(e.target as Element).closest<SVGElement>('[data-pitem],[data-popening],[data-pwall]')
  const prev=[...pts.entries()][0];pts.set(e.pointerId,screen);svg.setPointerCapture(e.pointerId)
  if(pts.size===2&&prev){
   end(true);const [a,ap]=prev
   pinch={a,b:e.pointerId,len:Math.max(1,Math.hypot(screen.x-ap.x,screen.z-ap.z)),zoom,center:{x:(ap.x+screen.x)/2,z:(ap.z+screen.z)/2},pan:{...pan},scale:svg.getScreenCTM()?.a||1};pinchLock=true;return
  }
  if(pts.size!==1||pinchLock)return
  let mode:Mode='pan',sel=''
  if(hit?.dataset.pitem){sel=hit.dataset.pitem;mode='item';choose('items',sel)}
  else if(hit?.dataset.popening){sel=hit.dataset.popening;mode='opening';choose('openings',sel)}
  else if(hit?.dataset.pwall){sel=hit.dataset.pwall;mode='wall';choose('room','')}
  drag={mode,id:sel,start:pickPoint(e),client:screen,original:store.get(),pointer:e.pointerId,changed:false,pan:{...pan},scale:svg.getScreenCTM()?.a||1}
  svg.focus({preventScroll:true})
 })
 svg.addEventListener('pointermove',e=>{
  if(!pts.has(e.pointerId))return
  pts.set(e.pointerId,{x:e.clientX,z:e.clientY})
  if(pinch&&pts.has(pinch.a)&&pts.has(pinch.b)){
   const a=pts.get(pinch.a)!,b=pts.get(pinch.b)!
   zoom=clamp(pinch.zoom*Math.hypot(a.x-b.x,a.z-b.z)/pinch.len,.6,4)
   pan={x:pinch.pan.x-((a.x+b.x)/2-pinch.center.x)/pinch.scale,z:pinch.pan.z-((a.z+b.z)/2-pinch.center.z)/pinch.scale};limitPan();viewOnly();return
  }
  const g=drag;if(!g||e.pointerId!==g.pointer||pinchLock)return
  const dx=(e.clientX-g.client.x)/g.scale,dz=(e.clientY-g.client.z)/g.scale
  if(!g.changed&&Math.hypot(dx*g.scale,dz*g.scale)<4)return
  g.changed=true;svg.dataset.moving='yes'
  if(g.mode==='pan'){pan={x:g.pan.x-dx,z:g.pan.z-dz};limitPan();setView();return}
  pending={g,dx,dz};if(!frame)frame=requestAnimationFrame(flushPreview)
 })
 function flushPreview(){
  frame=0;const ev=pending;pending=undefined
  if(!ev||drag!==ev.g)return
  const {g,dx,dz}=ev,orig=g.original
  // Only copy the edited part. A transient preview never enters the undo stack or storage.
  const d:Project=g.mode==='item'?{...orig,items:orig.items.map(i=>i.id===g.id||i.anchorId===g.id?{...i}:i)}:
   g.mode==='opening'?{...orig,room:{...orig.room,openings:orig.room.openings.map(o=>o.id===g.id?{...o}:o)}}:structuredClone(orig)
  if(g.mode==='item'){
   const it=d.items.find(i=>i.id===g.id)!;it.x+=dx;it.z+=dz;place(it,d,snap)
   for(const lamp of d.items)if(lamp.anchorId===it.id){lamp.x=it.x;lamp.z=it.z;place(lamp,d,false)}
  }else if(g.mode==='opening'){
   const o=d.room.openings.find(o=>o.id===g.id)!,point={x:g.start.x+dx,z:g.start.z+dz}
   // Stay on the current wall until the pointer clearly enters a perpendicular
   // wall's band. Grabbing a jamb must not make the opening jump by half a width.
   const wall=nearestWall(point,d),distance=horizontal(wall)?Math.abs(point.z-(wall==='north'?0:d.room.depth)):Math.abs(point.x-(wall==='west'?0:d.room.width))
   const old=o.wall,od=horizontal(old)?Math.abs(point.z-(old==='north'?0:d.room.depth)):Math.abs(point.x-(old==='west'?0:d.room.width))
   if(wall!==old&&distance<.23&&od>.23)o.wall=wall
   o.offset=o.wall===old?o.offset+(horizontal(old)?dx:dz):(horizontal(o.wall)?point.x:point.z)
   if(snap)o.offset=Math.round(o.offset*20)/20;fitOpening(o,d)
  }else if(g.mode==='wall'){
   const side=g.id as Opening['wall'],hor=horizontal(side),dimen=hor?'depth':'width',before=d.room[dimen],sign=side==='west'||side==='north'?-1:1
   let length=before+(hor?dz:dx)*sign
   length=clamp(snap?Math.round(length*20)/20:round(length),2,ROOM_MAX_SIDE);d.room[dimen]=length
   if(sign===-1){
    const shift=length-before
    for(const i of d.items)i[hor?'z':'x']+=shift
    for(const o of d.room.openings)if(horizontal(o.wall)!==hor)o.offset+=shift
   }
   sanitizeRoom(d)
  }
  g.preview=d
  if(g.mode==='item'){
   for(const it of d.items)if(it.id===g.id||it.anchorId===g.id)svg.querySelector(`[data-pdraw-item="${it.id}"]`)?.setAttribute('transform',itemTransform(it))
  }else if(g.mode==='opening'){
   const o=d.room.openings.find(o=>o.id===g.id)!;svg.querySelector(`[data-popening="${o.id}"]`)?.setAttribute('transform',openingTransform(o,d))
  }else{
   // Leave the furniture subtrees, DOM focus, inspector, and collision checks
   // alone while dragging a wall. Most objects only require a transform update.
   q('[data-pwalls]').innerHTML=roomShell(d,{uid,room:true})
   q('[data-pgrips]').innerHTML=wallGrips(d,true)
   const prev=g.lastPaint??orig
   for(let j=0;j<d.items.length;j++){
    const it=d.items[j],last=prev.items[j]
    if(last.w===it.w&&last.d===it.d&&last.x===it.x&&last.z===it.z)continue
    const node=svg.querySelector(`[data-pdraw-item="${it.id}"]`)
    if(!node)continue
    if(last.w!==it.w||last.d!==it.d)node.outerHTML=furniture(it,false,false,upper)
    else node.setAttribute('transform',itemTransform(it))
   }
   for(let j=0;j<d.room.openings.length;j++){
    const o=d.room.openings[j],node=svg.querySelector(`[data-popening="${o.id}"]`)
    if(!node)continue
    if(o.width!==prev.room.openings[j].width)node.outerHTML=aperture(o,d,false,false)
    else node.setAttribute('transform',openingTransform(o,d))
   }
   setView(orig)
   if(g.id==='west'||g.id==='north'){
    const v=svg.viewBox.baseVal
    svg.setAttribute('viewBox',`${v.x+(g.id==='west'?d.room.width-orig.room.width:0)} ${v.y+(g.id==='north'?d.room.depth-orig.room.depth:0)} ${v.width} ${v.height}`)
   }
   info(d)
  }
  g.lastPaint=d;previewEvent(d,g)
 }
 function up(e:PointerEvent,cancel:boolean){pts.delete(e.pointerId);if(pinch&&(pinch.a===e.pointerId||pinch.b===e.pointerId))pinch=undefined;if(!pts.size)pinchLock=false;if(drag?.pointer===e.pointerId)end(cancel)}
 svg.addEventListener('pointerup',e=>up(e,false));svg.addEventListener('pointercancel',e=>up(e,true));svg.addEventListener('lostpointercapture',e=>{if(pts.has(e.pointerId))up(e,true)})
 svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.006),.6,4);paint()},{passive:false})
 svg.addEventListener('keydown',e=>{
  const delta:Record<string,XY>={ArrowLeft:{x:-1,z:0},ArrowRight:{x:1,z:0},ArrowUp:{x:0,z:-1},ArrowDown:{x:0,z:1}}
  if(e.key==='Escape'){end(true);choose('room','');return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)store.redo();else store.undo();return}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return}
  const dir=delta[e.key];if(!dir)return;e.preventDefault();const step=e.shiftKey?.25:.05
  if(item())commit(d=>{const i=d.items.find(i=>i.id===selected)!;i.x+=dir.x*step;i.z+=dir.z*step;place(i,d,false)})
  else if(opening())commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!;o.offset+=(horizontal(o.wall)?dir.x:dir.z)*step;fitOpening(o,d)})
  else{pan.x+=dir.x*.15;pan.z+=dir.z*.15;limitPan();paint()}
 })
 store.subscribe(next=>{revisions++;p=next;refresh()});refresh()
}
