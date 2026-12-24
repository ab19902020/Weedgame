import subprocess as S,sys,re,os
from concurrent.futures import ThreadPoolExecutor as T
A='/tmp/claude-0/s/402911906921/scratchpad/basewww/radio/';B='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/radio/'
def m(p,extra=''):
    r=S.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-map','0:a','-af',extra+'ebur128','-f','null','-'],capture_output=True,text=True).stderr
    I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);t=re.findall(r'time=(\d+):(\d+):([\d.]+)',r);d=0
    d=float(S.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p],capture_output=True,text=True).stdout);return I,d
def one(f):
    b=f if re.match(r'rg[0-4]',f) else os.path.splitext(f)[0]+'.opus'
    a1=m(A+f);b1=m(B+b);a2=m(A+f,'highpass=f=8000,highpass=f=8000,');b2=m(B+b,'highpass=f=8000,highpass=f=8000,')
    return f,b1[0]-a1[0],b1[1]-a1[1],b2[0]-a2[0],os.path.getsize(A+f)/1e6,os.path.getsize(B+b)/1e6
F=[f for f in sorted(os.listdir(A)) if '.' in f]+['blc/'+f for f in sorted(os.listdir(A+'blc'))]+['history/'+f for f in sorted(os.listdir(A+'history'))]
for r in T(4).map(one,F):print('%-32s loud %+.1f  len %+.2fs  top end %+.1f dB  %.1f -> %.1f MB'%r)
