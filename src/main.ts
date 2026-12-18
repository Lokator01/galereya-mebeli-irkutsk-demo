import {createStore,materialOptions,type Project,type Layout} from './core'
import {mountSite} from './site/index'
import {mountPlanner} from './planner/index'
import {mountLead} from './lead/index'
import {estimate,money} from './lead/estimate'
import './integration.css'

let storage:Storage|undefined
try{storage=window.localStorage}catch{}
const store=createStore(storage)
const root=document.querySelector<HTMLElement>('#app')!
const {planner,scene,lead}=mountSite(root)
const workbench=document.createElement('section')
workbench.className='gm-studio-workbench'
workbench.dataset.view='scene'
workbench.setAttribute('aria-label','Рабочая область планировщика')
workbench.innerHTML=`
 <header class="gm-workbench-bar">
  <div class="gm-workbench-top">
   <nav class="gm-view-select" aria-label="Вид проекта">
    <button type="button" data-gm-view="plan" aria-pressed="false" aria-controls="gm-plan-panel">План проекта</button>
    <button type="button" data-gm-view="scene" aria-pressed="true" aria-controls="gm-scene-panel">3D</button>
    <button type="button" data-gm-view="split" aria-pressed="false" aria-controls="gm-plan-panel gm-scene-panel">Совмещённый режим</button>
   </nav>
   <button type="button" class="gm-workbench-expand" data-gm-fullscreen aria-pressed="false" aria-label="На весь экран"><svg class="gm-expand-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg><span>На весь экран</span><b aria-hidden="true">×</b></button>
  </div>
  <div class="gm-workbench-settings">
   <label class="gm-quick-layout">Планировка <select data-gm-quick-layout aria-label="Быстро выбрать планировку">
    <option value="straight">Прямая</option><option value="corner">Угловая</option><option value="u">П-образная</option><option value="island">С островом</option><option value="custom">Свой эскиз</option>
   </select></label>
   <button type="button" data-gm-settings aria-expanded="false" aria-controls="gm-tools-tabs">Настройки</button>
   <a class="gm-workbench-price" href="#lead" aria-label="Открыть подробный расчёт">
    <span>Ориентир, не смета</span><strong data-gm-live-price></strong><span class="gm-price-details">Расчёт</span>
   </a>
  </div>
  <p data-gm-quick-status class="gm-quick-status" role="status"></p>
 </header>
 <div class="gm-workbench-body">
 <div class="gm-tools-tabs" id="gm-tools-tabs" hidden>
  <div><strong>Настройки проекта</strong><button type="button" data-gm-close aria-label="Закрыть настройки">×</button></div>
  <nav aria-label="Раздел настроек"><button type="button" data-tool="plan">План</button><button type="button" data-tool="camera">Камера и свет</button><button type="button" data-tool="finish">Отделка</button></nav>
 </div>
 <div class="gm-workbench-grid"></div></div>`
planner.before(workbench)
const grid=workbench.querySelector<HTMLElement>('.gm-workbench-grid')!
planner.id='gm-plan-panel';scene.id='gm-scene-panel'
planner.classList.add('gm-plan-panel');scene.classList.add('gm-scene-panel')
grid.append(planner,scene)
mountPlanner(planner,store)
// The same snap checkbox stays reachable in both the inline inspector and the drawer.
const snapControls=planner.querySelector<HTMLElement>('.gp-bottom')
const inspector=planner.querySelector<HTMLElement>('.gp-inspect')
if(snapControls&&inspector)inspector.append(snapControls)
mountLead(lead,store)

