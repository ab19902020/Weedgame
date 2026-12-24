# cams.py london|bristol|... "NAME|street regex|E,N[,height[,back 0/1[,fov]]]" : camera lines standing in the named street nearest a map point, looking along it
import sys,re,math,os,numpy as np
sys.path.insert(0,'../city');os.chdir('../city');from netq import load
C={'london':(534594,170975,0,0),'bristol':(371000,167720,0,0)}[sys.argv[1]];h,a=load(f'out/{sys.argv[1][:3]}/network.bin');P=a['pts'].reshape(-1,3);S=a['pstart'];K=a['pcount'];nm=h['names'];cl=h['classes']
for q in sys.argv[2:]:
    n,st,v=q.split('|');v=[float(t) for t in v.split(',')];x=(v[0]-C[0])/.999677;z=-(v[1]-C[1])/.999677;H=v[2] if len(v)>2 else 2;bk=len(v)>3 and v[3];f=v[4] if len(v)>4 else 62;rx=re.compile(st,re.I);b=(1e9,)
    for e in range(len(S)):
        if not rx.search(nm[a['name'][e]] or '') or cl[a['cls'][e]] in('footway','steps','path','corridor'): continue
        p=P[S[e]:S[e]+K[e]];d=np.hypot(p[:,0]-x,p[:,2]-z);i=int(d.argmin())
        if d[i]<b[0]: b=(d[i],e,i)
    if len(b)<2: print('none',n,file=sys.stderr);continue
    p=P[S[b[1]]:S[b[1]]+K[b[1]]];i=b[2];j=min(i+1,len(p)-1);i=j-1;d=p[j]-p[i];l=math.hypot(d[0],d[2]) or 1;s=-1 if bk else 1;dx,dz=s*d[0]/l,s*d[2]/l;o=1.5
    X,Z=p[i][0]-dz*o,p[i][2]+dx*o;print(f"{n}|{X:.1f}|{H}|{Z:.1f}|{X+dx*70:.1f}|{H+4 if H<8 else 2}|{Z+dz*70:.1f}|{f:.0f}")
