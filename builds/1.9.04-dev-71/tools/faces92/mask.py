# mask.py: writes ../game57/assets/www/faces/body.json: the hero's own head as a bit mask over triangles, for each of his two bodies, and where his eyes are
import sys;sys.path.insert(0,'/tmp/claude-0/s/402911906921/scratchpad/faces')
import hide,numpy as np,json,base64,os
out={}
for f,k in(('cal.glb','cal'),('cal_bomber.glb','bomber')):
    m=hide.load(f)[0];P=m['P'];I=m['I'];im=np.asarray(m['im']).astype(float);uv=m['U'][I].mean(1)%1;c=im[(uv[:,1]*(im.shape[0]-1)).astype(int),(uv[:,0]*(im.shape[1]-1)).astype(int)];T=P[I];q=T.mean(1);r,g,b=c.T
    skin=(r>70)&(r/(g+1)>1.12)&(r/(g+1)<1.95)&(g>b*1.02)&(r-b>22)
    if k=='cal':
        crim=(r/(g+1)>1.95);kill=(q[:,1]>1.582)|((q[:,1]>1.47)&skin&(abs(q[:,0])<.105)&(q[:,2]>-.13))|((q[:,1]>1.545)&(q[:,2]>.02)&~crim&(abs(q[:,0])<.07));cut=1.5
    else:
        kill=(q[:,1]>1.722)|((q[:,1]>1.56)&skin&(abs(q[:,0])<.12))|((q[:,1]>1.632)&(abs(q[:,0])<.05)&(q[:,2]>.04));cut=1.6
    # a lone triangle left inside what goes, or one taken out of the clothes: go with the neighbours
    E={};
    V=np.unique((P*4e3).round().astype(int),axis=0,return_inverse=True)[1].reshape(-1)
    for t in range(len(I)):
        for a in range(3):
            e=tuple(sorted((V[I[t,a]],V[I[t,(a+1)%3]])));E.setdefault(e,[]).append(t)
    N=[[] for _ in I]
    for L in E.values():
        for a in L:
            for z in L:
                if a!=z:N[a].append(z)
    for _ in range(4):
        k2=kill.copy()
        for t in range(len(I)):
            if N[t]:
                s=np.mean([kill[x] for x in N[t]])
                if s>.6:k2[t]=True
                elif s<.34 and not q[t,1]>cut+.2:k2[t]=False
        kill=k2
    if k=='bomber':kill|=(T[:,:,1].max(1)>1.7235)|(skin&(q[:,1]>1.56)&(abs(q[:,0])<.12))|((q[:,1]>1.6)&(q[:,1]<1.73)&(r-b>14)&(abs(q[:,0])<.12))
    bits=np.packbits(kill.astype(np.uint8),bitorder='little');out[k]={'n':len(I),'mask':base64.b64encode(bits.tobytes()).decode()}
    print(k,kill.sum(),'of',len(I));hide.draw(P,I[~kill],c[~kill],[(0,2,1),(2,0,1),(0,2,-1)],P[:,1].max()-.42,P[:,1].max()+.01,name='/tmp/claude-0/hm_%s.jpg'%k)
    front=(abs(abs(q[:,0])-.032)<.012)&(q[:,2]>0);y0=1.662 if k=='cal' else 1.772
    for y in np.arange(y0-.03,y0+.03,.01):
        s=front&(abs(q[:,1]-y)<.006);print('  y %.3f z %.3f'%(y,np.percentile(q[s][:,2],80)) if s.any() else y,end='')
    print()
os.makedirs('../game57/assets/www/faces',exist_ok=True)
out['cal'].update(eye=[-.001,1.662,.057],k=.965);out['bomber'].update(eye=[0,1.772,.093],k=.965/.93)
json.dump(out,open('../game57/assets/www/faces/body.json','w'),separators=(',',':'));print(os.path.getsize('../game57/assets/www/faces/body.json'))
