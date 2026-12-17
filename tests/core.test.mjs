import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createStore,makeProject,fitProject} from '../src/core.ts'
test('four design presets contain live appliances and unique objects',()=>{for(const style of ['straight','corner','u','island']){const p=makeProject(style);assert.equal(new Set(p.items.map(x=>x.id)).size,p.items.length);assert.equal(p.items.filter(x=>x.kind==='oven').length,1);assert.equal(p.room.openings.length,2)}})
test('undo, redo, material state, reload and clean reset are synchronized',()=>{let raw;const storage={getItem:()=>raw,setItem:(_,s)=>raw=s};const s=createStore(storage);s.preset('island');s.edit(p=>p.materials.front='milk');s.undo();assert.equal(s.get().materials.front,'graphite');s.redo();assert.equal(s.get().materials.front,'milk');assert.equal(createStore(storage).get().layout,'island');assert.equal(createStore(storage).get().materials.front,'milk');s.reset();assert.equal(s.get().layout,'corner')})
test('room resize and rotated furniture stay within walls',()=>{const p=makeProject('island');p.room.width=2;p.room.depth=2;p.items[0].rotation=90;const next=fitProject(p);for(const i of next.items){const swap=i.rotation%180!==0,w=swap?i.d:i.w,d=swap?i.w:i.d;assert.ok(i.x>=w/2-.001&&i.x+w/2<=2.001);assert.ok(i.z>=d/2-.001&&i.z+d/2<=2.001)}for(const o of next.room.openings) assert.ok(o.offset+o.width/2<=2)})
test('states returned to views are independent, one transaction is one undo',()=>{const a=createStore();const snapshots=[];const off=a.subscribe(p=>snapshots.push(p));a.edit(p=>{p.room.width=5;p.items[1].x=1.5});assert.equal(snapshots.length,1);snapshots[0].room.width=8;assert.equal(a.get().room.width,5);a.undo();assert.equal(a.get().room.width,4.6);off();a.redo();assert.equal(snapshots.length,2)})
test('factory layouts do not start with a collision',async()=>{
 const {issues}=await import('../src/planner/geometry.ts')
 for(const l of ['straight','corner','u','island','custom'])assert.deepEqual(issues(makeProject(l)),[],l)
})
