import sys;sys.argv=['x','patient'];from sdf import *;from body import *
import numpy as np
from PIL import Image
c=build('patient',.006)
for y in(1.50,1.44,1.38,1.30,1.0,.7):
    j=int((y-c.lo[1])/c.h);d=c.d[:,j,:];print(y,(d<0).sum(),''.join('#' if v else '.' for v in (d<0)[:,int((0-c.lo[2])/c.h)][::2]))
j=int((1.44-c.lo[1])/c.h);d=c.d[:,j,:].T;im=np.zeros(d.shape+(3,),np.uint8);im[...,0]=(d<0)*255;im[...,1]=(c.m[:,j,:].T*12);im[...,2]=np.clip(d*2000,0,255);Image.fromarray(im[::-1]).resize((im.shape[1]*5,im.shape[0]*5),0).save('out/slice.png')
