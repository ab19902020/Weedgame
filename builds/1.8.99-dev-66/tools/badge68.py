#!/usr/bin/env python3
"""badge68.py VEHICLES_DIR [--write]: takes real makers' badges off the car models (house rule: parody names only, no real brands).
A badge is a small loose part near the middle of the nose or tail; the list below says which. 'drop' removes it, 'blank' paints it one plain colour. The file layout does not change."""
import sys,json,os,numpy as np
class Pack:
    def __init__(s,D,k):
        s.f=f'{D}/{k}';s.J=json.load(open(s.f+'.json'));s.B=bytearray(open(s.f+'.bin','rb').read());L=s.J['layout'];V=s.J['vertices'];n=s.J['indices']
        s.P=np.frombuffer(s.B,'<f4',V*3,L['position']['offset']).reshape(-1,3);s.U=np.frombuffer(s.B,'<u2',V*2,L['uv']['offset']).reshape(-1,2);s.I=np.frombuffer(s.B,'<u4' if L['index'].get('type')=='u32' else '<u2',n,L['index']['offset'])
        s.S=np.frombuffer(s.B,'u1',V,L['part']['offset'])
    def comps(s,c):
        p=s.P[c['vStart']:c['vStart']+c['vCount']];t=s.I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3).astype(int)
        _,w=np.unique(np.round(p*2000).astype(int),axis=0,return_inverse=True);w=w.ravel();par=np.arange(w.max()+1)
        def f(a):
            while par[a]!=a: par[a]=par[par[a]];a=par[a]
            return a
        for a,b,d in w[t]:
            a,b,d=f(a),f(b),f(d);par[b]=a;par[d]=a
        return p,t,np.array([f(k) for k in w])
    def save(s): open(s.f+'.bin','wb').write(s.B)
# car: (action, plain colour in the texture, centres of the parts x y z)
RULES={'realcars':{
 'bmwx3':[('blank',(.125,.134),[(-2.265,1.124,0),(2.215,.94,0)])],
 'bmwm3':[('blank',(.02,.754),[(-2.202,.959,0)]),('drop',None,[(2.208,.724,-.004)])],
 'volvos60':[('drop',None,[(-2.313,1.013,.002),(-2.31,1.012,-.122),(-2.309,1.013,.129),(-2.296,1.013,-.253),(-2.297,1.013,.256),(2.33,.637,-.007),(2.357,.661,0),(2.358,.639,0),(2.371,.612,0),(2.331,.706,-.163),(2.336,.569,.157)])],
 'mercedeseqc':[('drop',None,[(2.327,.763,0),(2.359,.788,0)])]},
'sportcars':{
 'porsche911':[('drop',None,[(-2.042,.735,.042),(-2.038,.738,-.073)])],
 'audittrs':[('drop',None,[(-1.965,.857,-.034),(-1.964,.857,.009),(-1.964,.857,.051),(-1.963,.857,.094),(-1.973,.82,-.24),(-1.97,.819,-.268),(-1.966,.82,-.282),(-1.959,.817,-.322),(-1.949,.815,-.372),(2.042,.706,-.004),(2.04,.706,-.07),(2.041,.706,.029),(2.041,.706,-.037)])]}}
if __name__=='__main__':
    D=sys.argv[1]
    for k,R in RULES.items():
        q=Pack(D,k)
        for c in q.J['cars']:
            if c['name'] not in R: continue
            p,t,r=q.comps(c);ids=sorted(set(r));ce={g:(p[r==g].min(0)+p[r==g].max(0))/2 for g in ids}
            for act,uv,L in R[c['name']]:
                hit=[]
                for o in L:
                    g=min(ids,key=lambda g:np.abs(ce[g]-np.array(o)).max()+(0 if np.ptp(p[r==g],0).max()<.3 else 9));assert np.abs(ce[g]-np.array(o)).max()<.004,(c['name'],o,ce[g]);hit.append(g)
                m=np.isin(r,hit)
                if act=='blank': q.U[c['vStart']:c['vStart']+c['vCount']][m]=np.round(np.array(uv)*65535).astype('u2')
                else:
                    a=q.I[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3);w=m[t[:,0]];a[w,1]=a[w,0];a[w,2]=a[w,0]
                print(c['name'],act,len(hit),'parts')
        if '--write' in sys.argv: q.save()
