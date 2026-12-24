# build.py : every sound of the Blackmoor Works -> www/sfx/works58.ogg + works58.json {name:[[start,length],...]}
# voices: Fish Audio recordings, slowed, roughened and doubled an octave down; everything else is made here from nothing
import numpy as np,json,subprocess,os,sys
from scipy import signal
from seg import load,SR
rng=np.random.default_rng(58);S=json.load(open('seg.json'));OUT='../game57/assets/www/sfx/works58'
R=rng.random;N=lambda n:rng.standard_normal(n).astype(np.float32);T=lambda d:np.arange(int(d*SR))/SR
def bp(x,a,b,o=2):
    if a<=0:return signal.sosfilt(signal.butter(o,b,'low',fs=SR,output='sos'),x)
    if b>=SR/2*.98:return signal.sosfilt(signal.butter(o,a,'high',fs=SR,output='sos'),x)
    return signal.sosfilt(signal.butter(o,[a,b],'band',fs=SR,output='sos'),x)
def fade(x,a=.004,b=.03):
    x=x.copy();n=int(a*SR);m=int(b*SR);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def norm(x,rms,peak=.92):# loudness of the loudest fifth of a second, never above the peak
    n=int(.2*SR);e=np.sqrt(signal.fftconvolve(x*x,np.ones(n)/n,'same').clip(0).max()+1e-12);x=x*(rms/e);p=np.abs(x).max();lim=peak
    if p>lim:x=np.tanh(x/lim*1.0)*lim if p>lim*1.6 else x*lim/p
    return x
def res(x,r):# slower and lower
    n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def stretch(x,k,w=1764):# longer at the same pitch
    h=w//2;n=int(len(x)*k);o=np.zeros(n+w*2);W=np.hanning(w);p=0
    for i in range(0,n,h):
        c=int(i/k);best=c
        if i and c+w*2<len(x):
            t=x[p:p+w] if p+w<len(x) else None
            if t is not None:
                z=x[max(0,c-400):c+400+w];q=signal.correlate(z,t,'valid');best=max(0,c-400)+int(q.argmax())
        g=x[best:best+w]
        if len(g)<w:g=np.pad(g,(0,w-len(g)))
        o[i:i+w]+=g*W;p=best+h
    return o[:n]
def env(x,ms=18):n=int(ms/1000*SR);return np.sqrt(signal.fftconvolve(x*x,np.hanning(n)/np.hanning(n).sum(),'same').clip(0))
def beast(k,pitch=.72,rough=.5,sub=.6,hoarse=.35,drive=2.2,rate=38,low=6200,longer=1.):
    p,i=k.rsplit('.',1);x=load(f'raw/{p}.mp3');a,b=S[k];x=res(x[a:b],pitch)
    if longer!=1:x=stretch(x,longer)
    x=x/np.abs(x).max();e=env(x);t=np.arange(len(x))/SR
    ph=np.cumsum(rate*(1+.35*bp(N(len(x)),0,9)*22)/SR);fry=(1-(ph%1))**1.6;x=x*(1-rough+rough*1.7*fry)
    y=stretch(res(x,.5),.5)[:len(x)];y=np.pad(y,(0,len(x)-len(y)));y=bp(y,40,1400)
    h=bp(N(len(x)),650,2300,1)*e*(.35+.9*fry);z=x*1.15+sub*1.5*y+hoarse*.95*h
    z=np.tanh(z/np.abs(z).max()*drive)/np.tanh(drive);z=bp(bp(z,55,low),0,low);return fade(z,.01,.09)
ex=lambda d,k:np.exp(-T(d)*k)
def modes(d,fs,ks,am):# struck metal
    t=T(d);return sum(a*np.sin(2*np.pi*f*t+R()*6)*np.exp(-t*k) for f,k,a in zip(fs,ks,am))
def add(o,x,at,g=1):
    i=int(at*SR);n=min(len(x),len(o)-i)
    if n>0:o[i:i+n]+=x[:n]*g
def wet(d,n,f0=300,f1=1500):# squelch: many small bubbles and slaps
    o=np.zeros(int(d*SR))
    for _ in range(n):
        q=.02+R()*.05;t=T(q);f=f0+R()*(f1-f0);add(o,np.sin(2*np.pi*(f*t+(R()-.3)*f*4*t*t))*np.sin(np.pi*t/q)**2,R()**1.6*(d-q),.3+R())
    return o
