import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Project,Store,Opening} from '../core';
import {surfaces,studioMap} from './surfaces';
import {room,spawn,fits} from './room';
import {group,compact,freeGeometry} from './geometry';
import {furniture,type Joint} from './furniture';
import {fallback} from './fallback';
import './scene.css';

type Mode='orbit'|'walk';
export function mountScene(root:HTMLElement,store:Store):void {
 root.innerHTML='<div class="ks"><div class="ks-view"><canvas tabindex="0" aria-label="Интерактивная 3D-кухня"></canvas><i class="ks-aim" hidden></i><div class="ks-stick" hidden aria-label="Джойстик движения"><i></i></div><div class="ks-pop" aria-live="polite"></div></div><div class="ks-action"><button type="button" data-walk>Пройтись по кухне</button><select data-view aria-label="Ракурс кухни"><option value="interior">Интерьер</option><option value="overview">Вся комната</option><option value="plan">Вид сверху</option></select><div class="ks-motions"><button type="button" data-zoom="in" aria-label="Приблизить">+</button><button type="button" data-zoom="out" aria-label="Отдалить">−</button></div><button type="button" data-use hidden>Открыть перед собой</button><select data-part aria-label="Открыть элемент кухни"><option value="">Открыть элемент…</option></select><button type="button" data-expand>На весь экран</button><button type="button" data-flat>Лёгкий вид</button></div><p class="ks-guide"></p></div>';
 const find=<E extends HTMLElement>(s:string)=>root.querySelector<E>(s)!;
 const stage=find<HTMLDivElement>('.ks'),view=find<HTMLDivElement>('.ks-view'),canvas=find<HTMLCanvasElement>('canvas'),walkBtn=find<HTMLButtonElement>('[data-walk]'),use=find<HTMLButtonElement>('[data-use]'),expand=find<HTMLButtonElement>('[data-expand]');
 const shot=find<HTMLSelectElement>('[data-view]'),part=find<HTMLSelectElement>('[data-part]'),stick=find<HTMLElement>('.ks-stick'),aim=find<HTMLElement>('.ks-aim'),guide=find<HTMLElement>('.ks-guide'),pop=find<HTMLElement>('.ks-pop');
 let renderer:T.WebGLRenderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{fallback(root,store,'WebGL недоступен.');return;}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.035,110),sw=surfaces(),environment=studioMap();
 scene.background=new T.Color('#ded9cc');scene.environment=environment;scene.environmentIntensity=.58;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;renderer.outputColorSpace=T.SRGBColorSpace;
 const isMobile=matchMedia('(pointer:coarse)').matches,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let ratio=Math.min(devicePixelRatio||1,isMobile?1.35:1.75);renderer.setPixelRatio(ratio);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const ambient=new T.HemisphereLight('#f0f3ff','#a99577',1.1),sun=new T.DirectionalLight('#fff0d6',1.95),fill=new T.DirectionalLight('#dcecf4',.6);
 sun.castShadow=true;sun.shadow.mapSize.set(isMobile?512:1024,isMobile?512:1024);sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;sun.shadow.camera.near=.1;sun.shadow.camera.far=50;
 scene.add(ambient,sun,sun.target,fill);fill.position.set(-2,3,5);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=!reduce;controls.dampingFactor=.15;controls.maxPolarAngle=Math.PI*.482;controls.minDistance=.3;controls.enablePan=true;controls.rotateSpeed=.48;controls.zoomSpeed=.8;
 let p=store.get(),model=new T.Group(),walls={} as Record<Opening['wall'],T.Group>,joints:Joint[]=[],signature='',mode:Mode='orbit',stopped=false,visible=true,frame=0,last=0,dirty=0;
 let yaw=0,pitch=0,joystickX=0,joystickY=0,noteTimer=0,walkTransition:{from:T.Vector3,to:T.Vector3,q0:T.Quaternion,q1:T.Quaternion,t:number}|null=null;
 let saved:{pos:T.Vector3,target:T.Vector3}|null=null,oldDim='',keys=new Set<string>(),stickId:number|null=null,held:{id:number,x:number,y:number,ox:number,oy:number,moved:boolean}|null=null;
 let resize:ResizeObserver|null=null,visibility:IntersectionObserver|null=null,ms=0,samples=0,avg=0,lowFrames=0;
 let lid:T.Object3D|null=null;let unsubscribe=()=>{};const abort=new AbortController(),sig={signal:abort.signal};
 scene.add(model);const ray=new T.Raycaster(),xy=new T.Vector2(),forward=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
 // All static geometry shares a small material atlas, except articulated subtrees.
 function batch(node:T.Object3D){node.updateWorldMatrix(true,true);
 function flatten(holder:T.Object3D){for(const o of [...holder.children]){
 if(o instanceof T.Mesh){if(holder!==node)node.attach(o)}
 else if(o.userData.jointId){if(holder!==node)node.attach(o);compact(o)}
 else{flatten(o);holder.remove(o)}
 }}flatten(node);
 // Do not batch already baked pivots a second time.
 const js=node.children.filter(c=>c.userData.jointId);js.forEach(o=>node.remove(o));compact(node);js.forEach(o=>node.add(o));
 }
 function note(s:string){pop.textContent=s;window.clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>pop.textContent='',2600);wake(2)}
 function wake(n=2){dirty=Math.max(dirty,n);if(!stopped&&visible&&!document.hidden&&!frame){frame=requestAnimationFrame(tick)}}
 function positionShot(name:string){
 const {width:w,depth:d,height:h}=p.room,aspect=Math.max(.4,view.clientWidth/Math.max(1,view.clientHeight));
 camera.fov=name==='interior'?59:48;
 if(name==='interior'){const z=d*(aspect<.9?1.34:1.03);
 camera.position.set(w*.175,Math.min(h*.70,1.88),z);controls.target.set(w*.50,Math.min(1.03,h*.4),.26)}
 else if(name==='overview'){const radius=Math.max(w,d)*(aspect<1?1.45:1.08);controls.target.set(w*.5,.53,d*.48);camera.position.copy(controls.target).add(new T.Vector3(-.72,.80,1.04).multiplyScalar(radius))}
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
 function update(project:Project){
 p=project;sw.set(p);sun.color.set(p.materials.light==='warm'?'#ffebc7':'#eff4ff');ambient.groundColor.set(p.materials.light==='warm'?'#af977c':'#b0aaa1');
 const s=JSON.stringify([p.room,p.items,p.materials.floor]);if(s!==signature){
 const prev=new Map(joints.map(j=>[j.id,[j.amount,j.target]]));signature=s;scene.remove(model);freeGeometry(model);model=new T.Group();scene.add(model);walls=room(model,p,sw.m);lid=model.getObjectByName('lid')??null;joints=[];renderer.shadowMap.needsUpdate=true;
 const fr=group(model);for(const i of p.items)furniture(fr,i,p,sw.m,joints);batch(fr);
 const {width:w,depth:d}=p.room;sun.target.position.set(w*.32,.5,d*.32);sun.position.set(w*.91,p.room.height+3,d*1.35);
 Object.assign(sun.shadow.camera,{left:-Math.max(w,d),right:Math.max(w,d),top:Math.max(w,d),bottom:-Math.max(w,d)});sun.shadow.camera.updateProjectionMatrix();
 part.replaceChildren(new Option('Открыть элемент…',''));const counts:Record<string,number>={};for(const j of joints){const prior=prev.get(j.id);if(prior){j.amount=prior[0];j.target=prior[1]}const num=(counts[j.name]??0)+1;counts[j.name]=num;part.add(new Option(j.name+(num>1?' '+num:''),j.id))}
 part.hidden=!joints.length;
 const dim=w+','+d;if(mode==='orbit'&&dim!==oldDim)positionShot(shot.value);oldDim=dim;avoid();
 }
 root.dataset.front=p.materials.front;root.dataset.layout=p.layout;wake(4);
 }
 function updateWalls(){if(lid)lid.visible=camera.position.y<p.room.height-.03;if(mode==='walk'){Object.values(walls).forEach(o=>o.visible=true)}else{
 const {width:w,depth:d}=p.room;walls.north.visible=camera.position.z>-.01;walls.south.visible=camera.position.z<d+.01;walls.east.visible=camera.position.x<w+.01;walls.west.visible=camera.position.x>-.01;
 }}
 function stopKeys(){keys.clear();joystickX=joystickY=0;stickId=null;stick.firstElementChild?.removeAttribute('style');held=null}
 function walkUI(){
 const yes=mode==='walk';root.dataset.sceneMode=mode;walkBtn.textContent=yes?'Выйти из прогулки':'Пройтись по кухне';walkBtn.setAttribute('aria-pressed',String(yes));
 shot.hidden=yes;find('.ks-motions').hidden=yes;use.hidden=!yes;aim.hidden=!yes;stick.hidden=!yes;
 guide.textContent=yes?'Двигайтесь джойстиком или WASD. Потяните изображение, чтобы осмотреться. Нажмите на фасад, чтобы открыть его. Esc — выход.':'Потяните, чтобы повернуть. Двумя пальцами меняйте масштаб. Нажмите на фасад или выберите элемент из списка.';
 }
 function enterWalk(){
 const start=spawn(p,undefined,(x,z)=>panelFree(x,z));if(!start){note('Нет свободного прохода. Переставьте предметы в плане.');return}
 saved={pos:camera.position.clone(),target:controls.target.clone()};controls.enabled=false;mode='walk';walkUI();stopKeys();
 const to=new T.Vector3(start[0],Math.min(1.60,p.room.height-.25),start[1]),m=new T.Matrix4().lookAt(to,new T.Vector3(p.room.width*.49,.99,.43),camera.up),q1=new T.Quaternion().setFromRotationMatrix(m);
 euler.setFromQuaternion(q1,'YXZ');yaw=euler.y;pitch=euler.x;walkTransition={from:camera.position.clone(),to,q0:camera.quaternion.clone(),q1,t:reduce?1:0};
 canvas.focus({preventScroll:true});wake(3);
 }
 function exitWalk(){if(mode!=='walk')return;mode='orbit';walkTransition=null;stopKeys();controls.enabled=true;if(saved){controls.target.copy(saved.target);camera.position.copy(saved.pos);controls.update()}walkUI();wake(4)}
 function toggle(j:Joint){j.target=j.target>.5?0:1;part.value='';root.dataset.lastInteraction=j.id;root.dataset.open=String(!!j.target);note(j.name+(j.target?' · открыто':' · закрыто'));wake(4)}
 function hit(x:number,y:number,limit=false){xy.set(x,y);ray.setFromCamera(xy,camera);const candidates=ray.intersectObjects(model.children,true);
 for(const hit of candidates){if(limit&&hit.distance>2.7)break;let node:T.Object3D|null=hit.object,id='';let show=true;
 while(node){if(!node.visible){show=false;break}if(node.userData.jointId)id=node.userData.jointId;node=node.parent}if(!show)continue;
 if(id){const j=joints.find(j=>j.id===id);if(j)toggle(j);return}
 // Do not interact through a counter, wall, or neighbouring door.
 break;
 }if(limit)note('Подойдите к фасаду и наведите точку на дверцу или ящик.');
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
 else{const moveDt=Math.min(elapsed/1000,.22),steps=Math.ceil(moveDt/.035);for(let n=0;n<steps;n++)applyMove(moveDt/steps);camera.rotation.set(pitch,yaw,0,'YXZ');moving=!!(keys.size||joystickX||joystickY)}
 for(const j of joints){const d=j.target-j.amount,previous=j.amount,first=!j.pivot.userData.bind;if(!first&&d===0)continue;
 if(Math.abs(d)>.001){j.amount+=d*(reduce?1:1-Math.exp(-11*Math.min(elapsed/1000,.4)));moving=true}else {if(j.amount!==j.target)renderer.shadowMap.needsUpdate=true;j.amount=j.target;}
 // A batched pivot may include the parent module orientation. Apply movement along its local axes from bind pose.
 const node=j.pivot;const bind=node.userData.bind??(node.userData.bind={q:node.quaternion.clone(),p:node.position.clone()});
 function pose(){node.position.copy(bind.p);node.quaternion.copy(bind.q);
 if(j.move==='door')node.rotateY(j.open*j.amount);else if(j.move==='hatch')node.rotateX(j.open*j.amount);else node.translateZ(j.open*j.amount);
 if(j.amount>.001){const bounds:T.Box3=node.userData.worldBox??(node.userData.worldBox=new T.Box3());bounds.setFromObject(node)}}
 pose();
 if(mode==='walk'&&!walkTransition&&d!==0&&!panelFree(camera.position.x,camera.position.z,j)){
 j.target=previous;j.amount=previous;pose();note('Недостаточно места. Отойдите от фасада.');renderer.shadowMap.needsUpdate=true;
 }
 }
 updateWalls();renderer.render(scene,camera);root.dataset.drawCalls=String(renderer.info.render.calls);
 if(mode==='walk'){const cp=camera.position;root.dataset.walkPosition=[cp.x.toFixed(2),cp.y.toFixed(2),cp.z.toFixed(2)].join(',')}
 if(elapsed>0&&last){avg+=elapsed;samples++;ms+=elapsed;if(ms>=600){root.dataset.activeFps=(1000*samples/avg).toFixed(1);
 if(avg/samples>48&&++lowFrames>=2&&ratio>.70){ratio=Math.max(.69,ratio-.18);renderer.setPixelRatio(ratio);renderer.setSize(view.clientWidth,view.clientHeight,false);lowFrames=0}
 else if(avg/samples<45)lowFrames=0;samples=ms=avg=0}}
 dirty--;if(dirty>0||moving){frame=requestAnimationFrame(tick)}else{last=0;frame=0}
 }
 function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);wake(4)}
 controls.addEventListener('change',()=>wake(2));
 walkBtn.addEventListener('click',()=>mode==='walk'?exitWalk():enterWalk(),sig);
 shot.addEventListener('change',()=>positionShot(shot.value),sig);part.addEventListener('change',()=>{const j=joints.find(j=>j.id===part.value);if(j)toggle(j)},sig);
 use.addEventListener('click',()=>hit(0,0,true),sig);
 root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{if(mode!=='orbit')return;
 forward.subVectors(camera.position,controls.target);const n=T.MathUtils.clamp(forward.length()*(b.dataset.zoom==='in'?.8:1.25),controls.minDistance,controls.maxDistance);
 camera.position.copy(controls.target).add(forward.setLength(n));controls.update();wake(2)},sig));
 const clearExpand=()=>{stage.classList.remove('ks-expanded');expand.textContent='На весь экран';size()};
 expand.addEventListener('click',async()=>{if(document.fullscreenElement===stage){await document.exitFullscreen().catch(()=>{});return}
 if(stage.classList.contains('ks-expanded')){clearExpand();return}
 try{if(!stage.requestFullscreen)throw Error();await stage.requestFullscreen()}catch{stage.classList.add('ks-expanded')}
 expand.textContent='Свернуть';size()},sig);
 document.addEventListener('fullscreenchange',()=>{expand.textContent=document.fullscreenElement===stage?'Свернуть':'На весь экран';size()},sig);
 const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
 window.addEventListener('keydown',e=>{if(e.code==='Escape'){if(mode==='walk')exitWalk();if(stage.classList.contains('ks-expanded'))clearExpand();return}
 if(mode!=='walk'||(e.target instanceof Element&&!stage.contains(e.target)))return;
 if(allowed.has(e.code)){keys.add(e.code);e.preventDefault();wake(2)}
 if(e.code==='KeyE'&&!e.repeat)hit(0,0,true)},sig);
 window.addEventListener('keyup',e=>{keys.delete(e.code)},sig);window.addEventListener('blur',stopKeys,sig);
 canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0){if(held)held.moved=true;return}
 held={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false};if(mode==='walk')canvas.setPointerCapture(e.pointerId)},sig);
 canvas.addEventListener('pointermove',e=>{if(!held||held.id!==e.pointerId)return;const dx=e.clientX-held.x,dy=e.clientY-held.y;
 if(Math.hypot(e.clientX-held.ox,e.clientY-held.oy)>5)held.moved=true;
 if(mode==='walk'&&held.moved&&!walkTransition){yaw-=dx*.0031;pitch=T.MathUtils.clamp(pitch-dy*.0031,-1.23,1.15);wake(3)}
 held.x=e.clientX;held.y=e.clientY},sig);
 canvas.addEventListener('pointerup',e=>{if(!held||held.id!==e.pointerId)return;if(!held.moved){const r=canvas.getBoundingClientRect();hit((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1,mode==='walk')}held=null},sig);
 canvas.addEventListener('pointercancel',()=>{held=null},sig);
 function steer(e:PointerEvent){if(stickId!==e.pointerId)return;const r=stick.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/30,ry=(e.clientY-r.top-r.height/2)/30,n=Math.max(1,Math.hypot(rx,ry));joystickX=rx/n;joystickY=ry/n;
 (stick.firstElementChild as HTMLElement).style.transform='translate('+joystickX*22+'px,'+joystickY*22+'px)';wake(2)}
 stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);steer(e)},sig);stick.addEventListener('pointermove',steer,sig);
 stick.addEventListener('lostpointercapture',()=>{stickId=null;joystickX=joystickY=0;stick.firstElementChild?.removeAttribute('style')},sig);
 document.addEventListener('visibilitychange',()=>{stopKeys();last=0;if(!document.hidden)wake()},sig);
 function teardown(){stopped=true;window.clearTimeout(noteTimer);if(frame)cancelAnimationFrame(frame);abort.abort();unsubscribe();visibility?.disconnect();resize?.disconnect();controls.dispose();freeGeometry(model);sw.dispose();environment.dispose();sun.shadow.dispose();renderer.dispose()}
 find('[data-flat]').addEventListener('click',()=>{teardown();renderer.forceContextLoss();fallback(root,store,'Включён лёгкий просмотр.',()=>mountScene(root,store))},sig);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();teardown();fallback(root,store,'3D-просмотр прерван устройством.',()=>mountScene(root,store))},{...sig,once:true});
 resize=new ResizeObserver(size);resize.observe(view);visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;wake(2)}else{stopKeys();if(frame)cancelAnimationFrame(frame);frame=0}}, {rootMargin:'80px'});visibility.observe(view);
 update(p);unsubscribe=store.subscribe(next=>{if(!root.isConnected){teardown();return}update(next)});size();walkUI();wake(4);
}
