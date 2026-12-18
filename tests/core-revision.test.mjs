import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createStore,makeProject,fitProject,roomArea,roomSizeForArea,ROOM_MAX_SIDE,changeCornerSink} from '../src/core.ts'
import {issues} from '../src/planner/geometry.ts'
import {junctions} from '../src/planner/junctions.ts'

const eps=.003
const by=(p,id)=>p.items.find(i=>i.id===id)
const near=(x,y,n=eps)=>assert.ok(Math.abs(x-y)<=n,`${x} ≠ ${y}`)
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}}
const box=i=>{const turn=i.rotation%180!==0,w=turn?i.d:i.w,d=turn?i.w:i.d;return {l:i.x-w/2,r:i.x+w/2,t:i.z-d/2,b:i.z+d/2}}
const high=i=>['upper','microwave','hood','lamp'].includes(i.kind)

test('blind corners connect both worktop runs through their measured corner post; opening half faces the accessible aisle',()=>{
 for(const layout of ['corner','u']){
  const p=makeProject(layout),cs=p.items.filter(i=>i.kind==='cornerBase')
  assert.equal(cs.length,layout==='u'?2:1)
  for(const c of cs){
   const b=box(c),side=c.blind==='right'?'east':'west',wall=side==='east'?90:270
   const post=junctions(p).find(j=>j.corner.id===c.id);assert.ok(post,side);near(post.d,.052);const other=post.neighbor;assert.equal(other.rotation,wall);near(box(other).t-b.b,post.d)
   assert.ok(other,side);const ret=box(other)
   near(side==='east'?b.r:b.l,side==='east'?ret.r:ret.l)
   assert.ok(c.w>.94);assert.notEqual(c.hinge,c.blind)
   // .70m is fixed on the blind side, clearing the return's .62m body plus pulls.
   assert.ok(.70-other.d>.055)
   const linked=p.items.some(i=>i.id!==c.id&&i.rotation===0&&!high(i)&&Math.abs(i.z-c.z)<eps&&
    (Math.abs(box(i).r-b.l)<eps||Math.abs(box(i).l-b.r)<eps))
   assert.ok(linked,'there is a real adjacent counter, not a decorative corner box')
  }
 }
})
test('fridge has unobstructed door travel and island has a walkable service aisle',()=>{
 for(const l of ['straight','corner','u','island']){
  const p=makeProject(l),f=by(p,'fridge'),front=f.rotation*Math.PI/180
  // Sample the swinging outer panel from closed to fully open against the actual box footprints.
  const s=f.hinge==='right'?-1:1, pivot=-s*(f.w/2-.006),points=[]
  for(let degree=2;degree<=90;degree+=2){const a=degree*Math.PI/180
   for(let r=0;r<=f.w-.012;r+=.015){const localX=pivot+s*r*Math.cos(a),localZ=f.d/2+.015+r*Math.sin(a)
    points.push([f.x+localX*Math.cos(front)-localZ*Math.sin(front),f.z+localX*Math.sin(front)+localZ*Math.cos(front)])}
  }
  for(const [x,z] of points){assert.ok(x>=0&&x<=p.room.width&&z>=0&&z<=p.room.depth,'fridge meets wall')
   for(const i of p.items){if(i.id===f.id||high(i))continue;const b=box(i);assert.ok(!(x>b.l+.002&&x<b.r-.002&&z>b.t+.002&&z<b.b-.002),l+': fridge hits '+i.id)}
  }
  if(l==='island'){const I=box(by(p,'island'));assert.ok(I.t-box(by(p,'sink')).b>=1)
   const f=by(p,'island-lamp');assert.deepEqual([f.x,f.z,f.anchorId],[by(p,'island').x,by(p,'island').z,'island'])
   for(const i of p.items.filter(i=>['table','chair'].includes(i.kind)))assert.ok(box(i).t-I.b>.9)
  }
 }
})
test('area entered before selecting U is retained across preset, history and reload',()=>{
 const mem=storage(),s=createStore(mem);s.edit(p=>Object.assign(p.room,roomSizeForArea(p.room,8)))
 const before=s.get(),dims=before.room;assert.equal(s.preset('u'),undefined)
 assert.deepEqual(s.get().room,dims);near(roomArea(dims),8,.005)
 assert.equal(by(s.get(),'fridge').rotation,270);assert.deepEqual(issues(s.get()),[])
 s.undo();assert.deepEqual(s.get(),before);s.redo();assert.deepEqual(createStore(mem).get(),s.get())
 assert.match(s.preset('island'),/не меньше/);assert.equal(s.get().layout,'u')
})
test('practical layout across measured dimensions: no overlap, no squashed fridge, no reset to a demo room',()=>{
 let applied=0
 for(const width of [2.4,2.62,2.9,3.2,3.6,3.65,3.8,4.0,4.2,5.2,5.6,6.8,8,15,30])for(const depth of [2.2,2.25,2.4,2.64,2.9,3,3.55,3.65,3.8,4.65,6,9,30])for(const l of ['straight','corner','u','island']){
  const s=createStore();s.edit(p=>Object.assign(p.room,{width,depth}));if(s.preset(l))continue
  const p=s.get();assert.equal(p.room.width,width);assert.equal(p.room.depth,depth)
  assert.deepEqual(issues(p),[],width+' × '+depth+' '+l);assert.ok(by(p,'fridge').w>=.6);applied++
 }
 assert.ok(applied>500)
 for(const target of [4,8,22,300,900]){const n=roomSizeForArea({width:29,depth:2.1},target);near(roomArea(n),target,.022);assert.ok(n.width<=ROOM_MAX_SIDE&&n.depth>=2)}
})
test('attached light follows its island, can detach and remembers detached pose',()=>{
 const m=storage(),s=createStore(m);s.preset('island');s.edit(p=>by(p,'island').x+=.43)
 near(by(s.get(),'island-lamp').x,by(s.get(),'island').x)
 s.edit(p=>by(p,'island-lamp').z+=.51);const fixed=by(s.get(),'island-lamp')
 assert.equal(fixed.anchorId,undefined);s.edit(p=>by(p,'island').z+=.26);assert.deepEqual(by(s.get(),'island-lamp'),fixed);assert.deepEqual(by(createStore(m).get(),'island-lamp'),fixed)
 s.undo();s.undo();assert.equal(by(s.get(),'island-lamp').anchorId,'island')
})
test('old projects hydrate without initialising a new kitchen; new doors, finishes, and added appliances round-trip',()=>{
 const mem=storage(),p=makeProject('straight')
 p.items=p.items.filter(i=>!['microwave','dishwasher'].includes(i.kind));p.items[0].x+=.21
 delete p.items[0].hinge;delete p.room.openings[1].swing;delete p.room.openings[1].hinge
 mem.setItem('gm-projection-v1',JSON.stringify(p));const s=createStore(mem)
 assert.equal(s.get().items.length,p.items.length);near(s.get().items[0].x,p.items[0].x)
 assert.equal(s.get().room.openings[1].swing,'in');assert.equal(s.get().room.openings[1].hinge,'left')
 s.edit(p=>{p.room.openings[1].hinge='right';p.room.openings[1].swing='out';p.materials.front='ash';p.materials.top='terrazzo';p.materials.handle='bronze';p.items.push({...by(makeProject(),'microwave'),id:'micro-added'})})
 assert.deepEqual(createStore(mem).get(),s.get())
 const bad=s.get();bad.room.openings[1].hinge='xxx';bad.room.openings[1].swing='none';assert.equal(fitProject(bad).room.openings[1].swing,'in')
})
test('explicitly keeping the initial room before switching layouts also works after reload',()=>{
 const m=storage(),s=createStore(m);s.keepRoom();const reloaded=createStore(m);const r=reloaded.get().room
 assert.equal(reloaded.preset('u'),undefined);assert.deepEqual(reloaded.get().room,r)
})
test('area change refits an unedited design immediately, but never replaces hand-arranged furniture',()=>{
 const s=createStore();s.edit(p=>Object.assign(p.room,roomSizeForArea(p.room,8)))
 assert.deepEqual(issues(s.get()),[])
 const a=s.get(),sink=by(a,'sink');s.edit(p=>by(p,'sink').z+=.1)
 s.edit(p=>{p.room.depth+=2});near(by(s.get(),'sink').z,sink.z+.1)
})