C={}
def put(k,x,rms):
    x=np.asarray(x,float)
    if k in("groan","die","gurgle","chitter","alert") and len(x)>2.6*SR:x=fade(x[:int(2.6*SR)],.002,.5)
    C.setdefault(k,[]).append(fade(norm(np.asarray(x,float),rms),.002,.02))
# ---- voices
for k,p,l in[('groan1_SMUDGE.0',.78,1.35),('groan1_BRIAN.1',.70,1.5),('groan3_SMUDGE.1',.72,1.4),('groan2_SMUDGE.0',.8,.55),('groan3_BRIAN.0',.74,1.),('groan1_M7.0',.60,1.5),('groan2_BRIAN.0',.72,.75)]:put('groan',beast(k,p,.45,.7,.5,1.7,30,4200,l),.15)
for k,p in[('alert1_BRIAN.0',.72),('alert1_SMUDGE.0',.78),('alert2_BRIAN.0',.68),('alert3_SMUDGE.0',.74),('alert2_M7.1',.62)]:put('alert',beast(k,p,.55,.8,.6,3.4,44,6800,1.1),.26)
for k,p in[('snarl1_SMUDGE.0',.8),('snarl1_BRIAN.0',.72),('snarl3_SMUDGE.0',.72),('snarl2_BRIAN.1',.7),('snarl3_BRIAN.0',.68),('snarl2_SMUDGE.1',.74)]:put('snarl',beast(k,p,.65,.8,.55,3.2,52,6000,.95),.24)
for k,p in[('die1_BRIAN.0',.7),('die1_M7.0',.6),('groan2_F4.0',.52),('die1_BRIAN.1',.66),('snarl3_M7.0',.55)]:put('die',beast(k,p,.55,.7,.6,2.2,34,5200,1.2),.2)
for k,p in[('alert3_F4.0',.92),('alert1_F4.0',.88),('alert2_F4.0',.84)]:put('scream',beast(k,p,.5,.25,.7,3.6,63,8800,1.35),.25)
for k,p in[('gurgle1_SMUDGE.0',.8),('gurgle1_M7.0',.7),('gurgle1_BRIAN.2',.7)]:
    x=beast(k,p,.6,.9,.5,2.4,22,3000,1.6);put('gurgle',x/np.abs(x).max()+.6*wet(len(x)/SR,34,120,700)[:len(x)],.16)
for i in range(4):# throat clicks of the skinned ones
    d=.7+R()*.5;o=np.zeros(int(d*SR));t=0
    while t<d-.05:
        q=.018+R()*.03;add(o,bp(N(int(q*SR)),1200+R()*800,5200)*ex(q,170)[:int(q*SR)],t,.4+R());add(o,modes(.05,[620+R()*500],[90],[1.]),t,.5);t+=.026+.05*abs(np.sin(t*7+i))+R()*.012
    x=beast(['die2_M7.1','die2_SMUDGE.1','die2_F4.2','gurgle1_M7.0'][i],.95,.8,.3,.8,2.4,70,7000,1.);n=min(len(x),len(o));o[:n]+=x[:n]*.8;put('chitter',o,.15)
for k,p in[('alert1_SMUDGE.0',.46),('alert3_SMUDGE.0',.42),('alert1_BRIAN.0',.42),('snarl1_SMUDGE.0',.46)]:
    x=beast(k,p,.6,1.3,.5,4.2,24,3800,1.);t=np.arange(len(x))/SR;x=x+.35*np.sin(2*np.pi*41*t+2*np.sin(t*9))*env(x);put('roar',x,.34)
for k,p in[('oof1_BRIAN.0',.96),('oof2_BRIAN.0',.95),('oof1_SMUDGE.0',1.),('oof2_SMUDGE.0',1.)]:
    n,i=k.rsplit('.',1);x=load(f'raw/{n}.mp3');a,b=S[k];put('oof',res(x[a:b],p),.19)
for k in['breath1_SMUDGE.0','breath1_M7.0']:
    n,i=k.rsplit('.',1);x=load(f'raw/{n}.mp3');a,b=S[k];put('breath',bp(res(x[a:b],.9),200,5000),.07)
