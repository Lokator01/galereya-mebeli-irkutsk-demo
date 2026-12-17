"""Generate original furniture concept plates. No external photographs or geometry."""
import math,random,os
from pathlib import Path
folder=Path(__file__).resolve().parents[2]/'public'/'art'
def sheet(k):
 global paths;paths=[]
 dx,dy,dz=.84,.58,.34
 def proj(x,y,z):
  return (280+dx*x-dy*y,245+.24*x+dz*y-z)
 def pts(values): return ' '.join('%.2f,%.2f'%proj(*v) for v in values)
 def poly(ps,c,stroke='none',sw=1):
  paths.append('<polygon points="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>'%(pts(ps),c,stroke,sw))
 def line(a,e,c,w=1):
  paths.append('<polyline points="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round"/>'%(pts([a,e]),c,w))
 def box(x,y,z,w,d,h,colors=('url(#oak)','#7e5d44','#bd9d79'),grain=False):
  # camera sees y+d, x+w, top.
  poly([(x,y+d,z),(x+w,y+d,z),(x+w,y+d,z+h),(x,y+d,z+h)],colors[0],colors[1],.6)
  poly([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],colors[1],colors[1],.6)
  poly([(x,y,z+h),(x+w,y,z+h),(x+w,y+d,z+h),(x,y+d,z+h)],colors[2],colors[1],.6)
  if grain:
   for j in range(1,int(w/6)):
    a=x+j*6;line((a,y+d+.1,z+2),(a+.9,y+d+.1,z+h-2),'#674c37',.34)
 cream=('#d8cbb5','#afa18c','#eee3cd');grn=('#657365','#44574d','#8b9986');dark=('#424641','#2e3531','#56594e');wood=('url(#oak)','#856447','#c4a47f')
 if k in ['straight','corner']:
  box(-177,2,4,347,49,6,dark)
  for i in range(5):
   x=-174+i*68
   box(x,0,10,66,55,67,wood,True)
   line((x+4,55,55),(x+62,55,55),'#77654f',1)
  box(-178,-1,76,347,59,5,cream)
  for i in range(4):box(-176+i*70,-2,118,68,29,53,grn if k=='corner' else cream)
  box(-60,10,82,45,31,1,dark);box(36,8,82,50,31,1,dark);box(-39,9,83,2,2,13,dark);box(-39,9,95,2,11,2,dark)
  if k=='straight':
   box(168,0,4,48,57,169,wood,True);box(168,57,76,48,3,44,dark);box(171,61,108,42,1,2,cream)
  else:
   for j in range(3):box(100,58+j*39,8,68,38,69,wood)
   box(98,57,76,73,118,5,cream)
   for i in range(4):line((104,60+i*30,40),(167,60+i*30,40),'#77654f',1)
 elif k=='storage':
  box(-174,0,1,349,69,8,dark)
  for i in range(4):
   x=-174+i*87;box(x,0,8,86,67,182,wood,True)
   if i in (0,1,3):box(x+(.91 if i%2==0 else .09)*84,67,58,2,2,51,dark)
  box(87,0,8,88,68,181,dark);box(89,0,8,3,68,181,wood)
  for z in [12,64,123,185]:box(90,0,z,84,66,2,wood)
  for i in range(5):box(99+i*6,32,67,5,26,38-i*2,(cream,grn,wood)[i%3])
  box(100,31,16,50,26,23,cream)
 elif k=='living':
  for i in range(4):box(-170+i*90,0,13,89,50,51,(wood,cream,wood,wood)[i],True)
  box(-167,0,5,349,42,8,dark);box(-172,-2,64,362,54,4,cream)
  box(-108,-5,70,169,4,87,dark);box(-104,.2,74,161,1,78,('#385049','#35443d','#526a58'))
  for i in range(3):box(95+i*2,15+i*2,68+i*4,51,29,4,(cream,grn,wood)[i])
  box(-175,0,150,60,30,3,wood);box(-163,2,153,13,16,23,cream)
 elif k=='bed':
  box(-165,-29,12,308,18,91,wood,True);box(-145,-12,13,267,122,28,wood);box(-144,-11,39,267,119,19,cream)
  box(-146,26,55,270,82,6,grn);box(-137,-2,56,95,34,11,cream);box(-33,-2,56,95,34,11,cream)
  box(152,-24,8,57,51,41,wood,True);box(150,-25,49,60,53,3,cream)
  box(171,-4,52,15,12,9,dark);box(177,0,60,2,2,24,dark);box(166,-7,84,25,18,13,cream)
 elif k=='kids':
  box(-170,0,8,83,60,180,grn);box(-169,61,11,38,2,173,grn);box(-127,61,11,37,2,173,grn)
  box(-86,0,90,201,60,4,wood);box(108,1,10,7,59,80,wood);box(37,3,61,73,53,23,cream)
  for z in (125,159):box(-85,0,z,155,26,3,wood)
  for i in range(6):box(-65+i*8,6,128,6,19,21+i%3*3,(cream,grn,wood)[i%3])
  box(-46,74,42,57,38,5,wood);box(-47,105,47,59,5,27,grn)
  for x in (-43,5):
   for y in (76,105):box(x,y,0,4,4,43,wood)
 # subtle grounding shadow, all UI copy stays in HTML
 forme=''.join(paths)
 return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 355"><defs><linearGradient id="oak" x2="1" y2="0"><stop stop-color="#b79670"/><stop offset="1" stop-color="#a8835d"/></linearGradient><filter id="soft" x="-35%" y="-90%" width="170%" height="300%"><feGaussianBlur stdDeviation="9"/></filter><pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#c3b9a7" stroke-width=".5" opacity=".23"/></pattern></defs><rect width="600" height="355" fill="#eae4d7"/><rect width="600" height="355" fill="url(#grid)"/><ellipse cx="288" cy="254" rx="162" ry="22" transform="rotate(11 288 254)" fill="#655c4d" opacity=".24" filter="url(#soft)"/>{forme}</svg>'''
for k in ('storage','living','bed','kids','straight','corner'):(folder/(k+'.svg')).write_text(sheet(k))
