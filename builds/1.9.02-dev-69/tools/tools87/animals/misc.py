# hedgehog, grey seal, bat and nest
import sys
from quads import strands,ear
from birds import *
def hedgehog():
    o=dict(back=[(.20,-.36,.12,.11),(.27,-.20,.20,.19),(.30,.0,.215,.205),(.27,.18,.17,.165),(.22,.29,.10,.10)],r=.030,x=(.105,.115),fr=[(.20,.22),(.12,.19),(.06,.22),(.022,.225)],hdl=[(.18,-.20),(.11,-.10),(.05,-.24),(.022,-.18)],th=(.07,.08,.10,.2),ff=.055,hf=.09,neck=[(.22,.26,.10,.10),(.215,.34,.085,.085),(.205,.38,.072,.072)],head=(.196,.395,(.080,.074,.085),(.095,.034,.030,.014)),hp=.15,eye=(.32,.45,.0155),ear=((.055,.232,.375),(.078,.262,.368),(.092,.285,.36),.042,(.4,.3,-1),.75,lambda t:math.sin(math.pi*min(1,.28+t*.66))**.6,(.4,.1,1),.05),tail=[(.17,-.42,.02,.02),(.15,-.46,.014,.014)],tb=(1,),len=.25,hair=.014,near=2100)
    def p(c,x,y,z,w,er,h,N):
        up=st(.17,.21,y/.25+w*.3)*(1-h);return 0*up,np.clip(up+st(.30,.42,z/.25)*st(.55,.66,h)*0,0,1),np.where(up>.5,.1,.9)
    m=small('hedgehog',o,p);R=np.random.RandomState(3);n=0;ga=2.399963
    for i in range(900):
        t=(i+.5)/900;ph=i*ga;d=np.array([math.sin(ph)*math.sqrt(1-(1-t)**2),1-t*1.05,math.cos(ph)*math.sqrt(1-(1-t)**2)]);c=np.array([d[0]*.21,.24+d[1]*.20,-.03+d[2]*.38])*.25
        s,nn=m.snap(c)
        if s[1]<.18*.25 or s[2]>.315*.25:continue
        q=unit(nn+np.array([0,.15,-.75])+R.randn(3)*.22);L=.25*(.105+R.rand()*.03)*(1 if s[2]<.22*.25 else .75);w=.25*.0085;sd=unit(np.cross(q,nn+.01));up_=np.cross(sd,q);P=np.array([s-nn*.002-sd*w,s-nn*.002+sd*w,s+up_*w*.4+q*L*.55-sd*w*.7,s+up_*w*.4+q*L*.55+sd*w*.7,s+q*L]);F=np.array([[0,1,2],[1,3,2],[2,3,4]]);N=np.array([nn-sd*.5,nn+sd*.5,nn-sd*.4,nn+sd*.4,q+nn]);N=unit(N);F=orient(P,N,F)
        hw=st(.24*.25,.33*.25,s[2]);C=np.array([[0,0,.9,0],[0,0,.9,0],[1,0,0,0],[1,0,0,0],[0,0,.55,.1]],float);m.add(P,N,F,5 if hw>.5 else 0,0,C=C,hair=0,flow=q,ao=np.array([.45,.45,.85,.85,1.]),far=False,W=[1,0,0,0] if hw>.5 else [0,0,0,0]);n+=1
        if n%7==0:
            k=2.6;P2=np.array([s-sd*w*k,s+sd*w*k,s+q*L*1.05]);N2=unit(np.array([nn,nn,nn+q*.5]));F2=orient(P2,N2,np.array([[0,1,2]]));m.add(P2,N2,F2,0,0,C=C[[0,1,2]],hair=0,flow=q,ao=np.array([.5,.5,1.]),far=True,W=[0,0,0,0]);m.x[-1]['faronly']=True
    return m
