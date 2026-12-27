import json,wave,sys,numpy as np
from tl import *
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;N=int((END+.6)*SR);rng=np.random.default_rng(5)
def rd(f):
    w=wave.open(f);x=np.frombuffer(w.readframes(10**9),dtype=np.int16).astype('f4').reshape(-1,w.getnchannels())/32768
    return np.repeat(x,2,1) if x.shape[1]==1 else x
def rs(x,r):
    n=int(len(x)/r);i=np.arange(n)*r;return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1).astype('f4')
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0).astype('f4')
def norm(x,db=-3): return x*(10**(db/20)/(np.abs(x).max()+1e-9))
mus=np.zeros((N,2),'f4');fx=np.zeros((N,2),'f4');vo=np.zeros((N,2),'f4')
def put(B,x,t,g=0,fi=.004,fo=.02,pan=0):
    x=x.copy();n=len(x);a=min(int(fi*SR),n//2);b=min(int(fo*SR),n//2)
    if a: x[:a]*=np.linspace(0,1,a)[:,None]
    if b: x[-b:]*=np.linspace(1,0,b)[:,None]
    x*=10**(g/20)*np.array([min(1,1-pan),min(1,1+pan)]);i=int(t*SR)
    if i<0: x=x[-i:];i=0
    x=x[:max(0,N-i)];B[i:i+len(x)]+=x
# music, cut on the beat with 12 ms joins
SRC={'rc':rd('rc.wav'),'se':rd('se.wav')};GAIN=[4,4.5,2.5,1.5,3.5,0,2,3]
for k,(t,sn,a,b) in enumerate(P):
    if sn=="gap": continue
    x=SRC[sn][int((a-.006)*SR):int((b+.012)*SR)].copy();g=np.full(len(x),GAIN[k])
    if k==6: g=np.interp(np.arange(len(x))/SR,[0,177.0-a,177.26-a,99],[4.5,4.5,-1.5,-1.5])
    put(mus,x*(10**(g/20))[:,None],t-.006,0,.012,.018)
S={}
def s(n):
    if n not in S: S[n]=rd(f'snd/{n}.wav')
    return S[n]
J={k:json.load(open(f'/home/user/Weedgame/game/www/sfx/{k}.json')) for k in ('works58','drop58','jets58')};J['bank']=json.load(open('/home/user/Weedgame/game/www/sfx/lastbus/bank.json'))
def j(f,k,i=0):
    a,d=J[f][k][i][:2];return s(('lastbus_' if f=='bank' else 'sfx_')+f)[int(a*SR):int((a+d)*SR)]
def cut(n,a,d): x=s(n);L=int(d*SR);a=int(a*SR);return x[a:a+L] if a+L<=len(x) else np.concatenate([x]*(2+(a+L)//len(x)))[a:a+L]
def bed(n,t,d,g,a=0,r=1,fi=.12,fo=.18): put(fx,norm(rs(cut(n,a,d*r+.05),r)[:int(d*SR)],-6),t,g,fi,fo)
# made here: whooshes, sub hits, risers, a two-tone yelp with an echo from the street
def whoosh(d=.7,lo=300,hi=5000):
    n=int(d*SR);x=rng.standard_normal((n,2)).astype('f4');e=np.sin(np.linspace(0,np.pi,n))**2.2;o=np.zeros_like(x)
    for q in range(24):
        a=n*q//24;b=n*(q+1)//24;f=lo*(hi/lo)**np.sin(np.pi*(q+.5)/24);o[a:b]=filt(x[max(0,a-400):b],'bandpass',[f*.6,min(f*1.5,20000)])[-(b-a):]
    return norm(o*e[:,None],-6)
def sub(d=1.6,f0=78,f1=31):
    n=int(d*SR);t=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-t*5);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.3);c=filt(rng.standard_normal(n).astype('f4'),'lowpass',900)*np.exp(-t*26)*.7
    return norm(np.tanh((x+c)*1.8)[:,None].repeat(2,1).astype('f4'),-3)
def riser(d=2):
    n=int(d*SR);u=np.linspace(0,1,n);x=rng.standard_normal((n,2)).astype('f4');o=np.zeros_like(x)
    for q in range(40):
        a=n*q//40;b=n*(q+1)//40;o[a:b]=filt(x[max(0,a-600):b],'bandpass',[200+2600*(q/40)**2,900+9000*(q/40)**2])[-(b-a):]
    return norm(o*(u**2.4)[:,None],-6)
ir=np.exp(-np.arange(int(1.3*SR))/SR*4.2)[:,None]*rng.standard_normal((int(1.3*SR),2));ir=filt(ir.astype('f4'),'lowpass',3800)
def verb(x,w=.3):
    y=np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)+SR] for c in (0,1)],1);y=norm(y,-3)*w;y[:len(x)]+=x*(1-w*.5);return y.astype('f4')
