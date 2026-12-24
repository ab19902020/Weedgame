# dsnd.py : every sound of the drop -> www/sfx/drop58.ogg + drop58.json {name:[[start,length],...]}
import numpy as np,json,subprocess,os
from scipy import signal
SR=44100;rng=np.random.default_rng(58);OUT='../game57/assets/www/sfx/drop58';T=lambda d:np.arange(int(d*SR))/SR;N=lambda n:rng.standard_normal(n)
def load(p):return np.frombuffer(subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-i',p,'-f','f32le','-ar',str(SR),'-ac','1','-'],capture_output=True).stdout,'<f4').astype(float)
def bp(x,a,b,o=2):
    s=signal.butter(o,b,'low',fs=SR,output='sos') if a<=0 else signal.butter(o,a,'high',fs=SR,output='sos') if b>=SR*.49 else signal.butter(o,[a,b],'band',fs=SR,output='sos');return signal.sosfilt(s,x)
def fade(x,a=.004,b=.03):x=x.copy();n,m=int(a*SR),int(b*SR);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def norm(x,rms,peak=.92):
    n=int(.2*SR);e=np.sqrt(signal.fftconvolve(x*x,np.ones(n)/n,'same').clip(0).max()+1e-12);x=x*(rms/e);p=np.abs(x).max();return x*peak/p if p>peak else x
C={};put=lambda k,x,r,a=.003,b=.03:C.setdefault(k,[]).append(fade(norm(np.asarray(x,float),r),a,b))
def loop(k,x,r,f=.35):# crossfaded so that the end runs into the start
    n=int(f*SR);w=np.linspace(0,1,n);y=x[:-n].copy();y[:n]=y[:n]*np.sqrt(w)+x[-n:]*np.sqrt(1-w);y=norm(y,r);C.setdefault(k,[]).append(y)
def trim(x):a=np.nonzero(np.abs(x)>.02*np.abs(x).max())[0];return x[max(0,a[0]-500):a[-1]+2500]
# ---- the jumpmaster, over an intercom in a loud plane
for k in('jm1','jm2','jm3','go1','go2','go3','late1','late2'):
    x=trim(load(f'raw/{k}.mp3'));x/=np.abs(x).max();y=np.tanh(bp(x,260,5200)*2.3);y=y+.25*np.tanh(3*bp(x,1100,2600));put(k if k[:2]!='go' else 'go',y,.24)
# ---- the announcer: close, bright, a short tail like a stadium's
for k in('ring0','ring1','ringx','sup1','ten','five','two','win1','win2','out1','out2','london','manchester','liverpool','bristol','county'):
    x=trim(load(f'raw/{k}.mp3'));x/=np.abs(x).max();x=np.tanh(bp(x,110,9500)*1.5);y=np.concatenate([x,np.zeros(int(.5*SR))])
    for d,g in((.071,.13),(.113,.10),(.187,.08),(.291,.05)):q=int(d*SR);y[q:]+=bp(y,300,4200)[:-q]*g
    a=np.arange(int(.10*SR))/SR;put(k.rstrip('012') if k[:3] in('win','out') else k,y,.21,b=.2)
# ---- four turboprops from inside the hold, and from outside
def props(d,f0,harm,noise,lo,hi):
    t=T(d);y=np.zeros(len(t))
    for i,(df,g) in enumerate(((0,1),(.6,.9),(-.45,.85),(1.1,.7))):
        ph=2*np.pi*((f0+df)*t+.012*np.sin(2*np.pi*(.13+.05*i)*t))
        for h,a in harm:y+=g*a*np.sin(ph*h+i*1.7+h)
    n=bp(N(len(t)),lo,hi)*(1+.35*np.sin(2*np.pi*f0*t));return y/np.abs(y).max()+noise*n/np.abs(n).max()
x=props(6.4,68,((1,1),(2,.7),(3,.42),(4,.28),(5,.16),(7,.10),(9,.06)),.55,120,900);x+=.12*bp(N(len(x)),2400,6200)*(1+.5*np.sin(2*np.pi*11*T(6.4)));x+=.05*np.sin(2*np.pi*1180*T(6.4)+2*np.sin(2*np.pi*.4*T(6.4)));loop('hold',np.tanh(x*.9),.17)
x=props(5.4,68,((1,1),(2,.9),(3,.7),(4,.5),(5,.4),(6,.25),(8,.2),(11,.12)),.5,300,3200);loop('props',np.tanh(x*1.1),.17)
# ---- air: at the ramp, falling, under the canopy
def air(d,lo,hi,sw,flap=0):
    n=int(d*SR);t=T(d);a=bp(N(n),lo,hi,1);g=1+sw*bp(N(n),0,1.4)*260;g=np.clip(g/np.abs(g).mean(),.35,2.2);y=a*g;y+=.6*bp(N(n),40,lo*1.4)
    if flap:k=(.5+.5*np.sign(np.sin(2*np.pi*(flap*t+.6*np.sin(2*np.pi*.7*t)))))*bp(N(n),300,2600);y=y/np.abs(y).max()+.35*k/np.abs(k).max()
    return y
loop('rush',air(6.3,180,1700,.4),.18);loop('fall',air(6.3,260,3800,.5,14),.2);loop('glide',air(6.3,140,900,.6),.12)
# ---- cloth: the container opens, lines stretch, the canopy fills
o=np.zeros(int(1.5*SR));t=T(1.5);o+=bp(N(len(t)),700,6000)*np.exp(-((t-.05)/.05)**2)*.7;
for i in range(16):
    q=.16+.028*i;a=int(q*SR);m=int(.03*SR);o[a:a+m]+=bp(N(m),500+60*i,4500)*np.hanning(m)*(.3+.05*i)
b=np.clip(t-.60,0,None);o+=(t>.6)*(np.sin(2*np.pi*(58*b-22*b*b))*np.exp(-b*7)*1.7+bp(N(len(t)),90,1300)*np.exp(-b*8)*2.2+bp(N(len(t)),900,5200)*np.exp(-b*13)*.9);put('open',np.tanh(o*1.2),.34,b=.3)
# ---- landing, hook clips, the go bell, the ramp's motor
t=T(.55);put('land',np.tanh((np.sin(2*np.pi*(74*t-50*t*t))*np.exp(-t*17)*1.6+bp(N(len(t)),120,2200)*np.exp(-t*24)*1.3+bp(N(len(t)),1200,6500)*np.exp(-((t-.10)/.045)**2)*.5)),.3)
for f in(2310,2770):
    t=T(.22);y=sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in((1,1,45),(1.71,.6,60),(2.43,.4,80)));y[int(.055*SR):]+=y[:-int(.055*SR)]*.8;put('clip',y+bp(N(len(t)),2000,9000)*np.exp(-t*130)*.8,.12)
