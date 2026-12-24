import numpy as np
from PIL import Image,ImageDraw
d=np.load('hands1.npz');I=Image.new('RGB',(900,900),'white');D=ImageDraw.Draw(I);rng=np.random.default_rng(3);c={f:tuple(int(x) for x in rng.integers(60,240,3)) for f in np.unique(d['bF'])}
for q,f in zip(d['l1U'],d['l1F']):D.polygon([(p[0]*900,900-p[1]*900) for p in q],outline='black',fill=c[f])
I.save('uv.png')
