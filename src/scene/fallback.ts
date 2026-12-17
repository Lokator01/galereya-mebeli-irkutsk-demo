import type {Store} from '../core';
export function fallback(root:HTMLElement,store:Store,reason:string,retry?:()=>void) {
 root.innerHTML='<div class="ks-fallback"><strong>Эскиз вашей кухни</strong><canvas aria-label="Аксонометрический эскиз текущего проекта"></canvas><p></p><div><a href="#lead">Перейти к расчёту</a> <button type="button" hidden>Включить 3D</button></div></div>';
 root.querySelector('p')!.textContent=reason+' План, материалы и расчёт по-прежнему доступны.';
 const canvas=root.querySelector('canvas')!,g=canvas.getContext('2d')!;if(!g)return;
 const draw=()=>{const p=store.get(),w=p.room.width,d=p.room.depth,W=600,H=310,s=Math.min(490/(w+d),220/((w+d)*.47+2.2));
 canvas.width=W;canvas.height=H;const X=(x:number,z:number)=>W/2+(x-z-(w-d)*.5)*s,Y=(x:number,y:number,z:number)=>55+(x+z)*s*.47-y*s;
 function quad(pts:number[][],color:string){g.beginPath();pts.forEach(([x,y,z],i)=>{if(i===0)g.moveTo(X(x,z),Y(x,y,z));else g.lineTo(X(x,z),Y(x,y,z))});g.closePath();g.fillStyle=color;g.fill();g.strokeStyle='#37362f';g.lineWidth=.85;g.stroke()}
 quad([[0,0,0],[w,0,0],[w,0,d],[0,0,d]],p.materials.floor==='oak'?'#d6b38d':'#d7d4ca');
 for(const i of [...p.items].sort((a,b)=>(a.x+a.z)-(b.x+b.z))){
 const rot=i.rotation%180!==0,u=(rot?i.d:i.w)/2,v=(rot?i.w:i.d)/2,x=i.x,z=i.z,y=i.kind==='upper'?1.48:i.kind==='hood'?1.65:i.kind==='lamp'?2.15:0,h=i.h+y;
 const tone=({milk:'#e7ddc9',graphite:'#565850',olive:'#888c74',oak:'#ad8157'} as Record<string,string>)[p.materials.front]??'#747266';
 quad([[x+u,y,z-v],[x+u,y,z+v],[x+u,h,z+v],[x+u,h,z-v]],'#8f8475');
 quad([[x-u,y,z+v],[x+u,y,z+v],[x+u,h,z+v],[x-u,h,z+v]],i.kind==='fridge'?'#b3b3ab':tone);
 quad([[x-u,h,z-v],[x+u,h,z-v],[x+u,h,z+v],[x-u,h,z+v]],p.materials.top==='walnut'?'#9a7354':p.materials.top==='chalk'?'#e7e0d1':'#c6c2b9');
 }}
 draw();const unsub=store.subscribe(()=>{if(!root.isConnected){unsub();return}draw()});root.dataset.sceneMode='fallback';
 const button=root.querySelector('button')!;if(retry){button.hidden=false;button.onclick=()=>{unsub();retry()}}
 
}
