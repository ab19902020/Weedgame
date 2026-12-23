# rzip.py URL list|get NAME... : read single files out of a big zip over HTTP ranges
import sys,struct,zlib,subprocess,os
U=sys.argv[1]
def rng(a,b):
    for k in range(6):
        r=subprocess.run(['curl','-sSL','-m','100','-r',f'{a}-{b}',U],capture_output=True).stdout
        if len(r)==b-a+1: return r
        import time;time.sleep(3+4*k)
    return r
def size():
    h=subprocess.run(['curl','-sSL','-m','30','-r','0-0','-D','-','-o','/dev/null',U],capture_output=True,text=True).stdout.lower()
    return int([l for l in h.splitlines() if l.startswith('content-range')][-1].split('/')[-1])
n=size();t=rng(n-65600,n-1);i=t.rfind(b'PK\5\6');cs,co=struct.unpack('<II',t[i+12:i+20])
if co==0xffffffff or cs==0xffffffff:
    k=t.rfind(b'PK\6\6');cs,co=struct.unpack('<QQ',t[k+40:k+56])
c=rng(co,co+cs-1);p=0;F={}
while c[p:p+4]==b'PK\1\2':
    m,=struct.unpack('<H',c[p+10:p+12]);z,u,a,e,k=struct.unpack('<IIHHH',c[p+20:p+34]);o,=struct.unpack('<I',c[p+42:p+46]);nm=c[p+46:p+46+a].decode('utf8','replace')
    ex=c[p+46+a:p+46+a+e];q=0
    while q+4<=len(ex):
        h,l=struct.unpack('<HH',ex[q:q+4]);v=ex[q+4:q+4+l];r=0
        if h==1:
            if u==0xffffffff:u,=struct.unpack('<Q',v[r:r+8]);r+=8
            if z==0xffffffff:z,=struct.unpack('<Q',v[r:r+8]);r+=8
            if o==0xffffffff:o,=struct.unpack('<Q',v[r:r+8]);r+=8
        q+=4+l
    F[nm]=(m,z,u,o);p+=46+a+e+k
if sys.argv[2]=='list':
    for k,v in F.items(): print(v[2],k)
else:
    os.makedirs(sys.argv[3],exist_ok=True)
    for nm in sys.argv[4:]:
        m,z,u,o=F[nm];h=rng(o,o+29);a,e=struct.unpack('<HH',h[26:30]);d=rng(o+30+a+e,o+29+a+e+z);d=zlib.decompress(d,-15) if m==8 else d;open(os.path.join(sys.argv[3],os.path.basename(nm)),'wb').write(d);print(nm,len(d))
