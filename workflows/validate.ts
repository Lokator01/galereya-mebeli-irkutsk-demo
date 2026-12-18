// Shared by the local bridge and the importable workflow. No outbound calls.
import type {Project} from '../src/core'
import {materialOptions,ROOM_MAX_SIDE} from '../src/core'
import {makeCard,choices,contactExample,sampleName,receipt} from '../src/lead/model'
type Obj=Record<string,unknown>
const object=(x:unknown):Obj=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('object');return x as Obj}
const exact=(x:unknown,keys:string[],extra:string[]=[]):Obj=>{const v=object(x);if(Object.keys(v).some(k=>!keys.includes(k)&&!extra.includes(k))||keys.some(k=>!Object.hasOwn(v,k)))throw Error('fields');return v}
const number=(n:unknown,min:number,max:number)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('number range');return n}
const one=<T extends string>(x:unknown,options:readonly T[])=>{if(typeof x!=='string'||!options.includes(x as T))throw Error('choice');return x as T}
const list=(x:unknown,max:number):unknown[]=>{if(!Array.isArray(x)||x.length>max)throw Error('list');return x}
const id=(x:unknown)=>{if(typeof x!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(x))throw Error('id');return x}
const canonical=(x:unknown):unknown=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):x
function project(raw:unknown):Project{
 const p=exact(raw,['layout','room','materials','items'],['softClose']),r=exact(p.room,['width','depth','height','openings']),m=exact(p.materials,Object.keys(materialOptions))
 const room={width:number(r.width,2,ROOM_MAX_SIDE),depth:number(r.depth,2,ROOM_MAX_SIDE),height:number(r.height,2.2,4.6),openings:list(r.openings,20).map((v)=>{
  const o=exact(v,['id','kind','wall','offset','width','height','sill'],['hinge','swing'])
  return {id:id(o.id),kind:one(o.kind,['window','door'] as const),wall:one(o.wall,['north','south','east','west'] as const),offset:number(o.offset,0,ROOM_MAX_SIDE),width:number(o.width,.35,ROOM_MAX_SIDE),height:number(o.height,.3,4.6),sill:number(o.sill,0,4.6),...(o.hinge===undefined?{}:{hinge:one(o.hinge,['left','right'] as const)}),...(o.swing===undefined?{}:{swing:one(o.swing,['in','out'] as const)})}
 })}
 const items=list(p.items,90).map(v=>{
  const i=exact(v,['id','kind','x','z','w','d','h','rotation'],['hinge','blind','anchorId','installation','cornerSink','sinkShape']),rotation=number(i.rotation,0,270);if(rotation%90!==0)throw Error('rotation');if(i.installation!==undefined&&i.kind!=='fridge')throw Error('installation');if(i.cornerSink!==undefined&&(i.kind!=='cornerBase'||i.cornerSink!==true||number(i.w,.22,3.2)<1.08||number(i.d,.2,2.2)<.52))throw Error('cornerSink');if(i.sinkShape!==undefined&&i.kind!=='sink'&&i.cornerSink!==true)throw Error('sinkShape')
  return {id:id(i.id),kind:one(i.kind,['base','upper','tall','sink','fridge','oven','island','table','chair','hood','lamp','cornerBase','dishwasher','microwave'] as const),x:number(i.x,0,room.width),z:number(i.z,0,room.depth),w:number(i.w,.22,3.2),d:number(i.d,.2,2.2),h:number(i.h,.18,4.6),rotation,...(i.cornerSink===true?{cornerSink:true as const}:{}),...(i.sinkShape===undefined?{}:{sinkShape:one(i.sinkShape,['round','rect'] as const)}),...(i.installation===undefined?{}:{installation:one(i.installation,['integrated','freestanding'] as const)}),...(i.hinge===undefined?{}:{hinge:one(i.hinge,['left','right'] as const)}),...(i.blind===undefined?{}:{blind:one(i.blind,['left','right'] as const)}),...(i.anchorId===undefined?{}:{anchorId:id(i.anchorId)})}
 })
 for(const os of [room.openings,items])if(new Set(os.map(x=>x.id)).size!==os.length)throw Error('duplicate component')
 for(const o of room.openings){const l=o.wall==='north'||o.wall==='south'?room.width:room.depth;if(o.offset-o.width/2<-.001||o.offset+o.width/2>l+.001||o.sill+o.height>room.height+.001)throw Error('opening outside room')}
 const materials=Object.fromEntries(Object.entries(materialOptions).map(([k,opts])=>[k,one(m[k],opts)])) as Project['materials']
 if(p.softClose!==undefined&&typeof p.softClose!=='boolean')throw Error('softClose')
 return {softClose:p.softClose as boolean,layout:one(p.layout,['straight','corner','u','island','custom'] as const),room,items,materials}
}
export function normalize(raw:unknown){
 const x=exact(raw,['request_id','created_at','contact_opt_in','project_config','estimate_type','estimate','attachments','contact','brief','source','sketch_svg'])
 if(typeof x.request_id!=='string'||!/^([a-f0-9]{8})-([a-f0-9]{4})-4([a-f0-9]{3})-[89ab]([a-f0-9]{3})-([a-f0-9]{12})$/i.test(x.request_id))throw Error('request_id')
 if(typeof x.created_at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x.created_at)||!Number.isFinite(Date.parse(x.created_at)))throw Error('created_at')
 if(x.contact_opt_in!==false||x.estimate_type!=='demo_range'||x.source!=='gallery-irkutsk-static-demo')throw Error('demo only')
 const c=exact(x.contact,['name','city','channel','value']),b=exact(x.brief,['reference','budget_rub','wish','comment']),a=list(x.attachments,1)
 if(c.value!==contactExample(one(c.channel,choices.channel)))throw Error('synthetic contact required')
 if(a.length){const file=exact(a[0],['kind','name','type']);if(file.kind!=='fixture'||file.name!==sampleName||file.type!=='image/png')throw Error('fixture metadata only')}
 const p=project(x.project_config),card=makeCard(p,{name:one(c.name,choices.name),channel:one(c.channel,choices.channel),city:one(c.city,choices.city),
 reference:one(b.reference,choices.reference),wish:one(b.wish,choices.wish),comment:one(b.comment,choices.comment),budget:b.budget_rub===null?null:number(b.budget_rub,1000,30e6),attached:a.length===1},x.request_id,x.created_at,p.softClose===undefined)
 if(JSON.stringify(canonical(card.estimate))!==JSON.stringify(canonical(x.estimate))||x.sketch_svg!==card.sketch_svg)throw Error('calculation or sketch mismatch')
 return {card,row:receipt(card).row,notification_preview:receipt(card).notification}
}

