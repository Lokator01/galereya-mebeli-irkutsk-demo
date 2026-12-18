import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const group=(parent:T.Object3D,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a;};
function mesh(parent:T.Object3D,geom:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
 const obj=new T.Mesh(geom,material);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj;
}
export function box(parent:T.Object3D,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){
 return mesh(parent,new T.BoxGeometry(Math.max(.001,w),Math.max(.001,h),Math.max(.001,d)),m,x,y,z)
}
export function cyl(parent:T.Object3D,m:T.Material,rt:number,rb:number,h:number,x:number,y:number,z:number,n=20){
 return mesh(parent,new T.CylinderGeometry(rt,rb,h,n),m,x,y,z);
}
export function tor(parent:T.Object3D,m:T.Material,r:number,th:number,x:number,y:number,z:number){
 return mesh(parent,new T.TorusGeometry(r,th,6,30),m,x,y,z)
}
export function tube(parent:T.Object3D,m:T.Material,points:number[][],r:number){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));return mesh(parent,new T.TubeGeometry(path,24,r,8,false),m,0,0,0);
}
export function turned(parent:T.Object3D,m:T.Material,points:number[][],x:number,y:number,z:number){
 return mesh(parent,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),28),m,x,y,z);
}
export function rounded(parent:T.Object3D,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number,r=.014) {
 r=Math.min(w/8,h/8,r);
 const s=new T.Shape();const l=-w/2,t=-h/2;
 s.moveTo(l+r,t);s.lineTo(l+w-r,t);s.quadraticCurveTo(l+w,t,l+w,t+r);s.lineTo(l+w,t+h-r);s.quadraticCurveTo(l+w,t+h,l+w-r,t+h);s.lineTo(l+r,t+h);s.quadraticCurveTo(l,t+h,l,t+h-r);s.lineTo(l,t+r);s.quadraticCurveTo(l,t,l+r,t);
 const bevel=Math.min(.00135,d*.08,r*.21);
 const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:2});geo.translate(0,0,-d/2);
 // Default extrude UVs are in meters, keep visible grain rather than clamped side material.
 return mesh(parent,geo,m,x,y,z)
}
export function splash(parent:T.Object3D,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number){
 const o=rounded(parent,m,w,d,h,x,y,z,.024);o.rotation.x=-Math.PI/2;return o;
}
/* Merge stationary pieces by material within a pivot, retaining separately movable nodes.
 * Every unmerged geometry is an original local primitive and can be released at once. */
export function compact(node:T.Object3D) {
 const groups=new Map<T.Material,T.BufferGeometry[]>();
 for(const o of [...node.children]){
  if(!(o instanceof T.Mesh)||Array.isArray(o.material)){compact(o);continue;}
  o.updateMatrix();
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);g.clearGroups();
  // All primitives carry position, normal, UV. Keep UV for maps.
  let parts=groups.get(o.material);if(!parts){parts=[];groups.set(o.material,parts)}parts.push(g);node.remove(o);o.geometry.dispose();
 }
 for(const [m,gs] of groups){const g=mergeGeometries(gs,false);if(g){const merged=new T.Mesh(g,m);merged.castShadow=merged.receiveShadow=true;node.add(merged);}gs.forEach(k=>k.dispose())}
}
export function freeGeometry(root:T.Object3D){root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})}
