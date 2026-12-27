s=open('birds.py').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:60]);s=s.replace(a,b)
rep("tr+np.array([q*tw*.45,0,0])-td*tl*.12+nrm*(.0035*f*(tn/2-i))","tr+np.array([q*tw*.45,0,0])-td*tl*.12+nrm*(.0035*f*(tn/2-i)-q*q*tw*.42)")
rep("-1)),1 if False else 0","",0)
rep("lay(gt('face'),hd*st(.30,.60,d[:,2]+w)*st(1.1,.6,d[:,1]))","fz_=gt('facez',(.30,.60));lay(gt('face'),hd*st(*fz_,d[:,2]+w)*st(1.1,.6,d[:,1]));lay(gt('brow'),hd*st(.42,.62,d[:,2]+w)*st(-.1,.1,d[:,1])*st(.75,.5,d[:,1]))")
rep("rook=(.275,S(crowb,bill=(.27,.055,.040,.1),drum=.55),D(face=1,bill=3))","rook=(.275,S(crowb,bill=(.27,.055,.040,.1),drum=.55),D(face=1,facez=(.50,.78),bill=3))")
rep("throat=2,chin=2,face=2,collar=(0,.45,.22),under=1","throat=2,chin=2,brow=2,collar=(0,.45,.22),under=1")
rep("bill=(.060,.030,.045,.1)","bill=(.085,.030,.050,.1)");rep("bill=(.045,.030,.045,.2)","bill=(.070,.030,.050,.2)")
rep("D(eyering=3)","D(ring=3)");rep("eyering=2,belly=1","eyepatch=2,belly=1")
rep("lay(gt('eyering',None),st(1.8,1.4,er)) if 'eyering' in col else 0","lay(gt('eyepatch'),st(2.3,1.7,er+w*4))")
rep("    # beak: upper and lower half","""    if 'ring' in col:
        c_,r_=m.eyes[-1];_,nn=m.snap(c_);e1=unit(np.cross(nn,[0,1.,0]));e2=np.cross(nn,e1);P,N,F=tube([(*(c_+nn*r_*.16+(e1*math.cos(k/10*2*math.pi)+e2*math.sin(k/10*2*math.pi))*r_*1.02),r_*.17) for k in range(11)],4);put(m,P,N,F,5,[0,0,1,0],np.array(X(col['ring']),float),1.,False,hair=0)
    # beak: upper and lower half""")
rep("D(breast=1,belly=1,npatch=2,primtip=(.55,4,9),tailtip=(.25,4),legs=3,bill=3,sectip=None,covbar=(.75,2),nape=0)","D(breast=1,belly=1,npatch=2,primtip=(.55,4,9),primbase=(.22,2),tailtip=(.25,4),legs=3,bill=3,nape=0,fprim=4)")
rep("q['tag']('ruff')","q['tag']('ruff')-.02*f");rep("D(breast=1,prim=1,primtip=(.40,2,10),sec=1,sectip=2,under=0,tail=1,tailtip=(.16,2),legs=3,bill=2,cov=0)","D(breast=1,prim=1,primtip=(.40,2,10),sec=1,sectip=2,under=0,tail=1,tailtip=(.16,2),legs=3,bill=2,cov=0,fsec=0,fprim=2)")
rep("row(.26,.76,.0,.86,5,'sec',.019,4)","row(.26,.76,.0,.80,5,'sec',.021,4)")
open('birds.py','w').write(s)