type MatGroup=keyof Project['materials']
type View='plan'|'scene'|'split'
const groups:{key:MatGroup,label:string}[]=[{key:'front',label:'Фасады'},{key:'top',label:'Столешница'},{key:'handle',label:'Мебельные ручки'},{key:'floor',label:'Пол'},{key:'wall',label:'Стены'},{key:'light',label:'Температура света'}]
const swatches:Record<string,[name:string,colour:string,texture?:string]>={
 oak:['Шпон дуба','#956743','wood'],graphite:['Матовый графит','#383831'],milk:['Молочный сатин','#e5dcc9'],
 olive:['Оливковый матовый','#777963'],cream:['Кашемир сатин','#c5b49f'],clay:['Терракота матовая','#a86b54'],
 navy:['Индиго матовый','#354656'],ash:['Шпон ясеня','#b6a48b','wood'],
 stone:['Серый кварц','#8c8275','mineral'],walnut:['Орех, под дерево','#594036','wood'],chalk:['Молочный камень','#eddfc7','mineral'],
 travertine:['Светлый травертин','#d9c8ac','mineral'],terrazzo:['Терраццо','#bcafa2','terrazzo'],basalt:['Чёрный базальт','#42443e','mineral'],
 brass:['Латунь','#a88751','metal'],black:['Чёрный металл','#242422','metal'],steel:['Матовая сталь','#aaa9a1','metal'],
 bronze:['Тёплая бронза','#92684b','metal'],tile:['Плитка','#8f8a82','mineral'],linen:['Льняной тон','#d2c8b7'],
 sage:['Шалфей','#8f9d86'],aubergine:['Баклажан','#604151'],sandstone:['Песчаник','#c5a67b','mineral'],granite:['Гранит','#706d69','terrazzo'],limestone:['Известняк','#d2c9b4','mineral'],
 warm:['Тёплый белый','#cc945a'],neutral:['Нейтральный белый','#fbedd6']
}
const box=document.createElement('div')
box.className='gm-design'
box.innerHTML=`
 <div class="gm-viewport">
  <div class="gm-start-view"><button type="button" class="gm-launch">Открыть 3D</button><span>Интерактивная модель вашей кухни.</span></div>
 </div>
 <p class="gm-viewport-status" role="status" aria-live="polite"></p>
 <details class="gm-material-details" open>
  <summary>Материалы и отделка</summary>
  <div class="gm-finish-controls">
   <select aria-label="Раздел отделки" data-finish-group>${groups.map(({key,label})=>`<option value="${key}">${label}</option>`).join('')}</select>
   <div aria-label="Прокрутка образцов"><button type="button" data-finish-scroll="-1" aria-label="Предыдущие образцы">‹</button><button type="button" data-finish-scroll="1" aria-label="Следующие образцы">›</button></div>
  </div><p>Образцы условные. Изменения сразу видны в 3D и в расчёте.</p>
  <div class="gm-swatches" aria-label="Материалы кухни"></div>
 </details>`
