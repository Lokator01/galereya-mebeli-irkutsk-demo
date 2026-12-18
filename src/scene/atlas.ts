import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// One furniture draw per finish, even for the closed cabinet fronts. Interactive
// parts keep their real pivots; only their own spans are rewritten when moving.
type Span={mesh:T.Mesh,owner:string,joint:string,action:string,start:number,count:number,geo?:T.BufferGeometry};
export function atlas(parent:T.Object3D,nodes:Map<string,T.Group>,surfaces?:{top:T.Material,front:T.Material}){
 const root=new T.Group();parent.add(root);
 const materials=new Map<T.Material,Span[]>(),owners=new Map<string,Span[]>(),joints=new Map<string,Span[]>();
 const append=(m:Map<string,Span[]>,k:string,s:Span)=>{const a=m.get(k);if(a)a.push(s);else m.set(k,[s])};
 for(const [id,n] of nodes){n.updateWorldMatrix(true,true);
  n.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
   let j='',a='',ptr:T.Object3D|null=o;
   while(ptr&&ptr!==n){if(ptr.userData.jointId)j=ptr.userData.jointId;if(ptr.userData.actionId)a=ptr.userData.actionId;ptr=ptr.parent}
   const span:Span={mesh:o,owner:id,joint:j,action:a,start:0,count:0};
   const bucket=materials.get(o.material);if(bucket)bucket.push(span);else materials.set(o.material,[span]);
   append(owners,id,span);if(j)append(joints,j,span);
   // Original geometry is kept solely for sweep bounds and precise live updates.
   o.visible=false;o.raycast=()=>{};
  })
 }
 for(const [m,spans] of materials){let offset=0;
  const pieces=spans.map(s=>{const source=s.mesh.geometry,geo=source.index?source.toNonIndexed():source.clone();geo.applyMatrix4(s.mesh.matrixWorld);geo.clearGroups();
   // A worktop is cut from a slab, not a row of independently stretched
   // square photos. Sample one metre-scaled surface across adjacent parts.
   // UVs remain bound to each piece afterwards (moving doors don't swim).
   if(surfaces&&(m===surfaces.top||m===surfaces.front)){
    const pos=geo.getAttribute('position'),normal=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
    const stone=m===surfaces.top;
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
     if(Math.abs(ny)>.66)uv.setXY(i,x*.75,z*.75);
     else {const horizontal=Math.abs(nx)>Math.abs(nz)?z:x;
      uv.setXY(i,stone?(x+z)*.74:horizontal*1.25,stone?y*.74:y*.78)}
    }
   }
   s.start=offset;s.count=geo.getAttribute('position').count;offset+=s.count;return geo});
  const geo=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());if(!geo)continue;
  for(const name of ['position','normal']) (geo.getAttribute(name) as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
  // Conservative fixed bounds permit moving to any corner of a 30 m editable room.
  geo.boundingSphere=new T.Sphere(new T.Vector3(15,2,15),30);
  const draw=new T.Mesh(geo,m);draw.castShadow=draw.receiveShadow=true;draw.userData.hitSpans=spans;root.add(draw);
  spans.forEach(s=>s.geo=geo)
 }
 const normal=new T.Matrix3();
 function sync(list:Span[]|undefined){if(!list)return;
  for(const s of list){const g=s.geo;if(!g||!s.count)continue;
   const source=s.mesh.geometry;s.mesh.updateWorldMatrix(true,false);const e=s.mesh.matrixWorld.elements,ne=normal.getNormalMatrix(s.mesh.matrixWorld).elements;
   const dst=g.getAttribute('position') as T.BufferAttribute,dn=g.getAttribute('normal') as T.BufferAttribute;
   const ps=source.getAttribute('position'),ns=source.getAttribute('normal');
   // compact() converts source meshes to non-indexed triangles before this step.
   for(let j=0,k=s.start;j<s.count;j++,k++){
    const idx=source.index?source.index.getX(j):j,x=ps.getX(idx),y=ps.getY(idx),z=ps.getZ(idx);
    dst.setXYZ(k,e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);
    const nx=ns.getX(idx),ny=ns.getY(idx),nz=ns.getZ(idx);
    dn.setXYZ(k,ne[0]*nx+ne[3]*ny+ne[6]*nz,ne[1]*nx+ne[4]*ny+ne[7]*nz,ne[2]*nx+ne[5]*ny+ne[8]*nz)
   }
   for(const at of [dst,dn]){at.addUpdateRange(s.start*3,s.count*3);at.needsUpdate=true}
  }
 }
 return{root,owner:(id:string)=>sync(owners.get(id)),joint:(id:string)=>sync(joints.get(id)),dispose(){parent.remove(root);for(const mesh of root.children)(mesh as T.Mesh).geometry.dispose()}}
}
export function identify(hit:T.Intersection){
 const parts=hit.object.userData.hitSpans as Span[]|undefined;if(!parts||hit.faceIndex==null)return;
 const v=hit.faceIndex*3;let lo=0,hi=parts.length-1;
 while(lo<=hi){const mid=(lo+hi)>>1,s=parts[mid];if(v<s.start)hi=mid-1;else if(v>=s.start+s.count)lo=mid+1;else return s}
}