# ---- flesh and bone
for i in range(5):o=wet(.22,16,220,1300);add(o,bp(N(int(.06*SR)),200,2600)*ex(.06,60),0,2.6);add(o,np.sin(2*np.pi*95*T(.09))*ex(.09,45),0,2.2);put('flesh',np.tanh(o*1.3),.2)
for i in range(4):
    o=np.zeros(int(.26*SR))
    for j in range(5+int(R()*5)):add(o,bp(N(int(.012*SR)),900+R()*1500,6500)*ex(.012,260),R()**2*.13,.6+R())
    add(o,modes(.1,[340,810,1490],[55,70,90],[1.,.7,.4]),0,1.1);put('crack',np.tanh(o*1.6),.2)
for i in range(3):o=wet(.75,60,160,1500)*np.exp(-T(.75)*3)[:int(.75*SR)];add(o,bp(N(int(.2*SR)),120,3400)*ex(.2,26),0,3.4);add(o,np.sin(2*np.pi*(120*T(.2)-190*T(.2)**2))*ex(.2,20),0,3);put('pop',np.tanh(o),.3)
for i in range(2):o=wet(1.7,130,110,1100)*np.exp(-T(1.7)*1.9);add(o,bp(N(int(.6*SR)),60,2000)*ex(.6,9),0,4);add(o,np.sin(2*np.pi*(74*T(.5)-50*T(.5)**2))*ex(.5,8),0,4);put('burst',np.tanh(o),.36)
for i in range(3):o=bp(N(int(.24*SR)),250+i*60,1500+i*200)*np.sin(np.pi*np.clip(T(.24)/.24,0,1))**2;put('whoosh',o,.1)
for i in range(2):o=np.zeros(int(.3*SR));add(o,np.sin(2*np.pi*(88*T(.16)-120*T(.16)**2))*ex(.16,24),0,3);add(o,bp(N(int(.05*SR)),300,3000)*ex(.05,70),0,2.2);add(o,bp(N(int(.12*SR)),500,1800)*ex(.12,30),.02,.7);put('kick',np.tanh(o*1.2),.32)
for i in range(3):o=wet(.2,12,500,2100);add(o,bp(N(int(.13*SR)),1400,6500)*np.sin(np.pi*T(.13)/.13)**1.5,0,2.4);put('slash',np.tanh(o),.18)
for i in range(3):
    o=np.zeros(int(.5*SR))
    for a,g in((0,1),(.07+R()*.05,.7),(.17+R()*.07,.45)):add(o,np.sin(2*np.pi*(70+R()*20)*T(.14))*ex(.14,30),a,2.4*g);add(o,bp(N(int(.09*SR)),120,1300)*ex(.09,45),a,1.7*g)
    put('fall',np.tanh(o),.2)
for i in range(3):o=np.zeros(int(.7*SR));add(o,np.sin(2*np.pi*(58*T(.5)-34*T(.5)**2))*ex(.5,9),0,4);add(o,bp(N(int(.16*SR)),80,1500)*ex(.16,28),0,3);add(o,bp(N(int(.6*SR)),900,5000)*ex(.6,11),.03,.5);put('stomp',np.tanh(o*1.2),.4)
# ---- iron and power
for i in range(2):
    d=2.5;o=np.zeros(int(d*SR));t=.02
    while t<2.05:
        f=np.array([410,733,1180,1890,2760])*(.92+R()*.16);add(o,modes(.16,f,[34,40,52,70,90],[1,.8,.7,.5,.3])+bp(N(int(.16*SR)),700,5200)*ex(.16,90)*1.3,t,(.5+.7*R())*min(1,t*3+.4));t+=.046+R()*.022
    t=T(d);m=sum(np.sin(2*np.pi*50*k*t+k)/k for k in(1,2,3,4,6,9));g=np.clip(t/.15,0,1)*np.clip((2.15-t)/.1,0,1);o+=bp(m*(1+.25*np.sin(t*37)),60,1800)*g*1.5+bp(N(len(t)),300,2600)*g*.5
    add(o,modes(.45,[96,212,387,640],[9,12,18,26],[2.6,1.5,1.,.6]),2.06,1.5);put('shutter',np.tanh(o*.5),.25)
