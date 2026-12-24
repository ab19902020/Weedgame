# bank.py : the night bus's own sounds -> www/sfx/lastbus/bank.ogg + bank.json, and each city's driver -> <city>.ogg + .json
import numpy as np,json,subprocess,os,sys
from scipy import signal
SR=44100;rng=np.random.default_rng(59);OUT='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/sfx/lastbus/';os.makedirs(OUT,exist_ok=True)
R=rng.random;U=rng.uniform;N=lambda n:rng.standard_normal(int(n)).astype(np.float64);T=lambda d:np.arange(int(d*SR))/SR;tau=2*np.pi
def bp(x,a,b,o=2):
    if a<=0:return signal.sosfilt(signal.butter(o,b,'low',fs=SR,output='sos'),x)
    if b>=SR/2*.98:return signal.sosfilt(signal.butter(o,a,'high',fs=SR,output='sos'),x)
    return signal.sosfilt(signal.butter(o,[a,b],'band',fs=SR,output='sos'),x)
def fade(x,a=.004,b=.03):
    x=x.copy();n=max(1,int(a*SR));m=max(1,int(b*SR));x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def norm(x,rms,peak=.9):
    n=int(.2*SR);e=np.sqrt(signal.fftconvolve(x*x,np.ones(n)/n,'same').clip(0).max()+1e-12);x=x*(rms/e);p=np.abs(x).max();return np.tanh(x/peak)*peak if p>peak*1.6 else x*peak/p if p>peak else x
def mix(d,*L):
    o=np.zeros(int(d*SR))
    for t,x in L:i=int(t*SR);n=min(len(x),len(o)-i);o[i:i+n]+=x[:n]
    return o
def room(x,d=1.2,w=.25,lo=3200):# a hall round it
    n=int(d*SR);h=N(n)*np.exp(-np.arange(n)/SR*6/d);h=bp(h,120,lo);h/=np.sqrt((h*h).sum());y=signal.fftconvolve(np.pad(x,(0,n)),h)[:len(x)+n];return np.pad(x,(0,n))+w*y*np.sqrt((x*x).mean()/((y*y).mean()+1e-12))*1.6
def modes(d,F,D,A):t=T(d);return sum(a*np.sin(tau*f*t+U(0,6))*np.exp(-t*k) for f,k,a in zip(F,D,A))
def bell(f,d=2.5,b=1.):return modes(d,[f*.5,f,f*1.19,f*1.5,f*2.0,f*2.74,f*3.76],[1.4,1.8,2.4,2.8,3.4,5,7],[.5*b,1,.45,.35,.5,.25,.15])
def hit(lo,hi,d,k):return bp(N(d*SR),lo,hi)*np.exp(-T(d)*k)
def wood(f,d=.35,k=26):return modes(d,[f,f*1.71,f*2.66,f*4.1],[k,k*1.4,k*2,k*3],[1,.7,.45,.25])+.8*hit(900,5200,d,90)
def panel(f):return modes(.55,[f,f*1.43,f*2.07,f*2.9,f*3.7,f*5.1],[9,11,14,17,22,30],[1,.8,.6,.4,.3,.2])+1.1*hit(60,420,.55,22)+.4*hit(1500,6000,.55,70)
def pad(F,d,a=.4,r=.8,br=1700):# a dark choir: detuned saws through a vowel
    t=T(d);x=np.zeros(len(t))
    for f in F:
        for dt in(-.006,0,.0055):
            ph=np.cumsum(f*(1+dt)*(1+.004*np.sin(tau*(4.6+R())*t+U(0,6))))/SR;x+=signal.sawtooth(tau*ph)
    x=bp(x,80,br)*.7+bp(x,480,760,1)*.9+bp(x,980,1250,1)*.5;return x*np.minimum(1,t/a)*np.minimum(1,(d-t)/r)
