import json,struct,math
b=open('../animals.bin','rb').read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n])
def rot(z,y,a):return z*math.cos(a)-y*math.sin(a),z*math.sin(a)+y*math.cos(a)
def neck(m,phi,a,hp,k=1.):
    n=m['J']['5'];no=m['nose'];z,y=rot(n[1],n[0],phi)
    for i,t in((2,phi+a),(4,phi+a*(1+k))):
        u,v=rot(n[i+1]-n[i-1],n[i]-n[i-2],t);z+=u;y+=v
    u,v=rot(no[0]-n[5],no[1]-n[4],phi+a*(1+k)+hp);return z+u,y+v
for k in('cow','horse','sheep','roe','muntjac','dog_lab','dog_dachs','cat','fox','rabbit','hare','badger','rat','pigeon','swan','mallard','heron','pheasant'):
    m=h[k];n=m['J']['5'];rest=math.atan2(m['nose'][1]-n[4],m['nose'][0]-n[5]);out=[]
    na=math.atan2(n[2]-n[0],n[3]-n[1]);nb=math.atan2(n[4]-n[2],n[5]-n[3])
    for a in(-.2,-.4,-.6,-.8,-1.0,-1.2):
        d=-1.25;hp=d-rest-2*a;z,y=neck(m,0,a,hp);out.append('%.2f/%.2f'%(z,y))
    print(k,'rest %.2f neck %.2f %.2f'%(rest,na,nb),[round(x,2) for x in n],out)