test('door sector tests the full travel, direction, hinge side and selected opening; window sill is not a low obstacle',()=>{
 const p=makeProject('custom');p.room.openings=[{id:'door',kind:'door',wall:'north',offset:2,width:1,height:2.1,sill:0,swing:'in',hinge:'left'}]
 p.items=[{id:'end',kind:'table',w:.22,d:.20,h:.75,x:1.65,z:.93,rotation:0}]
 assert.equal(issues(p,'door').length,1,'83cm from wall: old 75cm box missed swept leaf')
 p.room.openings[0].hinge='right';assert.equal(issues(p,'door').length,0,'outside round sweep on opposite hinge')
 p.room.openings[0].hinge='left';p.room.openings[0].swing='out';assert.equal(issues(p,'door').length,0)
 p.items[0].z=.42;assert.equal(issues(p).length,1,'outward swing must still leave approach room')
 p.room.openings[0]={...p.room.openings[0],kind:'window',sill:.95,height:1.2};p.items[0].z=.1;assert.equal(issues(p).length,0)
})

test('left-wall resize reflows both corners without opening a side gap, retaining integrated fridge and one undo',()=>{
 const s=createStore(storage());s.preset('u')
 s.edit(p=>{by(p,'fridge').installation='integrated'})
 const p=s.get()
 s.edit(d=>{d.room.width+=.45;for(const i of d.items)i.x+=.45;for(const o of d.room.openings)if(['north','south'].includes(o.wall))o.offset+=.45},'wall-resize')
 const result=s.get();assert.deepEqual(issues(result),[]);near(box(by(result,'corner-west')).l,.006)
 near(box(by(result,'corner-end')).r,result.room.width-.006);assert.equal(by(result,'fridge').installation,'integrated')
 s.undo();assert.deepEqual(s.get(),p)
})

