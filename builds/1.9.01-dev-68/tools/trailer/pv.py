# pv.py out.jpg names... : one row per shot
import sys,glob,os
from PIL import Image,ImageDraw
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../trailer/fr');out=sys.argv[1];W=int(os.environ.get('CW','400'));rows=[]
for n in sys.argv[2:]:
    f=sorted(glob.glob(f'{D}/{n}/*.jpg'));mx=int(os.environ.get('MX','5'))
    if len(f)>mx:f=[f[round(i*(len(f)-1)/(mx-1))] for i in range(mx)]
    if f:rows.append((n,[Image.open(x).convert('RGB') for x in f]))
H=max(int(W*r[1][0].height/r[1][0].width) for r in rows);C=max(len(r[1]) for r in rows);S=Image.new('RGB',(W*C,H*len(rows)));d=ImageDraw.Draw(S)
for y,(n,l) in enumerate(rows):
    for x,i in enumerate(l):S.paste(i.resize((W,H),Image.LANCZOS),(x*W,y*H))
    d.rectangle([0,y*H,7*len(n)+4,y*H+12],fill=(0,0,0));d.text((2,y*H+1),n,fill=(255,255,255))
S.save(out,quality=88)