def brass(f,d,a=.05):t=T(d);x=signal.sawtooth(tau*f*t+.02*np.sin(tau*5*t))+.6*signal.sawtooth(tau*f*1.004*t);e=np.minimum(1,t/a)*np.exp(-t*1.1);return bp(x,60,300+2600*.5)*e
B={}
def add(n,x,rms=.2,**k):B.setdefault(n,[]).append(fade(norm(x,rms),**k))
# --- the bus
def horn(d):t=T(d);e=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.05).clip(0);x=sum(a*(signal.sawtooth(tau*f*t+.03*np.sin(tau*23*t))) for f,a in((311,1),(370,.9),(155.5,.35)));x=np.tanh(bp(x,190,3000)*1.6)*e;return room(x,.9,.18)
add('horn',horn(.42),.30,b=.3)
def hiss(d,k,lo,hi):t=T(d);return bp(N(len(t)),lo,hi)*np.minimum(1,t/.012)*np.exp(-t*k)
add('brake',mix(2.2,(0,.8*bp(signal.sawtooth(tau*np.cumsum(np.linspace(1450,1180,int(.85*SR))*(1+.01*N(int(.85*SR)).cumsum()*0))/SR),900,5200)*np.linspace(.05,.32,int(.85*SR))),(.85,1.4*hiss(1.2,4.2,1100,9000)),(1.35,.7*hiss(.7,9,700,7000))),.17,b=.3)
add('doors',mix(1.6,(0,1.2*hiss(.7,5,1500,9500)),(.30,.9*panel(132)),(.38,.4*panel(210)),(.55,.5*hiss(.8,6,900,6000))),.18,b=.2)
for f in(96,118,84):add('thud',mix(.8,(0,panel(f)),(.02,.4*panel(f*1.9)),(.12+R()*.05,.25*panel(f*2.6))),.24,b=.2)
for s in(1,2):add('splat',mix(.9,(0,1.6*hit(50,260,.5,16)),(0,.8*hit(300,2400,.4,20)),(.03,.9*bp(N(.5*SR),500,3600)*np.exp(-T(.5)*9)*(np.sin(tau*np.cumsum(np.linspace(34,9,int(.5*SR)))/SR)>0)),(.10+R()*.05,.5*hit(700,5200,.6,10)*(R(int(.6*SR))>.93))),.27,b=.2)
# --- boards
for k in range(3):
    f=U(260,330);add('nail',mix(.75,(0,wood(f)+.8*modes(.35,[2650,3890,5400],[26,34,44],[.8,.5,.3])),(.27,.9*wood(f*1.05)+.8*modes(.35,[2850,4120,5650],[26,34,44],[.8,.5,.3]))),.22,b=.1)
for k in range(2):
    n=int(.42*SR);t=T(.42);cr=bp(N(n)*(R(n)>.985)*6,500,6500)*np.linspace(1,.2,n)+.45*bp(signal.sawtooth(tau*np.cumsum(np.linspace(170,420,n)*(1+.2*bp(N(n),0,40)*10))/SR),300,3600)*np.linspace(.2,1,n)
    add('board',mix(1.0,(0,cr),(.36,1.5*wood(210)),(.40,hit(200,3500,.4,16))),.24,b=.15)
for f in(330,280,390):add('wood',mix(.7,(0,wood(f)),(.09,.6*wood(f*1.2)),(.21,.35*wood(f*.9)),(.29,.2*wood(f*1.1))),.17,b=.1)
# --- things to use
add('ding',room(mix(1.6,(0,bell(988,1.6)),(0,.5*bell(1480,1.4))),1.1,.2),.13,b=.4)
add('till',room(mix(1.2,(0,.7*wood(520,.2,40)),(.05,.8*hit(1800,7000,.2,38)),(.13,1.3*bell(2093,1.)),(.15,.7*bell(2637,.9)),(.30,.6*panel(260))),.5,.1),.15,b=.3)
n=int(.32*SR);can=mix(1.9,(0,1.2*modes(.12,[3100,4700],[60,80],[1,.6])),(.02,1.1*hiss(.45,8,2500,12000)))
for i in range(4):
    a=.62+i*.26;g=T(.17);can=can+mix(1.9,(a,1.0*np.sin(tau*np.cumsum(np.linspace(170+20*R(),330+60*R(),len(g))))*np.sin(np.pi*g/.17)**2*0+.9*np.sin(tau*np.cumsum(np.linspace(150,300,len(g)))/SR)*np.sin(np.pi*g/.17)**2),(a+.05,.35*hit(300,1800,.16,26)))
add('gulp',can,.17,b=.2)
d=4.2;t=T(d);rpm=np.interp(t,[0,.5,1.1,1.5,2.4,4.2],[0,5,6,14,24,25]);ph=np.cumsum(rpm)/SR;pl=(1-(ph%1))**7;x=bp(pl*(1+.3*N(len(t))),45,900)*np.interp(t,[0,.2,1.4,1.7,3.4,4.2],[.2,.6,.8,1.5,1.2,0]);x+=.25*np.sin(tau*50*t)*np.interp(t,[1.6,2.6,4.2],[0,1,0]);x+=mix(d,(0,.8*panel(180)),(1.5,1.4*hit(50,300,.6,7)),(2.5,.5*modes(.6,[820,1230],[14,18],[1,.6])))
add('gen',room(x,.8,.2),.22,b=.7)
# a music box out of tune, for the crate
S=[659,784,988,932,784,659,587,622,659,494,587,659];x=np.zeros(int(4.6*SR));q=.0
for i,f in enumerate(S*2):
    f=f*(2**(U(-.012,.012)));x+=mix(4.6,(q,modes(1.4,[f,f*2.0,f*3.01,f*5.4],[3.6,5,8,14],[1,.35,.25,.12])));q+=.155+.012*i*(i<16)*.5+U(-.006,.006)
    if q>4.1:break
