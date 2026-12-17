"""Original editorial kitchen set. Blender 4.x: blender -b -t 4 -P src/site/render-gallery.py -- /path/to/public/art .
Procedural materials and geometry exclusively; final WebP images do not require Blender or WebGL."""
import bpy, math, sys, os, random
from mathutils import Vector
from math import pi, sin, cos
random.seed(72)
out=sys.argv[sys.argv.index('--')+1]
b=bpy
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene; sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.cycles.max_bounces=5
sc.render.resolution_x=1500;sc.render.resolution_y=905; sc.render.resolution_percentage=100
sc.world=b.data.worlds.new('Daylight');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.88,1,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.27
def rgb(x):
 x=x.lstrip('#');a=[int(x[i:i+2],16)/255 for i in [0,2,4]]
 return tuple(s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4 for s in a)+(1,)
def mat(name,c,r=.52,m=0):
 v=b.data.materials.new(name);v.use_nodes=True;p=v.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=rgb(c);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=m;return v
def textured(name,colors,scale,stretch,rough):
 v=mat(name,colors[0],rough);n=v.node_tree.nodes;L=v.node_tree.links; tex=n.new('ShaderNodeTexCoord');vec=n.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=stretch;L.new(tex.outputs['Object'],vec.inputs[0]);noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3.5;noise.inputs['Distortion'].default_value=.4;L.new(vec.outputs[0],noise.inputs[0]);ramp=n.new('ShaderNodeValToRGB');cr=ramp.color_ramp;cr.elements[0].color=rgb(colors[0]);cr.elements[0].position=.2;cr.elements[1].color=rgb(colors[-1]);cr.elements[1].position=.78
 for i,col in enumerate(colors[1:-1]): cr.elements.new(.38+i*.12).color=rgb(col)
 L.new(noise.outputs['Fac'],ramp.inputs[0]);L.new(ramp.outputs[0],n.get('Principled BSDF').inputs['Base Color']); bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.15;bump.inputs['Distance'].default_value=.0015;L.new(noise.outputs[0],bump.inputs['Height']);L.new(bump.outputs[0],n.get('Principled BSDF').inputs['Normal']);return v
stone=textured('Tumbled travertine',['a29178','d4c7b1','dfd4bd','c5b395'],2.3,(2,3,13),.44)
wood=textured('Smoked walnut',['48311f','715037','886647','a47d54'],3,(21,23,1.1),.43)
wall=textured('Limewash',['c1b2a1','d0c4b5','d7cdbf'],1.2,(1,1,1),.85)
oak=textured('Pale ash',['b0926c','c3a87e','cbb693','d3be9c'],3,(16,17,.6),.5)
floor=textured('Sandstone',['968977','b3a38b','bcae97'],1,(1.6,2.4,1),.72)
black=mat('Black reveals','292924'); metal=mat('Brushed bronze','9e815d',.29,.72)
plate=mat('Warm ceramic','ebe4d6',.4); clay=mat('Earthenware','725343',.52); olive=mat('Olive leaf','48503b',.65);steel=mat('Stainless steel','a7a5a0',.29,.85);glass=mat('Smoked glass','242726',.14,.42); shiny=mat('Black cooktop','262827',.16,.33)
front=mat('Satin matte fronts','353934',.43)
def box(name,xyz,size,material,bevel=.006):
 b.ops.mesh.primitive_cube_add(size=1,location=xyz);o=b.context.object;o.name=name;o.dimensions=size;b.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 if bevel:
  mod=o.modifiers.new('Softened edges','BEVEL');mod.width=bevel;mod.segments=2
  mod=o.modifiers.new('Clean planes','WEIGHTED_NORMAL')
 return o
def cyl(name,xyz,r,d,material,verts=48):
 b.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=xyz);o=b.context.object;o.name=name;o.data.materials.append(material);bev=o.modifiers.new('Rim','BEVEL');bev.width=min(r*.17,.01);bev.segments=2;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def rod(name,a,end,r,mt):
 a,end=Vector(a),Vector(end);obj=cyl(name,(a+end)*.5,r,(end-a).length,mt,12);obj.rotation_euler=(end-a).to_track_quat('Z','Y').to_euler()
