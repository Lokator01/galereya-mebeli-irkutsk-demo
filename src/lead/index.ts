import type {Project,Store} from '../core'
import {rates} from './rates'
import {closerCount,closerSurcharge,estimate,sketch,layoutNames,decorNames,itemNames,footprint,money} from './estimate'
import {makeCard,receipt,persist,clearCards,savedCards,choices,contactExample,attachmentCheck,sampleName} from './model'
import type {Brief,Card} from './model'
import sampleFile from '../../fixtures/primer-plana.png?url'
import './lead.css'

const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const fmt=(n:number)=>n.toLocaleString('ru-RU')
const range=(low:number,high:number)=>fmt(low)+'–'+fmt(high)+' ₽'
const field=(label:string,key:keyof typeof choices)=>'<label>'+label+'<select name="'+key+'">'+choices[key].map(v=>'<option>'+escape(v)+'</option>').join('')+'</select></label>'
const rows=(pairs:[string,unknown][])=>'<dl class="gm-lead-rows">'+pairs.map(([k,v])=>'<div><dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd></div>').join('')+'</dl>'
const saveJSON=(c:Card)=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'}));a.href=url;a.download='kuhnya-'+c.request_id.slice(0,8)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)}
const cleanups=new WeakMap<HTMLElement,()=>void>()
export function mountLead(root:HTMLElement,store:Store):void {
 cleanups.get(root)?.()
 const abort=new AbortController(),opts={signal:abort.signal}
 root.classList.add('gm-lead')
 root.innerHTML=`
 <div class="gm-lead-shell">
  <header class="gm-lead-intro"><div class="gm-lead-rule"></div><p class="gm-lead-kicker">Бюро расчёта</p><h2 id="gm-estimate-title">Сколько стоит<br><em>ваша кухня?</em></h2><p>Размеры, наполнение и отделка уже учтены. Сравните ориентир со своим бюджетом.</p></header>
  <div class="gm-lead-paper"><div class="gm-lead-est-top"><div><p class="gm-lead-kicker">Ваша комплектация</p><h3 data-plan-title></h3><span data-room></span></div><div class="gm-lead-sketch" data-sketch></div></div>
   <div data-total class="gm-lead-price" aria-live="polite" aria-atomic="true"></div>
   <label class="gm-lead-closer"><input type="checkbox" data-lead-closer> Доводчики на мебель</label><p class="gm-lead-note" data-closer-detail></p>
   <details class="gm-lead-break"><summary>Из чего складывается сумма</summary><div data-parts></div><p>Техника, ремонт комнаты, доставка и монтаж не включены. В дополнениях учтены выбранная мебель, мойка, свет и подготовка мест под технику.</p></details>
   <p class="gm-lead-note">Демонстрационный расчёт. Точную стоимость уточнит менеджер.</p>
   <div class="gm-lead-actions"><button type="button" class="gm-lead-primary" data-open>Подобрать по бюджету</button><button type="button" class="gm-lead-link" data-project>Скачать проект</button></div>
  </div>
 </div>
 <dialog class="gm-lead-dialog" aria-label="Демонстрационная заявка"><div class="gm-lead-dialog-head"><span class="gm-lead-kicker">Карточка проекта</span><button type="button" class="gm-lead-close" aria-label="Закрыть карточку">×</button></div>
 <div data-stage="form"><h3>Что для вас важно?</h3><p class="gm-lead-hint">Попробуйте на примере. Контакты вымышлены, карточка останется в этом браузере.</p>
 <form novalidate><label>Ваш бюджет, ₽ <span class="gm-lead-quiet">(необязательно)</span><input name="budget" type="number" inputmode="numeric" min="1000" max="30000000" step="1" autocomplete="off" placeholder="Например, 250 000"></label>
 ${field('Понравившийся образец','reference')}<div class="gm-lead-fields">${field('Для чего нужна кухня?','wish')}${field('Комментарий к проекту','comment')}</div>
 <details class="gm-lead-extra"><summary>Данные для примера и вложение</summary>
 <div class="gm-lead-fields">${field('Имя для примера','name')}${field('Город','city')}${field('Способ связи','channel')}<label>Вымышленный контакт<input name="example" readonly tabindex="-1" value="guest@example.invalid"></label></div>
 <div class="gm-lead-attach"><p>Можно приложить <a data-sample download="primer-plana.png">пример плана (PNG)</a>. Личные фото не принимаются.</p><label>Проверить пример<input type="file" name="examplefile" accept="image/png"></label><p data-file-note role="status"></p><button class="gm-lead-link" type="button" data-file-clear hidden>Убрать пример</button></div></details>
 <p data-form-error class="gm-lead-error" role="alert"></p><button class="gm-lead-primary" type="submit">Проверить сводку</button>
 </form></div>
 <div data-stage="review" hidden><h3 tabindex="-1">Проверьте карточку</h3><div data-summary></div><p class="gm-lead-hint">Демо-режим. Сохраним только тестовую карточку в этом браузере. В салон она не уйдёт.</p><p data-save-error class="gm-lead-error" role="alert"></p><div class="gm-lead-actions"><button type="button" class="gm-lead-primary" data-save>Сохранить тестовую заявку</button><button type="button" class="gm-lead-link" data-edit>Изменить</button><button type="button" class="gm-lead-link" data-review-download>Скачать JSON</button></div></div>
 <div data-stage="saved" hidden><h3 tabindex="-1" data-confirmed>Карточка сохранена</h3><p class="gm-lead-hint">Только в этом браузере. Реальную таблицу не меняли, сообщение не отправляли.</p><div data-receipt></div><div class="gm-lead-actions"><button class="gm-lead-primary" type="button" data-download>Скачать карточку JSON</button><button class="gm-lead-link" type="button" data-new>Вернуться к подбору</button></div></div>
 <footer class="gm-lead-history"><details class="gm-lead-archive" data-archive hidden><summary>Скачать сохранённые карточки</summary><div data-archive-list></div></details><span data-count></span><button type="button" class="gm-lead-link" data-clear>Очистить демо-карточки</button><span data-history-note role="status"></span></footer>
 </dialog>`
 const el=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
 const all=(s:string)=>Array.from(root.querySelectorAll<HTMLElement>(s))
 const form=el<HTMLFormElement>('form'), dialog=el<HTMLDialogElement>('dialog')
 let project=store.get(), stage='form', card:Card|null=null, attached=false, fileCheck=0, validatingFile=false
 const ctl=(n:string)=>form.elements.namedItem(n) as HTMLInputElement|HTMLSelectElement
 el<HTMLAnchorElement>('[data-sample]').href=sampleFile
 function renderEstimate(p:Project){
  const e=estimate(p);el('[data-plan-title]').textContent=layoutNames[p.layout]+' кухня';el('[data-room]').textContent=footprint(p)+' · позиций: '+p.items.length
  el('[data-sketch]').innerHTML=sketch(p);el('[data-total]').textContent=p.items.length?range(e.low,e.high):'Пока без наполнения'
  const closer=el<HTMLInputElement>('[data-lead-closer]');closer.checked=p.softClose
  el('[data-closer-detail]').textContent=(p.softClose?'В ориентире учтено: +'+money(closerSurcharge(p))+'. ':'Без доплаты за доводчики. ')+money(rates.softClosePerCabinet)+' за секцию × '+closerCount(p)+'. Условная надбавка для демо, не прайс салона.'
  el('[data-parts]').innerHTML=rows(e.lines.map(x=>[x.category,range(x.low,x.high)]))
 }
 el('[data-lead-closer]').addEventListener('change',()=>{const enabled=el<HTMLInputElement>('[data-lead-closer]').checked;store.edit(p=>p.softClose=enabled)},opts)
 function history(){
  const archive=el('[data-archive]'),list=el('[data-archive-list]');list.replaceChildren();archive.hidden=true
  try{
   const saved=savedCards(localStorage);el('[data-count]').textContent='Локально сохранено: '+saved.length;el<HTMLButtonElement>('[data-clear]').disabled=!saved.length;archive.hidden=!saved.length
   for(const c of saved){const button=document.createElement('button');button.type='button';button.className='gm-lead-link';const dt=new Date(c.created_at).toLocaleString('ru-RU',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});button.textContent=dt+' · Скачать '+c.request_id.slice(0,8)+'.json';button.addEventListener('click',()=>saveJSON(c));list.append(button)}
  }
  catch{el('[data-count]').textContent='Нет доступа к локальным карточкам';el<HTMLButtonElement>('[data-clear]').disabled=false}
 }
 function step(s:string){
  stage=s;all('[data-stage]').forEach(x=>x.hidden=x.dataset.stage!==s)
  dialog.scrollTop=0;const top=el<HTMLElement>('[data-stage="'+s+'"] h3');top.tabIndex=-1;top.focus({preventScroll:true})
 }
 function resetFile(){
  fileCheck++;attached=false;validatingFile=false;ctl('examplefile').value='';el('[data-file-note]').textContent='';el('[data-file-clear]').hidden=true
 }
 function brief():Brief{
  const budget=ctl('budget') as HTMLInputElement
  if(budget.validity.badInput)throw Error('Введите бюджет целым числом.')
  return {reference:ctl('reference').value,budget:budget.value===''?null:budget.valueAsNumber,name:ctl('name').value,channel:ctl('channel').value,city:ctl('city').value,wish:ctl('wish').value,comment:ctl('comment').value,attached}
 }
 function summary(c:Card){
  const p=c.project_config,m=p.materials,e=c.estimate
  const specs:[string,unknown][]=[['Комната',footprint(p)],['Планировка',layoutNames[p.layout]],['Фасады / столешница',decorNames[m.front]+' / '+decorNames[m.top]],['Ручки / свет',decorNames[m.handle]+' / '+decorNames[m.light]],['Доводчики',p.softClose?'Включены · демо-доплата '+money(closerSurcharge(p)):'Не выбраны'],['Пол / стены',decorNames[m.floor]+' / '+decorNames[m.wall]],['Техника и мойка',p.items.filter(i=>['fridge','oven','hood','sink','dishwasher','microwave'].includes(i.kind)).map(i=>itemNames[i.kind]).join(', ')||'Не выбраны'],['Образец',c.brief.reference],['Пожелание',c.brief.wish],['Комментарий',c.brief.comment],['Бюджет',c.brief.budget_rub?money(c.brief.budget_rub):'Не указан'],['Демо-ориентир кухни',range(e.low,e.high)],['Пример контакта',c.contact.name+' · '+c.contact.city+' · '+c.contact.value],['Вложение',c.attachments.length?sampleName+' (пример)':'Без вложения']]
  return (choices.reference.indexOf(c.brief.reference)>3?'<p class="gm-lead-hint">Образец из каталога включён в пожелания. Ниже указан только ориентир для кухни. Другую мебель рассчитывают отдельно.</p>':'')+'<div class="gm-lead-review-sketch">'+sketch(p)+'</div>'+rows(specs)
 }
 document.addEventListener('gm:catalog-choice',e=>{const title=(e as CustomEvent<{title?:unknown}>).detail?.title;if(typeof title!=='string'||!choices.reference.includes(title))return;ctl('reference').value=title;card=null;setTimeout(()=>{if(abort.signal.aborted)return;history();if(!dialog.open)dialog.showModal();step('form')},0)},opts)
 el('[data-open]').addEventListener('click',()=>{history();if(!dialog.open)dialog.showModal();step(stage)},opts)
 el('.gm-lead-close').addEventListener('click',()=>dialog.close(),opts)
 dialog.addEventListener('click',ev=>{if(ev.target!==dialog)return;const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()},opts)
 el('[data-project]').addEventListener('click',()=>saveJSON(makeCard(project,{name:choices.name[0],channel:choices.channel[0],city:choices.city[0],wish:choices.wish[3],comment:choices.comment[0],budget:null,attached:false})),opts)
 ctl('channel').addEventListener('change',()=>ctl('example').value=contactExample(ctl('channel').value),opts)
 el('[data-file-clear]').addEventListener('click',resetFile,opts)
 ctl('examplefile').addEventListener('change',async()=>{
  const token=++fileCheck, picker=ctl('examplefile') as HTMLInputElement, f=picker.files?.[0]
  attached=false;validatingFile=!!f;el('[data-file-clear]').hidden=true
  if(!f){el('[data-file-note]').textContent='';return}
  try{
   const err=attachmentCheck(f.size,f.type);if(err)throw Error(err)
   if(f.size!==769)throw Error('Принимается только скачанный пример плана. Другие файлы не сохраняются.')
   const digest=await crypto.subtle.digest('SHA-256',await f.arrayBuffer())
   if(token!==fileCheck)return
   if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!=='0e6edf599aeaef6232615575826bcba78317f00c2b1b5524485ecf04ed9f57f7')throw Error('Этот файл не совпадает с примером плана.')
   attached=true;el('[data-file-note]').textContent='Пример плана добавлен. Загрузки на сервер нет.';el('[data-file-clear]').hidden=false
  }catch(err){if(token!==fileCheck)return;picker.value='';el('[data-file-note]').textContent=err instanceof Error?err.message:'Не удалось проверить пример.'}finally{if(token===fileCheck)validatingFile=false}
 },opts)
 form.addEventListener('submit',ev=>{ev.preventDefault();try{
   if(validatingFile)throw Error('Идёт проверка примера. Попробуйте через секунду.')
   card=makeCard(project,brief());el('[data-summary]').innerHTML=summary(card);el('[data-form-error]').textContent='';el('[data-save-error]').textContent='';step('review')
  }catch(err){el('[data-form-error]').textContent=err instanceof Error?err.message:'Проверьте поля.';ctl('budget').focus()}
 },opts)
 el('[data-edit]').addEventListener('click',()=>step('form'),opts)
 el('[data-review-download]').addEventListener('click',()=>{if(card)saveJSON(card)},opts)
 el('[data-save]').addEventListener('click',()=>{
  if(!card||stage!=='review')return
  try{
   const r=persist(localStorage,card);card=r.card
   const rr=receipt(card);el('[data-confirmed]').textContent=r.duplicate?'Такая карточка уже сохранена':'Карточка сохранена'
   el('[data-receipt]').innerHTML='<details class="gm-lead-break" open><summary>Пример строки таблицы</summary>'+rows([['Номер',rr.row.request_id.slice(0,8)],['Образец',rr.row.reference],['Планировка кухни',rr.row.layout],['Бюджет',rr.row.budget?money(rr.row.budget):'Не указан'],['Расчёт',range(rr.row.estimate_min,rr.row.estimate_max)]])+'</details><details class="gm-lead-break"><summary>Сообщение менеджеру · пример</summary><p>'+escape(rr.notification)+'</p></details>'
   history();step('saved')
  }catch(err){el('[data-save-error]').textContent=err instanceof DOMException?'Браузер не разрешил сохранение. Попробуйте снова или скачайте JSON.':err instanceof Error?err.message:'Сохранение не удалось. Попробуйте снова.'}
 },opts)
 el('[data-download]').addEventListener('click',()=>{if(card)saveJSON(card)},opts)
 el('[data-new]').addEventListener('click',()=>{card=null;step('form')},opts)
 el('[data-clear]').addEventListener('click',()=>{
  try{clearCards(localStorage);history();card=null;step('form');el('[data-form-error]').textContent='';el('[data-history-note]').textContent='Демо-карточки удалены. Планировка сохранена.'}catch{el('[data-history-note]').textContent='Браузер не разрешил очистку. Проверьте настройки хранения.'}
 },opts)
 const unsub=store.subscribe(p=>{project=p;renderEstimate(p);if(stage==='review'){card=null;step('form');el('[data-form-error]').textContent='Проект изменился. Проверьте обновлённую сводку.'}})
 renderEstimate(project)
 cleanups.set(root,()=>{unsub();abort.abort();if(dialog.open)dialog.close()})
}
