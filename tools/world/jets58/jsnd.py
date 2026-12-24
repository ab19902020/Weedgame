# jsnd.py : cabin announcements, chime, tyres, applause -> www/sfx/jets58.ogg + jets58.json {name:[[start,length],...]}
import sys,os;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../drop')
import numpy as np,json,subprocess
from scipy import signal
s=open(H+'/../drop/dsnd.py').read();exec(s[:s.index('# ---- the jumpmaster')]);OUT=H+'/../game57/assets/www/sfx/jets58'
# ---- through the cabin's tired loudspeakers: a narrow band, some grit, the short echo of a long tube
for k in('sleazy','ruin','pui','brutish','verging'):
    for n in('hi','cruise','bump','good','bad'):
        x=trim(load(f'{H}/raw/{k}_{n}.mp3'));x/=np.abs(x).max();y=np.concatenate([np.tanh(bp(x,330,4300)*1.9),np.zeros(int(.35*SR))]);y+=.16*np.tanh(3.2*bp(y,1300,2900))
        for d,g in((.019,.22),(.043,.15),(.071,.10),(.113,.06)):q=int(d*SR);y[q:]+=y[:-q]*g
        y+=N(len(y))*.0035;click=np.exp(-T(.03)*300)*bp(N(int(.03*SR)),900,5000)*.3;y[:len(click)]+=click;put(f'{k}_{n}',y,.21,.002,.06)
t=T(1.15);y=np.zeros(len(t))
for at,f in((0,659.3),(.36,523.3)):
    a=int(at*SR);q=t[:len(t)-a];y[a:]+=(np.sin(2*np.pi*f*q)+.32*np.sin(4*np.pi*f*q)*np.exp(-q*4)+.10*np.sin(2*np.pi*5.02*f*q)*np.exp(-q*14))*np.exp(-q*3.4)*np.minimum(1,q*300)
put('bong',bp(y,250,5000),.16,b=.2)
for i in range(2):# tyres meeting the runway: a bark, its echo from the second truck, the thump through the frame
    t=T(1.3);y=np.zeros(len(t))
    for at,g in((0,1),(.11+.05*i,.7),(.34+.08*i,.4)):
        a=int(at*SR);q=t[:len(t)-a];f=1150-260*np.minimum(1,q*6)+30*np.sin(2*np.pi*41*q);ph=2*np.pi*np.cumsum(f)/SR;y[a:]+=g*((signal.sawtooth(ph)*.35+bp(N(len(q)),900,3600)*.9)*np.exp(-q*13)*np.minimum(1,q*90)+1.9*np.sin(2*np.pi*(62*q-24*q*q))*np.exp(-q*9)+.5*bp(N(len(q)),60,420)*np.exp(-q*4))
    put('touch',y,.30,b=.2)
D=5.2;y=np.zeros(int((D+.4)*SR))# forty people clapping, some of them ironically
for p in range(40):
    r=rng.uniform(3.2,5.4);f0=rng.uniform(850,2100);g=rng.uniform(.35,1);at=rng.uniform(0,.9);end=D-rng.uniform(0,2.6)
    while at<end:
        n=int(.055*SR);q=np.arange(n)/SR;c=bp(N(n),f0*.62,f0*1.7)*np.exp(-q*rng.uniform(75,130));a=int(at*SR);y[a:a+n]+=c*g*rng.uniform(.7,1)*min(1,(end-at)*2+.25);at+=1/r*rng.uniform(.92,1.08)
for d,g in((.021,.3),(.047,.2),(.083,.12)):q=int(d*SR);y[q:]+=y[:-q]*g
whoo=T(.9);w=np.sin(2*np.pi*np.cumsum(420+330*np.sin(np.pi*np.minimum(1,whoo/.7)))/SR)*np.sin(np.pi*np.minimum(1,whoo/.9))**1.2;a=int(1.1*SR);y[a:a+len(w)]+=.25*bp(w+.25*N(len(w))*np.abs(w),350,3200)*np.abs(y).max()*.5
put('clap',bp(y,250,8000),.15,.05,.8)
exec(s[s.index('J={};L=[np.zeros'):])
