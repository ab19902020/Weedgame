import json
from PIL import Image,ImageDraw
D='/tmp/claude-0/';o=Image.new('RGB',(1800,1240),'white');d=ImageDraw.Draw(o);S=850
B=dict(cbr600=[.310,.807,.352],superbike=[.321,.860,.340],police_bike=[.193,1.073,.375])
for n,k in enumerate(B):
    try:P=json.load(open(D+f'pts_{k}.json'));P=json.loads(P) if isinstance(P,str) else P
    except Exception as e:print(k,e);continue
    b=B[k]
    for r,(iy) in enumerate((0,1)):
        ox=n*600;oy=r*620
        lo,hi=b[1]-.09,b[1]+.07
        for x,y,z in P:
            u=ox+(z-.1)*S*1.6
            w=oy+600-((x+.05)*S if r==0 else (y-.6)*S)
            if r==0 and not(lo<y<hi):continue
            if r==1 and not(b[0]-.12<x<b[0]+.12):continue
            t=(y-lo)/(hi-lo) if r==0 else (x-b[0]+.12)/.24
            c=(int(255*t),40,int(255*(1-t)));d.ellipse((u-2,w-2,u+2,w+2),fill=c)
        for g in range(1,5):
            d.line((ox+g*.1*S*1.6-0,oy,ox+g*.1*S*1.6,oy+600),fill=(210,210,210));d.text((ox+g*.1*S*1.6,oy+2),f'z{.1+g*.1:.1f}',fill='black')
        for g in range(0,7):
            q=oy+600-(g*.1+(.05 if r==0 else 0))*S
            if q>oy:d.line((ox,q,ox+590,q),fill=(210,210,210));d.text((ox+2,q),f'{"x" if r==0 else "y"}{(g*.1 if r==0 else .6+g*.1):.1f}',fill='black')
        u=ox+(b[2]-.1)*S*1.6;w=oy+600-((b[0]+.05)*S if r==0 else (b[1]-.6)*S);d.ellipse((u-8,w-8,u+8,w+8),outline=(0,160,0),width=3)
    d.text((ox+250,20),k,fill='black')
o.save('/tmp/claude-0/s/402911906921/scratchpad/shots/bars.png')