t=T(1.5);y=np.sign(np.sin(2*np.pi*19*t))*.5+.5;bell=sum(a*np.sin(2*np.pi*f*t+i) for i,(f,a) in enumerate(((1490,1),(2980,.5),(3920,.45),(5210,.25))));put('bell',np.tanh(bell*(.35+.65*signal.fftconvolve(y,np.exp(-T(.03)*150),'full')[:len(t)]/250)*1.4)*np.minimum(1,(1.5-t)*5),.15)
# ---- the static: a deep hum with crackle; crossing it
n=int(6.35*SR);t=T(6.35);y=.8*np.sin(2*np.pi*47*t+1.2*np.sin(2*np.pi*.31*t))+.55*np.sin(2*np.pi*94.6*t)+.3*np.sin(2*np.pi*141*t+np.sin(2*np.pi*.7*t));saw=signal.sawtooth(2*np.pi*94*t)*bp(N(n),0,5)*30;y=y/np.abs(y).max()+.3*bp(np.clip(saw,-1,1),300,3000)
for i in range(150):
    a=int(rng.random()*(n-4000));m=int((.002+.012*rng.random())*SR);y[a:a+m]+=bp(N(4000),1400,9000)[:m]*np.exp(-np.arange(m)/m*4)*(.3+rng.random()*1.1)
loop('static',np.tanh(y),.17)
for s in(0,1):
    t=T(.9);f=np.cumsum(np.interp(t,(0,.9),(1500,160) if s==0 else (160,1300)))/SR;y=signal.sawtooth(2*np.pi*f)*.4;y=bp(y,200,5000)+bp(N(len(t)),800,8000)*(rng.random(len(t))>.4)*.6;put('cross',y*np.sin(np.pi*t/.9)**.7,.17)
# ---- a ring moves: a siren far away; supply crate: flare, landing thump
t=T(3.1);f=330+190*np.sin(np.pi*np.clip(t/2.7,0,1))**1.5;ph=2*np.pi*np.cumsum(f)/SR;y=np.tanh(1.6*(np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3*ph)))*np.sin(np.pi*np.clip(t/3.1,0,1))**.6;y=np.concatenate([bp(y,200,2400),np.zeros(SR)]);
for d,g in((.27,.4),(.46,.3),(.81,.2)):q=int(d*SR);y[q:]+=y[:-q]*g
put('siren',y,.13,b=.4)
x=air(4.3,700,5200,.2);x+=.8*bp(N(len(x)),2500,9000)*(rng.random(len(x))>.75);loop('flare',x,.1);t=T(.9);put('crate',np.tanh(np.sin(2*np.pi*(62*t-30*t*t))*np.exp(-t*12)*2+bp(N(len(t)),200,3000)*np.exp(-t*20)*1.6+sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*.3 for f,k in((410,22),(655,30),(1130,38)))),.34)
# ---- looting: a latch and a rising chime by rarity, a hit tick, a knockout, a beat, a slot-reel tick, the reel stopping
t=T(.5);y=np.zeros(len(t))
for at,f in((0,1700),(.07,1150)):a=int(at*SR);q=T(.09);y[a:a+len(q)]+=(np.sin(2*np.pi*f*q)+.7*bp(N(len(q)),1500,8000))*np.exp(-q*70)
a=int(.16*SR);y[a:]+=.55*bp(N(len(t)-a),250,1400)*np.sin(np.pi*np.arange(len(t)-a)/(len(t)-a))**2;put('latch',y,.2)
for i,nn in enumerate(((523,),(523,659),(523,659,784),(523,659,784,1047),(523,659,784,1047,1319))):
    d=.5+.09*len(nn);t=T(d);y=np.zeros(len(t))
    for j,f in enumerate(nn):a=int(.085*j*SR);q=t[:len(t)-a];y[a:]+=(np.sin(2*np.pi*f*q)+.35*np.sin(4*np.pi*f*q)+.12*np.sin(2*np.pi*3.01*f*q))*np.exp(-q*8)
    put('got',y,.11+.012*i,b=.1)
