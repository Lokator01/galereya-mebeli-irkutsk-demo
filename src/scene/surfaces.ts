import * as T from 'three';
import type {Project} from '../core';

/* Small original, deterministic textures. No remote maps or third-party models. */
function canvas(w:number,h:number) {
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return [c,c.getContext('2d')!] as const;
}
function rand(seed=29) {return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
function texture(c:HTMLCanvasElement) {
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function timber(dark:boolean,planks:boolean,ash=false) {
 const [c,g]=canvas(256,512);const r=rand(123);
 const img=g.createImageData(256,512), phase=Array.from({length:256},()=>r()*9);
 for(let y=0;y<512;y++)for(let x=0;x<256;x++){
 const u=x/256,v=y/512, bend=5*Math.sin(v*Math.PI*2+Math.sin(u*19))+3*Math.sin(v*4*Math.PI+u*31);
 const grain=Math.cos(x*.64+bend)*3+Math.sin(x*.19+bend*.7)*4+phase[x]-4+Math.pow(Math.cos(x*1.17+bend*.5),14)*-7+(r()-.5)*8;
 const plank=planks?([0,-6,5,-2][Math.floor(x/64)] + ((x%64===0||((y+Math.floor(x/64)*103)%512===0))?-27:0)):0;
 const n=grain*(ash?.72:1)+plank,i=(x+y*256)*4;
 img.data[i]=(ash?182:dark?106:167)+n;img.data[i+1]=(ash?164:dark?76:123)+n*.84;img.data[i+2]=(ash?139:dark?52:82)+n*.69;img.data[i+3]=255;
 }g.putImageData(img,0,0);return texture(c);
}
function stone(light:boolean,wall=false) {
 const [c,g]=canvas(512,512),r=rand(71); const data=g.createImageData(512,512);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const vein=x/30+y/59+1.6*Math.sin(y/83)+.7*Math.sin((x+y)/43)+.19*Math.sin(y/12);
 const n=4*Math.sin(x/47+y/88)+2*Math.cos(y/19+x/13)+(r()-.5)*(wall?12:9)+(wall?0:Math.pow((Math.cos(vein)+1)/2,80)*-22);
 const value=(light?218:157)+n,idx=(x+y*512)*4;
 data.data[idx]=value+7;data.data[idx+1]=value+2;data.data[idx+2]=value-7;data.data[idx+3]=255;
 }g.putImageData(data,0,0);return texture(c);
}
// A luminous overcast horizon behind the glazing, not a painted landscape.
function daylight() {
 const [c,g]=canvas(64,256),v=g.createLinearGradient(0,0,0,256);
 v.addColorStop(0,'#aec8d4');v.addColorStop(.55,'#e4eceb');v.addColorStop(.76,'#e9eee7');v.addColorStop(1,'#cbd1c4');g.fillStyle=v;g.fillRect(0,0,64,256);return texture(c);
}
function mineral(kind:'travertine'|'terrazzo'|'basalt'){
 const [c,g]=canvas(384,384),r=rand(47);
 g.fillStyle=kind==='travertine'?'#d9c8ac':kind==='terrazzo'?'#bcafa2':'#42443e';g.fillRect(0,0,384,384);
 for(let i=0;i< (kind==='terrazzo'?4300:12000);i++){
 const x=r()*384,y=r()*384;
 if(kind==='terrazzo'){const a=1+r()*4;g.fillStyle=['#a29586','#ede5d9','#776c61','#c3b19c','#dfd4c3'][i%5];
 g.beginPath();g.moveTo(x,y);g.lineTo(x+a,y-a*.5);g.lineTo(x+a*1.4,y+a*.5);g.lineTo(x+a*.35,y+a*.8);g.fill()}
 else if(kind==='travertine'){g.fillStyle=(i%2?'rgba(130,100,65,.1)':'rgba(248,233,200,.22)');g.fillRect(x,y+2*Math.sin(x/47),1+r()*9,.45+r()*.7)}
 else{g.fillStyle=i%2?'rgba(200,206,194,.13)':'rgba(17,21,17,.14)';g.fillRect(x,y,1+r(),1+r())}
 }return texture(c)
}
export function surfaces() {
 const textures={ash:timber(false,false,true),oak:timber(false,false),walnut:timber(true,false),boards:timber(false,true),stone:stone(false),chalk:stone(true),linen:stone(true,true),outside:daylight(),travertine:mineral('travertine'),terrazzo:mineral('terrazzo'),basalt:mineral('basalt')};
 const mat=(color:T.ColorRepresentation,roughness=.65,metalness=0, map?:T.Texture)=>new T.MeshStandardMaterial({color,roughness,metalness,map:map??null});
 const m={
 front:mat('white'),top:mat('white',.36),handle:mat('#a58753',.28,.8),floor:mat('white'),wall:mat('white'),
 shell:mat('#baa58b',.72),back:mat('#8c765f'),reveal:mat('#38342d'), metal:mat('#b7bab8',.22,.84),black:mat('#252728',.3,.52),
 glazed:new T.MeshPhysicalMaterial({color:'#809494',roughness:.16,metalness:.12,transparent:true,opacity:.32,depthWrite:false,clearcoat:.6}),ceiling:new T.MeshStandardMaterial({color:'#eee9dd',emissive:'#dbd3bc',emissiveIntensity:.42,roughness:.96}),glass:mat('#243036',.17,.54),ceramic:mat('#e6ded2',.29),green:mat('#586242',.78),clay:mat('#a2654d',.7),
 oak:mat('white',.6,0,textures.oak),walnut:mat('white',.55,0,textures.walnut),white:mat('#e4dfd4'),indoor:mat('#e7e5df',.45),
 sage:mat('#738075'),brine:mat('#8f7a4d'),burner:mat('#4b5150',.29,.62),towel:mat('#c3aa82',.92),
 light:new T.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffe4b9',emissiveIntensity:1.75}),
 hoodLight:new T.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffe4b9',emissiveIntensity:2}),switch:mat('#f3eee1',.58),sky:new T.MeshBasicMaterial({map:textures.outside,toneMapped:false}), grout:mat('#b6b0a5')
 };
 function set(p:Project) {
 const a=p.materials;
 m.front.map=a.front==='ash'?textures.ash:a.front==='oak'?textures.oak:null;m.front.color.set(({graphite:'#464946',milk:'#e4ddcb',olive:'#828770',cream:'#c5b49f',clay:'#a86b54',navy:'#354656',ash:'#ffffff'} as Record<string,string>)[a.front]??'#ffffff');
 m.front.bumpMap=m.front.map;m.front.bumpScale=.0014;
 m.front.roughness=a.front==='cream'?.46:.68;
 m.top.map=({walnut:textures.walnut,chalk:textures.chalk,travertine:textures.travertine,terrazzo:textures.terrazzo,basalt:textures.basalt,stone:textures.stone} as Record<string,T.Texture>)[a.top]??textures.stone;m.top.roughness=a.top==='basalt'?.82:a.top==='travertine'?.58:.36;
 m.top.bumpMap=m.top.map;m.top.bumpScale=.0008;
 m.floor.map=a.floor==='oak'?textures.boards:null;m.floor.color.set(a.floor==='oak'?'#d8d0bc':'#c6c1b4');
 m.wall.map=a.wall==='stone'?textures.stone:textures.linen;m.wall.color.set(a.wall==='stone'?'#e7e6df':'#f0eade');
 m.handle.color.set(a.handle==='black'?'#272825':a.handle==='steel'?'#b8bab6':a.handle==='bronze'?'#92684b':'#ba9b69'); m.light.emissive.set(a.light==='warm'?'#ffe4b9':'#f5f8ff');
 [m.front,m.top,m.floor,m.wall].forEach(v=>v.needsUpdate=true);
 }
 return {m,set,dispose(){Object.values(m).forEach(v=>v.dispose());Object.values(textures).forEach(t=>t.dispose())}};
}
export type Mats=ReturnType<typeof surfaces>['m'];
export function studioMap(){
 const [c,g]=canvas(256,128);const gr=g.createLinearGradient(0,0,0,128);
 gr.addColorStop(0,'#fffdf7');gr.addColorStop(.48,'#d7cdbb');gr.addColorStop(.52,'#786f64');gr.addColorStop(1,'#756859');
 g.fillStyle=gr;g.fillRect(0,0,256,128);g.fillStyle='#fffcf0';g.fillRect(40,26,38,47);g.fillRect(80,26,21,47);g.fillStyle='#eceff1';g.fillRect(169,33,45,38);
 const t=texture(c); t.mapping=T.EquirectangularReflectionMapping;return t;
}