test('shift dining away from a measured door rather than discard a whole table set',()=>{
 const s=createStore();s.preset('corner');s.edit(p=>{p.room.openings=p.room.openings.filter(o=>o.kind==='door');p.room.openings[0].offset=2.25})
 const door=s.get().room.openings[0]
 assert.equal(s.preset('corner'),undefined)
 const p=s.get();assert.deepEqual(p.room.openings[0],door);assert.equal(p.items.filter(i=>i.kind==='chair').length,2)
 assert.deepEqual(issues(p),[])
})

test('reapply a saved preset only by explicit command; keeps measured dimensions, openings, finishes and one undo',()=>{
 const m=storage(),live=createStore(m)
 live.edit(p=>{p.room.depth=4.2;p.room.openings[0].offset=2.8;p.materials.front='sage';p.items.find(i=>i.kind==='fridge').x+=.15})
 const before=live.get(),raw=m.getItem('gm-projection-v1'),next=createStore(m)
 assert.deepEqual(next.get(),before);assert.equal(m.getItem('gm-projection-v1'),raw)
 assert.equal(next.preset(before.layout,true),undefined)
 const updated=next.get();assert.deepEqual(updated.room,before.room);assert.deepEqual(updated.materials,before.materials)
 assert.notDeepEqual(updated.items,before.items);assert.deepEqual(issues(updated),[])
 next.undo();assert.deepEqual(next.get(),before)
 next.redo();assert.deepEqual(next.get(),updated)
})

test('diagonal upper corners fit both walls and round trip; tight U and a window never hide an appliance',()=>{
 for(const [layout,n] of [['corner',1],['u',2]]){
  const m=storage(),s=createStore(m);s.preset(layout);s.keepRoom()
  const p=s.get(),upper=p.items.filter(i=>i.kind==='upper'&&i.blind)
  assert.equal(upper.length,n);assert.deepEqual(issues(p),[])
  for(const i of upper){assert.equal(i.w,.68);assert.equal(i.d,.68);near(box(i).t,.006)
   near(i.blind==='left'?box(i).l:p.room.width-box(i).r,.006)}
  assert.deepEqual(createStore(m).get(),p)
 }
 const u=createStore();u.edit(p=>{Object.assign(p.room,roomSizeForArea(p.room,8));p.room.openings=[]});u.preset('u')
 assert.ok(by(u.get(),'hood'));assert.ok(u.get().items.some(i=>i.kind==='microwave'));assert.deepEqual(issues(u.get()),[])
 assert.ok(u.get().items.filter(i=>i.kind==='upper'&&i.blind).length<2)
 const l=createStore();l.edit(p=>p.room.openings.push({id:'corner-window',kind:'window',wall:'north',offset:4.26,width:.55,height:.61,sill:1.55}))
 l.preset('corner');assert.ok(by(l.get(),'hood'));assert.ok(!by(l.get(),'upper-corner-end'));assert.deepEqual(issues(l.get()),[])
})

test('corner sink is an explicit transfer, not a duplicate; preserves cabinet pose and one-step undo',()=>{
 const m=storage(),s=createStore(m);s.preset('u')
 const before=s.get(),old=by(before,'corner-end')
 s.edit(p=>assert.equal(changeCornerSink(p,'corner-end'),undefined))
 const after=s.get();assert.equal(after.items.length,before.items.length)
 assert.equal(by(after,'sink').kind,'base')
 assert.deepEqual(by(after,'corner-end'),{...old,cornerSink:true})
 assert.deepEqual(createStore(m).get(),after);s.undo();assert.deepEqual(s.get(),before);s.redo()
 s.edit(p=>{by(p,'corner-end').sinkShape='round'})
 assert.equal(by(createStore(m).get(),'corner-end').sinkShape,'round');s.undo();assert.equal(by(s.get(),'corner-end').sinkShape,undefined);s.redo()
 s.edit(p=>changeCornerSink(p,'corner-west'))
 assert.equal(s.get().items.filter(i=>i.cornerSink||i.kind==='sink').length,1)
 assert.equal(by(s.get(),'corner-west').cornerSink,true);assert.equal(by(s.get(),'corner-west').sinkShape,'round')
 const compact=fitProject(makeProject('corner'));by(compact,'corner-end').w=1
 assert.match(changeCornerSink(compact,'corner-end'),/108/);assert.equal(by(compact,'sink').kind,'sink')
})
