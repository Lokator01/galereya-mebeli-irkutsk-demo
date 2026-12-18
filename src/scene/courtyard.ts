import * as T from 'three';

// Three strips in one local atlas. Each strip is projected onto a different
// plane *outside* the wall. No per-frame painting, exterior meshes or requests.
export function courtyard() {
 const W=768, cv=document.createElement('canvas'); cv.width=W;cv.height=W;
 const g=cv.getContext('2d')!;
 let seed=2947;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const fill=(col:string,x:number,y:number,w:number,h:number)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const line=(col:string,x:number,y:number,X:number,Y:number,n:number)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const ellipse=(col:string,x:number,y:number,rx:number,ry:number,tilt=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);g.fill()};
 const poly=(col:string,pts:number[][])=>{g.fillStyle=col;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 // Wrap each motif including its overhanging branches. Replay its seed to
 // keep silhouettes identical at the atlas seam.
 const motif=(x:number,y:number,f:()=>void)=>{const s=seed;for(const k of [-1,1,0]){
  seed=s;g.save();g.translate(x+k*W,y);f();g.restore()
 }};
 const tree=(w:number,h:number,birch=false)=>{
  const bark=birch?'#d4d2c0':'#786d58',shade=birch?'#737b6b':'#646749';
  const tops:number[][]=[];
  // Slightly bowed forks remain visible through gaps in the canopy.
  for(let j=0;j<3;j++){
   const tx=(rand()-.5)*w*.53,ty=-h*(.74+rand()*.18),bend=tx*.21+(rand()-.5)*w*.085;
   poly(shade,[[j-1,0],[j+2,0],[bend+1,ty*.55],[tx,ty],[bend-1,ty*.55]]);
   line(bark,j,0,bend,ty*.55,Math.max(.95,w*.032));line(bark,bend,ty*.55,tx,ty,Math.max(.65,w*.018));
   if(birch)for(let i=1;i<9;i++){const d=i/11;line('#888a78',(j-1)*(1-d)+bend*d,ty*.55*d,(j+1)*(1-d)+bend*d,ty*.55*d+.5,.8)}
   for(let i=0;i<6;i++){const u=.45+rand()*.47,xx=tx*u+(rand()-.5)*w*.57,yy=-h*(.47+rand()*.43);
    line(shade,bend*(1-u)+tx*u,ty*(.48+.5*u),xx,yy,.75);tops.push([xx,yy]);}
  }
  // Broken leaf masses, sunlit from above left; no single solid round crown.
  const hue=birch?77:102;
  for(const [x,y] of tops.sort((a,b)=>b[1]-a[1])){
   const s=.7+rand()*.42,rx=w*.17*s,ry=h*.14*s;
   for(let i=0;i<69;i++){
    const a=rand()*Math.PI*2,v=Math.sqrt(rand()),dx=Math.cos(a)*v,dy=Math.sin(a)*v;
    const lit=32+rand()*13-7*dy-4*dx,sz=(1.1+rand()*1.65)*Math.max(.65,w/77);
    ellipse('hsl('+(hue+rand()*10)+' '+(birch?23:19)+'% '+lit+'%)',x+dx*rx,y+dy*ry,sz*(1+rand()*.5),sz*.79,-.23);
   }
  }
 };
 // Quiet residential block: modest plaster facades, recessed entrances,
 // shallow pitched roofs, a few enclosed balconies and lit occupied windows.
 const house=(w:number,rows:number,facade:string,balconies:boolean)=>{
  const story=22,h=rows*story+8,side=15;
  fill(facade,0,-h,w,h);poly('#aaaea4',[[w,-h],[w+side,-h-6],[w+side,-5],[w,0]]);
  poly('#888e87',[[-3,-h],[6,-h-7],[w-3,-h-7],[w+side,-h-10],[w+side+2,-h-6],[w,-h+1]]);
  fill('#d7d7c7',0,-h+1,w,2);fill('#aaa596',0,-5,w,5);
  for(let j=0;j<rows;j++)for(let i=8;i<w-8;i+=19){
   const y=-h+7+j*story,lit=rand()<.25,bal=balconies&&Math.round((i-8)/19)%4===2&&j<rows-1;
   fill('#ece8d7',i-1,y-1,10,12);fill(lit?'#f6a449':['#88989b','#9ba6a3','#7e8e92'][Math.floor(rand()*3)],i,y,8,9);
   fill('#d6d8cb',i+3.8,y,.9,9);fill('#c0b9ab',i-1,y+9,10,1.5);
   if(bal){fill('#979f97',i-3,y+9,15,4);fill('#b6c1b9',i-3,y+6,15,4);line('#c7c5b7',i-3,y+6,i+12,y+6,1.2)}
  }
  fill('#79817a',w*.47,-12,9,12);fill('#a9a394',w*.47-2,-13,13,2);
 };
 // Broad skyline with a blue-grey wooded ridge behind the buildings.
 g.save();g.beginPath();g.rect(0,0,W,249);g.clip();
 const ridge:number[][]=[[0,245]];
 for(let x=0;x<=W;x+=3)ridge.push([x,220-5*Math.sin(x/W*Math.PI*4)-3*Math.cos(x/W*Math.PI*6)-rand()*2]);
 ridge.push([W,245]);poly('#a6b6af',ridge);
 for(const [x,w,rows,col,b] of [[18,103,3,'#d6cbbb',true],[174,160,2,'#d6d1bb',false],[394,99,3,'#c7bbab',false],[537,181,3,'#cacbc1',true]] as const)
  motif(x,243,()=>house(w,rows,col,b));
 for(const x of [0,135,304,355,514,698,746])motif(x,243,()=>tree(33+rand()*15,43+rand()*17));
 g.restore();
 // Midground: birches, two benches, shrubs and pedestrian lamps along the lane.
 g.save();g.beginPath();g.rect(0,256,W,248);g.clip();
 const bench=()=>{for(const x of [-9,8])line('#565f57',x,-8,x+1,0,1.75);
  fill('#83755f',-13,-10,26,2);fill('#a08e70',-13,-14,26,3);fill('#9b8468',-13,-8,27,2)};
 for(const x of [116,548])motif(x,496,bench);
 for(const x of [157,575])motif(x,496,()=>{line('#71807b',0,0,-1,-60,1.65);line('#677674',-1,-60,3,-62,1.5);fill('#5f6c68',2,-62,6,2);fill('#f6a449',3,-60,4,2)});
 for(const x of [20,67,235,393,456,625,728])motif(x,496,()=>tree(59+rand()*26,92+rand()*31,x%2===0));
 g.restore();
 // Foreground garden: irregular spirea, seed heads and one framing silver birch.
 g.save();g.beginPath();g.rect(0,512,W,250);g.clip();
 for(const [x,w,h] of [[36,63,18],[257,84,24],[512,80,21],[716,29,12]]){
  motif(x,754,()=>{for(let i=0;i<140;i++){
   const xp=(rand()-.5)*w,y=-h*Math.sqrt(Math.max(0,1-(xp/(w/2))**2))*rand()**.6;
   const sz=1.4+rand()*2;line('#7e825c',xp*.84,0,xp,y,.65);
   ellipse('hsl('+(76+rand()*25)+' 22% '+(33-y*.39+rand()*10)+'%)',xp,y,sz*1.6,sz,-.28);
   if(i%10===0)ellipse('#d6ccac',xp,y-1,1.1,.8)
  }});
 }
 motif(414,754,()=>tree(122,207,true));g.restore();

 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;
 const m=new T.MeshBasicMaterial({map:tex,toneMapped:false});
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 yardPane; varying vec3 yardRay; varying float yardSide;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 ray=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;
   vec3 along=normalize(modelMatrix[0].xyz), inward=normalize(modelMatrix[2].xyz);
   yardRay=vec3(dot(ray,along),ray.y,-dot(ray,inward)); yardPane=transformed.xy;
   yardSide=dot(inward.xz,vec2(8.7,17.9));`);
  shader.fragmentShader=`
   uniform sampler2D yardAtlas;
   varying vec2 yardPane; varying vec3 yardRay; varying float yardSide;
   float yhash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5453);}
   float ynoise(vec2 p){vec2 n=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(yhash(n),yhash(n+vec2(1,0)),f.x),mix(yhash(n+vec2(0,1)),yhash(n+1.),f.x),f.y);}
   vec4 ylayer(vec2 src,vec2 slope,float depth,float px,float base,float limit){
    vec2 at=src+slope*depth;float y=base-at.y*px;
    if(y>base+.7||y<limit)return vec4(0.);
    return texture2D(yardAtlas,vec2(at.x*px/768.,1.-clamp(y,limit,base+.7)/768.));
   }
   // Reproject silhouettes onto the lawn from the light direction. There is
   // no shadow pass (or extra geometry) and the tree roots stay on the ground.
   float yshadow(vec2 point,float plane,float px,float base,float phase,float dir,float reach){
    float ht=(plane-point.y)/reach;if(ht<0.||ht>8.)return 0.;
    vec2 uv=vec2((point.x+phase-dir*ht)*px/768.,1.-(base-ht*px)/768.);
    return textureLod(yardAtlas,uv,1.3+ht*.11).a;
   }
  `+shader.fragmentShader;
  shader.uniforms.yardAtlas={value:tex};
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 slope=yardRay.xy/max(.021,abs(yardRay.z));
   vec2 src=yardPane+vec2(yardSide,.66);
   float skyUp=clamp(normalize(yardRay).y*2.0,0.,1.);
   vec3 outside=mix(vec3(.79,.84,.79),vec3(.34,.58,.74),skyUp);
   // Thin fair-weather cloud banks stay fixed in world direction.
   vec2 hemi=normalize(yardRay).xy;vec2 cloudUV=vec2(hemi.x*3.1+yardSide*.36,hemi.y*9.);
   float wisps=ynoise(cloudUV)*.63+ynoise(cloudUV*2.7)*.37;
   outside=mix(outside,vec3(.92,.91,.84),smoothstep(.51,.78,wisps)*smoothstep(.015,.20,hemi.y)*.32);
   float groundD=-src.y/min(-.0001,slope.y);vec2 floorP=vec2(src.x+slope.x*groundD,groundD);
   if(slope.y<0.&&groundD<140.){
    float turf=ynoise(floorP*.36),grain=ynoise(floorP*4.2);
    outside=mix(vec3(.19,.24,.11),vec3(.35,.40,.19),turf*.76+grain*.24);
    // Meandering entrance walk intersects a quiet lane, with restrained pale kerbs.
    float bend=7.4+3.1*sin(groundD*.17+yardSide*.23)+.16*groundD;
    float walk=abs(mod(floorP.x-bend+9.,18.)-9.);
    float edge=max(.018,fwidth(walk));
    outside=mix(outside,vec3(.48,.46,.38),1.-smoothstep(.86-edge,.86+edge,walk));
    outside=mix(outside,mix(vec3(.39,.39,.33),vec3(.48,.46,.40),grain),1.-smoothstep(.75-edge,.75+edge,walk));
    float lane=abs(groundD-16.0),aa=max(.03,fwidth(groundD));
    outside=mix(outside,vec3(.54,.53,.46),1.-smoothstep(2.66-aa,2.66+aa,lane));
    outside=mix(outside,mix(vec3(.287,.302,.297),vec3(.34,.35,.33),turf),1.-smoothstep(2.32-aa,2.32+aa,lane));
    float direction=yardSide<0.?-.68:.68;
    float reach=.78+.49*(1.-diffuseColor.g);
    float shade=max(yshadow(floorP,11.8,18.,496.,3.6,direction,reach),
                    yshadow(floorP,4.8,31.,754.,1.3,direction,reach));
    outside*=1.-shade*(.17+.19*diffuseColor.g);
    outside=mix(outside,vec3(.55,.61,.50),smoothstep(18.,72.,groundD)*.75);
   }
   vec4 farY=ylayer(src,slope,28.,12.,243.,2.);
   vec4 midY=ylayer(src+vec2(3.6,0.),slope,11.8,18.,496.,258.);
   vec4 nearY=ylayer(src+vec2(1.3,0.),slope,4.8,31.,754.,514.);
   outside=mix(outside,farY.rgb,farY.a);outside=mix(outside,midY.rgb,midY.a);outside=mix(outside,nearY.rgb,nearY.a);
   // Use the existing preset's actual sky colour. Gold panes/lanterns lose
   // their daylight reflection and glow locally when the outside light falls.
   float lamps=smoothstep(.23,.52,outside.r-outside.g)*smoothstep(.08,.21,outside.g-outside.b);
   float night=1.-smoothstep(.09,.38,diffuseColor.g);
   // Daylight turns yellow panes into ordinary glass reflections; gold
   // remains visible mainly once surrounding facades fall into shade.
   outside=mix(outside,vec3(.60,.62,.56),lamps*(1.-night)*.90);
   diffuseColor.rgb=outside*diffuseColor.rgb+night*lamps*vec3(.77,.39,.12);
  `);
 };
 return {material:m,texture:tex};
}