def profile(name,x,y,z,coords,mt):
 vs=[];fs=[];N=56
 for h,r in coords:
  vs.extend([(x+r*cos(a*2*pi/N),y+r*sin(a*2*pi/N),z+h) for a in range(N)])
 for j in range(len(coords)-1):
  for i in range(N): m=j*N+i;k=j*N+(i+1)%N;fs.append((m,k,k+N,m+N))
 mesh=b.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update();o=b.data.objects.new(name,mesh);sc.collection.objects.link(o);o.data.materials.append(mt)
 for p in mesh.polygons:p.use_smooth=True
 return o
def light(name,xyz,energy,color,size,aim):
 l=b.data.lights.new(name,'AREA');l.energy=energy;l.color=color;l.shape='DISK';l.size=size;o=b.data.objects.new(name,l);sc.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
box('floor',(0,-.8,-.12),(18,16,.22),floor)
for x in range(-7,8): box('limestone grout',(x*1.12,-.9,-.009),(0.003,14,.002),black,0)
for y in range(-5,5):box('limestone grout',(0,y*1.14,-.009),(16,.003,.002),black,0)
box('plaster rear wall',(0,2.86,2.2),(15,.16,4.4),wall)
box('plaster ceiling',(0,-.8,4.40),(12,14,.12),wall)
# side-wall window opening with solid jambs
for center,size in [((-4.08,.1,.33),(.16,5.9,.66)),((-4.08,.1,3.8),(.16,5.9,.9)),((-4.08,2.41,2.01),(.16,1.35,2.7)),((-4.08,-2.62,2.01),(.16,.45,2.7))]:box('window reveal',center,size,wall)
for y in [-2.4,-1.05,.32,1.73]:box('oak mullion',(-4.09,y,2.0),(.13,.045,2.7),oak)
box('window sill',(-4,.0,.68),(.34,4.55,.09),stone)
box('distant daylight',(-7,-.6,2.6),(.2,8,7),mat('Sky','eeeeea'))
# full bank of kitchen cabinetry and stone niche
for i in range(7):
 x=-3.48+i*.69
 box('toe kick',(x,2.25,.07),(.68,.65,.14),black)
 box('cabinet carcass',(x,2.19,.52),(.688,.74,.77),wood)
 for z,h in [(0.34,.40),(.715,.32)]:box('flat drawer',(x,1.803,z),(.678,.042,h),wood)
box('counter slab',(-1.41,2.19,.916),(4.86,.86,.074),stone)
box('continuous backsplash',(-1.4,2.74,1.57),(4.89,.083,1.32),stone)
for i in range(7):
 x=-3.48+i*.69
 box('overhead cabinet',(x,2.48,2.69),(.682,.56,1.04),front)
box('niche shelf',(-1.4,2.64,1.89),(4.82,.26,.038),wood)
for i in range(4):
 x=1.38+i*.735
 box('tall unit',(x,2.22,1.62),(.732,.85,3.22),wood)
 for z,h in [(1.08,2.12),(2.70,1.03)]:box('tall front',(x,1.77,z),(.721,.052,h),wood)
 if i in (0,1):
  for z in [1.32]:
   box('built-in oven',(x,1.723,z),(.63,.057,.52),glass);box('window',(x,1.687,z-.02),(.54,.022,.28),shiny);box('oven rail',(x,1.65,z+.13),(.52,.035,.021),steel)
   for dx in [-.20,.2]:
    dial=cyl('selector',(x+dx,1.677,z+.201),.023,.022,black);dial.rotation_euler.x=pi/2
 else:box('edge pull',(x-.30,1.722,1.32),(.013,.029,.42),metal)
# ceramic & timber details
for i in range(6):cyl('handmade dish',(-2.87,2.57,1.93+i*.014),.125-(i%2)*.003,.016,plate)
for i in range(3):profile('stoneware cup',-2.36+i*.17,2.56,1.92,[(0,.045),(.10,.059),(.101,.052),(.02,.04)],clay)
for dx,h,m in [(0,.46,oak),(.18,.37,wood)]:
 o=box('cutting board',(-2.5+dx,2.66,1.0+h/2),(.27,.036,h),m,.03);o.rotation_euler.y=-.12+dx
box('induction',(-.4,2.12,.956),(.75,.49,.013),shiny)
for i in range(2):
 for j in range(2):
  b.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=6,location=(-.61+i*.38,2+j*.24,.965),major_radius=.087,minor_radius=.0017);b.context.object.data.materials.append(steel)
