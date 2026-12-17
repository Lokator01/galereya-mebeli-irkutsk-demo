"""Noise reduction + web/mobile derivatives; run after render-gallery.py in the project root."""
from PIL import Image,ImageFilter
from pathlib import Path
import numpy as np
import sys
def optimize(p):
 im=Image.open(p).convert('RGB'); a=np.asarray(im,dtype='float32')
 med=np.asarray(im.filter(ImageFilter.MedianFilter(3)),dtype='float32')
 anchor=a*.25+med*.75
 t=np.zeros_like(a);weights=np.zeros_like(a[:,:,:1])
 padded=np.pad(a,((3,3),(3,3),(0,0)),mode='edge');h,w=a.shape[:2]
 for y in range(-3,4):
  for x in range(-3,4):
   src=padded[y+3:y+3+h,x+3:x+3+w];delta=src-anchor;pw=np.exp(-np.mean(delta**2,axis=2,keepdims=True)/(2*16**2)-(x*x+y*y)/(2*1.65**2));t+=src*pw;weights+=pw
 clean=Image.fromarray(np.uint8(np.clip(t/weights,0,255)));clean.save(p,quality=88,method=6)
 clean.thumbnail((760,600),Image.Resampling.LANCZOS);clean.save(p.with_name(p.stem+'-small.webp'),quality=85,method=6)
folder=Path(__file__).resolve().parents[2]/'public'/'art'
for tone in sys.argv[1:] or ['graphite','linen','olive']:optimize(folder/('atelier-'+tone+'.webp'))
