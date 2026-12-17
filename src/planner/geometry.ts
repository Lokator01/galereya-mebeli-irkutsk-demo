import type {Item, Project, Opening} from '../core'
export const round=(n:number)=>Math.round(n*1000)/1000
export const clamp=(n:number,min:number,max:number)=>Math.max(min, Math.min(n,Math.max(min,max)))
export const cm=(n:number)=>String(Math.round(n*100))
export const names:Record<Item['kind'],string>={base:'Напольный модуль',cornerBase:'Угловая тумба',dishwasher:'Посудомоечная машина',microwave:'Микроволновая печь',upper:'Навесной шкаф',tall:'Пенал',sink:'Мойка',fridge:'Холодильник',oven:'Духовой шкаф',island:'Остров',table:'Стол',chair:'Стул',hood:'Вытяжка',lamp:'Светильник'}
export const layouts:Record<Project['layout'],string>={straight:'Прямая',corner:'Угловая',u:'П-образная',island:'С островом',custom:'Свой эскиз'}
export const walls:Record<Opening['wall'],string>={north:'Верхняя',east:'Правая',south:'Нижняя',west:'Левая'}
export const sizes:Record<Item['kind'],[number,number,number]>={base:[.6,.6,.85],cornerBase:[1.2,.62,.91],dishwasher:[.6,.62,.91],microwave:[.6,.36,.45],upper:[.6,.34,.72],tall:[.6,.6,2.1],sink:[.8,.6,.85],fridge:[.65,.68,1.87],oven:[.6,.6,.85],island:[1.35,.8,.9],table:[1.2,.72,.75],chair:[.45,.45,.82],hood:[.6,.35,.32],lamp:[.36,.36,.25]}
export const horizontal=(wall:Opening['wall'])=>wall==='north'||wall==='south'
export const wallLength=(p:Project,wall:Opening['wall'])=>horizontal(wall)?p.room.width:p.room.depth
export const bounds=(i:Item)=>{
 const a=i.rotation*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));return {x:(i.w*c+i.d*s)/2,z:(i.w*s+i.d*c)/2}
}
export const physicalFit=(i:Item,p:Project)=>{const b=bounds(i);return b.x*2<=p.room.width+.001 && b.z*2<=p.room.depth+.001}
export function place(i:Item,p:Project,snap:boolean){
 const b=bounds(i),room=p.room
 if(snap){
  const best=(val:number,candidates:number[])=>{const nearest=candidates.sort((a,b)=>Math.abs(a-val)-Math.abs(b-val))[0];return nearest!==undefined&&Math.abs(nearest-val)<.095?nearest:Math.round(val*20)/20}
  let xs=[b.x,room.width-b.x],zs=[b.z,room.depth-b.z]
  for(const other of p.items){
   if(other.id===i.id)continue
   const o=bounds(other)
   if(Math.abs(other.z-i.z)<o.z+b.z+.12)xs.push(other.x-o.x-b.x,other.x+o.x+b.x)
   if(Math.abs(other.x-i.x)<o.x+b.x+.12)zs.push(other.z-o.z-b.z,other.z+o.z+b.z)
  }
  i.x=best(i.x,xs);i.z=best(i.z,zs)
 }
 i.x=round(clamp(i.x,b.x,room.width-b.x));i.z=round(clamp(i.z,b.z,room.depth-b.z))
}
export function fitOpening(o:Opening,p:Project){
 const length=wallLength(p,o.wall)
 o.width=round(clamp(o.width,.35,length-.2));o.offset=round(clamp(o.offset,o.width/2+.03,length-o.width/2-.03))
 o.sill=o.kind==='door'?0:round(clamp(o.sill,.1,p.room.height-.36))
 o.height=round(clamp(o.height,.30,p.room.height-o.sill-.03))
}
type P={x:number,z:number}
export function corners(i:Item):P[]{
 const a=i.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({x:i.x+(u*i.w*c-v*i.d*s)/2,z:i.z+(u*i.w*s+v*i.d*c)/2}))
}
export function intersects(a:Item,b:Item){
 const aa=bounds(a),bb=bounds(b)
 if(aa.x+bb.x-Math.abs(a.x-b.x)<=.012 || aa.z+bb.z-Math.abs(a.z-b.z)<=.012)return false
 if(a.rotation%90===0&&b.rotation%90===0)return true
 const A=corners(a),B=corners(b)
 for (const pts of [A,B])for(let n=0;n<2;n++){
  const p=pts[n],q=pts[n+1],len=Math.hypot(q.x-p.x,q.z-p.z)
  const nx=(q.z-p.z)/len,nz=(p.x-q.x)/len
  const proj=(s:P[])=>s.map(pt=>pt.x*nx+pt.z*nz)
  const x=proj(A),y=proj(B)
  if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=.012)return false
 }
 return true
}
function floor(i:Item,p:Project){return (i.kind==='upper'||i.kind==='microwave')?Math.max(.5,Math.min(1.48,p.room.height-i.h-.03)):i.kind==='hood'?Math.min(1.65,p.room.height-.3):i.kind==='lamp'?p.room.height-Math.min(i.h,p.room.height-.24):0}
export function issues(p:Project,onlyId=''){
 const warnings:{ids:string[];text:string}[]=[]
 for(let a=0;a<p.items.length;a++)for(let b=a+1;b<p.items.length;b++){
  const l=p.items[a],r=p.items[b];if(onlyId&&l.id!==onlyId&&r.id!==onlyId)continue
  const ly=floor(l,p),ry=floor(r,p)
  if(Math.min(ly+l.h,ry+r.h)-Math.max(ly,ry)>.02 && intersects(l,r))warnings.push({ids:[l.id,r.id],text:names[l.kind]+' и '+names[r.kind].toLocaleLowerCase('ru')+' пересекаются.'})
 }
 const {width:w,depth:d}=p.room
 for(const [index,o] of p.room.openings.entries()){
  for(const n of p.room.openings.slice(index+1))if((!onlyId||onlyId===o.id||onlyId===n.id)&&n.wall===o.wall && Math.abs(n.offset-o.offset)<(n.width+o.width)/2-.01 && Math.min(n.sill+n.height,o.sill+o.height)>Math.max(n.sill,o.sill)+.01)warnings.push({ids:[n.id,o.id],text:'Два проёма пересекаются на одной стене.'})
  const reach=o.kind==='door'?Math.min(.75,o.width):.035,hor=horizontal(o.wall)
  const obstacle={id:'',kind:'base',w:hor?o.width:reach,d:hor?reach:o.width,rotation:0,h:o.height,x:hor?o.offset:o.wall==='west'?reach/2:w-reach/2,z:!hor?o.offset:o.wall==='north'?reach/2:d-reach/2} as Item
  for(const i of p.items){if(onlyId&&i.id!==onlyId)continue;const y=floor(i,p);if(Math.min(o.sill+o.height,y+i.h)-Math.max(o.sill,y)>.025 && intersects(i,obstacle))warnings.push({ids:[i.id,o.id],text:names[i.kind]+(o.kind==='door'?' перекрывает проход у двери.':' перекрывает окно.')})}
 }
 return warnings
}
export function suggest(i:Item,p:Project){
 const step=.2,b=bounds(i),center={x:p.room.width/2,z:p.room.depth/2}
 const freeAt=(x:number,z:number)=>{
  i.x=x;i.z=z
  const collided=p.items.some(j=>{const y=floor(i,p),yy=floor(j,p);return Math.min(y+i.h,yy+j.h)-Math.max(y,yy)>.02 && intersects(i,j)})
  return !collided&&!issues({...p,items:[i]},i.id).length
 }
 if(freeAt(center.x,center.z)){place(i,p,false);return}
 // Walk outward by rings. Each grid point is visited once, with bounded memory
 // even in a 30 × 30 m room; most insertions find a free position in a few steps.
 const search=(u:number,v:number)=>{
  const x=center.x+u*step,z=center.z+v*step
  return x>=b.x&&x<=p.room.width-b.x&&z>=b.z&&z<=p.room.depth-b.z&&freeAt(x,z)
 }
 for(let r=1;r<=Math.ceil(Math.max(p.room.width,p.room.depth)/(2*step));r++){
  for(let k=-r;k<=r;k++)if(search(k,-r)||search(k,r)){place(i,p,false);return}
  for(let k=1-r;k<r;k++)if(search(-r,k)||search(r,k)){place(i,p,false);return}
 }
 i.x=center.x;i.z=center.z;place(i,p,false)
}
