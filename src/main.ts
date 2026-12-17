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
workbench.dataset.view='plan'
workbench.setAttribute('aria-label','Рабочая область планировщика')
workbench.innerHTML=`
 <header class="gm-workbench-bar">
  <div class="gm-workbench-top">
   <nav class="gm-view-select" aria-label="Вид проекта">
    <button type="button" data-gm-view="plan" aria-pressed="true" aria-controls="gm-plan-panel">План проекта</button>
    <button type="button" data-gm-view="scene" aria-pressed="false" aria-controls="gm-scene-panel">3D</button>
    <button type="button" data-gm-view="split" aria-pressed="false" aria-controls="gm-plan-panel gm-scene-panel">План и 3D рядом</button>
   </nav>
   <button type="button" class="gm-workbench-expand" data-gm-fullscreen aria-pressed="false">На весь экран</button>
  </div>
  <div class="gm-workbench-settings">
   <label class="gm-quick-layout">Планировка <select data-gm-quick-layout aria-label="Быстро выбрать планировку">
    <option value="straight">Прямая</option><option value="corner">Угловая</option><option value="u">П-образная</option><option value="island">С островом</option><option value="custom">Свой эскиз</option>
   </select></label>
   <a class="gm-workbench-price" href="#lead" aria-label="Открыть подробный расчёт">
    <span>Ориентир, не смета</span><strong data-gm-live-price></strong><span class="gm-price-details">Расчёт</span>
   </a>
  </div>
  <p data-gm-quick-status class="gm-quick-status" role="status"></p>
 </header>
 <div class="gm-workbench-body"><div class="gm-workbench-grid"></div></div>`
planner.before(workbench)
const grid=workbench.querySelector<HTMLElement>('.gm-workbench-grid')!
planner.id='gm-plan-panel';scene.id='gm-scene-panel'
planner.classList.add('gm-plan-panel');scene.classList.add('gm-scene-panel')
grid.append(planner,scene)
mountPlanner(planner,store)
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
 warm:['Тёплый белый','#cc945a'],neutral:['Нейтральный белый','#fbedd6']
}
const box=document.createElement('div')
box.className='gm-design'
box.innerHTML=`
 <div class="gm-viewport">
  <div class="gm-start-view"><button type="button" class="gm-launch">Открыть 3D</button><span>Интерактивная модель вашего проекта.</span></div>
 </div>
 <p class="gm-viewport-status" role="status" aria-live="polite"></p>
 <details class="gm-material-details" open>
  <summary>Материалы и отделка</summary><p>Образцы условные. Изменения сразу видны в 3D и в расчёте.</p>
  <div class="gm-swatches" aria-label="Материалы кухни"></div>
 </details>`
scene.append(box)
const palette=box.querySelector<HTMLElement>('.gm-swatches')!,viewport=box.querySelector<HTMLElement>('.gm-viewport')!,status=box.querySelector<HTMLElement>('.gm-viewport-status')!
palette.innerHTML=groups.map(({key,label})=>'<fieldset><legend>'+label+'</legend><div>'+materialOptions[key].map(code=>{
 const [name,color,texture]=swatches[code]??[code,'#d7cabe']
 const display=key==='floor'&&code==='oak'?'Дубовая доска':key==='wall'&&code==='stone'?'Серый камень':name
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
const narrow=window.matchMedia('(max-width: 1039px)')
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
  mounted=true;status.textContent=''
  performance.measure('gm:scene-init',{start,end:performance.now()})
 }catch(error){
  viewport.querySelector('.gm-stage')?.remove()
  status.textContent='Не удалось включить 3D. Можно продолжить в плане или расчёте.'
  launch.disabled=false;console.warn('3D unavailable',error)
 }finally{loading=false}
}
function switchView(view:View){
 if(view==='split'&&narrow.matches)view='scene'
 const old=workbench.dataset.view
 workbench.dataset.view=view
 planner.hidden=view==='scene';scene.hidden=view==='plan'
 for(const b of viewButtons)b.setAttribute('aria-pressed',String(b.dataset.gmView===view))
 if(view!=='plan')void open3D()
 if(old!==view)window.dispatchEvent(new CustomEvent('gm:studio-view',{detail:{view}}))
}
function fullScreen(active:boolean){
 if(full===active)return
 if(active){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden'}
 else {document.body.style.overflow=previousOverflow}
 full=active
 workbench.classList.toggle('is-fullscreen',active)
 expand.textContent=active?'Выйти из полного экрана':'На весь экран'
 expand.setAttribute('aria-pressed',String(active))
}
for(const btn of viewButtons)btn.addEventListener('click',()=>switchView(btn.dataset.gmView as View))
narrow.addEventListener('change',()=>{if(narrow.matches&&workbench.dataset.view==='split')switchView('scene')})
expand.addEventListener('click',()=>fullScreen(!full))
workbench.addEventListener('gm:studio-fullscreen',()=>fullScreen(!full))
price.closest('a')?.addEventListener('click',()=>fullScreen(false))
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!document.pointerLockElement)fullScreen(false)})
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
switchView('plan')
document.addEventListener('gm:choose-finish',event=>{
 const front=(event as CustomEvent<{front?:string}>).detail?.front
 if(front&&(materialOptions.front as readonly string[]).includes(front))store.edit(p=>{p.materials.front=front})
})
document.addEventListener('gm:choose-layout',event=>{
 const layout=(event as CustomEvent<{layout?:string}>).detail?.layout
 if(layout==='straight'||layout==='corner'||layout==='island'||layout==='u')chooseLayout(layout)
})
