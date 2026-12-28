# the G-class: its windows were photographed with a white sky behind them; they become tinted glass
import numpy as np,os
from scipy import ndimage as ndi
from PIL import Image
D='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
im=Image.open('/tmp/claude-0/sportcars.orig.jpg');q=im.quantization;a=np.asarray(im.convert('RGB')).astype(float)
for x0,x1,y0,y1 in((1376,1545,48,166),(1566,1735,48,166),(1748,1945,48,166),(1150,1297,642,778),(1297,1512,622,752)):
    r=a[y0:y1,x0:x1];l=r.max(2);big=ndi.binary_opening(l>112,iterations=3);lab,n=ndi.label(big);sz=ndi.sum(big,lab,range(1,n+1));big=np.isin(lab,[i+1 for i,q9 in enumerate(sz) if q9>120]);k=ndi.gaussian_filter(ndi.binary_dilation(big,iterations=5).astype(float),.8);k=np.where(l>52,k,k*np.clip((l-30)/22,0,1))
    t=np.linspace(0,1,y1-y0)[:,None];g=np.stack([58-34*t,68-39*t,74-41*t],2)*np.ones((1,x1-x0,1));g+=((np.arange(x1-x0)[None,:]+np.arange(y1-y0)[:,None]*1.4)%90<20)[...,None]*3
    a[y0:y1,x0:x1]=r*(1-k[...,None])+g*k[...,None]
o=Image.fromarray(np.clip(a,0,255).astype('u1'));o.save(D+'x.jpg',qtables=q,subsampling=2,optimize=True);os.replace(D+'x.jpg',D+'sportcars.jpg');o.crop((1072,31,2000,790)).save('/tmp/claude-0/gwin2.png')
