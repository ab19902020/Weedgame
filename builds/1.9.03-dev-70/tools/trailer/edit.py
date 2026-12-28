# edit.py [out.mp4] [preset] [crf] : cuts the filmed frames on the music, grades them, adds titles and the mix
import os,sys,subprocess,glob
from concurrent.futures import ThreadPoolExecutor
from tl import *
OUT=sys.argv[1] if len(sys.argv)>1 else 'trailer.mp4';PRE=sys.argv[2] if len(sys.argv)>2 else 'slow';CRF=sys.argv[3] if len(sys.argv)>3 else '17'
os.makedirs('seg',exist_ok=True);F=24
def run(*a): 
    r=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y',*map(str,a)],capture_output=True,text=True)
    if r.returncode: raise SystemExit(r.stderr[:700])
# one grade for the whole film: deeper blacks, a touch of teal in the shadows and warmth in the lights, soft edges, fine grain
GR="scale=1920:804:flags=lanczos,unsharp=5:5:0.55:5:5:0.0,curves=master='0/0 0.10/0.075 0.5/0.52 0.85/0.90 1/1',colorbalance=rs=-.025:bs=.035:rh=.03:bh=-.03,eq=saturation=1.08,vignette=PI/5.6"
DARK={'chase1','chase2','manc','launch','m4b','m4a','ob1','ob2','ob3','meet1','meet2','wheel','wfront','wrear'}
BRIGHT={'grow3':.62,'bank1':.74,'bank3':.74,'jet1':.8,'drop2':.88,'front':.86,'low':.95,'high':.9}
fr=lambda t:round(t*F)
segs=[]
for i,(t,n,o,sp) in enumerate(CUTS):
    e=CUTS[i+1][0] if i+1<len(CUTS) else END;k=fr(e)-fr(t);segs.append((i,n,o,sp,k))
def seg(a):
    i,n,o,sp,k=a;f=f'seg/{i:02d}.mp4'
    q=['-an','-r',F,'-frames:v',k,'-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p',f]
    if n=='black': run('-f','lavfi','-i',f'color=black:s=1920x804:r={F}',*q);return
    d=f'fr/f_{n}';N=len(glob.glob(d+'/*.jpg'))
    if not N: print('MISSING',n);run('-f','lavfi','-i',f'color=0x401010:s=1920x804:r={F}',*q);return
    s=int(o*F)+1;have=(N-s+1)/sp
    if have<k: print(f'{n}: needs {k}, has {have:.0f} frames')
    v=[]
    if sp!=1: v.append(f'setpts=PTS/{sp},minterpolate=fps={F}:mi_mode=mci:mc_mode=aobmc:vsbmc=1')
    if n in DARK: v.append('eq=gamma=1.14:brightness=.008')
    if n in BRIGHT: v.append(f'eq=gamma={BRIGHT[n]}')
    v+= [GR,'tpad=stop_mode=clone:stop_duration=3']
    run('-framerate',F,'-start_number',s,'-i',d+'/%04d.jpg','-vf',','.join(v),*q)
if not os.environ.get('KEEP'):
    with ThreadPoolExecutor(4) as ex: list(ex.map(seg,segs))
open('seg/list.txt','w').write(''.join(f"file '{i:02d}.mp4'\n" for i,*_ in segs))
run('-f','concat','-i','seg/list.txt','-c','copy','seg/all.mp4')
# titles: (picture, from, to, fade in, fade out)
bk=[c for c in CUTS if c[1]=='bank1'][0][0];bn=[c for c in CUTS if c[1]=='ben'][0][0];la=[c for c in CUTS if c[1]=='launch'][0][0];sh=[c for c in CUTS if c[1]=='ship4'][0][0]
TT=[('cities',bn+.15,bn+2.35,.25,.2),('race',la+.35,la+2.75,.12,.12),('rob',bk+.12,bk+2.1,.1,.12),('survive',G0+.5,G0+3.2,.5,.08),('mates',sh+.35,sh+2.5,.12,.15),('end',F0+1.0,END,1.1,.01),('foot',MUSEND-.3,END,.6,.01)]
inp=['-i','seg/all.mp4'];fc=[];last='0:v'
flash='+'.join(f"0.85*between(t,{t:.3f},{t+.14:.3f})*(1-(t-{t:.3f})/.14)" for t in (DROP,T(49.749,2),C0,[c for c in CUTS if c[1]=='boom'][0][0]+.62))
fc.append(f"[0:v]eq=brightness='{flash}':eval=frame,fade=t=in:st=0.35:d=1.2,eq=brightness='if(gt(t,{F0+.6:.2f}),-min(.30,(t-{F0+.6:.2f})*.12),0)':eval=frame,noise=alls=3:allf=t[v0]");last='v0'
for i,(n,a,b_,fi,fo) in enumerate(TT):
    inp+=['-loop','1','-framerate',str(F),'-t',f'{b_-a:.3f}','-i',f'titles/{n}.png'];d=b_-a
    z='' if n=='foot' else f",scale=w='trunc(1920*(1+.035*t/{d:.2f})/2)*2':h=-2:eval=frame,crop=1920:804"
    fl=",colorchannelmixer=aa=1" if n!='survive' else f",fade=t=out:st={d*.42:.2f}:d=.05:alpha=1"
    if n=='survive': fl=''
    fc.append(f"[{i+1}:v]format=rgba{z},fade=t=in:st=0:d={fi}:alpha=1,fade=t=out:st={d-fo:.3f}:d={fo}:alpha=1{fl},setpts=PTS+{a:.3f}/TB[t{i}]")
    fc.append(f"[{last}][t{i}]overlay=0:0:eof_action=pass:enable='between(t,{a:.3f},{b_:.3f})'[v{i+1}]");last=f'v{i+1}'
fc.append(f"[{last}]fade=t=out:st={END-1.1:.2f}:d=1.0,pad=1920:1080:0:138:black,format=yuv420p[vo]")
run(*inp,'-i','mix.wav','-filter_complex',';'.join(fc),'-map','[vo]','-map',f'{len(TT)+1}:a','-af','loudnorm=I=-14:TP=-1.8:LRA=11,aresample=48000','-t',f'{END:.3f}','-c:v','libx264','-preset',PRE,'-crf',CRF,'-maxrate','9M','-bufsize','18M','-profile:v','high','-c:a','aac','-b:a','256k','-movflags','+faststart',OUT)
print(OUT,os.path.getsize(OUT)>>20,'MB',subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',OUT],capture_output=True,text=True).stdout)
