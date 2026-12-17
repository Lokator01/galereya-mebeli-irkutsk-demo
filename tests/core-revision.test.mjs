import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createStore,makeProject,fitProject,roomArea,roomSizeForArea,ROOM_MAX_SIDE} from '../src/core.ts'
import {issues} from '../src/planner/geometry.ts'

const eps=.003
const by=(p,id)=>p.items.find(i=>i.id===id)
const near=(x,y,n=eps)=>assert.ok(Math.abs(x-y)<=n,`${x} ≠ ${y}`)
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}}
const box=i=>{const turn=i.rotation%180!==0,w=turn?i.d:i.w,d=turn?i.w:i.d;return {l:i.x-w/2,r:i.x+w/2,t:i.z-d/2,b:i.z+d/2}}
const high=i=>['upper','microwave','hood','lamp'].includes(i.kind)

test('blind corners connect both worktop runs edge-to-edge; opening half faces the accessible aisle',()=>{
 for(const layout of ['corner','u']){
  const p=makeProject(layout),cs=p.items.filter(i=>i.kind==='cornerBase')
  assert.equal(cs.length,layout==='u'?2:1)
  for(const c of cs){
   const b=box(c),side=c.blind==='right'?'east':'west',wall=side==='east'?90:270
   const other=p.items.find(i=>i.rotation===wall&&!high(i)&&Math.abs(box(i).t-b.b)<eps)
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
