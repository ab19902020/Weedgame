import json,math,numpy as np
D={'reading':('rdg',(-7571.9,-2305.4)),'manchester':('man',(-1680,-15775)),'liverpool':('liv',(-12165.3,-10613.8)),'london':('lon',(-4475,-8652)),'bristol':('bri',(-11950,-5825))}
for city,(n,want) in D.items():
    m=json.loads(open(f'bus/map/{n}.json',errors='replace').read());R,S,X,Z=m['R'],m['S'],m['X'],m['Z'];W=int(round(math.sqrt(len(np.fromfile(f'bus/map/{n}.k',np.uint8)))));K=np.fromfile(f'bus/map/{n}.k',np.uint8).reshape(W,W);H=np.fromfile(f'bus/map/{n}.h',np.float32).reshape(W,W)
    p=json.load(open(f'bus/map/{n}_loop.json'));N=len(p);tr=m.get('trees') or []
    T=np.zeros((0,2))
    out=[];s=0
    gx,gz=np.meshgrid(np.arange(-12.5,12.6,1),np.arange(-7.5,12.3,1))
    for i in range(N):
        a,b=p[(i-6)%N],p[(i+6)%N];q=p[i];h=math.atan2(b[2]-a[2],b[0]-a[0]);h1=math.atan2(q[2]-a[2],q[0]-a[0]);h2=math.atan2(b[2]-q[2],b[0]-q[0]);bend=abs((h2-h1+math.pi)%(2*math.pi)-math.pi)
        if bend>.10:continue
        for sd in(1,-1):
            for off in(14.6,16.5,19,22):
                nx,nz=-math.sin(h)*sd,math.cos(h)*sd;cx,cz=q[0]+nx*off,q[2]+nz*off;yaw=math.atan2(-nx,-nz);c,s_=math.cos(yaw),math.sin(yaw)
                x=cx+gx*c+gz*s_;z=cz-gx*s_+gz*c;ix=np.rint(x-(X-W/2)).astype(int);iz=np.rint(z-(Z-W/2)).astype(int)
                if ix.min()<0 or iz.min()<0 or ix.max()>=W or iz.max()>=W:continue
                k=K[iz,ix];hh=H[iz,ix];bad=np.isin(k,(4,5)).sum();see=(k==6).sum()
                if bad or see>6:continue
                dy=hh.max()-hh.min();nt=0
                if len(T):
                    u,v=T[:,0]-cx,T[:,1]-cz;lx=u*c-v*s_;lz=u*s_+v*c;nt=int(((abs(lx)<12.6)&(lz>-7.4)&(lz<12.2)).sum())
                out.append((dy*2+see*.3+nt*.35+(off-14.6)*.12+math.dist((cx,cz),want)*.03+(k==2).mean()*.6,i*2,sd,off,round(cx,1),round(cz,1),round(yaw,3),round(dy,2),nt,round(float(hh.max()),2),round(q[1],2)))
    out.sort();print(city,'raster',W,'S',S,'trees',len(T));last=[]
    for o in out:
        if all(math.dist(o[4:6],l)>16 for l in last):
            last.append(o[4:6]);print('   %.2f s%d side %d off %.1f centre %s,%s yaw %s dy %s trees %d h %s road %s'%o)
        if len(last)>4:break
