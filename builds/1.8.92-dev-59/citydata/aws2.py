# ground heights: AWS open terrain tiles zoom 15 (UK LIDAR DTM), decoded to a 4 m grid in British grid metres per city
import math,os,subprocess,sys,io,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from pyproj import Transformer
T=Transformer.from_crs(27700,4326,always_xy=True)
BOX={'lon':(524800,176000,541000,184600),'bri':(354400,169800,361900,176200)}
Z=15
def tf(lon,lat):
    n=2**Z;return (lon+180)/360*n,(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n
def get(xy):
    x,y=xy;f=f'aws/{x}_{y}.png'
    if not os.path.exists(f):
        subprocess.run(['curl','-s','-f','--retry','3','--max-time','40','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'])
    a=np.array(Image.open(f).convert('RGB'),np.float64);return xy,a[...,0]*256+a[...,1]+a[...,2]/256-32768
for c,(e0,n0,e1,n1) in BOX.items():
    cs=[tf(*T.transform(e,n)) for e in(e0,e1) for n in(n0,n1)]
    x0,x1=int(min(c[0] for c in cs)),int(max(c[0] for c in cs));y0,y1=int(min(c[1] for c in cs)),int(max(c[1] for c in cs))
    L=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    with ThreadPoolExecutor(6) as ex: D=dict(ex.map(get,L))
    M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
    for (x,y),a in D.items(): M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
    E,N=np.meshgrid(np.arange(e0+2,e1,4.),np.arange(n1-2,n0,-4.));lon,lat=T.transform(E,N)
    n=2**Z;px=((lon+180)/360*n-x0)*256-.5;la=np.radians(lat);py=((1-np.log(np.tan(la)+1/np.cos(la))/np.pi)/2*n-y0)*256-.5
    from scipy import ndimage
    G=ndimage.map_coordinates(M,[py,px],order=1).astype(np.float32);np.save(f'{c}_dtm4.npy',G);print(c,len(L),G.shape,np.percentile(G,[0,1,25,50,75,99,100]).round(1))
    v=np.clip((G-G.min())/(np.percentile(G,99)-G.min()),0,1);gy,gx=np.gradient(G);h=np.clip(.6+gx*.5-gy*.5,0,1);Image.fromarray((np.clip(v*.5+h*.5,0,1)*255).astype(np.uint8)).save(f'{c}_dtm.png')
