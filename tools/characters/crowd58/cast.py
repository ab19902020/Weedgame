#!/usr/bin/env python3
"""cast.py stage1 : every body on the crowd's shared skeleton, one atlas -> cast/raw.npz (cast2.mjs then makes the light copies)"""
import json,struct,sys,os,io,numpy as np
from PIL import Image
sys.argv=['cast'];src=open('clips.py').read().split("if __name__")[0];exec(src)
W='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/characters/'
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def citizens():
    d=json.load(open(W+'citizens.json'));b=open(W+'citizens.bin','rb').read();L=d['layout'];n=d['vertices'];f=lambda k,t,c:np.frombuffer(b,t,n*c,L[k]['offset']).reshape(-1,c)
    P=f('position','<f4',3).astype(float);N=f('normal','i1',4)[:,:3]/127.;U=f('uv','<u2',2)/65535.;S=f('skin','<f4',4).astype(float);I_=np.frombuffer(b,'<u2',d['indices'],L['index']['offset']).astype(int);im=[Image.open(W+x).convert('RGB') for x in('citizens.jpg','night.jpg')];out=[]
    for k,c in enumerate(d['citizens']):
        if 14<=k<22 or k>38: continue
        v=slice(c['vStart'],c['vStart']+c['vCount']);out.append(dict(name=str(k),desc=c['name'],f=c['female'],P=P[v].copy(),N=N[v].copy(),U=U[v].copy(),S=S[v].copy(),T=I_[c['iStart']:c['iStart']+c['iCount']].reshape(-1,3),img=im[k>=22],night=k>=22,J=J.copy()))
    return out
def weigh(c):
    """bone weights from the old limb coordinates"""
    P=c['P'];l,s=c['S'][:,0].round(),c['S'][:,1].copy();x,y,z=P.T;n=len(P);w=np.zeros((n,21));l=l.copy()
    bad=(l==0)&(y<.74);l[bad]=np.where(x[bad]>0,1,2);s[bad]=np.where(y[bad]>.505,(.93-y[bad])/.425,1+(.505-y[bad])/.42)
    t=l==0;nk=np.abs(x)<.1;a=sm(.97,1.13,y);b=sm(1.13,1.29,y);cc=sm(1.465,1.525,y)*nk+sm(1.52,1.6,y)*~nk;d=sm(1.525,1.59,y)
    tw=np.stack([1-a,a*(1-b),b*(1-cc),cc*(1-d),cc*d],1);w[t,:5]=tw[t]
    for limb,(cl,ar,fo,ha) in((3,(5,6,7,8)),(4,(9,10,11,12))):
        m=l==limb;q=s[m];u=sm(-.2,.16,q);e=sm(.84,1.16,q);h=sm(1.92,2.08,q);w[m,2]=(1-u)*.6;w[m,cl]=(1-u)*.4;w[m,ar]=u*(1-e);w[m,fo]=u*e*(1-h);w[m,ha]=u*e*h
    for limb,(th,sh,ft,to) in((1,(13,14,15,16)),(2,(17,18,19,20))):
        m=l==limb;q=s[m];u=sm(-.16,.2,q);e=sm(.84,1.16,q);h=sm(1.9,2.05,q);o=sm(.05,.1,z[m])*(q>1.9);w[m,0]=1-u;w[m,th]=u*(1-e);w[m,sh]=u*e*(1-h);w[m,ft]=u*e*h*(1-o);w[m,to]=u*e*h*o
    m=l==5;q=sm(1.0,.74,y[m]);R=sm(-.09,.09,x[m]);w[m,0]=1-q*.92;w[m,13]=q*.92*R;w[m,17]=q*.92*(1-R)
    c['w']=w/w.sum(1,keepdims=True);c['limb']=l;return c
