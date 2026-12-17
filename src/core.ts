export type Layout='straight'|'corner'|'u'|'island'|'custom'
export type Kind='base'|'upper'|'tall'|'sink'|'fridge'|'oven'|'island'|'table'|'chair'|'hood'|'lamp'
export type Item={id:string,kind:Kind,x:number,z:number,w:number,d:number,h:number,rotation:number}
export type Opening={id:string,kind:'window'|'door',wall:'north'|'east'|'south'|'west',offset:number,width:number,height:number,sill:number}
export const materialOptions={front:['oak','graphite','milk','olive'],top:['stone','walnut','chalk'],handle:['brass','black','steel'],floor:['oak','tile'],wall:['linen','stone'],light:['warm','neutral']} as const
export type Project={layout:Layout,room:{width:number,depth:number,height:number,openings:Opening[]},items:Item[],materials:{-readonly [K in keyof typeof materialOptions]:string}}
export type Store={get():Project,edit(fn:(draft:Project)=>void):void,subscribe(fn:(project:Project)=>void):()=>void,undo():void,redo():void,preset(layout:Layout):void,reset():void}
const key='gm-projection-v1'
const layouts:Layout[]=['straight','corner','u','island','custom']
const kinds:Kind[]=['base','upper','tall','sink','fridge','oven','island','table','chair','hood','lamp']
const walls:Opening['wall'][]=['north','east','south','west']
const clamp=(v:unknown,lo:number,hi:number,fallback=lo)=>Math.max(lo,Math.min(hi,typeof v==='number'&&Number.isFinite(v)?v:fallback))
const rounded=(n:number)=>Math.round(n*1000)/1000
const copy=<T>(x:T):T=>JSON.parse(JSON.stringify(x))
const safeId=(v:unknown,fallback:string)=>typeof v==='string'&&/^[\w-]{1,60}$/u.test(v)?v:fallback
export function makeProject(layout:Layout='corner'):Project {
  const width=layout==='island'?5.4:layout==='u'?4.8:4.6,depth=layout==='island'?4.7:4, height=2.8
  const items:Item[]=[]
  const add=(id:string,kind:Kind,x:number,z:number,w=.6,d=.62,h=.91,rotation=0)=>items.push({id,kind,x,z,w,d,h,rotation})
  if(layout!=='custom'){
    add('fridge','fridge',.53,.39,.66,.72,1.98)
    add('base-a','base',1.22,.33,.7)
    add('sink','sink',1.92,.33,.7)
    add('oven','oven',2.62,.33,.7)
    add('base-b','base',3.31,.33,.68)
    add('upper-a','upper',1.23,.20,.71,.36,.67)
    add('upper-b','upper',1.94,.20,.7,.36,.67)
    add('hood','hood',2.62,.20,.64,.34,.27)
    add('upper-c','upper',3.31,.20,.68,.36,.67)
    if(layout==='corner'||layout==='u'){
      add('corner-end','base',width-.41,.42,.8,.8)
      add('return-a','base',width-.33,1.19,.72,.62,.91,90)
      add('return-b','base',width-.33,1.91,.72,.62,.91,90)
      add('return-upper','upper',width-.20,1.19,.72,.36,.67,90)
    }
    if(layout==='u'){
      add('return-west','base',.33,1.22,.7,.62,.91,270)
      add('return-west-2','tall',.34,1.91,.64,.64,2.1,270)
    }
    if(layout==='island'){
      add('island','island',2.8,2.02,1.84,.92,.92)
      add('island-lamp','lamp',2.8,2.02,.58,.45,.34)
    }
    const tx=layout==='island'?3.73:2.05,tz=layout==='island'?3.57:2.96
    add('table','table',tx,tz,1.12,.66,.76)
    add('chair-a','chair',tx,tz-.58,.44,.44,.85)
    add('chair-b','chair',tx,tz+.58,.44,.44,.85,180)
  }
  return {layout,room:{width,depth,height,openings:[{id:'win',kind:'window',wall:'east',offset:Math.min(depth-1,2.95),width:1.55,height:1.25,sill:.95},{id:'entry',kind:'door',wall:'south',offset:width-.67,width:.9,height:2.1,sill:0}]},items,materials:{front:'graphite',top:'stone',handle:'brass',floor:'oak',wall:'linen',light:'warm'}}
}