def siren(d,rate=3.1,lo=640,hi=1450,ph=0):
    n=int(d*SR);t=np.arange(n)/SR;p=(t*rate+ph)%1;f=np.where(p<.72,lo+(hi-lo)*(p/.72)**.8,hi-(hi-lo)*((p-.72)/.28));f=np.convolve(f,np.ones(700)/700,'same');h=2*np.pi*np.cumsum(f)/SR
    x=sum(np.sin(h*k)/k**1.25 for k in (1,2,3,4,5));x=np.stack([x,np.roll(x,190)],1).astype('f4');return norm(verb(filt(filt(x,'lowpass',3300),'highpass',500),.45),-6)
def wail(d): return siren(d,.22,560,1250)
def eng(n,t,d,g,a=0,r0=1,r1=1,pan=0):  # an engine, its pitch moving from r0 to r1
    L=int(d*SR);r=np.linspace(r0,r1,L);i=np.cumsum(r)+a*SR;x=s(n);i=i%(len(x)-2);y=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1).astype('f4');put(fx,norm(y,-6),t,g,.05,.09,pan)
C={}
for i,c in enumerate(CUTS): C.setdefault(c[1],[]).append((c[0],(CUTS[i+1][0] if i+1<len(CUTS) else END)-c[0],c[2]))
def at(n,k=0): return C[n][k]
# A: night, rain, road
put(fx,sub(2.6,60,27),.1,-7);bed('county67_rain',.4,15.8,-15,fi=1.2,fo=.5);bed('county67_street',3,12,-19);
for n in ('manc','lpool','ben','tbr','m4b'): put(fx,whoosh(.8),at(n)[0]-.42,-17)
t,d,_=at('m4b');bed('pack_wetroad',t,d+1.1,-11);put(fx,norm(s('county67_pass'),-4),t+1.0,-9);eng('sfx_inline4',at('m4a')[0],at('m4a')[1],-10,6,1,1.12)
# B: car meet, line-up, race
t=at('meet1')[0];bed('pack_crowd',t,4.8,-15);put(fx,norm(s('pack_rev'),-4),t+.9,-9,pan=-.3);put(fx,norm(s('pack_rev2')[:int(1.9*SR)],-4),t+2.7,-10,pan=.3);put(fx,norm(s('pack_bov'),-5),t+4.3,-13)
eng('sfx_sport4',at('wheel')[0],at('wheel')[1],-7,3,1.05,1.25);eng('sfx_sport4',at('wfront')[0],at('wfront')[1],-7,6,1.2,1.35)
t,d,_=at('launch');put(fx,norm(s('pack_rev3')[:int(1.6*SR)],-4),t+.05,-7);put(fx,norm(s('pack_screech2')[:int(1.7*SR)],-5),t+1.55,-10);eng('sfx_super',t+1.55,d-1.55,-5,2,.8,1.3);put(fx,riser(2.4),T(49.749,2)-2.4,-12);put(fx,sub(),T(49.749,2),-4)
r=1.0
for k,(n,e,a,p0,p1,g) in enumerate([('front','sfx_super',4,1.1,1.25,-7),('low','sfx_super',8,1.2,1.32,-7),('pass','sfx_super',12,1.35,1.0,-6),('f11','sfx_v12',2,1.15,1.35,-6),('f13','sfx_v12',5,1.3,1.5,-6),('high','sfx_super',14,1.25,1.1,-7),('mx1','sfx_dirtbike',1,1.0,1.35,-7),('kart2','sfx_motorcycle',1,1.1,1.3,-10),('f14','sfx_v12',7,1.4,1.2,-6)]):
    t,d,_=at(n);eng(e,t,d+.05,g,a,p0,p1)
    if k: put(fx,whoosh(.45,600,7000),t-.22,-16)
bed('pack_wetroad',at('front')[0],6.2,-15);put(fx,norm(s('pack_screech2')[1500:int(1.3*SR)],-5),at('low')[0]+.8,-15);put(fx,norm(s('pack_gravel')[:2*SR],-5),at('mx1')[0]+1.1,-12);put(fx,norm(s('pack_screech'),-5),at('kart2')[0]+.7,-15)
# C: police, robbery, growhouse
t=at('chase1')[0];put(fx,sub(),t,-6);put(fx,siren(4.75),t,-13,.05,.5);put(fx,wail(4.75),t,-17,.05,.5,pan=.4);eng('sfx_super',t,2.4,-8,3,1.25,1.4);eng('sfx_super',at('chase2')[0],2.4,-9,9,1.3,1.15)
def shots(n,t,g,times,k='guns_308-single'):
    for q in times: put(fx,norm(s(k)[:int(.9*SR)],-3),t+q,g+rng.uniform(-1.5,.5),.001,.3,pan=rng.uniform(-.35,.35))
