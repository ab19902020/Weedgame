# roadfl.py A.jpg [B.jpg…] : flicker of the ground only (below the skyline, without the walking figure), from the heat half of a flick picture
import sys
from PIL import Image
import numpy as np
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)[432:];r=a[...,0]/6
    m=np.ones(r.shape,bool);m[:195]=False;m[:,415:550]=False
    far=m.copy();far[260:]=False;near=m.copy();near[:260]=False
    print(f.split('/')[-1],'far mean %.2f hot %.2f%%'%(r[far].mean(),(r[far]>14).mean()*100),' near mean %.2f hot %.2f%%'%(r[near].mean(),(r[near]>14).mean()*100))
