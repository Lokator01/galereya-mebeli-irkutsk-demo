import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {OBB} from 'three/addons/math/OBB.js';
import type {Project,Store,Opening,Item} from '../core';
import {surfaces,studioMap} from './surfaces';
import {room,spawn,fits} from './room';
import {group,compact,freeGeometry} from './geometry';
import {furniture,type Joint} from './furniture';
import {atlas,identify} from './atlas';
import {fallback} from './fallback';
import {playFoley} from './foley';
import {closeRemaining} from './damping';
import {comparison} from './comparison';
import './scene.css';

type Mode='orbit'|'walk'|'seat';
type Preview={project:Project,id:string,mode:'item'|'opening'|'wall',cancel?:boolean};

export function mountScene(root:HTMLElement,store:Store):void {
 // A closed planner tab/hidden mobile pane must not allocate a WebGL context.
 if(!root.clientWidth||!root.getClientRects().length){
  root.innerHTML='<div style="min-height:290px" aria-label="Область 3D-просмотра"></div>';
  const observer=new ResizeObserver(()=>{if(root.clientWidth&&root.getClientRects().length){observer.disconnect();mountScene(root,store)}});observer.observe(root);return;
 }
 root.innerHTML='<div class="ks"><div class="ks-view"><canvas tabindex="0" aria-label="Интерактивная 3D-кухня"></canvas><i class="ks-aim" hidden></i><div class="ks-context" hidden></div><div class="ks-stick" hidden aria-label="Джойстик движения"><i></i></div><div class="ks-pop" aria-live="polite"></div></div><div class="ks-action"><button type="button" data-walk>Пройтись по кухне</button><div class="ks-shots" role="group" aria-label="Ракурс кухни"><button data-shot="interior">Интерьер</button><button data-shot="detail">Фасады вблизи</button><button data-shot="corner">Стык гарнитура</button><button data-shot="overview">Вся комната</button><button data-shot="plan">Сверху</button><button data-shot="window">Вид из окна</button></div><select hidden data-view aria-label="Ракурс кухни"><option value="detail">Фасады вблизи</option><option value="interior">Интерьер</option><option value="corner">Стык гарнитура</option><option value="overview">Вся комната</option><option value="plan">Вид сверху</option><option value="window">Вид из окна</option></select><div class="ks-motions"><button type="button" data-zoom="in" aria-label="Приблизить">+</button><button type="button" data-zoom="out" aria-label="Отдалить">−</button></div><button type="button" data-use hidden>Взаимодействовать · E</button><select data-part aria-label="Открыть элемент кухни"><option value="">Открыть элемент…</option></select><button type="button" data-sit>Сесть на стул</button><button type="button" data-cut>Срез стен</button><div class="ks-times" role="group" aria-label="Время суток"><button data-period="day">День</button><button data-period="evening">Вечер</button><button data-period="sunset">Закат</button><button data-period="night">Ночь</button></div><details class="ks-lights"><summary>Освещение</summary><div><button data-light="room">Свет комнаты</button><button data-light="hood">Свет вытяжки</button><button data-light="sun">Солнечный свет</button></div></details><div class="ks-damping" role="group" aria-label="Доводчики"><span>Закрывание фасадов</span><button type="button" data-soft-mode="on" aria-pressed="true">С доводчиком</button><button type="button" data-soft-mode="off" aria-pressed="false">Без доводчика</button><button type="button" data-compare>Сравнить ход дверцы</button></div><button type="button" data-sound aria-pressed="false">Звук выключен</button><button type="button" data-flat>Эскиз без 3D</button></div><p class="ks-guide"></p></div>';
 const find=<E extends HTMLElement>(s:string)=>root.querySelector<E>(s)!;
 const stage=find<HTMLDivElement>('.ks'),view=find<HTMLDivElement>('.ks-view'),canvas=find<HTMLCanvasElement>('canvas'),walkBtn=find<HTMLButtonElement>('[data-walk]'),use=find<HTMLButtonElement>('[data-use]'),sitBtn=find<HTMLButtonElement>('[data-sit]'),cut=find<HTMLButtonElement>('[data-cut]'),context=find<HTMLElement>('.ks-context');
 const shot=find<HTMLSelectElement>('[data-view]'),part=find<HTMLSelectElement>('[data-part]'),stick=find<HTMLElement>('.ks-stick'),aim=find<HTMLElement>('.ks-aim'),guide=find<HTMLElement>('.ks-guide'),pop=find<HTMLElement>('.ks-pop');
 let renderer:T.WebGLRenderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{fallback(root,store,'WebGL недоступен.');return;}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.035,110),sw=surfaces(),environment=studioMap();
 scene.background=new T.Color('#ded9cc');scene.environment=environment;scene.environmentIntensity=.58;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;renderer.outputColorSpace=T.SRGBColorSpace;
 const isMobile=matchMedia('(pointer:coarse)').matches,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const maxRatio=Math.min(devicePixelRatio||1,isMobile?1.25:1.5);let ratio=maxRatio;renderer.setPixelRatio(ratio);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const ambient=new T.HemisphereLight('#f0f3ff','#a99577',1.1),sun=new T.DirectionalLight('#fff0d6',1.95),fill=new T.DirectionalLight('#dcecf4',.6);
 sun.castShadow=true;sun.shadow.mapSize.set(isMobile?512:1024,isMobile?512:1024);sun.shadow.normalBias=.004;sun.shadow.bias=-.00018;sun.shadow.radius=3;sun.shadow.camera.near=.1;sun.shadow.camera.far=50;
 const roomLamp=new T.PointLight('#ffe3b5',16,13,2),hoodLamp=new T.SpotLight('#fff0ce',5,4,.79,.64,2);
 scene.add(ambient,sun,sun.target,fill,roomLamp,hoodLamp,hoodLamp.target);fill.position.set(-2,3,5);
 const times={
 day:{sun:2.4,sky:'#ffffff',ambient:.79,light:'#fff0da',room:9,elevation:2.75,skyLight:'#eef3ff',back:'#dbe1de'},
 evening:{sun:.76,sky:'#c2c9d4',ambient:.48,light:'#ffdcab',room:18,elevation:1.05,skyLight:'#c9d8ed',back:'#98a6b7'},
 sunset:{sun:2.16,sky:'#f4b191',ambient:.44,light:'#ffaf73',room:12,elevation:.51,skyLight:'#f7cdc2',back:'#d2a588'},
 night:{sun:.13,sky:'#394b71',ambient:.16,light:'#99b5fa',room:24,elevation:1.70,skyLight:'#9ab7e8',back:'#26354e'}
 };let period:keyof typeof times='day';
 const lighting={room:true,hood:true,sun:true};let cutaway=true,chairId='',activeShot='interior',framed=true,lastFramedAspect=0;
 const itemNodes=new Map<string,T.Group>(),itemStamps=new Map<string,string>();
 let bake:ReturnType<typeof atlas>|undefined;
 let architecture=new T.Group(),roomStamp='',originalLight='',shadowStamp='';
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=!reduce;controls.dampingFactor=.15;controls.maxPolarAngle=Math.PI*.482;controls.minDistance=.3;controls.enablePan=true;controls.rotateSpeed=.48;controls.zoomSpeed=.8;
 let p=store.get(),model=new T.Group(),walls={} as Record<Opening['wall'],T.Group>,joints:Joint[]=[],mode:Mode='orbit',stopped=false,visible=true,frame=0,last=0,dirty=0;
 let yaw=0,pitch=0,joystickX=0,joystickY=0,noteTimer=0,walkTransition:{from:T.Vector3,to:T.Vector3,q0:T.Quaternion,q1:T.Quaternion,t:number}|null=null;
 let stood:{pos:T.Vector3,yaw:number,pitch:number}|null=null;
 let saved:{pos:T.Vector3,target:T.Vector3}|null=null,oldDim='',keys=new Set<string>(),stickId:number|null=null,held:{id:number,x:number,y:number,ox:number,oy:number,moved:boolean}|null=null;
 let resize:ResizeObserver|null=null,visibility:IntersectionObserver|null=null,ms=0,samples=0,avg=0,lowFrames=0;
 let lid:T.Object3D|null=null;let unsubscribe=()=>{};const abort=new AbortController(),sig={signal:abort.signal};
 scene.add(model);model.add(architecture);const ray=new T.Raycaster(),xy=new T.Vector2(),forward=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
 // All static geometry shares a small material atlas, except articulated subtrees.
 function batch(node:T.Object3D){node.updateWorldMatrix(true,true);
 function flatten(holder:T.Object3D){for(const o of [...holder.children]){
 if(o instanceof T.Mesh){if(holder!==node)node.attach(o)}
 else if(o.userData.jointId||o.userData.actionId){if(holder!==node)node.attach(o);compact(o)}
 else{flatten(o);holder.remove(o)}
 }}flatten(node);
 // Do not batch already baked pivots a second time.
 const js=node.children.filter(c=>c.userData.jointId||c.userData.actionId);js.forEach(o=>node.remove(o));compact(node);js.forEach(o=>node.add(o));
 }
 // Quiet cabinet-contact cues. Audio is never requested before the user opts in.
 let audio:AudioContext|undefined,sound=false;
 let soft=p.softClose;
 const softButtons=[...root.querySelectorAll<HTMLButtonElement>('[data-soft-mode]')];
 function syncSoft(){for(const b of softButtons)b.setAttribute('aria-pressed',String((b.dataset.softMode==='on')===soft));root.dataset.softClose=String(soft)}syncSoft();
 for(const b of softButtons)b.addEventListener('click',()=>{const next=b.dataset.softMode==='on';if(next!==soft)store.edit(p=>{p.softClose=next})},sig);
 comparison(root,abort.signal);
 function contact(type:Parameters<typeof playFoley>[1]='switch',soften=false){
 if(audio&&audio.state==='running'&&sound)playFoley(audio,type,soften)
 }
 const soundButton=find<HTMLButtonElement>('[data-sound]');
 soundButton.addEventListener('click',async()=>{if(sound){sound=false;if(audio)void audio.suspend().catch(()=>{})}
 else{try{audio??=new AudioContext();await audio.resume();sound=true;contact()}catch{sound=false;note('Звук недоступен на этом устройстве.')}}
 soundButton.setAttribute('aria-pressed',String(sound));soundButton.textContent=sound?'Звук включён':'Звук выключен'},sig);
 function note(s:string){pop.textContent=s;window.clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>pop.textContent='',2600);wake(2)}
 function wake(n=2){dirty=Math.max(dirty,n);if(!stopped&&visible&&!document.hidden&&!frame){frame=requestAnimationFrame(tick)}}
 function positionShot(name:string){
 activeShot=name;shot.value=name;root.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shot===name)));
 const {width:w,depth:d,height:h}=p.room,aspect=Math.max(.4,view.clientWidth/Math.max(1,view.clientHeight));
 framed=true;lastFramedAspect=aspect;camera.fov=name==='interior'?59:48;
 const corner=p.items.find(i=>i.kind==='cornerBase'),win=p.room.openings.find(o=>o.kind==='window');
 if(name==='window'&&win){
 const hor=win.wall==='south'||win.wall==='north',x=hor?win.offset:win.wall==='west'?0:w,z=!hor?win.offset:win.wall==='north'?0:d,normal=new T.Vector3(win.wall==='west'?1:win.wall==='east'?-1:0,0,win.wall==='north'?1:win.wall==='south'?-1:0);
 const distance=Math.max(.56,Math.min(1.75,win.width/(1.10*Math.max(.78,aspect)),win.height*1.12));
 controls.target.set(x,win.sill+win.height*.55,z);camera.position.copy(controls.target).addScaledVector(normal,distance);camera.position.y+=.045;camera.fov=52;
 }else if(name==='corner'&&corner){
 const a=corner.rotation*Math.PI/180, sign=corner.blind==='right'?1:-1;
 const point=(x:number,y:number,z:number)=>new T.Vector3(corner.x+Math.cos(a)*x-Math.sin(a)*z,y,corner.z+Math.sin(a)*x+Math.cos(a)*z);
 const widthScale=Math.max(1,1.14/aspect);controls.target.copy(point(sign*(corner.w*.5-.40),1.27,corner.d*.5));camera.position.copy(controls.target).add(point(-sign*1.12*widthScale,.24,1.51*widthScale).sub(point(0,0,0)));camera.fov=52;
 }else if(name==='interior'){
 // Frame the *actual* kitchen, not the midpoint of the back wall. A tall
 // appliance at the outer end of an L/U otherwise disappears off-screen.
 const pts:T.Vector3[]=[];const fridge=p.items.find(i=>i.kind==='fridge');
 for(const it of p.items){if(['chair','table','lamp'].includes(it.kind))continue;
 const dx=(it.rotation%180?it.d:it.w)/2,dz=(it.rotation%180?it.w:it.d)/2,base=baseY(it);
 for(const x of [-dx,dx])for(const z of [-dz,dz])for(const y of [base,base+it.h])pts.push(new T.Vector3(it.x+x,y,it.z+z));}
 if(!pts.length)pts.push(new T.Vector3(0,0,0),new T.Vector3(w,h*.70,d));
 const bounds=new T.Box3().setFromPoints(pts);bounds.getCenter(controls.target);
 const toward=new T.Vector3(p.layout==='u'?.28:fridge&&fridge.rotation===90?-.65:-.35,.24,1).normalize();
 const right=new T.Vector3().crossVectors(camera.up,toward).normalize(),up=new T.Vector3().crossVectors(toward,right).normalize();
 const halfV=Math.tan(camera.fov*Math.PI/360),halfH=halfV*aspect;
 let distance=.3;for(const point of pts){const q=point.clone().sub(controls.target);distance=Math.max(distance,q.dot(toward)+Math.max(Math.abs(q.dot(right))/halfH,Math.abs(q.dot(up))/halfV)*1.09)}
 camera.position.copy(controls.target).addScaledVector(toward,distance);
 if(aspect<.93&&corner&&fridge&&[90,270].includes(fridge.rotation)){
  // In portrait, photograph the working corner from *inside* the room.
  // Frame the fridge AND the prep run up to its actual elbow. The separate
  // overview keeps every wall and every module available.
  const west=fridge.rotation===270,focus=p.items.find(i=>i.kind==='cornerBase'&&i.blind===(west?'left':'right'))??corner;
  const eye=new T.Vector3(w*(west?.82:.18),Math.min(1.48,h*.60),d-.13),marks:number[]=[];
  for(const it of [fridge,focus]){
   const dx=(it.rotation%180?it.d:it.w)/2,dz=(it.rotation%180?it.w:it.d)/2;
   for(const x of [-dx,dx])for(const z of [-dz,dz])marks.push(Math.atan2(it.x+x-eye.x,eye.z-it.z-z));
  }
  let lo=Math.min(...marks),hi=Math.max(...marks);
  if(west)hi+=.12;else lo-=.12;
  const yaw=(hi+lo)/2,extended=Math.tan((hi-lo)/2)*1.10;
  camera.fov=Math.min(103,Math.max(58,2*Math.atan(extended/aspect)*180/Math.PI));
  camera.position.copy(eye);controls.target.copy(eye).add(new T.Vector3(Math.sin(yaw),-.085,-Math.cos(yaw)).multiplyScalar(Math.max(1.3,eye.z-d*.36)));
 }
 } else if(name==='detail'){
 const front=p.items.find(i=>['sink','base','oven','cornerBase'].includes(i.kind)),a=(front?.rotation??0)*Math.PI/180,tx=front?.x??w*.5,tz=front?.z??d*.3;
 controls.target.set(tx,Math.min(1.04,h*.4),tz);camera.position.copy(controls.target).add(new T.Vector3(-Math.sin(a)*1.76+Math.cos(a)*.38,.42,Math.cos(a)*1.76+Math.sin(a)*.38));camera.fov=49;
 }else if(name==='overview'){const radius=Math.max(w,d)*(aspect<1?1.45:1.08);controls.target.set(w*.5,.53,d*.48);camera.position.copy(controls.target).add(new T.Vector3(-.72,.80,1.04).multiplyScalar(radius))}
 else{controls.target.set(w*.5,0,d*.5);camera.position.set(w/2,Math.max(d/(2*Math.tan(Math.PI*24/180)),w/(2*Math.tan(Math.PI*24/180)*aspect))*1.13,d*.5+.002)}
 controls.maxDistance=Math.max(w,d)*4;camera.updateProjectionMatrix();controls.update();wake(3);
 }
 function shapes(j:Joint):OBB[]{
 const node=j.pivot;node.updateWorldMatrix(true,false);
 let parts:T.Box3[]|undefined=node.userData.collider;
 if(!parts){const local=new T.Box3(),mat=new T.Matrix4(),inv=node.matrixWorld.clone().invert();node.updateWorldMatrix(true,true);
 node.traverse(mesh=>{if(!(mesh instanceof T.Mesh))return;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
 const bounds=mesh.geometry.boundingBox as T.Box3|null;if(bounds)local.union(bounds.clone().applyMatrix4(mat.multiplyMatrices(inv,mesh.matrixWorld)))});
 parts=node.userData.collider=local.isEmpty()?[]:[local]}
 const out:OBB[]=node.userData.obb??(node.userData.obb=parts.map(()=>new OBB()));
 for(let k=0;k<parts.length;k++){const box=out[k],local=parts[k];box.fromBox3(local).applyMatrix4(node.matrixWorld);local.getCenter(box.center).applyMatrix4(node.matrixWorld);box.halfSize.multiplyScalar(.995)}
 return out;
 }
 function panelFree(x:number,z:number,which?:Joint){
 // A person occupies a vertical column, not the axis-aligned shadow of an open door.
 const at=new T.Vector3(x,0,z),near=new T.Vector3();
 for(const j of which?[which]:joints){if(!which&&j.amount<.002)continue;
 for(const box of shapes(j)){at.y=T.MathUtils.clamp(box.center.y,.09,1.66);box.clampPoint(at,near);if(at.distanceToSquared(near)<.175*.175)return false}}
 return true
 }
 function fitsEntrance(x:number,z:number){
 if(fits(p,x,z))return true;
 const r=.185,w=p.room.width,d=p.room.depth;
 for(const o of p.room.openings){if(o.kind!=='door'||o.sill>.05||o.height<1.72)continue;
 const h=o.wall==='south'||o.wall==='north',offset=(h?x:z)-o.offset;
 const depth=o.wall==='south'?z-d:o.wall==='north'?-z:o.wall==='east'?x-w:-x;
 if(depth<=-r||depth>1.60||Math.abs(offset)>(o.width/2+(depth>.25?.24:0))-r)continue;
 if(depth>.19||joints.some(j=>j.id==='opening:'+o.id&&j.amount>.16))return true;
 }return false;
 }
 function avoid(){if(mode!=='walk')return;const goal=walkTransition?walkTransition.to:camera.position;if(fitsEntrance(goal.x,goal.z)&&panelFree(goal.x,goal.z))return;const s=spawn(p,goal,(x,z)=>panelFree(x,z));
 if(!s){exitWalk();note('Нет свободного места для прогулки. Освободите проход в плане.');return}
 if(walkTransition)walkTransition.to.set(s[0],Math.min(1.60,p.room.height-.25),s[1]);else camera.position.set(s[0],Math.min(1.60,p.room.height-.25),s[1]);}
 function baseY(i:Item){return i.kind==='lamp'?p.room.height-Math.min(i.h,p.room.height-.24):['upper','microwave'].includes(i.kind)?Math.max(.5,Math.min(1.48,p.room.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,p.room.height-.3):0}
 function lights(){
 const warm=p.materials.light==='warm',hoff=p.items.find(i=>i.kind==='hood'),pendant=p.items.find(i=>i.kind==='lamp'),w=p.room.width,d=p.room.depth,h=p.room.height;
 const win=p.room.openings.find(o=>o.kind==='window'),side=win?.wall??'east',at=win?.offset??d*.5;
 const wx=side==='west'?0:side==='east'?w:at,wz=side==='north'?0:side==='south'?d:at;
 const wy=win?win.sill+win.height*.61:h*.67;
 const nx=side==='east'?1:side==='west'?-1:0,nz=side==='south'?1:side==='north'?-1:0;
 const preset=times[period];sun.position.set(wx+nx*4+nz*.94,wy+preset.elevation,wz+nz*4+nx*.94);
 sun.target.position.set(wx-nx*2-nz*.47,wy-preset.elevation*.5,wz-nz*2-nx*.47);
 sun.intensity=lighting.sun?preset.sun:0;sun.color.set(preset.light);scene.background=new T.Color(lighting.sun?preset.back:'#49515d');scene.environmentIntensity=(lighting.sun?preset.ambient*.48:.06)+(lighting.room?.16:0);
 const span=Math.max(w,d)*.78+.65;Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});sun.shadow.camera.updateProjectionMatrix();
 ambient.intensity=.10+(lighting.sun?preset.ambient:0)+(lighting.room?.26:0);ambient.color.set(preset.skyLight);fill.intensity=lighting.sun?preset.ambient*.45:.06;ambient.groundColor.set(warm?'#b49a7e':'#b0aaa1');
 roomLamp.position.set(pendant?.x??w*.52,pendant?h-pendant.h-.04:h-.53,pendant?.z??d*.57);
 roomLamp.color.set(warm?'#ffdab1':'#fff6eb');roomLamp.intensity=lighting.room?preset.room:0;
 hoodLamp.visible=!!hoff&&lighting.hood;if(hoff){hoodLamp.position.set(hoff.x,baseY(hoff)-.025,hoff.z);hoodLamp.target.position.set(hoff.x,.35,hoff.z)}
 for(const [m,on] of [[sw.m.light,lighting.room],[sw.m.hoodLight,lighting.hood]] as const){m.emissive.set(warm?'#ffe4b9':'#f5f8ff');m.emissiveIntensity=on?2:0;m.color.set(on?'#fff5dc':'#86827a')}
 sw.m.ceiling.emissiveIntensity=lighting.room?.16:.015;sw.m.sky.color.set(lighting.sun?preset.sky:'#414f65');
 root.dataset.period=period;root.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.period===period)));
 root.dataset.roomLight=lighting.room?'on':'off';root.dataset.hoodLight=lighting.hood&&hoff?'on':'off';root.dataset.sunLight=lighting.sun?'on':'off';
 root.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>{const k=b.dataset.light as keyof typeof lighting;b.setAttribute('aria-pressed',String(lighting[k]));b.disabled=k==='hood'&&!hoff});
 }
 function toggleLight(key:keyof typeof lighting){contact();lighting[key]=!lighting[key];lights();renderer.shadowMap.needsUpdate=true;note(({sun:'Солнечный свет',hood:'Свет вытяжки',room:'Свет комнаты'})[key]+(lighting[key]?' · включён':' · выключен'));wake(2)}
 root.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.period as keyof typeof times;lighting.sun=true;lighting.room=true;lights();renderer.shadowMap.needsUpdate=true;wake(3)},sig));
 function menu(){
 find<HTMLButtonElement>('[data-shot="window"]').hidden=!p.room.openings.some(o=>o.kind==='window');
 find<HTMLButtonElement>('[data-shot="corner"]').hidden=!p.items.some(i=>i.kind==='cornerBase');
 part.replaceChildren(new Option('Открыть элемент…',''));const counts:Record<string,number>={};for(const j of joints){const n=(counts[j.name]??0)+1;counts[j.name]=n;part.add(new Option(j.name+(n>1?' '+n:''),j.id))}
 part.hidden=!joints.length;sitBtn.disabled=!p.items.some(i=>i.kind==='chair');
 }
 function rebuildRoom(project:Project){
 const prev=new Map(joints.filter(j=>j.id.startsWith('opening:')).map(j=>[j.id,[j.amount,j.target]]));joints=joints.filter(j=>!j.id.startsWith('opening:'));
 model.remove(architecture);freeGeometry(architecture);architecture=group(model);walls=room(architecture,project,sw.m,joints);lid=architecture.getObjectByName('lid')??null;
 for(const j of joints){const prior=prev.get(j.id);if(prior){j.amount=prior[0];j.target=prior[1]}}
 }
 function update(project:Project){
 const layoutChanged=p.layout!==project.layout;
 if(layoutChanged){
 // The next preset is a new installation, not the last cabinet mid-swing.
 if(mode!=='orbit')exitWalk();window.clearTimeout(noteTimer);pop.textContent='';
 for(const field of ['travel','obstacle','lastInteraction','open','interactionState'])delete root.dataset[field];
 for(const j of joints){j.amount=j.target=0;delete j.pivot.userData.blockedDirection;delete j.pivot.userData.moving}
 itemStamps.clear();roomStamp='';
 }
 p=project;soft=p.softClose;syncSoft();const matKey=JSON.stringify(p.materials);if(originalLight!==matKey){sw.set(p);originalLight=matKey}
 const rs=JSON.stringify([p.room,p.materials.floor,p.items.some(i=>i.kind==='lamp')]),roomChange=rs!==roomStamp;let structureChanged=roomChange;
 if(roomChange){roomStamp=rs;rebuildRoom(p)}
 const wanted=new Set(p.items.map(i=>i.id));for(const [id,n] of itemNodes)if(!wanted.has(id)){joints=joints.filter(j=>!j.id.startsWith(id+':'));model.remove(n);freeGeometry(n);itemNodes.delete(id);itemStamps.delete(id);structureChanged=true}
 for(const i of p.items){
 const neighbors=i.kind==='cornerBase'?p.items.filter(n=>n.id!==i.id&&['base','cornerBase','oven','dishwasher','sink'].includes(n.kind)&&Math.abs(n.x-i.x)<(i.w+i.d+n.w+n.d)/2&&Math.abs(n.z-i.z)<(i.w+i.d+n.w+n.d)/2):undefined;
 const stamp=JSON.stringify([i,p.room.height,p.room.width,p.room.depth,p.room.openings,p.items.find(x=>x.kind==='upper')?.id,p.items.find(x=>x.kind==='base')?.id,neighbors]);
 let n=itemNodes.get(i.id);
 if(!n||itemStamps.get(i.id)!==stamp){
 const prev=new Map(joints.filter(j=>j.id.startsWith(i.id+':')).map(j=>[j.id,[j.amount,j.target]]));joints=joints.filter(j=>!j.id.startsWith(i.id+':'));
 if(n){model.remove(n);freeGeometry(n)}n=group(model,i.x,0,i.z);itemNodes.set(i.id,n);itemStamps.set(i.id,stamp);
 furniture(n,{...i,x:0,z:0},p,sw.m,joints);
 // furniture uses absolute coordinates for wall adjacency, but geometry belongs to the item.
 // The builder reads the real item from the project when testing the upstand.
 batch(n);for(const j of joints){const prior=prev.get(j.id);if(prior){j.amount=prior[0];j.target=prior[1]}}
 structureChanged=true;
 }else n.position.set(i.x,0,i.z)
 }
 if(structureChanged){bake?.dispose();bake=atlas(model,itemNodes,sw.m);menu();renderer.shadowMap.needsUpdate=true;avoid()}
 lights();const dim=[p.layout,p.room.width,p.room.depth].join(',');if(mode==='orbit'&&dim!==oldDim)positionShot(activeShot);oldDim=dim;
 if(mode==='seat'){if(!p.items.some(i=>i.id===chairId))seat();else positionSeat(chairId,false)}
 root.dataset.front=p.materials.front;root.dataset.layout=p.layout;delete root.dataset.previewId;delete root.dataset.previewXyz;wake(4);
 }
 function updateWalls(){
 if(!walls.north)return;
 const {width:w,depth:d,height:h}=p.room,cp=camera.position;
 const auto=mode==='orbit'&&cutaway;
 if(lid)lid.visible=!auto||(activeShot!=='plan'&&activeShot!=='overview'&&cp.y<h-.03);
 walls.north.visible=!auto||cp.z>-.01;walls.south.visible=!auto||cp.z<d+.01;walls.east.visible=!auto||cp.x<w+.01;walls.west.visible=!auto||cp.x>-.01;
 const stamp=Object.values(walls).map(o=>+o.visible).join('')+ +(lid?.visible??false);if(stamp!==shadowStamp){shadowStamp=stamp;renderer.shadowMap.needsUpdate=true}
 }
 function stopKeys(){keys.clear();joystickX=joystickY=0;stickId=null;stick.firstElementChild?.removeAttribute('style');held=null}
 function walkUI(){
 const first=mode!=='orbit';root.dataset.sceneMode=mode;walkBtn.textContent=first?'Вернуться к проекту':'Пройтись по кухне';walkBtn.setAttribute('aria-pressed',String(first));
 sitBtn.textContent=mode==='seat'?'Встать со стула':'Сесть на стул';sitBtn.setAttribute('aria-pressed',String(mode==='seat'));cut.setAttribute('aria-pressed',String(cutaway));cut.hidden=first;
 find('.ks-shots').hidden=first;find('.ks-motions').hidden=first;use.hidden=!first;aim.hidden=!first;stick.hidden=mode!=='walk'||!isMobile;context.hidden=true;canvas.title='';canvas.style.cursor=first?'grab':'';
 guide.textContent=first?(mode==='walk'?'Ходьба: WASD, стрелки или джойстик. ':'Вы сидите. ')+ 'Потяните экран, чтобы осмотреться. Наведите точку и нажмите E или коснитесь предмета. Esc возвращает к проекту.':'Потяните, чтобы повернуть кухню; колесо или два пальца приближают. Нажмите на дверцу, стул или выключатель.';
 }
 function positionSeat(id:string,turn=true){const i=p.items.find(i=>i.kind==='chair'&&i.id===id);if(!i)return false;
 const a=i.rotation*Math.PI/180;camera.position.set(i.x,Math.min(p.room.height-.12,i.h*.52+.73),i.z);if(turn){yaw=Math.PI-a;pitch=-.095}
 camera.rotation.set(pitch,yaw,0,'YXZ');root.dataset.seatId=id;return true}
 function seat(id?:string){
 if(mode==='seat'&&!id){
 if(stood){walkTransition=null;stopKeys();mode='walk';camera.position.copy(stood.pos);yaw=stood.yaw;pitch=stood.pitch;camera.rotation.set(pitch,yaw,0,'YXZ');stood=null;delete root.dataset.seatId;avoid();walkUI();canvas.focus({preventScroll:true});note('Вы встали. Можно продолжить прогулку.');wake(4)}
 else{exitWalk();note('Вы вернулись к обзору кухни.')}return}
 const chair=id??p.items.filter(i=>i.kind==='chair').sort((a,b)=>Math.hypot(a.x-camera.position.x,a.z-camera.position.z)-Math.hypot(b.x-camera.position.x,b.z-camera.position.z))[0]?.id;
 if(!chair){note('Добавьте стул на плане.');return}
 if(mode==='walk')stood={pos:(walkTransition?.to??camera.position).clone(),yaw,pitch};
 if(mode==='orbit'){stood=null;saved={pos:camera.position.clone(),target:controls.target.clone()}}
 chairId=chair;walkTransition=null;stopKeys();mode='seat';controls.enabled=false;positionSeat(chair);walkUI();canvas.focus({preventScroll:true});note('Вид со стула · потяните экран, чтобы осмотреться');wake(3);
 }
 function enterWalk(){
 const start=spawn(p,undefined,(x,z)=>panelFree(x,z));if(!start){note('Нет свободного прохода. Переставьте предметы в плане.');return}
 saved={pos:camera.position.clone(),target:controls.target.clone()};controls.enabled=false;mode='walk';walkUI();stopKeys();
 const to=new T.Vector3(start[0],Math.min(1.60,p.room.height-.25),start[1]),m=new T.Matrix4().lookAt(to,new T.Vector3(p.room.width*.49,.99,.43),camera.up),q1=new T.Quaternion().setFromRotationMatrix(m);
 euler.setFromQuaternion(q1,'YXZ');yaw=euler.y;pitch=euler.x;walkTransition={from:camera.position.clone(),to,q0:camera.quaternion.clone(),q1,t:reduce?1:0};
 canvas.focus({preventScroll:true});wake(3);
 }
 function exitWalk(){if(mode==='orbit')return;stood=null;delete root.dataset.seatId;mode='orbit';walkTransition=null;stopKeys();controls.enabled=true;if(saved){controls.target.copy(saved.target);camera.position.copy(saved.pos);controls.update()}walkUI();wake(4)}
 function fittedCloser(j:Joint){const owner=p.items.find(i=>j.id.startsWith(i.id+':'));return !!owner&&['base','upper','tall','sink','island','cornerBase','microwave'].includes(owner.kind)&&j.name!=='Микроволновка'}
 function toggle(j:Joint){
 delete root.dataset.obstacle;const blocked=j.pivot.userData.blockedDirection;delete j.pivot.userData.blockedDirection;j.target=blocked==='close'?1:j.target>0?0:1;if(j.target)contact(j.move==='drawer'?'runner':['Морозильник','Холодильник'].includes(j.name)?'seal':'hinge');j.pivot.userData.moving=true;part.value='';root.dataset.lastInteraction=j.id;root.dataset.open=String(!!j.target);root.dataset.interactionState=j.target?'open':'closed';
 note(j.name+(j.target?' · открывается':fittedCloser(j)?soft?' · закрывание с доводчиком':' · закрывание без доводчика':' · закрывается'));wake(4)
 }
 type Focus= {name:string,run:()=>void};
 function targetAt(x:number,y:number,limit=false):Focus|null{xy.set(x,y);ray.setFromCamera(xy,camera);const candidates=ray.intersectObjects(model.children,true);
 for(const hit of candidates){if(limit&&hit.distance>2.7)break;const face=identify(hit);let node:T.Object3D|null=hit.object,id=face?.joint??'',action=face?.action??'';let show=true;
 while(node){if(!node.visible){show=false;break}if(node.userData.jointId)id=node.userData.jointId;if(node.userData.actionId)action=node.userData.actionId;node=node.parent}if(!show)continue;
 if(id){const j=joints.find(j=>j.id===id);if(j)return{name:(j.target?'Закрыть: ':'Открыть: ')+j.name,run:()=>toggle(j)}}
 if(action==='room-light'||action==='hood-light'){const k=action==='room-light'?'room':'hood';return{name:(lighting[k]?'Выключить ':'Включить ')+(k==='room'?'свет комнаты':'свет вытяжки'),run:()=>toggleLight(k)}}
 if(action.startsWith('seat:')&&mode!=='seat'){return{name:'Сесть на стул',run:()=>seat(action.slice(5))}}
 break;
 }return null
 }
 function hit(x:number,y:number,limit=false){const target=targetAt(x,y,limit);if(target){target.run();return}if(limit)note('Подойдите ближе и наведите точку на дверцу, стул или выключатель.')}
 let lastShadow=0,lastHover=0,lastFocus=0;function focusHint(t:number){if(mode==='orbit'||t-lastFocus<140)return;lastFocus=t;const v=targetAt(0,0,true);context.hidden=!v;context.textContent=v?'E · '+v.name:'';use.textContent=v?v.name+' · E':'Взаимодействовать · E';use.setAttribute('aria-label',use.textContent)}
 // Test the swept panel against solid neighbouring modules in 3D, not their labels on the plan.
 const blockBox=new OBB(),blockCenter=new T.Vector3(),blockHalf=new T.Vector3();
 function obstructed(j:Joint,opening:boolean){
 const owner=j.id.split(':')[0],boxes=shapes(j);
 for(const box of boxes){
 if(opening){
 // Check the finished kitchen walls as well as neighboring cabinets. Room doors
 // themselves are allowed to pass their threshold into the external entrance.
 if(owner!=='opening'){const e=box.rotation.elements,h=box.halfSize;
 const rx=Math.abs(e[0])*h.x+Math.abs(e[3])*h.y+Math.abs(e[6])*h.z,rz=Math.abs(e[2])*h.x+Math.abs(e[5])*h.y+Math.abs(e[8])*h.z;
 if(box.center.x-rx<-.009||box.center.z-rz<-.009||box.center.x+rx>p.room.width+.009||box.center.z+rz>p.room.depth+.009){root.dataset.obstacle='wall';return true;}}
 for(const i of p.items){if(i.id===owner)continue;const y=baseY(i);
 blockCenter.set(i.x,y+i.h/2,i.z);blockHalf.set((i.rotation%180?i.d:i.w)/2-.006,i.h/2-.006,(i.rotation%180?i.w:i.d)/2-.006);
 blockBox.center.copy(blockCenter);blockBox.halfSize.copy(blockHalf);if(box.intersectsOBB(blockBox)){root.dataset.obstacle=i.id;return true}}
 }
 for(const peer of joints){if(peer===j||peer.amount<.002)continue;
 for(const b of shapes(peer))if(box.intersectsOBB(b)){root.dataset.obstacle=peer.id;return true;}}
 }return false
 }
 function applyMove(dt:number){
 const ax=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystickX;
 const az=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joystickY;
 const mag=Math.max(1,Math.hypot(ax,az));const dx=(Math.cos(yaw)*ax-Math.sin(yaw)*az)/mag*1.48*dt,dz=(-Math.sin(yaw)*ax-Math.cos(yaw)*az)/mag*1.48*dt;
 if(fitsEntrance(camera.position.x+dx,camera.position.z)&&panelFree(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
 if(fitsEntrance(camera.position.x,camera.position.z+dz)&&panelFree(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
 }
 function tick(t:number){if(stopped||!visible||document.hidden){frame=0;return}frame=-1;
 const elapsed=last?t-last:16,dt=Math.min(.045,Math.max(.001,elapsed/1000));last=t;
 let moving=false;
 if(mode==='orbit'){moving=controls.update(dt)}
 else if(walkTransition){const tr=walkTransition;tr.t=Math.min(1,tr.t+Math.min(elapsed/1000,.4)*2.9);const a=tr.t*tr.t*(3-2*tr.t);camera.position.lerpVectors(tr.from,tr.to,a);camera.quaternion.slerpQuaternions(tr.q0,tr.q1,a);moving=true;if(tr.t>=1)walkTransition=null}
 else if(mode==='walk'){const moveDt=Math.min(elapsed/1000,.22),steps=Math.ceil(moveDt/.035);for(let n=0;n<steps;n++)applyMove(moveDt/steps);camera.rotation.set(pitch,yaw,0,'YXZ');moving=!!(keys.size||joystickX||joystickY)}else camera.rotation.set(pitch,yaw,0,'YXZ');
 for(const j of joints){const d=j.target-j.amount,previous=j.amount,first=!j.pivot.userData.bind;if(!first&&d===0)continue;
 if(d!==0){const dt=Math.min(elapsed/1000,.24);
 if(reduce)j.amount=j.target;
 else if(d<0){const damp=soft&&fittedCloser(j);j.amount=j.target+closeRemaining(-d,dt,damp);
 if(damp&&previous>.23&&j.amount<=.23&&root.dataset.lastInteraction===j.id)note('Доводчик плавно дотягивает фасад')}
 else{const speed=Math.min(2.85,.42+4.2*Math.sqrt(d));j.amount=Math.min(j.target,j.amount+speed*dt)}
 moving=moving||j.amount!==j.target;
 }
 // A batched pivot may include the parent module orientation. Apply movement along its local axes from bind pose.
 const node=j.pivot;const bind=node.userData.bind??(node.userData.bind={q:node.quaternion.clone(),p:node.position.clone()});
 function pose(){node.position.copy(bind.p);node.quaternion.copy(bind.q);
 if(j.move==='door')node.rotateY(j.open*j.amount);else if(j.move==='hatch')node.rotateX(j.open*j.amount);else node.translateZ(j.open*j.amount);
}
 if(d!==0&&(j.amount>.001||previous>.001)){
 const to=j.amount,steps=Math.max(1,Math.ceil(Math.abs(to-previous)/.045));let free=previous;
 for(let i=1;i<=steps;i++){j.amount=previous+(to-previous)*i/steps;pose();const person=mode!=='orbit'&&!walkTransition&&!panelFree(camera.position.x,camera.position.z,j);
 if(person||obstructed(j,d>0)){j.pivot.userData.blockedDirection=d>0?'open':'close';j.target=free;j.amount=free;pose();root.dataset.interactionState='blocked';root.dataset.open=String(free>.001);note(person?'Недостаточно места. Отойдите от фасада.':j.name+' · движению мешает препятствие.');renderer.shadowMap.needsUpdate=true;break}free=j.amount}
 }else pose();
 if(d!==0&&(j.amount===j.target||t-lastShadow>(isMobile?180:95))){renderer.shadowMap.needsUpdate=true;lastShadow=t}
 if(j.pivot.userData.moving&&j.amount===j.target){if(d<0&&j.target===0&&!j.pivot.userData.blockedDirection)contact('latch',soft&&fittedCloser(j));j.pivot.userData.moving=false}
 if(root.dataset.lastInteraction===j.id)root.dataset.travel=j.amount.toFixed(3);
 if(d!==0||(first&&j.amount>0))bake?.joint(j.id);
 }
 // Drop resolution only during motion; a finished view always resolves to native
 // capped DPR. Do not leave a phone staring at the low-detail interaction buffer.
 const wantedRatio=!moving&&dirty<=1?maxRatio:ratio;
 if(renderer.getPixelRatio()!==wantedRatio)renderer.setPixelRatio(wantedRatio);
 updateWalls();renderer.render(scene,camera);focusHint(t);root.dataset.drawCalls=String(renderer.info.render.calls);
 if(mode==='walk'){const cp=camera.position;root.dataset.walkDirection=[yaw.toFixed(3),pitch.toFixed(3)].join(',');root.dataset.walkPosition=[cp.x.toFixed(2),cp.y.toFixed(2),cp.z.toFixed(2)].join(',')}
 if(elapsed>0&&last){avg+=elapsed;samples++;ms+=elapsed;if(ms>=600){root.dataset.activeFps=(1000*samples/avg).toFixed(1);
 const mean=avg/samples;
 if(moving&&mean>50&&samples>1&&ratio>(isMobile?.65:.72)){lowFrames++;
 const n=Math.max(isMobile?.65:.72,Math.min(ratio-.1,ratio*Math.sqrt(40/mean)));if(lowFrames>=1&&n<ratio-.05){ratio=n;lowFrames=0}}
 else if(mean<45)lowFrames=0;samples=ms=avg=0}}
 dirty--;if(dirty>0||moving){frame=requestAnimationFrame(tick)}else{last=0;frame=0}
 }
 function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
 // A preset, unlike a hand-positioned camera, must reframe when the same
 // canvas moves into fullscreen or rotates into portrait on a phone.
 if(framed&&mode==='orbit'&&Math.abs(lastFramedAspect-Math.max(.4,camera.aspect))>.018)positionShot(activeShot);wake(4)}
 controls.addEventListener('start',()=>{framed=false});
 controls.addEventListener('change',()=>wake(2));
 walkBtn.addEventListener('click',()=>mode!=='orbit'?exitWalk():enterWalk(),sig);
 sitBtn.addEventListener('click',()=>seat(),sig);cut.addEventListener('click',()=>{cutaway=!cutaway;walkUI();note(cutaway?'Ближние стены скрываются автоматически':'Показаны все стены');wake(3)},sig);
 root.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach(b=>b.addEventListener('click',()=>positionShot(b.dataset.shot!),sig));
 root.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>b.addEventListener('click',()=>toggleLight(b.dataset.light as keyof typeof lighting),sig));
 shot.addEventListener('change',()=>positionShot(shot.value),sig);part.addEventListener('change',()=>{const j=joints.find(j=>j.id===part.value);if(j)toggle(j)},sig);
 use.addEventListener('click',()=>hit(0,0,true),sig);
 root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{if(mode!=='orbit')return;
 framed=false;forward.subVectors(camera.position,controls.target);const n=T.MathUtils.clamp(forward.length()*(b.dataset.zoom==='in'?.8:1.25),controls.minDistance,controls.maxDistance);
 camera.position.copy(controls.target).add(forward.setLength(n));controls.update();wake(2)},sig));
 const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
 window.addEventListener('keydown',e=>{if(e.code==='Escape'){if(mode!=='orbit')exitWalk();return}
 if(mode==='orbit'||(e.target instanceof Element&&!stage.contains(e.target)))return;
 if(mode==='walk'&&allowed.has(e.code)){keys.add(e.code);e.preventDefault();wake(2)}
 if(e.code==='KeyE'&&!e.repeat)hit(0,0,true)},sig);
 window.addEventListener('keyup',e=>{keys.delete(e.code)},sig);window.addEventListener('blur',stopKeys,sig);
 canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0){if(held)held.moved=true;return}
 held={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false};if(mode!=='orbit')canvas.setPointerCapture(e.pointerId)},sig);
 canvas.addEventListener('pointermove',e=>{if(!held||held.id!==e.pointerId){
 if(mode==='orbit'&&e.pointerType==='mouse'&&performance.now()-lastHover>95){lastHover=performance.now();const r=canvas.getBoundingClientRect(),v=targetAt((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
 canvas.style.cursor=v?'pointer':'grab';canvas.title=v?.name??'Потяните, чтобы повернуть камеру'}
 return}const dx=e.clientX-held.x,dy=e.clientY-held.y;
 if(Math.hypot(e.clientX-held.ox,e.clientY-held.oy)>5)held.moved=true;
 if(mode!=='orbit'&&held.moved&&!walkTransition){yaw-=dx*.0031;pitch=T.MathUtils.clamp(pitch-dy*.0031,-1.23,1.15);wake(3)}
 held.x=e.clientX;held.y=e.clientY},sig);
 canvas.addEventListener('pointerup',e=>{if(!held||held.id!==e.pointerId)return;if(!held.moved){const r=canvas.getBoundingClientRect();hit((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1,mode!=='orbit')}held=null},sig);
 canvas.addEventListener('pointercancel',()=>{held=null},sig);
 function steer(e:PointerEvent){if(stickId!==e.pointerId)return;const r=stick.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/30,ry=(e.clientY-r.top-r.height/2)/30,n=Math.max(1,Math.hypot(rx,ry));joystickX=rx/n;joystickY=ry/n;
 (stick.firstElementChild as HTMLElement).style.transform='translate('+joystickX*22+'px,'+joystickY*22+'px)';wake(2)}
 stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);steer(e)},sig);stick.addEventListener('pointermove',steer,sig);
 stick.addEventListener('lostpointercapture',()=>{stickId=null;joystickX=joystickY=0;stick.firstElementChild?.removeAttribute('style')},sig);
 document.addEventListener('visibilitychange',()=>{stopKeys();last=0;if(!document.hidden)wake()},sig);
 let previewFrame=0,pending:Preview|undefined,previewRoom=false,lastArch=0;
 function onPreview(e:Event){const gesture=(e as CustomEvent<Preview>).detail;if(!gesture?.project||!visible||!view.clientWidth)return;pending=gesture;if(!previewFrame)previewFrame=requestAnimationFrame(flushPreview)}
 function flushPreview(time:number){
 previewFrame=0;const ev=pending;if(!ev||stopped)return;
 // On wall drags recut just the architectural shell, with a bounded rebuild rate.
 if(ev.mode!=='item'&&!ev.cancel&&time-lastArch<80){previewFrame=requestAnimationFrame(flushPreview);return}
 pending=undefined;const draft=ev.project;
 if(ev.mode==='item'){for(const i of draft.items){if(i.id!==ev.id&&i.anchorId!==ev.id)continue;itemNodes.get(i.id)?.position.set(i.x,0,i.z);bake?.owner(i.id);
 if(i.id===ev.id)root.dataset.previewXyz=[i.x,0,i.z].join(',');
 if(i.kind==='lamp'&&i.id===draft.items.find(it=>it.kind==='lamp')?.id)roomLamp.position.set(i.x,draft.room.height-i.h-.04,i.z);
 if(i.kind==='hood'&&i.id===draft.items.find(it=>it.kind==='hood')?.id){hoodLamp.position.set(i.x,baseY(i)-.025,i.z);hoodLamp.target.position.set(i.x,.35,i.z)}
 }}else{lastArch=time;rebuildRoom(draft);previewRoom=!ev.cancel;for(const it of draft.items){const n=itemNodes.get(it.id);if(n&&(n.position.x!==it.x||n.position.z!==it.z)){n.position.set(it.x,0,it.z);bake?.owner(it.id)}}}
 root.dataset.previewId=ev.id;if(ev.cancel){delete root.dataset.previewId;delete root.dataset.previewXyz}if(ev.cancel||time-lastShadow>(isMobile?180:95)){renderer.shadowMap.needsUpdate=true;lastShadow=time}wake(2);
 }
 window.addEventListener('gm:planner-preview',onPreview,sig);
 function teardown(){stopped=true;if(audio)void audio.close().catch(()=>{});if(previewFrame)cancelAnimationFrame(previewFrame);window.clearTimeout(noteTimer);if(frame)cancelAnimationFrame(frame);abort.abort();unsubscribe();visibility?.disconnect();resize?.disconnect();controls.dispose();bake?.dispose();freeGeometry(model);sw.dispose();environment.dispose();sun.shadow.dispose();renderer.dispose()}
 find('[data-flat]').addEventListener('click',()=>{teardown();renderer.forceContextLoss();fallback(root,store,'Включён эскиз без 3D.',()=>mountScene(root,store))},sig);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();teardown();fallback(root,store,'3D-просмотр прерван устройством.',()=>mountScene(root,store))},{...sig,once:true});
 // Scrolling or reparenting into the native dialog can deliver leave + enter
 // in a single callback. Only the newest entry is the current visibility.
 resize=new ResizeObserver(size);resize.observe(view);visibility=new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;if(visible){last=0;wake(2)}else{stopKeys();if(frame)cancelAnimationFrame(frame);frame=0}}, {rootMargin:'80px'});visibility.observe(view);
 update(p);unsubscribe=store.subscribe(next=>{if(!root.isConnected){teardown();return}if(previewFrame){cancelAnimationFrame(previewFrame);previewFrame=0;pending=undefined}if(previewRoom){roomStamp='';previewRoom=false}update(next)});size();walkUI();wake(4);
}