def seal():
    m=Model('seal');m.k=.14;m.size=1.;B=[(-.60,.105,.075,.060),(-.46,.155,.135,.105),(-.22,.215,.205,.170),(.05,.235,.235,.195),(.28,.225,.200,.180),(.42,.225,.150,.150)]
    m.chain([(0,y,z,a,b) for z,y,a,b in B[2:]],0,0,.14);m.chain([(0,y,z,a,b) for z,y,a,b in B[:3]],6,(2,1),.14,tag='tail')
    m.chain([(0,.235,.44,.135,.135),(0,.270,.55,.108,.108),(0,.290,.62,.095,.095)],5,(1,2),.12);m.ell((0,.305,.665),(.080,.078,.100),5,3,.07,pitch=.05);m.seg((0,.285,.70),(0,.262,.800),(.062,.058),(.046,.040),5,3,.06,tag='muz');m.ell((.030,.258,.795),(.034,.030,.036),5,3,.02,True);m.ell((0,.282,.826),(.016,.011,.012),5,3,.004,tag='nose')
    m.J[1]=m.J[3]=[(.2,.3),(.15,.3),(.1,.3),(.05,.3)];m.J[5]=[(.235,.44),(.27,.55),(.30,.64),(.27,.72)];m.J[6]=[(.215,-.22),(.155,-.46),(.105,-.60),(.09,-.80)];m.head=(0,.29,.72,.19);m.hair=.004;m.near=2600;m.far=320;m.boost=2.;m.hb=.35;f=1.36;m.scale(f)
    eye(m,np.array([.062,.325,.735])*f,.0165*f,.42,lid=-.05,side=.7,fwd=.35)
    def flip(part,W,pts,wid,nf,C,th=.012):
        # a flat flipper with fingers: centre line pts, half widths wid
        P=[];N=[];T=[];k=len(pts)
        for i,(p,w) in enumerate(zip(pts,wid)):
            p=np.array(p,float);d=unit(np.array(pts[min(i+1,k-1)],float)-np.array(pts[max(i-1,0)],float));up=np.array([0,1.,0]);s=unit(np.cross(d,up));up=unit(np.cross(s,d))
            for lay in(1,-1):
                for j in range(5):q=(j/2-1);rib=(1-abs(math.sin(j*math.pi/2))*.0);tip=(1 if i<k-1 else (1-.10*abs(q)-.05*(j%2)));P.append((p+d*(tip-1)*.4*0+s*q*w+up*lay*th*(1-.75*i/(k-1))*(1-.6*q*q)*(1.15 if j%2==0 else .8)));N.append(unit(up*lay+s*q*.5));T.append(i/(k-1))
        F=[]
        for i in range(k-1):
            for l in range(2):
                for j in range(4):a=i*10+l*5+j;F+=[[a,a+1,a+10],[a+1,a+11,a+10]]
        P=np.array(P)*f;N=np.array(N);F=np.array(F);put(m,P,N,F,part,W,C,.85,True,hair=.1)
    flip(0,[0,0,0,0],[(.165,.16,.37),(.225,.075,.34),(.275,.022,.27),(.300,.012,.20)],(.040,.058,.066,.050),5,[0,0,.75,0]);flip(6,[0,0,1,0],[(.030,.105,-.57),(.052,.090,-.66),(.085,.070,-.76),(.110,.050,-.84)],(.028,.042,.070,.088),5,[0,0,.75,0])
    line(m,[np.array(q)*f for q in((0,.262,.832),(.014,.246,.822),(.040,.242,.800),(.052,.250,.765))],.0030*f,n=7)
    def wh_():
        R=np.random.RandomState(4)
        for sx in(1,-1):
            rt=[];ds=[]
            for i in range(9):s,n=m.snap(np.array([sx*(.030+.022*R.rand()),.262+.014*R.randn(),.80+.012*R.randn()])*f);rt.append(s);ds.append(unit(np.array([sx*1.,-.35+R.randn()*.15,.35])))
            strands(m,rt,ds,.075*f,.0011*f,5,lambda i:[0,0,1,0],C=(1,0,0,0),seed=8+sx,droop=.4,curl=.1,hair=0,seg=2)
    wh_()
    def pt(q):
        P,N=q['P'],q['N'];w=noise(P/f,11,5)-.5;w2=noise(P/f,24,6)-.5;C=np.zeros((len(P),4));C[:,0]=st(-.1,-.55,N[:,1]+w*.5);C[:,2]=np.clip(st(.10,.22,w+.10*N[:,1])*.75+st(.012*f,.0,q['tag']('nose')),0,1)*st(-.6,.1,N[:,1]+w);C[:,2]=np.maximum(C[:,2],st(.010*f,.0,q['tag']('nose')));er=np.linalg.norm(np.c_[np.abs(P[:,0]),P[:,1:]]-m.eyes[0][0],axis=1)/m.eyes[0][1];C[:,2]=np.maximum(C[:,2],st(1.7,1.2,er)*.8);return C,np.full(len(P),.15)
    m.paint=pt;return m
