import {closeRemaining} from './damping';

// A synchronised top-view detail of the same travel curves used by the live
// hinges. A fixed camera and time scale make the last 20 degrees legible even
// without sound, on a small screen, or when the room has no hinged cabinetry.
export function comparison(root:HTMLElement,signal:AbortSignal){
 const btn=root.querySelector<HTMLButtonElement>('[data-compare]')!;
 const dialog=document.createElement('dialog');dialog.className='ks-compare-dialog';dialog.setAttribute('aria-label','Сравнение закрывания дверец');
 const sample=(on:boolean)=>`<article data-sample="${on?'soft':'regular'}"><h4>${on?'С доводчиком':'Обычная петля'}</h4><svg aria-hidden="true" viewBox="0 7 124 120"><path fill="#d4c7b5" stroke="#7c7668" d="M16 12h92v36h-5V18H21v30h-5Z"/><path fill="none" stroke="#b6af9d" stroke-dasharray="2 3" d="M23 51h79 M55 94A54 54 0 0 0 77 51"/><g class="ks-leaf"><path d="M22 49h80v4H22Z" fill="#61745e"/><path d="M85 54v3h9v-3" fill="none" stroke="#3f4138" stroke-width="2"/></g><circle cx="23" cy="51" r="3" fill="#4c5145"/></svg><output aria-live="off"></output></article>`;
 dialog.innerHTML=`<div class="ks-compare-head"><strong>Как закрывается дверца</strong><button type="button" data-dismiss aria-label="Закрыть сравнение">×</button></div><p>Обе створки отпускаем с одного угла. В конце хода доводчик притормаживает фасад. Показ замедлен в три раза.</p><div class="ks-pair">${sample(false)}${sample(true)}</div><button type="button" data-replay>Повторить сравнение</button>`;
 root.append(dialog);
 const status=dialog.querySelectorAll('output'),leaves=dialog.querySelectorAll('.ks-leaf');let frame=0;
 function paint(seconds:number){for(let n=0;n<2;n++){
  const r=closeRemaining(.62,seconds,!!n),angle=Math.round(r*90);leaves[n].setAttribute('transform',`rotate(${(r*90).toFixed(2)} 23 51)`);
  status[n].textContent=r<.0001?'Закрыта':(n&&r<.23?'Торможение':'Свободный ход')+' · '+angle+'°';
 }}
 function replay(){cancelAnimationFrame(frame);const start=performance.now();paint(0);
 const tick=(now:number)=>{const t=Math.max(0,(now-start-400)/3000);paint(t);if(dialog.open&&t<1)frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick)}
 const replayBtn=dialog.querySelector<HTMLButtonElement>('[data-replay]')!;
 replayBtn.addEventListener('click',replay,{signal});btn.addEventListener('click',()=>{dialog.showModal();if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(.23);replayBtn.textContent='Показать движение'}else replay()},{signal});
 dialog.querySelector('[data-dismiss]')!.addEventListener('click',()=>dialog.close(),{signal});dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}},{signal});
 dialog.addEventListener('cancel',e=>e.stopPropagation(),{signal});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()},{signal});
 dialog.addEventListener('close',()=>cancelAnimationFrame(frame),{signal});signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);dialog.remove()},{once:true});
}