scene.append(box)
const palette=box.querySelector<HTMLElement>('.gm-swatches')!,viewport=box.querySelector<HTMLElement>('.gm-viewport')!,status=box.querySelector<HTMLElement>('.gm-viewport-status')!
palette.innerHTML=groups.map(({key,label})=>'<fieldset data-group="'+key+'"><legend>'+label+'</legend><div>'+materialOptions[key].map(code=>{
 const [name,color,texture]=swatches[code]??[code,'#d7cabe']
 const display=key==='wall'&&code==='clay'?'Глина':key==='floor'&&code==='walnut'?'Орех':key==='floor'&&code==='oak'?'Дубовая доска':key==='wall'&&code==='stone'?'Серый камень':name
 return '<button type="button" data-material="'+key+'" data-code="'+code+'" aria-label="'+label+': '+display+'"><i data-texture="'+(texture??'')+'" aria-hidden="true" style="--swatch:'+color+'"></i><span>'+display+'</span></button>'
}).join('')+'</div></fieldset>').join('')
palette.addEventListener('click',ev=>{
 const btn=ev.target instanceof Element?ev.target.closest<HTMLButtonElement>('button[data-material]'):null
 if(!btn)return
 const group=btn.dataset.material as MatGroup,code=btn.dataset.code!
 if((materialOptions[group] as readonly string[])?.includes(code))store.edit(state=>{state.materials[group]=code})
})
const quick=workbench.querySelector<HTMLSelectElement>('[data-gm-quick-layout]')!
const price=workbench.querySelector<HTMLElement>('[data-gm-live-price]')!
const viewButtons=[...workbench.querySelectorAll<HTMLButtonElement>('button[data-gm-view]')]
const expand=workbench.querySelector<HTMLButtonElement>('[data-gm-fullscreen]')!
const settings=workbench.querySelector<HTMLButtonElement>('[data-gm-settings]')!
const toolTabs=workbench.querySelector<HTMLElement>('#gm-tools-tabs')!
const toolChoices=[...toolTabs.querySelectorAll<HTMLButtonElement>('[data-tool]')]
const details=box.querySelector<HTMLDetailsElement>('.gm-material-details')!
// Use the very same controls and project subscription in both the mobile finish
// drawer and the desktop inspector, including when the existing studio enters a dialog.
const finishDock=document.createElement('div')
finishDock.className='gm-finish-dock'
workbench.querySelector('.gm-workbench-body')!.before(finishDock)
const compactFinishes=matchMedia('(max-width:760px), (max-height:500px) and (orientation:landscape) and (max-width:1024px)')
const finishSelect=details.querySelector<HTMLSelectElement>('[data-finish-group]')!
const finishNav=[...details.querySelectorAll<HTMLButtonElement>('[data-finish-scroll]')]
const finishGroups=[...palette.querySelectorAll<HTMLFieldSetElement>('fieldset[data-group]')]
const finishSummary=details.querySelector('summary')!
let compactOpen=false,wideOpen=true
function selectedRail(){return palette.querySelector<HTMLElement>('fieldset[data-active] > div')!}
function syncArrows(){
 if(!compactFinishes.matches||!details.open||workbench.dataset.view==='plan')return
 const row=selectedRail()
 finishNav[0].disabled=row.scrollLeft<2
 finishNav[1].disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-2
}
function setFinishGroup(){
 for(const field of finishGroups)field.toggleAttribute('data-active',field.dataset.group===finishSelect.value)
 const row=selectedRail(),selected=row.querySelector<HTMLButtonElement>('[aria-pressed=true]')
 // Frame the selected sample without scrolling the document or its modal.
 if(compactFinishes.matches&&details.open&&selected&&row.clientWidth)row.scrollLeft=selected.offsetLeft
 requestAnimationFrame(syncArrows)
}
function dockFinishes(){
 const compact=compactFinishes.matches
 if(compact){wideOpen=details.open;finishDock.append(details);details.open=compactOpen}
 else if(details.parentElement===finishDock){compactOpen=details.open;box.append(details);details.open=wideOpen}
 setFinishGroup()
}
finishSelect.addEventListener('change',setFinishGroup)
for(const field of finishGroups)field.firstElementChild?.nextElementSibling?.addEventListener('scroll',syncArrows,{passive:true})
for(const b of finishNav)b.addEventListener('click',()=>{
 const row=selectedRail()
 row.scrollBy({left:Number(b.dataset.finishScroll)*Math.max(1,row.clientWidth-65),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
})
details.addEventListener('toggle',()=>{if(compactFinishes.matches&&details.open){showTool();setFinishGroup()}})
compactFinishes.addEventListener('change',()=>{showTool();dockFinishes()})
window.addEventListener('resize',syncArrows,{passive:true})
dockFinishes()
type Tool='plan'|'camera'|'finish'
function showTool(tool?:Tool){
 const view=workbench.dataset.view
 const noCamera=viewport.querySelector('.ks-fallback')!==null
 if(tool==='camera'&&noCamera)tool='finish'
 if(compactFinishes.matches&&tool==='finish'){details.open=true;tool=undefined;finishSelect.focus({preventScroll:true})}
 if(compactFinishes.matches&&tool)details.open=false
 for(const b of toolChoices){
  b.hidden=b.dataset.tool==='plan'?view==='scene':view==='plan'||b.dataset.tool==='camera'&&noCamera
  b.setAttribute('aria-pressed',String(b.dataset.tool===tool))
 }
 toolTabs.hidden=!tool;workbench.dataset.tool=tool??''
 settings.setAttribute('aria-expanded',String(!!tool))
 if(tool==='finish')details.open=true
}
settings.addEventListener('click',()=>showTool(workbench.dataset.tool?undefined:workbench.dataset.view==='scene'?'camera':'plan'))
toolTabs.querySelector('[data-gm-close]')!.addEventListener('click',()=>{showTool();settings.focus({preventScroll:true})})
for(const b of toolChoices)b.addEventListener('click',()=>showTool(b.dataset.tool as Tool))
const launch=viewport.querySelector<HTMLButtonElement>('.gm-launch')!
let loading=false,mounted=false,previousOverflow='',full=false
async function open3D(){
 if(loading||mounted)return
 loading=true;launch.disabled=true;status.textContent='Готовим сцену…'
 const start=performance.now()
 try{
  const module=await import('./scene/index')
  const stage=document.createElement('div');stage.className='gm-stage';viewport.append(stage);module.mountScene(stage,store)
  viewport.querySelector('.gm-start-view')?.remove()
  // Keep walking one tap away when the rest of the tools is folded.
  const walkLink=document.createElement('button')
  walkLink.type='button';walkLink.className='gm-walk-shortcut'
  function syncWalk(){
   const view=stage.querySelector('.ks-view')
   if(!view)return
   if(walkLink.parentElement!==view)view.append(walkLink)
   const walking=stage.dataset.sceneMode==='walk'||stage.dataset.sceneMode==='seat'
   walkLink.textContent=walking?'Вернуться к обзору':'Пройтись по кухне'
   walkLink.setAttribute('aria-pressed',String(walking))
  }
  walkLink.addEventListener('click',()=>stage.querySelector<HTMLButtonElement>('button[data-walk]')?.click())
  const walkState=new MutationObserver(syncWalk)
  walkState.observe(stage,{attributes:true,attributeFilter:['data-scene-mode'],childList:true})
  syncWalk()
  mounted=true;status.textContent=''
  performance.measure('gm:scene-init',{start,end:performance.now()})
 }catch(error){
  viewport.querySelector('.gm-stage')?.remove()
  status.textContent='Не удалось включить 3D. Можно продолжить в плане или расчёте.'
  launch.disabled=false;console.warn('3D unavailable',error)
 }finally{loading=false}
}
function switchView(view:View,load=true){
 const old=workbench.dataset.view
 workbench.dataset.view=view
 planner.hidden=view==='scene';scene.hidden=view==='plan'
 for(const b of viewButtons)b.setAttribute('aria-pressed',String(b.dataset.gmView===view))
 showTool();if(load&&view!=='plan')void open3D()
 if(old!==view)window.dispatchEvent(new CustomEvent('gm:studio-view',{detail:{view}}))
}
// A native modal gives us the browser's top layer, focus containment and inert page
// content even on iOS, where element.requestFullscreen is not always provided.
const fullDialog=document.createElement('dialog')
fullDialog.className='gm-studio-dialog';fullDialog.setAttribute('aria-label','Планировщик на весь экран')
const marker=document.createComment('studio-inline');workbench.before(marker);document.body.append(fullDialog)
let inlineScroll=0
function fullScreen(active:boolean){
 if(full===active)return
 full=active;showTool()
 if(active){inlineScroll=window.scrollY;previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden'
  fullDialog.append(workbench);fullDialog.showModal()
 }else{
  if(fullDialog.open)fullDialog.close()
  marker.after(workbench);document.body.style.overflow=previousOverflow
  window.scrollTo({top:inlineScroll,behavior:'instant'})
 }
 workbench.classList.toggle('is-fullscreen',active)
 expand.setAttribute('aria-pressed',String(active))
 expand.setAttribute('aria-label',active?'Закрыть полноэкранный режим':'На весь экран')
 expand.title=active?'Закрыть полноэкранный режим':'На весь экран'
 expand.focus({preventScroll:true})
}
for(const btn of viewButtons)btn.addEventListener('click',()=>switchView(btn.dataset.gmView as View))
expand.addEventListener('click',()=>fullScreen(!full))
workbench.addEventListener('gm:studio-fullscreen',()=>fullScreen(!full))
workbench.addEventListener('click',ev=>{
 const target=ev.target instanceof Element?ev.target:null
 if(target?.closest('a[href="#lead"]')&&full){
  ev.preventDefault();fullScreen(false);location.hash='lead';document.getElementById('lead')?.scrollIntoView({behavior:'instant'})
 }
 if(target?.closest('.ks-action [data-walk],.ks-action [data-sit]'))showTool()
})
fullDialog.addEventListener('cancel',e=>{e.preventDefault();if(workbench.dataset.tool){showTool();settings.focus()}else fullScreen(false)})
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 if(compactFinishes.matches&&details.open&&workbench.dataset.view!=='plan'&&workbench.contains(document.activeElement)){e.preventDefault();details.open=false;finishSummary.focus({preventScroll:true});return}
 if(workbench.querySelector('.gm-stage[data-scene-mode="walk"],.gm-stage[data-scene-mode="seat"]')){e.preventDefault();return}
 if(workbench.dataset.tool){e.preventDefault();showTool();settings.focus({preventScroll:true})}
})
launch.addEventListener('click',()=>void open3D())
const quickStatus=workbench.querySelector<HTMLElement>('[data-gm-quick-status]')!
function chooseLayout(layout:Layout){
 const err=store.preset(layout)
 quickStatus.textContent=typeof err==='string'?err:''
 quick.value=store.get().layout
}
quick.addEventListener('change',()=>chooseLayout(quick.value as Layout))
function sync(p:Project){
 for(const b of palette.querySelectorAll<HTMLButtonElement>('button[data-material]'))
  b.setAttribute('aria-pressed',String(p.materials[b.dataset.material as MatGroup]===b.dataset.code))
 quick.value=p.layout
 const e=estimate(p)
 const str=e.high?e.low.toLocaleString('ru-RU')+' – '+money(e.high):'Нет модулей'
 if(price.textContent!==str)price.textContent=str
}
sync(store.get());store.subscribe(sync)
switchView('scene',false)
// Don't download Three.js, compile shaders or allocate a GPU context on the hero.
if('IntersectionObserver' in window){
 const near=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){
   near.disconnect();if(workbench.dataset.view!=='plan')void open3D()
  }
 },{rootMargin:'320px 0px'})
 near.observe(workbench)
}else if(location.hash==='#planner'){void open3D()}
document.addEventListener('gm:choose-finish',event=>{
 const front=(event as CustomEvent<{front?:string}>).detail?.front
 if(front&&(materialOptions.front as readonly string[]).includes(front))store.edit(p=>{p.materials.front=front})
})
document.addEventListener('gm:choose-layout',event=>{
 const layout=(event as CustomEvent<{layout?:string}>).detail?.layout
 if(layout==='straight'||layout==='corner'||layout==='island'||layout==='u')chooseLayout(layout)
})
