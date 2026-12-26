# The first picture after a slow start can carry a time from before the start was finished: time then ran backwards by
# seconds, headings grew without end and the loops that take full circles off an angle never came to an end (a freeze).
import re
rep(A,'let e=t-lO,s=Math.min(.05,e/1e3);','let e=Math.max(1,t-lO),s=Math.min(.05,e/1e3);')
def wrap(s):
    n=0
    def f(m):
        nonlocal n;n+=1;v=m.group(1);return v+'=wrap63('+v+');'
    a=re.compile(r'for\(;(\w+)>Math\.PI;\)\1-=(?:2\*Math\.PI|Math\.PI\*2);for\(;\1<-Math\.PI;\)\1\+=(?:2\*Math\.PI|Math\.PI\*2);')
    s=a.sub(f,s)
    b=re.compile(r'for\(;(\w+)<-Math\.PI;\)\1\+=(?:2\*Math\.PI|Math\.PI\*2);for\(;\1>Math\.PI;\)\1-=(?:2\*Math\.PI|Math\.PI\*2);')
    return b.sub(f,s),n
F[A],n63=wrap(F[A]);print('angle loops',n63);assert n63>=7,n63
before(A,'function ta(o14,t,e){','function wrap63(a){return a>=-Math.PI&&a<=Math.PI?a:Number.isFinite(a)?a-2*Math.PI*Math.round(a/(2*Math.PI)):0}')