def bat():
    m=Model('bat');m.k=.10;m.size=1.;cy=.30;m.chain([(0,cy,-.42,.10,.10),(0,cy+.02,-.15,.20,.20),(0,cy+.03,.15,.21,.21),(0,cy+.02,.36,.15,.15)],0,0,.1);m.chain([(0,cy+.03,.36,.14,.14),(0,cy+.05,.50,.13,.13)],5,(1,2),.08);m.ell((0,cy+.07,.58),(.135,.130,.150),5,3,.06);m.seg((0,cy+.04,.66),(0,cy+.02,.78),(.075,.070),(.045,.040),5,3,.04,tag='nose')
    m.J[1]=m.J[3]=[(cy,0),(cy-.1,0),(cy-.15,0),(cy-.2,0)];m.J[5]=[(cy+.03,.36),(cy+.05,.5),(cy+.07,.58),(cy+.03,.7)];m.J[6]=[(cy,-.42),(cy,-.55),(cy,-.65),(cy,-.8)];m.head=(0,cy+.07,.6,.3);m.hair=.0;m.near=900;m.far=160;m.boost=1.6;m.hb=.3;f=.055;m.scale(f);eye(m,np.array([.085,cy+.11,.68])*f,.030*f,.42,lid=-.1,side=.8,fwd=.3)
    from quads import ear
    ear(m,np.array([.075,cy+.16,.56])*f,np.array([.115,cy+.27,.55])*f,np.array([.135,cy+.36,.53])*f,(1,-.25,-.35),.085*f,.7,.01*f,lambda t:math.sin(math.pi*min(1,.28+t*.66))**.6,(0,0,.6,0),(0,0,.8,0),face=(.3,.1,1))
    sx=np.array([.16,cy+.08,.16]);el=np.array([.80,cy+.10,-.02]);wr=np.array([1.35,cy+.10,.34]);tips=[np.array([3.05,cy+.08,-.42]),np.array([2.30,cy+.05,-1.02]),np.array([1.52,cy+.05,-1.12]),np.array([.62,cy+.03,-.98]),np.array([.12,cy,-.62])];jt=[np.array([2.15,cy+.10,.24]),np.array([1.95,cy+.08,-.30]),np.array([1.48,cy+.07,-.38]),el*.5+tips[3]*.5+np.array([0,.03,0]),np.array([.14,cy+.02,-.2])];org=[wr,wr,wr,el,sx]
    m.J[7]=(sx[0]*f,sx[1]*f,sx[2]*f,wr[0]*f);m.J[8]=(wr[1]*f,wr[2]*f);bw_=lambda x:np.stack([1-st(1.1*f,1.6*f,x),st(1.1*f,1.6*f,x),0*x,0*x],1);rays=[[org[i],(org[i]+jt[i])/2,jt[i],(jt[i]+tips[i])/2,tips[i]] for i in range(5)];rays[4]=[sx,sx*.6+jt[4]*.4,jt[4],(jt[4]+tips[4])/2,tips[4]]
    for i in range(4):
        P=[];N=[];T=[]
        for a in range(5):
            for b in range(4):
                t=b/3;p=rays[i][a]*(1-t)+rays[i+1][a]*t;sag=math.sin(t*math.pi);p=p+np.array([0,.05*sag*a/4,.24*sag*(a/4)**3]);P.append(p);N.append([0,1,.0]);T.append(.75+.25*sag)
        F=[]
        for a in range(4):
            for b in range(3):k=a*4+b;F+=[[k,k+1,k+4],[k+1,k+5,k+4]]
        P=np.array(P)*f;put(m,P,np.array(N,float),np.array(F),7,bw_(P[:,0]),[0,0,0,1],np.array(T),True,parts=(7,8),hair=0)
    for a,b,r0,r1 in((sx,el,.050,.036),(el,wr,.036,.028),(wr,tips[0],.026,.008),(wr,tips[1],.022,.008),(wr,tips[2],.022,.008)):P,N,F=tube([(*(a*f),r0*f),(*((a+b)/2*f),(r0+r1)/2*f),(*(b*f),r1*f)],4);put(m,P,N,F,7,bw_(P[:,0]),[0,0,1,0],1.,False,parts=(7,8),hair=0)
    P=np.array([[0,cy,-.42],[-.12,cy,-.62],[0,cy-.02,-.80],[.12,cy,-.62]])*f;m.add(P,np.tile([0,1.,0],(4,1)),orient(P,np.tile([0,1.,0],(4,1)),np.array([[0,1,2],[0,2,3]])),6,0,C=[0,0,0,1],hair=0,ao=.9,far=True,W=[1,0,0,0])
    def pt(q):
        P,N=q['P'],q['N'];C=np.zeros((len(P),4));C[:,0]=st(.0,-.5,N[:,1]);C[:,2]=st(.03*f,0,q['tag']('nose'))*.8;return C,np.full(len(P),.9)
    m.paint=pt;return m
