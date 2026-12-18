import {furnishCorners} from './planner/fitted-corners.ts'
import {isOldFactory} from './planner/legacy-presets.ts'
import {blocksOpening} from './planner/clearance.ts'
export type Layout='straight'|'corner'|'u'|'island'|'custom'
export type Kind='base'|'upper'|'tall'|'sink'|'fridge'|'oven'|'island'|'table'|'chair'|'hood'|'lamp'|'cornerBase'|'dishwasher'|'microwave'
export type Item={id:string,kind:Kind,x:number,z:number,w:number,d:number,h:number,rotation:number,hinge?:'left'|'right',blind?:'left'|'right',anchorId?:string,installation?:'integrated'|'freestanding',cornerSink?:true,sinkShape?:'round'|'rect'}
export type Opening={id:string,kind:'window'|'door',wall:'north'|'east'|'south'|'west',offset:number,width:number,height:number,sill:number,swing?:'in'|'out',hinge?:'left'|'right'}
export const materialOptions={front:['oak','graphite','milk','olive','cream','clay','navy','ash','sage','aubergine'],top:['stone','walnut','chalk','travertine','terrazzo','basalt','sandstone','granite'],handle:['brass','black','steel','bronze'],floor:['oak','tile','walnut','limestone'],wall:['linen','stone','sage','clay'],light:['warm','neutral']} as const
export type Project={layout:Layout,softClose:boolean,room:{width:number,depth:number,height:number,openings:Opening[]},items:Item[],materials:{-readonly [K in keyof typeof materialOptions]:string}}
export type Store={get():Project,keepRoom():void,edit(fn:(draft:Project)=>void,origin?:'wall-resize'):void,subscribe(fn:(project:Project)=>void):()=>void,undo():void,redo():void,preset(layout:Layout,keepCurrentRoom?:boolean):string|undefined,reset():void}
const key='gm-projection-v1'
const layouts:Layout[]=['straight','corner','u','island','custom']
const kinds:Kind[]=['base','upper','tall','sink','fridge','oven','island','table','chair','hood','lamp','cornerBase','dishwasher','microwave']
const walls:Opening['wall'][]=['north','east','south','west']
const clamp=(v:unknown,lo:number,hi:number,fallback=lo)=>Math.max(lo,Math.min(hi,typeof v==='number'&&Number.isFinite(v)?v:fallback))
const rounded=(n:number)=>Math.round(n*1000)/1000
const copy=<T>(x:T):T=>JSON.parse(JSON.stringify(x))
const safeId=(v:unknown,fallback:string)=>typeof v==='string'&&/^[\w-]{1,60}$/u.test(v)?v:fallback
type Room=Project['room']
type Dimensions=Pick<Room,'width'|'depth'>
export const ROOM_MAX_SIDE=30
export const roomArea=(room:Dimensions)=>rounded(room.width*room.depth)
export function roomSizeForArea(room:Dimensions,m2:number):Dimensions {
  const ratio=clamp(room.width,2,ROOM_MAX_SIDE)/clamp(room.depth,2,ROOM_MAX_SIDE)
  const area=clamp(m2,4,ROOM_MAX_SIDE**2,roomArea(room))
  // Match the footprint even when keeping the exact aspect ratio would violate a wall limit.
  const width=clamp(Math.sqrt(area*ratio),Math.max(2,area/ROOM_MAX_SIDE),Math.min(ROOM_MAX_SIDE,area/2))
  return {width:rounded(width),depth:rounded(area/width)}
}
const minSize:Record<Layout,[number,number]>={custom:[2,2],straight:[2.42,2],corner:[2.15,2.2],u:[2.62,2.25],island:[3.8,3.55]}
export function presetProblem(layout:Layout,room:Dimensions):string|undefined {
  const [w,d]=minSize[layout]
  if(layout==='u'&&room.width>7)return 'Для готовой П-образной кухни расстояние между боковыми стенами должно быть не больше 7 м. В большей комнате можно собрать свой эскиз.'
  if(room.width<w||room.depth<d)return 'Для этой расстановки нужно не меньше '+w.toLocaleString('ru-RU')+' × '+d.toLocaleString('ru-RU')+' м с местом для прохода. Размеры комнаты оставлены без изменений.'
}
function sampleRoom(layout:Layout):Room {
  const width=layout==='island'?5.4:layout==='u'?4.8:4.6,depth=layout==='island'?4.7:4
  return {width,depth,height:2.8,openings:[
    {id:'win',kind:'window',wall:layout==='corner'?'north':'east',offset:layout==='corner'?1.10:Math.min(depth-1,2.95),width:layout==='corner'?1.18:1.55,height:1.25,sill:.95},
    {id:'entry',kind:'door',wall:'south',offset:layout==='corner'?1.85:layout==='u'?1.65:width-.67,width:.9,height:2.1,sill:0,hinge:'right',swing:'in'}
  ]}
}
const openingBlocked=(room:Room,i:Item)=>room.openings.some(o=>blocksOpening(room,i,o))
function furnish(layout:Layout,room:Room):Item[]{
  const {width:W,depth:D}=room,items:Item[]=[]
  const add=(id:string,kind:Kind,x:number,z:number,w=.6,d=.62,h=.91,rotation=0,more:Partial<Pick<Item,'hinge'|'blind'|'anchorId'>>={})=>{
    const i:Item={id,kind,x:rounded(x),z:rounded(z),w:rounded(w),d,h,rotation,...more};items.push(i);return i
  }
  if(layout==='custom')return items
  // Runs have real cabinet sizes. Large rooms do not get oversized appliances or ten-metre counters.
  const L=layout==='u'?W:Math.min(W,5.4)
  const start=(layout==='corner'||layout==='u')?W-L:Math.min(.5,(W-L)/2)
  // A single finished back line for every cabinet and both blind returns. No
  // arbitrary gap behind the corner or 12 cm empty slot beside the fridge.
  const scribe=.006
  const right=start+L-scribe, left=start+scribe, isU=layout==='u', isL=layout==='corner'
  const upper=(base:Item,id:string,kind:'upper'|'microwave'|'hood'='upper')=>{
    const inset=(base.d-.36)/2
    const x=base.x+(base.rotation===90?inset:base.rotation===270?-inset:0)
    const z=base.z+(base.rotation===0?-inset:base.rotation===180?inset:0)
    const item=add(id,kind,x,z,kind==='microwave'?.58:base.w,.36,kind==='upper'?.65:kind==='hood'?.27:.45,base.rotation,
      kind==='hood'?{}:{hinge:base.hinge??'left'})
    // A window can replace the wall storage but cannot be hidden behind it.
    if(openingBlocked(room,item))items.pop()
  }
  let x=left
  const north=(id:string,k:Kind,w:number,opt:Partial<Item>={})=>{
    const d=k==='fridge'?.70:.62,i=add(id,k,x+w/2,scribe+d/2,w,d,k==='fridge'?1.98:.91,0,opt);x+=w;return i
  }
  const cabinets=(span:number,name:string)=>{
    const count=Math.max(1,Math.ceil(span/.88));if(span<.22)return
    for(let n=0;n<count;n++)north(n===0?name:name+'-'+n,'base',span/count)
  }
  if(layout==='corner'||layout==='u'){
    items.push(...furnishCorners(layout,room))
  }else{
    const fridgeW=.64,available=right-x-fridgeW, dw=available>=2.25
    const sinkW=Math.min(.76,available-(dw?.6:0)-.60-.35)
    // With no spacer, hinge the door on the aisle side. The handle must
    // not enter the side wall when the door reaches ninety degrees.
    north('fridge','fridge',fridgeW,{hinge:'right'})
    if(dw)north('dishwasher','dishwasher',.60)
    const sink=north('sink','sink',sinkW,{hinge:'right'})
    const prep=available-(dw?.60:0)-sinkW-.60
    // On a straight wall leave some worktop beyond the hob.
    const landing=prep>=.9?Math.min(.65,prep-.48):0
    cabinets(prep-landing,'base-a')
    const o=north('oven','oven',.60);upper(o,'hood','hood')
    if(landing)cabinets(landing,'base-b')
    const base=items.find(i=>i.id==='base-a');if(base)upper(base,'upper-a')
    upper(sink,'upper-b')
    const mf=items.find(i=>i.kind==='dishwasher'||i.id==='base-b')
    if(mf)upper(mf,'microwave','microwave')
  }
  if(layout==='island'){
    const w=Math.min(1.84,W-2.0),d=.86,x=start+L*.48,z=Math.min(2.10,D-.92-d/2)
    add('island','island',x,z,w,d,.91)
    add('island-lamp','lamp',x,z,.56,.45,.76,0,{anchorId:'island'})
  }
  const dining=layout==='island'?W>=5.2&&D>=4.65:W>=3.85&&D>=3.8
  if(dining){
    const tx=layout==='island'?start+1.65:isL?start+L*.32:isU?start+L*.57:Math.min(W*.48,2.4)
    const tz=layout==='island'?Math.min(D-.51,3.98):Math.min(D-.83,2.92)
    const along=layout==='island',dx=along?.84:0,dz=along?0:.57
    const chairs=[add('table','table',tx,tz,1.12,.66,.76),add('chair-a','chair',tx-dx,tz-dz,.44,.44,.85,along?270:0),add('chair-b','chair',tx+dx,tz+dz,.44,.44,.85,along?90:180)]
    const obstacles=items.slice(0,-3).filter(i=>!['upper','microwave','hood','lamp'].includes(i.kind))
    const rect=(i:Item)=>i.rotation%180!==0?[i.d,i.w]:[i.w,i.d]
    const origins=chairs.map(({x,z})=>({x,z}))
    const fits=(sx:number,sz:number)=>{
      for(const [j,i] of chairs.entries()){
        i.x=rounded(origins[j].x+sx);i.z=rounded(origins[j].z+sz)
        const [w,d]=rect(i)
        if(i.x<w/2+.09||i.z<d/2+.09||i.x+w/2>W-.09||i.z+d/2>D-.09||openingBlocked(room,i))return false
        if(obstacles.some(other=>{const [ow,od]=rect(other)
          const reach=other.kind==='fridge'?other.w+.08:.36
          return Math.abs(i.x-other.x)<(w+ow)/2+reach && Math.abs(i.z-other.z)<(d+od)/2+reach
        }))return false
      }
      return true
    }
    const shifts=[[0,0],[-.35,0],[.35,0],[0,.35],[0,-.35],[-.7,0],[.7,0],[-.5,.25],[.5,.25]]
    if(!shifts.some(([dx,dz])=>fits(dx,dz)))items.splice(-3)
  }
  return items
}
// If a measured opening blocks a return, try the mirrored installation instead of moving a door,
// shrinking a fridge or silently placing a tall cabinet over glazing.
function fittedLayout(layout:Layout,r:Room):Item[]|undefined {
  const opposite=(a:'left'|'right')=>a==='left'?'right':'left'
  for(const [mx,mz] of [[false,false],[true,false],[false,true],[true,true]]){
    const mirrored:Room={...r,openings:r.openings.map(o=>{
      const h=o.wall==='north'||o.wall==='south'
      const wall=(h&&mz)?(o.wall==='north'?'south':'north'):(!h&&mx)?(o.wall==='east'?'west':'east'):o.wall
      return {...o,wall,...(o.kind==='door'&&(h?mx:mz)?{hinge:opposite(o.hinge??'left')}:{ }),offset:(h&&mx)?r.width-o.offset:(!h&&mz)?r.depth-o.offset:o.offset}
    })}
    const items=furnish(layout,mirrored)
    if(items.some(i=>openingBlocked(mirrored,i)))continue
    for(const i of items){
      if(mx){i.x=rounded(r.width-i.x);i.rotation=(360-i.rotation)%360}
      if(mz){i.z=rounded(r.depth-i.z);i.rotation=(180-i.rotation+360)%360}
      if(mx!==mz){if(i.blind)i.blind=opposite(i.blind);if(i.hinge)i.hinge=opposite(i.hinge)}
    }
    return items
  }
}
export function makeProject(layout:Layout='corner'):Project {
  const room=sampleRoom(layout)
  return {layout,softClose:true,room,items:furnish(layout,room),materials:{front:'graphite',top:'stone',handle:'brass',floor:'oak',wall:'linen',light:'warm'}}
}

