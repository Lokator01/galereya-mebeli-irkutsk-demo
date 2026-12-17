import type {Store,Project,Item,Opening} from '../core'
import {attr,drawing} from './drawing'
import {cm,round,clamp,names,layouts,walls,sizes,horizontal,wallLength,physicalFit,place,fitOpening,issues,suggest} from './geometry'
import './style.css'

type Section='room'|'items'|'openings'
type XY={x:number,z:number}
type Mode='item'|'opening'|'wall'|'pan'
type Drag={pointer:number,mode:Mode,id:string,start:XY,client:XY,original:Project,preview?:Project,changed:boolean,pan:XY,scale:number}
const high=(i:Item)=>['upper','hood','lamp'].includes(i.kind)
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
 const uid=id('gp'), pick={kind:'base' as Item['kind']},pts=new Map<number,XY>()
 let pinch:{a:number,b:number,len:number,zoom:number,center:XY,pan:XY,scale:number}|undefined, pinchLock=false
 root.innerHTML=`<section class="gm-plan" aria-label="Редактор плана кухни">
 <div class="gp-top"><label class="gp-toplabel"><span>Планировка</span><select data-pselect="preset" aria-label="Планировка">${options(Object.entries(layouts),p.layout)}</select></label><div class="gp-top-actions">${btn('undo','Отменить','Отменить последнее изменение')}${btn('redo','Вернуть','Повторить изменение')}</div></div>
 <div class="gp-main"><div class="gp-canvaswrap"><svg class="gp-board" xmlns="http://www.w3.org/2000/svg" tabindex="0" role="group" aria-label="План кухни сверху. Передвигайте объекты; стрелки перемещают выбранный предмет. Размеры и позиции также доступны в полях."></svg><div class="gp-scale"><span data-pinfo></span><div class="gp-toolset">${btn('minus','−','Отдалить план')}${btn('plus','+','Приблизить план')}${btn('fit','По размеру','Показать план целиком')}</div></div></div>
 <div class="gp-inspect"><div class="gp-tabs">${(['room','items','openings'] as const).map((t,j)=>btn(t,['Комната','Мебель','Проёмы'][j])).join('')}</div><div data-ppanel></div></div></div>
 <div data-pwarn></div><div class="gp-msg" role="status" aria-live="polite"></div><div class="gp-bottom"><label class="gp-check"><input type="checkbox" data-psnap checked>Привязка к сетке и мебели</label><span>Сетка 25 см · шаг 5 см</span></div></section>`
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!
 const svg=q<SVGSVGElement>('.gp-board'),panel=q('[data-ppanel]'),msg=q('.gp-msg'),shape=q<HTMLSelectElement>('[data-pselect=preset]')
 function tell(s:string){msg.textContent=s}
 function setView(base=p){
  const gap=.64,w=(base.room.width+2*gap)/zoom,d=(base.room.depth+2*gap)/zoom
  svg.setAttribute('viewBox',`${base.room.width/2-w/2+pan.x} ${base.room.depth/2-d/2+pan.z} ${w} ${d}`)
 }
 function paint(proj=p,base=proj){
  setView(base);svg.innerHTML=drawing(proj,{uid,upper,room:tab==='room',selected})
  q('[data-pinfo]').textContent=(proj.room.width*proj.room.depth).toLocaleString('ru',{maximumFractionDigits:1})+' м² · '+Math.round(zoom*100)+'%'
 }
 const item=()=>p.items.find(i=>i.id===selected),opening=()=>p.room.openings.find(o=>o.id===selected)
 const roomPanel=()=>`<h3>Размеры помещения</h3>${fields([['width','Ширина',p.room.width,200,1200],['depth','Глубина',p.room.depth,200,1200],['height','Высота потолка',p.room.height,220,460]])}<p class="gp-sub">Потяните за край стены на плане или введите размеры. Для движения по плану тяните за свободное место.</p>${btn('reset','Исходный проект')}`
 function itemPanel(){
  const i=item(),list=p.items.filter(i=>high(i)===upper)
  const opts:listPair[] = list.map((it,j)=>[it.id,names[it.kind]+' · '+(j+1)])
  return `<h3>Предметы на плане</h3><div class="gp-form"><label class="gp-pick">Ярус<select data-pselect="layer">${options([['low','Напольный'],['high','Навесной']],upper?'high':'low')}</select></label><label class="gp-pick">Предмет<select data-pselect="item">${options([['','Выберите…'],...opts],selected)}</select></label></div>
  ${i?fields([['w','Ширина',i.w,22,320],['d','Глубина',i.d,20,220],['h','Высота',i.h,18,Math.floor((p.room.height-.08)*100)],['x','Центр слева',i.x,0,Math.round(p.room.width*100)],['z','Центр сверху',i.z,0,Math.round(p.room.depth*100)]])+`<div class="gp-inline">${btn('rotate','Повернуть 90°')}${btn('delete','Убрать')}</div><p class="gp-sub">Угол: ${i.rotation}°. Перетащите предмет за середину.</p>`:'<p class="gp-sub">Коснитесь предмета на плане или выберите его из списка. Шкафы над столешницей находятся на навесном ярусе.</p>'}
  <hr class="gp-divider"><label class="gp-pick">Новый предмет</label><div class="gp-add"><select data-pselect="kind" aria-label="Новый предмет">${options(Object.entries(names),pick.kind)}</select>${btn('additem','Добавить',undefined,'gp-primary')}</div>`
 }
 type listPair=[string,string]
 function openingPanel(){
  const o=opening(),list:listPair[]=p.room.openings.map((it,j)=>[it.id,(it.kind==='door'?'Дверь':'Окно')+' · '+(j+1)])
  return `<h3>Окна и двери</h3><label class="gp-pick">Проём<select data-pselect="opening">${options([['','Выберите…'],...list],selected)}</select></label>
  ${o?`<label class="gp-pick" style="margin-top:8px">Стена на плане<select data-pselect="wall">${options(Object.entries(walls),o.wall)}</select></label>`+fields([['offset','Центр от края',o.offset,0,Math.round(wallLength(p,o.wall)*100)],['ow','Ширина',o.width,35,Math.round((wallLength(p,o.wall)-.2)*100)],['oh','Высота',o.height,30,Math.floor((p.room.height-o.sill-.03)*100)],...(o.kind==='window'?[['sill','Подоконник',o.sill,10,Math.floor((p.room.height-.36)*100)] as [string,string,number,number,number]]:[])])+btn('delete','Убрать проём'):''}
  <p class="gp-sub">Двигайте проём вдоль стены. Отступ до его центра измеряется слева или сверху.</p><div class="gp-inline">${btn('window','+ Окно')}${btn('door','+ Дверь')}</div>`
 }
 function panelOnly(){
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
 function commit(fn:(d:Project)=>void){const rev=revisions;store.edit(fn);if(rev===revisions){p=store.get();refresh()}}
 function add(kind:Item['kind']|Opening['kind']){
  if(kind==='door'||kind==='window'){
   if(p.room.openings.length>=20){tell('В этом проекте уже 20 проёмов. Уберите один, чтобы добавить новый.');return}
   const newId=id(kind);selected=newId;tab='openings'
   commit(d=>{const wall=kind==='window'?'north':'west';d.room.openings.push({id:newId,kind,wall,offset:round(wallLength(d,wall)/2),width:kind==='door'?.9:1.2,height:kind==='door'?2.1:1.2,sill:kind==='door'?0:.95})})
  }else{
   if(p.items.length>=90){tell('Достигнут предел в 90 предметов.');return}
   const [w,d,h]=sizes[kind],o:Item={id:id(kind),kind,x:0,z:0,w,d,h,rotation:0};selected=o.id;upper=high(o);tab='items';suggest(o,p);commit(v=>v.items.push(o))
  }
 }
 function turn(){if(!item())return;commit(p=>{const o=p.items.find(i=>i.id===selected)!;o.rotation=(o.rotation+90)%360;if(physicalFit(o,p))place(o,p,false);else{o.rotation=(o.rotation+270)%360;tell('Для поворота не хватает места между стенами.')}})}
 function remove(){if(!selected)return;commit(p=>{p.items=p.items.filter(i=>i.id!==selected);p.room.openings=p.room.openings.filter(o=>o.id!==selected)})}
 function selectTab(t:Section){choose(t,t==='items'?(item()?.id??p.items.find(i=>high(i)===upper)?.id??''):t==='openings'?(opening()?.id??p.room.openings[0]?.id??''):'')}
 root.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-pa]');if(!b||!root.contains(b))return
  const a=b.dataset.pa;tell('')
  if(a==='room'||a==='items'||a==='openings')selectTab(a)
  else if(a==='plus'||a==='minus'){zoom=clamp(zoom*(a==='plus'?1.25:.8),.6,4);paint()}
  else if(a==='fit'){zoom=1;pan={x:0,z:0};paint()}
  else if(a==='undo')store.undo();else if(a==='redo')store.redo()
  else if(a==='rotate')turn();else if(a==='delete')remove()
  else if(a==='additem')add(pick.kind);else if(a==='door'||a==='window')add(a)
  else if(a==='reset'){zoom=1;pan={x:0,z:0};tab='room';selected='';store.reset();refresh();tell('Исходная планировка восстановлена. Её можно отменить.')}
 })
 root.addEventListener('change',e=>{
  const el=e.target as HTMLInputElement,t=el.dataset.pselect,f=el.dataset.pfield
  tell('')
  if(el.hasAttribute('data-psnap')){snap=el.checked;return}
  if(t==='preset'){selected='';tab='room';zoom=1;pan={x:0,z:0};store.preset(el.value as Project['layout']);refresh();return}
  if(t==='item'||t==='opening'){choose(t==='item'?'items':'openings',el.value);return}
  if(t==='kind'){pick.kind=el.value as Item['kind'];return}
  if(t==='layer'){upper=el.value==='high';choose('items',p.items.find(i=>high(i)===upper)?.id??'');return}
  if(t==='wall'&&opening()){commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!;o.wall=el.value as Opening['wall'];fitOpening(o,d)});return}
  if(!f)return
  if(!el.value.trim()||!Number.isFinite(el.valueAsNumber)||!el.validity.valid){tell('Допустимые значения: от '+el.min+' до '+el.max+' см. Размер не изменён.');panelOnly();return}
  const v=el.valueAsNumber/100
  if(tab==='room'&&['width','depth','height'].includes(f)){commit(d=>{const previous=JSON.stringify([d.items,d.room.openings]);d.room[f as 'width'|'depth'|'height']=v;sanitizeRoom(d);if(previous!==JSON.stringify([d.items,d.room.openings]))tell('Размер комнаты изменён. Мебель и проёмы у границ подогнаны под новые стены.');});return}
  if(tab==='items'&&item()){commit(d=>{const it=d.items.find(i=>i.id===selected)!;if(['w','d','h','x','z'].includes(f)){const k=f as 'w'|'d'|'h'|'x'|'z',prev=it[k];it[k]=v;if(!physicalFit(it,d)){it[k]=prev;tell('Предмет не помещается между стенами.')}else{place(it,d,false);if(Math.abs(it[k]-v)>.01)tell('Край предмета остановлен у стены.')}}});return}
  if(tab==='openings'&&opening()){commit(d=>{const o=d.room.openings.find(o=>o.id===selected)!,k=({offset:'offset',ow:'width',oh:'height',sill:'sill'} as const)[f as 'oh'];if(k){o[k]=v;fitOpening(o,d);if(Math.abs(o[k]-v)>.01)tell('Проём ограничен размерами стены.')}})}
 })
 function limitPan(){
  pan.x=clamp(pan.x,-p.room.width*.58,p.room.width*.58);pan.z=clamp(pan.z,-p.room.depth*.58,p.room.depth*.58)
 }
 function pickPoint(e:PointerEvent):XY{
  const c=svg.getScreenCTM();if(!c)return{x:0,z:0};const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(c.inverse());return{x:pt.x,z:pt.y}
 }
 function end(cancel=false){
  const was=drag;drag=undefined;svg.removeAttribute('data-moving')
  if(!cancel&&was?.changed&&was.preview){
   const proj=was.preview
   commit(d=>{d.room=proj.room;d.items=proj.items});if(was.mode==='wall')tell('Стена перемещена. Проверьте расположение у её нового края.')
  }else if(was)paint()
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
   pan={x:pinch.pan.x-((a.x+b.x)/2-pinch.center.x)/pinch.scale,z:pinch.pan.z-((a.z+b.z)/2-pinch.center.z)/pinch.scale};limitPan();paint();return
  }
  const g=drag;if(!g||e.pointerId!==g.pointer||pinchLock)return
  const dx=(e.clientX-g.client.x)/g.scale,dz=(e.clientY-g.client.z)/g.scale
  if(!g.changed&&Math.hypot(dx*g.scale,dz*g.scale)<4)return
  g.changed=true;svg.dataset.moving='yes'
  if(g.mode==='pan'){pan={x:g.pan.x-dx,z:g.pan.z-dz};limitPan();setView();return}
  const d=structuredClone(g.original)
  if(g.mode==='item'){
   const it=d.items.find(i=>i.id===g.id)!;it.x+=dx;it.z+=dz;place(it,d,snap)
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
   length=clamp(snap?Math.round(length*20)/20:round(length),2,12);d.room[dimen]=length
   if(sign===-1){
    const shift=length-before
    for(const i of d.items)i[hor?'z':'x']+=shift
    for(const o of d.room.openings)if(horizontal(o.wall)!==hor)o.offset+=shift
   }
   sanitizeRoom(d)
  }
  g.preview=d
  // For top/left walls the project's origin moves: draw the preview in the old
  // coordinate frame until commit recentres the complete updated room.
  paint(d,g.original)
  if(g.mode==='wall'&&(g.id==='west'||g.id==='north')){
   const origin=svg.viewBox.baseVal
   svg.setAttribute('viewBox',`${origin.x+(g.id==='west'?d.room.width-g.original.room.width:0)} ${origin.y+(g.id==='north'?d.room.depth-g.original.room.depth:0)} ${origin.width} ${origin.height}`)
  }
 })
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