def nest():
    m=Model('nest');m.k=.02;m.size=.5;m.empty=True;R=np.random.RandomState(2);m.J[1]=m.J[3]=[(.05,0),(.03,0),(.02,0),(.01,0)];m.J[5]=m.J[6]=[(.05,0)]*4;m.head=(0,.05,0,.2);W=[0,0,0,0]
    # bowl, twigs woven round it, lining and three eggs
    P=[];N=[];F=[];pr=[(.155,.0),(.200,.045),(.185,.100),(.150,.112),(.110,.075),(.0,.045)]
    for i,(r,y) in enumerate(pr):
        for j in range(12):a=j/12*2*math.pi;P.append([math.cos(a)*r,y,math.sin(a)*r]);N.append(unit([math.cos(a)*(1 if i<3 else -1),.4+.9*(i>=3),math.sin(a)*(1 if i<3 else -1)]))
    for i in range(5):
        for j in range(12):a,b=i*12+j,i*12+(j+1)%12;F+=[[a,b,a+12],[b,b+12,a+12]]
    P=np.array(P,float);N=np.array(N);F=orient(P,N,np.array(F));C=np.zeros((72,4));C[36:,0]=np.repeat([.3,.8,1.],12);m.add(P,N,F,0,0,C=C,ao=np.repeat([.45,.6,.75,.7,.5,.45],12),W=W,far=True)
    for i in range(86):
        a=R.rand()*6.283;r=.150+R.rand()*.055;y=.012+R.rand()*.100;L=.10+R.rand()*.13;d=unit(np.array([-math.sin(a),R.randn()*.14,math.cos(a)])+np.array([math.cos(a),0,math.sin(a)])*(R.randn()*.28+.05));c=np.array([math.cos(a)*r,y,math.sin(a)*r]);b_=np.array([math.cos(a),0,math.sin(a)])*.022;w=.0026+R.rand()*.0022;P,N,F=tube([(*(c-d*L/2+b_*.5),w*.7),(*(c+0),w),(*(c+d*L/2+b_*.5),w*.5)],3);k=R.rand();m.add(P,N,orient(P,N,F),0,0,C=np.array([k*.8,0,.5*(k<.4),0]),ao=.75+.25*R.rand(),W=W,far=i%3==0)
    for i in range(3):P,N,F=tube([(0,.0,-.024,.002),(0,0,-.012,.0135),(0,0,.004,.0165),(0,0,.018,.011),(0,0,.025,.002)],7);a=i*2.1;Rm=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]);o_=np.array([math.cos(a)*.024,.062,math.sin(a)*.024]);N=N@Rm.T;P=P@Rm.T+o_;m.add(P,N,orient(P,N,F),0,0,C=[0,1,0,0],ao=1.,W=W,far=False)
    m.paint=None;return m
MISC=dict(hedgehog=hedgehog,seal=seal,bat=bat,nest=nest)
MPAL=dict(hedgehog=[(168,140,108),(214,190,150),(150,110,92),(40,31,26),(58,45,36)],seal=[(116,118,122),(176,172,162),(120,100,90),(48,48,52),(150,148,142)],bat=[(92,68,48),(136,112,86),(90,60,50),(46,38,36),(66,52,48)],nest=[(96,72,48),(158,132,92),(196,214,206),(58,44,32),(120,96,64)])
if __name__=='__main__':
    from PIL import Image
    for nm in sys.argv[1:] or MISC:
        m=MISC[nm]();L=build(m);print(nm,[(len(o['P']),len(o['F'])) for o in L]);pal=MPAL[nm];o,f=L;H=np.array(m.head[:3]);R=[np.hstack([shot(o,pal,a,b,W=430,H=330) for a,b in((math.pi/2,.05),(.65,.25),(0,.05),(2.6,.9))]+[shot(o,pal,.7,.1,span=m.head[3]*3.4,mid=H,W=430,H=330),shot(f,pal,.8,.2,W=430,H=330)])]
        Image.fromarray(np.vstack(R)).save(f'../shots/an_{nm}.jpg',quality=88)