# island fascia stone ends, open shadow line and fluted walnut drawer bank
box('island plinth',(-.55,-.25,.088),(3.16,1.0,.165),black)
box('island body',(-.55,-.25,.52),(3.36,1.04,.84),front)
box('island waterfall left',(-2.28,-.25,.52),(.085,1.16,.97),stone)
box('island waterfall right',(1.18,-.25,.52),(.085,1.16,.97),stone)
for i in range(60):
 x=-2.20+i*.056
 box('fluted solid walnut',(x,-.80,.51),(.040,.075,.79),wood,.013)
box('island stone',(-.55,-.25,1.015),(3.56,1.24,.098),stone,.014)
# inset sink and carefully shaped bronze faucet
box('sink rim',(-.20,-.26,1.066),(.63,.42,.009),metal,.024)
box('sink inset',(-.20,-.26,1.072),(.581,.374,.010),black,.021)
path=[(-.20,.007,1.065),(-.20,.007,1.36)]
for i in range(13):
 t=i*pi/12;path.append((-.20,-.081+.088*cos(t),1.36+.088*sin(t)))
path.append((-.20,-.169,1.29))
for a,e in zip(path,path[1:]):
 if (Vector(a)-Vector(e)).length>.0001:rod('arc faucet',a,e,.015,metal)
# turned vase and airy olive stems
profile('clay amphora',-1.66,-.16,1.065,[(0,.086),(.035,.12),(.15,.16),(.27,.14),(.32,.08),(.40,.071),(.412,.08),(.415,.065),(.36,.06)],clay)
for k in range(9):
 start=Vector((-1.66,-.16,1.43));end=start+Vector((random.uniform(-.45,.4),random.uniform(-.19,.17),random.uniform(.32,.66)))
 rod('olive twig',start,end,.003,clay)
 for j in range(5):
  h=(j+1)/6;pos=start.lerp(end,h);sgn=(-1)**j;last=pos+Vector((sgn*.09,.016,.06));rod('olive stalk',pos,last,.002,clay)
  b.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1,location=last);o=b.context.object;o.scale=(.044,.011,.014);o.rotation_euler.y=sgn*.55;o.data.materials.append(olive)
profile('serving bowl',.54,-.27,1.065,[(0,.075),(.035,.11),(.092,.20),(.105,.205),(.11,.193),(.05,.12),(.024,0)],wood)
# two stools at right; legs splay
for sy in [-.66,.08]:
 sx=1.70
 cyl('round oak stool',(sx,sy,.68),.218,.066,oak)
 for i in range(3):
  a=i*2*pi/3+.33;rod('turned stool leg',(sx+.197*cos(a),sy+.197*sin(a),.015),(sx+.135*cos(a),sy+.135*sin(a),.665),.019,wood)
# pendants slim architectural linear bronze
for x in [-1.6,.65]:rod('pendant cord',(x,-.25,2.58),(x,-.25,4.8),.005,black)
rod('slim bronze pendant',(-1.94,-.25,2.57),(.98,-.25,2.57),.035,metal)
light('window',(-3.85,-1.0,2.1),500,(1,.91,.77),3.7,(0,1.9,1.5))
light('front softbox',(1,-4,4.4),320,(1,.9,.80),7,(0,1.3,1.4))
light('niche',(-1.6,2.16,2.16),16,(1,.75,.44),3,(-1.3,2.6,1.05))
sun=b.data.lights.new('afternoon sun','SUN');sun.energy=1.65;sun.angle=.025;sun.color=(1,.85,.66);s=b.data.objects.new('sun',sun);sc.collection.objects.link(s);s.rotation_euler=Vector((.85,1.16,-.66)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add();cam=b.context.object;sc.camera=cam
def camera(pos,target,lens):
 cam.location=pos;cam.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;cam.data.clip_end=100
camera((4.15,-7.2,2.48),(-.45,1.30,1.48),34)
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=87
for slug,col in [('atelier-graphite','2a3031'),('atelier-linen','ddd4ba'),('atelier-olive','6d7957')]:
 front.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb(col)
 sc.render.filepath=os.path.join(out,slug+'.webp');b.ops.render.render(write_still=True)
