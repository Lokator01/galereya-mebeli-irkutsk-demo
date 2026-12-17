import type {Item, Project,Opening} from '../core'
import {cm,horizontal,names,issues} from './geometry'
const xml=(n:string)=>n.replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[x]!))
export const attr=xml
const r=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`
const line=(x:number,y:number,x2:number,y2:number)=>`<path fill="none" d="M${x} ${y}L${x2} ${y2}"/>`
const ellipse=(x:number,y:number,rx:number,ry:number,fill:string)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
function furniture(i:Item,selected:boolean,bad:boolean,upper:boolean){
 const {w,d,kind:k}=i,hi=['upper','hood','lamp'].includes(k)
 let fill=({fridge:'#c6cecb',sink:'#d6c6ab',oven:'#b4b8af',tall:'#c8b090',base:'#d6c3a6',upper:'#e5d8bb',island:'#d7c6ac',table:'#c9ae88',chair:'#d0b998',hood:'#e6e9df',lamp:'#eee1ad'})[k]
 const radius=['table','chair','island'].includes(k)?Math.min(w,d)*.12:.022
 let details=''
 if(k==='sink')details=r(w*.12,d*.19,w*.49,d*.58,'#b3bcb3',d*.075)+r(w*.17,d*.25,w*.39,d*.44,'none',d*.065)+ellipse(w*.385,d*.53,.021,.021,'#787f74')+Array.from({length:4},(_,j)=>line(w*(.69+j*.05),d*.29,w*(.69+j*.05),d*.66)).join('')+line(w*.35,d*.09,w*.35,d*.34)
 if(k==='oven')details=r(w*.08,d*.1,w*.84,d*.78,'#555b53',.03)+[.31,.69].flatMap(x=>[.33,.68].map(y=>ellipse(w*x,d*y,Math.min(w,d)*.119,Math.min(w,d)*.119,'none'))).join('')
 if(k==='fridge')details=line(w*.08,d*.72,w*.92,d*.72)+line(w*.13,d*.21,w*.13,d*.55)+line(w*.13,d*.78,w*.13,d*.91)
 if(k==='base'||k==='tall'||k==='island')details=line(w*.05,d*.82,w*.95,d*.82)+line(w*.37,d*.89,w*.63,d*.89)+(k==='tall'?line(w*.05,d*.21,w*.95,d*.72):'')+(k==='island'?line(w*.5,d*.03,w*.5,d*.8):'')
 if(k==='chair')details=r(w*.09,d*.08,w*.82,d*.18,'#b59975',.032)+r(w*.15,d*.35,w*.7,d*.45,'#e1cfb1',.055)
 if(k==='table')details=[.22,.78].map(x=>ellipse(w*x,d*.5,d*.18,d*.18,'#deccad')).join('')+ellipse(w*.5,d*.5,d*.1,d*.1,'#87917b')
 if(k==='upper')details=line(w*.06,d*.15,w*.94,d*.85)+line(w*.06,d*.85,w*.94,d*.15)
 if(k==='hood')details=Array.from({length:5},(_,j)=>line(w*(.2+j*.15),d*.23,w*(.2+j*.15),d*.76)).join('')
 if(k==='lamp')details=ellipse(w*.5,d*.5,w*.38,d*.38,'#eadfc1')+ellipse(w*.5,d*.5,w*.23,d*.23,'none')
 const tone=selected?'#33594a':bad?'#a34c3b':'#68675a';const active=hi===upper
 return `<g ${active?`data-pitem="${xml(i.id)}"`:''} transform="translate(${i.x} ${i.z}) rotate(${i.rotation}) translate(${-w/2} ${-d/2})" opacity="${active?1:hi?.42:.55}" pointer-events="${active?'all':'none'}" stroke-linejoin="round"><title>${names[k]}, ${cm(w)} × ${cm(d)} см</title>
 <g stroke="${tone}" stroke-width="${selected?.024:.012}" ${hi&&!active?'stroke-dasharray=".055 .035"':''}>${r(0,0,w,d,hi&&!active?'none':fill,radius)}</g>
 <g stroke="${k==='oven'?'#ddd7bc':tone}" stroke-width=".013" opacity="${active?.91:.64}" stroke-linecap="round">${hi&&!active?'':details}</g>
 ${selected?`<rect x="-.025" y="-.025" width="${w+.05}" height="${d+.05}" rx=".04" stroke="#39664f" fill="none" stroke-width=".025" vector-effect="none"/>`:''}</g>`
}
function aperture(o:Opening,p:Project,selected:boolean,bad:boolean){
 const n=o.wall==='north',s=o.wall==='south',e=o.wall==='east',hor=horizontal(o.wall),a=o.width/2
 const x=hor?o.offset:e?p.room.width:0,y=!hor?o.offset:s?p.room.depth:0
 const flip=n?1:s?-1:e?1:-1
 const group=`translate(${x} ${y}) rotate(${hor?0:90}) scale(1,${flip})`
 const col=selected?'#33594a':bad?'#a34c3b':'#63766c'
 return `<g data-popening="${xml(o.id)}" transform="${group}" stroke="${col}" stroke-width=".018"><title>${o.kind==='door'?'Дверь':'Окно'}, ${cm(o.width)} см</title>
 ${r(-a,-.06,o.width,.12,'#f6f4ea')}
 ${o.kind==='window'?line(-a,-.018,a,-.018)+line(-a,.024,a,.024)+line(0,-.045,0,.045):`<path d="M${-a} 0v${o.width}A${o.width} ${o.width} 0 0 0 ${a} 0" fill="none" stroke-dasharray=".049 .028"/>`+line(-a,0,-a,o.width)}
 ${selected?ellipse(0,0,.053,.053,'#33594a'):''}<rect x="${-a}" y="-.14" width="${o.width}" height=".28" stroke="none" fill="transparent"/></g>`
}
export interface DrawOptions{selected:string;upper:boolean;room:boolean;uid:string;simple?:boolean}
export function drawing(p:Project,opt:DrawOptions){
 const {width:w,depth:d}=p.room,{uid}=opt
 const warn=new Set(issues(p).flatMap(x=>x.ids))
 const sorted=[...p.items].sort((a,b)=>{const h=(i:Item)=>['upper','hood','lamp'].includes(i.kind)?1:0;return opt.upper?h(a)-h(b):0})
 const font=Math.min(.18,Math.max(w,d)*.035)
 const dim=(len:number)=>`<g stroke="#858778" stroke-width=".011" fill="none">${line(0,0,len,0)}${line(0,-.063,0,.063)}${line(len,-.063,len,.063)}</g>`
 return `<defs><pattern id="${uid}grid" width=".25" height=".25" patternUnits="userSpaceOnUse"><path d="M .25 0 H0 V.25" fill="none" stroke="#929386" stroke-opacity=".26" stroke-width=".009"/></pattern><pattern id="${uid}hatch" width=".07" height=".07" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V.07" stroke="#7f8075" stroke-width=".018"/></pattern></defs>
 <rect x="-.056" y="-.056" width="${w+.112}" height="${d+.112}" fill="url(#${uid}hatch)" stroke="#55594f" stroke-width=".016"/>
 ${r(0,0,w,d,'#f9f8f0')}${r(0,0,w,d,`url(#${uid}grid)`)}
 <rect width="${w}" height="${d}" stroke="#54594e" stroke-width=".023" fill="none"/>
 <g transform="translate(0,-.22)">${dim(w)}<text x="${w/2}" y="-.09" text-anchor="middle" fill="#555b51" font-size="${font}">${cm(w)} см</text></g>
 <g transform="translate(-.22,${d}) rotate(-90)">${dim(d)}<text x="${d/2}" y="-.09" text-anchor="middle" fill="#555b51" font-size="${font}">${cm(d)} см</text></g>
 ${opt.room?(['north','east','south','west'] as const).map(wall=>{const hor=horizontal(wall),x=hor?0:wall==='east'?w:0,y=!hor?0:wall==='south'?d:0,len=hor?w:d
  return `<g data-pwall="${wall}" transform="translate(${x} ${y}) rotate(${hor?0:90})"><title>Изменить размер стены</title><path d="M0 0H${len}" stroke="transparent" stroke-width=".22"/></g>`}).join(''):''}
 ${sorted.map(i=>furniture(i,opt.selected===i.id,warn.has(i.id),opt.upper)).join('')}
 ${p.room.openings.map(o=>aperture(o,p,opt.selected===o.id,warn.has(o.id))).join('')}
 ${opt.room?(['north','east','south','west'] as const).map(wall=>{
 const hor=horizontal(wall),x=hor?w*.69:wall==='east'?w+.16:-.16,y=!hor?d*.69:wall==='south'?d+.16:-.16
 return `<g data-pwall="${wall}" transform="translate(${x} ${y}) rotate(${hor?0:90})"><title>Потянуть стену</title><rect x="-.24" y="-.13" width=".48" height=".26" fill="transparent"/><rect x="-.145" y="-.043" width=".29" height=".086" rx=".043" fill="#627760" stroke="#f9f8f0" stroke-width=".012"/></g>`
 }).join(''):''}
 `
}
