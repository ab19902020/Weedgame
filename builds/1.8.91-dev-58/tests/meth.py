# meth.py FILE name [name..] : print whole methods/functions out of minified code
import re,sys
s=open(sys.argv[1]).read()
def body(i):
    d=0;j=s.index('{',i);q=None;par=0
    while j<len(s):
        c=s[j]
        if q:
            if c=='\\':j+=1
            elif c==q:q=None
        elif c in '"\'`':q=c
        elif c=='{':d+=1
        elif c=='}':
            d-=1
            if d==0:return j+1
        j+=1
for n in sys.argv[2:]:
    n,_,mx=n.partition('@');mx=int(mx or 3500)
    r=[x.start() for x in re.finditer(r'(?<=[}\n ;,])'+re.escape(n),s)]
    print('@@',n,len(r))
    for i in r[:3]:e=body(i);print(i,e-i);print(s[i:e][:mx]);print()
