import type {Item, Project} from '../core'
import {blocksOpening} from './clearance.ts'
/** Blind bases and diagonal wall cabinets are different modules. Measurements
 * follow METOD's 127.5 × 67.5 corner installation / 67.5 cm diagonal upper
 * concept, adapted for this demo's 62 cm counters, 36 cm wall units and
 * the adjacent finished 52 mm corner post. Not shop installation drawings.
 * https://www.ikea.com/gb/en/files/pdf/f8/4f/f84f4466/metod-cabinets-guide.pdf#page=9
 * https://www.ikea.com/gb/en/p/metod-corner-base-cabinet-with-shelf-white-forsbacka-oak-s89585022/
 */
export const cornerPost=.052
export const counterDepth=.62
const s=.006, topDepth=.36, diagonal=.68
const round=(v:number)=>Math.round(v*1000)/1000
type Side='north'|'west'|'east'
type H='left'|'right'
export function furnishCorners(layout:'corner'|'u',r:Project['room']):Item[]{
 const u=layout==='u',W=r.width,D=r.depth,
  left=u?s:Math.max(s,W-5.4+s),right=W-s,span=right-left,
  out:Item[]=[],sideTurns={north:0,east:90,west:270},baseY=s+counterDepth+cornerPost
 const put=(id:string,k:Item['kind'],wall:Side,a:number,width:number,extra:Partial<Item>={})=>{
  const high=k==='upper'||k==='hood'||k==='microwave',d=high?topDepth:k==='fridge'?.70:counterDepth, along=a+width/2
  const i:Item={id,kind:k,w:round(width),d,h:k==='fridge'?1.98:k==='hood'?.27:high?.65:.91,
   x:round(wall==='north'?along:wall==='east'?right-d/2:left+d/2),z:round(wall==='north'?s+d/2:along),rotation:sideTurns[wall],...extra}
  out.push(i);return i
 }
 const bases=(side:Side,a:number,b:number,name:string)=>{
  const width=b-a
  if(width<.215)return
  const n=Math.max(1,Math.ceil(width/.84))
  for(let j=0;j<n;j++)put(j?name+'-'+j:name,'base',side,a+j*width/n,width/n)
 }
 const blind=(a:number,w:number,hand:H)=>put(hand==='left'?'corner-west':'corner-end','cornerBase','north',a,w,{blind:hand,hinge:hand==='right'?'left':'right'})
 const appliance=(name:'oven'|'fridge'|'sink'|'dishwasher',side:Side,a:number,w:number,hinge?:H)=>{
  const i=put(name,name,side,a,w,hinge?{hinge}:{})
  if(name==='oven')put('hood','hood',side,a,w)
  return i
 }
 const cornerWidth=u?Math.min(1.275,(span-.6)/2):Math.min(1.275,Math.max(1.0,span*.32))
 const northEnd=right-cornerWidth,northStart=u?left+cornerWidth:left
 if(u)blind(left,cornerWidth,'left')
 const working=northEnd-northStart,compact=!u&&working<2.15
 let nx=northStart
 if(!u&&!compact){
  const dish=working>=2.55
  if(dish){appliance('dishwasher','north',nx,.6);nx+=.6}
  const sw=Math.min(.8,working-.60-(dish?.6:0)-.44)
  appliance('sink','north',nx,sw);nx+=sw
  const available=northEnd-nx-.60,preferred=available>=.84?.35:0
  // If a measured window sits behind the chimney, slide the stove within
  // the available counter. Do not mask the glazing or move the opening.
  const landings=[preferred,...Array.from({length:Math.max(0,Math.floor((available-.44)/.02)+1)},(_,n)=>.22+n*.02),0]
  const valid=(l:number)=>!r.openings.some(o=>o.wall==='north'&&o.sill<r.height&&o.sill+o.height>1.65&&Math.abs(o.offset-(northEnd-l-.30))<(o.width+.60)/2+.03)
  const landing=landings.filter(valid).sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))[0]??preferred
  bases('north',nx,northEnd-.60-landing,'base-a')
  appliance('oven','north',northEnd-.60-landing,.60)
  bases('north',northEnd-landing,northEnd,'base-b')
 }else{
  const dish=working>=1.8
  if(dish){appliance('dishwasher','north',nx,.6);nx+=.6}
  const sw=Math.min(.80,northEnd-nx),remaining=northEnd-nx-sw
  appliance('sink','north',nx,remaining<.22?sw+remaining:sw)
  if(remaining>=.22)bases('north',nx+sw,northEnd,'base-a')
 }
 blind(northEnd,cornerWidth,'right')
 // Both fridges are at the entrance-facing END of a return, after a long
 // landing, not at an internal junction nor stuck between two cupboards.
 const fside:Side=u?'west':'east',fw=.64
 const fridgeFar=Math.min(D-.035,3.37),fridgeNear=fridgeFar-fw
 let ret=baseY
 if(u&&!out.some(i=>i.kind==='dishwasher')){
  appliance('dishwasher','west',ret,.60);ret+=.60
 }
 if(compact){
  appliance('oven','east',ret,.60);ret+=.60
 }
 bases(fside,ret,fridgeNear,u?'return-west':'return-a')
 appliance('fridge',fside,fridgeNear,fw,u?'left':'right')
 if(u){
  const landing=D>=2.95?.65:0, ovenAt=baseY+landing
  bases('east',baseY,ovenAt,'return-a')
  appliance('oven','east',ovenAt,.60)
  bases('east',ovenAt+.6,Math.min(2.84,D-.38),'return-b')
 }
 const blocks=(i:Item)=>r.openings.some(o=>blocksOpening(r,i,o))
 // The upper shelf follows the actual continuous run, not the centres of a
 // couple of base units. Subtract the glass, tall fridge and working hood
 // first; fill each remaining consecutive span with opening cabinet leaves.
 const crosses=(i:Item,j:Item)=>{
  const w=(k:Item)=>k.rotation%180?k.d:k.w,d=(k:Item)=>k.rotation%180?k.w:k.d
  return Math.abs(i.x-j.x)<(w(i)+w(j))/2-.001&&Math.abs(i.z-j.z)<(d(i)+d(j))/2-.001
 }
 for(const side of (u?['left','right']:['right']) as H[]){
  const q:Item={id:side==='right'?'upper-corner-end':'upper-corner-west',kind:'upper',blind:side,hinge:side,
   w:diagonal,d:diagonal,h:.65,x:round(side==='right'?right-diagonal/2:left+diagonal/2),z:round(s+diagonal/2),rotation:0}
  if(!blocks(q)&&!out.some(i=>i.kind==='hood'&&crosses(q,i)))out.push(q)
 }
 type Run={side:Side,a:number,b:number}
 const runs:Run[]=[]
 for(const side of (u?['north','west','east']:['north','east']) as Side[]){
  const low=out.filter(i=>i.rotation===sideTurns[side]&&!['upper','hood'].includes(i.kind)),
   axis=(i:Item)=>side==='north'?i.x:i.z
  const start=side==='north'?left:s,stop=Math.max(...low.map(i=>axis(i)+i.w/2))
  const cuts:number[][]=[]
  for(const high of out.filter(i=>i.kind==='upper'&&i.blind)){
   if(side==='north')cuts.push([high.x-diagonal/2,high.x+diagonal/2])
   else if(high.blind===(side==='west'?'left':'right'))cuts.push([s,s+diagonal])
  }
  // With the diagonal removed (window or hood at the corner), stop one
  // wall short so two straight upper runs cannot occupy the same volume.
  if(side!=='north'&&!out.some(i=>i.kind==='upper'&&i.blind===(side==='west'?'left':'right')))
   cuts.push([s,s+topDepth+.04])
  for(const i of out.filter(i=>i.rotation===sideTurns[side]&&(i.kind==='fridge'||i.kind==='hood'))){
   const pad=i.kind==='hood'?.032:0;cuts.push([axis(i)-i.w/2-pad,axis(i)+i.w/2+pad])
  }
  for(const o of r.openings)if(o.wall===side&&o.sill<2.13&&o.sill+o.height>1.47)cuts.push([o.offset-o.width/2-.055,o.offset+o.width/2+.055])
  let at=start
  for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){
   if(a>at+.219&&Math.min(a,stop)>at+.219)runs.push({side,a:at,b:Math.min(a,stop)})
   at=Math.max(at,b)
  }
  if(stop-at>=.22)runs.push({side,a:at,b:stop})
 }
 // A compact built-in microwave belongs over a preparation surface, never
 // directly over a burner. Pick a full-width niche on an accessible run.
 const score=(r:Run)=>r.b-r.a<.58?-1:(r.side===fside?3:r.side==='north'?2:1)+(r.b-r.a)/100
 const micro=[...runs].sort((a,b)=>score(b)-score(a))[0]
 let n=0
 for(const run of runs){
  const {side}=run;let a=run.a
  const section=(kind:'upper'|'microwave',lo:number,w:number)=>{
   const id=kind==='microwave'?'microwave':n===0?'upper-a':n===1?'upper-b':'wall-'+n
   // The outermost leaf must hinge away from the adjacent side wall;
   // 6 mm of scribe is not enough for its pull to swing through 90°.
   const hinge=side==='east'||side==='north'&&lo<.06?'right':'left'
   const item=put(id,kind,side,lo,w,{hinge})
   if(blocks(item))out.pop()
   else if(kind==='upper')n++
  }
  if(run===micro&&score(run)>0){
   const w=Math.min(.6,run.b-a)
   if(run.b-a-w<.22){section('microwave',a,run.b-a);continue}
   // Against a return, place the appliance at the outer end, not at the diagonal.
   if(side==='north'){section('microwave',a,w);a+=w}
   else{section('microwave',run.b-w,w);run.b-=w}
  }
  const span=run.b-a,k=Math.ceil(span/.72)
  for(let j=0;j<k;j++)section('upper',a+j*span/k,span/k)
 }
 return out
}
