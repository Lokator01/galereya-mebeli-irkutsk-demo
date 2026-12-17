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
import './scene.css';

type Mode='orbit'|'walk'|'seat';
type Preview={project:Project,id:string,mode:'item'|'opening'|'wall',cancel?:boolean};

export function mountScene(root:HTMLElement,store:Store):void {
 // A closed planner tab/hidden mobile pane must not allocate a WebGL context.
 if(!root.clientWidth||!root.getClientRects().length){
  root.innerHTML='<div style="min-height:290px" aria-label="Область 3D-просмотра"></div>';
  const observer=new ResizeObserver(()=>{if(root.clientWidth&&root.getClientRects().length){observer.disconnect();mountScene(root,store)}});observer.observe(root);return;
 }
 root.innerHTML='<div class="ks"><div class="ks-view"><canvas tabindex="0" aria-label="Интерактивная 3D-кухня"></canvas><i class="ks-aim" hidden></i><div class="ks-context" hidden></div><div class="ks-stick" hidden aria-label="Джойстик движения"><i></i></div><div class="ks-pop" aria-live="polite"></div></div><div class="ks-action"><button type="button" data-walk>Пройтись по кухне</button><div class="ks-shots" role="group" aria-label="Ракурс кухни"><button data-shot="interior">Интерьер</button><button data-shot="detail">Фасады вблизи</button><button data-shot="overview">Вся комната</button><button data-shot="plan">Сверху</button></div><select hidden data-view aria-label="Ракурс кухни"><option value="detail">Фасады вблизи</option><option value="interior">Интерьер</option><option value="overview">Вся комната</option><option value="plan">Вид сверху</option></select><div class="ks-motions"><button type="button" data-zoom="in" aria-label="Приблизить">+</button><button type="button" data-zoom="out" aria-label="Отдалить">−</button></div><button type="button" data-use hidden>Взаимодействовать · E</button><select data-part aria-label="Открыть элемент кухни"><option value="">Открыть элемент…</option></select><button type="button" data-sit>Сесть на стул</button><button type="button" data-cut>Срез стен</button><details class="ks-lights"><summary>Освещение</summary><div><button data-light="room">Свет комнаты</button><button data-light="hood">Свет вытяжки</button><button data-light="sun">Солнечный свет</button></div></details><button type="button" data-quality aria-pressed="false">Быстрая 3D-графика</button><button type="button" data-sound aria-pressed="false">Звук выключен</button><button type="button" data-flat>Эскиз без 3D</button></div><p class="ks-guide"></p></div>';
 const find=<E extends HTMLElement>(s:string)=>root.querySelector<E>(s)!;
 const stage=find<HTMLDivElement>('.ks'),view=find<HTMLDivElement>('.ks-view'),canvas=find<HTMLCanvasElement>('canvas'),walkBtn=find<HTMLButtonElement>('[data-walk]'),use=find<HTMLButtonElement>('[data-use]'),sitBtn=find<HTMLButtonElement>('[data-sit]'),cut=find<HTMLButtonElement>('[data-cut]'),context=find<HTMLElement>('.ks-context');
 const shot=find<HTMLSelectElement>('[data-view]'),part=find<HTMLSelectElement>('[data-part]'),stick=find<HTMLElement>('.ks-stick'),aim=find<HTMLElement>('.ks-aim'),guide=find<HTMLElement>('.ks-guide'),pop=find<HTMLElement>('.ks-pop');
 let renderer:T.WebGLRenderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{fallback(root,store,'WebGL недоступен.');return;}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.035,110),sw=surfaces(),environment=studioMap();
 scene.background=new T.Color('#ded9cc');scene.environment=environment;scene.environmentIntensity=.58;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;renderer.outputColorSpace=T.SRGBColorSpace;
 const isMobile=matchMedia('(pointer:coarse)').matches,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const maxRatio=Math.min(devicePixelRatio||1,isMobile?1.25:1.5);let quick=false,ratio=maxRatio;renderer.setPixelRatio(ratio);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const ambient=new T.HemisphereLight('#f0f3ff','#a99577',1.1),sun=new T.DirectionalLight('#fff0d6',1.95),fill=new T.DirectionalLight('#dcecf4',.6);
 sun.castShadow=true;sun.shadow.mapSize.set(isMobile?512:1024,isMobile?512:1024);sun.shadow.normalBias=.004;sun.shadow.bias=-.00018;sun.shadow.radius=3;sun.shadow.camera.near=.1;sun.shadow.camera.far=50;
 const roomLamp=new T.PointLight('#ffe3b5',16,13,2),hoodLamp=new T.SpotLight('#fff0ce',5,4,.79,.64,2);
 scene.add(ambient,sun,sun.target,fill,roomLamp,hoodLamp,hoodLamp.target);fill.position.set(-2,3,5);
 const lighting={room:true,hood:true,sun:true};let cutaway=true,chairId='',activeShot='interior';
 const itemNodes=new Map<string,T.Group>(),itemStamps=new Map<string,string>();
 let bake:ReturnType<typeof atlas>|undefined;
 let architecture=new T.Group(),roomStamp='',originalLight='',shadowStamp='';
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=!reduce;controls.dampingFactor=.15;controls.maxPolarAngle=Math.PI*.482;controls.minDistance=.3;controls.enablePan=true;controls.rotateSpeed=.48;controls.zoomSpeed=.8;
 let p=store.get(),model=new T.Group(),walls={} as Record<Opening['wall'],T.Group>,joints:Joint[]=[],mode:Mode='orbit',stopped=false,visible=true,frame=0,last=0,dirty=0;
 let yaw=0,pitch=0,joystickX=0,joystickY=0,noteTimer=0,walkTransition:{from:T.Vector3,to:T.Vector3,q0:T.Quaternion,q1:T.Quaternion,t:number}|null=null;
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
 function contact(heavy=false){
 if(!audio||audio.state!=='running'||!sound)return;
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';
 osc.frequency.setValueAtTime(heavy?190:665,t);osc.frequency.exponentialRampToValueAtTime(heavy?68:285,t+.055);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(heavy?.047:.026,t+.004);
 gain.gain.exponentialRampToValueAtTime(.0001,t+(heavy?.095:.052));osc.connect(gain);gain.connect(audio.destination);
 osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+.104)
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
 camera.fov=name==='interior'?59:48;
 if(name==='interior'){const z=d*(aspect<.9?1.34:1.03);
 camera.position.set(w*.175,Math.min(h*.70,1.88),z);controls.target.set(w*.50,Math.min(1.03,h*.4),.26)}
 else if(name==='detail'){
 const front=p.items.find(i=>['sink','base','oven','cornerBase'].includes(i.kind)),a=(front?.rotation??0)*Math.PI/180,tx=front?.x??w*.5,tz=front?.z??d*.3;
 controls.target.set(tx,Math.min(1.04,h*.4),tz);camera.position.copy(controls.target).add(new T.Vector3(-Math.sin(a)*1.76+Math.cos(a)*.38,.42,Math.cos(a)*1.76+Math.sin(a)*.38));camera.fov=49;
 }else if(name==='overview'){const radius=Math.max(w,d)*(aspect<1?1.45:1.08);controls.target.set(w*.5,.53,d*.48);camera.position.copy(controls.target).add(new T.Vector3(-.72,.80,1.04).multiplyScalar(radius))}
 else{controls.target.set(w*.5,0,d*.5);camera.position.set(w/2,Math.max(d/(2*Math.tan(Math.PI*24/180)),w/(2*Math.tan(Math.PI*24/180)*aspect))*1.13,d*.5+.002)}
 controls.maxDistance=Math.max(w,d)*4;camera.updateProjectionMatrix();controls.update();wake(3);
 }
 function panelFree(x:number,z:number,which?:Joint){
 const js=which?[which]:joints;
 return !js.some(j=>{const b:T.Box3|undefined=j.pivot.userData.worldBox;
 if(!b||j.amount<.015||b.min.y>=1.72||b.max.y<.07)return false;
 const dx=Math.max(b.min.x-x,0,x-b.max.x),dz=Math.max(b.min.z-z,0,z-b.max.z);
 return dx*dx+dz*dz<.17*.17;
 });
 }
 function avoid(){if(mode!=='walk')return;const s=spawn(p,walkTransition?walkTransition.to:camera.position,(x,z)=>panelFree(x,z));
 if(!s){exitWalk();note('Нет свободного места для прогулки. Освободите проход в плане.');return}
 if(walkTransition)walkTransition.to.set(s[0],Math.min(1.60,p.room.height-.25),s[1]);else camera.position.set(s[0],Math.min(1.60,p.room.height-.25),s[1]);}
 function baseY(i:Item){return i.kind==='lamp'?p.room.height-Math.min(i.h,p.room.height-.24):['upper','microwave'].includes(i.kind)?Math.max(.5,Math.min(1.48,p.room.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,p.room.height-.3):0}
 function lights(){
 const warm=p.materials.light==='warm',hoff=p.items.find(i=>i.kind==='hood'),pendant=p.items.find(i=>i.kind==='lamp'),w=p.room.width,d=p.room.depth,h=p.room.height;
 const win=p.room.openings.find(o=>o.kind==='window'),side=win?.wall??'east',at=win?.offset??d*.5;
 const wx=side==='west'?0:side==='east'?w:at,wz=side==='north'?0:side==='south'?d:at;
 const wy=win?win.sill+win.height*.61:h*.67;
 const nx=side==='east'?1:side==='west'?-1:0,nz=side==='south'?1:side==='north'?-1:0;
 sun.position.set(wx+nx*4+nz*.94,wy+2.25,wz+nz*4+nx*.94);
 sun.target.position.set(wx-nx*2-nz*.47,wy-1.125,wz-nz*2-nx*.47);
 sun.intensity=lighting.sun?2.45:0;sun.color.set('#fff0d6');scene.background=new T.Color(lighting.sun?'#e1e4dc':'#8c9698');scene.environmentIntensity=(lighting.sun?.32:.08)+(lighting.room?.18:0);
 const span=Math.max(w,d)*.78+.65;Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});sun.shadow.camera.updateProjectionMatrix();
 ambient.intensity=.20+(lighting.sun?.61:0)+(lighting.room?.27:0);fill.intensity=lighting.sun?.35:.08;ambient.groundColor.set(warm?'#b49a7e':'#b0aaa1');
 roomLamp.position.set(pendant?.x??w*.52,pendant?h-pendant.h-.04:h-.14,pendant?.z??d*.57);
 roomLamp.color.set(warm?'#ffdab1':'#fff6eb');roomLamp.intensity=lighting.room?14:0;
 hoodLamp.visible=!!hoff&&lighting.hood;if(hoff){hoodLamp.position.set(hoff.x,baseY(hoff)-.025,hoff.z);hoodLamp.target.position.set(hoff.x,.35,hoff.z)}
 for(const [m,on] of [[sw.m.light,lighting.room],[sw.m.hoodLight,lighting.hood]] as const){m.emissive.set(warm?'#ffe4b9':'#f5f8ff');m.emissiveIntensity=on?2:0;m.color.set(on?'#fff5dc':'#86827a')}
 sw.m.ceiling.emissiveIntensity=lighting.room?.16:.015;sw.m.sky.color.set(lighting.sun?'#ffffff':'#667785');
 root.dataset.roomLight=lighting.room?'on':'off';root.dataset.hoodLight=lighting.hood&&hoff?'on':'off';root.dataset.sunLight=lighting.sun?'on':'off';
 root.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>{const k=b.dataset.light as keyof typeof lighting;b.setAttribute('aria-pressed',String(lighting[k]));b.disabled=k==='hood'&&!hoff});
 }
 function quality(on:boolean){quick=on;renderer.shadowMap.enabled=!quick;renderer.shadowMap.needsUpdate=true;
 ratio=quick?Math.min(maxRatio,.68):maxRatio;lowFrames=0;renderer.setPixelRatio(ratio);size();find('[data-quality]').setAttribute('aria-pressed',String(quick));
 root.dataset.quality=quick?'fast':'normal';wake(4)}
 find('[data-quality]').addEventListener('click',()=>{quality(!quick);note(quick?'Быстрая графика: ниже разрешение, без теней':'Полная графика: мягкие тени включены')},sig);
 function toggleLight(key:keyof typeof lighting){contact();lighting[key]=!lighting[key];lights();renderer.shadowMap.needsUpdate=true;note(({sun:'Солнечный свет',hood:'Свет вытяжки',room:'Свет комнаты'})[key]+(lighting[key]?' · включён':' · выключен'));wake(2)}
 function menu(){
 part.replaceChildren(new Option('Открыть элемент…',''));const counts:Record<string,number>={};for(const j of joints){const n=(counts[j.name]??0)+1;counts[j.name]=n;part.add(new Option(j.name+(n>1?' '+n:''),j.id))}
 part.hidden=!joints.length;sitBtn.disabled=!p.items.some(i=>i.kind==='chair');
 }
 function rebuildRoom(project:Project){
 const prev=new Map(joints.filter(j=>j.id.startsWith('opening:')).map(j=>[j.id,[j.amount,j.target]]));joints=joints.filter(j=>!j.id.startsWith('opening:'));
 model.remove(architecture);freeGeometry(architecture);architecture=group(model);walls=room(architecture,project,sw.m,joints);lid=architecture.getObjectByName('lid')??null;
 for(const j of joints){const prior=prev.get(j.id);if(prior){j.amount=prior[0];j.target=prior[1]}}
 }
 function update(project:Project){
 p=project;const matKey=JSON.stringify(p.materials);if(originalLight!==matKey){sw.set(p);originalLight=matKey}
 const rs=JSON.stringify([p.room,p.materials.floor]),roomChange=rs!==roomStamp;let structureChanged=roomChange;
 if(roomChange){roomStamp=rs;rebuildRoom(p)}
 const wanted=new Set(p.items.map(i=>i.id));for(const [id,n] of itemNodes)if(!wanted.has(id)){joints=joints.filter(j=>!j.id.startsWith(id+':'));model.remove(n);freeGeometry(n);itemNodes.delete(id);itemStamps.delete(id);structureChanged=true}
 for(const i of p.items){
 const stamp=JSON.stringify([i,p.room.height,p.room.width,p.room.depth,p.room.openings,p.items.find(x=>x.kind==='upper')?.id,p.items.find(x=>x.kind==='base')?.id]);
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
 if(structureChanged){bake?.dispose();bake=atlas(model,itemNodes);menu();renderer.shadowMap.needsUpdate=true;avoid()}
 lights();const dim=p.room.width+','+p.room.depth;if(mode==='orbit'&&dim!==oldDim)positionShot(activeShot);oldDim=dim;
 if(mode==='seat'){if(!p.items.some(i=>i.id===chairId))exitWalk();else positionSeat(chairId,false)}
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
 if(mode==='seat'&&!id){exitWalk();return}
 const chair=id??p.items.filter(i=>i.kind==='chair').sort((a,b)=>Math.hypot(a.x-camera.position.x,a.z-camera.position.z)-Math.hypot(b.x-camera.position.x,b.z-camera.position.z))[0]?.id;
 if(!chair){note('Добавьте стул на плане.');return}
 if(mode==='orbit')saved={pos:camera.position.clone(),target:controls.target.clone()};
 chairId=chair;walkTransition=null;stopKeys();mode='seat';controls.enabled=false;positionSeat(chair);walkUI();canvas.focus({preventScroll:true});note('Вид со стула · потяните экран, чтобы осмотреться');wake(3);
 }
 function enterWalk(){
 const start=spawn(p,undefined,(x,z)=>panelFree(x,z));if(!start){note('Нет свободного прохода. Переставьте предметы в плане.');return}
 saved={pos:camera.position.clone(),target:controls.target.clone()};controls.enabled=false;mode='walk';walkUI();stopKeys();
 const to=new T.Vector3(start[0],Math.min(1.60,p.room.height-.25),start[1]),m=new T.Matrix4().lookAt(to,new T.Vector3(p.room.width*.49,.99,.43),camera.up),q1=new T.Quaternion().setFromRotationMatrix(m);
 euler.setFromQuaternion(q1,'YXZ');yaw=euler.y;pitch=euler.x;walkTransition={from:camera.position.clone(),to,q0:camera.quaternion.clone(),q1,t:reduce?1:0};
 canvas.focus({preventScroll:true});wake(3);
 }
 function exitWalk(){if(mode==='orbit')return;delete root.dataset.seatId;mode='orbit';walkTransition=null;stopKeys();controls.enabled=true;if(saved){controls.target.copy(saved.target);camera.position.copy(saved.pos);controls.update()}walkUI();wake(4)}
 function toggle(j:Joint){
 j.target=j.target>0?0:1;contact(!j.target);part.value='';root.dataset.lastInteraction=j.id;root.dataset.open=String(!!j.target);root.dataset.interactionState=j.target?'open':'closed';
 note(j.name+(j.target?' · открывается':' · закрывается'));wake(4)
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
 const movingBox=new OBB(),blockBox=new OBB(),blockCenter=new T.Vector3(),blockHalf=new T.Vector3();
 function obstructed(j:Joint){const node=j.pivot;node.updateWorldMatrix(true,false);
 let local:T.Box3=node.userData.localBox;if(!local){local=new T.Box3();for(const mesh of node.children){if(!(mesh instanceof T.Mesh))continue;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox?.clone();if(b){mesh.updateMatrix();local.union(b.applyMatrix4(mesh.matrix))}}if(local.isEmpty())return false;node.userData.localBox=local}
 movingBox.fromBox3(local).applyMatrix4(node.matrixWorld);local.getCenter(movingBox.center).applyMatrix4(node.matrixWorld);movingBox.halfSize.multiplyScalar(.985);
 const owner=j.id.includes(':')?j.id.split(':')[0]:j.id;
 for(const i of p.items){if(i.id===owner)continue;const y=baseY(i);
 blockCenter.set(i.x,y+i.h/2,i.z);blockHalf.set((i.rotation%180?i.d:i.w)/2-.008,i.h/2-.008,(i.rotation%180?i.w:i.d)/2-.008);
 blockBox.center.copy(blockCenter);blockBox.halfSize.copy(blockHalf);if(movingBox.intersectsOBB(blockBox))return true}
 return false
 }
 function applyMove(dt:number){
 const ax=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystickX;
 const az=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joystickY;
 const mag=Math.max(1,Math.hypot(ax,az));const dx=(Math.cos(yaw)*ax-Math.sin(yaw)*az)/mag*1.48*dt,dz=(-Math.sin(yaw)*ax-Math.cos(yaw)*az)/mag*1.48*dt;
 if(fits(p,camera.position.x+dx,camera.position.z)&&panelFree(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
 if(fits(p,camera.position.x,camera.position.z+dz)&&panelFree(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
 }
 function tick(t:number){if(stopped||!visible||document.hidden){frame=0;return}frame=-1;
 const elapsed=last?t-last:16,dt=Math.min(.045,Math.max(.001,elapsed/1000));last=t;
 let moving=false;
 if(mode==='orbit'){moving=controls.update(dt)}
 else if(walkTransition){const tr=walkTransition;tr.t=Math.min(1,tr.t+Math.min(elapsed/1000,.4)*2.9);const a=tr.t*tr.t*(3-2*tr.t);camera.position.lerpVectors(tr.from,tr.to,a);camera.quaternion.slerpQuaternions(tr.q0,tr.q1,a);moving=true;if(tr.t>=1)walkTransition=null}
 else if(mode==='walk'){const moveDt=Math.min(elapsed/1000,.22),steps=Math.ceil(moveDt/.035);for(let n=0;n<steps;n++)applyMove(moveDt/steps);camera.rotation.set(pitch,yaw,0,'YXZ');moving=!!(keys.size||joystickX||joystickY)}else camera.rotation.set(pitch,yaw,0,'YXZ');
 for(const j of joints){const d=j.target-j.amount,previous=j.amount,first=!j.pivot.userData.bind;if(!first&&d===0)continue;
 if(Math.abs(d)>.001){j.amount+=d*(reduce?1:1-Math.exp(-11*Math.min(elapsed/1000,.4)));moving=true}else {if(j.amount!==j.target)renderer.shadowMap.needsUpdate=true;j.amount=j.target;}
 // A batched pivot may include the parent module orientation. Apply movement along its local axes from bind pose.
 const node=j.pivot;const bind=node.userData.bind??(node.userData.bind={q:node.quaternion.clone(),p:node.position.clone()});
 function pose(){node.position.copy(bind.p);node.quaternion.copy(bind.q);
 if(j.move==='door')node.rotateY(j.open*j.amount);else if(j.move==='hatch')node.rotateX(j.open*j.amount);else node.translateZ(j.open*j.amount);
 if(j.amount>.001){const bounds:T.Box3=node.userData.worldBox??(node.userData.worldBox=new T.Box3());bounds.setFromObject(node)}}
 pose();
 if(d!==0&&(j.amount===j.target||t-lastShadow>(isMobile?180:95))){renderer.shadowMap.needsUpdate=true;lastShadow=t}
 if(d>0&&j.amount>.01){
 const to=j.amount,steps=Math.max(1,Math.ceil(Math.abs(to-previous)/.10));let free=previous;
 for(let i=1;i<=steps;i++){j.amount=previous+(to-previous)*i/steps;pose();const person=mode!=='orbit'&&!walkTransition&&!panelFree(camera.position.x,camera.position.z,j);
 if(person||obstructed(j)){j.target=free;j.amount=free;pose();root.dataset.interactionState='blocked';root.dataset.open=String(free>.001);note(person?'Недостаточно места. Отойдите от фасада.':j.name+' · открыванию мешает соседний предмет.');renderer.shadowMap.needsUpdate=true;break}free=j.amount}
 }
 if(d!==0||(first&&j.amount>0))bake?.joint(j.id);
 }
 updateWalls();renderer.render(scene,camera);focusHint(t);root.dataset.drawCalls=String(renderer.info.render.calls);
 if(mode==='walk'){const cp=camera.position;root.dataset.walkPosition=[cp.x.toFixed(2),cp.y.toFixed(2),cp.z.toFixed(2)].join(',')}
 if(elapsed>0&&last){avg+=elapsed;samples++;ms+=elapsed;if(ms>=600){root.dataset.activeFps=(1000*samples/avg).toFixed(1);
 const mean=avg/samples;
 if(mean>50&&samples>1&&ratio>.49){lowFrames++;
 const n=Math.max(.48,Math.min(ratio-.1,ratio*Math.sqrt(40/mean)));if(lowFrames>=1&&n<ratio-.05){ratio=n;renderer.setPixelRatio(ratio);size();lowFrames=0}}
 else if(mean<45)lowFrames=0;samples=ms=avg=0}}
 dirty--;if(dirty>0||moving){frame=requestAnimationFrame(tick)}else{last=0;frame=0}
 }
 function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);wake(4)}
 controls.addEventListener('change',()=>wake(2));
 walkBtn.addEventListener('click',()=>mode!=='orbit'?exitWalk():enterWalk(),sig);
 sitBtn.addEventListener('click',()=>seat(),sig);cut.addEventListener('click',()=>{cutaway=!cutaway;walkUI();note(cutaway?'Ближние стены скрываются автоматически':'Показаны все стены');wake(3)},sig);
 root.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach(b=>b.addEventListener('click',()=>positionShot(b.dataset.shot!),sig));
 root.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>b.addEventListener('click',()=>toggleLight(b.dataset.light as keyof typeof lighting),sig));
 shot.addEventListener('change',()=>positionShot(shot.value),sig);part.addEventListener('change',()=>{const j=joints.find(j=>j.id===part.value);if(j)toggle(j)},sig);
 use.addEventListener('click',()=>hit(0,0,true),sig);
 root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{if(mode!=='orbit')return;
 forward.subVectors(camera.position,controls.target);const n=T.MathUtils.clamp(forward.length()*(b.dataset.zoom==='in'?.8:1.25),controls.minDistance,controls.maxDistance);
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
 resize=new ResizeObserver(size);resize.observe(view);visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;wake(2)}else{stopKeys();if(frame)cancelAnimationFrame(frame);frame=0}}, {rootMargin:'80px'});visibility.observe(view);
 update(p);unsubscribe=store.subscribe(next=>{if(!root.isConnected){teardown();return}if(previewFrame){cancelAnimationFrame(previewFrame);previewFrame=0;pending=undefined}if(previewRoom){roomStamp='';previewRoom=false}update(next)});size();walkUI();wake(4);
}
