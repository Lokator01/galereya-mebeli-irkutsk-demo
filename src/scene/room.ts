import * as T from 'three';
import type {Opening,Project} from '../core';
import type {Joint} from './furniture';
import type {Mats} from './surfaces';
import {addWindowTrees} from './courtyard';
import {box as b,cyl,turned,group,compact} from './geometry';
export function room(root:T.Group,p:Project,m:Mats,joints:Joint[]){
 const {width:w,depth:d,height:h,openings}=p.room, floor=group(root,w/2,-.057,d/2);
 const tile=['tile','limestone'].includes(p.materials.floor);
 const slab=b(floor,m.floor,w+.09,.114,d+.09,0,0,0);const uv=slab.geometry.getAttribute('uv');
 // UV density is independent of the room size.
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(w/1.1),uv.getY(i)*(d/2.1));
 if(tile){for(let x=.72;x<w;x+=.72)b(floor,m.grout,.005,.002,d,x-w/2,.058,0);
 for(let z=.72;z<d;z+=.72)b(floor,m.grout,w,.002,.005,0,.058,z-d/2)}
 compact(floor);
 const lid=group(root,w/2,h+.027,d/2);lid.name='lid';b(lid,m.ceiling,w,.05,d,0,0,0);compact(lid);lid.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false});
 // A standard opal pendant is fitted unless the design already provides its own light.
 if(!p.items.some(i=>i.kind==='lamp')){
 const fixture=group(lid,w*.035,-.028,d*.06);fixture.userData.actionId='room-light';
 cyl(fixture,m.handle,.059,.059,.024,0,-.013,0);
 cyl(fixture,m.black,.004,.004,.28,0,-.159,0);cyl(fixture,m.handle,.033,.031,.065,0,-.322,0);
 turned(fixture,m.light,[[.018,0],[.10,-.01],[.19,-.045],[.208,-.085],[.204,-.12],[.165,-.149],[.09,-.165],[.003,-.17]],0,-.35,0);
 compact(fixture);
 }
 const walls={} as Record<Opening['wall'],T.Group>;
 for(const side of ['north','east','south','west'] as const){
 const axisX=side==='north'||side==='south',L=axisX?w:d;
 const wall=group(root,side==='east'?w:side==='south'?w:0,0,side==='south'||side==='west'?d:0);
 wall.rotation.y=side==='north'?0:side==='south'?Math.PI:side==='east'?-Math.PI/2:Math.PI/2;
 const os=openings.filter(o=>o.wall===side).map(o=>({...o,center:side==='south'||side==='west'?L-o.offset:o.offset}));
 const xs=[...new Set([0,L,...os.flatMap(o=>[o.center-o.width/2,o.center+o.width/2])])].sort((a,b)=>a-b);
 for(let j=1;j<xs.length;j++){
 const x=(xs[j]+xs[j-1])/2,band=os.filter(o=>Math.abs(x-o.center)<o.width/2);
 // An uninterrupted floor-to-ceiling wall must not contain coincident horizontal
 // faces at every remote window sill/lintel; these caused dotted shadow seams.
 const ys=[...new Set([0,h,...band.flatMap(o=>[o.sill,o.sill+o.height])])].sort((a,b)=>a-b);
 for(let k=1;k<ys.length;k++){
 const y=(ys[k]+ys[k-1])/2;if(band.some(o=>y>o.sill&&y<o.sill+o.height))continue;
 const panel=b(wall,m.wall,xs[j]-xs[j-1],ys[k]-ys[k-1],.09,x,y,-.045);
 const pos=panel.geometry.getAttribute('position'),uv=panel.geometry.getAttribute('uv');
 for(let n=0;n<pos.count;n++)uv.setXY(n,(x+pos.getX(n))*.66,(y+pos.getY(n))*.66);
 if(ys[k-1]===0)b(wall,m.white,xs[j]-xs[j-1],.075,.012,x,.0375,.007)
 }}
 for(const o of os){const cx=o.center,cy=o.sill+o.height/2;
 for(const sign of [-1,1]){b(wall,m.white,.048,o.height+.072,.103,cx+sign*o.width/2,cy,.001);
 if(sign===1||o.kind==='window')b(wall,m.white,o.width+.092,.044,.105,cx,cy+sign*o.height/2,.001)}
 if(o.kind==='window'){
 // The view behind the rebate uses the direction of the eye, not the pane UV.
 const glass=b(wall,m.sky,o.width-.014,o.height-.014,.002,cx,cy,-.105);glass.castShadow=false;
 for(const t of [-1,1]){b(wall,m.white,.029,o.height-.032,.045,cx+t*(o.width*.5-.026),cy,-.042);
 b(wall,m.white,o.width-.037,.026,.045,cx,cy+t*(o.height*.5-.024),-.042)}
 const bar=cx+o.width*.12;
 b(wall,m.white,.042,o.height,.083,bar,cy,.008);b(wall,m.white,o.width+.13,.038,.21,cx,o.sill,.051);
 b(wall,m.metal,.018,.036,.023,bar+.024,cy-.025,.056);
 b(wall,m.metal,.012,.097,.016,bar+.024,cy-.053,.079);
 }else{
 // The threshold opens onto a finished entrance hall, hidden with its wall in cutaway.
 const hall=group(wall,cx,0,-.095);hall.name='hall:'+o.id;
 const hw=o.width/2+.24,hd=1.75,hc=Math.min(h,o.height+.30);
 b(hall,m.oak,hw*2,.055,hd,0,-.027, -hd/2);
 b(hall,m.wall,hw*2,hc,.07,0,hc/2,-hd);
 b(hall,m.ceiling,hw*2,.045,hd,0,hc,-hd/2);
 for(const t of [-1,1]){b(hall,m.wall,.06,hc,hd,t*hw,hc/2,-hd/2);b(hall,m.white,.018,.072,hd,t*(hw-.033),.036,-hd/2);}
 b(hall,m.white,hw*2,.072,.022,0,.036,-hd+.04);
 b(hall,m.sage,Math.min(.62,hw*1.5),.007,.82,0,.004,-.83);
 // Slim oak ledge, ceramic pot and a two-tone abstract print on the far wall.
 b(hall,m.oak,hw*1.34,.04,.16,0,.91,-hd+.11);cyl(hall,m.clay,.045,.054,.107,hw*.38,.984,-hd+.14);
 b(hall,m.walnut,.47,.58,.033,0,1.55,-hd+.046);b(hall,m.indoor,.432,.542,.01,0,1.55,-hd+.068);
 b(hall,m.sage,.265,.12,.005,-.033,1.49,-hd+.076);cyl(hall,m.clay,.078,.078,.009,.06,1.62,-hd+.077).rotation.x=Math.PI/2;
 compact(hall);
 const handed=(o.hinge==='right'?-1:1)*(side==='south'||side==='west'?-1:1);
 const ww=o.width-.038,hh=o.height-.018,q=group(wall,cx-handed*ww/2,o.sill+.009,-.018);
 b(q,m.oak,ww,hh,.038,handed*ww/2,hh/2,0);
 for(const dir of [-1,1]){b(q,m.metal,.035,.075,.011,handed*(ww-.065),.99,dir*.023);b(q,m.metal,.098,.014,.026,handed*(ww-.094),.99,dir*.043)}
 const id='opening:'+o.id;q.userData.jointId=id;joints.push({id,name:'Дверь в комнату',pivot:q,move:'door',closed:0,open:(o.swing==='out'?1:-1)*handed*Math.PI*.48,amount:0,target:0});
 // Place the room switch near the latch, on the same side as the room interior.
 const switchX=cx+handed*(o.width*.5+.14);
 if(switchX>.05&&switchX<L-.05&&!os.some(other=>other.id!==o.id&&Math.abs(other.center-switchX)<other.width/2+.055)){
 const sw=group(wall,switchX,1.07,.009);sw.userData.actionId='room-light';
 b(sw,m.white,.082,.084,.013,0,0,0);b(sw,m.switch,.054,.056,.013,0,0,.009)
 }
 }}
 compact(wall);wall.traverse(o=>{if(o instanceof T.Mesh){
  o.castShadow=o.material!==m.sky;
  if(o.material===m.sky){o.renderOrder=-5;o.receiveShadow=false}
 }});
 // Install after compact(): tree geometry carries vertex colour and aperture
 // bounds, and the sky is a non-depth-writing background for the real grove.
 addWindowTrees(wall,m.sky,os.filter(o=>o.kind==='window'),['north','east','south','west'].indexOf(side));walls[side]=wall;
 }
 return walls;
}
export function fits(p:Project,x:number,z:number,r=.185) {
 if(x<r||z<r||x>p.room.width-r||z>p.room.depth-r)return false;
 return !p.items.some(i=>{
 const bottom=i.kind==='lamp'?p.room.height-Math.min(i.h,p.room.height-.24):(i.kind==='upper'||i.kind==='microwave')?Math.max(.5,Math.min(1.48,p.room.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,p.room.height-.3):0;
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
