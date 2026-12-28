import sys,time;from birds import *;from PIL import Image
def view(o,fly):
    # hides what the game hides: spread wings on the ground, folded wings in the air
    P=o['P'].copy();h=np.isin(o['part'],(7,8)) if not fly else o['part']==9;P[h]=P[~h].mean(0);P[(o['part']==11)&(not fly),0]*=.5;q=dict(o);q['P']=P;return q
for nm in sys.argv[1:]:
    t=time.time();m=make_bird(nm);L=build(m);print(nm,[(len(o['P']),len(o['F'])) for o in L],round(time.time()-t,1));pal=BPAL[nm];o,f=L;H=np.array(m.head[:3]);g=view(o,0);a=view(o,1);k=dict(W=430,H=330)
    R=[np.hstack([shot(g,pal,x,y,**k) for x,y in((math.pi/2,.05),(.65,.15),(0.,.05))]+[shot(g,pal,.8,.05,span=m.head[3]*3.2,mid=H,**k)]+[shot(a,pal,.5,.95,**k),shot(a,pal,.2,-.8,**k)])]
    Image.fromarray(np.vstack(R)).save(f'../shots/an_{nm}.jpg',quality=88)
