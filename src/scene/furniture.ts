import * as T from 'three';
import type {Item, Project} from '../core';
import type {Mats} from './surfaces';
import {box as b,cyl as cy,tor,tube,turned,rounded as face,splash,group} from './geometry';

export type Joint={id:string;name:string;pivot:T.Group;move:'drawer'|'door'|'hatch';closed:number;open:number;amount:number;target:number};
function ware(g:T.Object3D,m:Mats,x:number,y:number,z:number,scale=1) {
 const q=group(g,x,y,z);q.scale.setScalar(scale);
 for(let i=0;i<4;i++)turned(q,m.ceramic,[[.004,0],[.065,0],[.1,.008],[.105,.013],[.087,.013],[.062,.005],[.001,.005]],0,i*.011,0)
}
function cup(g:T.Object3D,m:Mats,x:number,y:number,z:number){
 turned(g,m.ceramic,[[.012,0],[.032,0],[.042,.078],[.038,.079],[.029,.008],[.001,.008]],x,y,z);
 const a=tor(g,m.ceramic,.022,.005,x+.041,y+.045,z);a.scale.x=.8;
}
function garnish(g:T.Object3D,m:Mats,x:number,y:number,z:number){
 const q=group(g,x,y,z);
 turned(q,m.clay,[[.001,0],[.056,0],[.069,.063],[.047,.096],[.027,.1],[.024,.09],[.023,.098]],0,0,0);
 for(let j=0;j<4;j++){
 const t=j*2.39,dx=.071*Math.cos(t),dz=.071*Math.sin(t),dy=.20+j*.016;
 tube(q,m.green,[[0,.087,0],[dx*.3,.16,dz*.3],[dx,dy,dz]],.0025);
 for(let k=0;k<4;k++){const a=.33+.2*k,side=(k%2?1:-1);
 const l=cy(q,m.green,.005,.021,.055,dx*a+side*.012,.11+(dy-.11)*a,dz*a,6);
 l.scale.z=.22;l.rotation.set(.45*Math.cos(t),t,side*.9);}
 }
}
function pull(g:T.Object3D,m:Mats,x:number,y:number,z:number,length:number,vertical=false){
 const h=group(g,x,y,z);if(vertical)h.rotation.z=Math.PI/2;
 b(h,m.handle,length,.012,.014,0,0,.03);
 for(const side of [-1,1]) b(h,m.handle,.012,.015,.029,side*(length*.42),0,.017)
}
function sinkTop(g:T.Object3D,m:Mats,w:number,d:number,y:number) {
 const bw=Math.min(w*.61,.5),bd=Math.min(d*.55,.36),s=.027,deep=.145,ww=w+.018,dd=d+.027;
 // Surround the real opening; there is no solid slab beneath the basin.
 b(g,m.top,(ww-bw)/2,.035,dd,-(ww+bw)/4,y,0);b(g,m.top,(ww-bw)/2,.035,dd,(ww+bw)/4,y,0);
 for(const sign of [-1,1]){b(g,m.top,bw,.035,(dd-bd)/2,0,y,sign*(dd+bd)/4);
 b(g,m.metal,bw+.017,.01,.014,0,y+.021,sign*bd/2);b(g,m.metal,.014,.01,bd+.017,sign*bw/2,y+.021,0);
 b(g,m.metal,bw,deep,.009,0,y-deep/2,sign*bd/2);b(g,m.metal,.009,deep,bd,sign*bw/2,y-deep/2,0)}
 b(g,m.metal,bw,.009,bd,0,y-deep,0);cy(g,m.black,s,s,.005,0,y-deep+.009,0);
 const tz=-bd/2-.055;
 cy(g,m.metal,.023,.025,.057,0,y+.045,tz);
 tube(g,m.metal,[[0,y+.055,tz],[0,y+.28,tz],[0,y+.325,tz+.055],[0,y+.30,tz+.115],[0,y+.24,tz+.12]],.012);
 b(g,m.handle,.011,.077,.012,.034,y+.13,tz).rotation.x=.17;
}
export function furniture(root:T.Group,i:Item,p:Project,m:Mats,joints:Joint[]) {
 const g=group(root,i.x,0,i.z);g.rotation.y=-i.rotation*Math.PI/180;
 const w=i.w,d=i.d,h=i.h,k=i.kind, half=w/2,dep=d/2;
 const addJoint=(j:T.Group,name:string,move:Joint['move'],open:number)=>{
 const n=joints.filter(v=>v.id.startsWith(i.id+':')).length+1;
 const a:Joint={id:i.id+':'+n,name,pivot:j,move,closed:move==='drawer'?j.position.z:0,open,amount:0,target:0};
 j.userData.jointId=a.id;joints.push(a)
 };
 if(k==='lamp'){
 const top=p.room.height,low=top-Math.min(h,top-.24),shade=Math.min(.57,Math.max(.09,h*.55));g.position.y=low;
 cy(g,m.black,.045,.045,.025,0,top-low-.015,0);cy(g,m.black,.004,.004,Math.max(.01,top-low-shade),0,(top-low+shade)/2,0);
 const r=Math.min(w,d)*.48;const shadeG=group(g);shadeG.scale.set(w/Math.min(w,d),shade/.21,d/Math.min(w,d));turned(shadeG,m.handle,[[.012,.21],[.04,.205],[r*.64,.147],[r,.012],[r,.004],[r*.92,.012],[r*.62,.13],[.015,.19]],0,0,0);cy(shadeG,m.light,r*.86,r*.86,.008,0,.012,0);return;
 }
 if(k==='table'||k==='chair'){
 const chair=k==='chair',seat=chair?h*.52:h,th=chair?.046:.055;
 splash(g,chair?m.sage:m.walnut,w,th,d,0,seat-th/2,0);
 for(const a of [-1,1])for(const s of [-1,1]){
 const leg=cy(g,m.oak,chair?.019:.033,chair?.014:.027,seat-th,a*w*.38,(seat-th)/2,s*d*.35);leg.rotation.z=a*(chair?-.058:-.028)}
 if(chair){for(const side of [-1,1])cy(g,m.oak,.015,.015,h-seat,side*w*.39,(seat+h)/2,-d*.39);
 face(g,m.sage,w*.96,h*.24,.06,0,h*.86,-d*.41,.045).rotation.x=-.07}
 else {garnish(g,m,0,h,0);ware(g,m,-w*.28,h+.001,d*.14,.83);cup(g,m,w*.27,h,d*.12)}
 return;
 }
 if(k==='hood'){g.position.y=Math.min(1.65,p.room.height-.3);
 b(g,m.metal,w,.07,d,0,.035,0);const hh=Math.min(h,.27);
 cy(g,m.metal,.15,Math.min(w,d)*.55,hh,0,hh*.55+.03,-.01,4).rotation.y=Math.PI/4;
 b(g,m.metal,w*.3,Math.max(.04,p.room.height-g.position.y-hh),d*.46,0,(p.room.height-g.position.y+hh)/2,-d*.17);
 for(const s of [-1,1]){b(g,m.burner,w*.35,.009,d*.64,s*w*.22,-.003,0);cy(g,m.light,.019,.019,.009,s*w*.35,-.005,d*.39)}return;
 }
 const hi=k==='upper';const lift=hi?Math.max(.5,Math.min(1.48,p.room.height-h-.03)):0;
 g.position.y=lift;
 const toe=hi?0:.085,top=h,front=dep+.012,innerH=Math.max(.16,top-toe-.04),t=.019;
 const fridge=k==='fridge', oven=k==='oven', tall=k==='tall', island=k==='island', isBase=!hi&&!fridge&&!tall;
 const im=fridge?m.indoor:m.shell;
 // Finished cheeks and the back of a free-standing island also carry the selected finish.
 for(const sign of [-1,1])b(g,fridge?m.metal:m.front,.005,top-toe,d-.004,sign*(half+.0004),(top+toe)/2,0);
 if(island){b(g,m.front,w,top-toe,.018,0,(top+toe)/2,-dep);
 const count=Math.floor(w/.032);for(let n=0;n<count;n++)b(g,m.front,.012,top-toe-.009,.012,(n+.5)*w/count-half,(top+toe)/2,-dep-.015);}
 // Short upstand and stone backsplash follow only modules standing against a wall;
 // omit the panel wherever the matching real wall opening would intersect it.
 if(isBase&&!island){
 const wall=i.rotation===0?'north':i.rotation===90?'east':i.rotation===180?'south':'west';
 const at=i.rotation%180===0?i.x:i.z,edge=i.rotation===0?i.z:i.rotation===90?p.room.width-i.x:i.rotation===180?p.room.depth-i.z:i.x;
 const finishH=.52;
 const blocked=p.room.openings.some(o=>o.wall===wall&&Math.abs(o.offset-at)<(o.width+w)/2&&o.sill<h+finishH&&o.sill+o.height>h);
 if(!blocked&&edge-dep<.14){b(g,m.top,w-.001,finishH,.016,0,h+finishH/2,-dep+.014);
 b(g,m.handle,w-.002,.009,.019,0,h+finishH-.006,-dep+.017);}
 }

 // Carcass is hollow and each shelf has a real inside surface.
 for(const s of [-1,1])b(g,im,t,top-toe,d,s*(half-t/2),(top+toe)/2,0);
 b(g,im,w, t,d,0,toe+t/2,0);b(g,im,w-t*2,innerH,.016,0,(top+toe)/2,-dep+.014);
 if(k!=='sink')b(g,im,w,t,d,0,top-t/2,0);
 if(!hi)b(g,m.reveal,w-.032,toe,Math.max(.05,d-.095),0,toe/2,-.029);
 if(hi){b(g,m.light,w*.93,.009,.017,0,-.008,dep-.06)}
 const panelMat=fridge?m.metal:m.front;
 const door=(x:number,y:number,ww:number,hh:number,hinge:number,label:string,window=false)=>{
 const q=group(g,x-hinge*ww/2,y,front);
 if(window){for(const a of [-1,1]){b(q,panelMat,ww*.115,hh,.027,hinge*ww*.5+a*ww*.441,0,0);
 b(q,panelMat,ww*.77,hh*.08,.027,hinge*ww*.5,a*hh*.455,0)}
 const glassMat=m.glazed;b(q,glassMat,ww*.8,hh*.85,.012,hinge*ww/2,0,-.005);
 }else face(q,panelMat,ww,hh,.024,hinge*ww/2,0,0,.006);
 pull(q,m,hinge*(ww-.042),hi?-hh*.34:hh*.34,.012,Math.min(hh*.24,.17),true);
 for(const a of [-1,1]){b(q,m.metal,.033,.024,.016,hinge*.027,a*hh*.33,-.021)}
 if(fridge){for(const s of [-1,1]){b(q,m.indoor,ww*.82,.023,.095,hinge*ww/2,s*hh*.23,-.063);
 b(q,m.glass,ww*.82,.044,.009,hinge*ww/2,s*hh*.23+.025,-.111)}}
 addJoint(q,label,'door',-hinge*1.72);
 };
 const drawer=(y:number,hh:number,ww:number,x=0)=>{
 const q=group(g,x,y,front);face(q,m.front,ww,hh,.025,0,0,0,.006);
 const dd=d*.78; b(q,m.shell,ww-.055,.014,dd,0,-hh*.36,-dd/2-.014);
 for(const a of [-1,1]){b(q,m.shell,.012,hh*.57,dd,a*(ww/2-.03),-hh*.08,-dd/2-.014);b(q,m.metal,.008,.014,dd,a*(ww/2-.017),-hh*.27,-dd/2-.014)}
 b(q,m.shell,ww-.06,hh*.56,.012,0,-hh*.08,-dd-.016);pull(q,m,0,hh*.22,.013,Math.min(ww*.36,.225));
 addJoint(q,'Выдвижной ящик','drawer',Math.min(d*.72,.48));
 };
 if(oven){
 const ah=Math.min(.57,innerH*.77), y=toe+(innerH-ah)*.48;
 drawer(toe+(y-toe)*.47,Math.max(.025,y-toe-.012),w-.012);
 // Dark chamber is built from panels, not a solid block.
 b(g,m.black,w-.052,ah,.018,0,y+ah*.5,-dep+.035);for(const s of [-1,1])b(g,m.black,.017,ah,d*.9,s*(half-.04),y+ah*.5,-.012);
 b(g,m.black,w-.052,.018,d*.9,0,y+.012,-.012);b(g,m.black,w-.052,.018,d*.9,0,y+ah-.008,-.012);
 for(let n=0;n<9;n++)b(g,m.metal,.006,.006,d*.63,(n-4)*w*.081,y+ah*.39,-.011);
 const q=group(g,0,y,front);
 for(const side of [-1,1]){b(q,m.black,w*.09,ah,.027,side*(w*.452),ah/2,0);b(q,m.black,w*.82,ah*.15,.027,0,ah/2+side*ah*.425,0)}
 face(q,m.glazed,w*.826,ah*.708,.008,0,ah*.5,.006,.008);
 pull(q,m,0,ah*.88,.018,w*.73);addJoint(q,'Духовка','hatch',Math.PI*.465);
 const cpY=(y+ah+h)/2;b(g,m.black,w-.014,Math.max(.025,h-y-ah-.008),.027,0,cpY,front);
 for(const s of [-1,1])cy(g,m.metal,.023,.023,.02,s*w*.32,cpY,front+.025).rotation.x=Math.PI/2;
 b(g,m.burner,.082,.026,.008,0,cpY,front+.018);
 }else if(fridge||tall||hi){
 const ys=fridge?4:hi?1:3;for(let n=1;n<=ys;n++){const yy=toe+innerH*(n/(ys+1));
 b(g,fridge?m.metal:m.shell,w-.045,.014,d*.86,0,yy,-.019);
 if(n%2&&w>.35){ware(g,m,-w*.14,yy+.008,-.01,Math.min(1,w/.48));cup(g,m,w*.19,yy+.008,.015)}
 if(fridge&&n%2===0){for(let j=0;j<3;j++){cy(g,j===1?m.green:m.ceramic,.02,.025,.095,(j-1)*w*.15,yy+.058,-.03);cy(g,m.handle,.02,.02,.014,(j-1)*w*.15,yy+.109,-.03)}}}
 if(fridge){const split=innerH*.34;door(0,toe+split/2,w-.012,split-.008,-1,'Морозильник');door(0,toe+split+(innerH-split)/2,w-.012,innerH-split-.008,-1,'Холодильник')}
 else if(w>.72){for(const s of [-1,1])door(s*w/4,(top+toe)/2,w*.5-.006,top-toe-.007,-s,hi?'Верхний шкаф':'Пенал',false)}
 else door(0,(top+toe)/2,w-.009,top-toe-.007,1,hi?'Верхний шкаф':'Пенал',hi&&i.id===p.items.find(v=>v.kind==='upper')?.id);
 }else if(k==='sink'){door(0,(top+toe)/2,w-.01,top-toe-.008,1,'Тумба под мойкой');for(const s of [-1,1])cy(g,m.metal,.018,.018,h*.52,s*w*.1,h*.3,-d*.24)}
 else {
 const dh=(h-toe)*.27,rest=h-toe-dh;
 if(island&&w>1.1){for(const s of [-1,1]){drawer(h-dh/2,dh-.006,w/2-.008,s*w/4);door(s*w/4,toe+rest/2,w/2-.008,rest-.01,-s,'Шкаф острова')}}
 else {drawer(h-dh/2,dh-.006,w-.012);door(0,toe+rest/2,w-.012,rest-.01,1,'Нижний шкаф')}
 b(g,m.shell,w-.055,.017,d*.8,0,toe+rest*.46,-.01);ware(g,m,0,toe+rest*.46+.009,0);
 }
 if(isBase){const y=h+.02;
 if(k==='sink')sinkTop(g,m,w,d,y);
 else {splash(g,m.top,w+.007,.039,d+(island?.10:.027),0,y,0);
 if(oven){splash(g,m.glass,w*.88,.009,d*.84,0,y+.024,0);
 for(const a of [-1,1])for(const s of [-1,1]){const rr=Math.min(w,d)*(a*s>0?.122:.153);
 const ring=tor(g,m.burner,rr,.0027,a*w*.213,y+.031,s*d*.199);ring.rotation.x=Math.PI/2;}}
 if(island){garnish(g,m,-w*.28,y+.022,0);ware(g,m,w*.24,y+.022,.025);cup(g,m,w*.05,y+.022,.075)}
 else if(k==='base'&&i.id===p.items.find(v=>v.kind==='base')?.id){
 const board=splash(g,m.walnut,w*.47,.019,d*.54,-w*.12,y+.031,0);board.rotation.z=.09;
 garnish(g,m,w*.24,y+.02,-d*.23);
 for(let n=0;n<2;n++){const xx=-w*.32+n*.088;cy(g,m.brine,.031,.033,.082,xx,y+.067,-dep*.68);cy(g,m.handle,.033,.033,.014,xx,y+.113,-dep*.68)}
 }
 }}
}
