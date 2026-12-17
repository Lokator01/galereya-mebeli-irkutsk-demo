import * as T from 'three';
import type {Opening,Project} from '../core';
import type {Mats} from './surfaces';
import {box as b,group,compact} from './geometry';
export function room(root:T.Group,p:Project,m:Mats){
 const {width:w,depth:d,height:h,openings}=p.room, floor=group(root,w/2,-.057,d/2);
 const tile=p.materials.floor==='tile';
 const slab=b(floor,m.floor,w+.09,.114,d+.09,0,0,0);const uv=slab.geometry.getAttribute('uv');
 // UV density is independent of the room size.
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(w/1.1),uv.getY(i)*(d/2.1));
 if(tile){for(let x=.72;x<w;x+=.72)b(floor,m.grout,.005,.002,d,x-w/2,.058,0);
 for(let z=.72;z<d;z+=.72)b(floor,m.grout,w,.002,.005,0,.058,z-d/2)}
 compact(floor);
 const lid=group(root,w/2,h+.027,d/2);lid.name='lid';b(lid,m.ceiling,w,.05,d,0,0,0);compact(lid);lid.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false});
 const walls={} as Record<Opening['wall'],T.Group>;
 for(const side of ['north','east','south','west'] as const){
 const axisX=side==='north'||side==='south',L=axisX?w:d;
 const wall=group(root,side==='east'?w:side==='south'?w:0,0,side==='south'||side==='west'?d:0);
 wall.rotation.y=side==='north'?0:side==='south'?Math.PI:side==='east'?-Math.PI/2:Math.PI/2;
 const os=openings.filter(o=>o.wall===side).map(o=>({...o,center:side==='south'||side==='west'?L-o.offset:o.offset}));
 const ox=os.flatMap(o=>[o.center-o.width/2,o.center+o.width/2]),oy=os.flatMap(o=>[o.sill,o.sill+o.height]);
 const xs=[...new Set([0,...ox,L])].sort((a,b)=>a-b),ys=[...new Set([0,...oy,h])].sort((a,b)=>a-b);
 for(let j=1;j<xs.length;j++)for(let k=1;k<ys.length;k++){
 const x=(xs[j]+xs[j-1])/2,y=(ys[k]+ys[k-1])/2;
 if(os.some(o=>Math.abs(x-o.center)<o.width/2&&y>o.sill&&y<o.sill+o.height))continue;
 b(wall,m.wall,xs[j]-xs[j-1],ys[k]-ys[k-1],.09,x,y,-.045);
 if(ys[k-1]===0)b(wall,m.white,xs[j]-xs[j-1],.075,.012,x,.0375,.007)
 }
 for(const o of os){const cx=o.center,cy=o.sill+o.height/2;
 for(const sign of [-1,1]){b(wall,m.white,.048,o.height+.072,.103,cx+sign*o.width/2,cy,.001);
 if(sign===1||o.kind==='window')b(wall,m.white,o.width+.092,.044,.105,cx,cy+sign*o.height/2,.001)}
 if(o.kind==='window'){
 b(wall,m.sky,o.width-.012,o.height-.012,.009,cx,cy,-.052);
 b(wall,m.white,.036,o.height,.077,cx+o.width*.105,cy,.008);b(wall,m.white,o.width+.13,.038,.21,cx,o.sill,.051);
 b(wall,m.handle,.012,.09,.014,cx+o.width*.105+.026,cy-.025,.056);
 }else{
 b(wall,m.oak,o.width-.038,o.height-.019,.04,cx,cy,-.035);b(wall,m.handle,.095,.013,.024,cx+o.width*.32,.96,.015)
 }}
 if(side==='west'&&L>2.7){const cx=L*.47,cy=Math.min(h*.58,1.56),ww=Math.min(.57,L*.17),hh=ww*1.25;
 if(!os.some(o=>Math.abs(cx-o.center)<(o.width+ww)/2&&Math.abs(cy-o.sill-o.height/2)<(o.height+hh)/2)){
 b(wall,m.walnut,ww+.026,hh+.026,.024,cx,cy,.024);b(wall,m.print,ww,hh,.003,cx,cy,.039)
 }}
 compact(wall);wall.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false});walls[side]=wall;
 }
 return walls;
}
export function fits(p:Project,x:number,z:number,r=.185) {
 if(x<r||z<r||x>p.room.width-r||z>p.room.depth-r)return false;
 return !p.items.some(i=>{
 const bottom=i.kind==='lamp'?p.room.height-Math.min(i.h,p.room.height-.24):i.kind==='upper'?Math.max(.5,Math.min(1.48,p.room.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,p.room.height-.3):0;
 if(bottom>=1.72)return false;
 const a=i.rotation*Math.PI/180,dx=x-i.x,dz=z-i.z;
 const u=Math.cos(a)*dx+Math.sin(a)*dz,v=-Math.sin(a)*dx+Math.cos(a)*dz;
 const ex=Math.max(Math.abs(u)-i.w/2,0),ez=Math.max(Math.abs(v)-i.d/2,0);return ex*ex+ez*ez<r*r
 });
}
export function spawn(p:Project,hint?:{x:number,z:number},extra=(x:number,z:number)=>true):[number,number]|null {
 const w=p.room.width,d=p.room.depth,goal=hint??{x:w*.66,z:d*.77};
 if(fits(p,goal.x,goal.z)&&extra(goal.x,goal.z))return [goal.x,goal.z];
 let best:[number,number]|null=null,dist=Infinity;
 for(let z=.20;z<d-.18;z+=.135)for(let x=.20;x<w-.18;x+=.135){
 const s=(x-goal.x)**2+(z-goal.z)**2;if(s<dist&&fits(p,x,z)&&extra(x,z)){best=[x,z];dist=s}}
 return best;
}