x=mix(4.6,(0,.7*bp(signal.sawtooth(tau*np.cumsum(np.linspace(70,130,int(.8*SR))*(1+.25*bp(N(.8*SR),0,30)*14))/SR),200,2600)*np.linspace(.6,.1,int(.8*SR))))+x*.8;add('chest',room(x,1.3,.25),.15,b=.8)
# --- the night's music
add('round',room(mix(6.5,(0,1.2*brass(73.4,3.6,.02)),(0,1.1*brass(110,3.4,.03)),(.0,2.2*hit(30,140,1.6,3.4)),(.9,.9*brass(77.8,3.2,.03)),(.9,1.7*hit(30,120,1.4,3.6)),(1.9,.75*pad([146.8,220,233.1],4.2,.8,2.4)),(1.9,1.0*bell(146.8,4.2)),(3.1,.45*bell(155.6,3.2))),2.4,.35),.19,b=1.8)
add('held',room(mix(5.2,(0,.8*bell(220,3.5)),(.55,.75*bell(261.6,3.2)),(1.1,.7*bell(329.6,3.2)),(1.75,.9*bell(293.7,3.4)),(.3,.55*pad([110,164.8,220],4.6,1.2,2.6))),2.2,.35),.15,b=1.6)
add('over',room(mix(9.5,*[(i*1.15,.9*bell(f,4.2)) for i,f in enumerate((220,207.7,174.6,146.8,155.6,110))],(0,.8*pad([73.4,110,146.8],9.2,1.6,3.6,1300)),(5.75,1.5*brass(55,3.6,.1)),(5.75,2*hit(28,110,1.8,2.8))),3.0,.4),.19,b=2.4)
add('power',room(mix(1.8,(0,1.*bell(392,1.6)),(.08,.9*bell(523,1.6)),(.16,.9*bell(784,1.5)),(0,.6*pad([196,261.6,392],1.7,.05,1.2,2600))),1.2,.25),.16,b=.7)
t=T(3.0);add('wind',room(bp(N(len(t)),200,900)*np.sin(np.pi*t/3)**2*.8+mix(3.0,(0,2*hit(30,150,.7,7)),(.8,2.2*hit(30,150,.7,7)),(1.5,2.4*hit(30,150,.7,7)),(1.5,.8*pad([146.8,220,293.7,440],1.5,.1,.9,3000))),1.4,.3),.2,b=.8)
# a low wind through the streets that can go round for ever
d=9.;n=int(d*SR);t=T(d+1);g=np.interp(t,np.linspace(0,d+1,14),U(.35,1,14));c=np.interp(t,np.linspace(0,d+1,9),U(.4,1.,9));x=bp(N(len(t)),70,420)*g+.35*bp(N(len(t)),420,1100)*g*c+.12*np.sin(tau*np.cumsum(330+60*c)/SR)*bp(N(len(t)),0,3)*8*g;k=int(SR);w=np.linspace(0,1,k);y=x[:n].copy();y[:k]=x[:k]*np.sqrt(w)+x[n:n+k]*np.sqrt(1-w)
B['wind9']=[norm(y,.12)]
def raw(f):p=subprocess.run(['ffmpeg','-v','error','-i',f,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.10,areverse','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(p,'<f4').astype(float)
import lines
for k in lines.A:
    x=raw(f'raw/ann_{k}.mp3')
    if k[:2]=='p_':# a voice from under the floor
        n=int(len(x)/.80);y=np.interp(np.arange(n)*.80,np.arange(len(x)),x);lo=np.interp(np.arange(n)*.40,np.arange(len(x)*1),x) if 0 else bp(y,60,240)*1.2;x=np.tanh((y+lo)*1.7);x=room(x,1.5,.32)
    else:x=room(np.tanh(bp(x,330,3600)*2.6),.9,.28)
    add(k,x,.21,b=.4)
def save(name,B,br):
    P=[];J={};p=0;gap=np.zeros(int(.06*SR))
    for n,L in B.items():
        for x in L:J.setdefault(n,[]).append([round(p/SR,4),round(len(x)/SR,4)]);P+=[x,gap];p+=len(x)+len(gap)
    y=np.concatenate(P);assert np.isfinite(y).all();y=(y.clip(-1,1)*32767).astype('<i2').tobytes();subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-ar','48000','-b:a',br,OUT+name+'.ogg'],input=y,check=True);json.dump(J,open(OUT+name+'.json','w'),separators=(',',':'));print(name,round(p/SR,1),'s',os.path.getsize(OUT+name+'.ogg')//1024,'KB')
save('bank',B,'56k')
for c in lines.L:# the driver over the bus's own little speaker
    D={}
    for k in lines.L[c]:x=raw(f'raw/{c[:3]}_{k}.mp3');x=np.tanh(norm(bp(x,240,5200),.30)*1.7);D[k]=[fade(norm(x,.20),.004,.08)]
    save(c,D,'32k')