MAPS=dict(cal=CAL,tri=TRI,st=dict(pelvis='Hips',spine='Spine 1',chest='Chest',neck='Neck',head='Head',clavL='Shoulder_L',armL='Upper_Arm_L',foreL='Lower_Arm_L',handL='hand_L',clavR='Shoulder_R',armR='Upper_Arm_R',foreR='Lower_Arm_R',handR='hand_R',thighL='Upper_Leg_L',shinL='Lower_Leg_L',footL='Foot_L',toeL='Toes_L',thighR='Upper_Leg_R',shinR='Lower_Leg_R',footR='Foot_R',toeR='Toes_R',tipL='Middle_1_L',tipR='Middle_1_R'))
def body(name,f,file,mp,desc=''):
    """a rigged model: arms brought down to the shared pose, its own proportions kept"""
    f_=W+file+'.glb';j,acc=glb(f_);N=j['nodes'];sk=j['skins'][0];jn=[N[i]['name'] for i in sk['joints']];M=MAPS[mp];R0,P0=glb_rest(f_)
    for b,nm in M.items():
        if nm not in P0: raise SystemExit(f'{file}: no {nm} in '+' '.join(jn))
    par={c:i for i,n in enumerate(N) for c in n.get('children',[])};inv={v:k for k,v in M.items() if k in I};own=[]
    for i in sk['joints']:
        q=i
        while N[q].get('name') not in inv and q in par: q=par[q]
        own.append(I[inv.get(N[q].get('name'),'pelvis')])
    own=np.array(own);PP=[];NN=[];UU=[];WW=[];TT=[];IM=[];base=0
    for nd in N:
        if 'mesh' not in nd: continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            a=p['attributes'];P=acc(a['POSITION']);n=len(P);w=np.zeros((n,21));jj=acc(a['JOINTS_0']).astype(int);ww=acc(a['WEIGHTS_0'])
            if ww.max()>1.5: ww=ww/ww.sum(1,keepdims=True)
            for k in range(4): np.add.at(w,(np.arange(n),own[jj[:,k]]),ww[:,k])
            mt=j['materials'][p['material']];pb=mt.get('pbrMetallicRoughness',{});t=pb.get('baseColorTexture')
            im=None
            if t is not None: i=j['textures'][t['index']]['source'];im=i
            PP.append(P);NN.append(acc(a['NORMAL']));UU.append(acc(a.get('TEXCOORD_%d'%(t or {}).get('texCoord',0),a['TEXCOORD_0'])));WW.append(w/np.maximum(w.sum(1,keepdims=True),1e-9));TT.append(acc(p['indices']).reshape(-1,3).astype(int)+base);IM.append((im,n,pb.get('baseColorFactor',[1,1,1,1]),mt.get('name')));base+=n
    P,Nn,U,w,T=map(np.concatenate,(PP,NN,UU,WW,TT));js=np.array([P0[M[b]] for b in B])
    b_,h=P[:,1].min(),np.ptp(P[:,1]);k=1.79/h;P=(P-[0,b_,0])*k;js=(js-[0,b_,0])*k;cx=(js[13]+js[17])/2*[1,0,1];P-=cx;js-=cx;tip=[(np.array(P0[M[t]])-[0,b_,0])*k-cx for t in('tipL','tipR')]
    # arms and legs turned to the shared pose
    D=np.tile(np.eye(3),(21,1,1));nj=js.copy()
    for i,bn in enumerate(B):
        if i==0: continue
        pi=PAR[i];nj[i]=nj[pi]+D[pi]@(js[i]-js[pi]);D[i]=D[pi]
        if bn in KID:
            kd=KID[bn];ds=(tip[0 if kd=='tipL' else 1] if kd[:3]=='tip' else js[I[kd]])-js[i];dt=(HANDT[0 if kd=='tipL' else 1] if kd[:3]=='tip' else J[I[kd]])-J[i];D[i]=arc(ds,dt)
        elif bn[:4] in('foot','toeL','toeR'): D[i]=np.eye(3)
    x=P[:,None]-js[None];X=np.einsum('bij,vbj->vbi',D,x)+nj[None];Q=(X*w[...,None]).sum(1);NQ=np.einsum('vb,bij,vj->vi',w,D,Nn);NQ/=np.linalg.norm(NQ,axis=1,keepdims=True)+1e-9;Q[:,1]-=Q[:,1].min();nj[:,1]-=0
    print(name,len(P),'verts',len(T),'tris','images',[(a,b,c[:3],d) for a,b,c,d in IM])
    tex={}
    for i,_,_,_ in IM:
        if i is not None and i not in tex: v=j['bufferViews'][j['images'][i]['bufferView']];bb=open(f_,'rb').read();n0=struct.unpack('<I',bb[12:16])[0];o=28+n0+v.get('byteOffset',0);tex[i]=Image.open(io.BytesIO(bb[o:o+v['byteLength']])).convert('RGB')
    vt=np.concatenate([np.full(n,-1 if i is None else i) for i,n,_,_ in IM]);return dict(name=name,desc=desc,f=f,P=Q,N=NQ,U=U,T=T,w=w,tex=tex,vt=vt,mats=IM,J=nj)
if __name__=='__main__':
    C=[weigh(c) for c in citizens()]
    for a in(('ollie',0,'ollie','tri','man, green jacket'),('track',0,'goonA','tri','man, black tracksuit'),('lace',1,'lace','st','woman, lace top and ripped jeans'),('sophia',1,'sophia','st','woman, long hair, tied blouse'),('builder',0,'builder','st','builder in hi-vis'),('puffer',0,'cal_bomber','x','')):
        if a[3]=='x': continue
        C.append(body(*a))
    import pickle;os.makedirs('cast',exist_ok=True);pickle.dump(C,open('cast/raw.pkl','wb'));print(len(C),'bodies')
