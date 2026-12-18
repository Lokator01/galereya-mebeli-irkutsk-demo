import type {Project} from '../core'
import {estimate,footprint,itemNames,layoutNames,decorNames,money,sketch} from './estimate'
export const choices={
 reference:['Без образца','Кухня с островом','Кухня в одну линию','Кухня вокруг угла','Шкаф с открытой нишей','Кровать с деревянным изголовьем','Низкая ТВ-тумба','Место для учёбы'],
 name:['Гость А','Гость Б'],
 channel:['Почта','Телефон'],
 city:['Иркутск','Другой город'],
 wish:['Продумать хранение','Уместить больше техники','Нужна рабочая поверхность','Пока выбираю'],
 comment:['Без комментария','Сравнить две отделки','Сохранить имеющуюся технику','Показать альтернативу в бюджете']
}
export const contactExample=(channel:string)=>channel==='Телефон'?'+7 (000) 000-00-00':'guest@example.invalid'
export type Brief={name:string,channel:string,city:string,wish:string,comment:string,budget:number|null,attached:boolean,reference?:string}
export const STORAGE_KEY='galereya.demo.lead.latest.v1'
export const FILE_SIZE_LIMIT=256*1024
export const sampleName='primer-plana.png'
export function attachmentCheck(size:number,mime:string){if(!Number.isFinite(size)||size<=0||size>FILE_SIZE_LIMIT)return 'Размер примера должен быть от 1 байта до 256 КБ.';if(mime!=='image/png')return 'Для проверки подходит только пример в формате PNG.';return ''}
export function validateBrief(b:Brief){
 for(const k of ['name','channel','city','wish','comment'] as const)if(!choices[k].includes(b[k]))throw Error('Выберите один из демонстрационных вариантов.')
 if(b.reference!==undefined&&!choices.reference.includes(b.reference))throw Error('Выберите образец из каталога.')
 if(b.budget!==null&&(!Number.isSafeInteger(b.budget)||b.budget<1000||b.budget>30_000_000))throw Error('Укажите бюджет от 1 000 до 30 000 000 ₽ или оставьте поле пустым.')
}
export function makeCard(p:Project,b:Brief,id:string=crypto.randomUUID(),date:string=new Date().toISOString(),legacy=false){
 validateBrief(b)
 const project=JSON.parse(JSON.stringify(p)) as Project
 return {request_id:id,created_at:date,contact_opt_in:false,project_config:project,estimate_type:'demo_range' as const,estimate:estimate(project,legacy),
 attachments:b.attached?[{kind:'fixture' as const,name:sampleName,type:'image/png' as const}]:[],
 contact:{name:b.name,channel:b.channel,value:contactExample(b.channel),city:b.city},
 brief:{reference:b.reference??choices.reference[0],wish:b.wish,comment:b.comment,budget_rub:b.budget},source:'gallery-irkutsk-static-demo' as const,
 sketch_svg:sketch(project,legacy)}
}
export type Card=ReturnType<typeof makeCard>
export function receipt(c:Card){
 const p=c.project_config,m=p.materials, e=c.estimate
 const row={request_id:c.request_id,created_at:c.created_at,city:c.contact.city,contact:c.contact.value,layout:layoutNames[p.layout],room:footprint(p),reference:c.brief.reference,budget:c.brief.budget_rub,estimate_min:e.low,estimate_max:e.high,estimate_version:e.version,soft_close:p.softClose??null}
 const appliances=p.items.filter(i=>['sink','oven','fridge','hood','dishwasher','microwave'].includes(i.kind)||i.cornerSink).map(i=>i.cornerSink?'Угловая мойка'+(i.sinkShape==='round'?' (круглая чаша)':''):itemNames[i.kind]).join(', ')||'не выбрана'
 return {row,notification:'Пример запроса на расчёт. '+row.layout+' кухня, '+row.room+'. Фасады: '+decorNames[m.front]+', столешница: '+decorNames[m.top]+'. Доводчики: '+(p.softClose===undefined?'не указаны':p.softClose?'включены':'не выбраны')+'. Техника и мойка: '+appliances+'. Бюджет: '+(row.budget?money(row.budget):'не указан')+'. Ориентир: '+money(e.low)+' – '+money(e.high)+'. Образец: '+c.brief.reference+'. Пожелание: '+c.brief.wish+'. Контакт: '+c.contact.name+', '+row.contact+'.'}
}
type Saved={v:1,cards:Card[]}
type Persistence=Pick<Storage,'getItem'|'setItem'|'removeItem'>
function read(s:Persistence):Saved{
 const value=s.getItem(STORAGE_KEY)
 if(value===null)return {v:1,cards:[]}
 if(value.length>2_500_000)throw Error('Локальные данные повреждены. Очистите демо-карточки и повторите.')
 try{const parsed=JSON.parse(value) as Saved
 if(parsed.v!==1||!Array.isArray(parsed.cards)||parsed.cards.length>12||parsed.cards.some(c=>!c||typeof c.request_id!=='string'||typeof c.created_at!=='string'||!Number.isFinite(Date.parse(c.created_at))||!c.estimate||!c.project_config||!c.contact))throw Error()
 return parsed
 }catch{throw Error('Локальные данные повреждены. Очистите демо-карточки и повторите.')}
}
const bodyKey=(c:Card)=>JSON.stringify([c.project_config,c.brief,c.contact,c.attachments,c.estimate.version])
export function persist(s:Persistence,c:Card,now=Date.now()){
 const db=read(s),key=bodyKey(c),byId=db.cards.find(x=>x.request_id===c.request_id)
 if(byId&&bodyKey(byId)!==key)throw Error('Номер заявки уже занят другой версией. Откройте сводку заново.')
 const same=byId??db.cards.find(x=>bodyKey(x)===key)
 if(same)return {card:same,duplicate:true}
 if(db.cards.filter(x=>Date.parse(x.created_at)>now-60_000).length>=3)throw Error('Сохранено три карточки за минуту. Подождите минуту и попробуйте снова.')
 if(db.cards.length>=12)throw Error('В этом браузере уже 12 демо-карточек. Скачайте нужные, затем очистите историю.')
 const serialized=JSON.stringify({v:1,cards:[...db.cards,c]});s.setItem(STORAGE_KEY,serialized)
 if(!read(s).cards.some(x=>x.request_id===c.request_id))throw Error('Не удалось подтвердить сохранение. Попробуйте ещё раз или скачайте JSON.')
 return {card:c,duplicate:false}
}
export const clearCards=(s:Persistence)=>s.removeItem(STORAGE_KEY)
export const savedCount=(s:Persistence)=>read(s).cards.length


export const savedCards=(s:Persistence):Card[]=>[...read(s).cards].reverse()