t=at('gun1')[0];shots('g',t,-8,[.25,.36,.47,.95,1.06,1.17,1.7,1.81,1.92]);shots('g',t,-15,[.6,.78,1.4,1.55],'guns_9mm-single');put(fx,siren(3.9,2.9,600,1300,.3),t,-23,.1,.4)
t=at('gun2')[0];shots('g',t,-9,[.1,.32,.55,1.0,1.2,1.42],'guns_9mm-single');shots('g',t,-14,[.2,.31,.42,1.1,1.21])
t=at('grow3')[0];bed('sfx_room-tone',t,2.05,-12);put(fx,j('works58','hum'),t,-12);put(fx,whoosh(.6),t-.3,-17)
BOOM=at('boom')[0]+BOOMT if (BOOMT:=.62) else 0
put(fx,norm(s('sfx_explosion')[:int(5*SR)],-1),BOOM,-3,.002,1.5);put(fx,sub(2.2,90,28),BOOM,-2);put(fx,norm(s('pack_collision'),-4),BOOM+.1,-8)
t=at('bank1')[0];put(fx,j('drop58','cross'),t+.05,-19);bed('sfx_room-tone',t,5.6,-14);put(fx,norm(s('pack_door'),-5),t+.25,-12);put(fx,j('bank','chest')[:int(2.2*SR)],at('bank3')[0],-13);put(fx,j('works58','clunk'),at('bank3')[0]+.5,-8)
import os
t=at('jew1')[0]
def glass(d=.9):
    n=int(d*SR);o=np.zeros((n,2),'f4');tt=np.arange(n)/SR
    for _ in range(70):
        a=int(rng.exponential(.12)*SR)
        if a>=n-200: continue
        f=rng.uniform(2300,9500);m=n-a;v=np.sin(2*np.pi*f*tt[:m])*np.exp(-tt[:m]*rng.uniform(18,60))*rng.uniform(.2,1);q=rng.uniform(.2,.8);o[a:,0]+=v*q;o[a:,1]+=v*(1-q)
    h=rng.standard_normal((n,2))*np.exp(-tt*30)[:,None];return norm(o*.5+filt(h.astype('f4'),'highpass',2500)*2.5,-4)
