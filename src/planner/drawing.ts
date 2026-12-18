import type {Item, Project,Opening} from '../core'
import {junctions} from './junctions.ts'
import {cm,horizontal,names,issues} from './geometry'
const xml=(n:string)=>n.replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[x]!))
export const attr=xml
const r=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`
const line=(x:number,y:number,x2:number,y2:number)=>`<path fill="none" d="M${x} ${y}L${x2} ${y2}"/>`
const ellipse=(x:number,y:number,rx:number,ry:number,fill:string)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
export const itemTransform=(i:Item)=>`translate(${i.x} ${i.z}) rotate(${i.rotation}) translate(${-i.w/2} ${-i.d/2})`
export function openingTransform(o:Opening,p:Project){
 const n=o.wall==='north',s=o.wall==='south',e=o.wall==='east',hor=horizontal(o.wall)
 return `translate(${hor?o.offset:e?p.room.width:0} ${!hor?o.offset:s?p.room.depth:0}) rotate(${hor?0:90}) scale(1,${n||e?1:-1})`
}
function furniture(i:Item,selected:boolean,bad:boolean,upper:boolean){
 const {w,d,kind:k}=i,hi=['upper','hood','lamp','microwave'].includes(k)
 let fill=({fridge:'#c6cecb',sink:'#d6c6ab',oven:'#b4b8af',tall:'#c8b090',base:'#d6c3a6',cornerBase:'#ccb594',dishwasher:'#c4ced0',microwave:'#c2c7c3',upper:'#e5d8bb',island:'#d7c6ac',table:'#c9ae88',chair:'#d0b998',hood:'#e6e9df',lamp:'#eee1ad'})[k]
 if(k==='fridge'&&i.installation==='integrated')fill='#d6c3a6'
 const cornerTop=k==='upper'&&i.blind
 const gx=w*(.36/.68),gz=d*(.36/.68),outline=cornerTop
  ?i.blind==='left'?`0,0 ${w},0 ${w},${gz} ${gx},${d} 0,${d}`
   :`0,0 ${w},0 ${w},${d} ${w-gx},${d} 0,${gz}`:''
 const radius=['table','chair','island'].includes(k)?Math.min(w,d)*.12:.022
 let details=''
 if(k==='sink')details=r(w*.12,d*.19,w*.49,d*.58,'#b3bcb3',d*.075)+r(w*.17,d*.25,w*.39,d*.44,'none',d*.065)+ellipse(w*.385,d*.53,.021,.021,'#787f74')+Array.from({length:4},(_,j)=>line(w*(.69+j*.05),d*.29,w*(.69+j*.05),d*.66)).join('')+line(w*.35,d*.09,w*.35,d*.34)
 if(k==='oven')details=r(w*.08,d*.1,w*.84,d*.78,'#555b53',.03)+[.31,.69].flatMap(x=>[.33,.68].map(y=>ellipse(w*x,d*y,Math.min(w,d)*.119,Math.min(w,d)*.119,'none'))).join('')
 if(k==='fridge')details=line(w*.08,d*.74,w*.92,d*.74)+line(w*.13,d*.21,w*.13,d*.55)+line(w*.13,d*.78,w*.13,d*.91)+
   `<g transform="translate(${w/2} ${d*.46}) rotate(${-i.rotation})"><rect x="-.18" y="-.10" width=".36" height=".2" rx=".03" fill="#355b57" stroke="none"/><text x="0" y=".053" text-anchor="middle" fill="#fff" stroke="none" font-family="system-ui,sans-serif" font-weight="700" font-size=".15">Х</text></g>`
 if(k==='base'||k==='tall'||k==='island')details=line(w*.05,d*.82,w*.95,d*.82)+line(w*.37,d*.89,w*.63,d*.89)+(k==='tall'?line(w*.05,d*.21,w*.95,d*.72):'')+(k==='island'?line(w*.5,d*.03,w*.5,d*.8):'')
 if(k==='cornerBase'){const bw=Math.min(w-.18,.70),dw=w-bw,blind=i.blind==='left'?0:dw,door=i.blind==='left'?bw:0
  details=r(blind+.01,d*.08,Math.max(.005,bw-.02),d*.84,'#bdab92',.012)+line(blind+.014,d*.15,blind+bw-.014,d*.85)+line(door+dw*.22,d*.87,door+dw*.78,d*.87)
  if(i.cornerSink){const side=i.blind==='right'?1:-1,cx=door+dw*.5+side*.04,cz=d*.47,bw=Math.min(.36,w*.31),bd=Math.min(.29,d*.51)
   details+=`<g transform="translate(${cx} ${cz}) rotate(${side*-27})">${i.sinkShape==='round'?ellipse(0,0,bd/2,bd/2,'#aebdb7'):r(-bw/2,-bd/2,bw,bd,'#aebdb7',.035)}${ellipse(0,0,.024,.024,'#686b64')}${line(0,-bd*.62,0,-bd*.31)}</g>`
  }

 }
 if(k==='dishwasher')details=r(w*.08,d*.14,w*.84,d*.70,'none',.025)+[.23,.37,.51,.65,.79].map(x=>line(w*x,d*.29,w*x,d*.63)).join('')+line(w*.25,d*.89,w*.75,d*.89)
 if(k==='microwave')details=r(w*.08,d*.15,w*.64,d*.67,'#59615d',.02)+ellipse(w*.83,d*.37,.026,.026,'none')+line(w*.77,d*.66,w*.89,d*.66)
 if(k==='chair')details=r(w*.09,d*.08,w*.82,d*.18,'#b59975',.032)+r(w*.15,d*.35,w*.7,d*.45,'#e1cfb1',.055)
 if(k==='table')details=[.22,.78].map(x=>ellipse(w*x,d*.5,d*.18,d*.18,'#deccad')).join('')+ellipse(w*.5,d*.5,d*.1,d*.1,'#87917b')
 if(cornerTop)details=i.blind==='left'?line(gx+w*.12,d-d*.06,w-w*.09,gz+d*.08):line(w-gx-w*.12,d-d*.06,w*.09,gz+d*.08)
 else if(k==='upper')details=line(w*.06,d*.15,w*.94,d*.85)+line(w*.06,d*.85,w*.94,d*.15)
 if(k==='hood')details=Array.from({length:5},(_,j)=>line(w*(.2+j*.15),d*.23,w*(.2+j*.15),d*.76)).join('')
 if(k==='lamp')details=ellipse(w*.5,d*.5,w*.38,d*.38,'#eadfc1')+ellipse(w*.5,d*.5,w*.23,d*.23,'none')
 const tone=selected?'#33594a':bad?'#a34c3b':'#68675a';const active=hi===upper
 return `<g data-pdraw-item="${xml(i.id)}" ${active?`data-pitem="${xml(i.id)}"`:''} transform="${itemTransform(i)}" opacity="${active?1:hi?.42:.55}" pointer-events="${active?'all':'none'}" stroke-linejoin="round"><title>${cornerTop?'Угловой навесной шкаф':i.cornerSink?'Угловая тумба с мойкой':names[k]}${k==='fridge'?(i.installation==='integrated'?' (встроенный)':' (отдельно стоящий)'):''}, ${cm(w)} × ${cm(d)} см</title>
 <g stroke="${tone}" stroke-width="${selected?.024:.012}" ${hi&&!active?'stroke-dasharray=".055 .035"':''}>${cornerTop?`<polygon points="${outline}" fill="${hi&&!active?'none':fill}"/>`:r(0,0,w,d,hi&&!active?'none':fill,radius)}</g>
 <g stroke="${k==='oven'?'#ddd7bc':tone}" stroke-width=".013" opacity="${active?.91:.64}" stroke-linecap="round">${hi&&!active?'':details}</g>
 ${selected?`<rect x="-.025" y="-.025" width="${w+.05}" height="${d+.05}" rx=".04" stroke="#39664f" fill="none" stroke-width=".025" vector-effect="none"/>`:''}</g>`
}
function aperture(o:Opening,p:Project,selected:boolean,bad:boolean){
 const a=o.width/2,group=openingTransform(o,p)
 const swing=o.swing==='out'?-1:1,hinge=o.hinge==='right'?-1:1
 const col=selected?'#33594a':bad?'#a34c3b':'#63766c'
 return `<g data-popening="${xml(o.id)}" transform="${group}" stroke="${col}" stroke-width=".018"><title>${o.kind==='door'?'Дверь':'Окно'}, ${cm(o.width)} см</title>
 ${r(-a,-.06,o.width,.12,'#f6f4ea')}
 ${o.kind==='window'?line(-a,-.018,a,-.018)+line(-a,.024,a,.024)+line(0,-.045,0,.045):`<g data-pdoor-leaf transform="scale(${hinge},${swing})"><path d="M${-a} ${o.width}A${o.width} ${o.width} 0 0 0 ${a} 0" fill="none" stroke-dasharray=".049 .028"/>${line(-a,0,-a,o.width)}</g>`}
 ${selected?ellipse(0,0,.053,.053,'#33594a'):''}<rect x="${-a}" y="-.14" width="${o.width}" height=".28" stroke="none" fill="transparent"/></g>`
}
export interface DrawOptions{selected:string;upper:boolean;room:boolean;uid:string;simple?:boolean}
export function drawing(p:Project,opt:DrawOptions){
 const {uid}=opt
 const warn=new Set(opt.simple?[]:issues(p).flatMap(x=>x.ids))
 const sorted=[...p.items].sort((a,b)=>{const h=(i:Item)=>['upper','hood','lamp','microwave'].includes(i.kind)?1:0;return opt.upper?h(a)-h(b):0})
 return `<defs><pattern id="${uid}grid" width=".25" height=".25" patternUnits="userSpaceOnUse"><path d="M .25 0 H0 V.25" fill="none" stroke="#929386" stroke-opacity=".26" stroke-width=".009"/></pattern><pattern id="${uid}hatch" width=".07" height=".07" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V.07" stroke="#7f8075" stroke-width=".018"/></pattern></defs>
 <g data-pwalls>${roomShell(p,opt)}</g>
 ${junctions(p).map(j=>`<g transform="translate(${j.x} ${j.z}) rotate(${j.corner.rotation})" pointer-events="none"><title>Угловой добор · ${cm(j.d)} см</title>${r(-j.w/2,-j.d/2,j.w,j.d,'#b29e81')}</g>`).join('')}
 ${sorted.map(i=>furniture(i,opt.selected===i.id,warn.has(i.id),opt.upper)).join('')}
 ${p.room.openings.map(o=>aperture(o,p,opt.selected===o.id,warn.has(o.id))).join('')}
 <g data-pgrips>${wallGrips(p,opt.room)}</g>`
}
export function roomShell(p:Project,opt:Pick<DrawOptions,'uid'|'room'>){
 const {width:w,depth:d}=p.room,{uid}=opt
 const scale=Math.max(1,Math.max(w,d)/6),font=.15*scale
 const dim=(len:number)=>`<g stroke="#858778" stroke-width="${.011*scale}" fill="none">${line(0,0,len,0)}${line(0,-.063*scale,0,.063*scale)}${line(len,-.063*scale,len,.063*scale)}</g>`
 return ` <rect x="-.056" y="-.056" width="${w+.112}" height="${d+.112}" fill="url(#${uid}hatch)" stroke="#55594f" stroke-width=".016"/>
 ${r(0,0,w,d,'#f9f8f0')}${r(0,0,w,d,`url(#${uid}grid)`)}
 <rect width="${w}" height="${d}" stroke="#54594e" stroke-width="1" vector-effect="non-scaling-stroke" fill="none"/>
 <g transform="translate(0,${-.22*scale})">${dim(w)}<text x="${w/2}" y="${-.09*scale}" text-anchor="middle" fill="#555b51" font-size="${font}">${cm(w)} см</text></g>
 <g transform="translate(${-.22*scale},${d}) rotate(-90)">${dim(d)}<text x="${d/2}" y="${-.09*scale}" text-anchor="middle" fill="#555b51" font-size="${font}">${cm(d)} см</text></g>
 ${opt.room?(['north','east','south','west'] as const).map(wall=>{const hor=horizontal(wall),x=hor?0:wall==='east'?w:0,y=!hor?0:wall==='south'?d:0,len=hor?w:d
  return `<g data-pwall="${wall}" transform="translate(${x} ${y}) rotate(${hor?0:90})"><title>Изменить размер стены</title><path d="M0 0H${len}" stroke="transparent" stroke-width=".22"/></g>`}).join(''):''}`
}
export function wallGrips(p:Project,room:boolean){
 const {width:w,depth:d}=p.room
 return ` ${room?(['north','east','south','west'] as const).map(wall=>{
 const hor=horizontal(wall),x=hor?w*.69:wall==='east'?w+.16:-.16,y=!hor?d*.69:wall==='south'?d+.16:-.16
 return `<g data-pwall="${wall}" transform="translate(${x} ${y}) rotate(${hor?0:90})"><title>Потянуть стену</title><rect x="-.24" y="-.13" width=".48" height=".26" fill="transparent"/><rect x="-.145" y="-.043" width=".29" height=".086" rx=".043" fill="#627760" stroke="#f9f8f0" stroke-width=".012"/></g>`
 }).join(''):''}`
}
export {furniture,aperture}