export function fitProject(d:Project):Project {
  const layout=layouts.includes(d.layout)?d.layout:'corner'
  const p:Project={layout,softClose:d.softClose!==false,room:sampleRoom(layout),items:[],materials:{front:'graphite',top:'stone',handle:'brass',floor:'oak',wall:'linen',light:'warm'}}
  const src=d.room??p.room
  const width=clamp(src.width,2,ROOM_MAX_SIDE,p.room.width),depth=clamp(src.depth,2,ROOM_MAX_SIDE,p.room.depth),height=clamp(src.height,2.2,4.6,p.room.height)
  p.room={width,depth,height,openings:[]}
  const ids=new Set<string>()
  for(const [i,o] of (Array.isArray(src.openings)?src.openings.slice(0,20):[]).entries()){
    if(!o||!walls.includes(o.wall)||!['window','door'].includes(o.kind)) continue
    const l=o.wall==='north'||o.wall==='south'?width:depth
    let id=safeId(o.id,'opening-'+i)
    if(ids.has(id)) id='opening-'+i+'-'+id
    ids.add(id)
    const w=clamp(o.width,.35,l-.2,.9),sill=o.kind==='door'?0:clamp(o.sill,.1,height-.36,.85),h=clamp(o.height,.3,height-sill-.03,1)
    p.room.openings.push({id,kind:o.kind,wall:o.wall,width:rounded(w),height:rounded(h),sill:rounded(sill),offset:rounded(clamp(o.offset,w/2+.03,l-w/2-.03,l/2)),...(o.kind==='door'?{hinge:o.hinge==='right'?'right':'left',swing:o.swing==='out'?'out':'in'}:{})})
  }
  p.items=[];ids.clear()
  for(const [i,it] of (Array.isArray(d.items)?d.items.slice(0,90):[]).entries()){
    if(!it||!kinds.includes(it.kind))continue
    let id=safeId(it.id,'item-'+i)
    if(ids.has(id)) id='item-'+i+'-'+id
    ids.add(id)
    const rotation=((Math.round(clamp(it.rotation,-3600,3600,0)/90)*90%360)+360)%360, turn=rotation%180!==0
    const upperCorner=it.kind==='upper'&&(it.blind==='left'||it.blind==='right')
    const w=clamp(it.w,upperCorner?.43:.22,Math.min(3.2,(turn?depth:width)-.02),.6)
    const dp=clamp(it.d,upperCorner?.43:.2,Math.min(2.2,(turn?width:depth)-.02),.62)
    const hw=(turn?dp:w)/2, hd=(turn?w:dp)/2
    const cornerSink=it.kind==='cornerBase'&&it.cornerSink===true&&w>=1.08&&dp>=.52
    const sinkShape=(it.kind==='sink'||cornerSink)&&(it.sinkShape==='round'||it.sinkShape==='rect')?it.sinkShape:undefined
    p.items.push({id,kind:it.kind,w:rounded(w),d:rounded(dp),h:rounded(clamp(it.h,.18,height-.08,.91)),rotation,...(it.hinge==='left'||it.hinge==='right'?{hinge:it.hinge}:{}),...(it.kind==='fridge'&&it.installation?{installation:it.installation==='integrated'?'integrated' as const:'freestanding' as const}:{}),...(it.kind==='cornerBase'||it.kind==='upper'&&(it.blind==='left'||it.blind==='right')?{blind:it.blind==='left'?'left':'right'}:{}),...(cornerSink?{cornerSink:true as const}:{}),...(sinkShape?{sinkShape}:{}),...(it.kind==='lamp'&&it.anchorId&&safeId(it.anchorId,'')?{anchorId:it.anchorId}:{}),x:rounded(clamp(it.x,hw,width-hw,width/2)),z:rounded(clamp(it.z,hd,depth-hd,depth/2))})
  }
  for(const lamp of p.items){
    if(lamp.kind!=='lamp'||!lamp.anchorId)continue
    const island=p.items.find(i=>i.id===lamp.anchorId&&i.kind==='island')
    if(island){
      const turn=lamp.rotation%180!==0,hw=(turn?lamp.d:lamp.w)/2,hd=(turn?lamp.w:lamp.d)/2
      lamp.x=rounded(clamp(island.x,hw,width-hw));lamp.z=rounded(clamp(island.z,hd,depth-hd))
    }else delete lamp.anchorId
  }
  for(const k of Object.keys(materialOptions) as (keyof Project['materials'])[]){
    const candidate=d.materials?.[k]
    if(typeof candidate==='string' && (materialOptions[k] as readonly string[]).includes(candidate)) p.materials[k]=candidate
  }
  return p
}

