# ot68.py WWW : the buildings round Old Trafford that get their own model: marked in their tiles, with their right height, and listed in places.json
import sys,json,zlib,struct,os,math,numpy as np
W=sys.argv[1]+'/world'; OX,OZ=-5246.45,-13761.79
DT={'f4':np.float32,'i2':np.int16,'u2':np.uint16,'u1':np.uint8,'i4':np.int32,'u4':np.uint32,'i1':np.int8}
def read(f):
    b=zlib.decompress(open(f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    return h,{k:np.frombuffer(b,DT[t],c,o+off).copy() for k,(t,off,c) in h['arrays'].items()}
def pack(a,meta):
    hd={'arrays':{},**{k:v for k,v in meta.items() if k!='arrays'}};bl,off=[],0
    for k,v in a.items():
        b=v.tobytes();hd['arrays'][k]=[{v:q for q,v in DT.items()}[v.dtype.type],off,int(v.size)];p=(-len(b))%8;bl+=[b,b'\0'*p];off+=len(b)+p
    j=json.dumps(hd,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-(len(j)+8))%8);return b'GCT1'+struct.pack('<I',len(j))+j+b''.join(bl)
def write(f,b): open(f+'.new','wb').write(b); os.replace(f+'.new',f)
B={'-20_-55':[(151,140,'hotelfoot','w276804172','Hotel Footie',34)],'-20_-54':[(186,-178,'otrow','w358689429','Chester Road takeaways',6.7)],
   '-20_-53':[(142,-194,'blaize','w256092562','The Bishop Blazes',8.1),(249,-218,'otpub','w256093843','The Old Traffic',7.6)],'-22_-55':[(-189,136,'ticket','w166530801','Ticket office',7)]}
pf=W+'/city/manchester/places.json';pl=json.load(open(pf));ids={q[2] for v in B.values() for q in v};pl['landmarks']=[l for l in pl['landmarks'] if l['id'] not in ids]
for t,L in B.items():
    f=f'{W}/tiles/{t}.bin';h,a=read(f);ix,iz=map(int,t.split('_'));hm=h.get('hmin',a.get('hmin'));q=r=0
    for i in range(len(h['bn'])):
        n=int(a['bR'][r]);ring=[[ix*256+float(a['bC'][(q+j)*2])/10,iz*256+float(a['bC'][(q+j)*2+1])/10] for j in range(n)]
        for k in range(int(a['bP'][i])): q+=int(a['bR'][r]); r+=1
        x=sum(p[0] for p in ring)/n-OX;y=OZ-sum(p[1] for p in ring)/n
        for X,Y,id,oid,nm,H in L:
            if math.hypot(x-X,y-Y)<4:
                m=a['bM'][i*16:i*16+16];print(t,i,h['bn'][i],'->',id,'base',round(float(m[0])+hm,2),'low',round(float(m[1])+hm,2),'was',float(m[2]))
                m[2]=H;m[3]=0;m[4]=0;m[14]=1;h['bn'][i]=''
                pl['landmarks'].append({'id':id,'name':nm,'ring':[[round(p[0],2),round(p[1],2)] for p in ring],'base':round(float(m[0])+hm,2),'low':round(float(m[1])+hm,2),'wall':H,'oid':oid,'parts':[]})
    write(f,zlib.compress(pack(a,h),9))
write(pf,json.dumps(pl,separators=(',',':'),ensure_ascii=False).encode());print(len(pl['landmarks']),'landmarks')
