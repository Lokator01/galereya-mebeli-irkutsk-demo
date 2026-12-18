import type {Item, Project, Opening} from '../core'
type Room=Project['room']
export const elevation=(i:Item,r:Room)=>i.kind==='lamp'?r.height-i.h:i.kind==='upper'||i.kind==='microwave'?Math.max(.5,Math.min(1.48,r.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,r.height-.3):0

/** Rotation is always a quarter turn. Test the swept *sector*, not the whole square,
 * then reserve an approach on the inside even when a leaf opens outwards.
 * Coordinates on every wall are measured from the smaller X/Z. */
export function blocksOpening(r:Room,i:Item,o:Opening):boolean{
 const h=elevation(i,r),eps=.006
 if(h+i.h<=o.sill+eps || h>=o.sill+o.height-eps)return false
 const turn=i.rotation%180!==0,w=turn?i.d:i.w,d=turn?i.w:i.d
 const horizontal=o.wall==='north'||o.wall==='south'
 const run=horizontal?i.x:i.z,span=horizontal?w:d
 const near=Math.max(0,{north:i.z-d/2,south:r.depth-i.z-d/2,west:i.x-w/2,east:r.width-i.x-w/2}[o.wall])
 const left=o.offset-o.width/2,right=o.offset+o.width/2
 const lo=Math.max(left,run-span/2),hi=Math.min(right,run+span/2)
 if(hi-lo<=eps)return false
 if(o.kind==='window')return near<.075-eps
 if(near<Math.min(.65,o.width)-eps)return true
 if(o.swing==='out')return false
 const along=o.hinge==='right'?right-hi:lo-left
 return Math.hypot(along,near)<o.width-eps
}