export function fitProject(d:Project):Project {
  const p=makeProject(layouts.includes(d.layout)?d.layout:'corner')
  const src=d.room??p.room
  const width=clamp(src.width,2,12,p.room.width),depth=clamp(src.depth,2,12,p.room.depth),height=clamp(src.height,2.2,4.6,p.room.height)
  p.room={width,depth,height,openings:[]}
  const ids=new Set<string>()
  for(const [i,o] of (Array.isArray(src.openings)?src.openings.slice(0,20):[]).entries()){
    if(!o||!walls.includes(o.wall)||!['window','door'].includes(o.kind)) continue
    const l=o.wall==='north'||o.wall==='south'?width:depth
    let id=safeId(o.id,'opening-'+i)
    if(ids.has(id)) id='opening-'+i+'-'+id
    ids.add(id)
    const w=clamp(o.width,.35,l-.2,.9),sill=o.kind==='door'?0:clamp(o.sill,.1,height-.36,.85),h=clamp(o.height,.3,height-sill-.03,1)
    p.room.openings.push({id,kind:o.kind,wall:o.wall,width:rounded(w),height:rounded(h),sill:rounded(sill),offset:rounded(clamp(o.offset,w/2+.03,l-w/2-.03,l/2))})
  }
  p.items=[];ids.clear()
  for(const [i,it] of (Array.isArray(d.items)?d.items.slice(0,90):[]).entries()){
    if(!it||!kinds.includes(it.kind))continue
    let id=safeId(it.id,'item-'+i)
    if(ids.has(id)) id='item-'+i+'-'+id
    ids.add(id)
    const rotation=((Math.round(clamp(it.rotation,-3600,3600,0)/90)*90%360)+360)%360, turn=rotation%180!==0
    const w=clamp(it.w,.22,Math.min(3.2,(turn?depth:width)-.02),.6)
    const dp=clamp(it.d,.2,Math.min(2.2,(turn?width:depth)-.02),.62)
    const hw=(turn?dp:w)/2, hd=(turn?w:dp)/2
    p.items.push({id,kind:it.kind,w:rounded(w),d:rounded(dp),h:rounded(clamp(it.h,.18,height-.08,.91)),rotation,x:rounded(clamp(it.x,hw,width-hw,width/2)),z:rounded(clamp(it.z,hd,depth-hd,depth/2))})
  }
  for(const k of Object.keys(materialOptions) as (keyof Project['materials'])[]){
    const candidate=d.materials?.[k]
    if(typeof candidate==='string' && (materialOptions[k] as readonly string[]).includes(candidate)) p.materials[k]=candidate
  }
  return p
}

export function createStore(storage?:Pick<Storage,'getItem'|'setItem'>):Store {
  let value=makeProject(), undo:Project[]=[],redo:Project[]=[],subs=new Set<(p:Project)=>void>()
  try{const raw=storage?.getItem(key);if(raw&&raw.length<400000){const parsed=JSON.parse(raw);if(parsed&&parsed.room&&Array.isArray(parsed.items))value=fitProject(parsed)}}catch{/* local storage can be disabled */}
  const persist=()=>{try{storage?.setItem(key,JSON.stringify(value))}catch{}; for(const fn of subs){try{fn(copy(value))}catch(error){console.error(error)}}}
  function commit(p:Project){const next=fitProject(p);if(JSON.stringify(next)===JSON.stringify(value))return;undo.push(value);if(undo.length>60)undo.shift();value=next;redo=[];persist()}
  return {get:()=>copy(value),edit(fn){const next=copy(value);fn(next);commit(next)},subscribe(fn){subs.add(fn);return ()=>{subs.delete(fn)}},undo(){const p=undo.pop();if(p){redo.push(value);value=p;persist()}},redo(){const p=redo.pop();if(p){undo.push(value);value=p;persist()}},preset(layout){const p=makeProject(layout);p.materials=copy(value.materials);commit(p)},reset(){commit(makeProject())}}
}
