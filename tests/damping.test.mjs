import {test} from 'node:test';
import assert from 'node:assert/strict';
import {closeRemaining} from '../src/scene/damping.ts';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, `${x} != ${y}`);

test('closer engages only at 23% remaining; open approach speed is continuous through catch',()=>{
 const t=.77/3.28,dt=1e-6;
 for(const a of [0,.03,.13,.22,t])near(closeRemaining(1,a,true),closeRemaining(1,a,false));
 assert.ok(Math.abs((.23-closeRemaining(.23,dt,true))/dt-3.28)<.001);
 assert.ok(closeRemaining(.23,.035,true)>closeRemaining(.23,.035,false));
});
test('both close fully, never rebound, equivalent across frame rates including a frame that crosses the catch',()=>{
 for(const dt of [1/120,1/60,1/30,.089,.16,.24])for(const soft of [true,false]){
  let r=1,frames=0;
  while(r>0&&frames<120){const next=closeRemaining(r,dt,soft);assert.ok(next>=0&&next<r);near(next,closeRemaining(1,++frames*dt,soft));r=next;}
  assert.equal(r,0);
 }
});
test('last 23% is visibly longer with the damper while middle travel is unchanged',()=>{
 function tail(soft){let r=.23,i=0;while(r>0&&i<400){r=closeRemaining(r,.001,soft);i++}return i;}
 const off=tail(false),on=tail(true);assert.ok(off>=70&&off<=71);assert.ok(on>=210&&on<=220);assert.ok(on>off*2.9);
});
