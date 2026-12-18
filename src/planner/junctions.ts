import type {Item, Project} from '../core'
import {cornerPost} from './fitted-corners.ts'

/** In-plan dimensions derive from the same physical seam as the mesh: only
 * fill a measured fitting, never bridge two units the customer moved apart. */
export function junctions(p:Project){
 const found:{corner:Item,neighbor:Item,x:number,z:number,w:number,d:number}[]=[]
 for(const c of p.items.filter(i=>i.kind==='cornerBase')){
  const sign=c.blind==='right'?1:-1,a=c.rotation*Math.PI/180,cs=Math.round(Math.cos(a)),sn=Math.round(Math.sin(a)),turn=(c.rotation+(sign>0?90:270))%360
  for(const n of p.items.filter(i=>i.rotation===turn&&['base','sink','dishwasher','oven','cornerBase'].includes(i.kind)&&Math.abs(i.h-c.h)<.004)){
   const dx=n.x-c.x,dz=n.z-c.z,across=cs*dx+sn*dz,along=-sn*dx+cs*dz
   const gap=along-n.w/2-c.d/2
   if(Math.abs(across-sign*(c.w-n.d)/2)>.006||Math.abs(gap-cornerPost)>.004)continue
   const u=across,v=c.d/2+gap/2
   found.push({corner:c,neighbor:n,x:c.x+cs*u-sn*v,z:c.z+sn*u+cs*v,w:n.d,d:gap})
  }
 }
 return found
}
// Distance along the fridge wing from the concave countertop corner (not
// the room's wall intersection) to the nearest EDGE of the appliance.
export function fridgeLanding(p:Project){
 const fridge=p.items.find(i=>i.kind==='fridge')
 if(!fridge||!['corner','u'].includes(p.layout))return
 for(const {corner:c,neighbor} of junctions(p)){
  if(neighbor.rotation!==fridge.rotation)continue
  const a=c.rotation*Math.PI/180,cs=Math.round(Math.cos(a)),sn=Math.round(Math.sin(a)),
    v=-sn*(fridge.x-c.x)+cs*(fridge.z-c.z),delta=v-c.d/2-fridge.w/2
  const along=(i:Item)=>-sn*(i.x-c.x)+cs*(i.z-c.z)
  const end=p.items.filter(i=>i.rotation===fridge.rotation&&['fridge','oven','base','sink','tall','dishwasher','cornerBase'].includes(i.kind)).every(i=>along(i)+i.w/2<=v+fridge.w/2+.011)
  if(end&&delta>.1&&Math.abs((neighbor.rotation%180?neighbor.x-fridge.x:neighbor.z-fridge.z))<.09)return delta
 }
}