export function changeCornerSink(project:Project,id:string):string|undefined {
  const target=project.items.find(i=>i.id===id&&i.kind==='cornerBase')
  if(!target)return 'Выберите нижнюю угловую тумбу.'
  if(target.cornerSink){delete target.cornerSink;delete target.sinkShape;return}
  if(target.w<1.08||target.d<.52)return 'Для угловой мойки нужна тумба шириной от 108 и глубиной от 52 см.'
  if(project.room.openings.some(o=>blocksOpening(project.room,{...target,h:target.h+.27},o)))return 'Проём мешает установить угловую мойку здесь. Передвиньте тумбу или проём.'
  const previousCorner=project.items.find(i=>i.kind==='cornerBase'&&i.cornerSink)
  const previous=previousCorner??project.items.find(i=>i.kind==='sink')
  if(previous){
    if(previous.sinkShape)target.sinkShape=previous.sinkShape
    delete previous.sinkShape
    if(previousCorner)delete previousCorner.cornerSink
    else previous.kind='base'
  }
  target.cornerSink=true
}

export function createStore(storage?:Pick<Storage,'getItem'|'setItem'>):Store {
  let value=fitProject(makeProject()),undo:Project[]=[],redo:Project[]=[]
  const subscribers=new Set<(p:Project)=>void>(),measured=new WeakSet<Project>()
  const measureKey=key+'-measured-room'
  const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
  try {
    const raw=storage?.getItem(key)
    if(raw&&raw.length<400000){
      const parsed=JSON.parse(raw)
      if(parsed&&parsed.room&&Array.isArray(parsed.items)){
        const locked=storage?.getItem(measureKey)==='1'
        // Compare the unmodified payload before sanitizing or defaulting any field.
        // Archives and hand-edited drafts are never rewritten on load.
        const oldFactory=!locked&&isOldFactory(parsed)
        value=fitProject(oldFactory?makeProject(parsed.layout):parsed)
        if(typeof parsed.softClose!=='boolean'&&storage?.getItem('gm-3d-soft-close')==='off')value.softClose=false
        if(oldFactory)storage?.setItem(key,JSON.stringify(value))
        // Store UI intent separately: archives and downloaded project cards remain plain projects.
        if(storage?.getItem(measureKey)==='1'||!same(value.room,fitProject(makeProject(value.layout)).room))measured.add(value)
      }
    }
  } catch {/* local storage can be disabled */}
  const persist=()=>{
    try{storage?.setItem(measureKey,measured.has(value)?'1':'0');storage?.setItem(key,JSON.stringify(value))}catch{}
    for(const fn of subscribers){try{fn(copy(value))}catch(error){console.error(error)}}
  }
  function commit(draft:Project,locked:boolean) {
    const next=fitProject(draft)
    if(same(next,value)&&locked===measured.has(value))return
    if(locked)measured.add(next)
    undo.push(value);if(undo.length>60)undo.shift()
    value=next;redo=[];persist()
  }
  return {
    get:()=>copy(value),
    keepRoom(){if(!measured.has(value)){measured.add(value);persist()}},
    edit(fn,origin){
      const next=copy(value);fn(next)
      const resized=value.room.width!==next.room.width||value.room.depth!==next.room.depth
      for(const lamp of next.items){if(!lamp.anchorId)continue
        const old=value.items.find(i=>i.id===lamp.id),anchor=next.items.find(i=>i.id===lamp.anchorId)
        if(old&&anchor&&!resized&&(old.x!==lamp.x||old.z!==lamp.z)&&(anchor.x!==lamp.x||anchor.z!==lamp.z))delete lamp.anchorId
      }
      if(resized&&next.layout===value.layout&&value.layout!=='custom'){
        // Refurnish only an untouched preset. Preserve hand-positioned furniture; resizing then
        // does no more than keep objects inside the room, with the editor showing conflicts.
        const oldPlan=fittedLayout(value.layout,value.room)
        const oldFurniture=oldPlan&&fitProject({...value,items:oldPlan}).items
        const expected=fitProject({...next,items:value.items}).items,edited=fitProject(next)
        // Fridge installation changes its finish, not its position.
        const footprints=(items:Item[])=>items.map(({installation:_,...rest})=>rest)
        if(oldFurniture&&same(footprints(value.items),footprints(oldFurniture))&&(origin==='wall-resize'||same(edited.items,expected))&&!presetProblem(next.layout,edited.room)){
          const arranged=fittedLayout(next.layout,edited.room)
          if(arranged){
            const prior=value.items.find(i=>i.kind==='fridge'),fridge=arranged.find(i=>i.kind==='fridge')
            if(prior?.installation&&fridge)fridge.installation=prior.installation
            next.items=arranged
          }
        }
      }
      commit(next,measured.has(value)||!same(value.room,next.room))
    },
    subscribe(fn){subscribers.add(fn);return ()=>{subscribers.delete(fn)}},
    undo(){const p=undo.pop();if(p){redo.push(value);value=p;persist()}},
    redo(){const p=redo.pop();if(p){undo.push(value);value=p;persist()}},
    preset(layout,keepCurrentRoom=false){
      const p=makeProject(layout),locked=measured.has(value)
      if(locked||keepCurrentRoom){
        const message=presetProblem(layout,value.room);if(message)return message
        p.room=copy(value.room);const arranged=fittedLayout(layout,p.room)
        if(!arranged)return 'Здесь мебель перекроет дверь или окно. Переместите проём либо выберите другую форму. Ваш эскиз сохранён.'
        p.items=arranged
      }
      p.materials=copy(value.materials);p.softClose=value.softClose;commit(p,locked)
    },
    reset(){commit(makeProject(),false)}
  }
}