t=T(.42);y=(np.sin(2*np.pi*880*t)+.4*np.sin(2*np.pi*1760*t))*np.exp(-t*16);a=int(.09*SR);y[a:]+=((np.sin(2*np.pi*1318*t)+.4*np.sin(2*np.pi*2637*t))*np.exp(-t*12))[:-a];put('down',y,.16)
t=T(.045);put('tick',(np.sin(2*np.pi*1900*t)+.6*bp(N(len(t)),2000,9000))*np.exp(-t*140),.09,.001,.01)
t=T(1.5);y=np.zeros(len(t))
for f in(196,294,392,494,587):y+=np.sin(2*np.pi*f*t+f)*np.exp(-t*3.2)+.4*signal.sawtooth(2*np.pi*f*t)*np.exp(-t*7)
put('pick',np.tanh(bp(y,90,4200)*.6)+.5*np.sin(2*np.pi*(80*t-22*t*t))*np.exp(-t*8),.2,b=.4)
t=T(.36);y=np.zeros(int(.9*SR));
for at,g in((0,1),(.23,.7)):a=int(at*SR);y[a:a+len(t)]+=np.sin(2*np.pi*(56*t-20*t*t))*np.exp(-t*15)*np.minimum(1,t*200)*g
put('heart',y,.25)
# ---- a short brass-and-drums sting for the win and a falling one for the end
def horn(f,d,g=1):
    t=T(d);e=np.minimum(1,t*28)*np.exp(-np.clip(t-d*.55,0,None)*5);y=sum(np.sin(2*np.pi*f*h*t+.02*h*np.sin(2*np.pi*5.4*t))/h**(1.1+.7*np.exp(-t*9)) for h in range(1,11));return y*e*g
def seq(L,d):
    y=np.zeros(int(d*SR))
    for at,f,l,g in L:a=int(at*SR);h=horn(f,l,g);m=min(len(h),len(y)-a);y[a:a+m]+=h[:m]
    return y
W=[(0,392,.16,1),(.16,392,.16,1),(.32,392,.16,1),(.48,523,.5,1),(.98,466,.3,.9),(1.28,523,.24,1),(1.52,587,1.6,1)];W=W+[(a,f*.75,l,g*.7) for a,f,l,g in W]+[(a,f*.5,l,g*.8) for a,f,l,g in W];y=seq(W,3.5)
for at in(0,.16,.32,.48,.98,1.28,1.52):a=int(at*SR);q=T(.5);y[a:a+len(q)]+=3.4*np.sin(2*np.pi*(90*q-60*q*q))*np.exp(-q*11)+1.4*bp(N(len(q)),900,7000)*np.exp(-q*18)
for d,g in((.09,.22),(.17,.16),(.31,.10)):q=int(d*SR);y[q:]+=y[:-q]*g
put('fanfare',np.tanh(y/np.abs(y).max()*1.6),.24,b=.5);y=seq([(0,392,.4,1),(.36,370,.4,1),(.72,349,.4,1),(1.08,330,1.4,1),(1.08,165,1.4,.8)],2.8)
for d,g in((.11,.2),(.23,.14)):q=int(d*SR);y[q:]+=y[:-q]*g
put('womp',np.tanh(bp(y,80,2600)/np.abs(y).max()*1.5),.2,b=.4)
J={};L=[np.zeros(int(.05*SR))];at=.05;gap=np.zeros(int(.06*SR))
for k,v in C.items():
    J[k]=[]
    for x in v:J[k].append([round(at,4),round(len(x)/SR,4)]);L+=[x,gap];at+=(len(x)+len(gap))/SR
y=np.concatenate(L).astype('<f4');subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','3',OUT+'.ogg'],input=y.tobytes());json.dump(J,open(OUT+'.json','w'),separators=(',',':'))
print('%.0f s, %d KB, %d sounds, peak %.2f, bad %d'%(len(y)/SR,os.path.getsize(OUT+'.ogg')//1024,len(J),np.abs(y).max(),np.isnan(y).sum()));print({k:[round(b,2) for a,b in v] for k,v in J.items()})
