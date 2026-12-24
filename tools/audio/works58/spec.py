import numpy as np,json,subprocess
from scipy import signal
from PIL import Image,ImageDraw
from seg import SR
b=subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-i','../game57/assets/www/sfx/works58.ogg','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout;x=np.frombuffer(b,np.float32);J=json.load(open('../game57/assets/www/sfx/works58.json'))
L=[(k,s,d) for k,v in J.items() for s,d in v[:2]];W=250;H=96;C=8;im=Image.new('L',(W*C,(H+14)*((len(L)+C-1)//C)));D=ImageDraw.Draw(im)
for i,(k,s,d) in enumerate(L):
    y=x[int(s*SR):int((s+d)*SR)];f,t,P=signal.spectrogram(y,SR,nperseg=1024,noverlap=700);P=10*np.log10(P[:160]+1e-12);P=np.clip((P-P.max()+66)/66,0,1)[::-1];w=min(W-4,max(12,int(d*90)));X,Y=(i%C)*W,(i//C)*(H+14);im.paste(Image.fromarray((P*255).astype('uint8')).resize((w,H)),(X,Y+13));D.text((X+2,Y+1),f'{k} {d:.1f}s rms {np.sqrt((y*y).mean()):.2f} pk {np.abs(y).max():.2f}',fill=255)
im.save('spec.png')