for i in range(2):o=modes(1.,[74,161,297,522,911],[6,9,14,20,30],[2.4,1.7,1.2,.8,.5]);add(o,bp(N(int(.05*SR)),200,4000)*ex(.05,90),0,3);put('clunk',np.tanh(o),.32)
for i in range(3):put('click',modes(.07,[1900+i*300,3300],[120,160],[1.,.6])+bp(N(int(.07*SR)),1500,7000)*ex(.07,190),.09)
for i in range(3):o=np.zeros(int(.3*SR));add(o,bp(N(int(.1*SR)),500,4200)*ex(.1,40),0,1);add(o,modes(.12,[820+i*90,1450],[45,60],[1,.5]),.09,.9);put('pick',o,.12)
o=np.zeros(int(1.4*SR))
for a in(.05,.3,.52,.8,1.05):add(o,bp(N(int(.22*SR)),900,6500)*np.sin(np.pi*T(.22)/.22),a,.6+R()*.6)
put('wrap',o,.09)
for i in range(2):put('ping',modes(.5,[2100+i*260,4300,6100],[14,20,26],[1,.5,.3]),.1)
o=np.zeros(int(1.45*SR));t=.0
while t<1.35:add(o,modes(.09,[980+R()*90,1730,2650],[60,75,90],[1,.7,.5])+bp(N(int(.09*SR)),900,5200)*ex(.09,120),t,.7+R()*.4);t+=.105
put('ratchet',o,.13)
t=T(2.6);o=sum(np.sin(2*np.pi*50*k*t+R()*6)/k**.8 for k in(1,2,3,4,5,7,10,14))*np.clip(t/.9,0,1)*np.clip((2.6-t)/.9,0,1);put('hum',bp(np.tanh(o*(1+.3*bp(N(len(t)),0,12)*20)),40,2400),.16)
for i in range(2):o=np.zeros(int(.75*SR));[add(o,np.sin(2*np.pi*(56*T(.15)-90*T(.15)**2))*ex(.15,26),a,g) for a,g in((0,1),(.26,.75))];put('heart',o,.3)
for i in range(4):q=.10;tt=T(q);f=900+R()*900;o=np.zeros(int(.5*SR));add(o,np.sin(2*np.pi*(f*tt+f*2.6*tt*tt))*np.exp(-tt*46),0);add(o,np.sin(2*np.pi*(f*1.3*tt+f*2*tt*tt))*np.exp(-tt*60),.07,.35);put('drip',o,.07)
for i in range(3):
    d=1.3+R()*.8;t=T(d);f=210+90*R()+60*np.sin(t*(2+R()*3))+25*bp(N(len(t)),0,7)*20;x=signal.sawtooth(2*np.pi*np.cumsum(f)/SR);put('creak',bp(x*(.4+.6*(np.sin(2*np.pi*np.cumsum(17+9*np.sin(t*3))/SR)>.2)),350,2300)*np.sin(np.pi*t/d)**1.5,.06)
