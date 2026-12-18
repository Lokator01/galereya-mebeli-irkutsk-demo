import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeProject,fitProject,createStore} from '../src/core.ts'
import {junctions,fridgeLanding} from '../src/planner/junctions.ts'
import {issues} from '../src/planner/geometry.ts'
const draft='gm-projection-v1'
const mem=(obj)=>{const m=new Map(Object.entries(obj));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const box=(i)=>{const w=i.rotation%180?i.d:i.w,d=i.rotation%180?i.w:i.d;return [i.x-w/2,i.x+w/2,i.z-d/2,i.z+d/2]}
for(const layout of ['corner','u']){
 const before=JSON.parse(readFileSync(new URL('./fixtures/release-92574f2-'+layout+'.json',import.meta.url)))
 test('first load replaces exactly the untouched published '+layout+' preset; never edits a manual draft, measured room or archive',()=>{
  const saved=mem({[draft]:JSON.stringify(before),'gm-3d-soft-close':'off','galereya.demo.lead.latest.v1':'archived-data'})
  const expected=fitProject(makeProject(layout));expected.softClose=false
  assert.deepEqual(createStore(saved).get(),expected);assert.deepEqual(JSON.parse(saved.getItem(draft)),expected)
  assert.equal(saved.getItem('galereya.demo.lead.latest.v1'),'archived-data');assert.deepEqual(createStore(saved).get(),expected)
  for(const [edit,locked] of [[x=>x.items[0].x+=.001,false],[x=>x.items.pop(),false],[x=>x.room.openings[0].width+=.003,false],[x=>x.materials.handle='steel',false],[x=>{},true]]){
   const b=structuredClone(before);edit(b);const raw=JSON.stringify(b);const m=mem({[draft]:raw,[draft+'-measured-room']:locked?'1':'0'})
   assert.deepEqual(createStore(m).get(),fitProject(b));assert.equal(m.getItem(draft),raw)
  }
 })
 test(layout+' kitchen has a continuous upper band at both shoulders of its actual diagonal(s); 210cm edge landing and complete supported worktop',()=>{
  const p=makeProject(layout),f=p.items.find(i=>i.kind==='fridge'),js=junctions(p)
  assert.equal(js.length,layout==='u'?2:1);assert.deepEqual(issues(p),[])
  assert.ok(fridgeLanding(p)>=2.10)
  if(layout==='corner'){
   const edge=p.items.find(i=>i.kind==='upper'&&i.rotation===0&&!i.blind&&box(i)[0]<.06)
   assert.equal(edge?.hinge,'right','end leaf opens away from the left wall')
  }
  const first=p.items.find(i=>i.kind==='cornerBase'&&i.blind===(layout==='u'?'left':'right'))
  const wing=p.items.filter(i=>i.rotation===f.rotation&&i.kind==='base').sort((x,y)=>x.z-y.z)
  assert.equal(wing.length,3);let cursor=box(first)[3]+.052
  for(const i of [...wing,f]){assert.ok(Math.abs(box(i)[2]-cursor)<=.002);cursor=box(i)[3]}
  for(const i of p.items.filter(i=>i.kind==='upper'&&i.blind)){
   const l=i.blind==='left',b=box(i),h=p.items.filter(j=>['upper','microwave'].includes(j.kind)&&!j.blind)
   assert.ok(h.some(j=>j.rotation===0&&Math.abs(box(j)[l?0:1]-b[l?1:0])<.002))
   assert.ok(h.some(j=>j.rotation===(l?270:90)&&Math.abs(box(j)[2]-b[3])<.002))
  }
  for(const j of js){const backup=j.neighbor.z;j.neighbor.z+=.15;assert.equal(junctions(p).length,js.length-1);j.neighbor.z=backup}
 })
}
test('hardware toggle follows the project, history, shape change and reload; independent browser starts with its own selection',()=>{
 const m=mem({}),s=createStore(m);assert.equal(s.get().softClose,true)
 s.edit(p=>p.softClose=false);assert.equal(createStore(m).get().softClose,false);s.undo();assert.equal(s.get().softClose,true);s.redo();s.preset('u');assert.equal(s.get().softClose,false)
 assert.equal(createStore(mem({})).get().softClose,true)
})
