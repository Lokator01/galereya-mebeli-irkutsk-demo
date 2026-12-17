import {createStore,materialOptions,type Project} from './core'
import {mountSite} from './site/index'
import {mountPlanner} from './planner/index'
import {mountLead} from './lead/index'
import './integration.css'

let storage:Storage|undefined
try{storage=window.localStorage}catch{}
const store=createStore(storage)
const root=document.querySelector<HTMLElement>('#app')!
const {planner,scene,lead}=mountSite(root)
mountPlanner(planner,store)
mountLead(lead,store)
document.addEventListener('gm:choose-finish',event=>{
  const front=(event as CustomEvent<{front?:string}>).detail?.front
  if(front&&(materialOptions.front as readonly string[]).includes(front))store.edit(p=>{p.materials.front=front})
})

type MatGroup=keyof Project['materials']
const groups:{key:MatGroup,label:string}[]=[{key:'front',label:'Фасады'},{key:'top',label:'Столешница'},{key:'handle',label:'Ручки'},{key:'floor',label:'Пол'},{key:'wall',label:'Стены'},{key:'light',label:'Свет'}]
const tones:Record<string,[string,string]>={oak:['Дуб','#956743'],graphite:['Графит','#383831'],milk:['Молочный','#e5dcc9'],olive:['Олива','#777963'],stone:['Камень','#8c8275'],walnut:['Орех','#594036'],chalk:['Мел','#eddfc7'],brass:['Латунь','#a88751'],black:['Чёрные','#242422'],steel:['Стальные','#aaa9a1'],tile:['Плитка','#8f8a82'],linen:['Лён','#d2c8b7'],warm:['Тёплый','#cc945a'],neutral:['Нейтральный','#fbedd6']}

document.addEventListener('gm:choose-layout',event=>{
  const layout=(event as CustomEvent<{layout?:string}>).detail?.layout
  if(layout==='straight'||layout==='corner'||layout==='island')store.preset(layout)
})
const box=document.createElement('div')
box.className='gm-design'
box.innerHTML='<div class="gm-design-head"><div><p>Ваша кухня</p><h3>Материалы в объёме</h3></div><a href="#lead">Посмотреть проект и расчёт</a></div><div class="gm-design-grid"><div class="gm-viewport"><div class="gm-start-view"><svg aria-hidden="true" viewBox="0 0 360 200"><path d="M56 77 179 28 303 78 179 127Z M56 77v52l123 53 124-53V78 M179 128v54 M92 94v51 M132 111v51 M219 110v55 M259 94v54 M109 56l122 51 M147 40l123 51" fill="none" stroke="currentColor" stroke-width="1"/></svg><button type="button" class="gm-launch">Открыть 3D</button><span>3D включается по кнопке. План и расчёт доступны без него.</span></div></div><div class="gm-swatches" aria-label="Материалы кухни"></div></div><p class="gm-viewport-status" role="status" aria-live="polite"></p>'
scene.append(box)
const palette=box.querySelector<HTMLElement>('.gm-swatches')!, viewport=box.querySelector<HTMLElement>('.gm-viewport')!, status=box.querySelector<HTMLElement>('.gm-viewport-status')!
palette.innerHTML=groups.map(({key,label})=>'<fieldset><legend>'+label+'</legend><div>'+materialOptions[key].map(code=>'<button type="button" data-material="'+key+'" data-code="'+code+'" aria-label="'+label+': '+tones[code][0]+'" title="'+tones[code][0]+'" style="--swatch:'+tones[code][1]+'"></button>').join('')+'</div></fieldset>').join('')
function markSwatches(p:Project){for(const b of palette.querySelectorAll<HTMLButtonElement>('button[data-material]')) b.setAttribute('aria-pressed',String(p.materials[b.dataset.material as MatGroup]===b.dataset.code))}
markSwatches(store.get());store.subscribe(markSwatches)
palette.addEventListener('click',ev=>{const target=ev.target instanceof Element?ev.target.closest<HTMLButtonElement>('button[data-material]'):null;if(!target)return;const group=target.dataset.material as MatGroup,code=target.dataset.code!;if((materialOptions[group] as readonly string[])?.includes(code))store.edit(state=>{state.materials[group]=code})})
const launch=viewport.querySelector<HTMLButtonElement>('.gm-launch')!
let loading=false
launch.addEventListener('click',async ()=>{
  if(loading) return
  loading=true;launch.disabled=true;status.textContent='Готовим сцену…'
  const start=performance.now()
  try{
    const module=await import('./scene/index')
    const stage=document.createElement('div');stage.className='gm-stage';viewport.append(stage);module.mountScene(stage,store)
    viewport.querySelector('.gm-start-view')?.remove()
    status.textContent=''
    performance.measure('gm:scene-init',{start,end:performance.now()})
  }catch(error){viewport.querySelector('.gm-stage')?.remove();status.textContent='Не удалось включить 3D. Можно продолжить в плане или расчёте.';launch.disabled=false;loading=false;console.warn('3D unavailable',error)}
})
