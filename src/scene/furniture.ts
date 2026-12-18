import * as T from 'three';
import type {Item, Project} from '../core';
import type {Mats} from './surfaces';
import {box as b,cyl as cy,tor,tube,turned,rounded as face,splash,group} from './geometry';

// Rounded panels expand ~1.25 mm on either side of the nominal rectangle.
// Removing 5 mm from each pitch leaves about 2.5 mm *clear* between fronts.
const faceAllowance=.005;
function frontAxis(pivot:T.Group,offset:number){
 // Put the pin at the outside face; otherwise a 24 mm leaf swings through a
 // closed neighbour when a real 2–3 mm reveal replaces the old oversized slot.
 pivot.position.z+=offset;
 for(const child of pivot.children)child.position.z-=offset;
 for(const zone of (pivot.userData.collider??[]) as T.Box3[]){zone.min.z-=offset;zone.max.z-=offset}
}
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
function pull(g:T.Object3D,m:Mats,x:number,y:number,z:number,length:number,vertical=false,finish=m.handle){
 const h=group(g,x,y,z);if(vertical)h.rotation.z=Math.PI/2;
 b(h,finish,length,.012,.014,0,0,.03);
 for(const side of [-1,1]) b(h,finish,.012,.015,.029,side*(length*.42),0,.017)
}
function sinkTop(g:T.Object3D,m:Mats,w:number,d:number,y:number,blind=0,round=false) {
 const w0=Math.min(w*.61,.5),d0=Math.min(d*.55,.36),bw=blind?Math.min(.395,w0):w0,bd=blind?Math.min(.247,d0):d0,s=.027,deep=.145,ww=w-.00025,dd=d+.027;
 const radius=Math.min(.203,w*.35,d*.319);
 if(blind||round){
 // A cutout is subtracted from the same stone mesh, using the exact bowl pose.
 // At the minimum 1.08 × .52 m, the bowl, collar and tap stay inside the body.
 const yaw=-blind*Math.PI/6,c=Math.cos(yaw),sn=Math.sin(yaw),x=-blind*.084,z=blind?.019:0;
 const slab=new T.Shape([new T.Vector2(-ww/2,-dd/2),new T.Vector2(ww/2,-dd/2),new T.Vector2(ww/2,dd/2),new T.Vector2(-ww/2,dd/2)]);
 const corners=round?Array.from({length:56},(_,j)=>[Math.cos(-j*Math.PI/28)*radius,Math.sin(-j*Math.PI/28)*radius]):[[-bw/2,-bd/2],[-bw/2,bd/2],[bw/2,bd/2],[bw/2,-bd/2]];
 const notch=new T.Path(corners.map(([u,v])=>new T.Vector2(x+u*c+v*sn,-(z-u*sn+v*c))));notch.closePath();slab.holes.push(notch);
 const geometry=new T.ExtrudeGeometry(slab,{depth:.035,bevelEnabled:false,curveSegments:1}),stone=new T.Mesh(geometry,m.top);
 stone.rotation.x=-Math.PI/2;stone.position.y=y-.0175;stone.castShadow=stone.receiveShadow=true;g.add(stone);
 const rotated=group(g,x,0,z);rotated.rotation.y=yaw;g=rotated;
 }else{
 // Surround the real opening; there is no solid slab beneath the basin.
 b(g,m.top,(ww-bw)/2,.035,dd,-(ww+bw)/4,y,0);b(g,m.top,(ww-bw)/2,.035,dd,(ww+bw)/4,y,0);
 for(const sign of [-1,1])b(g,m.top,bw,.035,(dd-bd)/2,0,y,sign*(dd+bd)/4);
 }
 if(round){
 const r=radius,profile=[[.001,-deep],[r*.74,-deep],[r*.85,-deep+.015],[r-.003,.013],[r+.011,.018],[r+.011,.024],[r-.012,.024],[r-.016,.013],[r*.82,-deep+.021],[r*.72,-deep+.009],[.001,-deep+.009]];
 const mesh=new T.Mesh(new T.LatheGeometry(profile.map(([rr,yy])=>new T.Vector2(rr,yy)),56),m.metal);
 mesh.position.y=y;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);cy(g,m.black,s,s,.004,0,y-deep+.012,0);
 }else{
 for(const sign of [-1,1]){
 b(g,m.metal,bw+.017,.01,.014,0,y+.021,sign*bd/2);b(g,m.metal,.014,.01,bd+.017,sign*bw/2,y+.021,0);
 b(g,m.metal,bw,deep,.009,0,y-deep/2,sign*bd/2);b(g,m.metal,.009,deep,bd,sign*bw/2,y-deep/2,0)}
 b(g,m.metal,bw,.009,bd,0,y-deep,0);cy(g,m.black,s,s,.005,0,y-deep+.009,0);
 }
 const tz=-(round?radius:bd/2)-.055;
 cy(g,m.metal,.023,.025,.057,0,y+.045,tz);
 tube(g,m.metal,[[0,y+.055,tz],[0,y+.28,tz],[0,y+.325,tz+.055],[0,y+.30,tz+.115],[0,y+.24,tz+.12]],.012);
 b(g,m.metal,.011,.077,.012,.034,y+.13,tz).rotation.x=.17;
 return g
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
 const top=p.room.height,drop=Math.min(h,top-.24),shade=Math.min(.23,drop*.58),cableL=Math.max(.012,drop-shade-.034);g.position.y=top-drop;
 // Ceiling rose sits flush against the slab, with cable and collars touching at both ends.
 cy(g,m.black,.075,.069,.032,0,drop-.016,0);cy(g,m.metal,.023,.023,.024,0,drop-.04,0);
 cy(g,m.black,.004,.004,cableL,0,shade+cableL/2,0);cy(g,m.black,.023,.021,.036,0,shade-.002,0);
 const r=Math.min(w,d)*.48;const shadeG=group(g);shadeG.scale.set(w/Math.min(w,d),shade/.21,d/Math.min(w,d));
 turned(shadeG,m.black,[[.012,.21],[.04,.205],[r*.64,.147],[r,.012],[r,.004],[r*.92,.012],[r*.62,.13],[.015,.19]],0,0,0);cy(shadeG,m.light,r*.86,r*.86,.008,0,.012,0);return;
 }
 if(k==='table'||k==='chair'){
 const chair=k==='chair';if(chair)g.userData.actionId='seat:'+i.id;const seat=chair?h*.52:h,th=chair?.046:.055;
 splash(g,chair?m.sage:m.walnut,w,th,d,0,seat-th/2,0);
 for(const a of [-1,1])for(const s of [-1,1]){
 const leg=cy(g,m.oak,chair?.019:.033,chair?.014:.027,seat-th,a*w*.38,(seat-th)/2,s*d*.35);leg.rotation.z=a*(chair?-.058:-.028)}
 if(chair){for(const side of [-1,1])cy(g,m.oak,.015,.015,h-seat,side*w*.39,(seat+h)/2,-d*.39);
 face(g,m.sage,w*.96,h*.24,.06,0,h*.86,-d*.41,.045).rotation.x=-.07}
 else {garnish(g,m,0,h,0);ware(g,m,-w*.28,h+.001,d*.14,.83);cup(g,m,w*.27,h,d*.12)}
 return;
 }
 if(k==='hood'){g.userData.actionId='hood-light';g.position.y=Math.min(1.65,p.room.height-.3);
 b(g,m.metal,w,.07,d,0,.035,0);const hh=Math.min(h,.27);
 cy(g,m.metal,.15,Math.min(w,d)*.55,hh,0,hh*.55+.03,-.01,4).rotation.y=Math.PI/4;
 b(g,m.metal,w*.3,Math.max(.04,p.room.height-g.position.y-hh),d*.46,0,(p.room.height-g.position.y+hh)/2,-d*.17);
 for(const s of [-1,1]){b(g,m.burner,w*.35,.009,d*.64,s*w*.22,-.003,0);cy(g,m.hoodLight,.019,.019,.009,s*w*.35,-.005,d*.39)}return;
 }
 const hi=k==='upper'||k==='microwave';const lift=hi?Math.max(.5,Math.min(1.48,p.room.height-h-.03)):0;
 g.position.y=lift;
 if(k==='upper'&&i.blind){
 const sign=i.blind==='right'?1:-1;
 // A five-sided wall cabinet: both backs stand on the walls, the fifth side
 // is a real diagonal opening, and horizontal shelves follow the case shape.
 const frame=.019,cutX=w*(.36/.68),cutZ=d*(.36/.68);
 const pts=[[-half,-dep],[half,-dep],[half,dep],[half-cutX,dep],[-half,-dep+cutZ]].map(([x,z])=>new T.Vector2(x*sign,z));
 const solid=(height:number,thickness:number,mat:T.Material,inset=0)=>{
 const poly=new T.Shape(),center=new T.Vector2(sign*half*.18,-dep*.13);
 pts.forEach((v,n)=>{
 const q=v.clone().lerp(center,inset);if(n===0)poly.moveTo(q.x,-q.y);else poly.lineTo(q.x,-q.y)
 });poly.closePath();
 const geometry=new T.ExtrudeGeometry(poly,{depth:thickness,bevelEnabled:false,curveSegments:1});
 const o=new T.Mesh(geometry,mat);o.rotation.x=-Math.PI/2;o.position.y=height;o.castShadow=o.receiveShadow=true;g.add(o);
 };
 solid(0,frame,m.shell);solid(h-frame,frame,m.shell);
 for(const [u,v] of [[0,1],[1,2],[2,3],[4,0]]){
 const A=pts[u],B=pts[v],wall=b(g,m.shell,A.distanceTo(B),h,.018,(A.x+B.x)/2,h/2,(A.y+B.y)/2);
 wall.rotation.y=-Math.atan2(B.y-A.y,B.x-A.x);
 }
 for(const level of [.34,.67])solid(h*level,.017,m.shell,.095);
 const ends=sign===1?[pts[4],pts[3]]:[pts[3],pts[4]],A=ends[0],B=ends[1],theta=Math.atan2(B.y-A.y,B.x-A.x);
 const length=A.distanceTo(B),f=group(g,(A.x+B.x)/2,0,(A.y+B.y)/2);f.rotation.y=-theta;
 const stile=.022;
 for(const k of [-1,1])b(f,m.front,stile,h,.025,k*(length-stile)*.5,h*.5,.03035);
 // Allow for the bevel of the diagonal leaf as well as the clear seam.
 const leafW=Math.max(.05,length-2*(stile+.00385)),leafH=h-.008,hand=i.hinge==='right'?-1:1;
 const q=group(f,-hand*leafW/2,h*.5,.030);
 face(q,m.front,leafW,leafH,.023,hand*leafW/2,0,0,.007);
 pull(q,m,hand*(leafW-.047),-leafH*.31,.011,Math.min(.165,leafH*.32),true);
 for(const f of [-1,1]){b(q,m.metal,.039,.025,.014,hand*.022,leafH*.32*f,-.013);b(q,m.metal,.026,.018,.017,hand*.006,leafH*.32*f,-.022)}
 ware(g,m,-sign*half*.19,h*.34+.018,-dep*.28,.91);cup(g,m,sign*half*.39,h*.67+.019,-dep*.24);
 frontAxis(q,.0135);addJoint(q,'Верхний угловой шкаф','door',-hand*Math.PI*.5);
 return
 }
 const toe=hi?0:.085,top=h,front=dep+.012,innerH=Math.max(.16,top-toe-.04),t=.019;
 const fridge=k==='fridge', oven=k==='oven', tall=k==='tall', island=k==='island', isBase=!hi&&!fridge&&!tall;
 const integrated=fridge&&i.installation==='integrated';
 const cornerWet=k==='cornerBase'&&i.cornerSink===true&&w>=1.08&&d>=.52,wet=k==='sink'||cornerWet;
 const im=fridge?m.indoor:m.shell;
 // Finished cheeks and the back of a free-standing island also carry the selected finish.
 for(const sign of [-1,1])b(g,fridge&&!integrated?m.steel:m.front,.005,top-toe,d-.004,sign*(half+.0004),(top+toe)/2,0);
 if(island){b(g,m.front,w,top-toe,.018,0,(top+toe)/2,-dep);
 const count=Math.floor(w/.032);for(let n=0;n<count;n++)b(g,m.front,.012,top-toe-.009,.012,(n+.5)*w/count-half,(top+toe)/2,-dep-.015);}
 // The fitted run only bridges a measured scribe/handle clearance. A cabinet
 // moved across an aisle or over an opening never creates a detached slab.
 let blindDepth=.62,joinedCorner=false;
 if(isBase&&!island){
 const wall=i.rotation===0?'north':i.rotation===90?'east':i.rotation===180?'south':'west';
 const origin=p.items.find(it=>it.id===i.id)??i, at=i.rotation%180===0?origin.x:origin.z,edge=i.rotation===0?origin.z:i.rotation===90?p.room.width-origin.x:i.rotation===180?p.room.depth-origin.z:origin.x;
 const finishH=Math.max(.15,Math.min(1.48,p.room.height-.65-.03)-h);
 const panels=(side:typeof wall,at:number,direction:number,span:number,draw:(xc:number,yc:number,w:number,h:number)=>void)=>{
 const holes=p.room.openings.filter(o=>o.wall===side).map(o=>{const x=(o.offset-at)*direction;return {l:x-o.width/2-.022,r:x+o.width/2+.022,b:o.sill-.021,t:o.sill+o.height+.021}});
 const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
 const xs=[...new Set([-span/2,span/2,...holes.flatMap(o=>[clamp(o.l,-span/2,span/2),clamp(o.r,-span/2,span/2)])])].sort((a,b)=>a-b);
 for(let j=1;j<xs.length;j++){const x=(xs[j-1]+xs[j])/2,active=holes.filter(o=>x>o.l&&x<o.r);
 const ys=[...new Set([h,h+finishH,...active.flatMap(o=>[clamp(o.b,h,h+finishH),clamp(o.t,h,h+finishH)])])].sort((a,b)=>a-b);
 for(let k=1;k<ys.length;k++){const y=(ys[k-1]+ys[k])/2;if(!active.some(o=>y>o.b&&y<o.t))draw(x,y,xs[j]-xs[j-1],ys[k]-ys[k-1])}}
 };
 const allows=(s:string,at:number,span:number,bot:number,top:number)=>!p.room.openings.some(o=>o.wall===s&&Math.abs(o.offset-at)<(o.width+span)/2&&o.sill<top&&o.sill+o.height>bot);
 if(edge-dep<.14)panels(wall,at,[0,90].includes(i.rotation)?1:-1,w,(x,y,width,height)=>b(g,m.top,width,height,.016,x,y,-dep+.014));
 if(k==='cornerBase'&&edge-dep<.10){
 const sign=i.blind==='right'?1:-1,a=i.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),turn=(i.rotation+(sign===1?90:270))%360;
 const side=turn===90?'east':turn===270?'west':turn===180?'south':'north',near=side==='east'?p.room.width-origin.x:side==='west'?origin.x:side==='south'?p.room.depth-origin.z:origin.z;
 const mid=side==='east'||side==='west'?origin.z:origin.x;
 for(const n of p.items){
 if(!['base','cornerBase','oven','dishwasher','sink'].includes(n.kind)||n.rotation!==turn||Math.abs(n.h-h)>.003)continue;
 const dx=n.x-origin.x,dz=n.z-origin.z,gap=-s*dx+c*dz-dep-n.w/2;
 if(Math.abs(c*dx+s*dz-sign*(half-n.d/2))>.018||gap<-.002||gap>.055)continue;
 if(!allows(side,mid,d,0,h))continue;
 blindDepth=n.d;joinedCorner=true;
 // A colour-matched L-post turns onto the perpendicular front; the counter
 // above and the recessed plinth below extend only as far as the real case.
 if(gap>.003){const clear=gap+.0002,zc=dep+gap/2;
 b(g,m.front,.024,h-toe,clear,sign*(half-n.d-.012),(h+toe)/2,zc);
 b(g,m.shell,n.d-.035,h-toe,clear,sign*(half-n.d*.5+.01),(h+toe)/2,zc);
 b(g,m.reveal,n.d-.085,toe,clear,sign*(half-n.d/2+.033),toe/2,zc);
 b(g,m.top,n.d+.027,.039,clear,sign*(half-n.d/2),h+.02,zc);
 }
 if(near-half<.055){const dir=[0,270].includes(i.rotation)?1:-1,offset=.009+gap/2;
 panels(side,mid+dir*offset,dir,d+gap-.018,(z,y,depth,height)=>b(g,m.top,.016,height,depth,sign*(half-.014),y,z+offset));}
 break;
 }
 }
 }
 // Carcass is hollow and each shelf has a real inside surface.
 for(const s of [-1,1])b(g,im,t,top-toe,d,s*(half-t/2),(top+toe)/2,0);
 b(g,im,w, t,d,0,toe+t/2,0);b(g,im,w-t*2,innerH,.016,0,(top+toe)/2,-dep+.014);
 if(!wet)b(g,fridge?m.metal:im,w,t,d,0,top-t/2,0);
 if(fridge){b(g,m.metal,w-.008,top-toe,.009,0,(top+toe)/2,-dep);for(let n=0;n<6;n++)b(g,m.reveal,w*.48,.008,.004,0,toe+.016*n,-dep-.005)}
 if(!hi)b(g,m.reveal,w-.001,toe,Math.max(.05,d-.095),0,toe/2,-.029);
 if(k==='upper'){b(g,m.front,w-.002,.014,d-.002,0,.005,0);b(g,m.metal,w-.045,.009,.016,0,-.005,dep-.054);b(g,m.light,w-.052,.004,.012,0,-.010,dep-.054)}
 const panelMat=fridge&&!integrated?m.steel:m.front;
 const door=(x:number,y:number,ww:number,hh:number,hinge:number,label:string,window=false)=>{
 // The pivot is outside the gasket: bins stay within the casing clearance and the
 // handle clears an adjacent run even on a fully integrated unit.
 const q=group(g,x-hinge*ww/2,y,front+(fridge?.016:0));
 // Flush finger channel when a wall leaves too little room for a projecting bar.
 const placed=p.items.find(v=>v.id===i.id)??i,a=i.rotation*Math.PI/180,hx=placed.x+q.position.x*Math.cos(a)-q.position.z*Math.sin(a),hz=placed.z+q.position.x*Math.sin(a)+q.position.z*Math.cos(a);
 const pocket=fridge&&Math.min(hx,hz,p.room.width-hx,p.room.depth-hz)<.064;
 // Separate the leaf, pull and door bins. A single thick box around all three
 // reports a phantom obstruction at the hinge when a fridge is between units.
 const zone=(cx:number,cy:number,cz:number,bw:number,bh:number,bd:number)=>new T.Box3(
 new T.Vector3(cx-bw/2,cy-bh/2,cz-bd/2),new T.Vector3(cx+bw/2,cy+bh/2,cz+bd/2));
 q.userData.collider=[zone(hinge*ww/2,0,0,ww-.004,hh-.004,.022),zone(hinge*(ww-.042),hi?-hh*.34:hh*.34,pocket?.013:.032,.016,Math.min(hh*.24,.17),pocket?.004:.038)];
 if(fridge)for(const sign of [-1,1])q.userData.collider.push(zone(hinge*ww/2,sign*hh*.23,-.065,ww*.81,.06,.099));
 if(fridge){const rim=group(q,hinge*ww*.5,0,-.016);
 b(rim,m.reveal,ww-.046,.012,.014,0,hh*.5-.024,0);b(rim,m.reveal,ww-.046,.012,.014,0,-hh*.5+.024,0);
 for(const sign of [-1,1])b(rim,m.reveal,.011,hh-.048,.014,sign*(ww*.5-.024),0,0);
 }
 if(window){for(const a of [-1,1]){b(q,panelMat,ww*.115,hh,.027,hinge*ww*.5+a*ww*.441,0,0);
 b(q,panelMat,ww*.77,hh*.08,.027,hinge*ww*.5,a*hh*.455,0)}
 const glassMat=m.glazed;b(q,glassMat,ww*.8,hh*.85,.012,hinge*ww/2,0,-.005);
 }else face(q,panelMat,ww,hh,.024,hinge*ww/2,0,0,.006);
 if(pocket){face(q,m.reveal,.021,Math.min(hh*.29,.23),.003,hinge*(ww-.042),hh*.34,.013,.006)}
 else pull(q,m,hinge*(ww-.042),hi?-hh*.34:hh*.34,.012,Math.min(hh*.24,.17),true,fridge&&!integrated?m.black:m.handle);
 for(const a of [-1,1]){b(q,m.metal,.033,.024,.016,hinge*.027,a*hh*.33,-.021)}
 if(fridge){for(const s of [-1,1]){b(q,m.indoor,ww*.82,.023,.095,hinge*ww/2,s*hh*.23,-.063);
 b(q,m.glass,ww*.82,.044,.009,hinge*ww/2,s*hh*.23+.025,-.111)}}
 if(!fridge)frontAxis(q,.014);addJoint(q,label,'door',-hinge*Math.PI*.5);
 };
 const drawer=(y:number,hh:number,ww:number,x=0)=>{
 const q=group(g,x,y,front);face(q,m.front,ww,hh,.025,0,0,0,.004);
 const dd=d*.78; b(q,m.shell,ww-.055,.014,dd,0,-hh*.36,-dd/2-.014);
 for(const a of [-1,1]){b(q,m.shell,.012,hh*.57,dd,a*(ww/2-.03),-hh*.08,-dd/2-.014);b(q,m.metal,.008,.014,dd,a*(ww/2-.017),-hh*.27,-dd/2-.014)}
 b(q,m.shell,ww-.06,hh*.56,.012,0,-hh*.08,-dd-.016);pull(q,m,0,hh*.22,.013,Math.min(ww*.36,.225));
 addJoint(q,'Выдвижной ящик','drawer',Math.min(d*.72,.48));
 };
 const singleHinge=i.hinge==='right'?-1:1;
 if(k==='dishwasher'||k==='microwave'){
 const micro=k==='microwave',bot=toe+.029,ah=micro?Math.min(.392,top-bot-.026):top-bot-.026,iw=w-.065,ctrl=micro?Math.min(.11,w*.21):0,ww=w-ctrl-.009;
 // Enclosed lining with guide rails. Fixed baskets rest on guides; no free-floating rack.
 b(g,m.metal,iw,ah,.018,0,bot+ah*.5,-dep+.028);b(g,m.metal,iw,.016,d-.04,0,bot,0);
 if(!micro){for(const f of [.28,.65]){const y=bot+f*ah,bw=w-.085,bd=d*.77;
 for(const z of [-1,1]){b(g,m.metal,bw,.009,.009,0,y,z*bd/2);b(g,m.metal,bw,.008,.008,0,y+.068,z*bd/2)}
 for(const x of [-1,1]){b(g,m.metal,.015,.013,bd+.02,x*bw/2,y,0);b(g,m.metal,.009,.009,bd,x*bw/2,y+.068,0);for(const z of [-1,0,1])b(g,m.metal,.007,.072,.007,x*bw/2,y+.035,z*bd/2)}
 for(let j=1;j<=9;j++)b(g,m.metal,.006,.006,bd,-bw/2+bw*j/10,y,0);
 }}else cy(g,m.glazed,Math.min(iw,d)*.39,Math.min(iw,d)*.39,.014,0,bot+.016,0);
 const q=group(g,micro?-ctrl/2-singleHinge*ww/2:0,micro?bot+ah/2:bot,front);
 if(micro){const side=singleHinge,mid=side*ww/2;
 for(const t of [-1,1]){b(q,m.black,ww*.13,ah,.028,mid+t*ww*.435,0,0);b(q,m.black,ww*.74,ah*.16,.028,mid,t*ah*.42,0)}
 b(q,m.glazed,ww*.75,ah*.69,.012,mid,0,.006);pull(q,m,side*(ww-.026),0,.015,ah*.53,true,m.metal);
 b(g,m.black,ctrl-.003,ah,.025,half-ctrl/2-.002,bot+ah/2,front);b(g,m.glass,ctrl*.66,ah*.19,.008,half-ctrl/2,bot+ah*.72,front+.017);
 cy(g,m.metal,ctrl*.2,ctrl*.2,.018,half-ctrl/2,bot+ah*.32,front+.021).rotation.x=Math.PI/2;
 addJoint(q,'Микроволновка','door',-side*Math.PI*.5);
  const shelf=bot+ah+.008,storage=top-shelf;
 if(storage>.13){b(g,m.shell,w-.024,.018,d-.012,0,shelf,0);
 const cap=group(g,0,top-.004,front+.014);face(cap,m.front,w-faceAllowance,storage-.008,.023,0,-storage*.5,-.014,.005);
 pull(cap,m,0,-storage+.026,-.002,Math.min(.14,w*.33));addJoint(cap,'Антресоль над СВЧ','hatch',-Math.PI*.48);}
 }else{face(q,m.front,w-.01,ah,.026,0,ah/2,0,.005);b(q,m.metal,w-.025,ah-.027,.009,0,ah/2,-.019);
 pull(q,m,0,ah-.048,.014,Math.min(w*.51,.32));addJoint(q,'Посудомойка','hatch',Math.PI*.47)}
 }else if(k==='cornerBase'){
 const sign=i.blind==='right'?-1:1,blank=Math.max(.04,Math.min(w-.18,blindDepth+.080)),dw=w-blank;
 // Hide only the portion physically behind the return. Keep the 80 mm
 // exposed corner post and the complete leaf; do not model a facade or
 // overlapping countertop *through* the perpendicular cabinet.
 const shown=joinedCorner?Math.min(blank,.080):blank;
 face(g,m.front,shown-faceAllowance,top-toe-faceAllowance,.023,sign*(blank-w/2-shown/2),(top+toe)/2,front,.003);
 if(!cornerWet)b(g,m.shell,w-.045,.016,d*.86,0,toe+innerH*.5,-.016);
 door(sign*blank/2,(top+toe)/2,dw-faceAllowance,top-toe-faceAllowance,-sign,'Угловая тумба');
 }else if(oven){
 const ah=Math.min(.57,innerH*.77), y=toe+(innerH-ah)*.48;
 drawer(toe+(y-toe)*.47,Math.max(.025,y-toe-.012),w-.012);
 // Dark chamber is built from panels, not a solid block.
 b(g,m.black,w-.052,ah,.018,0,y+ah*.5,-dep+.035);for(const s of [-1,1])b(g,m.black,.017,ah,d*.9,s*(half-.04),y+ah*.5,-.012);
 b(g,m.black,w-.052,.018,d*.9,0,y+.012,-.012);b(g,m.black,w-.052,.018,d*.9,0,y+ah-.008,-.012);
 const rackW=w-.09,rackD=d*.68,rackY=y+ah*.39;
 for(const a of [-1,1]){b(g,m.metal,.023,.015,rackD+.028,a*(rackW/2+.005),rackY-.008,-.011);
 b(g,m.metal,rackW,.007,.008,0,rackY,-.011+a*rackD/2)}
 for(let n=0;n<11;n++)b(g,m.metal,.006,.006,rackD,(n-5)*rackW*.095,rackY,-.011);
 const q=group(g,0,y,front);
 for(const side of [-1,1]){b(q,m.black,w*.09,ah,.027,side*(w*.452),ah/2,0);b(q,m.black,w*.82,ah*.15,.027,0,ah/2+side*ah*.425,0)}
 face(q,m.glazed,w*.826,ah*.708,.008,0,ah*.5,.006,.008);
 pull(q,m,0,ah*.88,.018,w*.73,false,m.metal);addJoint(q,'Духовка','hatch',Math.PI*.465);
 const cpY=(y+ah+h)/2;b(g,m.black,w-.014,Math.max(.025,h-y-ah-.008),.027,0,cpY,front);
 for(const s of [-1,1])cy(g,m.metal,.023,.023,.02,s*w*.32,cpY,front+.025).rotation.x=Math.PI/2;
 b(g,m.burner,.082,.026,.008,0,cpY,front+.018);
 }else if(fridge||tall||hi){
 const ys=fridge?4:hi?1:3;for(let n=1;n<=ys;n++){const yy=toe+innerH*(n/(ys+1));
 b(g,fridge?m.glazed:m.shell,w-.045,.014,d*(fridge?.67:.86),0,yy,fridge?-d*.099:-.019);if(fridge)b(g,m.indoor,w-.048,.012,.014,0,yy,d*.235);
 if(!fridge&&n%2&&w>.35){ware(g,m,-w*.14,yy+.008,-.01,Math.min(1,w/.48));cup(g,m,w*.19,yy+.008,.015)}
 if(fridge&&n%2===1){for(let j=0;j<3;j++){cy(g,j===1?m.green:m.ceramic,.02,.025,.095,(j-1)*w*.15,yy+.058,-.03);cy(g,m.metal,.02,.02,.014,(j-1)*w*.15,yy+.109,-.03)}}}
 if(fridge){const split=innerH*.34;door(0,toe+split/2,w-.012,split-.008,singleHinge,'Морозильник');door(0,toe+split+(innerH-split)/2,w-.012,innerH-split-.008,singleHinge,'Холодильник')}
 else if(w>.72){for(const s of [-1,1])door(s*w/4,(top+toe)/2,w*.5-faceAllowance,top-toe-faceAllowance,-s,hi?'Верхний шкаф':'Пенал',false)}
 else door(0,(top+toe)/2,w-faceAllowance,top-toe-faceAllowance,singleHinge,hi?'Верхний шкаф':'Пенал',false);
 }else if(k==='sink'){if(w>.74){for(const side of [-1,1])door(side*w/4,(top+toe)/2,w/2-faceAllowance,top-toe-faceAllowance,-side,'Тумба под мойкой')}else door(0,(top+toe)/2,w-faceAllowance,top-toe-faceAllowance,singleHinge,'Тумба под мойкой')}
 else {
 const dh=(h-toe)*.27,rest=h-toe-dh;
 if(island&&w>1.1){for(const s of [-1,1]){drawer(h-dh/2,dh-faceAllowance,w/2-faceAllowance,s*w/4);door(s*w/4,toe+rest/2,w/2-faceAllowance,rest-faceAllowance,-s,'Шкаф острова')}}
 else {drawer(h-dh/2,dh-faceAllowance,w-faceAllowance);door(0,toe+rest/2,w-faceAllowance,rest-faceAllowance,singleHinge,'Нижний шкаф')}
 b(g,m.shell,w-.055,.017,d*.8,0,toe+rest*.46,-.01);ware(g,m,0,toe+rest*.46+.009,0);
 }
 if(isBase){const y=h+.02;
 if(wet){
 const bowl=sinkTop(g,m,w,d,y,cornerWet?(i.blind==='right'?1:-1):0,'sinkShape' in i&&i.sinkShape==='round');
 const underside=y-.149,trap=toe+innerH*.53;
 cy(bowl,m.indoor,.031,.024,.044,0,underside-.019,0);
 tube(bowl,m.indoor,[[0,underside-.033,0],[0,trap+.035,0],[.012,trap,-.012],[.057,trap-.014,-.044],[.099,trap+.038,-.086],[.105,trap+.062,-.145],[.105,trap+.062,-Math.min(dep-.055,.232)]],.019);
 }

 else {if(island)splash(g,m.top,w+.025,.039,d+.10,0,y,0);else b(g,m.top,w-.00025,.039,d+.027,0,y,0);
 if(oven){splash(g,m.glass,w*.88,.009,d*.84,0,y+.024,0);
 for(const a of [-1,1])for(const s of [-1,1]){const rr=Math.min(w,d)*(a*s>0?.122:.153);
 const ring=tor(g,m.burner,rr,.0027,a*w*.213,y+.031,s*d*.199);ring.rotation.x=Math.PI/2;}}
 if(island){garnish(g,m,-w*.28,y+.022,0);ware(g,m,w*.24,y+.022,.025);cup(g,m,w*.05,y+.022,.075)}
 else if(k==='base'&&i.id===p.items.find(v=>v.kind==='base')?.id){
 const board=splash(g,m.walnut,w*.47,.019,d*.54,-w*.12,y+.031,0);board.rotation.z=.09;
 garnish(g,m,w*.24,y+.02,-d*.23);
 for(let n=0;n<2;n++){const xx=-w*.32+n*.088;cy(g,m.brine,.031,.033,.082,xx,y+.067,-dep*.68);cy(g,m.metal,.033,.033,.014,xx,y+.113,-dep*.68)}
 }
 }}
}
