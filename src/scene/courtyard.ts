import * as T from 'three';

// The small backdrop atlas carries architecture, street furniture and ground cover.
// The trees are actual 3D geometry in addWindowTrees(), never painted on this atlas.
export function courtyard() {
 const W=768, cv=document.createElement('canvas'); cv.width=W;cv.height=W;
 const g=cv.getContext('2d')!;
 let seed=2947;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const fill=(col:string,x:number,y:number,w:number,h:number)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const line=(col:string,x:number,y:number,X:number,Y:number,n:number)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const ellipse=(col:string,x:number,y:number,rx:number,ry:number,tilt=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);g.fill()};
 const poly=(col:string,pts:number[][])=>{g.fillStyle=col;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 // Wrap each motif past the edge of the atlas. Replay its seed to
 // keep silhouettes identical at the atlas seam.
 const motif=(x:number,y:number,f:()=>void)=>{const s=seed;for(const k of [-1,1,0]){
  seed=s;g.save();g.translate(x+k*W,y);f();g.restore()
 }};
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
 g.restore();
 // Midground: two benches and pedestrian lamps along the lane.
 g.save();g.beginPath();g.rect(0,256,W,248);g.clip();
 const bench=()=>{for(const x of [-9,8])line('#565f57',x,-8,x+1,0,1.75);
  fill('#83755f',-13,-10,26,2);fill('#a08e70',-13,-14,26,3);fill('#9b8468',-13,-8,27,2)};
 for(const x of [116,548])motif(x,496,bench);
 for(const x of [157,575])motif(x,496,()=>{line('#71807b',0,0,-1,-60,1.65);line('#677674',-1,-60,3,-62,1.5);fill('#5f6c68',2,-62,6,2);fill('#f6a449',3,-60,4,2)});
 g.restore();
 // Low garden borders and seed heads.
 g.save();g.beginPath();g.rect(0,512,W,250);g.clip();
 for(const [x,w,h] of [[36,63,18],[257,84,24],[512,80,21],[716,29,12]]){
  motif(x,754,()=>{for(let i=0;i<140;i++){
   const xp=(rand()-.5)*w,y=-h*Math.sqrt(Math.max(0,1-(xp/(w/2))**2))*rand()**.6;
   const sz=1.4+rand()*2;line('#7e825c',xp*.84,0,xp,y,.65);
   ellipse('hsl('+(76+rand()*25)+' 22% '+(33-y*.39+rand()*10)+'%)',xp,y,sz*1.6,sz,-.28);
   if(i%10===0)ellipse('#d6ccac',xp,y-1,1.1,.8)
  }});
 }
 g.restore();

 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;
 const m=new T.MeshBasicMaterial({map:tex,toneMapped:false,depthWrite:false});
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
   // Root coordinates match the two planting rows in addWindowTrees().
   // This is a soft, directional ground shadow, never an image of a tree.
   float treeShade(vec2 p,float spacing,float phase,float distanceZ,float slant){
    float i=floor((p.x-phase)/spacing+.5);
    float z=distanceZ+.40+.39*sin(i*1.73+phase)-.105;
    vec2 d=p-vec2(i*spacing+phase,z);
    float contact=exp(-dot(d,d)*8.);
    d-=vec2(slant*.95,1.04);
    vec2 q=vec2(d.x-slant*.46*d.y,d.y);
    float area=exp(-dot(q/vec2(1.02,1.80),q/vec2(1.02,1.80)));
    return .41*contact+.39*area*(.62+.38*ynoise(p*8.));
   }
   vec4 ylayer(vec2 src,vec2 slope,float depth,float px,float base,float limit){
    vec2 at=src+slope*depth;float y=base-at.y*px;
    if(y>base+.7||y<limit)return vec4(0.);
    return texture2D(yardAtlas,vec2(at.x*px/768.,1.-clamp(y,limit,base+.7)/768.));
   }
   // Reproject silhouettes onto the lawn from the light direction. There is
   // no shadow pass, even for the low garden borders and benches.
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
    vec2 garden=vec2(floorP.x-yardSide,floorP.y);
    float treeShadow=max(treeShade(garden,7.9,.9,4.7,direction),treeShade(garden,6.8,4.9,9.6,direction));
    outside*=1.-treeShadow*(.48+.50*diffuseColor.g);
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

// A grove is cut by the window aperture, not by the camera frustum alone:
// it must not appear over the dollhouse when a wall/ceiling is cut away.
// Position is in wall coordinates (z < 0 is outside). One merged opaque
// draw per glazed wall, shared material across windows. No per-frame CPU
// updates, textures, external assets or additional shadow passes.
const treeMaterials=new WeakMap<T.MeshBasicMaterial,T.ShaderMaterial>();
function treeMaterial(sky:T.MeshBasicMaterial){
 const existing=treeMaterials.get(sky);if(existing)return existing;
 const mat=new T.ShaderMaterial({
  uniforms:{skyTint:{value:sky.color}},vertexColors:true,side:T.DoubleSide,toneMapped:false,
  vertexShader:`
   attribute vec4 pane; varying vec4 aperture; varying vec3 localPosition;
   varying vec3 localEye; varying vec3 foliage;
   void main(){
    vec3 cam=cameraPosition-modelMatrix[3].xyz;
    localEye=vec3(dot(cam,modelMatrix[0].xyz),cam.y,dot(cam,modelMatrix[2].xyz));
    localPosition=position;aperture=pane;
    vec3 n=normalize(mat3(modelMatrix)*normal);
    float lit=.74+.17*max(n.y,0.)+.20*max(dot(n,normalize(vec3(-.4,.85,.35))),0.);
    foliage=color*lit;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   // Stable 3D leaf coverage on the crown volumes. This opens thousands
   // of small gaps between sprays without alpha-sorting shells or billboards.
   float leafHash(vec3 p){
    p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yxz+19.19);
    return fract((p.x+p.y)*p.z);
   }
   float leafNoise(vec3 v){
    vec3 n=floor(v),f=fract(v); f=f*f*(3.-2.*f);
    return mix(mix(mix(leafHash(n),leafHash(n+vec3(1,0,0)),f.x),
                   mix(leafHash(n+vec3(0,1,0)),leafHash(n+vec3(1,1,0)),f.x),f.y),
               mix(mix(leafHash(n+vec3(0,0,1)),leafHash(n+vec3(1,0,1)),f.x),
                   mix(leafHash(n+vec3(0,1,1)),leafHash(n+vec3(1)),f.x),f.y),f.z);
   }
   uniform vec3 skyTint; varying vec4 aperture; varying vec3 localPosition;
   varying vec3 localEye; varying vec3 foliage;
   void main(){
    if(localEye.z<=-.1)discard;
    vec2 wallHit=mix(localEye.xy,localPosition.xy,(localEye.z+.106)/(localEye.z-localPosition.z));
    if(any(lessThan(wallHit,aperture.xy))||any(greaterThan(wallHit,aperture.zw)))discard;
    vec3 tint=foliage;
    if(foliage.g>foliage.r*1.035){
     vec3 coords=localPosition*vec3(15.,23.,16.);
     float cluster=leafNoise(coords*.41),veins=leafNoise(coords);
     if(veins+cluster*.48<.72)discard;
     tint*=.71+.28*cluster+.32*veins;
    }
    gl_FragColor=vec4(tint*skyTint,1.);
    #include <colorspace_fragment>
   }`
 });
 treeMaterials.set(sky,mat);sky.addEventListener('dispose',()=>{mat.dispose();treeMaterials.delete(sky)});
 return mat;
}

export function addWindowTrees(wall:T.Group,sky:T.MeshBasicMaterial,windows:{center:number,width:number,sill:number,height:number}[],sideIndex:number){
 if(!windows.length)return;
 const low=matchMedia('(pointer:coarse)').matches;
 const positions:number[]=[],normals:number[]=[],colours:number[]=[],panes:number[]=[],indices:number[]=[];
 const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z),yaxis=V(0,1,0);
 let pane=[0,0,0,0],seed=0;
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const barkOak=new T.Color('#726756'),barkBirch=new T.Color('#c7c5b3'),birchScar=new T.Color('#79776a');
 const leafPalette=[['#647d4e','#708b51','#809457','#546e4a'],['#7d8654','#8d955b','#919956','#6a7c51']].map(row=>row.map(c=>new T.Color(c)));
 const va=(p:T.Vector3,n:T.Vector3,c:T.Color,l=1)=>{
  const i=positions.length/3;positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
  colours.push(c.r*l,c.g*l,c.b*l);panes.push(...pane);return i;
 };
 function branch(a:T.Vector3,b:T.Vector3,r1:number,r2:number,c:T.Color,steps=5){
  const axis=b.clone().sub(a).normalize(),u=V(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u);
  const first=positions.length/3;
  for(let i=0;i<steps;i++){
   const k=i*Math.PI*2/steps,n=u.clone().multiplyScalar(Math.cos(k)).addScaledVector(v,Math.sin(k));
   va(a.clone().addScaledVector(n,r1),n,c);va(b.clone().addScaledVector(n,r2),n,c);
  }
  for(let i=0;i<steps;i++){const j=first+i*2,k=first+(i+1)%steps*2;indices.push(j,k,k+1,j,k+1,j+1)}
 }
 // Asymmetric, tapered sprays. Each whorl has actual front, back and sides;
 // separately tilted, pointed leaf pairs break up the outer contour.
 function spray(at:T.Vector3,size:number,wide:number,clr:T.Color,shade:number){
  const first=positions.length/3,n=low?5:7,rot=r()*Math.PI,rx=size*wide,ry=size*(.55+r()*.33),rz=size*(.69+r()*.32);
  const tilt=(r()-.5)*.8,lean=(r()-.5)*.62;
  const top=va(at.clone().add(V(rx*lean,ry*.87,rz*.08)),yaxis,clr,shade*1.12);
  for(let j=0;j<n;j++){
   const a=rot+j*2*Math.PI/n,t=.72+r()*.34,dx=Math.cos(a),dz=Math.sin(a);
   // Stagger the two belts and vary their height and girth. Two pointed
   // caps alone give every tuft a conspicuous diamond-shaped silhouette.
   va(at.clone().add(V(dx*rx*t,(.12+r()*.40+tilt*dx)*ry,dz*rz*t)),
      V(dx,.56,dz).normalize(),clr,shade*(.91+r()*.18));
   const b=a+.49,xb=Math.cos(b),zb=Math.sin(b),v=t*(.70+r()*.42);
   va(at.clone().add(V(xb*rx*v,(-.29-r()*.27+tilt*xb)*ry,zb*rz*v)),
      V(xb,-.39,zb).normalize(),clr,shade*(.81+r()*.14));
  }
  const bottom=va(at.clone().add(V(-rx*.12,-ry,rz*.11)),V(0,-1,0),clr,shade*.80);
  for(let j=0;j<n;j++){
   const i=first+1+2*j,k=first+1+2*((j+1)%n);indices.push(top,k,i,i,k,k+1,i,k+1,i+1,i+1,k+1,bottom);
  }
 }
 const anchors:number[][]=[];
 function tree(x:number,z:number,h:number,birch:boolean){
  const root=V(x,-.66,z),leaf=leafPalette[Number(birch)];
  anchors.push([x,z,h]);
  const trunk=birch?barkBirch:barkOak; // Both leaders originate at the trunk base.
  const leaders=birch?2:1;
  for(let s=0;s<leaders;s++){
   const tilt=r()*6.28,spread=(s? .18:.08)*h;
   const node=(t:number)=>root.clone().add(V(Math.sin(tilt)*spread*t*t+.06*Math.sin(5*t),h*t*(s?.85:1),Math.cos(tilt)*spread*t*t));
   const cuts=[0,.24,.46,.66,.83,.97],rad=(t:number)=>h*(s?.012:.018)*(1-t*.95);
   for(let j=1;j<cuts.length;j++){
    const t0=cuts[j-1],t1=cuts[j];branch(node(t0),node(t1),rad(t0),rad(t1),trunk,7);
    if(birch)for(let k=0;k<2;k++){
     const t=t0+(t1-t0)*(.20+.55*r()),p=node(t),a=r()*6.28,n=V(Math.cos(a),0,Math.sin(a)),across=V(-n.z,0,n.x);
     // A short dark scar on one side of the silver bark, no striped cylinders.
     const c=p.addScaledVector(n,rad(t)*1.01),hw=rad(t)*(.38+.27*r());
     const i=va(c.clone().addScaledVector(across,-hw),n,birchScar),k1=va(c.clone().addScaledVector(across,hw),n,birchScar),k2=va(c.clone().add(V(0,hw*.47,0)),n,birchScar);indices.push(i,k1,k2);
    }
   }
   const limbs=(low?9:13)-(s?3:0);
   for(let j=0;j<limbs;j++){
    const u=j/(limbs-1),t=.27+.65*u,limb=node(t),a=2.40*j+tilt+(r()-.5)*.51;
    const reach=h*(birch?.205:.235)*(1-.59*u)*(.81+.35*r());
    const F=V(Math.cos(a),0,Math.sin(a)),S=V(-F.z,0,F.x),elbow=limb.clone().addScaledVector(F,reach*.52).addScaledVector(yaxis,h*.094);
    branch(limb,elbow,rad(t)*.55,rad(t)*.29,trunk);
    const shoots=low?3:4;
    for(let k=0;k<shoots;k++){
     const offset=(k/(shoots-1)-.5)*1.32+(r()-.5)*.16;
     const tip=elbow.clone().addScaledVector(F,reach*(.32+.46*r())).addScaledVector(S,reach*offset).addScaledVector(yaxis,h*(.05+r()*.11));
     branch(elbow,tip,rad(t)*.25,.006,trunk,4);
     for(let q=0;q<(low?4:7);q++){
      const c=leaf[Math.floor(r()*leaf.length)],angle=6.28*r(),v=Math.sqrt(r()),radius=h*(birch?.105:.12);
      const at=tip.clone().add(V(Math.cos(angle)*radius*v,(r()-.45)*radius*1.28,Math.sin(angle)*radius*v));
      if(q>0&&(q%2)===1)branch(tip,at,.007,.0025,barkOak,3);
      spray(at,h*(birch?.040:.053)*(.62+.54*r()),.94+r()*.35,c,.82+.18*u+.12*r());
     }
    }
   }
  }
 }
 for(const o of windows){
  pane=[o.center-o.width/2+.009,o.sill+.009,o.center+o.width/2-.009,o.sill+o.height-.009];
  // Stable planting grid: moving/widening a window reveals the same garden,
  // and two windows looking at one tree show the same trunk at the same place.
  for(const [row,gap,phase,z,h] of [[0,7.9,.9,-4.7,4.2],[1,6.8,4.9,-9.6,4.75]]){
   const radius=o.width/2+(row?8.2:5.2);
   for(let i=Math.ceil((o.center-radius-phase)/gap);i<=Math.floor((o.center+radius-phase)/gap);i++){
    seed=((i+137)*71237+(sideIndex+8)*2917+row*971)>>>0;
    tree(i*gap+phase,z-.40-.39*Math.sin(i*1.73+phase),h*(.91+.20*r()),(i+row+sideIndex)%2===0);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,arr,n] of [['position',positions,3],['normal',normals,3],['color',colours,3],['pane',panes,4]] as const)g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
 g.setIndex(indices);g.computeBoundingSphere();
 const mesh=new T.Mesh(g,treeMaterial(sky));mesh.name='Деревья двора';mesh.userData.treeCount=anchors.length;mesh.userData.trees=anchors;mesh.userData.mobileLod=low;
 mesh.raycast=()=>{};wall.add(mesh);
}