for i in range(2):t=T(3.4);o=bp(N(len(t)),18,130)*(np.clip(t/.25,0,1)*np.exp(-t*.95))*7+bp(N(len(t)),200,900)*np.exp(-t*2.2)*.5;[add(o,modes(.3,[300+R()*500,900+R()*600],[20,30],[1,.6]),.3+R()*2,.14) for _ in range(12)];put('quake',np.tanh(o),.34)
# ---- loops: made on a circle, so there is no seam
def ring(n,f0,f1,p=0):# noise of a band, periodic over n samples
    X=np.zeros(n//2+1,complex);f=np.fft.rfftfreq(n,1/SR);k=(f>=f0)&(f<=f1);X[k]=(rng.standard_normal(k.sum())+1j*rng.standard_normal(k.sum()))*np.maximum(f[k],1)**p;x=np.fft.irfft(X,n);return x/np.abs(x).max()
def cyc(f,n):return max(1,round(f*n/SR))*SR/n
def loop(k,x,rms):C[k]=[('loop',norm(x,rms))]
n=int(14*SR);t=np.arange(n)/SR;c=lambda f:cyc(f,n)
o=ring(n,28,95,-.6)*1.1+ring(n,140,420,-1)*.35+ring(n,1800,5200,-.8)*.10*(1+np.sin(2*np.pi*c(.14)*t))
for f,a in((36.7,.5),(55.,.34),(73.6,.20),(77.8,.16)):o+=a*np.sin(2*np.pi*c(f)*t+R()*6)*(1+.5*np.sin(2*np.pi*c(.07+R()*.15)*t+R()*6))
loop('drone',o,.11)
n=int(12*SR);t=np.arange(n)/SR;o=np.zeros(n)# tension: a pulse at 80 beats a minute and strings that never settle
for b in range(16):
    for off,g in((0,1),(.75*.5,.55)):
        a=int((b*.75+off)*SR);q=np.sin(2*np.pi*(52*T(.34)-26*T(.34)**2))*ex(.34,11)*g+bp(N(int(.34*SR)),1500,5000)*ex(.34,60)*.10*g;ix=(a+np.arange(len(q)))%n;o[ix]+=q
for f,a in((146.8,.13),(155.6,.12),(220.,.08),(233.1,.08),(311.1,.05)):
    ph=2*np.pi*c(f)*t+.5*np.sin(2*np.pi*c(5.2)*t);o+=a*sum(np.sin(ph*k)/k**1.4 for k in range(1,7))*(.45+.55*np.sin(2*np.pi*c(.083+.0834*(int(f)%3))*t+f)**2)
o+=ring(n,2400,6400,-.5)*.10*np.sin(2*np.pi*c(.1667)*t)**4;loop('tension',np.tanh(o*1.1),.16)
n=int(3.2*SR);t=np.arange(n)/SR;f=430+150*(.5-.5*np.cos(2*np.pi*c(.3125*2)*t));ph=np.cumsum(f)/SR;ph*=round(ph[-1])/ph[-1];o=signal.sawtooth(2*np.pi*ph)*.6+signal.square(2*np.pi*ph*.5)*.0;o=np.concatenate([o]*3);o=bp(o,380,2300)[n:2*n];loop('alarm',np.tanh(o*1.6),.16)
n=int(2.4*SR);t=np.arange(n)/SR;o=ring(n,120,800,-1)*.35
for a,g in((0,1.),(.42,.7)):q=np.sin(2*np.pi*(44*T(.5)-22*T(.5)**2))*ex(.5,8)*g;ix=(int(a*SR)+np.arange(len(q)))%n;o[ix]+=q*1.6
w=wet(2.2,40,90,500);o[:len(w)]+=w*.16;loop('throb',np.tanh(o),.24)
# ---- the tannoy: a horn on a wall, two notes before it speaks
def horn(x):x=np.tanh(bp(x/np.abs(x).max(),420,3100,3)*2.6);return x+.35*np.tanh(4*bp(x,900,1700))
for k in('t1','t2','t4','t5','t6','t7'):
    x=load(f'raw/{k}_F3.mp3');a=np.nonzero(np.abs(x)>.02)[0];x=x[max(0,a[0]-800):a[-1]+3000];x=res(x,.96);o=np.zeros(int(1.15*SR)+len(x)+int(.35*SR))
    for f,at in((587.3,.05),(440.,.5)):add(o,(np.sin(2*np.pi*f*T(.6))+.3*np.sin(4*np.pi*f*T(.6)))*ex(.6,5),at,.5)
    add(o,x/np.abs(x).max(),1.15);o=horn(o);o+=bp(N(len(o)),400,3000)*.012
    for d,g in((.09,.30),(.17,.2),(.29,.12)):q=int(d*SR);o[q:]+=o[:-q]*g
    put(k,o,.2)
# ---- together
J={};L=[];at=.05;gap=np.zeros(int(.06*SR));L.append(np.zeros(int(.05*SR)))
for k,v in C.items():
    J[k]=[]
    for x in v:
        if isinstance(x,tuple):x=x[1]
        x=np.asarray(x,np.float32);J[k].append([round(at,4),round(len(x)/SR,4)]);L+=[x,gap];at+=(len(x)+len(gap))/SR
y=np.concatenate(L).astype(np.float32);os.makedirs(os.path.dirname(OUT),exist_ok=True)
p=subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','3',OUT+'.ogg'],input=y.tobytes());json.dump(J,open(OUT+'.json','w'),separators=(',',':'))
print('%.0f s, %d KB, %d sounds, %d takes, peak %.2f'%(len(y)/SR,os.path.getsize(OUT+'.ogg')//1024,len(J),sum(map(len,J.values())),np.abs(y).max()))