for q in (.27,.77,1.18): put(fx,glass(),t+q,-9,.001,.2);put(fx,j('works58','kick'),t+q,-10)
bed('pack_crowd',at('club1')[0],1.7,-14)
# D: the dead
t=D0;put(fx,j('works58','drone')[:int(13.6*SR)],t,-13,.8,.6);put(fx,j('works58','quake'),t,-11);put(fx,j('works58','groan',3),t+1.2,-10,pan=-.4);put(fx,j('works58','hum'),t,-14)
t,d,_=at('bus1');bed('county67_bus',t,d,-8);put(fx,j('works58','alert',0),t+.7,-13,pan=.5);t=at('dep3')[0];put(fx,j('works58','gurgle',1),t+.2,-9);put(fx,j('works58','heart'),t+.9,-7);put(fx,j('works58','heart',1),t+1.6,-7)
t=at('horde')[0]
for k,q in enumerate([('snarl',0,.05,-6,-.4),('scream',0,.5,-9,.3),('snarl',1,1.0,-7,.4),('roar',1,1.2,-7,0),('snarl',4,1.7,-5,0)]): put(fx,j('works58',q[0],q[1]),t+q[2],q[3],pan=q[4])
t=at('zshot')[0]
for q in (.04,.79,1.54): put(fx,norm(s('guns_20-gauge-single')[:int(1.4*SR)],-1),t+q,-5,.001,.4);put(fx,norm(s('county67_pump')[:int(.8*SR)],-6),t+q+.32,-15);put(fx,j('works58','burst',0),t+q+.05,-10)
put(fx,j('works58','die',1),t+.9,-10,pan=-.3);put(fx,j('works58','snarl',3),t+1.3,-10,pan=.3)
t=at('ob2')[0];shots('g',t,-9,[.2,.31,.42,.53,.95,1.06,1.17,1.28]);put(fx,j('works58','snarl',0),t+.5,-9);put(fx,j('works58','scream',2),t+1.1,-9);put(fx,riser(1.7),G0-1.7,-13)
put(fx,sub(3,70,24),G0,-3)
for q in (.55,1.4,2.25,3.0): put(fx,j('works58','heart',0),G0+q,-5)
put(fx,j('works58','breath',0),G0+.2,-14)
t=at('ob1')[0];shots('g',t,-9,[.3,.41,.52,.63,1.1,1.21,1.32,1.43,1.9,2.01,2.12]);put(fx,j('works58','groan',4),t+.2,-11);put(fx,j('works58','snarl',2),t+1.0,-8,pan=.4)
t,d,_=at('ob3');put(fx,j('works58','roar',0),t+.1,-6);put(fx,j('works58','scream',1),t+.6,-7);put(fx,j('works58','snarl',5),t+1.6,-3);put(fx,riser(2.2),DROP-2.2,-9)
# E: everything
put(fx,sub(2.2,95,28),DROP,-2);t=DROP
for q in (HB:=(.32,.74,1.15,1.57)): put(fx,norm(s('sfx_explosion')[:int(2.6*SR)],-1),t+q,-7,.002,1.2)
t=at('drop1')[0];put(fx,norm(j('drop58','fall'),-4)[:int(3.35*SR)],t,-8,.05,.2);t,d,_=at('jet1');put(fx,norm(s('county67_jet')[2*SR:int((2+d+.4)*SR)],-3),t-.15,-5,.2,.3)
t,d,_=at('ski1');eng('sfx_motorcycle',t,d,-13,0,.75,.95);bed('county67_coast',t,d,-10);t,d,_=at('foot1');bed('county67_crowd',t-.1,d+.2,-6)
t=at('ship2')[0];shots('g',t,-10,[.1,.21,.32,.8,.91,1.02,1.5,1.61,1.72,2.0,2.11])
eng('sfx_dirtbike',at('mx2')[0],at('mx2')[1],-8,2,1.1,1.3);eng('sfx_motorcycle',at('kart1')[0],at('kart1')[1],-10,1,1.1,1.25);eng('sfx_sport4',at('chase1',1)[0],at('chase1',1)[1],-8,5,1.2,1.35);bed('county67_bus',at('bus2')[0],at('bus2')[1],-10);eng('sfx_super',at('low',1)[0],at('low',1)[1],-8,6,1.2,1.35)
t=at('zshot',1)[0];put(fx,norm(s('guns_20-gauge-single')[:int(1.4*SR)],-1),t+.34,-6,.001,.4);put(fx,norm(s('sfx_explosion')[:int(5*SR)],-1),at('boom',1)[0],-6,.002,2)
for c in CUTS:
    if DROP<c[0]<F0: put(fx,whoosh(.36,700,8000),c[0]-.18,-19)
# F
put(fx,sub(3.2,60,24),F0,-5);put(fx,sub(3.4,85,26),TITLE:=MUSEND+.02,-2);put(fx,riser(1.6),MUSEND-1.6,-15)
# the voice
def say(f,t,g=0):
    x=rd(f'vo/{f}48.wav');x=filt(x,'highpass',70);lo=filt(x,'lowpass',190);x=norm(np.tanh((x+lo*.7)*1.3),-3);put(vo,verb(x,.09),t,g,.004,.3)
    a=int((t-.12)*SR);b=int((t+len(x)/SR+.1)*SR);return a,b
V=[say('quiet3',.75),say('rules2',T(47.05,2)+.05),say('money3',T(88.1,3)),say('dead7',G0+.42),say('cities1',T(184.75,6)),say('mates4',T(188.5,6)),say('title2',MUSEND+.12,1.5)]
duck=np.ones(N,'f4')
for a,b in V: duck[max(0,a):b]=.42
k=np.hanning(int(.22*SR));k/=k.sum();duck=np.convolve(duck,k,'same')[:,None]
out=mus*duck+fx*(.35+.65*duck)*.9+vo*1.0
out[int(END*SR):]*=0;f=int(1.6*SR);e=int(END*SR);out[e-f:e]*=np.linspace(1,0,f)[:,None]
# soft limiter
p=np.abs(out).max(1);w=int(.004*SR);from scipy.ndimage import maximum_filter1d,uniform_filter1d
g=np.minimum(1,.86/(maximum_filter1d(p,w*2)+1e-9));g=uniform_filter1d(g,w*2);out=np.clip(out*g[:,None],-.98,.98)[:e]
def wr(f,x): w=wave.open(f,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
wr('mix.wav',out);rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
print('len',len(out)/SR,'limiter min',g.min())
for i in range(0,int(END),4): print(i,'mus %.0f fx %.0f vo %.0f out %.0f'%tuple(rms(q[i*SR:(i+4)*SR]) for q in (mus,fx,vo,out)),end=' | ')
