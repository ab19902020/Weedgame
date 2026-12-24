# seg.py : cut the recordings into single utterances and picture them
import numpy as np,glob,subprocess,sys,json
from scipy import signal
from PIL import Image,ImageDraw
SR=44100
def load(p):
    b=subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-t','14','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).copy()
def segs(x,gap=.16,th=-34):
    n=int(.01*SR);e=np.sqrt(np.maximum(1e-12,signal.convolve(x*x,np.ones(n)/n,'same')))[::n];t=e.max()*10**(th/20);on=e>t;r=[];s=None;q=0
    for i,o in enumerate(on):
        if o:
            if s is None:s=i
            q=0
        elif s is not None:
            q+=1
            if q>gap/.01:r.append((s,i-q));s=None
    if s is not None:r.append((s,len(on)-1-q))
    return [(max(0,a*n-400),min(len(x),b*n+1500)) for a,b in r if b-a>14]
if __name__=='__main__':
    L=[];S={}
    for p in sorted(glob.glob('raw/[a-s]*.mp3')):
        x=load(p);k=p[4:-4]
        for i,(a,b) in enumerate(segs(x)):
            y=x[a:b];f,t,P=signal.spectrogram(y,SR,nperseg=1024,noverlap=768);P=P[:190]+1e-12;c=float((P.sum(1)*f[:190]).sum()/P.sum());L.append((k+f'.{i}',a,b,y));S[k+f'.{i}']=(round((b-a)/SR,2),round(float(np.abs(y).max()),2),int(c))
    W=230;H=100;C=9;im=Image.new('L',(W*C,(H+14)*((len(L)+C-1)//C)));d=ImageDraw.Draw(im)
    for i,(k,a,b,y) in enumerate(L):
        f,t,P=signal.spectrogram(y,SR,nperseg=1024,noverlap=820);P=10*np.log10(P[:120]+1e-12);P=np.clip((P-P.max()+62)/62,0,1)[::-1];w=min(W-4,int(len(y)/SR*90));g=Image.fromarray((P*255).astype('uint8')).resize((w,H));X,Y=(i%C)*W,(i//C)*(H+14);im.paste(g,(X,Y+13));d.text((X+2,Y+1),f'{k} {S[k][0]}s',fill=255)
    im.save('seg.png');json.dump({k:[int(a),int(b)] for k,a,b,_ in L},open('seg.json','w'));print(len(L))
