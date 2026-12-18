import type {Project,Item} from '../core'
import {junctions} from '../planner/junctions.ts'
import {rates} from './rates'
export const layoutNames:Record<Project['layout'],string>={straight:'Прямая',corner:'Угловая',u:'П-образная',island:'С островом',custom:'Своя планировка'}
export const itemNames:Record<Item['kind'],string>={base:'Напольный модуль',upper:'Навесной шкаф',tall:'Пенал',sink:'Мойка',fridge:'Холодильник',oven:'Духовой шкаф',island:'Остров',table:'Стол',chair:'Стул',hood:'Вытяжка',lamp:'Светильник',cornerBase:'Угловой шкаф',dishwasher:'Посудомоечная машина',microwave:'Микроволновка'}
export const decorNames:Record<string,string>={oak:'Дуб',graphite:'Графит',milk:'Молочный',olive:'Олива',stone:'Камень',walnut:'Орех',chalk:'Мел',brass:'Латунь',black:'Чёрный',steel:'Сталь',tile:'Плитка',linen:'Лён',warm:'Тёплый',neutral:'Нейтральный',cream:'Кашемир сатин',clay:'Терракота матовая',navy:'Индиго матовый',ash:'Шпон ясеня',travertine:'Светлый травертин',terrazzo:'Терраццо',basalt:'Чёрный базальт',bronze:'Тёплая бронза',sage:'Шалфей',aubergine:'Баклажан',sandstone:'Песчаник',granite:'Гранит',limestone:'Известняк'}
export const categoryNames=['Корпус','Фасады','Столешница','Фурнитура','Дополнения']
const cabinetry=new Set(['base','upper','tall','sink','oven','island','cornerBase','dishwasher'])
export const money=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
// One sample allowance per equipped furniture section (including the cooking
// unit's bottom drawer and a full-size microwave niche's overhead cupboard).
// Never charge for hinges built into the appliances themselves.
export const closerCount=(p:Project)=>p.items.filter(i=>['base','cornerBase','upper','tall','sink','oven','island'].includes(i.kind)||i.kind==='microwave'&&i.h>=.57).length
export const closerSurcharge=(p:Project)=>p.softClose?closerCount(p)*rates.softClosePerCabinet:0
export function estimate(p:Project,legacy=false) {
 const m=p.materials, a=[0,0,0,0,0]
 for(const i of p.items){
  if(cabinetry.has(i.kind)||(i.kind==='fridge'&&i.installation==='integrated')){
   const doors=Math.max(1,Math.ceil(i.w/.65))
   a[0]+=(2*i.h*i.d+2*i.w*i.d+.35*i.h*i.w)*rates.carcassPerPanelM2
   a[1]+=i.w*i.h*(i.kind==='oven'?.35:1)*(rates.facadePerM2[m.front]??rates.facadePerM2.milk)
   a[3]+=doors*(rates.fittingPerDoor[m.handle]??rates.fittingPerDoor.steel)
  }
  if(['base','sink','oven','island','cornerBase','dishwasher'].includes(i.kind))a[2]+=i.w*i.d*(rates.topPerM2[m.top]??rates.topPerM2.chalk)
  a[4]+=rates.extras[i.kind]??0
  if(i.cornerSink)a[4]+=rates.extras.sink
 }
 const round=(n:number)=>Math.round(n/rates.roundTo)*rates.roundTo
 const lines=a.map((n,index)=>({category:categoryNames[index],low:round(n*rates.spread.low),high:round(n*rates.spread.high)}))
 const extra=legacy?0:closerSurcharge(p);lines[3].low+=extra;lines[3].high+=extra
 return {version:legacy?'gallery-demo/1':rates.version,low:lines.reduce((s,x)=>s+x.low,0),high:lines.reduce((s,x)=>s+x.high,0),currency:'RUB',lines}
}
export const footprint=(p:Project)=>[p.room.width,p.room.depth,p.room.height].map(n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})).join(' × ')+' м'
export function sketch(p:Project,legacy=false){
 const {width:w,depth:d}=p.room
 const num=(n:number)=>Number(n.toFixed(4))
 const fills:Partial<Record<Item['kind'],string>>={upper:'#d0cfc6',fridge:'#91a29d',oven:'#937461',sink:'#91a29d',table:'#a98e6f',chair:'#bba689',lamp:'#bfa562',island:'#ab8666',hood:'#b8bdb5',cornerBase:'#aea188',dishwasher:'#9fa9aa',microwave:'#8d9292'}
 const isUpper=(i:Item)=>i.kind==='upper'||i.kind==='hood'||i.kind==='microwave'
 const items=[...p.items].sort((a,b)=>Number(isUpper(a))-Number(isUpper(b))).map(i=>{
 const upper=isUpper(i)
 if(i.kind==='upper'&&i.blind){
  const x=i.w/2,z=i.d/2,gx=i.w*(.36/.68)-x,gz=i.d*(.36/.68)-z
  const pts=[[-x,-z],[x,-z],[x,z],[-gx,z],[-x,gz]].map(([a,b])=>[num(i.blind==='left'?-a:a),num(b)].join(',')).join(' ')
  return '<polygon transform="translate('+num(i.x)+' '+num(i.z)+') rotate('+num(i.rotation)+')" points="'+pts+'" fill="#d0cfc6" fill-opacity=".65" stroke-dasharray=".07 .04" stroke="#574f43" stroke-width=".023"/>'
 }
 return '<rect transform="translate('+num(i.x)+' '+num(i.z)+') rotate('+num(i.rotation)+')" x="'+num(-i.w/2)+'" y="'+num(-i.d/2)+'" width="'+num(i.w)+'" height="'+num(i.d)+'" rx=".035" fill="'+(i.cornerSink?fills.sink:(fills[i.kind]??'#b4aa97'))+'" '+(upper?'fill-opacity=".65" stroke-dasharray=".07 .04" ':'')+'stroke="#574f43" stroke-width=".023"/>'
 }).join('')
 const openings=p.room.openings.map(o=>{
 const hor=o.wall==='north'||o.wall==='south', edge=o.wall==='east'?w:o.wall==='south'?d:0, v1=o.offset-o.width/2,v2=o.offset+o.width/2
 return '<line x1="'+num(hor?v1:edge)+'" y1="'+num(hor?edge:v1)+'" x2="'+num(hor?v2:edge)+'" y2="'+num(hor?edge:v2)+'" stroke="'+(o.kind==='door'?'#f5f2e9':'#90b8bb')+'" stroke-width=".105"/>'
 }).join('')
 const posts=legacy?'':junctions(p).map(j=>'<rect transform="translate('+num(j.x)+' '+num(j.z)+') rotate('+j.corner.rotation+')" x="'+num(-j.w/2)+'" y="'+num(-j.d/2)+'" width="'+num(j.w)+'" height="'+num(j.d)+'" fill="#aea188"/>').join('')
 const labels=legacy?'':p.items.filter(i=>i.kind==='fridge').map(i=>'<g transform="translate('+num(i.x)+' '+num(i.z)+')"><circle r=".16" fill="#355b57"/><text x="0" y=".067" text-anchor="middle" font-family="sans-serif" font-size=".20" font-weight="bold" fill="#fff">Х</text><title>Холодильник</title></g>').join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-.15 -.15 '+num(w+.3)+' '+num(d+.3)+'" role="img" aria-label="Эскиз вашей планировки"><rect width="'+num(w)+'" height="'+num(d)+'" fill="#f3efe3" stroke="#514b41" stroke-width=".09"/>'+posts+items+labels+openings+'</svg>'
}
